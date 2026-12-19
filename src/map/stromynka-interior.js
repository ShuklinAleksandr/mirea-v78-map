import {
  assemblyHall,
  iron,
  ink,
  porcelain,
  maple,
  walnut,
  cornflower,
  chair,
  table,
} from "./interior-furniture.js";

// The yellow ribs, low grey dado and light floor are based on the corridor
// in the university photo gallery. Keep them clipped to the mapped side of
// the wing and break the stripe at the actual cut-outs in the displayed walls.
function corridor({ box }, areas, walls, doors) {
  const long = areas.has("s-20-floor1-area-85");
  const short = areas.has("s-20-floor1-area-171");
  if (!long && !short) return;
  const from = long ? -56.22 : -0.8,
    to = short ? 6.22 : -0.94;
  const center = (z) => -49.91 + z * 0.0058;
  for (let i = -1; i <= 1; i++)
    box(
      center((from + to) / 2) + i * 0.064,
      0.01,
      (from + to) / 2,
      0.035,
      0.01,
      to - from,
      0xf5c340,
      0.0058,
    );
  for (const { a, b } of walls) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (
      z < from ||
      z > to ||
      Math.abs(x + 50) > 1.86 ||
      Math.abs(x + 50) < 1 ||
      Math.abs(a[0] - b[0]) > 0.16
    )
      continue;
    const side = Math.sign(-50 - x);
    const length = Math.abs(a[1] - b[1]);
    if (length < 0.1) continue;
    const angle = Math.atan((a[0] - b[0]) / (a[1] - b[1]));
    box(x + side * 0.079, 0.54, z, 0.022, 0.151, length, 0x798795, angle);
    box(x + side * 0.08, 0.05, z, 0.028, 0.08, length, iron, angle);
  }
  for (const { a, b } of doors) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (
      z < from + 0.28 ||
      z > to - 0.28 ||
      Math.abs(x + 50) > 1.86 ||
      Math.abs(x + 50) < 1
    )
      continue;
    const side = Math.sign(x + 50);
    box(center(z) + 0.21 * side, 0.012, z, 0.31, 0.013, 0.26, 0xf2c033);
    // Finish the reveals only. A closed slab would hide the route into the room.
    for (const at of [a, b])
      box(at[0] - side * 0.108, 0.437, at[1], 0.044, 0.86, 0.072, 0x50342e);
  }
}

function vestibule({ box, round, beam, dot, shade }) {
  for (const side of [-1, 1]) {
    const x = -49.106 + side * 1.133;
    box(x, 0.658, 21.723, 0.466, 1.303, 0.143, 0x82a1b3);
    for (const edge of [-1, 1])
      box(x + edge * 0.233, 0.667, 21.723, 0.046, 1.324, 0.16, porcelain);
    dot(x, 0.724, 21.807, 0.118, 0xf5c437);
    box(x, 0.54, 21.722, 0.472, 0.058, 0.176, porcelain);
  }
  for (const x of [-50.69, -49.67, -48.65, -47.63]) {
    shade(x, 15.46, 0.325, 1.25);
    box(x, 0.49, 15.46, 0.2, 0.96, 1.14, iron);
    box(x, 0.975, 15.46, 0.225, 0.064, 1.17, 0xb6c4ca);
    box(x, 1.013, 15.86, 0.147, 0.05, 0.265, ink);
    box(x, 1.044, 15.88, 0.085, 0.014, 0.1, 0x57efc9, 0, "light");
    for (const z of [14.95, 15.97])
      box(x, 0.44, z, 0.214, 0.79, 0.05, 0xb0bec7);
    if (x < -48)
      beam([x + 0.09, 0.66, 15.5], [x + 0.57, 0.51, 15.63], 0.039, iron);
  }
  for (const x of [-50.2, -49.16, -48.12]) {
    for (const s of [-1, 1])
      box(x + 0.443 * s, 0.72, 19.5, 0.087, 1.42, 0.26, 0xd1d8da);
    box(x, 1.414, 19.5, 0.942, 0.092, 0.26, porcelain);
    box(x, 1.402, 19.639, 0.136, 0.047, 0.013, 0x7dedc6, 0, "light");
  }
  for (const x of [-50.81, -47.43]) {
    round(x, 0.334, 14.01, 0.158, 0.662, iron);
    dot(x, 0.47, 14.17, 0.085, porcelain);
  }
}

function cloakroom({ box, round }) {
  for (const [z, d] of [
    [-5.15, 6.14],
    [3.91, 3.37],
  ]) {
    box(-47.49, 0.47, z, 0.36, 0.91, d, walnut);
    box(-47.49, 0.968, z, 0.55, 0.091, d + 0.05, maple);
    for (let j = 0; j < d / 0.4; j++)
      box(
        -47.68,
        0.46,
        z - d / 2 + 0.116 + j * 0.399,
        0.027,
        0.842,
        0.052,
        0xdfb67d,
      );
  }
  // Recess at the west side of this polygon belongs to the washrooms.
  for (let z = -8.51; z < 5.94; z += 1.25) {
    for (const x of [-44.73, -42.9]) round(x, 0.602, z, 0.038, 1.192, iron);
    box(-43.82, 1.18, z, 1.96, 0.07, 0.07, iron);
    for (let i = 0; i < 7; i++) {
      const x = -44.58 + i * 0.245;
      box(
        x,
        0.69,
        z,
        0.152,
        0.82,
        0.416,
        [ink, 0x664647, iron, 0x415c7d][i % 4],
      );
      box(x, 1.117, z, 0.028, 0.112, 0.032, iron);
    }
  }
}

function canteen(kit, hasWest, hasEast) {
  const { box } = kit;
  function diningRow(x, z, n) {
    for (let i = 0; i < n; i++) {
      const v = z + i * 2.35;
      table(kit, x, v, 1.545, 0.767, porcelain);
      for (const side of [-1, 1])
        for (const offset of [-0.395, 0.395])
          chair(
            kit,
            x + offset,
            v + 0.61 * side,
            side === 1 ? 0 : Math.PI,
            i % 2 ? cornflower : 0xc3773e,
          );
      box(x, 0.842, v, 0.165, 0.164, 0.075, maple);
    }
  }
  if (hasWest) {
    for (const x of [44, 47.38]) diningRow(x, -59.76, 4);
  }
  if (hasEast) {
    for (const x of [53.5, 56.98]) diningRow(x, -51.7, 4);
    box(58.13, 0.49, -55.14, 0.73, 0.975, 3.15, walnut);
    box(58.13, 0.997, -55.14, 0.846, 0.07, 3.19, porcelain);
    for (let i = 0; i < 4; i++)
      box(58.1, 1.053, -56.2 + i * 0.71, 0.51, 0.07, 0.593, iron);
  }
}

export function stromynkaInterior(kit, areas, floor, tile) {
  if (floor.id === "s-20-floor4" && areas.has("s-20--floor-3--3cs"))
    assemblyHall(kit, 56.4, 67.63, 8, 7);
  if (floor.id !== "s-20-floor1") return;
  const has = (id) => areas.has("s-20--floor-0--" + id);
  const halls = [
    "s-20--floor-0--11j",
    ...[29, 171, 85].map((i) => "s-20-floor1-area-" + i),
  ];
  tile(halls, { tint: 0xd9d3c9 });
  corridor(kit, areas, floor.walls, floor.doors);
  if (has("11j")) vestibule(kit);
  if (has("10a")) cloakroom(kit);
  if (has("14q")) {
    const { box } = kit;
    box(-51.224, 0.663, -6.22, 0.079, 0.55, 0.55, porcelain);
    for (const [h, w] of [
      [0.102, 0.378],
      [0.378, 0.102],
    ])
      box(-51.178, 0.663, -6.22, 0.022, h, w, 0x14867a);
  }
  canteen(kit, has("10x"), has("12y"));
}
