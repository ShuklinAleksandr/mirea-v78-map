import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { resolveRoom } from "../src/data/utils.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { pirogovskayaRooms } from "../src/map/pirogovskaya-passages.js";
import { withPirogovskayaPlan } from "../src/data/pirogovskaya-navigation.js";
const { floors, rawFloors, places, graph } = load("mp-1");
const attached = [
  [0, 102, "А-035а"],
  [0, 101, "А-035"],
  [0, 179, "Б-004а"],
  [4, 92, "А-464"],
  [4, 104, "А-456"],
  [5, 51, "А-521"],
  [5, 64, "А-505"],
  [5, 72, "А-510"],
];
test("MP-1 retains all named IDs and all eight archived extensions, including both А-035 rooms", () => {
  for (const [i, n, label] of attached) {
    const f = floors[i],
      raw = rawFloors[i];
    const area = f.id + "-area-" + n;
    const room = f.polygons.find((p) => p.label === label);
    assert.ok(room?.legacyRoomIds?.includes(area));
    assert.ok(!f.polygons.some((p) => p.id === area));
    assert.equal(resolveRoom(f, area).id, room.id);
    assert.equal(
      resolveSavedMapPlace(area, places, rawFloors, raw)?.id,
      room.id,
    );
    assert.equal(
      resolveSavedRoutePlace(area, places, rawFloors, raw)?.id,
      room.id,
    );
    assert.equal(graph.rooms[room.id].label, label);
    assert.ok(inside(room.center, room));
  }
  for (const [p, label] of [
    [[59.9, -42.36], "А-035а"],
    [[59.9, -41], "А-035"],
    [[-32, 49], "Б-004а"],
  ]) {
    const hits = floors[0].polygons.filter((r) => inside(p, r));
    assert.deepEqual(
      hits.map((r) => r.label),
      [label],
    );
  }
  for (const [i, n] of [
    [0, 180],
    [4, 165],
  ])
    assert.equal(
      floors[i].polygons.find((p) => p.id.endsWith("-area-" + n)).kind,
      "unclassified",
    );
});
test("All six effective sheets are single-surface. Neither fill joints nor stroke ends split a named room", () => {
  let count = 0;
  for (const [i, f] of floors.entries()) {
    const raw = rawFloors[i],
      original = JSON.stringify(raw);
    assert.equal(getObservedFloorView(raw), f);
    assert.equal(pirogovskayaRooms(f), f);
    assert.equal(new Set(f.polygons.map((p) => p.id)).size, f.polygons.length);
    const ids = new Set(
      f.polygons.flatMap((p) => [p.id, ...(p.legacyRoomIds || [])]),
    );
    for (const p of f.markers) ids.add(p.id);
    for (const p of raw.polygons) assert.ok(ids.has(p.id), p.id);
    const strokes = new Set();
    for (const { a, b } of f.walls) {
      const key = [a.join(","), b.join(",")].sort().join("/");
      assert.ok(!strokes.has(key), key);
      strokes.add(key);
    }
    for (const p of f.polygons) {
      if (!p.roomId) continue;
      const parts = raw.polygons.filter((a) => a.id === p.id);
      if (parts.length < 2 && !p.legacyRoomIds?.length) continue;
      count++;
      for (const q of parts) assert.ok(inside(q.center, p), p.id);
      for (const w of f.walls) {
        const q = w.a.map((n, j) => (n + w.b[j]) / 2);
        if (!inside(q, p)) continue;
        const test = [
          [0.003, 0],
          [-0.003, 0],
          [0, 0.003],
          [0, -0.003],
        ];
        assert.ok(
          !test.every(([x, z]) => inside([q[0] + x, q[1] + z], p)),
          p.id,
        );
      }
    }
    assert.equal(JSON.stringify(raw), original);
    const replaced = {
      ...raw,
      source: { ...raw.source, svgSha256: "mismatch" },
    };
    assert.equal(withPirogovskayaPlan(replaced), replaced);
  }
  assert.equal(count, 15);
});
