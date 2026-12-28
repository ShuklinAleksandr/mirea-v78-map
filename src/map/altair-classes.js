import { altairUpper, corridorSeats } from "../data/altair-classes.js";
import { planFrame, planFixture } from "./equipment-plan.js";
import { glassPanels } from "./itht-museum.js";
import { localFrame, ink, porcelain, iron } from "./interior-furniture.js";
import { labFixturesPlan } from "./lab-furniture.js";
import { altairPane, altairPier } from "./altair-labs.js";

const end = [-1, 1],
  half = Math.PI / 2;
const steel = 0x9ca6ac,
  grey = 0x656e77,
  white = 0xe6e5df;
const red = 0xb73936,
  yellow = 0xf5c319,
  blue = 0x254790,
  black = 0x272b35;
const shown = (f) =>
  f?.altairRooms && f.level === 2
    ? altairUpper.filter((r) =>
        f.polygons.some((p) => p.id === r.id && p.altairIdentity),
      )
    : [];
const lecture = ["amber", "ivory", "lime"];
const banks = ["butter", "ivoryPC", "office"];
const blueRows = (d) => (d > 3 ? 6 : 2);
const pcCount = (w) => Math.max(2, Math.floor(w / 0.718));
function schoolPositions(cx, cz, index, draw) {
  for (const s of end)
    for (const t of end)
      draw(
        cx + 0.508 * s,
        cz + 0.566 * t,
        (t > 0 ? 0 : Math.PI) + s * t * index * 0.122,
      );
}
export function altairClassDetail(floor) {
  const lines = [];
  for (const r of shown(floor))
    for (const p of r.fixtures) {
      const { x, z, u, v, type, index } = p;
      if (lecture.includes(type)) {
        const span = (u - x) / 5;
        for (let i = 0; i < 5; i++) {
          const { rect } = planFrame(
            lines,
            x + (i + 0.5) * span,
            (z + v) / 2,
            half,
          );
          for (const s of end) rect(s * (v - z) * 0.234, 0.295, 0.391, 0.346);
        }
      } else if (type === "blue") {
        const rows = blueRows(v - z),
          pitch = (v - z) / rows;
        const { rect } = planFrame(lines, x, z);
        for (let i = 0; i < rows; i++)
          for (let j = 0; j < index; j++)
            rect(
              ((j + 0.5) * (u - x)) / index,
              (i + 0.5) * pitch,
              0.461,
              0.447,
            );
      } else if (type === "school") {
        schoolPositions((x + u) / 2, (z + v) / 2, index, (a, b, turn) => {
          const { monitor, rect } = planFrame(lines, a, b, turn);
          monitor(0, -0.309, 0.526, 0.242, 0.404, 0.137);
          rect(0, 0.294, 0.443, 0.377);
        });
      } else if (banks.includes(type)) {
        const { monitor, w } = planFixture(lines, r, p, index * half);
        const n = pcCount(w);
        for (let i = 0; i < n; i++)
          monitor(
            w * ((i + 0.5) / n - 0.5),
            -0.317,
            0.483,
            0.258,
            0.398,
            0.122,
          );
      }
    }
  return lines;
}
export function altairClassPlan(f) {
  const rows = shown(f);
  if (!rows.length) return null;
  const fixtures = [...rows.flatMap((r) => r.fixtures), ...corridorSeats];
  const lines = labFixturesPlan(fixtures);
  for (const { x, z, u, v, type } of fixtures) {
    const line = (a, b, c, d) => lines.push(a, 0.14, b, c, 0.14, d);
    const count =
      type === "butter" || type === "ivoryPC"
        ? 0
        : type === "blue"
          ? blueRows(v - z)
          : lecture.includes(type)
            ? 5
            : 0;
    for (let i = 1; i < count; i++) {
      if (type === "blue")
        line(x, z + (i * (v - z)) / count, u, z + (i * (v - z)) / count);
      else line(x + (i * (u - x)) / count, z, x + (i * (u - x)) / count, v);
    }
    if (type === "butter" || type === "ivoryPC") {
      if (u - x > v - z) line((x + u) / 2, z, (x + u) / 2, v);
      else line(x, (z + v) / 2, u, (z + v) / 2);
    }
    if (type === "school") {
      line(x + 0.2, z + 0.19, u - 0.2, v - 0.19);
      line(u - 0.2, z + 0.19, x + 0.2, v - 0.19);
    }
  }
  return lines;
}
function partition(kit, props, { a, b, altairFold: paint }) {
  const x = (a[0] + b[0]) / 2,
    z = (a[1] + b[1]) / 2;
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]),
    w = Math.hypot(b[1] - a[1], b[0] - a[0]);
  const { box } = localFrame(kit, x, z, angle),
    near = localFrame(props, x, z, angle);
  if (paint === "lemon") {
    box(0, 0.718, 0, w, 1.425, 0.14, 0xe3ce28);
    return;
  }
  box(0, 1.308, 0, w, 0.064, 0.107, steel);
  const count = Math.ceil(w / 0.938);
  for (let i = 0; i < count; i++) {
    const c = w * ((i + 0.5) / count - 0.5);
    box(
      c,
      0.656,
      0,
      w / count - 0.023,
      1.277,
      0.134,
      paint === "navy" ? 0x324571 : i % 2 ? 0x92a6ce : 0x9dacd2,
    );
    near.box(c - (w / count) * 0.5, 0.663, 0, 0.014, 1.31, 0.143, grey);
  }
}
// Leave thresholds open. A closed grey leaf on the side wall next to
// the lectern does not imply access to the unidentified room behind it.
function framing(kit, props, f) {
  const { box, sign } = kit;
  for (const d of f.doors) {
    const code = d.id.slice((f.id + "-door-").length);
    if (
      ![
        "169",
        "170",
        "172",
        "179",
        "185",
        "171",
        "173",
        "174",
        "175",
        "176",
        "177",
        "178",
        "181",
        "182",
        "186",
        "187",
        "188",
        "192",
        "altair-207v-200",
        "altair-208",
      ].includes(code)
    )
      continue;
    const a = d.a,
      b = d.b,
      x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]),
      w = Math.hypot(b[1] - a[1], b[0] - a[0]);
    const q = localFrame(kit, x, z, angle);
    const fold = ["171", "175", "177", "186", "188"].includes(code);
    const clear = [
      "169",
      "170",
      "172",
      "179",
      "185",
      "174",
      "173",
      "181",
      "187",
      "altair-207v-200",
    ].includes(code);
    const h = fold ? 1.339 : 2.081;
    q.box(0, h, 0, w + 0.048, 0.071, 0.122, clear ? white : grey);
    for (const s of end)
      q.box(
        s * (w / 2 - 0.022),
        h / 2,
        0,
        0.044,
        h,
        0.135,
        clear ? white : steel,
      );
    if (clear && code !== "174")
      q.box(-w / 2 + 0.011, 1.273, 0, 0.081, 0.126, 0.137, yellow);
  }
  for (const [x, z, a, w, n] of [
    [-96.067, -7.214, 0, 0.317, "208"],
    [-70.964, -10.567, -half, 0.348, "205"],
    [-72.781, 0.872, half, 0.386, "200"],
    [-71.035, -5.684, -half, 0.388, "206"],
    [-86.994, -1.529, -half, 0.446, "200"],
  ]) {
    box(x, 1.055, z, w, 0.223, 0.026, porcelain, a);
    sign(
      x + 0.016 * Math.sin(a),
      1.061,
      z + 0.016 * Math.cos(a),
      w - 0.018,
      0.158,
      [n],
      { angle: a, background: "#f3f4f4", color: "#264678", resolution: 128 },
    );
  }
  // Closed side doors seen from 23 and behind the stand in 30.
  for (const [x, z, turn] of [
    [-86.668, -9.327, half],
    [-64.704, -7.044, 0],
  ]) {
    const q = localFrame(kit, x, z, turn);
    q.box(0, 1.003, 0, 0.841, 2.001, 0.031, 0x89919c);
    q.box(0.335, 0.958, 0.041, 0.134, 0.024, 0.051, iron);
    q.box(0, 2.017, 0, 0.872, 0.049, 0.036, grey);
  }
  // Pattern on the long opaque wall inside the IT school. Building
  // outlines and the blue line are schematic, with no external texture.
  for (let i = 0; i < 11; i++) {
    const x = -70.487 + i * 0.432,
      h = 0.258 + 0.126 * ((i * 7) % 5);
    for (const s of end)
      props.box(
        x + 0.186 * s,
        0.217 + h / 2,
        -7.036,
        0.016,
        h,
        0.013,
        0x5782bb,
      );
    props.box(x, 0.217 + h, -7.036, 0.382, 0.018, 0.013, 0x5782bb);
  }
  sign(-68.64, 1.045, -7.023, 1.897, 0.349, ["IT ШКОЛА SAMSUNG"], {
    color: "#254894",
    resolution: 256,
  });
}
function classBank(kit, props, p) {
  const { x, z, u, v, type } = p;
  const count = 5,
    span = (u - x) / count,
    w = v - z;
  const yellowSeats = type === "amber",
    blackBase = type === "lime";
  kit.shade((x + u) / 2, (z + v) / 2, u - x, v - z);
  for (let i = 0; i < count; i++) {
    const a = x + (i + 0.5) * span,
      b = (z + v) / 2;
    const { box } = localFrame(kit, a, b, half),
      near = localFrame(props, a, b, half);
    const d = Math.min(0.633, span * 0.547);
    box(0, 0.719, -0.182, w - 0.054, 0.052, d, blackBase ? 0xb6b833 : steel);
    box(0, 0.756, -0.182, w - 0.042, 0.036, d, porcelain);
    for (const s of end) {
      const k = s * (w / 2 - 0.076),
        b = blackBase ? black : steel;
      near.box(k, 0.353, -0.182, 0.041, 0.699, 0.059, b);
      near.box(k, 0.034, -0.182, 0.045, 0.04, d - 0.057, b);
      const c = s * w * 0.234;
      near.box(
        c,
        0.449,
        0.295,
        0.391,
        0.055,
        0.346,
        yellowSeats ? 0xe1b638 : blue,
      );
      near.box(c, 0.646, 0.454, 0.387, 0.347, 0.042, white);
      for (const j of end)
        near.box(c + j * 0.147, 0.226, 0.312, 0.019, 0.443, 0.217, steel);
    }
  }
}
function seats(kit, props, { x, z, u, v, index }) {
  const rows = blueRows(v - z),
    pitch = (v - z) / rows;
  for (let i = 0; i < rows; i++) {
    const c = z + (i + 0.5) * pitch;
    kit.shade((x + u) / 2, c, u - x, 0.539);
    for (let j = 0; j < index; j++) {
      const m = x + ((j + 0.5) * (u - x)) / index;
      // Blue mesh backs, black cushions and cantilever frames.
      kit.box(m, 0.464, c, 0.461, 0.075, 0.447, black);
      kit.box(m, 0.726, c + 0.197, 0.433, 0.389, 0.044, blue);
      props.box(m, 0.729, c + 0.222, 0.477, 0.418, 0.016, 0x1d3e83);
      for (const s of end) {
        const a = m + s * 0.216;
        props.box(a, 0.248, c - 0.153, 0.026, 0.441, 0.037, grey);
        props.box(a, 0.039, c, 0.024, 0.025, 0.421, steel);
        props.box(a, 0.558, c - 0.037, 0.026, 0.195, 0.026, black);
        props.box(a, 0.642, c + 0.049, 0.032, 0.031, 0.253, black);
      }
    }
  }
}
function computer(kit, props, x, z, a) {
  const { box } = localFrame(kit, x, z, a),
    near = localFrame(props, x, z, a);
  box(0, 0.74, -0.182, 0.917, 0.051, 0.618, 0x355cac);
  for (const s of end)
    near.box(0.423 * s, 0.363, -0.195, 0.044, 0.699, 0.517, white);
  near.box(0.279, 0.251, -0.133, 0.182, 0.453, 0.374, black);
  near.box(0, 0.88, -0.309, 0.047, 0.236, 0.071, ink);
  box(0, 1.123, -0.309, 0.526, 0.358, 0.057, black);
  near.box(0, 1.124, -0.278, 0.479, 0.302, 0.017, 0x253546);
  near.box(0, 0.789, -0.067, 0.404, 0.027, 0.137, black);
  near.box(0.285, 0.801, -0.06, 0.067, 0.042, 0.101, ink);
  near.box(0, 0.234, 0.3, 0.052, 0.418, 0.069, iron);
  near.box(0, 0.433, 0.294, 0.443, 0.056, 0.377, blue);
  near.box(0, 0.69, 0.447, 0.441, 0.432, 0.067, blue);
}
function school(kit, props, { x, z, u, v, index }) {
  const cx = (x + u) / 2,
    cz = (z + v) / 2;
  kit.shade(cx, cz, u - x, v - z);
  schoolPositions(cx, cz, index, (x, z, a) => computer(kit, props, x, z, a));
}
function monitorBank(kit, props, p) {
  const { x, z, u, v, index, type } = p;
  const a = index * half,
    w = index ? v - z : u - x,
    d = index ? u - x : v - z;
  const cx = (x + u) / 2,
    cz = (z + v) / 2;
  const { box } = localFrame(kit, cx, cz, a);
  const near = localFrame(props, cx, cz, a);
  const n = pcCount(w);
  const colour = type === "butter" ? 0xe0b44b : porcelain;
  kit.shade(cx, cz, u - x, v - z);
  for (const s of end)
    box(
      s * (w / 2 - 0.055),
      0.37,
      -0.163,
      0.044,
      0.703,
      d - 0.417,
      type === "butter" ? black : iron,
    );
  box(0, 0.743, -0.19, w, 0.063, d - 0.387, colour);
  for (let i = 0; i < n; i++) {
    const j = w * ((i + 0.5) / n - 0.5);
    box(j, 1.108, -0.317, 0.483, 0.296, 0.056, black);
    near.box(j, 1.106, -0.284, 0.455, 0.259, 0.017, ink);
    near.box(j, 0.884, -0.332, 0.042, 0.216, 0.041, grey);
    near.box(j, 0.786, -0.059, 0.398, 0.024, 0.122, black);
    near.box(j + 0.254, 0.797, -0.053, 0.066, 0.025, 0.08, iron);
    near.box(
      j,
      0.433,
      0.248,
      0.411,
      0.069,
      0.327,
      type === "butter" ? blue : 0xd9b444,
    );
    near.box(j, 0.636, 0.403, 0.398, 0.333, 0.047, white);
    for (const s of end)
      near.box(j + s * 0.158, 0.223, 0.223, 0.023, 0.449, 0.25, steel);
  }
}
function other(kit, props, p) {
  const { x, z, u, v, type } = p;
  const cx = (x + u) / 2,
    cz = (z + v) / 2,
    w = u - x,
    d = v - z;
  if (banks.includes(type)) return monitorBank(kit, props, p);
  if (type === "sofa") {
    kit.shade(cx, cz, w, d);
    kit.box(cx, 0.222, cz, w, 0.291, d, 0x293d71);
    kit.box(cx, 0.514, cz + d / 2 - 0.054, w, 0.46, 0.104, blue);
    for (let j = 0; j < 3; j++)
      kit.box(
        cx + ((j - 1) * w) / 3,
        0.383,
        cz - 0.045,
        w / 3 - 0.016,
        0.058,
        d - 0.082,
        0x38599a,
      );
    return;
  }
  if (type === "copier") {
    kit.box(cx, 0.272, cz, w, 0.521, d, 0xd7b948);
    kit.box(cx, 0.688, cz, w - 0.047, 0.29, d - 0.086, ink);
    props.box(cx, 0.868, cz, w - 0.078, 0.041, d - 0.132, black);
    return;
  }
  if (type === "case") {
    kit.box(cx, 0.716, cz, w, 1.423, d, 0xb5b6b0);
    return;
  }
  if (type === "pier") return altairPier(kit, cx, cz, w, d);
  if (lecture.includes(type)) return classBank(kit, props, p);
  if (type === "blue") return seats(kit, props, p);
  if (type === "school") return school(kit, props, p);
  if (type === "hallScreen") {
    kit.box(cx, 1.686, cz, w, 1.724, d, black);
    kit.box(cx, 1.688, cz + 0.092, w - 0.112, 1.617, 0.019, 0x2d3035);
    return;
  }
  if (type === "flags") {
    for (const s of end) {
      const a = cx + s * 0.339;
      kit.round(a, 0.058, cz, 0.148, 0.068, 0x987039);
      kit.box(a, 1.053, cz, 0.027, 2.031, 0.03, 0xbc905b);
      for (const [j, c] of (s > 0
        ? [red, blue, porcelain]
        : [yellow, blue, blue]
      ).entries())
        kit.box(a + 0.111, 1.263 + j * 0.263, cz, 0.214, 0.262, 0.074, c);
    }
    return;
  }
  if (type === "speaker") {
    kit.box(cx, 0.043, cz, w, 0.074, d, grey);
    kit.box(cx, 0.596, cz, 0.29, 1.106, 0.266, steel);
    kit.box(cx, 1.157, cz, w, 0.095, d, grey);
    kit.box(cx, 1.215, cz - 0.021, w * 0.889, 0.021, d * 0.644, ink);
    props.box(cx, 1.225, cz - 0.187, w * 0.599, 0.019, 0.094, white);
    kit.beam(
      [cx + 0.261, 1.168, cz],
      [cx + 0.237, 1.447, cz + 0.207],
      0.017,
      ink,
    );
    return;
  }
  const side =
    type === "sectionScreen" || type === "board" || type === "ictScreen";
  const width = side ? d : w;
  const q = localFrame(
    kit,
    cx,
    cz,
    side ? half * (p.index === -1 ? -1 : 1) : 0,
  );
  if (type === "stand") {
    q.box(0, 0.923, 0, width, 1.838, 0.059, 0xeaecef, -0.151);
    q.box(-width * 0.412, 1, 0.135, 0.215, 1.587, 0.053, blue);
    for (let j = 0; j < 4; j++)
      q.box(
        -width * 0.412,
        0.241 + j * 0.306,
        0.17,
        0.211,
        0.289,
        0.03,
        [yellow, red, 0x4c9a63, 0x729ed1][j],
      );
    q.box(0, 1.698, 0.018, width, 0.305, 0.077, blue, -0.151);
    return;
  }
  const h = type === "schoolBoard" ? 1.394 : 1.215;
  q.box(0, h, 0, width, 0.683, 0.063, type === "board" ? steel : black);
  q.box(
    0,
    h,
    0.04,
    width - 0.062,
    0.618,
    0.022,
    type === "board" ? porcelain : 0x303a44,
  );
  if (type !== "schoolBoard") {
    q.box(0, 0.472, 0, 0.039, 0.917, 0.059, grey);
    q.box(0, 0.056, 0, width * 0.67, 0.073, 0.146, steel);
  }
}
export function altairClasses(kit, f, tile, details, finishes) {
  const rows = shown(f);
  if (!rows.length) return [];
  const panes = glassPanels("Альтаир · конференц-зал и классы");
  const props = details.fittings();
  for (const w of f.walls || []) {
    if (w.altairFold) partition(kit, props, w);
    else if (w.altairGlass) altairPane(kit, props, panes, w);
  }
  framing(kit, props, f);
  for (const r of rows) for (const q of r.fixtures) other(kit, props, q);
  for (const p of corridorSeats) other(kit, props, p);
  // The wall lettering is visible only in 204, to the right of the TV.
  kit.sign(-65.028, 1.017, -21.421, 1.737, 0.265, ["Яндекс Лицей"], {
    color: "#364963",
    resolution: 256,
  });
  for (const x of [-84.37, -80.84, -77.16, -73.552])
    kit.box(x, 0.01, -15.705, 0.495, 0.01, 0.062, 0xa74547);
  const ids = rows.map((r) => r.id);
  tile(ids, { tint: 0xd9d7cc, repeat: 2.35 });
  const glass = panes.finish();
  if (glass) finishes.push(glass);
  return ids;
}
