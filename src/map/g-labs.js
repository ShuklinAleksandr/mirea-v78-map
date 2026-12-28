import { robotRoom, diagnosticRoom } from "../data/g-labs.js";
import { fixtureFrame, labFixturesPlan, cupboard } from "./lab-furniture.js";
import { planFixture } from "./equipment-plan.js";
import { table, iron, ink, porcelain } from "./interior-furniture.js";

const alloy = 0xb3bdc2,
  blue = 0x5086b0,
  orange = 0xcf6c20,
  green = 0x6a9c39;
function visible(f) {
  const room = f.robotG210
    ? robotRoom
    : f.diagnosticG424
      ? diagnosticRoom
      : null;
  return room &&
    f.polygons.some((p) => p.id === room.id && p[room.fixtures[0].source])
    ? room
    : null;
}
export function gLabPlan(floor) {
  const room = visible(floor);
  return room ? labFixturesPlan(room.fixtures) : null;
}
// Representative groups of mobile equipment on the test bed. A cart
// moves with use and is never a separate landmark or route destination.
function carts(draw) {
  for (const z of [-0.808, -0.338, 0.175, 0.734]) draw(2.665, z);
  for (const z of [-0.653, -0.1, 0.453]) draw(2.24, z);
  for (const z of [-0.707, -0.16, 0.386, 0.847]) draw(-2.717, z);
}
function posts(w, d, draw) {
  for (const i of [-3, -1, 1, 3])
    for (const s of [-1, 1])
      draw(((w / 2 - 0.078) * i) / 3, s * (d / 2 - 0.067));
}
export function gLabDetail(floor) {
  const room = visible(floor),
    lines = [];
  if (!room) return lines;
  for (const p of room.fixtures) {
    const { w, d, monitor, rect, line, circle } = planFixture(
      lines,
      room,
      p,
      p.index,
    );
    switch (p.type) {
      case "platform":
        rect(0, 0, w - 0.282, d - 0.263);
        for (const x of [-1.912, 1.912])
          line(x, -d / 2 + 0.134, x, d / 2 - 0.134);
        posts(w, d, (x, z) => rect(x, z, 0.087, 0.087));
        carts((x, z) => {
          rect(x, z, 0.193, 0.162);
          line(x - 0.043, z, x + 0.043, z);
        });
        break;
      case "control-desk":
        rect(0, -0.17, w - 0.047, 0.648);
        monitor(0, -0.314, 0.451, 0.252, 0.32, 0.107);
        rect(0, 0.307, 0.362, 0.336);
        break;
      case "control":
        for (let i = 1; i < 6; i++)
          line((i / 6 - 0.5) * w, -0.214, (i / 6 - 0.5) * w, 0.214);
        break;
      case "pier":
        line(-0.203, -0.187, 0.203, 0.187);
        line(-0.203, 0.187, 0.203, -0.187);
        break;
      case "whiteboard":
      case "screen":
        line(-w / 2 + 0.026, 0, w / 2 - 0.026, 0);
        break;
      case "display":
      case "mobile":
        line(-w / 2 + 0.029, 0, w / 2 - 0.029, 0);
        for (const x of [-0.431, 0.431]) line(x, -d * 0.396, x, d * 0.396);
        break;
      case "cupboard":
        line(0, -d * 0.437, 0, d * 0.437);
        break;
      case "coat":
        line(-0.383, 0, 0.383, 0);
        for (const x of [-0.252, -0.081, 0.144])
          line(x - 0.032, -0.137, x + 0.032, 0.137);
        break;
      case "teacher":
        rect(0, -0.162, w - 0.043, 0.712);
        monitor(0.451, -0.283, 0.429, 0.227, 0.303, 0.12);
        rect(0.451, 0.334, 0.363, 0.357);
        break;
      case "blue-seat":
      case "orange-seat":
        rect(0, -0.196, w - 0.023, d - 0.438);
        rect(0, -d / 2 + 0.144, w - 0.031, 0.207);
        monitor(0, -d / 2 + 0.392, 0.41, 0.258, 0.334, 0.113);
        rect(0, d / 2 - 0.225, 0.372, 0.348);
        break;
    }
  }
  return lines;
}

function robotField({ w, d, box }) {
  box(0, 0.382, 0, w - 0.096, 0.749, d - 0.104, 0xdedbcf);
  box(0, 0.776, 0, w - 0.031, 0.055, d - 0.036, 0x353943);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.078),
      z = side * (d / 2 - 0.067);
    box(0, 0.823, z, w - 0.051, 0.054, 0.064, alloy);
    box(x, 0.823, 0, 0.065, 0.054, d - 0.072, alloy);
    box(0, 0.807, side * (d / 2 - 0.134), w - 0.252, 0.006, 0.029, porcelain);
    for (const pos of [x - side * 0.063, side * 1.912])
      box(pos, 0.807, 0, 0.034, 0.006, d - 0.263, porcelain);
    box(0, 2.29, z, w - 0.073, 0.058, 0.043, alloy);
    for (let i = 1; i < 6; i++)
      box((i / 6 - 0.5) * w, 0.402, z, 0.018, 0.674, 0.017, alloy);
  }
  posts(w, d, (x, z) => {
    box(x, 1.553, z, 0.046, 1.466, 0.046, alloy);
    if (z > 0) box(x, 2.291, 0, 0.049, 0.044, d - 0.153, alloy);
  });
  carts((x, z) => {
    box(x, 0.889, z, 0.195, 0.129, 0.15, green);
    box(x, 0.966, z, 0.156, 0.022, 0.129, ink);
    for (const s of [-1, 1])
      box(x, 0.856, z + s * 0.087, 0.157, 0.087, 0.033, ink);
    box(x + 0.065, 1.072, z + 0.031, 0.014, 0.209, 0.014, iron);
  });
}
function station({ box }, x, z, v, color = ink) {
  box(x, 0.894, z, 0.057, 0.253, 0.057, iron);
  box(x, 1.065, z, 0.437, 0.252, 0.047, ink);
  box(x, 1.068, z + 0.025, 0.403, 0.223, 0.009, 0x4b617b);
  box(x, 0.784, z + 0.245, 0.316, 0.025, 0.113, ink);
  box(x + 0.244, 0.784, z + 0.241, 0.059, 0.03, 0.085, ink);
  box(x, 0.449, v, 0.382, 0.069, 0.349, color);
  box(x, 0.68, v + 0.149, 0.36, 0.361, 0.057, color);
  for (const side of [-0.159, 0.159]) {
    box(x + side, 0.231, v, 0.024, 0.422, 0.316, alloy);
    box(x + side, 0.67, v + 0.152, 0.023, 0.388, 0.031, alloy);
  }
}
function diagnosticBench(frame, color) {
  const { w, d, box } = frame;
  const back = 0.144 - d / 2;
  table(frame, 0, -0.196, w - 0.023, d - 0.438, porcelain);
  box(0, 1.145, back - 0.08, w - 0.046, 0.721, 0.021, alloy);
  box(0, 1.521, back, w - 0.018, 0.043, 0.249, porcelain);
  box(0, 1.483, back + 0.069, w - 0.097, 0.025, 0.09, 0xfff9d7);
  for (const side of [-1, 1])
    box(
      side * (w * 0.5 - 0.041),
      1.221,
      back - 0.083,
      0.034,
      0.907,
      0.034,
      alloy,
    );
  station(frame, 0, back + 0.248, d / 2 - 0.225, color);
  box(0.376, 0.953, back + 0.256, 0.163, 0.361, 0.349, iron);
  box(0.376, 1.041, back + 0.434, 0.105, 0.017, 0.007, ink);
  box(0, 1.651, back + 0.02, 0.357, 0.209, 0.207, porcelain);
  box(-0.055, 1.647, back + 0.129, 0.181, 0.128, 0.018, iron);
  for (const u of [0.079, 0.121])
    box(u, 1.646, back + 0.134, 0.027, 0.077, 0.023, ink);
}

function furnish(frame, type) {
  const { w, d, box } = frame;
  switch (type) {
    case "platform":
      robotField(frame);
      break;
    case "control-desk":
      table(frame, 0, -0.17, w - 0.047, 0.648, porcelain);
      station(frame, 0, -0.314, 0.307);
      box(-0.353, 0.934, -0.23, 0.158, 0.332, 0.334, ink);
      break;
    case "control":
      cupboard(frame, 0.809, 6, 0xe5dcc3, true);
      box(0, 0.843, 0, w - 0.017, 0.043, d - 0.013, porcelain);
      for (let i = 0; i < 9; i++)
        box(
          -1.388 + i * 0.329,
          0.908,
          0,
          0.243,
          0.088,
          0.192,
          i < 5 ? iron : ink,
        );
      break;
    case "pier":
      box(0, 1.386, 0, w - 0.024, 2.77, d - 0.028, porcelain);
      break;
    case "mobile":
    case "display": {
      const tv = type === "display";
      for (const x of [-0.431, 0.431]) {
        box(x, 0.649, 0, 0.036, 1.271, 0.048, tv ? iron : alloy);
        box(x, 0.095, 0, 0.044, 0.051, d - 0.049, tv ? iron : alloy);
        for (const s of [-1, 1])
          box(x, 0.045, s * (d / 2 - 0.078), 0.05, 0.069, 0.061, ink);
      }
      box(0, 1.384, 0, w - 0.031, 0.808, 0.059, tv ? ink : alloy);
      box(0, 1.382, 0.033, w - 0.081, 0.751, 0.014, tv ? 0x6282ae : porcelain);
      if (tv) {
        box(0, 0.472, 0, w - 0.46, 0.041, d - 0.123, iron);
        box(0, 1.381, 0.045, w - 0.139, 0.023, 0.009, alloy);
        box(0, 1.381, 0.045, 0.02, 0.699, 0.009, alloy);
      }
      break;
    }
    case "whiteboard":
    case "screen":
      box(
        0,
        1.606,
        0,
        w - 0.016,
        1.137,
        0.034,
        type === "screen" ? ink : alloy,
      );
      box(
        0,
        1.609,
        0.026,
        w - 0.063,
        1.082,
        0.031,
        type === "screen" ? porcelain : 0xc9dfe1,
      );
      box(0, 1.038, 0.033, w - 0.038, 0.02, 0.058, alloy);
      break;
    case "cupboard":
      cupboard(frame, 1.861, 2, alloy, true);
      break;
    case "coat":
      for (const x of [-0.384, 0.384]) {
        box(x, 0.858, 0, 0.031, 1.713, 0.033, alloy);
        box(x, 0.068, 0, 0.039, 0.037, 0.393, alloy);
      }
      box(0, 1.714, 0, 0.854, 0.036, 0.031, alloy);
      for (const x of [-0.252, -0.081, 0.144])
        box(x, 1.579, 0, 0.021, 0.247, 0.245, iron);
      break;
    case "blue-seat":
    case "orange-seat":
      diagnosticBench(frame, type === "orange-seat" ? orange : blue);
      break;
    case "teacher":
      table(frame, 0, -0.162, w - 0.043, 0.712, porcelain);
      station(frame, 0.451, -0.283, 0.334);
      break;
  }
}

export function gLabInterior(kit, floor, tile) {
  const room = visible(floor);
  if (!room) return [];
  for (const p of room.fixtures)
    furnish(fixtureFrame(kit, p, room.point, room.angle, p.index), p.type);
  if (!floor.stacked)
    tile([room.id], {
      repeat: 1.858,
      rotation: room.angle,
      terrazzo: room === diagnosticRoom,
      tint: room === diagnosticRoom ? 0xa2a5a9 : 0xd9c8ac,
    });
  return [room.id];
}
