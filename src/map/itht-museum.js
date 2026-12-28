import * as THREE from "three";
import { museumFixtures, museumHalls } from "../data/itht-museum.js";
import { localFrame, porcelain, ink } from "./interior-furniture.js";

const walnut = 0x8c4a2d,
  dark = 0x5e3426,
  birch = 0xc99358,
  brass = 0xd4a949,
  red = 0x97263a,
  silver = 0x9caab1;
const paper = 0xffefcb,
  oak = 0xb37544;
const half = Math.PI / 2;
const visible = (f, r) =>
  f.ithtMuseum && f.polygons.some((p) => p.id === r.id && p.ithtMuseum);

// Rear edges in museum-itht 9, checked looking down at the tripod in 10.
// Entries nearest the two vitrines face slightly toward the screen.
const seats = [
  ...[-1.009, -0.506, -0.125, 0.3, 0.737, 1.116].map((x, i) => [
    x * 0.826,
    2.273 + [0, 0.033, 0.046, 0.054, 0.072, 0.036][i],
  ]),
  ...[-1.341, -0.915, -0.554, 0.581, 0.996, 1.449].map((x) => [
    x * 0.833,
    Math.abs(x) > 1.21 ? 2.54 : 2.732,
  ]),
  ...[-1.314, -0.897, -0.546, -0.198, 0.192, 0.548, 0.984, 1.198].map(
    (x, i) => [
      x * 0.846 + (i === 7 ? 0.13 : 0),
      Math.abs(x) > 1.15 ? 2.987 : 3.164,
    ],
  ),
];
export function museumPlan(floor) {
  if (!floor.ithtMuseum) return null;
  const lines = [];
  const outline = (pts) =>
    pts.forEach(([x, z], i) => {
      const [u, v] = pts[(i + 1) % pts.length];
      lines.push(x, 0.14, z, u, 0.14, v);
    });
  for (const r of museumHalls) {
    if (!visible(floor, r)) continue;
    for (const a of museumFixtures)
      if (
        a.areaId === r.id &&
        !["bay", "window", "chairs", "fire"].includes(a.type)
      )
        outline(a.points);
    if (!r.history)
      for (const [x, z] of seats)
        outline(
          [
            [-0.144, -0.132],
            [0.144, -0.132],
            [0.144, 0.125],
            [-0.144, 0.125],
          ].map(([u, v]) => [r.x + x + u, r.z + z + v]),
        );
  }
  return lines.length ? lines : null;
}

// One mesh for all clear display fronts and the covers of the medals. The
// tint is deliberately light so the objects below it stay visible at night.
export function glassPanels(name = "Музей ИТХТ · остекление витрин") {
  const vertices = [];
  function add(rect) {
    for (const i of [0, 1, 2, 2, 3, 0]) vertices.push(...rect[i]);
  }
  return {
    front(x, z, turn, width, bottom, top) {
      const c = (Math.cos(turn) * width) / 2,
        s = (-Math.sin(turn) * width) / 2;
      add([
        [x - c, bottom, z - s],
        [x + c, bottom, z + s],
        [x + c, top, z + s],
        [x - c, top, z - s],
      ]);
    },
    top(x, z, w, d, y) {
      add(
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([u, v]) => [x + u / 2, y, z + v / 2]),
      );
    },
    finish() {
      if (!vertices.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      const m = new THREE.MeshBasicMaterial({
        color: 0xb8e0ec,
        opacity: 0.245,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      });
      m.forceSinglePass = true;
      m.userData.darkColor = 0x86bace;
      const mesh = new THREE.Mesh(g, m);
      mesh.name = name;
      return mesh;
    },
  };
}

function cabinet(kit, panes, r, x, z, turn, w, id) {
  const { box, shade } = localFrame(kit, r.x + x, r.z + z, turn);
  const timber = r.history ? walnut : birch,
    frame = r.history ? dark : oak;
  const front = r.history ? 0.162 : 0.154;
  shade(0, 0, w, 0.41);
  box(0, 0.242, 0, w - 0.009, 0.469, 0.32, timber);
  box(0, 0.061, 0, w, 0.093, 0.328, frame);
  box(0, 1.154, -0.148, w, 1.41, 0.03, 0xe9ded2);
  box(0, 0.491, 0, w, 0.044, 0.348, paper);
  box(0, 1.816, 0, w, 0.118, 0.368, timber);
  box(0, 1.746, 0.085, w - 0.071, 0.024, 0.104, 0xffe6af, 0, "light");
  box(0, 1.031, 0.003, w, 0.023, 0.312, silver);
  for (const a of [-1, 1]) {
    box(a * (w / 2 - 0.012), 1.136, front, 0.015, 1.248, 0.021, silver);
    const u = a * w * 0.228;
    const height = a === 1 ? 0.362 : 0.305;
    box(u, 1.385, -0.107, w * 0.388, height, 0.029, id % 2 ? frame : ink);
    box(
      u,
      1.385,
      -0.083,
      w * 0.348,
      height - 0.037,
      0.023,
      a > 0 ? paper : 0xb0a79d,
    );
    box(u, 1.405, -0.061, w * 0.246, 0.043, 0.016, a > 0 ? 0xc2a576 : 0x72685d);
    // Flat volumes and upright plaques are separate from the glass.
    const book = a * (w * 0.227);
    box(book, 0.721, -0.024, w * 0.293, 0.302, 0.093, a === 1 ? red : 0x3e5a71);
    box(book, 0.704, 0.032, w * 0.238, 0.174, 0.022, paper);
    box(book, 1.09, 0.042, w * 0.31, 0.076, 0.149, id % 3 ? oak : 0x52667c);
  }
  if (r.history) {
    box(0, 1.982, -0.08, w, 0.211, 0.041, 0xc0c1c1);
    box(
      ((id % 3) - 1) * 0.067,
      1.963,
      -0.051,
      w * 0.49,
      0.102,
      0.018,
      0x697077,
    );
  }
  panes.front(
    r.x + x + Math.sin(turn) * front,
    r.z + z + Math.cos(turn) * front,
    turn,
    w,
    0.506,
    1.755,
  );
}

function perimeter(kit, panes, r) {
  for (const s of [-1, 1]) {
    const turn = -s * half;
    for (const [i, z] of [0.624, 1.409, 2.111, 2.791, 3.407, 4.104].entries()) {
      const bay = i === 1 || i === 4;
      cabinet(
        kit,
        panes,
        r,
        s * (bay ? 2.057 : 2.219),
        z,
        turn,
        [0.773, 0.736, 0.678, 0.672, 0.623, 0.761][i],
        i,
      );
      if (bay) {
        const { box } = localFrame(kit, r.x + s * 2.206, r.z + z, turn);
        box(0, 0.89, -0.035, 0.681, 1.818, 0.305, r.history ? dark : oak);
      }
    }
    if (!r.history)
      cabinet(kit, panes, r, s * 1.617, 4.563, Math.PI + s * 0.125, 0.836, 6);
  }
}

function windows(kit, r) {
  const { box } = localFrame(kit, r.x, r.z);
  box(0, 1.128, 0.112, 4.776, 2.185, 0.044, r.history ? 0xd4e5ee : 0xe9eff0);
  if (r.history) {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.775;
      box(x - 0.386, 1.172, 0.145, 0.019, 2.095, 0.019, silver);
    }
    kit.sign(r.x, 1.252, r.z + 0.168, 4.604, 0.611, ["Исторические фасады"], {
      paint: silhouettes,
      relief: false,
      resolution: 1024,
    });
  } else {
    for (let i = 0; i < 37; i++)
      box(
        (i - 18) * 0.126,
        1.371,
        0.148,
        0.113,
        1.716,
        0.029,
        i % 2 ? 0xe2e4e6 : 0xd9e1eb,
      );
    // Ground-level panes behind the flags. No public door or route.
    for (const x of [-2.032, -1.367, -0.702])
      box(x, 0.308, 0.162, 0.024, 0.462, 0.035, silver);
  }
  const mid = r.history ? -0.76 : 0.803,
    width = r.history ? 2.45 : 3.022;
  box(mid, 0.195, 0.181, width, 0.303, 0.076, 0xcebba8);
  box(mid, 0.365, 0.182, width + 0.022, 0.045, 0.099, porcelain);
  for (let i = -6; i <= 6; i++)
    box(mid + (i * width) / 14, 0.235, 0.223, width / 17, 0.103, 0.012, silver);
}

function glassCover(panes, r, x, z, w, d, y, h) {
  const u = r.x + x,
    v = r.z + z;
  panes.top(u, v, w, d, y + h);
  for (const side of [-1, 1]) {
    panes.front(u + (side * w) / 2, v, half, d, y, y + h);
    panes.front(u, v + (side * d) / 2, 0, w, y, y + h);
  }
}
function bookStand(kit, x, z, w, d, wood, book) {
  const { box, beam, shade } = localFrame(kit, x, z);
  shade(0, 0, w, d);
  box(0, 0.438, 0, w * 0.799, 0.869, d * 0.676, wood);
  box(0, 0.049, 0, w * 0.9, 0.078, d * 0.77, dark);
  box(0, 0.88, 0, d, 0.046, w, wood, half, "stone", 0.215);
  if (!book) return;
  for (const s of [-1, 1]) {
    box(
      s * w * 0.213,
      0.927,
      0,
      d * 0.879,
      0.042,
      w * 0.395,
      paper,
      half,
      "stone",
      0.215,
    );
    for (let i = 0; i < 5; i++) {
      const v = (i - 2) * 0.059;
      box(
        s * w * 0.213,
        0.954 - 0.221 * v,
        v,
        w * 0.284,
        0.006,
        0.011,
        0x8c7d72,
      );
    }
  }
  beam([0, 0.901, d * 0.44], [0, 1.015, -d * 0.44], 0.016, brass);
}

function history(kit, panes, r) {
  const { box, beam, round, shade } = localFrame(kit, r.x, r.z);
  for (const x of [-0.61, 1.261]) {
    shade(x, 0.899, 0.54, 0.532);
    box(x, 0.34, 0.899, 0.475, 0.68, 0.478, walnut);
    box(x, 0.698, 0.899, 0.528, 0.043, 0.522, dark);
    box(x, 0.749, 0.899, 0.391, 0.078, 0.361, paper);
    round(x, 0.799, 0.887, 0.082, 0.022, brass);
    round(x, 0.816, 0.887, 0.043, 0.016, 0xeccf8e);
    glassCover(panes, r, x, 0.899, 0.472, 0.467, 0.717, 0.247);
    for (const s of [-1, 1])
      box(x + s * 0.235, 0.835, 1.129, 0.012, 0.235, 0.011, silver);
  }
  for (const s of [-1, 1]) {
    const x = 1.51 * s;
    shade(x, 4.562, 0.993, 0.65);
    box(x, 0.33, 4.573, 0.86, 0.66, 0.54, walnut);
    box(x, 0.694, 4.573, 0.977, 0.07, 0.642, dark);
    box(x, 0.746, 4.566, 0.814, 0.037, 0.497, paper);
    for (let i = 0; i < 4; i++)
      box(
        x + (i - 1.5) * 0.167,
        0.791,
        4.535,
        0.138,
        0.047,
        0.35,
        i % 2 ? red : oak,
      );
    glassCover(panes, r, x, 4.568, 0.916, 0.574, 0.726, 0.216);
    box(x, 1.664, 4.875, 0.973, 0.727, 0.062, 0xe6d5bd);
    for (const y of [1.32, 2.018])
      box(x, y, 4.781, 0.986, 0.036, 0.246, walnut);
    for (const j of [-1, 1]) {
      box(x + j * 0.219, 1.657, 4.802, 0.314, 0.427, 0.057, dark);
      box(x + j * 0.219, 1.657, 4.764, 0.272, 0.379, 0.029, paper);
      box(x + j * 0.219, 1.699, 4.743, 0.217, 0.022, 0.013, oak);
    }
    panes.front(x + r.x, r.z + 4.668, Math.PI, 0.97, 1.333, 2.015);
  }

  // Pale half-length figure on a separate square base.
  const x = 0.289,
    z = 0.969,
    white = 0xf5eddc;
  shade(x, z, 0.603, 0.586);
  box(x, 0.352, z, 0.484, 0.694, 0.489, walnut);
  for (const y of [0.072, 0.716]) box(x, y, z, 0.538, 0.066, 0.551, dark);
  const figure = (u, y, v, a, b, c, roll = 0) =>
    kit.oval(r.x + x + u, y, r.z + z + v, a, b, c, white, 0, roll);
  figure(0, 0.82, 0, 0.223, 0.126, 0.184);
  figure(0, 1.059, 0, 0.158, 0.295, 0.116);
  figure(0, 1.231, 0, 0.204, 0.128, 0.116);
  figure(0, 1.383, 0, 0.067, 0.097, 0.06);
  figure(0, 1.517, 0.007, 0.109, 0.138, 0.114);
  figure(0, 1.566, -0.037, 0.124, 0.119, 0.119);
  figure(0.011, 1.514, 0.116, 0.019, 0.027, 0.02);
  for (const s of [-1, 1])
    figure(s * 0.166, 1.113, 0, 0.062, 0.167, 0.082, s * 0.187);
  beam(
    [x - 0.114, 0.989, z + 0.099],
    [x - 0.2, 1.089, z + 0.062],
    0.054,
    white,
  );
  bookStand(kit, r.x + 0.303, r.z + 1.692, 0.651, 0.538, walnut, true);
  const door = r.entry[0] - r.x;
  for (let i = -6; i <= 6; i++) {
    const y = 2.158 + i * i * 0.00268;
    box(door + i * 0.13, y, 4.959, 0.135, 0.402, 0.047, red);
    if (i % 2 === 0)
      box(door + i * 0.13, y + 0.015, 4.925, 0.115, 0.025, 0.014, brass);
  }
  box(door - 0.815, 2.104, 4.987, 0.364, 0.145, 0.041, ink);
  for (let i = -4; i <= 4; i++)
    box(door - 0.817 + i * 0.037, 2.104, 4.96, 0.008, 0.127, 0.013, silver);
}

function chair(kit, x, z, turn) {
  const { box, beam, round, shade } = localFrame(kit, x, z, turn);
  shade(0, 0, 0.287, 0.348);
  round(0, 0.363, 0, 0.148, 0.053, oak);
  for (const s of [-1, 1]) {
    beam([s * 0.12, 0.01, -0.116], [s * 0.101, 0.355, -0.081], 0.022, dark);
    beam([s * 0.121, 0.01, 0.133], [s * 0.084, 0.379, 0.104], 0.023, dark);
    beam([s * 0.086, 0.367, 0.115], [s * 0.133, 0.676, 0.142], 0.028, walnut);
    beam([s * 0.027, 0.368, 0.122], [s * 0.057, 0.659, 0.139], 0.018, walnut);
  }
  box(0, 0.664, 0.142, 0.289, 0.067, 0.034, walnut);
}

function exhibition(kit, panes, r) {
  const { box, beam, dot, round, shade } = localFrame(kit, r.x, r.z);
  for (const [x, z] of seats)
    chair(
      kit,
      x + r.x,
      z + r.z,
      Math.sign(x) * (Math.abs(x) > 1 ? 0.28 : 0.055),
    );
  shade(-0.122, 1.605, 1.431, 0.687);
  box(-0.122, 0.649, 1.605, 1.411, 0.063, 0.647, birch);
  box(-0.122, 0.37, 1.796, 1.251, 0.436, 0.052, walnut);
  for (const x of [-0.744, 0.5]) box(x, 0.315, 1.605, 0.06, 0.612, 0.559, oak);
  bookStand(kit, r.x + 0.858, r.z + 4.49, 0.549, 0.48, walnut, false);
  box(-0.137, 2.444, 0.482, 0.043, 0.298, 0.05, ink);
  box(-0.137, 2.01, 0.482, 1.039, 0.602, 0.062, 0x151623);
  box(-0.137, 2.011, 0.517, 0.991, 0.553, 0.012, 0x212439);
  for (const x of [0.323, 1.333]) {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(
          x + a * 0.421,
          0.437,
          0.561 + b * 0.24,
          0.021,
          0.855,
          0.021,
          silver,
        );
    box(x, 0.639, 0.561, 0.869, 0.06, 0.497, silver);
    box(x, 0.686, 0.561, 0.813, 0.027, 0.467, red);
    box(x, 0.712, 0.625, 0.228, 0.02, 0.094, paper);
    glassCover(panes, r, x, 0.561, 0.857, 0.488, 0.668, 0.168);
  }
  box(1.243, 1.287, 0.317, 1.192, 0.681, 0.04, silver);
  box(1.243, 1.287, 0.346, 1.142, 0.629, 0.023, 0xd1ae70);
  kit.sign(r.x + 1.243, 1.4, r.z + 0.362, 1.06, 0.168, ["115 лет МИТХТ"], {
    color: "#5c422c",
    relief: false,
    resolution: 512,
  });
  // Two spreading standards in one floor stand.
  round(-1.119, 0.026, 0.598, 0.201, 0.047, dark);
  for (const s of [-1, 1]) {
    const x = -1.118 + s * 0.366;
    beam([-1.119, 0.026, 0.593], [x, 2.106, 0.598], 0.029, walnut);
    for (let i = 0; i < 7; i++) {
      const dz = 0.589 + i * 0.046,
        h = (s > 0 ? 1.292 : 1.602) + Math.sin(i * 0.72) * 0.119;
      const color =
        s > 0
          ? i === 4
            ? 0x2d5196
            : i % 2
              ? 0xe3dbc4
              : porcelain
          : i === 5
            ? brass
            : i % 2
              ? 0x7d1b32
              : red;
      const shift = (i - 1) * 0.067;
      box(
        x - s * shift * 0.57,
        2.025 - h / 2,
        dz,
        0.085,
        h,
        0.057,
        color,
        0.171,
        "stone",
        (-s * shift) / h,
      );
    }
    round(x, 2.104, 0.597, 0.034, 0.114, brass);
  }
  const clock = r.entry[0] - r.x + 0.339;
  box(clock - 0.566, 2.232, 4.954, 0.714, 0.232, 0.057, 0xcacbc6);
  dot(clock, 2.232, 4.954, 0.134, oak, Math.PI, 0.043);
  dot(clock, 2.232, 4.923, 0.114, porcelain, Math.PI, 0.026);
  beam([clock - 0.054, 2.184, 4.903], [clock, 2.232, 4.903], 0.011, ink);
  beam([clock, 2.232, 4.903], [clock + 0.065, 2.269, 4.903], 0.009, ink);
}

export function museumInterior(kit, floor, tile) {
  const panes = glassPanels(),
    ids = [];
  for (const r of museumHalls) {
    if (!visible(floor, r)) continue;
    ids.push(r.id);
    perimeter(kit, panes, r);
    windows(kit, r);
    // Keep an open threshold below the real lintel. The room-side banner
    // and clock need a backing even when the remaining walls are cut away.
    const [doorX, doorZ] = r.entry,
      cream = 0xefe9db;
    for (const s of [-1, 1]) {
      kit.box(doorX + s * 0.531, 0.91, doorZ, 0.145, 1.82, 0.16, cream);
      kit.box(doorX + s * 0.659, 1.588, doorZ, 0.181, 1.014, 0.146, cream);
    }
    kit.box(doorX, 2.117, doorZ, 1.861, 0.605, 0.155, cream);
    if (r.history) history(kit, panes, r);
    else exhibition(kit, panes, r);
    const x = r.x + (r.history ? -0.856 : 0.649),
      z = r.z + (r.history ? 4.637 : 4.869);
    kit.box(x, 0.196, z, 0.184, 0.333, 0.181, red);
    kit.round(x, 0.269, z, 0.065, 0.341, 0xc93425);
    kit.box(x, 0.449, z, 0.124, 0.026, 0.044, ink);
  }
  if (ids.length)
    tile(ids, { parquet: true, tint: 0xffdfae, dark: 0xaa8464, repeat: 1.657 });
  return { ids, glass: panes.finish() };
}

// Small monochrome architectural silhouettes on the frosted film. Drawn
// from basic forms, without a photographic texture or captions.
function silhouettes(ctx, width, height) {
  ctx.scale(width / 1200, height / 160);
  const draw = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(i * 200 + 100, 104 + (i % 2) * 15);
    const grey = "#666674",
      mid = "#9e9aa4",
      ivory = "#dadce1";
    const n = [2, 4, 3, 2, 4, 3][i],
      w = i === 3 ? 137 : 152,
      h = n * 16;
    draw(mid, -w / 2, -h, w, h);
    for (let j = 0; j < n; j++) {
      draw(grey, -w / 2, -h + 16 * j - 2, w, 2);
      for (let k = 0; k < 11; k++)
        draw(grey, -w / 2 + 5 + (k * (w - 17)) / 10, -h + 16 * j + 2, 7, 10);
    }
    draw(grey, -w / 2 - 4, -3, w + 8, 4);
    const e = i === 3 ? 20 : 6;
    draw(ivory, -25, -h - e, 50, h + e - 5);
    draw(grey, -21, -h - e, 42, h + e - 6);
    for (let k = 0; k < 4; k++) draw(ivory, -19 + k * 11, -h - e, 4, h + e - 5);
    ctx.beginPath();
    ctx.moveTo(-31, -h - e);
    if (i === 3) ctx.quadraticCurveTo(0, -h - e - 42, 31, -h - e);
    else ctx.lineTo(0, -h - e - 16);
    ctx.lineTo(31, -h - e);
    ctx.fillStyle = grey;
    ctx.fill();
    draw(ivory, -29, -h - e, 58, 4);
    ctx.restore();
  }
}
