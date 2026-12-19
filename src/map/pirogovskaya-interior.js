import {
  iron,
  ink,
  porcelain,
  maple,
  walnut,
  localFrame,
  cornflower,
  chair,
} from "./interior-furniture.js";

// The source plan of МП-1 is a schematic drawing with rounded room
// outlines. Position the sectional model in the room's own coordinates.
// This intentionally adds neither doors nor a shortcut through the hall.
function lectureHall(kit, polygon) {
  const [x, z] = polygon.center;
  const frame = localFrame(kit, x, z);
  const { box } = frame;
  box(0, 0.14, -6.69, 11.67, 0.262, 3.09, maple);
  box(0, 1.05, -8.19, 7.36, 1.596, 0.227, iron);
  box(0, 1.06, -8.057, 7.17, 1.397, 0.054, 0x243b3a);
  box(0, 0.417, -7.96, 7.17, 0.063, 0.17, porcelain);
  box(0, 0.718, -6.18, 3.89, 0.927, 0.625, porcelain);
  box(0, 1.21, -6.18, 3.964, 0.071, 0.696, maple);
  for (const side of [-1, 1]) {
    const u = side * 3.509;
    for (let j = 0; j < 10; j++) {
      const v = -4.08 + j * 1.223,
        y = j * 0.069;
      box(u, y / 2 + 0.011, v, 5.73, y + 0.021, 1.218, 0xdfba89);
      box(u, 0.729 + y, v - 0.292, 5.55, 0.082, 0.347, maple);
      box(u, 0.471 + y, v - 0.356, 5.534, 0.479, 0.085, walnut);
      box(u, 0.436 + y, v + 0.252, 5.541, 0.093, 0.341, 0xb47c50);
      box(u, 0.636 + y, v + 0.419, 5.541, 0.35, 0.08, 0xa36c45);
      for (const offset of [-2.49, -0.812, 0.812, 2.49])
        box(u + offset, 0.282 + y, v, 0.07, 0.558, 0.82, iron);
      box(side * 7.017, 0.012 + y / 2, v, 0.992, y + 0.025, 1.218, 0xe6d7bd);
    }
    const edge = 7.653 * side;
    box(edge, 1.17, 0.236, 0.357, 0.141, 15.351, porcelain);
    box(edge, 0.69, 0.236, 0.19, 0.87, 15.341, 0xe4ded0);
    box(edge, 1.491, 0.236, 0.124, 0.076, 15.319, walnut);
    for (let i = 0; i < 34; i++)
      box(edge, 1.351, -7.25 + i * 0.454, 0.047, 0.289, 0.052, iron);
  }
}

export function labBench(kit, x, z, angle = 0) {
  kit.shade(x, z, 3.39, 1.27, angle);
  const { box, round } = localFrame(kit, x, z, angle);
  box(0, 0.414, 0, 3.148, 0.817, 1.016, 0xeaeae7);
  box(0, 0.856, 0, 3.233, 0.083, 1.157, ink);
  box(0, 0.911, 0, 3.189, 0.048, 1.119, porcelain);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = -1.24 + i * 0.62;
      box(a, 0.394, 0.517 * side, 0.59, 0.65, 0.028, 0xc1ced3);
      box(a, 0.642, 0.539 * side, 0.175, 0.038, 0.03, iron);
    }
    for (const v of [-0.192, 0.192])
      round(side * 1.464, 1.238, v, 0.023, 0.66, iron);
  }
  for (const v of [-0.192, 0.192]) box(0, 1.531, v, 2.97, 0.055, 0.04, iron);
  box(0, 1.268, 0, 2.962, 0.047, 0.431, iron);
  for (let i = 0; i < 4; i++) {
    const a = -1.048 + i * 0.255;
    round(a, 1.373, 0, 0.066, 0.148, i % 2 ? cornflower : 0x9b622f);
    round(a, 1.469, 0, 0.045, 0.045, porcelain);
  }
}

export function pirogovskayaInterior(kit, areas, floor, tile) {
  if (floor.id === "mp-1-floor2") {
    for (const p of areas.values())
      if (p.label === "А-61" || p.label === "А-63") lectureHall(kit, p);
  }
  if (floor.id !== "mp-1-floor1" || !areas.has("mp-1-floor1-area-169")) return;
  tile(["mp-1-floor1-area-169"], { tint: 0xe6d9c6, repeat: 3 });
  const { box, round, sphere } = kit;
  for (const side of [-1, 1]) {
    const x = 0.38 + 1.612 * side;
    box(x, 0.02, -43, 0.12, 0.02, 40.5, walnut);
    for (const z of [-60.15, -56.14, -52.14]) {
      box(x, 0.615, z, 0.38, 1.18, 0.394, porcelain);
      for (const y of [0.119, 1.18])
        box(x, y, z, 0.454, 0.157, 0.478, 0xc7b99e);
    }
    for (const z of [-58, -50.614]) {
      round(x, 0.21, z, 0.238, 0.411, 0x6d5549);
      round(x, 0.419, z, 0.254, 0.052, porcelain);
      sphere(x, 0.687, z, 0.339, 0x52886c);
    }
    for (const z of [-35.57, -29.59, -24.76]) {
      for (let i = -1; i <= 1; i++)
        chair(
          kit,
          x - 0.194 * side,
          z + i * 0.56,
          (-Math.PI / 2) * side,
          0x8c423e,
        );
    }
  }
}
