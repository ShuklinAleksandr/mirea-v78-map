// Different benches, glazing and finishes for each of the five surveyed labs.
// Draw the same rectangular footprints that keep a start out of a workbench.
import { planFixture } from "./equipment-plan.js";
import { materialsRooms as rooms } from "../data/stromynka-materials.js";
import {
  localFrame,
  porcelain as paper,
  iron,
  ink,
} from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  hood,
  labLaptop,
} from "./lab-furniture.js";
const steel = 0x9ca6af,
  ash = 0xb9c0c3,
  light = 0xe6e1d7,
  wood = 0xb5804c,
  blue = 0x5c86b0,
  black = 0x282e36,
  red = 0xb1332a,
  green = 0x254839;
const active = (r, f) =>
  f?.[r.flag] &&
  f.level === r.level &&
  f.polygons.some((p) => p.id === r.id && p.sLab);
export function materialsPlan(f) {
  const selected = rooms.filter((r) => active(r, f));
  if (!selected.length) return null;
  return labFixturesPlan(
    selected.flatMap((r) =>
      r.fixtures.filter((o) => !["seat", "chair", "printer"].includes(o.type)),
    ),
  );
}

// Project the alternating instruments in bench() in its own worktop
// frame. The long microscope and process benches are not PC rows.
export function materialsDetail(floor) {
  const lines = [];
  for (const r of rooms) {
    if (!active(r, floor)) continue;
    for (const o of r.fixtures) {
      const { turn = 0, count = 1 } = o.index || {};
      const { w, d, rect, monitor, circle } = planFixture(
        lines,
        r,
        o,
        (turn * Math.PI) / 2,
      );
      const screen = (x) => monitor(x, -0.094, 0.461, 0.21, 0.371, 0.131);
      for (let j = 0; j < count; j++) {
        const x = (j + 0.5 - count / 2) * (w / count);
        switch (o.type) {
          case "operator":
            screen(-0.118);
            break;
          case "blue":
            screen(x);
            break;
          case "white":
            if (!(j % 2)) screen(x);
            break;
          case "test":
          case "desk":
            if ((o.type === "test") === (j === 1)) screen(x);
            else rect(x, 0.017, 0.217, 0.261);
            break;
          case "micros":
            if (turn === -1) rect(x, 0, 0.345, 0.204);
            else rect(x, 0.017, 0.217, 0.261);
            break;
          case "microscope":
            rect(x, -0.04, 0.358, 0.295);
            break;
          case "samples":
            circle(x, 0.026, 0.13);
            break;
          case "meter":
            if (!j) monitor(x, -0.048, 0.272, 0.077, 0.21, 0.09);
            else if (j === count - 1) screen(x);
            else rect(x, -0.014, 0.442, 0.324);
            break;
          case "process":
            rect(x, -0.066, 0.477, 0.31);
            if (!j) circle(x, 0, 0.146);
            break;
          case "vertical":
            if (!j) monitor(x, -0.077, 0.272, 0.077, 0.21, 0.09);
            if (j === 1) rect(x, -0.014, 0.442, 0.324);
            if (j === 2) circle(x, 0, 0.164);
            break;
          case "oven":
          case "machine":
            rect(0, -0.071, 0.524, 0.393);
            break;
          case "sink":
            rect(0, 0, w - 0.093, d - 0.088);
            break;
        }
      }
    }
  }
  return lines;
}
function scope({ box, beam, round }, x) {
  box(x, 0.801, 0.017, 0.217, 0.06, 0.261, light);
  box(x, 0.963, -0.073, 0.089, 0.279, 0.079, ash);
  box(x, 0.941, 0.035, 0.194, 0.027, 0.154, wire);
  box(x, 1.103, 0.012, 0.121, 0.092, 0.13, paper);
  round(x, 1.013, 0.051, 0.035, 0.104, iron);
  for (const k of [-1, 1]) {
    const v = x + k * 0.041;
    beam([v, 1.113, 0.047], [v, 1.186, 0.127], 0.036, black);
    box(v, 1.198, 0.135, 0.051, 0.045, 0.054, ink);
  }
}
const wire = 0x323837;
function monitor({ box }, x, shade = 0x48677f) {
  box(x, 0.786, -0.096, 0.195, 0.024, 0.126, wire);
  box(x, 0.941, -0.087, 0.052, 0.298, 0.05, iron);
  box(x, 1.06, -0.094, 0.461, 0.292, 0.041, black);
  box(x, 1.065, -0.071, 0.428, 0.251, 0.012, shade);
  box(x, 0.784, 0.116, 0.371, 0.023, 0.131, black);
}
function analyzer({ box }, x, i = 0) {
  box(x, 0.884, -0.014, 0.442, 0.238, 0.324, ash);
  box(x, 0.941, -0.011, 0.392, 0.163, 0.288, light);
  box(x - 0.071, 0.89, 0.152, 0.162, 0.083, 0.013, i ? ink : blue);
  for (let j = 0; j < 2; j++)
    box(
      x + 0.077 + j * 0.051,
      0.902,
      0.153,
      0.022,
      0.037,
      0.018,
      j === 0 ? green : red,
    );
}
function stack({ box, d, w }) {
  box(0, 0.881, 0, w, 1.717, d - 0.059, steel);
  for (let i = 0; i < 9; i++) {
    const y = 0.141 + i * 0.188;
    box(0, y, d / 2 - 0.022, w - 0.061, 0.171, 0.035, ash);
    box(0, y + 0.055, d / 2 - 0.004, w * 0.65, 0.015, 0.026, iron);
  }
}
function surface({ box, d, w }, timber, panel) {
  box(0, 0.737, 0, w, 0.053, d, timber ? wood : light);
  const paint = timber ? 0x996638 : steel;
  if (panel) {
    box(0, 0.568, -d / 2 + 0.065, w - 0.096, 0.276, 0.037, ash);
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 2; j++)
        box(
          w * i * 0.282,
          0.509 + j * 0.055,
          -d / 2 + 0.042,
          0.173,
          0.013,
          0.024,
          iron,
        );
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.063);
    box(x, 0.37, -0.029, 0.045, 0.704, timber ? d - 0.095 : 0.065, paint);
    if (!timber) box(x, 0.047, 0, 0.048, 0.045, d - 0.053, steel);
  }
}
function bench(f, type, count) {
  const { w, d, box, round, beam } = f;
  const timber = ["oak", "blue", "staff", "operator"].includes(type);
  surface(f, timber, type === "students");
  if (type === "oak" || type === "students" || type === "staff") return;
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5 - count / 2) * (w / count);
    if (j && (!(j % 2) || type === "blue")) {
      const a = x - (0.5 * w) / count;
      box(a, 0.727, 0, 0.008, 0.075, d, iron);
      box(
        a,
        0.368,
        0,
        0.041,
        0.694,
        timber ? d - 0.054 : 0.091,
        timber ? wood : steel,
      );
    }
    switch (type) {
      case "blue":
        monitor(f, x, j % 2 ? 0xa9bbc3 : 0x9fadb8);
        break;
      case "white":
        if (j % 2 === 0) monitor(f, x, ink);
        break;
      case "test":
        if (j === 1) monitor(f, x);
        else scope(f, x);
        break;
      case "micros":
        if (f.turn === -1) box(x, 0.813, 0, 0.345, 0.092, 0.204, 0xe6dcb9);
        else scope(f, x);
        break;
      case "microscope":
        analyzer(f, x);
        box(x, 1.176, -0.04, 0.358, 0.37, 0.295, paper);
        box(x, 1.202, 0.124, 0.21, 0.157, 0.025, blue);
        break;
      case "desk":
        if (j === 1) scope(f, x);
        else monitor(f, x);
        break;
      case "samples":
        box(x, 0.801, 0.02, 0.304, 0.062, 0.243, iron);
        for (let i = 0; i < 3; i++)
          round(
            x,
            0.888 + i * 0.074,
            0.026,
            0.13 - i * 0.022,
            0.06,
            i % 2 ? steel : wire,
          );
        break;
      case "meter":
        if (!j) labLaptop(f, x, 0.767, 0.029, black);
        else if (j === count - 1) monitor(f, x, 0x904545);
        else analyzer(f, x, 1);
        break;
      case "operator":
        box(0.354, 0.39, 0, 0.588, 0.702, 0.504, wood);
        monitor(f, -0.118);
        break;
      case "process":
        analyzer(f, x, j % 2);
        box(x, 1.14, -0.066, 0.477, 0.239, 0.31, 0xc3cacf);
        if (!j) round(x, 1.297, 0, 0.146, 0.069, wire);
        else box(x, 1.13, 0.098, 0.392, 0.126, 0.024, iron);
        break;
      case "vertical":
        if (!j) labLaptop(f, x, 0.763, 0, wire);
        if (j === 1) {
          analyzer(f, x, 1);
          box(x, 1.803, -0.155, 0.132, 1.526, 0.128, iron);
          box(x, 1.982, -0.073, 0.218, 0.193, 0.151, black);
          beam([x, 1.231, -0.028], [x, 1.855, -0.028], 0.02, wire);
        }
        if (j === 2) {
          round(x, 0.789, 0, 0.164, 0.045, wire);
          box(x, 1.029, 0, 0.052, 0.471, 0.039, iron);
          box(x, 1.203, 0, 0.267, 0.267, 0.048, black);
        }
        break;
    }
  }
}
function furnish(kit, r, o) {
  const { turn = 0, count = 1 } = o.index || {};
  const f = fixtureFrame(kit, o, r.point, r.angle, (turn * Math.PI) / 2);
  f.turn = turn;
  const { w, d, box, round } = f;
  switch (o.type) {
    case "seat":
    case "chair": {
      const c = r.label === "358" ? blue : black;
      box(0, 0.443, 0, w, 0.049, d, c);
      box(0, 0.681, d / 2 - 0.025, w, 0.337, 0.044, c);
      for (const s of [-1, 1])
        box(s * (w / 2 - 0.04), 0.233, 0, 0.031, 0.408, d - 0.038, iron);
      return;
    }
    case "grey":
      return cupboard(f, 1.864, 2, ash, true);
    case "tall":
      return cupboard(f, 1.962, 2, wood, true);
    case "vitrine":
      cupboard(f, 1.921, 2, r.label === "266а" ? wood : ash, true);
      box(0, 1.246, d / 2, w - 0.059, 1.246, 0.017, 0x60747b);
      for (let j = 0; j < 3; j++) {
        box(
          0,
          0.669 + j * 0.438,
          d / 2 + 0.007,
          w - 0.064,
          0.031,
          0.031,
          steel,
        );
        for (let i = -1; i <= 1; i++)
          box(
            i * w * 0.219,
            0.844 + j * 0.438,
            d / 2 + 0.015,
            w * 0.165,
            0.262,
            0.011,
            i % 2 ? 0x8a6c58 : ash,
          );
      }
      return;
    case "return":
      box(0, 1.269, 0, w, 2.528, d, 0xd1ad97);
      box(0, 0.848, d / 2, w, 1.647, 0.035, wood);
      return;
    case "drawers":
      return cupboard(f, 0.746, 2, ash);
    case "drawerStack":
      return stack(f);
    case "fire":
      round(0, 0.257, 0, 0.082, 0.44, red);
      box(0, 0.504, 0.017, 0.102, 0.049, 0.081, ink);
      return;
    case "small":
      surface(f, true);
      box(0, 0.807, 0.132, 0.276, 0.079, 0.208, paper);
      return;
    case "oven":
    case "machine":
      surface(f, false);
      analyzer(f, 0);
      box(
        0,
        1.244,
        -0.071,
        0.524,
        0.43,
        0.393,
        o.type === "oven" ? light : blue,
      );
      box(0, 1.252, 0.142, 0.337, 0.26, 0.045, wire);
      return;
    case "cup":
      return hood(f, { neutral: true });
    case "printer":
      box(0, 0.409, 0, w, 0.81, d, wood);
      box(0, 0.982, 0, 0.452, 0.317, 0.353, black);
      box(0, 1.062, 0.116, 0.361, 0.032, 0.217, paper);
      return;
    case "sink":
      box(0, 0.36, 0, w - 0.054, 0.661, d - 0.063, light);
      box(0, 0.733, 0, w, 0.149, d, paper);
      box(0, 0.807, 0, w - 0.093, 0.012, d - 0.088, steel);
      box(0.028, 0.853, -0.16, 0.037, 0.191, 0.041, iron);
      box(0.028, 0.943, -0.108, 0.039, 0.037, 0.112, iron);
      return;
    default:
      bench(f, o.type, count);
  }
}

const finishes = {
  242: [
    7.769,
    0xe5ddd0,
    0x85553a,
    [
      [0.045, 0.256],
      [0.382, 0.613],
      [0.744, 0.965],
    ],
  ],
  244: [
    7.757,
    0xf0e3c2,
    0xa7a695,
    [
      [0.073, 0.395],
      [0.616, 0.916],
    ],
  ],
  "266а": [6.871, 0xadd0bf, 0x811f30, [[0.482, 0.685]]],
  358: [
    7.434,
    0xe7ded1,
    0x444955,
    [
      [0.069, 0.389],
      [0.602, 0.927],
    ],
  ],
  418: [
    6.32,
    0xddbfae,
    0x694331,
    [
      [0.073, 0.416],
      [0.532, 0.909],
    ],
  ],
};
function surround(kit, r) {
  const { w, label, door } = r;
  const [d, paint, edge, openings] = finishes[label];
  const { box, beam } = localFrame(kit, ...r.origin, r.angle);
  const { a, b } = door.opening,
    span = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const x = Math.hypot(door.centre[0] - door.a[0], door.centre[1] - door.a[1]);
  const clinical = label === "418",
    greenRoom = label === "266а";
  for (const k of [-1, 1]) {
    box(x + k * (span / 2 + 0.033), 1.042, 0.016, 0.066, 2.088, 0.18, edge);
    const u = w / 2 + k * (w / 2 - 0.118);
    if (greenRoom || clinical)
      box(u, 1.327, d / 2, 0.055, 2.552, d - 0.083, paint);
    if (clinical) {
      box(u, 0.825, d / 2, 0.085, 1.628, d - 0.11, wood);
      box(u, 0.878, d / 2, 0.145, 0.061, d - 0.188, light);
      for (let j = 0; j < 20; j++)
        box(u, 0.808, 0.138 + j * 0.31, 0.097, 1.538, 0.01, 0x885735);
    }
    box(u, 0.102, d / 2, 0.085, 0.136, d - 0.088, wood);
  }
  box(x, 2.107, 0.018, span + 0.12, 0.084, 0.187, edge);
  for (const [u, v] of [
    [0, x - span / 2],
    [x + span / 2, w],
  ]) {
    if (greenRoom) box((u + v) * 0.5, 1.327, 0.095, v - u, 2.543, 0.059, paint);
    if (clinical) box((u + v) * 0.5, 0.822, 0.101, v - u, 1.623, 0.043, wood);
  }
  let left = 0;
  const solid = (a, b) =>
    box((a + b) * 0.5, 1.748, d - 0.053, b - a, 1.78, 0.154, paint);
  for (const [a, b] of openings) {
    const u = (w * (a + b)) / 2,
      sw = w * (b - a);
    solid(left, w * a);
    box(u, 1.72, d - 0.034, sw, 1.807, 0.067, 0xb7d3dd);
    for (const s of [-1, 0, 1])
      box(u + (s * sw) / 2, 1.721, d - 0.085, 0.043, 1.771, 0.054, paper);
    box(u, 2.121, d - 0.092, sw, 0.057, 0.061, light);
    box(u, 0.866, d - 0.123, sw + 0.058, 0.047, 0.239, paper);
    if (greenRoom) {
      for (let j = 0; j < 11; j++)
        box(
          u + ((j - 5) * sw) / 11,
          1.737,
          d - 0.134,
          sw / 12.3,
          1.605,
          0.018,
          j % 2 ? 0xead8cd : light,
          0.307,
        );
      box(u, 0.43, d - 0.117, 0.952, 0.614, 0.154, paper);
    }
    left = b * w;
  }
  solid(left, w);
  if (label === "242") {
    box(0.131, 1.747, 2.865, 0.072, 1.577, 2.224, iron);
    box(0.175, 1.754, 2.865, 0.019, 1.508, 2.15, light);
    box(0.132, 1.823, 5.752, 0.077, 1.071, 2.478, paper);
    for (const y of [1.32, 2.31])
      box(0.148, y, 5.75, 0.054, 0.044, 2.49, steel);
    box(3.393, 0.017, 4.538, 6.515, 0.01, 0.038, 0x715741);
    box(3.683, 2.511, 3.126, 0.336, 0.137, 0.293, paper);
  } else if (label === "244" || label === "358") {
    const sw = label === "358" ? 2.531 : 1.824;
    box(w / 2, 1.819, d - 0.291, sw, 1.465, 0.041, 0xe2e4e6);
    for (const y of [1.103, 2.566])
      box(w / 2, y, d - 0.283, sw + 0.055, 0.057, 0.068, black);
    if (label === "358") {
      box(3.487, 1.742, 0.134, 0.858, 0.68, 0.069, steel);
      box(3.487, 1.74, 0.178, 0.8, 0.632, 0.021, paper);
      box(2.267, 2.416, 3.091, 0.318, 0.156, 0.269, wire);
      for (let j = 0; j < 3; j++) {
        const z = 2.216 + j * 1.295;
        box(w - 0.142, 1.723, z, 0.043, 1.153, 1.048, ink);
        for (let k = 0; k < 5; k++)
          box(
            w - 0.174,
            2.114 - k * 0.175,
            z,
            0.014,
            0.032,
            0.774,
            k % 2 ? 0xd7756c : steel,
          );
      }
    }
  } else if (greenRoom) {
    for (let j = 0; j < 3; j++)
      box(2.81 + j * 1.034, 1.667, 0.148, 1.017, 1.213, 0.045, green);
    box(3.836, 2.421, 0.176, 2.268, 0.079, 0.075, black);
    box(3.514, 2.485, 3.48, 0.316, 0.171, 0.312, iron);
    box(1.035, 2.348, d - 0.165, 0.865, 0.239, 0.21, paper);
    box(2.941, 0.023, 3.03, 5.648, 0.011, 0.056, ash);
    for (let i = 0; i < 3; i++) {
      const z = 1.36 + i * 0.776;
      box(w - 0.154, 1.715, z, 0.029, 0.821, 0.622, light);
      for (let j = 0; j < 4; j++)
        box(
          w - 0.174,
          1.425 + j * 0.184,
          z,
          0.018,
          0.052,
          0.548,
          [red, blue, steel, wood][j],
        );
    }
  } else {
    for (let j = 0; j < 4; j++) {
      const z = 1.547 + j * 0.739;
      box(w - 0.203, 1.378, z, 0.029, 0.499, 0.715, paper);
      box(w - 0.229, 1.544, z, 0.015, 0.086, 0.715, 0xb36a48);
      for (let k = 0; k < 3; k++)
        box(
          w - 0.244,
          1.332,
          z + 0.184 * (k - 1),
          0.015,
          0.204,
          0.137,
          k % 2 ? blue : steel,
        );
    }
    box(0.391, 2.331, 4.691, 0.213, 0.209, 0.204, steel);
    beam([0.388, 2.366, 4.692], [0.395, 2.761, 4.692], 0.169, steel);
  }
}
export function materialsInterior(f, tile, details) {
  const kit = details.fittings(),
    ids = [];
  for (const r of rooms) {
    if (!active(r, f)) continue;
    for (const o of r.fixtures) furnish(kit, r, o);
    surround(kit, r);
    const p = r.label === "266а",
      t = r.label === "418";
    tile([r.id], {
      planks: !p && !t,
      parquet: p,
      repeat: p ? 1.071 : t ? 2.36 : 1.29,
      tint: p ? 0xc39561 : t ? 0xb7b8b2 : 0xd9ae84,
      dark: t ? 0x8c8987 : 0x9c6c47,
    });
    ids.push(r.id);
  }
  return ids;
}
