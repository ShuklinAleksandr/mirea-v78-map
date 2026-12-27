import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { guards } from "../scripts/vr-audit/paths.mjs";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { withInnerApproaches } from "../src/data/inner-approaches.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import {
  classroomKind,
  classroomPlan,
  classroomObstacles,
  roomAisles,
} from "../src/map/classroom-layout.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";

const { graph, floors, source } = load("v-78");
const options = { floors, walkingFloors: floors };
const id = (k) => "v-78--floor-1--" + k,
  edge = (i) => "v-78:edge:" + i;
const main = "v-78--floor-2--9yb";
const via = {
  "6li": [9184, 9183],
  "6lq": [9184, 9170, 9172],
  "6lt": [9184, 9170, 9173],
  "6lu": [9184, 9170, 9171, 9194],
  "6ly": [9184, 9170, 9171, 9195],
  "6kt": [9179, 9177, 9166],
  "6ky": [9179, 9177, 9169],
  "6m4": [9179, 9177, 9193],
  "6le": [9179, 9177, 9190],
  "6ln": [9179, 9177, 9192],
};
const targets = Object.keys(via).map(id),
  endpoints = [main, ...targets];

test("Е · two checked public entrances with three internal areas and ten destinations, no new room, node or edge", () => {
  const view = withInnerApproaches(source);
  assert.notEqual(view, source);
  assert.strictEqual(withInnerApproaches(view), view);
  for (const field of ["nodes", "edges", "rooms"])
    assert.strictEqual(view[field], source[field]);
  assert.equal(Object.keys(view.innerApproaches.links).length, 13);
  assert.equal(Object.keys(view.innerApproaches.exits).length, 2);
  assert.deepEqual(entranceChain(view, id("6ly")), [
    id("6ly"),
    "v-78-floor1-area-588",
    "v-78-floor1-area-562",
    id("6lb"),
  ]);
  assert.deepEqual(entranceChain(view, id("6ln")), [
    id("6ln"),
    "v-78-floor1-area-584",
    id("6l4"),
  ]);
  assert.deepEqual(entranceChain(view, id("6lo")), [
    id("6lo"),
    id("6l3"),
    id("6l4"),
  ]);
  for (const [suffix, ids] of Object.entries(via)) {
    const r = findRoute(view, main, id(suffix), options);
    assert.ok(r.ok && !r.partial);
    assert.deepEqual(
      r.edges
        .filter((e) => e.kind === "door" && nodesFloor(e) === "v-78-floor1")
        .map((e) => e.id),
      ids.map(edge),
    );
    assert.equal(r.nodes.at(-1).roomId, id(suffix));
  }
  function nodesFloor(e) {
    return graph.nodes.find((n) => n.id === e.to)?.floorId;
  }
});

test("Е · every ordered pair in both suites ends at the correct threshold and enters only the endpoint chain", () => {
  for (const a of endpoints)
    for (const b of endpoints) {
      if (a === b) continue;
      const r = findNavigationRoute(source, a, b, options);
      assert.ok(r.ok && !r.partial, a + " " + b);
      assert.equal(r.start.roomId, a);
      assert.equal(r.end.roomId, b);
      for (const n of [r.nodes[0], r.nodes.at(-1)]) {
        assert.equal(n.kind, "door");
        assert.equal(n.sourceNodeIds.length, 2);
      }
      const allowed = new Set([
        a,
        b,
        ...entranceChain(graph, a),
        ...entranceChain(graph, b),
      ]);
      for (const n of r.graphNodes)
        if (
          graph.innerApproaches.links[n.areaId] ||
          graph.innerApproaches.exits[n.areaId]
        )
          assert.ok(allowed.has(n.areaId), n.areaId);
      if (
        a !== main &&
        b !== main &&
        graph.innerApproaches.links[a].door ===
          graph.innerApproaches.links[b].door
      ) {
        assert.ok(
          !r.graphNodes.some((n) => n.areaId === "v-78-floor1-area-596"),
        );
        assert.ok(!r.steps.some((s) => s.text.includes("в общий коридор")));
      }
    }
});

test("Е · close each door either way, show only the corresponding public-side entrance or no route", () => {
  let count = 0;
  for (const [suffix, ids] of Object.entries(via))
    for (const num of ids)
      for (const back of [false, true]) {
        const [a, b] = back ? [id(suffix), main] : [main, id(suffix)];
        const o = { ...options, blockedEdgeIds: [edge(num)] };
        const r = findNavigationRoute(source, a, b, o);
        assert.ok(!findRoute(source, a, b, o).ok);
        count++;
        if (num === ids[0]) {
          assert.ok(!r.ok);
          continue;
        }
        assert.ok(r.ok && r.partial);
        const target = graph.innerApproaches.links[id(suffix)].door;
        const leg = back ? r.firstLeg : r.lastLeg;
        assert.equal(leg.viaRoomId, target);
        assert.equal(leg.geometryAvailable, false);
        assert.equal(leg.kind, "area-landmark");
        assert.equal(
          r.edges.some((e) => e.id === edge(num)),
          false,
        );
        assert.ok(r.edges.some((e) => e.id === edge(ids[0])));
      }
  assert.equal(count, 62);
});

test("Е · hidden interior passages cannot become public shortcuts or survive changed source geometry", () => {
  const altered = {
    ...source,
    source: { ...source.source, geometrySha256: {} },
  };
  assert.strictEqual(withInnerApproaches(altered), altered);
  const moved = withInnerApproaches({
    ...source,
    nodes: source.nodes.map((n) =>
      n.id === "v-78:floor-1:6ma:door:65t" ? { ...n, position: [0, 0] } : n,
    ),
  });
  assert.equal(moved.innerApproaches.links[id("6ly")], undefined);
  assert.ok(moved.innerApproaches.links[id("6ln")]);
  assert.equal(findRoute(moved, main, id("6ly"), options).ok, false);
  assert.equal(findRoute(moved, main, id("6ln"), options).ok, true);
  const unrelated = findRoute(graph, id("6kv"), id("6lh"), options);
  assert.ok(
    unrelated.ok &&
      !unrelated.nodes.some((n) => graph.innerApproaches.links[n.areaId]),
  );
  const steps = withCheckpointCues(
    findRoute(graph, id("6ln"), id("6lt"), options),
    graph,
    floors,
  ).steps;
  assert.ok(steps.find((s) => s.text.includes("через Е-116 в общий коридор")));
  assert.ok(steps.find((s) => s.text.includes("войдите в Е-111")));
});

test("В-78 · door aisles are reproducible and apply only on registered outlines", () => {
  const walks = read("src/data/room-walks.json");
  const compiled = guards("v-78");
  for (const [key, data] of Object.entries(compiled))
    assert.deepEqual(walks[key], data);
  const f = floors[2],
    p = f.polygons.find((a) => a.label === "Г-317");
  assert.equal(roomAisles(p).length, 1);
  assert.equal(roomAisles({ ...p, points: p.points.slice(1) }).length, 0);
  const model = { ...f, ...indoorOpenings(f.walls, f.doors, f.id) };
  const plan = classroomPlan(
    p,
    p,
    classroomObstacles(model)(p.points),
    classroomKind(p, f),
  );
  assert.equal(plan.desks.length, 8);
  assert.equal(
    plan.desks.reduce((total, t) => total + t.seats, 0),
    16,
  );
  const { frame } = plan;
  const [{ a, b, clearance }] = roomAisles(p);
  const local = ([x, z]) => [
    (x - frame.x) * Math.cos(frame.angle) -
      (z - frame.z) * Math.sin(frame.angle),
    (x - frame.x) * Math.sin(frame.angle) +
      (z - frame.z) * Math.cos(frame.angle),
  ];
  for (let i = 0; i <= 200; i++) {
    const [u, v] = local(a.map((x, k) => x + ((b[k] - x) * i) / 200));
    for (const desk of plan.desks)
      assert.ok(
        Math.hypot(
          Math.max(0, Math.abs(u - desk.u) - desk.span / 2),
          Math.max(0, Math.abs(v - desk.v) - (desk.short ? 0.43 : 0.55)),
        ) >= clearance,
      );
  }
});
