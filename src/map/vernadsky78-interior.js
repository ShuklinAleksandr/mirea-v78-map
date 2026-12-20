import { cyberVending } from "../data/vending.js";
import { vendingMachine } from "./vending-machine.js";
import { billiardsHall } from "./billiards-hall.js";
import { random } from "./surface-noise.js";
import {
  iron,
  ink,
  porcelain,
  maple,
  walnut,
  cornflower,
  localFrame,
  chair,
  table,
  workstation,
} from "./interior-furniture.js";

function sofa(kit, x, z, angle, tint) {
  kit.shade(x, z, 2.4, 0.99, angle);
  const { box } = localFrame(kit, x, z, angle);
  box(0, 0.172, 0, 2.218, 0.329, 0.811, ink);
  box(0, 0.606, 0.35, 2.251, 0.683, 0.201, tint);
  for (let i = -1; i <= 1; i++)
    box(i * 0.661, 0.401, -0.057, 0.636, 0.205, 0.664, tint);
  for (const side of [-1, 1])
    box(side * 1.066, 0.422, 0, 0.158, 0.542, 0.842, tint);
}

function sakura({ round, blossom, shade, beam }) {
  shade(0, 0, 1.6, 1.6);
  const bark = 0x75445e;
  round(0, 0.223, 0, 0.691, 0.438, ink);
  round(0, 0.448, 0, 0.589, 0.053, 0x523439);
  round(0, 0.913, 0, 0.149, 1.091, bark);
  // A spreading, uneven crown with lighter blossoms catching the lateral
  // lighting. Keep all sprays together in a single instanced draw.
  const pinks = [0xbf3976, 0xe94e94, 0xff7bb6, 0xffacd0, 0xffcfe3];
  let seed = 1200;
  const next = () => random(++seed);
  function spray([x, y, z], radius) {
    blossom(x, y, z, radius * 0.94, pinks[1], next() * 6, next());
    for (let j = 0; j < 11; j++) {
      const t = j * 2.4 + next() * 0.34;
      const r = (0.32 + Math.sqrt(j / 11) * 0.7) * radius;
      const dy = (0.53 - j / 10) * radius + (next() - 0.5) * 0.26;
      const shadeIndex = Math.max(
        0,
        Math.min(4, Math.floor(1.48 + 1.6 * next() + dy * 4)),
      );
      blossom(
        x + Math.cos(t) * r,
        y + dy,
        z + Math.sin(t) * r,
        radius * (0.37 + next() * 0.32),
        pinks[shadeIndex],
        t,
        dy * 3,
      );
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996;
    const point = (angle, d, y) => [
      Math.cos(angle) * d,
      y,
      Math.sin(angle) * d,
    ];
    const base = [0, 1.08 + next() * 0.35, 0];
    const fork = point(a, 0.57 + next() * 0.19, 2 + next() * 0.35);
    const bend = point(a + 0.12, 1.05 + next() * 0.25, 2.38 + next() * 0.28);
    beam(base, fork, 0.122, bark);
    beam(fork, bend, 0.074, 0x904967);
    spray(bend, 0.38);
    spray(point(a, 0.528, 2.64 + next() * 0.23), 0.411);
    for (const side of [-1, 1]) {
      const tip = point(
        a + side * 0.159,
        1.43 + next() * 0.36,
        2.02 + next() * 0.56,
      );
      beam(bend, tip, 0.05, bark);
      spray(tip, 0.286 + next() * 0.124);
    }
  }
  spray([0, 2.88, 0], 0.37);
}

// Purple arena lighting, a flowering tree and a lounge in the computing wing.
// Its external walls and the only mapped access remain the source geometry.
function cyberZone(kit) {
  const room = localFrame(kit, -27, 58, 0.303);
  const { box } = room;
  const lilac = 0x9664ff,
    cyan = 0x4bebfa;
  for (let i = 0; i < 8; i++) {
    const color = i % 2 ? cyan : lilac;
    const x = -16.95 + i * 4.86;
    box(x, 0.622, -8.055, 4.76, 1.226, 0.233, ink);
    box(x, 1.244, -8.048, 4.731, 0.054, 0.253, color, 0, "light");
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      box(
        x + 0.584 * Math.sin(a),
        0.602 - 0.472 * Math.cos(a),
        -7.919,
        0.64,
        0.043,
        0.066,
        color,
        0,
        "light",
        a,
      );
    }
  }
  for (const x of [-14.45, -7.11, 4.63, 12.16]) {
    for (const v of [-4.26, 0.16, 5.08]) {
      const station = localFrame(room, x, v);
      for (const z of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          workstation(
            station,
            i * 1.238,
            z * 0.38,
            z === 1 ? lilac : cornflower,
            z === 1 ? 0 : Math.PI,
          );
      }
      box(x, 0.017, v, 4.08, 0.025, 2.566, 0x424761);
      box(x, 0.035, v, 3.719, 0.022, 0.102, cyan, 0, "light");
    }
  }
  const lounge = localFrame(room, -0.985, -1.319, Math.PI / 2);
  sakura(lounge);
  for (const side of [-1, 1]) {
    sofa(lounge, 0, 2.054 * side, side === 1 ? 0 : Math.PI, 0x2d233f);
    sofa(lounge, 2.489 * side, 0, (side * Math.PI) / 2, ink);
    box(side * 1.318, 0.223, 0, 0.661, 0.414, 1.094, ink);
    box(side * 1.318, 0.445, 0, 0.716, 0.036, 1.148, 0x80619a);
  }
  for (let i = 0; i < 3; i++) {
    const p = localFrame(room, 0.743 + i * 5.439, 10.16);
    table(p, 0, 0, 2.558, 1.538, iron);
    for (let j = -1; j <= 1; j++) {
      chair(p, j * 0.846, 0.965, 0, 0x74af45);
      chair(p, j * 0.846, -0.965, Math.PI, 0xc03c65);
    }
  }
}

function tennis({ box, shade }, x, z) {
  shade(x, z, 2.95, 1.65);
  const blue = 0x255fbd;
  box(x, 0.75, z, 2.74, 0.073, 1.525, blue);
  for (const side of [-1, 1]) {
    box(x + side * 1.34, 0.791, z, 0.038, 0.011, 1.495, porcelain);
    box(x, 0.791, z + side * 0.74, 2.728, 0.011, 0.036, porcelain);
    box(x + side * 1.012, 0.695, z, 0.058, 0.068, 1.413, iron);
    for (const v of [-0.61, 0.61])
      box(x + side * 1.012, 0.377, z + v, 0.065, 0.745, 0.065, iron);
  }
  box(x, 0.788, z, 2.73, 0.014, 0.017, porcelain);
  box(x, 0.875, z, 0.024, 0.165, 1.753, ink);
  box(x, 0.96, z, 0.032, 0.024, 1.764, porcelain);
}

function gallery(kit) {
  // The window edge of this gallery slants by ~17 degrees in the source.
  for (const x of [
    23.49, 18.37, 13.13, 8.05, 2.96, -2.16, -7.4, -12.86, -21.724, -29.08,
  ]) {
    const seat = localFrame(kit, x, 25.89 - 0.313 * x, 0.303);
    sofa(seat, 0, 0, Math.PI, 0xec9227);
    seat.box(0, 0.512, -0.508, 2.71, 1.046, 0.151, 0xe7b657);
    seat.box(0, 1.076, -0.508, 2.759, 0.089, 0.222, porcelain);
    seat.box(1.76, 0.017, 1.852, 0.073, 0.018, 4.08, porcelain);
  }
}

function upperHall(kit) {
  const { box, round, sphere } = kit;
  for (const [x, z] of [
    [37, 12.25],
    [39.44, 25.97],
    [57.38, 4.6],
    [59.52, 26.8],
    [66.94, 15.88],
  ]) {
    kit.shade(x, z, 1.1, 1.1);
    box(x, 0.647, z, 0.744, 1.283, 0.744, 0xd7c9ae);
    for (let i = 0; i < 3; i++)
      box(x, 0.249 + i * 0.355, z, 0.765, 0.015, 0.764, 0xf6e2bf);
    box(x, 1.29, z, 0.797, 0.123, 0.794, ink);
  }
  // Cafe rail parallel to the street-side glazing. Segmented to preserve
  // both cross aisles, with the pale circuit pattern seen in the photos.
  const terrace = localFrame(kit, 78.72, 14.918, -0.269);
  for (const row of [0, 1, 2, 3, 4, 5]) {
    const v = row * 1.773;
    terrace.box(-0.33, 0.463, v, 0.081, 0.854, 1.731, 0xb7d3de);
    terrace.box(-0.33, 0.94, v, 0.089, 0.091, 1.789, iron);
    for (let i = -3; i <= 3; i++) {
      terrace.box(
        -0.388,
        0.437,
        v + i * 0.231,
        0.048,
        i % 2 ? 0.593 : 0.376,
        0.034,
        porcelain,
      );
      terrace.box(
        -0.405,
        i % 2 ? 0.74 : 0.633,
        v + i * 0.231,
        0.036,
        0.034,
        0.192,
        porcelain,
      );
    }
  }
  for (let i = 0; i < 4; i++) {
    const v = 1.114 + i * 2.166;
    terrace.shade(0.881, v, 0.98, 0.98);
    terrace.round(0.881, 0.68, v, 0.494, 0.069, iron);
    terrace.round(0.881, 0.341, v, 0.062, 0.676, ink);
    for (const side of [-1, 1])
      chair(terrace, 0.881, v + 0.63 * side, side > 0 ? 0 : Math.PI, 0x3e5366);
  }
  for (const [x, z] of [
    [79.536, 14.56],
    [77.079, 24.298],
    [62.04, 30.96],
    [33.83, 27.47],
  ]) {
    round(x, 0.236, z, 0.334, 0.466, porcelain);
    for (let j = 0; j < 6; j++)
      sphere(
        x + 0.253 * Math.sin(j),
        0.781 + 0.145 * Math.cos(j * 2.37),
        z + 0.235 * Math.cos(j),
        0.256,
        j % 2 ? 0x3f8153 : 0x68af74,
      );
  }
}

function wardrobe(kit) {
  const bay = localFrame(kit, 25.914, 18.944, 0.203);
  bay.box(3.229, 0.431, 0, 0.465, 0.82, 19.525, walnut);
  bay.box(3.229, 0.872, 0, 0.58, 0.082, 19.537, maple);
  for (let j = -6; j <= 6; j++) {
    const z = j * 1.538;
    bay.box(-0.072, 1.032, z, 3.889, 0.083, 0.073, iron);
    for (const x of [-1.987, 1.847]) bay.round(x, 0.528, z, 0.047, 1.052, ink);
    for (let i = 0; i < 13; i++)
      bay.box(
        -1.77 + i * 0.28,
        0.561,
        z,
        0.213,
        0.842,
        0.537,
        [iron, 0x815b58, ink, 0x43637d][i % 4],
      );
  }
}

export function vernadsky78Interior(kit, areas, floor, tile) {
  if (floor.id === "v-78-floor1") {
    if (areas.has(cyberVending.approach.area)) {
      tile([cyberVending.approach.area], { tint: 0xe7dcca, repeat: 3.64 });
      billiardsHall(kit, false);
      vendingMachine(kit, cyberVending.machine, 0.303 - Math.PI / 2, 0x596573);
    }
    if (areas.has("v-78--floor-1--6h2")) {
      tile(["v-78--floor-1--6h2"], {
        tint: 0x5b536f,
        dark: 0x403358,
        repeat: 4,
      });
      cyberZone(kit);
    }
    if (areas.has("v-78--floor-1--6je")) {
      const lab = localFrame(kit, 63.09, 2.633, -0.23);
      for (const x of [-1.38, 0, 1.38]) workstation(lab, x, 0, 0xe38a48);
    }
    tile(
      [440, 475, 480].map((i) => "v-78-floor1-area-" + i),
      { tint: 0xeee7d8 },
    );
    if (areas.has("v-78-floor1-area-475"))
      for (const x of [44.51, 49.57, 54.39]) tennis(kit, x, 14.583);
    if (areas.has("v-78-floor1-area-440")) gallery(kit);
  }
  if (floor.id !== "v-78-floor2") return;
  if (areas.has("v-78-floor2-area-6")) {
    tile(["v-78-floor2-area-6"], { tint: 0xf7ecdc, repeat: 3.64 });
    upperHall(kit);
  }
  if (areas.has("v-78-floor2-area-328")) {
    tile(["v-78-floor2-area-328"], {
      tint: 0xe9bb83,
      dark: 0x9c745a,
      repeat: 1.18,
      parquet: true,
    });
    billiardsHall(kit, true);
  }
  if (areas.has("v-78--floor-2--9yc")) wardrobe(kit);
}
