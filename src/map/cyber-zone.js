import { localFrame, ink, iron, porcelain } from "./interior-furniture.js";
import { cyberFrame } from "../data/cyber-entrance.js";
import { toPlan } from "../data/standard-stairs.js";

const trim = 0x35405d,
  dark = 0x252535,
  neon = 0x366afd,
  aqua = 0x4adbff;
const half = Math.PI / 2;
const rotation = Math.atan2(-cyberFrame.axisU[1], cyberFrame.axisU[0]);

// mirea-247/248. Dark desks, coloured edge lights, tower units and
// high-backed gaming seats. The rows stand clear of the long entrance hall.
function computers({ box, shade }, count, color) {
  const span = count * 1.215;
  shade(0, 0.14, span + 0.18, 1.56);
  box(0, 0.744, 0, span, 0.08, 0.829, dark);
  box(0, 0.754, 0.42, span, 0.029, 0.026, color, 0, "light");
  box(0, 0.368, -0.285, span, 0.45, 0.073, trim);
  for (const x of [-span / 2 + 0.065, span / 2 - 0.065, 0])
    box(x, 0.363, 0, 0.074, 0.72, 0.69, iron);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 1.215;
    box(x, 0.859, -0.221, 0.067, 0.21, 0.068, ink);
    box(x, 1.094, -0.207, 0.664, 0.407, 0.066, ink);
    box(
      x,
      1.094,
      -0.168,
      0.614,
      0.358,
      0.012,
      i % 2 ? neon : 0x3e51a6,
      0,
      "light",
    );
    box(x - 0.019, 0.809, 0.165, 0.424, 0.04, 0.176, trim);
    box(x + 0.427, 0.37, -0.042, 0.239, 0.657, 0.479, ink);
    box(x + 0.427, 0.433, 0.207, 0.102, 0.382, 0.018, color, 0, "light");
    box(x, 0.429, 0.734, 0.53, 0.107, 0.441, ink);
    box(x, 0.844, 0.925, 0.486, 0.787, 0.124, dark);
    box(x, 0.239, 0.732, 0.092, 0.424, 0.095, iron);
    for (const s of [-1, 1]) {
      box(x + s * 0.241, 0.856, 0.898, 0.048, 0.654, 0.154, color);
      box(x, 0.082, 0.727, 0.512, 0.061, 0.095, iron, s * 0.71);
    }
  }
}
function arcades(room) {
  for (const [i, tint] of [neon, 0xf5bd50, 0x9647fd].entries()) {
    const q = localFrame(room, 10.96, 12.42 + i * 0.935, half);
    q.box(0, 0.91, 0, 0.846, 1.81, 0.68, ink);
    q.box(0, 1.224, 0.352, 0.697, 0.483, 0.038, tint, 0, "light");
    q.box(0, 0.893, 0.465, 0.852, 0.124, 0.343, iron);
    q.round(-0.147, 0.994, 0.508, 0.049, 0.12, 0xdc485a);
    q.box(0, 1.686, 0.376, 0.831, 0.162, 0.126, tint);
  }
}
function arcadeTables(hall) {
  // mirea-243/244. Foosball, a ring-shaped simulator and air hockey.
  // Do not turn the approximate recreational zones into graph destinations.
  const q = localFrame(hall, 29.757, 23.651);
  q.box(0, 0.79, 0, 1.515, 0.212, 0.839, iron);
  q.box(0, 0.898, 0, 1.438, 0.022, 0.731, 0x4c7058);
  for (const x of [-0.614, 0.614]) q.box(x, 0.369, 0, 0.091, 0.734, 0.665, ink);
  for (let i = 0; i < 6; i++) {
    const x = i * 0.213 - 0.532;
    q.box(x, 0.982, 0, 0.028, 0.028, 1.318, iron);
    for (const z of [-0.223, 0, 0.223])
      q.box(x, 0.981, z, 0.064, 0.128, 0.071, i % 2 ? neon : 0xe05042);
  }
  const seat = localFrame(hall, 32.13, 23.632);
  seat.round(0, 0.121, 0, 0.69, 0.235, iron);
  seat.box(0, 0.535, -0.198, 0.643, 0.881, 0.28, ink);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    seat.box(
      0.769 * Math.sin(a),
      1.011 - 0.768 * Math.cos(a),
      0,
      0.365,
      0.124,
      0.434,
      ink,
      0,
      "stone",
      a,
    );
    seat.box(
      0.762 * Math.sin(a),
      1.011 - 0.763 * Math.cos(a),
      0.218,
      0.326,
      0.042,
      0.022,
      neon,
      0,
      "light",
      a,
    );
  }
  const t = localFrame(hall, 35.685, 23.277);
  t.box(0, 0.756, 0, 2.682, 0.291, 1.415, iron);
  t.box(0, 0.907, 0, 2.597, 0.028, 1.35, 0x8dbbcb);
  for (const s of [-1, 1]) {
    t.box(s * 1.139, 0.34, 0, 0.196, 0.65, 1.12, 0xc45c36);
    t.box(0, 0.936, s * 0.687, 2.737, 0.094, 0.069, ink);
    t.box(0, 1.442, s * 0.659, 0.065, 0.979, 0.065, 0xe94f35);
  }
  t.box(0, 1.952, 0, 0.389, 0.166, 1.47, iron);
}

// Short free-standing sections of the wire-mesh enclosure, kept away
// from the public route. A dark open lattice avoids a new opaque wall.
function vrPanel({ box, beam }, span) {
  for (const x of [-span / 2, span / 2])
    box(x, 0.836, 0, 0.052, 1.674, 0.065, dark);
  for (const y of [0.062, 1.665]) box(0, y, 0, span, 0.058, 0.063, dark);
  for (const s of [-1, 1]) {
    for (let x = -span / 2 - 1.6; x < span / 2; x += 0.345) {
      const u = Math.max(-span / 2, x),
        v = Math.min(span / 2, x + 1.6);
      if (v - u > 0.01)
        beam([u * s, 0.063 + u - x, 0], [v * s, 0.063 + v - x, 0], 0.014, iron);
    }
  }
}
function vrBay(kit, hall) {
  for (const x of [28.85, 31.173, 33.496])
    vrPanel(localFrame(hall, x, 16.29), 2.27);
  for (const x of [27.703, 32.335])
    vrPanel(localFrame(hall, x, 17.432, half), 2.284);
  const wall = localFrame(hall, 27.04, 23.719, half);
  wall.box(0, 1.468, 0, 3.682, 0.435, 0.082, dark);
  const [x, z] = toPlan(cyberFrame, [27.099, 23.719]);
  kit.sign?.(x, 1.466, z, 3.54, 0.397, ["VR PARK"], {
    angle: rotation + half,
    color: "#7cbaff",
    nightInk: "#84cbff",
    resolution: 352,
  });
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.37;
    wall.box(x, 0.95, 0, 0.355, 0.603, 0.158, iron);
    wall.box(x, 1, 0.086, 0.285, 0.46, 0.039, 0xbfd9fc, 0, "light");
    wall.box(x, 0.625, 0.135, 0.208, 0.171, 0.149, dark);
    wall.box(x, 0.43, 0.112, 0.054, 0.299, 0.061, 0x9e3437);
  }
}

// A display-only sample of the floor markings in 242. The suite is one
// polygon on the campus plan. No inferred studio partitions or doorways.
function markings(hall) {
  const court = localFrame(hall, 45.42, 20.931);
  court.box(0, 0.01, 0, 14.536, 0.016, 9.725, 0x615f6b);
  for (const s of [-1, 1]) {
    for (const z of [-3.45, 0, 3.45]) {
      for (let i = 0; i < 7; i++)
        court.box(
          s * (i * 0.763 + 1.432),
          0.023,
          z,
          0.31,
          0.009,
          0.048,
          porcelain,
        );
    }
    for (const j of [0, 1, 2]) {
      const x = s * (2.1 + j * 1.852);
      for (const z of [-1.663, 1.663]) {
        court.box(x, 0.026, z, 0.88, 0.01, 0.063, porcelain);
        court.box(
          x - s * 0.406,
          0.026,
          z - s * 0.252,
          0.065,
          0.01,
          0.565,
          porcelain,
        );
      }
    }
    court.box(s * 6.356, 0.027, 0, 0.069, 0.009, 8.03, porcelain);
    court.box(0, 0.027, s * 4.027, 12.715, 0.009, 0.071, porcelain);
  }
  for (let i = 0; i < 6; i++)
    court.box(
      0.985 * Math.sin((i * Math.PI) / 3),
      0.028,
      -0.985 * Math.cos((i * Math.PI) / 3),
      1.134,
      0.014,
      0.082,
      porcelain,
      (i * Math.PI) / 3,
    );
}

// In 239 the video screen is on the wall across from the PC-room door
// in 247. In 240 the simulator is visible at the far end of this aisle.
// Keep the original suite boundary. Furniture and zones are illustrative.
export function cyberZone(kit, { sofa, sakura, stacked }) {
  const hall = localFrame(kit, ...cyberFrame.origin, rotation);
  const { box } = hall;
  const tree = localFrame(hall, 29.52, 11.86);
  sakura(tree);
  for (const s of [-1, 1]) {
    tree.box(0, 0.088, s * 0.823, 1.685, 0.101, 0.07, 0xf14fce, 0, "light");
    tree.box(s * 0.822, 0.088, 0, 0.07, 0.101, 1.69, 0xf14fce, 0, "light");
  }
  sofa(hall, 32.57, 11.781, -half, dark);
  for (const x of [18.47, 23.588, 28.735]) sofa(hall, x, 5.64, Math.PI, dark);
  // A wall monitor, with a bright graphic drawn in the existing light batch.
  box(13.661, 1.063, 5.083, 3.83, 1.464, 0.093, ink);
  box(13.661, 1.063, 5.137, 3.724, 1.366, 0.029, 0x353ccc, 0, "light");
  for (let i = 0; i < 5; i++) {
    const x = 12.216 + 0.531 * i;
    box(
      x,
      1.05,
      5.16,
      0.258,
      1.319,
      0.018,
      i % 2 ? neon : 0xb239dc,
      0,
      "light",
      -0.485,
    );
  }
  for (let i = 0; i < 6; i++)
    box(
      13.648 + 0.426 * Math.sin((i * Math.PI) / 3),
      1.04 - 0.426 * Math.cos((i * Math.PI) / 3),
      5.18,
      0.513,
      0.055,
      0.022,
      aqua,
      0,
      "light",
      (i * Math.PI) / 3,
    );
  for (const x of [15.96, 26.55, 37.34]) {
    box(x, 1.032, 10.36, 0.42, 2.053, 0.452, porcelain);
    box(x, 1.903, 10.36, 0.6, 0.35, 0.489, 0xe8e5e0);
  }
  const sign = toPlan(cyberFrame, [34.64, 5.091]);
  if (!stacked)
    kit.sign?.(sign[0], 1.037, sign[1], 5.627, 0.539, ["АЛЛЕЯ СЛАВЫ"], {
      angle: rotation,
      color: "#194bed",
      nightInk: "#84cbff",
      resolution: 448,
    });
  for (const s of [-1, 1])
    computers(
      localFrame(hall, 19.01 + 0.426 * s, 21.03, s * half),
      6,
      s === 1 ? neon : 0xf1744f,
    );
  computers(localFrame(hall, 12.303, 18.783, half), 3, neon);
  for (const z of [22.39, 24.825]) sofa(hall, 11.145, z, -half, dark);
  if (stacked) return;
  arcades(hall);
  vrBay(kit, hall);
  arcadeTables(hall);
  markings(hall);
}
