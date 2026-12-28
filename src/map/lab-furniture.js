import { localFrame, porcelain, iron, ink } from "./interior-furniture.js";

const steel = 0x9da8ad,
  black = 0x292f39,
  ash = 0xbcbab1,
  metal = 0x737e88;
const trim = 0xb3bfc9,
  pale = 0xe6edf2,
  blue = 0x284785,
  glass = 0x92b5c7;
export function fixturePose(r, point, angle, turn = 0) {
  const [x, z] = point([(r.x + r.u) / 2, (r.z + r.v) / 2]);
  const swap = Math.abs(Math.sin(turn)) > 0.5;
  const [w, d] = swap ? [r.v - r.z, r.u - r.x] : [r.u - r.x, r.v - r.z];
  return { x, z, w, d, a: angle + turn };
}
export function fixtureFrame(kit, r, point, angle, turn = 0) {
  const { x, z, w, d, a } = fixturePose(r, point, angle, turn);
  const frame = localFrame(kit, x, z, a);
  frame.shade(0, 0, w, d);
  return { ...frame, w, d };
}
export function cupboard(
  { box, w, d },
  h,
  panels,
  colour = porcelain,
  full = false,
) {
  box(0, 0.055, 0, w - 0.068, 0.11, d - 0.082, iron);
  box(0, h / 2 + 0.033, -0.027, w - 0.011, h - 0.066, d - 0.054, trim);
  for (let i = 0; i < panels; i++) {
    const x = ((i + 0.5 - panels * 0.5) * w) / panels;
    box(
      x,
      (h + 0.08) * 0.5,
      d * 0.5 - 0.045,
      w / panels - 0.018,
      h - 0.102,
      0.044,
      colour,
    );
    const v = full ? (i % 2 === 0 ? 1 : -1) * (w / (panels * 2) - 0.06) : 0;
    box(
      x + v,
      full ? h * 0.57 : h - 0.098,
      d / 2 - 0.022,
      full ? 0.019 : Math.min(0.134, (w / panels) * 0.46),
      full ? 0.151 : 0.019,
      0.03,
      iron,
    );
  }
}
export function labLaptop({ box }, x, y, z, colour = 0x95413b) {
  box(x, y + 0.014, z, 0.269, 0.028, 0.169, ink);
  box(x, y + 0.031, z, 0.21, 0.012, 0.09, iron);
  box(x, y + 0.116, z - 0.077, 0.272, 0.195, 0.024, ink);
  box(x, y + 0.118, z - 0.062, 0.25, 0.159, 0.011, colour);
  for (let i = 0; i < 3; i++)
    box(
      x - 0.022 + i * 0.01,
      y + 0.155 - i * 0.026,
      z - 0.056,
      0.144 - i * 0.026,
      0.006,
      0.003,
      pale,
    );
}
export function shelfItems({ round }, count, x, y, z, span) {
  const tones = [0xbcd2dd, 0xacc7cb, 0xd99850, 0xebe4c7, 0x719ba6];
  for (let i = 0; i < count; i++) {
    const u = x + ((i - 0.5 * (count - 1)) * span) / count;
    const h = 0.058 + ((i * 3) % 5) * 0.021;
    const r = Math.min((span / count) * 0.37, 0.034);
    round(u, y + h / 2, z, r, h, tones[i % tones.length]);
    round(u, y + h + 0.009, z, 0.62 * r, 0.02, i % 3 === 0 ? 0xb44137 : blue);
  }
}
export function hood(
  frame,
  { cobalt = false, laptop = false, neutral = false } = {},
) {
  const { w, d, box, round } = frame,
    h = cobalt ? 1.95 : neutral ? 1.917 : 1.757;
  const border = cobalt ? blue : neutral ? 0xb5b7ba : 0xd9c899;
  cupboard(frame, 0.689, 4);
  box(
    0,
    0.719,
    0,
    w,
    0.06,
    d,
    cobalt ? 0xb2bfcf : neutral ? 0x9ba6a9 : 0xeadcbb,
  );
  box(
    0,
    1.21,
    0.025 - d / 2,
    w - 0.05,
    1,
    0.038,
    cobalt ? 0x95acb8 : neutral ? 0xc2cbcc : 0xfff1d2,
  );
  for (const x of [
    -(w - 0.051) * 0.5,
    (w - 0.051) * 0.5,
    ...(cobalt ? [] : [0]),
  ])
    box(x, h * 0.5 + 0.369, 0, 0.048, h - 0.735, d, border);
  box(0, h - 0.049, 0, w, 0.098, d, border);
  box(
    0,
    h - 0.176,
    d * 0.5 - 0.027,
    w - 0.092,
    0.208,
    0.037,
    cobalt ? glass : pale,
  );
  box(0, h - 0.294, d * 0.5 - 0.034, w, 0.028, 0.03, border);
  box(0, h - 0.118, -0.013, w - 0.14, 0.027, 0.063, 0xfffcf6, 0, "light");
  if (neutral) {
    for (const s of [-1, 1]) {
      const x = s * w * 0.25;
      box(x, 1.165, 0.016, w * 0.5 - 0.062, 0.01, d - 0.091, trim);
      const h = s > 0 ? 0.81 : 0.313;
      box(
        x,
        1.585 - h / 2,
        d * 0.5 - 0.044,
        w * 0.5 - 0.05,
        h,
        0.017,
        0xaccfe3,
        0,
        "glass",
      );
      box(x, 1.577 - h, d * 0.5 - 0.044, w * 0.5 - 0.04, 0.022, 0.041, iron);
      box(x, 0.66, d * 0.5 - 0.01, 0.152, 0.04, 0.008, 0xe2e8eb);
      for (const sign of [-1, 1])
        box(
          x + 0.049 * sign,
          0.659,
          d * 0.5 - 0.005,
          0.019,
          0.022,
          0.009,
          sign === 1 ? 0x287a5a : iron,
        );
    }
    return;
  }
  if (cobalt) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.28;
      box(x, 0.782, 0.14, 0.204, 0.062, 0.202, blue);
      round(x, 0.825, 0.135, 0.091, 0.028, pale);
      box(x, 0.862, -0.142, 0.185, 0.226, 0.103, trim);
    }
    for (let i = -1; i <= 1; i++)
      box(0, 1.145 + 0.103 * i, -0.202, w - 0.109, 0.012, 0.103, iron);
  } else {
    if (laptop) labLaptop(frame, -0.268, 0.751, 0.105);
    else shelfItems(frame, 4, -0.314, 0.751, 0.065, 0.331);
    box(0.297, 0.894, -0.074, 0.271, 0.293, 0.165, 0xaab6b7);
    box(0.291, 0.926, 0.011, 0.217, 0.092, 0.012, ink);
    for (const side of [-1, 1])
      box(
        0.298 + side * 0.053,
        0.817,
        0.021,
        0.047,
        0.034,
        0.027,
        side > 0 ? blue : porcelain,
      );
    for (let i = -1; i <= 1; i++)
      box(i * 0.289, 1.147, -d * 0.5 + 0.056, 0.125, 0.061, 0.041, trim);
  }
}
export function labFixturesPlan(fixtures) {
  const lines = [];
  for (const a of fixtures) {
    if (a.type === "fire") continue;
    const pts = a.points;
    const line = ([x, z], [u, v]) => lines.push(x, 0.14, z, u, 0.14, v);
    pts.forEach((p, i) => line(p, pts[(i + 1) % pts.length]));
    if (["island", "blue", "hood", "south"].includes(a.type)) {
      const mid = (p, q) => p.map((c, i) => (c + q[i]) / 2);
      line(mid(pts[0], pts[1]), mid(pts[3], pts[2]));
    }
  }
  return lines;
}

export function table({ box, w, d }, centre = 0, span = w) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = centre + a * (span * 0.5 - 0.033),
        z = b * (d * 0.5 - 0.032);
      box(x, 0.366, z, 0.032, 0.706, 0.031, steel);
      box(x, 0.019, z, 0.036, 0.038, 0.038, black);
    }
  box(centre, 0.677, 0, span - 0.027, 0.075, d - 0.032, porcelain);
  box(centre, 0.722, 0, span - 0.004, 0.018, d, ink);
  box(centre, 0.747, 0, span - 0.004, 0.033, d, ash);
}

export function extraction(f, index) {
  hood(f, { neutral: true });
  const { w, box, round, beam } = f;
  const branch = index === 1 ? -w * 0.49 : 0;
  const x = w * 0.236;
  for (const u of [-x, x]) {
    round(u, 2.025, 0, 0.065, 0.222, steel);
    round(u, 2.069, 0, 0.073, 0.028, metal);
  }
  const from = Math.min(branch, -x);
  beam([from, 2.149, 0], [x, 2.149, 0], 0.112, steel);
  for (let i = 0; i < 7; i++)
    box(
      from + 0.05 + ((x - from - 0.1) * i) / 6,
      2.149,
      0,
      0.012,
      0.122,
      0.119,
      metal,
    );
  const bend = branch + 0.143;
  round(bend, 2.268, 0, 0.066, 0.235, steel);
  beam([bend, 2.353, 0], [bend, 2.456, -0.09], 0.115, steel);
  beam([bend, 2.456, -0.09], [bend, 2.456, -0.326], 0.115, steel);
}

export function reveal(kit, t, paint) {
  const { a, b, opening, centre } = t;
  const w = Math.hypot(
    opening.b[0] - opening.a[0],
    opening.b[1] - opening.a[1],
  );
  const { box } = localFrame(
    kit,
    ...centre,
    -Math.atan2(b[1] - a[1], b[0] - a[0]),
  );
  for (const side of [-1, 1])
    box(
      side * (w * 0.5 + 0.019),
      0.899,
      0,
      0.048,
      1.798,
      0.175,
      paint ?? 0x646e75,
    );
  box(0, 1.829, 0, w + 0.087, 0.065, 0.175, paint ?? 0x69757c);
}
