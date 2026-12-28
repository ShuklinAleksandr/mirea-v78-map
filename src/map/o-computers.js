// Two neighbouring ITHT computer rooms. Keep the two aisles visible from
// above and use the registered footprints for the seats, desks and blinds.
import { planFixture } from "./equipment-plan.js";
import { computersRooms, computersDoors, o511 } from "../data/o-computers.js";
import { localFrame, iron, ink } from "./interior-furniture.js";
import { fixtureFrame, labFixturesPlan, reveal } from "./lab-furniture.js";
const chalk = 0xf4f3ef,
  steel = 0xa7adb0,
  graphite = 0x323845,
  black = 0x202431,
  oak = 0xcfbda8,
  back = 0x92999f,
  pearl = 0xd4ddda;
const visible = (f) =>
  f.oComputers
    ? computersRooms.filter((r) =>
        f.polygons.some((p) => p.oComputers && p.id === r.id),
      )
    : [];

function computerTurn({ type, index }) {
  if (type === "row") return (index.side * Math.PI) / 2;
  if (type === "island") return Math.PI / 2;
  if (type === "seat" || type === "spare") return ((index || 2) * Math.PI) / 2;
  return 0;
}
function computerRow({ w, d }, count, both, place) {
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5);
    if (both) for (const side of [-1, 1]) place(x, 0.136 * side, side);
    else place(x, 0.108 - d * 0.5, 1);
  }
}
// ITHT 086–093. The window end is stepped in О-512 only.
export function computersDetail(floor) {
  const lines = [];
  for (const r of visible(floor))
    for (const p of r.fixtures) {
      const fr = planFixture(lines, r, p, computerTurn(p));
      const { w, d, rect, line } = fr;
      const place = (x, z, face) => {
        line(x - 0.407 / 2, z, x + 0.407 / 2, z);
        rect(x - 0.035 * face, z + 0.226 * face, 0.283, 0.109);
      };
      if (p.type === "row") computerRow(fr, p.index.count, false, place);
      else if (p.type === "island") computerRow(fr, 6, true, place);
      else if (p.type === "front") place(0, 0.123, -1);
      else if (p.type === "seat" || p.type === "spare")
        rect(0, 0, w - 0.013, d - 0.013);
    }
  return lines;
}
export function computersPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  return labFixturesPlan(
    rooms.flatMap((r) =>
      r.fixtures.filter((a) => !["seat", "spare"].includes(a.type)),
    ),
  );
}
function seat({ box, w, d }, small, tint, stack) {
  const a = w / 2 - 0.022,
    b = d / 2 - 0.022;
  for (const x of [-a, a]) {
    for (const z of [-b, b]) small.box(x, 0.195, z, 0.017, 0.39, 0.017, steel);
    small.box(x, 0.555, b, 0.018, 0.386, 0.017, steel);
  }
  for (let j = 0; j < (stack ? 3 : 1); j++) {
    const lift = 0.035 * j;
    box(0, 0.381 + lift, 0, w - 0.013, 0.03, d - 0.013, tint);
    box(0, 0.681 + lift, b - 0.019 * j, w - 0.009, 0.144, 0.024, back);
  }
  if (!stack)
    for (const y of [0.663, 0.695]) {
      small.box(0, y, b + 0.013, w * 0.65, 0.006, 0.003, iron);
    }
}
function computer({ box }, small, centre, z, face, awake) {
  const x = centre;
  box(x, 0.783, z, 0.174, 0.017, 0.125, black);
  box(x, 0.849, z, 0.048, 0.12, 0.044, graphite);
  box(x, 0.997, z, 0.407, 0.255, 0.046, black);
  box(
    x,
    0.997,
    z + face * 0.024,
    0.379,
    0.223,
    0.005,
    awake ? 0x124ccb : 0x303442,
  );
  if (awake)
    for (let i = 0; i < 3; i++)
      small.box(
        x + 0.15,
        1.076 - i * 0.04,
        z - 0.028,
        0.018,
        0.016,
        0.005,
        0xaedfff,
      );
  // Keyboard is on the user's left and mouse on the right, also at the end desk.
  const k = z + face * 0.226;
  box(x - 0.035 * face, 0.783, k, 0.283, 0.017, 0.109, graphite);
  for (const line of [-0.028, 0, 0.028])
    small.box(x - 0.04 * face, 0.793, k + line, 0.235, 0.003, 0.008, 0x596071);
  small.box(x + 0.161 * face, 0.791, k, 0.046, 0.031, 0.067, black);
  small.box(x, 0.889, z - face * 0.024, 0.099, 0.085, 0.023, graphite);
}
function row(fr, small, count, both) {
  const { box, w, d } = fr,
    n = Math.ceil(count / 2),
    wide = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j - (n - 1) * 0.5) * wide;
    box(x, 0.751, 0, wide - 0.005, 0.042, d, oak);
    for (const side of [-1, 1]) {
      const u = x + side * (wide * 0.5 - 0.026);
      for (const z of [d * 0.5 - 0.03, 0.03 - d * 0.5])
        box(u, 0.383, z, 0.024, 0.724, 0.025, steel);
      small.box(u, 0.031, 0, 0.024, 0.036, d - 0.037, steel);
      small.box(u, 0.693, 0, 0.03, 0.067, d - 0.041, steel);
    }
  }
  computerRow(fr, count, both, (x, z, face) =>
    computer(fr, small, x, z, face, false),
  );
  if (!both) {
    box(0, 0.846, -d * 0.5 + 0.019, w, 0.058, 0.032, chalk);
    for (let j = 0; j < count; j++)
      small.box(
        w * ((j + 0.5) / count - 0.5) + 0.18,
        0.847,
        -d * 0.5 + 0.04,
        0.063,
        0.029,
        0.012,
        ink,
      );
  }
}
function blinds(fr, small, blue) {
  const { box, w, d } = fr;
  box(0, 0.816, 0, w, 0.054, d, chalk);
  box(0, 1.424, 0.032, w - 0.048, 1.161, 0.015, 0x8497a7);
  box(0, 2.025, 0, w, 0.052, d, chalk);
  const n = Math.floor(w / 0.105),
    step = (w - 0.042) / n;
  for (let j = 0; j < n; j++) {
    const pos = (j + 0.5) / n;
    const open = blue ? pos > 0.61 : pos < 0.16;
    box(
      (w - 0.042) * (pos - 0.5),
      1.432,
      -0.011,
      step * 0.99,
      1.137,
      0.012,
      j % 2 ? 0xd9d3c8 : 0xe6e1d7,
      open ? 0.993 : 0.19,
    );
  }
  const x = blue ? 0.26 * w : -0.262 * w;
  for (let i = 0; i < 5; i++)
    small.box(x + (i - 2) * 0.054, 0.423, 0, 0.043, 0.508, d - 0.006, chalk);
  for (const y of [0.183, 0.655]) box(0, y, 0, w, 0.024, 0.024, pearl);
}
function frontWall(kit, r, blue) {
  const { box, round } = localFrame(kit, ...r.origin, r.angle);
  const board = blue ? 1.834 : 3.294,
    meter = blue ? 3.501 : 1.535,
    rack = blue ? 4.458 : 0.375,
    x = blue ? 1.832 : 3.221,
    z = blue ? 3.799 : 3.76;
  box(board, 1.34, 0.092, blue ? 2.056 : 2.156, 0.918, 0.036, pearl);
  box(board, 1.844, 0.11, 2.284, 0.063, 0.054, chalk);
  box(board, 1.816, 0.141, 2.262, 0.014, 0.026, iron);
  box(board, 1.516, 0.121, 0.009, 0.606, 0.012, back);
  box(meter, 1.539, 0.116, 0.299, 0.341, 0.088, steel);
  box(meter, 1.539, 0.167, 0.282, 0.312, 0.019, 0xc3cacc);
  box(meter + 0.09, 1.544, 0.183, 0.017, 0.031, 0.016, iron);
  box(meter, 0.937, 0.094, 0.069, 0.083, 0.018, chalk);
  box(rack, 1.823, 0.577, 0.414, 0.392, 0.54, graphite);
  box(rack, 1.817, 0.851, 0.377, 0.332, 0.014, black);
  for (let j = 0; j < 5; j++)
    box(rack, 1.716 + 0.027 * j, 0.864, 0.252, 0.007, 0.012, iron);
  const vent = blue ? 3.77 : 1.151;
  box(vent, 1.994, 0.098, 0.327, 0.205, 0.023, chalk);
  for (let j = 0; j < 5; j++)
    box(vent, 1.919 + 0.036 * j, 0.113, 0.292, 0.012, 0.014, back);
  round(x, 2.021, z, 0.024, 0.316, steel);
  box(x, 1.861, z, 0.303, 0.107, 0.232, chalk);
  box(x - 0.074, 1.861, z - 0.126, 0.095, 0.073, 0.043, black);
  box(x - 0.074, 1.861, z - 0.15, 0.063, 0.05, 0.01, 0x698daa);
}
export function computersInterior(kit, f, tile, details) {
  const ids = [];
  for (const r of visible(f)) {
    const blue = r.id === o511;
    const [x, z] = r.point([2.5, 2.5]);
    const extra = details ? details.inRoom({ x, z }) : kit;
    for (const a of r.fixtures) {
      const { type, index } = a;
      const turn = computerTurn(a);
      const fr = fixtureFrame(kit, a, r.point, r.angle, turn);
      const small = localFrame(
        extra,
        ...r.point([0.5 * (a.x + a.u), 0.5 * (a.z + a.v)]),
        r.angle + turn,
      );
      const { box, round, w, d } = fr;
      switch (type) {
        case "seat":
        case "spare":
          seat(fr, small, blue ? 0x254aba : 0xe66b24, type === "spare");
          break;
        case "row":
          row(fr, small, index.count, false);
          break;
        case "island":
          row(fr, small, 6, true);
          break;
        case "front":
          box(0, 0.751, 0, w, 0.042, d, oak);
          for (const u of [-1, 1])
            for (const v of [-1, 1])
              box(u * 0.487, 0.373, v * 0.21, 0.025, 0.71, 0.025, steel);
          computer(fr, small, 0, 0.123, -1, blue);
          break;
        case "pier":
          box(0, 1, 0, w, 2, d, 0xecd9c9);
          break;
        case "window":
          blinds(fr, small, blue);
          break;
        case "fire":
          for (const v of [-0.089, 0.089]) {
            round(0, 0.203, v, 0.068, 0.397, 0xbd302c);
            box(0, 0.421, v, 0.059, 0.046, 0.077, ink);
            box(0, 0.456, v, 0.134, 0.02, 0.025, graphite);
            small.box(
              blue ? -0.068 : 0.068,
              0.216,
              v,
              0.013,
              0.126,
              0.069,
              chalk,
            );
          }
          break;
      }
    }
    frontWall(kit, r, blue);
    reveal(kit, computersDoors[blue ? 0 : 1], 0x635f65);
    ids.push(r.id);
  }
  if (ids.length)
    tile?.(ids, {
      tint: 0xe0ddc6,
      dark: 0x94948b,
      repeat: 1.789,
      rotation: -0.018,
    });
  return ids;
}
