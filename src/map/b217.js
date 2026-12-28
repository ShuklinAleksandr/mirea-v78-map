import { geoRoom as room } from "../data/b217.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
import { planFixture } from "./equipment-plan.js";
import {
  chair,
  ink,
  iron,
  porcelain,
  maple,
  cornflower,
} from "./interior-furniture.js";
import { arcTerminal } from "./situation-centre.js";

const visible = (f) =>
  f.geoLab && f.polygons.some((p) => p.id === room.id && p.geoLab);
const trim = 0xb6b9ba,
  screen = 0x5e88b1,
  glass = 0xaac6d0,
  lavender = 0x823c91;
export function geoPlan(floor) {
  return visible(floor) ? labFixturesPlan(room.fixtures) : null;
}
export function geoDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const p of room.fixtures) {
    const { w, d, rect, line, subframe, monitor } = planFixture(
      lines,
      room,
      p,
      p.index,
    );
    switch (p.type) {
      case "arc":
        rect(0, 0.29, 0.45, 0.436);
        line(-0.2, 0.456, 0.2, 0.456);
        rect(0, -0.045, 0.64, 0.19);
        for (const s of [-1, 0, 1])
          subframe(s * 0.414, s === 0 ? -0.455 : -0.37, s * 0.402).rect(
            0,
            0,
            0.412,
            0.066,
          );
        break;
      case "server":
        line(0.342, d / 2 - 0.133, w / 2 - 0.142, d / 2 - 0.133);
        line(w / 2 - 0.142, d / 2 - 0.133, w / 2 - 0.142, -d / 2 + 0.033);
        rect(0.178, -0.026, 0.689, 0.938);
        for (let i = -2; i <= 2; i++) line(-0.117, i * 0.163, 0.47, i * 0.163);
        break;
      case "lockers":
        for (let i = 1; i < 8; i++) {
          const x = w * (i / 8 - 0.5);
          line(x, -d / 2 + 0.018, x, d / 2 - 0.018);
        }
        break;
      case "display":
        rect(0, 0, w - 0.083, 0.087);
        for (const x of [-0.474, 0.474]) line(x, -0.25, x, 0.25);
        break;
      case "desk":
      case "table":
        rect(0, -0.324, w - 0.055, 0.779);
        rect(0, 0.491, 0.454, 0.434);
        if (p.type === "desk")
          for (const x of [-0.316, 0.316])
            monitor(x, -0.497, 0.535, 0.323, 0.395, 0.13);
        break;
      case "copier":
        rect(0, -0.037, 0.622, 0.468);
        line(-0.31, 0.102, 0.31, 0.102);
        break;
      case "touch":
        rect(0, 0, w - 0.134, d - 0.134);
        break;
      case "net":
        for (const t of [-1, 1]) {
          line(
            t * (w / 2 - 0.098),
            0.5 * d - 0.069,
            t * (w / 2 - 0.098),
            0.5 * d - 0.431,
          );
          line(
            t * (w / 2 - 0.098),
            -0.5 * d + 0.069,
            t * (w / 2 - 0.098),
            -0.5 * d + 0.431,
          );
        }
        line(-w / 2 + 0.098, -d / 2 + 0.069, w / 2 - 0.098, -d / 2 + 0.069);
        break;
      case "braced":
        rect(-w / 2 + 0.731, 0, 1.367, d - 0.074);
        rect(w / 2 - 0.377, 0, 0.669, d - 0.074);
        line(-w / 2 + 1.414, 0, w / 2 - 0.718, 0);
        break;
      case "column":
        line(-w * 0.4, -d * 0.4, w * 0.4, d * 0.4);
        line(w * 0.4, -d * 0.4, -w * 0.4, d * 0.4);
        break;
    }
  }
  return lines;
}

// Cropped partitions and the square mesh are visible from above. They
// carry no routing openings: the survey only confirms the room door.
function server({ box, w, d }) {
  const x = w / 2 - 0.037,
    z = d / 2 - 0.037;
  for (const u of [-x, -0.418, 0.346, x])
    box(u, 1.091, z, 0.059, 2.182, 0.058, trim);
  for (const v of [-z, 0]) box(x, 1.091, v, 0.059, 2.182, 0.058, trim);
  for (const h of [0.041, 2.147]) {
    box(0, h, z, w - 0.027, 0.062, 0.047, trim);
    box(x, h, 0, 0.048, 0.062, d - 0.022, trim);
  }
  box(0.338, 0.993, z - 0.037, 0.041, 0.271, 0.053, iron);
  box(0, 0.271, z, w - 0.055, 0.468, 0.018, glass);
  box(x, 0.271, 0, 0.02, 0.468, d - 0.045, glass);
  box(0.178, 0.97, -0.026, 0.689, 1.94, 0.938, iron);
  box(0.178, 0.98, 0.454, 0.611, 1.786, 0.027, ink);
  for (let i = 0; i < 9; i++) {
    box(0.178, 0.199 + i * 0.187, 0.473, 0.583, 0.012, 0.014, trim);
    box(
      0.397,
      0.246 + i * 0.187,
      0.473,
      0.039,
      0.024,
      0.015,
      i % 3 === 0 ? 0x62a0ec : 0x91ce9e,
    );
  }
}
function net({ box, w, d }) {
  const x = w / 2 - 0.069,
    z = d / 2 - 0.069;
  for (const a of [-x, x])
    for (const b of [-z, z]) box(a, 1.013, b, 0.049, 2.026, 0.049, porcelain);
  for (let i = 0; i <= 12; i++) {
    const h = 0.024 + i * 0.166;
    box(0, h, -z, w - 0.081, 0.012, 0.013, porcelain);
    box(x, h, 0, 0.014, 0.012, d - 0.082, porcelain);
  }
  for (let i = 1; i < 16; i++) {
    box(x * (i / 8 - 1), 1.01, -z, 0.012, 1.998, 0.014, porcelain);
    box(x, 1.01, z * (i / 8 - 1), 0.012, 1.998, 0.014, porcelain);
  }
}
function desk(frame, monitors) {
  const { w, box } = frame;
  box(0, 0.742, -0.324, w - 0.055, 0.06, 0.779, monitors ? maple : porcelain);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.138);
    if (monitors) {
      box(x, 0.351, -0.309, 0.065, 0.692, 0.715, maple);
      box(s * 0.317, 0.985, -0.512, 0.058, 0.452, 0.053, iron);
      box(s * 0.317, 1.109, -0.497, 0.556, 0.321, 0.047, iron);
      box(s * 0.317, 1.109, -0.468, 0.518, 0.283, 0.012, screen);
      box(s * 0.317, 0.788, -0.172, 0.391, 0.021, 0.131, ink);
    } else {
      box(x, 0.366, -0.338, 0.084, 0.701, 0.133, trim);
      box(x, 0.031, -0.315, 0.096, 0.06, 0.668, trim);
    }
  }
  chair(frame, 0, 0.491, 0, monitors ? ink : cornflower);
}
function furnish(kit, p) {
  const frame = fixtureFrame(kit, p, room.point, room.angle, p.index);
  const { w, d, box, beam } = frame;
  switch (p.type) {
    case "arc":
      arcTerminal(frame, { back: 0.037, radius: 0.599, casing: lavender });
      break;
    case "server":
      server(frame);
      break;
    case "net":
      net(frame);
      break;
    case "braced":
      box(-w / 2 + 0.731, 1.336, 0, 1.367, 2.672, d - 0.074, porcelain);
      box(w / 2 - 0.377, 1.336, 0, 0.669, 2.672, d - 0.074, porcelain);
      box(0, 2.529, 0, w - 0.048, 0.243, d - 0.064, porcelain);
      for (const s of [-1, 1]) {
        const x = 0.342 + s * 1.188,
          u = 0.342 + s * 0.116;
        beam([x, 0.091, 0], [u, 2.424, 0], 0.172, trim);
        beam([x, 0.091, 0.108], [u, 2.424, 0.108], 0.128, porcelain);
      }
      break;
    case "lockers":
      box(0, 0.92, -0.034, w - 0.024, 1.837, d - 0.071, trim);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 3; j++) {
          const x = w * ((i + 0.5) / 8 - 0.5),
            y = 0.383 + j * 0.578;
          box(x, y, d / 2 - 0.045, w / 8 - 0.014, 0.561, 0.039, 0xd3cfc5);
          box(x - 0.071, y - 0.121, d / 2 - 0.017, 0.029, 0.054, 0.021, iron);
        }
      break;
    case "display":
      for (const x of [-0.474, 0.474]) {
        box(x, 0.587, 0, 0.057, 1.149, 0.057, iron);
        box(x, 0.068, 0, 0.061, 0.092, 0.524, iron);
      }
      box(0, 1.253, 0, w - 0.083, 0.827, 0.076, ink);
      box(0, 1.253, 0.041, w - 0.147, 0.759, 0.012, screen);
      break;
    case "desk":
    case "table":
      desk(frame, p.type === "desk");
      break;
    case "column":
      box(0, 1.336, 0, w - 0.022, 2.672, d - 0.022, porcelain);
      break;
    case "touch":
      box(0, 0.229, 0, 0.444, 0.451, 0.926, ink);
      box(0, 0.533, 0, w - 0.035, 0.167, d - 0.048, ink);
      box(0, 0.624, 0, w - 0.134, 0.018, d - 0.134, screen);
      break;
    case "copier":
      box(0.023, 0.356, -0.027, 0.639, 0.694, 0.596, porcelain);
      box(0.023, 0.743, -0.027, 0.657, 0.079, 0.591, iron);
      box(0.023, 0.837, -0.027, 0.662, 0.103, 0.621, trim);
      box(0.023, 0.924, -0.027, 0.551, 0.091, 0.427, porcelain);
      break;
  }
}
export function geoInterior(kit, floor, tile) {
  if (!visible(floor)) return [];
  for (const p of room.fixtures) furnish(kit, p);
  if (!floor.stacked)
    tile([room.id], { repeat: 4.9, tint: 0xd9d7d1, rotation: room.angle });
  return [room.id];
}
