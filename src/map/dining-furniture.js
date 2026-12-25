import { localFrame, porcelain } from "./interior-furniture.js";
const graphite = 0x343b44,
  steel = 0xa2adb7,
  black = 0x1d2633;
export function seat(frame, x, z, turn, color, tall = false) {
  const { box, beam, shade } = localFrame(frame, x, z, turn);
  const height = tall ? 0.728 : 0.449;
  shade(0, 0, 0.42, 0.42);
  box(0, height, 0, 0.435, 0.052, 0.426, color);
  box(0, height + 0.211, 0.204, 0.139, 0.387, 0.037, 0x965839);
  box(0, height + 0.349, 0.177, 0.431, 0.143, 0.052, color);
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1])
      beam(
        [side * 0.202, 0.012, dir * 0.201],
        [side * 0.126, height - 0.017, dir * 0.146],
        0.033,
        black,
      );
  }
  if (tall) box(0, 0.27, -0.182, 0.364, 0.031, 0.041, steel);
}

// A top with splayed metal legs. Narrow settings keep two seats, wider
// ones have a pair on each side, without expanding into the aisle.
export function diningTable(
  frame,
  x,
  z,
  { turn = 0, width = 0.84, white = 0, offset = 0.689 } = {},
) {
  const group = localFrame(frame, x, z, turn);
  const { box, beam, shade } = group;
  shade(0, 0, width + 0.08, 0.86);
  box(0, 0.748, 0, width, 0.066, 0.75, graphite);
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1])
      beam(
        [side * (width / 2 - 0.102), 0.024, dir * 0.28],
        [side * (width / 2 - 0.261), 0.72, dir * 0.088],
        0.039,
        black,
      );
    for (const u of width > 1.3 ? [-0.371, 0.371] : [0]) {
      const light = (white + (side > 0 ? 1 : 0) + (u > 0 ? 1 : 0)) % 3 === 0;
      seat(
        group,
        u,
        offset * side,
        side > 0 ? 0 : Math.PI,
        light ? porcelain : black,
      );
    }
  }
}

// Four seats face the pedestal. A diagonal arrangement leaves the edge
// nearest the walking line free of chair backs.
export function roundCafeTable(frame, x, z, turn) {
  const table = localFrame(frame, x, z, turn + Math.PI / 4);
  table.round(0, 0.052, 0, 0.287, 0.06, graphite);
  table.round(0, 0.399, 0, 0.067, 0.65, black);
  table.round(0, 0.722, 0, 0.47, 0.06, graphite);
  table.round(0, 0.761, 0, 0.465, 0.023, 0xe2b37e);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    seat(
      table,
      Math.sin(angle) * 0.65,
      Math.cos(angle) * 0.65,
      angle,
      i % 2 ? porcelain : black,
    );
  }
}

// +z is the public face. Keep the case, register and menu board within
// the footprint of the counter, even at the two small kiosks.
export function displayCase(room, x, z, turn, width, top = 0.921) {
  const { box } = localFrame(room, x, z, turn, top);
  const small = width < 2.6,
    wide = width > 5,
    half = width / 2,
    w = small ? width - 0.59 : Math.min(wide ? 3.08 : 1.71, width * 0.512);
  const center = -half + w / 2 + 0.102;
  box(center, 0.035, 0, w, 0.064, 0.576, black);
  box(center, 0.282, -0.254, w, 0.498, 0.054, graphite);
  for (const side of [-1, 1])
    box(
      center + side * (w / 2 - 0.026),
      0.281,
      0.205,
      0.048,
      0.495,
      0.04,
      steel,
    );
  for (let i = 0; i < 2; i++) {
    const height = 0.074 + i * 0.206;
    box(center, height, 0.012, w - 0.058, 0.022, 0.484, steel);
    const count = small ? 3 : wide ? 9 : 5;
    for (let j = 0; j < count; j++) {
      box(
        center + ((j - (count - 1) / 2) * (w - 0.055)) / count,
        height + 0.067,
        0.06,
        (w - 0.062) / count - 0.041,
        0.105,
        0.262,
        [0xf1c994, 0xa65f3b, 0xf6e1ba, 0xca8740][(i + j) % 4],
      );
    }
  }
  box(center, 0.54, 0, w, 0.048, 0.574, graphite);
  box(center, 0.504, 0.241, w - 0.124, 0.027, 0.059, 0xffe6b3, 0, "light");
  box(half - 0.257, 0.149, 0.032, 0.066, 0.288, 0.061, black);
  box(half - 0.257, 0.322, 0.032, 0.405, 0.24, 0.063, black);
  box(half - 0.257, 0.325, 0.073, 0.331, 0.174, 0.022, 0x597782);
  if (small) return;
  // Coffee unit and a small price strip, without adding fictitious menu text.
  if (width >= 3.1) {
    const u = half - 0.923;
    box(u, 0.264, -0.068, 0.616, 0.521, 0.38, graphite);
    box(u, 0.434, 0.164, 0.644, 0.144, 0.123, steel);
    for (const i of [-1, 1])
      box(u + 0.147 * i, 0.129, 0.15, 0.147, 0.175, 0.131, porcelain);
  }
  for (const i of [-1, 1]) {
    const u = i * 0.568;
    box(u, 0.42, -0.33, 0.047, 0.821, 0.056, steel);
    box(u, 0.898, -0.33, 1.083, 0.478, 0.071, black);
    for (let j = 0; j < 3; j++)
      box(
        u - j * 0.043,
        0.997 - j * 0.106,
        -0.286,
        0.82 - j * 0.086,
        0.028,
        0.021,
        j === 0 ? 0xf9cb72 : 0xb5cfea,
        0,
        "light",
      );
  }
}

export function buffetCounter(frame, x, z, turn, width) {
  const bar = localFrame(frame, x, z, turn);
  bar.shade(0, 0, width, 0.858);
  bar.box(0, 0.428, 0, width - 0.073, 0.836, 0.695, steel);
  bar.box(0, 0.087, 0.344, width - 0.067, 0.107, 0.041, graphite);
  bar.box(0, 0.88, 0, width, 0.082, 0.791, porcelain);
  for (let i = 1, n = Math.ceil(width / 0.84); i < n; i++)
    bar.box(width * (i / n - 0.5), 0.484, 0.351, 0.02, 0.676, 0.015, 0x76828d);
  displayCase(bar, 0, 0, 0, width);
}
