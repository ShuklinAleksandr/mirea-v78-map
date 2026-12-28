import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import { withInnerApproaches } from "../src/data/inner-approaches.js";
import { classroomKind } from "../src/map/classroom-layout.js";
const { source, graph, rawFloors, places } = load("v-86");
const listings = places.map((p) => presentPlaceIdentity(p));
const index = new Map(places.map((p) => [p.id.split("--").at(-1), p.id]));
const nodeIndex = new Map(graph.nodes.map((p) => [p.id, p]));
const lookup = (q) => index.get(q) || q;
const run = (a, b, blocked = [], g = graph) =>
  withCheckpointCues(
    findNavigationRoute(g, lookup(a), lookup(b), {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.length
        ? blocked.map((e) => "v-86:edge:" + e)
        : undefined,
    }),
    g,
    rawFloors,
  );
const words = (r) => r.steps.map((s) => s.text).join(" ");
const doors = (r) =>
  r.edges
    .filter((e) => e.kind === "door")
    .map((e) => Number(e.id.split(":").at(-1)));
const suites = [
  ["591", "59s", 4479, 4455, "О-308", "первая дверь справа"],
  ["58v", "59s", 4479, 4483, "О-308", "третья дверь справа"],
  ["59b", "59s", 4479, 4486, "О-308", "вторая дверь справа"],
  ["595", "598", 4464, 4461, "О-304", "справа, ближе к дальней стене"],
  ["58y", "59l", 4477, 4485, "О-309", "через вторую дверь"],
  ["5av", "5a3", 4503, 4504, "С-306", "справа в глубине комнаты"],
  ["5vy", "5vs", 4932, 4938, "О-411", "слева рядом со входом"],
  ["5w3", "5vw", 4933, 4941, "О-404", "справа рядом со входом"],
  ["5wq", "5wj", 4958, 4972, "С-418-419", "обойдите угол"],
  ["5xl", "5xt", 5002, 5004, "Т-407", "справа недалеко от входа"],
  ["6gr", "6gu", 5384, 5381, "О-501", "справа в глубине комнаты"],
  ["6gw", "6gk", 5371, 5370, "О-508", "слева рядом со входом"],
  ["6hb", "6hj", 5399, 5395, "С-506", "слева в небольшой входной комнате"],
  ["6hg", "6i7", 5410, 5398, "С-503", "справа рядом со входом"],
  ["6ik", "6ip", 5416, 5428, "Т-501", "справа"],
  ["6uz", "6v8", 5671, 5663, "С-603", "справа в глубине комнаты"],
  ["6v0", "6vb", 5673, 5664, "С-601", "справа за серединой комнаты"],
  ["6vd", "6v1", 5665, 5667, "С-607", "слева, в дальнем торце"],
];
const search = (query) => findPlaces(listings, { query });
const ids = (query) => search(query).map((p) => p.id.split("--").at(-1));
const pin = (key, point) => {
  const p = graph.rooms[lookup(key)];
  return makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: p.floorId,
      building: p.building,
      physicalLevel: p.physicalLevel,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
};
test("Door order inside О-308, the О-309 threshold and four parts of С-418-419 stay distinct", () => {
  for (const [query, expected] of [
    ["о308", ["59s", "591", "59b", "58v"]],
    ["о308 вторая", ["59b"]],
    ["о309", ["58y", "59l"]],
    ["С-418", ["5wj", "5wi", "5wq", "5ww"]],
    ["С-419", ["5wj", "5wi", "5wq", "5ww"]],
    ["с506", ["6hj", "6hl"]],
    ["т501", ["6ip", "6ik"]],
    ["с607", ["6v1", "6vd"]],
    ["с601", ["6vb", "6v0"]],
  ]) {
    assert.deepEqual(ids(query), expected);
    const rooms = search(query);
    assert.equal(new Set(rooms.map((p) => p.label)).size, expected.length);
  }
  for (const id of ["59l", "591", "58v", "59b", "5wi", "5ww", "6hj", "6hl"]) {
    const area = rawFloors
      .flatMap((f) => f.polygons)
      .find((a) => a.id === lookup(id));
    assert.equal(classroomKind(area), null);
  }
});
test("Each of 18 upper rooms can use its registered parent in both directions. No open third-room shortcut", () => {
  for (const [id, parent, x, y, name, detail] of suites) {
    assert.deepEqual(entranceChain(graph, lookup(id)), [
      lookup(id),
      lookup(parent),
    ]);
    const r = run("2ni", id),
      back = run(id, "2ni");
    assert.ok(r.ok && !r.partial && back.ok && !back.partial, id);
    const choice = id === "6vd" ? 5666 : x;
    assert.deepEqual(doors(r).slice(-2), [choice, y], id);
    assert.deepEqual(doors(back).slice(0, 2), [y, choice], id);
    assert.ok(words(r).includes(name) && words(r).includes(detail), words(r));
    const fromParent = run(parent, id, [x]);
    assert.deepEqual(doors(fromParent), [y]);
    assert.deepEqual(doors(run(id, parent, [x])), [y]);
    assert.notEqual(fromParent.start.label, fromParent.end.label);
    assert.ok(!run(parent, id, [y]).ok);
    const outer = run("2ni", parent);
    assert.ok(!outer.nodes.some((n) => n.areaId === lookup(id)));
    const inside = nodeIndex.get(graph.rooms[lookup(id)].nodeId);
    const fromPoint = run(pin(id, inside.position), "2ni");
    assert.ok(fromPoint.ok && !fromPoint.partial, id + " " + fromPoint.code);
    assert.ok(doors(fromPoint).includes(y));
  }
});
test("Closed inner doors point to the entrance serving that room, including С-505 and С-607", () => {
  for (const [id, parent, x, y] of suites) {
    const lm = routeLandmark(graph, lookup(id));
    assert.equal(lm.via, lookup(parent));
    assert.equal(lm.edge, "v-86:edge:" + x);
    for (const rev of [false, true]) {
      const pair = rev ? [id, "2ni"] : ["2ni", id];
      const partial = run(...pair, [y], source);
      assert.ok(partial.ok && partial.partial, id);
      assert.equal((rev ? partial.start : partial.end).roomId, lookup(parent));
      assert.ok(!doors(partial).includes(y));
      assert.match(words(partial), /через внутреннюю дверь/);
      const cut = run(...pair, id === "6vd" ? [x, 5666] : [x]);
      assert.equal(cut.ok, false, id);
    }
  }
});
test("The three right-hand doors connect through the common room alone. No exit through the vestibule's side store", () => {
  const children = [
    ["591", 4455],
    ["59b", 4486],
    ["58v", 4483],
  ];
  for (const [a, x] of children)
    for (const [b, y] of children)
      if (a !== b) {
        const r = run(a, b, [4479]);
        assert.deepEqual(doors(r), [x, y]);
        assert.notEqual(r.start.label, r.end.label);
        assert.equal(run(a, b, [x]).reason, "only-unmapped-leg");
      }
  const route = run("58y", "2ni");
  assert.deepEqual(doors(route).slice(0, 2), [4485, 4477]);
  assert.match(
    words(route),
    /Пройдите прямо через тамбур О-309 в коридор.*В коридоре поверните направо/,
  );
  assert.doesNotMatch(words(route), /Поверните направо и пройдите прямо/);
  assert.ok(!route.nodes.some((n) => n.areaId === "v-86-floor3-area-25"));
  assert.match(
    words(run("5wq", "2ni")),
    /направо и обойдите перегородку.*В коридоре поверните налево/,
  );
});
test("Both entrances to С-607 retain their own cue, validity check and closure", () => {
  for (const [a, x, y, hint] of [
    ["6v8", 5665, 5666, "напротив С-603"],
    ["2ni", 5666, 5665, "со стороны лестницы"],
  ]) {
    const r = run(a, "6vd");
    assert.deepEqual(doors(r).slice(-2), [x, 5667]);
    assert.ok(words(r).includes(hint));
    const alt = run(a, "6vd", [x]);
    assert.deepEqual(doors(alt).slice(-2), [y, 5667]);
    assert.ok(!words(alt).includes(hint));
    assert.deepEqual(doors(run("6vd", a, [x])).slice(0, 2), [5667, y]);
    assert.ok(!words(run("6vd", a, [x])).includes(hint));
    const clone = structuredClone(source);
    clone.edges.find((e) => e.id === "v-86:edge:" + x).eligible = false;
    assert.equal(
      withInnerApproaches(clone).innerApproaches.links[lookup("6vd")],
      undefined,
    );
  }
});
test("Unconnected parts can use the corridor as a landmark, never as the entire walk between same-number rooms", () => {
  for (const [a, b, x] of [
    ["5ww", "5wj", 4958],
    ["5wi", "5wj", 4958],
    ["6hl", "6hj", 5399],
  ]) {
    const r = run("2ni", a);
    assert.ok(r.partial && r.end.roomId === lookup(b));
    assert.equal(doors(r).at(-1), x);
    assert.equal(run(a, b).reason, "only-unmapped-leg");
    assert.equal(run(b, a).reason, "only-unmapped-leg");
  }
  assert.equal(run("5ww", "5wi").reason, "only-unmapped-leg");
  assert.equal(run("5wi", "5wq").reason, "only-unmapped-leg");
});
