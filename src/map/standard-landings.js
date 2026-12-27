import { bLobby } from "./b-foyer.js";
import { standardLandings } from "../data/standard-landings.js";
import { toLocal } from "../data/standard-stairs.js";
import { localFrame } from "./interior-furniture.js";

// MIREA 132 / 073, same plan sheet, very different foyers. Only the two
// photographed storeys receive these finishes. Compressed vertical
// proportions follow the 1.2 m cutaway. No leaf closes a usable opening.
const yellow = 0xf1c535,
  oak = 0xb77948,
  paper = 0xfffbef,
  green = 0x24604a,
  mint = 0xcedecc,
  teal = 0x18454a,
  ochre = 0xb67750,
  chrome = 0xc6cbcf;

function noticeBoard({ box }, x, z, w, g, heading) {
  const rim = g ? oak : chrome;
  box(x, 0.782, z, w, 0.696, 0.054, rim);
  box(x, 0.782, z + 0.033, w - 0.046, 0.647, 0.019, g ? teal : 0xc2a782);
  if (!g) box(x, 1.025, z + 0.054, w - 0.054, 0.144, 0.024, yellow);
  const n = Math.max(2, Math.floor(w / 0.34)),
    cell = (w - 0.08) / n;
  for (let i = 0; i < n; i++) {
    const h = i % 3 ? 0.249 : 0.218;
    const a = x + (i - (n - 1) / 2) * cell;
    box(
      a,
      g ? 0.793 : 0.737,
      z + 0.052,
      Math.min(0.213, cell * 0.84),
      h,
      0.008,
      i === 0 && !g ? 0xeed78c : paper,
    );
    box(
      a,
      g ? 0.853 : 0.804,
      z + 0.058,
      0.13,
      0.027,
      0.005,
      i === 1 ? 0x9b5651 : 0x719397,
    );
  }
  if (g) {
    box(x, 1.101, z + 0.074, w + 0.04, 0.081, 0.196, oak);
    box(x, 0.47, z + 0.062, w + 0.04, 0.058, 0.176, oak);
  } else if (heading) heading(x, 1.024, z + 0.07, w - 0.08);
}

function glassLeaf(kit, a, b, sign, g) {
  const turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const p = sign < 0 ? a : b;
  const room = localFrame(kit, ...p, turn);
  const frame = g ? green : 0xe9e9df;
  // A visible open leaf folds back beside the reveal. The two
  // source jambs and free width remain those of the native opening.
  const side = sign * 0.076;
  const z = -0.325;
  room.box(side, 0.25, z, 0.046, 0.49, 0.59, frame);
  room.box(
    side,
    0.807,
    z,
    0.023,
    0.598,
    0.522,
    g ? 0xb5e0d4 : 0xd9e9e9,
    0,
    "glass",
  );
  for (const offset of [-0.274, 0.274])
    room.box(side, 0.813, z + offset, 0.045, 0.674, 0.042, frame);
  for (const y of [0.491, 1.125])
    room.box(side, y, z, 0.044, 0.049, 0.593, frame);
  room.box(
    side - sign * 0.043,
    0.541,
    z - 0.203,
    0.045,
    0.202,
    0.028,
    g ? teal : chrome,
  );
  room.sphere(side, 0.889, z, 0.047, yellow);
  // Keep the high-contrast frame beside each leaf, visible even at
  // a steep viewing angle over the navigation overlay.
  for (const point of [a, b])
    kit.box(point[0], 0.609, point[1], 0.083, 1.218, 0.218, frame, turn);
  if (sign < 0) {
    const u = -0.336;
    room.box(u, 0.239, 0.112, 0.53, 0.477, 0.042, frame);
    room.box(
      u,
      0.798,
      0.112,
      0.523,
      0.605,
      0.017,
      g ? 0x88afab : 0xa9bbc0,
      0,
      "glazing",
    );
    for (const du of [-0.258, 0.258])
      room.box(u + du, 0.795, 0.112, 0.041, 0.689, 0.048, frame);
    for (const y of [0.474, 1.12])
      room.box(u, y, 0.112, 0.538, 0.048, 0.045, frame);
    kit.dot(
      a[0] + u * Math.cos(turn) + 0.147 * Math.sin(turn),
      0.892,
      a[1] - u * Math.sin(turn) + 0.147 * Math.cos(turn),
      0.051,
      yellow,
      turn,
    );
  }
}

// Two glazed cases and a single plant between the side door and the
// window in 132. Keep both out of the doorway and off the walking line.
function cornerG(kit, hall, room, angle) {
  const edge = localFrame(
    kit,
    ...hall.point([6.56, 16.186]),
    angle - Math.PI / 2 + 0.011,
  );
  for (const y of [0.123, 0.235, 0.347])
    edge.beam([-1.202, y, 0], [1.382, y, 0], 0.07, 0xacc5aa);
  for (const a of [-0.657, 0.674]) {
    edge.box(a, 0.832, 0.01, 1.263, 0.622, 0.094, oak);
    edge.box(a, 0.832, 0.059, 1.189, 0.561, 0.025, teal);
    for (const dy of [-0.122, 0.12])
      for (let i = -2; i < 3; i++)
        edge.box(
          a + i * 0.214,
          0.832 + dy,
          0.079,
          0.173,
          0.205,
          0.018,
          0xe4ebe2,
        );
    edge.box(a, 0.832, 0.092, 1.185, 0.553, 0.012, 0xc0e2d9, 0, "glass");
  }
  const x = 5.62,
    z = 17.11;
  room.shade(x, z, 0.51, 0.51);
  room.round(x, 0.145, z, 0.15, 0.289, 0x9c5e40);
  room.round(x, 0.285, z, 0.174, 0.046, 0xbb7449);
  room.round(x, 0.309, z, 0.155, 0.012, 0x674837);
  for (let i = 0; i < 4; i++) {
    const u = 0.25 * Math.sin(i * 2.35),
      v = 0.19 * Math.cos(i * 2.35),
      h = 1.44 - i * 0.155;
    room.beam([x, 0.312, z], [x + u, h, z + v], 0.019, 0x626137);
    for (let n = 0; n < 6; n++) {
      const t = 1 - n * 0.092;
      room.box(
        x + u * t + 0.063 * Math.sin(n * 2),
        0.34 + t * (h - 0.29),
        z + v * t,
        0.149,
        0.032,
        0.069,
        n % 2 ? 0x75914c : 0x719f63,
        n * 1.72 + i,
        "stone",
        0.56,
      );
    }
  }
}

export function standardFoyers(kit, areas, floor, tile) {
  for (const hall of standardLandings) {
    const { building, areaId, x, z, r, frame } = hall;
    if (!floor.observedLandings?.includes(areaId) || !areas.has(areaId))
      continue;
    const doors = hall.doors.map(([n]) =>
      floor.doors?.find((d) => d.id === floor.id + "-door-" + n),
    );
    if (!doors.every(Boolean)) continue;
    const g = building === "Г",
      angle = -Math.atan2(frame.axisU[1], frame.axisU[0]);
    const room = localFrame(kit, ...frame.origin, angle);
    const { box } = room;
    if (building === "Б") {
      bLobby(kit, room, floor, tile);
      if (!floor.stacked)
        for (const [i, d] of doors.entries())
          glassLeaf(kit, d.a, d.b, i ? 1 : -1, false);
      continue;
    }
    // The column footprint and clearance are shared with the graph.
    box(x, 0.664, z, 2 * r + 0.02, 1.328, 2 * r + 0.02, g ? mint : 0xe9dfce);
    box(x, 0.246, z, 2 * r + 0.038, 0.492, 2 * r + 0.038, g ? mint : ochre);
    box(
      x,
      0.047,
      z,
      2 * r + 0.05,
      0.093,
      2 * r + 0.05,
      g ? 0x774938 : 0x975333,
    );
    room.shade(x, z, 2 * r + 0.25, 2 * r + 0.25);
    if (floor.stacked) continue;
    tile(
      [areaId],
      g
        ? { tint: 0x9b9088, repeat: 2.45, dark: 0x776963, terrazzo: true }
        : { tint: 0xe1dbd0, repeat: 3.47, dark: 0x92867e, rotation: angle },
    );
    const label = (title) => (u, y, v, w) => {
      const [a, b] = hall.point([u, v]);
      kit.sign(a, y, b, w, 0.117, [title], {
        angle,
        resolution: 384,
        color: "#4d3e2d",
      });
    };
    noticeBoard(
      room,
      x,
      z + r + 0.051,
      2 * r - 0.056,
      g,
      g ? null : label("ИПТИП"),
    );
    if (g) {
      for (const side of [-1, 1]) {
        const p = hall.point([x + side * (r + 0.055), z]);
        const edge = localFrame(kit, ...p, angle + (side * Math.PI) / 2);
        noticeBoard(edge, 0, 0, 2 * r - 0.087, true);
      }
    }
    for (const [i, d] of doors.entries())
      glassLeaf(kit, d.a, d.b, i ? 1 : -1, g);
    const local = doors.map((d) =>
      [d.a, d.b].map((p) => toLocal(frame, p).map((t, i) => t * frame.size[i])),
    );
    const [u, v] = [0, 1].map((i) => (local[0][1][i] + local[1][0][i]) / 2);
    box(u, 0.607, v, 1.993, 1.205, 0.213, g ? mint : 0xf0e9d8);
    box(u, 0.249, v, 1.996, 0.497, 0.224, g ? mint : ochre);
    noticeBoard(
      room,
      u,
      v + 0.131,
      1.92,
      g,
      g ? null : label("ИПТИП   СТУДЕНЧЕСКИЙ СОЮЗ"),
    );
    if (g) {
      cornerG(kit, hall, room, angle);
      // Light strips in the mottled floor run parallel to the return walls.
      for (const a of [0.75, 2.38, 4.23, 5.94])
        box(a, 0.003, 12.41, 0.054, 0.009, 9.92, 0xe3cec0);
      for (const b of [8.52, 10.77, 12.91, 15.05, 17.19])
        box(3.21, 0.004, b, 6.972, 0.01, 0.067, 0xe3cec0);
      // Timber notice stands along the two sides. End before the doors.
      for (const [side, edge, j] of [
        [-1, -0.256, 10.02],
        [1, 6.568, 10.05],
      ]) {
        const p = hall.point([edge, j + 1.93]);
        const wall = localFrame(
          kit,
          ...p,
          angle - (side * Math.PI) / 2 + 0.014,
        );
        wall.box(0, 0.248, 0.085, 3.54, 0.492, 0.166, oak);
        for (const a of [-1.17, 0, 1.17])
          noticeBoard(wall, a, 0.093, 1.142, true);
      }
    } else {
      // In scene 73 the grooves turn left down the crossing corridor,
      // not into the flight. End them at the observed lobby boundaries.
      for (const offset of [-0.054, 0, 0.054]) {
        box(2.32 + offset, 0.012, 13.63, 0.023, 0.012, 9.45, yellow);
        box(1.235, 0.012, 8.925 + offset, 2.185, 0.012, 0.023, yellow);
      }
      box(2.32, 0.014, 8.925, 0.255, 0.014, 0.255, yellow);
      for (const [edge, side] of [
        [0.25, -1],
        [6.682, 1],
      ]) {
        const p = hall.point([edge, side === 1 ? 11.751 : 11.42]);
        const wall = localFrame(
          kit,
          ...p,
          angle - (side * Math.PI) / 2 - 0.022,
        );
        wall.box(0, 0.246, 0.01, side === 1 ? 2.55 : 2.24, 0.492, 0.052, ochre);
        if (side === 1) noticeBoard(wall, 0, 0.049, 2.45, false);
      }
    }
  }
}
