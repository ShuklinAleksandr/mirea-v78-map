import { cyberArea, cyberEntry, cyberFrame } from "../data/cyber-entrance.js";
import { knownWingPlan, nearPortal } from "../data/standard-stairs.js";
import { planOutlineKey } from "../data/plan-guard.js";
import { localFrame, porcelain, iron } from "./interior-furniture.js";

// Match the three fixed sections either side of the two И2 doors. Use
// their actual jambs after the 3D door reveal has been applied. Do not
// copy the glazing to И3, where it has not been observed.
export function iStairScreen(floor, drawn) {
  if (floor?.id !== "v-78-floor2" || !knownWingPlan(floor)) return drawn;
  if (
    planOutlineKey(
      floor.polygons.find((p) => p.id === "v-78-floor2-area-327"),
    ) !== "7e5291e5"
  )
    return drawn;
  const [left, right] = [326, 325].map((index) =>
    drawn.doors.find((d) => d.id === floor.id + "-door-" + index),
  );
  if (!left || !right) return drawn;
  const runs = [
    [[-58.238, 59.0984], left.a],
    [left.b, right.a],
    [right.b, [-42.902, 54.6134]],
  ];
  const walls = new Set();
  for (const [a, b] of runs) {
    const w = drawn.walls.find(
      (w) =>
        w.source === "source-svg-boundary" &&
        nearPortal(w.a, a) &&
        nearPortal(w.b, b),
    );
    if (!w) return drawn;
    walls.add(w);
  }
  return {
    ...drawn,
    walls: drawn.walls.map((w) => (walls.has(w) ? { ...w, iScreen: true } : w)),
  };
}

const angle = Math.atan2(-cyberFrame.axisU[1], cyberFrame.axisU[0]);
const stone = 0xd0bca5;
const graphite = 0x323c49;
const blue = 0x1856a4;
function screen(kit, w) {
  const u = w.b[0] - w.a[0],
    v = w.b[1] - w.a[1];
  const length = Math.hypot(u, v);
  const { box } = localFrame(kit, ...w.a, Math.atan2(-v, u));
  const pale = w.iScreen;
  const divisions = Math.max(1, Math.round(length / (pale ? 1.26 : 1.04)));
  const color = pale ? 0xe3dacb : graphite;
  const top = pale ? 1.68 : 1.48;
  const base = pale ? 0.19 : 0.076;
  const h = top - base;
  box(
    length / 2,
    base + h / 2,
    0,
    length,
    h,
    0.032,
    pale ? 0xb7d2d3 : 0x9fc8e3,
    0,
    "glass",
  );
  for (const y of [base, top, ...(pale ? [top - 0.37] : [])])
    box(length / 2, y, 0, length, 0.044, 0.071, color);
  for (let i = 0; i <= divisions; i++) {
    const x = ((length - 0.05) * i) / divisions + 0.025;
    box(x, base + h / 2, 0, 0.048, h, 0.066, color);
  }
  if (pale && length > 5) {
    // Masonry pier between panes. Keep the two existing entrances free.
    const x = length * 0.5;
    box(x, 0.88, 0, 0.392, 1.756, 0.252, stone);
    for (const y of [0.37, 0.83, 1.29])
      box(x, y, 0, 0.394, 0.011, 0.255, 0xb6a28e);
  }
}

// Small blue and white triangular decals on the fixed pane. Three thin
// strokes also stay legible in cutaway without an image or extra texture.
function decals(hall) {
  const z = cyberEntry.corner;
  for (const i of [0, 1, 2, 3, 4, 5, 6]) {
    const x = 5.47 + i * 0.84;
    for (const [y, s] of [
      [0.132, 1],
      [1.41, -1],
    ]) {
      const r = i % 2 ? 0.2 : 0.261,
        c = i % 3 ? blue : 0x378cce;
      const a = [x - r, y, z],
        b = [x + r, y, z],
        d = [x, y + s * r * 1.268, z];
      for (const [p, q] of [
        [a, b],
        [b, d],
        [d, a],
      ])
        hall.beam(p, q, 0.032, c);
      if ((i % 2 === 0) === (s === 1))
        for (let j = 1; j <= 4; j++)
          hall.box(
            x,
            y + s * r * 0.225 * j,
            z,
            2 * r * (1 - j * 0.19),
            r * 0.24,
            0.021,
            c,
          );
    }
  }
}
function awards(hall) {
  const { box, round } = localFrame(hall, 9.96, 5.246);
  const white = 0xedece3;
  box(0, 0.801, -0.169, 0.884, 1.59, 0.044, 0x405969);
  for (const x of [-0.421, 0.421]) box(x, 0.801, 0, 0.044, 1.59, 0.384, white);
  for (const y of [0.069, 0.794, 1.539])
    box(0, y, 0, 0.887, 0.052, 0.384, white);
  box(0, 1.473, 0.185, 0.86, 0.066, 0.028, blue);
  box(0, 0.78, 0.188, 0.819, 1.354, 0.016, 0xbfe9ea, 0, "glass");
  for (const [x, y, r] of [
    [-0.233, 0.819, 0.111],
    [0.13, 0.819, 0.14],
    [0.254, 0.096, 0.092],
    [-0.166, 0.096, 0.117],
  ]) {
    const gold = x > 0 ? 0xd4e1e6 : 0xf2bc42;
    box(x, y + 0.051, 0, 0.188, 0.102, 0.164, 0x343e45);
    round(x, y + 0.2, 0, 0.026, 0.214, gold);
    round(x, y + 0.31, 0, r * 0.78, 0.092, gold);
    round(x, y + 0.42, 0, r, 0.157, gold);
    round(x, y + 0.494, 0, r * 1.05, 0.021, white);
  }
}
function doors(hall) {
  const { left, right, front } = cyberEntry;
  // Both leaves are open, pulled back into the vestibule.
  for (const [z, s] of [
    [left, -1],
    [right, 1],
  ]) {
    const leaf = localFrame(hall, front, z, -s * 0.075);
    leaf.box(-0.34, 0.765, 0, 0.68, 1.45, 0.025, 0xb1dcf0, 0, "glass");
    leaf.box(-0.625, 0.828, 0.053 * s, 0.023, 0.528, 0.024, iron);
    for (const y of [0.58, 1.08])
      leaf.box(-0.625, y, 0.028 * s, 0.024, 0.021, 0.065, iron);
  }
  hall.box(
    front,
    1.49,
    (left + right) / 2,
    0.071,
    0.056,
    right - left,
    graphite,
  );
  // The darker door from the stair hall is labelled as an exit in 238.
  for (const x of [7.28, 8.314])
    hall.box(x, 0.656, 5.015, 0.083, 1.29, 0.129, 0x6a483d);
  hall.box(7.797, 1.31, 5.015, 1.119, 0.061, 0.129, 0x6a483d);
  hall.box(7.797, 1.428, 5.016, 0.512, 0.15, 0.057, 0x136b97);
}

function projection(hall) {
  // White pier by the simulator on the opposite side of the glass.
  hall.box(10.773, 0.944, 10.17, 0.476, 1.892, 0.528, porcelain);
  hall.box(7.78, 0.125, 9.12, 1.752, 0.21, 1.36, iron);
  const body = localFrame(hall, 7.77, 9.17, Math.PI / 2);
  for (const x of [-0.54, 0.54]) body.box(x, 0.46, 0, 0.165, 0.68, 1.04, iron);
  body.dot(0, 0.944, 0, 0.691, porcelain, 0, 1.33);
  body.dot(0, 0.944, 0.683, 0.536, 0xea7336, 0, 0.065);
  body.dot(0, 0.944, 0.723, 0.228, 0x35384c, 0, 0.044);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    body.box(
      0.693 * Math.cos(a),
      0.944 + 0.693 * Math.sin(a),
      0,
      0.087,
      0.11,
      1.165,
      porcelain,
      0,
      "stone",
      a,
    );
    body.box(
      0.414 * Math.cos(a),
      0.944 + 0.414 * Math.sin(a),
      0.719,
      0.093,
      0.173,
      0.035,
      0x673d35,
      0,
      "stone",
      a,
    );
  }
}

export function iHall(kit, areas, floor) {
  if (!["v-78-floor1", "v-78-floor2"].includes(floor.id)) return;
  for (const w of floor.walls || []) {
    if (w.iScreen || w.source === "cyber-vestibule-glass") screen(kit, w);
  }
  if (floor.id === "v-78-floor2") {
    if (floor.walls?.some((w) => w.iScreen)) {
      for (const { id, a, b } of floor.doors) {
        if (![floor.id + "-door-325", floor.id + "-door-326"].includes(id))
          continue;
        kit.beam([a[0], 1.68, a[1]], [b[0], 1.68, b[1]], 0.062, 0xe3dacb);
      }
    }
    return;
  }
  const hall = localFrame(kit, ...cyberFrame.origin, angle);
  if (areas.has(cyberArea) && floor.cyberVestibule && !floor.stacked) {
    doors(hall);
    decals(hall);
    awards(hall);
    projection(hall);
  }
  if (
    areas.has("v-78-floor1-area-466") &&
    floor.userConfirmedLibraryPassage &&
    areas.has("v-78-floor1-area-440")
  ) {
    // Glazed door set towards the gallery in the IIT photograph. Only
    // fixed ends flank the opening, clear of the main walking line.
    const run = localFrame(hall, 15.82, -7.41, Math.PI / 2);
    for (const s of [-1, 1]) {
      const x = s * 2.15;
      run.box(x, 0.896, 0, 0.823, 1.77, 0.028, 0xaaceda, 0, "glass");
      for (const edge of [x - 0.41, x + 0.41])
        run.box(edge, 0.902, 0, 0.058, 1.805, 0.092, porcelain);
      for (const y of [0.131, 1.53])
        run.box(x, y, 0, 0.85, 0.063, 0.078, porcelain);
    }
    run.box(0, 1.809, 0, 5.187, 0.085, 0.112, porcelain);
  }
  if (areas.has("v-78-floor1-area-456") && floor.firstFloorPassages) {
    // The stone pilasters are drawn on the existing wall, not as new
    // obstacles in the aisle or on the adjacent stair treads.
    for (const x of [10.47, 13.43]) {
      hall.box(x, 0.883, -0.16, 0.435, 1.762, 0.347, stone);
      for (const y of [0.31, 0.676, 1.042, 1.408])
        hall.box(x, y, -0.16, 0.44, 0.012, 0.348, 0xa68e72);
    }
  }
}
