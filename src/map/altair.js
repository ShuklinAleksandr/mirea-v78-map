// The same boundaries are used for placement, plan outlines and path
// clearance. The coloured tiles and raised guides are flush with the floor.
import { altairFixtures } from "../data/altair.js";
import { labFixturesPlan } from "./lab-furniture.js";
const shown = (f) =>
  f?.altairStairs &&
  altairFixtures[f.level]?.filter((a) =>
    f.polygons.some((p) => p.id === a.areaId),
  );
export function altairPlan(f) {
  const rows = shown(f);
  if (!rows?.length) return null;
  const lines = labFixturesPlan(rows);
  for (const {
    points: [[a, c], , [b, d]],
    type,
  } of rows) {
    const mid = (a + b) * 0.5;
    if (type === "ping") lines.push(mid, 0.14, c, mid, 0.14, d);
    if (type === "readers")
      for (const x of [a + 0.45, b - 0.45]) lines.push(x, 0.14, c, x, 0.14, d);
  }
  return lines;
}
const steel = 0x9ca5ae,
  white = 0xe6e5df,
  dark = 0x333e4c,
  yellow = 0xf5d629,
  blue = 0x244d92;
const ends = [-1, 1];
function guides({ box }, near) {
  // Tactile path from the bank of turnstiles, west branch by the
  // information terminal, both outer stairs and the door straight ahead.
  const line = (x, z, w, d) => {
    for (const i of [-1, 0, 1])
      box(
        x + (d > w ? i * 0.051 : 0),
        0.008,
        z + (d < w ? i * 0.051 : 0),
        w || 0.034,
        0.012,
        d || 0.034,
        yellow,
      );
  };
  const warning = (x, z, w, d) => {
    box(x, 0.008, z, w, 0.012, d, 0xf4cc24);
    for (let i = 0.039; i < w - 0.02; i += 0.079)
      near.box(x - w * 0.5 + i, 0.017, z, 0.022, 0.006, d - 0.035, 0xe2b420);
  };
  line(-79.91, 5.839, 0, 5.5);
  line(-79.91, 9.346, 0, 1.51);
  line(-80.166, 8.589, 10.216, 0);
  line(-85.274, 7.805, 0, 1.57);
  line(-74.598, 7.805, 0, 1.57);
  line(-82.772, 9.623, 0, 2.067);
  line(-86.052, 6.892, 1.55, 0);
  line(-86.827, 5.18, 0, 3.43);
  line(-73.979, 6.892, 1.254, 0);
  line(-73.348, 6.386, 0, 1.02);
  for (const x of [-85.274, -74.598]) {
    warning(x, 6.619, 1.31, 0.397);
    warning(x, 8.589, 0.28, 0.28);
  }
  warning(-82.772, 8.589, 0.287, 0.287);
  warning(-79.91, 8.589, 0.326, 0.326);
  warning(-80.48, 10.115, 1.678, 0.365);
  warning(-79.91, 2.922, 1.473, 0.434);
  warning(-86.821, 3.361, 0.359, 0.859);
  warning(-73.348, 5.876, 0.362, 0.896);
}
function pingPong({ box, beam }, near, x, z, w, d) {
  box(x, 0.731, z, w, 0.049, d, blue);
  for (const s of ends) {
    box(x, 0.759, z + s * (d / 2 - 0.022), w - 0.018, 0.006, 0.02, white);
    box(x + s * (w / 2 - 0.021), 0.759, z, 0.021, 0.006, d - 0.027, white);
    box(x, 0.826, z + (s * d) / 2, 0.037, 0.218, 0.048, dark);
    for (const t of ends) {
      box(x + s * 0.843, 0.35, z + t * 0.531, 0.038, 0.7, 0.038, dark);
      box(x + s * 0.285, 0.375, z + t * 0.513, 0.04, 0.649, 0.04, dark);
      beam(
        [x + s * 0.284, 0.126, z + t * 0.512],
        [x + s * 0.842, 0.69, z + t * 0.512],
        0.023,
        dark,
      );
      near.box(x + s * 0.285, 0.052, z + t * 0.513, 0.079, 0.085, 0.043, dark);
    }
    box(x + s * 0.285, 0.112, z, 0.034, 0.036, 1.063, dark);
  }
  box(x, 0.759, z, w - 0.027, 0.005, 0.009, white);
  box(x, 0.846, z, 0.012, 0.162, d, 0x596887);
  box(x, 0.933, z, 0.017, 0.013, d + 0.07, white);
  for (let i = 0; i < 5; i++)
    near.box(x, 0.784 + i * 0.027, z, 0.017, 0.006, d, 0x39435b);
}
function lobby({ box, beam }, near, x, z, w, d, type) {
  if (type === "readers") {
    for (const p of [x - w / 2 + 0.102, x, x + w / 2 - 0.102]) {
      box(p, 0.473, z, 0.162, 0.944, d - 0.045, steel);
      box(p, 0.959, z, 0.181, 0.074, d - 0.012, dark);
      for (const s of ends) {
        const b = z + s * (d / 2 - 0.088);
        box(p, 0.999, b, 0.132, 0.014, 0.124, 0x232e39);
        near.box(p, 1.011, b, 0.059, 0.011, 0.029, s > 0 ? 0xe46752 : 0x5cbd85);
        near.box(p, 0.821, b + s * 0.071, 0.058, 0.068, 0.025, 0xe2d147);
      }
      // Arms are shown folded inside the reader's footprint. Never span
      // the retained passage with a solid bar.
      beam(
        [p - 0.094, 0.828, z - 0.215],
        [p - 0.094, 0.381, z + 0.02],
        0.026,
        steel,
      );
    }
    box(x + w / 2 + 0.915, 0.477, z, 0.025, 0.954, 0.03, steel);
    box(x + w / 2 + 0.915, 0.924, z, 0.03, 0.035, d, steel);
  }
  if (type === "check" || type === "desk") {
    box(x, 0.746, z, w - 0.02, 0.046, d - 0.123, white);
    for (const s of ends)
      for (const t of ends)
        box(
          x + s * (w / 2 - 0.058),
          0.359,
          z + t * (d / 2 - 0.117),
          0.044,
          0.719,
          0.047,
          type === "check" ? steel : dark,
        );
    if (type === "desk")
      for (const s of ends) {
        const u = z + s * 0.265;
        box(x - 0.295, 0.433, u, 0.357, 0.052, 0.418, white);
        box(x - 0.447, 0.712, u, 0.028, 0.394, 0.398, white);
        for (const t of ends)
          near.box(x - 0.399, 0.207, u + t * 0.163, 0.029, 0.42, 0.029, dark);
        near.box(x + 0.045, 0.775, u, 0.082, 0.016, 0.321, dark);
      }
  }
  if (type === "bench" || type === "sofa") {
    const s = type === "sofa" ? 1 : -1;
    box(x + s * (w / 2 - 0.089), 0.604, z, 0.169, 0.488, d - 0.05, blue);
    const n = type === "sofa" ? 5 : 3;
    box(x, 0.22, z, w - 0.116, 0.174, d - 0.095, 0x203b6a);
    for (let i = 0; i < n; i++)
      box(
        x - s * 0.047,
        0.377,
        z + ((i + 0.5 - n / 2) * d) / n,
        w - 0.124,
        0.167,
        d / n - 0.016,
        0x345fa2,
      );
    for (const end of ends)
      for (const t of ends)
        near.box(
          x + end * 0.235,
          0.089,
          z + t * (d / 2 - 0.105),
          0.031,
          0.179,
          0.038,
          steel,
        );
  }
  if (type === "screen") {
    box(x, 0.68, z, w - 0.049, 1.36, 0.196, white);
    box(x, 1.425, z, w, 0.339, 0.09, dark);
    box(x, 1.422, z - 0.048, w - 0.068, 0.269, 0.012, 0x8db6ce);
    near.box(x, 1.461, z - 0.058, w - 0.125, 0.041, 0.013, white);
  }
}
export function altairLobby(kit, f, tile, details) {
  const rows = shown(f);
  if (!rows?.length) return;
  const near = details.inRoom({ x: -80, z: 7.7 });
  tile([rows[0].areaId], {
    tint: f.level === 1 ? 0xddd8cd : 0xe9e4dc,
    repeat: 2.33,
  });
  if (f.level === 1) {
    guides(kit, near);
    // Scattered graphite inserts amongst warm-grey tiles. They have
    // no directional or routing meaning.
    for (const [x, z] of [
      [-84.7, 7.46],
      [-84.4, 8.05],
      [-84.4, 8.64],
      [-85.83, 10.48],
      [-85.5, 10.48],
      [-83.9, 10.48],
      [-83.9, 11.06],
      [-83.32, 7.45],
      [-83.32, 6.86],
      [-82.19, 5.72],
      [-81.9, 4.55],
      [-81.9, 3.97],
      [-81.61, 3.97],
      [-81.32, 6.3],
      [-81.61, 6.3],
      [-81.61, 7.46],
      [-81.9, 9.21],
      [-80.74, 7.46],
      [-80.45, 7.46],
      [-80.45, 3.97],
      [-79.87, 8.04],
      [-79.87, 8.62],
      [-79.58, 8.62],
      [-79.87, 9.8],
      [-79, 6.88],
      [-79, 6.3],
      [-79.29, 6.3],
      [-78.7, 3.97],
      [-78.7, 3.39],
      [-78.41, 3.39],
      [-77.83, 8.04],
      [-77.83, 8.62],
      [-77.54, 8.62],
      [-76.96, 9.21],
      [-76.09, 7.46],
      [-76.38, 7.46],
      [-76.38, 6.88],
      [-75.8, 9.21],
      [-75.8, 8.63],
      [-74.06, 8.63],
      [-74.06, 8.05],
    ])
      kit.box(x, 0.001, z, 0.285, 0.005, 0.575, 0x8b8b90);
  }
  for (const {
    type,
    points: [[a, c], , [b, d]],
  } of rows) {
    const x = (a + b) * 0.5,
      z = (c + d) * 0.5,
      w = b - a,
      depth = d - c;
    kit.shade(x, z, w, depth);
    if (type === "pier") {
      kit.box(x, 1.409, z, w - 0.018, 2.818, depth - 0.018, 0xe7e6e3);
      kit.box(x, 0.043, z, w, 0.086, depth, steel);
      if (f.level === 2)
        for (const s of ends)
          near.box(x + s * 0.059, 0.951, d, 0.084, 0.085, 0.018, white);
    } else if (type === "ping") pingPong(kit, near, x, z, w, depth);
    else lobby(kit, near, x, z, w, depth, type);
  }
}
