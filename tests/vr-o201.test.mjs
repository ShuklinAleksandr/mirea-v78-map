import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import { withInnerApproaches } from "../src/data/inner-approaches.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { roomAisles } from "../src/map/classroom-layout.js";
const { source, places, graph, rawFloors } = load("v-86");
const a = "v-86--floor-4--4fi",
  b = "v-86--floor-4--4f8",
  lab = "v-86--floor-4--4fb",
  entry = "v-86--floor-3--2ni";
const key = (i) => "v-86:edge:" + i;
const route = (from, to, blocked = [], g = graph) =>
  withCheckpointCues(
    findNavigationRoute(g, from, to, {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.map(key),
    }),
    g,
    rawFloors,
  );
const words = (r) => r.steps.map((s) => s.text).join(" ");
test("О-201 has a corridor entrance and a separate inner door. Search lists the public entrance first", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["о201", "О-201"]) {
    const found = findPlaces(items, { query });
    assert.deepEqual(
      found.map((p) => p.id),
      [a, b],
    );
    assert.match(found[0].entranceLandmark, /из коридора/);
    assert.match(found[1].label, /внутренняя комната/);
  }
  assert.equal(findPlaces(items, { query: "О-201 вторая комната" })[0].id, b);
  assert.deepEqual(entranceChain(graph, b), [b, a]);
  assert.equal(
    roomAisles(rawFloors[2].polygons.find((p) => p.id === a)).length,
    1,
  );
  for (const edit of [
    (g) => (g.source.geometrySha256["v-86-floor2"] = "other"),
    (g) => (g.rooms[a].label = "О-203"),
    (g) =>
      (g.nodes.find((n) => n.id === "v-86:floor-4:4fi:door:48n").position[0] +=
        0.001),
    (g) => (g.edges.find((e) => e.id === key(3842)).eligible = false),
    (g) => (g.edges.find((e) => e.id === key(3833)).bidirectional = false),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.deepEqual(entranceChain(withInnerApproaches(g), b), []);
  }
});

test("The entrance and О-203 approach the small О-201 through the main О-201. No transit for other rooms", () => {
  for (const other of [entry, lab]) {
    for (const [from, to] of [
      [b, other],
      [other, b],
    ]) {
      const r = route(from, to);
      assert.ok(r.ok && !r.partial);
      assert.equal(
        (from === b ? r.start : r.end).label,
        "О-201 · внутренняя комната",
      );
      assert.deepEqual(
        r.edges
          .map((e) => e.id)
          .filter((e) => [key(3842), key(3833)].includes(e)),
        (from === b ? [3833, 3842] : [3842, 3833]).map(key),
      );
      assert.match(
        words(r),
        from === b
          ? /через основную аудиторию О-201 в общий коридор/
          : /войдите в О-201.*Внутренняя дверь справа/i,
      );
      assert.ok(
        r.segments.some(
          (s) =>
            s.points
              .slice(1)
              .reduce(
                (d, [x, z], i) =>
                  d + Math.hypot(x - s.points[i][0], z - s.points[i][1]),
                0,
              ) > 2,
        ),
      );
    }
    for (const [from, to] of [
      [a, other],
      [other, a],
    ])
      assert.ok(!route(from, to).edges.some((e) => e.id === key(3833)));
  }
  for (const [from, to] of [
    [lab, entry],
    [entry, lab],
  ])
    assert.ok(!route(from, to).nodes.some((n) => [a, b].includes(n.areaId)));
});

test("A closure stops at the actual О-201 entrance or yields an explicit gap. No borrowed О-203 landmark", () => {
  for (const g of [source, graph]) {
    for (const other of [entry, lab])
      for (const [from, to] of [
        [other, b],
        [b, other],
      ]) {
        const r = route(from, to, [3833], g);
        assert.ok(r.ok && r.partial);
        assert.equal((from === b ? r.start : r.end).roomId, a);
        assert.equal((from === b ? r.firstLeg : r.lastLeg).viaRoomId, a);
        assert.match(words(r), /через внутреннюю дверь О-201/);
        assert.ok(!r.edges.some((e) => e.id === key(3833)));
        assert.equal(route(from, to, [3842], g).code, "no-path");
      }
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const partial = route(from, to, [3833], g);
      assert.equal(partial.code, "no-path");
      assert.match(partial.message, /между комнатами О-201/);
      const inner = route(from, to, [3842], g);
      assert.ok(inner.ok && !inner.partial);
      assert.deepEqual(
        inner.edges.filter((e) => e.kind === "door").map((e) => e.id),
        [key(3833)],
      );
    }
  }
});
