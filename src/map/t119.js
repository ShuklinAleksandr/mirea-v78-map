// ITHT 35–42. Leave the external boundary intact. The double observation
// window is on the internal partition, three single windows face the hall.
import { planFixture } from "./equipment-plan.js";
import { bioRoom as room, t119 } from "../data/t119.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  table,
} from "./lab-furniture.js";
import { iron, ink, localFrame } from "./interior-furniture.js";
const visible = (f) =>
  f.bioLab && f.polygons.some((p) => p.id === t119 && p.bioLab);
const ice = 0xe6e9ed,
  grey = 0xa7b0b8,
  dark = 0x32353b,
  blue = 0x204593,
  steel = 0x899aa3,
  white = 0xf9f8f2,
  amber = 0xe88724,
  teal = 0x278e89;
const cut = 0.174;
const scopePositions = [-0.881, -0.557, -0.147, 0.306, 0.85];
export function bioDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const p of room.fixtures) {
    const type = p.type;
    const { rect, line, circle, w, d } = planFixture(
      lines,
      room,
      p,
      type === "reactors" ? Math.PI : 0,
    );
    if (type === "micro") {
      for (const x of scopePositions) rect(x, 0, 0.159, 0.181);
      rect(0.568, 0, 0.221, 0.203);
    } else if (type === "reactors") {
      for (const x of [-0.397, 0, 0.397]) {
        rect(x, 0, 0.319, d - 0.046);
        circle(x, 0.101, 0.091);
      }
    } else if (type === "monitors") {
      line(0.611, -0.244, 0.611, 0.244);
      rect(0.399, 0.034, 0.092, 0.221);
    } else if (type === "seat" || type === "chair") circle(0, 0, 0.095);
    else if (type === "sink" || type === "counter") rect(0, 0, w * 0.71, 0.274);
    else if (type === "machine") rect(0, 0, 0.564, 0.384);
    else if (type === "side") rect(0, 0, 0.394, 0.183);
  }
  return lines;
}
export function bioPlan(f) {
  if (!visible(f)) return null;
  const lines = [];
  const line = (p, q) => {
    const [x, z] = room.point(p),
      [u, v] = room.point(q);
    lines.push(x, 0.14, z, u, 0.14, v);
  };
  for (const a of room.fixtures) {
    if (["chair", "seat", "coats", "fire"].includes(a.type)) continue;
    if (!["shelf", "monitors"].includes(a.type)) {
      lines.push(...labFixturesPlan([a]));
      continue;
    }
    const { x, z, u, v } = a,
      r = a.type === "shelf" ? 0 : cut;
    const pts = [
      [x + cut, z],
      [u - cut, z],
      [u, z + cut],
      [u, v - r],
      [u - r, v],
      [x + r, v],
      [x, v - r],
      [x, z + cut],
    ];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      if (q[0] !== p[0] || q[1] !== p[1]) line(p, q);
    });
    if (!r) line([(x + u) / 2, z + 0.32], [(x + u) / 2, v - 0.11]);
  }
  return lines;
}
function glass({ box, w, d }, count, blind = false) {
  const frame = blind ? 0xd4d8da : ice;
  box(0, 0.438, 0, w, 0.874, d, frame);
  box(0, 1.914, 0, w, 0.099, d, frame);
  const gap = blind ? 0.025 : 0.088,
    pitch = (w - gap) / count;
  for (let i = 0; i <= count; i++)
    box((i - count / 2) * pitch, 1.373, 0, gap, 1.014, d, white);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * pitch;
    if (blind) {
      box(x, 1.378, 0, pitch - gap - 0.009, 0.974, 0.021, 0x848195);
      box(x, 0.903, 0.007, pitch - gap - 0.011, 0.026, 0.032, grey);
    } else {
      // Clear centre, with a thin strip of colour along each edge.
      for (const y of [0.915, 1.829])
        box(x, y, 0, pitch - gap, 0.076, 0.023, 0xa0c0c8);
    }
  }
}
function hood({ box, w, d, round }, small, i) {
  const opening = w - 0.097;
  for (const x of [-1, 1]) {
    box(x * (w / 2 - 0.039), 0.389, 0, 0.042, 0.77, d - 0.042, grey);
    box(x * (w / 2 - 0.029), 1.179, 0, 0.046, 0.734, d, ice);
  }
  box(0, 0.756, 0, w, 0.102, d, steel);
  box(0, 1.154, -d / 2 + 0.028, opening, 0.708, 0.052, 0xffebb2, 0, "light");
  box(0, 0.804, 0, opening, 0.012, d - 0.042, 0xffebc3, 0, "light");
  box(0, 1.608, 0, w, 0.317, d, white);
  box(0, 1.464, 0.033, opening, 0.022, d - 0.08, 0xffefbf, 0, "light");
  box(0, 1.458, d / 2 - 0.012, opening, 0.045, 0.02, 0xffdb94, 0, "light");
  box(-w * 0.26, 1.601, d * 0.5 - 0.004, w * 0.307, 0.052, 0.008, amber);
  box(w * 0.34, 1.572, d * 0.5 - 0.004, w * 0.129, 0.075, 0.008, ink);
  if (i === 2) {
    round(0, 1.94, 0, 0.069, 0.349, steel);
    for (let n = 0; n < 4; n++)
      small.box(0, 1.838 + n * 0.074, 0, 0.143, 0.017, 0.114, grey);
  }
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * w * 0.116,
      h = 0.117 + (j % 3) * 0.035;
    small.box(
      x,
      0.809 + h / 2,
      -0.057,
      0.05,
      h,
      0.063,
      j % 2 ? 0xa9d2dc : 0xac6d33,
    );
    small.box(
      x,
      0.823 + h,
      -0.057,
      0.046,
      0.021,
      0.054,
      j % 2 ? blue : 0xd54d46,
    );
  }
  // Seats pushed in under the working surface.
  for (let j = 0; j < (i === 1 ? 2 : 1); j++) {
    const x = i === 1 ? (j - 0.5) * 0.436 : 0;
    round(x, 0.445, 0.14, 0.12, 0.048, dark);
    box(x, 0.211, 0.14, 0.046, 0.41, 0.048, steel);
    box(x, 0.033, 0.14, 0.268, 0.044, 0.05, dark);
  }
}
function scopes(f, small) {
  table(f);
  const { box, beam } = f;
  for (let i = 0; i < 5; i++) {
    const x = scopePositions[i];
    box(x, 0.802, 0, 0.159, 0.059, 0.181, ice);
    box(x, 0.901, -0.037, 0.063, 0.193, 0.06, ice);
    box(x, 0.869, 0.036, 0.145, 0.016, 0.112, ink);
    box(x, 1.003, 0.002, 0.094, 0.069, 0.119, white);
    for (let j of [-0.023, 0.023])
      beam([x + j, 1.017, 0.02], [x + j, 1.078, 0.101], 0.032, dark);
    small.box(x, 0.965, 0.044, 0.032, 0.055, 0.034, iron);
  }
  box(0.568, 0.881, 0, 0.221, 0.214, 0.203, dark);
}

function reactors({ box, round, beam, w, d }, small) {
  cupboard({ box, w, d }, 0.685, 3, ice);
  box(0, 0.712, 0, w, 0.038, d, blue);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.397;
    box(x, 0.781, 0, 0.319, 0.092, d - 0.046, blue);
    box(x, 0.836, 0, 0.313, 0.023, d - 0.052, grey);
    box(x, 1.083, -0.183, 0.296, 0.478, 0.128, blue);
    box(x, 1.084, -0.116, 0.291, 0.475, 0.01, steel);
    box(x + 0.065, 1.376, -0.157, 0.054, 0.107, 0.079, dark);
    round(x, 0.999, 0.101, 0.077, 0.297, 0xadbec2);
    for (const y of [0.873, 1.135]) round(x, y, 0.101, 0.091, 0.031, 0x69757a);
    for (const k of [-1, 1])
      box(x + k * 0.074, 1.006, 0.139, 0.009, 0.276, 0.009, steel);
    beam([x - 0.084, 1.277, -0.108], [x, 1.184, 0.102], 0.019, grey);
    small.box(x - 0.078, 1.238, -0.107, 0.111, 0.038, 0.019, ice);
    for (let j = 0; j < 4; j++)
      small.box(x + 0.108, 1.216 - j * 0.091, -0.084, 0.041, 0.045, 0.058, ink);
  }
}
// Union of the centre strip, two cross strips and 45 degree corner pieces.
// The shelf bench is flush to its back, only its exposed end is splayed.
function bevel({ box, w, d }, shelf) {
  const b = cut;
  for (const [y, h, colour] of [
    [0.729, 0.028, ink],
    [0.756, 0.035, 0xf5f3f5],
  ]) {
    box(0, y, 0, w - 2 * b, h, d, colour);
    box(0, y + 0.001, 0, w, h, d - 2 * b, colour);
    for (const a of [-1, 1])
      for (const k of [-1, 1]) {
        if (shelf && a < 0) {
          box(-w / 2 + b / 2, y + 0.002, k * (d / 2 - b / 2), b, h, b, colour);
          continue;
        }
        box(
          a * (w / 2 - b),
          y + 0.002,
          k * (d / 2 - b),
          b * Math.SQRT2,
          h,
          b * Math.SQRT2,
          colour,
          Math.PI / 4,
        );
      }
  }
}
function monitors(f, small) {
  const { box, w } = f;
  bevel(f, false);
  for (const x of [-0.737, 0, 0.737]) {
    box(x, 0.365, 0, 0.064, 0.697, 0.432, iron);
    box(x, 0.061, 0, 0.081, 0.047, 0.546, dark);
  }
  box(0.585, 0.797, 0, 0.146, 0.039, 0.247, ink);
  box(0.607, 0.907, 0, 0.038, 0.221, 0.042, steel);
  box(0.611, 1.026, 0, 0.038, 0.315, 0.489, ink);
  box(0.589, 1.029, 0, 0.01, 0.271, 0.451, 0xf1ba86);
  for (let i = 0; i < 4; i++)
    small.box(0.582, 1.064 - i * 0.031, 0.083, 0.005, 0.015, 0.129, 0xeee9e2);
  small.box(0.582, 1.1, -0.114, 0.005, 0.101, 0.153, 0xac6867);
  box(0.399, 0.799, 0.034, 0.092, 0.032, 0.221, dark);
  small.box(0.368, 0.79, -0.157, 0.049, 0.027, 0.062, iron);
  box(-w * 0.1, 0.793, 0, 0.145, 0.036, 0.134, grey);
  for (let j = -1; j < 2; j++)
    small.box(-w * 0.1 + j * 0.039, 0.814, 0, 0.024, 0.008, 0.109, white);
}
function shelf(f, small) {
  const { box, w } = f;
  bevel(f, true);
  for (const x of [-0.691, 0.021, 0.573]) {
    box(x, 0.382, 0, 0.261, 0.657, 0.747, ice);
    box(x, 0.062, 0, 0.223, 0.097, 0.728, steel);
    for (let i = 0; i < 4; i++)
      for (const k of [-1, 1])
        small.box(x, 0.65 - i * 0.146, k * 0.379, 0.109, 0.019, 0.016, grey);
    box(x, 1.149, 0, 0.029, 0.756, 0.048, steel);
  }
  for (const y of [1.124, 1.534])
    box(-0.086, y, 0, w - 0.283, 0.029, 0.182, grey);
  box(-0.716, 0.993, -0.221, 0.394, 0.43, 0.344, ice);
  box(-0.713, 1.027, -0.403, 0.341, 0.297, 0.022, iron);
  box(-0.718, 1.023, -0.418, 0.298, 0.25, 0.014, 0x86a8b5);
  box(-0.7, 1.164, -0.418, 0.262, 0.022, 0.011, teal);
  box(-0.016, 0.944, -0.256, 0.309, 0.337, 0.254, 0xe6e1d7);
  box(-0.016, 0.99, -0.39, 0.243, 0.105, 0.017, blue);
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = 0.286 + i * 0.113;
      small.box(
        x,
        0.811,
        0.211 * k,
        0.092,
        0.057,
        0.155,
        i === 0 ? amber : blue,
      );
      for (let n = 0; n < 3; n++)
        small.box(
          x,
          0.903,
          (0.171 + n * 0.044) * k,
          0.022,
          0.139,
          0.03,
          0xaed0d5,
        );
    }
  for (let i = 0; i < 9; i++) {
    const x = -0.482 + i * 0.102,
      h = 0.087 + (i % 3) * 0.035;
    small.box(
      x,
      1.14 + h * 0.5,
      0,
      0.068,
      h,
      0.074,
      i % 2 ? 0xaac2cc : 0xeee7d6,
    );
    small.box(x, 1.152 + h, 0, 0.051, 0.02, 0.061, i % 3 ? blue : teal);
  }
}
function shelving(f, small) {
  const { box, w, d } = f;
  cupboard(f, 0.74, 2, ice);
  box(0, 0.754, 0, w, 0.034, d, grey);
  for (const k of [-1, 1])
    box(k * (w / 2 - 0.022), 1.314, -0.067, 0.038, 1.138, d - 0.157, ice);
  box(0, 1.317, -d / 2 + 0.011, w, 0.986, 0.022, 0xb7c1c6);
  for (const y of [1.124, 1.483, 1.873])
    box(0, y, -0.066, w, 0.033, d - 0.169, white);
  for (const k of [-1, 1])
    box(w * 0.241 * k, 1.677, d / 2 - 0.137, w * 0.469, 0.332, 0.021, 0x91a3ae);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * w * 0.15,
      h = 0.131 + (i % 3) * 0.035;
    small.box(x, 1.144 + h / 2, 0.017, 0.087, h, 0.089, ice);
    small.box(x, 1.159 + h, 0.017, 0.062, 0.025, 0.089, blue);
  }
}
function chair({ box, round }) {
  round(0, 0.413, 0, 0.095, 0.054, dark);
  box(0, 0.207, 0, 0.034, 0.363, 0.04, steel);
  for (const a of [0, Math.PI / 3, -Math.PI / 3])
    box(0, 0.051, 0, 0.194, 0.027, 0.026, ink, a);
}

export function bioInterior(kit, f, tile, details) {
  if (!visible(f)) return [];
  const [x, z] = room.point([6, 1.764]);
  const extra = details ? details.inRoom({ x, z }) : kit;
  const shell = localFrame(kit, ...room.origin);
  // The long solid wall still guards the route. Show its three observation
  // windows over a sill. Above door height leave the room open in cutaway.
  for (const [a, b] of [
    [0.094, 0.886],
    [3.086, 11.971],
  ])
    shell.box((a + b) * 0.5, 1.424, 0.049, b - a, 1.152, 0.061, ice);
  for (const [a, b] of [
    [0.081, 0.551],
    [3.701, 4.305],
    [7.672, 8.334],
    [11.527, 11.985],
  ])
    shell.box((a + b) / 2, 1.408, 3.71, b - a, 1.083, 0.062, ice);
  // Internal door shown open with a lintel. Keep the two panes distinct.
  shell.box(6.83, 1.938, 1.45, 0.611, 0.084, 0.085, steel);
  for (let a of room.fixtures) {
    const { type, index: i } = a,
      turn =
        type === "light"
          ? i === 2
            ? -Math.PI / 2
            : Math.PI / 2
          : type === "shelving"
            ? ((1 - i) * Math.PI) / 2
            : type === "shelf"
              ? Math.PI / 2
              : type === "vent"
                ? -Math.PI / 2
                : (type === "chair" && !i) ||
                    ["reactors", "side", "instruments", "carrel"].includes(type)
                  ? Math.PI
                  : 0;
    const frame = fixtureFrame(kit, a, room.point, 0, turn);
    const small = localFrame(
      extra,
      ...room.point([(a.x + a.u) * 0.5, (a.z + a.v) * 0.5]),
      turn,
    );
    const { box, w, d, round, beam } = frame;
    switch (type) {
      case "window":
        glass(frame, 6, true);
        break;
      case "glass":
        glass(frame, 3);
        break;
      case "screen":
        if (!i) glass(frame, 2);
        else box(0, 0.977, 0, w, 1.954, d, ice);
        break;
      case "pier":
      case "return":
        box(0, 1.002, 0, w, 2.004, d, ice);
        break;
      case "micro":
        scopes(frame, small);
        break;
      case "light":
        hood(frame, small, i);
        break;
      case "reactors":
        reactors(frame, small);
        break;
      case "shelf":
        shelf(frame, small);
        break;
      case "monitors":
        monitors(frame, small);
        break;
      case "seat":
      case "chair":
        chair(frame);
        break;
      case "shelving":
        shelving(frame, small);
        break;
      case "cold":
      case "chest": {
        const h = i ? 1.69 : 0.828;
        cupboard(frame, h, i ? 2 : 1, ice, true);
        box(0, h * 0.61, d / 2 - 0.012, w - 0.012, 0.028, 0.022, grey);
        if (i === 0) box(0, h + 0.053, 0, w, 0.097, d, 0x617cba);
        break;
      }
      case "chiller":
      case "tall":
      case "steel": {
        cupboard(
          frame,
          1.751,
          type === "steel" ? 2 : 1,
          type === "tall" ? 0xe4ddca : ice,
          true,
        );
        if (type === "chiller")
          box(0, 1.181, d * 0.5 - 0.011, w - 0.073, 0.968, 0.022, 0x7d6853);
        if (type === "steel")
          box(0.047, 1.842, -0.043, 0.332, 0.174, 0.259, 0xcdb28b);
        break;
      }
      case "rack":
        for (const k of [-1, 1])
          for (const s of [-1, 1])
            box(
              k * (w / 2 - 0.012),
              0.855,
              s * (d / 2 - 0.012),
              0.022,
              1.677,
              0.022,
              grey,
            );
        for (const y of [0.107, 0.619, 1.179, 1.666])
          box(0, y, 0, w, 0.028, d, grey);
        for (let j = 0; j < 3; j++)
          small.box(0, 1.305, j * 0.328 - 0.32, 0.188, 0.196, 0.231, white);
        break;
      case "coats":
        round(0, 0.742, 0, 0.026, 1.467, iron);
        box(0, 0.044, 0, 0.365, 0.035, 0.057, dark);
        for (const k of [-1, 1]) {
          beam([0, 1.347, 0], [0.178 * k, 1.521, 0.032], 0.022, iron);
          box(
            k * 0.092,
            0.893,
            -0.026 * k,
            0.157,
            0.997,
            0.109,
            white,
            k * 0.114,
          );
          box(k * 0.168, 1.064, 0.047 * k, 0.063, 0.563, 0.073, ice);
        }
        break;
      case "sink":
      case "counter":
        cupboard(frame, 0.743, type === "counter" ? 2 : 1, white);
        box(0, 0.748, 0, w, 0.031, d, steel);
        box(0, 0.77, 0, w * 0.71, 0.024, 0.274, 0x7b909a);
        box(0, 0.865, -0.13, 0.027, 0.221, 0.028, iron);
        box(0, 0.969, -0.071, 0.03, 0.021, 0.131, iron);
        if (type === "counter") {
          round(0.405, 1.002, -0.038, 0.141, 0.434, 0xd4ded1);
          box(0.405, 1.526, -0.124, 0.311, 0.416, 0.254, grey);
          box(0.405, 1.531, 0.006, 0.285, 0.384, 0.02, ice);
          small.box(-0.407, 0.778, 0.04, 0.232, 0.014, 0.249, 0xecc63d);
          small.box(0.018, 1.243, -0.201, 0.268, 0.444, 0.022, white);
          for (let j = 0; j < 4; j++)
            small.box(
              j * 0.057 - 0.065,
              1.312,
              -0.157,
              0.012,
              0.113,
              0.065,
              steel,
            );
        }
        break;
      case "vent":
        cupboard(frame, 0.72, 2, grey);
        box(0, 0.749, 0, w, 0.041, d, steel);
        box(0, 1.296, -d * 0.5 + 0.023, w, 1.053, 0.04, 0xc4ccd0);
        box(0, 1.833, 0, w, 0.231, d, white);
        round(0, 2.042, 0, 0.071, 0.213, steel);
        break;
      case "machine":
        table(frame);
        box(0, 0.999, 0, 0.564, 0.45, 0.384, ice);
        box(-0.199, 1.06, 0.195, 0.065, 0.134, 0.019, blue);
        box(0.161, 1.047, 0.203, 0.091, 0.028, 0.021, dark);
        break;
      case "carrel":
      case "side":
      case "instruments": {
        table(frame);
        if (type === "side") {
          box(0, 0.799, 0, 0.394, 0.033, 0.183, teal);
          for (let j = 0; j < 2; j++)
            box(0.068 * j, 0.878, 0, 0.04, 0.145, 0.04, grey);
        } else {
          const end = type === "carrel";
          for (let j = 0; j < (end ? 3 : 2); j++) {
            const a = (j === 0 ? -0.374 : j === 1 ? 0.37 : -0.158) * w;
            cupboard(
              {
                box: (x, y, z, ...rest) => box(x + a, y, z, ...rest),
                w: 0.31,
                d: d - 0.05,
              },
              0.576,
              1,
              white,
            );
          }
          box(-w * 0.339, 0.972, 0, 0.335, 0.411, d - 0.075, end ? grey : dark);
          box(
            -w * 0.339,
            0.999,
            d / 2 - 0.04,
            0.266,
            0.124,
            0.016,
            end ? ice : blue,
          );
          for (let j = 0; j < 3; j++) {
            const a = w * (0.113 + j * 0.12);
            small.box(
              a,
              0.832,
              0,
              0.137,
              0.126,
              0.172,
              j === 1 && end ? amber : ice,
            );
            small.box(a, 0.902, 0.012, 0.101, 0.017, 0.101, steel);
          }
        }
        break;
      }
      case "fire":
        round(0, 0.228, 0, 0.071, 0.414, 0xc63124);
        box(0, 0.46, 0, 0.113, 0.035, 0.065, ink);
        break;
    }
  }
  tile?.([t119], { tint: 0xb1bdc6, dark: 0x798795, repeat: 1.817 });
  return [t119];
}
