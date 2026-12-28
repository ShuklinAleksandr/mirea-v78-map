import { planFixture } from "./equipment-plan.js";
import {
  t310,
  t310Angle,
  t310Door,
  t310Fixtures,
  t310Point,
} from "../data/t310.js";
import { ink, iron, localFrame, porcelain } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labLaptop,
  shelfItems,
  hood,
  labFixturesPlan,
} from "./lab-furniture.js";

const visible = (f) =>
  f.t310 && f.polygons.some((p) => p.id === t310 && p.t310);
function t310Turn(r) {
  return (
    (({
      blue: 1,
      low: 1,
      rack: 1,
      hood: -1,
      east: -1,
      counter: -1,
      chair: r.x < 2 ? -1 : 1,
      south: 2,
      sink: 2,
      cold: 2,
    }[r.type] || 0) *
      Math.PI) /
    2
  );
}
export function t310Detail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  const room = { point: t310Point, angle: t310Angle };
  for (const p of t310Fixtures) {
    const { rect, circle, w, d, subframe } = planFixture(
      lines,
      room,
      p,
      t310Turn(p),
    );
    if (p.type === "pc") {
      const pc = subframe(-0.263, 0, -Math.PI / 2),
        laptop = subframe(0.263, 0, Math.PI / 2);
      pc.line(-0.19, -0.105, 0.19, -0.105);
      pc.rect(0.035, 0.128, 0.294, 0.11);
      laptop.rect(0, 0.103, 0.269, 0.169);
      rect(0.374, -0.214, 0.239, 0.18);
    } else if (p.type === "island") rect(-0.314, -0.417, 0.257, 0.241);
    else if (p.type === "scale") {
      rect(-0.11, 0, 0.207, 0.201);
      circle(0.151, -0.025, 0.065);
    } else if (p.type === "sink") rect(-0.225, -0.002, 0.398, 0.315);
    else if (p.type === "stool") circle(0, 0, 0.152);
    else if (p.type === "chair") rect(0, 0, w - 0.058, d - 0.086);
    else if (p.type === "counter") rect(0, -0.012, w - 0.08, d - 0.111);
  }
  return lines;
}
export const t310Plan = (f) =>
  visible(f) ? labFixturesPlan(t310Fixtures) : null;
const steel = 0x9caab2,
  trim = 0xb99c64,
  screen = 0x5086aa;
function windows(kit) {
  const { box } = kit;
  // The narrow pier splits two opaque runs of vertical blinds. A radiator,
  // horizontal rail and the visible lower pair of pipes locate the sill.
  for (const [x, w] of [
    [1.229, 1.96],
    [3.548, 2.079],
  ]) {
    box(x, 1.513, 0.095, w, 1.548, 0.05, 0xb7d4e3, 0, "light");
    for (let i = 0; i < 16; i++) {
      box(
        x + ((i - 7.5) * w) / 16,
        1.494,
        0.136,
        w / 16 - 0.013,
        1.502,
        0.022,
        i % 2 ? 0xf9f4e3 : 0xf7f6ec,
        0.16,
      );
    }
    box(x, 2.276, 0.125, w + 0.014, 0.049, 0.081, porcelain);
    box(x, 0.735, 0.12, w, 0.037, 0.138, steel);
    const u = x + (x > 2 ? 0.426 : -0.426);
    for (let i = -5; i <= 5; i++)
      box(u + i * 0.064, 0.415, 0.126, 0.05, 0.418, 0.101, 0xd1dde0);
    box(x, 0.144, 0.123, w, 0.033, 0.027, steel);
  }
  box(2.359, 1.502, 0.119, 0.29, 1.57, 0.065, 0xe0ce93);
}

function island(frame) {
  const { w, d, box } = frame;
  box(0, 0.685, 0, w, 0.065, d, trim);
  box(0, 0.716, 0, w, 0.024, d, 0xc0c6c5);
  for (const x of [-0.358, 0.358])
    for (const z of [-0.404, 0.404]) {
      box(x, 0.348, z, 0.361, 0.622, 0.302, porcelain);
      for (let i = 0; i < 3; i++)
        box(
          Math.sign(x) * 0.536,
          0.548 - i * 0.159,
          z,
          0.013,
          0.028,
          0.096,
          iron,
        );
    }
  for (const v of [-1, 1]) {
    box(0, 1.021, v * 0.529, 0.156, 0.563, 0.043, porcelain);
    box(0, 1.129 + v * 0.148, 0, 0.196, 0.03, d - 0.055, trim);
    for (const z of [-0.141, 0.135]) {
      box(0, 1.239 + v * 0.148, z, 0.161, 0.178, 0.234, 0x293443);
      for (let i = 0; i < 2; i++)
        for (const r of [-1, 1])
          box(
            r * 0.082,
            1.235 + v * 0.148,
            z + (i - 0.5) * 0.11,
            0.008,
            0.127,
            0.091,
            0x96a6a8,
          );
    }
    for (const z of [-0.263, 0.188]) {
      const f = localFrame(frame, v * 0.312, z, (-v * Math.PI) / 2);
      shelfItems(f, z > 0 ? 4 : 3, 0, 0.729, 0, 0.353);
    }
  }
  box(-0.314, 0.82, -0.417, 0.257, 0.185, 0.241, 0xd5dfe6);
  box(-0.314, 0.922, -0.417, 0.135, 0.022, 0.196, iron);
}

function pcs(frame) {
  const { box, w, d } = frame;
  box(0, 0.679, 0, w, 0.049, d, porcelain);
  for (const z of [1, -1])
    box(0, 0.331, z * 0.312, 1.047, 0.632, 0.123, 0xd9e1eb);
  for (const s of [-1, 1]) {
    const f = localFrame(frame, 0.263 * s, 0, (s * Math.PI) / 2);
    if (s === 1) labLaptop(f, 0, 0.706, 0.103, screen);
    else {
      f.box(0, 0.734, -0.105, 0.223, 0.041, 0.14, ink);
      f.box(0, 0.841, -0.105, 0.037, 0.23, 0.041, ink);
      f.box(0, 0.958, -0.105, 0.38, 0.227, 0.04, ink);
      f.box(0, 0.964, -0.08, 0.354, 0.195, 0.012, screen);
      f.box(0.035, 0.72, 0.128, 0.294, 0.028, 0.11, ink);
    }
  }
  box(0.374, 0.741, -0.214, 0.239, 0.069, 0.18, 0xc1cccf);
}
function wallCabinet(frame, wide = false) {
  const { box, w, d } = frame;
  if (wide) {
    cupboard(frame, 1.462, 4, 0xecefe9, true);
    box(-0.243, 1.356, d / 2 - 0.022, 0.512, 0.54, 0.028, 0xa0b0b3);
    for (const y of [1.207, 1.443]) {
      box(-0.243, y, d / 2 - 0.078, 0.529, 0.022, 0.087, steel);
      shelfItems(frame, 6, -0.243, y + 0.011, d / 2 - 0.082, 0.49);
    }
    box(-0.21, 1.438, 0, w - 0.45, 0.027, d, trim);
    for (const x of [-0.598, 0.218])
      box(x, 1.623, 0, 0.029, 0.374, d, porcelain);
    box(-0.185, 1.803, 0, 0.849, 0.026, d, porcelain);
    box(-0.195, 1.621, -d * 0.5 + 0.047, 0.818, 0.349, 0.029, steel);
    shelfItems(frame, 7, -0.196, 1.454, 0.014, 0.716);
  } else {
    cupboard(frame, 0.445, 1);
    box(0, 1.075, 0.014 - d / 2, w, 1.283, 0.027, 0x98aeb7);
    for (const s of [-1, 1])
      box((s * (w - 0.027)) / 2, 1.08, 0, 0.027, 1.286, d, porcelain);
    for (let i = 0; i < 4; i++) {
      const y = 0.481 + i * 0.256;
      box(0, y, -0.021, w - 0.028, 0.024, d - 0.061, steel);
      shelfItems(frame, 4, 0, y + 0.016, 0.046, w - 0.084);
    }
    box(0, 1.684, 0, w, 0.128, d, porcelain);
    box(
      0,
      1.084,
      d * 0.5 - 0.027,
      w - 0.044,
      1.073,
      0.022,
      0xd0edf6,
      0,
      "glass",
    );
    box(0, 1.68, d * 0.5 - 0.014, 0.241, 0.045, 0.02, ink);
  }
}

function furnish(f, type) {
  const { w, d, box, round, beam } = f;
  switch (type) {
    case "blue":
      return hood(f, { cobalt: true });
    case "south":
      return hood(f);
    case "hood":
      return hood(f, { laptop: true });
    case "island":
      return island(f);
    case "pc":
      return pcs(f);
    case "cold":
      return wallCabinet(f);
    case "east":
      return wallCabinet(f, true);
    case "low":
      return cupboard(f, 1.563, 2, 0xd3dce0, true);
    case "sink":
      cupboard(f, 0.693, 3);
      box(0, 0.728, 0, w, 0.065, d, porcelain);
      box(-0.225, 0.766, -0.002, 0.398, 0.018, 0.315, 0x829398);
      beam([-0.247, 0.765, -0.216], [-0.247, 1.025, -0.216], 0.029, iron);
      beam([-0.247, 1.025, -0.216], [-0.247, 1.025, -0.076], 0.029, iron);
      for (let i = 0; i < 6; i++)
        box(0.046 + i * 0.07, 0.765, 0.049, 0.022, 0.021, 0.236, steel);
      shelfItems(f, 4, 0.199, 0.761, -0.184, 0.355);
      return;
    case "counter":
      cupboard(f, 0.674, 2, 0x9ca7ac);
      box(0, 0.695, 0, w, 0.047, d, porcelain);
      box(0, 0.941, -0.012, w - 0.08, 0.426, d - 0.111, steel);
      box(0, 0.906, d / 2 - 0.068, 0.309, 0.184, 0.023, ink);
      return;
    case "rack":
      for (const x of [1, -1])
        for (const z of [1, -1])
          box(
            (x * (w - 0.027)) / 2,
            0.845,
            (z * (d - 0.027)) / 2,
            0.025,
            1.69,
            0.025,
            iron,
          );
      for (let i = 0; i < 5; i++) {
        box(0, 0.134 + i * 0.377, 0, w, 0.025, d, steel);
        if (i % 2 === 1)
          box(0, 0.296 + i * 0.377, 0, w - 0.058, 0.29, d - 0.114, 0xb7bdc3);
      }
      return;
    case "scale":
      for (const x of [-1, 1])
        box(x * (0.5 * w - 0.031), 0.295, 0, 0.043, 0.59, d - 0.021, porcelain);
      box(0, 0.612, 0, w, 0.044, d, ink);
      box(-0.11, 0.672, 0, 0.207, 0.072, 0.227, porcelain);
      box(-0.11, 0.812, 0, 0.191, 0.209, 0.183, 0xd8eff3, 0, "glass");
      box(-0.11, 0.925, 0, 0.207, 0.025, 0.201, steel);
      box(0.151, 0.679, -0.025, 0.156, 0.085, 0.199, steel);
      round(0.151, 0.733, -0.025, 0.065, 0.028, porcelain);
      return;
    case "chair":
    case "stool":
      round(0, 0.203, 0, 0.038, 0.373, iron);
      for (let i = 0; i < 3; i++)
        box(0, 0.047, 0, w - 0.039, 0.041, 0.045, ink, (i * Math.PI) / 3);
      if (type === "chair") {
        box(0, 0.379, 0, w - 0.058, 0.072, d - 0.086, ink);
        box(0, 0.57, 0.169, w - 0.074, 0.348, 0.066, ink);
      } else round(0, 0.381, 0, 0.152, 0.091, iron);
      return;
    case "fire":
      round(0, 0.203, 0, 0.064, 0.369, 0xb93928);
      box(0, 0.407, 0, 0.106, 0.043, 0.042, ink);
  }
}

export function t310Interior(kit, floor, tile) {
  if (!visible(floor)) return [];
  const angle = t310Angle;
  const { beam, round, box } = localFrame(kit, 85.747, 3.102, angle);
  windows({ box });
  for (const r of t310Fixtures) {
    if (r.type === "window") continue;
    const turn = t310Turn(r);
    furnish(fixtureFrame(kit, r, t310Point, angle, turn), r.type);
  }
  // Short runs of the exposed supply duct at cutaway height. Open lintel.
  for (const [x, z, h] of [
    [0.285, 1.964, 1.951],
    [1.046, 4.35, 1.76],
    [4.43, 2.025, 1.76],
  ]) {
    round(x, (2.217 + h) / 2, z, 0.067, 2.217 - h, steel);
    round(x, 2.171, z, 0.079, 0.063, iron);
  }
  for (const x of [0.285, 4.43])
    beam([x, 2.217, 1.958], [x, 2.217, 4.36], 0.125, steel);
  beam([0.287, 2.217, 4.36], [4.43, 2.217, 4.36], 0.125, steel);
  for (const x of [0.658, 1.937, 2.93, 3.984])
    box(x, 2.217, 4.36, 0.043, 0.14, 0.14, iron);
  const reveal = localFrame(kit, ...t310Door.centre, Math.atan2(0.125, 4.758));
  for (const s of [-1, 1])
    reveal.box(s * 0.527, 0.86, 0, 0.051, 1.72, 0.092, 0x865439);
  reveal.box(0, 1.759, 0, 1.101, 0.091, 0.092, 0x805038);
  tile([t310], { tint: 0xe6d6ba, dark: 0x93806a, terrazzo: true });
  return [t310];
}
