// Freestanding benches and glazed partition in ITHT 167–174.
// Keep the cutaway open. The hanging ducts show the observation side
// without hiding the narrow return at the far end of the island.
import { planFixture } from "./equipment-plan.js";
import { analysisRooms, analysisDoors, o225 } from "../data/o-analysis.js";
import { localFrame, porcelain, iron, ink } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  hood,
  reveal,
} from "./lab-furniture.js";
const ash = 0xbbc0c3,
  steel = 0x9ca8b3,
  white = 0xe7e6df,
  chrome = 0x8e99a7,
  blue = 0x3371ac,
  black = 0x292f39,
  red = 0xb72d31;
const visible = (f) =>
  f.oAnalysis
    ? analysisRooms.filter((r) =>
        f.polygons.some((p) => p.id === r.id && p.oAnalysis),
      )
    : [];
const cut = 0.149;
function analysisTurn(type) {
  return type === "windowDesk"
    ? Math.PI
    : ["glass", "balance", "teacher", "book", "narrow"].includes(type)
      ? -Math.PI / 2
      : ["shelf", "tall", "instrument", "monitor"].includes(type)
        ? Math.PI / 2
        : 0;
}
export function analysisDetail(floor) {
  const lines = [];
  for (const r of visible(floor))
    for (const p of r.fixtures) {
      const { type, index: i } = p;
      const { rect, circle, w, d, monitor } = planFixture(
        lines,
        r,
        p,
        analysisTurn(type),
      );
      const pc = (x, z, face = 1) =>
        monitor(x, z, 0.365, face * 0.175, 0.263, 0.093);
      if (type === "island") {
        pc(0.353 - w / 2, -0.273, -1);
        for (const x of [0.082, 0.693, 1.085]) rect(x, -0.43, 0.193, 0.16);
      } else if (type === "windowDesk") {
        if (i === 1) {
          for (let j = 0; j < 3; j++) rect(-0.275 + j * 0.523, 0, 0.443, 0.301);
          pc(-0.872, -0.044);
        } else {
          pc(-w * 0.22, -0.064);
          if (i === 2) rect(w * 0.185, 0.017, 0.399, 0.304);
        }
      } else if (type === "monitor") pc(-0.092, -0.041);
      else if (type === "instrument") {
        rect(0.17, 0, 0.549, 0.516);
        rect(-0.259, 0, 0.209, 0.403);
      } else if (type === "analyser") {
        pc(-0.346, -0.055);
        rect(0.231, 0, 0.497, 0.306);
      } else if (type === "stool") circle(0, 0, 0.469 * Math.min(w, d));
      else if (type === "balance") rect(0, 0, 0.479, 0.303);
      else if (type === "sinkEnd" || type === "basin")
        rect(0, 0, Math.min(w * 0.668, 0.401), 0.286);
    }
  return lines;
}
export function analysisPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  const out = [];
  for (const r of rooms) {
    const line = ([x, z], [a, b]) => out.push(x, 0.14, z, a, 0.14, b);
    for (const a of r.fixtures) {
      if (["stool", "gas", "fire"].includes(a.type)) continue;
      const { x, z, u, v } = a;
      if (a.type === "sinkEnd") {
        const points = [
          [x, z],
          [u - cut, z],
          [u, z + cut],
          [u, v - cut],
          [u - cut, v],
          [x, v],
        ];
        for (let i = 1; i < points.length; i++)
          line(r.point(points[i - 1]), r.point(points[i]));
      } else if (a.type === "island") {
        const sides = a.points;
        sides.forEach((p, i) => line(p, sides[(i + 1) % 4]));
        line(r.point([x, (z + v) / 2]), r.point([u, (z + v) / 2]));
      } else out.push(...labFixturesPlan([a]));
    }
  }
  return out;
}
function stool({ w, d, round }, small) {
  const radius = 0.469 * Math.min(w, d);
  round(0, 0.419, 0, radius, 0.045, black);
  round(0, 0.202, 0, 0.022, 0.394, iron);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    small.box(0, 0.056, 0, 2 * radius * 0.846, 0.027, 0.023, black, a * 0.5);
    small.box(
      0.8 * radius * Math.cos(a),
      0.024,
      0.8 * radius * Math.sin(a),
      0.027,
      0.036,
      0.027,
      black,
    );
  }
}
function bench({ box, w, d }, small, high = false) {
  box(0, 0.726, 0, w, 0.035, d, ash);
  box(0, 0.688, 0, w - 0.017, 0.043, d - 0.038, white);
  for (const sign of [-1, 1]) {
    const x = sign * (w * 0.5 - 0.022);
    for (const z of [0.026 - d * 0.5, d * 0.5 - 0.026])
      box(x, 0.35, z, 0.027, 0.685, 0.027, steel);
    small.box(x, 0.104, 0, 0.031, 0.033, d - 0.049, steel);
  }
  if (!high) return;
  const n = 2;
  for (let j = 0; j <= n; j++)
    box(
      (j / n - 0.5) * (w - 0.039),
      1.032,
      -d * 0.25,
      0.036,
      0.59,
      d * 0.5,
      steel,
    );
  for (const y of [1.029, 1.336]) box(0, y, -d * 0.25, w, 0.027, d * 0.5, ash);
  box(0, 1.035, -d * 0.5 + 0.011, w, 0.589, 0.018, porcelain);
}
function monitor({ box }, small, x, z, face = 1) {
  box(x, 0.76, z, 0.144, 0.032, 0.105, ink);
  box(x, 0.843, z, 0.043, 0.15, 0.037, black);
  box(x, 0.963, z, 0.365, 0.216, 0.038, black);
  small.box(x, 0.963, z + 0.021 * face, 0.339, 0.187, 0.007, 0x293848);
  small.box(x, 0.754, z + 0.175 * face, 0.263, 0.016, 0.093, ink);
  small.box(
    x + face * 0.182,
    0.759,
    z + 0.169 * face,
    0.045,
    0.024,
    0.062,
    black,
  );
}
function aisleIsland(fr, small) {
  const { box, w, d } = fr;
  bench(fr, small);
  for (const x of [w / 2 - 0.155, 0.144 - w / 2, -0.207]) {
    box(x, 0.353, 0, 0.261, 0.697, d - 0.035, ash);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const z = side * (d / 2 - 0.012),
          y = 0.163 + i * 0.205;
        box(x, y, z, 0.249, 0.197, 0.021, white);
        small.box(
          x,
          y + 0.059,
          side * (d / 2 - 0.002),
          0.097,
          0.013,
          0.004,
          iron,
        );
      }
  }
  const dx = w * 0.5 - 0.191,
    l = 2.86;
  for (const z of [-0.117, 0.117])
    for (let i = 0; i <= 3; i++)
      box(dx - (i * l) / 3, 1.103, z, 0.044, 0.729, 0.034, steel);
  box(dx - l * 0.5, 1.459, 0, l + 0.048, 0.033, 0.297, ash);
  box(dx - l * 0.5, 1.176, 0, l + 0.039, 0.022, 0.287, ash);
  monitor(fr, small, 0.353 - w / 2, -0.273, -1);
  for (const x of [0.082, 0.693, 1.085]) {
    box(x, 0.782, -0.43, 0.193, 0.077, 0.16, porcelain);
    small.box(x, 0.823, -0.426, 0.105, 0.007, 0.063, 0x85a4b1);
    small.box(x - 0.023, 0.888, -0.206, 0.024, 0.287, 0.024, iron);
    small.box(x, 0.979, -0.208, 0.108, 0.019, 0.023, steel);
  }
}
function sink(fr, small, bevel) {
  const { box, w, d } = fr;
  const k = bevel ? cut : 0;
  const cx = -k / 2;
  cupboard({ ...fr, w: w - k * 2 }, 0.697, bevel ? 1 : 2, white);
  box(cx, 0.356, 0, w - k, 0.692, d - 0.053, ash);
  box(cx, 0.719, 0, w - k, 0.031, d, steel);
  if (k) {
    box((w - k) / 2, 0.365, 0, k, 0.723, d - 2 * k, ash);
    for (const sign of [-1, 1])
      box(
        w / 2 - k * 0.5 - 0.009,
        0.372,
        sign * (d / 2 - k * 0.5 - 0.009),
        k * 1.342,
        0.705,
        0.013,
        white,
        (sign * Math.PI) / 4,
      );
  }
  const width = Math.min(w * 0.668, 0.401);
  box(0, 0.736, 0, width, 0.018, 0.286, iron);
  box(0, 0.75, 0, width - 0.05, 0.013, 0.233, chrome);
  small.box(0, 0.876, -0.194, 0.024, 0.279, 0.027, steel);
  small.box(0, 1.004, -0.117, 0.023, 0.023, 0.158, steel);
  small.box(0, 0.981, -0.045, 0.025, 0.054, 0.024, iron);
  small.box(-0.061, 0.769, -0.188, 0.044, 0.057, 0.032, 0x2d836e);
}
function books(fr, small, full) {
  const { box, w, d } = fr;
  const H = full ? 1.884 : 1.381;
  box(0, H / 2, 0, w, H, d - 0.063, steel);
  const n = full ? 4 : 2;
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      sz = w / n - 0.028;
    box(x, 0.682, d / 2 - 0.022, sz, 1.108, 0.019, 0x697b80);
    if (full) {
      for (let j = 0; j < 6; j++) {
        const h = 0.369 + 0.013 * (j % 3);
        small.box(
          x + sz * ((j + 0.5) / 6 - 0.5),
          1.498,
          d / 2 - 0.041,
          sz / 7,
          h,
          0.028,
          [0x614032, 0x975e4e, 0x928169][j % 3],
        );
      }
      box(x, 1.55, d / 2 - 0.024, sz, 0.608, 0.016, 0x8e9ba8, 0, "glass");
    }
    small.box(
      x + (i % 2 ? 0.041 - sz / 2 : sz / 2 - 0.041),
      0.71,
      d / 2 - 0.011,
      0.021,
      0.166,
      0.021,
      ash,
    );
  }
}
function device(fr, small) {
  const { w, box } = fr;
  bench(fr, small);
  box(0.17, 1.013, 0, 0.549, 0.529, 0.516, porcelain);
  box(0.17, 1.01, 0.259, 0.51, 0.457, 0.022, white);
  box(0.371, 1.007, 0.275, 0.093, 0.379, 0.014, blue);
  box(-0.259, 0.986, 0, 0.209, 0.458, 0.403, white);
  box(-0.257, 0.998, 0.217, 0.162, 0.384, 0.031, blue);
  box(-0.076, 1.319, 0, 0.487, 0.089, 0.42, ash);
  box(-0.109, 1.364, -0.104, 0.434, 0.071, 0.122, white);
  box(0.024, 1.574, -0.084, 0.102, 0.424, 0.093, white);
  box(0.026, 1.552, -0.029, 0.056, 0.327, 0.023, black);
  small.box(-0.038, 1.32, 0.214, 0.168, 0.04, 0.027, blue);
  small.box(-0.105, 1.387, -0.043, 0.282, 0.066, 0.059, steel);
  box(w * 0.5 - 0.057, 0.354, 0, 0.09, 0.67, 0.514, ash);
}
function wallDesk(fr, small, i) {
  bench(fr, small);
  const { box, w } = fr;
  if (i !== 1) {
    monitor(fr, small, -w * 0.22, -0.064);
    if (i === 2) {
      box(w * 0.185, 0.854, 0.017, 0.399, 0.222, 0.304, blue);
      small.box(w * 0.206, 0.844, 0.174, 0.307, 0.176, 0.017, steel);
    }
    return;
  }
  for (let j = 0; j < 3; j++) {
    const x = -0.275 + j * 0.523;
    box(x, 0.844, 0, 0.443, 0.197, 0.301, porcelain);
    box(x, 0.889, 0.019, 0.229, 0.136, 0.293, blue);
    small.box(x, 0.837, 0.175, 0.094, 0.053, 0.019, black);
  }
  monitor(fr, small, -0.872, -0.044);
}
function panels(fr, small, narrow) {
  const { w, d, box } = fr;
  box(0, 0.801, 0, w, 0.049, d, white);
  box(0, 1.777, 0, w, 0.051, d, white);
  box(0, 1.286, 0.019, w - 0.017, 0.953, 0.023, 0xb7d2dc);
  for (let j = 0, n = Math.round(w / 0.111); j < n; j++) {
    const x = w * ((j + 0.5) / n - 0.5);
    small.box(
      x,
      1.289,
      -0.015,
      (w / n) * 0.973,
      0.923,
      0.018,
      j % 2 ? 0xe5e7db : 0xeee9db,
      0.397,
    );
  }
  if (narrow)
    for (let i = -5; i <= 5; i++)
      small.box(i * 0.066, 0.421, 0, 0.055, 0.474, d - 0.012, porcelain);
}
function ducts(kit, r, big) {
  const { box, round, beam } = localFrame(kit, ...r.origin, r.angle);
  if (big) {
    for (const [x, a, b, taps] of [
      [4.21, 0.106, 4.21, [2.249, 3.102]],
      [4.429, 4.429, 5.854, [5.01, 5.842]],
    ]) {
      beam([a, 2.095, 0.264], [b, 2.095, 0.264], 0.109, chrome);
      for (let p of taps) round(p, 1.977, 0.263, 0.052, 0.245, chrome);
      beam([x, 2.095, 0.264], [x, 2.202, 0.11], 0.114, steel);
    }
    box(0.906, 1.976, 0.262, 0.074, 0.189, 0.11, iron);
    box(7.044, 1.968, 0.105, 0.954, 0.157, 0.028, white);
    for (const x of [6.687, 6.925, 7.163, 7.401])
      box(x, 1.976, 0.124, 0.216, 0.123, 0.021, ash);
    box(6.418, 1.188, 0.083, 0.045, 0.086, 0.036, ink);
  } else {
    beam([0.251, 2.086, 0.31], [2.358, 2.086, 0.31], 0.115, chrome);
    round(0.701, 1.968, 0.31, 0.053, 0.238, chrome);
  }
}
export function analysisInterior(kit, f, tile, details) {
  const ids = [];
  for (const r of visible(f)) {
    const big = r.id === o225;
    const [x, z] = r.point([big ? 4.26 : 1.25, 2.594]);
    const extra = details ? details.inRoom({ x, z }) : kit;
    for (const a of r.fixtures) {
      const { type, index: i } = a;
      const turn = analysisTurn(type);
      const fr = fixtureFrame(kit, a, r.point, r.angle, turn);
      const small = localFrame(
        extra,
        ...r.point([0.5 * (a.x + a.u), 0.5 * (a.z + a.v)]),
        r.angle + turn,
      );
      const { w, d, box, round } = fr;
      switch (type) {
        case "window":
          panels(fr, small, !big);
          break;
        case "pier":
          box(0, 0.956, 0, w, 1.912, d, white);
          break;
        case "stool":
          stool(fr, small);
          break;
        case "tall":
          cupboard(fr, 1.61, 2, white, true);
          break;
        case "glass":
        case "book":
          books(fr, small, type === "book");
          break;
        case "hood":
          hood(fr, { neutral: true });
          break;
        case "shelf":
          bench(fr, small, true);
          break;
        case "instrument":
          device(fr, small);
          break;
        case "monitor":
          bench(fr, small);
          monitor(fr, small, -0.092, -0.041);
          break;
        case "windowDesk":
          wallDesk(fr, small, i);
          break;
        case "narrow":
        case "balance":
        case "teacher":
          bench(fr, small);
          if (type === "balance")
            box(0, 0.755, 0, 0.479, 0.022, 0.303, 0x9e8d7e);
          break;
        case "gas":
          round(0, 0.618, 0, 0.089, 1.174, black);
          round(0, 1.222, 0, 0.023, 0.088, steel);
          box(0.028, 1.262, 0, 0.119, 0.021, 0.034, blue);
          break;
        case "fire":
          round(0, 0.201, 0, 0.068, 0.392, red);
          box(0, 0.423, 0, 0.103, 0.057, 0.032, iron);
          break;
        case "island":
          aisleIsland(fr, small);
          break;
        case "sinkEnd":
        case "basin":
          sink(fr, small, type === "sinkEnd");
          break;
        case "analyser":
          bench(fr, small);
          monitor(fr, small, -0.346, -0.055);
          box(0.231, 0.884, 0, 0.497, 0.279, 0.306, white);
          box(0.116, 0.892, 0.016, 0.148, 0.296, 0.321, blue);
          small.box(0.334, 0.985, 0.171, 0.154, 0.07, 0.041, ink);
          small.box(0.355, 0.795, 0.236, 0.145, 0.093, 0.123, steel);
          break;
      }
    }
    ducts(kit, r, big);
    reveal(kit, analysisDoors[big ? 0 : 1], big ? 0x687382 : 0xe9e6db);
    ids.push(r.id);
  }
  if (ids.length)
    tile?.(ids, {
      tint: 0xd9ccb1,
      dark: 0x988f80,
      repeat: 1.912,
      rotation: -0.016,
    });
  return ids;
}
