// Cross-check full and isolated components in both directions. Anonymous
// vestibules are checked as transit, never used as catalogue endpoints.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { entranceChain } from "../../src/data/plan-entrances.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import entries from "../../src/data/inner-approaches.json" with { type: "json" };
const campus = process.argv[2] || "v-86";
const { graph, rawFloors } = load(campus);
const selected = entries.filter((g) => g.campus === campus);
const ids = [...new Set(selected.flatMap((g) => Object.keys(g.labels)))];
const hub = Object.keys(graph.rooms).find(
  (k) => graph.rooms[k].kind === "entrance",
);
assert.ok(hub && ids.length);
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const route = (a, b) => findNavigationRoute(graph, a, b, opts);
const reach = new Set(
  ids.filter((id) => {
    const r = route(hub, id);
    return r.ok && !r.partial;
  }),
);
let exact = 0,
  incomplete = 0,
  isolated = 0,
  siblings = 0;
const signature = (r) => (!r.ok ? "none" : r.partial ? "partial" : "complete");
function audit(a, b, r) {
  const s = signature(r);
  if (reach.has(a) && reach.has(b)) assert.equal(s, "complete", a + " → " + b);
  if (!r.ok) {
    isolated++;
    return;
  }
  if (r.partial) {
    incomplete++;
    return;
  }
  exact++;
  const parentA = entranceChain(graph, a),
    parentB = entranceChain(graph, b);
  const chain = new Set([a, b, ...parentA, ...parentB]);
  const shared =
    parentA.includes(b) ||
    parentB.includes(a) ||
    parentA.some((x) => parentB.includes(x));
  if (shared) siblings++;
  const parents = new Set([...parentA.slice(1), ...parentB.slice(1)]);
  for (const n of r.nodes) {
    if (graph.rooms[n.areaId]?.kind === "room")
      assert.ok(chain.has(n.areaId), a + " → " + b + " via " + n.areaId);
    if (shared)
      assert.ok(chain.has(n.areaId), a + " → " + b + " via " + n.areaId);
  }
  for (const i of [a, b]) {
    const l = graph.innerApproaches.links[i];
    // In a nested suite the endpoint may be the outer of the other endpoint.
    if (!l || parents.has(i)) continue;
    assert.ok(
      r.edges.some((e) => e.id === l.entranceEdge),
      a + " → " + b + " expected " + l.entranceEdge,
    );
  }
}
for (let i = 0; i < ids.length; i++)
  for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i],
      b = ids[j];
    const ab = route(a, b),
      ba = route(b, a);
    assert.equal(signature(ab), signature(ba), a + " ↔ " + b);
    audit(a, b, ab);
    audit(b, a, ba);
  }
console.log(
  campus,
  JSON.stringify({
    endpoints: ids.length,
    connectedToEntrance: reach.size,
    exact,
    incomplete,
    isolated,
    siblings,
  }),
);
