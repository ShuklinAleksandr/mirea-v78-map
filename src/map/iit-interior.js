import {
  localFrame,
  table,
  chair,
  porcelain,
  iron,
  ink,
} from "./interior-furniture.js";
import { iitHallMatches } from "./iit-stair.js";
import { matchesIitPoint as at, iitProfile } from "../data/iit-stair.js";

const iitRooms = [
  {
    id: "v-78--floor-4--dfg",
    label: "А-422",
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
function wallFrame(kit, [[x, z], [X, Z]]) {
  return {
    ...localFrame(kit, (x + X) / 2, (z + Z) / 2, -Math.atan2(Z - z, X - x)),
    span: Math.hypot(X - x, Z - z),
  };
}

// Keep the opening on the wall opposite the interior window clear. The
// arrangement is recognizable in 271–276. Seat counts are illustrative.
function workRow(wall, count, margin) {
  const spacing = (wall.span - 2 * margin) / count;
  const half = (count - 1) * 0.5;
  for (let i = 0; i < count; i++) {
    const x = (i - half) * spacing;
    table(wall, x, 0.48, spacing - 0.022, 0.625, porcelain);
    chair(wall, x, 0.97, 0, 0x243b85);
    wall.box(x, 0.875, 0.326, 0.065, 0.253, 0.057, iron);
    wall.box(x, 1.055, 0.33, 0.544, 0.313, 0.048, ink);
    wall.box(x, 1.055, 0.359, 0.518, 0.283, 0.012, 0x1c4d91);
    wall.box(x - 0.04, 0.782, 0.635, 0.37, 0.025, 0.13, ink);
    wall.box(x + 0.209, 0.786, 0.64, 0.06, 0.035, 0.09, ink);
  }
}

export function furnishIitRoom(kit, p, floor) {
  if (floor.id !== "v-78-floor4") return false;
  const ref = iitRooms.find((r) => r.id === p.id && r.label === p.label);
  if (
    !ref ||
    ![...ref.window, ...ref.rear, ...ref.front].every((c) =>
      p.points.some((v) => at(v, c)),
    )
  )
    return false;
  const window = wallFrame(kit, ref.window),
    rear = wallFrame(kit, ref.rear),
    front = wallFrame(kit, ref.front);
  rear.box(0, 0.622, 0.092, rear.span - 0.38, 1.24, 0.029, blue);
  front.box(0, 0.92, 0.135, 2.52, 0.864, 0.056, iron);
  front.box(0, 0.92, 0.172, 2.46, 0.805, 0.025, sky);
  workRow(rear, ref.label === "А-422" ? 4 : 5, 1.34);
  workRow(window, 4, 0.46);
  const room = localFrame(kit, ...ref.centre, ref.angle);
  const side = ref.label === "А-422" ? 1 : -1;
  table(room, -side * 0.08, 0.25, 1.85, 0.64, porcelain);
  table(room, side * 1.17, 0.25, 0.61, 1.73, porcelain);
  for (const u of [-0.61, 0.3]) chair(room, u * side, 0.794, 0, 0x234789);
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
