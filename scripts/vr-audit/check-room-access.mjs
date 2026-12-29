// Verify that avoiding a surveyed obstacle never strands a door or either
// end of a displaced corridor segment. Use only edges within its own room.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { createRouteTrackingSurfaceGuard } from "../../src/data/route-tracking-surface.js";
const reasons = new Set([
  "radioLabs",
  "geoLab",
  "assemblyB412",
  "industry201",
  "robotG210",
  "diagnosticG424",
  "situationCentre",
  "v316",
]);
const { graph, rawFloors, blocked, source } = load("v-78");
const sourceEdges = new Map(source.edges.map((e) => [e.id, e]));
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const guards = new Map(
  rawFloors.map((f) => [
    f.id,
    createRouteTrackingSurfaceGuard(f, { requireSourceArea: true }),
  ]),
);
const areas = new Map();
for (const e of graph.edges) {
  if (!reasons.has(e.blockedBy)) continue;
  const old = sourceEdges.get(e.id);
  assert.ok(old?.eligible && !e.eligible && old.kind === "corridor", e.id);
  assert.deepEqual([e.from, e.to], [old.from, old.to]);
  const id = nodes.get(e.from).areaId;
  assert.equal(id, nodes.get(e.to).areaId, e.id);
  if (!areas.has(id)) areas.set(id, []);
  areas.get(id).push(e);
}
const totals = { rooms: areas.size, nodes: 0, passes: 0, doors: 0, detours: 0 };
for (const [id, detours] of areas) {
  const room = graph.rooms[id];
  const local = graph.nodes.filter((n) => n.areaId === id);
  const doors = local.filter((n) => n.kind === "door");
  const links = new Map(local.map((n) => [n.id, []]));
  const clear = guards.get(room.floorId);
  assert.ok(doors.length > 0 && links.has(room.nodeId), id);
  let paths = 0;
  for (const e of graph.edges) {
    if (
      !e.eligible ||
      blocked.has(e.id) ||
      !links.has(e.from) ||
      !links.has(e.to)
    )
      continue;
    assert.equal(e.kind, "corridor");
    assert.ok(e.bidirectional, e.id);
    const p = nodes.get(e.from).position,
      q = nodes.get(e.to).position;
    assert.ok(clear(p, q, id) && clear(q, p, id), id + " " + e.id);
    links.get(e.from).push(e.to);
    links.get(e.to).push(e.from);
    paths++;
  }
  const reachable = new Set(),
    pending = [room.nodeId];
  while (pending.length) {
    const key = pending.pop();
    if (reachable.has(key)) continue;
    reachable.add(key);
    pending.push(...links.get(key));
  }
  for (const d of doors) assert.ok(reachable.has(d.id), d.id);
  for (const e of detours)
    assert.ok(reachable.has(e.from) && reachable.has(e.to), e.id);
  assert.equal(reachable.size, local.length, id);
  totals.nodes += local.length;
  totals.passes += paths;
  totals.doors += doors.length;
  totals.detours += detours.length;
  console.log(room.label, {
    points: local.length,
    paths,
    doors: doors.length,
    detours: detours.length,
  });
}
assert.deepEqual(totals, {
  rooms: 13,
  nodes: 347,
  passes: 766,
  doors: 16,
  detours: 87,
});
console.log("Verified", totals);
