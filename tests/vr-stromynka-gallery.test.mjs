import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  adminCorridor as area,
  adminPiers,
  adminDoors,
  archBays,
  adminWall,
  withAdminFloor,
  withAdminAccess,
} from "../src/data/stromynka-gallery.js";
import { withParadeAccess } from "../src/data/stromynka-main.js";
import {
  withStromynkaAccess,
  withStromynkaFloor,
} from "../src/data/stromynka-towers.js";
import {
  adminPlan,
  adminFootprints,
  updateAdminView,
} from "../src/map/stromynka-gallery.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
const { graph, floors, rawFloors, places, source } = load("s-20");
const floor = floors[2],
  raw = rawFloors[2],
  main = "s-20--floor-0--11j";
const ns = new Map(graph.nodes.map((n) => [n.id, n]));
const edges = new Map(graph.edges.map((e) => [e.id, e]));
const plan = floor.polygons.find((a) => a.id === area);
const walk = floor.walkClearances.filter((a) => a.areaId === area);
const route = (a, b, opt = {}) =>
  findNavigationRoute(graph, a, b, {
    floors: rawFloors,
    walkingFloors: rawFloors,
    ...opt,
  });
const len = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
const clear = (a, b) => walk.every((o) => !crosses(a, b, o.points));
const gate = (label) => adminDoors.find((d) => d.label === label);

test("Stromynka 029–032 · the four opposing pairs retain the common plan station and use the registered offsets", () => {
  assert.ok(floor.adminGallery && graph.adminGallery);
  assert.equal(archBays.length, 11);
  assert.equal(adminDoors.length, 11);
  for (const [a, b, d] of [
    ["304", "305а", -0.188],
    ["306", "307а", 0.091],
    ["312", "315", 2.236],
    ["314", "317", 0.059],
  ]) {
    const [x, y] = [gate(a), gate(b)];
    assert.ok(Math.abs(x.centre[1] - y.centre[1] - d) < 0.001);
    const q = [...x.original, ...y.original].reduce((s, p) => s + p[1] / 4, 0);
    assert.ok(Math.abs((x.centre[1] + y.centre[1]) / 2 - q) < 0.001);
  }
  assert.ok(
    gate("315").centre[1] < archBays.find((a) => a.number === 12).z &&
      gate("312").centre[1] > archBays.find((a) => a.number === 12).z,
  );
  for (const d of adminDoors) {
    const f = floor.doors.find((a) => a.id === d.id),
      e = edges.get(d.edge);
    assert.ok(e.eligible && e.bidirectional && f.adminFrame);
    assert.ok(Math.abs(len(f.a, f.b) - 1.04) < 0.00001);
    assert.deepEqual(f.sourceEndpoints, d.original);
    assert.deepEqual(f.a, d.opening.a);
    assert.deepEqual(f.b, d.opening.b);
    for (const p of [f.a, f.b]) {
      assert.ok(
        floor.walls.some((w) => len(w.a, p) < 0.00001 || len(w.b, p) < 0.00001),
      );
      assert.ok(!adminPiers.some((a) => inside(p, a)));
    }
    const p = ns.get(e.from),
      q = ns.get(e.to);
    assert.equal(p.kind, "door");
    assert.deepEqual(new Set([p.areaId, q.areaId]), new Set([area, d.room]));
    assert.ok(
      len(
        d.centre,
        p.position.map((v, i) => (v + q.position[i]) / 2),
      ) < 0.00001,
    );
    for (const [s, t] of [
      [main, d.room],
      [d.room, main],
    ]) {
      const r = route(s, t);
      assert.ok(
        r.ok && !r.partial && r.edges.some((x) => x.id === d.edge),
        d.label,
      );
      assert.ok(
        [r.segments.at(-1).points.at(-1), r.segments[0].points[0]].some(
          (v) => len(v, d.centre) < 0.00001,
        ),
      );
      const blocked = route(s, t, { blockedEdgeIds: [d.edge] });
      assert.ok(!blocked.ok || blocked.partial, d.label);
    }
  }
});

test("Stromynka 3 · sight lines through posts are inactive and the new lanes never enter an office", () => {
  assert.equal(walk.length, 22);
  const seed = graph.nodes.filter((n) => n.id.includes(":2t7:bay:"));
  assert.equal(seed.length, 33);
  assert.ok(
    seed.every(
      (n) =>
        inside(n.position, plan) &&
        n.areaId === area &&
        !n.roomId &&
        !n.sourcePosition,
    ),
  );
  const links = graph.edges.filter(
    (e) =>
      e.kind === "corridor" &&
      ns.get(e.from).areaId === area &&
      ns.get(e.to).areaId === area,
  );
  let stopped = 0,
    fresh = 0;
  for (const e of links) {
    const a = ns.get(e.from).position,
      b = ns.get(e.to).position;
    if (!e.eligible) {
      if (e.blockedBy === "stromynka-gallery") {
        assert.ok(!clear(a, b));
        stopped++;
      }
      continue;
    }
    assert.ok(clear(a, b), e.id);
    if (e.geometrySource !== "stromynka-gallery") continue;
    fresh++;
    assert.ok(e.bidirectional && Math.abs(len(a, b) - e.cost) < 0.000001);
    for (let j = 0; j <= 30; j++)
      assert.ok(
        inside(
          a.map((u, k) => u + ((b[k] - u) * j) / 30),
          plan,
        ),
        e.id,
      );
  }
  assert.equal(stopped, 222);
  assert.equal(fresh, 299);
});

test("Stromynka 3 · the 21 public-facing rooms have short, unbroken same-floor paths in all 420 directions", () => {
  const ends = [];
  for (const a of graph.nodes) {
    if (a.kind !== "door" || a.areaId !== area) continue;
    const e = graph.edges.find(
      (e) => e.kind === "door" && (e.from === a.id || e.to === a.id),
    );
    const other = ns.get(e.from === a.id ? e.to : e.from);
    if (
      !graph.rooms[other.areaId]?.label ||
      !places.some((p) => p.id === other.areaId)
    )
      continue;
    ends.push({ point: a.position, id: other.areaId });
  }
  assert.equal(ends.length, 21);
  for (const a of ends)
    for (const b of ends) {
      if (a === b) continue;
      const r = route(a.id, b.id);
      assert.ok(r.ok && !r.partial && !r.transitions.length);
      assert.equal(r.segments.length, 1);
      assert.ok(
        r.horizontalDistanceMeters < len(a.point, b.point) + 1.62,
        a.id + " → " + b.id,
      );
      const ps = r.segments[0].points;
      for (let i = 1; i < ps.length; i++) assert.ok(clear(ps[i - 1], ps[i]));
    }
});
test("Stromynka 029–032 · search by the sign and follow the same landmark to and from the threshold", () => {
  const rows = places.map((p) => presentPlaceIdentity(p));
  for (const [q, n, mark] of [
    ["Ректорат", "312", /жёлтой табличкой «Ректорат»/u],
    ["Учебно-методическое управление", "307а", /доски объявлений/u],
    ["Галерея портретов", "311", /напротив ряда портретов/u],
  ]) {
    const [p] = findNextPlaces(rows, { query: q, campusId: "s-20" });
    assert.equal(p.id, gate(n).room);
    assert.equal(p.label, n);
    assert.equal(p.physicalLevel, 3);
    assert.match(p.placeEvidence.scene, /^strominka-0(29|31|32)$/);
    const r = withCheckpointCues(route(main, p), graph, rawFloors);
    assert.match(r.steps.at(-1).text, mark);
    assert.match(
      withCheckpointCues(route(p, main), graph, rawFloors).steps[0].text,
      mark,
    );
    assert.ok(r.steps.some((s) => s.text.includes("белыми арками")));
  }
});
test("Stromynka 3 · plan and cutaway keep the pier footprints and hide the correct wall and leaves", () => {
  assert.equal(adminPlan(floor).length, 22 * 4 * 6);
  assert.equal(
    adminFootprints(floor).geometry.attributes.position.count,
    22 * 6,
  );
  assert.equal(adminPlan(raw), null);
  assert.equal(adminFootprints({ ...floor, polygons: [] }), null);
  for (const {
    points: [a, b],
    side,
  } of adminPiers)
    for (const [x, z] of [a, b]) assert.equal(adminWall(side, z), x);
  const model = createCampusInterior(raw);
  assert.ok(model.userData.observedRoomIds.includes(area));
  assert.ok(adminDoors.every((d) => !model.userData.roomIds.includes(d.room)));
  const h = { visible: true, children: [model] };
  const part = (x) => model.getObjectByName(x);
  const vault = part("Белые арки у ректората"),
    low = part("Панели и цоколи");
  assert.equal(vault.count, 9);
  const see = (x, y, navigation) =>
    updateAdminView(h, { x, y, z: -33 }, navigation);
  const east = part("Чётная сторона"),
    west = part("Нечётная сторона"),
    door = part("Полотна чётной стороны");
  see(-53, 2, false);
  assert.ok(east.visible && west.visible && vault.visible && door.visible);
  see(-58, 2, false);
  assert.ok(east.visible && !west.visible && !vault.visible && door.visible);
  see(-53, 2, true);
  assert.ok(!door.visible);
  see(-53, 8, true);
  assert.ok(
    !east.visible &&
      !west.visible &&
      !vault.visible &&
      !door.visible &&
      low.scale.y < 0.6,
  );
  see(-53, 2, false);
  assert.equal(low.scale.y, 1);
  assert.ok(door.visible && vault.visible);
});
test("Stromynka 3 · preserve source and reject a different outline, poster room, gate, entrance or edge", () => {
  assert.equal(withAdminAccess(graph), graph);
  assert.equal(withAdminAccess(source), source);
  assert.equal(withAdminFloor(floor), floor);
  assert.equal(raw.adminGallery, undefined);
  assert.ok(!raw.doors.some((d) => d.adminFrame));
  const d = gate("312");
  for (const edit of [
    (g) => (g.edges.find((e) => e.id === d.edge).eligible = false),
    (g) => (g.nodes.find((n) => n.id === d.ends[0][0]).position[1] += 0.124),
    (g) => g.nodes.push({ ...g.nodes[0], id: "s-20:floor-2:2t7:bay:2" }),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.ok(!withStromynkaAccess(withParadeAccess(g)).adminGallery);
  }
  for (const edit of [
    (f) => (f.polygons.find((a) => a.id === area).points[0][1] += 0.2),
    (f) => (f.polygons.find((a) => a.id === d.room).label = "other"),
    (f) => (f.doors.find((a) => a.id === d.id).b[1] += 0.09),
  ]) {
    const f = structuredClone(raw);
    edit(f);
    assert.ok(!withStromynkaFloor(f).adminGallery);
  }
});
