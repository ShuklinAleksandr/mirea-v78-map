import { kGeometry } from "./k-vestibule.js";
import { kProfile as k, withKVestibuleFloor } from "../data/k-vestibule.js";
import { displayCase } from "./dining-furniture.js";
import { vendingMachine } from "./vending-machine.js";
import { seasonalLobby } from "./seasonal-lobby.js";
import { withContactShadows } from "./interior-furniture.js";
import { kLanding } from "./indoor-scale.js";
import { kApproaches, kStep } from "../data/k-approaches.js";
import { kPlatforms } from "./k-approaches.js";
import { vendingStops } from "../data/vending.js";
import * as THREE from "three";
import { createV86Court } from "./vernadsky86.js";
import { landmarkKit } from "./landmark-kit.js";

const steel = 0x51677b,
  oak = 0xb87847,
  slate = 0x26374a,
  glass = 0x7dbad1,
  ivory = 0xf5ebd6;
const amber = 0xe6a918,
  petrol = 0x12675c;

// Fit one repeating procedural terrazzo motif to the actual floor contours.
// No photography, people, or additional external requests in the map bundle.
function mosaic(floor, flatGeometry) {
  if (typeof document === "undefined" || !flatGeometry) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#a9a39e";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 812;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = Array.from({ length: 10 }, (_, i) =>
    Array.from({ length: 10 }, (_, j) => [
      j * 28 + (j % 9 ? rand() * 17 : 2),
      i * 28 + (i % 9 ? rand() * 17 : 2),
    ]),
  );
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const [a, b, c, d] = [
        rows[i][j],
        rows[i + 1][j],
        rows[i + 1][j + 1],
        rows[i][j + 1],
      ];
      for (const vertices of rand() > 0.55
        ? [
            [a, b, c],
            [c, d, a],
          ]
        : [[a, b, c, d]]) {
        ctx.beginPath();
        for (const p of vertices) ctx.lineTo(...p);
        ctx.closePath();
        ctx.fillStyle = ["#eee6da", "#ddd7cf", "#c7c1bc", "#e6dcce", "#d4d1cd"][
          Math.floor(rand() * 5)
        ];
        ctx.fill();
        ctx.strokeStyle = "#b0aba6";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  ctx.strokeStyle = "#f1ede4";
  ctx.lineWidth = 9;
  ctx.strokeRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.32, 0.32);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.89 });
  material.userData.darkColor = 0x647792;
  const group = new THREE.Group();
  group.name = "Мозаика вестибюля";
  const ids = floor.level === 0 ? [39] : [31, 32, 37, 321];
  for (const id of ids) {
    const p = floor.polygons.find((p) => p.id === floor.id + "-area-" + id);
    const geometry =
      p &&
      kGeometry(
        p,
        floor.kVestibule && floor.level ? floor.floorRise || 3.6 : 0,
        (q) => flatGeometry(q, 0.136),
      );
    if (geometry) group.add(new THREE.Mesh(geometry, material));
  }
  if (!group.children.length) {
    map.dispose();
    material.dispose();
    return null;
  }
  return group;
}

function rail({ box, beam }, x1, z1, x2, z2, y1 = 0, y2 = 0) {
  beam([x1, y1 + 0.94, z1], [x2, y2 + 0.94, z2], 0.067, slate);
  const n = Math.ceil(Math.hypot(x1 - x2, z1 - z2) / 0.39);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    box(
      x1 + (x2 - x1) * t,
      y1 + (y2 - y1) * t + 0.46,
      z1 + (z2 - z1) * t,
      0.033,
      0.92,
      0.033,
      steel,
    );
  }
}
function bench({ box, shade }, x, z) {
  shade(x, z, 0.54, 2.78);
  for (const dz of [-1.12, 1.12]) box(x, 0.2, z + dz, 0.47, 0.39, 0.11, slate);
  for (let i = -1; i <= 1; i++)
    box(x + i * 0.17, 0.43, z, 0.155, 0.091, 2.77, 0x76513b);
}
function machines(kit, stop) {
  const { box, round } = kit;
  const kWing = stop.building === "К";
  // The K corridor has a lime cabinet and a black coffee machine. By the
  // cash machine the coffee unit is on the other side of a wood surround.
  vendingMachine(
    kit,
    stop,
    kWing
      ? { snack: 0x96b139, coffee: 0x261f20, trim: 0x976333 }
      : { snack: 0x634938, coffee: 0x4b372a, coffeeLeft: true },
  );
  if (kWing) {
    // Benches back onto low window sills overlooking the central court.
    // Follow the slight skew of the courtyard edge on the source plan.
    for (let i = 0; i < 10; i++) {
      const z = 17.15 + i * 2.99;
      const x = 21.6245 + ((z - 15.2945) * 0.28) / 33.126 + 0.105;
      box(x, 1.37, z, 0.073, 1.56, 2.7, 0xb4d8ea);
      box(x + 0.035, 0.593, z, 0.245, 0.09, 2.79, ivory);
      for (const dz of [-1.34, 0, 1.34])
        box(x + 0.052, 1.37, z + dz, 0.06, 1.58, 0.062, ivory);
      for (const y of [1.804, 2.14])
        box(x + 0.042, y, z, 0.076, 0.064, 2.76, ivory);
    }
  } else {
    // Frame the white doors in the recorded opening, keeping the path free.
    for (const z of [60.23, 61.57])
      box(31.99, 1.025, z, 0.18, 2.05, 0.104, ivory);
    box(31.99, 2.035, 60.9, 0.18, 0.127, 1.47, ivory);
    for (const z of [60.68, 60.79, 60.9])
      box(27.79, 0.017, z, 8.32, 0.022, 0.054, amber);
    for (const dx of [-0.11, 0, 0.11])
      box(23.62 + dx, 0.017, 58.1, 0.056, 0.018, 5.4, amber);
    box(23.62, 0.025, 60.79, 0.58, 0.033, 0.58, amber);
    // The cash machine faces the vending area across the tactile strip.
    box(27.5, 0.81, 59.32, 0.89, 1.62, 0.64, petrol);
    box(27.5, 1.21, 59.646, 0.71, 0.58, 0.035, slate);
    box(27.5, 1.21, 59.682, 0.619, 0.47, 0.022, 0x86d7d1);
    box(27.5, 0.876, 59.78, 0.71, 0.075, 0.34, steel);
    box(27.5, 0.67, 59.661, 0.47, 0.064, 0.053, slate);
    round(31.62, 0.332, 62.4, 0.18, 0.66, steel);
    round(31.62, 0.658, 62.4, 0.185, 0.04, slate);
  }
}
// The photographed K plan shows a short climb from the window corridor.
function halfFlight(kit, { z, lo, hi, panels }, deck) {
  const { box } = kit;
  const { foot, head, count } = kStep;
  const step = (head - foot) / count;
  for (const [from, to] of [
    [lo, z - kStep.half],
    [z + kStep.half, hi],
  ]) {
    rail(kit, 25.87, from, 25.87, to, deck, deck);
    const center = (from + to) / 2;
    box(
      panels[center < z ? 0 : 1],
      deck + 0.439,
      center,
      0.133,
      0.879,
      Math.min(1.34, to - from - 0.1),
      oak,
    );
  }
  for (let i = 0; i < count; i++) {
    const h = ((i + 1) * deck) / count - 0.015;
    const x = foot + (i + 0.5) * step;
    box(x, h / 2, z, step, h, 2.04, 0xd1cdc7);
    box(x - 0.014, h, z, step + 0.02, 0.03, 2.065, ivory);
  }
  for (const side of [-1, 1]) {
    rail(
      kit,
      25.923,
      z + side * 1.038,
      27.467,
      z + side * 1.038,
      deck / count,
      deck,
    );
    box(25.863, 0.462, z + side * 1.066, 0.15, 0.915, 0.067, ivory);
    box(25.775, 0.781, z + side * 1.066, 0.052, 0.17, 0.256, 0x883b6c);
  }
}

function auditoriumDoors(kit, floor) {
  const { box } = kit;
  for (const door of floor.doors) {
    const { a, b } = door;
    const landing = kLanding(door);
    if (landing !== null && floor.kApproaches) {
      const area = kApproaches.find((a) => a.z === landing);
      if (area && floor.polygons.some((p) => p.id === area.areaId))
        halfFlight(kit, area, kStep.fraction * (floor.floorRise || 3.6));
      continue;
    }
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (x < -27 || x > 32 || z < 5 || z > 56) continue;
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (length < 0.35 || length > 2.65) continue;
    const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const wc = Math.abs(x - 26.5) < 0.2 && z > 48 && z < 53.5;
    for (const side of [-1, 1]) {
      const dx = (side * Math.cos(angle) * length) / 2,
        dz = (-side * Math.sin(angle) * length) / 2;
      box(x + dx, 0.61, z + dz, 0.082, 1.22, 0.19, wc ? slate : oak, angle);
    }
    // A timber threshold leaves the centre open, including on route lines.
    box(x, 0.054, z, length, 0.03, 0.24, wc ? slate : oak, angle);
  }
}
// Two portals, five brushed steel turnstile stands and glazed door leaves.
// Leave the middle lane clear and frame the existing entrance on the plan.
function vestibule({ box, beam, dot, shade }) {
  const silver = 0xb5c4c9;
  for (let i = 0; i < 5; i++) {
    const x = -0.61 + i * 1.17;
    shade(x, 66.2, 0.23, 1.29);
    for (const z of [65.68, 66.72]) {
      box(x, 0.431, z, 0.209, 0.862, 0.234, silver);
      box(
        x,
        0.417,
        z + (z > 66.2 ? 0.118 : -0.118),
        0.129,
        0.827,
        0.012,
        slate,
      );
      box(x, 0.038, z, 0.25, 0.076, 0.257, steel);
    }
    box(x, 0.84, 66.2, 0.252, 0.193, 1.33, steel);
    box(x, 0.95, 66.2, 0.247, 0.043, 1.32, silver);
    for (const side of [-1, 1]) {
      const z = 66.2 + 0.519 * side;
      box(x, 0.961, z, 0.25, 0.057, 0.306, slate);
      box(x, 0.994, z, 0.063, 0.012, 0.076, side < 0 ? 0x5ef1a8 : 0xffc66b);
    }
    if (i < 4) {
      box(x + 0.132, 0.655, 66.2, 0.09, 0.149, 0.158, slate);
      for (const dz of [-0.47, 0.47])
        beam(
          [x + 0.149, 0.675, 66.2],
          [x + 0.56, 0.173, 66.2 + dz],
          0.034,
          silver,
        );
      beam([x + 0.149, 0.683, 66.2], [x + 0.816, 0.683, 66.2], 0.036, silver);
    }
  }
  for (const x of [-0.025, 3.485]) {
    for (const dx of [-0.46, 0.46]) {
      box(x + dx, 1.02, 67.48, 0.093, 2.04, 0.341, silver);
      box(x + dx, 1.58, 67.302, 0.041, 0.106, 0.017, 0xdefdf6, 0, "light");
    }
    box(x, 2.008, 67.48, 1.02, 0.185, 0.366, silver);
    box(x + 0.21, 2.02, 67.29, 0.21, 0.094, 0.021, 0x84e4ff, 0, "light");
  }
  for (const x of [-0.44, 0.42, 2.83, 3.75]) {
    box(x, 1.004, 68.105, 0.834, 2.008, 0.052, 0x8db7c7);
    box(x, 1.63, 68.067, 0.735, 0.64, 0.018, 0xc0d9e2);
    for (const side of [-1, 1]) {
      box(x + 0.402 * side, 1.01, 68.065, 0.047, 2.02, 0.054, steel);
      dot(x, 1.36, 68.105 + 0.052 * side, 0.095, 0xf7cb36);
    }
    box(x, 0.86, 68.105, 0.844, 0.062, 0.105, steel);
    box(x + (x < 1 ? 0.29 : -0.29), 0.993, 68.018, 0.036, 0.34, 0.04, ivory);
  }
  box(1.73, 2.057, 68.106, 5.51, 0.086, 0.091, steel);
}

// Wall panels and the white bust between К-101 and К-124. The display is
// static and has no campus service or location associated with it.
function gallery(kit, observed) {
  const { box, round, sphere, shade } = kit;
  if (observed) lomonosov(kit);
  else {
    const x = 1.67,
      z = 53.98;
    shade(x, z, 0.87, 0.61);
    box(x, 0.095, z, 0.91, 0.19, 0.67, 0x796857);
    box(x, 0.566, z, 0.679, 0.888, 0.54, stoneColor);
    box(x, 1.034, z, 0.75, 0.093, 0.56, 0xc8b6a1);
    box(x, 0.71, z + 0.276, 0.34, 0.138, 0.016, 0xe5ca84);
    round(x, 1.145, z, 0.167, 0.154, ivory);
    round(x, 1.288, z, 0.235, 0.182, ivory);
    for (const dx of [-0.169, 0.169]) sphere(x + dx, 1.33, z, 0.122, ivory);
    round(x, 1.43, z, 0.111, 0.2, ivory);
    sphere(x, 1.591, z, 0.171, 0xfffaf0);
    box(x, 1.545, z + 0.092, 0.199, 0.158, 0.149, ivory);
  }
  for (const X of [
    -15.4, -12.75, -8.22, -7.12, -4.59, -3.49, -2.39, 5.44, 6.53, 7.36, 9.33,
    14.61, 15.71, 16.81, 17.91,
  ]) {
    const Z = X < -10 ? 53.27 : X < 0 ? 53.46 : X < 10 ? 53.59 : 53.288;
    box(X, 0.752, Z, 0.791, 0.753, 0.043, steel);
    box(X, 0.754, Z + 0.026, 0.754, 0.706, 0.019, 0xf1f6fc);
    box(X, 0.559, Z + 0.04, 0.731, 0.298, 0.012, 0x4a8ba9);
    box(X - 0.181, 0.916, Z + 0.04, 0.321, 0.212, 0.018, 0xb3c9d8);
  }
}

function upperLobby(kit, drop, stacked) {
  const { box, shade } = kit;
  gallery(kit, drop);
  if (drop) {
    const entry = landingKit(kit, drop);
    vestibule(entry);
    kLandingFinishes(entry);
    if (!stacked) kHallBelow(kit, drop * 2);
  } else {
    vestibule(kit);
    // Schematic half-flight. The landing belongs to this view only.
    for (let i = 0; i < 12; i++) {
      const h = (i + 1) * 0.088;
      box(
        1.74,
        h / 2,
        61.76 - i * 0.303,
        4.16,
        h,
        0.305,
        i % 2 ? ivory : 0xd9d3c8,
      );
    }
    shade(1.74, 60.09, 4.234, 3.69);
    for (const x of [-0.333, 3.825]) {
      box(x, 0.019, 63.443, 0.079, 0.025, 2.88, 0xe4d9c2);
    }
    for (const x of [-0.32, 3.8]) rail(kit, x, 61.8, x, 58.4, 0, 1.05);
  }
  for (const [a, b] of [
    [-18.2, -0.48],
    [4.05, 21.5],
  ]) {
    rail(kit, a, 57.81, b, 57.81);
    for (let i = a + 0.7; i < b; i += 4.4)
      box(i, 0.78, 57.85, 0.34, 1.56, 0.36, ivory);
  }
  // The eastern end bends slightly to clear the jamb at the K gallery.
  for (const dz of [-0.11, 0, 0.11]) {
    box(1.505, 0.017, 55.55 + dz, 39.11, 0.018, 0.056, amber);
    kit.beam(
      [21.06, 0.017, 55.55 + dz],
      [21.92, 0.017, 55.405 + dz],
      0.05,
      amber,
    );
    box(22.77, 0.017, 55.405 + dz, 1.7, 0.018, 0.056, amber);
  }
  for (const dx of [-0.11, 0, 0.11])
    box(1.73 + dx, 0.018, 56.9, 0.052, 0.019, 2.72, amber);
  box(1.73, 0.024, 58.1, 1.46, 0.027, 0.338, amber);
  for (const dz of [-0.11, 0, 0.11])
    box(23.62 + dz, 0.017, 35.42, 0.056, 0.018, 39.96, amber);
  for (const z of [49.11, 52.11]) {
    box(26.1, 0.025, z, 0.54, 0.035, 0.68, amber);
    box(24.76, 0.016, z, 2.22, 0.017, 0.089, amber);
  }
  for (const x of [1.73, 23.62])
    box(x, 0.028, x === 1.73 ? 55.55 : 55.405, 0.48, 0.035, 0.48, amber);
  for (const z of [18.1, 22.2, 26.8, 34.4, 38.2, 41.9]) bench(kit, 22.29, z);
  // Red LED clock at the far end of the gallery.
  box(-17.16, 1.62, 55.87, 0.13, 0.46, 1.22, slate);
  for (const z of [55.47, 55.7, 56.04, 56.27])
    box(-17.08, 1.62, z, 0.034, 0.22, 0.13, 0xe64667);
}
const stoneColor = 0x9d8b7b;

// The upright at the window end of the lounge faces the tables. The keys
// and case all share the furniture batch and are visible only in 3D.
function loungePiano({ box, shade }) {
  const x = 19.445,
    z = 62.314;
  const lacquer = 0x1d202c,
    brass = 0xdfb66a;
  shade(x, z - 0.145, 1.65, 0.776);
  box(x, 0.629, z, 1.52, 1.21, 0.368, lacquer);
  box(x, 1.25, z, 1.56, 0.043, 0.4, slate);
  box(x, 0.731, z - 0.307, 1.51, 0.107, 0.293, lacquer);
  box(x, 0.917, z - 0.188, 0.184, 0.021, 0.012, brass);
  for (const sign of [-1, 1]) {
    const side = x + 0.699 * sign;
    box(side, 0.399, z - 0.378, 0.062, 0.691, 0.065, lacquer);
    box(side, 0.068, z - 0.206, 0.081, 0.075, 0.478, slate);
    box(side, 0.792, z - 0.297, 0.108, 0.124, 0.277, lacquer);
  }
  for (const i of [-1, 0, 1])
    box(x + i * 0.068, 0.08, z - 0.221, 0.033, 0.021, 0.126, brass);
  for (let i = 0; i < 52; i++) {
    const key = x + (i - 25.5) * 0.0245;
    box(key, 0.796, z - 0.319, 0.023, 0.03, 0.198, ivory);
    // The white keys start on A. No black key after B or E.
    if (i !== 51 && i % 7 !== 1 && i % 7 !== 4)
      box(key + 0.01225, 0.819, z - 0.275, 0.014, 0.018, 0.115, lacquer);
  }
}

// Short stone flight and a vertical lit sign at the counter facing the
// length of the hall. This is furniture inside the mapped contour. There
// is no surveyed opening or change of floor at this end of the hall.
function lobbyBuffet({ box, shade, beam, sign }) {
  const z = 58.04,
    width = 4;
  shade(-7.52, z, 2.75, width + 0.25);
  for (let i = 0; i < 4; i++) {
    const x = -6.38 - i * 0.33,
      h = (i + 1) * 0.141;
    box(x, h / 2, z, 0.33, h, width, 0xcabeb0);
    box(x + 0.15, h - 0.017, z, 0.05, 0.034, width + 0.01, ivory);
  }
  box(-8.14, 0.282, z, 1.21, 0.564, width, 0xe3c7ac);
  for (const side of [-1, 1]) {
    const a = z + 1.91 * side;
    for (let i = 0; i < 7; i++) {
      const h = 0.93 + 0.0705 * i;
      box(-6.34 - 0.165 * i, h / 2, a, 0.032, h, 0.036, steel);
    }
    beam([-6.26, 0.92, a], [-7.61, 1.49, a], 0.06, steel);
    box(-8.17, 1.485, a, 1.14, 0.06, 0.06, steel);
    box(-8.65, 1.03, a, 0.063, 0.95, 0.063, steel);
  }
  // Lit display case on the left, a shallow timber rack on the right.
  box(-8.68, 1.54, z, 0.115, 1.96, 3.8, 0xbd9073);
  box(-8.16, 1.02, z + 1.25, 0.82, 0.91, 1.12, oak);
  box(-8.16, 1.48, z + 1.25, 0.88, 0.07, 1.17, ivory);
  box(-8.19, 1.685, z + 1.25, 0.59, 0.37, 1.11, glass, 0, "glazing");
  box(-8.22, 1.89, z + 1.25, 0.63, 0.04, 1.13, ivory, 0, "light");
  box(-8.42, 1.47, z + 0.44, 0.39, 1.81, 0.59, ivory);
  box(-8.2, 1.49, z + 0.44, 0.06, 1.58, 0.51, 0xd1efff, 0, "light");
  for (let i = 0; i < 5; i++) {
    box(-8.04, 0.64 + i * 0.337, z - 1.36, 0.72, 0.05, 0.83, oak);
    box(-8.15, 0.81 + i * 0.285, z + 0.44, 0.04, 0.025, 0.5, ivory);
    for (let j = 0; j < 4; j++) {
      box(
        -8.14,
        0.93 + i * 0.285,
        z + 0.27 + j * 0.114,
        0.032,
        0.17,
        0.076,
        [petrol, amber, 0xc65148, 0x297c8f][(i + j) % 4],
      );
      box(
        -8.06,
        0.735 + i * 0.337,
        z - 1.63 + j * 0.18,
        0.32,
        0.13,
        0.14,
        (j + i) % 2 ? 0xdfa057 : 0x985938,
      );
    }
  }
  for (const a of [-1.77, -0.95])
    box(-8.04, 1.35, z + a, 0.716, 1.57, 0.05, oak);
  box(-8.13, 2.49, z, 1.25, 0.13, width, ivory);
  box(-7.61, 2.417, z, 0.064, 0.025, 3.67, 0xffddb2, 0, "light");
  box(-7.64, 1.485, z, 0.216, 1.87, 0.31, slate);
  sign(-7.524, 1.49, z, 0.298, 1.74, Array.from("БУФЕТ"), {
    angle: Math.PI / 2,
    color: "#fffbe8",
    background: "#233146",
  });
}
function lowerLobby(kit, observed, contextHeight = 0) {
  lobbyBuffet(kit);
  const { box, shade } = kit;
  loungePiano(kit);
  // The long ribbon of courtyard windows is opposite the coat counters.
  // Follow the surveyed wall instead of extending into the Л passage.
  for (let bay = 0; bay < 7; bay++) {
    const x = -6.31 + 4.36 * bay;
    if (observed && [1, 2, 3].includes(bay)) {
      box(x, 1.35, 62.55, 4.27, 0.12, 0.08, ivory);
      if (bay !== 2)
        box(
          x + (bay === 1 ? -1.75 : 1.75),
          1.83,
          62.55,
          0.61,
          0.89,
          0.06,
          0xdeeffe,
          0,
          "glazing",
        );
      continue;
    }
    const z = 62.526 - 0.0016 * x;
    box(x, 1.83, z, 4.235, 0.888, 0.056, 0xdeeffe, 0, "glazing");
    for (const y of [1.385, 2.013, 2.273])
      box(x, y, z - 0.014, 4.256, 0.044, 0.109, ivory);
    for (let j = -2; j <= 2; j++)
      box(x + j * 1.058, 1.826, z - 0.015, 0.046, 0.901, 0.11, ivory);
    if (bay > 0) box(x - 2.18, 1.18, z, 0.14, 2.36, 0.145, ivory);
    if (bay === 2 || bay === 6) continue;
    box(x, 0.441, z - 0.099, 1.628, 0.691, 0.117, 0xe7daca);
    for (let j = -7; j <= 7; j++)
      box(x + j * 0.105, 0.441, z - 0.176, 0.07, 0.682, 0.066, ivory);
  }
  // Keep the walk from the main stairs and the cross-hall aisle clear.
  for (const [x, z] of [
    [observed ? k.posts[0] : -1.64, 59.61],
    [observed ? k.posts[1] : 4.05, 59.52],
    [10.36, 59.99],
    [19.55, 59.38],
  ]) {
    shade(x, z, 0.63, 0.63);
    const height = contextHeight || 2.34;
    box(x, height / 2, z, 0.42, height, 0.42, ivory);
    box(x, 0.065, z, 0.44, 0.13, 0.44, 0xafa599);
  }
  for (const x of [9.11, 12.13, 15.15]) {
    const z = 61.447;
    shade(x, z, 2.78, 1.67);
    box(x, 0.73, z, 2.74, 0.095, 1.53, 0x3676a7);
    box(x, 0.86, z, 0.024, 0.16, 1.58, slate);
    box(x, 0.941, z, 0.032, 0.013, 1.58, ivory);
    for (const side of [-1, 1]) {
      box(x + 1.342 * side, 0.787, z, 0.025, 0.016, 1.51, ivory);
      box(x, 0.787, z + 0.749 * side, 2.71, 0.016, 0.025, ivory);
    }
    box(x, 0.787, z, 2.75, 0.016, 0.028, ivory);
    for (const a of [-1.08, 1.08])
      for (const b of [-0.57, 0.57])
        box(x + a, 0.36, z + b, 0.085, 0.73, 0.081, steel);
  }
  for (const x of [-5.4, 8.4, 16.9]) {
    shade(x, 54, 5.91, 0.82);
    box(x, 0.49, 54, 5.75, 0.98, 0.58, 0x694937);
    box(x, 0.05, 54.29, 5.75, 0.1, 0.016, slate);
    for (let i = 0; i < 5; i++) {
      const u = x + (i - 2) * 1.15;
      box(u, 0.525, 54.294, 1.135, 0.842, 0.024, i % 2 ? 0x935e48 : 0x86563d);
      box(u, 1.62, 53.79, 0.18, 0.11, 0.042, 0x783c28);
      box(u, 1.62, 53.821, 0.09, 0.056, 0.024, ivory);
    }
    box(x, 1.014, 54, 5.78, 0.077, 0.715, 0xb97955);
    for (let i = 0; i < 37; i++) {
      const u = x + (i - 18) * 0.154;
      box(u, 1.71, 54.145, 0.024, 1.325, 0.029, 0x9ca5ac);
      if (i % 3 === 0) box(u, 1.72, 54.158, 0.011, 1.319, 0.012, ivory);
    }
    box(x, 2.37, 54.145, 5.75, 0.058, 0.066, steel);
    box(x, 1.655, 53.75, 5.75, 0.052, 0.045, oak);
    for (const u of [-2.84, 2.84]) {
      box(x + u, 1.18, 54, 0.145, 2.36, 0.83, ivory);
      box(x + u, 0.06, 54, 0.155, 0.115, 0.84, 0xafa599);
    }
  }
}
function foodHall(kit) {
  const { box, round } = kit;
  box(-1.86, 0.34, -2.62, 0.76, 0.61, 7.1, petrol);
  box(-2.16, 0.85, -2.62, 0.19, 0.61, 7.1, petrol);
  for (const [x, z] of [
    [-0.63, -5.22],
    [-0.63, -3.04],
    [-0.63, -0.79],
    [2.14, -2.56],
    [2.14, -0.38],
    [4.85, -0.35],
  ]) {
    round(x, 0.745, z, 0.56, 0.083, oak);
    round(x, 0.37, z, 0.065, 0.72, steel);
    round(x, 0.063, z, 0.31, 0.06, slate);
    for (const side of x < 0 ? [1] : [-1, 1]) {
      const a = x + 0.8 * side;
      box(a, 0.425, z, 0.44, 0.09, 0.43, petrol);
      box(a + side * 0.19, 0.68, z, 0.068, 0.47, 0.43, petrol);
      for (const b of [-0.15, 0.15])
        box(a, 0.22, z + b, 0.06, 0.4, 0.06, steel);
    }
  }
  box(4.5, 0.51, -3.43, 3.48, 1.02, 0.68, oak);
  box(4.5, 1.06, -3.43, 3.59, 0.094, 0.72, ivory);
  displayCase(kit, 4.5, -3.43, 0, 3.59, 1.107);
}

export function createV86Interior(floor, flatGeometry, sharedKit = null) {
  if (!["v-86-floor0", "v-86-floor1", "v-86-floor2"].includes(floor.id))
    return null;
  floor = withKVestibuleFloor(floor);
  const kit =
    sharedKit ||
    withContactShadows(landmarkKit("В-86 · ориентиры внутри", 0.14));
  const ids = new Set(floor.polygons.map((p) => p.id));
  if (ids.has("v-86-floor0-area-39")) lowerLobby(kit, floor.kVestibule);
  for (const stop of vendingStops)
    if (ids.has(stop.approach.area)) machines(kit, stop);
  const drop = floor.kVestibule ? (floor.floorRise || 3.6) * k.fraction : 0;
  if (ids.has("v-86--floor-3--2ni")) upperLobby(kit, drop, floor.stacked);
  if (ids.has("v-86--floor-3--2r3")) foodHall(kit);
  if (floor.level > 0) auditoriumDoors(kit, floor);
  const group = sharedKit ? new THREE.Group() : kit.finish();
  const raised = kPlatforms(floor);
  if (raised) {
    if (!sharedKit) raised.position.y = 0.14;
    group.add(raised);
  }
  if (ids.has("v-86--floor-3--2ni")) {
    group.add(
      createV86Court(),
      seasonalLobby(
        [
          [0.49, 53.776, 0.48],
          [2.916, 53.812, 0.48],
        ],
        [
          [
            [-18.2, 0.961, 57.81],
            [-0.48, 0.961, 57.81],
          ],
          [
            [4.05, 0.961, 57.81],
            [21.5, 0.961, 57.81],
          ],
          ...[-0.32, 3.8].map((x) => [
            [x, 0.952 - drop, drop ? k.apron : 61.8],
            [x, drop ? 0.94 : 2.002, drop ? k.top : 58.4],
          ]),
        ],
      ),
    );
  }
  if (ids.has("v-86-floor0-area-39"))
    group.add(seasonalLobby([[20.85, 61.85, 0.88]]));
  if (floor.level <= 1) {
    const floorTexture = mosaic(floor, flatGeometry);
    if (floorTexture) {
      floorTexture.position.y = -0.14;
      group.add(floorTexture);
    }
  }
  return group;
}

function landingKit(kit, drop) {
  const shift = ([x, y, z]) => [x, y - drop, z];
  return {
    ...Object.fromEntries(
      ["box", "round", "dot", "sign"].map((name) => [
        name,
        (x, y, ...rest) => kit[name](x, y - drop, ...rest),
      ]),
    ),
    beam: (a, b, ...rest) => kit.beam(shift(a), shift(b), ...rest),
    shade: (x, z, w, d, a) => kit.shade(x, z, w, d, a, -drop),
  };
}
function kLandingFinishes(kit) {
  const { box } = kit;
  box(1.75, 0.013, 63.1, 5.02, 0.024, 1.52, 0x353330);
  for (const x of [-0.322, 3.82]) rail(kit, x, 62.044, x, 62.32);
  for (const x of [-2.594, 6.094]) rail(kit, x, 62.044, x, 62.41);
  for (const x of [-0.45, 1.75, 3.95]) {
    box(x, 2.52, 65.27, 0.063, 0.95, 0.051, slate);
    box(x, 2.338, 65.27, 0.911, 0.495, 0.06, slate);
    box(x, 2.336, 65.236, 0.865, 0.444, 0.021, x < 0 ? 0x355092 : 0x374150);
  }
}

// Rose granite column, fluted arch, low crescent of foliage and the
// illuminated white silhouette immediately opposite the top flight.
function lomonosov({ box, round, oval, sphere, beam, shade, sign }) {
  const x = 1.67,
    z = 53.83,
    milk = 0xfffaeb;
  shade(x, 53.95, 1.52, 0.68);
  for (let i = -9; i <= 9; i++) {
    const dx = i * 0.058,
      h = 1.743 + Math.sqrt(0.565 ** 2 - dx ** 2);
    box(x + dx, h / 2, 53.525, 0.056, h, 0.068, i % 2 ? 0x844b36 : 0x9c5e40);
  }
  for (const s of [-1, 1]) {
    box(x + s * 0.581, 0.87, 53.53, 0.078, 1.74, 0.116, milk);
    box(x + s * 0.581, 1.738, 53.53, 0.138, 0.061, 0.17, milk);
  }
  const arc = (i) => [
    x + 0.58 * Math.cos((Math.PI * i) / 18),
    1.74 + 0.58 * Math.sin((Math.PI * i) / 18),
    53.53,
  ];
  for (let i = 0; i < 18; i++) beam(arc(i), arc(i + 1), 0.077, milk);
  for (const [r, h, y, color] of [
    [0.271, 0.16, 0.31, milk],
    [0.206, 0.68, 0.728, 0x89756e],
    [0.221, 0.056, 1.095, 0xc3b5a7],
    [0.179, 0.053, 1.15, milk],
    [0.13, 0.11, 1.224, ivory],
  ])
    round(x, y, z, r, h, color);
  oval(x, 1.376, z, 0.192, 0.152, 0.127, milk);
  oval(x, 1.46, z, 0.252, 0.11, 0.132, milk);
  oval(x, 1.565, z, 0.101, 0.117, 0.086, milk);
  oval(x, 1.697, z, 0.117, 0.156, 0.121, milk);
  oval(x, 1.765, z - 0.045, 0.147, 0.122, 0.113, ivory);
  for (const s of [-1, 1]) {
    oval(x + s * 0.129, 1.645, z - 0.034, 0.045, 0.123, 0.082, ivory);
    beam(
      [x + s * 0.131, 1.522, z + 0.115],
      [x - s * 0.048, 1.329, z + 0.099],
      0.038,
      0xf0e3ca,
    );
  }
  oval(x, 1.672, z + 0.114, 0.022, 0.038, 0.03, milk);
  for (let i = 0; i < 23; i++) {
    const a = (Math.PI * (i - 11)) / 23;
    const px = x + 0.77 * Math.sin(a),
      pz = 53.555 + 0.755 * Math.cos(a);
    box(px, 0.082, pz, 0.118, 0.164, 0.16, milk, a);
    box(px, 0.25, pz, 0.115, 0.2, 0.117, i % 2 ? 0x654331 : 0x8b664a, a);
    const dx = x + 0.63 * Math.sin(a),
      dz = 53.555 + 0.61 * Math.cos(a);
    sphere(
      dx,
      0.329 + (i % 3) * 0.033,
      dz,
      0.122,
      [0x485734, 0x435945, 0x6a7645][i % 3],
    );
    oval(
      dx,
      0.491 + (i % 2) * 0.057,
      dz,
      0.046,
      0.128,
      0.077,
      0x365335,
      a,
      a * 0.52,
    );
  }
  sign(x, 0.256, 54.39, 0.864, 0.142, ["Ломоносов М. В."], {
    color: "#fffbed",
    background: "#684434",
  });
  for (const [X, number, title] of [
    [-0.595, "К-101", "Исторический зал"],
    [4.27, "К-124", "Зал сменных экспозиций"],
  ]) {
    const face = X < 0 ? 53.51 : 53.577;
    box(X, 1.978, face, 1.124, 0.322, 0.069, 0xf2eee3);
    sign(X, 1.978, face + 0.046, 1.043, 0.273, [number, title], {
      color: "#6b4631",
    });
    const dir = X < 0 ? 1 : -1;
    box(X + dir * 0.679, 1.209, face, 0.245, 0.144, 0.048, amber);
  }
}

// In an isolated upper-floor cutaway just the visible lower landing,
// not a second interactive floor. The stacked view has its own slab.
function kHallBelow(kit, rise) {
  const { box } = kit;
  box(6.65, -rise - 0.08, 58.08, 30.23, 0.128, 9.02, 0xded7c7);
  const below = landingKit(kit, rise);
  // Distant lower windows in this view share the stone surface batch.
  lowerLobby(
    {
      ...below,
      box: (x, y, z, w, h, d, c, a, style) =>
        below.box(
          x,
          y,
          z,
          w,
          h,
          d,
          c,
          a,
          style === "glazing" ? "stone" : style,
        ),
    },
    true,
    rise - 0.18,
  );
  for (const x of [k.left, k.right]) {
    box(x, -rise - 0.017, 58.03, 2.1, 0.022, 0.76, 0xf2eee3);
    for (let i = 0; i < 6; i++)
      box(
        x + (i - 2.5) * 0.33,
        -rise - 0.004,
        58.03,
        0.026,
        0.004,
        0.76,
        0xaba69c,
      );
  }
}
