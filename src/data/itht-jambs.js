// The SVG uses a standard 0.80 symbol even where the common side is
// shorter. Retain the graph crossing, trim just the overrun and carry
// the adjoining jamb to the return. These spans are not survey widths.
const plans = {
  2: "a96754c89d9517b89dcac3304648085969d3f2b72c4c2b3605d610ce59eec06b",
  3: "f6e5863fc4d5a34e1aeb29fc467497d8d524215640ffeea782fa099906a63f61",
  4: "0c02407ca31b7622590c08e5b7a16733ad86339d28c4fced6958f1477a02b6f7",
  5: "0c24b3abfa1b57851d4c2569655f16df7b8a128a94abee73551ff41c8622754d",
};
const rules = {
  // Door, end treatments, adjoining areas, original symbol and shared edge.
  // Unlisted ends stay unchanged.
  2: [
    [
      100,
      { a: "wall", b: "wall" },
      143,
      "v-86--floor-4--4ia",
      [42.6462, 13.8752],
      [42.6523, 14.6752],
      [42.6465, 13.9185],
      [42.6515, 14.5745],
    ],
  ],
  3: [
    [
      8,
      { a: "shared", b: "shortPier" },
      26,
      34,
      [-35.4454, 43.6692],
      [-35.4358, 42.8692],
      [-35.4455, 43.6755],
      [-35.4365, 42.9245],
    ],
    [
      57,
      { a: "wall", b: "shared" },
      6,
      26,
      [-35.4661, 44.4645],
      [-35.4452, 43.6648],
      [-35.4655, 44.4425],
      [-35.4455, 43.6755],
    ],
  ],
  4: [
    [
      25,
      { b: "wall" },
      5,
      7,
      [-86.8167, 46.831],
      [-86.7999, 46.0311],
      [-86.8375, 47.8235],
      [-86.8015, 46.1055],
    ],
    [
      3,
      { a: "wall" },
      28,
      32,
      [-35.4134, 44.3921],
      [-35.3933, 43.5923],
      [-35.4115, 44.3175],
      [-35.3925, 43.5585],
    ],
    [
      67,
      { a: "wall", b: "junction" },
      73,
      75,
      [41.3572, 4.4937],
      [41.3616, 5.2937],
      [41.3575, 4.5495],
      [41.3615, 5.2765],
    ],
  ],
  5: [
    [
      24,
      { a: "wall" },
      21,
      26,
      [-76.9397, 48.8468],
      [-76.1397, 48.8574],
      [-76.8875, 48.8475],
      [-68.6265, 48.9565],
    ],
  ],
};
const cache = new WeakMap();
const near = (a, b, eps = 0.00001) =>
  a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;
function shares(ring, a, b) {
  return ring?.some((p, i) => {
    const q = ring[(i + 1) % ring.length];
    return (near(p, a) && near(q, b)) || (near(p, b) && near(q, a));
  });
}
export function withIthtJambs(floor) {
  const level = floor?.level;
  if (
    !rules[level] ||
    floor.id !== "v-86-floor" + level ||
    floor.ithtJambs ||
    floor.source?.svgSha256 !== plans[level]
  )
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  const findDoor = (n) =>
    floor.doors?.find(
      (d) =>
        d.id === floor.id + "-door-" + n &&
        d.source === "source-svg-door-opening",
    );
  const ring = (k) =>
    floor.polygons?.find(
      (p) => p.id === (typeof k === "number" ? floor.id + "-area-" + k : k),
    )?.points;
  const walls = floor.walls?.slice(),
    changes = new Map();
  if (!walls) return floor;
  for (const [number, ends, x, y, a, b, start, end] of rules[level]) {
    const d = findDoor(number);
    if (
      !near(d?.a, a) ||
      !near(d?.b, b) ||
      !shares(ring(x), start, end) ||
      !shares(ring(y), start, end)
    )
      return floor;
    const door = { ...d, cornerJamb: true };
    for (const [key, corner] of [
      ["a", start],
      ["b", end],
    ]) {
      // The first two openings on level 3 meet at one T-junction.
      // Snap the 6 mm remnant on door 8 to the very same corner.
      if (!ends[key]) continue;
      if (!near(d[key], corner, 0.105)) return floor;
      door[key] = corner;
      if (ends[key] === "shared") {
        door.sharedJamb = key;
        continue;
      }
      if (ends[key] === "shortPier") {
        door.slimJamb = key;
        const before = findDoor(38);
        if (
          !near(before?.a, [-35.4352, 42.8711]) ||
          !shares(ring(2), corner, [-35.4135, 41.9575])
        )
          return floor;
        walls.push({
          a: before.a,
          b: corner,
          source: "registered-plan-return",
          confidence: "source-plan",
        });
        continue;
      }
      if (ends[key] === "junction") continue;
      const joints = [];
      for (const [i, w] of walls.entries())
        for (const side of ["a", "b"])
          if (
            w.source === "source-svg-boundary" &&
            near(w[side], d[key], 0.002)
          )
            joints.push([i, side]);
      if (joints.length !== 1) return floor;
      const [[i, side]] = joints;
      walls[i] = { ...walls[i], [side]: corner };
    }
    changes.set(d, door);
  }
  const result = {
    ...floor,
    walls,
    doors: floor.doors.map((d) => changes.get(d) || d),
    ithtJambs: true,
  };
  cache.set(floor, result);
  return result;
}
