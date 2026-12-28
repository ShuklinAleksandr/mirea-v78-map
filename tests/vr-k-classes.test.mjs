import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  kClasses,
  withKClassesAccess,
  withKClassesFloor,
} from "../src/data/k-classes.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { findPlaces } from "../src/data/place-search.js";
import { kClassesPlan, kClassesInterior } from "../src/map/k-classes.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { updateClassroomDetails } from "../src/map/classroom-detail.js";

const { source, places, graph, rawFloors, floors } = load("v-86");
const raw = rawFloors[1],
  f = floors[1],
  corridor = f.id + "-area-116";
const byId = new Map(graph.nodes.map((n) => [n.id, n]));
const entrance = "v-86--floor-3--2ni";
const [plain, pc] = kClasses;
const route = (a, b, blockedEdgeIds = []) =>
  findNavigationRoute(graph, a, b, {
    floors: rawFloors,
    walkingFloors: rawFloors,
    blockedEdgeIds,
  });
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building: "К",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const words = (a, b) =>
  withCheckpointCues(route(a, b), graph, rawFloors)
    .steps.map((s) => s.text)
    .join(" ");
test("К-112 and К-113 require both intact rooms, the shared corridor, original wall ends and the active paired doors", () => {
  assert.ok(f.kClasses && graph.kClasses);
  assert.equal(withKClassesFloor(f), f);
  assert.equal(withKClassesAccess(graph), graph);
  assert.equal(withKClassesFloor(raw), withKClassesFloor(raw));
  assert.equal(withKClassesAccess(source), withKClassesAccess(source));
  for (const edit of [
    (h) => (h.polygons.find((a) => a.id === corridor).points[0][0] += 0.001),
    (h) => (h.polygons.find((a) => a.id === plain.id).label = "К-111"),
    (h) => (h.doors.find((d) => d.id === pc.threshold.id).b[0] += 0.001),
    (h) => h.walls.push(h.walls.find((w) => near(w.a, plain.original[0]))),
    (h) => (h.walls.find((w) => near(w.b, pc.original[1])).a[1] += 0.001),
  ]) {
    const h = structuredClone(raw);
    edit(h);
    assert.equal(withKClassesFloor(h), h);
  }
  for (const edit of [
    (g) => (g.source.geometrySha256[f.id] = "other"),
    (g) =>
      (g.nodes.find((n) => n.id === plain.walk.prefix + "anchor").position[0] +=
        0.001),
    (g) =>
      (g.nodes.find((n) => n.id === pc.threshold.ends[0][0]).position[1] +=
        0.001),
    (g) =>
      (g.edges.find((e) => e.id === pc.threshold.edge).bidirectional = false),
    (g) =>
      (g.edges.find((e) => e.id === plain.threshold.edge).eligible = false),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.equal(withKClassesAccess(g), g);
  }
});

test("Both thresholds move toward the screen end of the wall, preserving the original partition, room and door IDs", () => {
  const h = withKClassesFloor(raw);
  assert.equal(h.walls.length, raw.walls.length);
  assert.equal(h.walls.filter((w, i) => w !== raw.walls[i]).length, 4);
  assert.equal(h.doors.filter((d, i) => d !== raw.doors[i]).length, 2);
  for (const [r, point] of [
    [plain, [-5.36931, 6.976292]],
    [pc, [15.775146, 7.0755]],
  ]) {
    const t = r.threshold,
      d = f.doors.find((d) => d.id === t.id);
    assert.ok(d.kClass && d.gFrame);
    assert.ok(near(t.centre, point));
    assert.ok(near(d.a, t.opening.a) && near(d.b, t.opening.b));
    assert.ok(
      f.walls.some((w) => near(w.a, d.a) && near(w.b, r.a)) &&
        f.walls.some((w) => near(w.b, d.b) && near(w.a, r.b)),
    );
    assert.ok(
      Math.abs(Math.hypot(d.b[0] - r.b[0], d.b[1] - r.b[1]) - 0.12) < 1e-6,
    );
    assert.deepEqual(
      f.polygons.find((a) => a.id === r.id).points,
      raw.polygons.find((a) => a.id === r.id).points,
    );
    for (const [a, b] of [
      [r.id, entrance],
      [entrance, r.id],
    ]) {
      const path = route(a, b);
      assert.ok(path.ok && !path.partial);
      assert.ok(near((a === r.id ? path.start : path.end).point, point));
      assert.ok(path.edges.some((e) => e.id === t.edge));
      assert.ok(!route(a, b, [t.edge]).ok);
    }
  }
});

test("The new aisles are entirely inside each room. No chord traverses the return wall, lectern or seats", () => {
  const ids = new Set(
    graph.nodes
      .filter((o) => o.walkingAdjustment === "k-classes")
      .map((o) => o.id),
  );
  assert.equal(ids.size, 34);
  assert.deepEqual(
    graph.edges
      .filter((o) => o.blockedBy === "k-classes")
      .map((o) => o.id.split(":").at(-1)),
    ["1077", "1211", "7099", "7142"],
  );
  for (const e of graph.edges) {
    if (!e.eligible || (!ids.has(e.from) && !ids.has(e.to))) continue;
    const a = byId.get(e.from),
      b = byId.get(e.to);
    const p = a.position,
      q = b.position;
    assert.ok(
      Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - e.distanceMeters) <
        0.00001,
    );
    if (e.kind === "door") {
      const r = kClasses.find((r) => e.id === r.threshold.edge);
      assert.ok(
        r &&
          near(
            p.map((x, i) => (x + q[i]) / 2),
            r.threshold.centre,
          ),
      );
      continue;
    }
    assert.equal(a.areaId, b.areaId);
    if (a.areaId === corridor) continue;
    const r = kClasses.find((r) => r.id === a.areaId);
    assert.ok(r.fixtures.every((o) => !crosses(p, q, o.points)));
  }
});

test("Starting at either aisle reaches the hall. An occupied pin cannot be snapped through a bench or wall", () => {
  const safe = createRouteTrackingSurfaceGuard(raw);
  for (const r of kClasses) {
    const area = f.polygons.find((a) => a.id === r.id);
    for (const o of r.fixtures) {
      assert.ok(o.points.every((p) => inside(p, area)));
      const p = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
      assert.equal(safe(p, p, r.id), false);
      assert.equal(
        route(pin(p), entrance).code,
        "location-connector-unavailable",
        o.role,
      );
    }
    for (const p of [
      [0.47, r.depth * 0.298],
      [0.47, r.depth * 0.594],
      [6.62, 0.68],
      [5.52, 3.985],
      [6.527, r.depth - 0.439],
    ].map(r.point)) {
      const path = route(pin(p), entrance);
      assert.ok(
        path.ok &&
          !path.partial &&
          path.edges.some((e) => e.id === r.threshold.edge),
        String(p),
      );
      for (const [i, q] of path.segments[0].points.entries())
        if (i)
          assert.ok(
            r.fixtures.every(
              (o) => !crosses(path.segments[0].points[i - 1], q, o.points),
            ),
          );
    }
  }
});

test("Opposite approaches point to the correct classroom, without sending students onto stairs 5793 or 5794", () => {
  const a = plain.id,
    b = pc.id,
    items = places.map((p) => presentPlaceIdentity(p));
  for (const [q, id, scene, desc] of [
    ["общая учебная аудитория К-112", a, "itht-018", /три ряда светлых/],
    ["компьютерный класс К-113", b, "itht-015", /компьютеры/],
  ]) {
    const [match] = findPlaces(items, { query: q });
    assert.equal(match.id, id);
    assert.equal(match.placeEvidence.scene, scene);
    assert.match(placeDescription(match), desc);
  }
  assert.match(words(entrance, a), /направо в коридор к К-112.*К-111/);
  assert.match(words(a, entrance), /налево вдоль галереи к К-106/);
  assert.match(
    words(entrance, b),
    /налево в сторону К-113.*на углу рядом с мужским туалетом/,
  );
  assert.match(words(b, entrance), /коридору со скамейками/);
  assert.match(
    words(a, b),
    /налево и идите прямо мимо входов на лестничную площадку.*К-113/,
  );
  assert.match(
    words(b, a),
    /направо и идите прямо мимо входов на лестничную площадку.*К-112/,
  );
  for (const [from, to] of [
    [a, b],
    [b, a],
  ]) {
    const r = route(from, to);
    assert.ok(r.ok && !r.partial);
    assert.equal(r.segments.length, 1);
    assert.deepEqual(
      new Set(r.nodes.map((n) => n.areaId)),
      new Set([a, b, corridor]),
    );
    assert.ok(r.edges.every((e) => e.kind !== "stairs"));
  }
});

test("Shared layout draws 36 desks. All 20 screens are in К-113. Neither 3D assembly fills either entrance", () => {
  const group = createCampusInterior(raw);
  const kit = withContactShadows(landmarkKit("interior"));
  assert.deepEqual(kClassesInterior(kit, f), [plain.id, pc.id]);
  assert.deepEqual(kClassesPlan(raw), []);
  const plan = kClassesPlan(f);
  assert.ok(plan.every(Number.isFinite));
  assert.equal(plan.length, 2 * (18 + 4) * 24 + 20 * 12);
  const boxes = kit.finish().getObjectByName("box-stone");
  const m = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    c = new THREE.Color();
  const sample = new THREE.Box3();
  for (const r of kClasses) {
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    let desks = 0,
      monitors = 0,
      seats = 0;
    const t = r.threshold;
    const door = new THREE.Box3(
      new THREE.Vector3(t.opening.a[0] + 0.03, 0.024, t.centre[1] - 0.58),
      new THREE.Vector3(t.opening.b[0] - 0.031, 1.81, t.centre[1] + 0.05),
    );
    for (let i = 0; i < boxes.count; i++) {
      boxes.getMatrixAt(i, m);
      v.setFromMatrixPosition(m);
      if (v.x < r.x - 0.29 || v.x > r.x + r.length + 0.1) continue;
      sample.min.setScalar(-0.5);
      sample.max.setScalar(0.5);
      sample.applyMatrix4(m);
      assert.ok(!door.intersectsBox(sample), "blocked door " + t.id + " " + i);
      boxes.getColorAt(i, c);
      const color = c.getHex();
      if (color === 0xe0caa9 && sample.max.z - sample.min.z < 1) desks++;
      else if (color === 0x22283c) monitors++;
      else if ([0x567fa4, 0xc95b36].includes(color) && v.y < 0.46) seats++;
      else continue;
      const bank = r.fixtures.find(
        (o) => ["desks", "teacher"].includes(o.role) && inside([v.x, v.z], o),
      );
      assert.ok(bank);
      assert.ok(sample.min.x >= bank.x + r.x && sample.max.x <= bank.u + r.x);
      assert.ok(sample.min.z >= bank.z + r.z && sample.max.z <= bank.v + r.z);
    }
    assert.deepEqual([desks, seats, monitors], [18, 37, r === pc ? 20 : 0]);
  }
  // The courtyard and winter variants share this budget at all viewpoints.
  for (const p of [
    ...kClasses,
    { x: -20, z: 55 },
    { x: 88, z: 4 },
    { x: 0, z: -45 },
  ]) {
    updateClassroomDetails(group, p);
    let count = 0;
    group.traverse((o) => {
      if (o.isInstancedMesh)
        count +=
          (o.count *
            (o.geometry.index?.count ?? o.geometry.attributes.position.count)) /
          3;
    });
    assert.ok(count <= 116000);
  }
});
