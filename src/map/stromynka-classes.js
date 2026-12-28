// The camera sees two similar mint-green classrooms on opposite sides
// of one gallery, and a yellow electronics lab. A low closed wall on the
// window side keeps the walking boundary while exposing the blinds.
import { planFixture } from "./equipment-plan.js";
import { sClasses, classDoors } from "../data/stromynka-classes.js";
import {
  localFrame,
  iron,
  ink,
  porcelain as paper,
} from "./interior-furniture.js";
import {
  fixtureFrame,
  labFixturesPlan,
  labLaptop,
  cupboard,
} from "./lab-furniture.js";
const steel = 0x9ca5ad,
  cream = 0xefd8ba,
  wood = 0xb0865e,
  coal = 0x22252c,
  plastic = 0x384353,
  orange = 0xe88036,
  blue = 0x628dc3,
  gold = 0xd5a434,
  fire = 0xbe3529;
const active = (f) =>
  f?.sClasses &&
  sClasses.every((r) => f.polygons.some((p) => p.id === r.id && p.sLab));
export function classPlan(f) {
  if (!active(f)) return null;
  return labFixturesPlan(
    sClasses.flatMap((r) =>
      r.fixtures.filter((o) => !["seat", "guest"].includes(o.type)),
    ),
  );
}
function chair({ box, w, d, beam }, tone) {
  const z = d / 2 - 0.022;
  box(0, 0.438, 0, w - 0.017, 0.067, d, tone);
  box(0, 0.633, z, w - 0.027, 0.336, 0.043, tone);
  for (const i of [-1, 1]) {
    const x = i * (w / 2 - 0.021);
    box(x, 0.218, 0, 0.025, 0.432, d - 0.036, steel);
    beam([x, 0.411, z], [x, 0.79, z], 0.025, steel);
    beam([x, 0.79, z], [x * 0.67, 0.85, z], 0.023, steel);
  }
  beam([-0.31 * w, 0.85, z], [0.31 * w, 0.85, z], 0.023, steel);
}
function base({ box, w, d }, color = cream, n = 1) {
  box(0, 0.737, 0, w, 0.055, d, color);
  box(0, 0.688, 0, w - 0.016, 0.045, d - 0.054, wood);
  for (let i = 0; i <= n; i++)
    box((i / n - 0.5) * (w - 0.075), 0.342, 0, 0.039, 0.675, d - 0.092, steel);
}
function display({ box }, u, v) {
  box(u, 0.85, v, 0.068, 0.168, 0.075, plastic);
  box(u, 1.052, v, 0.482, 0.301, 0.049, coal);
  box(u, 1.054, v + 0.026, 0.445, 0.255, 0.008, 0x353d49);
  box(u, 0.782, v + 0.239, 0.334, 0.027, 0.123, coal);
  box(u + 0.221, 0.786, v + 0.262, 0.051, 0.035, 0.084, plastic);
}
function computers(fr, type, n, electronics) {
  const { w, d, box } = fr;
  base(fr, electronics ? paper : cream, Math.ceil(n / 2));
  if (type === "island") box(0, 0.769, 0, w, 0.014, 0.026, steel);
  for (let i = 0; i < n; i++) {
    const u = w * ((i + 0.5) / n - 0.5);
    for (const sign of type === "island" ? [-1, 1] : [1]) {
      const v = type === "island" ? 0.139 : -d * 0.5 + 0.108;
      // Two back-to-back rows share a continuous counter.
      const view =
        sign > 0 ? fr : { box: (x, y, z, ...rest) => box(x, y, -z, ...rest) };
      display(view, u, v);
      if (electronics) {
        box(u - 0.381, 0.977, -0.052, 0.171, 0.426, 0.378, plastic);
        box(u - 0.381, 1.083, 0.143, 0.137, 0.018, 0.02, steel);
        box(
          u + 0.364,
          0.849,
          -0.041,
          0.19,
          0.175,
          0.273,
          i % 2 ? steel : plastic,
        );
        box(u + 0.364, 0.848, 0.101, 0.142, 0.08, 0.019, 0x81adb0);
        box(u + 0.401, 0.849, 0.113, 0.044, 0.035, 0.022, ink);
      } else if (type === "right") {
        box(u - 0.273, 0.784, v + 0.094, 0.102, 0.03, 0.175, 0x397d5c);
        box(u - 0.28, 0.812, v + 0.066, 0.067, 0.039, 0.042, ink);
      }
    }
  }
}
function rack({ box, w, d, beam }) {
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(
        i * (w / 2 - 0.022),
        1.019,
        j * (d / 2 - 0.027),
        0.042,
        2.017,
        0.054,
        steel,
      );
  for (const y of [0.072, 0.432, 0.875, 1.038, 1.207, 2.023]) {
    box(0, y, 0, w, 0.047, d, steel);
    if (y > 1.3 || y < 0.1) continue;
    box(0, y + 0.078, 0, w - 0.101, 0.105, d - 0.187, plastic);
    for (const j of [-1, 1]) {
      box(0, y + 0.078, j * (d / 2 - 0.088), w - 0.138, 0.08, 0.022, paper);
      for (let k = 0; k < 6; k++)
        box(
          (k - 2.5) * 0.056,
          y + 0.078,
          j * (d / 2 - 0.075),
          0.038,
          0.031,
          0.009,
          k === 0 ? 0x36945b : coal,
        );
    }
  }
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 0.061,
      z = -d * 0.5 + 0.08,
      color = k % 2 ? 0xa9bbc0 : 0x43598a;
    beam([x, 0.95, z], [x + 0.059, 0.55, z - 0.059], 0.015, color);
    beam([x + 0.059, 0.55, z - 0.059], [-x, 0.286, z + 0.02], 0.014, color);
  }
}
function tripod({ box, beam }, y, z, scale) {
  const h = y + scale * 0.89;
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * Math.PI) / 3;
    beam(
      [Math.cos(a) * scale * 0.18, y, z + Math.sin(a) * scale * 0.18],
      [0, h - 0.108, z],
      0.023,
      steel,
    );
  }
  box(0, h - 0.062, z, 0.027, 0.232, 0.027, coal);
  box(0, h, z, 0.23, 0.135, 0.187, plastic);
  box(0, h + 0.002, z - 0.114, 0.122, 0.102, 0.053, coal);
}
function instruments(fr) {
  const { box, round } = fr;
  base(fr, paper, 3);
  round(0, 0.819, -1.433, 0.375, 0.104, coal);
  round(0, 0.881, -1.433, 0.356, 0.025, gold);
  round(0, 0.897, -1.433, 0.182, 0.014, steel);
  tripod(fr, 0.91, -1.433, 0.97);
  labLaptop(fr, -0.313, 0.773, -0.808, 0x314557);
  labLaptop(fr, 0.276, 0.773, 0.264, 0x354351);
  box(0.234, 0.906, -0.51, 0.388, 0.251, 0.296, 0x4c79a5);
  for (const x of [-0.408, 0.408]) {
    box(x, 0.889, 1.273, 0.334, 0.236, 0.577, plastic);
    box(x, 0.907, 1.568, 0.29, 0.166, 0.031, steel);
    box(x - 0.04, 0.929, 1.59, 0.138, 0.101, 0.014, 0x51758b);
    for (let i = 0; i < 3; i++)
      box(x + 0.096, 0.871 + 0.043 * i, 1.591, 0.033, 0.025, 0.02, coal);
  }
  box(-0.125, 0.898, 0.628, 0.373, 0.263, 0.21, coal);
  box(-0.125, 0.9, 0.742, 0.33, 0.222, 0.023, 0x61929e);
}

function facing(o, i) {
  const n = o.type;
  return n === "guest"
    ? Math.PI
    : n === "seat"
      ? (o.index * Math.PI) / 2
      : n === "right"
        ? -Math.PI / 2
        : n === "left" || n === "island"
          ? Math.PI / 2
          : n === "tutor" || (n === "lectern" && i === 0)
            ? Math.PI
            : 0;
}
export function classDetail(floor) {
  const lines = [];
  if (!active(floor)) return lines;
  for (const [i, r] of sClasses.entries())
    for (const o of r.fixtures) {
      const { w, d, monitor, rect, circle } = planFixture(
        lines,
        r,
        o,
        facing(o, i),
      );
      const display = (u, v, s = 1) =>
        monitor(u, s * v, 0.482, s * 0.239, 0.334, 0.123);
      if (o.type === "lectern" || o.type === "tutor") {
        display(-0.09, -0.139);
        if (i === 2) rect(0.359, -0.01, 0.329, 0.234);
        else if (!i) rect(0.466, 0.028, 0.28, 0.366);
      }
      if (o.type === "instrument") {
        circle(0, -1.433, 0.375);
        monitor(-0.313, -0.885, 0.272, 0.077, 0.21, 0.09);
        monitor(0.276, 0.187, 0.272, 0.077, 0.21, 0.09);
        rect(0.234, -0.51, 0.388, 0.296);
        for (const x of [-0.408, 0.408]) rect(x, 1.273, 0.334, 0.577);
        rect(-0.125, 0.628, 0.373, 0.21);
      }
      if (!["left", "right", "island"].includes(o.type)) continue;
      for (let j = 0; j < o.index; j++) {
        const u = w * ((j + 0.5) / o.index - 0.5);
        if (o.type === "island") {
          display(u, 0.139);
          display(u, 0.139, -1);
        } else display(u, -d * 0.5 + 0.108);
        if (i === 1) {
          rect(u - 0.381, -0.052, 0.171, 0.378);
          rect(u + 0.364, -0.041, 0.19, 0.273);
        }
      }
    }
  return lines;
}
function furnish(kit, r, o, i) {
  const n = o.type;
  const f = fixtureFrame(kit, o, r.point, r.angle, facing(o, i));
  const { box, round } = f;
  switch (n) {
    case "guest":
    case "seat":
      return chair(f, i === 1 ? blue : orange);
    case "rack":
      return rack(f);
    case "tripod":
      return tripod(f, 0.012, 0, 1.565);
    case "locker":
      cupboard(f, 1.888, 2, 0xc0c7ca, true);
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.274,
          h = j === 1 ? 0.43 : 0.37;
        box(x, 1.888 + h / 2, 0, 0.249, h, 0.285, coal);
        box(x, 1.913 + h, 0, 0.12, 0.04, 0.034, ink);
      }
      break;
    case "fire":
      round(0, 0.433, 0, 0.093, 0.843, fire);
      box(0, 0.907, 0, 0.046, 0.128, 0.045, steel);
      box(0.036, 0.966, 0, 0.133, 0.029, 0.035, coal);
      break;
    case "instrument":
      return instruments(f);
    case "lectern":
    case "tutor":
      base(f, i === 1 ? paper : cream);
      display(f, -0.09, -0.139);
      if (i === 2) {
        box(0.359, 0.96, -0.01, 0.329, 0.396, 0.234, 0xdedce0);
        box(0.357, 1.178, -0.02, 0.191, 0.047, 0.134, ink);
        for (const j of [-1, 1])
          box(0.357 + 0.074 * j, 1.263, -0.021, 0.014, 0.171, 0.014, coal);
      } else if (!i)
        for (let k = 0; k < 4; k++)
          box(
            0.466,
            0.798 + k * 0.065,
            0.028,
            0.28,
            0.063,
            0.366,
            k % 2 ? fire : paper,
          );
      break;
    default:
      computers(f, n, o.index, i === 1);
  }
}

function surrounds(kit, small, r, i) {
  const { box } = localFrame(kit, ...r.origin, r.angle);
  const fine = localFrame(small, ...r.origin, r.angle);
  const [w, d] = [
    [4.501, 6.852],
    [5.287, 6.963],
    [4.902, 6.836],
  ][i];
  const tint = i === 1 ? 0xf8ebbe : 0xbad9c4;
  const side = (z, j) =>
    j === 1
      ? w - (i === 2 ? 0.06 : 0) + [0.005, 0.014, -0.002][i] * z
      : 0.094 + [0, 0.016, 0.009][i] * z;
  for (const j of [0, 1]) {
    const sign = j ? -1 : 1;
    // Follow the skew of the room in short panels. Do not extend
    // the lining beyond the partition into the next room.
    for (let m = 0; m < 4; m++) {
      const v = (d * (m + 0.5)) / 4,
        x = side(v, j) + (j ? -0.099 : 0);
      box(x, 1.091, v, 0.036, 2.18, d / 4, tint);
      box(x + sign * 0.026, 0.842, v, 0.023, 0.081, d / 4, paper);
    }
    for (const z of i === 1
      ? [2.045, 3.567, 5.015]
      : [1.598, 2.871, 4.144, 5.417]) {
      const u = side(z, j) + (j ? -0.099 : 0) + 0.035 * sign;
      if (i === 1 && !j && z > 4.5) {
        box(u, 1.592, z, 0.048, 0.826, 1.351, steel);
        box(u + sign * 0.032, 1.592, z, 0.027, 0.764, 1.297, paper);
        continue;
      }
      box(u, 1.698, z, 0.021, 0.583, 1.06, paper);
      fine.box(u + 0.014 * sign, 1.954, z, 0.012, 0.046, 1.042, 0x3e5580);
      for (let m = -1; m <= 1; m++) {
        const a = z + 0.323 * m;
        fine.box(
          u + 0.014 * sign,
          1.715,
          a,
          0.012,
          0.279,
          0.27,
          i === 0 ? 0xb7c9d6 : m === 1 ? 0x8dbf69 : 0xbbcb91,
        );
        for (let k = 0; k < 2; k++)
          fine.box(
            u + 0.014 * sign,
            1.473 + k * 0.041,
            a,
            0.01,
            0.015,
            0.25,
            0x717477,
          );
      }
    }
  }
  // Match the exact fitted opening, including the reversed axis in 13.
  const opening = classDoors[i];
  const centre = Math.hypot(
    opening.centre[0] - r.origin[0],
    opening.centre[1] - r.origin[1],
  );
  const half = Math.hypot(
    opening.opening.a[0] - opening.centre[0],
    opening.opening.a[1] - opening.centre[1],
  );
  for (const sign of [-1, 1]) {
    const x = centre + sign * half;
    const h = sign < 0 ? x : w - x;
    box(x + (sign * h) / 2, 1.091, 0.066, h, 2.18, 0.041, tint);
    box(x + sign * 0.026, 1.018, 0.001, 0.056, 2.036, 0.18, 0x765034);
    box(x + sign * 0.069, 1.046, 0.099, 0.063, 2.092, 0.028, 0xf2eee6);
    box(x + sign * 0.075, 1.046, -0.093, 0.068, 2.092, 0.03, wood);
  }
  box(centre, 2.062, 0, 2 * half + 0.217, 0.075, 0.174, 0x765034);
  box(centre, 2.132, 0.068, 2 * half + 0.207, 0.101, 0.038, tint);
  box(centre, 2.065, 0.097, 2 * half + 0.192, 0.066, 0.026, paper);
  const gap = i === 1 ? 1.149 : 0.915,
    pane = (w - gap - 0.421) / 2;
  box(w / 2, 1.58, d - 0.027, gap, 1.44, 0.129, tint);
  for (const j of [-1, 1]) {
    const x = w / 2 + (j * (gap + pane)) / 2;
    box(x, 1.587, d - 0.053, pane, 1.392, 0.035, 0xa9d2dc, 0, "glass");
    box(x, 2.29, d - 0.054, pane, 0.068, 0.142, paper);
    box(x, 0.902, d - 0.091, pane + 0.035, 0.042, 0.212, paper);
    for (const k of [-1, 0, 1])
      box(x + k * pane * 0.5, 1.596, d - 0.063, 0.042, 1.389, 0.127, paper);
    box(
      w / 2 + j * (w / 2 - 0.097),
      1.586,
      d - 0.035,
      0.213,
      1.442,
      0.151,
      tint,
    );
    box(x, 0.507, d - 0.117, pane * 0.73, 0.524, 0.105, steel);
    for (let k = 0; k < 13; k++) {
      const a = x + ((k - 6) * pane) / 13;
      fine.box(
        a,
        1.595,
        d - 0.126,
        pane / 13 - 0.018,
        1.277,
        0.019,
        0xedece4,
        0.203,
      );
      fine.box(
        x + (a - x) * 0.731,
        0.507,
        d - 0.182,
        0.052,
        0.509,
        0.048,
        paper,
      );
    }
  }
  for (const x of i === 1
    ? [w / 2 - (pane + gap) / 2, w / 2 + (pane + gap) / 2]
    : [w / 2]) {
    box(x, 2.321, d - 0.174, 0.874, 0.231, 0.222, paper);
    box(x, 2.252, d - 0.289, 0.745, 0.044, 0.019, iron);
  }
  if (!i) {
    box(3.59, 1.627, 0.102, 1.188, 0.673, 0.069, coal);
    box(3.59, 1.626, 0.14, 1.132, 0.61, 0.011, plastic);
  } else if (i === 1) {
    box(3.28, 1.639, 0.121, 0.286, 0.414, 0.086, steel);
    box(3.28, 1.672, 0.169, 0.207, 0.184, 0.023, plastic);
  }
}
export function classInterior(kit, f, tile, details) {
  if (!active(f)) return [];
  const small = details.fittings();
  for (const [i, r] of sClasses.entries()) {
    for (const o of r.fixtures) furnish(small, r, o, i);
    surrounds(kit, small, r, i);
    tile([r.id], {
      planks: true,
      rotation: r.angle,
      tint: i === 1 ? 0xe0c7a6 : 0xe8c69b,
      dark: 0x9e886e,
      repeat: 1.591,
    });
  }
  return sClasses.map((r) => r.id);
}
