// Sample the entire non-metric Б5 corridor, including strips behind the furniture.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { museumCases } from "../../src/data/pirogovskaya-gallery.js";
import { findRoute } from "../../src/data/routing.js";
const { graph, floors, rawFloors } = load("mp-1");
const f = floors[5],
  area = graph.floors[f.id].walkAreas[1];
assert.ok(f.signalGallery && f.fixedObstacles.length === museumCases.length);
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "mp-1",
      building: "Б",
      floorId: f.id,
      physicalLevel: 5,
      floorEvidence: "manual",
      timestamp: 1000,
      point,
    },
    { now: 1000 },
  ).endpoint;
const result = { total: 0, walk: 0, inObstacle: 0, behind: 0 };
for (let a = -3807; a < -3195; a += 19) {
  for (let b = 780; b < 4684; b += 23) {
    const p = [a / 100, b / 100];
    if (!inside(p, area)) continue;
    const location = pin(p);
    result.total++;
    const to = "mp-1-main-entrance";
    const r = findRoute(graph, location, to, opts);
    const hit = museumCases.find((o) => inside(p, o));
    if (!r.ok) {
      assert.equal(r.code, "location-connector-unavailable", String(p));
      if (hit) result.inObstacle++;
      else {
        // Further than the sealing strips between cabinets and the drawn perimeter?
        assert.ok(
          p[0] <= -37.88 ||
            p[1] <= 7.89 ||
            p[1] >= 46.64 ||
            Math.hypot(p[0] + 33.91, p[1] - 12.9) < 0.1,
          String(p),
        );
        result.behind++;
      }
      continue;
    }
    assert.equal(hit, undefined, String(p));
    result.walk++;
    for (const dir of [r, findRoute(graph, to, location, opts)]) {
      assert.ok(dir.ok && dir.schematic && !dir.partial, String(p));
      for (const seg of dir.segments.filter((z) => z.floorId === f.id))
        for (let j = 1; j < seg.points.length; j++) {
          const obj = museumCases.find((o) =>
            crosses(seg.points[j - 1], seg.points[j], o.points),
          );
          assert.ok(
            !obj,
            JSON.stringify([p, seg.points[j - 1], seg.points[j], obj?.type]),
          );
        }
    }
  }
}
console.log(result);
assert.equal(result.total, 3977);
assert.ok(result.walk > 3000 && result.inObstacle > 750);
