// Pin sweep on both sides of the four A2 links. Always start with the
// unmodified plan, exactly as the routing worker does after a cold start.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import { interiorClearances } from "../../src/data/v78-hall-layout.js";
const { graph, floors, rawFloors } = load("v-78");
const floor = floors[2],
  options = { floors: rawFloors, walkingFloors: rawFloors };
const id = (key) => "v-78--floor-2--" + key;
const obstacles = interiorClearances(floor).map((o) => ({
  points: o.points,
  min: Math.min(...o.points.map((p) => p[0])),
  max: Math.max(...o.points.map((p) => p[0])),
}));
const errors = [],
  gaps = [];
const steps = Number(process.env.PIN_STEP) || 0.365;
let total = 0;
for (const [wing, area, a, other, end] of [
  ["Г", 27, 56, 221, "a3d"],
  ["В", 41, 24, 151, "a1v"],
  ["Б", 63, 29, 103, "a1m"],
  ["Д", 35, 29, 294, "a5a"],
]) {
  const summary = { A: 0, link: 0, wing: 0, occupied: 0, edge: 0 };
  const get = (n) =>
    floor.polygons.find((p) => p.id === floor.id + "-area-" + n);
  const passage = get(area),
    approach = get(a),
    exit = get(other);
  const [ar, r, l, al] = passage.points;
  const mid = (p, q) => p.map((m, i) => (m + q[i]) / 2);
  const [x0, z0] = mid(ar, al),
    [x1, z1] = mid(l, r);
  const length = Math.hypot(x0 - x1, z0 - z1),
    dx = (x1 - x0) / length,
    dz = (z1 - z0) / length;
  function* locations() {
    for (let d = -3.27; d < length + 12.21; d += steps)
      for (let u = -3.82; u < 3.86; u += steps) {
        const point = [x0 + dx * d - dz * u, z0 + dz * d + dx * u];
        const source = inside(point, passage)
          ? "link"
          : inside(point, approach)
            ? "A"
            : inside(point, exit)
              ? "wing"
              : null;
        if (source) yield { point, source, u, d };
      }
  }
  for (const sample of locations()) {
    const { point, source, u, d } = sample;
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: floor.id,
        floorEvidence: "manual",
        point,
        timestamp: 1000,
      },
      { now: 1000 },
    );
    const hit = obstacles.some((o) => inside(point, o));
    for (const dst of source === "link"
      ? [end, "9yb"]
      : [source === "A" ? end : "9yb"]) {
      const target = id(dst);
      const path = findNavigationRoute(graph, endpoint, target, options);
      total++;
      if (!path.ok) {
        if (
          ![
            "location-connector-unavailable",
            "location-area-unavailable",
          ].includes(path.code)
        )
          errors.push({ wing, ...sample, code: path.code });
        if (hit) summary.occupied++;
        else {
          summary.edge++;
          gaps.push({ wing, ...sample, code: path.code });
        }
        break;
      }
      if (hit || path.partial || path.end.roomId !== target)
        errors.push({ wing, ...sample, hit, partial: path.partial });
      const crossings = path.steps
        .filter((s) => s.wingPassage)
        .map((s) => s.wingPassage);
      if (
        crossings.length !== 1 ||
        crossings[0].id !== passage.id ||
        crossings[0].to !== (dst === end ? wing : "А")
      )
        errors.push({ wing, u, d, target, crossings });
      for (const list of [
        path.nodes.map((n) => n.position),
        ...path.segments.map((s) => s.points),
      ])
        for (let i = 1; i < list.length; i++) {
          const a = list[i - 1],
            b = list[i];
          for (const o of obstacles)
            if (
              Math.min(a[0], b[0]) <= o.max &&
              Math.max(a[0], b[0]) >= o.min &&
              crosses(a, b, o.points)
            )
              errors.push({ wing, u, d, a, b, target });
        }
      summary[source]++;
    }
  }
  console.log(wing, summary, "total", total, "errors", errors.length);
}
console.log("gaps", gaps.length, gaps.slice(0, 3));
console.log("errors", errors.length, errors.slice(0, 5));
assert.equal(errors.length, 0);
