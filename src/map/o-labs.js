import { o204, oLabs, oOpenings } from "../data/o-labs.js";
import { localFrame, porcelain, iron, ink } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  hood,
  labFixturesPlan,
} from "./lab-furniture.js";

const visible = (f) =>
  f.oLabs
    ? oLabs.filter((r) => f.polygons.some((p) => p.id === r.id && p.oLab))
    : [];
const steel = 0x9da8ad,
  white = 0xe6e5df,
  ash = 0xbcbab1,
  blue = 0x253c91,
  black = 0x292f39,
  trim = 0x737e88;

export function oLabPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  const lines = [];
  for (const r of rooms) {
    const line = (a, b) => {
      const [x, z] = r.point(a),
        [u, v] = r.point(b);
      lines.push(x, 0.14, z, u, 0.14, v);
    };
    for (const a of r.fixtures) {
      if (["stack", "pair", "stools", "fire"].includes(a.type)) continue;
      lines.push(...labFixturesPlan([a]));
      const { x, z, u, v } = a;
      if (a.type === "bank") {
        line([x, z + 0.526], [u, z + 0.526]);
        line([(x + u) / 2, z], [(x + u) / 2, v]);
      }
      if (a.type === "balances")
        for (let i = 1; i < 4; i++) {
          const t = z + ((v - z) * i) / 4;
          line([x, t], [u, t]);
        }
    }
  }
  return lines;
}

function stool({ round, box, beam }, x, z, ring = false) {
  round(x, 0.451, z, 0.145, 0.05, black);
  round(x, 0.234, z, 0.022, 0.399, black);
  for (let i = 0; i < 5; i++) {
    const t = (2 * Math.PI * i) / 5;
    box(
      x + 0.072 * Math.cos(t),
      0.042,
      z - 0.072 * Math.sin(t),
      0.165,
      0.032,
      0.026,
      black,
      t,
    );
  }
  if (ring) {
    const pt = (i) => [
      x + 0.133 * Math.cos((i * Math.PI) / 4),
      0.178,
      z + 0.133 * Math.sin((i * Math.PI) / 4),
    ];
    for (let i = 0; i < 8; i++) beam(pt(i), pt(i + 1), 0.012, black);
    box(x, 0.178, z, 0.26, 0.014, 0.011, black);
  }
}

function table({ box, w, d }, centre = 0, span = w) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = centre + a * (span * 0.5 - 0.033),
        z = b * (d * 0.5 - 0.032);
      box(x, 0.366, z, 0.032, 0.706, 0.031, steel);
      box(x, 0.019, z, 0.036, 0.038, 0.038, black);
    }
  box(centre, 0.677, 0, span - 0.027, 0.075, d - 0.032, porcelain);
  box(centre, 0.722, 0, span - 0.004, 0.018, d, ink);
  box(centre, 0.747, 0, span - 0.004, 0.033, d, ash);
}

// Each balance has its own dark pad, clear draft shield and outlet.
// The sightline along the centre stays clear of the metal table frames.
function balances(f, side) {
  const { w, d, box, round, beam } = f,
    span = w / 4;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * span;
    table(f, x, span);
    const drawer = side === 0 ? i >= 2 : i === 3;
    if (drawer) {
      const u = x - 0.14;
      box(u, 0.343, -0.036, 0.324, 0.575, d - 0.11, steel);
      box(u, 0.277, d / 2 - 0.078, 0.307, 0.395, 0.037, white);
      box(u, 0.548, d / 2 - 0.078, 0.307, 0.127, 0.037, white);
      for (const y of [0.426, 0.56])
        box(u, y, d * 0.5 - 0.051, 0.11, 0.015, 0.023, trim);
    } else stool(f, x + 0.041, 0.105, true);
    box(x, 0.771, 0, 0.423, 0.013, 0.353, i % 2 ? 0xa29885 : 0x938e7d);
    box(x, 0.811, 0.012, 0.16, 0.069, 0.217, porcelain);
    box(x, 0.845, 0.087, 0.096, 0.008, 0.036, ink);
    for (const b of [-1, 1])
      box(x + b * 0.057, 0.846, 0.087, 0.011, 0.008, 0.015, steel);
    round(x, 0.852, -0.022, 0.052, 0.016, steel);
    box(x, 0.917, -0.021, 0.151, 0.137, 0.151, 0xc0adcc, 0, "glass");
    for (const b of [-1, 1])
      for (const a of [-1, 1])
        box(
          x + b * 0.073,
          0.917,
          -0.021 + a * 0.073,
          0.006,
          0.132,
          0.006,
          0x927c9c,
        );
    box(x, 0.989, -0.021, 0.155, 0.007, 0.155, 0xcdbddc, 0, "glass");
    box(x + 0.144, 0.799, -0.025, 0.054, 0.045, 0.086, black);
    box(x, 0.955, -d * 0.5 + 0.002, 0.084, 0.093, 0.017, white);
    box(x, 0.955, -d * 0.5 + 0.012, 0.044, 0.042, 0.006, 0x958477);
    beam([x + 0.068, 0.804, -0.04], [x + 0.146, 0.796, -0.091], 0.008, black);
    beam([x + 0.145, 0.796, -0.084], [x + 0.052, 0.79, -0.172], 0.007, black);
  }
}

// View 165 sees both bowls from the supply end. Build recessed bowls
// with an open centre. No flat top sheet spans the recesses.
function bench(f, index) {
  const { box, round, beam, w, d } = f;
  const front = -d * 0.5,
    end = d * 0.5,
    join = front + 0.526;
  const z = (front + join) / 2;
  box(0, 0.062, 0, w - 0.129, 0.079, d - 0.122, trim);
  box(0, 0.418, 0, w - 0.083, 0.678, d - 0.072, 0xb7bfc6);
  for (const side of [-1, 1]) {
    const x = (side * w) / 4;
    for (let i = 0; i < 4; i++) {
      const u = i === 0 ? z : join + ((i - 0.5) * (end - join)) / 3;
      const span = i === 0 ? 0.518 : (end - join) / 3 - 0.01;
      box(side * (w * 0.5 - 0.035), 0.427, u, 0.042, 0.681, span, white);
      box(side * (w * 0.5 - 0.02), 0.715, u, 0.036, 0.023, 0.158, trim);
      box(
        side * (w * 0.5 - 0.013),
        0.693,
        u + 0.198,
        0.015,
        0.045,
        0.059,
        porcelain,
      );
    }
    box(x, 0.419, front + 0.024, w * 0.5 - 0.015, 0.685, 0.044, white);
    box(x, 0.712, front + 0.012, 0.152, 0.025, 0.02, trim);
    box(x, 0.748, z, w / 2 - 0.078, 0.027, 0.449, 0x69767e);
    for (const a of [-1, 1]) {
      box(x, 0.794, z + a * 0.232, w * 0.5 - 0.011, 0.084, 0.06, 0xcacccd);
      box(x + a * (w * 0.25 - 0.018), 0.795, z, 0.036, 0.082, 0.424, 0xcacccd);
    }
    round(x, 0.761, z, 0.047, 0.01, black);
    const tx = side * 0.073;
    round(tx, 0.911, z, 0.013, 0.176, steel);
    beam([tx, 0.979, z], [side * 0.115, 1.023, z], 0.021, steel);
    beam([side * 0.115, 1.023, z], [side * 0.198, 1.012, z], 0.021, steel);
    round(side * 0.198, 0.991, z, 0.012, 0.057, steel);
    box(tx, 0.894, z + 0.035, 0.029, 0.035, 0.067, 0x41865c);
  }
  box(0, 0.794, (join + end) / 2, w, 0.059, end - join, ash);
  box(0, 1.014, z, 0.024, 0.386, 0.524, white);
  const tiers = [front + 0.046, join + 0.047, (end + join) * 0.5, end - 0.042];
  for (const [i, t] of tiers.entries()) {
    box(0, 1.162, t, 0.198, 0.703, 0.069, 0xc0c7ca);
    if (i === 1 || i === 3)
      for (const side of [-1, 1])
        box(side * 0.106, 0.972, t, 0.019, 0.082, 0.063, porcelain);
  }
  box(0, 1.506, 0, 0.224, 0.036, d - 0.022, 0xd7d8d8);
  box(0, 1.197, (end + join) / 2, 0.215, 0.025, end - join - 0.06, 0xc4c7c7);
  for (let i = 0; i < 3; i++) {
    const t = join + 0.206 + i * 0.604;
    for (const side of [-1, 1]) {
      const x = side * 0.269;
      box(x, 0.836, t, 0.218, 0.019, 0.137, blue);
      round(x, 0.858, t, 0.029, 0.034, porcelain);
      box(x, 1.139, t, 0.012, 0.602, 0.012, trim);
      const y = 1.058 + 0.045 * ((i + index + (side > 0 ? 1 : 0)) % 4);
      box(x, y, t, 0.032, 0.029, 0.074, ink);
      box(x + side * 0.037, y, t, 0.075, 0.011, 0.012, steel);
    }
  }
  if (index === 4) {
    const u = front + 0.205;
    round(0, 1.566, u, 0.109, 0.094, 0x177b82);
    round(0, 1.76, u, 0.101, 0.312, steel);
    round(0, 1.928, u, 0.105, 0.032, 0x1d969f);
    box(0.109, 1.763, u, 0.036, 0.093, 0.092, 0x299eaa);
    beam([0, 1.66, u + 0.081], [0.102, 1.528, u + 0.144], 0.012, white);
    for (const a of [0.388, 0.452]) {
      round(0, 1.574, front + a, 0.029, 0.105, white);
      round(0, 1.547, front + a, 0.03, 0.044, 0xb63b32);
    }
  }
}

function extraction(f, index) {
  hood(f, { neutral: true });
  const { w, box, round, beam } = f;
  const branch = index === 1 ? -w * 0.49 : 0;
  const x = w * 0.236;
  for (const u of [-x, x]) {
    round(u, 2.025, 0, 0.065, 0.222, steel);
    round(u, 2.069, 0, 0.073, 0.028, trim);
  }
  const from = Math.min(branch, -x);
  beam([from, 2.149, 0], [x, 2.149, 0], 0.112, steel);
  for (let i = 0; i < 7; i++)
    box(
      from + 0.05 + ((x - from - 0.1) * i) / 6,
      2.149,
      0,
      0.012,
      0.122,
      0.119,
      trim,
    );
  const bend = branch + 0.143;
  round(bend, 2.268, 0, 0.066, 0.235, steel);
  beam([bend, 2.353, 0], [bend, 2.456, -0.09], 0.115, steel);
  beam([bend, 2.456, -0.09], [bend, 2.456, -0.326], 0.115, steel);
}

function glassCases(f) {
  const { w, d, box } = f;
  cupboard(f, 1.749, 6, white, true);
  for (let i = 0; i < 4; i++) {
    const u = ((i - 2.5) * w) / 6,
      span = w / 6 - 0.046;
    box(u, 1.344, d / 2 - 0.016, span, 0.748, 0.016, 0x47535d);
    for (const lift of [1.209, 1.456])
      box(u, lift, d / 2 - 0.009, span, 0.012, 0.016, trim);
    box(u, 1.344, d / 2, span, 0.741, 0.006, 0xa5c7d2, 0, "glass");
  }
}

function instructor(f) {
  const { box, w, d } = f;
  box(0, 0.745, d / 2 - 0.234, w, 0.056, 0.465, ash);
  box(-w / 2 + 0.198, 0.746, -0.23, 0.394, 0.052, d - 0.478, ash);
  box(0, 0.392, d / 2 - 0.033, w - 0.052, 0.603, 0.022, white);
  for (const s of [-1, 1])
    for (const x of [-w / 2 + 0.036, w / 2 - 0.036])
      box(x, 0.365, d / 2 - 0.234 + s * 0.186, 0.029, 0.701, 0.031, steel);
  for (const x of [-w / 2 + 0.036, -w / 2 + 0.359])
    box(x, 0.362, -d / 2 + 0.041, 0.032, 0.709, 0.032, steel);
  box(0.075, 0.421, -0.259, 0.38, 0.077, 0.334, black);
  box(0.075, 0.667, -0.44, 0.329, 0.336, 0.058, black);
  box(0.075, 0.2, -0.259, 0.068, 0.401, 0.067, black);
  box(0.075, 0.039, -0.259, 0.351, 0.066, 0.057, black);
  box(0.075, 0.039, -0.259, 0.057, 0.066, 0.336, black);
}

function windows(room, large) {
  const { box } = room;
  const count = large ? 5 : 1;
  const span = large ? 2.387 : 2.178;
  for (let i = 0; i < count; i++) {
    const x = large ? 1.478 + i * 2.381 : 1.266;
    const z = large ? 5.041 : 5.053;
    box(x, 1.574, z, span, 1.536, 0.047, 0xe5f2fb, 0, "light");
    box(x, 2.34, z - 0.058, span, 0.043, 0.128, white);
    box(x, 0.837, z - 0.076, span, 0.048, 0.153, white);
    for (const s of [-1, 0, 1])
      box(
        x + s * (span * 0.5 - 0.022),
        1.558,
        z - 0.041,
        0.038,
        1.501,
        0.044,
        white,
      );
    for (let n = 0; n < 21; n++) {
      if (
        large &&
        ((i === 2 && n > 3 && n < 11) || (i === 4 && n > 1 && n < 4))
      )
        continue;
      box(
        x + ((n - 10) * span) / 21,
        1.574,
        z - 0.093,
        span / 20,
        1.43,
        0.013,
        n % 3 === 0 ? 0xebbc58 : 0xf7d784,
        0.35,
      );
    }
    if (!large || i % 2 === 0) {
      box(x, 0.464, z - 0.017, 0.995, 0.381, 0.084, 0xd4d7da);
      for (let n = -6; n <= 6; n++)
        box(x + n * 0.075, 0.462, z - 0.06, 0.053, 0.379, 0.047, white);
    }
  }
}
function reveal(kit, t) {
  const { a, b, opening, centre } = t;
  const w = Math.hypot(
    opening.b[0] - opening.a[0],
    opening.b[1] - opening.a[1],
  );
  const { box } = localFrame(
    kit,
    ...centre,
    -Math.atan2(b[1] - a[1], b[0] - a[0]),
  );
  for (const side of [-1, 1])
    box(side * (w * 0.5 + 0.019), 0.899, 0, 0.048, 1.798, 0.175, 0x646e75);
  box(0, 1.829, 0, w + 0.087, 0.065, 0.175, 0x69757c);
}

export function oLabInterior(kit, f, tile) {
  const ids = [];
  for (const r of visible(f)) {
    ids.push(r.id);
    const large = r.id === o204;
    const room = localFrame(kit, ...r.origin, r.angle);
    windows(room, large);
    if (large) {
      room.box(7.369, 1.542, 0.041, 2.476, 0.865, 0.07, 0xf0e3c9);
      room.box(12.085, 1.365, 0.048, 0.529, 0.466, 0.084, 0xf0e3c9);
      room.box(7.114, 1.362, 0.093, 1.929, 0.904, 0.046, 0xc0d4d7);
      room.box(7.114, 1.36, 0.121, 1.907, 0.881, 0.009, 0xeaf0e9, 0, "glass");
      room.box(7.115, 0.9, 0.13, 1.925, 0.025, 0.048, white);
      for (const s of [-1, 1])
        room.box(7.114 + s * 0.915, 1.754, 0.122, 0.025, 0.025, 0.012, iron);
      room.box(12.085, 1.377, 0.094, 0.355, 0.413, 0.081, 0xc1bdac);
    } else {
      room.box(0.75, 1.441, 0.072, 1.312, 0.61, 0.112, 0xf0e4cd);
      room.box(1.134, 1.455, 0.132, 0.241, 0.179, 0.037, steel);
      room.box(1.134, 1.452, 0.155, 0.216, 0.152, 0.015, porcelain);
    }
    for (const a of r.fixtures) {
      if (a.type === "window") continue;
      const turn =
        a.type === "balances" ? ((a.index === 0 ? 1 : -1) * Math.PI) / 2 : 0;
      const frame = fixtureFrame(kit, a, r.point, r.angle, turn);
      const { box, round, w, d } = frame;
      switch (a.type) {
        case "balances":
          balances(frame, a.index);
          break;
        case "table":
          table(frame);
          break;
        case "column":
          box(0, 1.222, 0, w, 2.444, d, 0xeee3cd);
          box(0, 0.044, 0, w, 0.088, d, ash);
          break;
        case "fire":
          round(0, 0.177, 0, 0.063, 0.333, 0xb6382c);
          box(0, 0.365, 0, 0.115, 0.057, 0.046, ink);
          break;
        case "bank":
          bench(frame, a.index);
          break;
        case "hood":
          extraction(frame, a.index);
          break;
        case "low":
          cupboard(frame, 0.801, 1);
          break;
        case "cases":
          glassCases(frame);
          break;
        case "teacher":
          instructor(frame);
          break;
        case "stack":
          for (let i = 0; i < a.index; i++)
            stool(frame, 0, 0.39 * (i + 0.5) - d / 2, true);
          break;
        case "pair":
        case "stools":
          for (const sign of [-1, 1])
            stool(frame, sign * w * 0.25, 0, a.type === "stools");
          break;
      }
    }
  }
  if (ids.length) {
    for (const t of oOpenings)
      if (t.ends.some(([, id]) => ids.includes(id))) reveal(kit, t);
    tile?.(ids, { tint: 0xd9cdb6, dark: 0x9b947f, repeat: 1.591 });
  }
  return ids;
}
