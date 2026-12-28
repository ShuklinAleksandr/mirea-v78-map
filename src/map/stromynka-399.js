// 051–053. Save draw calls by making the translucent-looking blinds
// from light, alternating opaque slats in the common furniture batch.
import { forensicRoom as r } from "../data/stromynka-399.js";
import {
  localFrame,
  porcelain as paper,
  iron,
  ink,
} from "./interior-furniture.js";
import { planFixture } from "./equipment-plan.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
const wood = 0xbe8049,
  ash = 0xd6a164,
  side = 0x87542f,
  seat = 0x323340,
  blue = 0x33557e,
  metal = 0x9ca6a8;
const active = (f) =>
  f?.forensicRoom && f.polygons.some((p) => p.id === r.id && p.sLab);
export function forensicPlan(f) {
  if (!active(f)) return null;
  return labFixturesPlan(
    r.fixtures.filter((o) => !["chair", "heat"].includes(o.type)),
  );
}
export function forensicDetail(floor) {
  const lines = [];
  if (!active(floor)) return lines;
  for (const a of r.fixtures) {
    const { w, d, monitor, rect, circle, line } = planFixture(
      lines,
      r,
      a,
      ((a.index || 0) * Math.PI) / 2,
    );
    switch (a.type) {
      case "teacher":
        monitor(-0.173, 0, 0.536, -0.174, 0.427, 0.136);
        break;
      case "scope":
        for (const x of [-0.218, 0.218]) rect(x, 0, 0.243, 0.294);
        break;
      case "rack":
        circle(0, 0, 0.187);
        break;
      case "files":
        line(0, -d / 2, 0, d / 2);
        break;
      case "bench":
        if (a.index === 1) rect(-w / 2 + 0.307, -0.012, 0.534, 0.437);
        break;
      case "lectern":
        rect(-0.4, -0.053, 0.223, 0.173);
        break;
    }
  }
  return lines;
}
function desk({ w, d, box }, tone = ash) {
  box(0, 0.739, 0, w, 0.038, d, tone);
  box(0, 0.482, -d / 2 + 0.102, w - 0.03, 0.401, 0.034, wood);
  for (const sign of [-1, 1])
    box(sign * (w / 2 - 0.046), 0.367, 0, 0.039, 0.717, d - 0.037, side);
}
function display({ box, w, d }) {
  box(0, 1.012, -0.025, w, 1.971, d - 0.05, side);
  for (let j = 0; j < 2; j++) {
    const x = ((j - 0.5) * w) / 2;
    box(x, 0.419, d / 2 - 0.021, w / 2 - 0.013, 0.738, 0.041, wood);
    box(x, 1.38, d / 2 - 0.024, w / 2 - 0.018, 1.165, 0.038, 0x353837);
    for (let k = 0; k < 2; k++) {
      box(x, 0.82 + 0.527 * k, d / 2, w / 2 - 0.014, 0.019, 0.014, side);
      for (let l = -1; l <= 1; l++)
        box(
          x + (l * w) / 8,
          1.008 + 0.527 * k,
          d / 2 - 0.001,
          w * 0.093,
          0.347,
          0.015,
          [metal, iron, ink][l + 1],
        );
    }
  }
}
function furnish(kit, a) {
  const { type, index = 0 } = a;
  const f = fixtureFrame(kit, a, r.point, r.angle, (index * Math.PI) / 2);
  const { box, beam, round, w, d } = f;
  switch (type) {
    case "chair":
      box(0, 0.464, 0, w, 0.049, d, seat);
      box(0, 0.697, d / 2 - 0.026, w - 0.023, 0.355, 0.053, seat);
      for (const i of [-1, 1])
        box(i * (w / 2 - 0.037), 0.224, 0, 0.026, 0.441, d - 0.023, ink);
      return;
    case "double":
    case "single":
      return desk(f);
    case "files":
      return display(f);
    case "lectern":
      box(0, 0.37, -0.081, w - 0.172, 0.74, d - 0.21, side);
      box(0, 0.755, 0, w, 0.061, d, wood);
      box(-0.4, 0.829, -0.053, 0.223, 0.086, 0.173, seat);
      box(-0.398, 0.881, -0.104, 0.219, 0.055, 0.083, iron);
      return;
    case "bench":
      desk(f);
      for (const k of [-0.24, 0, 0.24])
        box(k * w, 0.353, 0, 0.034, 0.69, d - 0.064, side);
      if (index === 1) {
        box(-w / 2 + 0.307, 0.792, -0.012, 0.534, 0.061, 0.437, seat);
        for (const dx of [-0.128, 0.128]) {
          box(-w / 2 + 0.297 + dx, 1.124, -0.023, 0.022, 0.608, 0.023, metal);
          box(-w / 2 + 0.299 + dx, 1.311, 0.092, 0.03, 0.034, 0.217, iron);
        }
        beam(
          [-w / 2 + 0.167, 1.112, 0.095],
          [-w / 2 + 0.41, 1.324, 0.095],
          0.034,
          iron,
        );
      }
      return;
    case "teacher":
      desk(f, wood);
      box(-0.175, 0.891, 0, 0.069, 0.29, 0.097, seat);
      box(-0.173, 1.106, 0, 0.536, 0.332, 0.048, seat);
      box(-0.172, 1.118, -0.026, 0.497, 0.267, 0.015, iron);
      box(-0.184, 0.78, -0.174, 0.427, 0.032, 0.136, iron);
      return;
    case "rack":
      round(0, 0.069, 0, 0.187, 0.043, seat);
      round(0, 0.921, 0, 0.021, 1.728, seat);
      for (let i = 0; i < 6; i++) {
        const theta = (i * Math.PI) / 3,
          a = 0.161 * Math.cos(theta),
          b = 0.161 * Math.sin(theta);
        beam([0, 1.551, 0], [a, 1.713, b], 0.021, seat);
        beam([a, 1.713, b], [a, 1.807, b], 0.02, seat);
      }
      return;
    case "audio":
      box(0, 0.762, 0, w, 1.51, d, wood);
      box(0, 1.693, 0, w - 0.076, 0.349, 0.365, seat);
      for (const x of [-0.19, 0, 0.19])
        box(x, 1.701, 0.187, 0.116, 0.186, 0.018, iron);
      return;
    case "heat":
      box(0, 0.393, 0, w, 0.637, d, metal);
      for (let j = 0; j < 7; j++)
        box(0, 0.126 + j * 0.084, -d / 2, w, 0.046, 0.023, paper);
      return;
    case "scope":
      desk(f, side);
      for (const x of [-0.218, 0.218]) {
        box(x, 0.783, 0, 0.243, 0.049, 0.294, paper);
        box(x, 0.926, -0.041, 0.09, 0.296, 0.092, paper);
        box(x, 0.877, 0.044, 0.198, 0.036, 0.101, seat);
        for (const i of [-1, 1])
          beam(
            [x + 0.035 * i, 1.02, 0],
            [x + 0.035 * i, 1.148, 0.109],
            0.043,
            seat,
          );
      }
      return;
    case "dummy": {
      const coverall = 0x203b8d;
      box(0, 0.433, 0, 0.427, 0.083, 0.446, seat);
      for (const x of [-0.186, 0.186])
        box(x, 0.219, 0, 0.029, 0.438, 0.392, ink);
      box(0, 0.743, -0.114, 0.331, 0.503, 0.202, coverall);
      for (const i of [-1, 1]) {
        const x = i * 0.108;
        beam([x, 0.524, -0.072], [x, 0.465, 0.17], 0.136, coverall);
        beam([x, 0.46, 0.17], [x, 0.089, 0.224], 0.096, coverall);
        beam(
          [i * 0.168, 0.886, -0.092],
          [i * 0.214, 0.54, 0.026],
          0.095,
          coverall,
        );
        box(x, 0.063, 0.245, 0.111, 0.093, 0.105, ink);
      }
      round(0, 1.091, -0.099, 0.123, 0.23, coverall);
      box(0, 1.087, 0.015, 0.135, 0.141, 0.032, paper);
      return;
    }
  }
}
export function forensicInterior(kit, f, tile, details) {
  if (!active(f)) return [];
  const small = details.fittings();
  for (const a of r.fixtures) furnish(small, a);
  const { box, beam } = localFrame(small, ...r.origin, r.angle);
  // Dark doorway and screen seen from the desks. Do not fill the passage.
  box(1.947, 1.861, 0.119, 1.593, 1.224, 0.064, paper);
  box(1.947, 2.489, 0.117, 1.671, 0.07, 0.092, seat);
  box(1.947, 1.253, 0.134, 1.644, 0.031, 0.072, ink);
  for (const k of [-1, 1])
    box(3.382 + k * 0.419, 1.011, 0.033, 0.055, 2.027, 0.179, side);
  box(3.382, 2.045, 0.033, 0.89, 0.087, 0.179, side);
  box(4.034, 1.668, 0.141, 0.271, 0.203, 0.083, paper);
  box(4.034, 1.688, 0.187, 0.241, 0.077, 0.022, iron);
  box(4.035, 2.138, 0.118, 0.043, 0.773, 0.049, ink);
  // Narrow and wide window. Central pier has a chart below a split AC.
  box(3.578, 1.737, 6.807, 0.978, 1.862, 0.147, 0xeee7d8);
  box(3.556, 2.433, 6.653, 0.889, 0.316, 0.231, paper);
  box(3.556, 2.34, 6.529, 0.787, 0.068, 0.018, iron);
  box(3.562, 1.616, 6.704, 0.834, 1.139, 0.023, blue);
  for (let j = 0; j < 4; j++)
    box(
      3.56,
      1.219 + 0.225 * j,
      6.685,
      0.777,
      0.176,
      0.022,
      j % 2 ? 0xefeadc : 0xbac7cd,
    );
  for (const [x, w, count] of [
    [1.586, 3.012, 29],
    [4.904, 1.681, 16],
  ]) {
    box(x, 1.778, 6.807, w, 1.787, 0.042, 0xabc0cd);
    box(x, 0.892, 6.689, w, 0.061, 0.302, paper);
    for (let i = 0; i < count; i++)
      box(
        x + w * ((i + 0.5) / count - 0.5),
        1.797,
        6.661,
        (w * 0.95) / count,
        1.702,
        0.018,
        i % 3 ? 0xe4e1d7 : 0xd5d3cf,
        0.357,
      );
  }
  // Wood and glass display on the left. Poster boards opposite.
  box(0.18, 2.086, 3.689, 0.221, 0.44, 3.997, side);
  for (let i = 0; i < 5; i++) {
    const z = 2.073 + 0.802 * i;
    box(0.294, 2.086, z, 0.021, 0.389, 0.775, 0x8e8476);
    for (let j = 0; j < 4; j++)
      box(
        0.308,
        2.051,
        z + 0.108 * j - 0.183,
        0.013,
        0.284,
        0.086,
        [paper, ink, wood, blue][(j + i) % 4],
        0,
        "stone",
        j === 1 ? 0.108 : 0,
      );
  }
  for (const [x, z, n] of [
    [0.132, 2.928, 2],
    [5.743, 1.756, 4],
  ]) {
    for (let j = 0; j < n; j++) {
      const u = z + (x > 3 ? 1.013 : 1.482) * j;
      box(x, 1.503, u, 0.048, 0.883, 0.929, j % 3 === 0 ? blue : wood);
      box(
        x + (x > 3 ? -0.034 : 0.034),
        1.437,
        u,
        0.022,
        0.706,
        0.856,
        j % 3 === 0 ? 0xc1cfda : 0xede0c0,
      );
      for (let m = -1; m <= 1; m++)
        box(
          x + (x > 3 ? -0.048 : 0.048),
          1.41 + m * 0.203,
          u,
          0.012,
          0.06,
          0.747,
          metal,
        );
    }
  }
  // The projector is above head height, not a blocking floor object.
  box(1.93, 2.218, 3.994, 0.321, 0.155, 0.264, paper);
  box(1.857, 2.206, 3.852, 0.096, 0.082, 0.041, ink);
  beam([1.93, 2.239, 3.994], [1.93, 2.635, 3.994], 0.043, metal);
  tile([r.id], {
    terrazzo: true,
    tint: 0xd3c49d,
    dark: 0xb3a67e,
    repeat: 1.947,
  });
  return [r.id];
}
