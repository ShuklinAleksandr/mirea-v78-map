import { pointInLocationPolygon } from "../location.js";
import { finishEntryGlass } from "./facade-finishes.js";
import { landmarkKit } from "./landmark-kit.js";
import { addTrees, siteShade } from "./site-landscape.js";

const ivory = 0xefe9d8,
  rim = 0xe6edf2,
  metal = 0x394857,
  bronze = 0xbd9251,
  slate = 0x555864,
  dark = 0x293443;
const white = 0xffffff;

// The small entrance porch projects towards +Z. Position comes from the
// footprint of the main entrance on floor one. Dimensions are visual estimates.
function porch({ box, round, beam, sign, dot }, detail) {
  const x = -49.1,
    z = 22.72;
  box(x, 1.96, z - 0.6, 4.96, 3.54, 1.23, ivory);
  box(x, 0.27, z - 0.57, 5, 0.63, 1.31, slate);
  box(x, 3.77, z - 0.58, 5.08, 0.12, 1.38, 0x8999a3);
  for (let i = 0; i < 3; i++) {
    box(x, 0.33 - i * 0.16, z + 0.36 + i * 0.39, 4.3, 0.16, 0.83, 0x6a6d74);
    box(x, 0.391 - i * 0.16, z + 0.78 + i * 0.39, 4.32, 0.038, 0.045, 0xacaeb0);
  }
  box(x, 1.89, z + 0.052, 2.96, 2.95, 0.1, metal);
  for (const side of [-1, 1]) {
    const bx = x + side * 1.94;
    box(bx, 2.03, z + 0.05, 0.61, 0.84, 0.082, bronze);
    if (detail) {
      sign(bx, 2.06, z + 0.097, 0.57, 0.52, ["РТУ МИРЭА", "УНИВЕРСИТЕТ"], {
        color: "#553d22",
      });
      for (const row of [-1, 1])
        for (const col of [-1, 1])
          box(
            bx + row * 0.245,
            2.03 + col * 0.36,
            z + 0.1,
            0.027,
            0.027,
            0.02,
            dark,
          );
    }
    for (const [offset, w] of [
      [0.45, 0.83],
      [1.15, 0.43],
    ]) {
      const cx = x + side * offset;
      box(cx, 1.58, z + 0.129, w, 2.13, 0.076, 0xffffff, 0, "reflection");
      box(cx, 1.48, z + 0.19, w, 0.065, 0.05, rim);
    }
    box(
      x + side * 0.7,
      3.01,
      z + 0.13,
      1.33,
      0.55,
      0.05,
      0xffffff,
      0,
      "glazing",
    );
    for (const a of [0.009, 0.89, 1.42])
      box(
        x + side * a,
        1.9,
        z + 0.175,
        0.073,
        a === 0.89 ? 2.36 : 2.96,
        0.067,
        rim,
      );
    dot(x + side * 0.444, 2.094, z + 0.211, 0.093, 0xffd13f);
    if (detail) {
      round(x + side * 0.118, 1.55, z + 0.275, 0.026, 0.46, 0x9ca9ad);
      for (const h of [1.35, 1.75])
        box(x + side * 0.12, h, z + 0.234, 0.05, 0.046, 0.12, metal);
    }
    for (const run of [0.19, 1.25])
      round(x + side * 2.08, 0.76 - run * 0.12, z + run, 0.04, 1.13, metal);
    beam(
      [x + side * 2.08, 1.36, z + 0.19],
      [x + side * 2.08, 0.99, z + 1.63],
      0.07,
      metal,
    );
    beam(
      [x + side * 2.22, 3.42, z + 0.08],
      [x + side * 2.22, 3.02, z + 1.65],
      0.044,
      metal,
    );
  }
  for (const h of [0.48, 2.684, 3.34])
    box(x, h, z + 0.173, 2.88, 0.083, 0.075, rim);
  // Barrel-vaulted translucent-looking canopy with separate front and rear ribs.
  const n = detail ? 16 : 8;
  const edge = (i, v, y = 0) => {
    const a = (i / n) * 2 - 1;
    return [x + 2.25 * a, 3.025 + 0.61 * (1 - a * a) + y, z + v];
  };
  for (let i = 0; i < n; i++) {
    const [a, y] = edge(i, 0),
      [b, Y] = edge(i + 1, 0);
    for (const v of [0.13, 1.723])
      beam(edge(i, v), edge(i + 1, v), 0.065, metal);
    box(
      (a + b) / 2,
      (y + Y) / 2 + 0.015,
      z + 0.92,
      Math.hypot(b - a, Y - y) + 0.006,
      0.034,
      1.52,
      0xa9bbc0,
      0,
      "stone",
      Math.atan2(Y - y, b - a),
    );
    if (i % 4 === 0)
      beam(edge(i, 0.1, 0.046), edge(i, 1.72, 0.046), 0.055, metal);
  }
  box(x, 3.2, z + 0.57, 1.04, 0.045, 0.13, white, 0, "light");
  if (!detail) return;
  for (let i = 0; i < 5; i++) {
    const bx = x - 3.68 - i * 0.63;
    for (const q of [-1, 1])
      round(bx + q * 0.2, 0.32, z + 0.04, 0.029, 0.825, dark);
    box(bx, 0.72, z + 0.04, 0.44, 0.056, 0.056, dark);
  }
}

function swing({ box, beam, round }, x, z, side) {
  for (const s of [-1, 1]) {
    const px = x + s * 1.55;
    box(px, 1.26, z, 0.1, 2.7, 0.12, dark);
    box(px, 0.05, z, 0.3, 0.22, 0.38, slate);
    for (const t of [-1, 1])
      beam(
        [x + 1.15 * s, 2.56, z],
        [x + 1.15 * s, 0.5, z + t * 0.27],
        0.026,
        metal,
      );
    box(x + 1.15 * s, 0.46, z, 0.085, 0.1, 0.77, dark);
    round(px, 2.64, z, 0.079, 0.08, metal);
  }
  box(x, 2.6, z, 3.19, 0.14, 0.16, dark);
  for (let i = 0; i < 6; i++)
    box(x, 0.545, z + (i - 2.5) * 0.111, 2.43, 0.089, 0.095, 0xb78050);
  for (let i = 0; i < 3; i++)
    box(x, 0.65 + i * 0.125, z + 0.319 * side, 2.43, 0.105, 0.083, 0x98633e);
}

function court(kit, detail) {
  const { box, round, sphere } = kit;
  for (const [i, color] of [0xb82238, 0xffffff, 0x207bb0].entries()) {
    const x = -38 + 1.58 * i,
      z = 18.41;
    round(x, 4.05, z, 0.047, 8.35, 0x8e9ba2);
    round(x, 0.19, z, 0.17, 0.58, slate);
    sphere(x, 8.245, z, 0.086, bronze);
    const stripes = i === 1 ? [white, 0x2858ae, 0xc73141] : [color];
    for (const [j, tint] of stripes.entries())
      for (let k = 0; k < 4; k++) {
        const dz = Math.sin(1.43 * k + i);
        box(
          x + 0.2 + k * 0.37,
          8.07 - (0.99 * (j + 0.5)) / stripes.length - 0.04 * k,
          z + dz * 0.074,
          0.407,
          1 / stripes.length,
          0.051,
          tint,
          dz * 0.24,
        );
      }
  }
  if (!detail) return;
  for (const [x, z, s] of [
    [-30.5, 19, -1],
    [-21.5, 18.75, -1],
    [6, 24, 1],
    [27, 27, -1],
  ])
    swing(kit, x, z, s);
  for (const [x, z] of [
    [-36, 24],
    [-13, 23],
    [8, 23.5],
    [28, 22.9],
    [28, 10],
    [34, 41],
    [15, 43.5],
    [-5, 40.5],
  ]) {
    round(x, 1.92, z, 0.058, 4.05, dark);
    round(x, 0.24, z, 0.135, 0.66, metal);
    round(x, 3.97, z, 0.29, 0.17, white, "light");
    round(x, 4.09, z, 0.34, 0.082, metal);
  }
}

export function createStromynkaExterior({ detail = true, site } = {}) {
  const kit = landmarkKit("Стромынка · стеклянный тамбур и сквер");
  porch(kit, detail);
  court(kit, detail);
  const trees = [
    [-38, 3, 7.5],
    [-37.55, 8, 6.1],
    [-38, 13, 7.7],
    [-24, 26, 6.5],
    [-5, 28, 5],
    [1, 27, 6.7],
    [22, 27, 8.2],
    [32, 10, 6.1],
    [12, 53, 7.1],
    [47, 51, 6.9],
    [18, 39, 4.5],
  ];
  const group = kit.finish();
  if (detail) finishEntryGlass(group);
  addTrees(group, trees);
  const plantings = site ? [...site.trees, ...stromynkaGarden(site).trees] : [];
  const shade = siteShade("s-20", trees, detail, { plantings });
  if (shade) group.add(shade);
  return group;
}

// The summer aerial shows tree crowns on both sides of the diagonal
// pedestrian path. OpenStreetMap covers the little square at the gate
// in detail, but its grass polygons stop short of the rear courtyard.
// Keep this illustrative fill below all surveyed streets and footpaths.
const grove = [
  {
    points: [
      [-38, -44],
      [28, -43],
      [31, -24],
      [33, 17],
      [-32, 17],
      [-38, 8],
    ],
    holes: [],
  },
];
const gardens = new WeakMap();
export function stromynkaGarden(site) {
  if (gardens.has(site)) return gardens.get(site);
  const { paths, drives, contact, pitch } = site.surfaces;
  const occupied = [
    ...site.footprint,
    ...paths,
    ...drives,
    ...pitch,
    ...contact,
  ];
  const clear = (point) =>
    pointInLocationPolygon(point, grove[0]) &&
    !occupied.some((p) => pointInLocationPolygon(point, p));
  const trees = [];
  for (let i = 0; i < 91; i++) {
    const x = -35 + (i % 10) * 6.85 + 1.85 * Math.cos(i * 25.71);
    const z = -40 + Math.floor(i / 10) * 6.2 + 1.57 * Math.sin(i * 12.89);
    const scale = 1.19 + 0.23 * Math.cos(i * 7.51);
    if (
      [...site.trees, ...trees].some(([u, v]) => Math.hypot(u - x, v - z) < 5.5)
    )
      continue;
    if (x > -16 && z > 0 && x < 17) continue;
    if (
      ![
        [x, z],
        [x - 1.6, z],
        [x + 1.6, z],
        [x, z - 1.6],
        [x, z + 1.6],
      ].every(clear)
    )
      continue;
    trees.push([x, z, scale]);
  }
  const garden = { grove, trees };
  gardens.set(site, garden);
  return garden;
}
