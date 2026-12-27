// The satellite, mirror and freestanding notice boards in MIREA 004
// identify the Б end of the A2 link. The grille has a separate obstacle
// in standard-landings, including in plan mode and for manual route pins.
import { standardLandings } from "../data/standard-landings.js";
import { localFrame } from "./interior-furniture.js";

const hall = standardLandings.find((h) => h.building === "Б");
const yaw = -Math.atan2(hall.frame.axisU[1], hall.frame.axisU[0]);
const white = 0xf6f5ee,
  wood = 0xb68049,
  base = 0xa88986,
  steel = 0xa5afb4,
  blue = 0x456482,
  plum = 0x774186,
  ink = 0x212f49,
  tau = Math.PI * 2;
const display = [5.06, 18.16];
const rail = [
  [4.1, 17.74],
  [4.16, 17.68],
  [5.82, 17.35],
  [6.58, 17.22],
  [6.58, 15.92],
];

export function bLobbyPlan(floor) {
  if (
    !floor.observedLandings?.includes(hall.areaId) ||
    !floor.polygons?.some((p) => p.id === hall.areaId)
  )
    return;
  const lines = [];
  const trace = (points) => {
    const coords = points.map(hall.point);
    for (let i = 1; i < coords.length; i++)
      for (const p of [coords[i - 1], coords[i]]) lines.push(p[0], 0.145, p[1]);
  };
  trace(rail);
  trace(
    Array.from({ length: 17 }, (_, i) => [
      display[0] + 0.49 * Math.cos((tau * i) / 16),
      display[1] + 0.49 * Math.sin((tau * i) / 16),
    ]),
  );
  return lines;
}

function orbitalDisplay(kit, room) {
  // The exhibit in the corner is only represented at cutaway height.
  // Leave the upper sphere and antenna centred over the protected base.
  const [x, z] = display;
  const angle = yaw + Math.PI + 0.19;
  const [a, b] = hall.point(display);
  const model = localFrame(kit, a, b, angle);
  const { box, round, beam, dot } = model;
  room.shade(x, z, 1.14, 1.06);
  round(0, 0.032, 0, 0.481, 0.064, base);
  round(0, 0.242, 0, 0.457, 0.432, white);
  round(0, 0.491, 0, 0.425, 0.078, steel);
  for (const [i, tint] of [0xe3e6ee, 0x1848a1, 0xc83534].entries())
    box(0, 0.246 - 0.033 * i, 0.466, 0.161, 0.032, 0.012, tint);
  kit.sign(
    a + Math.sin(angle) * 0.467,
    0.357,
    b + Math.cos(angle) * 0.467,
    0.406,
    0.095,
    ["РОССИЯ"],
    { angle, color: "#283953", resolution: 192 },
  );
  // Dark segmented panels, the light metal rim and slender aerials.
  box(0, 0.777, 0, 0.724, 0.512, 0.72, ink);
  for (const dir of [-1, 1]) {
    for (const t of [-1, 0, 1]) {
      box(t * 0.178, 0.779, dir * 0.362, 0.009, 0.489, 0.006, blue);
      box(dir * 0.364, 0.779, t * 0.178, 0.006, 0.492, 0.01, blue);
    }
    for (const y of [0.686, 0.858]) {
      box(0, y, dir * 0.364, 0.729, 0.008, 0.007, blue);
      box(dir * 0.364, y, 0, 0.007, 0.008, 0.725, blue);
    }
    for (const other of [-1, 1]) {
      box(0.36 * dir, 0.772, 0.36 * other, 0.026, 0.55, 0.026, steel);
      beam(
        [0.214 * dir, 1.22, 0.192 * other],
        [0.35 * dir, 1.053, 0.34 * other],
        0.038,
        steel,
      );
    }
    box(0, 0.779 + dir * 0.26, 0, 0.793, 0.048, 0.791, steel);
    beam([dir * 0.196, 1.141, 0], [dir * 0.522, 1.52, 0], 0.012, steel);
  }
  round(0, 1.079, 0, 0.281, 0.07, white);
  round(0, 1.15, 0, 0.235, 0.13, steel);
  round(0, 1.345, 0, 0.012, 0.435, 0x798692);
  model.sphere(0, 1.722, 0, 0.243, white);
  dot(0, 1.722, -0.075, 0.298, blue, 0, 0.207);
  dot(0, 1.722, -0.171, 0.305, steel, 0, 0.035);
  dot(0, 1.722, 0.032, 0.293, steel, 0, 0.025);
  dot(0, 1.722, 0.151, 0.208, white, 0, 0.038);
  for (let i = 0; i < 16; i++) {
    const t = (i * tau) / 16;
    beam(
      [0.302 * Math.sin(t), 1.722 + 0.302 * Math.cos(t), -0.166],
      [0.299 * Math.sin(t), 1.722 + 0.299 * Math.cos(t), 0.037],
      0.009,
      steel,
    );
  }
  beam([0, 1.722, 0.172], [0, 1.722, 0.395], 0.023, steel);
  model.sphere(0, 1.722, 0.407, 0.049, 0xbfa56e);
  for (const [i, p] of rail.entries()) {
    if (i !== 1) {
      room.round(p[0], 0.322, p[1], 0.015, 0.644, steel);
      room.round(p[0], 0.027, p[1], 0.049, 0.054, steel);
      room.sphere(p[0], 0.647, p[1], 0.028, white);
    }
    if (!i) continue;
    const prev = rail[i - 1];
    for (const h of [0.214, 0.416, 0.633])
      room.beam([prev[0], h, prev[1]], [p[0], h, p[1]], 0.021, steel);
  }
}

function cases(kit, x, z, n, width, offset, label) {
  const [a, b] = hall.point([x, z]),
    angle = yaw + offset;
  const { box } = localFrame(kit, a, b, angle);
  const span = width / n;
  box(0, 0.841, 0, width, 0.604, 0.044, steel);
  box(0, 0.841, 0.026, width - 0.032, 0.565, 0.016, white);
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * span;
    box(u, 1.065, 0.047, span - 0.018, 0.099, 0.022, plum);
    for (let j = 0; j < 2; j++) {
      const y = 0.67 + 0.214 * j;
      box(u, y, 0.041, span - 0.068, 0.19, 0.012, 0xafbdca);
      if ((i + j) % 3 !== 1)
        box(u, y, 0.053, span - 0.088, 0.165, 0.014, 0xe1e7eb);
    }
  }
  if (label) {
    box(0, 1.21, 0.015, width * 0.78, 0.14, 0.045, plum);
    kit.sign(
      a + 0.046 * Math.sin(angle),
      1.21,
      b + 0.046 * Math.cos(angle),
      width * 0.71,
      0.108,
      [label],
      { angle, resolution: 384, color: "#f5f2ef" },
    );
  }
}

export function bLobby(kit, room, floor, tile) {
  const { x, z, r, depth } = hall,
    { box } = room;
  box(x, 0.66, z, r * 2 + 0.02, 1.32, depth * 2 + 0.02, wood);
  box(x, 0.046, z, r * 2 + 0.03, 0.092, depth * 2 + 0.03, base);
  room.shade(x, z, r * 2 + 0.22, depth * 2 + 0.22);
  if (floor.stacked) return;
  tile([hall.areaId], {
    tint: 0xd9c7b5,
    dark: 0x967965,
    repeat: 3.37,
    rotation: yaw,
  });
  cases(kit, x, z + depth + 0.04, 2, 0.75, 0, "РТС");
  for (const s of [-1, 1])
    cases(kit, x + s * (r + 0.046), z, 4, 1.27, (s * Math.PI) / 2);
  for (const s of [-1, 1]) {
    box(x + s * (r + 0.13), 0.012, z, 0.134, 0.012, depth * 2 + 0.384, white);
    box(x, 0.012, z + s * (depth + 0.13), 0.96, 0.012, 0.134, white);
  }
  // Leave both side doors open and the cross corridor continuous.
  box(-0.097, 0.24, 15.77, 0.102, 0.48, 5.48, wood, 0.013);
  box(6.694, 0.244, 14.73, 0.094, 0.488, 4.27, wood, 0.019);
  cases(kit, -0.016, 15.62, 13, 4.96, Math.PI / 2);
  cases(kit, 6.538, 14.97, 10, 4.08, -Math.PI / 2, "РАСПИСАНИЕ ЗАНЯТИЙ");
  for (const y of [0.146, 0.265, 0.381]) {
    room.beam([6.448, y, 13.07], [6.536, y, 18.75], 0.063, white);
    room.beam([6.536, y, 18.75], [4.18, y, 18.75], 0.063, white);
  }
  // Mirror on the return next to the exhibit.
  box(3.88, 0.785, 18.175, 0.552, 0.761, 0.048, steel);
  box(3.88, 0.785, 18.14, 0.533, 0.741, 0.021, white, 0, "reflection");
  box(3.88, 0.229, 18.16, 0.562, 0.452, 0.056, wood);
  orbitalDisplay(kit, room);
}
