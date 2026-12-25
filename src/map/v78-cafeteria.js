import { seat, diningTable, displayCase } from "./dining-furniture.js";
import { localFrame, porcelain, ink } from "./interior-furniture.js";

// Both long faces of the island are surveyed, but they are not parallel to
// each other or the windows. Use a separate frame for each. +v faces guests.
export const cafeId = "v-78--floor-2--9y7";
// The two open buffets keep their opposite quarter turns. Seats and display
// cases share the floor batches and follow the very same table centres.
export function stairBuffets(kit, layouts) {
  for (const {
    counter: { a, b },
    tableCenters,
  } of layouts) {
    const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
    displayCase(
      kit,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      yaw + Math.PI,
      4.8,
      0.87,
    );
    for (const [i, [x, z]] of tableCenters.entries()) {
      const frame = localFrame(kit, x, z, yaw);
      frame.shade(0, 0, 0.81, 0.81);
      for (const side of [-1, 1])
        seat(
          frame,
          0,
          side * 0.673,
          side > 0 ? 0 : Math.PI,
          (i + side) % 3 === 0 ? porcelain : black,
        );
    }
  }
}
const serviceAngle = Math.atan2(11.623, 2.934);
const service = (kit) => localFrame(kit, 73.671, 19.3939, serviceAngle);
const graphite = 0x343b44,
  steel = 0xa2adb7,
  pearl = 0xdde1e0,
  black = 0x1d2633;

// Lower only the two straight runs either side of the original door.
// The curved ends, the footprint in plan view and all route geometry stay put.
export function isCafeCounter(wall) {
  return (
    (wall.a[0] === 75.138 &&
      wall.a[1] === 13.5824 &&
      Math.abs(wall.b[0] - 73.96) < 0.04) ||
    (wall.b[0] === 72.204 &&
      wall.b[1] === 25.2054 &&
      Math.abs(wall.a[0] - 73.77) < 0.04)
  );
}

function seating(kit) {
  // December photos: a full row by frosted glazing, then a shorter row
  // on the wide part only. Keep the path to the counter and stair landing clear.
  const length = Math.hypot(11.783, 32.029);
  const window = localFrame(kit, 83.248, 11.0044, Math.atan2(-11.783, 32.029));
  const { box } = window;
  for (let i = 0; i < 15; i++) {
    const v = ((i + 0.5) * length) / 15;
    for (const second of [false, true]) {
      if (second && (i < 2 || i > 9)) continue;
      const u = second ? -2.114 : -0.78;
      diningTable(window, u, v, {
        width: second ? 0.76 : 0.87,
        white: i + (second ? 1 : 0),
        offset: 0.7,
      });
    }
  }
  for (const z of [1.32, 25.89, 27.23]) {
    const lounge = localFrame(window, -2.14, z, Math.PI / 2);
    lounge.shade(0, 0, 1.14, 0.91);
    lounge.box(0, 0.157, 0, 0.893, 0.238, 0.657, graphite);
    lounge.box(0, 0.36, 0, 1.074, 0.312, 0.819, 0x8b9097);
    lounge.box(0, 0.639, 0.332, 1.055, 0.458, 0.221, 0x777e89);
    for (const u of [-0.468, 0.468])
      lounge.box(u, 0.523, 0, 0.151, 0.275, 0.72, 0x828995);
  }
  // Slim mullions and frosted panels against the existing exterior wall.
  const pitch = length / 24;
  for (let i = 0; i < 24; i++) {
    const v = (i + 0.5) * pitch;
    box(-0.109, 0.587, v, 0.044, 1.107, pitch - 0.035, 0x8c9fa7);
    if (i > 0) box(-0.15, 0.605, i * pitch, 0.093, 1.213, 0.069, pearl);
  }
  for (let i = 1; i < 6; i++)
    box(-0.18, 0.702, i * pitch * 4, 0.202, 1.384, 0.436, 0xcac9c4);
  box(-0.148, 1.157, length / 2, 0.078, 0.06, length - 0.08, pearl);
}

export function cafeteriaFront(kit) {
  seating(kit);
  const frame = service(kit),
    { box } = frame;
  for (const [x, w] of [
    [-4.39, 3.06],
    [-1.42, 2.61],
    [0.095, 0.405],
    [3.59, 4.62],
  ]) {
    box(x, 0.444, 0.121, w, 0.8, 0.067, steel);
    box(x, 0.924, 0.117, w + 0.018, 0.089, 0.195, pearl);
    box(x, 0.078, 0.156, w, 0.099, 0.031, graphite);
  }
  // The inside of the pastry case is visible through its open display face.
  box(-1.42, 0.55, 0.169, 2.604, 0.612, 0.022, ink);
  for (let i = 0; i < 2; i++) {
    const y = 0.28 + i * 0.292;
    box(-1.42, y, 0.196, 2.58, 0.026, 0.073, 0xcce6eb);
    for (let j = 0; j < 7; j++)
      box(
        -2.506 + j * 0.361,
        y + 0.083,
        0.191,
        0.295,
        0.118,
        0.046,
        [0xefcd95, 0xb96835, 0xfbe9c1][(i + j) % 3],
      );
  }
  for (const x of [-2.7, -1.42, -0.14])
    box(x, 0.566, 0.221, 0.04, 0.66, 0.047, black);
  for (let i = 0; i < 4; i++)
    seat(frame, -4.96 + i * 0.654, 0.835, 0, i < 2 ? porcelain : black, true);
  for (const d of [-0.083, 0, 0.083])
    box(0, 0.008, 1.53 + d, 11.67, 0.013, 0.032, 0x9b9180);

  // The information display is flush with the *back* of the service island.
  const angle = Math.atan2(-11.532, -2.997);
  const back = localFrame(kit, 71.0535, 18.7424, angle);
  back.box(0, 1.113, 0.102, 11.56, 2.2, 0.163, graphite);
  for (const side of [-1, 1]) {
    back.box(side * 4.86, 1.119, 0.188, 1.829, 2.219, 0.067, steel);
    for (let i = 0; i < 5; i++) {
      const x = side * (4.246 + 0.249 * i);
      back.box(
        x,
        0.423 + i * 0.1,
        0.233,
        0.028,
        0.816 + i * 0.21,
        0.02,
        0x65727c,
      );
      back.beam(
        [x, 0.828 + i * 0.205, 0.234],
        [x + side * 0.162, 1.038 + i * 0.205, 0.234],
        0.026,
        0x65727c,
      );
    }
  }
  back.box(0, 1.164, 0.226, 7.598, 1.944, 0.106, black);
  back.box(0, 1.167, 0.289, 7.412, 1.801, 0.034, 0x1644be, 0, "light");
  kit.sign(
    71.0535 + 0.318 * Math.sin(angle),
    1.167,
    18.7424 + 0.318 * Math.cos(angle),
    7.397,
    1.796,
    ["Экран над холлом"],
    { angle, paint: welcomeScreen },
  );
}

// Draw once at map creation. No live clock, tiny screenshots or working QR.
function welcomeScreen(ctx, w, h) {
  const field = ctx.createLinearGradient(0, 0, w, h);
  field.addColorStop(0, "#0a1a78");
  field.addColorStop(1, "#176fea");
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.scale(w / 1024, h / 250);
  ctx.strokeStyle = "#4a8dff";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.arc(180 + i * 21, 356, 370 + i * 8, Math.PI, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "#08216e";
  ctx.fillRect(36, 67, 672, 153);
  ctx.fillStyle = "#eaf4ff";
  ctx.fillRect(738, 67, 250, 153);
  ctx.fillStyle = "#fd535b";
  ctx.fillRect(738, 67, 14, 153);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 25px Arial,sans-serif";
  ctx.fillText("МИРЭА — РОССИЙСКИЙ ТЕХНОЛОГИЧЕСКИЙ УНИВЕРСИТЕТ", 512, 35, 943);
  ctx.font = "bold 49px Arial,sans-serif";
  ctx.fillText("Добро пожаловать!", 371, 145, 600);
  ctx.fillStyle = "#1150ad";
  ctx.font = "bold 43px Arial,sans-serif";
  ctx.fillText("В-78", 868, 126);
  ctx.font = "bold 21px Arial,sans-serif";
  ctx.fillText("Главный холл", 868, 176);
}

export function cafeteriaIsland(kit) {
  const frame = service(kit),
    { box } = frame;
  // The mapped access in the middle stays open, including the door reveal.
  for (const [x, w] of [
    [-2.793, 6.19],
    [3.593, 4.59],
  ]) {
    box(x, 0.428, -0.436, w, 0.846, 0.711, 0x7d8c99);
    box(x, 0.921, -0.401, w, 0.083, 0.798, pearl);
  }
  box(0, 1.057, -2.368, 11.65, 2.105, 0.258, graphite);
  box(0, 0.43, -2.056, 11.59, 0.84, 0.586, steel);
  box(0, 0.887, -2.056, 11.61, 0.064, 0.653, porcelain);
  for (const x of [-5.47, -4.787]) {
    box(x, 1.135, -0.44, 0.619, 0.351, 0.473, porcelain);
    box(x - 0.044, 1.138, -0.194, 0.484, 0.27, 0.026, black);
    box(x + 0.24, 1.187, -0.192, 0.071, 0.113, 0.024, steel);
  }
  for (let i = 0; i < 3; i++) {
    const x = -1.426 + i * 1.508;
    box(x, 1.721, -2.197, 1.476, 0.709, 0.136, black);
    for (let j = 0; j < 3; j++)
      box(
        x - 0.15,
        1.904 - j * 0.158,
        -2.119,
        0.963 - j * 0.084,
        0.045,
        0.027,
        j === 0 ? 0xe8c283 : 0xb6d5f4,
        0,
        "light",
      );
  }
  // Illuminated drinks cooler, espresso machine and till.
  box(-2.97, 1.394, -2.003, 0.941, 1.044, 0.529, pearl);
  box(-2.97, 1.412, -1.721, 0.823, 0.879, 0.051, 0x42546d);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4; i++)
      box(
        -3.25 + 0.187 * i,
        1.109 + 0.274 * row,
        -1.679,
        0.129,
        0.196,
        0.048,
        [0xdd6361, 0x86bd9b, 0x6ba4dc, 0xf6d687][(row + i) % 4],
      );
    box(
      -2.97,
      1.231 + 0.274 * row,
      -1.682,
      0.8,
      0.02,
      0.039,
      0xb1f1ff,
      0,
      "light",
    );
  }
  box(3.128, 1.211, -2.011, 1.184, 0.55, 0.484, black);
  box(3.128, 1.379, -1.763, 1.213, 0.168, 0.185, steel);
  box(2.269, 1.131, -0.359, 0.068, 0.346, 0.08, black);
  box(2.269, 1.343, -0.351, 0.53, 0.322, 0.068, graphite);
  for (const x of [-2.012, -1.324]) {
    frame.round(x, 0.981, -0.4, 0.275, 0.041, ink);
    frame.round(x, 1.047, -0.4, 0.205, 0.095, 0xe6b472);
  }
}
