// The desk axes, hand of the screen and front-door offsets are not
// interchangeable in these adjacent rooms. See stromynka_electronics_fit.py.
import {
  electronicsRooms as rooms,
  electronicsDoors as doors,
  closed333,
} from "../data/stromynka-electronics.js";
import {
  localFrame,
  porcelain as paper,
  iron,
  ink,
} from "./interior-furniture.js";
import { planFixture } from "./equipment-plan.js";
import { fixtureFrame, cupboard, labFixturesPlan } from "./lab-furniture.js";
const steel = 0x9ca6ad,
  silver = 0xb6bfbf,
  white = 0xe6e1d6,
  oak = 0xb3824f,
  dark = 0x3d2921,
  black = 0x252a33,
  green = 0x235745,
  blue = 0x53779a,
  orange = 0xd48840;
const active = (r, f) =>
  f?.electronics && f.polygons.some((p) => p.id === r.id && p.sLab);
export function electronicsPlan(f) {
  if (!f?.electronics) return null;
  return labFixturesPlan(
    rooms
      .filter((r) => active(r, f))
      .flatMap((r) =>
        r.fixtures.filter(
          (o) => !["seat", "deskSeat", "heat", "bin"].includes(o.type),
        ),
      ),
  );
}

export function electronicsDetail(floor) {
  const lines = [];
  for (const [i, r] of rooms.entries()) {
    if (!active(r, floor)) continue;
    for (const o of r.fixtures) {
      if (!["scope", "motor", "operator"].includes(o.type)) continue;
      const { turn = 0, count } = o.index || {};
      const { rect, monitor, w } = planFixture(
        lines,
        r,
        o,
        (turn * Math.PI) / 2,
      );
      const screen = (x, wide = false) => {
        const size = wide ? 0.48 : 0.389;
        monitor(x, -0.146, size, 0.269, size - 0.045, 0.118);
      };
      const meter = (x) => rect(x, -0.081, 0.31, 0.251);
      if (!count) {
        screen(-0.295, true);
        meter(0.273);
        continue;
      }
      for (let j = 0; j < count; j++) {
        const u = ((j + 0.5 - count / 2) * w) / count;
        if (o.type === "motor" && j < 4) rect(u, -0.022, 0.429, 0.293);
        else if (o.type === "motor" || j % 2) meter(u);
        else screen(u, i === 2 && j === 0);
      }
    }
  }
  return lines;
}

function top({ box, w, d }) {
  box(0, 0.744, 0, w, 0.039, d, 0xd4d7d0);
  box(0, 0.701, -d / 2 + 0.088, w - 0.037, 0.081, 0.035, steel);
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - 0.043);
    box(u, 0.37, 0, 0.033, 0.703, 0.046, steel);
    box(u, 0.046, 0, 0.037, 0.052, d - 0.064, iron);
  }
}
function terminal({ box }, x, large = false) {
  const width = large ? 0.48 : 0.389;
  box(x, 0.933, -0.147, 0.064, 0.272, 0.076, black);
  box(x, 0.786, -0.145, 0.189, 0.03, 0.139, iron);
  box(x, 1.083, -0.146, width, 0.282, 0.043, black);
  box(x, 1.09, -0.119, width - 0.031, 0.234, 0.014, ink);
  box(x, 0.785, 0.123, width - 0.045, 0.029, 0.118, iron);
  box(x, 0.306, -0.09, 0.178, 0.492, 0.383, large ? black : silver);
  box(x, 0.433, 0.11, 0.134, 0.062, 0.025, iron);
}
function analyzer({ box }, x, i) {
  box(x, 0.874, -0.081, 0.31, 0.205, 0.251, silver);
  box(x, 0.896, 0.051, 0.172, 0.095, 0.013, 0x597382);
  if (i % 2) box(x, 0.844, 0.163, 0.286, 0.038, 0.212, 0xbbc5c6);
  for (let j = 0; j < 3; j++) {
    box(
      x - 0.104 + j * 0.104,
      0.874,
      0.231,
      0.031,
      0.023,
      0.04,
      j % 2 ? 0xa33027 : ink,
    );
  }
}
function drive({ box }, x) {
  box(x, 0.824, -0.022, 0.429, 0.073, 0.293, iron);
  box(x, 0.95, -0.024, 0.287, 0.217, 0.227, 0x255096);
  for (let j = -2; j < 3; j++)
    box(x + j * 0.046, 0.977, -0.024, 0.024, 0.211, 0.251, 0x315eae);
  for (const k of [-1, 1])
    box(x + k * 0.162, 0.957, -0.025, 0.057, 0.168, 0.192, 0x153782);
  box(x + 0.219, 0.965, -0.023, 0.074, 0.047, 0.049, steel);
  box(x - 0.056, 1.122, -0.031, 0.163, 0.085, 0.141, ink);
}
function furnish(kit, r, a, room) {
  const { turn = 0, count, blue: cool } = a.index || {},
    type = a.type;
  const f = fixtureFrame(kit, a, r.point, r.angle, (turn * Math.PI) / 2);
  const { box, round, w, d } = f;
  switch (type) {
    case "seat":
    case "deskSeat": {
      const sw = type === "deskSeat",
        color = sw ? black : cool ? blue : orange;
      box(0, 0.446, 0, w, 0.057, d, color);
      box(
        0,
        sw ? 0.821 : 0.678,
        d / 2 - 0.032,
        w - 0.023,
        sw ? 0.586 : 0.316,
        0.055,
        color,
      );
      for (const s of [-1, 1])
        box(s * (w / 2 - 0.052), 0.233, 0, 0.026, 0.419, d - 0.048, iron);
      break;
    }
    case "oak":
      return cupboard(f, 2.011, 2, oak, true);
    case "metal":
      return cupboard(
        f,
        1.939,
        Math.max(1, Math.round(w / 0.483)),
        silver,
        true,
      );
    case "side":
      cupboard(f, 0.79, 2, oak);
      round(-0.36, 1.025, 0, 0.069, 0.471, 0xbb3729);
      for (let i = 0; i < 4; i++)
        box(
          0.176 + i * 0.057,
          0.966,
          -0.041,
          0.051,
          0.35,
          0.197,
          i % 2 ? green : dark,
        );
      break;
    case "bin":
      return round(0, 0.199, 0, 0.124, 0.345, ink);
    case "pier":
      return box(0, 1.247, 0, w, 2.461, d, 0xb7cbb4);
    case "fire":
      round(0, 0.241, 0, 0.08, 0.431, 0xb6392a);
      box(0, 0.492, 0, 0.093, 0.069, 0.066, ink);
      break;
    case "heat":
      box(0, 0.411, 0, w, 0.521, d, white);
      for (let k = 0; k < 14; k++)
        box(((k - 6.5) * w) / 14, 0.396, -0.084, 0.07, 0.577, 0.056, paper);
      break;
    case "copy":
      box(-0.32, 0.405, 0, 0.671, 0.772, d, oak);
      box(-0.34, 1.103, 0.034, 0.511, 0.611, 0.333, black);
      for (let j = 0; j < 5; j++)
        box(j * 0.108 - 0.557, 1.132, 0.216, 0.017, 0.577, 0.032, iron);
      box(0.376, 0.58, 0, 0.624, 1.096, d, white);
      box(0.389, 0.981, 0.198, 0.457, 0.115, 0.182, 0x536889);
      for (const y of [0.229, 0.498, 0.743, 1.064])
        box(0.382, y, d / 2, 0.449, 0.041, 0.045, iron);
      break;
    case "teacher":
      top(f);
      box(-0.252, 0.797, 0, 0.331, 0.064, 0.239, 0x325941);
      box(-0.254, 0.835, 0, 0.323, 0.022, 0.231, paper);
      break;
    default:
      top(f);
      if (!count) {
        terminal(f, -0.295, true);
        analyzer(f, 0.273, 1);
        break;
      }
      const step = w / count;
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5 - count / 2) * step;
        if (j > 0) {
          box(u - step / 2, 0.726, 0, 0.011, 0.047, d, steel);
          box(u - step / 2, 0.384, -0.031, 0.03, 0.68, 0.054, silver);
        }
        if (type === "motor") {
          if (j < 4) drive(f, u);
          else analyzer(f, u, j);
        } else if (j % 2 === 0) terminal(f, u, room === 2 && j === 0);
        else analyzer(f, u, j);
      }
  }
}

function glazing({ box }, i, w, d) {
  const colour = [0xe7e6db, 0xf5ebca, 0xcacdd3][i],
    sash = [1.54, 1.441, 1.594][i],
    jamb = [0xb3ccb3, white, white][i];
  let left = 0;
  for (const u of [0.131, 0.365, 0.636, 0.866]) {
    const x = w * u,
      edge = x - sash / 2,
      gap = edge - left;
    box(left + gap / 2, 1.74, d - 0.048, gap, 1.722, 0.135, jamb);
    box(x, 1.78, d - 0.035, sash, 1.805, 0.055, 0xacc5cf);
    for (let k = 0; k < 11; k++)
      box(
        x + ((k - 5) * sash) / 11,
        1.751,
        d - 0.128,
        sash / 11.73,
        1.691,
        0.016,
        k % 4 === 0 ? 0xc1c7c4 : colour,
        0.264,
      );
    box(x, 0.891, d - 0.152, sash + 0.095, 0.052, 0.283, paper);
    box(x, 2.589, d - 0.099, sash + 0.061, 0.063, 0.071, silver);
    left = x + sash / 2;
  }
  box((w + left) / 2, 1.757, d - 0.048, w - left, 1.756, 0.139, jamb);
}
function walls(kit, r, i) {
  const f = localFrame(kit, ...r.origin, r.angle);
  const { box, beam } = f,
    d = [6.313, 6.311, 6.276][i],
    w = Math.hypot(...doors[i].a.map((x, j) => x - doors[i].b[j])),
    u = Math.hypot(...doors[i].centre.map((v, j) => v - r.origin[j])),
    { a, b } = doors[i].opening,
    width = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const bottom = [0xb0a09b, 0xd4c9a5, 0xc08d50][i],
    edge = [0xebe4da, oak, oak][i];
  for (const [x, span] of [
    [(u - width / 2) / 2, u - width / 2],
    [(u + width / 2 + w) / 2, w - u - width / 2],
  ]) {
    box(x, 0.549, 0.094, span, 0.887, 0.031, bottom);
    box(x, 1.008, 0.102, span, 0.059, 0.044, edge);
    if (i === 0) box(x, 1.721, 0.093, span, 1.373, 0.027, 0x9ec8a6);
  }
  for (const x of [0.109, w - 0.11]) {
    box(x, 0.553, d / 2, 0.037, 0.897, d - 0.129, bottom);
    box(x, 1.011, d / 2, 0.061, 0.064, d - 0.135, edge);
    if (i === 0) box(x, 1.725, d / 2, 0.041, 1.374, d - 0.129, 0x9abea0);
    // The ordinary cutaway wall is low on approach. Give the door
    // between the two cabinets and the board a matching solid back.
    if (i === 2 && x < w / 2)
      box(x, 1.744, d / 2, 0.047, 1.421, d - 0.129, white);
  }
  const shade = [dark, oak, 0x74502e][i];
  for (const k of [-1, 1])
    box(u + k * (width / 2 + 0.033), 1.031, 0.016, 0.067, 2.066, 0.222, shade);
  box(u, 2.09, 0.017, width + 0.134, 0.083, 0.231, shade);
  // Keep the closed leaf visually distinct from an open frame.
  if (i === 2) {
    const { centre: v, width: h } = closed333;
    box(0.162, 1.044, v, 0.05, 2.049, h, 0xe3dccd);
    for (const dir of [-1, 1])
      box(0.166, 1.04, v + dir * (h / 2 + 0.019), 0.073, 2.08, 0.054, oak);
    box(0.166, 2.101, v, 0.073, 0.06, h + 0.106, oak);
    box(0.195, 0.857, v, 0.033, 0.068, h - 0.04, 0xc8beae);
    box(0.165, 1.688, 4.432, 0.052, 1.027, 1.866, green);
  }
  const screenZ = [1.456, 3.124, 2.976][i],
    side = i === 2 ? -1 : 1;
  const screenX = i === 2 ? w - 0.157 : 0.159;
  if (!i) box(0.161, 1.667, 4.177, 0.036, 1.297, 3.586, green);
  box(screenX, 1.821, screenZ, 0.044, 1.361, 1.746, paper);
  for (const y of [1.124, 2.534])
    box(screenX, y, screenZ, 0.081, 0.052, 1.825, ink);
  const x = screenX + side * 2.841;
  box(x, 2.273, screenZ, 0.304, 0.144, 0.309, white);
  box(x - side * 0.163, 2.273, screenZ - 0.057, 0.037, 0.073, 0.091, black);
  beam([x, 2.334, screenZ], [x, 2.639, screenZ], 0.036, iron);
  // Flush cable track between the wall and the instrument bank.
  box(u, 0.021, 1.421, 0.032, 0.011, 2.728, i === 1 ? silver : 0x896749);
  if (i === 1) {
    for (let k = 0; k < 5; k++) {
      const z = 1.756 + k * 0.838;
      box(w - 0.151, 1.793, z, 0.024, 0.72, 0.609, paper);
      for (let b = 0; b < 3; b++)
        box(
          w - 0.168,
          1.58 + b * 0.172,
          z,
          0.017,
          0.068,
          0.479,
          b === 1 ? 0x7794ad : silver,
        );
    }
  }

  if (i === 2) {
    for (let k = 0; k < 6; k++) {
      const x = 3.458 + 0.667 * k;
      box(x, 1.738, 0.136, 0.588, 0.791, 0.021, paper);
      for (let b = 0; b < 3; b++)
        box(
          x,
          1.478 + b * 0.187,
          0.153,
          0.477,
          0.059,
          0.012,
          b === 1 ? 0x729392 : steel,
        );
    }
  }
  glazing(f, i, w, d);
}
export function electronicsInterior(kit, f, tile, details) {
  if (!f?.electronics) return [];
  const small = details.fittings(),
    ids = [];
  for (const [i, r] of rooms.entries()) {
    if (!active(r, f)) continue;
    for (const a of r.fixtures) furnish(small, r, a, i);
    walls(small, r, i);
    tile(
      [r.id],
      i === 1
        ? { terrazzo: true, tint: 0x9caab7, dark: 0x7d8d9d, repeat: 1.923 }
        : { tint: i ? 0xd4ad79 : 0xd9b685, dark: 0x976444, repeat: 1.228 },
    );
    ids.push(r.id);
  }
  return ids;
}
