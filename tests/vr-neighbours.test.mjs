import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { entranceHint } from "../src/data/entrance-hints.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";

const { graph, places, rawFloors, floors } = load("v-86");
const entry = "v-86--floor-3--2ni";
const opts = { floors: rawFloors, walkingFloors: floors };
const selected = places.flatMap((p) => {
  const j = floors.findIndex((f) => f.id === p.floorId);
  const hint = entranceHint(p, rawFloors[j]);
  return hint?.adjoining
    ? [{ p, hint, floor: floors[j], raw: rawFloors[j] }]
    : [];
});
function sides(p) {
  return p.points.map((a, i) => [a, p.points[(i + 1) % p.points.length]]);
}
// Independently intersect collinear source segments. The two sides of a
// partition can have different split points and four-decimal rounding.
function commonWall(a, b) {
  let length = 0;
  for (const [[x, z], [u, v]] of sides(a)) {
    const d = Math.hypot(u - x, v - z);
    if (!d) continue;
    const dx = (u - x) / d,
      dz = (v - z) / d;
    for (const [[l, t], [r, h]] of sides(b)) {
      if (
        Math.abs((l - x) * dz - (t - z) * dx) > 0.003 ||
        Math.abs((r - x) * dz - (h - z) * dx) > 0.003
      )
        continue;
      const c = (l - x) * dx + (t - z) * dz,
        e = (r - x) * dx + (h - z) * dz;
      length += Math.max(
        0,
        Math.min(d, Math.max(c, e)) - Math.max(0, Math.min(c, e)),
      );
    }
  }
  return length;
}
test("В-86 · ориентиры у 36 отметок без двери подтверждены общими границами на плане", () => {
  assert.equal(selected.length, 36);
  assert.equal(selected.filter((r) => r.p.building === "Н").length, 26);
  let contacts = 0;
  for (const { p, hint, floor } of selected) {
    const area = floor.polygons.find((a) => a.id === p.id);
    assert.deepEqual(entranceHint(presentPlaceIdentity(p), floor), hint);
    assert.equal(hint.label, "Ориентир на плане");
    assert.match(hint.note, /не отмечен|не подтверждён/);
    const target = places.find((t) => t.id === hint.viaRoomId);
    assert.ok(target && target.floorId === p.floorId && target.id !== p.id);
    assert.ok(!graph.nodes.some((n) => n.areaId === p.id && n.kind === "door"));
    assert.equal(
      findIRouteOptions(graph, entry, p.id, opts).code,
      "no-path",
      p.id,
    );
    for (const id of hint.adjoining) {
      const peer = floor.polygons.find((a) => a.id === id);
      assert.ok(commonWall(area, peer) > 0.4, p.id + " " + id);
      contacts++;
    }
    if (p.label === "Химический склад") {
      assert.equal(target.label, "О-609");
      const connected = new Set([target.id]);
      for (let i = 0; i < 5; i++)
        for (const r of selected.filter((t) => t.p.label === p.label)) {
          if (r.hint.adjoining.some((id) => connected.has(id)))
            connected.add(r.p.id);
        }
      assert.equal(connected.size, 6);
    } else assert.ok(hint.adjoining.includes(target.id));
    if (p.label === "Н-105") assert.match(hint.viaLabel, /из 7/);
  }
  assert.equal(contacts, 66);
});
test("В-86 · другая дверь, номер, форма или этаж исключают подсказку", () => {
  for (const { p, hint, raw } of selected) {
    const poly = raw.polygons.find((t) => t.id === p.id);
    const [a, b] = sides(poly)[0];
    for (const d of [
      { source: {} },
      { id: "v-86-floor3" },
      { campusId: "s-20" },
      { doors: [...raw.doors, { a, b }] },
      {
        polygons: raw.polygons.map((t) =>
          t.id === hint.adjoining[0] ? { ...t, points: t.points.slice(1) } : t,
        ),
      },
      {
        polygons: raw.polygons.map((t) =>
          t.id === p.id ? { ...t, label: "?" } : t,
        ),
      },
    ])
      assert.equal(entranceHint(p, { ...raw, ...d }), null, p.id);
    for (const d of [{ label: "?" }, { floorId: "other" }, { center: [0, 0] }])
      assert.equal(entranceHint({ ...p, ...d }, raw), null);
  }
});

test("3-22 остаётся номером без корпуса и двери, актовый зал служит только ориентиром", () => {
  const room = places.find((p) => p.id === "v-86--floor-4--4e9");
  const f = rawFloors.find((p) => p.id === room.floorId);
  const a = f.polygons.find((p) => p.id === room.id);
  const h = entranceHint(room, f);
  assert.ok(h?.viaRoomId);
  assert.deepEqual(entranceHint(presentPlaceIdentity(room), f), h);
  assert.equal(h.adjoining, undefined);
  assert.match(h.note, /Корпус и вход.*не подтверждены/);
  const b = f.polygons.find((p) => p.id === h.viaRoomId);
  assert.equal(b.label, "Актовый зал");
  assert.equal(commonWall(a, b), 0);
  assert.ok(
    a.points.some(([x, z]) =>
      b.points.some(([u, v]) => Math.hypot(u - x, z - v) < 1),
    ),
  );
  assert.equal(findIRouteOptions(graph, entry, room.id, opts).code, "no-path");
  assert.equal(entranceHint({ ...room, label: "З-22" }, f), null);
  assert.equal(
    entranceHint(room, { ...f, polygons: f.polygons.filter((p) => p !== b) }),
    null,
  );
});
