// Run separately from the fast suite. Each sample exercises normal public
// routing, with start connectors built from the unmodified source sheets.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { dClassFrame as frame, lab313 } from "../../src/data/d-class.js";
import { toPlan } from "../../src/data/standard-stairs.js";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
const { graph, floors, rawFloors } = load("v-78");
const floor = floors[2],
  room = floor.polygons.find((a) => a.id === lab313);
const blocked = floor.fixedObstacles.filter((w) => w.areaId === room.id);
const adjacent = floor.polygons.find((a) => a.id === "v-78--floor-2--a5z");
const count = { reached: 0, occupied: 0 };
for (let x = 0.28; x < 11.62; x += 0.5)
  for (let z = 0.26; z < 8.32; z += 0.5) {
    const point = toPlan(frame, [x, z]);
    if (!inside(point, room)) continue;
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: floor.id,
        building: "Д",
        physicalLevel: 3,
        floorEvidence: "manual",
        point,
        timestamp: 1000,
      },
      { now: 1000 },
    );
    const path = findNavigationRoute(graph, endpoint, "v-78--floor-2--a59", {
      floors: rawFloors,
      walkingFloors: rawFloors,
    });
    if (blocked.some((w) => inside(point, w))) {
      assert.equal(
        path.code,
        "location-connector-unavailable",
        point.toString(),
      );
      count.occupied++;
      continue;
    }
    assert.equal(path.ok, true, point.toString());
    assert.equal(path.end.roomId, "v-78--floor-2--a59");
    assert.ok(path.edges.some((e) => e.id === "v-78:edge:15597"));
    for (const list of [
      path.nodes.map((n) => n.position),
      ...path.segments.map((s) => s.points),
    ])
      for (let i = 1; i < list.length; i++)
        for (const zone of [...blocked, adjacent])
          assert.ok(
            !crosses(list[i - 1], list[i], zone.points),
            JSON.stringify({ point, a: list[i - 1], b: list[i] }),
          );
    count.reached++;
  }
console.log(count);
assert.deepEqual(count, { reached: 208, occupied: 104 });
