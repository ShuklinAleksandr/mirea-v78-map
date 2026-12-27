// Both directions from independent manually chosen positions. Pass the
// unmodified floors to the router to exercise a cold worker load.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import { lowerHallStops } from "../../src/data/hall-stops.js";
const { graph, floors, rawFloors } = load("v-86");
const opt = { floors: rawFloors, walkingFloors: rawFloors };
const summary = { attempted: 0, walked: 0, occupied: 0, gaps: 0 },
  errors = [],
  gaps = [];
const step = Number(process.env.PIN_STEP) || 0.37;
for (const level of [0, 1]) {
  const floor = floors[level];
  const hall = floor.polygons.find(
    (p) => p.id === floor.id + "-area-" + (level ? 37 : 39),
  );
  for (let x = -4.05; x < 8.63; x += step)
    for (
      let z = level ? 53.51 : 55.26;
      z < (level ? 65.075 : 62.64);
      z += step
    ) {
      const point = [x, z];
      if (!inside(point, hall)) continue;
      const { endpoint } = makeCurrentRouteEndpoint(
        {
          source: "manual",
          campusId: "v-86",
          floorId: floor.id,
          floorEvidence: "manual",
          point,
          timestamp: 1000,
        },
        { now: 1000 },
      );
      const hit = floor.fixedObstacles.some((o) => inside(point, o));
      for (const to of level
        ? ["v-86--floor-3--2n8", lowerHallStops[x < 1.75 ? 0 : 1]]
        : ["v-86--floor-3--2ni", "v-86--floor-3--2nd"]) {
        summary.attempted++;
        const path = findNavigationRoute(graph, endpoint, to, opt);
        if (!path.ok) {
          if (
            ![
              "location-area-unavailable",
              "location-connector-unavailable",
            ].includes(path.code)
          )
            errors.push([level, point, path.code]);
          if (hit) summary.occupied++;
          else {
            summary.gaps++;
            gaps.push([level, ...point, path.code]);
          }
          continue;
        }
        if (hit) errors.push([level, point, "crosses restricted zone"]);
        for (const s of path.segments) {
          const f = floors.find((q) => q.id === s.floorId);
          for (let j = 1; j < s.points.length; j++) {
            const a = s.points[j - 1],
              b = s.points[j];
            const obstacle = f.fixedObstacles?.find((o) =>
              crosses(a, b, o.points),
            );
            if (obstacle) errors.push([level, point, a, b, obstacle.id]);
          }
        }
        summary.walked++;
      }
    }
}
console.log(
  summary,
  "errors",
  errors.length,
  errors.slice(0, 3),
  "gaps",
  gaps.slice(0, 4),
);
assert.equal(errors.length, 0);
