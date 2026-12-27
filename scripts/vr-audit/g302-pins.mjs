// End-to-end grid sweep on archived inputs. Exercise source-to-display
// fitting, manual connectors, Dijkstra, line simplification and door order.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import {
  digitalRoom,
  digitalPoint as gPoint,
  digitalObstacles as gObstacles,
  digitalLocal as gLocal,
} from "../../src/data/g302.js";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
const { graph, floors, rawFloors } = load("v-78");
const floor = floors[2],
  options = { floors: rawFloors, walkingFloors: rawFloors };
const dest = "v-78--floor-2--9yb";
const survey = floor.polygons.filter((d) => d.g302);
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

for (let z = -11.2; z < 3; z += 0.25)
  for (let x = -2.52; x < 5.79; x += 0.25) {
    const point = gPoint([x, z]);
    const room = survey.find((r) => inside(point, r));
    if (!room) continue;
    const k = room.id;
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: floor.id,
        building: "Г",
        physicalLevel: 3,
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
    assert.ok(
      path.edges.some(
        (e) =>
          e.id ===
          "v-78:edge:" +
            (room.id === digitalRoom
              ? 15513
              : room.id.endsWith("a4u")
                ? 15556
                : 15554),
      ),
    );
    assert.ok(!path.edges.some((e) => e.id === "v-78:edge:15512"));
    for (const list of [
      path.nodes.map((n) => n.position),
      ...path.segments.map((s) => s.points),
    ])
      for (let i = 1; i < list.length; i++) {
        const [u, v] = gLocal(list[i]),
          [a, b] = gLocal(list[i - 1]);
        if (
          Math.max(u, a) < -2.91 ||
          Math.min(u, a) > 6.05 ||
          Math.max(v, b) < -11.4 ||
          Math.min(v, b) > 4.42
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
console.log(
  count,
  rejected.length,
  rejected.sort((a, b) => b.dist - a.dist).slice(0, 7),
);
assert.deepEqual(count, {
  arrived: 1166,
  occupied: 453,
  edge: 57,
  unverified: 0,
});
// Five samples are farther than 18 cm from an obstacle. All five lie in
// the blind recess beyond the last seats / behind the movable monitor.
assert.equal(rejected.length, 5);
assert.ok(
  rejected.every((p) => p.k === digitalRoom && p.z < -10 && p.dist < 0.28),
);
