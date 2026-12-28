import {
  localFrame,
  table,
  porcelain,
  iron,
  ink,
} from "./interior-furniture.js";
import { planFrame } from "./equipment-plan.js";
import { iitHallMatches } from "./iit-stair.js";
import { matchesIitPoint as at, iitProfile } from "../data/iit-stair.js";

const iitRooms = [
  {
    id: "v-78--floor-4--dfg",
    label: "А-422",
    tShape: true,
    corner: [37.273, -6.0506],
    door: ["v-78-floor4-door-19", [36.3817, -9.2893], [36.594, -8.518]],
    window: [
      [42.477, -11.5716],
      [42.637, -7.2166],
    ],
    rear: [
      [36.085, -10.3676],
      [42.477, -11.5716],
    ],
    front: [
      [42.685, -5.8996],
      [37.589, -4.9056],
    ],
    centre: [39.81, -8.19],
    angle: 0.186,
  },
  {
    id: "v-78--floor-4--dgz",
    label: "А-423",
    door: ["v-78-floor4-door-28", [59.4458, -9.1911], [59.6215, -9.9716]],
    window: [
      [52.471, -6.9576],
      [52.809, -12.4496],
    ],
    rear: [
      [52.809, -12.4496],
      [59.879, -11.1156],
    ],
    front: [
      [58.521, -5.0826],
      [52.417, -6.0786],
    ],
    centre: [55.96, -8.44],
    angle: -0.185,
  },
];
const silver = 0xd4dbdd,
  blue = 0x185b99,
  sky = 0xb9e8ef;

// A glazed partition remains a *wall*. Lower only its 3D opaque skirt
// between the exact two wall ends. Picking, 2D and the door list stay intact.
export function isIitWindow(w) {
  return iitRooms.some(
    ({ window: [a, b] }) =>
      (at(w.a, a) && at(w.b, b)) || (at(w.b, a) && at(w.a, b)),
  );
}
function wallPose([[x, z], [X, Z]]) {
  return {
    x: (x + X) / 2,
    z: (z + Z) / 2,
    a: -Math.atan2(Z - z, X - x),
    span: Math.hypot(X - x, Z - z),
  };
}
function wallFrame(kit, points) {
  const { x, z, a, span } = wallPose(points);
  return { ...localFrame(kit, x, z, a), span };
}

function matchesRoom(ref, p, floor) {
  const [id, a, b] = ref.door;
  return (
    floor.id === "v-78-floor4" &&
    p?.id === ref.id &&
    p.label === ref.label &&
    !p.holes?.length &&
    p.points?.length === (ref.tShape ? 6 : 5) &&
    [
      ...ref.window,
      ...ref.rear,
      ...ref.front,
      ...(ref.corner ? [ref.corner] : []),
    ].every((c) => p.points.some((v) => at(v, c))) &&
    // indoorOpenings widens the displayed jambs symmetrically in 3D.
    (floor.sourceDoors ?? floor.doors)?.some(
      (d) =>
        d.id === id &&
        ((at(d.a, a) && at(d.b, b)) || (at(d.a, b) && at(d.b, a))),
    )
  );
}

function offset({ x, z, a }, u, v, turn = 0) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return { x: x + u * c + v * s, z: z - u * s + v * c, a: a + turn };
}

// mirea-271…276. Count the visible screens, not the room capacity.
// Window and entrance swap sides. The front edge of the T exists only
// in А-422. Furniture dimensions are scaled to the source plan.
function layout(ref) {
  const desks = [],
    t = ref.tShape,
    side = t ? 1 : -1;
  const room = { x: ref.centre[0], z: ref.centre[1], a: ref.angle };
  const pose = (u, v, turn = 0) => offset(room, u * side, v, turn * side);
  const seat = (p) => desks.push({ ...p, kind: "seat", w: 0.326, d: 0.305 });
  const desk = (p, w, d, kind = "pc", seated = true) => {
    desks.push({ ...p, w, d, kind });
    if (seated) seat(offset(p, 0, d / 2 + 0.13));
  };
  function row(points, count, start, end) {
    const wall = wallPose(points);
    const step = (wall.span - start - end) / count;
    for (let i = 0; i < count; i++)
      desk(
        offset(wall, start + (i + 0.5) * step - wall.span / 2, 0.354),
        step - 0.02,
        0.457,
      );
  }
  row(ref.rear, t ? 6 : 7, t ? 0.9 : 0.94, t ? 0.94 : 0.9);
  row(ref.window, 5, t ? 0.98 : 0.34, t ? 0.115 : 0.98);
  const entrance = t
    ? [ref.front[1], ref.rear[0]]
    : [ref.rear[1], ref.front[0]];
  row(entrance, 3, t ? 1.53 : 2.45, t ? 2.3 : 1.58);

  const v0 = t ? -0.035 : -0.14;
  for (let i = 0; i < 4; i++) {
    const v = v0 + (i - 1.5) * 0.61;
    desk(
      pose(t ? 0.767 : 0.224, v, Math.PI / 2),
      0.6,
      0.43,
      !t && i === 3 ? "bare" : "pc",
    );
    desk(pose(t ? 0.324 : -0.224, v, -Math.PI / 2), 0.6, 0.43, "bare", !t);
  }
  if (t) {
    for (const [v, turn] of [
      [-0.306, Math.PI],
      [0.306, 0],
    ]) {
      desk(pose(-0.561, v + v0, turn), 1.31, 0.6, "bare", false);
      for (const u of [-0.88, -0.24]) seat(pose(u, v0 + v * 2.4, turn));
      seat(pose(-1.35, v + v0, -Math.PI / 2));
    }
  } else {
    for (const s of [-1, 1])
      for (const u of [-0.223, 0.223])
        seat(pose(u, v0 + s * 1.358, s === 1 ? 0 : Math.PI));
  }

  desk(pose(-2.076, 1.74, Math.PI), 0.876, 0.46);
  desk(pose(-1.22, 1.84), 0.802, 0.48, "teacher");
  if (t) desk(pose(1.997, 2.256, -Math.PI / 2), 0.592, 0.356, "shelf", false);
  else desk(pose(2.07, 2.274, Math.PI), 0.405, 0.346, "lectern", false);
  return desks;
}

function plan(floor, fine) {
  const lines = [];
  if (floor.id !== "v-78-floor4") return lines;
  for (const ref of iitRooms) {
    const p = floor.polygons.find((p) => p.id === ref.id);
    if (!matchesRoom(ref, p, floor)) continue;
    for (const { x, z, a, w, d, kind } of layout(ref)) {
      const { rect, line, monitor } = planFrame(lines, x, z, a);
      if (!fine) {
        if (kind !== "seat") rect(0, 0, w, d);
      } else if (kind === "seat") {
        line(-0.154, 0.038, -0.128, 0.141);
        line(-0.128, 0.141, 0.128, 0.141);
        line(0.128, 0.141, 0.154, 0.038);
      } else if (kind === "shelf" || kind === "lectern") {
        line(-0.16, -0.046, 0.16, -0.046);
      } else if (kind !== "bare")
        monitor(0, -0.092, 0.433, 0.186, 0.262, 0.082);
    }
  }
  return lines;
}

export function iitPlan(floor) {
  const lines = plan(floor, false);
  return lines.length ? lines : null;
}
export function iitDetail(floor) {
  return plan(floor, true);
}

function workPlace(kit, { x, z, a, w, d, kind }) {
  const local = localFrame(kit, x, z, a);
  const { box, shade } = local;
  if (kind === "seat") {
    shade(0, 0, w, d);
    box(0, 0.445, 0, w, 0.067, d, 0x243b85);
    box(0, 0.691, 0.131, 0.31, 0.319, 0.041, ink);
    box(0, 0.69, 0.106, 0.294, 0.287, 0.023, 0x243b85);
    for (const u of [-0.111, 0.111])
      box(u, 0.218, 0, 0.032, 0.426, 0.241, iron);
    return;
  }
  if (kind === "lectern") {
    shade(0, 0, w, d);
    box(0, 0.04, 0, w, 0.052, d, silver);
    box(0, 0.514, 0, 0.252, 0.943, 0.134, silver);
    box(0, 0.999, 0, d, 0.044, w, sky, Math.PI / 2, "stone", 0.185);
    return;
  }
  if (kind === "shelf") {
    box(0, 0.733, 0, w, 0.069, d, silver);
    box(0, 0.55, -0.109, w, 0.336, 0.065, silver);
    box(0, 0.886, -0.049, 0.048, 0.19, 0.047, iron);
    box(0, 1.003, -0.046, 0.32, 0.209, 0.038, ink);
    return;
  }
  table(local, 0, 0, w, d, porcelain);
  if (kind === "bare") return;
  if (kind === "teacher") box(0, 0.459, -0.201, w - 0.06, 0.423, 0.027, silver);
  box(0, 0.776, -0.085, 0.18, 0.019, 0.119, iron);
  box(0, 0.861, -0.096, 0.044, 0.176, 0.048, iron);
  box(0, 1.004, -0.092, 0.433, 0.247, 0.038, ink);
  box(0, 1.004, -0.071, 0.409, 0.224, 0.009, 0x1c4d91);
  box(0, 0.782, 0.094, 0.262, 0.025, 0.082, ink);
  box(0.188, 0.786, 0.092, 0.049, 0.035, 0.069, ink);
}

export function furnishIitRoom(kit, p, floor) {
  if (floor.id !== "v-78-floor4") return false;
  const ref = iitRooms.find((r) => matchesRoom(r, p, floor));
  if (!ref) return false;
  const rear = wallFrame(kit, ref.rear),
    front = wallFrame(kit, ref.front),
    side = ref.tShape ? 1 : -1;
  rear.box(0, 0.789, 0.092, rear.span - 0.38, 1.566, 0.029, blue);
  const badge = offset(
    wallPose(ref.rear),
    side * (rear.span / 2 - 1.03),
    0.118,
  );
  kit.sign?.(badge.x, 1.34, badge.z, 0.636, 0.388, ["VK", "место", "встречи"], {
    angle: badge.a,
    color: "#ffffff",
    resolution: 256,
  });
  rear.box(0, 1.418, 0.148, 0.154, 0.237, 0.105, porcelain);
  rear.box(0, 0.616, 0.115, rear.span - 0.4, 0.055, 0.018, silver);
  for (const x of [0.92, 1.18])
    for (let i = 0; i < 5; i++)
      rear.box(
        side * (x - rear.span / 2),
        0.388 + i * 0.252,
        0.113,
        0.026,
        0.191,
        0.012,
        porcelain,
        0,
        "stone",
        side * 0.41,
      );
  front.box(0, 0.989, 0.135, 2.52, 0.864, 0.056, iron);
  front.box(0, 0.989, 0.172, 2.46, 0.805, 0.025, sky);
  front.box(0, 1.565, 0.31, 0.088, 0.054, 0.391, silver);
  front.box(0, 1.546, 0.585, 0.393, 0.107, 0.282, porcelain);
  front.box(0.09, 1.538, 0.732, 0.092, 0.063, 0.014, ink);
  if (!ref.tShape)
    for (let i = 0; i < 10; i++)
      front.box(-2.41 + i * 0.098, 0.313, 0.159, 0.085, 0.465, 0.124, silver);
  const blinds = wallFrame(
    kit,
    ref.tShape ? [ref.front[1], ref.rear[0]] : [ref.rear[1], ref.front[0]],
  );
  for (let i = 0; i < 11; i++)
    blinds.box(
      side * (0.183 + i * 0.093 - blinds.span / 2),
      0.789,
      0.104,
      0.099,
      1.566,
      0.031,
      blue,
      0.24,
    );
  for (const item of layout(ref)) workPlace(kit, item);
  return true;
}

function innerWindows(kit, floor, areas) {
  for (const ref of iitRooms) {
    if (
      !areas.has(ref.id) ||
      !floor.walls?.some(
        (w) =>
          (at(w.a, ref.window[0]) && at(w.b, ref.window[1])) ||
          (at(w.a, ref.window[1]) && at(w.b, ref.window[0])),
      )
    )
      continue;
    const { box, span } = wallFrame(kit, ref.window);
    const width = span - 0.53;
    box(0, 1.21, 0, width, 1.04, 0.035, 0xafe0ed, 0, "glass");
    for (const height of [0.73, 1.72])
      box(0, height, 0, span, 0.06, 0.097, silver);
    for (const x of [-1, 0, 1])
      box((x * width) / 2, 1.21, 0, 0.057, 1, 0.079, silver);
    for (const x of [-1, 1])
      box((x * (span - 0.27)) / 2, 1.21, 0, 0.27, 1, 0.147, 0xd5d8d6);
    for (let i = 1; i < 10; i++)
      box(
        width * (i / 10 - 0.5),
        1.31,
        -0.025,
        0.036,
        0.36,
        0.009,
        0xe7f5f8,
        0,
        "glass",
        -0.46,
      );
  }
}

// A small, schematic wayfinding motif, painted locally once per floor.
function instituteSign(ctx, w, h) {
  ctx.save();
  ctx.scale(w / 440, h / 170);
  ctx.fillStyle = "#18273f";
  ctx.fillRect(7, 7, 426, 156);
  ctx.translate(220, 70);
  ctx.fillStyle = "#efa847";
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "#b46626";
  for (const direction of [1, -1]) {
    ctx.save();
    ctx.scale(direction, 1);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? "#f6b44c" : "#e29531";
      ctx.beginPath();
      ctx.moveTo(10, 16 - i * 6);
      ctx.quadraticCurveTo(39, 14 - i * 5, 43 + i * 5, 24 - i * 13);
      ctx.quadraticCurveTo(42, 34 - i * 6, 12, 22 - i * 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#eb9c39";
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.lineTo(4, -29);
    ctx.quadraticCurveTo(7, -41, 16, -38);
    ctx.lineTo(22, -36);
    ctx.lineTo(20, -32);
    ctx.lineTo(14, -31);
    ctx.quadraticCurveTo(11, -20, 24, -14);
    ctx.lineTo(23, -7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#19314e";
    ctx.beginPath();
    ctx.arc(13, -35, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#e8a044";
    ctx.moveTo(3, -46);
    ctx.lineTo(3, -52);
    ctx.lineTo(9, -49);
    ctx.lineTo(14, -55);
    ctx.lineTo(17, -47);
    ctx.lineTo(22, -48);
    ctx.lineTo(19, -41);
    ctx.fill();
    ctx.save();
    ctx.translate(0, 29);
    ctx.rotate(0.31);
    ctx.fillStyle = "#a6bfe6";
    ctx.fillRect(-33, -2, 66, 4);
    ctx.restore();
    ctx.restore();
  }
  for (const [color, r] of [
    ["#f3c26e", 24],
    ["#2e6cb5", 21],
    ["#ffffff", 15],
    ["#397dc8", 13],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 5, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#f1f8ff";
  ctx.font = "bold 17px Arial,sans-serif";
  ctx.fillText("ИИТ", 0, 5);
  ctx.font = "15px Arial,sans-serif";
  ctx.fillText("Институт информационных технологий", 0, 77);
  ctx.restore();
}

export function iitInterior(kit, areas, floor, tile) {
  const upper = floor.id === "v-78-floor4";
  if (!upper && floor.id !== "v-78-floor3") return;
  if (upper)
    tile(
      iitRooms.map((r) => r.id),
      { tint: 0xd9b48c, dark: 0x9b785e, parquet: true, repeat: 1.55 },
    );
  if (!iitHallMatches(floor, upper)) return;
  if (upper) innerWindows(kit, floor, areas);
  // Only the A3 copy needs the extended header and the posts under A4.
  const rise = floor.floorRise || 3.6;
  const { box, sign } = kit;
  if (!upper) {
    const high = rise * 0.79;
    box(47.535, (high + rise) / 2, -10.9, 2.38, rise - high, 0.235, 0xdedcda);
    for (const x of [46.405, 48.665])
      box(x, high * 0.5, -10.9, 0.13, high, 0.23, 0xe4e1df);
    box(47.54, high + 0.19, -10.769, 0.46, 0.165, 0.029, 0x217456);
    sign?.(47.54, high + 0.19, -10.748, 0.43, 0.115, ["ВЫХОД"], {
      color: "#edfff7",
      resolution: 128,
    });
    // Narrow bands on the stone cheek walls follow both parallel flights.
    for (const x of [46.285, 51.181]) {
      box(x, rise * 0.326, -9, 0.103, rise * 0.652, 3.575, 0xb6aaa0);
      for (const dy of [0.575, 0.625])
        box(x, rise * dy, -9, 0.118, 0.043, 3.585, porcelain);
    }
    // Joint lines on the luminous glass floor, not more treads.
    const level = rise * iitProfile.fraction + 0.006;
    for (let i = 1; i < 5; i++)
      box(46.35 + i * 0.954, level, -7.8, 0.008, 0.009, 1.15, 0x79a9a7);
    box(48.735, level, -7.8, 4.76, 0.008, 0.008, 0x79a9a7);
  }
  if (upper && floor.stacked) return;
  const top = upper ? 0 : rise;
  if (!upper) {
    // Cutaway presentation keeps the upper exit open to the corridor.
    for (const x of [46.37, 48.72, 51.1])
      box(x, top + 0.61, -11.393, 0.06, 1.225, 0.057, silver);
    box(47.535, top + 0.608, -11.394, 2.28, 1.2, 0.03, 0x8bc4e5, 0, "glass");
    box(48.732, top + 1.23, -11.393, 4.79, 0.055, 0.064, silver);
  }
  // The screen is suspended OVER the opening towards both side doors.
  // The back wall is not a route from the mid-landing to the next room.
  // In a cutaway the viewer can move behind it. Use a single front face
  // so its reverse never hides the stair or the two door approaches.
  const bottom = upper ? 0 : rise * iitProfile.fraction;
  for (const x of [46.35, 51.1])
    box(
      x,
      (bottom + top + 1.65) / 2,
      -7.28,
      0.074,
      top + 1.65 - bottom,
      0.102,
      silver,
    );
  sign?.(48.72, top + 0.835, -7.305, 4.8, 1.69, ["ИИТ"], {
    angle: Math.PI,
    background: "#dce1e6",
    paint: instituteSign,
    resolution: 512,
  });
}
