import { industryRooms, production, controllers } from "../data/g201.js";
import { fixtureFrame, labFixturesPlan, cupboard } from "./lab-furniture.js";
import { planFixture } from "./equipment-plan.js";
import {
  table,
  iron,
  ink,
  porcelain,
  localFrame,
} from "./interior-furniture.js";
const steel = 0xa9b8c2,
  steelDark = 0x657785,
  plastic = 0xd7d8d6,
  white = 0xf2f1e5,
  screen = 0x5081a6,
  violet = 0x89568a,
  green = 0x64ad80,
  red = 0xb33931,
  amber = 0xe0aa38,
  wood = 0xb2794d;
function visible(floor) {
  if (!floor.industry201) return [];
  return industryRooms.filter((r) =>
    floor.polygons.some((p) => p.id === r.id && p.industry201),
  );
}
export function industryPlan(floor) {
  const rooms = visible(floor);
  return rooms.length
    ? labFixturesPlan(rooms.flatMap((r) => r.fixtures))
    : null;
}
function seats(w) {
  return Math.max(1, Math.floor(w / 0.507));
}
function benchCentres(w) {
  return [-0.37, -0.128, 0.128, 0.373].map((s) => s * w);
}
export function industryDetail(floor) {
  const lines = [];
  for (const room of visible(floor))
    for (const p of room.fixtures) {
      const { w, d, rect, monitor, circle, line } = planFixture(
        lines,
        room,
        p,
        p.index,
      );
      switch (p.type) {
        case "meeting":
          rect(0, 0, w - 0.932, d - 0.077);
          line(0, -d / 2 + 0.041, 0, d / 2 - 0.041);
          for (const s of [-1, 1])
            for (const v of [-0.29, 0.29])
              rect(s * (w / 2 - 0.229), v, 0.324, 0.365);
          break;
        case "waiting": {
          const n = seats(w);
          for (let i = 0; i < n; i++)
            rect(w * ((i + 0.5) / n - 0.5), 0, 0.364, 0.326);
          break;
        }
        case "power-panel":
        case "projection":
          line(-w / 2 + 0.024, 0, w / 2 - 0.024, 0);
          break;
        case "cupboard":
          line(0, -d / 2 + 0.023, 0, d / 2 - 0.023);
          break;
        case "pier":
          for (const side of [-1, 1])
            line(-w * 0.398, side * d * 0.372, w * 0.398, -side * d * 0.372);
          break;
        case "teaching":
          rect(0, -0.165, w - 0.046, 0.685);
          monitor(0, -0.341, 0.452, 0.223, 0.326, 0.103);
          rect(0, 0.334, 0.347, 0.34);
          break;
        case "paired":
          rect(0, 0, w - 0.043, d - 0.692);
          for (const x of [-0.348, 0.348])
            for (const s of [-1, 1]) {
              monitor(x, s * 0.093, 0.38, s * 0.243, 0.294, 0.086);
              rect(x, s * (d / 2 - 0.19), 0.337, 0.302);
            }
          break;
        case "controller":
          rect(0, -0.186, w - 0.049, d - 0.427);
          for (const x of [-0.527, 0.527]) {
            monitor(x, -0.245, 0.37, 0.391, 0.331, 0.122);
            rect(x, d / 2 - 0.236, 0.36, 0.33);
          }
          rect(0, -0.22, 0.541, 0.494);
          circle(-0.083, -0.22, 0.122);
          line(-0.086, -0.213, 0.152, -0.139);
          break;
        case "delta":
          rect(0, 0, w - 0.164, d - 0.164);
          circle(0, 0, 0.117);
          for (let j = 0; j < 3; j++) {
            const a = (2 * Math.PI * j) / 3;
            line(
              0.12 * Math.sin(a),
              0.12 * Math.cos(a),
              0.533 * Math.sin(a),
              0.533 * Math.cos(a),
            );
          }
          break;
        case "line":
          rect(0, 0, w - 0.113, d - 0.104);
          for (const v of [-0.2, 0.2])
            line(-w / 2 + 0.102, v, w / 2 - 0.102, v);
          for (const x of benchCentres(w)) {
            circle(x, -0.483, 0.236);
            line(x, -0.483, x + 0.209, 0.216);
          }
          rect(0, d / 2 - 0.166, 1.043, 0.283);
          break;
        case "fence":
        case "dual-robot":
          rect(0, 0, w - 0.103, d - 0.122);
          circle(-0.343, -0.193, 0.189);
          line(-0.343, -0.193, 0.086, 0.102);
          if (p.type === "dual-robot") line(-0.343, -0.193, -0.671, 0.215);
          rect(0.477, 0.237, 0.543, 0.368);
          break;
        case "sensor-bench":
          rect(0, 0, w - 0.051, d - 0.046);
          rect(-0.26, 0, 0.986, 0.591);
          circle(-0.26, 0, 0.121);
          line(0.771, -0.143, 0.211, 0.125);
          break;
      }
    }
  return lines;
}
function chair({ box }, x, z, a = 0) {
  const c = Math.cos(a),
    s = Math.sin(a);
  box(x, 0.445, z, 0.366, 0.054, 0.308, ink, a);
  box(x + 0.141 * s, 0.651, z + 0.141 * c, 0.356, 0.289, 0.039, ink, a);
  for (const side of [-0.15, 0.15]) {
    box(x + side * c, 0.224, z - side * s, 0.026, 0.419, 0.247, steelDark, a);
    box(
      x + side * c + 0.135 * s,
      0.584,
      z - side * s + 0.135 * c,
      0.018,
      0.294,
      0.022,
      steel,
      a,
    );
  }
}
function pc({ box }, x, z, s = 1, tone = screen, offset = 0.243) {
  box(x, 0.904, z, 0.041, 0.272, 0.048, iron);
  box(x, 1.047, z, 0.378, 0.251, 0.039, ink);
  box(x, 1.05, z + s * 0.023, 0.358, 0.207, 0.01, tone);
  box(x, 0.786, z + s * offset, 0.297, 0.023, 0.091, ink);
}
function power({ box, w, d }) {
  box(0, 1.39, 0, w - 0.054, 1.176, d - 0.047, steel);
  box(0, 1.392, d / 2 - 0.023, w - 0.125, 1.048, 0.013, iron);
  for (let i = 0; i < 5; i++) {
    const y = 0.989 + i * 0.198;
    for (let j = 0; j < 5; j++)
      box(
        (j - 2) * 0.124,
        y,
        d / 2 - 0.018,
        0.099,
        0.149,
        0.018,
        (j + i) % 3 === 1 ? steel : porcelain,
      );
  }
  box(0.047, 1.387, d / 2 - 0.005, 0.132, 0.583, 0.006, amber);
}
function controller(frame) {
  const { w, d, box } = frame;
  table(frame, 0, -0.186, w - 0.049, d - 0.427, wood);
  for (const x of [-0.527, 0.527]) {
    pc(frame, x, -0.245, 1, ink, 0.391);
    chair(frame, x, d / 2 - 0.236);
  }
  box(0, 0.808, -0.193, 0.597, 0.078, 0.592, steel);
  for (let j = 0; j < 5; j++) {
    box(
      -0.224 + j * 0.114,
      0.88,
      0.015,
      0.087,
      0.058,
      0.127,
      j % 2 ? amber : iron,
    );
    box(
      -0.224 + j * 0.114,
      0.926,
      0.075,
      0.031,
      0.04,
      0.034,
      j % 2 ? green : red,
    );
  }
  for (const s of [-1, 1]) {
    box(0.187, 0.974, -0.211 + s * 0.175, 0.061, 0.326, 0.047, red);
    box(-0.101, 1.104, -0.211 + s * 0.175, 0.547, 0.038, 0.03, steelDark);
  }
  box(-0.083, 1.127, -0.224, 0.117, 0.105, 0.42, red);
  box(-0.083, 0.999, -0.224, 0.032, 0.243, 0.04, steelDark);
  box(-0.209, 0.958, -0.21, 0.097, 0.147, 0.122, 0x3569a2);
}

function base({ w, d, box }, top = 0.825) {
  box(0, 0.067, 0, w - 0.139, 0.121, d - 0.132, iron);
  box(0, top / 2 + 0.033, 0, w - 0.103, top - 0.073, d - 0.084, plastic);
  box(0, top, 0, w - 0.053, 0.059, d - 0.052, steel);
}
function enclosure({ box, w, d }, height, glass = true) {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.052),
      z = s * (d / 2 - 0.059);
    for (const dz of [d / 2 - 0.061, -d / 2 + 0.061])
      box(x, 0.837 + height / 2, dz, 0.04, height, 0.04, steelDark);
    box(0, 0.837 + height, z, w - 0.051, 0.04, 0.04, steelDark);
    box(x, 0.837 + height, 0, 0.04, 0.04, d - 0.074, steelDark);
    if (glass) {
      box(
        0,
        0.83 + height / 2,
        z,
        w - 0.149,
        height - 0.06,
        0.011,
        0xdbeaf0,
        0,
        "glass",
      );
      box(
        x,
        0.83 + height / 2,
        0,
        0.011,
        height - 0.06,
        d - 0.146,
        0xdbeaf0,
        0,
        "glass",
      );
    }
  }
}
// The three pairs of links meet at a common lower platform.
function delta(frame) {
  const { box, beam, round, d } = frame;
  base(frame);
  enclosure(frame, 1.278, false);
  box(0, 2.088, 0, 0.689, 0.048, 0.795, iron);
  round(0, 1.997, 0, 0.196, 0.117, porcelain);
  for (let i = 0; i < 3; i++) {
    const t = (2 * Math.PI * i) / 3,
      s = Math.sin(t),
      c = Math.cos(t);
    const x = 0.483 * s,
      z = 0.483 * c;
    beam([s * 0.166, 1.975, c * 0.166], [x, 1.771, z], 0.085, white);
    box(x, 1.761, z, 0.114, 0.098, 0.091, iron, t);
    for (const side of [-0.043, 0.043])
      beam(
        [x + c * side, 1.753, z - s * side],
        [s * 0.078 + c * side, 1.149, c * 0.078 - s * side],
        0.024,
        iron,
      );
  }
  round(0, 1.13, 0, 0.104, 0.061, steelDark);
  round(0, 1.025, 0, 0.033, 0.162, ink);
  box(0, 0.673, d / 2 - 0.047, 0.572, 0.183, 0.05, iron);
  for (const x of [-0.17, -0.066, 0.062, 0.157])
    box(x, 0.686, d / 2 - 0.016, 0.059, 0.053, 0.019, x < 0 ? red : amber);
}
function articulated({ round, beam, box }, x, z, color, side = 1) {
  round(x, 0.933, z, 0.148, 0.154, iron);
  box(x, 1.072, z, 0.18, 0.221, 0.16, color);
  const elbow = [x - 0.111 * side, 1.522, z + 0.039];
  beam([x, 1.128, z], elbow, 0.121, color);
  round(...elbow, 0.091, 0.156, steelDark);
  const wrist = [x + side * 0.249, 1.365, z + 0.328];
  beam(elbow, wrist, 0.106, color);
  box(...wrist, 0.121, 0.121, 0.125, iron);
  round(wrist[0], 1.247, wrist[2], 0.03, 0.151, ink);
}
function robotLine(frame) {
  const { w, d, box, round } = frame;
  base(frame);
  enclosure(frame, 0.506);
  for (const z of [-0.169, 0.169])
    box(0, 0.902, z, w - 0.21, 0.086, 0.061, steelDark);
  for (const [i, x] of benchCentres(w).entries()) {
    if (i === 1 || i === 2)
      articulated(frame, x, -0.485, 0xe6dbbb, i === 1 ? 1 : -1);
    else {
      round(x, 0.939, -0.486, 0.174, 0.172, ink);
      box(x, 1.221, -0.486, 0.097, 0.424, 0.114, steel);
      box(x, 1.402, -0.224, 0.139, 0.114, 0.598, steelDark);
      round(x, 1.239, 0.046, 0.039, 0.266, steel);
    }
    for (const z of [-d / 2 + 0.131, d / 2 - 0.131])
      box(x, 1.079, z, 0.037, 0.459, 0.037, steel);
    box(x, 0.916, 0.02, 0.322, 0.07, 0.174, ink);
  }
  for (const s of [-1, 1]) {
    box(s * 0.255, 0.667, d / 2 - 0.157, 0.494, 1.188, 0.264, steelDark);
    for (let i = 0; i < 6; i++)
      box(
        s * 0.255,
        0.209 + i * 0.187,
        d / 2 - 0.056,
        0.395,
        0.101,
        0.092,
        i % 2 ? steel : amber,
      );
    box(
      s * 0.255,
      0.654,
      d / 2 - 0.015,
      0.428,
      1.086,
      0.017,
      0x758cb6,
      0,
      "glass",
    );
  }
}

function sensorBench(frame, type) {
  const { box, beam, round, w, d } = frame;
  if (type === "sensor-bench") {
    table(frame, 0, 0, w - 0.051, d - 0.046, steel);
    box(-0.266, 0.813, 0, 1.121, 0.092, 0.567, ink);
    box(-0.266, 0.867, 0, 0.948, 0.038, 0.431, steel);
    for (const s of [-1, 1])
      box(-0.266, 0.891, s * 0.178, 0.772, 0.023, 0.047, iron);
    articulated(frame, 0.571, -0.218, steelDark, -1);
    return;
  }
  base(frame);
  if (type === "dual-robot") {
    round(-0.165, 0.985, -0.237, 0.19, 0.272, iron);
    box(-0.165, 1.22, -0.237, 0.446, 0.338, 0.252, porcelain);
    for (const s of [-1, 1]) {
      const x = -0.165 + s * 0.433;
      beam(
        [-0.165 + s * 0.193, 1.282, -0.237],
        [x, 1.565, -0.198],
        0.114,
        porcelain,
      );
      round(x, 1.537, -0.19, 0.084, 0.162, iron);
      beam([x, 1.522, -0.192], [x + s * 0.111, 1.257, 0.137], 0.111, porcelain);
      beam([x + s * 0.111, 1.257, 0.137], [x, 1.157, 0.282], 0.075, iron);
    }
  } else {
    enclosure(frame, 0.573);
    articulated(frame, -0.343, -0.193, white);
  }
  box(0.481, 0.912, 0.24, 0.498, 0.121, 0.291, ink);
  for (let i = 0; i < 4; i++)
    round(0.328 + i * 0.097, 0.993, 0.197, 0.025, 0.05, i % 2 ? red : green);
}
function prop(frame, type, tone) {
  const { w, d, box } = frame;
  switch (type) {
    case "pier":
      box(0, 1.399, 0, w - 0.013, 2.795, d - 0.013, white);
      break;
    case "power-panel":
      power(frame);
      break;
    case "projection":
      box(0, 1.468, 0, w - 0.081, 1.594, 0.026, 0xe6edf2);
      box(0, 1.46, 0.016, w - 0.126, 1.559, 0.013, 0xc0d4e4);
      break;
    case "cupboard":
      cupboard(frame, 1.902, 2, steel, true);
      break;
    case "waiting": {
      const n = seats(w);
      for (let i = 0; i < n; i++)
        chair(frame, w * ((i + 0.5) / n - 0.5), 0, Math.PI);
      break;
    }
    case "meeting":
      table(frame, 0, 0, w - 0.932, d - 0.077, white);
      box(0, 0.769, 0, 0.014, 0.006, d - 0.083, steel);
      for (const s of [-1, 1])
        for (const v of [-0.29, 0.29])
          chair(frame, s * (w / 2 - 0.229), v, (s * Math.PI) / 2);
      break;
    case "teaching":
      table(frame, 0, -0.165, w - 0.046, 0.685, white);
      pc(frame, 0, -0.341, 1, tone, 0.223);
      chair(frame, 0, 0.334);
      break;
    case "paired":
      table(frame, 0, 0, w - 0.043, d - 0.692, white);
      for (const x of [-0.348, 0.348])
        for (const s of [-1, 1]) {
          pc(frame, x, s * 0.093, s, tone);
          chair(frame, x, s * (d / 2 - 0.19), s === 1 ? 0 : Math.PI);
        }
      box(0, 0.916, 0, 0.164, 0.303, 0.326, ink);
      break;
    case "controller":
      controller(frame);
      break;
    case "line":
      robotLine(frame);
      break;
    case "delta":
      delta(frame);
      break;
    case "fence":
    case "dual-robot":
    case "sensor-bench":
      sensorBench(frame, type);
      break;
  }
}

function panel(kit, { a, b, industryPanel }) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    w = Math.hypot(dx, dz);
  const { box } = localFrame(
    kit,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    Math.atan2(-dz, dx),
  );
  const outside = industryPanel === "windows";
  const n = outside
    ? Math.round(w / 4) * 4
    : Math.max(1, Math.round(w / 1.162));
  const sill = outside ? 0.718 : 0.078;
  const cap = outside ? 2.176 : 2.156;
  for (let j = 0; j < n; j++) {
    const x = w * ((j + 0.5) / n - 0.5);
    box(
      x,
      (cap + sill) * 0.5,
      0,
      w / n - 0.042,
      cap - sill,
      0.022,
      0xd7e9f1,
      0,
      "glass",
    );
    if (!outside)
      box(x, 1.176, 0.012, w / n - 0.028, 0.213, 0.008, 0xe2edef, 0, "glass");
  }
  for (let i = 0; i <= n; i++) {
    const mullion = outside && i % 4 === 0;
    box(
      (w - 0.039) * (i / n - 0.5),
      (sill + cap) * 0.5,
      0,
      mullion ? 0.187 : 0.04,
      cap - sill,
      0.064,
      mullion ? white : steel,
    );
  }
  box(0, cap, 0, w, 0.079, 0.095, white);
  box(0, sill, 0, w, 0.052, 0.082, steelDark);
}
export function industryInterior(kit, floor, tile) {
  const group = visible(floor);
  if (!group.length) return [];
  for (const room of group)
    for (const item of room.fixtures)
      prop(
        fixtureFrame(kit, item, room.point, room.angle, item.index),
        item.type,
        room === production ? violet : room === controllers ? ink : screen,
      );
  const ids = group.map((r) => r.id);
  if (!floor.stacked) {
    tile(ids, {
      terrazzo: true,
      repeat: 1.946,
      rotation: group[0].angle,
      tint: 0x9c9b9e,
    });
    for (const wall of floor.walls || [])
      if (wall.industryPanel) panel(kit, wall);
  }
  return ids;
}
