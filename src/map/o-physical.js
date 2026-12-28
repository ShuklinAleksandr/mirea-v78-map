// The physical chemistry rooms have the same four workstations but
// different paint, equipment, storage and entrances. Only small objects
// on top of benches can drop out of the near-room detail buffer.
import { planFixture } from "./equipment-plan.js";
import { physicalRooms, physicalDoors, o101 } from "../data/o-physical.js";
import { porcelain, iron, ink, localFrame } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  table,
  reveal,
} from "./lab-furniture.js";
const visible = (f) =>
  f.oPhysical
    ? physicalRooms.filter((r) =>
        f.polygons.some((p) => p.id === r.id && p.oLab),
      )
    : [];
const milk = 0xecebdf,
  steel = 0xa7b0b3,
  silver = 0x9ca5ab,
  navy = 0x1e3d86,
  graphite = 0x353942,
  meadow = 0x3e9877;
export function physicalDetail(floor) {
  const lines = [];
  for (const r of visible(floor))
    for (const p of r.fixtures) {
      const { w, d, rect, circle, line } = planFixture(lines, r, p);
      const front = -d / 2;
      if (p.type === "seat") circle(0, 0, 0.147);
      // Only the exposed half of a seat is visible from above.
      if (p.type === "stools") {
        const start = p.index === 1 ? -3 : 3;
        for (const i of [-1, 0, 1])
          circle(0, i * (d / 2 - 0.151), 0.147, start, start + 6);
      }
      if (p.type === "island") {
        line(0, front + 0.537, 0, d / 2 - 0.083);
        for (const s of [-1, 1]) {
          rect((s * w) / 4, front + 0.265, w * 0.411, 0.371);
          const x = s * (w / 2 - 0.217);
          rect(x, front + 1.061 + (p.index % 2) * 0.34, 0.273, 0.309);
          rect(x, d / 2 - 0.351, 0.279, 0.229);
        }
      }
      if (p.type === "stands")
        for (let j = -2; j <= 2; j++)
          line(w * 0.145 * j - 0.046, 0.017, w * 0.145 * j + 0.046, 0.017);
    }
  return lines;
}
export function physicalPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  const lines = [];
  for (const r of rooms) {
    for (const a of r.fixtures) {
      if (["stools", "seat", "fire"].includes(a.type)) continue;
      lines.push(...labFixturesPlan([a]));
      if (a.type === "island") {
        const [x, z] = r.point([a.x, a.z + 0.537]),
          [u, v] = r.point([a.u, a.z + 0.537]);
        lines.push(x, 0.14, z, u, 0.14, v);
      }
    }
  }
  return lines;
}
function stool({ round, box }, z) {
  round(0, 0.542, z, 0.147, 0.049, navy);
  for (const x of [-0.105, 0.105]) {
    box(x, 0.28, z, 0.021, 0.526, 0.026, milk);
    box(x, 0.028, z, 0.025, 0.042, 0.216, milk);
  }
  box(0, 0.19, z, 0.221, 0.024, 0.044, steel);
}
function wallUnit(f, small, i) {
  const { w, d, box, round } = f;
  cupboard(f, 0.737, 4, 0xeeeef1);
  box(0, 0.763, 0, w, 0.054, d, steel);
  const rear = -d / 2,
    front = d / 2;
  box(0, 1.278, rear + 0.023, w, 1.02, 0.04, 0xc3cdd0);
  for (const x of [0, (w - 0.044) / 2, -(w - 0.044) / 2])
    box(x, 1.314, 0, 0.044, 1.085, d, 0xf5f6f7);
  for (const x of [-w * 0.25, w * 0.25]) {
    box(x, 1.669, front - 0.039, w * 0.5 - 0.061, 0.311, 0.024, 0xb5c9d2);
    box(x, 1.513, front - 0.034, w * 0.5 - 0.054, 0.028, 0.045, silver);
    box(x, 1.733, -0.042, w * 0.5 - 0.062, 0.035, 0.057, 0xf5f4ed, 0, "light");
    box(x, 1.807, 0, w * 0.5 - 0.028, 0.103, d, 0xf5f6f7);
    round(x, 1.952, 0, 0.065, 0.187, silver);
    // The two vents of each pair share a silver horizontal duct.
    box(x, 2.035, 0, w * 0.5, 0.114, 0.117, silver);
    for (let n = 0; n < 3; n++) {
      const col = [0x724325, 0x79512d, 0xc3d6c6][(i + n) % 3],
        h = 0.192 - 0.035 * n;
      small.box(
        x - 0.28 + 0.128 * n,
        0.799 + h * 0.5,
        -0.029,
        0.089,
        h,
        0.084,
        col,
      );
      small.box(
        x - 0.28 + 0.128 * n,
        0.813 + h,
        -0.029,
        0.061,
        0.031,
        0.048,
        navy,
      );
    }
    small.box(x + 0.209, 0.884, 0.01, 0.207, 0.185, 0.193, porcelain);
    small.box(x + 0.209, 0.929, 0.116, 0.135, 0.043, 0.012, ink);
  }
}
function bank(f, small, index, warm) {
  const { box, w, d } = f;
  const front = -d * 0.5,
    back = d * 0.5;
  for (const z of [front + 0.246, back - 0.126]) {
    box(0, 0.028, z, w - 0.071, 0.052, 0.086, navy);
    for (const s of [-1, 1])
      box(s * (w / 2 - 0.055), 0.393, z, 0.05, 0.704, 0.052, navy);
  }
  box(0, 0.408, front + 0.276, w - 0.055, 0.634, 0.518, 0xacb5b6);
  box(0, 0.737, 0, w, 0.036, d, graphite);
  box(0, 0.767, 0, w, 0.038, d, porcelain);
  for (const side of [-1, 1]) {
    const x = (side * w) / 4;
    box(x, 0.404, front + 0.022, w / 2 - 0.052, 0.62, 0.034, milk);
    box(x, 0.631, front + 0.016, 0.13, 0.024, 0.027, navy);
    // Two built-in basins per island, each with a green-handled tap.
    box(x, 0.789, front + 0.265, w * 0.411, 0.016, 0.371, 0xc0caca);
    box(x, 0.799, front + 0.265, w * 0.356, 0.01, 0.32, 0x758989);
    box(x, 0.917, front + 0.469, 0.021, 0.26, 0.02, steel);
    box(x, 1.041, front + 0.408, 0.026, 0.023, 0.139, steel);
    small.box(x + 0.037, 0.94, front + 0.46, 0.078, 0.045, 0.032, meadow);
    box(
      side * (w * 0.5 - 0.218),
      0.357,
      back - 0.231,
      0.36,
      0.606,
      0.401,
      milk,
    );
    for (let j = 0; j < 2; j++)
      small.box(
        side * (w * 0.5 - 0.034),
        0.388 + j * 0.142,
        back - 0.231,
        0.013,
        0.021,
        0.109,
        silver,
      );
  }
  // Black drying panel at the head, dark blue uprights and twin white shelves.
  box(0, 1.013, front + 0.537, 0.339, 0.451, 0.084, 0xc8cccf);
  box(0, 1.437, front + 0.55, 0.371, 0.457, 0.087, graphite);
  for (let y = 0; y < 4; y++)
    for (let j = -1; j <= 1; j++)
      small.box(
        j * 0.104,
        1.275 + y * 0.107,
        front + 0.489,
        0.018,
        0.048,
        0.077,
        0x767881,
      );
  const length = d - 0.647;
  for (const z of [front + 0.62, (front + back + 0.542) / 2, back - 0.083])
    box(0, 1.21, z, 0.063, 0.862, 0.048, navy);
  for (const y of [1.124, 1.55])
    box(0, y, 0.27, 0.273, 0.041, length, 0xf5f5ee);
  box(0, 1.058, 0.27, 0.198, 0.096, length, 0xc9d1d1);
  for (const s of [-1, 1]) {
    const x = s * (w * 0.5 - 0.217),
      z = front + 1.061 + (index % 2) * 0.34;
    const colour = Boolean(index % 2) === warm ? 0x4ab4aa : 0xc24432;
    box(x, 0.831, z, 0.273, 0.082, 0.309, colour);
    small.box(x, 0.872, z, 0.239, 0.01, 0.279, 0xb6d5d9);
    for (let j = 0; j < 3; j++)
      small.box(
        x - 0.071 + 0.071 * j,
        0.928,
        z - 0.049,
        0.039,
        0.127,
        0.057,
        0xe3eeee,
      );
    box(x, 0.837, back - 0.351, 0.279, 0.091, 0.229, 0xaaaeb6);
    small.box(x, 0.887, back - 0.351, 0.153, 0.017, 0.089, ink);
    for (let n = 0; n < 4; n++) {
      const t = front + 0.907 + 0.471 * n;
      small.box(s * 0.104, 1.055, t, 0.021, 0.048, 0.079, ink);
      if (n === index) continue;
      small.box(
        s * 0.056,
        1.23,
        t,
        0.071,
        0.172,
        0.074,
        n === 0 ? 0xc7d7e3 : 0x9eaab6,
      );
      small.box(
        s * 0.056,
        1.329,
        t,
        0.04,
        0.027,
        0.039,
        n === 1 ? navy : 0xa5c7bd,
      );
    }
  }
}
function shell(room, warm) {
  const { box } = room;
  const tint = warm ? 0xeedbc0 : 0xaac7e6;
  const width = warm ? 10.86 : 10.899,
    depth = warm ? 5.13 : 5.305;
  for (const x of [0.082, width - 0.126]) {
    box(x, 1.116, depth * 0.5, 0.036, 0.58, depth - 0.198, tint);
    box(
      x,
      0.813,
      depth * 0.5,
      0.048,
      0.042,
      depth - 0.193,
      warm ? 0xad9273 : 0x908978,
    );
  }
  const limit = warm ? 9.474 : 9.68;
  box((limit + 0.14) * 0.5, 1.15, 0.077, limit - 0.14, 0.7, 0.04, tint);
  const z = depth - 0.132;
  box(5.403, 0.884, z, 10.288, 0.057, 0.105, milk);
  box(5.403, 1.277, z, 10.288, 0.771, 0.057, 0xb9dcec);
  for (let j = 0; j <= 12; j++) {
    const x = 0.26 + (j * 10.281) / 12;
    box(x, 1.273, z - 0.012, 0.048, 0.79, 0.099, porcelain);
    if (!(j % 3) && j > 0)
      box(x - 0.361, 0.498, z - 0.023, 0.627, 0.467, 0.064, 0xd7d4ca);
  }
  box(5.403, 1.677, z, 10.288, 0.056, 0.104, porcelain);
  const start = warm ? 4.491 : 3.434,
    end = warm ? 6.608 : 7.096;
  box(
    (start + end) / 2,
    2.034,
    0.316,
    end - start + 0.04,
    0.115,
    0.114,
    silver,
  );
  box(start + 0.16, 2.198, 0.319, 0.117, 0.301, 0.116, steel);
}
export function physicalInterior(kit, f, tile, details) {
  const ids = [];
  for (const r of visible(f)) {
    const warm = r.id === o101;
    ids.push(r.id);
    const [x, z] = r.point([5.4, 2.634]);
    const extra = details ? details.inRoom({ x, z }) : kit;
    shell(localFrame(kit, ...r.origin, r.angle), warm);
    for (const a of r.fixtures) {
      if (a.type === "window") continue;
      const turn = a.type === "cupboard" && a.index ? -Math.PI / 2 : 0;
      const frame = fixtureFrame(kit, a, r.point, r.angle, turn);
      const { box, w, d, round } = frame;
      const [u, v] = r.point([(a.x + a.u) / 2, (a.z + a.v) / 2]);
      const small = localFrame(extra, u, v, r.angle + turn);
      switch (a.type) {
        case "column":
          box(0, 1.033, 0, w, 2.065, d, warm ? 0xe4d1b3 : 0xa2c5e0);
          break;
        case "stools":
          for (const offset of [-1, 0, 1])
            stool(frame, offset * (d / 2 - 0.151));
          break;
        case "seat":
          stool(frame, 0);
          break;
        case "cupboard":
          cupboard(frame, 1.763, 4, 0xe8ecf1, true);
          box(0, 0.912, d / 2 - 0.028, w - 0.028, 0.02, 0.045, silver);
          break;
        case "hood":
          wallUnit(frame, small, a.index);
          break;
        case "island":
          bank(frame, small, a.index, warm);
          break;
        case "cart":
        case "side":
          table(frame);
          break;
        case "stands":
          table(frame);
          for (const x of [0, w * 0.42, -w * 0.42])
            box(x, 1.122, 0, 0.04, 0.747, 0.045, porcelain);
          box(0, 1.491, 0, w - 0.048, 0.033, 0.065, milk);
          for (let j = -2; j <= 2; j++) {
            const p = w * 0.145 * j;
            box(p, 1.092, 0, 0.023, 0.615, 0.024, steel);
            for (const y of [1.013, 1.348])
              box(p, y, 0.017, 0.091, 0.047, 0.048, meadow);
          }
          break;
        case "fire":
          round(0, 0.29, 0, 0.062, 0.541, 0xb42925);
          box(0, 0.571, 0, 0.117, 0.038, 0.057, graphite);
          break;
      }
    }
  }
  if (ids.length) {
    for (const t of physicalDoors)
      if (ids.includes(t.ends[0][1])) reveal(kit, t);
    tile?.(ids, { tint: 0xd9ccb5, dark: 0x9f9077, repeat: 1.425 });
  }
  return ids;
}
