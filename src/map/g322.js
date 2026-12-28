import { planFrame } from "./equipment-plan.js";
import {
  gFrame,
  gIds,
  gOpenings,
  gPoint,
  gLocal,
  gLeaf,
} from "../data/g322.js";
import { gFixtures } from "../data/g322-furniture.js";
import { localFrame, table } from "./interior-furniture.js";

const turn = -Math.atan2(gFrame.axisU[1], gFrame.axisU[0]),
  half = Math.PI / 2;
const blue = 0x4888b7,
  light = 0xeef3f4,
  oak = 0xe4cca5,
  stainless = 0x9caab5,
  grey = 0x67798a,
  orange = 0xe48b39,
  ink = 0x263346;
const visible = (floor) =>
  new Set(
    floor.polygons
      .filter((p) => p.g322 && gIds[p.g322] === p.id)
      .map((p) => p.g322),
  );
// The same classrooms, waiting area and adjoining labs as in 3D.
// A1 and the passage outside the suite have no surveyed equipment.
export function g322Detail(floor) {
  const lines = [];
  if (!floor.g322) return lines;
  const keys = visible(floor);
  const pc = ({ line, rect }, x, z) => {
    line(x - 0.234, z, x + 0.234, z);
    rect(x - 0.021, z + 0.242, 0.322, 0.107);
  };
  for (const [k, items] of Object.entries(gFixtures)) {
    if (!keys.has(k)) continue;
    for (const { type, u, v, x, z, side, count } of items) {
      const swap = side === 2 || side === 3 || type === "hood";
      const w = swap ? z - v : x - u,
        d = swap ? x - u : z - v;
      const frame = planFrame(
        lines,
        ...gPoint([(x + u) / 2, (z + v) / 2]),
        turn + (swap ? (side === 3 ? -half : half) : 0),
      );
      const { rect, subframe, circle } = frame;
      const seat = (x, z) => rect(x, z, 0.407, 0.401);
      if (type === "console") {
        pc(subframe(0.431, -0.285, -half), 0, -0.093);
        pc(subframe(-0.056, 0.647, Math.PI), 0, -0.118);
        rect(0.452, -0.757, 0.396, 0.219);
        rect(-0.277, -0.02, 0.401, 0.407);
      } else if (type === "waiting") {
        for (const s of [-1, 1]) {
          rect(s * 0.289, 0, 0.556, d - 0.09);
          rect(s * (w / 2 - 0.224), 0, 0.401, 0.407);
        }
      } else if (type === "paired") {
        for (const s of [-1, 1]) {
          rect(0, s * 0.369, w - 0.045, 0.656);
          for (let j = 0; j < count; j++)
            seat(w * ((j + 0.5) / count - 0.5), s * (d / 2 - 0.241));
        }
      } else if (["pc", "spare", "desk"].includes(type)) {
        const top = d - (d < 1 ? 0.327 : 0.446);
        for (let i = 0; i < count; i++) {
          const a = w * ((i + 0.5) / count - 0.5),
            b = d / 2 - 0.219;
          if (type === "desk") seat(a, b);
          else {
            for (const s of [-1, 1]) seat(a + s * 0.242, b);
            if (type === "pc") pc(frame, a, -(d - top) / 2 - 0.094);
          }
        }
      } else if (type === "bench") {
        if (!side) {
          for (const a of [0, Math.PI]) {
            const shelf = subframe(0, 0, a);
            pc(shelf, 0, d * 0.207);
            shelf.rect(0.638, d * 0.183, 0.436, 0.539);
          }
        } else
          for (let i = 0; i < count; i++) {
            const a = w * ((i + 0.5) / count - 0.5);
            if (i % 2 === 0) pc(frame, a, -0.097);
            else rect(a, 0, 0.36, 0.347);
          }
      } else if (type === "treadmill") {
        rect(0, 0, w * 0.74, d - 0.121);
        rect(0, -d * 0.268, w * 0.754, 0.417);
      } else if (type === "platform") circle(0, 0, 0.402);
      else if (type === "cot") rect(w * 0.328, 0, w * 0.294, d - 0.027);
      else if (type === "hood") circle(0, 0, 0.103);
    }
  }
  return lines;
}
export function g322Plan(floor) {
  if (!floor.g322) return null;
  const keys = visible(floor);
  const lines = [];
  for (const [k, items] of Object.entries(gFixtures)) {
    if (!keys.has(k)) continue;
    for (const item of items) {
      const { ring, type } = item;
      for (const [i, p] of ring.entries()) {
        const [x, z] = gPoint(p),
          [X, Z] = gPoint(ring[(i + 1) % 4]);
        lines.push(x, 0.14, z, X, 0.14, Z);
      }
      if (type === "paired" || type === "pc") {
        const v = (item.v + item.z) / 2;
        const [a, b] = gPoint([item.u, v]),
          [c, d] = gPoint([item.x, v]);
        lines.push(a, 0.14, b, c, 0.14, d);
      }
    }
  }
  return lines.length ? lines : null;
}

function seat(kit, u, v, angle, tint) {
  const { box, shade } = localFrame(kit, u, v, angle);
  shade(0, 0, 0.39, 0.395);
  box(0, 0.468, 0, 0.407, 0.066, 0.401, tint);
  box(0, 0.714, 0.181, 0.41, 0.327, 0.043, tint);
  for (const side of [-0.182, 0.182]) {
    box(side, 0.422, 0.182, 0.027, 0.842, 0.027, stainless);
    box(side, 0.22, -0.159, 0.027, 0.428, 0.027, stainless);
  }
}
function pc({ box }, u, v, trim = ink) {
  box(u, 0.856, v, 0.07, 0.224, 0.056, ink);
  box(u, 1.078, v, 0.468, 0.316, 0.044, trim);
  box(u, 1.08, v + 0.024, 0.431, 0.273, 0.014, 0xd5e6f4, 0, "light");
  box(u - 0.079, 1.117, v + 0.033, 0.18, 0.063, 0.01, blue);
  box(u - 0.021, 0.786, v + 0.242, 0.322, 0.03, 0.107, ink);
  box(u + 0.221, 0.79, v + 0.238, 0.051, 0.035, 0.068, grey);
}
function classrooms(base, { type, u, v, x, z, side, count }) {
  const w = x - u,
    d = z - v,
    a = (x + u) / 2,
    b = (z + v) / 2;
  if (type === "console") {
    const work = localFrame(base, a, b);
    table(work, 0.443, -0.287, 0.552, 1.234, oak);
    const screen = localFrame(work, 0.431, -0.285, -half);
    pc(screen, 0, -0.093);
    work.box(0.452, 1.004, -0.757, 0.396, 0.47, 0.219, ink);
    work.box(0.473, 0.365, -0.755, 0.431, 0.67, 0.273, oak);
    table(work, -0.012, 0.618, 1.398, 0.526, oak);
    pc(localFrame(work, -0.056, 0.647, Math.PI), 0, -0.118);
    seat(work, -0.277, -0.02, -half, orange);
    return;
  }
  if (type === "waiting") {
    for (const dir of [-1, 1]) {
      const p = a + 0.289 * dir;
      table(base, p, b, 0.556, d - 0.09, oak);
      seat(base, a + (w / 2 - 0.224) * dir, b, dir * half, blue);
    }
    return;
  }
  if (type === "paired") {
    for (const dir of [-1, 1]) {
      const y = b + 0.369 * dir;
      table(base, a, y, w - 0.045, 0.656, light);
      base.box(a, 0.759, y + dir * 0.32, w - 0.039, 0.026, 0.022, 0x236997);
      for (let j = 0; j < count; j++)
        seat(
          base,
          u + ((j + 0.5) * w) / count,
          b + (d / 2 - 0.241) * dir,
          dir > 0 ? 0 : Math.PI,
          blue,
        );
    }
    return;
  }
  const across = side > 1,
    chairSide = side === 3 ? -1 : 1;
  const local = localFrame(base, a, b, across ? half * chairSide : 0);
  const width = across ? d : w,
    depth = across ? w : d;
  const computer = type === "pc";
  const small = depth < 1;
  const top = depth - (small ? 0.327 : 0.446);
  const v0 = -(depth - top) / 2;
  table(local, 0, v0, width - 0.026, top, oak);
  for (let i = 0; i < count; i++) {
    const t = width * ((i + 0.5) / count - 0.5);
    if (computer || type === "spare") {
      for (const dir of [-1, 1])
        seat(local, t + dir * 0.242, depth * 0.5 - 0.219, 0, orange);
      if (computer) pc(local, t, v0 - 0.094, count === 1 ? light : ink);
    } else seat(local, t, depth * 0.5 - 0.219, 0, blue);
  }
}
function laboratory(kit, { type, u, v, x, z, side, count }) {
  const width = x - u,
    depth = z - v;
  const vertical = side === 2 || side === 3 || type === "hood";
  const w = vertical ? depth : width,
    d = vertical ? width : depth;
  const local = localFrame(
    kit,
    (x + u) / 2,
    (z + v) / 2,
    vertical ? (side === 3 ? -half : half) : 0,
  );
  const { box, shade } = local;
  shade(0, 0, w, d);
  if (type === "bench" || type === "hood") {
    box(0, 0.363, 0, w - 0.048, 0.695, d - 0.073, 0xd9e6e5);
    box(0, 0.735, 0, w - 0.019, 0.072, d - 0.028, 0xd4e1e2);
    box(0, 0.723, d / 2 - 0.022, w - 0.018, 0.038, 0.019, blue);
    const hoods = type === "hood";
    for (let j = 0; j < Math.ceil(w / 0.78); j++) {
      const a = w * ((j + 0.5) / Math.ceil(w / 0.78) - 0.5);
      box(a, 0.611, d / 2 - 0.032, 0.185, 0.032, 0.02, grey);
    }
    if (hoods) {
      box(0, 1.27, -d * 0.41, w - 0.068, 0.968, 0.065, light);
      for (const s of [-1, 1]) {
        box((w / 2 - 0.061) * s, 1.325, 0, 0.07, 1.127, d - 0.087, 0xc0ced9);
        box(
          (w / 2 - 0.061) * s,
          1.325,
          d / 2 - 0.038,
          0.077,
          1.127,
          0.047,
          0x3e6493,
        );
      }
      box(
        0,
        1.351,
        d / 2 - 0.098,
        w - 0.146,
        0.729,
        0.031,
        0x9bc4db,
        0,
        "glass",
      );
      for (const y of [0.975, 1.331, 1.706])
        box(0, y, d / 2 - 0.076, w - 0.176, 0.048, 0.045, light);
      box(0, 1.802, 0, w - 0.082, 0.174, d - 0.082, light);
      local.round(0, 1.996, 0, 0.103, 0.25, stainless);
    } else if (!side) {
      for (const i of [-1, 1]) {
        const shelf = localFrame(local, 0, 0, i === 1 ? 0 : Math.PI);
        pc(shelf, 0, d * 0.207);
        shelf.box(0.638, 0.972, d * 0.183, 0.436, 0.393, 0.539, 0x849da4);
        shelf.box(0.638, 1.061, d * 0.183 + 0.271, 0.277, 0.149, 0.032, ink);
      }
      box(0, 1.392, 0, w - 0.14, 0.066, 0.36, light);
      for (const s of [-1, 1])
        box(s * w * 0.425, 1.082, 0, 0.058, 0.64, 0.12, stainless);
    } else {
      for (let i = 0; i < count; i++) {
        const c = w * ((i + 0.5) / count - 0.5);
        if (i % 2 === 0) pc(local, c, -0.097);
        else {
          box(c, 0.907, 0, 0.36, 0.248, 0.347, light);
          box(c, 0.94, 0.18, 0.279, 0.129, 0.024, ink);
        }
      }
    }
  } else if (type === "treadmill") {
    box(0, 0.166, 0, w * 0.74, 0.167, d - 0.121, ink);
    for (const s of [-1, 1]) {
      box(s * w * 0.422, 0.605, -d * 0.278, 0.053, 1.14, 0.056, grey);
      box(s * w * 0.422, 0.957, -d * 0.126, 0.086, 0.073, d * 0.343, ink);
    }
    box(0, 1.185, -d * 0.268, w * 0.754, 0.083, 0.417, grey);
    box(0, 1.426, -d * 0.345, 0.398, 0.322, 0.083, ink);
  } else if (type === "platform") {
    local.round(0, 0.093, 0, 0.402, 0.16, 0x255dac);
    for (const s of [-1, 1])
      box(s * 0.459, 0.425, 0, 0.033, 0.85, 0.047, stainless);
  } else if (type === "cot") {
    box(0, 0.702, 0, w, 0.123, d, 0x81b3d4);
    box(w * 0.328, 0.769, 0, w * 0.294, 0.086, d - 0.027, 0x91c1e0);
    for (const a of [-1, 1])
      box(w * 0.408 * a, 0.34, 0, 0.053, 0.68, d * 0.777, light);
  } else if (type === "cabinet") {
    box(0, 0.88, -0.012, w, 1.74, d - 0.024, light);
    box(0, 0.855, d * 0.5 - 0.013, w * 0.667, 0.537, 0.016, grey);
  } else if (type === "screen") {
    box(0, 0.84, 0, w, 1.617, d, stainless);
    box(-w * 0.328, 0.841, 0, w * 0.34, 1.523, d - 0.076, light);
  } else if (type === "shelf") {
    for (const y of [0.053, 0.455, 0.78])
      box(0, y, 0, w, 0.058, d - 0.485, oak);
    for (const s of [-1, 1]) {
      box(0, 0.39, s * (d / 2 - 0.26), w, 0.75, 0.057, oak);
      const v = s * (d / 2 - 0.116);
      box(0, 0.136, v, w * 0.59, 0.252, 0.225, 0xb12e27);
      local.round(0, 0.336, v, 0.084, 0.368, 0xe74129);
      local.round(0, 0.533, v, 0.038, 0.049, ink);
      box(0, 0.565, v, 0.136, 0.028, 0.027, 0xb52926);
    }
    box(0.008, 0.249, 0, w - 0.017, 0.385, d - 0.532, oak);
    for (const p of [-0.157, 0.157])
      box(0.143, 0.364, p, 0.152, 0.025, 0.02, stainless);
  }
}

function display(base, { u, v, x, z, type, side }) {
  const w = Math.max(x - u, z - v);
  const { box } = localFrame(base, (x + u) / 2, (z + v) / 2, side ? half : 0);
  if (type === "display") {
    box(0, 1.306, 0, w, 1.552, 0.086, ink);
    box(0, 1.306, 0.045, w - 0.141, 1.417, 0.031, 0x505664);
    return;
  }
  const r = w - 0.087;
  if (w < 1) {
    box(0, 0.698, 0, 0.165, 1.293, 0.116, ink);
    box(0, 0.058, 0, 0.587, 0.062, 0.46, ink);
    box(0, 1.48, 0, w, 0.513, 0.077, ink);
    box(0, 1.48, 0.047, r, 0.437, 0.026, grey);
    for (let i = 0; i < 5; i++)
      box(
        0.048 * Math.sin(i),
        1.324 + i * 0.08,
        0.077,
        0.081,
        0.088,
        0.015,
        [blue, 0xa5bc6b, 0xde7137, 0x63ac97, blue][i],
      );
    return;
  }
  for (const s of [-1, 1]) {
    box(0.221 * s, 0.052, 0, 0.114, 0.072, 0.44, ink);
    box(0.221 * s, 0.594, 0, 0.046, 1.123, 0.059, ink);
  }
  box(0, 0.744, 0, 0.539, 0.041, 0.32, grey);
  box(0, 1.421, 0, w, 0.761, 0.101, ink);
  box(0, 1.42, 0.054, r, 0.664, 0.02, 0xc0ddec, 0, "light");
  for (let i = 0; i < 5; i++) {
    const h = [0.25, 0.331, 0.17, 0.434, 0.312][i];
    box(
      (i - 2) * r * 0.156,
      1.186 + h * 0.5,
      0.073,
      r * 0.109,
      h,
      0.022,
      i % 2 ? blue : 0x5698b1,
    );
  }
}
function glassMark({ beam, box, dot }, u, style) {
  const red = 0xad3446;
  const ink = style === 0 ? red : 0x214967;
  const paint = (path, tint = ink) => {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [a, b] = path[i];
      beam([u + x, 1.244 + y, 0.027], [u + a, 1.244 + b, 0.027], 0.0145, tint);
    }
  };
  if (style === 0) {
    for (const s of [-1, 1])
      paint([
        [0, -0.17],
        [0.146 * s, -0.052],
        [0.182 * s, 0.041],
        [0.151 * s, 0.127],
        [0.068 * s, 0.155],
        [0, 0.105],
      ]);
    paint([
      [-0.145, 0.009],
      [-0.086, 0.009],
      [-0.057, 0.041],
      [-0.027, -0.058],
      [0, 0.065],
      [0.05, -0.03],
      [0.067, 0.006],
      [0.141, 0.006],
    ]);
  } else if (style === 1) {
    for (const s of [-1, 1]) {
      paint([
        [0.048 * s, 0.055],
        [0.09 * s, 0.114],
        [0.152 * s, 0.046],
        [0.184 * s, -0.111],
        [0.057 * s, -0.069],
        [0.048 * s, 0.055],
      ]);
      paint([
        [0, 0.145],
        [0, 0.03],
        [s * 0.109, -0.036],
      ]);
    }
  } else if (style === 3) {
    dot(u, 1.244, 0.023, 0.024, red, 0, 0.026);
    for (const spin of [0, Math.PI / 3, (Math.PI * 2) / 3])
      paint(
        Array.from({ length: 13 }, (_, i) => {
          const a = (i * Math.PI) / 6,
            x = 0.175 * Math.cos(a),
            y = 0.057 * Math.sin(a);
          return [
            x * Math.cos(spin) + y * Math.sin(spin),
            y * Math.cos(spin) - x * Math.sin(spin),
          ];
        }),
        red,
      );
  } else {
    dot(u, 1.239, 0.029, 0.153, ink, 0, 0.014);
    box(u, 1.24, 0.043, 0.178, 0.044, 0.017, light);
    box(u, 1.24, 0.043, 0.044, 0.173, 0.018, light);
  }
}
// U points along the partition from start to end. Its local +Z faces
// the common hall in all three views, including the transverse end door.
function partition(kit, d) {
  const rear = d.name === "G" || d.name === "B1";
  const [x, z] = d.start;
  const angle = -Math.atan2(d.end[1] - z, d.end[0] - x);
  const panel = localFrame(kit, x, z, angle);
  const { box } = panel;
  const distance = ([u, v]) => Math.hypot(u - x, v - z);
  const left = distance(d.a),
    right = distance(d.b),
    end = distance(d.end),
    mid = (left + right) * 0.5;
  const frame = rear ? 0xe0e6dc : light;
  for (const [a, b] of [
    [0, left],
    [right, end],
  ]) {
    const count = rear
      ? 4
      : d.name === "B"
        ? 4
        : d.name === "A" && a > 0
          ? 5
          : 1;
    const w = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const x = a + (i + 0.5) * w;
      box(x, 1.093, 0, w - 0.045, 2.104, 0.026, 0xcce1e6, 0, "glass");
      if (rear) continue;
      for (const y of [1.118, 1.326])
        box(x, y, 0.017, w - 0.043, 0.106, 0.007, 0xf2f5ee, 0, "glass");
      if (d.name === "B" && i % 2 === 0)
        glassMark(panel, x, a ? i / 2 : 1 - i / 2);
      if (d.name === "A" && a > 0 && i % 2 === 0)
        glassMark(panel, x, [2, 1, 3][i / 2]);
    }
    for (let i = 0; i <= count; i++)
      box(a + i * w, 1.084, 0, rear ? 0.095 : 0.052, 2.167, 0.064, frame);
    for (const y of [0.05, 2.146])
      box((a + b) * 0.5, y, 0, b - a, 0.071, 0.072, frame);
  }
  box(end * 0.5, 2.195, 0, end, 0.035, 0.086, rear ? ink : light);
  if (rear) return;
  const [u, v] = d.a.map((p, i) => (p + d.b[i]) * 0.5);
  box(mid, 2.093, 0, right - left, 0.181, 0.03, 0xc4dce2, 0, "glass");
  box(mid, 1.986, 0, right - left, 0.053, 0.077, light);
  const letter = { A: "А", B: "Б", V: "В" }[d.name];
  kit.sign(
    u + 0.043 * Math.sin(angle),
    2.093,
    v + 0.043 * Math.cos(angle),
    0.508,
    0.154,
    ["322" + letter],
    { resolution: 128, angle, color: "#122132", background: "#e9f1f0" },
  );
}
function ends(kit, room, keys) {
  if (keys.has("H")) {
    const e = gOpenings.entry;
    const [x, z] = e.a.map((p, i) => (p + e.b[i]) * 0.5);
    const angle = turn + half;
    const { box } = localFrame(kit, x, z, angle);
    const brown = 0x5d392c;
    for (const s of [-1, 1]) {
      box(s * 0.81, 1.031, 0.163, 0.114, 2.062, 0.375, light);
      box(s * 0.744, 1.031, 0.084, 0.085, 2.039, 0.198, brown);
    }
    box(0, 2.112, 0.148, 1.729, 0.166, 0.446, light);
    box(0, 2.006, 0.094, 1.54, 0.073, 0.199, brown);
    kit.sign(
      x + 0.379 * Math.sin(angle),
      2.127,
      z + 0.379 * Math.cos(angle),
      0.413,
      0.155,
      ["ВЫХОД", "EXIT"],
      { angle, resolution: 128, color: "#ffffff", background: "#19704c" },
    );
    for (const x of [-1.604, -1.932])
      box(x, 1.392, 0.057, 0.237, 0.419, 0.049, 0xb6c4c6);
  }
  if (keys.has("A")) {
    const [x, z] = gLeaf.a.map((p, i) => (p + gLeaf.b[i]) * 0.5);
    const { box } = localFrame(kit, x, z, turn);
    box(0, 1.034, 0.052, 0.846, 2.067, 0.045, 0xe0e2d9);
    box(0.307, 0.962, 0.107, 0.177, 0.04, 0.056, grey);
    for (const u of [-0.431, 0.431])
      box(u, 1.056, 0.058, 0.056, 2.105, 0.085, light);
    box(0, 2.058, 0.064, 0.884, 0.081, 0.082, light);
    room.box(6.985, 1.31, -6.615, 2.609, 0.889, 0.053, 0xcadcd7);
  }
}
function windowBay(kit, { a, b }) {
  const [x, z] = a;
  const u = b[0] - x,
    v = b[1] - z;
  const angle = -Math.atan2(v, u),
    length = Math.hypot(u, v);
  const { box } = localFrame(kit, x, z, angle);
  const n = Math.max(2, Math.round(length / 1.316)),
    w = length / n;
  // Native segments run in opposite directions on opposite façades.
  // Derive the interior side to keep radiators and blinds inside.
  const side = gLocal(a)[1] * Math.cos(angle - turn) > 0 ? -1 : 1;
  box(length / 2, 0.757, 0.034 * side, length, 0.074, 0.192, light);
  box(length / 2, 2.126, 0, length, 0.074, 0.109, light);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    box(x, 1.455, 0, w - 0.046, 1.327, 0.036, 0xe1f6ff, 0, "glass");
    box(x, 0.365, side * 0.091, w - 0.15, 0.436, 0.061, light);
    for (let j = 0; j < 7; j++) {
      const a = x + ((j - 3) * w) / 7;
      box(
        a,
        1.438,
        side * 0.093,
        w * 0.137,
        1.27,
        0.015,
        j % 2 ? 0x99c0e0 : 0xa7cfe7,
        0.42,
      );
      box(a, 0.364, side * 0.126, 0.047, 0.406, 0.025, 0xd4e1e3);
    }
  }
  for (let i = 0; i <= n; i++) box(i * w, 1.452, 0, 0.059, 1.314, 0.062, light);
}

export function g322Interior(kit, floor, tile) {
  if (!floor.g322) return [];
  const keys = visible(floor);
  if (!keys.size) return [];
  const base = localFrame(kit, ...gFrame.origin, turn);
  const ids = [];
  for (const [k, items] of Object.entries(gFixtures)) {
    if (!keys.has(k)) continue;
    if (!["H", "K"].includes(k)) ids.push(gIds[k]);
    for (const item of items) {
      if (
        ["pc", "paired", "waiting", "desk", "console", "spare"].includes(
          item.type,
        )
      )
        classrooms(base, item);
      else if (item.type === "display" || item.type === "monitor")
        display(base, item);
      else laboratory(base, item);
    }
  }
  if (!floor.stacked) {
    tile(
      [...keys].filter((k) => k !== "A1").map((k) => gIds[k]),
      { repeat: 2.442, tint: 0xd9dee0, rotation: turn },
    );
    ends(kit, base, keys);
    for (const d of Object.values(gOpenings))
      if (keys.has(d.outer) && keys.has(d.inner)) partition(kit, d);
    for (const w of floor.walls || []) if (w.gWindow) windowBay(kit, w);
  }
  return ids;
}
