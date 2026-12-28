import { altairGround } from "../data/altair-fixtures.js";
import { glassPanels } from "./itht-museum.js";
import { localFrame, ink, porcelain, iron } from "./interior-furniture.js";
import { cupboard, fixtureFrame, labFixturesPlan } from "./lab-furniture.js";

const end = [-1, 1],
  half = Math.PI / 2;
const steel = 0x9ca6ac,
  grey = 0x626e76,
  ash = 0xb9b7ac,
  white = 0xe6e5df;
const red = 0xc9382c,
  yellow = 0xf5c319,
  blue = 0x254790,
  black = 0x22272d;
const shown = (f) =>
  f?.altairRooms && f.level === 1
    ? altairGround.filter((r) =>
        f.polygons.some((p) => p.id === r.id && p.altairIdentity),
      )
    : [];
export function altairLabPlan(f) {
  const rows = shown(f);
  if (!rows.length) return null;
  const lines = labFixturesPlan(
    rows
      .flatMap((r) => r.fixtures)
      .filter((a) => !["sphere", "fence"].includes(a.type)),
  );
  for (const { fixtures } of rows)
    for (const { x, z, u, v, type, index } of fixtures) {
      const line = (a, b, c, d) => lines.push(a, 0.14, b, c, 0.14, d);
      if (type === "console") {
        const a = index * half,
          c = Math.cos(a),
          s = Math.sin(a);
        const point = ([p, q]) => [
          (x + u) / 2 + p * c + q * s,
          (z + v) / 2 - p * s + q * c,
        ];
        const pts = [
          [-0.574, 0.291],
          [-0.206, 0.462],
          [0.206, 0.462],
          [0.574, 0.291],
        ].map(point);
        for (let i = 1; i < pts.length; i++) line(...pts[i - 1], ...pts[i]);
      } else if (type === "fence" || type === "sphere") {
        const n = type === "fence" ? 6 : 24;
        const point = (i) => [
          (x + u + (u - x) * Math.cos((2 * Math.PI * i) / n)) / 2,
          (z + v + (v - z) * Math.sin((2 * Math.PI * i) / n)) / 2,
        ];
        for (let i = 0; i < n; i++) line(...point(i), ...point(i + 1));
      } else if (type === "shelves" || type === "components") {
        if (u - x > v - z) line(x, (z + v) * 0.5, u, (z + v) * 0.5);
        else line((x + u) * 0.5, z, (x + u) * 0.5, v);
      }
    }
  return lines;
}
export function altairPane(kit, props, panes, { a, b, altairGlass: type }) {
  const x = (a[0] + b[0]) / 2,
    z = (a[1] + b[1]) / 2;
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]),
    w = Math.hypot(b[1] - a[1], b[0] - a[0]);
  const { box } = localFrame(kit, x, z, angle),
    near = localFrame(props, x, z, angle);
  const outside = type === "window",
    service = type === "leaf" || type === "side";
  const sill = outside ? 0.744 : type === "interior" ? 0.872 : 0.062;
  const columns = Math.max(1, Math.round(w / (outside ? 1.526 : 1.168)));
  const high = outside ? 2.16 : 2.106;
  panes.front(x, z, angle, w, sill, high);
  box(0, high, 0, w, 0.055, 0.078, white);
  box(0, sill + 0.017, 0, w, 0.036, outside ? 0.233 : 0.079, white);
  for (let i = 0; i <= columns; i++)
    box(
      w * (i / columns - 0.5),
      (sill + high) / 2,
      0,
      i === 0 || i === columns ? 0.045 : 0.032,
      high - sill,
      0.071,
      white,
    );
  if (outside) {
    for (let i = 0; i < columns; i++) {
      const u = w * ((i + 0.5) / columns - 0.5);
      near.box(u, 1.444, 0, 0.026, 1.378, 0.04, white);
      // Half-drawn vertical blinds. Keep the centre clear.
      for (let k = 0; k < 4; k++)
        near.box(
          u - (w / columns) * 0.456 + 0.083 * k,
          1.497,
          0.065,
          0.092,
          1.31,
          0.009,
          k % 2 ? white : 0xced0c5,
          -0.51,
        );
    }
    if (z > 1 && x < -87 && z < 12 && w > 2 && a[0] < -95.97 && a[1] > 1.95) {
      // The angled stripe design on the blinds is visible from both
      // ends of the first two lecture sections.
      for (let i = 0; i < columns; i++) {
        const s = i % 2 ? 1 : -1,
          k = (w * (i + 0.5 - columns / 2)) / columns;
        near.box(
          k,
          1.421,
          0.11,
          0.182,
          1.537,
          0.012,
          i % 3 === 0 ? 0xad3f47 : 0x344c92,
          0,
          "stone",
          s * 0.574,
        );
      }
    }
  } else if (type === "mosaic") {
    box(0, 0.462, 0, w, 0.754, 0.033, 0xdee0e1);
    const cell = w / columns;
    if (cell > 0.58)
      for (let i = 0; i < columns; i++) {
        const s = i % 2 ? 1 : -1,
          k = (w * (i + 0.5 - columns / 2)) / columns;
        near.box(
          k,
          0.398,
          0,
          cell * 0.71,
          0.387,
          0.039,
          0x415097,
          0,
          "stone",
          s * 0.515,
        );
        near.box(
          k,
          0.459,
          0,
          cell * 0.8,
          0.047,
          0.044,
          0x9a353e,
          0,
          "stone",
          -s * 0.57,
        );
        if (i % 3 === 1)
          near.box(
            k - 0.209,
            0.58,
            0,
            0.172,
            0.158,
            0.048,
            0xe3bb35,
            0,
            "stone",
            0.73,
          );
      }
    near.box(0, 1.057, 0, w, 0.032, 0.048, white);
  } else if (type === "frosted") {
    box(0, 0.481, 0, w, 0.794, 0.02, 0xd4d8d6);
    near.box(0, 1.18, 0, w, 0.02, 0.034, porcelain);
    for (let i = -w / 2 + 0.088; i < w / 2 - 0.06; i += 0.237)
      near.box(i, 0.716, 0, 0.037, 0.037, 0.026, 0xa6b2b4, 0, "stone", 0.74);
  } else if (service) {
    box(0, 0.367, 0, w, 0.537, 0.029, white);
    if (type === "leaf") {
      box(0, 1.284, 0.014, 0.134, 0.134, 0.027, yellow);
      box(0.376, 1.073, 0.022, 0.027, 0.454, 0.043, grey);
    }
  }
}
function wing(kit, props, f) {
  const { box, sign } = kit;
  // The strips follow the axis of each narrow hall. They stop before
  // the doors. Do not infer a continuous tactile route through the labs.
  for (const [x, z, length, angle] of [
    [-71.763, -2.548, 10.22, -0.008],
    [-88.219, -3.04, 10.498, 0.007],
  ]) {
    const q = localFrame(kit, x, z, angle);
    for (const s of [-1, 0, 1])
      q.box(s * 0.053, 0.009, 0, 0.037, 0.012, length, 0xf5d629);
    for (const s of end)
      q.box(0, 0.009, (s * length) / 2, 0.281, 0.012, 0.327, 0xf5d629);
    for (let i = 0; i < 8; i++) {
      const u = (i % 2 === 0 ? 1 : -1) * 0.579,
        v = length * (i / 8 - 0.446);
      q.box(u, 0.007, v, i % 3 === 0 ? 0.524 : 0.26, 0.008, 0.267, 0x939496);
    }
  }
  box(-71.168, 0.01, 2.526, 0.664, 0.012, 0.154, 0xf5d629);
  // The printed plaque is mounted beside the opening. Nothing across
  // the threshold hides the path, even if the room label is deselected.
  for (const [x, z, a, n, c] of [
    [-81.024, 2.112, 0, "101", "#204481"],
    [-89.736, 4.217, Math.PI, "102", "#338042"],
    [-93.889, 4.247, Math.PI, "103", "#338042"],
    [-89.194, -0.532, half, "104", "#338042"],
    [-89.179, -3.271, half, "105", "#338042"],
    [-70.864, 1.783, -half, "108", "#bc7e25"],
  ]) {
    box(x, 1.059, z, 0.402, 0.262, 0.023, parseInt(c.slice(1), 16), a);
    sign(
      x + 0.014 * Math.sin(a),
      1.07,
      z + 0.014 * Math.cos(a),
      0.377,
      0.204,
      [n],
      { angle: a, background: c, color: "#ffffff", resolution: 128 },
    );
  }
  for (const ref of [
    "altair-101",
    "233",
    "241",
    "229",
    "235",
    "230",
    "237",
    "226",
    "227",
    "239",
    "236",
  ]) {
    const d = f.doors.find((d) => d.id === f.id + "-door-" + ref);
    if (!d) continue;
    const [x, z] = d.a.map((v, i) => (v + d.b[i]) * 0.5),
      angle = -Math.atan2(d.b[1] - d.a[1], d.b[0] - d.a[0]);
    const frame = localFrame(kit, x, z, angle);
    const w = Math.hypot(d.b[1] - d.a[1], d.b[0] - d.a[0]);
    const glass = ref === "233" || ref === "241" || ref === "230";
    frame.box(0, 2.067, 0, w, 0.077, 0.122, glass ? porcelain : grey);
    for (const k of end)
      frame.box(
        k * (w / 2 - 0.019),
        1.053,
        0,
        0.042,
        2.022,
        0.134,
        glass ? white : steel,
      );
  }
}
// Silhouettes and distinctive colours of the VR rigs in views 2–7,
// simplified at the scale of a walking map.
function seat({ box, beam }, x, z, color, base = 0.417) {
  box(x, base, z, 0.467, 0.131, 0.446, color);
  box(x, base + 0.061, z, 0.387, 0.058, 0.361, black);
  box(x, base + 0.362, z - 0.232, 0.421, 0.693, 0.099, color);
  box(x, base + 0.351, z - 0.176, 0.295, 0.547, 0.067, black);
  box(x, base + 0.753, z - 0.252, 0.273, 0.164, 0.13, color);
  for (const a of end)
    beam(
      [x + 0.191 * a, base + 0.177, z - 0.156],
      [x + 0.212 * a, base + 0.601, z - 0.128],
      0.071,
      color,
    );
}
function simulator(kit, props, p, room) {
  const { x, z, u, v, type, index } = p;
  const q = fixtureFrame(kit, p, room.point, 0, (index || 0) * half);
  const { w, d, box, beam, round } = q;
  const near = localFrame(props, (x + u) / 2, (z + v) / 2, (index || 0) * half);
  if (type === "projection") {
    box(0, 1.266, 0, w, 1.448, 0.121, black);
    box(0, 1.266, 0.064, w - 0.083, 1.37, 0.024, 0x31343b);
    box(0, 0.036, 1.187, w, 0.029, 2.178, 0xe9e9df);
  } else if (type === "kiosk") {
    box(0, 0.048, 0, w - 0.047, 0.068, d, ink);
    box(0, 0.546, 0, w * 0.569, 1.072, d * 0.58, white);
    box(0, 1.232, 0, w, 0.543, 0.124, black);
    box(0, 1.232, 0.068, w - 0.089, 0.474, 0.033, blue);
    near.box(0, 1.304, 0.086, w * 0.582, 0.03, 0.008, white);
  } else if (type === "sphere") {
    q.sphere(0, 1.019, 0, 0.862, 0xffd621);
    round(0, 0.114, 0, 0.425, 0.195, iron);
    for (const a of end) {
      beam([0, 0.233, a * 0.545], [0, 1.907, a * 0.428], 0.051, grey);
      for (let i = -2; i < 3; i++) {
        const t = i * 0.368,
          j = t - 0.174,
          k = t + 0.174;
        for (const s of end)
          beam(
            [j, 0.429 + s * 0.332, a * 0.996],
            [k, 0.429 - s * 0.332, a * 0.996],
            0.037,
            yellow,
          );
      }
    }
    box(0, 1.896, 0, 0.136, 0.092, 0.883, black);
  } else if (type === "harness") {
    round(0, 0.075, 0, 0.713, 0.129, ink);
    round(0, 0.159, 0, 0.545, 0.064, black);
    for (const a of end) {
      beam([a * 0.647, 0.046, 0], [a * 0.433, 1.958, 0], 0.084, 0x353c44);
      beam([a * 0.433, 1.958, 0], [0, 2.064, 0], 0.082, grey);
      near.box(a * 0.142, 1.465, 0, 0.029, 1.138, 0.061, black);
    }
    round(0, 0.983, 0, 0.263, 0.085, ink);
    box(0, 1.96, 0, 0.166, 0.116, 0.255, blue);
  } else if (type === "fence") {
    const point = (i, y) => [
      Math.cos((i * Math.PI) / 3) * 1.153,
      y,
      Math.sin((i * Math.PI) / 3) * 1.167,
    ];
    for (let i = 0; i < 6; i++) {
      beam(point(i, 0.031), point(i, 0.973), 0.054, black);
      beam(point(i, 0.94), point(i + 1, 0.94), 0.046, black);
      if (i === 1) continue;
      beam(point(i, 0.39), point(i + 1, 0.39), 0.035, grey);
    }
    round(0, 0.079, 0, 0.684, 0.126, iron);
    round(0, 0.24, 0, 0.178, 0.255, black);
    seat(q, 0, 0.084, red);
  } else if (type === "motion") {
    box(0, 0.094, 0, w * 0.906, 0.159, d * 0.83, ink);
    for (const a of end) {
      const k = 0.511 * a;
      box(k, 0.176, 0, 0.836, 0.034, d * 0.69, 0x3070d5);
      seat(q, k, 0.162, blue);
      for (const b of end)
        beam(
          [k + b * 0.189, 0.228, 0.029],
          [k + b * 0.21, 0.996, -0.243],
          0.051,
          white,
        );
    }
  } else if (type === "racer") {
    box(0, 0.117, 0, w * 0.776, 0.189, d * 0.897, black);
    for (const a of end) {
      beam([0.419 * a, 0.214, -0.624], [a * 0.394, 0.894, 0.285], 0.055, red);
      beam([0.419 * a, 0.219, 0.55], [0.394 * a, 0.894, 0.285], 0.059, red);
    }
    seat(q, 0, -0.222, red);
    box(0, 0.916, 0.285, 0.87, 0.083, 0.167, black);
    box(0, 1.224, 0.476, 0.79, 0.434, 0.062, black);
    box(0, 1.221, 0.438, 0.728, 0.377, 0.021, 0x28528b);
  } else {
    box(0, 0.735, 0, w, 0.063, d, white);
    if (type === "podium") {
      box(0, 0.344, 0, w - 0.041, 0.684, d - 0.046, red);
      box(0, 0.424, 0.5 * d, w * 0.756, 0.475, 0.027, porcelain);
    } else
      for (const s of end)
        box(s * (w / 2 - 0.143), 0.355, 0, 0.084, 0.701, d * 0.838, grey);
    box(0, 0.854, 0, 0.274, 0.184, 0.185, ink);
    near.box(0, 0.913, 0.09, 0.158, 0.067, 0.039, 0x3866b4);
  }
}

export function altairPier(kit, x, z, w, d) {
  kit.box(x, 0.522, z, w, 1.043, d, 0xbfbcb4);
  kit.box(x, 1.573, z, w - 0.025, 1.057, d - 0.025, porcelain);
  kit.box(x, 0.071, z, w + 0.007, 0.141, d + 0.007, grey);
}
function experiment(kit, props, p, room, panes) {
  const { x, z, u, v, type, index } = p;
  const angle = (index ?? (u - x < v - z ? 1 : 0)) * half;
  const q = fixtureFrame(kit, p, room.point, 0, angle);
  const { w, d, box, beam } = q;
  const near = localFrame(props, (x + u) / 2, (z + v) / 2, angle);
  if (type === "console") return programmingSeat(q, near);
  if (type === "drawers") {
    cupboard(q, 1.31, 1, blue, false);
    for (let i = 0; i < 8; i++) {
      near.box(0, 0.222 + i * 0.133, d / 2, w - 0.035, 0.095, 0.037, 0x243b84);
      for (const s of end)
        near.box(
          w * 0.208 * s,
          0.222 + i * 0.133,
          d / 2 + 0.011,
          0.115,
          0.045,
          0.026,
          porcelain,
        );
    }
    return;
  }
  if (type === "flip") {
    box(0, 1.183, 0, w, 0.835, 0.068, white);
    for (const s of end) {
      box(s * (w / 2 - 0.061), 0.41, 0, 0.027, 0.805, 0.045, grey);
      near.box(s * (w / 2 - 0.061), 0.049, 0, 0.033, 0.036, d - 0.016, grey);
    }
    return;
  }
  if (type === "sideGlass" || type === "endGlass") {
    altairPane(kit, props, panes, {
      a: [x, z],
      b: type === "sideGlass" ? [x, v] : [u, z],
      altairGlass: "frosted",
    });
    return;
  }
  if (type === "yellow" || type === "storage" || type === "incubators") {
    const h = type === "yellow" ? 1.063 : 1.858;
    cupboard(
      q,
      h,
      Math.max(1, Math.round(w / 0.52)),
      type === "yellow" ? yellow : white,
      true,
    );
    if (type === "incubators")
      for (const a of end)
        box(a * w * 0.244, 1.221, d / 2, w * 0.396, 0.659, 0.044, 0x54636a);
    return;
  }
  if (type === "monitor") {
    box(0, 1.315, 0, w, 0.867, d - 0.04, black);
    for (const a of end)
      box(0, 1.309, a * (d / 2 - 0.022), w - 0.072, 0.788, 0.017, 0x253546);
    return;
  }
  if (type === "coats") {
    box(0, 1.719, 0, w, 0.035, 0.035, steel);
    for (const a of end) {
      box(a * (w / 2 - 0.037), 0.857, 0, 0.043, 1.704, 0.051, grey);
      box(a * (w / 2 - 0.037), 0.037, 0, 0.088, 0.061, d, grey);
    }
    for (let i = 0; i < 6; i++) {
      const c = ((i - 2.5) * w) / 6.64;
      near.box(
        c,
        1.003,
        0,
        0.198,
        1.167,
        0.316,
        i % 2 ? white : porcelain,
        0.21,
      );
      near.box(c, 1.597, 0, 0.023, 0.264, 0.039, grey);
    }
    return;
  }
  if (type === "desks") {
    box(0, 0.723, -0.176, w, 0.057, d - 0.412, 0xe3e1d7);
    for (let i = 0; i < 3; i++) {
      const k = (w * (i - 1)) / 3;
      near.box(k, 0.968, -0.342, 0.502, 0.338, 0.043, black);
      near.box(k, 0.968, -0.312, 0.447, 0.27, 0.019, 0x3e5366);
      near.box(k, 0.771, -0.114, 0.389, 0.025, 0.146, iron);
      near.box(k, 0.415, 0.239, 0.382, 0.037, 0.347, ash);
      near.box(k, 0.629, 0.395, 0.37, 0.391, 0.052, 0xe27637);
      near.box(k, 0.215, 0.239, 0.049, 0.428, 0.059, iron);
      near.box(k - w / 6 + 0.052, 0.362, -0.156, 0.069, 0.711, d - 0.53, steel);
    }
    box(w / 2 - 0.042, 0.359, -0.156, 0.064, 0.709, d - 0.532, steel);
    return;
  }
  const raised =
    type === "shelves" ||
    type === "electronics" ||
    type === "components" ||
    type === "extractors";
  const closed = ["wash", "bath", "stills", "bench", "hood"].includes(type);
  if (closed)
    cupboard({ box: near.box, w, d }, 0.767, Math.ceil(w / 0.542), white);
  else
    for (const a of end)
      box(a * (w / 2 - 0.076), 0.369, 0, 0.061, 0.743, d - 0.087, steel);
  box(0, 0.721, 0, w, 0.095, d - 0.015, steel);
  box(0, 0.79, 0, w, 0.064, d, porcelain);
  if (raised) {
    const r = type === "electronics" || type === "extractors" ? -0.238 : 0;
    const shelf = type === "shelves" ? 0.356 : 0.247;
    for (const a of end)
      box(a * (w / 2 - 0.05), 1.209, r, 0.031, 0.883, 0.041, steel);
    box(0, 1.587, r, w, 0.036, shelf, white);
    near.box(0, 1.549, r, w - 0.211, 0.037, 0.044, 0xffefb5);
  }
  if (type === "chess") {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const a = i * 0.078 - 0.227,
          b = j * 0.078 - 0.267;
        near.box(
          a,
          0.832,
          b,
          0.078,
          0.018,
          0.078,
          (i + j) % 2 ? porcelain : black,
        );
        if (j < 2 || j > 5)
          near.box(
            a,
            0.879,
            b,
            0.049,
            j === 1 || j === 6 ? 0.074 : 0.12,
            0.05,
            j < 2 ? blue : red,
          );
      }
    for (const s of end)
      near.box(s * 0.891, 0.862, 0.031, 0.395, 0.101, 0.413, steel);
    return;
  }
  if (type === "printerBank") {
    const count = Math.floor(w / 0.553);
    for (let i = 0; i < count; i++) {
      const t = w * ((i + 0.5) / count - 0.5);
      box(t, 1.054, 0, 0.439, 0.459, 0.386, iron);
      near.box(t, 1.055, 0.186, 0.347, 0.365, 0.039, 0x304459);
      near.box(t, 1.063, 0.206, 0.289, 0.027, 0.014, steel);
      near.box(t, 1.09, 0.218, 0.048, 0.111, 0.023, black);
      near.box(t, 1.266, 0.201, 0.073, 0.021, 0.022, white);
    }
    return;
  }
  const count = Math.max(
    1,
    Math.floor(w / (type === "microscopes" ? 0.46 : 1.04)),
  );
  if (type === "extractors") {
    box(0, 2.013, -0.273, w, 0.136, 0.154, steel);
    for (let i = 0; i < count; i++) {
      const t = w * ((i + 0.5) / count - 0.5),
        orange = 0xeb7f24;
      const a = [t + 0.176, 2.004, -0.256],
        b = [t - 0.232, 1.693, 0.01],
        c = [t - 0.011, 1.365, 0.143];
      beam(a, b, 0.113, orange);
      beam(b, c, 0.111, orange);
      near.box(...b, 0.134, 0.135, 0.134, grey);
      near.box(t - 0.024, 1.335, 0.143, 0.199, 0.071, 0.168, black);
    }
  }
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5 - count / 2) * (w / count);
    if (type === "microscopes") {
      for (const s of end) {
        near.box(t, 0.854, s * 0.274, 0.176, 0.065, 0.187, grey);
        beam([t, 0.853, s * 0.215], [t, 1.039, s * 0.259], 0.065, white);
        near.box(t, 1.035, s * 0.271, 0.172, 0.028, 0.143, ink);
        beam([t, 1.15, s * 0.308], [t, 1.227, s * 0.377], 0.033, black);
        near.box(t, 1.129, s * 0.29, 0.086, 0.093, 0.106, grey);
      }
    } else if (
      ["electronics", "junior", "extractors", "control"].includes(type)
    ) {
      if (type !== "junior") {
        near.box(t, 0.217, d / 2 - 0.153, 0.054, 0.371, 0.052, iron);
        near.box(
          t,
          0.425,
          d / 2 - 0.153,
          0.282,
          0.076,
          0.238,
          type === "control" ? blue : black,
        );
        near.box(t, 0.064, d / 2 - 0.153, 0.281, 0.05, 0.187, grey);
      }
      near.box(t, 0.994, -0.164, 0.327, 0.055, 0.244, grey);
      near.box(t, 1.121, -0.152, 0.526, 0.338, 0.057, black);
      near.box(t, 1.121, -0.116, 0.476, 0.287, 0.022, i % 2 ? 0x2d538e : ink);
      near.box(t, 0.918, -0.157, 0.034, 0.176, 0.037, black);
      near.box(t, 0.84, 0.098, 0.376, 0.018, 0.14, iron);
      near.box(t + 0.344, 0.947, 0.057, 0.168, 0.246, 0.197, ash);
      near.box(t + 0.344, 0.981, 0.157, 0.119, 0.084, 0.013, 0x364d65);
    } else if (type === "hood") {
      box(t, 1.474, -0.263, w / count - 0.06, 1.193, 0.168, white);
      box(t, 1.714, 0, w / count - 0.07, 0.42, d - 0.04, white);
      box(t, 1.349, -0.044, w / count - 0.171, 0.285, 0.085, 0xabc0c3);
      near.box(t, 1.561, d * 0.485, w / count - 0.202, 0.044, 0.026, grey);
      near.box(t + 0.242, 1.636, d * 0.491, 0.082, 0.054, 0.03, yellow);
    } else if (type === "components") {
      for (const k of end)
        near.box(
          t + 0.155 * k,
          0.881,
          0,
          0.281,
          0.119,
          0.417,
          k > 0 ? 0x85969c : ink,
        );
    } else {
      const h = 0.216 + (i % 3) * 0.06;
      near.box(
        t,
        h / 2 + 0.817,
        -0.088,
        0.382,
        h,
        0.312,
        i % 2 ? 0xadbcc5 : white,
      );
      near.box(
        t,
        0.827 + h * 0.58,
        0.078,
        0.249,
        h * 0.574,
        0.024,
        i % 2 ? ink : 0x44699c,
      );
      near.box(t - 0.135, 0.842, 0.183, 0.291, 0.045, 0.133, 0x618fba);
      if (type === "wash" || type === "stills") {
        near.box(t + 0.336, 1.011, -0.091, 0.028, 0.37, 0.024, steel);
        near.box(t + 0.336, 1.181, 0.026, 0.031, 0.027, 0.24, steel);
      }
    }
  }
}
export function altairLabs(kit, f, tile, details, finishes) {
  const rows = shown(f);
  if (!rows.length) return [];
  const panes = glassPanels("Альтаир · перегородки и окна");
  const props = details.fittings();
  for (const w of f.walls || [])
    if (w.altairGlass) altairPane(kit, props, panes, w);
  if (rows.includes(altairGround[0])) wing(kit, props, f);
  for (const r of rows) {
    const vr = r === altairGround[0];
    if (r.id === "v-86-floor1-area-381") codingWall(kit, props);
    for (const p of r.fixtures) {
      if (p.type === "pier")
        altairPier(kit, (p.x + p.u) / 2, (p.z + p.v) / 2, p.u - p.x, p.v - p.z);
      else if (vr) simulator(kit, props, p, r);
      else experiment(kit, props, p, r, panes);
    }
  }
  const ids = rows.map((r) => r.id);
  tile(ids, { tint: 0xd9d8d1, repeat: 2.33 });
  const glass = panes.finish();
  if (glass) finishes.push(glass);
  return ids;
}

// In 59–62 the south door is double. At the east wall a single closed leaf
// and printed blinds are visible. No connection to the adjoining area is known.
function codingWall(kit, props) {
  const { box, sign } = kit;
  box(-90.137, 1.052, -11.983, 0.347, 0.314, 0.03, blue);
  const q = localFrame(kit, -82.299, -13.513, -half);
  q.box(0, 1.016, 0, 0.812, 2.025, 0.045, 0x808a94);
  q.box(0, 2.047, 0, 0.856, 0.068, 0.064, grey);
  q.box(-0.313, 1.01, 0.047, 0.125, 0.024, 0.044, iron);
  for (const s of end) q.box(0.419 * s, 1.034, 0, 0.04, 2.061, 0.068, grey);
  const blinds = localFrame(props, -82.31, -19.502, -half);
  blinds.box(0, 1.504, 0, 3.892, 1.239, 0.054, porcelain);
  blinds.box(0, 0.874, 0, 4, 0.065, 0.185, white);
  for (let i = 0; i < 27; i++) {
    const t = (i - 13) * 0.141;
    blinds.box(t, 1.517, 0.038, 0.014, 1.184, 0.015, ash);
    for (let k = 0; k < 1 + Math.round(2 * Math.sin(i * 0.155) ** 2); k++) {
      blinds.box(
        t + 0.051,
        0.991 + k * 0.114,
        0.049,
        0.048,
        0.067,
        0.017,
        0x3e77ac,
        0,
        "stone",
        i % 2 ? 0.61 : -0.61,
      );
    }
  }
  for (const [z, name] of [
    [-12.957, "Яндекс Лицей"],
    [-13.918, "IT ШКОЛА SAMSUNG"],
  ]) {
    box(-91.728, 1.019, z, 0.761, 0.271, 0.026, porcelain, half);
    sign(-91.705, 1.022, z, 0.714, 0.13, [name], {
      angle: half,
      background: "#efefec",
      color: "#264678",
      resolution: 256,
    });
  }
}
// Built from short sections along the back of the seat. The three
// red backs of the monitors face the aisle. The screens face the user.
function programmingSeat(q, near) {
  const { box, beam } = q;
  box(0, 0.112, -0.071, 0.538, 0.211, 1.139, iron);
  near.box(0, 0.268, -0.167, 0.299, 0.168, 0.325, black);
  box(0, 0.434, -0.162, 0.446, 0.113, 0.455, red);
  box(0, 0.735, -0.391, 0.412, 0.608, 0.088, red);
  near.box(0, 0.43, -0.158, 0.346, 0.13, 0.397, black);
  near.box(0, 0.746, -0.357, 0.321, 0.567, 0.097, black);
  near.box(0, 1.035, -0.412, 0.244, 0.193, 0.126, iron);
  const pts = [
    [0, 0.252, -0.531],
    [0, 0.91, -0.607],
    [0, 1.267, -0.556],
    [0, 1.554, -0.362],
    [0, 1.667, -0.109],
    [0, 1.626, 0.182],
    [0, 1.441, 0.381],
    [0, 1.281, 0.458],
  ];
  for (let i = 1; i < pts.length; i++) beam(pts[i - 1], pts[i], 0.091, black);
  near.box(0, 0.747, 0.26, 0.671, 0.047, 0.264, iron);
  near.box(0, 0.791, 0.236, 0.361, 0.031, 0.123, black);
  near.box(0, 0.639, 0.202, 0.093, 0.239, 0.117, grey);
  for (const s of [-1, 0, 1]) {
    const t = -s * 0.473;
    const z = s ? 0.38 : 0.47;
    box(s * 0.387, 1.144, z, 0.412, 0.343, 0.066, iron, -t);
    near.box(
      s * 0.387 + s * 0.018,
      1.144,
      z + 0.029,
      0.398,
      0.303,
      0.026,
      red,
      -t,
    );
    near.box(
      s * 0.387 - s * 0.018,
      1.144,
      z - 0.032,
      0.385,
      0.293,
      0.016,
      0x111726,
      -t,
    );
  }
  near.box(0, 1.151, 0.516, 0.092, 0.098, 0.012, white, 0, "stone", 0.78);
}
