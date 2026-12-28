import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  t310,
  t310Fixtures,
  t310Door,
  t310Point,
  withT310Access,
  withT310Floor,
} from "../src/data/t310.js";
import { tHall } from "../src/data/t-corridor.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  placeDescription,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { t310Plan, t310Interior } from "../src/map/t310.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";

const { source, graph, places, rawFloors, floors } = load("v-86");
const raw = rawFloors[3],
  f = floors[3],
  anchor = "v-86:floor-5:5bi:anchor",
  other = "v-86--floor-5--5b5";
const byId = new Map(graph.nodes.map((n) => [n.id, n]));
const area = f.polygons.find((a) => a.id === t310);
const door = f.doors.find((d) => d.id === t310Door.id);
const options = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building: "Т",
      physicalLevel: 3,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;

test("Т-310 is the microfluidics lab in block Т, searchable by name and number", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["Т-310", "микрофлюидные технологии", "микрофлюидика"]) {
    const [match] = findPlaces(items, { query });
    assert.equal(match.id, t310);
    assert.equal(match.label, "Т-310");
    assert.equal(match.placeEvidence.scene, "itht-141");
    assert.match(placeDescription(match), /синий вытяжной шкаф/);
  }
});

test("Room registration requires a matched room, a matched hall, both wall stubs and the active paired door", () => {
  assert.ok(f.t310 && graph.t310 && f.tHall && graph.tHall);
  assert.equal(withT310Floor(raw), withT310Floor(raw));
  assert.equal(withT310Floor(f), f);
  assert.equal(withT310Access(source), withT310Access(source));
  assert.equal(withT310Access(graph), graph);
  for (const edit of [
    (h) => (h.polygons.find((p) => p.id === t310).points[0][0] += 0.001),
    (h) => (h.polygons.find((p) => p.id === tHall).points[1][1] += 0.001),
    (h) => (h.doors.find((d) => d.id === door.id).a[0] += 0.002),
    (h) => h.walls.push(h.walls.find((w) => near(w.b, t310Door.original[0]))),
    (h) => (h.walls.find((w) => near(w.a, t310Door.original[1])).b[1] += 0.001),
  ]) {
    const h = structuredClone(raw);
    edit(h);
    assert.equal(withT310Floor(h), h);
  }
  for (const edit of [
    (g) => (g.nodes.find((n) => n.id === anchor).position[1] += 0.001),
    (g) =>
      (g.nodes.find((n) => n.id === t310Door.ends[1][0]).position[0] += 0.001),
    (g) => (g.edges.find((e) => e.id === t310Door.edge).bidirectional = false),
    (g) => (g.source.geometrySha256[f.id] = "other"),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.equal(withT310Access(g), g);
  }
});

test("Only opening 99 shifts along the original shared boundary, repricing its two sides and preserving the gallery walk", () => {
  assert.ok(near(t310Door.centre, [89.7496072, 7.6807]));
  // The independent returns beside О-316 are on the same sheet.
  // Check this registration in isolation and again in the complete plan.
  const onlyT = withT310Floor(raw);
  assert.equal(onlyT.walls.length, raw.walls.length);
  assert.equal(onlyT.doors.length, raw.doors.length);
  const moved = onlyT.walls.filter((w, i) => w !== raw.walls[i]);
  assert.equal(moved.length, 2);
  assert.deepEqual(
    onlyT.doors.filter((d, i) => d !== raw.doors[i]),
    [door],
  );
  for (const w of moved) assert.deepEqual(f.walls[onlyT.walls.indexOf(w)], w);
  assert.deepEqual(area.points, raw.polygons.find((a) => a.id === t310).points);
  assert.ok(door.gFrame);
  assert.ok(
    f.walls.some((w) => near(w.b, door.a)) &&
      f.walls.some((w) => near(w.a, door.b)),
  );
  const ids = graph.nodes
    .filter((n) => n.walkingAdjustment === "t310")
    .map((n) => n.id);
  assert.equal(ids.length, 14);
  for (const e of graph.edges) {
    if (!e.eligible || (!ids.includes(e.from) && !ids.includes(e.to))) continue;
    const a = byId.get(e.from),
      b = byId.get(e.to);
    const p = a.position,
      q = b.position;
    const dist = Math.hypot(p[0] - q[0], p[1] - q[1]);
    assert.ok(Math.abs(dist - e.distanceMeters) < 0.00001);
    if (e.kind === "door") {
      assert.equal(e.id, t310Door.edge);
      assert.ok(
        near(
          p.map((x, i) => (x + q[i]) / 2),
          t310Door.centre,
        ),
      );
    } else if (a.areaId === t310) {
      assert.equal(b.areaId, t310);
      assert.ok(t310Fixtures.every((o) => !crosses(p, q, o.points)));
    } else assert.equal(a.areaId, tHall);
  }
  for (const [a, b] of [
    [t310, other],
    [other, t310],
  ]) {
    const r = findNavigationRoute(graph, a, b, options);
    assert.ok(r.ok && !r.partial && r.segments[0].tAisle);
    assert.ok(near((a === t310 ? r.start : r.end).point, t310Door.centre));
    assert.ok(
      !findNavigationRoute(graph, a, b, {
        ...options,
        blockedEdgeIds: [t310Door.edge],
      }).ok,
    );
  }
});

test("Both sides of the island reach the door. The scale, cabinets and sink are not walkable", () => {
  const safe = createRouteTrackingSurfaceGuard(raw);
  for (const o of t310Fixtures) {
    assert.ok(o.points.every((p) => inside(p, area)));
    const point = t310Point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
    assert.equal(safe(point, point, t310), false);
    assert.equal(
      findNavigationRoute(graph, pin(point), other, options).code,
      "location-connector-unavailable",
      o.type,
    );
  }
  for (const point of [
    [1.077, 0.66],
    [1.193, 1.975],
    [3.633, 1.11],
    [3.557, 2.046],
    [0.438, 3.546],
  ].map(t310Point)) {
    const r = findNavigationRoute(graph, pin(point), other, options);
    assert.ok(
      r.ok && !r.partial && r.edges.some((e) => e.id === t310Door.edge),
    );
    for (const [i, p] of r.segments[0].points.entries())
      if (i > 0)
        assert.ok(
          t310Fixtures.every(
            (o) => !crosses(r.segments[0].points[i - 1], p, o.points),
          ),
        );
  }
});

test("The plan and low 3D solids use the same fixture footprints without classroom furniture", () => {
  const group = createCampusInterior(raw);
  assert.ok(group.userData.observedRoomIds.includes(t310));
  assert.ok(!group.userData.roomIds.includes(t310));
  assert.equal(t310Plan(raw), null);
  assert.ok(t310Plan(f).every(Number.isFinite));
  assert.ok(t310Plan(f).length >= 16 * 24);
  const kit = withContactShadows(landmarkKit("interior"));
  assert.deepEqual(
    t310Interior(kit, f, () => {}),
    [t310],
  );
  const v = new THREE.Vector3(),
    m = new THREE.Matrix4();
  let count = 0;
  kit.finish().traverse((o) => {
    if (!o.isInstancedMesh || o.name === "Тени у пола") return;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const c = m.elements;
      // Ignore the high ducts and the lintel and jambs inside the wall.
      if (c[13] > 1.85 || c[14] > 7.61) continue;
      count++;
      for (let x of [min.x, max.x])
        for (let y of [min.y, max.y])
          for (let z of [min.z, max.z]) {
            v.set(x, y, z).applyMatrix4(m);
            assert.ok(
              t310Fixtures.some((a) => inside([v.x, v.z], a)),
              o.name + " " + i,
            );
          }
    }
  });
  assert.ok(count > 345);
});
