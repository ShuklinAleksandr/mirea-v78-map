// The notched return at the back of 188.2 is an indoor feature of this
// classroom, not a way to the next floor. Use the same noses for plan,
// section and rail work, including where the lower flight meets the deck.
import * as THREE from "three";
import {
  eastLab,
  middleLab,
  westLab,
  sLabRooms,
  sLabDoors,
  lowStep,
  sLabFlight as stairs,
} from "../data/stromynka-labs.js";
import { localFrame, iron, ink } from "./interior-furniture.js";
import { planFixture } from "./equipment-plan.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
const visible = (f) =>
  f.stromynkaLabs
    ? sLabRooms.filter((r) => f.polygons.some((p) => p.sLab && p.id === r.id))
    : [];
const maple = 0xc59865,
  ash = 0xe6d6bc,
  paper = 0xf5f2ea,
  board = 0xe7eef0,
  red = 0xb33330,
  shadow = 0x343b47,
  rubber = 0x283039,
  steel = 0xa7b0b5,
  al = 0xc6cbcf,
  blue = 0x285e9a,
  teal = 0x437887,
  tile = 0xc2b7a9;
const {
  run,
  rise,
  angle,
  half,
  upperX: cx,
  upperZ: foot,
  upperHalf: radius,
  upperRun: step,
  upperRise: up,
} = stairs;
export function sLabPlan(f) {
  const rooms = visible(f);
  if (!rooms.length) return null;
  const lines = [];
  for (const r of rooms) {
    const line = (a, b) => {
      const [x, z] = r.point(a),
        [u, v] = r.point(b);
      lines.push(x, 0.14, z, u, 0.14, v);
    };
    for (const a of r.fixtures) {
      if (["fixed", "swivel", "panel"].includes(a.type)) continue;
      lines.push(...labFixturesPlan([a]));
      if (a.type === "pair")
        line([(a.x + a.u) / 2, a.z], [(a.x + a.u) / 2, a.v]);
    }
    if (r.id !== middleLab) continue;
    for (let j = 0; j <= 5; j++)
      line(lowStep(j * run, -half), lowStep(j * run, half));
    for (let j = 0; j <= 4; j++)
      line([cx - radius, foot + step * j], [cx + radius, foot + step * j]);
    for (const side of [-1, 1])
      line([cx + side * radius, foot], [cx + side * radius, foot + step * 4]);
    line(lowStep(0.129, 0), [cx, 8.448]);
    line([cx, 8.448], [cx, 10.974]);
    for (const k of [-1, 1]) line([cx, 10.974], [cx + k * 0.199, 10.628]);
  }
  return lines;
}
export function sLabDetail(floor) {
  const lines = [];
  for (const r of visible(floor)) {
    const west = r.id === westLab;
    for (const a of r.fixtures) {
      const instrument = a.type === "trainer" || a.type === "bench";
      if (!instrument && a.type !== "teacher" && a.type !== "lectern") continue;
      const { w, d, monitor, rect, line } = planFixture(
        lines,
        r,
        a,
        instrument ? (-a.index * Math.PI) / 2 : 0,
      );
      const screen = (x, z) => monitor(x, z, 0.443, 0.224, 0.346, 0.131);
      if (a.type === "trainer") {
        line(-0.4315, 0.177 - d / 2, 0.4635, 0.177 - d / 2);
        rect(0.448, 0.083, 0.176, 0.31);
        for (const x of [-0.171, 0.028]) rect(x, 0.052, 0.147, 0.214);
      } else if (a.type === "bench") {
        for (const x of [-0.26 * w, 0.26 * w]) rect(x, -0.104, 0.313, 0.184);
        if (!west) screen(-0.087, -0.06);
        else rect(-0.079, -0.029, 0.412, 0.212);
      } else {
        screen(west ? 0.243 : 0, -0.116);
        if (west) screen(-0.309, 0.031);
      }
    }
  }
  return lines;
}
function chamber(kit, r, finishes) {
  const fr = localFrame(kit, ...r.origin, r.angle),
    { box, beam } = fr;
  const level = 6 * rise,
    top = level + 5 * up,
    hand = 0.78;
  const edge = 0x34383b;
  const vector = (d, s, h) => {
    const [x, z] = lowStep(d, s);
    return [x, h, z];
  };
  const slope = (d, s, y, w, depth, h, color) => {
    const [x, z] = lowStep(d, s);
    box(x, y, z, depth, h, w, color, -angle);
  };
  for (let i = 0; i < 5; i++) {
    const d = i * run,
      h = (i + 1) * rise;
    slope(d + 0.5 * run, 0, h * 0.5, 2 * half, run + 0.002, h, tile);
    slope(d + 0.014, 0, h - 0.006, 2 * half, 0.031, 0.023, edge);
    for (const s of [-1, 1])
      slope(
        d + 0.5 * run,
        s * (half + 0.024),
        h * 0.5,
        0.048,
        run + 0.002,
        h,
        paper,
      );
  }
  slope(5 * run + 0.022, 0, level - 0.008, 2 * half, 0.045, 0.02, edge);
  const pier = half + 0.023;
  for (const s of [-pier, pier]) {
    beam(
      vector(-0.01, s, rise - 0.026),
      vector(5 * run, s, level + 0.027),
      0.056,
      edge,
    );
    beam(
      vector(-0.028, s, rise + hand),
      vector(1.817, s, level + hand),
      0.041,
      edge,
    );
    for (const [d, base, y] of [
      [0.391, 2 * rise, 1.107],
      [1.817, level, level + hand],
    ])
      beam(vector(d, s, base), vector(d, s, y), 0.042, edge);
  }
  beam(
    vector(1.817, pier, level + hand),
    vector(2.709, pier, level + hand),
    0.042,
    edge,
  );
  beam(
    vector(2.709, pier, level),
    vector(2.709, pier, level + hand),
    0.044,
    edge,
  );
  // One prism with a diagonal leading edge rather than a square landing
  // cutting across the fifth tread. Extrude in local Z, then stand it up.
  const polygon = [
    lowStep(5 * run, -0.835),
    lowStep(5 * run, 0.835),
    lowStep(2.709, 0.835),
    [5.914, 8.086],
    [5.95, foot],
    [3.638, foot],
    [3.638, 8.807],
  ];
  const shape = new THREE.Shape(
    polygon.map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: level,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: tile, roughness: 0.89 });
  mat.userData.darkColor = 0x9caeca;
  const prism = new THREE.Mesh(geo, mat);
  prism.name = "188.2 · Поворотная площадка";
  prism.position.set(r.origin[0], 0, r.origin[1]);
  finishes.push(prism);
  // A low ledge continues on the wall side. Keep the dark string
  // outside the upper treads so their noses do not obscure the rail.
  box(
    4.799,
    level * 0.5,
    foot + step * 2,
    2.301,
    level,
    4 * step + 0.001,
    paper,
  );
  for (let i = 0; i < 4; i++) {
    const z = foot + step * i,
      h = level + up * (i + 1);
    box(
      cx,
      (h + level) * 0.5,
      z + step / 2,
      2 * radius,
      h - level,
      step + 0.003,
      tile,
    );
    box(cx, h - 0.008, z + 0.016, 2 * radius, 0.024, 0.029, edge);
  }
  const end = foot + step * 4;
  box(4.805, top * 0.5, (11.652 + end) / 2, 2.325, top, 11.652 - end, tile);
  box(cx, top - 0.006, end + 0.012, radius * 2, 0.021, 0.029, edge);
  const rail = cx + radius + 0.032,
    low = foot - 0.245,
    high = end + 0.245;
  for (const [z, y, h] of [
    [low, level, level + hand],
    [(low + high) * 0.5, level + up * 2, level + hand + up * 2.5],
    [high, top, top + hand],
  ]) {
    box(rail, (h + y) * 0.5, z, 0.04, h - y, 0.04, edge);
  }
  beam([rail, level + hand, low], [rail, top + hand, high], 0.042, edge);
  box(rail, top + hand, 11.484, 0.044, 0.042, 0.39, edge);
  box(rail, level + hand, low - 0.127, 0.042, 0.04, 0.254, edge);
  box(rail, level + 0.025, low - 0.113, 0.044, 0.056, 0.721, edge);
  beam([rail, level + 0.016, foot], [rail, top + 0.017, end], 0.055, edge);
  // The door is seen only on the far landing. Deliberately leave its
  // threshold closed. Do not cut the shell or create a vertical route.
  box(3.692, 1.779, 10.674, 0.107, 3.558, 2.014, paper);
  box(5.934, 1.672, 9.82, 0.108, 2.875, 3.713, paper, 0.021);
  box(4.803, 2.602, 11.679, 2.338, 1.938, 0.106, 0xddd4c6);
  box(4.201, 2.596, 11.605, 0.869, 1.873, 0.041, 0xc0b9a8);
  for (const x of [3.746, 4.657])
    box(x, 2.593, 11.576, 0.051, 1.866, 0.076, 0xaeaa9d);
  box(4.203, 3.529, 11.576, 0.964, 0.056, 0.076, 0xb7b5af);
  box(4.573, 2.575, 11.523, 0.115, 0.029, 0.045, iron);
}

function seat({ box, w, d }, rolling) {
  const fabric = rolling ? 0x2d353d : 0x41444d;
  box(0, 0.448, 0, w, 0.072, d, fabric);
  box(0, 0.651, d * 0.422, w - 0.015, 0.365, 0.061, fabric);
  if (rolling) {
    box(0, 0.239, 0, 0.066, 0.388, 0.066, iron);
    for (const a of [-0.78, 0.78])
      box(0, 0.059, 0, 0.354, 0.034, 0.039, steel, a);
  } else {
    for (const side of [-1, 1])
      for (const k of [-1, 1])
        box(side * w * 0.393, 0.21, k * d * 0.399, 0.024, 0.421, 0.024, iron);
  }
}
function tables({ box, w, d }) {
  for (const s of [-1, 1]) {
    const x = s * w * 0.25;
    box(x, 0.726, 0, w * 0.5 - 0.019, 0.053, d, ash);
    box(x, 0.519, -d * 0.437, w * 0.5 - 0.122, 0.367, 0.046, al);
    for (const i of [-1, 1]) {
      const u = x + i * (w * 0.25 - 0.072);
      box(u, 0.349, 0, 0.052, 0.678, 0.116, steel);
      box(u, 0.056, 0, 0.064, 0.071, d - 0.038, steel);
    }
    for (let i = 0; i < 3; i++)
      box(x + (i - 1) * 0.243, 0.623, -d * 0.49, 0.153, 0.017, 0.024, iron);
  }
}
function monitor(box, x, z, y = 0.788) {
  box(x, y + 0.118, z, 0.048, 0.215, 0.044, shadow);
  box(x, y + 0.231, z, 0.443, 0.276, 0.061, rubber);
  box(x, y + 0.238, z + 0.032, 0.418, 0.234, 0.011, 0x263344);
  box(x, y + 0.011, z + 0.224, 0.346, 0.021, 0.131, iron);
}
function trainer({ box, w, d }) {
  const h = d * 0.5;
  box(0, 0.732, 0, w, 0.049, d, maple);
  for (const s of [-1, 1])
    box(s * (w / 2 - 0.021), 0.36, 0, 0.03, 0.723, d, maple);
  box(0.016, 1.076, -h + 0.177, 0.895, 0.626, 0.064, al);
  box(0.016, 1.079, -h + 0.215, 0.85, 0.572, 0.016, board);
  box(0.016, 1.129, -h + 0.227, 0.846, 0.012, 0.014, iron);
  for (let i = 0; i < 5; i++) {
    const x = i * 0.164 - 0.314;
    box(x, 1.282, -h + 0.231, 0.104, 0.063, 0.017, i % 2 ? red : iron);
    box(x, 1.074, -h + 0.231, 0.115, 0.06, 0.021, i % 2 ? iron : teal);
  }
  box(0.448, 0.946, 0.083, 0.176, 0.385, 0.31, board);
  for (const x of [-0.171, 0.028]) {
    box(x, 0.842, 0.052, 0.147, 0.165, 0.214, blue);
    box(x, 0.842, 0.165, 0.109, 0.114, 0.036, steel);
  }
  box(-0.306, 0.762, 0.229, 0.253, 0.011, 0.196, paper);
}
function instrument({ box, w, d }, computer) {
  const half = w * 0.5,
    rear = 0.173;
  box(0, 0.758, 0, w, 0.053, d, 0xd7d3cb);
  box(0, 0.748, d * 0.494, w, 0.026, 0.016, red);
  for (const j of [-1, 1]) {
    const x = j * (half - 0.043);
    box(x, 0.381, d * 0.369, 0.038, 0.752, 0.039, al);
    box(x, 0.92, -rear, 0.041, 1.839, 0.044, steel);
    box(x, 0.052, 0, 0.043, 0.046, d - 0.113, al);
  }
  box(0, 1.267, -rear - 0.023, w - 0.056, 0.973, 0.024, 0xc3c5c3);
  for (const h of [1.368, 1.815]) {
    box(0, h, -0.112, w, 0.046, 0.263, al);
    box(0, h, 0.024, w, 0.032, 0.016, red);
    for (const s of [-1, 1]) {
      const x = s * half * 0.52;
      box(
        x,
        h + 0.087,
        -0.104,
        0.313,
        0.119,
        0.184,
        s === 1 && !computer ? 0xd89e39 : board,
      );
      box(
        x - 0.041,
        h + 0.087,
        -0.009,
        0.143,
        0.073,
        0.021,
        computer && h > 1.5 ? red : iron,
      );
    }
  }
  box(0, 1.766, -0.031, w - 0.161, 0.029, 0.052, paper, 0, "light");
  if (computer) monitor(box, -0.087, -0.06);
  else {
    box(-0.079, 0.841, -0.029, 0.412, 0.12, 0.212, steel);
    box(-0.081, 0.905, -0.026, 0.317, 0.011, 0.142, teal);
    box(-0.083, 0.834, 0.082, 0.304, 0.055, 0.013, ink);
  }
  box(0.326, 0.887, 0.082, 0.085, 0.192, 0.053, computer ? 0xe2b03a : red);
  box(0.326, 0.919, 0.112, 0.057, 0.063, 0.016, ink);
}
function windowEnd(kit, r) {
  const { box } = localFrame(kit, ...r.origin, r.angle);
  const mid = r.id === middleLab,
    west = r.id === westLab;
  const z = mid ? 11.676 : west ? 13.693 : 11.676;
  const panels = mid
    ? [[1.491, 1.508]]
    : west
      ? [
          [3.041, 1.45],
          [4.777, 1.42],
        ]
      : [
          [1.217, 1.298],
          [2.872, 1.362],
        ];
  let left = 0.051;
  for (const [x, w] of panels) {
    const from = x - w / 2;
    if (from > left)
      box((left + from) / 2, 1.671, z, from - left, 1.643, 0.119, paper);
    box(x, 1.18, z, w, 0.662, 0.119, paper);
    box(x, 1.993, z, w, 1.016, 0.082, 0x98b1c2, 0, "glass");
    for (const s of [-1, 1])
      box(
        x + s * (w / 2 - 0.036),
        1.988,
        z - 0.044,
        0.071,
        1.067,
        0.096,
        board,
      );
    box(x, 2.067, z - 0.086, w - 0.107, 0.859, 0.036, 0xb7bdc2);
    box(x, 1.527, z - 0.052, w + 0.075, 0.054, 0.184, paper);
    left = x + w / 2;
  }
  const end = mid ? 3.686 : west ? 5.627 : 5.426;
  box((left + end) / 2, 1.671, z, end - left, 1.643, 0.118, paper);
  for (const x of mid ? [1.477] : west ? [1.428, 3.291] : [1.781, 3.859]) {
    box(x, 0.992, z - 0.144, 0.752, 0.391, 0.089, steel);
    for (let i = 0; i < 10; i++)
      box(x + (i - 4.5) * 0.073, 0.992, z - 0.197, 0.056, 0.391, 0.049, al);
  }
  box(end / 2, 0.699, z - 0.054, end, 0.042, 0.063, al);
}

function front(kit, r, door) {
  const west = r.id === westLab,
    mid = r.id === middleLab;
  const fr = localFrame(kit, ...r.origin, r.angle),
    { box } = fr;
  for (const [x, w, h] of west
    ? [
        [1.664, 1.836, 1.251],
        [4.405, 2.117, 0.958],
      ]
    : mid
      ? [[1.787, 1.799, 1.221]]
      : [[3.346, 1.816, 1.211]]) {
    const y = 0.915 + 0.5 * h;
    box(x, 1.494, 0.052, w + 0.168, 1.624, 0.078, paper);
    box(x, y, 0.111, w + 0.052, h + 0.046, 0.041, steel);
    box(x, y, 0.139, w, h, 0.017, board);
    box(x, 0.896, 0.161, w * 0.748, 0.031, 0.087, steel);
    box(x - 0.104, 0.917, 0.175, 0.094, 0.022, 0.021, red);
  }
  const x = west ? 1.664 : mid ? 1.787 : 3.346;
  box(x, 2.261, 0.326, 0.065, 0.057, 0.513, al);
  box(x, 2.197, 0.587, 0.321, 0.129, 0.256, board);
  box(x - 0.071, 2.205, 0.461, 0.08, 0.066, 0.029, ink);
  const a = door.opening.a,
    b = door.opening.b;
  const span = Math.hypot(b[1] - a[1], b[0] - a[0]);
  const { box: frame } = localFrame(
    kit,
    ...door.centre,
    -Math.atan2(b[1] - a[1], b[0] - a[0]),
  );
  for (const k of [-1, 1]) {
    frame(k * (span / 2 + 0.011), 1.019, 0, 0.057, 2.038, 0.174, paper);
    frame(k * (span / 2 + 0.049), 1.047, -0.082, 0.031, 2.099, 0.028, al);
  }
  frame(0, 2.064, 0, span + 0.115, 0.077, 0.169, paper);
  frame(0, 2.111, -0.084, span + 0.116, 0.017, 0.024, steel);
  if (west) frame(0.258, 2.002, 0.08, 0.231, 0.067, 0.053, steel);
  if (!west && !mid) {
    frame(0, 2.045, 0.076, 0.018, 0.041, 0.016, steel);
    frame(0, 0.026, 0, span, 0.01, 0.193, 0xcac0ad);
  }
  if (mid) {
    // A flat strip of parquet starts at the arch, with no lip or step.
    for (let i = 0; i < 15; i++)
      box(
        1.843,
        0.005,
        8.269 + 0.226 * i,
        3.54,
        0.009,
        0.221,
        [0xbc9876, 0xc5a17d, 0xc29d79][i % 3],
      );
  } else if (!west) {
    for (let i = 0; i < 19; i++)
      box(
        2.728,
        0.006,
        7.702 + i * 0.213,
        5.336,
        0.009,
        0.21,
        i % 2 ? 0xc1a584 : 0xd0b596,
      );
    box(1.267, 0.007, 3.846, 0.196, 0.009, 7.452, 0xe4dcc9);
    box(2.778, 0.007, 2.358, 5.46, 0.01, 0.18, 0xe4dcc9);
  }
}
export function sLabInterior(kit, f, tile, details, finishes) {
  const rooms = visible(f);
  if (!rooms.length) return [];
  const fittings = details.fittings();
  for (const r of rooms) {
    const west = r.id === westLab,
      mid = r.id === middleLab;
    for (const a of r.fixtures) {
      const { type, index: i } = a;
      if (type === "internal-steps") {
        chamber(kit, r, finishes);
        continue;
      }
      if (type === "glazing") {
        windowEnd(kit, r);
        continue;
      }
      const angle =
        type === "swivel"
          ? (i * Math.PI) / 2
          : type === "trainer" || type === "bench"
            ? (-i * Math.PI) / 2
            : type === "fixed" && i === -1
              ? Math.PI
              : 0;
      const fr = fixtureFrame(
        type === "bench" ||
          type === "pair" ||
          type === "fixed" ||
          type === "swivel" ||
          type === "trainer"
          ? fittings
          : kit,
        a,
        r.point,
        r.angle,
        angle,
      );
      const { box, round, w, d } = fr;
      switch (type) {
        case "pair":
          tables(fr);
          break;
        case "swivel":
        case "fixed":
          seat(fr, type === "swivel" && !mid);
          break;
        case "trainer":
          trainer(fr);
          break;
        case "bench":
          instrument(fr, !west);
          break;
        case "teacher":
        case "lectern":
          box(0, 0.748, 0, w, 0.055, d, mid || !west ? maple : ash);
          for (const k of [-1, 1])
            box(
              k * (w / 2 - 0.043),
              0.363,
              0,
              0.057,
              0.721,
              d - 0.038,
              west ? steel : maple,
            );
          box(0, 0.47, d * 0.433, w - 0.102, 0.429, 0.026, west ? al : maple);
          monitor(box, west ? 0.243 : 0, -0.116);
          if (west) monitor(box, -0.309, 0.031, 0.886);
          break;
        case "column":
          round(0, 1.17, 0, 0.468 * w, 2.34, paper);
          round(0, 0.145, 0, 0.498 * w, 0.289, 0xe4d9c9);
          round(0, 2.305, 0, 0.541 * w, 0.122, 0xe6dccf);
          box(0, 2.396, 0, w + 0.047, 0.072, d + 0.017, paper);
          break;
        case "panel":
          box(0, 1.421, -0.135, w + 0.107, 1.572, 0.083, paper);
          box(0, 1.762, 0, w, 0.788, d, al);
          box(0, 1.762, 0.105, w - 0.092, 0.731, 0.011, steel);
          break;
      }
    }
    front(kit, r, sLabDoors[sLabRooms.indexOf(r)]);
  }
  const ids = rooms.map((r) => r.id);
  tile(ids, { tint: 0xd3c5b5, dark: 0x928e87, repeat: 1.75 });
  return ids;
}
