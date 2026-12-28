import { assemblyFurniture, assemblySymbols } from "./assembly-lab.js";
import {
  radioRooms,
  radarRoom,
  networkRoom,
  assemblyRoom,
} from "../data/radio-labs.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
import { planFixture } from "./equipment-plan.js";
import {
  chair,
  ink,
  iron,
  porcelain,
  maple,
  cornflower,
  table,
} from "./interior-furniture.js";

const trim = 0xb4bdc8,
  screen = 0x5e88b1,
  wood = 0x8e6344,
  glass = 0x93afbb;
function visible(f) {
  if (
    f.assemblyB412 &&
    f.polygons.some((p) => p.id === assemblyRoom.id && p.assemblyB412)
  )
    return [assemblyRoom];
  return f.radioLabs
    ? radioRooms.filter((r) =>
        f.polygons.some((p) => p.id === r.id && p.radioLabs),
      )
    : [];
}
export function radioPlan(floor) {
  const rooms = visible(floor);
  return rooms.length
    ? labFixturesPlan(rooms.flatMap((r) => r.fixtures))
    : null;
}
function stations(w, room, fn) {
  const count = room === radarRoom ? (w < 2 ? 2 : w < 3.33 ? 3 : 4) : 3;
  for (let i = 0; i < count; i++) fn(w * ((i + 0.5) / count - 0.5), i);
}

export function radioDetail(floor) {
  const lines = [];
  for (const room of visible(floor))
    for (const p of room.fixtures) {
      const frame = planFixture(lines, room, p, p.index);
      if (room === assemblyRoom) {
        assemblySymbols(frame, p.type);
        continue;
      }
      const { w, d, rect, line, circle, monitor } = frame;
      switch (p.type) {
        case "network":
          rect(0, -0.157, w - 0.041, 0.619);
          monitor(-0.075, -0.308, 0.452, 0.301, 0.348, 0.118);
          rect(0.331, -0.252, 0.189, 0.2);
          rect(0, 0.239, 0.39, 0.39);
          break;
        case "rack-bench":
        case "island":
          line(-w / 2 + 0.033, -d / 2 + 0.21, w / 2 - 0.033, -d / 2 + 0.21);
          stations(w, room, (x) => {
            monitor(x, -0.068, 0.426, 0.21, 0.329, 0.092);
            rect(x, -0.242, 0.326, 0.153);
            circle(x, d / 2 - 0.094, 0.081);
          });
          break;
        case "case":
        case "cabinet":
          line(0, -d * 0.455, 0, d * 0.455);
          line(-w * 0.461, d * 0.338, w * 0.461, d * 0.338);
          break;
        case "rack":
        case "shelf":
          rect(0, 0, w - 0.141, d - 0.156);
          for (let i = -1; i <= 1; i++)
            line(-w * 0.36, i * d * 0.231, w * 0.36, i * d * 0.231);
          break;
        case "pair":
        case "seats":
        case "lecture":
          rect(0, -0.173, w - 0.055, 0.414);
          if (p.type === "lecture") {
            monitor(w * 0.269, -0.177, 0.456, 0.132, 0.307, 0.075);
            circle(-w * 0.262, 0.182, 0.123);
            rect(w * 0.269, 0.18, 0.37, 0.325);
          } else {
            const n = p.type === "pair" ? 2 : 4;
            for (let j = 0; j < n; j++)
              rect(((j + 0.5) / n - 0.5) * w, 0.179, 0.374, 0.363);
          }
          break;
        case "instructor":
          rect(0, -0.149, w - 0.059, 0.696);
          monitor(0.061, -0.318, 0.46, 0.237, 0.317, 0.123);
          rect(0, 0.321, 0.371, 0.36);
          break;
        case "mobile":
        case "board":
          line(-w * 0.478, 0, w * 0.478, 0);
          if (p.type === "mobile")
            for (const x of [-0.316, 0.316]) line(x, -d * 0.39, x, d * 0.39);
          break;
        case "pier":
          for (const s of [-1, 1])
            line(-w * 0.434, s * d * 0.439, w * 0.434, -s * d * 0.439);
          break;
        case "small":
          rect(0, 0, 0.423, 0.534);
          for (const x of [-0.46, 0.46]) rect(x, 0, 0.382, 0.398);
          break;
      }
    }
  return lines;
}
function pc({ box }, x, z, w = 0.449) {
  box(x, 0.88, z, 0.04, 0.235, 0.047, iron);
  box(x, 1.043, z, w, 0.263, 0.041, ink);
  box(x, 1.045, z + 0.025, w - 0.034, 0.225, 0.011, screen);
  box(x, 0.79, z + 0.22, 0.31, 0.022, 0.113, ink);
}
function seat({ box }, x, z, color = cornflower) {
  box(x, 0.461, z, 0.378, 0.057, 0.339, color);
  box(x, 0.675, z + 0.15, 0.363, 0.376, 0.047, color);
  for (const a of [-0.139, 0.139])
    box(x + a, 0.219, z, 0.031, 0.436, 0.256, iron);
}
function stool({ round, box }, x, z) {
  round(x, 0.445, z, 0.129, 0.054, ink);
  round(x, 0.218, z, 0.023, 0.421, iron);
  for (const a of [0, Math.PI / 3, -Math.PI / 3])
    box(x, 0.056, z, 0.297, 0.034, 0.027, iron, a);
}
function bench(frame, r) {
  const { box, w, d } = frame;
  const back = 0.118 - d / 2;
  table(frame, 0, -0.069, w - 0.053, d - 0.169, porcelain);
  box(0, 1.074, back, w - 0.059, 0.616, 0.039, trim);
  box(0, 1.396, back + 0.023, w - 0.056, 0.036, 0.235, iron);
  for (const s of [-1, 1])
    box(s * (w / 2 - 0.068), 1.378, back, 0.049, 1.392, 0.057, trim);
  box(0, 2.035, back, w - 0.057, 0.049, 0.107, trim);
  box(0, 1.976, back + 0.087, w - 0.17, 0.057, 0.128, porcelain);
  stations(w, r, (x, i) => {
    pc(frame, x, -0.093, 0.407);
    stool(frame, x, d / 2 - 0.168);
    box(x, 1.514, back + 0.036, 0.347, 0.19, 0.207, porcelain);
    box(
      x - 0.056,
      1.516,
      back + 0.147,
      0.176,
      0.12,
      0.021,
      i % 2 ? screen : iron,
    );
    for (const a of [0.071, 0.126])
      box(x + a, 1.5, back + 0.149, 0.026, 0.067, 0.029, iron);
  });
}
function workshop(frame, type) {
  const { w } = frame;
  table(frame, 0, -0.17, w - 0.053, 0.415, porcelain);
  if (type === "lecture") {
    pc(frame, w * 0.269, -0.186);
    stool(frame, -w * 0.262, 0.182);
    seat(frame, w * 0.269, 0.18, ink);
  } else {
    const n = type === "pair" ? 2 : 4;
    for (let j = 0; j < n; j++) seat(frame, w * ((j + 0.5) / n - 0.5), 0.179);
  }
}
function furnish(kit, room, p) {
  const frame = fixtureFrame(kit, p, room.point, room.angle, p.index);
  if (room === assemblyRoom) return assemblyFurniture(frame, p.type);
  const { w, d, box } = frame;
  switch (p.type) {
    case "network":
      table(frame, 0, -0.157, w - 0.041, 0.619, 0xdfd5c3);
      pc(frame, -0.075, -0.31);
      seat(frame, 0, 0.264);
      box(0.341, 0.829, -0.255, 0.165, 0.099, 0.206, iron);
      box(0.297, 0.891, -0.259, 0.048, 0.045, 0.18, ink);
      box(0.356, 0.888, -0.289, 0.049, 0.015, 0.059, trim);
      break;
    case "rack-bench":
    case "island":
      bench(frame, room);
      break;
    case "instructor":
      table(frame, 0, -0.149, w - 0.059, 0.696, porcelain);
      pc(frame, 0.061, -0.318);
      seat(frame, 0, 0.321, ink);
      break;
    case "pair":
    case "seats":
    case "lecture":
      workshop(frame, p.type);
      break;
    case "small":
      table(frame, 0, 0, 0.423, 0.534, porcelain);
      for (const s of [-1, 1]) chair(frame, s * 0.449, 0, (s * Math.PI) / 2);
      break;
    case "case":
    case "cabinet":
      box(0, 0.964, -0.038, w - 0.022, 1.928, d - 0.082, wood);
      for (const s of [-1, 1]) {
        box(s * w * 0.246, 0.977, d / 2 - 0.048, w * 0.47, 1.814, 0.042, maple);
        if (p.type === "case")
          box(
            s * w * 0.246,
            1.234,
            d / 2 - 0.021,
            w * 0.415,
            1.21,
            0.018,
            glass,
          );
      }
      break;
    case "shelf":
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(
            a * (w / 2 - 0.036),
            0.915,
            b * (d / 2 - 0.036),
            0.036,
            1.83,
            0.036,
            trim,
          );
      for (const y of [0.117, 0.647, 1.19, 1.814])
        box(0, y, 0, w - 0.017, 0.037, d - 0.017, trim);
      for (const y of [0.318, 1.321])
        box(0, y, 0.031, w * 0.789, 0.208, d * 0.745, iron);
      break;
    case "rack":
      box(0, 0.921, -0.034, w - 0.024, 1.83, d - 0.08, ink);
      box(0, 0.953, d / 2 - 0.065, w - 0.113, 1.69, 0.035, iron);
      for (let i = 0; i < 8; i++)
        box(0, 0.235 + i * 0.197, d / 2 - 0.04, w - 0.159, 0.043, 0.027, trim);
      break;
    case "pier":
      box(0, 1.405, 0, w - 0.024, 2.81, d - 0.024, porcelain);
      break;
    case "board":
      box(0, 1.457, 0, w - 0.013, 1.127, d - 0.024, trim);
      box(0, 1.457, d / 2 - 0.014, w - 0.082, 1.079, 0.012, porcelain);
      break;
    case "mobile":
      for (const s of [-1, 1]) {
        box(s * 0.32, 0.416, 0, 0.039, 0.829, 0.047, iron);
        box(s * 0.32, 0.058, 0, 0.054, 0.084, d - 0.107, iron);
      }
      box(0, 1.218, 0, w - 0.046, 0.841, 0.075, iron);
      box(0, 1.218, 0.041, w - 0.097, 0.781, 0.013, ink);
      break;
  }
}
export function radioInterior(kit, floor, tile) {
  const ids = [];
  for (const room of visible(floor)) {
    for (const p of room.fixtures) furnish(kit, room, p);
    if (!floor.stacked)
      tile([room.id], {
        // Straight wood pattern in 020, even grey in 014, square joints in 031.
        repeat: room === radarRoom ? 1.53 : 1.96,
        planks: room === radarRoom,
        terrazzo: room === networkRoom,
        tint:
          room === radarRoom
            ? 0xca996c
            : room === assemblyRoom
              ? 0xe7d8c8
              : 0xbabbbf,
        rotation: room === radarRoom ? room.angle + Math.PI / 2 : room.angle,
      });
    ids.push(room.id);
  }
  return ids;
}
