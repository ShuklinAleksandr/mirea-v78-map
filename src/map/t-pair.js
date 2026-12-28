// ITHT 191–193. Both rooms have six window lights and a white study table.
// The service sides, islands and instruments are different.
import { planFixture } from "./equipment-plan.js";
import { tPairRooms, tPairDoors, t216 } from "../data/t-pair.js";
import { localFrame, iron, ink } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  table,
  reveal,
} from "./lab-furniture.js";
const white = 0xf6f5f0,
  trim = 0xd6dadd,
  frost = 0x94b6c8,
  steel = 0x9ea8b0,
  pale = 0xd9cbb7,
  blue = 0x1e5194,
  dark = 0x303641,
  red = 0xc23a31;
const visible = (f) =>
  f.tPair
    ? tPairRooms.filter((r) => f.polygons.some((p) => p.tPair && p.id === r.id))
    : [];
const cut = 0.216;
function pairTurn(a) {
  const { type, index: i } = a;
  return type === "chair"
    ? i
      ? (-i * Math.PI) / 2
      : Math.PI
    : type === "sink"
      ? Math.PI
      : [
            "glass",
            "case",
            "weigh",
            "wash",
            "canopy",
            "wheel",
            "drums",
            "stand",
          ].includes(type)
        ? a.x < 1
          ? Math.PI / 2
          : -Math.PI / 2
        : 0;
}
export function tPairDetail(floor) {
  const lines = [];
  for (const r of visible(floor))
    for (const p of r.fixtures) {
      const { type } = p;
      const { rect, line, circle, w, d, subframe } = planFixture(
        lines,
        r,
        p,
        pairTurn(p),
      );
      const north = r.id === t216;
      if (type === "sink" || type === "wash") {
        for (const s of [-1, 1]) rect(s * w * 0.234, 0, w * 0.419, d * 0.733);
      } else if (type === "wheel") {
        rect(0.089, 0, 0.456, d * 0.715);
        line(-0.096, -0.096, 0.326, -0.096);
      } else if (type === "island") {
        rect(0.344, d / 2 - 0.183, 0.273, 0.279);
        if (north) {
          rect(0.363, -0.31, 0.172, 0.193);
          for (let i = 0; i < 4; i++) circle(-0.319, 0.082 + i * 0.219, 0.093);
          rect(0.33, -0.765, 0.343, 0.36);
        } else {
          for (const s of [-1, 1]) rect(s * 0.35, s * 0.624, 0.283, 0.229);
          rect(-0.351, -0.248, 0.229, 0.333);
        }
      } else if (type === "desk" && !north) {
        subframe(0, 0.162, -0.251).line(-0.2215, 0, 0.2215, 0);
        subframe(0.01, -0.041, -0.22).rect(0, 0, 0.319, 0.113);
      } else if (type === "weigh") rect(0, -0.055, 0.287, 0.147);
      else if (type === "chair") rect(0, 0, w - 0.027, w - 0.044);
      else if (type === "stand") circle(0, 0, 0.17);
      else if (type === "furnace" || type === "balance")
        rect(0.093, -0.034, 0.411, 0.288);
      else if (type === "drums") {
        circle(-0.219, 0, 0.156);
        rect(0.261, 0, 0.307, d - 0.05);
      }
    }
  return lines;
}
export function tPairPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  const lines = [];
  for (const r of rooms) {
    const line = (p, q) => {
      const [x, z] = r.point(p),
        [u, v] = r.point(q);
      lines.push(x, 0.14, z, u, 0.14, v);
    };
    for (const a of r.fixtures) {
      if (a.type === "chair") continue;
      const { x, z, u, v } = a;
      if (a.type === "bevel") {
        const pts = [
          [x, v],
          [x, z + cut],
          [x + cut, z],
          [u - cut, z],
          [u, z + cut],
          [u, v],
        ];
        for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i]);
        continue;
      }
      lines.push(...labFixturesPlan([a]));
      if (a.type === "sink") line([(x + u) / 2, z], [(x + u) / 2, v]);
      if (a.type === "wash") line([x, (z + v) / 2], [u, (z + v) / 2]);
    }
  }
  return lines;
}
function windowWall({ w, d, box }, small) {
  const pitch = (w - 0.049) / 6;
  box(0, 0.847, 0, w, 0.066, d, white);
  box(0, 1.936, 0, w, 0.067, d, white);
  for (let i = -3; i <= 3; i++)
    box(i * pitch, 1.376, 0, i === 0 ? 0.077 : 0.042, 1.071, d, white);
  for (let i = -3; i < 3; i++) {
    const x = (i + 0.5) * pitch;
    box(x, 1.389, 0, pitch - 0.04, 1.042, 0.02, 0xc0d6df, 0, "glass");
    box(x, 0.49, 0, pitch - 0.073, 0.608, 0.067, trim);
    for (let k = -2; k <= 2; k++)
      small.box(x + (k * pitch) / 6, 0.49, -0.037, 0.033, 0.58, 0.013, white);
  }
}
function chair({ box, w }, small) {
  box(0, 0.41, 0, w - 0.027, 0.062, w - 0.044, white);
  box(0, 0.626, 0.135, w - 0.058, 0.367, 0.037, white);
  box(0, 0.221, 0, 0.048, 0.347, 0.053, steel);
  for (let i = 0; i < 5; i++) {
    const a = i * ((Math.PI * 2) / 5);
    box(
      0.068 * Math.sin(a),
      0.067,
      0.068 * Math.cos(a),
      0.021,
      0.025,
      0.146,
      trim,
      a,
    );
    small.box(
      0.134 * Math.sin(a),
      0.029,
      0.134 * Math.cos(a),
      0.033,
      0.05,
      0.034,
      dark,
      a,
    );
  }
  for (const s of [-1, 1]) {
    box(0.139 * s, 0.523, 0.015, 0.022, 0.021, 0.229, white);
    box(0.139 * s, 0.47, 0.091, 0.022, 0.104, 0.021, white);
  }
}
function desk({ w, d, box }, small, monitor) {
  box(0, 0.708, 0, w, 0.054, d, white);
  for (const side of [-1, 1]) {
    const z = side * d * 0.389;
    box(0, 0.346, z, 0.092, 0.673, 0.057, trim);
    box(0, 0.041, z, w - 0.027, 0.049, 0.093, steel);
  }
  if (monitor) {
    box(0, 0.746, 0.164, 0.195, 0.022, 0.123, dark);
    box(0, 0.868, 0.164, 0.038, 0.227, 0.039, iron);
    box(0, 0.978, 0.162, 0.443, 0.261, 0.033, dark, -0.251);
    box(0.006, 0.98, 0.143, 0.413, 0.225, 0.011, 0x59748b, -0.251);
    box(0.01, 0.749, -0.041, 0.319, 0.025, 0.113, ink, -0.22);
    for (let i = -1; i <= 1; i++)
      small.box(
        0.004 - 0.006 * i,
        0.764,
        -0.041 + 0.029 * i,
        0.286,
        0.009,
        0.021,
        steel,
        -0.22,
      );
  } else {
    box(0.042, 0.739, 0.26, 0.238, 0.009, 0.172, 0xe4e9f1, 0.16);
    small.box(0.036, 0.747, 0.232, 0.119, 0.008, 0.012, ink, 0.38);
  }
}
function glass(f, small) {
  const { w, d, box } = f;
  cupboard(f, 0.729, 2, white, true);
  box(0, 1.212, -d * 0.5 + 0.013, w, 1.092, 0.024, trim);
  for (const x of [-1, 0, 1])
    box((x * (w - 0.027)) / 2, 1.226, 0, 0.026, 1.048, d, white);
  for (let i = 0; i <= 3; i++) {
    const y = 0.747 + i * 0.334;
    box(0, y, 0, w, 0.024, d, white);
    if (i === 3) continue;
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * w * 0.221;
      const h = 0.116 + 0.034 * ((i + j) % 3);
      small.box(
        x,
        y + 0.012 + h / 2,
        0.017,
        0.089,
        h,
        0.099,
        i === 0 ? 0xacc6ce : white,
      );
      small.box(x, y + 0.03 + h, 0.017, 0.086, 0.03, 0.096, j % 2 ? red : blue);
    }
  }
  box(0, 1.233, d * 0.5 - 0.018, w - 0.016, 1.003, 0.018, 0xa0bac9, 0, "glass");
}
function hood(f, small, north) {
  const { w, d, box } = f;
  cupboard(f, 0.719, 4, white);
  box(0, 0.743, 0, w, 0.048, d, pale);
  box(0, 1.254, 0.019 - d * 0.5, w, 0.975, 0.037, 0xe0d5c0);
  for (const x of [-1, 1])
    box((x * (w - 0.049)) / 2, 1.264, 0, 0.048, 1.005, d, white);
  box(0, 1.719, 0, w, 0.112, d, white);
  if (north) {
    for (let i = -2; i <= 2; i++)
      box(
        i * (w - 0.058) * 0.25,
        1.434,
        d * 0.5 - 0.041,
        0.027,
        0.529,
        0.047,
        trim,
      );
    box(0, 1.435, d * 0.5 - 0.052, w - 0.038, 0.525, 0.019, frost, 0, "glass");
    box(0, 1.167, d * 0.5 - 0.044, w - 0.036, 0.028, 0.05, white);
    box(0, 0.768, -0.042, 0.255, 0.016, 0.143, steel);
    box(0, 0.826, -0.157, 0.015, 0.129, 0.014, iron);
    box(0, 0.895, -0.112, 0.015, 0.016, 0.107, iron);
  } else {
    box(0, 1.51, 0, w - 0.055, 0.345, d - 0.008, white);
    box(0, 1.22, d * 0.5 - 0.042, w - 0.051, 0.274, 0.021, frost, 0, "glass");
    box(0, 1.081, d * 0.5 - 0.04, w - 0.025, 0.024, 0.051, trim);
    for (const x of [-0.386, -0.112]) {
      box(x, 0.909, -0.033, 0.206, 0.283, 0.199, white);
      box(x, 0.864, 0.071, 0.194, 0.101, 0.023, iron);
      box(x, 1.054, -0.032, 0.137, 0.012, 0.124, steel);
    }
  }
  for (const x of [0.164, 0.283, 0.395, 0.472])
    small.box(x, 0.809, -0.022, 0.066, 0.094, 0.069, white);
  box(0, 1.656, 0, w - 0.117, 0.017, 0.043, white, 0, "light");
}
// Twin recessed basins, a curved tap over each bowl, drying tree at the side.
function basins(f, small, north) {
  const { w, d, box, beam } = f;
  cupboard(f, 0.714, north ? 2 : 4, trim);
  box(0, 0.735, 0, w, 0.042, d, pale);
  for (const s of [-1, 1]) {
    const x = s * w * 0.234,
      a = w * 0.419;
    box(x, 0.755, 0, a, 0.018, d * 0.733, white);
    box(x, 0.767, 0, a - 0.04, 0.011, d * 0.733 - 0.044, 0x829394);
    beam([x, 0.756, -d * 0.4], [x, 0.905, -d * 0.4], 0.014, iron);
    beam([x, 0.905, -d * 0.4], [x, 0.944, -d * 0.28], 0.014, iron);
    beam([x, 0.944, -d * 0.28], [x, 0.909, -d * 0.153], 0.014, iron);
    small.box(x + 0.039, 0.853, -d * 0.4, 0.043, 0.018, 0.036, blue);
  }
  const px = north ? -0.296 : 0.493;
  box(px, 1.014, -0.179, 0.029, 0.508, 0.033, white);
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      const y = 0.876 + 0.112 * i;
      beam([px, y, -0.177], [px + 0.098 * s, y + 0.145, -0.169], 0.017, white);
    }
}
function bevel({ box, w, d }) {
  const a = w / 2,
    b = d / 2;
  for (const [y, h, colour] of [
    [0.361, 0.696, trim],
    [0.712, 0.016, iron],
    [0.741, 0.044, pale],
  ]) {
    const q = y < 0.7 ? 0.027 : 0;
    box(0, y, 0, w - 2 * cut, h, d - 2 * q, colour);
    box(0, y + 0.001, cut / 2, w - 2 * q, h, d - cut - 2 * q, colour);
    for (const s of [-1, 1]) {
      const r = cut - q;
      box(
        s * (a - cut),
        y + 0.002,
        -b + cut,
        r * Math.SQRT2,
        h,
        r * Math.SQRT2,
        colour,
        Math.PI / 4,
      );
    }
  }
  for (const s of [-1, 1]) {
    box(
      s * (a - cut * 0.5 - 0.013),
      0.61,
      -b + cut * 0.5 + 0.013,
      0.142,
      0.019,
      0.02,
      steel,
      (-s * Math.PI) / 4,
    );
  }
  box(0.016, 0.77, 0.002, 0.553, 0.012, 0.329, white, 0.027);
  for (let i = -1; i <= 1; i++)
    box(0.123 * i, 0.823, 0.051, 0.07, 0.092, 0.073, i ? white : steel);
}
function island(f, small, north) {
  const { w, d, box, round, beam } = f;
  const a = w / 2,
    b = d / 2;
  for (const s of [-1, 1]) {
    const z = s * (b - 0.231);
    box(0, 0.068, z, w - 0.122, 0.102, 0.382, iron);
    box(0, 0.398, z, w - 0.073, 0.613, 0.408, trim);
    for (const side of [-1, 1]) {
      const tall = s < 0;
      const x = side * (a - 0.029);
      const rows = tall ? 1 : 4;
      for (let i = 0; i < rows; i++) {
        const y = 0.097 + ((i + 0.5) * 0.599) / rows;
        box(x, y, z, 0.022, 0.599 / rows - 0.009, 0.401, white);
        small.box(
          x + side * 0.017,
          y + 0.254 / rows,
          z,
          0.019,
          0.016,
          0.147,
          steel,
        );
      }
    }
    box(0, 1.103, 0.855 * z, 0.047, 0.742, 0.047, steel);
  }
  box(0, 0.693, 0, 0.142, 0.095, d - 0.203, trim);
  box(0, 0.729, 0, w, 0.032, d, iron);
  box(0, 0.757, 0, w, 0.038, d, pale);
  box(0, 1.457, 0, 0.362, 0.063, d, trim);
  box(0, 1.49, 0, 0.37, 0.017, d, iron);
  for (const s of [-1, 1]) {
    box(0.079 * s, 1.418, 0, 0.125, 0.032, d - 0.062, white, 0, "light");
    for (let i = -2; i <= 2; i++) {
      small.box(0.155 * s, 1.401, i * 0.347, 0.043, 0.082, 0.134, white);
      small.box(0.181 * s, 1.401, i * 0.347, 0.016, 0.045, 0.045, iron);
    }
  }
  // Window end, post and measuring heads. Only the small objects
  // disappear when a distant classroom gets a higher drawing priority.
  box(0.344, 0.939, b - 0.183, 0.273, 0.329, 0.279, north ? dark : trim);
  box(0.344, 0.971, b - 0.329, 0.152, 0.062, 0.015, ink);
  if (north) {
    box(0.363, 0.824, -0.31, 0.172, 0.095, 0.193, ink);
    beam([0.314, 0.841, -0.285], [0.312, 1.129, -0.353], 0.039, dark);
    box(0.346, 1.113, -0.359, 0.179, 0.134, 0.034, dark);
    box(0.346, 1.118, -0.382, 0.149, 0.106, 0.019, 0x263953);
    box(-0.236, 1.04, -0.541, 0.174, 0.519, 0.102, blue);
    box(-0.314, 1.258, -0.535, 0.315, 0.117, 0.141, blue);
    box(-0.445, 1.059, -0.54, 0.022, 0.307, 0.022, iron);
    for (let i = 0; i < 4; i++)
      round(-0.319, 0.794, 0.082 + i * 0.219, 0.093, 0.027, blue);
    box(0.33, 0.783, -0.765, 0.343, 0.012, 0.36, white);
    for (const z of [-0.84, -0.684])
      for (const x of [0.25, 0.41]) round(x, 0.805, z, 0.057, 0.032, 0x847864);
  } else {
    for (const s of [-1, 1]) {
      box(0.35 * s, 0.854, s * 0.624, 0.283, 0.147, 0.229, trim);
      box(0.35 * s, 0.899, s * 0.624 - 0.118, 0.177, 0.034, 0.01, blue);
      round(0.35 * s, 0.945, s * 0.624, 0.098, 0.039, steel);
    }
    box(-0.351, 0.811, -0.248, 0.229, 0.068, 0.333, blue);
    box(-0.351, 0.866, -0.248, 0.227, 0.043, 0.272, white);
    round(-0.341, 1.092, -0.251, 0.087, 0.388, frost, "glass");
    box(-0.181, 1.21, -0.218, 0.026, 0.813, 0.035, iron);
    box(-0.264, 1.577, -0.218, 0.186, 0.035, 0.038, steel);
    for (let j = 0; j < 3; j++) {
      box(0.28, 1.16, j * 0.316 - 0.336, 0.02, 0.753, 0.019, steel);
      box(0.28, 1.28, j * 0.316 - 0.336, 0.126, 0.024, 0.021, dark);
    }
  }
  for (let i = -2; i <= 2; i++) {
    const h = 0.12 + ((i + 3) % 3) * 0.044;
    small.box(
      -0.023,
      1.505 + h * 0.5,
      i * 0.33,
      0.094,
      h,
      0.095,
      i === 0 ? 0xb6ccd1 : white,
    );
    small.box(
      -0.023,
      1.521 + h,
      i * 0.33,
      0.074,
      0.026,
      0.073,
      i > 0 ? blue : dark,
    );
  }
}
function wheel(f, small, yellow) {
  const { box, dot, round, w, d } = f;
  cupboard(f, 0.714, 2, trim);
  box(0, 0.74, 0, w, 0.043, d, pale);
  const tone = yellow ? 0xde9d1c : red;
  box(0.089, 0.803, 0, 0.456, 0.092, d * 0.715, iron);
  dot(0.115, 1.064, -0.096, 0.211, dark, 0, 0.036);
  dot(0.115, 1.064, -0.074, 0.183, tone, 0, 0.024);
  box(0.066, 1.015, 0.028, 0.319, 0.344, 0.143, yellow ? trim : iron);
  dot(0.114, 1.053, 0.111, 0.063, steel, 0, 0.04);
  if (!yellow) {
    dot(-0.234, 0.926, 0.011, 0.094, blue, 0, 0.232);
    for (let j = 0; j < 5; j++)
      small.box(
        -0.234,
        0.974,
        -0.065 + j * 0.032,
        0.16,
        0.069,
        0.011,
        0x163862,
      );
  } else {
    box(0.212, 1.192, 0.042, 0.171, 0.159, 0.124, steel);
    box(0.212, 1.253, 0.043, 0.184, 0.054, 0.14, red);
  }
  box(-0.347, 0.884, -0.078, 0.155, 0.235, 0.198, white);
  small.box(-0.347, 0.91, 0.023, 0.082, 0.044, 0.018, dark);
}
function vents(kit, r, north) {
  const { beam, box, round } = localFrame(kit, ...r.origin, r.angle);
  const xs = north ? [1.996, 2.7] : [2.182];
  for (const x of xs) {
    round(x, 1.87, 0.275, 0.059, 0.191, steel);
    box(x, 1.924, 0.275, 0.131, 0.018, 0.13, iron);
  }
  const route = north
    ? [
        [0.454, 1.913, 0.283],
        [1.996, 1.956, 0.275],
        [2.7, 1.956, 0.275],
        [3.598, 1.926, 0.282],
        [3.598, 1.763, 0.282],
      ]
    : [
        [2.182, 1.957, 0.275],
        [1.527, 1.98, 0.253],
        [0.433, 1.925, 0.248],
        [0.254, 1.867, 0.503],
        [0.277, 1.74, 1.323],
        [0.307, 1.825, 2.146],
        [0.331, 1.963, 2.788],
        [0.331, 1.797, 3.051],
      ];
  for (let i = 1; i < route.length; i++)
    beam(route[i - 1], route[i], 0.105, steel);
  // Information boards near the cabinets and the window-side equipment.
  const x = north ? 0.086 : 4.157;
  box(x, 1.443, 2.801, 0.031, 0.553, 0.672, white);
  const tone = north ? 0.016 : -0.016;
  for (let i = 0; i < 6; i++)
    box(
      x + tone,
      1.263 + i * 0.069,
      2.807,
      0.01,
      0.054,
      0.57,
      [0x74bec9, 0x8db08c, 0xce8f8c, 0xf2da83][i % 4],
    );
  if (north)
    for (let i = 0; i < 3; i++) {
      const z = 1.179 + 0.949 * i;
      box(4.127, 1.594, z, 0.021, 0.658, 0.79, white);
      for (let k = 0; k < 4; k++)
        box(
          4.113,
          1.421 + k * 0.102,
          z,
          0.009,
          0.038,
          0.561,
          k ? 0xa9bbc9 : 0xb89c71,
        );
    }
}
export function tPairInterior(kit, f, tile, details) {
  const ids = [];
  for (const r of visible(f)) {
    const north = r.id === t216;
    const [x, z] = r.point([2.11, 2.1]);
    const extra = details ? details.inRoom({ x, z }) : kit;
    for (const a of r.fixtures) {
      const { type, index: i } = a;
      const turn = pairTurn(a);
      const fr = fixtureFrame(kit, a, r.point, r.angle, turn);
      const small = localFrame(
        extra,
        ...r.point([0.5 * (a.x + a.u), 0.5 * (a.z + a.v)]),
        r.angle + turn,
      );
      const { box, round, w, d } = fr;
      switch (type) {
        case "window":
          windowWall(fr, small);
          break;
        case "case":
          cupboard(fr, 1.748, 2, i ? white : trim, true);
          break;
        case "glass":
          glass(fr, small);
          break;
        case "fire":
          round(0, 0.224, 0, 0.072, 0.428, red);
          box(0, 0.479, 0, 0.114, 0.046, 0.048, iron);
          box(0, 0.513, 0, 0.134, 0.021, 0.022, red, 0.17);
          box(0, 1.388, -0.076, 0.228, 0.121, 0.043, white);
          box(0, 1.388, -0.052, 0.169, 0.069, 0.015, iron);
          break;
        case "chair":
          chair(fr, small);
          break;
        case "desk":
          desk(fr, small, !north);
          break;
        case "weigh":
          table(fr);
          box(0, 0.791, -0.055, 0.287, 0.047, 0.147, trim);
          box(0, 0.825, -0.056, 0.171, 0.025, 0.113, steel);
          break;
        case "hood":
          hood(fr, small, north);
          break;
        case "sink":
        case "wash":
          basins(fr, small, north);
          break;
        case "wheel":
          wheel(fr, small, !!i);
          break;
        case "island":
          island(fr, small, north);
          break;
        case "bevel":
          bevel(fr);
          break;
        case "stand":
          table(fr);
          round(0, 0.928, 0, 0.154, 0.318, steel);
          round(0, 1.088, 0, 0.17, 0.029, iron);
          break;
        case "canopy":
          cupboard(fr, 0.717, 4, trim);
          box(0, 0.74, 0, w, 0.039, d, pale);
          box(0, 1.654, 0, w, 0.194, d, white);
          box(0, 1.57, 0, w - 0.048, 0.061, d + 0.012, steel);
          for (let i = 0; i < 6; i++)
            round(-0.449 + 0.142 * i, 0.838, -0.061, 0.043, 0.15, white);
          break;
        case "furnace":
        case "balance":
          table(fr);
          box(0.093, 0.958, -0.034, 0.411, 0.391, 0.288, white);
          box(0.093, 1.05, 0.116, 0.369, 0.135, 0.021, iron);
          box(0.102, 0.884, 0.118, 0.199, 0.151, 0.02, steel);
          box(0, 1.661, 0, w, 0.165, d, white);
          box(0, 1.587, 0, w, 0.04, d + 0.011, trim);
          break;
        case "drums":
          cupboard(fr, 0.706, 3, trim);
          box(0, 0.734, 0, w, 0.052, d, pale);
          round(-0.219, 0.881, 0, 0.156, 0.238, blue);
          round(-0.219, 1.013, 0, 0.142, 0.037, steel);
          box(0.261, 0.89, 0, 0.307, 0.24, d - 0.05, white);
          box(0.261, 0.915, 0.219, 0.164, 0.073, 0.018, blue);
          break;
      }
    }
    vents(kit, r, north);
    reveal(kit, tPairDoors[north ? 0 : 1], 0x59423e);
    ids.push(r.id);
  }
  if (ids.length) tile?.(ids, { tint: 0xadbac8, dark: 0x909dac, repeat: 1.75 });
  return ids;
}
