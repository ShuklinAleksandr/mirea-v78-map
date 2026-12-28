import test from "node:test";
import assert from "node:assert/strict";
import clipping from "polygon-clipping";
import { load } from "../scripts/vr-audit/maps.mjs";
import { withV78Seams } from "../src/data/v78-seams.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { frameReturns } from "../src/map/frame-returns.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";

const a = load("v-78"),
  f = a.floors[1];
const id = (k) =>
  typeof k === "number" ? f.id + "-area-" + k : "v-78--floor-1--" + k;
const poly = (floor, k) => floor.polygons.find((p) => p.id === id(k)).points;
const same = (p, q) => String(p) === String(q);
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const contains = (a, b, p) => length(a, p) + length(b, p) - length(a, b) < 1e-7;
function overlap(r, s) {
  return clipping
    .intersection([r], [s])
    .reduce(
      (total, [ring]) =>
        total +
        Math.abs(
          ring
            .slice(1)
            .reduce(
              (sum, p, i) => sum + p[0] * ring[i][1] - p[1] * ring[i][0],
              0,
            ),
        ) /
          2,
      0,
    );
}

test("V78 keeps the WC, circular foyer and door 435, with one surface at each of six overlaps", () => {
  assert.ok(f.alignedSeams);
  assert.equal(getObservedFloorView(f), f);
  for (const [k, j] of [
    [181, "6jd"],
    [181, 490],
    [480, 512],
    [520, 521],
    [521, 538],
    [536, 540],
  ]) {
    assert.ok(overlap(poly(a.rawFloors[1], k), poly(a.rawFloors[1], j)) > 1e-6);
    assert.ok(overlap(poly(f, k), poly(f, j)) < 1e-8);
  }
  const [start, end] = poly(f, 480),
    back = poly(f, 512);
  assert.deepEqual([back[0], back.at(-1)], [start, end]);
  const door = f.doors.find((d) => d.id === f.id + "-door-435");
  const parts = f.walls.filter(
    (w) => contains(start, end, w.a) && contains(start, end, w.b),
  );
  assert.deepEqual(
    parts.map((w) => [w.a, w.b]),
    [
      [start, door.a],
      [door.b, end],
    ],
  );
  assert.equal(
    f.doors.find((d) => d.id === door.id),
    a.rawFloors[1].doors.find((d) => d.id === door.id),
  );
  for (const k of ["6jd", "6ct", "6da", "6kc"])
    assert.deepEqual(poly(f, k), poly(a.rawFloors[1], k));
});

test("Stale V78 outlines, missing strokes and a moved threshold fail closed", () => {
  const raw = a.rawFloors[1];
  assert.ok(withV78Seams(raw).alignedSeams);
  for (const changed of [
    { ...raw, source: {} },
    {
      ...raw,
      polygons: raw.polygons.map((p) =>
        p.id === id(521) ? { ...p, points: p.points.slice(1) } : p,
      ),
    },
    { ...raw, walls: raw.walls.filter((w) => !same(w.a, [89.495, -60.7986])) },
    {
      ...raw,
      doors: raw.doors.map((d) =>
        d.id.endsWith("-door-435") ? { ...d, b: [0, 0] } : d,
      ),
    },
  ])
    assert.equal(withV78Seams(changed), changed);
});
test("Nine overlong SVG door marks terminate at real wall returns without moving plan anchors", () => {
  let count = 0;
  for (const floor of [...a.floors, ...load("v-86").floors]) {
    const { walls, doors } = floor;
    const fitted = frameReturns(walls, doors, floor.id);
    const drawn = indoorOpenings(walls, doors, floor.id);
    for (const [i, d] of fitted.doors.entries()) {
      const original = doors[i];
      if (d === original) continue;
      count++;
      assert.equal(d.id, original.id);
      assert.equal(original.cornerJamb, undefined);
      assert.deepEqual(
        drawn.doors.find((door) => door.id === d.id),
        d,
      );
      for (const end of ["a", "b"])
        if (!same(original[end], d[end])) {
          assert.ok(
            fitted.walls.some((w) => same(w.a, d[end]) || same(w.b, d[end])),
          );
          assert.ok(
            floor.polygons.some((p) => p.points.some((v) => same(v, d[end]))),
          );
        }
      assert.equal(frameReturns([], [original], floor.id).doors[0], original);
      const stale = { ...original, b: [0, 0] };
      assert.equal(frameReturns(walls, [stale], floor.id).doors[0], stale);
    }
  }
  assert.equal(count, 9);
});
test("MP-1 retains the outside outline but drops seven fully covered strokes", () => {
  const mp = load("mp-1").floors;
  for (const [level, n, short, whole] of [
    [-1, 2912, [-35.5355, 46.704], [-37.3493, 46.7036]],
    [2, 2834, [-1.78022, -38.830101], [-1.8654, -38.8955]],
  ]) {
    const { walls } = mp.find((floor) => floor.level === level);
    assert.equal(walls.length, n);
    assert.ok(walls.some((w) => same(w.a, whole)));
    assert.ok(
      !walls.some(
        (w) =>
          same(w.a, short) &&
          (level === 2 ? same(w.b, whole) : same(w.b, [-36.458, 46.704])),
      ),
    );
  }
});
