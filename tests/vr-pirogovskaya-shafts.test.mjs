import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { getMapStairMarkers, resolveStairTarget } from "../src/map/stairs.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { findRoute } from "../src/data/routing.js";
const { graph, floors, places } = load("mp-1");
const markers = floors.map((f) => getMapStairMarkers(f));
const byFloor = new Map(floors.map((f) => [f.id, f]));
test("All 104 actions in MP-1 retain the side of the printed shaft, including reversed source order", () => {
  let count = 0;
  const levels = new Map();
  for (const [i, group] of markers.entries())
    for (const m of group) {
      if (!m.shaftId) continue;
      const set = levels.get(m.shaftId) || new Set();
      set.add(floors[i].level);
      levels.set(m.shaftId, set);
      for (const t of m.targets) {
        count++;
        const adjacent = byFloor.get(t.floorId);
        const other = resolveStairTarget(m, floors[i], adjacent, t);
        assert.equal(other.id, t.sourceId);
        assert.equal(other.symbolSide, m.symbolSide);
        assert.equal(other.shaftId, m.shaftId);
        assert.equal(Math.abs(floors.indexOf(adjacent) - i), 1);
        assert.ok(
          Math.hypot(...m.center.map((v, j) => v - other.center[j])) < 1,
          m.id,
        );
        const back = other.targets.find((q) => q.floorId === floors[i].id);
        assert.equal(
          resolveStairTarget(other, adjacent, floors[i], back).id,
          m.id,
        );
        assert.equal(
          resolveStairTarget(m, floors[i], adjacent, {
            ...t,
            sourceId: "stale",
          }),
          null,
        );
        assert.equal(
          resolveStairTarget(m, floors[i], adjacent, {
            ...t,
            center: [t.center[0] + 0.1, t.center[1]],
          }),
          null,
        );
      }
    }
  assert.equal(count, 104);
  const full = [-1, 1, 2, 3, 4, 5];
  for (const [shaft, expected] of Object.entries({
    Л1: full,
    Л2: full,
    Л3: full.slice(0, -1),
    Л4: [1, 2, 3, 4],
    Л5: [1, 2, 3],
    Л6: [1, 2, 3, 4],
    Б1: full,
    Б2: full,
  })) {
    assert.deepEqual([...levels.get(shaft)], expected);
  }
  const wings = markers[1].filter((m) => m.shaftId === "Л2");
  assert.deepEqual(
    wings.find((m) => m.symbolSide === "long-x").targets.map((t) => t.floorId),
    ["mp-1-floor2"],
  );
  assert.ok(
    wings
      .find((m) => m.symbolSide === "long-z")
      .targets.some((t) => t.floorId === "mp-1-floor0"),
  );
  assert.equal(markers[5].find((m) => m.shaftId === "Б2").targets.length, 0);
});
test("Basement-only signs are identifiable landmarks, not unverified shortcuts, including the sign behind А-003", () => {
  const signs = markers[0].filter((m) => !m.shaftId);
  const search = stairSearchRecords(places, floors, "mp-1");
  assert.equal(signs.length, 3);
  assert.equal(search.length, 43);
  for (const m of signs) {
    assert.match(
      search.find((n) => n.id === m.id).searchSummary,
      /только ориентир/,
    );
    assert.equal(m.targets.length, 0);
    const place = graph.rooms[m.id];
    assert.ok(place.stairNote);
    const pair = findRoute(graph, place.viaRoomId, m.id, { floors });
    assert.ok(pair.sharedApproach && pair.partial);
    assert.ok(pair.steps[0].text.includes(place.stairNote));
    if (m.label.endsWith("А-003")) assert.match(m.note, /из А-003/);
    const outside = findRoute(graph, "mp-1-main-entrance", m.id, { floors });
    assert.ok(outside.steps.at(-1).text.includes(place.stairNote));
  }
});
