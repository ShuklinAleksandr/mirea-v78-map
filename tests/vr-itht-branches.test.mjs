import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { entranceChain } from "../src/data/plan-entrances.js";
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
const branches = [
  ["2nk", "2ob", [2605, 2609]],
  ["2t0", "2t9", [2693, 2681]],
  ["2t5", "2tq", [2717, 2689]],
  ["2t6", "2tl", [2714, 2690]],
  ["2t7", "2tu", [2722, 2691]],
  ["2tw", "2tu", [2722, 2721]],
  ["2tk", "2tm", [2715, 2713]],
  ["2tv", "2t4", [2688, 2687]],
  ["2u1", "2ts", [2704, 2719]],
  ["2u2", "2tx", [2706, 2723]],
  ["2u6", "2ti", [2710, 2709]],
  ["2u7", "2t1", [2682, 2684]],
  ["2u8", "2to", [2701, 2716]],
  ["2ug", "2ud", [2734, 2729]],
  ["2uc", "2ud", [2734, 2729, 2728]],
  ["2uo", "2ud", [2734, 2730]],
  ["2v5", "2ud", [2734, 2731]],
  ["2va", "2ud", [2734, 2732]],
  ["2vn", "2ud", [2734, 2733]],
  ["2vw", "2ud", [2734, 2729, 2737]],
  ["2vx", "2ud", [2734, 2729, 2738]],
  ["2wo", "2ud", [2734, 2735]],
  ["2vh", "2vy", [2779, 2771]],
  ["2w8", "2vy", [2779, 2778]],
  ["2wi", "2vy", [2779, 2780]],
  ["2sh", "2s0", [2649, 2651]],
  ["5xn", "5xj", [4995, 4996, 5006]],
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

test("The verified 27 destinations and manual starts use only the correct door chain, including repeated numbers", () => {
  for (const [id, parent, x] of branches) {
    const chain = entranceChain(graph, lookup(id));
    assert.equal(chain.length, x.length, id);
    assert.equal(chain.at(-1), lookup(parent), id);
    const r = run("2ni", id),
      back = run(id, "2ni");
    assert.ok(r.ok && !r.partial && back.ok && !back.partial, id);
    assert.deepEqual(doors(r).slice(-x.length), x, id);
    assert.deepEqual(doors(back).slice(0, x.length), x.toReversed(), id);
    const p = nodeIndex.get(graph.rooms[lookup(id)].nodeId).position;
    const manual = run(pin(id, p), "2ni");
    assert.ok(manual.ok && !manual.partial, id);
    assert.deepEqual(doors(manual).slice(0, x.length), x.toReversed(), id);
    for (const pair of [
      ["2ni", id],
      [id, "2ni"],
    ]) {
      const blocked = run(...pair, [x.at(-1)], source);
      if (!blocked.ok) continue;
      assert.ok(blocked.partial, id);
      assert.equal(
        (pair[0] === id ? blocked.start : blocked.end).roomId,
        lookup(parent),
        id,
      );
      assert.ok(!doors(blocked).includes(x.at(-1)));
    }
    const local = run(parent, id, [x[0]]);
    assert.deepEqual(doors(local), x.slice(1));
    assert.notEqual(local.start.label, local.end.label);
    assert.ok(!run(parent, id, [x.at(-1)]).ok);
  }
});
test("М-126/2, 3 and 4 are on the opposite side in reverse order when starting from К-109", () => {
  for (const [key, y, left, right] of [
    ["2wi", 2780, "первая", "третья"],
    ["2vh", 2771, "вторая", "вторая"],
    ["2w8", 2778, "третья", "первая"],
  ]) {
    const a = run("2ni", key),
      b = run("2vd", key);
    assert.ok(words(a).includes(left + " дверь слева"));
    assert.ok(words(b).includes(right + " дверь справа"));
    assert.deepEqual(doors(b), [2764, y]);
    assert.deepEqual(doors(run(key, "2vd")), [y, 2764]);
    assert.ok(!run("2ni", key, [2779]).ok);
    const alt = run("2vd", key, [2764]);
    assert.deepEqual(doors(alt).slice(-2), [2779, y]);
    assert.ok(words(alt).includes(left + " дверь слева"));
    assert.ok(!doors(run("2ni", "2vd")).includes(2779));
  }
});
test("М-127/16 has a partition. Cues refer to the side after passing through it only", () => {
  assert.deepEqual(ids("М-127/16"), ["2ud", "2ug"]);
  for (const [key, which] of [
    ["2uc", "прямо в торце"],
    ["2vw", "слева"],
    ["2vx", "справа"],
  ]) {
    const r = run("2ni", key);
    assert.ok(words(r).includes("Дальше дверь " + r.end.label + " " + which));
    assert.equal(run("2ni", key, [2729]).ok, false);
    assert.doesNotMatch(
      words(run(key, "2ni")),
      /Дальше дверь|через дверь в длинную/,
    );
  }
  assert.deepEqual(doors(run("2uc", "2vw", [2729])), [2728, 2737]);
  assert.doesNotMatch(
    words(run("2uc", "2vw")),
    /длинную часть|коридор|М-127\/16/,
  );
  assert.match(words(run("2uc", "2va")), /через дверь в длинную часть/);
  assert.deepEqual(doors(run("2vn", "2wo", [2734, 2729])), [2733, 2735]);
});
test("Both entrances to О-136 lead to the same part of О-135. The other part uses its own door", () => {
  assert.deepEqual(ids("о135"), ["2tb", "2u2"]);
  const alt = run("2ni", "2u2", [2706]);
  assert.deepEqual(doors(alt).slice(-2), [2705, 2723]);
  assert.match(words(alt), /со стороны О-133-134/);
  assert.match(words(run("2ni", "2u2")), /О-136 у О-137/);
  assert.equal(doors(run("2ni", "2tb", [2705, 2706])).at(-1), 2695);
  assert.equal(run("2ni", "2u2", [2705, 2706]).ok, false);
  assert.deepEqual(doors(run("2u2", "2tb")).slice(0, 3), [2723, 2705, 2695]);
});
test("О-108 is accessible directly from О-106 only at that endpoint. Two О-112-113 doors retain shared numbering", () => {
  const local = run("2tn", "2u7");
  assert.deepEqual(doors(local), [2683, 2684]);
  assert.match(words(local), /противоположной стене слева/);
  const a = run("2tn", "2u7", [2683]);
  assert.deepEqual(doors(a), [2700, 2682, 2684]);
  assert.match(words(a), /дверь справа в глубине/);
  assert.equal(run("2ni", "2u7", [2682]).ok, false);
  for (const q of ["О112", "О113"])
    assert.deepEqual(ids(q), ["2tu", "2t7", "2tw"]);
  assert.match(
    words(run("2ni", "2t7")),
    /из двух дверей выберите ту, что прямо/i,
  );
  assert.match(
    words(run("2ni", "2tw")),
    /из двух дверей выберите ту, что слева/i,
  );
  assert.deepEqual(doors(run("2t7", "2tw", [2722])), [2691, 2721]);
});
test("The passage to Т-405 has no invented number. The second store has no invented building", () => {
  const unnamed = "v-86-floor4-area-86";
  assert.deepEqual(entranceChain(graph, lookup("5xn")), [
    lookup("5xn"),
    unnamed,
    lookup("5xj"),
  ]);
  const p = nodeIndex.get("v-86:floor-6:5xo:anchor").position;
  const r = run(pin("5xn", p), "2ni");
  assert.deepEqual(doors(r).slice(0, 2), [4996, 4995]);
  assert.match(words(run("2ni", "5xn")), /Т-403.*комнату без номера.*Т-405/);
  const cut = run("2ni", "5xn", [4996]);
  assert.ok(cut.partial && cut.end.roomId === lookup("5xj"));
  assert.equal(graph.rooms[lookup("2sh")].building, null);
  assert.match(words(run("2ni", "2sh")), /уточните доступ на склад/i);
  assert.match(
    words(run("2ni", "2nk")),
    /рядом с автоматами.*слева в конце зала/,
  );
  assert.match(words(run("2nk", "2ni")), /через Л-101 к выходу у автоматов/);
});
