import { pirogovskayaRoom } from "../data/pirogovskaya-labs.js";
import { landmarkKit } from "./landmark-kit.js";
import { planFrame } from "./equipment-plan.js";
import { localFrame } from "./interior-furniture.js";

// Only these two outlines have the proportions and plan references below.
// See the А-61 bundle, and the two labelled views of the lecture desks
// in the student union's post 10475. None of the internal steps or door
// panels is a staircase marker, a selectable opening or a public route.
const whiteHall = "mp-1-floor2--room--f4ee31029414545a";
const oakHall = "mp-1-floor2--room--518fb2e63c4f9e26";
const signs = [-1, 1];
const aisles = [-3.1, 3.1];
const banks = [
  [-4.77, 2.3],
  [0, 5.16],
  [4.77, 2.3],
];
const lower = 0.362,
  upper = 2.98,
  run = 0.828,
  rows = 10;
const foot = 0.126,
  end = foot + rows * run;
const cross = -0.03;
const sideLanding = 2.56;
const stone = 0xcac0ad,
  cream = 0xf3eee3,
  trim = 0xdfd2b8,
  timber = 0xb58a5d,
  oak = 0xa5794b,
  leg = 0x4c3b36,
  screen = 0x24232b;
function halls(floor) {
  if (floor.id !== "mp-1-floor2") return [];
  return floor.polygons.filter(
    (p) =>
      (p.id === whiteHall || p.id === oakHall) && pirogovskayaRoom(p, floor),
  );
}

// Two short chords on each side approximate the curvature of a desk.
// Keep a free aisle on centre and a level crossing behind the fifth row.
const lip = (index) => -4.757 + index * 0.759;
function benches(callback, white = false) {
  for (let j = 0; j < 5; j++) {
    const z = -5.378 + j * 0.759;
    const floor = lower - (white ? 0.08 * (4 - j) : 0);
    for (const s of signs) {
      callback(s * 2.013, z - 0.057, 2.686, 0.042 * s, floor, false);
      callback(s * 4.74, z - 0.375, 2.791, 0.19 * s, floor, false);
    }
  }
  for (let j = 0; j < rows; j++) {
    const z = foot + j * run;
    const h = lower + ((upper - lower) * j) / rows;
    for (const [x, w] of banks) callback(x, z, w, 0, h, true);
  }
}

export function amphitheatrePlan(floor) {
  const path = [];
  for (const p of halls(floor)) {
    const [x, z] = p.center;
    function stroke(a, b, c, d) {
      path.push(x + a, 0.151, z + b, x + c, 0.151, z + d);
    }
    benches((u, v, w, t) => {
      const a = w * 0.5 * Math.cos(t),
        b = w * 0.5 * Math.sin(t);
      stroke(u - a, v + b, u + a, v - b);
    });
    for (const s of signs) {
      stroke(s * 0.35, -6.79, s * 4.13, -6.79);
      stroke(s * 5.98, cross, s * 5.98, end);
      stroke(s * 5.98, sideLanding, s * 7.99, sideLanding);
      if (p.id === oakHall)
        for (let i = 0; i < 4; i++)
          stroke(s * 6.05, 0.34 + i * 0.31, s * 7.88, 0.34 + i * 0.31);
    }
    if (p.id === whiteHall)
      for (let i = 0; i < 4; i++) stroke(-0.62, lip(i), 0.62, lip(i));
    for (const a of aisles) {
      for (const s of signs)
        stroke(a + s * 0.5, cross, a + s * 0.5, cross + rows * run);
      for (let j = 0; j <= rows * 2; j++)
        stroke(a - 0.5, cross + (j * run) / 2, a + 0.5, cross + (j * run) / 2);
    }
  }
  return path.length ? path : null;
}

function chairPositions(white, callback) {
  for (const s of signs)
    for (let j = 0; j < (white ? 2 : 4); j++)
      callback(s * ((white ? 1.27 : 0.548) + j * (white ? 1.92 : 1.04)));
}
function lecternTops(white, draw) {
  if (white) for (const s of signs) draw(s * 2.309, 3.669);
  else draw(0, 8.314);
}

// The plan already has the outer rails, stair noses and desk centres.
// Draw the backs separately at reading scale to leave both upper aisles,
// the middle cross aisle and the lower centre gap easy to follow.
export function amphitheatreDetail(floor) {
  const lines = [];
  for (const p of halls(floor)) {
    const white = p.id === whiteHall;
    const hall = planFrame(lines, ...p.center);
    benches((x, z, w, a) => {
      const { line } = hall.subframe(x, z, a);
      line(-w / 2, 0.615, w / 2, 0.615);
      for (const s of signs) line((s * w) / 2, 0.315, (s * w) / 2, 0.615);
    }, white);
    lecternTops(white, (x, w) => hall.rect(x, -6.69, w + 0.03, 0.686));
    chairPositions(white, (x) => hall.rect(x, -7.451, 0.569, 0.48));
    for (const s of signs) {
      hall.line(s * 2.215, -8.419, s * 3.727, -8.419);
      for (const x of [1.207, 3.19])
        hall.line(s * x - 0.64, -6.285, s * x + 0.64, -6.285);
      hall.line(s * 6.519, sideLanding, s * 6.519, 7.766);
    }
    if (!white) {
      hall.rect(4.434, -6.555, 0.455, 0.568);
      hall
        .subframe(0, -6.637, Math.PI)
        .monitor(0, 0, 0.534, 0.22, 0.377, 0.116);
    }
  }
  return lines;
}

function desks(frame, white) {
  const { box } = frame;
  benches((x, z, w, t, y, high) => {
    const at = (d, h, width, height, depth, color, u = 0) =>
      box(
        x + u * Math.cos(t) + d * Math.sin(t),
        y + h,
        z - u * Math.sin(t) + d * Math.cos(t),
        width,
        height,
        depth,
        color,
        t,
      );
    at(0, 0.657, w, 0.064, 0.305, 0xc3996d);
    at(0.456, 0.383, w, 0.068, 0.282, timber);
    at(0.615, 0.543, w, 0.141, 0.06, oak);
    at(0.615, 0.697, w, 0.115, 0.06, timber);
    at(-0.113, 0.443, w, 0.168, 0.052, 0x96673f);
    for (const u of high && w > 4
      ? [-2.401, -0.813, 0.813, 2.401]
      : [-w * 0.425, w * 0.425]) {
      at(0, 0.31, 0.06, 0.629, 0.094, leg, u);
      at(0.601, 0.353, 0.054, 0.711, 0.069, leg, u);
      at(0.296, 0.09, 0.056, 0.055, 0.668, leg, u);
    }
  }, white);
}

function rake(frame, hasDrops) {
  const { box, beam } = frame;
  const rise = (upper - lower) / (2 * rows);
  // Build edge to edge, including the flat upper landing. No solid
  // wedge through the little staircases to the two doors under the sides.
  const slab = (x, w, a, b, y, tint = stone) =>
    box(x, y / 2, (a + b) / 2, w, y, b - a, tint);
  if (hasDrops) slab(0, 15.92, -8.66, cross, lower, 0xe2d6c3);
  else {
    // Four metal noses are visible in the lower aisle of the labelled
    // white hall. Short offsets under the fans follow the desk chords.
    for (const [x, w, offset] of [
      [0, 1.24, 0],
      [-1.987, 2.734, -0.057],
      [1.987, 2.734, -0.057],
      [-5.657, 4.606, -0.39],
      [5.657, 4.606, -0.39],
    ]) {
      for (let j = 0; j <= 4; j++) {
        const a = j ? lip(j - 1) + offset : -8.66;
        const b = j < 4 ? lip(j) + offset : cross;
        const h = lower - (4 - j) * 0.08;
        slab(x, w, a, b, h, 0xd7cab6);
        if (j > 0 && x === 0)
          box(x, h + 0.007, a + 0.018, w, 0.014, 0.036, 0xe9ebeb);
      }
    }
  }
  const tread = run / 2;
  for (const a of aisles) {
    for (let j = 0; j < 2 * rows; j++) {
      const z = cross + j * tread;
      const y = lower + (j + 1) * rise;
      slab(a, 1.04, z, z + tread, y, j % 2 ? stone : 0xc2b6a4);
      box(a, y + 0.009, z + 0.024, 1.022, 0.017, 0.047, 0xe9e9e4);
    }
    slab(a, 1.04, cross + rows * 2 * tread, end + 0.4, upper);
  }
  for (const [a, w] of [
    [-4.805, 2.37],
    [0, 5.16],
    [4.805, 2.37],
  ]) {
    for (let j = 0; j < rows; j++) {
      const z = cross + j * run;
      slab(a, w, z, z + run, lower + 2 * j * rise);
    }
    slab(a, w, cross + rows * run, end + 0.4, upper);
  }
  for (const s of signs) {
    // The side descents are clear in frames 057 and 064 of А-61.
    // Preserve the unknown recess in А-63 without inferring an exit.
    slab(s * 6.975, 1.97, cross, 0.346, lower);
    if (hasDrops) {
      for (let i = 0; i < 4; i++) {
        const z = 0.346 + 0.31 * i;
        const y = lower - (i + 1) * 0.081;
        slab(s * 6.975, 1.97, z, z + 0.31, y);
        box(s * 6.975, y + 0.089, z - 0.018, 1.935, 0.016, 0.034, 0xe6e5de);
      }
      slab(s * 6.975, 1.97, 1.586, sideLanding, lower - 4 * 0.081, 0xdacdb9);
    } else slab(s * 6.975, 1.97, 0.346, sideLanding, lower);
    slab(s * 6.975, 1.97, sideLanding, end + 0.4, upper, 0xe7ddc9);
    // These are recesses within the room. No claim about the outside.
    if (hasDrops) {
      box(s * 6.975, 1.015, sideLanding - 0.055, 1.699, 1.97, 0.094, 0xe9e2d6);
      for (const k of signs) {
        const x = s * 6.975 + k * 0.371;
        box(x, 0.936, sideLanding - 0.106, 0.732, 1.808, 0.075, 0x895b32);
        for (const y of [0.496, 1.362])
          box(x, y, sideLanding - 0.148, 0.55, 0.748, 0.029, 0xa07040);
        box(
          x - k * 0.305,
          0.971,
          sideLanding - 0.193,
          0.047,
          0.155,
          0.05,
          0xe4c592,
        );
      }
      box(s * 6.975, 2.11, sideLanding - 0.097, 1.27, 0.086, 0.057, 0xfffcf6);
    }
    // Timber stringer bordering the sloping bank.
    for (let j = 0; j < 8; j++) {
      const y = 1.069 + j * 0.156;
      box(s * 6, y * 0.5, 0.135 + j * 0.317, 0.082, y, 0.317, 0xb58a5e);
    }
    beam([s * 6, 1.041, -0.015], [s * 6, 2.295, sideLanding], 0.096, 0xc99c6b);
  }
}

function gallery(frame) {
  const { box } = frame;
  for (const s of signs) {
    box(
      s * 6.975,
      upper - 0.141,
      (-8.63 + sideLanding) / 2,
      1.97,
      0.282,
      sideLanding + 8.63,
      cream,
    );
    box(s * 6.023, upper - 0.157, -3.04, 0.21, 0.062, 11.18, trim);
    for (let j = 0; j < 4; j++)
      box(
        s * 6.956,
        upper - 0.303,
        -7.15 + j * 2.52,
        0.553,
        0.036,
        0.566,
        0xfffcf4,
      );
    const rail = (x, z, wide, length, posts) => {
      const turn = wide ? Math.PI / 2 : 0;
      const at = (d, h, w, b, l, tint) =>
        box(
          s * (x + Math.sin(turn) * d),
          upper + h,
          z + Math.cos(turn) * d,
          w,
          b,
          l,
          tint,
          s * turn,
        );
      at(0, 0.697, 0.079, 0.062, length + 0.04, 0xa57146);
      at(0, 0.609, 0.049, 0.044, length, cream);
      at(0, 0.081, 0.069, 0.061, length, trim);
      for (let j = 0; j <= posts; j++) {
        const w = j % 4 ? 0.031 : 0.065;
        at(length * (j / posts - 0.5), 0.336, w, 0.673, w, cream);
      }
    };
    rail(6.047, -3.083, false, 11.054, 48);
    rail(6.283, 2.44, true, 0.472, 2);
    rail(6.519, 5.103, false, 5.326, 23);
    for (const z of [-4.292, 0.634]) {
      box(6.0 * s, upper - 0.495, z, 0.257, 0.445, 0.286, 0xeee9e0);
      box(5.971 * s, upper - 0.495, z, 0.264, 0.384, 0.219, 0xbab5a8);
    }
  }
}

function podium(frame, white) {
  const box = (u, y, ...args) => frame.box(u, y - (white ? 0.32 : 0), ...args);
  const panel = white ? 0xf9f4e9 : 0xb68b60;
  box(0, lower + 0.024, -7.54, 12.76, 0.048, 2.181, 0xeedec4);
  box(0, 1.323, -8.608, white ? 9.8 : 15.66, 1.922, 0.174, panel);
  const table = (x, w) => {
    box(x, 0.818, -6.69, w, 0.825, 0.655, panel);
    box(x, 1.251, -6.69, w + 0.03, 0.058, 0.686, white ? trim : timber);
    box(x, 0.48, -6.368, w - 0.105, 0.085, 0.068, white ? trim : oak);
  };
  lecternTops(white, table);
  for (const s of signs) {
    const x = s * 2.971;
    box(x, 1.527, -8.484, 1.512, 1.442, 0.078, 0x584535);
    box(x, 1.52, -8.43, 1.411, 1.371, 0.046, 0x23252b);
    box(x, 0.819, -8.394, 1.496, 0.047, 0.162, trim);
    for (const pos of [1.207, 3.19]) {
      const u = s * pos;
      box(u, 0.91, -6.342, 1.28, 0.627, 0.091, 0x13181f);
      box(
        u,
        0.919,
        -6.283,
        1.171,
        0.534,
        0.029,
        white || pos !== 3.19 || s < 0 ? 0x20232b : 0x79a9b8,
      );
      box(u, 1.387, -6.719, 0.087, 0.243, 0.101, leg);
      box(u, 1.546, -6.74, 0.542, 0.294, 0.067, 0x1d2129);
    }
  }
  chairPositions(white, (x) => {
    box(x, 0.832, -7.451, 0.569, 0.079, 0.48, 0x783c36);
    box(x, 1.092, -7.692, 0.569, 0.55, 0.073, 0x71322c);
    box(x, 0.606, -7.451, 0.151, 0.407, 0.15, leg);
  });
  if (!white) {
    // itht-058/059, seen from the wood desk and from the cross aisle.
    // Recessed centre console and microphones belong to А-61 only.
    for (const s of signs)
      box(s * 0.398, 1.461, -6.679, 0.035, 0.366, 0.648, timber);
    box(0, 1.46, -6.37, 0.812, 0.366, 0.056, oak);
    box(0, 1.364, -6.576, 0.085, 0.168, 0.078, leg);
    box(0, 1.469, -6.637, 0.534, 0.294, 0.044, screen);
    box(0, 1.469, -6.664, 0.501, 0.264, 0.014, 0x35383b);
    box(0, 1.293, -6.857, 0.377, 0.025, 0.116, screen);
    box(-0.253, 1.301, -6.887, 0.064, 0.042, 0.088, leg);
    chairPositions(false, (x) => {
      box(x, 1.294, -6.573, 0.13, 0.028, 0.083, screen);
      box(x, 1.453, -6.573, 0.014, 0.318, 0.014, screen);
      box(x, 1.628, -6.573, 0.026, 0.062, 0.026, screen);
    });
    box(4.434, 0.982, -6.56, 0.354, 1.136, 0.461, cream);
    box(4.434, 1.562, -6.555, 0.455, 0.051, 0.568, 0xf5f3ed);
  }
}

// Tall, single-sided wall finishes face the audience. The near wall
// disappears naturally when orbiting the cutaway. Keep these out of the
// stacked floor and hide them while following a corridor route.
const views = new WeakMap();
function lining(p) {
  const white = p.id === whiteHall;
  const [x, z] = p.center;
  const kit = landmarkKit("Отделка амфитеатра " + p.label);
  function surface(a, b, turn) {
    const sn = Math.sin(turn),
      cs = Math.cos(turn);
    return (u, y, w, h, tint, layer = 0) =>
      kit.panel(
        x + a + u * cs + sn * layer,
        y,
        z + b - u * sn + cs * layer,
        w,
        h,
        tint,
        turn,
      );
  }
  const face = surface(0, -8.724, 0);
  const rear = surface(0, 8.829, Math.PI);
  const height = 5.954;
  const wall = 0xf5f0e9;
  const door = (draw, u, y) => {
    draw(u, y + 0.87, 1.89, 1.766, trim, 0.042);
    draw(u, y + 0.845, 1.695, 1.691, 0x74471f, 0.058);
    for (const s of signs) {
      const x = u + s * 0.403;
      for (const a of [0.392, 1.206])
        draw(x, y + a, 0.725, 0.736, 0x97683c, 0.069);
      draw(x - s * 0.316, y + 0.805, 0.043, 0.144, 0xd1ad6e, 0.077);
    }
  };
  const frame = (draw, x, w) => {
    for (const s of signs) {
      draw(x + (s * w) / 2, 4.421, 0.061, 2.968, trim, 0.012);
      draw(x, 4.438 + s * 1.319, w, 0.04, trim, 0.018);
      draw(x, 4.438 + s * 1.219, w - 0.11, 0.029, 0xe7dcbf, 0.016);
    }
  };
  const portrait = (draw, x, dark) => {
    draw(x, 4.358, 1.403, 1.361, 0xc1a06e, 0.031);
    draw(x, 4.358, 1.324, 1.282, 0xead8b1, 0.04);
    draw(x, 4.358, 1.263, 1.234, dark ? 0x59423b : 0x806053, 0.05);
    // Stylised, unlabelled medallions. No identification of sitters.
    for (let i = -5; i <= 5; i++)
      draw(
        x,
        4.358 + i * 0.098,
        0.881 * Math.sqrt(1 - (i / 5.6) ** 2),
        0.099,
        0x493634,
        0.061,
      );
    draw(x, 4.53, 0.314, 0.332, 0xb48d68, 0.073);
    draw(x, 4.316, 0.206, 0.109, 0x977257, 0.076);
    draw(x, 4.111, 0.578, 0.332, 0x272435, 0.073);
    draw(x, 4.159, 0.111, 0.202, 0xceb693, 0.082);
  };
  for (const draw of [face, rear]) {
    draw(0, height / 2, 15.954, height, wall);
    draw(0, 5.771, 15.955, 0.101, trim, 0.022);
  }
  face(
    0,
    1.543,
    white ? 9.834 : 15.925,
    2.851,
    white ? 0xfaf5eb : 0x987551,
    0.026,
  );
  for (let i = -5; i <= 5; i++) {
    for (let j = 0; j < 2; j++)
      face(
        (white ? 0.895 : 1.447) * i,
        0.827 + j * 1.421,
        white ? 0.88 : 1.428,
        1.399,
        white ? 0xf4eee2 : i % 2 ? 0xb38862 : 0xb88f68,
        0.061,
      );
  }
  face(0, 4.163, 8.89, 2.645, 0x3b3531, 0.112);
  face(0, 4.163, 8.821, 2.583, screen, 0.124);
  if (!white) portrait(rear, 0, true);
  for (const s of signs) {
    frame(rear, 2.254 * s, 4.49);
    frame(rear, 5.36 * s, 1.635);
    for (const u of [1.339, 4.889])
      rear(s * u, 4.71, 0.23, 0.935, 0xfffffd, 0.074);
    face(s * 4.679, 3.151, 0.315, 0.721, 0xbab4ac, 0.134);
    const side = surface(s * 7.987, 0, (-s * Math.PI) / 2);
    side(0, height / 2, 17.436, height, wall);
    side(0, 5.829, 17.436, 0.132, trim, 0.018);
    door(side, s * -7.351, white ? 0.042 : lower);
    door(side, s * -7.351, upper);
    for (let j = -2; j <= 2; j++) frame(side, j * 3.35, 3.339);
    if (!white) {
      portrait(side, -s * 1.671, false);
      portrait(side, s * 4.012, true);
    }
    for (const a of [-5.483, -3.383, -0.273, 2.274, 5.517])
      side(s * a, 4.697, 0.195, 0.927, 0xfffffe, 0.074);
  }
  const mesh = kit.finish().children[0];
  mesh.name = "auditorium-lining-" + p.label;
  mesh.visible = false;
  return mesh;
}

export function updateAmphitheatres(hall, eye, target, routing) {
  if (!hall?.visible) return;
  for (const child of hall.children) {
    const rooms = views.get(child);
    if (!rooms) continue;
    for (const { mesh, x, z } of rooms)
      mesh.visible =
        !routing &&
        Math.abs(target.x - x) < 8.1 &&
        Math.abs(target.z - z) < 8.88 &&
        Math.hypot(eye.x - x, eye.y, eye.z - z) < 38;
  }
}

export function amphitheatres(kit, floor) {
  const locations = halls(floor),
    panels = [];
  for (const p of locations) {
    const [x, z] = p.center;
    const frame = localFrame(kit, x, z);
    // On a stacked sheet keep everything beneath the next slab.
    if (floor.stacked) {
      const h = Math.min(1, ((floor.floorRise || 3.6) - 0.27) / 3.743);
      const { box, beam } = frame;
      frame.box = (u, y, v, w, k, ...rest) =>
        box(u, y * h, v, w, k * h, ...rest);
      frame.beam = ([a, b, c], [d, e, f], ...rest) =>
        beam([a, b * h, c], [d, e * h, f], ...rest);
    } else panels.push({ x, z, mesh: lining(p) });
    rake(frame, p.id === oakHall);
    desks(frame, p.id === whiteHall);
    gallery(frame);
    podium(frame, p.id === whiteHall);
  }
  return {
    ids: locations.map((p) => p.id),
    attach(group) {
      if (!panels.length) return;
      for (const { mesh } of panels) group.add(mesh);
      views.set(group, panels);
    },
  };
}
