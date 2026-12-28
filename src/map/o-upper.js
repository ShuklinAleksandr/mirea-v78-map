// See docs/vr-audit/o-upper.md. Single fixtures for the plan, geometry
// and origin validation. The side room appears only as a labelled door.
import { planFixture } from "./equipment-plan.js";
import { o604, oUpperRooms, oUpperDoors } from "../data/o-upper.js";
import { localFrame, porcelain, iron, ink } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  extraction,
  labFixturesPlan,
  table,
  reveal,
  shelfItems,
} from "./lab-furniture.js";

const visible = (f) =>
  f.oUpper
    ? oUpperRooms.filter((r) => f.polygons.some((p) => p.id === r.id && p.oLab))
    : [];
const steel = 0x9ca5ae,
  metal = 0x717c88,
  white = 0xe6e7e5,
  blue = 0xabc4de,
  ash = 0xbebdb8,
  black = 0x272d35,
  orange = 0xd77a32,
  denim = 0x5279ac,
  wood = 0xe1cfac;

export function oUpperDetail(floor) {
  const lines = [];
  for (const r of visible(floor))
    for (const p of r.fixtures) {
      const { type, index } = p;
      const { rect, line, circle, w, d } = planFixture(lines, r, p);
      const instructor = type === "teacher" && r.id === o604;
      if (type === "desk" || instructor) {
        const dir = instructor ? -1 : 1;
        for (const z of [-0.204, 0.204])
          rect(-dir * (w / 2 - 0.169), z, 0.285, 0.317);
        if (instructor) {
          const x = -w / 2 + 0.215;
          line(x - 0.022, 0.018, x - 0.022, 0.388);
          rect(x + 0.113, -0.042, 0.118, 0.227);
        }
      } else if (type === "row") {
        for (let i = 0; i < index; i++)
          rect(0, ((i + 0.5) * d) / index - d / 2, 0.266, 0.299);
      } else if (type === "sink") rect(-0.143, 0, 0.379, 0.305);
      else if (type === "teacher" || type === "office")
        rect(0.077, -0.232, 0.266, 0.299);
      else if (type === "counter") rect(0.451, -0.019, 0.219, 0.244);
      else if (type === "bank") {
        const a = -d / 2 + 0.535,
          b = -d / 2 + 0.275;
        rect(0, b, 0.398, 0.34);
        if (index === 0) {
          circle(-0.306, b, 0.113);
          rect(0.265, a + 0.299, 0.277, 0.27);
        } else if (index === 2) {
          rect(0.247, a + 0.304, 0.35, 0.483);
          rect(-0.246, a + 0.401, 0.29, 0.278);
          circle(-0.273, b, 0.062);
        } else {
          for (const x of [-0.27, 0.27])
            for (let i = 0; i < 3; i++)
              rect(x, a + 0.25 + 0.604 * i, 0.222, 0.16);
        }
      }
    }
  return lines;
}
export function oUpperPlan(f) {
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
      if (["row", "fire", "bins", "stand"].includes(a.type)) continue;
      const { x, z, u, v } = a;
      if (a.type === "desk") {
        const start = x + 0.336;
        line([start, z], [u, z]);
        line([u, z], [u, v]);
        line([u, v], [start, v]);
        line([start, v], [start, z]);
        for (const t of [z + 0.215, v - 0.215])
          line([x + 0.079, t], [start - 0.048, t]);
        continue;
      }
      lines.push(...labFixturesPlan([a]));
      if (a.type === "bank") {
        line([x, z + 0.53], [u, z + 0.53]);
        line([(x + u) / 2, z + 0.53], [(x + u) / 2, v]);
      }
    }
  }
  return lines;
}

// Matching pairs of padded seats have an exposed tube above the back.
function seats({ box, beam }, x, a, colors) {
  for (let i = 0; i < 2; i++) {
    const z = i === 0 ? -0.204 : 0.204;
    const tone = colors[i],
      base = x - a * 0.129;
    box(x, 0.405, z, 0.285, 0.056, 0.317, tone);
    box(base, 0.612, z, 0.04, 0.32, 0.298, tone);
    box(base, 0.792, z, 0.037, 0.058, 0.24, tone);
    for (const side of [-1, 1]) {
      const v = z + side * 0.146;
      beam([x + a * 0.132, 0.018, v], [x + a * 0.077, 0.402, v], 0.019, metal);
      beam([x - a * 0.14, 0.018, v], [base, 0.757, v], 0.021, metal);
      beam([base, 0.757, v], [base, 0.812, z + 0.11 * side], 0.018, steel);
      beam(
        [base, 0.812, z + 0.11 * side],
        [base, 0.85, z + 0.055 * side],
        0.018,
        steel,
      );
      box(x, 0.372, v, 0.264, 0.021, 0.022, metal);
    }
    box(base, 0.85, z, 0.118, 0.016, 0.018, steel, Math.PI / 2);
  }
}
function doubleDesk(f, index, instructor = false) {
  const { w, d, box } = f;
  const a = instructor ? -1 : 1;
  const x = a * (w * 0.5 - 0.215);
  box(x, 0.713, 0, 0.423, 0.047, d - 0.011, wood);
  box(x, 0.681, 0, 0.417, 0.019, d - 0.018, 0xbdaf92);
  box(x + a * 0.136, 0.519, 0, 0.033, 0.262, d - 0.108, steel);
  for (let i = 0; i < 3; i++)
    box(x + a * 0.154, 0.519, (i - 1) * 0.201, 0.008, 0.017, 0.106, metal);
  for (const s of [-1, 1]) {
    const z = s * (d * 0.5 - 0.068);
    box(x, 0.348, z, 0.102, 0.646, 0.054, steel);
    box(x, 0.042, z, 0.4, 0.06, 0.052, steel);
    box(x, 0.663, z, 0.389, 0.036, 0.048, metal);
    for (const u of [-0.167, 0.167])
      box(x + u, 0.015, z, 0.047, 0.03, 0.051, black);
  }
  const pair = instructor
    ? [denim, orange]
    : [
        [orange, orange],
        [denim, denim],
        [denim, orange],
        [orange, denim],
      ][(index + Math.floor(index / 4) * 2) % 4];
  seats(f, -a * (w * 0.5 - 0.169), a, pair);
  if (!instructor) return;
  box(x, 0.747, 0.203, 0.201, 0.021, 0.201, black);
  box(x - 0.022, 0.839, 0.203, 0.051, 0.172, 0.051, black);
  box(x - 0.022, 1.012, 0.203, 0.041, 0.271, 0.371, black);
  box(x + 0.002, 1.012, 0.203, 0.009, 0.247, 0.342, 0x243b53);
  box(x + 0.113, 0.747, -0.042, 0.118, 0.02, 0.227, ink);
  box(x - 0.016, 0.749, -0.162, 0.058, 0.023, 0.049, black);
  box(x, 0.359, 0.281, 0.169, 0.413, 0.18, black);
}
function swivel({ round, box, beam }, x, z, back = false) {
  round(x, 0.214, z, 0.025, 0.395, black);
  box(x, 0.434, z, 0.266, 0.055, 0.299, black);
  box(x, 0.413, z, 0.292, 0.039, 0.266, black);
  if (back) {
    box(x, 0.638, z - 0.153, 0.246, 0.264, 0.058, black);
    box(x, 0.5, z - 0.142, 0.036, 0.212, 0.037, black);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    const u = Math.cos(a) * 0.143,
      v = Math.sin(a) * 0.143;
    beam([x, 0.088, z], [x + u, 0.038, z + v], 0.022, black);
    round(x + u, 0.024, z + v, 0.019, 0.04, black);
  }
  if (!back) {
    const pt = (i) => [
      x + Math.cos((i * Math.PI) / 6) * 0.141,
      0.186,
      z + Math.sin((i * Math.PI) / 6) * 0.141,
    ];
    for (let i = 0; i < 12; i++) beam(pt(i), pt(i + 1), 0.012, black);
    for (const i of [1, 5, 9]) beam([x, 0.186, z], pt(i), 0.012, black);
  }
}
function staff(f) {
  const { w, d, box } = f,
    z = d * 0.5 - 0.244;
  box(0, 0.745, z, w, 0.049, 0.485, ash);
  box(0, 0.413, d * 0.5 - 0.023, w - 0.019, 0.611, 0.032, white);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.022);
    box(x, 0.412, z, 0.034, 0.602, 0.432, white);
    for (const b of [-1, 1])
      box(x, 0.062, z + b * 0.182, 0.032, 0.124, 0.033, metal);
  }
  swivel(f, 0.077, -0.232, true);
}
function screen({ box }) {
  box(4.491, 1.634, 2.214, 0.059, 1.291, 2.426, ink);
  box(4.457, 1.634, 2.214, 0.013, 1.239, 2.37, 0xf6f5ee);
  box(4.427, 2.302, 2.214, 0.083, 0.086, 2.503, white);
  box(4.442, 2.084, 0.51, 0.128, 0.26, 0.803, white);
  box(4.377, 1.989, 0.51, 0.018, 0.036, 0.715, metal);
  box(4.428, 2.14, 3.911, 0.109, 0.138, 0.156, porcelain);
  box(1.057, 2.305, 2.277, 0.035, 0.373, 0.042, metal);
  box(1.057, 2.106, 2.277, 0.246, 0.1, 0.326, porcelain);
  box(1.178, 2.106, 2.211, 0.031, 0.067, 0.067, ink);
  box(3.21, 1.63, 0.085, 0.418, 0.224, 0.117, white);
  box(3.221, 1.626, 0.145, 0.388, 0.043, 0.01, metal);
}

function whiteboard({ w, d, box }, againstScreen) {
  const width = w - 0.106;
  box(0, 1.336, 0, width, 0.894, 0.046, metal);
  box(0, 1.336, 0.026, width - 0.023, 0.865, 0.017, 0xeff2ee);
  box(0, 0.881, 0.027, width - 0.013, 0.025, 0.085, steel);
  box(-width / 2 + 0.102, 1.638, 0.044, 0.058, 0.114, 0.019, denim);
  for (const side of [-1, 1]) {
    const x = side * (width / 2 + 0.019);
    box(x, 0.762, 0, 0.026, 1.37, 0.028, steel);
    box(x, 0.077, 0, 0.042, 0.034, d - 0.018, steel);
    box(x, 1.331, 0, 0.024, 0.048, 0.077, black);
    for (const b of [-1, 1])
      box(x, 0.038, b * (d / 2 - 0.039), 0.034, 0.058, 0.036, ink);
  }
  if (!againstScreen) box(0.273, 0.912, 0.046, 0.128, 0.021, 0.022, 0x385faa);
}
function cases(f, upper) {
  const { w, d, box } = f,
    n = upper ? 4 : 6;
  cupboard(f, 1.747, n, white, true);
  for (let i = upper ? 0 : 1; i < (upper ? n : n - 1); i++) {
    const x = ((i + 0.5 - n * 0.5) * w) / n,
      h = w / n - 0.039;
    box(x, 1.37, d / 2 - 0.014, h, 0.683, 0.016, 0x47535d);
    for (let j = 0; j < 2; j++) {
      const y = 1.14 + j * 0.246;
      box(x, y, d / 2 - 0.011, h, 0.012, 0.019, metal);
      for (let k = 0; k < 3; k++) {
        const tall = 0.075 + ((k + 4 * i + j) % 5) * 0.021;
        box(
          x + (k - 1) * h * 0.26,
          y + tall * 0.5,
          d / 2 - 0.004,
          h * 0.216,
          tall,
          0.008,
          [0xd5d4cb, 0x996c49, 0x637892, 0xc0ad7f][(i + j + k) % 4],
        );
      }
    }
    box(x, 1.37, d / 2 + 0.003, h, 0.68, 0.007, 0x9fbdd3, 0, "glass");
  }
}
function singleHood(f) {
  const { box, w, d, round, beam } = f;
  cupboard(f, 0.75, 2);
  box(0, 0.784, 0, w, 0.047, d, steel);
  box(0, 1.379, -d / 2 + 0.023, w, 1.144, 0.041, 0xc4caca);
  box(0, 1.338, 0, w - 0.017, 0.022, d, steel);
  for (const s of [-1, 1])
    box(s * (w / 2 - 0.026), 1.359, 0, 0.05, 1.124, d, 0xc3caca);
  box(0, 1.843, 0, w, 0.169, d, 0xc3caca);
  box(0, 1.519, d / 2 - 0.017, w - 0.055, 0.471, 0.025, 0xafcbd9, 0, "glass");
  box(0, 1.289, d / 2 - 0.017, w - 0.037, 0.031, 0.034, metal);
  box(0, 1.759, 0, w - 0.111, 0.024, 0.111, white, 0, "light");
  box(-0.214, 0.821, -0.058, 0.241, 0.027, 0.169, metal);
  round(-0.217, 0.896, -0.051, 0.045, 0.138, 0x93abbc);
  round(0.044, 1.998, 0, 0.077, 0.163, steel);
  beam([0.044, 2.073, 0], [-0.154, 2.224, -0.025], 0.139, steel);
  round(-0.154, 2.328, -0.025, 0.077, 0.211, steel);
  for (const y of [1.971, 2.021, 2.303, 2.398])
    round(
      y < 2.1 ? 0.044 : -0.154,
      y,
      y < 2.1 ? 0 : -0.025,
      0.08,
      0.019,
      metal,
    );
}
function basin(f) {
  const { box, w, d, round, beam } = f;
  cupboard(f, 0.733, 2);
  box(0, 0.76, 0, w, 0.053, d, ash);
  box(-0.143, 0.79, 0, 0.379, 0.014, 0.305, steel);
  box(-0.143, 0.798, 0, 0.342, 0.006, 0.269, 0x81929b);
  round(-0.145, 0.909, -0.181, 0.013, 0.238, metal);
  beam([-0.145, 1.02, -0.181], [-0.141, 1.01, -0.029], 0.023, metal);
  box(0.221, 0.814, 0.054, 0.096, 0.053, 0.092, white);
}
function endBench(f, index) {
  const { w, d, box, round } = f;
  table(f);
  const back = -d / 2 + 0.034;
  for (let i = 0; i < 3; i++)
    box(
      (i - 1) * (w / 2 - 0.041),
      1.167,
      back + 0.118,
      0.031,
      0.845,
      0.268,
      steel,
    );
  for (const y of [1.148, 1.581]) box(0, y, back + 0.118, w, 0.033, 0.269, ash);
  box(0, 1.154, back, w, 0.785, 0.04, steel);
  if (!index) {
    for (let i = 0; i < 4; i++)
      round(-w * 0.279 + i * 0.107, 0.904, 0.022, 0.042, 0.282, 0xb63b39);
    for (const y of [0.907, 1.016])
      box(-w * 0.21, y, 0.033, 0.473, 0.016, 0.119, white);
    box(w * 0.248, 0.862, 0.066, 0.296, 0.183, 0.212, 0x607382);
    box(w * 0.248, 0.961, 0.06, 0.27, 0.03, 0.19, black);
    box(-0.368, 1.694, back + 0.088, 0.341, 0.216, 0.019, white);
    box(-0.368, 1.785, back + 0.105, 0.343, 0.048, 0.018, 0xbc4e3b);
  } else {
    for (const x of [-0.61, -0.3, 0, 0.285, 0.621]) {
      box(x, 0.816, 0.025, 0.217, 0.1, 0.132, white);
      box(x, 0.874, 0.039, 0.159, 0.015, 0.07, ink);
    }
  }
  shelfItems(f, 7, 0.096, 1.165, back + 0.155, w * 0.846);
}
// Three benches with one front basin and opposing study positions.
// Separate slab strips leave the recess open, including its drain.
function island(f, index) {
  const { w, d, box, round, beam } = f,
    front = -d / 2,
    end = d / 2;
  const a = front + 0.535,
    b = front + 0.275;
  box(0, 0.406, b, w - 0.074, 0.714, 0.481, steel);
  box(0, 0.054, b, w - 0.123, 0.09, 0.397, metal);
  for (const s of [-1, 1]) {
    const x = s * w * 0.249;
    box(x, 0.416, front + 0.029, w / 2 - 0.037, 0.685, 0.027, white);
    box(x, 0.707, front + 0.015, 0.161, 0.018, 0.019, metal);
    box(s * (w / 2 - 0.032), 0.418, b, 0.023, 0.683, 0.473, white);
    box(s * 0.34, 0.782, b, w / 2 - 0.19, 0.069, 0.529, ash);
  }
  box(0, 0.706, b, 0.398, 0.033, 0.34, 0xb8b8b2);
  for (const s of [-1, 1]) {
    box(0, 0.782, b + 0.218 * s, 0.394, 0.071, 0.104, ash);
    box(0, 0.758, b + 0.151 * s, 0.394, 0.117, 0.027, white);
    box(0.189 * s, 0.758, b, 0.024, 0.118, 0.324, white);
  }
  round(0.025, 0.73, b + 0.049, 0.036, 0.011, metal);
  round(0.017, 0.898, b + 0.212, 0.014, 0.223, metal);
  beam([0.017, 0.993, b + 0.212], [0.019, 0.992, b + 0.049], 0.019, metal);
  box(0.019, 0.982, b + 0.049, 0.019, 0.053, 0.02, steel);
  box(0.019, 0.876, b + 0.212, 0.081, 0.017, 0.024, 0x298764);
  const mid = (end + a) * 0.5;
  box(0, 0.791, mid, w, 0.057, end - a, ash);
  for (const s of [-1, 1]) {
    const x = (w / 2 - 0.045) * s;
    box(x, 0.748, mid, 0.037, 0.034, end - a - 0.02, metal);
    for (const z of [a + 0.069, mid, end - 0.046])
      box(x, 0.386, z, 0.041, 0.738, 0.044, steel);
  }
  for (const z of [a, mid, end - 0.027]) {
    box(0, 1.152, z, 0.109, 0.673, 0.045, steel);
    for (const s of [-1, 1])
      box(s * 0.059, 0.924, z, 0.017, 0.077, 0.039, white);
  }
  box(0, 1.484, mid, 0.105, 0.044, end - a, steel);
  box(0, 1.179, mid, 0.076, 0.027, end - a, metal);
  for (const s of [-1, 1]) {
    const x = 0.044 * s;
    for (let i = 0; i < 3; i++) {
      const z = a + 0.262 + i * 0.602;
      round(x, 0.9, z, 0.011, 0.147, metal);
      beam([x, 0.966, z], [s * 0.222, 1.102, z], 0.019, steel);
      beam([s * 0.221, 1.101, z], [s * 0.253, 1.091, z], 0.018, steel);
      box(x, 0.942, z, 0.019, 0.018, 0.066, 0x377e59);
    }
  }
  if (index === 0) {
    round(-0.306, 1.019, b, 0.102, 0.41, 0xc7b46b);
    round(-0.306, 1.234, b, 0.113, 0.025, white);
    box(0.265, 0.933, a + 0.299, 0.277, 0.228, 0.27, porcelain);
    box(0.265, 1.069, a + 0.299, 0.179, 0.046, 0.224, black);
    box(0.402, 0.935, a + 0.307, 0.014, 0.091, 0.175, 0x425878);
  } else if (index === 2) {
    box(0.247, 0.847, a + 0.304, 0.35, 0.049, 0.483, steel);
    box(0.25, 0.912, a + 0.304, 0.323, 0.082, 0.449, 0xaeba52);
    box(-0.246, 0.842, a + 0.401, 0.29, 0.037, 0.278, 0xbec5ce);
    round(-0.246, 0.871, a + 0.401, 0.093, 0.027, metal);
    box(-0.247, 0.872, a + 0.271, 0.154, 0.038, 0.058, ink);
    round(-0.273, 0.92, b, 0.062, 0.197, 0xb7d4e5);
  } else {
    for (const x of [-0.27, 0.27])
      for (let i = 0; i < 3; i++) {
        const z = a + 0.25 + 0.604 * i;
        box(x, 0.832, z, 0.222, 0.019, 0.16, 0x304b8e);
        round(x, 1.082, z, 0.009, 0.508, metal);
        box(x, 1.214, z, 0.129, 0.013, 0.024, ink);
      }
  }
}

function windows({ box, w, d }, school) {
  const n = school ? 2 : 5;
  const span = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * span;
    box(x, 1.614, 0.02, span - 0.014, 1.552, 0.042, 0xddf1fc, 0, "light");
    box(x, 2.38, -0.019, span, 0.06, 0.108, white);
    box(x, 0.826, -0.029, span, 0.039, 0.127, white);
    for (const side of [-1, 0, 1])
      box(
        x + side * (span / 2 - 0.022),
        1.61,
        -0.005,
        0.046,
        1.518,
        0.028,
        white,
      );
    const count = 21;
    for (let j = 0; j < count; j++) {
      const u = x + ((j - (count - 1) / 2) * span) / count;
      box(
        u,
        1.611,
        -0.041,
        span / (count - 0.5),
        1.443,
        0.019,
        i % 2 ? 0xa9c8e3 : 0xc9d8e3,
        school && !i ? 0.669 : 0.382,
      );
    }
    const depth = Math.min(d - 0.016, 0.093);
    box(x, 0.393, 0.019, span * 0.54, 0.363, depth - 0.037, steel);
    for (let j = -7; j <= 7; j++)
      box(
        x + j * span * 0.034,
        0.395,
        -d / 2 + 0.023,
        0.043,
        0.413,
        0.041,
        white,
      );
    box(x, 0.592, 0, span, 0.024, 0.021, white);
  }
}
function roomDetail(f, r, school) {
  for (const a of r.fixtures) {
    const turn =
      a.type === "board" && school
        ? -Math.PI / 2
        : a.type === "return" ||
            (a.type === "cases" && school) ||
            (a.type === "bench" && !a.index)
          ? Math.PI / 2
          : ["cases", "bench"].includes(a.type) || (a.type === "low" && school)
            ? -Math.PI / 2
            : 0;
    const frame = fixtureFrame(f, a, r.point, r.angle, turn);
    const { box, beam, round, w, d } = frame;
    switch (a.type) {
      case "window":
        windows(frame, school);
        break;
      case "column":
        box(0, 1.241, 0, w, 2.482, d, blue);
        box(0, 0.044, 0, w, 0.088, d, iron);
        break;
      case "desk":
        doubleDesk(frame, a.index);
        break;
      case "cases":
        cases(frame, !school);
        break;
      case "teacher":
        if (school) doubleDesk(frame, 0, true);
        else staff(frame);
        break;
      case "office":
        staff(frame);
        break;
      case "row":
        for (let i = 0; i < a.index; i++)
          swivel(frame, 0, ((i + 0.5) * d) / a.index - d / 2);
        break;
      case "board":
        whiteboard(frame, school);
        break;
      case "bank":
        island(frame, a.index);
        break;
      case "bench":
        endBench(frame, a.index);
        break;
      case "hood":
        if (school) singleHood(frame);
        else extraction(frame, 1);
        break;
      case "tall":
        cupboard(frame, 1.687, 2, white, true);
        break;
      case "low":
        cupboard(frame, school ? 0.68 : 0.769, 1);
        if (!school) {
          box(0, 0.924, 0, 0.298, 0.308, 0.342, ink);
          box(0, 0.917, 0.177, 0.258, 0.133, 0.026, steel);
          box(0, 0.974, 0.195, 0.221, 0.031, 0.013, black);
        }
        break;
      case "fridge":
        box(0, 0.954, 0, w, 1.881, d, white);
        box(0, 1.435, d / 2 - 0.015, w, 0.017, 0.024, metal);
        box(0.156, 1.326, d / 2 - 0.016, 0.037, 0.13, 0.024, steel);
        break;
      case "fire":
        box(0, 0.124, 0, w, 0.216, d, 0xc13e28);
        round(0, 0.343, 0, 0.063, 0.335, 0xce332a);
        box(0, 0.376, -0.059, 0.063, 0.103, 0.015, white);
        box(0, 0.523, 0, 0.131, 0.044, 0.058, ink);
        break;
      case "stand":
        for (const s of [-1, 1])
          beam([0, 0.034, 0], [s * 0.165, 0.023, s * 0.226], 0.025, metal);
        beam([0.164, 0.036, -0.236], [-0.164, 0.036, 0.236], 0.023, metal);
        round(0, 0.727, 0, 0.015, 1.429, metal);
        box(0, 1.514, 0, 0.086, 0.173, 0.743, metal);
        box(0.044, 1.506, 0, 0.015, 0.122, 0.702, white);
        break;
      case "counter":
        table(frame);
        box(0.451, 0.87, -0.019, 0.219, 0.213, 0.244, white);
        box(0.451, 0.888, 0.11, 0.119, 0.074, 0.021, 0x315b71);
        break;
      case "return":
        table(frame);
        box(-0.064, 0.919, -0.094, 0.401, 0.311, 0.024, white);
        box(-0.064, 1.053, -0.08, 0.403, 0.053, 0.013, 0xb43734);
        break;
      case "sink":
        basin(frame);
        break;
      case "bins":
        for (const s of [-1, 1]) {
          box(s * 0.117, 0.184, 0, 0.201, 0.361, 0.284, white);
          box(s * 0.117, 0.366, 0, 0.21, 0.076, 0.294, metal);
          box(s * 0.117, 0.397, 0.036, 0.171, 0.033, 0.183, white);
        }
        break;
      case "table":
        table(frame);
        box(-0.266, 0.773, -0.015, 0.212, 0.018, 0.249, 0xc3492d);
        box(-0.264, 0.789, -0.014, 0.197, 0.014, 0.241, white);
        box(0.445, 0.774, 0, 0.384, 0.016, 0.319, black);
        box(0.445, 0.919, 0, 0.294, 0.284, 0.274, porcelain);
        box(0.445, 0.978, 0.145, 0.213, 0.02, 0.02, metal);
        swivel(frame, 0.083, 0.124);
        break;
    }
  }
}
export function oUpperInterior(kit, f, tile) {
  const ids = [];
  for (const r of visible(f)) {
    ids.push(r.id);
    const school = r.id === o604;
    const room = localFrame(kit, ...r.origin, r.angle);
    if (school) screen(room);
    else {
      const { box } = room;
      box(6.049, 1.745, 0.106, 0.428, 0.304, 0.104, white);
      box(6.061, 1.745, 0.162, 0.302, 0.172, 0.022, 0xd4d8d1);
      for (const x of [3.612, 5.401, 10.18]) {
        box(x, 2.124, 0.061, 0.274, 0.189, 0.034, white);
        for (let j = 0; j < 5; j++)
          box(x, 2.065 + 0.029 * j, 0.084, 0.249, 0.012, 0.014, steel);
      }
      box(0.047, 1.961, 0.547, 0.045, 0.086, 0.324, 0xb5397a);
    }
    roomDetail(kit, r, school);
  }
  if (ids.length) {
    for (const t of oUpperDoors)
      if (t.ends.some(([, id]) => ids.includes(id))) reveal(kit, t);
    tile?.(ids, { tint: 0xd9cfaf, dark: 0x9a937b, repeat: 1.591 });
  }
  return ids;
}
