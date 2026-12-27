// End-to-end grid sweep on archived inputs. Exercise source-to-display
// fitting, manual connectors, Dijkstra, line simplification and door order.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import {
  cosmosPoint as gPoint,
  cosmosLocal as gLocal,
  cosmosFixtures as gObstacles,
} from "../../src/data/cosmos.js";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import {
  isMainThread,
  Worker,
  workerData,
  parentPort,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
const lanes = Math.min(6, availableParallelism());
if (isMainThread) {
  const rows = await Promise.all(
    Array.from(
      { length: lanes },
      (_, index) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: index,
          });
          worker.once("message", resolve);
          worker.once("error", reject);
          worker.once("exit", (code) => {
            if (code) reject(new Error("worker " + index + " exited " + code));
          });
        }),
    ),
  );
  const counts = rows
    .map((r) => r.count)
    .reduce((a, r) => {
      for (const k of Object.keys(r)) a[k] = (a[k] || 0) + r[k];
      return a;
    }, {});
  const rejected = rows
    .flatMap((r) => r.rejected)
    .sort((a, b) => b.dist - a.dist);
  console.log(counts, rejected.length);
  assert.deepEqual(counts, {
    arrived: 3274,
    occupied: 1057,
    edge: 166,
    unverified: 0,
  });
  assert.equal(rejected.length, 14);
  // Shallow pockets behind the glass case, rack and continuous benches.
  assert.ok(
    rejected.every(
      ({ k, x, z }) =>
        (k.endsWith("--csv") && x < 5.4 && z < -6.4) ||
        (k.endsWith("--csm") && z > 7.8) ||
        (k.endsWith("--cse") && x > 12.4 && z < 4.2),
    ),
  );
  for (const p of rejected)
    console.log(p.k, p.x.toFixed(2), p.z.toFixed(2), p.dist.toFixed(2));
} else {
  const { graph, floors, rawFloors } = load("v-78");
  const floor = floors[3],
    options = { floors: rawFloors, walkingFloors: rawFloors };
  const dest = "v-78--floor-2--9yb";
  const survey = floor.polygons.filter(
    (d) =>
      d.cosmos ||
      [
        "v-78-floor3-area-107",
        "v-78-floor3-area-82",
        "v-78--floor-3--csj",
      ].includes(d.id),
  );
  const count = { arrived: 0, occupied: 0, edge: 0, unverified: 0 };
  const rejected = [];
  function gap([x, z], { points }) {
    return Math.min(
      ...points.map(([a, b], i) => {
        const [u, v] = points[(i + 1) % points.length],
          dx = u - a,
          dz = v - b;
        const t = Math.max(
          0,
          Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
        );
        return Math.hypot(a + t * dx - x, b + t * dz - z);
      }),
    );
  }

  for (let z = -6.73; z < 8.66; z += 0.31)
    for (let x = -17.93; x < 15.58; x += 0.31) {
      if (Math.round((z + 6.73) / 0.31) % lanes !== workerData) continue;
      const point = gPoint([x, z]);
      const room = survey.find((r) => inside(point, r));
      if (!room) continue;
      const k = room.id;
      const { endpoint } = makeCurrentRouteEndpoint(
        {
          source: "manual",
          campusId: "v-78",
          floorId: floor.id,
          building: "Б",
          physicalLevel: 4,
          floorEvidence: "manual",
          point,
          timestamp: 1000,
        },
        { now: 1000 },
      );
      const path = findNavigationRoute(graph, endpoint, dest, options);
      const hit = gObstacles.some((o) => inside(point, o));

      if (hit) {
        assert.equal(
          path.code,
          "location-connector-unavailable",
          k + " " + point,
        );
        count.occupied++;
        continue;
      }
      if (!path.ok) {
        assert.equal(path.code, "location-connector-unavailable");
        // Samples squeezed behind a screen/table, in a window recess or by
        // the wall. No connection is preferable to a line through the fixture.
        const dist = Math.min(
          gap(point, room),
          ...gObstacles.map((o) => gap(point, o)),
        );
        if (dist > 0.18) rejected.push({ k, x, z, dist });
        count.edge++;
        continue;
      }
      assert.ok(!path.partial && path.end.roomId === dest);
      if (k.endsWith("--cse"))
        assert.ok(path.edges.some((e) => e.id === "v-78:edge:19659"));
      assert.ok(!path.edges.some((e) => e.id === "v-78:edge:19650"));
      for (const list of [
        path.nodes.map((n) => n.position),
        ...path.segments.map((s) => s.points),
      ])
        for (let i = 1; i < list.length; i++) {
          const [u, v] = gLocal(list[i]),
            [a, b] = gLocal(list[i - 1]);
          if (
            Math.max(u, a) < -18.4 ||
            Math.min(u, a) > 15.9 ||
            Math.max(v, b) < -11.4 ||
            Math.min(v, b) > 9.1
          )
            continue;
          for (const zone of gObstacles)
            assert.ok(
              !crosses(list[i - 1], list[i], zone.points),
              JSON.stringify({ k, x, z, a, b, u, v }),
            );
        }
      count.arrived++;
    }
  parentPort.postMessage({ count, rejected });
}
