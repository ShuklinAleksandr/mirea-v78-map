import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { setWalkwayHeight } from "../src/map/indoor-scale.js";
import {
  printedApproaches,
  thresholdPlan,
} from "../src/map/pirogovskaya-thresholds.js";
const { graph, floors, rawFloors, places } = load("mp-1");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const id = (name) => places.find((p) => p.label === name).id;
const run = (a, b, blockedEdgeIds = []) =>
  findRoute(graph, a, b, { floors, blockedEdgeIds });
const pin = (f, point) =>
  makeCurrentRouteEndpoint({
    source: "manual",
    floorEvidence: "manual",
    campusId: graph.campusId,
    floorId: f.id,
    physicalLevel: f.level,
    point,
    timestamp: Date.now(),
  }).endpoint;
test("MP-1 · all 237 printed approach points share one archive symbol, wall, room, corridor and manual stop", () => {
  const source = readFileSync(
    new URL("../scripts/mp1-thresholds.tsv", import.meta.url),
  );
  assert.equal(
    createHash("sha256").update(source).digest("hex"),
    graph.source.thresholdsSha256,
  );
  assert.deepEqual(
    floors.map((f) => f.printedThresholds.length),
    [49, 47, 46, 38, 38, 19],
  );
  const strokes = new Set(),
    targets = new Set();
  for (const [i, f] of floors.entries()) {
    const raw = rawFloors[i];
    for (const t of f.printedThresholds) {
      const key = t.stroke,
        room = graph.rooms[t.roomId];
      const mark = raw.polygons.find((p) => p.id === key);
      assert.equal(mark.kind, "circulation", key);
      assert.equal(mark.points.length, 4, key);
      const choice = room.thresholds.find((v) => v.stroke === key);
      assert.deepEqual(t.point, choice.point, key);
      const end = nodes.get(choice.nodeId);
      assert.deepEqual(t.stop, end.position, key);
      assert.equal(end.floorId, f.id);
      const area = graph.floors[f.id].walkAreas.find(
        (v) => v.id === end.areaId,
      );
      assert.ok(inside(t.stop, area), key);
      assert.ok(
        t.normal.reduce((a, u, i) => a + u * (t.stop[i] - t.front[i]), 0) > 0.3,
        key,
      );
      const back = t.point.map((v, j) => v - 0.08 * t.normal[j]);
      assert.ok(
        f.polygons.some(
          (p) =>
            (p.id === t.roomId || p.roomId === t.roomId) && inside(back, p),
        ),
        key,
      );
      const start = pin(f, t.stop);
      const route = run(start, t.roomId);
      assert.ok(route.ok && route.sharedApproach, key);
      assert.equal(route.steps.length, 1);
      assert.equal(route.distanceMeters, null);
      assert.deepEqual(route.end.point, t.stop);
      strokes.add(key);
      targets.add(t.roomId);
    }
  }
  assert.equal(strokes.size, 237);
  assert.equal(targets.size, 230);
  assert.equal(graph.stats.printedApproaches, 237);
});
test("The plan and cutaway use the same corridor face, including deep entries, isolated buildings and lowered walls", () => {
  for (const f of floors) {
    const entries = f.printedThresholds;
    const mesh = printedApproaches(f);
    assert.ok(mesh.isInstancedMesh);
    assert.equal(
      mesh.count,
      entries.reduce((n, t) => n + (t.width > 1 ? 8 : 7), 0),
    );
    assert.equal(thresholdPlan(f).length, entries.length * 18);
    for (const active of [true, false, true, false]) {
      setWalkwayHeight([mesh], active);
      assert.equal(mesh.scale.y, active ? 0.64 : 1);
      assert.equal(mesh.position.y, 0);
    }
    const blank = { ...f, polygons: [] };
    assert.equal(printedApproaches(blank), null);
    assert.equal(thresholdPlan(blank), null);
    const onlyA = {
      ...f,
      polygons: f.polygons.filter((p) => p.building === "А"),
    };
    assert.equal(
      thresholdPlan(onlyA).length,
      entries.filter((t) => graph.rooms[t.roomId].building === "А").length * 18,
    );
  }
  const deep = floors[4].printedThresholds.find(
    (t) => t.roomId === id("А-438"),
  );
  assert.ok(deep.front[1] < deep.point[1] - 2.4);
});
const alternatives = [
  ["А-113", "А-111", "А-116"],
  ["А-200", "А-220а", "А-210"],
  ["А-300", "А-320", "Ка-311"],
  ["А-301", "А-360", "А-350"],
  ["А-401", "А-460", "А-451"],
  ["А-422", "А-447", "А-421"],
  ["А-456", "А-454", "А-413"],
];
test("MP-1 · both sides of seven two-entry rooms are distinct choices in either direction and never a shortcut", () => {
  for (const [name, left, right] of alternatives) {
    const room = id(name),
      used = new Set();
    for (const x of [left, right]) {
      const a = run(id(x), room),
        b = run(room, id(x));
      assert.deepEqual(a.end.point, b.start.point, name);
      assert.ok(a.steps.at(-1).text.includes("со стороны " + x), name);
      assert.ok(b.steps[0].text.includes("со стороны " + x), name);
      used.add(a.graphNodes.at(-1).id);
    }
    assert.equal(used.size, 2, name);
    const through = run(id(left), id(right));
    assert.ok(
      through.ok && through.edges.every((e) => e.kind !== "door"),
      name,
    );
    for (const e of through.edges)
      assert.ok(!used.has(e.from) || !used.has(e.to), name);
  }
  const a = id("А-454"),
    b = id("А-456");
  const first = run(a, b);
  const closure = [first.edges.at(-1).id];
  const other = run(a, b, closure),
    reverse = run(b, a, closure);
  assert.ok(other.ok && reverse.ok);
  assert.deepEqual(reverse.start.point, other.end.point);
  assert.notDeepEqual(first.end.point, other.end.point);
  assert.match(other.steps.at(-1).text, /А-413/);
  assert.match(reverse.steps[0].text, /А-413/);
  assert.equal(run(a, b, [...closure, other.edges.at(-1).id]).code, "no-path");
});
test("Four former proxies, distinct basement ends and short approaches have independent corridor stops", () => {
  for (const name of ["А-035а", "А-438", "А-521", "А-115а"]) {
    const room = graph.rooms[id(name)];
    assert.equal(room.endpointKind, "schematic-approach");
    assert.equal(room.thresholds.length, 1);
    assert.ok(!room.viaRoomId);
  }
  assert.ok(run(id("А-010"), id("А-006")).end.point[0] > 1);
  assert.ok(!run(id("Б-012"), id("Б-013")).sharedApproach);
  for (const [a, b, n] of [
    ["А-521", "А-522", 1],
    ["А-113", "А-112", 0],
  ]) {
    const turns = (x, y) =>
      run(id(x), id(y)).steps.filter((s) => s.kind === "turn");
    assert.equal(turns(a, b).length, n);
    assert.equal(turns(b, a).length, n);
    if (n) assert.notEqual(turns(a, b)[0].direction, turns(b, a)[0].direction);
  }
});
