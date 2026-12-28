import { planFrame } from "./equipment-plan.js";
import { kClasses } from "../data/k-classes.js";
import { localFrame } from "./interior-furniture.js";
const visible = (r, f) =>
  f.kClasses && f.polygons.some((p) => p.id === r.id && p.kClass);
export function kClassesDetail(floor) {
  const lines = [];
  for (const r of kClasses) {
    if (!visible(r, floor)) continue;
    const { rect } = planFrame(lines, r.x, r.z);
    for (const { x, z, pc } of r.desks)
      for (const side of [-1, 1]) {
        const v = z + side * 0.241;
        rect(x - 0.405, v, 0.307, 0.366);
        if (pc) rect(x - 0.084, v - 0.023, 0.126, 0.293);
      }
    const { x, z } = r.teacher;
    rect(x + 0.406, z, 0.307, 0.366);
    rect(x, z - 0.396, 0.21, 0.298);
  }
  return lines;
}
export function kClassesPlan(f) {
  const out = [];
  for (const r of kClasses) {
    if (!visible(r, f)) continue;
    const line = (x, z, u, v) =>
      out.push(x + r.x, 0.173, z + r.z, u + r.x, 0.173, v + r.z);
    for (const a of r.fixtures) {
      if (a.role === "desks") continue;
      a.points.forEach(([x, z], i) => {
        const [u, v] = a.points[(i + 1) % a.points.length];
        out.push(x, 0.175, z, u, 0.175, v);
      });
    }
    for (const { x, z, pc } of r.desks) {
      const u = x - 0.21,
        v = x + 0.21,
        b = z - 0.48,
        d = z + 0.48;
      line(u, b, v, b);
      line(v, b, v, d);
      line(v, d, u, d);
      line(u, d, u, b);
      if (pc)
        for (const t of [-0.24, 0.24]) {
          line(x + 0.107, z + t - 0.17, x + 0.107, z + t + 0.17);
          line(x + 0.11, z + t, x - 0.024, z + t);
        }
    }
  }
  return out;
}

const ash = 0xe0caa9,
  steel = 0x9ca5a7,
  red = 0xc95b36,
  blue = 0x567fa4,
  frame = 0x333841;
const cream = 0xe8dfbb,
  white = 0xf2f0e5;

// Seat centres follow the pairs of places at each desk. The chair frames
// fit inside the bank, including the last pair against the rear wall.
function seat({ box, beam, shade }, x, z, color, side = 1) {
  shade(x, z, 0.351, 0.372);
  box(x, 0.419, z, 0.307, 0.055, 0.366, color);
  box(
    x - side * 0.15,
    0.62,
    z,
    0.046,
    0.342,
    0.348,
    color,
    0,
    "stone",
    0.08 * side,
  );
  for (const sign of [-1, 1]) {
    const v = z + sign * 0.17;
    beam(
      [x + side * 0.143, 0.009, v],
      [x + side * 0.118, 0.42, v],
      0.019,
      steel,
    );
    beam(
      [x - side * 0.152, 0.009, v],
      [x - side * 0.158, 0.771, v],
      0.02,
      steel,
    );
    beam(
      [x - side * 0.158, 0.771, v],
      [x - side * 0.155, 0.826, z + sign * 0.074],
      0.018,
      steel,
    );
  }
  box(x - side * 0.155, 0.826, z, 0.018, 0.018, 0.151, steel);
}

function desk({ box, shade }, x, z, span, side = 1) {
  shade(x, z, 0.457, span);
  box(x, 0.726, z, side === 1 ? 0.434 : 0.491, 0.043, span, ash);
  for (const sign of [-1, 1]) {
    const v = z + sign * (span / 2 - 0.078);
    box(x, 0.364, v, 0.138, 0.683, 0.048, steel);
    box(x, 0.033, v, 0.422, 0.056, 0.075, steel);
  }
  box(x + 0.142 * side, 0.537, z, 0.028, 0.282, span - 0.187, 0xb6b8b6);
  for (const y of [0.498, 0.619])
    for (const s of [-1, 0, 1])
      box(
        x + 0.158 * side,
        y,
        z + span * 0.245 * s,
        0.009,
        0.014,
        0.119,
        0x69717a,
      );
}

function computer({ box }, x, z) {
  box(x + 0.102, 0.762, z, 0.132, 0.022, 0.149, steel);
  box(x + 0.13, 0.865, z, 0.044, 0.197, 0.053, steel);
  box(x + 0.108, 1.016, z, 0.048, 0.253, 0.414, frame);
  box(x + 0.081, 1.018, z, 0.012, 0.218, 0.388, 0x22283c);
  box(x - 0.084, 0.761, z - 0.023, 0.126, 0.024, 0.293, 0x2d3035);
  box(x - 0.051, 0.769, z + 0.17, 0.075, 0.038, 0.045, 0x414951);
}

function windows(room, { number, length: L }) {
  const { box } = room;
  const center = L / 2,
    span = L - 0.4;
  // Ribbon window sits above the raceway. Leave the clerestory open
  // above the upper frame so the cutaway cannot hide the door.
  box(center, 1.116, 0.074, span, 2.218, 0.088, cream);
  box(center, 1.92, 0.133, span - 0.08, 0.592, 0.028, 0xc0d9eb);
  for (let i = 0; i < 9; i++)
    box(
      0.22 + ((span - 0.04) * i) / 8,
      1.918,
      0.147,
      0.044,
      0.638,
      0.05,
      white,
    );
  for (const y of [1.617, 2.025, 2.214])
    box(center, y, 0.15, span, 0.042, 0.054, white);
  box(center, 0.747, 0.15, span, 0.082, 0.084, white);
  for (const x of [1.42, 3.985, 5.74]) {
    box(x, 0.836, 0.166, 0.25, 0.096, 0.033, white);
    for (const u of [-0.072, 0, 0.072])
      box(x + u, 0.836, 0.188, 0.037, 0.041, 0.013, 0x7d7e82);
  }
  if (number === 112) {
    box(3.43, 1.479, 0.174, 0.924, 0.231, 0.104, white);
    box(3.43, 1.407, 0.23, 0.81, 0.032, 0.018, steel);
  }
}

function projection({ box }, r) {
  const { depth: D, screen } = r,
    z = screen * D,
    w = r.span * D;
  const L = r.length - 0.066;
  box(
    L + 0.017,
    1.116,
    (D - 0.924) / 2 + 0.074,
    0.087,
    2.229,
    D - 0.924,
    cream,
  );
  const h = r.number === 113 ? 1.222 : 1.101;
  // The blue-white writing panel sits behind the rolled screen. Its
  // lower edge is visible below it in each of the two rooms.
  box(L - 0.042, 1.104, z, 0.04, 1.059, w * 0.786, 0xbccfc7);
  box(L - 0.085, 2.143 - h / 2, z, 0.044, h, w, frame);
  box(L - 0.113, 2.143 - h / 2, z, 0.016, h - 0.058, w - 0.059, 0xe9e9ed);
  box(L - 0.092, 2.179, z, 0.092, 0.077, w + 0.139, white);
  for (const s of [-1, 1])
    box(
      L - 0.066,
      1.808,
      z + s * (w / 2 + 0.317),
      0.128,
      0.237,
      0.139,
      0xbcc0bc,
    );
  if (r.number === 113) {
    box(L - 0.084, 2.296, 0.651, 0.152, 0.229, 0.879, white);
    box(L - 0.168, 2.226, 0.651, 0.019, 0.036, 0.779, steel);
  }
  box(2.932, 2.345, z, 0.274, 0.129, 0.322, white);
  box(3.077, 2.357, z - 0.081, 0.024, 0.076, 0.085, frame);
  box(2.93, 2.494, z, 0.029, 0.185, 0.032, steel);
}

function entry(kit, { box, beam }, r) {
  const { a, b, threshold: t, front, lip, atWall, depth: D, length: L } = r;
  const x = front / 2,
    z = atWall(x);
  // The long solid return and the soffit above it end at different
  // distances from the facade. Trim the height to keep the rows legible.
  const outer = r.fixtures[0].x;
  box(
    x + outer / 2,
    1.018,
    (lip + z) / 2,
    front - outer,
    2.036,
    z - lip - 0.023,
    cream,
  );
  box(x, 0.046, lip, 0.998 * front, 0.091, 0.032, 0x86735b);
  box(x, 1.724, lip + 0.023, front, 0.734, 0.059, 0xf7f0df);
  const soffit = D * (1 - r.beam);
  box(
    L / 2,
    2.095,
    (lip + soffit) / 2 + 0.036,
    L,
    0.139,
    lip - soffit + 0.072,
    white,
  );
  const span = L - front;
  box(front + span / 2, 2.016, atWall(L) - 0.034, span, 0.165, 0.118, cream);
  box(
    L - 0.067,
    1.012,
    (atWall(L) + lip) / 2,
    0.087,
    2.024,
    atWall(L) - lip,
    cream,
  );
  const corner = t.opening.a[0] - r.x - front;
  box(
    front + corner / 2,
    1.006,
    atWall(front) - 0.041,
    corner,
    2.012,
    0.122,
    cream,
  );
  if (r.number === 112)
    box(
      t.centre[0] - r.x,
      2.082,
      atWall(front) - 0.141,
      0.163,
      0.196,
      0.079,
      steel,
    );
  for (const u of [1.357, 4.417]) {
    box(u, 1.933, lip - 0.033, 0.521, 0.169, 0.018, steel);
    for (const y of [1.883, 1.931, 1.979])
      box(u, y, lip - 0.046, 0.504, 0.014, 0.014, frame);
    box(u, 0.814, lip - 0.009, 0.179, 0.093, 0.027, white);
  }
  if (r.number === 113)
    beam([0.056, 2.597, 0.102], [0.056, 2.15, soffit], 0.067, white);
  if (r.number === 112) {
    box(0.144, 2.153, (lip + 0.12) / 2, 0.285, 0.246, lip - 0.115, cream);
    box(0.184, 1.478, 0.137, 0.343, 1.248, 0.118, cream);
  }
  const w = Math.hypot(
    t.opening.b[0] - t.opening.a[0],
    t.opening.b[1] - t.opening.a[1],
  );
  const door = localFrame(
    kit,
    ...t.centre,
    -Math.atan2(b[1] - a[1], b[0] - a[0]),
  );
  for (const sign of [-1, 1])
    door.box(sign * (w / 2 + 0.021), 0.938, 0, 0.056, 1.876, 0.162, 0x613830);
  door.box(0, 1.907, 0, w + 0.097, 0.066, 0.164, 0x55302b);
}

export function kClassesInterior(kit, f, tile) {
  const ids = [];
  for (const r of kClasses) {
    if (!visible(r, f)) continue;
    ids.push(r.id);
    const room = localFrame(kit, r.x, r.z);
    windows(room, r);
    projection(room, r);
    entry(kit, room, r);
    for (const { x, z, pc, column, bank } of r.desks) {
      desk(room, x, z, 0.96);
      for (const s of [-1, 1]) {
        const v = z + s * 0.241;
        seat(
          room,
          x - 0.405,
          v,
          ((column + bank) % 2 === 0) === s > 0 ? red : blue,
        );
        if (pc) computer(room, x, v);
      }
    }
    const { x, z } = r.teacher;
    desk(room, x, z, 1.323, -1);
    seat(room, x + 0.406, z, red, -1);
    room.box(x, 0.766, z - 0.396, 0.21, 0.036, 0.298, frame);
    room.box(x + 0.039, 0.768, z - 0.184, 0.075, 0.039, 0.047, frame);
    room.beam(
      [x - 0.056, 0.768, z - 0.518],
      [x - 0.027, 0.825, 0.189],
      0.01,
      frame,
    );
  }
  if (ids.length)
    tile?.(ids, { tint: 0xd9c8a9, dark: 0x9a8b7b, repeat: 1.415 });
  return ids;
}
