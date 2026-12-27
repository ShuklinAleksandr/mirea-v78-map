// End-to-end grid sweep on archived inputs. Exercise source-to-display
// fitting, manual connectors, Dijkstra, line simplification and door order.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { gIds, gPoint, gObstacles, gLocal } from "../../src/data/g322.js";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
const { graph, floors, rawFloors } = load("v-78");
const floor = floors[2],
  options = { floors: rawFloors, walkingFloors: rawFloors };
const dest = "v-78--floor-2--9yb";
const survey = floor.polygons.filter((d) => d.g322);
const count = { arrived: 0, occupied: 0, edge: 0, unverified: 0 };
const forbidden = survey.find((p) => p.id === gIds.A1);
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

for (let z = -9.44; z < 4.32; z += 0.5)
  for (let x = 0.28; x < 25.26; x += 0.5) {
    const point = gPoint([x, z]);
    const room = survey.find((r) => inside(point, r));
    if (!room) continue;
    const k = room.g322;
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
    if (room === forbidden) {
      assert.equal(path.code, "no-path");
      count.unverified++;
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
      assert.ok(dist < 0.18, JSON.stringify({ k, x, z, dist }));
      count.edge++;
      continue;
    }
    assert.ok(!path.partial && path.end.roomId === dest);
    assert.ok(path.edges.some((e) => e.id === "v-78:edge:15551"));
    if (k === "G" || k === "B1")
      assert.ok(
        path.edges.some((e) => e.id === "edge:observed-door:" + room.id),
      );
    for (const list of [
      path.nodes.map((n) => n.position),
      ...path.segments.map((s) => s.points),
    ])
      for (let i = 1; i < list.length; i++) {
        const [u, v] = gLocal(list[i]),
          [a, b] = gLocal(list[i - 1]);
        if (
          Math.max(u, a) < -0.5 ||
          Math.min(u, a) > 25.42 ||
          Math.max(v, b) < -9.82 ||
          Math.min(v, b) > 4.42
        )
          continue;
        for (const zone of [...gObstacles, forbidden])
          assert.ok(
            !crosses(list[i - 1], list[i], zone.points),
            JSON.stringify({ k, x, z, a, b, u, v }),
          );
      }
    count.arrived++;
  }
console.log(count);
assert.equal(
  Object.values(count).reduce((a, b) => a + b),
  1396,
);
assert.ok(
  count.arrived >= 780 &&
    count.occupied >= 460 &&
    count.unverified === 101 &&
    count.edge <= 35,
);
