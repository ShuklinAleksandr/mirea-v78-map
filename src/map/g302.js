import { planFrame } from "./equipment-plan.js";
import {
  digitalFrame,
  digitalPoint,
  digitalRoom,
  digitalObstacles,
  sectors,
} from "../data/g302.js";
import { localFrame, table } from "./interior-furniture.js";

const yaw = -Math.atan2(digitalFrame.axisU[1], digitalFrame.axisU[0]);
const half = Math.PI / 2,
  white = 0xf5f6ef,
  sky = 0xb6cff4,
  ink = 0x20324c,
  blue = 0x1b639a,
  royal = 0x2b4091,
  ice = 0x99dbfc,
  steel = 0xa8b5bd,
  black = 0x252731;
const visible = (f) =>
  f.g302 && f.polygons.some((p) => p.id === digitalRoom && p.g302);
export function digitalDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const { x, z, r, angle, display } of sectors) {
    const { line, rect } = planFrame(
      lines,
      ...digitalPoint([x, z]),
      yaw + angle,
    );
    // MIREA: the white sector beside the first blue column is bare.
    if (display) {
      line(-0.234, 0.452, 0.234, 0.452);
      rect(-0.039, 0.65, 0.306, 0.119);
    }
    rect(0, 0.866 * r + 0.075, 0.371, 0.328);
  }
  return lines;
}
export function digitalPlan(floor) {
  if (!visible(floor)) return null;
  const lines = [];
  const draw = (a, b) => lines.push(a[0], 0.14, a[1], b[0], 0.14, b[1]);
  for (const { x, z, r, angle } of sectors) {
    const corner = (a) =>
      digitalPoint([x + r * Math.sin(a), z + r * Math.cos(a)]);
    const l = corner(angle - Math.PI / 6),
      u = corner(angle + Math.PI / 6);
    draw(l, u);
    draw(l, digitalPoint([x, z]));
    if (x > 5.3) draw(u, digitalPoint([x, z]));
  }
  for (const { type, points } of digitalObstacles) {
    if (["cluster", "bay", "convectors", "glass", "mural"].includes(type))
      continue;
    for (const [i, p] of points.entries())
      draw(p, points[(i + 1) % points.length]);
  }
  return lines;
}
function pc({ box, dot }, z) {
  // Thin white monitors with blue faces on short metal supports.
  box(0, 0.801, z, 0.237, 0.019, 0.147, steel);
  box(0, 0.87, z, 0.041, 0.191, 0.043, white);
  box(0, 1.055, z, 0.468, 0.292, 0.034, white);
  box(0, 1.06, z + 0.02, 0.442, 0.259, 0.009, royal);
  box(0, 1.064, z + 0.026, 0.36, 0.176, 0.006, 0x2965aa);
  dot(0, 1.059, z + 0.032, 0.045, white, 0, 0.006);
  dot(0.007, 1.059, z + 0.037, 0.026, blue, 0, 0.008);
  box(-0.039, 0.773, z + 0.198, 0.306, 0.02, 0.119, white);
  box(0.19, 0.775, z + 0.197, 0.042, 0.026, 0.067, white);
}
function seat({ box, shade }, v) {
  shade(0, v, 0.51, 0.504);
  box(0, 0.442, v, 0.371, 0.066, 0.328, royal);
  box(0, 0.66, v + 0.15, 0.369, 0.256, 0.039, royal);
  for (const side of [-0.148, 0.148]) {
    box(side, 0.375, v + 0.145, 0.024, 0.715, 0.025, ink);
    box(side, 0.218, v - 0.135, 0.025, 0.423, 0.023, ink);
  }
}
function station(kit, base, { x, z, r, angle, white: light, display }) {
  const frame = localFrame(base, x, z, angle);
  const { box, shade } = frame;
  const [X, Z] = digitalPoint([x, z]);
  kit.hexSection(X, 0.738, Z, r, 0.042, light ? white : sky, yaw + angle);
  const front = 0.866 * r;
  shade(0, front * 0.62, r * 0.693, front * 0.97);
  for (const side of [-1, 1]) {
    const x = side * r * 0.338;
    box(x, 0.372, front - 0.118, 0.035, 0.707, 0.047, steel);
    box(x, 0.033, front - 0.167, 0.048, 0.045, 0.214, steel);
  }
  box(0, 0.661, front - 0.14, r * 0.7, 0.067, 0.041, steel);
  if (display) pc(frame, 0.452);
  seat(frame, front + 0.075);
}
function screenWall(kit, base) {
  const { box } = base;
  // Four bays between five legs, with the flat panel lifted off the floor.
  for (let i = 0; i < 5; i++) {
    const v = -2.055 - i * 1.051;
    box(0.207, 0.037, v, 0.291, 0.071, 0.223, black);
    box(0.199, 1.021, v, 0.092, 2.025, 0.073, black);
  }
  box(0.272, 1.311, -4.158, 0.106, 1.538, 4.963, black);
  for (let i = 0; i < 4; i++)
    for (let row = 0; row < 3; row++) {
      box(
        0.332,
        0.822 + row * 0.498,
        -2.324 - i * 1.223,
        0.048,
        0.484,
        1.202,
        (row + i) % 3 === 1 ? 0x17274a : 0x15233e,
      );
    }
  const [x, z] = digitalPoint([0.359, -4.16]);
  kit.sign(x, 1.35, z, 1.896, 0.337, ["РОСАТОМ"], {
    color: "#c8e3ff",
    angle: yaw + half,
    resolution: 512,
  });
  for (const v of [-2.397, -5.985]) {
    for (const y of [0.846, 1.386, 1.844]) {
      base.dot(0.366, y, v, 0.156, 0x468fdd, half, 0.012);
      base.dot(0.379, y, v, 0.102, white, half, 0.012);
      base.dot(0.39, y, v, 0.052, 0x235097, half, 0.01);
    }
  }
}
function flags(base) {
  const { box, round } = base;
  const palette = [
    [white, 0x294fb4, 0xb33b4d],
    [white, 0xeaf0f3, white],
    [0x319dd1, 0x328abb, 0x3180ad],
    [white, 0xc0e0ff, white],
  ];
  for (const [i, colors] of palette.entries()) {
    const z = -8.603 - 0.342 * i,
      x = 0.323 + (i % 2) * 0.164;
    round(x, 0.05, z, 0.148, 0.085, black);
    round(x, 1.03, z, 0.017, 1.985, ink);
    round(x, 2.006, z, 0.024, 0.075, steel);
    for (const [j, color] of colors.entries()) {
      box(
        x + 0.086,
        1.782 - j * 0.374,
        z + 0.011,
        0.18 + j * 0.03,
        0.384,
        0.055,
        color,
        0.29,
      );
      box(
        x + 0.109,
        1.756 - j * 0.373,
        z + 0.055,
        0.032,
        0.372,
        0.087,
        color,
        0.24,
      );
    }
  }
  const easel = localFrame(base, 1.201, -10.115, -0.08);
  easel.box(0, 1.32, 0, 0.811, 0.548, 0.046, white);
  easel.box(0, 1.329, 0.028, 0.779, 0.492, 0.023, royal);
  easel.dot(0, 1.332, 0.046, 0.069, white);
  for (const side of [-0.242, 0.242]) {
    easel.beam(
      [side, 0.051, 0.292],
      [side * 0.49, 1.067, -0.036],
      0.033,
      steel,
    );
    easel.beam(
      [side, 0.051, -0.292],
      [side * 0.49, 1.067, -0.036],
      0.033,
      steel,
    );
  }
}
function farEnd(base) {
  const { box } = base;
  // The frosted leaf is not a public connection. Keep a continuous
  // backing on this side of the floor. The far room has no assigned use.
  box(0.123, 1.059, -9.084, 0.055, 2.087, 3.986, 0xbdcbce);
  for (const [z, d] of [
    [-7.57, 0.839],
    [-8.766, 1.323],
    [-10.256, 1.53],
  ]) {
    box(0.161, 1.069, z, 0.043, 1.992, d, 0xb9c7ce);
    box(0.189, 0.923, z, 0.017, 0.278, d, 0xa9bac3);
  }
  for (const z of [-7.091, -8.038, -9.456, -11.013])
    box(0.189, 1.059, z, 0.064, 2.091, 0.045, steel);
  box(0.197, 1.661, -7.571, 0.056, 0.055, 0.947, steel);
  box(0.218, 0.876, -7.953, 0.039, 0.505, 0.031, steel);
  box(0.216, 1.107, -8.057, 0.042, 0.13, 0.057, black);
  box(0.241, 1.133, -8.057, 0.012, 0.021, 0.036, 0x6eddac);
  for (const z of [-8.761, -10.235])
    box(0.193, 0.952, z, 0.022, 0.172, 1.181, blue);
  base.dot(0.201, 1.571, -8.731, 0.14, blue, half, 0.021);
  flags(base);
}

function mural(ctx, w, h) {
  ctx.scale(w / 920, h / 344);
  ctx.fillStyle = "#faf9f5";
  ctx.fillRect(0, 0, 920, 344);
  ctx.save();
  ctx.translate(490, 171);
  const palette = ["#de6a35", "#e9ac30", "#2a8ab0", "#bb4945", "#5ca09c"];
  for (let i = 0; i < 15; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 140, i * 0.419, (i + 0.925) * 0.419);
    ctx.strokeStyle = palette[(i * 3) % 5];
    ctx.lineWidth = i % 4 ? 19 : 13;
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    ctx.rotate(1.2566);
    ctx.beginPath();
    ctx.ellipse(0, 0, 116, 43, 0, 0, Math.PI * 2);
    ctx.strokeStyle = palette[i];
    ctx.lineWidth = 3.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(93, 26, 10, 0, Math.PI * 2);
    ctx.fillStyle = palette[i];
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 36, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#26608e";
  ctx.font = "600 17px Arial";
  ctx.fillText("Образование", 224, 172);
  ctx.fillText("Наука", 743, 172);
}
function nearEnd(kit, base) {
  const { box } = base;
  const [x, z] = digitalPoint([2.94, -0.224]);
  const wall = localFrame(base, 0.19, -0.107, 0.026);
  wall.box(2.62, 1.055, 0, 5.206, 2.073, 0.028, white);
  kit.sign(x, 1.058, z, 5.21, 1.95, ["Наука и образование"], {
    angle: yaw + Math.PI + 0.026,
    paint: mural,
    resolution: 768,
  });
  // Both posts stand outside the retained plan opening. Reproduce
  // the dark wood and overhead closer, leave the swept path free.
  for (const v of [-1.045, -0.161]) {
    box(0.077, 1.022, v, 0.13, 2.035, 0.069, 0x563a31);
    box(0.14, 1.009, v, 0.023, 2.002, 0.066, 0x896655);
  }
  box(0.077, 1.962, -0.6, 0.131, 0.145, 0.854, 0x73473a);
  box(0.144, 1.917, -0.857, 0.062, 0.07, 0.217, steel);
  box(0.122, 1.087, -1.228, 0.077, 0.156, 0.085, ink);
  box(0.181, 0.291, -1.444, 0.221, 0.505, 0.217, 0xc33a2a);
  box(0.183, 0.571, -1.444, 0.122, 0.113, 0.113, black);
}
function bays(base) {
  const blueBand = (frame, w, ticks) => {
    const { box } = frame;
    box(w * 0.5, 0.575, 0, w, 1.12, 0.071, blue);
    box(w * 0.5, 1.606, 0, w, 0.91, 0.061, 0xd3e7ed);
    box(w * 0.5, 1.138, 0.061, w, 0.043, 0.039, ice, 0, "light");
    for (const [x, X] of ticks) {
      const l = X - x;
      const n = Math.max(1, Math.round(l / 1.53));
      for (let j = 0; j < n; j++) {
        const k = x + ((j + 0.5) * l) / n;
        box(k, 1.623, 0.039, l / n - 0.022, 0.812, 0.03, white);
        frame.dot(k, 1.687, 0.073, 0.102, 0x4377a3, 0, 0.011);
        frame.dot(k, 1.687, 0.084, 0.049, white, 0, 0.014);
        box(k, 1.464, 0.071, 0.549, 0.032, 0.016, blue);
        box(k, 0.874, 0.061, 0.621, 0.031, 0.011, 0x79bcdc);
        box(k, 0.798, 0.061, 0.417, 0.027, 0.014, 0x68a6cf);
        box(k, 0.333, 0.113, 0.806, 0.426, 0.108, 0xd4dce1);
        for (let q = -4; q <= 4; q++)
          box(k + q * 0.079, 0.335, 0.172, 0.051, 0.412, 0.018, white);
      }
    }
  };
  const right = localFrame(base, 5.598, -10.984, -half);
  blueBand(right, 10.743, [
    [0.28, 3.737],
    [4.32, 7.803],
    [8.49, 10.67],
  ]);
  const back = localFrame(base, 0.129, -10.999, 0.005);
  blueBand(back, 5.509, [
    [0, 0.96],
    [1.51, 4.745],
  ]);
  for (const [u, z] of [
    [5.47, -2.796],
    [5.47, -6.951],
  ]) {
    base.box(u, 1.017, z, 0.386, 2.016, 0.428, blue);
    base.box(u - 0.169, 1.879, z, 0.681, 0.391, 0.438, blue);
    base.box(u - 0.211, 1.673, z, 0.287, 0.182, 0.388, blue, 0, "stone", 0.566);
  }
  for (const u of [1.32, 5.124])
    base.box(u, 1.017, -10.871, 0.425, 2.01, 0.324, blue);
}
export function digitalInterior(kit, floor, tile) {
  if (!visible(floor)) return [];
  const base = localFrame(kit, ...digitalFrame.origin, yaw);
  for (const s of sectors) station(kit, base, s);
  const tutor = localFrame(base, 4.73, -0.982, 0.268);
  table(tutor, 0, 0, 1.093, 0.486, white);
  seat(localFrame(tutor, 0, 0, Math.PI), 0.328);
  tutor.box(0.21, 0.804, 0.025, 0.253, 0.061, 0.14, ink);
  const corner = localFrame(base, 4.853, -10.293, -0.431);
  table(corner, 0, 0, 1.054, 0.592, sky);
  pc(corner, -0.06);
  seat(corner, 0.36);
  if (!floor.stacked) {
    tile([digitalRoom], { repeat: 3.72, tint: 0xd9dfe1, rotation: yaw });
    screenWall(kit, base);
    bays(base);
    farEnd(base);
    nearEnd(kit, base);
  }
  return [digitalRoom];
}
