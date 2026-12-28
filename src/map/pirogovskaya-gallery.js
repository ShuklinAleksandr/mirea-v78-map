import { localFrame, chair, iron, porcelain } from "./interior-furniture.js";
import { labFixturesPlan } from "./lab-furniture.js";
import {
  museumCases,
  lectureBack,
  lecture502,
} from "../data/pirogovskaya-gallery.js";

// Golden-brown display tables on one side, a continuous run of sloping
// glass on the other. The two end vestibules have different stair screens.
const oak = 0xb28257,
  chalk = 0xefe3c4,
  white = 0xf5f2e7,
  cream = 0xeed6aa,
  display = 0x839fa7,
  vinyl = 0x81b694,
  black = 0x292831,
  panel = 0x4f4239,
  plum = 0x503635,
  red = 0x993426;
const half = Math.PI / 2;
export const signalPlan = (f) =>
  f.signalGallery ? labFixturesPlan(museumCases) : null;
function radio(t, x, y, size, variant) {
  const { box, round } = t;
  box(
    x,
    y + size * 0.285,
    0,
    size,
    0.57 * size,
    0.71 * size,
    variant % 2 ? 0x766e58 : 0x727c7e,
  );
  box(
    x,
    y + 0.31 * size,
    0.361 * size,
    size * 0.86,
    size * 0.37,
    0.02,
    0x44484b,
  );
  const h = variant % 3 ? 0xe4ddbb : 0x7bafa7;
  box(
    x - 0.17 * size,
    y + 0.33 * size,
    0.381 * size,
    0.33 * size,
    0.19 * size,
    0.02,
    h,
  );
  for (let j = 0; j < 2; j++)
    box(
      x + (0.1 + j * 0.172) * size,
      y + 0.26 * size,
      0.393 * size,
      0.089 * size,
      0.091 * size,
      0.051,
      iron,
    );
  if (variant % 4 === 0)
    round(x + 0.119 * size, y + 0.66 * size, 0.02, 0.025, 0.17 * size, black);
}
function displayCase(kit, o) {
  const x = (o.x + o.u) * 0.5,
    z = (o.z + o.v) * 0.5,
    w = o.u - o.x,
    d = o.v - o.z;
  let angle = x < -36.2 ? half : -half;
  if (o.type === "case" && z > 46) angle = Math.PI;
  if (o.type === "figure" && z < 8.3) angle = 0;
  const f = localFrame(kit, x, z, angle);
  const { box, round, beam, shade } = f;
  const across = angle === Math.PI || angle === 0;
  const a = across ? w : d,
    b = across ? d : w;
  shade(0, 0, a, b);
  if (o.type === "figure") {
    const suit =
      z > 40
        ? 0x69674a
        : z > 25
          ? 0x364438
          : z < 9 && x > -36.8
            ? 0x92815a
            : z < 10
              ? 0x304769
              : 0x637b72;
    box(0, 0.067, 0, a, 0.13, b, oak);
    const u = Math.min(0.124, a * 0.224);
    for (const s of [-1, 1]) {
      box(u * s, 0.224, 0.029, 0.128, 0.145, 0.244, black);
      beam([u * s, 0.3, 0.013], [s * 0.079, 0.931, 0], 0.139, suit);
      beam([s * 0.189, 1.376, 0], [s * 0.192, 0.908, 0.034], 0.104, suit);
      box(s * 0.191, 0.888, 0.038, 0.079, 0.119, 0.09, oak);
    }
    box(0, 1.19, 0, 0.313, 0.634, 0.208, suit);
    box(0, 1.025, 0, 0.347, 0.063, 0.217, black);
    box(0.067, 1.318, 0.109, 0.094, 0.035, 0.01, 0xd7b16e);
    round(0, 1.591, 0.008, 0.097, 0.238, 0xc0ad8e);
    round(0, 1.729, 0.017, 0.127, 0.097, suit);
    box(0, 1.707, 0.097, 0.182, 0.026, 0.146, black);
    return;
  }
  if (o.type === "pier" || o.type === "return") {
    box(0, 1.2, 0, a, 2.4, b, chalk);
    box(0, 0.104, 0, a + 0.006, 0.135, b + 0.008, oak);
    return;
  }
  if (o.type === "lock" || o.type === "frame") return;
  if (o.type === "shelf") {
    box(0, 0.96, 0, a, 1.92, b, oak);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 5; i++)
        box(
          (i - 2) * 0.121,
          0.262 + j * 0.35,
          b / 2,
          0.095,
          0.266,
          0.017,
          [0x48576a, white, cream, red, 0x58483c][(i + j) % 5],
        );
    return;
  }
  const low = o.type === "case",
    tall = o.type === "vitrine",
    screen = o.type === "screen";
  const base = tall ? 0.22 : low ? 0.64 : 0.8;
  box(0, base / 2, 0, a, base, b, oak);
  box(0, 0.081, 0, a - 0.05, 0.155, b + 0.002, panel);
  box(0, base - 0.034, 0, a + 0.016, 0.052, b + 0.016, 0xc99961);
  if (screen) {
    box(0, 1.139, -0.04, 0.957, 0.027, 0.369, black);
    box(0, 1.437, 0.039, 0.917, 0.566, 0.102, black);
    box(0, 1.44, 0.095, 0.845, 0.482, 0.017, 0x6da6ba);
    return;
  }
  const n = Math.max(1, Math.round(a / (low ? 1.236 : 0.903)));
  for (let j = 0; j < n; j++) {
    const u = a * ((j + 0.5) / n - 0.5),
      spacing = a / n;
    if (low || tall) {
      const h = tall ? 1.81 : 0.431;
      for (const s of [-1, 1])
        box(
          u + s * (spacing / 2 - 0.016),
          base + h / 2,
          b / 2 - 0.018,
          0.024,
          h,
          0.033,
          iron,
        );
      box(
        u,
        base + h / 2,
        b / 2,
        spacing - 0.021,
        h,
        0.018,
        display,
        0,
        "glass",
      );
      box(
        u,
        base + h,
        -0.002,
        spacing,
        0.035,
        b,
        tall ? oak : display,
        0,
        tall ? "stone" : "glass",
      );
      const rows = tall ? 4 : 1;
      for (let r = 0; r < rows; r++) {
        const y = base + 0.033 + (h * r) / rows;
        if (r) box(u, y - 0.033, 0, spacing, 0.018, b, display, 0, "glass");
        if (tall || j % 3 === 0)
          radio(f, u, y, Math.min(0.44, spacing * 0.77), j + r);
        else
          for (let k = 0; k < 6; k++) {
            box(
              u + ((k % 3) - 1) * spacing * 0.244,
              y,
              k < 3 ? -0.116 : 0.116,
              spacing * 0.215,
              0.024,
              0.193,
              white,
            );
            round(
              u + ((k % 3) - 1) * spacing * 0.244,
              y + 0.018,
              k < 3 ? -0.116 : 0.116,
              0.061,
              0.024,
              (k + j) % 2 ? 0x94714a : red,
            );
          }
      }
      if (!tall) box(u, 0.956, -b * 0.48, spacing - 0.01, 0.55, 0.033, iron);
    } else {
      const size = Math.min(0.642, spacing * 0.75);
      radio(f, u, base, size, j);
      if (j === 0 || o.type === "radio")
        radio(f, u, base + size * 0.58, size * 0.94, j + 1);
      box(u + 0.093, base + 0.051, b * 0.42, 0.207, 0.082, 0.036, porcelain);
    }
  }
}

function door(kit, x, z, turn, width, color, split = 0.56, number) {
  const f = localFrame(kit, x, z, turn),
    { box } = f;
  box(0, 1.083, 0, width + 0.082, 2.166, 0.084, 0x645048);
  box(0, 1.045, 0.062, width, 2.069, 0.072, color);
  const leaf = width * (split - 0.5);
  if (split < 1) box(leaf, 1.054, 0.102, 0.017, 2.053, 0.009, black);
  const mid = split === 1 ? 0 : width * 0.235;
  if (number)
    kit.sign(
      x + mid * Math.cos(turn) + 0.116 * Math.sin(turn),
      1.618,
      z - mid * Math.sin(turn) + 0.116 * Math.cos(turn),
      0.195,
      0.078,
      ["Б-" + number],
      { angle: turn, resolution: 128, color: "#ffe298" },
    );
  box(mid, 1.618, 0.104, 0.213, 0.083, 0.012, red);
  box(mid, 1.463, 0.104, 0.381, 0.13, 0.012, red);
  box(mid, 1.459, 0.114, 0.253, 0.011, 0.014, 0xd1ad70);
  const handle = split < 1 ? leaf + 0.074 : width * 0.379;
  box(handle, 1.03, 0.129, 0.033, 0.212, 0.04, iron);
  box(handle + 0.041, 1.08, 0.142, 0.131, 0.035, 0.035, 0xdbc2a1);
}
function stairScreen(kit, locked) {
  const x = locked ? -32.025 : -33.91,
    z = locked ? 44.3 : 10.3;
  const f = localFrame(kit, x, z, -half),
    { box } = f;
  const a = locked ? 1.99 : 2.39,
    c = locked ? 0xe9e5cd : 0xa56f4c;
  for (const s of [-1, 1]) {
    const u = (s * (a + 0.77)) / 2;
    box(u, 0.41, 0, a - 0.77, 0.818, 0.09, c);
    box(u, 1.47, 0, a - 0.77, 1.26, 0.027, display, 0, "glass");
    box(u, 1.53, 0.022, a - 0.77, 0.057, 0.091, c);
    for (const d of [0.77, (a + 0.77) / 2, a])
      box(s * d, 1.09, 0, 0.063, 2.18, 0.114, c);
  }
  box(0, 2.164, 0, 2 * a, 0.072, 0.097, c);
  if (locked) {
    for (let side of [-1, 1]) {
      const u = side * 0.382;
      box(u, 0.406, 0, 0.752, 0.817, 0.083, c);
      box(u, 1.49, 0, 0.746, 1.274, 0.032, display, 0, "glass");
      box(u, 1.467, 0.044, 0.779, 0.053, 0.054, c);
    }
    box(0, 1.079, 0, 0.067, 2.171, 0.115, c);
    box(0.075, 1.043, 0.078, 0.147, 0.036, 0.059, iron);
    box(-0.009, 1.179, 0.092, 0.121, 0.136, 0.067, black);
    for (const s of [-1, 1])
      box(s * 0.041, 1.266, 0.091, 0.023, 0.091, 0.028, iron);
    box(0, 1.299, 0.089, 0.092, 0.019, 0.019, iron);
  } else {
    // The gate is open. Do not lay a leaf or a threshold across the approach.
    box(1.544, 1.809, 0.08, 1.188, 0.647, 0.044, red);
    kit.sign(
      x - 0.108,
      1.81,
      z + 1.544,
      1.071,
      0.366,
      ["МУЗЕЙ", "ВОЙСК СВЯЗИ"],
      { color: "#ffe1a0", angle: -half, resolution: 256 },
    );
  }
  box(0, 2.295, 0, 0.572, 0.156, 0.073, 0x316370);
  for (let j = 0; j < 4; j++)
    box((j - 1.5) * 0.084, 2.295, 0.045, 0.055, 0.07, 0.009, white);
}

function glazing(kit) {
  const { box } = kit;
  // The original drawing has two continuous lines along this side.
  // Make a single wall between them without cutting the walking boundary.
  const x = -34.17;
  function wall(start, end) {
    box(x, 1.31, (start + end) / 2, 0.438, 2.62, end - start, chalk);
  }
  wall(12.93, 20.13);
  wall(25.15, 29.24);
  wall(35.25, 41.77);
  for (const [a, b] of [
    [20.13, 25.15],
    [29.24, 35.25],
  ]) {
    box(x, 0.804, (a + b) / 2, 0.436, 1.61, b - a, chalk);
    for (let i = 0; i < 6; i++) {
      const k = (b - a) / 6;
      box(x, 2.095, a + k * (i + 0.5), 0.023, 0.94, k, 0xb5cdd1, 0, "glass");
      box(x, 2.092, a + k * i, 0.129, 0.978, i === 3 ? 0.18 : 0.059, white);
    }
    for (const y of [1.617, 2.58])
      box(x, y, (a + b) / 2, 0.45, 0.08, b - a, white);
  }
  door(kit, -34.38, 27.82, -half, 1.556, plum, 0.56, 502);
  door(kit, -33.95, 27.82, half, 1.556, plum);
  door(kit, -34.38, 17.84, -half, 1.58, white, 0.56, 501);
  door(kit, -34.38, 39.63, -half, 1.14, 0xcacbc1, 1);
  // Six light blinds and radiators, each separated by masonry.
  const u = -25.834,
    start = 20.33,
    d = (lectureBack - start) / 6;
  for (let j = 0; j < 6; j++) {
    const z = start + (j + 0.5) * d;
    box(u, 1.31, z - d * 0.5, 0.252, 2.62, 0.24 * d, chalk);
    box(u, 0.423, z, 0.228, 0.84, 0.76 * d, chalk);
    box(u, 1.728, z, 0.083, 1.789, 0.76 * d, 0xc4e0ea, 0, "glazing");
    box(u - 0.095, 1.686, z, 0.056, 1.688, 0.746 * d, white, 0, "glass");
    for (let i = -4; i <= 4; i++)
      box(u - 0.132, 1.686, z + i * 0.236, 0.019, 1.681, 0.019, 0xd7e6ea);
    box(u - 0.075, 0.896, z, 0.392, 0.063, 0.758 * d, porcelain);
    box(u - 0.187, 0.467, z, 0.157, 0.586, 1.516, porcelain);
    for (let i = -4; i <= 4; i++)
      box(u - 0.275, 0.469, z + i * 0.16, 0.024, 0.512, 0.018, 0xa4a4a4);
  }
  box(u, 1.31, lectureBack - 0.136, 0.252, 2.62, 0.337, chalk);
  box(u, 1.31, 39.412, 0.228, 2.62, 2.266, chalk);
}
function school(kit) {
  const { box, shade } = kit,
    wood = 0xdec297;
  box(-30.16, 1.415, 19.975, 4.522, 2.465, 0.127, cream);
  box(-30.26, 1.447, 20.078, 4.091, 1.553, 0.081, 0x405e4e);
  box(-30.26, 2.164, 20.173, 4.211, 1.438, 0.087, white);
  for (const y of [1.447, 2.92])
    box(-30.26, y, 20.192, 4.304, 0.058, 0.081, iron);
  box(-27.021, 1.526, 20.33, 1.291, 0.781, 0.109, black);
  box(-27.021, 1.526, 20.395, 1.199, 0.69, 0.031, 0x303743);
  box(-27.021, 0.651, 20.348, 0.046, 1.187, 0.046, black);
  for (const s of [-1, 1])
    box(-27.021, 0.091, 20.346, 0.862, 0.071, 0.062, black, s * 0.58);
  box(-28.5, 0.57, 21.22, 0.411, 1.12, 0.366, black);
  box(-28.5, 1.121, 21.22, 0.752, 0.083, 0.5, iron);
  box(-28.5, 0.047, 21.22, 0.682, 0.068, 0.542, black);
  function desk(x, z, width) {
    shade(x, z, width, 0.621);
    box(x, 0.792, z, width, 0.057, 0.612, wood);
    box(x, 0.559, z - 0.253, width - 0.107, 0.412, 0.041, 0xc19973);
    for (const s of [-1, 1]) {
      const u = x + s * (width * 0.5 - 0.061);
      box(u, 0.395, z, 0.051, 0.741, 0.096, iron);
      box(u, 0.047, z, 0.067, 0.046, 0.541, iron);
      chair(kit, x + s * width * 0.222, z + 0.564, 0, wood);
    }
  }
  box(-30.729, 0.415, 21.08, 1.394, 0.83, 1.139, 0xbb9564);
  for (let j = 0; j < 12; j++) {
    const z = 22.162 + j * 1.325;
    for (const s of [-1, 1]) desk(-30.031 + s * 0.699, z, 1.377);
    if (j > 0) desk(-26.838, z, 1.297);
    if (j < 3 || j >= 6) desk(-33.047, z, 1.366);
  }
}
function panels(kit) {
  for (const [a, b, cnt] of [
    [13.84, 20.73, 6],
    [24.25, 25.47, 1],
    [27.754, 29.177, 1],
    [31.573, 38.425, 6],
  ]) {
    const step = (b - a) / cnt;
    for (let i = 0; i < cnt; i++) {
      const f = localFrame(kit, -37.948, a + step * (i + 0.5), half);
      f.box(0, 1.962, 0, step - 0.07, 1.241, 0.065, oak);
      f.box(0, 1.962, 0.039, step - 0.132, 1.163, 0.031, white);
      f.box(0, 2.433, 0.064, step * 0.65, 0.042, 0.014, red);
      for (let j = 0; j < 6; j++)
        f.box(
          0,
          2.308 - j * 0.128,
          0.065,
          step * (0.58 + ((i + j) % 3) * 0.047),
          0.041,
          0.014,
          0x939594,
        );
    }
  }
  for (const [a, b] of [
    [20.02, 25.9],
    [29.22, 35.22],
  ]) {
    for (let j = 0; j < 6; j++) {
      const z = a + ((b - a) * (j + 0.5)) / 6;
      kit.box(-34.409, 1.393, z, 0.042, 0.41, 0.562, white);
      kit.box(-34.435, 1.393, z, 0.019, 0.286, 0.22, 0x5c6671);
      kit.box(-34.441, 1.099, z, 0.028, 0.141, 0.129, j % 2 ? red : 0x29508e);
    }
  }
}

export function signalGalleryInterior(kit, f, tile) {
  if (!f.signalGallery) return [];
  tile([lecture502], { tint: 0xe1d6c6, terrazzo: true });
  const { box } = kit;
  // Colour changes at the two lintels, with a green end bay at each end.
  for (const [a, b, col] of [
    [7.92, 12.93, 0xd1a071],
    [12.93, 41.77, 0xc1aa8d],
    [41.77, 46.632, 0xb38e6c],
  ]) {
    const z = (a + b) * 0.5;
    box(-36.2, 0.027, z, 3.588, 0.035, b - a, col);
    if (col === 0xd1a071) {
      for (let j = 0; j < 6; j++)
        box(-37.625 + j * 0.576, 0.051, z, 0.015, 0.013, b - a, oak);
      for (let j = 0; j < 9; j++)
        box(-36.2, 0.051, a + 0.54 * j, 3.522, 0.013, 0.012, oak);
    }
    const shade = (a < 13 && b < 13) || a > 40 ? vinyl : cream;
    box(-37.987, 1.235, z, 0.085, 2.47, b - a, shade);
    box(-37.924, 2.422, z, 0.111, 0.113, b - a, white);
    box(-37.939, 0.087, z, 0.091, 0.156, b - a, oak);
  }
  for (const z of [7.871, 46.722]) {
    box(-36.064, 1.236, z, 4.0, 2.472, 0.084, vinyl);
    box(-36.066, 2.4, z, 4.025, 0.123, 0.119, white);
  }
  door(kit, -37.909, 10.3, half, 1.52, plum, 0.56, 510);
  door(kit, -37.16, 7.93, 0, 1.328, plum, 1, 511);
  door(kit, -35.19, 7.93, 0, 1.325, plum, 1, 512);
  for (const z of [23.14, 26.71, 30.28, 39.63, 44.3])
    door(kit, -37.917, z, half, 1.605, z === 44.3 ? 0x935e42 : 0x402c30);
  door(kit, -35.059, 46.66, Math.PI, 1.206, 0x854333, 1, 504);
  // History panel and the short glass showcase beside the end door, scene 22.
  box(-37.205, 1.746, 46.608, 1.329, 1.302, 0.067, white);
  box(-37.205, 2.214, 46.566, 1.25, 0.134, 0.023, red);
  box(-37.605, 1.766, 46.567, 0.359, 0.545, 0.021, oak);
  for (let j = 0; j < 6; j++)
    box(-37.036, 2.055 - 0.139 * j, 46.558, 0.631, 0.035, 0.038, 0x939594);
  for (const o of museumCases) displayCase(kit, o);
  for (const z of [12.93, 41.77]) {
    box(-36.197, 2.328, z, 3.55, 0.234, 0.231, chalk);
    box(-36.197, 2.336, z, 0.559, 0.122, 0.251, 0x356779);
  }
  stairScreen(kit, true);
  stairScreen(kit, false);
  glazing(kit);
  school(kit);
  panels(kit);
  return [lecture502];
}
