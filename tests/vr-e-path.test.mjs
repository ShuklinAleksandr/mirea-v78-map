import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  E_PATH,
  E_CLOSED_GATE,
  withEPath,
  withEPathFloor,
} from "../src/data/e-path.js";
import {
  eApproach,
  isOutsideJoin,
  createCheckpointMarks,
} from "../src/map/e-path.js";
import { geometryEvidence } from "../src/data/utils.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";

const { graph, floors, rawFloors, source } = load("v-78");
const floor = floors[2],
  raw = rawFloors[2],
  street = "v-78--floor-2--9y1";
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const corridor = graph.edges.filter((e) => e.id.startsWith(E_PATH + ":"));
const main = "v-78--floor-2--9yb",
  e = "v-78--floor-2--a9q";
const options = { floors, walkingFloors: floors };
const way = (from = main, to = e, extra = {}) =>
  findRoute(graph, from, to, { ...options, ...extra });
const gate = (g) => g.edges.find((e) => e.id === E_CLOSED_GATE);
const traverses = (r, id) => r.graphNodes.some((n) => n.areaId === id);

test("Е · the 2026 on-site link replaces only the obsolete gate, without changing either source plan", () => {
  assert.equal(gate(source).eligible, true);
  assert.equal(gate(graph).eligible, false);
  assert.equal(gate(graph).closedBy, "rtu-mirea-20518");
  assert.equal(graph.ePath.registered, true);
  assert.strictEqual(withEPath(graph), graph);
  assert.strictEqual(withEPathFloor(floor), floor);
  assert.equal(raw.outdoorPolygons.length, 3);
  assert.equal(floor.outdoorPolygons.length, 4);
  const added = eApproach(floor);
  assert.equal(added.kind, "outdoor");
  assert.equal(added.roomId, null);
  assert.equal(added.exteriorEligible, false);
  assert.match(geometryEvidence(added).label, /по схеме/);
  assert.ok(inside(added.center, added));
  assert.equal(
    raw.polygons.some((p) => p.id === E_PATH),
    false,
  );
  assert.deepEqual(floor.exteriorFootprints, raw.exteriorFootprints);
  assert.ok(way(main, street).ok);
  assert.ok(way(street, e).ok);
  assert.ok(!traverses(way(main, e), street));
  assert.equal(way(main, street).outdoorApproach, undefined);
});

test("Е · every new leg stays on registered open ground and the two joins are never modeled as doors", () => {
  const walls = floor.walls;
  assert.equal(corridor.length, 23);
  assert.equal(corridor.filter((e) => e.kind === "passage").length, 2);
  let length = 0;
  for (const edge of corridor) {
    const from = nodes.get(edge.from),
      to = nodes.get(edge.to);
    assert.ok(edge.bidirectional && edge.eligible && edge.preserveShape);
    assert.equal(edge.confidence, "schematic");
    assert.equal(edge.distanceMeters, edge.cost);
    assert.ok(edge.distanceMeters > 0);
    assert.equal(from.floorId, floor.id);
    assert.equal(to.floorId, floor.id);
    const d = Math.hypot(...from.position.map((v, i) => v - to.position[i]));
    assert.ok(Math.abs(edge.cost - d) < 1e-6);
    length += d;
    for (const n of [from, to]) {
      assert.equal(n.physicalLevel, null);
      const area = floor.polygons.find((a) => a.id === n.areaId);
      assert.equal(area.kind, "outdoor");
      assert.ok(inside(n.position, area));
    }
    for (let i = 0; i <= Math.ceil(d * 3); i++) {
      const p = from.position.map(
        (x, j) => x + ((to.position[j] - x) * i) / Math.ceil(d * 3),
      );
      assert.ok(
        floor.outdoorPolygons.some((a) => a.id !== street && inside(p, a)),
      );
      assert.ok(floor.footprints.some((a) => inside(p, a)));
    }
    for (const c of floor.exteriorFootprints)
      assert.ok(
        !segmentCrossesSurveyInterior(from.position, to.position, c.points),
      );
  }
  assert.ok(walls.length && length > 324 && length < 326);
});

test("Е · advancing both ways crosses the same doors, with physical turns and a schematic disclaimer", () => {
  const out = way(),
    back = way(e, main);
  assert.ok(out.ok && back.ok);
  for (const r of [out, back]) {
    assert.equal(r.distanceStatus, "registered-schematic");
    assert.match(r.durationModel, /07\.02\.2026/);
    assert.ok(
      r.horizontalDistanceMeters > 410 && r.horizontalDistanceMeters < 420,
    );
    assert.ok(r.edges.every((e) => e.id !== E_CLOSED_GATE));
    assert.deepEqual(r.edges.filter((e) => e.kind === "passage").length, 2);
    assert.equal(r.outdoorApproach.effectiveFrom, "2026-02-09");
    const steps = withCheckpointCues(r, graph, floors).steps;
    assert.ok(steps.some((s) => s.text.includes("КПП № 2")));
    assert.ok(steps.every((s) => !s.text.includes("КПП № 4")));
    assert.ok(steps.some((s) => s.text.includes("торец корпуса А")));
    assert.ok(
      steps.every(
        (s, i) =>
          !i || s.checkpoint.distance > steps[i - 1].checkpoint.distance,
      ),
    );
    for (const s of r.steps.filter(
      (s) => s.direction && s.environment === "outdoor",
    )) {
      const points = r.segments[0].points;
      const i = points.indexOf(s.position);
      const [x, z] = points[i],
        [u, v] = points[i - 1],
        [t, w] = points[i + 1];
      assert.equal(
        s.direction,
        (x - u) * (w - z) - (z - v) * (t - x) > 0 ? "right" : "left",
      );
    }
  }
  assert.deepEqual(
    out.edges.map((x) => x.id),
    back.edges.map((x) => x.id).reverse(),
  );
  assert.ok(
    out.steps.some(
      (s) => s.text === "Войдите в корпус Е" && s.environment === "indoor",
    ),
  );
  assert.ok(!back.steps.some((s) => s.text === "Войдите в корпус Е"));
});

test("Е · every reachable room uses the internal approach, never gate 4 or an automatic fallback through it", () => {
  let total = 0,
    exact = 0;
  for (const [id, room] of Object.entries(graph.rooms)) {
    if (room.building !== "Е" || room.kind !== "room") continue;
    total++;
    for (const [a, b] of [
      [main, id],
      [id, main],
    ]) {
      const r = findNavigationRoute(graph, a, b, options);
      assert.ok(r.ok && traverses(r, E_PATH), room.label);
      assert.ok(!r.edges.some((e) => e.id === E_CLOSED_GATE));
      assert.ok(!traverses(r, street));
      if (!r.firstLeg && !r.lastLeg) exact++;
    }
  }
  assert.equal(total, 44);
  assert.ok(exact >= 54);
  for (const edge of [
    "v-78:edge:15298",
    "v-78:edge:15296",
    corridor[1].id,
    corridor.at(-2).id,
    corridor[12].id,
  ]) {
    for (const [a, b] of [
      [main, e],
      [e, main],
    ]) {
      const o = { ...options, blockedEdgeIds: [edge] };
      assert.equal(findRoute(graph, a, b, o).ok, false);
      assert.equal(findNavigationRoute(graph, a, b, o).ok, false);
    }
  }
});

test("Е · partial starts on the approach do not restart at a different checkpoint", () => {
  const point = [-26, 101.787];
  const from = makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-78",
      floorId: floor.id,
      building: null,
      physicalLevel: null,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
  const r = findNavigationRoute(graph, from, e, options);
  assert.ok(r.ok && traverses(r, E_PATH));
  assert.ok(r.horizontalDistanceMeters < 300);
  assert.ok(r.steps.some((s) => s.text.includes("библиотекой")));
  assert.ok(!r.steps.some((s) => s.text.includes("Перед КПП")));
  assert.ok(!traverses(r, street));
  assert.equal(r.start.endpointKind, "user-location");
});

test("Е · guards reject a changed plan, changed graph and missing waypoints", () => {
  const a = { ...raw, source: { ...raw.source, svgSha256: "other" } };
  assert.strictEqual(withEPathFloor(a), a);
  const b = {
    ...raw,
    polygons: raw.polygons.map((p) =>
      p.id === street ? { ...p, points: p.points.slice(1) } : p,
    ),
  };
  assert.strictEqual(withEPathFloor(b), b);
  const c = { ...source, source: { ...source.source, geometrySha256: {} } };
  assert.strictEqual(withEPath(c), c);
  const d = withEPath({
    ...source,
    nodes: source.nodes.filter((n) => n.id !== corridor[0].from),
  });
  assert.equal(d.ePath.registered, false);
  assert.equal(gate(d).eligible, false);
  assert.equal(d.edges.filter((e) => e.id.startsWith(E_PATH + ":")).length, 0);
  assert.equal(findRoute(d, main, e, options).ok, false);
  assert.equal(findRoute(source, main, e, options).ok, true);
});

test("Е · registered gate stays an orientation mark in plan and 3D without a free-standing door frame", () => {
  const joins = floor.doors.filter((d) => isOutsideJoin(floor, d));
  assert.equal(joins.length, 2);
  assert.equal(isOutsideJoin(floor, { ...joins[0], a: [1, 2] }), false);
  const gateOutline = read("public/data/exterior-context.json").grounds.gate;
  for (const plan of [true, false]) {
    assert.equal(createCheckpointMarks(raw, plan), null);
    const item = createCheckpointMarks(floor, plan);
    assert.ok(inside(item.gate, gateOutline));
    assert.ok(Math.abs(item.closed[0] + 297.39) < 0.02);
    assert.ok(item.group.children.length <= 3);
    item.group.traverse((m) => {
      if (!m.geometry) return;
      assert.ok(m.isInstancedMesh);
      assert.ok(Array.from(m.instanceMatrix.array).every(Number.isFinite));
    });
  }
});
