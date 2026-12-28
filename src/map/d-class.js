import { planFrame } from "./equipment-plan.js";
import {
  dClassFrame as frame,
  lab313,
  dRows,
  dGlass,
} from "../data/d-class.js";
import { toPlan } from "../data/standard-stairs.js";
import { localFrame } from "./interior-furniture.js";

const blue = 0x203c89,
  navy = 0x162c71,
  paper = 0xf5f2e7,
  dark = 0x202737,
  metal = 0x9ca8b8,
  sky = 0x58bee0,
  half = Math.PI / 2;
const turn = -Math.atan2(frame.axisU[1], frame.axisU[0]);
const center = (p) => toPlan(frame, p);
const active = (f) =>
  f.dClass && f.polygons.some((p) => p.id === lab313 && p.dClass === "lab");

// Light outlines below the route mark groups of furniture without hiding
// the aisles. No interactive surfaces or room labels in the furniture.
export function dClassDetail(floor) {
  const lines = [];
  if (!active(floor)) return lines;
  const room = planFrame(lines, ...frame.origin, turn);
  const pc = ({ line, rect }, x) => {
    line(x - 0.2615, 0, x + 0.2615, 0);
    rect(x - 0.036, 0.26, 0.388, 0.147);
  };
  for (const { x, z, turn: angle, pitch } of dRows) {
    const row = room.subframe(x, z, angle);
    for (let i = -3.5; i < 4; i++) {
      pc(row, i * pitch);
      row.rect(i * pitch, 0.682, 0.399, 0.392);
    }
  }
  pc(room.subframe(0.933, 6.917, -half), 0);
  for (const x of [0.834, 1.72]) room.rect(x, 6.217, 0.399, 0.392);
  room.rect(0.412, 6.98, 0.392, 0.399);
  room.rect(1.79, 7.221, 0.399, 0.392);
  return lines;
}
export function dClassPlan(floor) {
  if (!active(floor)) return null;
  const vertices = [];
  function line(a, b) {
    const [x, z] = center(a),
      [X, Z] = center(b);
    vertices.push(x, 0.14, z, X, 0.14, Z);
  }
  for (const { x, z, turn: t, pitch } of dRows) {
    const s = Math.sin(t),
      c = Math.cos(t);
    const p = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    for (const v of [-0.135, 0.418]) line(p(-4 * pitch, v), p(4 * pitch, v));
    for (let i = -4; i <= 4; i += 2)
      line(p(i * pitch, -0.135), p(i * pitch, 0.418));
    for (let i = -3.5; i < 4; i++)
      line(p(i * pitch - 0.18, 0.78), p(i * pitch + 0.18, 0.78));
  }
  for (const z of [6.43, 7.85]) line([0.51, z], [1.16, z]);
  line([0.51, 6.43], [0.51, 7.85]);
  line([1.16, 7.85], [1.16, 6.99]);
  line([1.16, 6.99], [2.13, 6.99]);
  line([2.13, 6.99], [2.13, 6.43]);
  line([1.16, 6.43], [2.13, 6.43]);
  return vertices;
}
function station({ box }, x, z) {
  box(x, 0.782, z, 0.222, 0.023, 0.174, dark);
  box(x, 0.866, z - 0.041, 0.064, 0.175, 0.064, dark);
  box(x, 1.076, z, 0.523, 0.316, 0.044, dark);
  box(x, 1.082, z + 0.024, 0.491, 0.275, 0.008, 0x2353ae, 0, "light");
  box(x, 1.082, z + 0.03, 0.395, 0.216, 0.005, 0x3784d2, 0, "light");
  box(x, 1.082, z + 0.034, 0.249, 0.157, 0.005, sky, 0, "light");
  box(x, 1.082, z + 0.038, 0.098, 0.098, 0.005, navy, 0, "light", Math.PI / 4);
  box(x - 0.036, 0.783, z + 0.26, 0.388, 0.029, 0.147, dark);
  box(x + 0.25, 0.79, z + 0.27, 0.064, 0.041, 0.093, dark);
}
function seat({ box, shade }, x, z) {
  shade(x, z, 0.37, 0.38);
  box(x, 0.447, z, 0.399, 0.068, 0.392, blue);
  box(x, 0.682, z + 0.18, 0.394, 0.337, 0.043, navy);
  for (const side of [-0.166, 0.166]) {
    box(x + side, 0.219, z + 0.125, 0.031, 0.41, 0.031, dark);
    box(x + side, 0.215, z - 0.129, 0.032, 0.408, 0.032, dark);
  }
}
function desk({ box, shade }, x, z, w, d) {
  shade(x, z, w, d);
  box(x, 0.73, z, w, 0.049, d, 0xc3ac77);
  box(x, 0.756, z, w, 0.019, d, paper);
  for (const a of [-1, 1]) {
    const u = x + a * (w * 0.5 - 0.084);
    for (const s of [-1, 1])
      box(u, 0.372, z + s * (d * 0.5 - 0.066), 0.038, 0.676, 0.038, dark);
    box(u, 0.038, z, 0.039, 0.049, d - 0.093, dark);
  }
}
function computers(room) {
  for (const { x, z, turn, pitch } of dRows) {
    const row = localFrame(room, x, z, turn);
    for (let i = -3; i <= 3; i += 2) {
      desk(row, i * pitch, 0.147, pitch * 2 - 0.016, 0.56);
      for (const j of [i - 0.5, i + 0.5]) {
        station(row, j * pitch, 0);
        seat(row, j * pitch, 0.682);
      }
    }
  }
  // Return against the short wall, beyond the glass door (mirea-287).
  desk(room, 0.835, 7.14, 0.65, 1.42);
  desk(room, 1.648, 6.71, 0.97, 0.56);
  const corner = localFrame(room, 0.933, 6.917, -half);
  station(corner, 0, 0);
  seat(room, 0.834, 6.217);
  seat(room, 1.72, 6.217);
  seat(localFrame(room, 0.412, 6.98, -half), 0, 0);
  seat(localFrame(room, 1.79, 7.221, Math.PI), 0, 0);
}
function partition(room) {
  // Horizontal slats stop short of the blue mullions. The small panel in
  // the diagonal, including its transom, has no opaque blue sill.
  const height = 2.14;
  for (let i = 1; i < dGlass.length; i++) {
    const [x, z] = dGlass[i - 1],
      [X, Z] = dGlass[i];
    const span = Math.hypot(X - x, Z - z),
      angle = -Math.atan2(Z - z, X - x);
    const { box } = localFrame(room, x, z, angle);
    const count = [0, 2, 4, 1, 2][i],
      w = span / count;
    const door = i === 3,
      base = door ? 0.1 : 0.785;
    box(span / 2, height, 0, span, 0.058, 0.081, navy);
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * w;
      box(w * j, height / 2, 0, 0.048, height, 0.074, navy);
      if (!door) box(u, 0.404, 0, w, 0.761, 0.052, blue);
      box(
        u,
        (height + base) / 2,
        0,
        w - 0.048,
        height - base - 0.04,
        0.022,
        0x94b9d1,
        0,
        "glass",
      );
      for (let n = 0; n < 11; n++)
        box(
          u,
          base + 0.065 + (n * (height - base - 0.1)) / 11,
          0,
          w - 0.061,
          0.019,
          0.027,
          0x99acb9,
        );
    }
    if (door) {
      box(span / 2, 1.756, 0, span, 0.073, 0.075, navy);
      box(span / 2, 0.083, 0, span, 0.082, 0.075, navy);
      for (const x of [0.065, span - 0.065])
        box(x, 0.915, 0, 0.036, 1.663, 0.075, blue);
      box(0.092, 0.937, -0.067, 0.038, 0.187, 0.055, metal);
      box(0.15, 0.952, -0.108, 0.163, 0.034, 0.04, metal);
      for (const y of [0.26, 1.52])
        box(span - 0.043, y, -0.06, 0.034, 0.149, 0.032, metal);
    }
    if (i === 4) box(span, height / 2, 0, 0.04, height, 0.074, navy);
  }
}
function circuit(room, x, z, angle) {
  const { box, beam } = localFrame(room, x, z, angle);
  box(0, 1.055, 0, 0.81, 2.1, 0.12, navy);
  box(0, 1.055, 0.069, 0.72, 2.1, 0.026, paper);
  for (let i = 0; i < 5; i++) {
    const a = -0.255 + i * 0.086;
    beam([a, 0.27, 0.088], [a, 1.04 + i * 0.117, 0.088], 0.014, 0x617487);
    beam(
      [a, 1.04 + i * 0.117, 0.088],
      [0.307, 1.04 + i * 0.117 + 0.307 - a, 0.088],
      0.014,
      0x617487,
    );
    box(a, 0.27, 0.091, 0.039, 0.037, 0.014, navy);
  }
}
function windows(room) {
  const { box } = room;
  for (const [a, b] of [
    [0.155, 5.25],
    [6.083, 11.754],
  ]) {
    const n = 4,
      w = (b - a) / n;
    box((a + b) * 0.5, 0.384, 8.339, b - a, 0.737, 0.055, navy);
    box((a + b) * 0.5, 0.784, 8.331, b - a, 0.055, 0.167, paper);
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * w;
      box(x, 1.425, 8.399, w - 0.03, 1.243, 0.025, 0xd1e8ed, 0, "glass");
      box(x, 0.405, 8.288, w - 0.18, 0.491, 0.049, 0xdfe4db);
      for (let j = 0; j < 4; j++)
        box(x, 0.238 + j * 0.112, 8.257, w - 0.23, 0.036, 0.018, metal);
      for (let j = 0; j < 7; j++)
        box(
          x + ((j - 3) * w) / 7,
          1.425,
          8.353,
          w / 7 - 0.018,
          1.207,
          0.014,
          0xecf1f3,
          0.22,
        );
    }
    for (let j = 0; j <= n; j++)
      box(a + j * w, 1.432, 8.416, 0.053, 1.254, 0.064, paper);
    box((a + b) * 0.5, 2.063, 8.395, b - a + 0.044, 0.071, 0.109, paper);
  }
  circuit(room, 5.663, 8.292, Math.PI);
  circuit(room, 5.665, 0.127, 0);
}
function flags(room) {
  for (const [index, z] of [
    [0, 0.76],
    [1, 1.968],
  ]) {
    room.round(11.262, 0.042, z, 0.171, 0.064, dark);
    for (const sign of [-1, 1]) {
      const { box, beam } = localFrame(room, 11.262, z, -half);
      const top = sign * 0.293;
      beam([0, 0.058, 0], [top, 2.057, 0], 0.025, dark);
      box(top, 2.076, 0, 0.043, 0.097, 0.048, 0x726050);
      const cloth = index
        ? [paper, 0xdde8eb, 0xe6e9f2]
        : sign < 0
          ? [0x1987c0, 0x2596ce, 0x1273a8]
          : [0xf5f6ef, 0x1f53b4, 0xc93239];
      for (let i = 0; i < 3; i++) {
        const u = top + sign * 0.024 - i * sign * 0.015;
        box(
          u,
          1.708 - i * 0.419,
          0.051,
          0.268,
          0.422,
          0.059,
          cloth[i],
          0.14,
          "stone",
          -0.045 * sign,
        );
        box(
          u - sign * 0.065,
          1.67 - i * 0.419,
          0.081,
          0.099,
          0.411,
          0.061,
          cloth[i],
          -0.32,
          "stone",
          0.08 * sign,
        );
      }
      if (!index && sign < 0)
        box(top, 0.633, 0.06, 0.265, 0.041, 0.09, 0xd4a741);
    }
  }
}
function projection(kit, room) {
  // The smaller screen is free-standing, nearer the end of the windows.
  const { box } = room;
  box(11.636, 1.258, 2.371, 0.077, 1.22, 1.831, metal);
  box(11.583, 1.26, 2.369, 0.034, 1.145, 1.76, paper);
  box(11.563, 0.67, 2.428, 0.097, 0.036, 1.71, metal);
  for (const [x, y, z, w, h, base] of [
    [11.602, 1.366, 4.817, 2.909, 1.574, paper],
    [11.301, 1.483, 7.263, 1.422, 0.81, dark],
  ]) {
    box(x, y, z, 0.097, h, w, dark);
    box(x - 0.053, y, z, 0.023, h - 0.065, w - 0.065, base);
    const [u, v] = center([x - 0.069, z]);
    kit.sign(u, y, v, w - 0.095, h - 0.096, [""], {
      angle: turn - half,
      resolution: 192,
      paint(ctx, W, H) {
        const wash = ctx.createRadialGradient(
          W / 2,
          H / 2,
          1,
          W / 2,
          H / 2,
          W * 0.55,
        );
        wash.addColorStop(0, "#c4f6fb");
        wash.addColorStop(0.4, "#53c4f2");
        wash.addColorStop(0.83, base === paper ? "#739ad6" : "#2042aa");
        wash.addColorStop(1, base === paper ? "#c2c7d7" : "#142869");
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, W, H);
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, H * 0.174, 0, Math.PI * 2);
        ctx.fillStyle = "#204a9d";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, H * 0.065, 0, Math.PI * 2);
        ctx.fillStyle = "#c6f7ff";
        ctx.fill();
      },
    });
  }
  room.round(11.34, 0.545, 7.29, 0.041, 1.071, metal);
  box(11.34, 0.042, 7.29, 0.382, 0.071, 0.672, dark);
  flags(room);
}
function entry(kit, room) {
  const { box } = room;
  // Keep the doorway clear below the header, even in a close route view.
  for (const x of [6.628, 8.112])
    box(x, 1.011, 0.036, 0.126, 2.016, 0.205, dark);
  box(7.37, 2.02, 0.04, 1.608, 0.086, 0.2, dark);
  box(7.37, 2.168, 0.041, 0.581, 0.196, 0.131, 0x103833);
  const [x, z] = center([7.37, 0.114]);
  kit.sign(x, 2.168, z, 0.512, 0.17, ["ВЫХОД", "EXIT"], {
    angle: turn,
    color: "#77ffbd",
    resolution: 128,
  });
  for (const x of [8.948, 9.296]) {
    box(x, 1.347, 0.109, 0.349, 0.483, 0.064, metal);
    box(x, 1.346, 0.146, 0.328, 0.463, 0.024, 0xd8dedf);
  }
  box(8.44, 1.409, 0.119, 0.237, 0.341, 0.036, paper);
  box(8.44, 0.813, 0.119, 0.197, 0.193, 0.036, 0xcb3334);
  box(8.44, 0.137, 0.189, 0.29, 0.26, 0.273, 0xb34a40);
  room.round(8.44, 0.347, 0.184, 0.087, 0.328, 0xd72e24);
  room.round(8.44, 0.527, 0.184, 0.04, 0.074, dark);
  box(8.456, 0.58, 0.18, 0.157, 0.028, 0.032, 0xdb402e);
}
function mural(room) {
  const { box, beam } = localFrame(room, 0.195, 6.189, half);
  box(0, 1.082, 0, 1.698, 2.08, 0.031, 0xe5e6e9);
  box(0, 0.965, 0.025, 0.121, 1.738, 0.027, navy);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const y = 0.715 + i * 0.394 + (s === 1 ? 0.121 : 0);
      beam([0, y, 0.034], [s * 0.31, y + 0.266, 0.034], 0.018, blue);
      beam(
        [s * 0.31, y + 0.266, 0.034],
        [s * 0.61, y + 0.266, 0.034],
        0.018,
        blue,
      );
      box(s * 0.502, y + 0.266, 0.047, 0.427, 0.105, 0.022, 0x2597c9);
    }
}
export function dClassInterior(kit, floor, tile) {
  if (!active(floor)) return null;
  const room = localFrame(kit, ...frame.origin, turn);
  computers(room);
  if (!floor.stacked) {
    tile([lab313], { tint: 0xe1dfd5, repeat: 3.26, rotation: turn });
    partition(room);
    windows(room);
    projection(kit, room);
    entry(kit, room);
    mural(room);
  }
  return lab313;
}
