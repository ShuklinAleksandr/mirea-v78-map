import { planFixture } from "./equipment-plan.js";
import { laserRoom } from "../data/v316.js";
import {
  localFrame,
  chair,
  iron,
  ink,
  porcelain,
} from "./interior-furniture.js";
import {
  cupboard,
  fixtureFrame,
  labFixturesPlan,
  table,
} from "./lab-furniture.js";

const steel = 0xa2adb7,
  white = 0xebeff2,
  light = 0xd7e0e4,
  charcoal = 0x30363c,
  cobalt = 0x21599d,
  green = 0x307052;
const visible = (floor) =>
  floor.v316 && floor.polygons.find((p) => p.id === laserRoom.id && p.v316);

export function laserDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const p of laserRoom.fixtures) {
    const { w, d, rect, line } = planFixture(lines, laserRoom, p, p.index);
    const pc = (x, z, width) => {
      line(x - width / 2, z, x + width / 2, z);
      rect(x - 0.039, z + 0.214, 0.274, 0.108);
    };
    if (p.type === "pair")
      for (const s of [-1, 1]) pc((s * w) / 4, d / 2 - 0.349, 0.468);
    else if (p.type === "monitor") pc(0, -0.072, 0.517);
    else if (["tabletop", "small", "console"].includes(p.type)) {
      const z = d / 2 - 0.36,
        span = p.type === "tabletop" ? 0.554 : 0.396;
      pc(0.323 - w / 2, z, 0.503);
      rect(0.688 - w / 2, z, 0.138, 0.361);
      rect(w / 2 - span / 2 - 0.061, z, span, 0.531);
    } else if (p.type === "double") line(0, 0.05 - d / 2, 0, d / 2 - 0.05);
    else if (p.type === "laser") rect(0, 0, w - 0.048, d - 0.121);
    else if (p.type === "stand") line(0.059 - w / 2, 0, w / 2 - 0.059, 0);
  }
  return lines;
}
export function laserPlan(floor) {
  return visible(floor) ? labFixturesPlan(laserRoom.fixtures) : null;
}

function screen({ box }, x, z, width) {
  box(x, 0.78, z, 0.225, 0.022, 0.14, ink);
  box(x, 0.899, z, 0.045, 0.225, 0.046, iron);
  box(x, 1.052, z, width, 0.287, 0.049, ink);
  box(x, 1.054, z + 0.026, width - 0.032, 0.25, 0.009, 0xc0d4e5);
  box(x - 0.039, 0.778, z + 0.214, 0.274, 0.026, 0.108, charcoal);
  box(x + 0.153, 0.784, z + 0.214, 0.05, 0.038, 0.068, iron);
}

function enclosure({ box }, x, y, z, w, h, d, sticker) {
  box(x, y + h / 2, z, w, h, d, steel);
  for (const s of [-1, 1]) {
    const front = z + (s * d) / 2;
    box(x, y + h / 2, front, w - 0.026, h - 0.033, 0.013, white);
    box(x + (s * w) / 2, y + h / 2, z, 0.011, h - 0.033, d - 0.028, white);
    box(
      x + w / 2 - 0.02,
      y + h / 2 + s * 0.21,
      front,
      0.03,
      0.057,
      0.024,
      iron,
    );
  }
  box(x, y + h - 0.004, z, w - 0.033, 0.015, d - 0.042, porcelain);
  box(x, y + 0.17, z + d / 2 + 0.009, 0.16, 0.135, 0.006, sticker);
}

function machine(frame) {
  const { w, d, box } = frame;
  box(0, 0.32, 0, w - 0.042, 0.56, d - 0.094, white);
  box(0, 0.323, d / 2 - 0.043, w * 0.73, 0.423, 0.028, cobalt);
  box(0, 0.321, d / 2 - 0.024, w * 0.65, 0.363, 0.025, ink);
  box(0, 0.616, 0, w, 0.122, d, light);
  enclosure(frame, 0, 0.678, 0, w - 0.048, 0.833, d - 0.121, 0xd3c437);
  box(0, 1.558, 0, 0.03, 0.087, 0.031, ink);
  box(0, 1.59, 0, 0.102, 0.029, 0.035, charcoal);
}

function demonstration({ w, d, box }) {
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.059);
    box(x, 0.06, 0, 0.063, 0.064, d - 0.024, charcoal);
    box(x, 0.902, 0, 0.041, 1.677, 0.041, charcoal);
    box(0, 0.967 + s * 0.774, 0, w - 0.071, 0.04, 0.041, charcoal);
    box(x / 3, 0.989, 0, 0.024, 1.51, 0.024, charcoal);
    for (const z of [-1, 1])
      box(x, 0.033, z * (d / 2 - 0.07), 0.041, 0.066, 0.069, ink);
  }
  // The frame stays in both views. The projection itself changes.
  for (const i of [-1, 0, 1])
    for (const s of [-1, 1])
      box(i * (w / 3 - 0.04), 0.974 + 0.4 * s, 0.027, 0.072, 0.082, 0.045, ink);
}

function board({ box, w, d }) {
  box(0, 1.216, 0, w - 0.066, 1.235, 0.05, steel);
  box(0, 1.215, 0.024, w - 0.116, 1.18, 0.025, white);
  box(0, 0.62, 0.055, w - 0.12, 0.032, 0.095, light);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.04);
    box(x, 0.662, 0, 0.04, 1.219, 0.04, steel);
    box(x, 0.072, 0, 0.055, 0.04, d - 0.01, steel);
    for (const sign of [-1, 1])
      box(x, 0.034, sign * (d / 2 - 0.04), 0.04, 0.067, 0.043, iron);
  }
  box(0, 0.103, 0, w - 0.08, 0.026, 0.026, steel);
}

function furnish(kit, item) {
  const { point, angle } = laserRoom;
  if (item.type === "seat") {
    const centre = point([(item.x + item.u) / 2, (item.z + item.v) / 2]);
    return chair(kit, ...centre, angle + item.index, charcoal);
  }
  const f = fixtureFrame(kit, item, point, angle, item.index);
  const { w, d, box } = f;
  switch (item.type) {
    case "laser":
      return machine(f);
    case "stand":
      return demonstration(f);
    case "board":
      return board(f);
    case "locker":
      cupboard(f, 1.873, 2, white, true);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          box(
            s * w * 0.25,
            1.711 + i * 0.027,
            d / 2 - 0.011,
            w * 0.22,
            0.009,
            0.02,
            iron,
          );
      return;
    case "drawers":
      return cupboard(f, 0.68, 1, white);
    case "pier":
      return box(0, 0.926, 0, w, 1.852, d, light);
    case "radiator": {
      const count = w > 2 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count - 0.5) * w;
        box(x, 0.38, 0, w / count - 0.115, 0.459, 0.084, white);
        for (let j = 0; j < 8; j++)
          box(
            x + ((j - 3.5) * (w / count - 0.17)) / 8,
            0.38,
            0.045,
            0.02,
            0.445,
            0.024,
            light,
          );
      }
      return;
    }
    case "double":
      table(f);
      enclosure(f, 0, 0.77, 0, w - 0.055, 0.904, d - 0.1, green);
      box(0, 1.22, d / 2 - 0.034, 0.017, 0.9, 0.042, iron);
      return;
    case "desk":
      table(f);
      for (const s of [-1, 1])
        box(
          s * (w / 2 - 0.032),
          0.939,
          0.041 - d / 2,
          0.025,
          0.694,
          0.029,
          steel,
        );
      box(0, 1.298, 0.14 - d / 2, w, 0.043, 0.28, light);
      return;
    case "pair":
      table(f);
      for (const s of [-1, 1]) screen(f, (s * w) / 4, d / 2 - 0.349, 0.468);
      return;
    case "monitor":
      table(f);
      return screen(f, 0, -0.072, 0.517);
    case "console":
    case "small":
    case "tabletop": {
      table(f);
      const large = item.type === "tabletop";
      const small = large ? 0.554 : 0.396;
      const z = d / 2 - 0.36;
      screen(f, 0.323 - w / 2, z, 0.503);
      box(0.688 - w / 2, 0.945, z, 0.138, 0.365, 0.361, charcoal);
      const x = w / 2 - small / 2 - 0.061;
      if (large) box(x, 0.816, z, small, 0.106, 0.595, ink);
      enclosure(
        f,
        x,
        large ? 0.872 : 0.769,
        z,
        small,
        large ? 0.746 : 0.651,
        0.531,
        green,
      );
    }
  }
}

function facade(kit, a, b, windows) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz);
  const { box } = localFrame(kit, ...a, -Math.atan2(dz, dx));
  if (!windows) {
    // Closed folding partition. Seams and handles have no routing role.
    const spacing = length / 10;
    for (let i = 0; i < 10; i++)
      box(
        spacing * (i + 0.5),
        0.827,
        -0.103,
        spacing - 0.017,
        1.644,
        0.031,
        white,
      );
    for (const s of [-1, 1])
      box(length / 2 + s * 0.064, 1.029, -0.129, 0.026, 0.135, 0.034, steel);
    return;
  }
  for (const [x, u, count] of [
    [0.169, 1.911, 3],
    [3.007, length - 0.712, 7],
  ]) {
    const mid = (x + u) / 2;
    box(mid, 1.249, 0, u - x, 1.09, 0.036, 0x9fbece, 0, "glass");
    box(mid, 0.697, -0.047, u - x + 0.035, 0.057, 0.274, white);
    box(mid, 1.823, 0, u - x, 0.074, 0.104, white);
    for (let i = 0; i <= count; i++)
      box(x + ((u - x) * i) / count, 1.255, 0, 0.055, 1.159, 0.094, white);
  }
  for (const [x, u] of [
    [0, 0.169],
    [1.911, 3.007],
    [length - 0.712, length],
  ])
    box((x + u) / 2, 1.258, 0, u - x, 1.192, 0.136, light);
}

export function laserInterior(kit, floor, tile) {
  const room = visible(floor);
  if (!room) return [];
  for (const item of laserRoom.fixtures) furnish(kit, item);
  if (!floor.stacked) {
    tile([room.id], {
      repeat: 3.72,
      tint: 0xd9dbda,
      rotation: laserRoom.angle,
    });
    const [, b, c, d] = room.points;
    facade(kit, b, c, false);
    facade(kit, c, d, true);
  }
  return [room.id];
}
