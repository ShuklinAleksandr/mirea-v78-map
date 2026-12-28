// Stromynka 046–050. The two rows of rigs face different axes.
// The floor channel follows the gaps between machines. It is flush,
// never a curb and not an additional edge on the walking graph.
import { planFixture } from "./equipment-plan.js";
import { vrRoom as r, vrBay, vrGate, rigs } from "../data/stromynka-vr.js";
import {
  localFrame,
  porcelain as paper,
  iron,
  ink,
} from "./interior-furniture.js";
import {
  cupboard,
  labFixturesPlan,
  fixtureFrame,
  labLaptop,
} from "./lab-furniture.js";
const active = (f) =>
  f?.vrBay && f.polygons.some((a) => a.id === vrBay && a.vrBay);
const black = 0x191c25,
  blue = 0x148dc5,
  coal = 0x343646,
  oak = 0xad7649,
  walnut = 0x80502f,
  metal = 0xa7b0b2;
export function vrBayPlan(f) {
  if (!active(f)) return null;
  return labFixturesPlan(
    r.fixtures.filter((o) => !["seat", "sensor", "radiator"].includes(o.type)),
  );
}
function platform({ box, round, beam }) {
  round(0, 0.066, 0, 0.615, 0.132, black);
  round(0, 0.142, 0, 0.582, 0.033, iron);
  round(0, 0.169, 0, 0.543, 0.032, coal);
  round(0, 0.176, 0, 0.36, 0.031, 0x41404a);
  for (const i of [-1, 1]) {
    const x = 0.454 * i;
    box(x, 0.227, -0.264, 0.101, 0.124, 0.194, black);
    beam([x, 0.253, -0.26], [0, 1.12, -0.471], 0.069, black);
    beam([x, 0.221, 0.313], [0.089 * i, 0.868, -0.398], 0.055, coal);
    box(x, 0.165, 0.254, 0.059, 0.044, 0.085, blue);
    beam([0.025 * i, 1.221, -0.333], [0.178 * i, 1.009, 0.122], 0.047, black);
    box(0.154 * i, 0.994, 0.082, 0.084, 0.162, 0.148, coal);
  }
  box(0, 0.853, -0.482, 0.178, 1.41, 0.148, black);
  box(0, 1.358, -0.452, 0.316, 0.428, 0.202, coal);
  box(0, 1.352, -0.56, 0.248, 0.041, 0.018, blue);
  box(0, 1.553, -0.356, 0.271, 0.126, 0.184, black);
  box(0, 1.561, -0.248, 0.215, 0.085, 0.044, 0x443c6e);
  box(0, 1.002, -0.116, 0.38, 0.096, 0.112, black);
  // Narrow metal rim around the dark deck and the support harness,
  // visible at ankle and waist level in strominka-046 and 049.
  for (let j = 0; j < 20; j++) {
    const a = (Math.PI * j) / 10,
      b = (Math.PI * (j + 1)) / 10;
    beam(
      [0.561 * Math.cos(a), 0.178, 0.561 * Math.sin(a)],
      [0.561 * Math.cos(b), 0.178, 0.561 * Math.sin(b)],
      0.014,
      metal,
    );
  }
  for (const s of [-1, 1]) {
    beam([0.172 * s, 1.008, -0.124], [0.219 * s, 1.006, 0.041], 0.054, coal);
    beam([0.21 * s, 1.016, 0.031], [0.122 * s, 0.764, -0.027], 0.032, black);
    box(s * 0.131, 1.018, 0.137, 0.085, 0.092, 0.033, black);
    box(s * 0.094, 1.573, -0.234, 0.076, 0.049, 0.034, 0x293073);
  }
}
function desk({ box, w, d }) {
  box(0, 0.732, 0, w, 0.054, d, oak);
  for (const k of [-1, 1])
    box(k * (w / 2 - 0.052), 0.36, 0, 0.034, 0.718, d - 0.062, walnut);
  box(0, 0.472, 0.098 - d / 2, w - 0.13, 0.299, 0.031, oak);
}
function monitor({ box }, x, z, color = 0x4c5d6e) {
  box(x, 0.857, z, 0.052, 0.203, 0.054, iron);
  box(x, 1.081, z, 0.507, 0.322, 0.041, black);
  box(x, 1.081, z + 0.022, 0.48, 0.289, 0.009, color);
  box(x, 0.785, z + 0.257, 0.348, 0.033, 0.122, coal);
}
function camera({ box, beam }) {
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    beam(
      [0.19 * Math.sin(a), 0.017, 0.19 * Math.cos(a)],
      [0, 0.417, 0],
      0.022,
      black,
    );
  }
  box(0, 1.262, 0, 0.022, 1.747, 0.022, iron);
  box(0, 2.104, 0, 0.105, 0.112, 0.087, black);
  box(0, 2.114, 0.049, 0.067, 0.042, 0.016, coal);
}
function facing({ type, index: i }) {
  return type === "platform"
    ? Math.atan2(rigs[i][2], rigs[i][3])
    : type === "console"
      ? -Math.PI / 2
      : type === "scale" || type === "cupboard"
        ? Math.PI / 2
        : type === "seat"
          ? (i * Math.PI) / 2
          : type === "pc" || type === "sample"
            ? Math.PI
            : 0;
}
export function vrBayDetail(floor) {
  const lines = [];
  if (!active(floor)) return lines;
  for (const a of r.fixtures) {
    const { w, line, circle, rect, monitor } = planFixture(
      lines,
      r,
      a,
      facing(a),
    );
    switch (a.type) {
      case "platform":
        circle(0, 0, 0.543);
        // The upright is opposite the access step, different on each rig.
        rect(0, -0.43, 0.284, 0.135);
        for (const s of [-1, 1]) line(s * 0.089, -0.36, s * 0.32, 0.19);
        break;
      case "console":
        for (let i = 0; i < 4; i++)
          monitor(
            w * ((i + 0.5) / 4 - 0.5),
            -0.126,
            0.925,
            0.264,
            0.371,
            0.129,
          );
        break;
      case "pc":
        for (const s of [-1, 1]) {
          monitor(s * 0.311, -0.22, 0.507, 0.257, 0.348, 0.122);
          rect(s * 0.468, 0.386, 0.216, 0.331);
        }
        break;
      case "work":
      case "display":
        monitor(0, -0.126, 0.507, 0.257, 0.348, 0.122);
        break;
      case "sample":
        for (let j = -2; j <= 2; j++) {
          circle(j * 0.191, 0.006, 0.062);
          rect(j * 0.183, -0.131, 0.115, 0.091);
        }
        break;
      case "scale":
        monitor(-0.296, -0.143, 0.507, 0.257, 0.348, 0.122);
        circle(0.277, 0.013, 0.234);
        break;
    }
  }
  return lines;
}
function furnish(kit, a) {
  const { type } = a;
  const f = fixtureFrame(kit, a, r.point, r.angle, facing(a));
  const { box, w, d, round } = f;
  switch (type) {
    case "platform":
      return platform(f);
    case "ramp":
      box(0, 0.068, 0, w, 0.136, d, black);
      box(0, 0.142, 0, w - 0.033, 0.016, d - 0.029, coal);
      break;
    case "sensor":
      return camera(f);
    case "seat":
      box(0, 0.446, 0, w, 0.056, d, coal);
      box(0, 0.67, d / 2 - 0.022, w - 0.018, 0.384, 0.047, black);
      for (const k of [-1, 1])
        box(k * (0.5 * w - 0.035), 0.218, 0, 0.029, 0.438, d - 0.044, iron);
      break;
    case "cupboard":
      return cupboard(f, 1.968, 2, 0xb7bfbe, true);
    case "radiator":
      box(0, 0.311, 0, w - 0.051, 0.414, d - 0.036, metal);
      for (let j = 0; j < 12; j++)
        box(
          ((j - 5.5) / 12) * (w - 0.064),
          0.319,
          -d / 2,
          0.052,
          0.408,
          0.022,
          paper,
        );
      break;
    case "console":
      desk(f);
      for (let j = 0; j < 4; j++) {
        const u = w * ((j + 0.5) / 4 - 0.5);
        box(u, 0.986, -0.126, 0.925, 0.483, 0.077, black);
        box(
          u,
          1.008,
          -0.082,
          0.886,
          0.421,
          0.015,
          j < 2 ? 0xd4b6c1 : 0xe9dee6,
          0,
          "light",
        );
        box(u, 0.771, 0.138, 0.371, 0.038, 0.129, ink);
        box(u - 0.339, 0.255, -0.071, 0.243, 0.492, 0.423, black);
        box(u - 0.339, 0.327, 0.15, 0.148, 0.023, 0.023, blue);
        if (j === 1) labLaptop(f, u + 0.279, 0.77, 0.107, 0xacc9dc);
      }
      break;
    case "pc":
      desk(f);
      for (const j of [-1, 1]) {
        monitor(f, j * 0.311, -0.22);
        box(j * 0.468, 0.979, 0.386, 0.216, 0.44, 0.331, black);
        box(j * 0.468, 1.025, 0.562, 0.123, 0.068, 0.025, iron);
      }
      box(0.232, 0.804, 0.073, 0.264, 0.07, 0.175, paper);
      break;
    case "sample":
      desk(f);
      box(0, 0.785, 0, w - 0.054, 0.05, d - 0.076, paper);
      for (let j = -2; j <= 2; j++) {
        round(j * 0.191, 0.852, 0.006, 0.062, 0.1, j === -1 ? blue : 0xd54d3d);
        box(
          j * 0.183,
          0.854,
          -0.131,
          0.115,
          0.104,
          0.091,
          j % 2 ? gold : 0x9d3e2d,
        );
      }
      break;
    case "scale":
      desk(f);
      monitor(f, -0.296, -0.143);
      round(0.277, 0.808, 0.013, 0.234, 0.089, 0x30478e);
      break;
    default:
      desk(f);
      monitor(f, 0, -0.126, type === "work" ? 0x383f4f : 0x9c5e52);
      if (type === "work") {
        round(0.162, 0.272, -0.084, 0.082, 0.516, 0xba3833);
        box(0.169, 0.555, -0.084, 0.113, 0.051, 0.056, coal);
      }
  }
}
const gold = 0xe0a137;
export function vrBayInterior(kit, f, tile, details) {
  if (!active(f)) return [];
  const small = details.fittings();
  for (const a of r.fixtures) furnish(small, a);
  const { box, beam } = localFrame(kit, ...r.origin, r.angle);
  const fine = localFrame(small, ...r.origin, r.angle);
  // Three unequal reveals along a single line of glazing. Keep the
  // central window free of furniture above the radiator.
  const depth = 7.475,
    linen = 0xefe9dc;
  let left = 0;
  for (const x of [2.499, 4.524, 6.553]) {
    const gap = x - 0.64 - left;
    box(left + gap / 2, 1.65, depth - 0.001, gap, 1.55, 0.137, linen);
    box(x, 1.644, depth, 1.279, 1.552, 0.016, 0x92b7bd, 0, "glass");
    box(x, 0.88, depth - 0.117, 1.347, 0.058, 0.327, paper);
    for (const k of [-1, 0, 1])
      box(x + k * 0.633, 1.637, depth - 0.027, 0.048, 1.536, 0.113, paper);
    box(x, 1.886, depth - 0.023, 1.284, 0.052, 0.11, paper);
    left = x + 0.64;
  }
  box(
    (7.359 + left) / 2,
    1.65,
    depth - 0.011,
    7.359 - left,
    1.55,
    0.131,
    linen,
  );
  box(3.681, 2.411, depth - 0.023, 7.36, 0.097, 0.119, linen);
  box(0.113, 1.832, 2.819, 0.068, 0.916, 1.496, black);
  box(0.153, 1.832, 2.819, 0.015, 0.849, 1.427, 0x8cb5c7);
  box(0.162, 1.839, 2.819, 0.009, 0.268, 1.422, 0xc0e2e8, 0, "light");
  for (const x of [0.101, 7.267])
    box(x, 0.858, 3.717, 0.036, 0.078, 7.34, paper);
  const opening = f.doors.find((d) => d.id === vrGate);
  if (opening) {
    const [a, b] = [opening.a, opening.b];
    const u = Math.hypot(
        (a[0] + b[0]) / 2 - r.origin[0],
        (a[1] + b[1]) / 2 - r.origin[1],
      ),
      width = Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const s of [-1, 1]) {
      const x = u + (s * width) / 2;
      box(x + s * 0.014, 1.046, 0, 0.051, 2.093, 0.165, iron);
      box(x + s * 0.058, 1.069, 0.093, 0.044, 2.142, 0.022, metal);
    }
    box(u, 2.117, 0, width + 0.087, 0.059, 0.17, iron);
    for (const x of [1.874, 2.138, 2.398])
      fine.box(x, 1.407, 0.103, 0.22, 0.306, 0.02, paper);
    fine.box(2.404, 1.787, 0.11, 0.235, 0.259, 0.039, 0xb54b48);
    fine.box(2.404, 1.769, 0.136, 0.207, 0.196, 0.025, paper);
  }
  // Cable channels and suspended leads in front of the monitor bank.
  box(4.124, 0.016, 4.13, 0.052, 0.017, 5.653, 0x705646);
  for (const [x, z, j, k] of rigs) {
    const b = x + (j || 1) * 0.84;
    box(
      (b + 4.124) / 2,
      0.016,
      z + k * 0.883,
      Math.abs(4.124 - b),
      0.014,
      0.042,
      0x705646,
    );
    if (j === 0) continue;
    beam([7.184, 1.316, z], [7.031, 2.307, z], 0.016, black);
    beam([7.031, 2.307, z], [6.128, 2.112, z - 0.171], 0.016, black);
    beam([6.128, 2.112, z - 0.171], [x + 0.204, 1.612, z], 0.016, black);
  }
  tile([vrBay], {
    terrazzo: true,
    tint: 0xd2c7a6,
    dark: 0x908065,
    repeat: 1.689,
  });
  return [vrBay];
}
