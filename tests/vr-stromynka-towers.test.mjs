import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { findRoute } from "../src/data/routing.js";
import { getFloorMarkers, resolveRoom } from "../src/data/utils.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { routeStackOffsets } from "../src/map/stack-registration.js";
import {
  getMapStairMarkers,
  resolveStairTarget,
  createStaircase,
  getStairRoutePaths,
} from "../src/map/stairs.js";
import { withParadeAccess, paradeEdge } from "../src/data/stromynka-main.js";
import {
  withStromynkaFloor,
  withStromynkaAccess,
  stromynkaTransition,
} from "../src/data/stromynka-towers.js";
import { crossingIds } from "../src/data/stromynka-crossings.js";
const { graph, floors, rawFloors, source, places } = load("s-20");
const floor = (id) => rawFloors.find((f) => f.id === id);
const id = (s) =>
  Object.keys(graph.rooms).find((n) => n.endsWith("--" + s)) || s;
const p = (s) =>
  typeof s === "object" ? s : places.find((n) => n.id === id(s)) || id(s);
const trip = (a, b, opts = {}) => {
  const r = withCheckpointCues(
    findNavigationRoute(graph, p(a), p(b), {
      walkingFloors: rawFloors,
      floors: rawFloors,
      ...opts,
    }),
    graph,
    rawFloors,
  );
  assert.ok(
    r.ok && !r.partial,
    JSON.stringify([a.id || a, b.id || b, r.code, r.partial]),
  );
  return r;
};
const up23 = "s-20:stairs:main:2-3",
  up34 = "s-20:stairs:main:3-4";
const ids = (r) => r.transitions.map((t) => t.sourceEdgeId);
const levels = (r) => r.segments.map((s) => Number(s.floorId.at(-1)));
const cues = (r) => r.steps.map((s) => s.text).join(" / ");
const markers = rawFloors
  .flatMap((f) => getMapStairMarkers(f))
  .filter((m) => m.stromynkaShaft);
const T = (number) => "s-20:edge:" + number;

test("The four stair names bind exactly to reviewed gates in map, search and saved links", () => {
  assert.equal(markers.length, 19);
  const all = stairSearchRecords(places, rawFloors, "s-20");
  for (const [query, count] of [
    ["главная лестница", 5],
    ["продолжение главной лестницы", 3],
    ["ректорская", 6],
    ["вкусная", 4],
    ["бета лестница", 6],
    ["лестница бета", 6],
  ]) {
    for (const index of [all, places]) {
      const rows = findNextPlaces(index, { query, campusId: "s-20" });
      assert.equal(new Set(rows.map((r) => r.id)).size, count, query);
      assert.ok(rows.every((r) => r.kind === "stairs"));
    }
  }
  for (const m of markers) {
    const src = floor(m.floorId);
    assert.equal(resolveRoom(src, m.id).shaftId, m.shaftId);
    assert.ok(m.siteLocation);
    assert.equal(stairEndpointCandidates(graph, m).length, 1, m.id);
    assert.equal(m.targets.length, m.stairDirection ? 1 : 2);
    for (const t of m.targets) {
      const dest = floor(t.floorId);
      const paired = resolveStairTarget(m, src, dest, t);
      assert.ok(paired, m.id);
      assert.equal(paired.shaftId, m.shaftId);
      assert.deepEqual(paired.center, t.center);
      const back = paired.targets.find(
        (q) => q.floorId === src.id && q.sourceId === t.sourceId,
      );
      assert.equal(resolveStairTarget(paired, dest, src, back).id, m.id);
      for (const incorrect of [
        { ...t, sourceId: "another" },
        { ...t, center: m.center },
        { ...t, floorId: m.floorId },
      ])
        assert.equal(resolveStairTarget(m, src, dest, incorrect), null);
      const route = trip(m, paired);
      assert.equal(route.transitions.length, 1);
      assert.equal(route.transitions[0].stromynkaShaft, m.stromynkaShaft);
      assert.equal(
        route.transitions[0].stairDirection,
        Math.sign(dest.level - src.level),
      );
      assert.equal(route.horizontalDistanceMeters, 0);
      assert.equal(route.distanceMeters, null);
      assert.ok(
        !getStairRoutePaths(route, src, 4).some(
          (path) => path.sourceEdgeId === ids(route)[0],
        ),
      );
    }
  }
});

test("The upper main gate is a two-way stair symbol at 3 and a level choice at 2, not a second mirror stair", () => {
  const upper = markers.filter((m) => m.stromynkaShaft === "main");
  assert.deepEqual(
    upper.map((m) => m.targets.map((t) => t.floorId.at(-1))),
    [["3"], ["2", "4"], ["3"]],
  );
  for (const m of upper) {
    const view = createStaircase(m, floor(m.floorId));
    assert.equal(view.userData.geometryStatus, "source-marker-only");
    assert.ok(view.children.length >= 2);
    assert.ok(!m.shape && !m.layoutId);
  }
  const route = trip("11j", "3bp");
  assert.deepEqual(levels(route), [1, 2, 3, 4]);
  assert.deepEqual(ids(route), [paradeEdge, up23, up34]);
  const { nodes } = route.segments[1];
  assert.ok(nodes.every((n) => n.areaId === "s-20-floor2-area-40"));
  assert.ok(nodes.at(-1).position[0] - nodes[0].position[0] > 5);
  assert.equal(route.segments[2].nodes.length, 1);
  assert.match(
    cues(route),
    /к зеркалу.*Пересеките холл.*на 3 этаж.*на 4 этаж.*направо.*402.*налево.*411/,
  );
  assert.equal(
    route.steps.filter((s) => s.kind === "turn" && s.floorId === "s-20-floor4")
      .length,
    0,
  );
  assert.ok(route.horizontalDistanceMeters < 41);
  const back = trip("3bp", "11j");
  assert.deepEqual(ids(back), ids(route).reverse());
  assert.match(
    cues(back),
    /Пересеките холл к спуску.*к зеркалу.*направо к турникетам/,
  );
  for (const r of [route, back]) {
    const offsets = routeStackOffsets(rawFloors, r);
    assert.equal(offsets.size, 4);
    for (const t of r.transitions.filter((t) => t.stromynkaShaft)) {
      const a = offsets.get(t.fromFloorId),
        b = offsets.get(t.toFloorId);
      for (const i of [0, 1])
        assert.ok(Math.abs(t.point[i] + a[i] - t.targetPoint[i] - b[i]) < 1e-6);
    }
  }
});

test("The signed 338 itinerary takes a single staircase with a short walk across the hall, with a bounded alternative", () => {
  for (const [a, b] of [
    ["11j", "2ud"],
    ["2ud", "11j"],
  ]) {
    const r = trip(a, b);
    const reverse = b === "11j";
    assert.deepEqual(ids(r), reverse ? [up23, paradeEdge] : [paradeEdge, up23]);
    const label = reverse ? "налево" : "направо";
    assert.ok(cues(r).includes("У кабинета 327 поверните " + label));
    assert.ok(cues(r).includes("у вкусной лестницы поверните " + label));
    assert.ok(!/дверь 15[578]|дверь 160/.test(cues(r)));
    assert.equal(r.diagnostics.stairPreferencePenalty, 0);
    const shortest = trip(a, b, { preferStaircase: false });
    assert.ok(ids(shortest).includes(T(2724)));
    assert.ok(
      r.diagnostics.routingCost <= shortest.diagnostics.routingCost + 5,
    );
    const blocked = trip(a, b, { blockedEdgeIds: [up23] });
    assert.ok(!ids(blocked).includes(up23) && ids(blocked).includes(T(2724)));
    assert.equal(blocked.diagnostics.stairPreferencePenalty, 5);
    assert.equal(
      findRoute(graph, id(a), id(b), { withoutStairs: true }).code,
      "accessibility-unverified",
    );
  }
});

test("Two public corridor seams and the identified beta opening are independently closable", () => {
  const f = floors[2],
    raw = rawFloors[2];
  assert.ok(f.stromynkaPassages && graph.stromynkaPassages);
  assert.equal(f.walls.length, raw.walls.length - 1);
  assert.equal(f.doors.length, raw.doors.length + 1);
  const opening = f.doors.find((d) => d.id === crossingIds[2]);
  assert.equal(opening.outerAreaId, "s-20-floor3-area-135");
  assert.equal(opening.innerAreaId, "s-20-floor3-area-28");
  for (const [n, pair] of [
    ["327", ["2u9", "2ud"]],
    ["383", ["2ud", "2sg"]],
    ["beta", ["2sg", "3cs"]],
  ]) {
    const key = "s-20:floor-2:crossing:" + n;
    for (const [a, b] of [pair, pair.slice().reverse()]) {
      const r = trip(a, b);
      assert.ok(r.edges.some((e) => e.id === key));
      if (n === "beta") {
        assert.deepEqual(ids(r), [T(2728)]);
        assert.ok(r.horizontalDistanceMeters < 30);
        assert.match(cues(r), /383/);
        assert.match(cues(r), /холл у актового|Зал актовый/);
      } else assert.deepEqual(levels(r), [3]);
      if (n === "383") {
        // Cutting this seam isolates 362 and the other rooms in its wing.
        assert.equal(
          findNavigationRoute(graph, p(a), p(b), { blockedEdgeIds: [key] })
            .code,
          "no-path",
        );
        continue;
      }
      const alternate = trip(a, b, { blockedEdgeIds: [key] });
      assert.ok(alternate.edges.every((e) => e.id !== key));
      assert.ok(alternate.transitions.length > r.transitions.length);
    }
  }
});

test("Nineteen newly reached endpoints use the existing doors beyond 383 in either direction", () => {
  const branch = [
    "2sb",
    "2sg",
    "2sn",
    "2sv",
    "2sw",
    "2t1",
    "2t5",
    "2tw",
    "2tx",
    "2ui",
    "2uj",
    "2uq",
    "2ur",
    "2vd",
    "2w0",
    "2w1",
    "2w5",
    "2wh",
    "2wi",
  ];
  const previous = new Set(
    source.edges
      .filter((e) => e.kind === "door" && e.eligible)
      .map((e) => e.id),
  );
  for (const b of branch) {
    for (const [a, t] of [
      ["11j", b],
      [b, "11j"],
    ]) {
      const r = trip(a, t);
      assert.ok(r.edges.some((e) => e.id === crossingIds[1]));
      assert.ok(
        r.edges.some(
          (e) =>
            previous.has(e.id) &&
            (e.from.includes(":" + b + ":") || e.to.includes(":" + b + ":")),
        ),
        b,
      );
      assert.equal(r[b === a ? "start" : "end"].roomId, id(b));
    }
  }
  for (const b of ["2u0", "2uv", "2vb"]) {
    for (const [a, t] of [
      ["11j", b],
      [b, "11j"],
    ]) {
      const r = findNavigationRoute(graph, id(a), id(t));
      assert.ok(r.ok && r.partial);
      assert.notEqual(r[b === a ? "start" : "end"].roomId, id(b));
    }
  }
});

test("Opposite fourth-floor wings require a descent and a second flight", () => {
  for (const [from, to] of [
    ["3bp", "3cs"],
    ["3cs", "3bp"],
  ]) {
    const r = trip(from, to);
    assert.deepEqual(levels(r), [4, 3, 4]);
    assert.deepEqual(
      ids(r),
      from === "3bp" ? [T(2727), T(2728)] : [T(2728), T(2727)],
    );
    assert.match(cues(r), /бета-лестниц/);
    assert.match(cues(r), /ректорской лестниц/);
    const first = r.transitions[0],
      last = r.transitions[1];
    assert.equal(first.stairDirection, -1);
    assert.equal(last.stairDirection, 1);
    assert.notEqual(first.nextLanding, last.landing);
    assert.equal(routeStackOffsets(rawFloors.slice(2), r).size, 2);
  }
  const route = trip("11j", "3cs");
  assert.deepEqual(ids(route), [paradeEdge, T(2725), T(2728)]);
  assert.match(
    cues(route),
    /285.*бета-лестнице.*Останьтесь на лестничной площадке/,
  );
  assert.equal(
    route.segments[2].nodes.every((n) => n.areaId === "s-20-floor3-area-28"),
    true,
  );
  for (const marker of markers.filter((m) => m.stromynkaShaft === "cafe")) {
    assert.ok(
      marker.level <= 3 &&
        marker.targets.every((t) => !t.floorId.endsWith("4")),
    );
  }
});

test("Stale gate outlines, moved nodes, closures and changed portal references fail closed", () => {
  for (const change of [
    (f) => (f.source.svgSha256 = "next"),
    (f) =>
      (f.polygons.find((p) => p.id.endsWith("area-36")).points[0][0] += 0.01),
    (f) => f.transitions.push({ id: up34, kind: "stairs", position: [0, 0] }),
    (f) => (f.buildingLevels.Основной = 1),
  ]) {
    const legacy = structuredClone(rawFloors[2]);
    change(legacy);
    assert.equal(legacy, withStromynkaFloor(legacy));
  }
  const shifted = structuredClone(rawFloors[2]);
  shifted.walls = shifted.walls.filter((w) => w.a[0] !== 50.383);
  assert.ok(!withStromynkaFloor(shifted).stromynkaPassages);
  for (const change of [
    (g) => (g.source.geometrySha256["s-20-floor3"] = "new"),
    (g) => (g.nodes.find((n) => n.id.endsWith("2t7:n5")).position[1] += 0.01),
    (g) => g.edges.push({ id: up34, kind: "stairs", eligible: false }),
  ]) {
    const g = structuredClone(withParadeAccess(source));
    change(g);
    assert.equal(withStromynkaAccess(g), g);
  }
  for (const change of [
    (g) => (g.nodes.find((n) => n.id.endsWith("2vy:n3")).position[0] += 0.01),
    (g) => g.edges.push({ id: crossingIds[1], eligible: false }),
    (g) =>
      g.edges.push({
        id: "existing",
        from: "s-20:floor-2:2vy:n3",
        to: "s-20:floor-2:2sy:n0",
        eligible: false,
      }),
  ]) {
    const g = structuredClone(withParadeAccess(source));
    change(g);
    assert.ok(!withStromynkaAccess(g).stromynkaPassages);
  }
  const node = (k) => graph.nodes.find((n) => n.id === k);
  for (const e of graph.edges.filter((e) =>
    [up34, T(2721), T(2722), T(2723)].includes(e.id),
  )) {
    const a = node(e.from),
      b = node(e.to);
    assert.equal(
      stromynkaTransition(graph, { ...e, sourceId: "other" }, a, b),
      undefined,
    );
    assert.equal(
      stromynkaTransition(graph, e, a, { ...b, position: a.position }),
      undefined,
    );
  }
  for (const f of floors) assert.equal(withStromynkaFloor(f), f);
  assert.equal(withStromynkaAccess(graph), graph);
  assert.ok(
    !source.stromynkaUpper && rawFloors.every((f) => !f.stromynkaUpper),
  );
});
