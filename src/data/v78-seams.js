import { planOutlineKey } from "./plan-guard.js";
import { knownWingPlan } from "./standard-stairs.js";

const cache = new WeakMap();

// Only these particular pieces of the SVG are two representations of
// the same face. Do not snap all close edges on a floor. A narrow offset
// at a doorway or a stair can be intentional.
const faces = new Map([
  [181, "6b0b0d80"],
  [480, "b6e8fc10"],
  [490, "fc11c9cb"],
  [512, "51eacd84"],
  [520, "25e0c72e"],
  [521, "16c10a81"],
  [536, "1e3c4bc6"],
  [538, "f8d30bbf"],
  [540, "8a59f8d0"],
  ["6jd", "0b047247"],
  ["6ct", "2a53b019"],
  ["6da", "cc78cbdb"],
]);

// First point, number of strokes and fingerprint of *both* endpoints
// in the original order. Check neighbouring strokes we intend to retain
// too. Absolute indices change when unrelated doors are restored.
const runs = {
  hall: [52.591, -6.6276, 7, "d02e82e9"],
  side: [56.429, -5.5176, 3, "afea800b"],
  wc: [54.712, -5.7876, 5, "8a61ba4d"],
  west: [82.3106, 64.6599, 3, "5841b05e"],
  south: [83.255, 64.2534, 3, "4d4b0904"],
  corner: [99.6289, 70.2761, 4, "60aa3da5"],
  east: [100.0238, 69.1051, 5, "be23dec1"],
  lip: [88.229, 32.4954, 2, "a18cf601"],
  end: [90.979, 36.4534, 2, "6f856ead"],
  north: [87.56, 32.7154, 3, "54ccd2c4"],
  front: [65.941, 26.8034, 20, "fb37061c"],
  back: [69.0928, 16.3523, 57, "27032e9b"],
  tail: [69.242, 15.8574, 2, "d047c2ac"],
  v220: [95.197, -58.5316, 1, "daebe9f1"],
  v221: [89.495, -60.7986, 1, "4e8b76bd"],
  full1: [-31.584, -47.0236, 1, "12cca967"],
  full2: [59.898, 4.9134, 1, "4fa90e8f"],
  full3: [54.452, -3.8026, 1, "a7f2cc5d"],
  full4: [57.699, -0.8526, 1, "04ebd3e2"],
  covered1: [-32.9629, -46.574, 1, "38640642"],
  covered2: [60.2936, 3.103, 1, "eb97faa9"],
  covered3: [54.287, -2.879, 1, "8447c31c"],
  covered4: [59.0161, -0.5367, 1, "14625cf1"],
};

function sections(walls) {
  const result = {};
  const start = new Map();
  for (const [k, [x, z]] of Object.entries(runs)) start.set(x + "," + z, k);
  for (const [i, w] of walls.entries()) {
    const key = start.get(String(w.a));
    if (!key) continue;
    const [, , size, digest] = runs[key];
    const set = walls.slice(i, i + size);
    if (
      !set.every((v) => v.source === "source-svg-boundary") ||
      planOutlineKey({ points: set.map((v) => [v.a, v.b]) }) !== digest
    )
      continue;
    if (result[key]) return null;
    result[key] = set;
  }
  return Object.keys(result).length === start.size ? result : null;
}

export function withV78Seams(floor) {
  if (floor?.level !== 1 || floor.alignedSeams || !knownWingPlan(floor))
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  const items = new Map(),
    change = new Map();
  for (const [k, digest] of faces) {
    const id =
      typeof k === "number" ? floor.id + "-area-" + k : "v-78--floor-1--" + k;
    const p = floor.polygons?.find((a) => a.id === id);
    if (planOutlineKey(p) !== digest) return floor;
    items.set(k, p);
  }
  const door = floor.doors?.find((d) => d.id === "v-78-floor1-door-435");
  if (
    door?.source !== "source-svg-door-opening" ||
    String(door.a) !== "67.4616,21.7613" ||
    String(door.b) !== "67.7214,20.8996"
  )
    return floor;
  const w = floor.walls && sections(floor.walls);
  if (!w) return floor;
  const points = (k) => items.get(k).points;
  function splice(k, i, n, ...values) {
    const item = items.get(k),
      ring = item.points.slice();
    ring.splice(i, n, ...values);
    change.set(item, { ...item, points: ring });
  }
  const erase = new Set(),
    fresh = [];
  function replace(parts, ...chains) {
    parts.forEach((item) => erase.add(item));
    for (const chain of chains)
      for (let j = 1; j < chain.length; j++)
        fresh.push({ ...parts[0], a: chain[j - 1], b: chain[j] });
  }
  // Door 435 splits the straight 480/512 seam in two. One trace consists
  // of short chords around the wrap of the second ring.
  const [a, b] = points(480);
  splice(512, 0, points(512).length, ...points(512).slice(44, 173));
  replace([...w.front, ...w.back, ...w.tail], [a, door.a], [door.b, b]);

  // Preserve the actual turn of the WC boundary and the wall of 490.
  // The two new vertices are intersections with the outer edges of 181.
  const c = [52.56214325194265, -6.021608290795591],
    d = [54.833086540461835, -5.768559018098606];
  const bath = points("6jd"),
    hall = points(181),
    side = points(490);
  splice(181, 46, 1, c, bath[4], bath[3], d);
  replace(
    [...w.hall, ...w.side, ...w.wc],
    [hall[45], c, bath[4], bath[3], d, hall[47]],
    [bath[5], c],
    [bath[3], bath[2]],
    [d, side[2]],
  );

  // Three wedges on the perimeter of the circular hall, outside its
  // seating area. Keep the existing tangents at each intersection.
  const left = [82.45725042353304, 64.86417701948253],
    right = [82.64782337549059, 64.71826960314002];
  splice(520, 90, 1, left, right);
  replace(
    [...w.west, ...w.south],
    [points(520)[89], left],
    [right, points(520)[91]],
    [points(521)[139], right, left, points(521)[140]],
  );
  const s = points(521),
    e = points(538);
  splice(521, 76, 2, e[96], e[95]);
  replace(
    [...w.corner, ...w.east],
    [s[75], e[96], e[95], s[78]],
    [e[94], e[95]],
    [e[96], e[97]],
  );
  const p = [88.23495778423249, 32.511328256786044],
    q = [89.40808624450948, 32.15663589602624];
  const lip = points(540);
  splice(540, 0, lip.length, p, ...lip.slice(1, 14), q);
  replace(
    [...w.north, ...w.lip, ...w.end],
    [points(536)[162], p, q, points(536)[163]],
    [p, lip[1]],
    [lip[13], q],
  );

  // Full-width strokes already cover these five shorter marks.
  replace([
    ...w.v221,
    ...w.covered1,
    ...w.covered2,
    ...w.covered3,
    ...w.covered4,
  ]);
  const view = {
    ...floor,
    alignedSeams: true,
    polygons: floor.polygons.map((p) => change.get(p) || p),
    walls: floor.walls.filter((item) => !erase.has(item)).concat(fresh),
  };
  cache.set(floor, view);
  return view;
}
