import { planFrame } from "./equipment-plan.js";
import { localFrame, iron, ink, porcelain } from "./interior-furniture.js";
import { cupboard, hood, labFixturesPlan, table } from "./lab-furniture.js";
import { pirogovskayaRoom } from "../data/pirogovskaya-labs.js";

const half = Math.PI / 2,
  sides = [-1, 1];
const steel = 0x9caab4,
  slate = 0x656a6f,
  chalk = 0xe6e5df,
  edge = 0xc5cace,
  red = 0xb63b2c,
  teal = 0x498673,
  navy = 0x27528d,
  blue = 0xb4e3ef,
  black = 0x282c35,
  yellow = 0xe8b616,
  tangerine = 0xd77325;

// The long axis in the small rooms runs from the light-blue blinds
// towards the door. Rotate each layout back into its own plan rectangle.
// The floor key and rounded outline are checked before using coordinates.
export function polymerLayouts(floor) {
  if (floor.id !== "mp-1-floor1") return [];
  const results = [];
  for (const p of floor.polygons) {
    const meta = pirogovskayaRoom(p, floor);
    if (!meta || !p.points || p.label === "Б-106") continue;
    const places = [];
    let orientation = 0;
    const at = (type, x, z, w, d, a = 0, arg = 0) => {
      const c = Math.cos(orientation),
        s = Math.sin(orientation);
      const X = meta.x + x * c + z * s,
        Z = meta.z + z * c - x * s;
      a += orientation;
      const points = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => [
        X + (i * w * Math.cos(a) + j * d * Math.sin(a)) / 2,
        Z + (j * d * Math.cos(a) - i * w * Math.sin(a)) / 2,
      ]);
      places.push({ type, x: X, z: Z, w, d, a, points, arg });
    };
    const blind = (x, z, w, a = 0) => at("blinds", x, z, w, 0.087, a);
    switch (meta.label) {
      case "А-110":
        blind(0, -3.324, 2.214);
        at("counter", -0.289, -2.84, 1.779, 0.729);
        at("smallPress", -1.303, 0.989, 1.449, 0.788, half);
        at("testing", -1.311, -0.773, 1.94, 0.769, half);
        at("green", 1.321, -1.685, 2.367, 0.795, -half);
        at("barrels", 1.321, 0.901, 2.627, 0.795, -half);
        break;
      case "А-111":
        blind(0, -3.321, 2.285);
        at("computers", 0.01, -2.794, 1.977, 0.779);
        at("redLine", -1.423, -0.111, 4.41, 1.003, half);
        at("scales", 1.557, -0.628, 3.456, 0.792, -half);
        at("computers", 1.557, 2.053, 1.758, 0.792, -half);
        break;
      case "А-150":
        orientation = Math.PI;
        for (const s of sides) blind(1.626 * s, -3.264, 2.381);
        at("hood", 2.806, -1.68, 1.992, 0.921, -half);
        at("hood", 2.806, 0.412, 1.994, 0.921, -half);
        at("sink", 2.605, 2.733, 1.189, 0.872, Math.PI);
        at("cupboard", -2.954, 0.92, 2.019, 0.662, half);
        at("scales", -2.872, -1.399, 2.537, 0.829, half);
        at("smallPress", -2.112, 2.734, 1.676, 0.852, Math.PI);
        at("counter", 0, -2.724, 2.181, 0.827);
        at("island", 0.032, 0.22, 2.39, 0.865, half, 3);
        break;
      case "А-153":
        orientation = -half;
        for (let j = -1; j <= 1; j++) {
          blind(j * 3.018, -4.998, 2.062);
          blind(4.779, j * 3.169, 2.263, -half);
        }
        at("screen", -4.778, -1.345, 4.9, 0.112, half);
        at("computers", -4.155, -1.382, 2.867, 0.908, half);
        at("tower", -4.154, 0.58, 0.841, 0.75, half);
        at("tower", -4.157, -3.291, 0.826, 0.751, half);
        at("cupboard", -4.277, 2.299, 2.087, 0.667, half);
        at("computers", 0.418, 4.528, 3.816, 0.777, Math.PI);
        at("tower", 3.17, 4.522, 0.823, 0.782, Math.PI);
        for (const x of [-2.183, -0.058])
          for (const z of [-3.23, 0.068])
            at("island", x, z, 1.945, 1.435, half, 2);
        for (let j = 0; j < 4; j++)
          at("dial", 2.031, -2.884 + 1.665 * j, 0.968, 0.937, half, j);
        at("counter", 3.965, -0.469, 3.262, 0.762, -half);
        break;
      case "А-154":
        // Relative hood centres from six cameras. Leave the west approach,
        // both sides of the island and its southern turn unobstructed.
        at("island", -0.048, 1.627, 8.43, 1.847, half);
        at("mill", -0.753, 7.605, 1.822, 1.277, Math.PI, 2);
        at("mill", 2.181, 7.582, 2.017, 1.406, Math.PI, 1);
        at("rack", -4.511, 4.754, 1.603, 0.733, half);
        at("hydraulic", -3.262, 4.818, 1.474, 1.339, half, 1);
        at("cabinet", -4.545, 3.31, 0.731, 0.611, half);
        at("hydraulic", -3.321, 1.705, 1.772, 1.841, half);
        at("furnace", -3.655, -0.933, 1.302, 1.434, half);
        at("hydraulic", -3.669, -3.271, 1.748, 1.832, half);
        at("blue", -4.047, -6.313, 2.278, 1.458, half);
        at("counter", -1.77, -7.76, 1.851, 0.93);
        at("mixer", 0.166, -5.514, 1.078, 2.045);
        at("hood", 2.029, -8.512, 1.898, 1.031);
        at("cupboard", 4.235, -6.429, 2.179, 0.911, -half);
        at("mill", 3.084, 4.622, 1.923, 1.434, -half);
        at("mill", 3.41, 1.462, 1.944, 1.398, -half);
        at("counter", 3.705, -1.488, 2.516, 0.871, -half);
        for (const z of [3.69, 6.657])
          at("panes", 4.971, z, 2.295, 0.088, -half);
        break;
      case "Б-105":
        // Recognisable groups only. Neither the length of the room nor
        // any door in the tour can be safely assigned to the archive wall.
        at("line", 0.24, 1.904, 6.812, 0.856);
        at("drive", -2.371, 0.188, 2.415, 1.199);
        at("drive", 3.38, -0.137, 1.962, 1.02, Math.PI, 1);
        at("drive", 4.498, 2.026, 1.617, 0.943, -half, 2);
        at("sink", -4.48, 2.441, 1.239, 0.733, half);
        at("counter", -1.124, -2.719, 2.744, 0.652, Math.PI);
        break;
      case "Б-115":
        at("screen", 0, -3.531, 2.375, 0.109);
        for (const s of sides)
          for (let j = 0; j < 3; j++)
            at(
              "printer",
              s * 0.99,
              -2.032 + j * 1.735,
              1.529,
              0.727,
              -s * half,
              j,
            );
        break;
      default:
        continue;
    }
    results.push({ id: p.id, label: p.label, places });
  }
  return results;
}
export function polymerPlan(floor) {
  const rows = polymerLayouts(floor).flatMap((r) =>
    r.places.filter((p) => p.type !== "blinds" && p.type !== "panes"),
  );
  return rows.length ? labFixturesPlan(rows) : null;
}

const redInstruments = [
  [-1.765, 0.585, 0.324],
  [-1.037, 0.52, 0.23],
  [-0.385, 0.634, 0.348],
  [0.328, 0.486, 0.201],
  [1.046, 0.776, 0.521],
  [1.777, 0.604, 0.866],
];

function computerPositions(w) {
  const count = w > 2.5 ? 3 : 2;
  return Array.from({ length: count }, (_, j) => w * ((j + 0.5) / count - 0.5));
}

// Top views of the principal parts in the model below. Keep the two
// undivided teaching tables and the blind strips visually quiet.
function instrumentPlan(lines, { x, z, a, type, w, d, arg }) {
  const { line, rect, circle } = planFrame(lines, x, z, a);
  const pc = (u, width = 0.532) => {
    line(u - width / 2, -0.134, u + width / 2, -0.134);
    rect(u, 0.145, width * 0.792, 0.137);
  };
  switch (type) {
    case "printer":
      pc(-0.347, 0.58);
      rect(0.374, 0, 0.619, 0.576);
      rect(0.374, 0, 0.466, 0.433);
      break;
    case "computers":
      for (const u of computerPositions(w)) pc(u);
      break;
    case "scales":
      pc(-w * 0.238);
      rect(w * 0.238, 0, 0.454, 0.442);
      break;
    case "sink":
      rect(0, 0, 0.623, 0.417);
      line(0, -0.253, 0, -0.084);
      break;
    case "redLine":
      for (const [u, span] of redInstruments) rect(u, -0.007, span, 0.579);
      break;
    case "testing":
      for (const s of sides) rect(s * 0.48, 0, 0.612, 0.459);
      break;
    case "barrels":
      for (const s of sides) rect(s * 0.62, 0, 0.803, 0.473);
      break;
    case "green":
      for (const s of sides) {
        rect(s * 0.542, -0.037, 0.882, 0.58);
        rect(s * 0.542, 0.009, 0.335, 0.496);
      }
      break;
    case "smallPress":
      rect(0, 0, 0.861, 0.484);
      rect(0, -0.041, 0.31, 0.256);
      break;
    case "hood":
      for (const s of sides) rect(s * w * 0.25, 0, w * 0.5 - 0.192, d - 0.22);
      break;
    case "island":
      if (!arg) {
        rect(w * 0.372, 0, 1.941, 0.658);
        rect(1.588, 0.461, 0.842, 0.669);
        rect(1.575, -0.36, 0.742, 0.708);
        for (const s of sides) rect(1.575 + s * 0.213, -0.354, 0.24, 0.344);
      }
      break;
    case "dial":
      rect(-0.052, -0.038, 0.672, 0.492);
      line(-0.453, 0.251, 0.151, 0.251);
      break;
    case "tower":
      rect(0, -0.035, 0.689, 0.304);
      break;
    case "mill":
      for (const v of [-0.205, 0.203]) rect(0, v, w * 0.58, 0.376);
      for (const s of sides) rect(s * w * 0.369, 0, w * 0.201, d * 0.803);
      if (arg === 1) rect(0, 0, 1.016, 0.546);
      else rect(0, d * 0.273, 0.458, d * 0.398);
      break;
    case "hydraulic":
      if (arg) {
        rect(0, 0, 0.898, 0.788);
        rect(0, 0, 0.628, 0.465);
      } else {
        rect(0, -0.098, w * 0.602, d * 0.502);
        rect(0, d * 0.299, w * 0.275, d * 0.236);
        line(w * 0.381 - 0.14, 0.358, w * 0.381 + 0.14, 0.358);
      }
      break;
    case "mixer":
      rect(0, 0.221, 0.518, 1.265);
      circle(0, 0.172, 0.158);
      break;
    case "blue":
    case "furnace":
      rect(0, 0, w * 0.759, d * 0.86);
      break;
    case "line":
      rect(0, 0, w * 0.908, d * 0.473);
      for (let j = 0; j < 12; j++) {
        const u = (j - 5.5) * 0.484;
        line(u, -0.3065 * d, u, 0.3065 * d);
      }
      break;
    case "drive":
      rect(0, 0, w * 0.69, 0.414);
      if (arg !== 1) circle(w * 0.345, 0, 0.128);
      break;
  }
}

export function polymerDetail(floor) {
  const lines = [];
  for (const r of polymerLayouts(floor))
    for (const item of r.places) instrumentPlan(lines, item);
  return lines;
}

function computer(f, x, y = 0.766, z = 0, width = 0.532) {
  const { box } = f;
  box(x, y + 0.13, z - 0.116, 0.044, 0.263, 0.052, iron);
  box(x, y + 0.318, z - 0.134, width, 0.343, 0.066, black);
  box(x, y + 0.318, z - 0.093, width - 0.048, 0.297, 0.018, 0x243b66);
  box(x, y + 0.021, z + 0.145, width * 0.792, 0.035, 0.137, ink);
}
function monitorSeat(f, x, z, side) {
  f.box(x, 0.436, z, 0.365, 0.061, 0.335, slate);
  f.box(x, 0.223, z, 0.078, 0.426, 0.074, iron);
  f.box(x, 0.658, z + side * 0.154, 0.372, 0.393, 0.04, 0x74828a);
}

function instrument(f, x, w, h, body = chalk) {
  const { box } = f;
  box(x, 0.807, 0, w, 0.082, 0.576, red);
  box(x, 0.916, 0.053, w - 0.058, 0.151, 0.444, body);
  box(x, 1.02 + h / 2, -0.198, w - 0.069, h, 0.097, slate);
  for (const s of sides)
    box(
      x + s * (w * 0.5 - 0.041),
      0.987 + h / 2,
      0.132,
      0.029,
      h,
      0.032,
      steel,
    );
  box(x, 1.017 + h, -0.007, w, h * 0.301, 0.58, body);
  box(x, 1.035 + h * 1.153, -0.007, w, 0.035, 0.579, red);
  box(x, 1.019 + h, 0.291, w * 0.486, 0.067, 0.028, red);
  box(x, 0.998, 0, w * 0.559, 0.038, 0.314, iron);
}
function consoleBench(f) {
  const { type, w, d, box } = f;
  if (type === "computers" || type === "testing") table(f);
  else {
    cupboard(f, 0.704, Math.max(2, Math.round(w / 0.507)), chalk);
    box(0, 0.736, 0, w, 0.062, d, edge);
  }
  switch (type) {
    case "sink":
      box(0, 0.77, 0, 0.623, 0.014, 0.417, iron);
      box(0, 0.897, -0.253, 0.043, 0.249, 0.043, steel);
      box(0, 1.021, -0.177, 0.043, 0.038, 0.185, steel);
      break;
    case "computers": {
      for (const u of computerPositions(w)) computer(f, u);
      break;
    }
    case "testing":
      for (const s of sides) {
        const x = s * 0.48;
        box(x, 0.971, 0, 0.612, 0.404, 0.459, slate);
        box(x, 0.965, 0.223, 0.48, 0.312, 0.032, iron);
        box(x, 1.356, -0.078, 0.031, 0.376, 0.036, steel);
        box(x, 1.541, -0.078, 0.17, 0.029, 0.147, ink);
      }
      break;
    case "smallPress":
      box(0, 0.977, 0, 0.861, 0.407, 0.484, teal);
      box(0, 1.273, -0.041, 0.31, 0.359, 0.256, teal);
      box(0, 1.31, 0.102, 0.194, 0.214, 0.044, navy);
      for (const s of sides) {
        box(s * 0.461, 1.23, 0, 0.081, 0.423, 0.204, teal);
        box(s * 0.461, 1.444, 0, 0.176, 0.044, 0.165, iron);
      }
      break;
    case "barrels":
      for (const s of sides) {
        const x = s * 0.62;
        box(x, 0.985, 0, 0.973, 0.435, 0.514, red);
        for (const k of sides)
          box(x + k * 0.444, 0.994, 0, 0.124, 0.411, 0.569, chalk);
        box(x, 1.027, 0.272, 0.741, 0.252, 0.051, 0x71443a);
        box(x, 1.225, 0, 0.803, 0.055, 0.473, steel);
      }
      break;
    case "green":
      for (const s of sides) {
        const x = s * 0.542;
        box(x, 0.821, -0.037, 0.882, 0.103, 0.58, teal);
        box(x, 1.286, -0.111, 0.215, 0.928, 0.283, 0x628061);
        box(x, 1.686, 0.009, 0.335, 0.16, 0.496, teal);
        box(x, 0.996, 0.087, 0.338, 0.22, 0.262, iron);
        box(x, 1.418, 0.185, 0.058, 0.504, 0.058, steel);
        box(x, 1.197, 0.18, 0.224, 0.048, 0.207, iron);
        box(x, 1.797, 0.022, 0.331, 0.033, 0.115, black);
        box(x + 0.302, 0.972, -0.065, 0.211, 0.216, 0.369, navy);
      }
      break;
    case "redLine":
      for (const [x, w, h] of redInstruments) instrument(f, x, w, h);
      break;
    case "scales":
      computer(f, -w * 0.238);
      box(w * 0.238, 0.833, 0, 0.454, 0.13, 0.442, red);
      box(w * 0.238, 0.938, -0.06, 0.322, 0.088, 0.249, steel);
      box(w * 0.238, 1.006, 0.156, 0.286, 0.141, 0.04, chalk);
      box(w * 0.238, 1.031, 0.178, 0.203, 0.053, 0.019, ink);
      break;
  }
}
// itht-205 and 208. Two small devices share the tiled island near
// the tall cabinet. Keep the two long sides and far turn clear.
function islandTools(f) {
  const { box, w, d } = f;
  const front = 1.588;
  box(front, 1.083, 0.461, 0.829, 0.376, 0.662, 0xe1d7b6);
  box(front, 1.274, 0.461, 0.842, 0.036, 0.669, 0xd4c59f);
  for (const end of sides) {
    for (let j = 0; j < 3; j++)
      f.round(front + end * 0.317, 1.303, 0.27 + j * 0.186, 0.038, 0.032, iron);
    box(front + end * 0.198, 1.074, 0.801, 0.03, 0.119, 0.022, steel);
  }
  box(front, 1.087, 0.809, 0.193, 0.036, 0.038, slate);
  const u = 1.575;
  box(u, 0.919, -0.36, 0.742, 0.053, 0.708, 0xc3aa82);
  for (const side of sides) {
    const x = u + side * 0.213;
    box(x, 1.083, -0.354, 0.24, 0.296, 0.344, 0x537361);
    f.round(x, 1.378, -0.354, 0.026, 0.34, steel);
    box(x, 1.498, -0.343, 0.167, 0.063, 0.243, 0x649078);
    box(x, 1.271, -0.347, 0.106, 0.031, 0.203, iron);
  }
  for (let j = 0; j < 12; j++) {
    const x = w * ((j + 0.5) / 12 - 0.5);
    for (const s of sides) {
      box(x, 0.449, s * (d / 2 - 0.024), w / 12 - 0.013, 0.72, 0.018, chalk);
      for (const y of [0.272, 0.449, 0.626]) {
        box(x, y, s * (d / 2 - 0.013), w / 12 - 0.021, 0.009, 0.008, 0xaba9a4);
        box(x, y - 0.044, s * (d / 2 - 0.009), 0.182, 0.017, 0.016, steel);
      }
    }
  }
}

function island(f) {
  const { box, w, d, arg } = f;
  if (arg) {
    table(f);
    box(0, 0.768, 0, w, 0.037, d, arg === 2 ? 0xd4b89c : chalk);
    for (const s of sides)
      for (let i = 0; i < arg; i++)
        monitorSeat(f, w * ((i + 0.5) / arg - 0.5), s * (d / 2 + 0.189), s);
  } else {
    cupboard(f, 0.816, 12, porcelain);
    islandTools(f);
    box(0, 0.851, 0, w, 0.069, d, 0xf6edd0);
    for (let j = 1; j < 12; j++)
      box(w * (j / 12 - 0.5), 0.889, 0, 0.014, 0.008, d, 0xccbea1);
    for (const s of sides) box(0, 0.889, s * 0.324, w, 0.008, 0.015, 0xccbea1);
    box(w * 0.372, 1.52, 0, 1.941, 1.265, 0.658, edge);
    for (let j = 0; j < 4; j++)
      box(
        w * 0.372 + (j - 1.5) * 0.479,
        1.52,
        0.343,
        0.461,
        1.182,
        0.035,
        chalk,
      );
  }
}

// Round dials face the aisle. Recessed windows and their blinds are
// finishes only. Their openings cannot be located from the old scheme.
function testingMachine(f) {
  const { box, dot, w, d, type, arg } = f;
  box(0, 0.112, 0, w, 0.217, d, slate);
  if (type === "tower") {
    for (const s of sides) {
      box(s * 0.289, 1.127, -0.093, 0.071, 1.85, 0.244, steel);
      box(s * 0.289, 1.127, 0.027, 0.039, 1.84, 0.045, iron);
    }
    for (const y of [0.36, 1.42, 2.025])
      box(0, y, -0.035, 0.689, 0.143, 0.304, navy);
    for (const y of [0.576, 1.158]) box(0, y, 0.048, 0.103, 0.308, 0.113, iron);
    box(0, 0.937, 0.041, 0.018, 0.434, 0.026, black);
    return;
  }
  const body = arg === 3 ? 0x4c805d : 0x507f72;
  box(0, 0.333, 0, w * 0.835, 0.236, d * 0.78, body);
  box(0.145, 1.229, -0.15, 0.269, 1.692, 0.269, body);
  box(-0.052, 1.745, -0.038, 0.672, 0.483, 0.492, body);
  box(-0.169, 1.242, 0.168, 0.469, 0.443, 0.078, 0x32594f);
  box(-0.168, 1.223, 0.235, 0.391, 0.324, 0.059, 0xe7ded1);
  dot(-0.151, 1.748, 0.251, 0.302, iron, 0, 0.097);
  dot(-0.151, 1.748, 0.309, 0.268, 0xefe9d5, 0, 0.032);
  for (let j = 0; j < 8; j++) {
    const a = (2 * Math.PI * j) / 8;
    box(
      -0.151 + 0.222 * Math.sin(a),
      1.748 + 0.222 * Math.cos(a),
      0.33,
      0.019,
      0.046,
      0.017,
      iron,
      0,
      "stone",
      -a,
    );
  }
  f.beam([-0.151, 1.748, 0.351], [-0.019, 1.888, 0.351], 0.022, black);
  box(-0.184, 0.703, 0.136, 0.085, 0.562, 0.115, steel);
  box(0.217, 0.801, 0.179, 0.119, 0.468, 0.164, body);
  box(-0.191, 0.481, 0.106, 0.363, 0.067, 0.28, iron);
}
function canopy(f, y, width, depth) {
  const { box } = f;
  box(0, y, 0, width, 0.064, depth, iron);
  f.taper(0, y + 0.213, 0, width, 0.372, depth, steel);
  const top = 2.894;
  f.round(0, (y + 0.394 + top) * 0.5, 0, 0.083, top - y - 0.394, steel);
  f.round(0, y + 0.438, 0, 0.104, 0.051, slate);
  f.round(0, top - 0.106, 0, 0.101, 0.031, slate);
}
function supply(kit, p, layout) {
  const [x, z] = p.center;
  for (const a of [-3.519, 3.396]) {
    kit.box(x + a, 2.894, z - 0.25, 0.139, 0.144, 16.494, steel);
    for (const y of [-7, -2.62, 1.94, 6.53])
      kit.box(x + a, 2.894, z + y, 0.162, 0.169, 0.054, slate);
  }
  kit.box(x - 0.0615, 2.894, z - 7.706, 6.915, 0.136, 0.14, steel);
  for (const f of layout.places) {
    if (!["mill", "hydraulic", "mixer", "furnace", "blue"].includes(f.type))
      continue;
    const target = x + (f.x < x ? -3.519 : 3.396);
    kit.beam([target, 2.894, f.z], [f.x, 2.894, f.z], 0.126, steel);
  }
}
// itht-204 and 209. The grey unit near the shelf has a frame up to
// its hood. Only the blue rollers beside it carry the red perimeter rail.
function rollers(f) {
  const { box, w, d, arg } = f;
  const coloured = arg === 1,
    framed = arg === 2;
  const body = coloured ? 0x3569a2 : 0x858d94;
  box(0, 0.428, 0, w * 0.942, 0.497, d * 0.858, coloured ? 0x76807e : steel);
  for (const s of sides) {
    box(s * w * 0.364, 0.806, 0, w * 0.163, 0.871, d * 0.773, body);
    box(
      s * w * 0.369,
      1.238,
      0,
      w * 0.201,
      0.108,
      d * 0.803,
      coloured ? body : steel,
    );
    f.dot(s * w * 0.36, 0.958, d * 0.39, 0.099, steel);
    f.dot(s * w * 0.36, 0.958, d * 0.408, 0.056, slate);
  }
  for (const z of [-0.205, 0.203])
    f.roller(0, 0.962, z, 0.188, w * 0.58, 0xb7c0c5);
  if (coloured) {
    box(0, 0.32, d * 0.438, 0.706, 0.148, 0.058, 0xb84127);
    for (const s of sides) {
      const u = s * w * 0.368;
      box(u, 1.221, d * 0.419, 0.382, 0.124, 0.092, 0xccc8ae);
      for (let j = -2; j <= 2; j++)
        f.dot(
          u + j * 0.069,
          1.221,
          d * 0.457,
          0.022,
          s === 1 ? (j === 0 ? tangerine : black) : steel,
        );
      for (const side of sides)
        box(s * 0.502, 1.389, side * 0.273, 0.028, 0.276, 0.028, slate);
      box(0, 1.52, s * 0.273, 1.048, 0.032, 0.033, red);
      box(s * 0.508, 1.52, 0, 0.031, 0.032, 0.573, body);
    }
  } else {
    const top = framed ? 1.794 : 1.415;
    for (const s of sides) {
      for (const side of sides)
        box(
          s * w * 0.299,
          (1.19 + top) / 2,
          side * d * 0.276,
          0.026,
          top - 1.19,
          0.026,
          slate,
        );
      box(0, top, s * d * 0.276, w * 0.627, 0.024, 0.026, slate);
      box(s * 0.234, 0.724, d * 0.273, 0.026, 0.091, d * 0.4, iron);
    }
    box(0, 0.688, d * 0.273, 0.458, 0.035, d * 0.398, slate);
  }
  canopy(f, 1.826, w * 0.695, d * 0.74);
}

// The first machine has a transparent enclosure (204). The other two
// have exposed tables and separate dials on posts, visible in 205/206.
function press(f) {
  const { w, d, box, arg, dot } = f;
  if (arg) {
    box(0, 0.502, 0, w * 0.665, 0.709, d * 0.654, 0x8894a8);
    dot(0, 0.512, d * 0.33, 0.126, steel);
    box(0, 1.041, -0.096, 0.544, 0.401, 0.358, slate);
    box(0, 1.24, 0, 0.628, 0.045, 0.465, iron);
    for (const s of sides) {
      box(s * 0.449, 1.318, 0, 0.021, 0.904, 0.788, 0xd4e5e3, 0, "glass");
      for (const end of sides)
        box(s * 0.449, 1.318, end * 0.394, 0.025, 0.932, 0.025, steel);
    }
    box(0, 1.318, 0.393, 0.889, 0.903, 0.026, 0xd4e5e3, 0, "glass");
  } else {
    box(0, 0.477, -0.118, w * 0.711, 0.571, d * 0.674, slate);
    for (const s of sides) {
      box(s * w * 0.241, 1.037, -0.085, 0.134, 1.47, d * 0.392, steel);
      box(s * w * 0.371, 0.827, d * 0.277, 0.065, 0.079, d * 0.348, steel);
    }
    for (const y of [0.801, 1.427, 1.655])
      box(0, y, -0.098, w * 0.602, 0.135, d * 0.502, 0x858d94);
    for (let j = 0; j < 5; j++)
      f.roller(0, 0.812, d * (0.175 + j * 0.062), 0.041, w * 0.713, steel);
    box(0, 0.88, d * 0.299, w * 0.275, 0.048, d * 0.236, slate);
    const x = w * 0.381;
    box(x, 1.155, 0.31, 0.042, 0.72, 0.045, iron);
    dot(x, 1.481, 0.358, 0.14, iron, 0, 0.106);
    dot(x, 1.481, 0.416, 0.119, porcelain, 0, 0.013);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.589;
      box(
        x + 0.094 * Math.sin(a),
        1.481 + 0.094 * Math.cos(a),
        0.425,
        0.009,
        0.022,
        0.007,
        ink,
        0,
        "stone",
        -a,
      );
    }
    box(x - 0.032, 1.469, 0.429, 0.114, 0.012, 0.008, ink, 0, "stone", 0.344);
  }
  canopy(f, 1.791, w * 0.612, d * 0.634);
}

function rubber(f) {
  const { type, w, d, box, round } = f;
  const body = type === "blue" ? 0x3569a2 : 0x858d94;
  box(0, 0.097, 0, w * 0.983, 0.188, d, iron);
  if (type === "mill") rollers(f);
  else if (type === "hydraulic") press(f);
  else if (type === "mixer") {
    box(0, 0.703, -0.317, 0.72, 1.03, 1.127, slate);
    box(0, 1.053, 0.221, 0.518, 0.406, 1.265, steel);
    round(0, 1.466, 0.172, 0.158, 0.57, steel);
    for (let j = 0; j < 5; j++)
      box(0, 1.181, 0.364 + j * 0.117, 0.642, 0.528, 0.052, iron);
    canopy(f, 1.974, 0.968, 1.061);
  } else {
    box(0, 0.991, -0.032, w * 0.947, 1.661, d * 0.891, body);
    // Two different fronts on the room's solid wall (205–207).
    if (type === "blue") {
      box(0, 0.951, d * 0.428, 2.053, 1.563, 0.062, steel);
      for (const s of sides)
        box(s * 0.513, 0.451, d * 0.462, 0.961, 0.494, 0.042, navy);
      box(-0.483, 1.225, d * 0.457, 1.023, 0.94, 0.048, navy);
      box(-0.483, 1.185, d * 0.478, 0.709, 0.582, 0.027, 0x1d3b5f);
      box(-0.483, 1.194, d * 0.49, 0.694, 0.042, 0.016, slate);
      box(0.453, 1.477, d * 0.46, 0.462, 0.226, 0.034, ink);
      box(0.453, 1.477, d * 0.473, 0.389, 0.166, 0.013, slate);
      for (let j = 0; j < 5; j++)
        f.dot(
          0.232 + j * 0.111,
          1.143,
          d * 0.465,
          0.032,
          j === 1 ? red : black,
        );
      for (let j = 0; j < 7; j++)
        box(0.51, 0.286 + j * 0.058, d * 0.48, 0.761, 0.019, 0.011, 0x1d3b5f);
    } else {
      box(-0.121, 1.141, d * 0.427, 0.829, 0.563, 0.082, iron);
      box(-0.121, 1.149, d * 0.46, 0.742, 0.461, 0.031, black);
      box(-0.121, 1.149, d * 0.481, 0.742, 0.047, 0.031, steel);
      box(-0.106, 0.831, d * 0.42, 0.93, 0.037, 0.199, steel);
      box(0.433, 1.102, d * 0.436, 0.197, 0.697, 0.082, edge);
      box(0.433, 1.209, d * 0.469, 0.098, 0.155, 0.02, ink);
      f.dot(0.433, 1.004, d * 0.471, 0.032, black);
      box(0.013, 0.517, d * 0.428, 0.975, 0.502, 0.055, steel);
      box(-0.327, 0.594, d * 0.457, 0.037, 0.22, 0.047, iron);
      f.dot(0.204, 0.618, d * 0.452, 0.032, red);
    }
    canopy(f, 1.883, w * 0.759, d * 0.86);
  }
}

// The foil hoses in itht-067, 068, 070 and 071 are visible over two
// heads only. Stop at ceiling level, without inferring an overhead run.
function extractionHose({ round, w, arg }) {
  const x = w * 0.345;
  round(x, 1.343, 0, 0.128, 0.069, iron);
  const count = 21;
  for (let j = 0; j < count; j++) {
    const t = j / (count - 1);
    const u = x - (arg ? 0.316 : 0.138) * t * t * (3 - 2 * t);
    const y = 1.407 + 1.444 * t;
    round(u, y, 0, 0.098, 0.081, j % 2 ? edge : steel);
    round(u, y - 0.017, 0, 0.105, 0.014, j % 3 ? steel : slate);
  }
  round(x - (arg ? 0.316 : 0.138), 2.9, 0, 0.119, 0.058, iron);
}

function driveControls({ box, dot, arg }, x) {
  if (arg) {
    // Freestanding yellow-backed panel on the short line.
    box(x, 1.753, -0.202, 0.549, 0.435, 0.116, yellow);
    box(x, 1.754, -0.047, 0.429, 0.258, 0.02, chalk);
    for (const [j, colour] of [teal, red, black, red].entries())
      dot(
        x + (j % 2 ? 0.077 : -0.077),
        1.815 - Math.floor(j / 2) * 0.094,
        -0.029,
        0.025,
        colour,
      );
    return;
  }
  // The ten dark readouts and the key bank are distinguishable in
  // itht-068. No text or simulated operating values.
  box(x, 1.753, -0.065, 0.553, 0.427, 0.047, chalk);
  for (let j = 0; j < 10; j++) {
    const u = x + (j - 4.5) * 0.046 + (j < 8 ? -0.013 : 0.013);
    box(u, 1.847, -0.035, 0.042, 0.091, 0.02, black);
    for (const h of [1.86, 1.877])
      box(u, h, -0.023, 0.032, 0.009, 0.008, 0xed3952);
  }
  box(x, 1.665, -0.035, 0.51, 0.151, 0.019, iron);
  for (let j = 0; j < 3; j++) {
    for (const u of [-0.173, -0.056])
      box(x + u, 1.664 + (j - 1) * 0.044, -0.024, 0.094, 0.028, 0.013, black);
    for (let k = 0; k < 4; k++)
      box(
        x + 0.025 + k * 0.031,
        1.665 + (j - 1) * 0.031,
        -0.023,
        0.024,
        0.024,
        0.012,
        steel,
      );
  }
  dot(x + 0.196, 1.64, -0.017, 0.043, yellow);
  dot(x + 0.196, 1.64, 0, 0.031, red, 0, 0.026);
}

function extrusion(f) {
  const { w, d, box, arg, type } = f;
  const body = arg || type === "line" ? yellow : tangerine;
  box(0, 0.07, 0, w * 0.949, 0.119, d * 0.928, iron);
  box(0, 0.461, 0, w, 0.658, d, body);
  if (type === "line") {
    box(0, 0.796, 0, w * 0.93, 0.112, d * 0.75, steel);
    box(0, 0.858, 0, w * 0.908, 0.068, d * 0.473, slate);
    for (let j = 0; j < 12; j++)
      box((j - 5.5) * 0.484, 0.924, 0, 0.043, 0.155, d * 0.613, steel);
    return;
  }
  for (const s of sides)
    box(s * w * 0.345, 1.015, 0, 0.32, 0.604, d * 0.846, body);
  f.roller(0, 1.02, 0, 0.207, w * 0.69, steel);
  for (let j = -3; j <= 3; j++)
    box(j * w * 0.08, 1.048, 0, 0.034, 0.488, 0.455, iron);
  const x = -Math.min(w * 0.34, w / 2 - 0.278);
  box(x, 1.447, -0.216, 0.056, 0.63, 0.057, iron);
  box(x, 1.753, -0.182, 0.552, 0.424, 0.134, steel);
  box(x, 1.756, -0.103, 0.478, 0.303, 0.041, ink);
  driveControls(f, x);
  if (arg !== 1) extractionHose(f);
  if (!arg) {
    // Metallic ties and cables from the head, orange motor and rails.
    for (const s of sides)
      f.roller(0, 0.859, s * d * 0.312, 0.047, w * 0.804, steel);
    f.roller(-w * 0.34, 1.175, 0.294, 0.157, 0.634, tangerine);
    f.roller(-w * 0.455, 1.175, 0.294, 0.172, 0.047, slate);
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * w * 0.08;
      box(u, 1.241, 0.105, 0.115, 0.056, 0.28, steel);
      f.beam([u, 1.249, 0.224], [u, 0.968, 0.421], 0.013, black);
      f.beam([u, 0.968, 0.421], [u - 0.092, 0.78, 0.316], 0.014, slate);
    }
  }
}
function printer(f) {
  const { box, arg } = f;
  cupboard(f, 0.678, 2, chalk);
  box(0, 0.714, 0, 1.531, 0.069, 0.732, steel);
  computer(f, -0.347, 0.75, 0, 0.58);
  box(-0.347, 0.759, -0.118, 0.196, 0.021, 0.153, black);
  for (let j = 0; j < 4; j++) {
    box(-0.387, 0.792, 0.102 + j * 0.029, 0.347, 0.01, 0.022, iron);
    box(-0.166, 0.792, 0.102 + j * 0.029, 0.074, 0.01, 0.022, iron);
  }
  const x = 0.374;
  box(x, 0.789, 0, 0.619, 0.099, 0.576, black);
  for (const a of sides)
    for (const b of sides)
      box(x + a * 0.277, 1.132, b * 0.246, 0.049, 0.686, 0.054, black);
  box(x, 1.46, 0, 0.613, 0.052, 0.567, black);
  box(x, 1.004, 0, 0.466, 0.033, 0.433, steel);
  box(x, 1.297, 0, 0.584, 0.054, 0.072, iron);
  box(x + 0.047, 1.23, 0, 0.085, 0.134, 0.108, tangerine);
  // Printer and PC share a bench (itht-065/066). A double-flanged
  // spool feeds the frame from the side facing the monitor.
  box(0.097, 1.322, 0, 0.033, 0.043, 0.475, black);
  f.roller(0.034, 1.322, 0.056, 0.02, 0.136, iron);
  f.roller(0.004, 1.322, 0.056, 0.079, 0.082, 0xeee7c6);
  for (const s of sides) {
    f.roller(0.004 + s * 0.044, 1.322, 0.056, 0.105, 0.009, black);
    box(x + s * 0.264, 1.209, 0, 0.022, 0.022, 0.505, steel);
    box(x + s * 0.222, 1.154, -0.213, 0.014, 0.598, 0.014, steel);
  }
  f.roller(-0.044, 1.322, 0.056, 0.035, 0.014, slate);
  f.beam([0.004, 1.396, 0.086], [0.105, 1.493, 0.016], 0.009, porcelain);
  f.taper(x, 1.504, 0, 0.577, 0.047, 0.521, steel);
  box(x, 1.421, 0.278, 0.252, 0.127, 0.038, black);
  box(x, 1.421, 0.298, 0.132, 0.076, 0.01, 0x3458e3);
  f.dot(x + 0.091, 1.394, 0.302, 0.019, porcelain);
  box(x - 0.149, 1.372, 0.282, 0.058, 0.012, 0.015, 0x4561c4);
  box(-0.055, 0.768, 0.14, 0.061, 0.036, 0.092, black);
  box(-0.696, 0.899, -0.041, 0.078, 0.3, 0.297, black);
  box(-0.696, 0.986, 0.11, 0.049, 0.011, 0.012, iron);
  for (let j = 0; j < 3; j++)
    box(
      x,
      1.043 + j * 0.037,
      0,
      0.152 - 0.023 * j,
      0.039,
      0.135,
      arg % 2 ? 0x5c82c2 : tangerine,
    );
}
function wallMark(f) {
  const { box, type, w } = f;
  if (type === "screen") {
    box(0, 1.714, 0, w, 1.526, 0.072, chalk);
    for (const s of sides) box(0, 1.714 + s * 0.76, 0, w, 0.054, 0.098, slate);
    return;
  }
  box(0, 0.482, 0, w, 0.748, 0.073, edge);
  if (type === "panes") {
    box(0, 1.669, 0, w, 1.586, 0.067, 0x90b4cf);
    for (const j of [-2, -1, 0, 1, 2])
      box(j * (w - 0.04) * 0.25, 1.666, 0.021, 0.038, 1.598, 0.044, chalk);
    for (const j of [-1, 0, 1])
      box(0, 1.666 + j * 0.794, 0.022, w, 0.036, 0.043, chalk);
  } else {
    box(0, 1.446, 0, w, 1.468, 0.054, blue);
    for (let j = 0; j < 13; j++)
      box(
        (w * (j - 6)) / 13,
        1.452,
        0.027,
        w / 18,
        1.474,
        0.018,
        j % 2 ? 0xb3deed : 0xa6d7e9,
      );
  }
}
function furnish(f) {
  const { box, type, w, d } = f;
  switch (type) {
    case "screen":
    case "blinds":
    case "panes":
      return wallMark(f);
    case "hood":
      return hood(f, { neutral: true });
    case "cupboard":
    case "cabinet":
      return cupboard(f, 1.845, Math.ceil(w / 0.57), chalk, true);
    case "island":
      return island(f);
    case "dial":
    case "tower":
      return testingMachine(f);
    case "blue":
    case "mill":
    case "furnace":
    case "mixer":
    case "hydraulic":
      return rubber(f);
    case "drive":
    case "line":
      return extrusion(f);
    case "printer":
      return printer(f);
    case "rack":
      for (const s of sides)
        box((s * (w - 0.045)) / 2, 1.079, 0, 0.041, 2.1, d, steel);
      for (let j = 0; j < 9; j++)
        box(0, 0.086 + j * 0.25, 0, w, 0.051, d, slate);
      return;
    default:
      return consoleBench(f);
  }
}
export function polymerInterior(kit, floor, tile) {
  const layouts = polymerLayouts(floor);
  for (const p of layouts) {
    if (p.label === "А-154")
      supply(
        kit,
        floor.polygons.find((r) => r.id === p.id),
        p,
      );
    for (const part of p.places) {
      const { x, z, w, d, a } = part;
      const frame = localFrame(kit, x, z, a);
      if (d > 0.14) frame.shade(0, 0, w, d);
      furnish({ ...part, ...frame });
    }
  }
  // The drawing keeps schematic room fills. Two characteristic tile
  // finishes use the same clipped surfaces as the rest of the campus.
  const list = (name) =>
    layouts.filter((p) => p.label === name).map((p) => p.id);
  if (list("А-154").length)
    tile(list("А-154"), { tint: 0xacaaa4, repeat: 1.55 });
  const tileRooms = layouts
    .filter((p) => p.label.startsWith("А-") && p.label !== "А-154")
    .map((p) => p.id);
  if (tileRooms.length) tile(tileRooms, { tint: 0xe9dfbd, repeat: 1.2 });
  return layouts.map((p) => p.id);
}
