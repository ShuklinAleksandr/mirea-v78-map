import { suiteVestibule } from "../data/stromynka-suites.js";
import {
  paradeProfile as P,
  paradePoint,
  paradeObstacles,
  gateDetails,
} from "../data/stromynka-main.js";
import { buffetCounter, diningTable } from "./dining-furniture.js";
import {
  assemblyHall,
  localFrame,
  iron,
  ink,
  porcelain,
  maple,
  walnut,
} from "./interior-furniture.js";

// The yellow ribs, low grey dado and light floor are based on the corridor
// in the university photo gallery. Keep them clipped to the mapped side of
// the wing and break the stripe at the actual cut-outs in the displayed walls.
function corridor({ box }, areas, walls, doors) {
  const long = areas.has("s-20-floor1-area-85");
  const short = areas.has("s-20-floor1-area-171");
  if (!long && !short) return;
  const from = long ? -56.22 : -0.8,
    to = short ? 6.22 : -0.94;
  const center = (z) => -49.91 + z * 0.0058;
  for (let i = -1; i <= 1; i++)
    box(
      center((from + to) / 2) + i * 0.064,
      0.01,
      (from + to) / 2,
      0.035,
      0.01,
      to - from,
      0xf5c340,
      0.0058,
    );
  for (const { a, b } of walls) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (
      z < from ||
      z > to ||
      Math.abs(x + 50) > 1.86 ||
      Math.abs(x + 50) < 1 ||
      Math.abs(a[0] - b[0]) > 0.16
    )
      continue;
    const side = Math.sign(-50 - x);
    const length = Math.abs(a[1] - b[1]);
    if (length < 0.1) continue;
    const angle = Math.atan((a[0] - b[0]) / (a[1] - b[1]));
    box(x + side * 0.079, 0.54, z, 0.022, 0.151, length, 0x798795, angle);
    box(x + side * 0.08, 0.05, z, 0.028, 0.08, length, iron, angle);
  }
  for (const { a, b } of doors) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (
      z < from + 0.28 ||
      z > to - 0.28 ||
      Math.abs(x + 50) > 1.86 ||
      Math.abs(x + 50) < 1
    )
      continue;
    const side = Math.sign(x + 50);
    box(center(z) + 0.21 * side, 0.012, z, 0.31, 0.013, 0.26, 0xf2c033);
    // Finish the reveals only. A closed slab would hide the route into the room.
    for (const at of [a, b])
      box(at[0] - side * 0.108, 0.437, at[1], 0.044, 0.86, 0.072, 0x50342e);
  }
}

function vestibule({ box, round, beam, dot, shade }) {
  for (const side of [-1, 1]) {
    const x = -49.106 + side * 1.133;
    box(x, 0.658, 21.723, 0.466, 1.303, 0.143, 0x82a1b3);
    for (const edge of [-1, 1])
      box(x + edge * 0.233, 0.667, 21.723, 0.046, 1.324, 0.16, porcelain);
    dot(x, 0.724, 21.807, 0.118, 0xf5c437);
    box(x, 0.54, 21.722, 0.472, 0.058, 0.176, porcelain);
  }
  for (const x of [-50.69, -49.67, -48.65, -47.63]) {
    shade(x, 15.46, 0.325, 1.25);
    box(x, 0.49, 15.46, 0.2, 0.96, 1.14, iron);
    box(x, 0.975, 15.46, 0.225, 0.064, 1.17, 0xb6c4ca);
    box(x, 1.013, 15.86, 0.147, 0.05, 0.265, ink);
    box(x, 1.044, 15.88, 0.085, 0.014, 0.1, 0x57efc9, 0, "light");
    for (const z of [14.95, 15.97])
      box(x, 0.44, z, 0.214, 0.79, 0.05, 0xb0bec7);
    // Draw the arms folded against the pedestals, so a valid route
    // through any of the three lanes never cuts through a bar.
    if (x < -48)
      beam([x + 0.11, 0.66, 15.5], [x + 0.122, 0.25, 15.68], 0.039, iron);
  }
  for (const x of [-50.2, -49.16, -48.12]) {
    for (const s of [-1, 1])
      box(x + 0.443 * s, 0.72, 19.5, 0.087, 1.42, 0.26, 0xd1d8da);
    box(x, 1.414, 19.5, 0.942, 0.092, 0.26, porcelain);
    box(x, 1.402, 19.639, 0.136, 0.047, 0.013, 0x7dedc6, 0, "light");
  }
  for (const x of [-50.81, -47.43]) {
    round(x, 0.334, 14.01, 0.158, 0.662, iron);
    dot(x, 0.47, 14.17, 0.085, porcelain);
  }
}

function cloakroom({ box, round }) {
  for (const [z, d] of [
    [-5.15, 6.14],
    [3.91, 3.37],
  ]) {
    box(-47.49, 0.47, z, 0.36, 0.91, d, walnut);
    box(-47.49, 0.968, z, 0.55, 0.091, d + 0.05, maple);
    for (let j = 0; j < d / 0.4; j++)
      box(
        -47.68,
        0.46,
        z - d / 2 + 0.116 + j * 0.399,
        0.027,
        0.842,
        0.052,
        0xdfb67d,
      );
  }
  // Recess at the west side of this polygon belongs to the washrooms.
  for (let z = -8.51; z < 5.94; z += 1.25) {
    for (const x of [-44.73, -42.9]) round(x, 0.602, z, 0.038, 1.192, iron);
    box(-43.82, 1.18, z, 1.96, 0.07, 0.07, iron);
    for (let i = 0; i < 7; i++) {
      const x = -44.58 + i * 0.245;
      box(
        x,
        0.69,
        z,
        0.152,
        0.82,
        0.416,
        [ink, 0x664647, iron, 0x415c7d][i % 4],
      );
      box(x, 1.117, z, 0.028, 0.112, 0.032, iron);
    }
  }
}

function canteen(kit, has) {
  if (has("12i")) buffetCounter(kit, -41.94, -70.747, 0, 1.852);
  if (has("10x")) {
    buffetCounter(kit, 45.542, -61.174, 0, 4.12);
    for (const x of [44, 47.38])
      for (let i = 0; i < 4; i++) {
        const z = -59.048 + i * 2.198;
        diningTable(kit, x, z, { width: 1.52, white: i });
      }
  }
  if (has("12y")) {
    for (const x of [53.5, 56.98])
      for (let i = 0; i < 4; i++)
        diningTable(kit, x, -51.7 + i * 2.35, { width: 1.52, white: i });
    buffetCounter(kit, 58.13, -55.14, -Math.PI / 2, 3.19);
  }
}

export function stromynkaInterior(kit, areas, floor, tile) {
  if (floor.id === "s-20-floor4" && areas.has("s-20--floor-3--3cs"))
    assemblyHall(kit, 56.4, 67.63, 8, 7);
  if (floor.id === "s-20-floor2" && areas.has("s-20--floor-1--1yp")) {
    buffetCounter(kit, 43.97, -67.228, 0, 2.561);
    diningTable(kit, 43.97, -62.268, { turn: Math.PI / 2 });
  }
  if (floor.id !== "s-20-floor1") return;
  const has = (id) => areas.has("s-20--floor-0--" + id);
  const halls = [
    "s-20--floor-0--11j",
    ...[29, 171, 85].map((i) => "s-20-floor1-area-" + i),
  ];
  tile([...halls, ...floor.polygons.filter(suiteVestibule).map((p) => p.id)], {
    tint: 0xd9d3c9,
  });
  corridor(kit, areas, floor.walls, floor.doors);
  if (floor.stromynkaMain && areas.has("s-20-floor1-area-29")) paradeLobby(kit);
  if (has("11j")) vestibule(kit);
  if (has("10a")) cloakroom(kit);
  if (has("14q")) {
    const { box } = kit;
    box(-51.224, 0.663, -6.22, 0.079, 0.55, 0.55, porcelain);
    for (const [h, w] of [
      [0.102, 0.378],
      [0.378, 0.102],
    ])
      box(-51.178, 0.663, -6.22, 0.022, h, w, 0x14867a);
  }
  canteen(kit, has);
}

// View 001 looks down the aisle towards the courtyard. View 002
// reveals the T of the tactile strip past the lower stair portal.
const forkX = -49.873,
  forkZ = 9.802;
const dark = 0x594342,
  grey = 0xbeb1a6,
  leather = 0x372e35,
  plaster = 0xf6f5f0,
  cream = 0xeee1c4;
const pairs = [-1, 1];
const seats = [
  // index into the obstruction contours, direction of the seat front,
  // widths and whether a fixed back was visible from the entrance.
  [
    6,
    0,
    [
      [0.259, true],
      [0.171, false],
      [0.338, true],
      [0.232, true],
    ],
  ],
  [7, Math.PI, [[1, true]]],
  [
    8,
    -Math.PI / 2,
    [
      [0.588, true],
      [0.292, "atm"],
      [0.12, true],
    ],
  ],
];
function seating(emit) {
  for (const [index, angle, parts] of seats) {
    const [[x, z], , [u, v]] = paradeObstacles[index],
      vertical = index === 8;
    let pos = vertical ? z : x;
    for (const [ratio, back] of parts) {
      const w = ratio * (vertical ? v - z : u - x);
      emit(
        vertical ? (x + u) / 2 : pos + w / 2,
        vertical ? pos + w / 2 : (z + v) / 2,
        angle,
        w - 0.047,
        (vertical ? u - x : v - z) - 0.092,
        back,
      );
      pos += w;
    }
  }
}
export function paradePlan(floor) {
  if (!floor?.stromynkaMain || floor.level !== 1) return null;
  const areas = new Set(floor.polygons.map((p) => p.id));
  const out = [];
  const line = ([x, z], [a, b]) => out.push(x, 0.19, z, a, 0.19, b);
  const frame = (corners) =>
    corners.forEach((p, i) => line(p, corners[(i + 1) % corners.length]));
  if (areas.has("s-20-floor1-area-29")) {
    for (const [u, v, w] of P.columns)
      for (const s of pairs) {
        const [x, z] = paradePoint(0, u, s * v),
          h = (w + 0.064) / 2;
        frame([
          [x - h, z - h],
          [x + h, z - h],
          [x + h, z + h],
          [x - h, z + h],
        ]);
      }
    for (const r of paradeObstacles.slice(9)) frame(r);
    seating((x, z, turn, w, d, back) => {
      const point = (u, v) => [
        x + u * Math.cos(turn) + v * Math.sin(turn),
        z + v * Math.cos(turn) - u * Math.sin(turn),
      ];
      frame([
        point(-w / 2, -d / 2),
        point(w / 2, -d / 2),
        point(w / 2, d / 2),
        point(-w / 2, d / 2),
      ]);
      if (back) line(point(-w / 2, -d / 2 + 0.19), point(w / 2, -d / 2 + 0.19));
    });
    line([forkX, 6.22], [forkX, 13.63]);
    line([forkX, forkZ], [-42.824, forkZ]);
  }
  if (areas.has("s-20--floor-0--11j")) gateDetails.slice(0, 10).forEach(frame);
  return out.length ? out : null;
}
function lobbySeats(kit) {
  seating((x, z, angle, w, d, back) => {
    const { shade, box } = localFrame(kit, x, z, angle);
    shade(0, 0, w, d);
    if (back === "atm") {
      box(0, 0.816, 0, w, 1.628, d - 0.06, 0x457850);
      box(0, 1.27, d / 2 - 0.022, w - 0.072, 0.44, 0.037, ink);
      box(0, 1.288, d / 2, w - 0.143, 0.329, 0.017, 0x7f9da3);
      box(0, 0.855, d / 2 - 0.004, w - 0.12, 0.129, 0.042, 0x6da874);
      box(0, 0.865, d / 2 + 0.018, 0.349, 0.058, 0.022, 0x19333a);
      return;
    }
    box(0, 0.217, 0, w, 0.253, d, 0x251f29);
    const count = Math.max(1, Math.round(w / 0.658));
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) / count - 0.5) * w;
      box(
        a,
        0.399,
        back ? 0.072 : 0,
        w / count - 0.012,
        0.128,
        back ? d - 0.164 : d - 0.003,
        leather,
      );
      if (back)
        box(a, 0.636, -d / 2 + 0.092, w / count - 0.012, 0.42, 0.18, 0x423741);
    }
    for (const s of pairs)
      for (const t of pairs)
        box(
          s * (w / 2 - 0.077),
          0.058,
          t * (d / 2 - 0.064),
          0.047,
          0.112,
          0.051,
          iron,
        );
  });
}
function plinths(kit) {
  for (const [i, [u, v, d]] of P.columns.entries())
    for (const s of pairs) {
      const [x, z] = paradePoint(0, u, s * v);
      const { box, shade } = localFrame(kit, x, z);
      shade(0, 0, d + 0.093, d + 0.093);
      if (i) {
        box(0, 1.297, 0, d, 2.573, d, cream);
        box(0, 0.058, 0, d + 0.023, 0.113, d + 0.023, dark);
        box(0, 2.592, 0, d + 0.053, 0.049, d + 0.053, 0xe5d6b7);
      } else {
        // The first two columns are slender, fluted and white. Both
        // base courses and the capital remain within the protected foot.
        for (const [h, b, t] of [
          [0, 0.057, 0.414],
          [0.057, 0.092, 0.373],
          [0.092, 0.761, d],
          [0.761, 0.817, 0.336],
          [0.817, 0.839, 0.402],
          [0.839, 0.881, 0.379],
          [0.881, 0.922, 0.329],
          [0.922, 0.982, 0.278],
          [0.982, 1.01, 0.203],
          [1.01, 2.439, 0.168],
          [2.439, 2.47, 0.201],
          [2.47, 2.567, 0.262],
          [2.567, 2.607, 0.344],
          [2.607, 2.656, 0.399],
        ])
          box(
            0,
            (h + b) / 2,
            0,
            t,
            b - h,
            t,
            b - h < 0.03 ? 0xe0ded6 : plaster,
          );
        for (const a of pairs) {
          for (const t of pairs)
            box(a * 0.079, 1.714, t * 0.079, 0.023, 1.416, 0.023, 0xe6e5e3);
          for (let j = -1; j <= 1; j++) {
            box(a * 0.131, 2.512, j * 0.075, 0.051, 0.086, 0.036, plaster);
            box(j * 0.075, 2.512, a * 0.131, 0.036, 0.086, 0.051, plaster);
          }
        }
      }
    }
}

function hallFixtures(kit) {
  const { box, beam, round, dot } = kit;
  // The north wall carries a screen and a dark protective strip.
  box(-46.211, 1.923, 6.25, 4.729, 1.561, 0.095, cream, 0.008);
  box(-46.136, 0.604, 6.328, 4.677, 0.174, 0.057, dark, 0.006);
  box(-46.101, 1.881, 6.384, 2.786, 1.277, 0.102, 0x231e27);
  box(-46.101, 1.881, 6.438, 2.712, 1.211, 0.015, 0x343542);
  box(-46.101, 1.147, 6.412, 0.275, 0.047, 0.046, 0x28272c);
  box(-45.79, 0.587, 13.606, 2.462, 0.178, 0.064, dark, -0.014);
  // The cabinet and telephone are on the solid piece beside the flight.
  const f = localFrame(kit, -50.978, 7.237, Math.PI / 2);
  f.box(0, 1.171, 0.046, 0.828, 0.786, 0.179, 0xcecec6);
  for (const a of pairs) {
    f.box(a * 0.201, 1.171, 0.136, 0.397, 0.757, 0.021, plaster);
    f.box(a * 0.072, 1.289, 0.149, 0.025, 0.089, 0.009, iron);
    f.box(a * 0.241, 1.473, 0.151, 0.112, 0.112, 0.008, 0xb53539);
    f.dot(a * 0.241, 1.473, 0.162, 0.027, plaster);
  }
  f.box(-0.793, 1.348, 0.023, 0.163, 0.285, 0.038, 0xd1cabc);
  f.box(-0.828, 1.376, 0.064, 0.043, 0.175, 0.057, 0x423e37);
  f.beam([-0.824, 1.299, 0.065], [-0.791, 1.179, 0.093], 0.014, iron);
  f.beam([-0.791, 1.179, 0.093], [-0.751, 1.331, 0.069], 0.014, iron);
  // Grey door by the turnstiles, kept outside the public graph.
  for (const s of pairs)
    box(-51.012, 1.078, 12.81 + s * 0.597, 0.083, 2.15, 0.053, 0x555159);
  box(-51.01, 2.149, 12.81, 0.092, 0.058, 1.251, 0x555159);
  box(-50.993, 1.636, 12.81, 0.093, 0.956, 1.145, 0x707078);
  box(-50.913, 0.893, 12.432, 0.064, 0.197, 0.028, 0xbec5ce);
  // Air curtain and two window bays seen on either side of the door.
  const wall = localFrame(kit, -42.267, 10.123, -Math.PI / 2);
  for (const s of pairs) {
    wall.box(s * 0.729, 1.058, 0, 0.094, 2.1, 0.128, plaster);
    const v = s * 2.305;
    wall.box(v, 1.727, 0, 1.288, 1.507, 0.033, 0xb2d4dc);
    for (const a of pairs) {
      wall.box(v + a * 0.644, 1.728, 0.029, 0.063, 1.583, 0.088, plaster);
      wall.box(v, 1.728 + a * 0.756, 0.029, 1.323, 0.064, 0.088, plaster);
    }
    wall.box(v, 1.703, 0.035, 0.043, 1.457, 0.059, plaster);
    wall.box(v, 0.916, 0.066, 1.351, 0.072, 0.169, porcelain);
    wall.box(v, 0.525, 0.024, 1.281, 0.671, 0.113, 0xc0c1bb);
    for (let j = -5; j <= 5; j++)
      wall.box(v + j * 0.103, 0.539, 0.095, 0.044, 0.645, 0.043, 0xe6e1d7);
  }
  wall.box(0, 1.627, 0, 1.39, 0.956, 0.071, 0x353039);
  wall.box(0, 2.116, 0.038, 1.524, 0.092, 0.128, plaster);
  wall.box(0, 2.292, 0.078, 1.628, 0.233, 0.208, 0xe2e1d8);
  wall.box(0, 2.251, 0.186, 1.483, 0.056, 0.028, 0x605a5b);
  wall.box(0.486, 1.079, 0.024, 0.429, 2.071, 0.054, 0xe7e8df);
  wall.box(0.47, 1.862, 0.061, 0.159, 0.178, 0.027, 0x37765c);
  wall.box(0.47, 1.858, 0.08, 0.066, 0.094, 0.014, porcelain);
  wall.box(-0.568, 0.997, 0.077, 0.05, 0.349, 0.067, grey);
  wall.box(2.353, 1.086, 0.16, 0.374, 0.244, 0.234, 0xb76e47);
  for (let i = 0; i < 7; i++) {
    const off = i * 0.086 - 0.286,
      top = 1.613 - 0.62 * Math.abs(off);
    wall.beam([2.35, 1.189, 0.177], [2.354 + off, top, 0.16], 0.021, 0x4c6034);
    wall.box(
      2.353 + off,
      top,
      0.185,
      0.09,
      0.16,
      0.084,
      i % 2 ? 0x4f7446 : 0x68844c,
      0,
      "stone",
      off * 2,
    );
  }
  round(-42.381, 0.236, 11.132, 0.115, 0.417, 0xbc343c);
  box(-42.381, 0.472, 11.132, 0.045, 0.089, 0.059, iron);
  beam([-42.382, 0.509, 11.109], [-42.401, 0.482, 11.233], 0.027, 0x9b282e);
}
function paradeLobby(kit) {
  const { box } = kit;
  // Use dark fields, a central light one and the inset border. Red
  // temporary lane tape in 001 is absent in 002 and is not retained.
  box(-46.721, 0.007, 10.011, 8.634, 0.012, 7.308, 0x725952);
  box(-46.671, 0.015, 10.126, 5.844, 0.005, 1.698, 0xd3c2b1);
  for (const s of pairs)
    box(-46.761, 0.015, 10.035 + 2.344 * s, 6.792, 0.005, 0.285, grey);
  box(-49.873, 0.015, 10.014, 0.309, 0.005, 4.972, grey);
  box(-42.822, 0.015, 10.02, 0.315, 0.005, 4.972, grey);
  box(-42.72, 0.021, 10.123, 0.9, 0.008, 1.584, 0x4c4544);
  for (const i of [-1, 0, 1]) {
    box(forkX + i * 0.064, 0.029, 9.931, 0.035, 0.01, 7.414, 0xe8c044);
    box(
      (forkX - 42.877) / 2,
      0.031,
      forkZ + i * 0.064,
      -42.877 - forkX,
      0.01,
      0.035,
      0xe8c044,
    );
  }
  box(forkX, 0.039, forkZ, 0.269, 0.012, 0.27, 0xebc649);
  const furnished = {
    ...kit,
    shade: (x, z, w, d, a) => kit.shade(x, z, w, d, a, 0.019),
  };
  plinths(furnished);
  lobbySeats(furnished);
  hallFixtures(kit);
}
