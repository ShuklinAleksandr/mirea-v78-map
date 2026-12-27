import { entranceBays, entranceColumn } from "../data/entrance-steps.js";
import { toPlan } from "../data/standard-stairs.js";
import { localFrame, ink, iron, porcelain } from "./interior-furniture.js";

const upholstery = 0x8c939a,
  edge = 0x59646e,
  metal = 0xc4ced3,
  stone = 0xded7c7;

// Full-height glazing beyond the right stair, cut to the same drawing
// height as nearby landmarks. The span is surveyed, subdivisions are not.
export function rightStairDetails(kit) {
  const bay = entranceBays[1],
    [a, b] = bay.wall;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
  const win = localFrame(kit, ...a, yaw);
  const pitch = length / 7;
  for (let i = 0; i < 7; i++)
    win.box(
      (i + 0.5) * pitch,
      0.925,
      0,
      pitch - 0.045,
      1.43,
      0.032,
      0xace0ee,
      0,
      "glass",
    );
  for (let i = 0; i <= 7; i++) {
    const u = i * pitch;
    win.box(u, 0.938, 0, 0.057, 1.442, 0.085, 0x697b83);
    if (i === 3) win.box(u, 0.843, 0, 0.411, 1.686, 0.202, 0xd4d3cf);
  }
  for (const height of [0.25, 1.12, 1.662])
    win.box(length / 2, height, 0, length, 0.054, 0.096, 0x72828c);
  const [x, z] = toPlan(bay.upper.frame, entranceColumn.center);
  const near = localFrame(kit, x, z, yaw);
  const w = entranceColumn.width;
  near.shade(0, 0, w + 0.18, w + 0.18);
  near.box(0, 1.041, 0, w, 2.082, w, 0xe6e1d9);
  near.box(0, 0.067, 0, w + 0.02, 0.134, w + 0.02, 0xcac9c6);
  near.box(0, 2.114, 0, w + 0.008, 0.064, w + 0.008, 0x69757d);
}

// Display positions along the cloakroom counter. The gaps leave the mapped
// diagonals to the counter, staircases and the main doors unobstructed.
export const seatingColumns = [
  [33, 16.3],
  [34, 21.92],
  [35, 27.46],
];
const angle = Math.atan2(1, 5.58);

function column(kit, x, z, seat = false) {
  const size = seat ? 0.734 : 0.682;
  const bay = localFrame(kit, x, z, angle);
  bay.shade(0, 0, seat ? 2.36 : 1.04, seat ? 2.36 : 1.04);
  bay.box(0, 1.052, 0, size, 2.1, size, stone);
  bay.box(0, 2.096, 0, size + 0.01, 0.072, size + 0.01, 0x69757d);
  if (!seat) {
    bay.box(0, 0.085, 0, size + 0.035, 0.17, size + 0.035, metal);
    return;
  }
  // One continuous upholstered ring around a square pier, with a plinth,
  // radial seat seams, recessed feet and four soft backrests.
  bay.round(0, 0.166, 0, 0.775, 0.225, edge);
  bay.round(0, 0.295, 0, 1.044, 0.089, edge);
  bay.round(0, 0.392, 0, 1.065, 0.169, upholstery);
  bay.round(0, 0.481, 0, 1.004, 0.034, 0x9ca1a5);
  for (let i = 0; i < 8; i++) {
    const part = localFrame(bay, 0, 0, (Math.PI * i) / 4);
    part.box(0, 0.14, 0.898, 0.048, 0.265, 0.042, metal);
    part.box(0, 0.499, 0.757, 0.012, 0.007, 0.409, edge);
    if (i % 2 === 0) {
      part.box(0, 0.678, 0.434, 0.777, 0.383, 0.155, upholstery);
      part.box(0, 0.868, 0.427, 0.755, 0.046, 0.138, 0xa6aaab);
    }
  }
}

export function seatingHall(kit) {
  for (const [x, z] of seatingColumns) column(kit, x, z, true);
  for (const [x, z] of [
    [57.38, 4.6],
    [60.69, 26.8],
    [66.94, 15.88],
  ])
    column(kit, x, z);
  const bay = localFrame(kit, 34, 21.92, angle);
  // A warm band in the tiled floor runs along the row of sofa islands.
  bay.box(0, -0.0005, -1.777, 2.295, 0.009, 19.354, 0xd6c2ab);
  for (let i = -11; i < 8; i++)
    bay.box(0, 0.004, i * 0.91, 2.29, 0.002, 0.013, 0xb5a799);
}

export function wardrobe(kit) {
  const bay = localFrame(kit, 25.914, 18.944, 0.203);
  const { box } = bay;
  // Continuous open counter. The silver circuit pattern is in the apron,
  // well below the open space above the counter.
  box(3.229, 0.431, 0, 0.465, 0.82, 19.525, 0x717e89);
  box(3.217, 0.858, 0, 0.634, 0.095, 19.57, metal);
  box(3.529, 0.846, 0, 0.039, 0.037, 19.55, porcelain);
  box(3.458, 0.113, 0, 0.047, 0.165, 19.501, ink);
  for (let j = -6; j <= 6; j++) {
    const z = j * 1.49;
    box(3.468, 0.483, z, 0.026, 0.495, 1.451, 0x929fa9);
    for (const dir of [-1, 1]) {
      const mid = z + 0.232 * dir;
      box(
        3.49,
        0.511 + 0.094 * dir,
        z + 0.431 * dir,
        0.018,
        0.034,
        0.379,
        porcelain,
      );
      bay.beam(
        [3.49, 0.511 + 0.094 * dir, mid],
        [3.49, 0.511 - 0.094 * dir, z + 0.04 * dir],
        0.036,
        porcelain,
      );
      box(
        3.49,
        0.511 - 0.094 * dir,
        z + 0.025 * dir,
        0.028,
        0.074,
        0.074,
        metal,
      );
    }
    // A cross rail with coats sits behind each open section.
    box(-0.072, 1.29, z, 3.911, 0.071, 0.077, metal);
    for (const x of [-1.987, 1.847])
      box(x, 0.656, z, 0.068, 1.307, 0.073, iron);
    for (let i = 0; i < 13; i++) {
      const x = -1.77 + i * 0.28,
        dy = ((i * 3 + j + 6) % 7) * 0.034;
      box(
        x,
        0.682 + dy / 2,
        z,
        0.225,
        1.096 - dy,
        0.531,
        [iron, 0x76504e, ink, 0x43637d, 0x272f42][(i + j + 6) % 5],
      );
    }
  }
}

export function hallEntrance(kit, layout) {
  if (!layout) return;
  const { doors, inner, innerAlong, guard, turnstiles: bank } = layout;
  const yaw = -Math.atan2(innerAlong[1], innerAlong[0]);
  const hall = localFrame(kit, ...inner.a, yaw);
  const vestibule = localFrame(
    kit,
    ...layout.front.a,
    -Math.atan2(layout.along[1], layout.along[0]),
  );
  const w = layout.width;
  for (const v of [-1.781, -2.742]) {
    vestibule.box(w * 0.5, 0.014, v, w - 0.692, 0.017, 0.881, 0x48484a);
    for (let i = 1; i < 12; i++)
      vestibule.box(
        0.346 + ((w - 0.692) * i) / 12,
        0.024,
        v,
        0.013,
        0.006,
        0.872,
        0x858487,
      );
  }
  for (const [x, z] of doors.centers) {
    const frame = localFrame(kit, x, z, yaw);
    for (const side of [-1, 1])
      frame.box(side * 1.068, 1.007, -0.492, 0.045, 2.006, 0.052, 0x636e76);
    frame.box(0, 2.062, -0.15, 1.931, 0.111, 0.267, porcelain);
  }
  let edgeAt = 0.161;
  for (const [i, [x, z]] of layout.detectors.centers.entries()) {
    const u =
      (x - inner.a[0]) * innerAlong[0] + (z - inner.a[1]) * innerAlong[1];
    const left = u - layout.detectors.opening * 0.5 - 0.065;
    if (left > edgeAt)
      hall.box((left + edgeAt) / 2, 0.89, 0, left - edgeAt, 1.78, 0.197, stone);
    edgeAt = u + layout.detectors.opening * 0.5 + 0.065;
    if (i === layout.detectors.count - 1)
      hall.box(
        (edgeAt + layout.innerWidth - 0.18) / 2,
        0.89,
        0,
        layout.innerWidth - 0.18 - edgeAt,
        1.78,
        0.197,
        stone,
      );
    for (const dir of [-1, 1]) {
      const h = u + dir * layout.detectors.opening * 0.5;
      hall.box(h, 1.028, 0.002, 0.115, 2.01, 0.22, metal);
      hall.box(h, 1.497, 0.121, 0.046, 0.112, 0.014, 0x1ce8a9, 0, "light");
    }
  }
  for (const [x, z] of bank.postCenters) {
    const gate = localFrame(kit, x, z, yaw);
    gate.box(0, 0.888, 0, 0.207, 0.059, 0.534, ink);
    gate.box(0, 0.923, 0.183, 0.156, 0.016, 0.045, 0xff5564, 0, "light");
    gate.box(0, 0.923, -0.192, 0.134, 0.016, 0.033, 0x41daa9, 0, "light");
  }
  for (const [i, [x, z]] of bank.centers.entries()) {
    const gate = localFrame(kit, x, z, yaw);
    gate.box(
      -0.127,
      0.473,
      0,
      bank.pitch - bank.postWidth - 0.298,
      0.578,
      0.026,
      0xa9c6cd,
    );
    if (i >= bank.centers.length - 2)
      gate.box(-0.127, 0.654, 0.022, 0.132, 0.132, 0.026, 0xffc833);
  }
  const desk = localFrame(kit, ...guard.deskCenter, yaw);
  desk.box(0, 0.393, 0, 0.572, 0.778, guard.deskLength, 0xb9c3c4);
  desk.box(0, 0.799, 0, 0.64, 0.088, guard.deskLength + 0.052, porcelain);
  for (const z of [-0.395, 0.395]) {
    desk.box(0, 0.928, z, 0.037, 0.174, 0.059, iron);
    desk.box(0, 1.064, z, 0.059, 0.257, 0.41, ink);
  }
  hall.box(5.601, 0.012, -0.796, 10.994, 0.016, 1.076, 0x625043);
  hall.box(12.38, 0.012, -0.817, 1.317, 0.016, 1.098, 0x625043);
  for (let i = 0; i < 3; i++)
    hall.box(12.07 + i * 0.095, 0.014, -2.737, 0.035, 0.02, 1.666, 0xb2aaa0);
  // Low waiting seats against the short wall on the right, with an
  // open approach to the entrance. No access through the security post.
  const side = localFrame(kit, 59.282, 32.617, -0.101);
  for (const u of [-1.078, 0, 1.078]) {
    side.box(u, 0.184, 0, 1.008, 0.269, 0.588, edge);
    side.box(u, 0.373, 0, 1.058, 0.229, 0.674, upholstery);
  }
  side.box(0, 0.894, 0.415, 3.141, 1.686, 0.057, 0x9aafb9);
  for (const u of [-1.563, 0, 1.563])
    side.box(u, 0.905, 0.415, 0.061, 1.791, 0.08, metal);
}
