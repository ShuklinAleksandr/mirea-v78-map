// Visual landmarks in Stromynka 082–089. The lowered screen is fixed
// in both views. The small flight is walkable and belongs to level 1.
import { planFixture } from "./equipment-plan.js";
import {
  printRoom as r,
  printerId,
  printSteps,
  windows185,
} from "../data/stromynka-printers.js";
import {
  localFrame,
  ink,
  iron,
  porcelain as paper,
} from "./interior-furniture.js";
import {
  fixtureFrame,
  labFixturesPlan,
  table,
  cupboard,
} from "./lab-furniture.js";

const active = (f) =>
  f?.printerLab && f.polygons.some((p) => p.id === printerId && p.printerLab);
const { x, width, top, rise, tread, niche } = printSteps;
const nose = top - niche,
  first = nose - tread;
const oak = 0xb78554,
  brass = 0xc6a471,
  cocoa = 0x422f2b,
  white = 0xf5f2ea,
  shell = 0xe6d6c1,
  steel = 0xa9b8bf,
  silver = 0xd4dbdb,
  charcoal = 0x242c36,
  fire = 0xba3733,
  blue = 0x19578e,
  light = 0x92bece,
  black = 0x1e222b,
  sand = 0xc5ac91;
export function printerPlan(f) {
  if (!active(f)) return null;
  const lines = labFixturesPlan(
    r.fixtures.filter(
      (a) => !["seat", "flip", "radiator", "east-window"].includes(a.type),
    ),
  );
  const stroke = (a, b) => {
    const [x, z] = r.point(a),
      [u, v] = r.point(b);
    lines.push(x, 0.14, z, u, 0.14, v);
  };
  for (const v of [first, nose]) stroke([x - width / 2, v], [x + width / 2, v]);
  stroke([x, first - 0.37], [x, nose + 0.355]);
  for (const k of [-1, 1])
    stroke([x, nose + 0.355], [x + k * 0.184, nose + 0.122]);
  return lines;
}
function fixtureTurn(a) {
  switch (a.type) {
    case "seat":
      return (-a.index * Math.PI) / 2;
    case "computers":
      return a.index === 1 ? 0 : Math.PI;
    case "teacher":
    case "desk":
    case "instructor":
    case "sofa":
      return Math.PI / 2;
    case "display":
    case "spools":
      return -Math.PI / 2;
    case "locker":
      return Math.PI;
    default:
      return 0;
  }
}

// The same centres and widths are used for top views and the cutaway.
// Rows facing opposite aisles are visible in strominka-083, 087 and 088.
const machineRows = {
  black: [[0, 0, black, 1, 0.588]],
  press: [
    [0.511, -0.109, ink, 2, 1.05],
    [-0.851, 0.117, steel, 2, 0.81],
  ],
  mill: [[-1.557, -0.211, white, 0, 0.55]],
  resin: [
    ...Array.from({ length: 6 }, (_, i) => [
      -1.838 + 0.459 * i,
      -0.583,
      i % 3 ? 0xefaa28 : 0xd6741e,
      3,
      0.348,
      -1,
    ]),
    ...Array.from({ length: 3 }, (_, i) => [
      -1.172 + 0.962 * i,
      0.453,
      i === 1 ? fire : ink,
      0,
      0.55,
    ]),
    [1.644, 0.443, fire, 1, 0.608],
    [1.31, -0.42, ink, 0, 0.55, -1],
  ],
  filament: Array.from({ length: 5 }, (_, i) => [
    [
      -1.698 + i * 0.846,
      -0.702,
      i === 1 ? ink : charcoal,
      i === 1 ? 2 : 0,
      i === 1 ? 0.613 : 0.528,
      -1,
    ],
    [-1.684 + i * 0.834, 0.671, blue, 0, 0.654],
  ]).flat(),
};
const openFrames = [-0.656, -0.118];

export function printerDetail(f) {
  const lines = [];
  if (!active(f)) return lines;
  for (const a of r.fixtures) {
    const { w, d, rect, line } = planFixture(lines, r, a, fixtureTurn(a));
    for (const [u, v, , kind, size, front = 1] of machineRows[a.type] || []) {
      rect(u, v, size, size);
      if (kind !== 3)
        line(
          u - size * 0.3,
          v + front * size * 0.27,
          u + size * 0.3,
          v + front * size * 0.27,
        );
    }
    const monitor = (u, v) => {
      line(u - 0.248, v, u + 0.248, v);
      rect(u, v + 0.27, 0.328, 0.132);
    };
    switch (a.type) {
      case "mill":
        for (const u of openFrames) rect(u, 0, 0.458, 0.409);
        rect(1.029, 0, 1.581, 1.08);
        line(1.237, -0.546, 1.237, 0.546);
        break;
      case "press":
        for (const u of [-0.9, -0.357])
          line(u - 0.248, -0.535, u + 0.248, -0.535);
        break;
      case "computers":
        for (let j = 0; j < 6; j++) monitor(((j - 2.5) * w) / 6, -0.049);
        break;
      case "teacher":
      case "instructor":
      case "desk":
      case "console":
        monitor(-0.287, -0.095);
        break;
      case "cutter":
        rect(-0.043, 0, w - 0.344, d - 0.269);
        break;
      case "spools":
      case "display": {
        const n = a.type === "spools" ? 2 : 5;
        for (let j = 1; j < n; j++)
          line(w * (j / n - 0.5), -d / 2, w * (j / n - 0.5), d / 2);
        break;
      }
    }
  }
  return lines;
}

function entrance({ box }) {
  const dark = 0x403736;
  for (const [a, d, h] of [
    [first, tread, rise],
    [nose, niche, 2 * rise],
  ]) {
    box(x, h / 2, a + d / 2, width, h, d, sand);
    box(x, h - 0.012, a + 0.018, width, 0.025, 0.036, dark);
    for (const i of [-1, 0, 1])
      box(x + i * 0.331, h + 0.001, a + d / 2, 0.006, 0.003, d, 0x927c65);
  }
  const y = 2 * rise;
  // Recessed, unequal dark leaves. Open the longer leaf in the
  // cutaway and keep the path through the centre visible from above.
  for (const side of [-1, 1]) {
    const u = x + side * (width / 2 - 0.022);
    box(u, 1.15, top - 0.015, 0.046, 2.3, 0.157, cocoa);
    box(u, 1.14, nose + 0.031, 0.058, 2.28, 0.074, shell);
  }
  box(x, 2.305, top - 0.018, width, 0.063, 0.149, dark);
  box(x, 2.322, nose + 0.292, width + 0.141, 0.086, 0.596, shell);
  const edge = x - width / 2 + 0.065;
  box(edge + 0.156, y + 0.96, top - 0.053, 0.307, 1.926, 0.055, cocoa);
  box(edge + 0.294, y + 0.96, top - 0.088, 0.019, 1.925, 0.013, dark);
  box(x + width / 2 - 0.049, y + 0.952, top - 0.44, 0.048, 1.914, 0.864, cocoa);
  box(
    x + width / 2 - 0.089,
    y + 0.913,
    top - 0.772,
    0.034,
    0.116,
    0.067,
    silver,
  );
  box(x + width / 2 - 0.133, y + 0.928, top - 0.732, 0.056, 0.03, 0.146, steel);
  box(
    x - width / 2 - 0.186,
    1.347,
    nose - 0.006,
    0.188,
    0.093,
    0.017,
    0x649673,
  );
  for (let i = 0; i < 2; i++)
    box(
      x - width / 2 - 0.239,
      0.834 + i * 0.317,
      nose - 0.003,
      0.219,
      0.283,
      0.017,
      paper,
    );
  // Timber side door parked beside the return. Visible walk around
  // the screen despite the concealed area in the 089 photograph.
  for (const z of [21.453, 22.395])
    box(6.758, 1.01, z, 0.181, 2.02, 0.054, oak);
  box(6.758, 2.051, 21.923, 0.194, 0.079, 1.043, oak);
  box(7.273, 0.999, 21.488, 0.835, 1.991, 0.048, oak);
  box(7.569, 0.939, 21.547, 0.136, 0.043, 0.069, iron);
  box(7.274, 1.604, 21.514, 0.256, 0.108, 0.009, 0xf6c362);
  box(7.274, 1.541, 21.514, 0.256, 0.052, 0.009, paper);
  box(6.46, 0.267, 21.077, 0.189, 0.514, 0.194, fire);
  box(6.46, 0.538, 21.077, 0.184, 0.073, 0.102, black);
}
function glazing(kit, fittings, east) {
  // Both window bands have a continuous sill. Leave enough wall
  // between the blinds to distinguish the short edge windows.
  const z0 = east ? 17.585 : 0,
    z1 = east ? 24.976 : 24.899;
  const offsets = east ? [18.671, 21.099, 23.515] : windows185;
  const face = east ? -1 : 1;
  const wall = (v) => (east ? 16.327 - 0.00389 * (v - z0) : 0);
  const { box } = localFrame(kit, ...r.origin, r.angle);
  const { box: fine } = localFrame(fittings, ...r.origin, r.angle);
  function pier(a, b) {
    const z = (a + b) / 2;
    if (b - a > 0.025) box(wall(z), 1.612, z, 0.146, 1.47, b - a, shell);
  }
  let end = z0;
  for (const [i, z] of offsets.entries()) {
    const short = !east && (i === 0 || i === offsets.length - 1);
    const w = short ? 1.392 : east ? 1.53 : 1.72,
      h = short ? 1.232 : 1.457;
    const u = wall(z);
    pier(end, z - w / 2);
    end = z + w / 2;
    box(u, 0.888 + h * 0.5, z, 0.044, h, w, light, 0, "glass");
    box(u + face * 0.046, 0.881, z, 0.217, 0.037, w + 0.082, paper);
    for (const k of [-1, 1])
      box(u, 0.882 + h / 2, z + k * (w / 2 - 0.019), 0.132, h, 0.038, paper);
    for (let j = 0; j < 13; j++) {
      const v = z + ((j - 6) * w) / 13;
      fine(
        u + face * 0.062,
        0.895 + h / 2,
        v,
        0.021,
        h - 0.025,
        w / 13 - 0.019,
        j % 3 ? paper : 0xe9e5db,
        0.143 * face,
      );
    }
    if (short) box(u, 2.223, z, 0.149, 0.246, w, shell);
    box(u, 2.346, z, 0.155, 0.069, w, paper);
  }
  pier(end, z1);
}
function monitor(box, u, y, v, color = 0x4c79a5) {
  box(u, y + 0.098, v, 0.063, 0.197, 0.073, iron);
  box(u, y + 0.291, v, 0.496, 0.299, 0.052, black);
  box(u, y + 0.291, v + 0.029, 0.46, 0.256, 0.009, color);
  box(u, y + 0.024, v + 0.27, 0.328, 0.032, 0.132, ink);
}
function seat({ box, w, d }) {
  box(0, 0.433, 0, w, 0.063, d, charcoal);
  box(0, 0.632, d / 2 - 0.026, w - 0.016, 0.372, 0.059, 0x353942);
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - 0.04);
    box(u, 0.215, 0, 0.03, 0.396, d - 0.051, iron);
    box(u, 0.068, 0, 0.037, 0.036, d - 0.016, black);
  }
}
function casework(fr, reels) {
  const { w, d, box } = fr;
  const h = 2.103,
    n = reels ? 2 : 5;
  cupboard(fr, 0.717, n * 2, 0xe6d7c2);
  box(0, 1.38, 0.036 - d / 2, w, 1.354, 0.057, shell);
  box(0, h, 0, w, 0.067, d, white);
  for (let i = 0; i <= n; i++)
    box((i / n - 0.5) * (w - 0.044), 1.4, 0, 0.041, 1.361, d, paper);
  for (const y of [0.737, 1.19, 1.584])
    box(0, y, 0, w, 0.019, d - 0.015, steel);
  for (let j = 0; j < n; j++) {
    const u = ((j + 0.5) / n - 0.5) * w;
    box(u, h - 0.037, 0, 0.203, 0.013, 0.124, white, 0, "light");
    for (let i = 0; i < 3; i++) {
      const y = [0.747, 1.202, 1.594][i];
      if (reels && i < 2) {
        for (let k = 0; k < 3; k++) {
          const level = y + 0.056 + 0.112 * k;
          fr.round(
            u,
            level,
            0,
            0.103,
            0.093,
            [black, blue, oak, fire][(j + i + k) % 4],
          );
          for (const s of [-1, 1])
            fr.round(u, level + s * 0.047, 0, 0.133, 0.015, black);
          if (k === 2) fr.round(u, level + 0.055, 0, 0.033, 0.009, steel);
        }
      } else {
        const color = [fire, steel, brass, paper, blue, 0x538673][
          (3 * i + 5 * j) % 6
        ];
        box(u, y + 0.025, 0, 0.292, 0.05, 0.19, iron);
        box(u, y + 0.119, 0.007, 0.13 + i * 0.028, 0.156, 0.118, color);
        box(u, y + 0.223, 0, 0.08 + 0.029 * j, 0.051, 0.157, color, 0.357);
      }
    }
  }
}
function machine({ box, dot, round }, u, v, color, k, size, front = 1) {
  const height = k === 2 ? 0.797 : k === 3 ? 0.445 : 0.594;
  const base = 0.778,
    y = base + height / 2;
  box(u, base + 0.048, v, size, 0.094, size, black);
  if (k === 3) {
    box(u, base + 0.183, v, 0.091, 0.337, 0.09, steel);
    box(u, base + 0.19, v + 0.057, 0.21, 0.04, 0.16, black);
    box(
      u,
      y + 0.041,
      v,
      size - 0.008,
      height - 0.068,
      size - 0.008,
      color,
      0,
      "glass",
    );
    box(
      u,
      y + 0.041,
      v - size * 0.47,
      size - 0.009,
      height - 0.068,
      0.021,
      color,
    );
    box(u, y + 0.078, v - 0.027, size - 0.047, 0.044, 0.057, color);
    box(
      u,
      base + height + 0.009,
      v,
      size - 0.01,
      0.017,
      size - 0.009,
      color,
      0,
      "glass",
    );
    box(u, base + 0.049, v + (front * size) / 2, 0.117, 0.051, 0.016, 0x34639b);
    return;
  }
  for (const i of [-1, 1]) {
    const x = u + (size / 2 - 0.022) * i;
    box(x, y, v, 0.044, height, size, color);
    box(
      u,
      y,
      v + (size / 2 - 0.018) * i,
      size - 0.074,
      height - 0.148,
      0.024,
      0x535f68,
      0,
      "glass",
    );
  }
  box(u, base + height - 0.019, v, size, 0.038, size, color);
  box(u, y - 0.023, v, size - 0.117, 0.032, size - 0.119, steel);
  box(u, y + 0.041, v, 0.078, 0.099, 0.071, k === 2 ? fire : brass);
  for (const i of [-1, 1])
    box(u + i * (size / 2 - 0.078), y, v, 0.017, height - 0.093, 0.017, steel);
  box(u, base + height - 0.081, v, size - 0.091, 0.013, 0.043, steel);
  box(u, y + 0.083, v, 0.148, 0.108, 0.103, ink);
  const face = v + (front * size) / 2;
  const roof = base + height;
  box(u, base + 0.074, face, 0.176, 0.082, 0.021, blue);
  box(u, base + 0.077, face + front * 0.011, 0.133, 0.046, 0.006, light);
  if (color === blue) {
    // Five adjacent dark-blue casings have light vertical trim.
    for (const s of [-1, 1])
      box(u + s * (size * 0.5 - 0.01), y, face, 0.021, height, 0.016, paper);
    box(
      u,
      y,
      face + 0.009,
      size - 0.096,
      height - 0.16,
      0.013,
      black,
      0,
      "glass",
    );
    box(u + 0.218, y + 0.068, face + 0.015, 0.013, 0.158, 0.022, silver);
    box(u, base + height + 0.004, v, size - 0.09, 0.019, size - 0.14, 0x344962);
    box(u, base + height + 0.016, v, 0.257, 0.01, 0.238, ink);
  } else if (k === 2 && size > 0.8) {
    // Two sloping hoods at the end of the hall (strominka-088).
    const slope = 0.66;
    const rise = size * 0.272;
    box(u, roof + rise / 2, v - size * 0.18, size, rise, size * 0.64, color);
    for (const s of [-1, 1])
      box(
        u + s * size * 0.483,
        roof + rise * 0.25,
        v + size * 0.226,
        size * 0.033,
        rise * 0.55,
        size * 0.17,
        color,
      );
    box(
      u,
      roof + rise / 2,
      v + size * 0.318,
      size * 0.458,
      0.041,
      size,
      color,
      Math.PI / 2,
      "stone",
      slope,
    );
    box(
      u,
      roof + rise / 2 + 0.021,
      v + size * 0.318 + 0.016,
      size * 0.313,
      0.018,
      size * 0.611,
      0x92acbc,
      Math.PI / 2,
      "stone",
      slope,
    );
    box(u, roof - 0.048, face, size - 0.013, 0.101, 0.036, color);
    dot(u - 0.17, roof - 0.052, face + 0.026, 0.029, fire);
    dot(u - 0.066, roof - 0.052, face + 0.026, 0.024, steel);
    box(u, roof + rise + 0.019, v, 0.081, 0.046, 0.031, black);
  } else if (front < 0 && (color === charcoal || k === 2)) {
    // Clear raised covers, side-mounted control displays facing
    // the opposite aisle, and the red spools seen through the cases.
    box(
      u,
      roof + 0.063,
      v,
      size - 0.024,
      0.128,
      size - 0.024,
      0xaecdd8,
      0,
      "glass",
    );
    box(u - 0.161, y + 0.012, face, 0.118, 0.219, 0.031, black);
    box(u - 0.161, y + 0.016, face - 0.018, 0.089, 0.155, 0.008, 0x59748f);
    dot(u + 0.097, roof - 0.158, v + 0.139, 0.084, fire, 0, 0.059);
    dot(u + 0.097, roof - 0.158, v + 0.102, 0.031, iron);
  } else if (color === fire) {
    // Round external holder on the red enclosures; a guide over the lid.
    dot(u, y - 0.101, v - size / 2 - 0.034, 0.091, black, 0, 0.068);
    dot(u, y - 0.101, v - size / 2 - 0.078, 0.04, steel);
    round(u, roof + 0.018, v, 0.021, 0.054, ink);
    box(u, roof + 0.009, v - 0.148, 0.013, 0.016, 0.299, paper);
  }
}
function islands(a, fr) {
  const { w, d, box } = fr;
  const count = a.type === "black" ? 1 : 3;
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count - 0.5) * w;
    table(fr, u, w / count);
  }
  for (const item of machineRows[a.type] || []) machine(fr, ...item);
  switch (a.type) {
    case "press":
      for (const u of [-0.9, -0.357]) monitor(box, u, 0.771, -0.535, 0x739ab5);
      break;
    case "mill":
      for (const u of openFrames) {
        box(u, 0.802, 0, 0.458, 0.063, 0.409, ink);
        for (const k of [-1, 1])
          box(u + 0.188 * k, 1.021, -0.078, 0.049, 0.424, 0.052, black);
        box(u, 1.238, -0.078, 0.422, 0.061, 0.061, ink);
        box(u, 1.127, -0.078, 0.09, 0.19, 0.087, steel);
        box(u, 0.864, 0.046, 0.344, 0.044, 0.264, steel);
        box(u + 0.092, 0.855, -0.202, 0.155, 0.089, 0.062, black);
        fr.dot(u + 0.143, 0.855, -0.239, 0.018, brass);
        // Reels above the two open frames by the engraving bed.
        box(u, 1.306, -0.092, 0.019, 0.119, 0.022, black);
        fr.dot(u, 1.373, -0.078, 0.115, black, 0, 0.081);
        fr.dot(u, 1.373, -0.128, 0.036, steel);
        for (const s of [-1, 1])
          fr.dot(u, 1.373, -0.078 + s * 0.052, 0.119, black, 0, 0.017);
      }
      for (const k of [-1, 1])
        box(1.029, 0.816, k * 0.546, 1.544, 0.075, 0.051, steel);
      box(1.029, 0.787, 0, 1.581, 0.037, 1.08, sand);
      box(1.237, 0.948, 0, 0.076, 0.068, 1.138, iron);
      box(1.237, 1.041, -0.204, 0.161, 0.193, 0.173, blue);
      break;
  }
}
function furniture(a, fr) {
  const { box, w, d } = fr;
  switch (a.type) {
    case "fire":
    case "leaf":
      break;
    case "seat":
      seat(fr);
      break;
    case "computers":
      table(fr);
      for (let i = 0; i < 6; i++) {
        const u = ((i - 2.5) * w) / 6;
        monitor(box, u, 0.765, -0.049, 0x336ca7);
        box(u, 0.962, -d / 2 + 0.102, 0.37, 0.391, 0.174, charcoal);
      }
      break;
    case "teacher":
    case "desk":
    case "instructor":
    case "console":
      table(fr);
      box(
        0,
        0.768,
        0,
        w,
        0.025,
        d,
        a.type === "desk" || a.type === "console" ? oak : paper,
      );
      monitor(
        box,
        -0.287,
        0.785,
        -0.095,
        a.type === "instructor" ? ink : light,
      );
      if (a.type === "instructor") {
        box(0.438, 0.925, -0.057, 0.288, 0.308, 0.389, charcoal);
        box(0.438, 0.923, 0.144, 0.247, 0.25, 0.031, iron);
      } else if (a.type === "teacher") {
        box(0.377, 0.912, 0, 0.396, 0.263, 0.421, ink);
        box(0.377, 1.057, 0, 0.39, 0.027, 0.41, steel);
        box(0.377, 0.984, 0.213, 0.314, 0.03, 0.012, silver);
      }
      break;
    case "locker":
      cupboard(fr, 1.908, a.index ? 1 : 6, 0xe4d6c6, true);
      break;
    case "radiator":
    case "east-window":
      box(0, 0.455, 0, w, 0.595, d, 0x574e46);
      for (let i = 0; i < 10; i++)
        box(
          0,
          0.462,
          ((i - 4.5) * (d - 0.061)) / 10,
          w + 0.036,
          0.614,
          0.041,
          0x756b62,
        );
      break;
    case "flip":
    case "board":
      for (const k of [-1, 1])
        box(k * w * 0.344, 0.602, 0, 0.035, 1.154, 0.035, iron);
      box(0, 0.079, 0, w, 0.064, d, steel);
      box(0, 1.249, 0, w, 1.071, 0.053, white);
      box(0, 1.788, 0, w, 0.041, 0.065, silver);
      break;
    case "sofa":
      box(0, 0.237, 0, w, 0.423, d, 0xd4b694);
      box(0, 0.719, -d / 2 + 0.125, w, 0.576, 0.228, 0xe6caab);
      for (const k of [-1, 1]) {
        box(k * w * 0.215, 0.453, 0, w * 0.397, 0.103, d * 0.707, 0xf2dabf);
        box(k * (w / 2 - 0.068), 0.503, 0, 0.136, 0.368, d, shell);
      }
      break;
    case "cutter":
      box(0, 0.423, 0, w, 0.825, d, steel);
      for (const k of [-1, 1])
        box(k * w * 0.237, 0.439, d / 2, w * 0.463, 0.657, 0.041, blue);
      box(0, 0.889, 0, w, 0.118, d, blue);
      box(0, 0.971, 0, w - 0.172, 0.091, d - 0.121, ink);
      box(0, 1.024, 0, w - 0.187, 0.031, d - 0.13, light, 0, "glass");
      // Hinged blue lid, front handle, vents and two cabinet pulls (085).
      for (const s of [-1, 1]) {
        box(s * w * 0.434, 1.016, 0, 0.198, 0.07, d, blue);
        box(0, 1.011, s * (d / 2 - 0.058), w - 0.37, 0.079, 0.121, blue);
        box(s * 0.087, 1.068, d / 2 - 0.186, 0.02, 0.063, 0.019, black);
        box(s * 0.067, 0.504, d / 2 + 0.026, 0.081, 0.028, 0.018, ink);
        for (let i = 0; i < 8; i++)
          box(
            s * (0.087 + i * 0.058),
            0.631,
            d / 2 + 0.024,
            0.03,
            0.014,
            0.008,
            ink,
          );
      }
      box(0, 1.095, d / 2 - 0.186, 0.195, 0.02, 0.019, black);
      fr.round(w * 0.442, 1.059, 0.071, 0.046, 0.027, brass);
      fr.round(w * 0.442, 1.084, 0.071, 0.03, 0.024, fire);
      break;
    case "bench":
      cupboard({ ...fr, w: w * 0.56 }, 0.774, 3, blue);
      box(0, 0.822, 0, w, 0.067, d, steel);
      box(0, 1.373, 0.062 - d / 2, w, 1.039, 0.098, blue);
      box(0, 1.893, 0.1 - d / 2, w, 0.065, d * 0.55, blue);
      box(0, 1.851, 0.088 - d / 2, w * 0.71, 0.016, 0.097, white, 0, "light");
      box(-0.141, 0.863, 0.037, 0.487, 0.012, 0.314, 0x138975);
      for (const s of [-1, 1])
        box(s * w * 0.361, 1.325, 0.16 - d / 2, 0.419, 0.033, 0.192, iron);
      for (let j = 0; j < 10; j++) {
        const u = (j - 4) * 0.105;
        box(u, 1.306, 0.129 - d / 2, 0.021, 0.185 + j * 0.008, 0.031, silver);
        box(u, 1.182, 0.135 - d / 2, 0.035, 0.086, 0.041, j % 2 ? fire : brass);
      }
      break;
    case "spools":
    case "display":
      casework(fr, a.type === "spools");
      break;
    case "partition":
    case "infill":
    case "reveal":
    case "jamb":
      box(0, 1.146, 0, w, 2.292, d, shell);
      break;
    case "screen":
      box(0, 1.613, 0, w, 1.752, d, black);
      box(0.005 + w / 2, 1.613, 0, 0.013, 1.673, d - 0.074, 0xe8ecf1);
      box(0, 0.731, 0, w, 0.021, d + 0.041, steel);
      box(0, 2.529, 0, w + 0.037, 0.091, d + 0.057, steel);
      break;
    default:
      islands(a, fr);
  }
}
export function printerInterior(kit, f, tile, details) {
  if (!active(f)) return [];
  const small = details.fittings();
  for (const a of r.fixtures) {
    const fr = fixtureFrame(small, a, r.point, r.angle, fixtureTurn(a));
    furniture(a, fr);
  }
  glazing(kit, small, false);
  glazing(kit, small, true);
  const frame = localFrame(kit, ...r.origin, r.angle);
  entrance(frame);
  // Ductwork and the paired air conditioners in the end wall.
  const { box } = frame;
  for (const u of [1.617, 5.318]) {
    box(u, 2.113, 0.161, 1.034, 0.329, 0.227, paper);
    box(u, 2.01, 0.285, 0.907, 0.052, 0.025, steel);
  }
  for (const v of [4.71, 7.218]) {
    box(0.221, 1.585, v, 0.141, 1.544, 0.143, steel);
    box(0.527, 2.293, v, 0.692, 0.141, 0.143, steel);
  }
  box(5.293, 2.435, 24.26, 2.687, 0.229, 0.307, silver);
  box(6.547, 2.437, 20.073, 0.249, 0.237, 8.286, silver);
  box(5.716, 2.239, 24.175, 1.032, 0.295, 0.178, paper);
  tile([printerId], {
    planks: true,
    rotation: r.angle,
    tint: 0xe3c9ac,
    dark: 0x93806a,
    repeat: 1.689,
  });
  return [printerId];
}
