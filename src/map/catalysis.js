// ITHT 145–158. The double-height lab is shown as a cutaway below the
// next sheet. Two flights, an offset landing, a second platform and a
// separate lower service run. No visual or routable link to С-317.
import { planFixture } from "./equipment-plan.js";
import {
  catalysisRooms,
  catalysisDoors,
  catalysisSteps,
  catHall,
} from "../data/catalysis.js";
import { localFrame, iron, ink, porcelain } from "./interior-furniture.js";
import {
  fixtureFrame,
  cupboard,
  labFixturesPlan,
  table,
  reveal,
} from "./lab-furniture.js";
const blue = 0x70a7c7,
  shade = 0x446986,
  rail = 0x873f32,
  dark = 0x372c2d,
  steel = 0xa7b0b7,
  trim = 0xe6e5df,
  glass = 0x95b6c8,
  red = 0xb34536,
  oak = 0xb77f48,
  ice = 0xe1e7eb,
  navy = 0x264470;
const visible = (f) =>
  f.catalysis && f.polygons.some((p) => p.catalysis && p.id === catHall);
const hall = catalysisRooms[0];
function catalysisTurn({ type, index: i }) {
  const turn = Math.PI / 2;
  return type === "meter" && !i
    ? turn
    : ["case", "base"].includes(type)
      ? -turn
      : type === "sink"
        ? Math.PI
        : type === "blue" || type === "island" || (type === "desk" && i === 4)
          ? turn
          : 0;
}
// The upper gallery has no separate route. Only instruments and desks
// on the lower floor belong here.
export function catalysisDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const p of hall.fixtures) {
    const { type, index } = p;
    const { rect, monitor, w, d, line } = planFixture(
      lines,
      hall,
      p,
      catalysisTurn(p),
    );
    if (type === "desk" && index !== 4) {
      if (index !== 3) monitor(0, -0.071, 0.323, 0.154, 0.275, 0.112);
    } else if (type === "island" || type === "desk") {
      const side = type === "island",
        n = side ? 4 : 3;
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5 - n / 2) * (w - 0.113)) / n;
        if (j === 1 || (!side && j === 2))
          monitor(x, 0, 0.323, side ? -0.154 : 0.154, 0.275, 0.112);
        else rect(x, 0, 0.354, d * 0.621);
      }
    } else if (type === "sink") {
      for (const x of [0, w * 0.33]) rect(x, 0.018, w * 0.295, d * 0.71);
    } else if (type === "rig" || type === "blue") {
      const n = type === "blue" ? 4 : 3;
      for (let i = 0; i < n; i++)
        rect(((i + 0.5 - n / 2) * (w - 0.206)) / n, 0.087, 0.089, 0.112);
    } else if (type === "stand") {
      for (let i = -3; i <= 3; i++) rect(i * 0.24, 0.06, 0.147, 0.083);
    } else if (type === "meter") {
      const n = index ? 2 : 3;
      for (let i = 1; i < n; i++)
        line(w * (i / n - 0.5), -d / 2, w * (i / n - 0.5), d / 2);
    } else if (type === "chair") rect(0, 0, 0.294, 0.272);
  }
  return lines;
}
export function catalysisPlan(f) {
  if (!visible(f)) return null;
  const lines = labFixturesPlan(
    hall.fixtures.filter(
      (o) => !["chair", "underFrame", "steps"].includes(o.type),
    ),
  );
  const line = (x, z, u, v) => {
    const a = hall.point([x, z]),
      b = hall.point([u, v]);
    lines.push(a[0], 0.14, a[1], b[0], 0.14, b[1]);
  };
  // Show the ground flight, not an upstairs direction in the plan.
  const {
    start: [x, , z],
    end: [u],
    width,
    risers,
  } = catalysisSteps.flights[0];
  for (const d of [-width / 2, width / 2]) line(x, z + d, u, z + d);
  for (let i = 0; i <= risers; i++) {
    const k = x + ((u - x) * i) / risers;
    line(k, z - width / 2, k, z + width / 2);
  }
  return lines;
}

// Keep the actual voids between the stringers: an inclined block would
// hide both the end cabinet and the aisle in front of it.
function flight({ box, beam }, { start, end, width, risers }, hand) {
  const [x, y, z] = start,
    [u, h, v] = end,
    along = x !== u,
    dx = (u - x) / risers,
    dz = (v - z) / risers,
    dy = (h - y) / risers;
  for (let n = 1; n < risers; n++)
    box(
      x + n * dx,
      y + n * dy - 0.012,
      z + n * dz,
      along ? 0.091 : width,
      0.024,
      along ? width : 0.096,
      blue,
    );
  for (const side of [-1, 1]) {
    const off = (width - 0.019) * side * 0.5;
    const a = x + (along ? 0 : off),
      b = z + (along ? off : 0),
      c = u + (along ? 0 : off),
      d = v + (along ? off : 0);
    beam([a, y + 0.012, b], [c, h - 0.011, d], 0.037, shade);
    beam([a, y + hand, b], [c, h + hand, d], 0.024, rail);
    beam([a, y + 0.47 * hand, b], [c, h + 0.47 * hand, d], 0.014, blue);
    for (const [px, py, pz] of [
      [a, y, b],
      [c, h, d],
    ])
      box(px, py + hand / 2, pz, 0.022, hand, 0.022, blue);
  }
}
function galleries(frame) {
  const { box, beam } = frame;
  const { flights, top, mid, decks } = catalysisSteps,
    hand = 0.548;
  for (const [x, z, u, v, y] of decks) {
    box((x + u) / 2, y - 0.029, (z + v) / 2, u - x, 0.058, v - z, blue);
    box(
      (x + u) / 2,
      y - 0.063,
      (z + v) / 2,
      u - x - 0.008,
      0.01,
      v - z - 0.008,
      shade,
    );
  }
  for (const f of flights) flight(frame, f, hand);
  function railRun(x, z, u, v, y, n) {
    for (const [h, size, colour] of [
      [hand, 0.022, rail],
      [hand * 0.56, 0.012, blue],
      [hand * 0.27, 0.011, blue],
    ])
      beam([x, y + h, z], [u, y + h, v], size, colour);
    for (let k = 0; k <= n; k++)
      box(
        x + ((u - x) * k) / n,
        y + hand / 2,
        z + ((v - z) * k) / n,
        0.022,
        hand,
        0.022,
        blue,
      );
  }
  railRun(0.741, 1.061, 0.741, 4.109, top, 4);
  railRun(0.741, 1.061, 8.06, 1.061, top, 9);
  railRun(8.472, 1.061, 8.472, 4.104, top, 4);
  railRun(0.258, 3.98, 0.741, 3.98, top, 1);
  railRun(8.472, 4.104, 8.962, 4.104, top, 1);
  railRun(3.419, 1.061, 8.06, 1.061, mid, 6);
  railRun(8.472, 1.061, 8.472, 1.66, mid, 1);
  railRun(8.06, 1.66, 8.06, 2.137, mid, 1);
  railRun(8.06, 2.137, 8.472, 2.137, mid, 1);
  railRun(8.472, 2.137, 8.472, 3.659, mid, 2);
  // A pipe frame against the end wall, behind the two transverse decks.
  for (let k = 0; k <= 5; k++)
    box(9.298, 2.167, 0.69 + k * 0.679, 0.018, 2.253, 0.018, blue);
  for (const y of [mid + 0.32, top - 0.097, top + 0.382])
    box(9.286, y, 2.356, 0.033, 0.033, 3.654, blue);
  for (const [x, z, y] of [
    [8.9, 0.53, mid],
    [8.9, 4.062, mid],
    [8.461, 1.079, mid],
    [0.268, 1.08, mid],
    [0.268, 4.029, mid],
    [3.419, 0.96, mid],
    [8.057, 2.137, mid],
  ])
    box(x, (top + y) / 2, z, 0.031, top - y, 0.031, blue);
  // Two blue exhibition panels are on the intermediate handrails.
  for (const [x, z, turn, span] of [
    [8.43, 2.872, Math.PI / 2, 1.37],
    [6.217, 1.095, 0, 1.99],
  ]) {
    box(x, mid + 0.282, z, span, 0.512, 0.018, 0xa9d2ec, turn);
    const p = (u, y, v, w, h, d, c) =>
      box(
        x + u * Math.cos(turn) + v * Math.sin(turn),
        mid + y,
        z - u * Math.sin(turn) + v * Math.cos(turn),
        w,
        h,
        d,
        c,
        turn,
      );
    for (const side of [-1, 1]) {
      p(0, 0.481, side * 0.012, 0.82 * span, 0.026, 0.008, navy);
      if (turn) {
        // The shorter panel uses an orbital motif. Keep the illustration
        // schematic, with no illegible lettering on small displays.
        const pos = (u, y) => [
          x + side * 0.018,
          mid + 0.254 + y,
          z - u + 0.171,
        ];
        for (let r = 0; r < 3; r++) {
          const a = (r * Math.PI) / 3,
            c = Math.cos(a),
            s = Math.sin(a);
          const t = (k) => {
            const A = 0.219 * Math.cos((k * Math.PI) / 7),
              B = 0.05 * Math.sin((k * Math.PI) / 7);
            return pos(A * c - B * s, A * s + B * c);
          };
          for (let k = 0; k < 14; k++) beam(t(k), t(k + 1), 0.007, navy);
          box(...t(1), 0.015, 0.035, 0.035, 0xc04565);
        }
        box(...pos(0, 0), 0.017, 0.069, 0.069, 0xc04565);
        for (let i = 0; i < 5; i++)
          p(
            0.274,
            0.391 - i * 0.063,
            side * 0.014,
            i % 2 ? 0.24 : 0.327,
            0.011,
            0.007,
            0x42678f,
          );
        continue;
      }
      for (let i = -1; i <= 1; i++)
        p(
          i * span * 0.278,
          0.277,
          side * 0.014,
          span * 0.21,
          0.119,
          0.008,
          i === 0 ? 0xc04565 : 0x42678f,
        );
    }
  }
  // The overhead duct turns down beside the longitudinal walkway. Keep
  // an open side facing the centre aisle for the cutaway camera.
  box(5.641, 3.22, 0.371, 6.657, 0.132, 0.148, steel);
  for (const x of [3.204, 7.06, 8.76]) {
    box(x, 2.276, 0.371, 0.12, 1.885, 0.12, steel);
    for (const y of [1.587, 2.371, 3.123])
      box(x, y, 0.371, 0.135, 0.021, 0.135, iron);
  }
  box(0.407, 2.04, 2.332, 0.188, 0.107, 1.17, steel);
  box(0.408, 2.05, 1.301, 0.144, 0.09, 1.217, steel);
  box(1.47, 2.05, 0.566, 2.252, 0.09, 0.135, steel);
  box(0.487, 1.891, 2.746, 0.565, 0.076, 1.261, steel);
  box(0.461, 1.954, 2.746, 0.311, 0.081, 0.575, iron);
  // Closed panel in the back wall below the bridge. No opening or portal.
  box(9.35, 0.582, 0.534, 0.036, 1.164, 0.632, dark);
  box(9.332, 0.568, 0.293, 0.018, 0.082, 0.041, steel);
  // Only a cropped, closed leaf is visible over the high deck.
  box(0.94, top + 0.289, 0.11, 0.657, 0.578, 0.045, dark);
  box(1.176, top + 0.392, 0.137, 0.04, 0.016, 0.029, steel);
}

function windowBay({ box, w, d }, small) {
  const pitch = (w - 0.02) / 6;
  box(0, 0.808, 0, w, 0.053, d, trim);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * pitch;
    for (const [y, h] of [
      [1.347, 1.027],
      [2.935, 0.774],
    ])
      box(x, y, 0, pitch - 0.025, h, 0.012, glass, 0, "glass");
    box(x, 0.445, 0, pitch - 0.09, 0.497, 0.053, ice);
    for (let j = -2; j <= 2; j++)
      small.box(
        x + (j * (pitch - 0.1)) / 5,
        0.445,
        -0.029,
        0.025,
        0.466,
        0.015,
        steel,
      );
  }
  for (let i = -3; i <= 3; i++) {
    box(i * pitch, 1.34, 0, 0.026, 1.079, 0.053, trim);
    box(i * pitch, 2.944, 0, 0.026, 0.851, 0.053, trim);
  }
  box(0, 2.211, 0, w, 0.687, d, trim);
  box(0, 2.921, -0.044, w, 0.017, 0.016, rail);
  box(0, 3.346, 0, w, 0.037, d, trim);
}
function monitor({ box }, x, z, sign = 1) {
  box(x, 0.866, z, 0.071, 0.203, 0.047, iron);
  box(x, 1.007, z, 0.323, 0.199, 0.043, ink);
  box(x, 1.006, z + sign * 0.024, 0.296, 0.168, 0.009, 0x3e6178);
  box(x, 0.772, z + sign * 0.154, 0.275, 0.018, 0.112, iron);
}
function consoleRack(f, small, n) {
  const { box, w, d } = f;
  box(0, 0.687, 0, w - 0.017, 1.268, d - 0.078, shade);
  const pitch = w / n;
  for (let k = 0; k < n; k++) {
    const x = (k + 0.5 - n / 2) * pitch;
    box(x, 0.944, d / 2 - 0.039, pitch - 0.017, 0.628, 0.055, trim);
    box(x, 0.348, d / 2 - 0.039, pitch - 0.018, 0.538, 0.054, iron);
    for (const side of [-1, 1]) {
      small.box(
        x + side * pitch * 0.222,
        1.093,
        d / 2 - 0.014,
        0.113,
        0.11,
        0.015,
        steel,
      );
      small.box(
        x + side * pitch * 0.222,
        1.093,
        d / 2 - 0.005,
        0.072,
        0.077,
        0.007,
        ice,
      );
      small.box(
        x + side * pitch * 0.222,
        0.827,
        d / 2 - 0.012,
        0.067,
        0.068,
        0.015,
        ink,
      );
      small.box(
        x + side * pitch * 0.222,
        0.43,
        d / 2 - 0.012,
        0.016,
        0.333,
        0.014,
        steel,
      );
    }
    box(x, 0.43, d / 2 - 0.022, pitch * 0.217, 0.328, 0.04, navy);
    small.box(x, 0.63, d / 2 - 0.019, pitch * 0.756, 0.018, 0.022, ice);
  }
}

function experiment(f, small, index) {
  const { w, d, box } = f;
  const high = index === 2 ? 1.56 : 1.415;
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.033),
      z = side * (d / 2 - 0.039);
    for (const z1 of [-z, z]) {
      box(x, high / 2, z1, 0.039, high, 0.039, index === 2 ? navy : ink);
      box(x, 0.043, z1, 0.061, 0.071, 0.061, iron);
    }
    for (const y of [0.107, high - 0.026]) {
      box(x, y, 0, 0.033, 0.039, d - 0.028, ink);
      box(0, y, z, w - 0.051, 0.045, 0.039, ink);
    }
  }
  box(0, 0.177, 0, w - 0.048, 0.069, d - 0.07, steel);
  if (index === 2) {
    box(0, 0.847, 0, w - 0.1, 1.05, 0.158, steel);
    for (const side of [-1, 1])
      box(
        side * (w * 0.5 - 0.043),
        high / 2,
        0,
        0.069,
        high - 0.046,
        d - 0.049,
        navy,
      );
  }
  const n = index === 2 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 - n / 2) * (w - 0.206)) / n;
    box(x, 0.824, -0.07, 0.041, 1.041, 0.039, steel);
    box(x, 0.845, 0.087, 0.089, 0.581, 0.112, 0xa3bdc3, 0, "glass");
    for (const y of [0.352, 0.573, 1.161, 1.307])
      small.box(x, y, 0.053, 0.111, 0.044, 0.193, steel);
    small.box(x, 0.599, 0.176, 0.071, 0.063, 0.071, i % 2 ? navy : red);
    box(x, 0.3, -0.03, 0.187, 0.153, 0.188, index === 1 ? navy : steel);
  }
  box(0.194, 0.822, d / 2 - 0.076, 0.415, 0.452, 0.128, trim);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      small.box(
        0.194 + i * 0.087,
        0.821 + j * 0.112,
        d / 2 - 0.009,
        0.043,
        0.043,
        0.017,
        j === 1 ? red : ink,
      );
}
function processBench(f, small, side) {
  const { box, w, d } = f;
  table(f);
  const n = side ? 4 : 3;
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5 - n / 2) * (w - 0.113)) / n;
    if (j === 1 || (!side && j === 2)) {
      monitor(f, x, 0, side ? -1 : 1);
      continue;
    }
    const h = j ? 0.292 : 0.381;
    box(x, 0.77 + h / 2, 0, 0.354, h, d * 0.621, ice);
    box(x, 0.79 + h * 0.5, d * 0.311, 0.271, 0.131, 0.036, trim);
    small.box(x, 0.815 + h * 0.5, d * 0.311 + 0.021, 0.192, 0.043, 0.017, ink);
    small.box(x, 0.77 + h + 0.022, 0, 0.288, 0.032, d * 0.412, steel);
  }
  if (side) {
    box(0, 1.07, 0, w - 0.062, 0.562, 0.028, glass, 0, "glass");
    for (const a of [-1, 1])
      box(a * (w * 0.5 - 0.05), 1.04, 0, 0.041, 0.6, 0.046, steel);
  }
}
function basin(f, small) {
  const { box, w, d } = f;
  cupboard(f, 0.697, 2, trim);
  box(0, 0.711, 0, w, 0.039, d, steel);
  for (let i = 0; i < 2; i++) {
    const x = w * (i ? 0.33 : 0);
    box(x, 0.733, 0.018, w * 0.295, 0.017, d * 0.71, iron);
    box(x, 0.746, 0.018, w * 0.238, 0.014, d * 0.59, steel);
    small.box(x, 0.845, -d * 0.396, 0.021, 0.252, 0.023, steel);
    small.box(x, 0.958, -d * 0.292, 0.021, 0.024, d * 0.25, steel);
  }
  for (let i = 0; i < 6; i++)
    small.box(-0.33, 0.736, 0.161 - 0.056 * i, 0.236, 0.009, 0.017, ice);
  box(0, 1.016, -d / 2 + 0.011, w, 0.593, 0.018, iron);
  for (let i = -3; i <= 3; i++)
    small.box(i * 0.111, 1.109, -d / 2 + 0.092, 0.053, 0.046, 0.128, ice);
}
export function catalysisInterior(kit, f, tile, details) {
  if (!visible(f)) return [];
  const frame = localFrame(kit, ...hall.origin, hall.angle);
  const [x, z] = hall.point([4.75, 2.25]),
    extra = details ? details.inRoom({ x, z }) : kit;
  for (const a of hall.fixtures) {
    const { type, index: i } = a;
    const yaw = catalysisTurn(a);
    const fr = fixtureFrame(kit, a, hall.point, hall.angle, yaw),
      small = fixtureFrame(extra, a, hall.point, hall.angle, yaw);
    const { box, w, d } = fr;
    switch (type) {
      case "pier":
        box(0, 1.669, 0, w, 3.338, d, trim);
        break;
      case "window":
        windowBay(fr, small);
        break;
      case "meter":
        consoleRack(fr, small, i ? 2 : 3);
        break;
      case "post":
        box(
          0,
          catalysisSteps.top / 2,
          0,
          0.039,
          catalysisSteps.top,
          0.039,
          blue,
        );
        box(0, 0.021, 0, 0.071, 0.04, 0.071, shade);
        break;
      case "bottle":
      case "fire":
        box(0, 0.417, 0, 0.139, 0.805, 0.138, type === "fire" ? red : iron);
        box(0, 0.857, 0, 0.07, 0.092, 0.068, ink);
        small.box(0.021, 0.916, 0, 0.105, 0.026, 0.032, steel);
        break;
      case "base":
      case "case":
        cupboard(
          fr,
          type === "base" ? 0.624 : 1.234,
          2,
          i === 0 ? porcelain : type === "base" ? trim : 0xc9ae7b,
          true,
        );
        if (type === "base") box(0, 0.652, 0, w, 0.057, d, steel);
        break;
      case "underFrame":
        box(-w / 2 + 0.071, 0.032, -d / 2 + 0.269, 0.129, 0.054, 0.494, blue);
        box(0.038, 0.041, -d / 2 + 0.227, w - 0.127, 0.042, 0.043, shade);
        break;
      case "glass":
        cupboard(fr, 0.711, 2, steel);
        box(0, 1.012, -d / 2 + 0.042, w, 0.596, 0.07, trim);
        box(0, 1.318, 0, w, 0.036, d, iron);
        for (const y of [-1, 1])
          box(y * (w * 0.5 - 0.024), 1.01, 0, 0.043, 0.57, d, ink);
        box(
          0,
          1.073,
          d / 2 - 0.025,
          w - 0.082,
          0.426,
          0.025,
          glass,
          0,
          "glass",
        );
        for (let k = -2; k <= 2; k++)
          small.box(
            k * 0.115,
            0.763 + Math.abs(k) * 0.018,
            0,
            0.063,
            0.098 + Math.abs(k) * 0.038,
            0.081,
            k % 2 ? 0xaacbcc : steel,
          );
        break;
      case "stand":
        box(0, 0.58, -d / 2 + 0.067, w, 1.14, 0.073, steel);
        for (let k = -3; k <= 3; k++) {
          const u = k * 0.24;
          box(u, 0.711, 0, 0.061, 1.05, 0.097, k % 2 ? iron : steel);
          small.box(u, 0.53, 0.06, 0.147, 0.05, 0.083, k % 2 ? red : navy);
          small.box(u, 0.934, 0.102, 0.107, 0.099, 0.085, trim);
        }
        break;
      case "sink":
        basin(fr, small);
        break;
      case "island":
        processBench(fr, small, true);
        break;
      case "blue":
        experiment(fr, small, 2);
        break;
      case "rig":
        experiment(fr, small, i || 0);
        break;
      case "desk":
        if (i === 4) processBench(fr, small, false);
        else {
          table(fr);
          box(0, 0.77, 0, w, 0.032, d, oak);
          if (i !== 3) monitor(fr, 0, -0.071);
        }
        break;
      case "chair":
        box(0, 0.388, 0, 0.294, 0.054, 0.272, ink);
        box(
          i ? -0.127 : 0,
          0.565,
          i ? 0 : -0.123,
          i ? 0.035 : 0.282,
          0.322,
          i ? 0.282 : 0.035,
          ink,
        );
        for (const j of [-1, 1])
          small.box(j * 0.105, 0.177, 0, 0.022, 0.354, 0.217, iron);
        break;
    }
  }
  galleries(frame);
  reveal(kit, catalysisDoors[0], 0x725440);
  tile?.([catHall], { tint: 0xbf8f60, dark: 0x9a6f4a, repeat: 1.8 });
  return [catHall];
}
