// 112 has red trays of scopes, 114 has soldering posts with black extraction
// arms. The worktops, chairs, reveals and wall returns share the route guard.
import {
  instrumentRooms as rooms,
  instrumentDoors as doors,
} from "../data/stromynka-instruments.js";
import {
  localFrame,
  porcelain as paper,
  iron,
  ink,
} from "./interior-furniture.js";
import { planFixture } from "./equipment-plan.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
const frame = 0x9fa7ad,
  wire = 0x343a42,
  red = 0xb83938,
  black = 0x23252c,
  ash = 0xe6e1d6,
  plaster = 0xe8e3d8;
const active = (r, f) =>
  f?.instruments && f.polygons.some((p) => p.id === r.id && p.sLab);
export function instrumentPlan(f) {
  if (!f?.instruments) return null;
  return labFixturesPlan(
    rooms
      .filter((r) => active(r, f))
      .flatMap((r) =>
        r.fixtures.filter((o) => !["seat", "bin"].includes(o.type)),
      ),
  );
}

export function instrumentDetail(floor) {
  const lines = [];
  for (const [i, r] of rooms.entries()) {
    if (!active(r, floor)) continue;
    for (const o of r.fixtures) {
      if (o.type !== "rack") continue;
      const { turn = 0, count } = o.index;
      const { line, rect, monitor, w } = planFixture(
        lines,
        r,
        o,
        (turn * Math.PI) / 2,
      );
      for (let j = 0; j < count; j++) {
        const u = ((j + 0.5 - count / 2) * w) / count;
        if (!i) monitor(u, -0.09, 0.443, 0.259, 0.382, 0.148);
        else {
          const x = u + (j % 2 ? -0.118 : 0.118);
          rect(u, -0.175, 0.296, 0.212);
          line(u, -0.069, x, 0.19);
          rect(x, 0.237, 0.129, 0.113);
        }
      }
    }
  }
  return lines;
}

function bank({ box, beam, w, d }, count, extract) {
  const wide = w / count;
  for (const [h, depth, v] of [
    [0.745, d, 0],
    [1.41, 0.331, -0.173],
    [1.758, 0.368, -0.15],
  ]) {
    box(0, h, v, w, 0.042, depth, paper);
    box(0, h, v + depth / 2, w, 0.034, 0.014, red);
  }
  for (let i = 0; i <= count; i += 2) {
    const u = (i - count / 2) * (wide - 0.013);
    box(u, 0.91, -d / 2 + 0.033, 0.043, 1.786, 0.05, frame);
    box(u, 0.375, d / 2 - 0.053, 0.039, 0.726, 0.048, frame);
    box(u, 0.045, 0, 0.038, 0.053, d - 0.045, iron);
    if (i < count)
      box(
        u + wide - 0.01,
        1.074,
        -d / 2 + 0.042,
        wide * 2 - 0.08,
        0.598,
        0.021,
        0xc0c5c6,
      );
  }
  for (let j = 0; j < count; j++) {
    const u = wide * (j + 0.5 - count / 2);
    if (extract) {
      const x = u + (j % 2 ? -0.118 : 0.118);
      if (j % 2 === 0) {
        box(u, 0.963, -0.109, 0.23, 0.391, 0.341, ash);
        box(u, 1.124, 0.068, 0.168, 0.044, 0.017, black);
      } else {
        box(u, 0.993, -0.127, 0.211, 0.432, 0.361, wire);
        box(u, 0.795, 0.126, 0.343, 0.034, 0.186, 0x3461a5);
      }
      const p = [u, 1.154, -0.118],
        q = [x, 1.37, 0.016],
        v = [x, 1.304, 0.19],
        m = [x, 1.134, 0.236];
      beam(p, q, 0.064, black);
      beam(q, v, 0.065, wire);
      beam(v, m, 0.064, black);
      box(x, 1.114, 0.237, 0.129, 0.072, 0.113, black);
      box(u, 1.524, -0.175, 0.296, 0.183, 0.212, 0x797e80);
      box(u, 1.527, -0.061, 0.17, 0.087, 0.015, ink);
    } else {
      box(u, 0.951, -0.09, 0.064, 0.326, 0.087, wire);
      box(u, 1.081, -0.09, 0.443, 0.276, 0.061, black);
      box(u, 1.086, -0.056, 0.412, 0.234, 0.014, ink);
      box(u, 0.786, 0.169, 0.382, 0.026, 0.148, wire);
      box(u, 1.536, -0.198, 0.271, 0.205, 0.251, frame);
      box(u - 0.036, 1.534, -0.065, 0.134, 0.127, 0.016, 0x576a75);
      box(u + 0.081, 1.534, -0.059, 0.063, 0.118, 0.023, paper);
      box(u, 1.849, -0.142, 0.362, 0.151, 0.263, j % 2 ? red : 0x51639d);
      box(u, 1.842, -0.006, 0.169, 0.071, 0.013, paper);
    }
    box(u, 1.705, -0.042, 0.4, 0.031, 0.072, 0xe4eff7);
  }
}
function furniture(kit, r, o, extract) {
  const { turn = 0, count } = o.index || {};
  const f = fixtureFrame(kit, o, r.point, r.angle, (turn * Math.PI) / 2);
  const { box, round, w, d } = f;
  switch (o.type) {
    case "rack":
      return bank(f, count, extract);
    case "seat":
      box(0, 0.438, 0, w, 0.071, d, wire);
      box(0, 0.68, 0.149, w - 0.031, 0.437, 0.055, black);
      box(0, 0.239, 0, 0.051, 0.396, 0.063, iron);
      box(0, 0.076, 0, w, 0.038, 0.034, iron);
      box(0, 0.071, 0, 0.038, 0.038, d, iron);
      return;
    case "return":
      box(0, 1.234, 0, w, 2.437, d, plaster);
      box(0, 0.075, d / 2, w, 0.094, 0.035, 0x998474);
      box(0, 0.796, d / 2, w, 0.054, 0.021, paper);
      return;
    case "drawers":
      box(0, 0.443, 0, w - 0.032, 0.826, d - 0.036, frame);
      for (let i = 0; i < 3; i++) {
        box(
          0,
          0.19 + 0.26 * i,
          d / 2 - 0.041,
          w - 0.055,
          0.239,
          0.062,
          0xaab5bd,
        );
        box(0, 0.246 + 0.26 * i, d / 2 - 0.01, 0.156, 0.033, 0.03, iron);
      }
      return;
    case "fire":
      round(0, 0.26, 0, 0.082, 0.448, red);
      box(0, 0.506, 0, 0.127, 0.05, 0.06, wire);
      return;
    case "bin":
      round(0, 0.196, 0, 0.111, 0.33, black);
      return;
  }
}
function shell(kit, r, i) {
  const { box } = localFrame(kit, ...r.origin, r.angle);
  const { a, b, opening, centre } = doors[i],
    dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const w = dist(a, b),
    d = i ? 6.065 : 6.094,
    z = i ? 0.697 : 0.768,
    x = dist(centre, a),
    span = dist(opening.a, opening.b),
    edge = i ? 0x62422a : 0xc2b4a1;
  for (const s of [-1, 1]) {
    box(x + s * (span / 2 + 0.037), 1.054, 0.031, 0.069, 2.081, 0.19, edge);
    box(
      w / 2 + s * (w / 2 - 0.099),
      0.745,
      (d + z) / 2,
      0.051,
      0.068,
      d - z,
      paper,
    );
  }
  box(x, 2.099, 0.028, span + 0.139, 0.077, 0.201, edge);
  box(i ? 2.45 : 2.912, 2.358, z / 2, i ? 1.755 : 1.591, 0.184, z, plaster);
  box(x, 0.02, 0.088, span, 0.021, 0.089, i ? 0x895d3a : 0xb1a697);
  if (i) {
    box(4.203, 1.531, z + 0.055, 1.685, 1.286, 0.081, frame);
    box(4.203, 1.543, z + 0.104, 1.623, 1.211, 0.026, paper);
    box(4.21, 0.913, z + 0.147, 1.301, 0.043, 0.144, frame);
    box(4.909, 2.253, z + 0.264, 0.42, 0.16, 0.437, paper);
    box(4.86, 2.246, z + 0.49, 0.122, 0.069, 0.023, ink);
  }
  for (const k of [-1, 1]) {
    const m = w / 2 + k * w * 0.265,
      sw = w * 0.322;
    box(m, 1.664, d - 0.042, sw, 1.618, 0.063, 0xa4c5d5);
    for (const s of [-1, 0, 1])
      box(m + (s * sw) / 2, 1.688, d - 0.085, 0.05, 1.625, 0.066, paper);
    box(m, 2.019, d - 0.127, sw, 0.926, 0.032, 0xdbdbd7);
    box(m, 1.537, d - 0.132, sw, 0.058, 0.033, frame);
    box(m, 0.867, d - 0.147, sw + 0.095, 0.063, 0.269, paper);
  }
  const half = w * 0.104;
  box(w * 0.5, 1.659, d - 0.05, half * 2, 1.657, 0.117, plaster);
  for (const u of [0.052, 0.948])
    box(u * w, 1.659, d - 0.05, half, 1.657, 0.11, plaster);
  box(x - 0.704, 0.023, 2.991, 0.027, 0.014, 4.496, i ? 0x856042 : 0x716447);
  box(x - 0.347, 0.026, 3.911, 0.731, 0.013, 0.028, i ? 0x856042 : 0x716447);
}
export function instrumentsInterior(f, tile, details) {
  if (!f?.instruments) return [];
  const kit = details.fittings(),
    ids = [];
  for (const [i, r] of rooms.entries()) {
    if (!active(r, f)) continue;
    for (const o of r.fixtures) furniture(kit, r, o, i);
    shell(kit, r, i);
    tile(
      [r.id],
      i
        ? { planks: true, tint: 0xe9c99e, dark: 0x965c38, repeat: 1.334 }
        : { terrazzo: true, tint: 0xbab6a2, dark: 0x8c816b, repeat: 1.75 },
    );
    ids.push(r.id);
  }
  return ids;
}
