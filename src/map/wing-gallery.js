import { corridorFixtures } from "../data/v78-hall-layout.js";
import { wingPassages } from "../data/wing-passages.js";
import { standardLandings } from "../data/standard-landings.js";
import { localFrame } from "./interior-furniture.js";

const ivory = 0xf6f5eb,
  steel = 0x9caab2,
  mint = 0xcee0cc,
  green = 0x1e674e,
  oak = 0xb27c53,
  yellow = 0xf2c933;
const portion = (a, b, t) => a.map((p, i) => p + t * (b[i] - p));
const along = (a, b) => -Math.atan2(b[1] - a[1], b[0] - a[0]);
const span = (a, b) => Math.hypot(b[1] - a[1], b[0] - a[0]);
const side = (kit, a, b) => localFrame(kit, ...portion(a, b, 0.5), along(a, b));

// The window band follows one complete wall, including the slight skew
// of the two ends of the bridge. The plan wall stays an unbroken barrier.
function strip(kit, { a, b, wingWindow: { wing, kind, pipes } }) {
  const len = span(a, b);
  if (len < 0.6) return;
  const hall = kind === "foyer";
  const { box, beam } = side(kit, a, b);
  const pier = hall ? 0.131 : 0.241;
  const width = len - 2 * pier;
  const n = hall ? 3 : wing === "Д" ? 10 : 8;
  const glass = wing === "Г" ? 0xbfe2df : 0x9acadd;
  const lower = wing === "Г" ? mint : wing === "Б" ? 0xe6d4bb : 0xe9e6d9;
  for (const s of [-1, 1]) {
    box((s * (len - pier)) / 2, 0.888, 0, pier, 0.87, 0.146, lower);
    box(0, 0.902 + s * 0.382, 0, width, 0.061, 0.137, ivory);
  }
  box(0, 0.91, 0, width, 0.723, 0.032, glass, 0, "glass");
  box(0, 0.494, -0.023, width + 0.05, 0.037, 0.24, ivory);
  box(0, 0.26, -0.087, len - 0.06, 0.459, 0.021, lower);
  for (let i = 0; i <= n; i++) {
    const u = width * (i / n - 0.5);
    box(u, 0.902, 0, i % 2 ? 0.04 : 0.066, 0.762, 0.093, ivory);
    if (i === n || i % 3 !== 0) continue;
    for (const z of [-0.023, 0.023])
      beam([u + 0.132, 0.764, z], [u + 0.323, 1.08, z], 0.011, 0xe3f6f7);
  }
  // Three horizontal pipes on the side without seats. The Б foyer
  // has its own pipe return, behind the model and the railing.
  if (pipes) {
    const color =
      wing === "Г" ? 0x9ebcab : wing === "В" && hall ? 0xc1aa92 : ivory;
    for (const y of [0.123, 0.235, 0.347])
      beam([-0.48 * width, y, -0.149], [0.48 * width, y, -0.149], 0.07, color);
    for (const u of [-0.36, 0, 0.36])
      box(width * u, 0.239, -0.143, 0.047, 0.298, 0.092, steel);
  }
}

// View 073. Two translucent bands stop before the return toward the
// stairs. The door already has a frame and a route to the same centre.
function v316(kit, { a, b, wingWindow: { kind } }) {
  const edge = kind === "v316-end",
    len = span(a, b);
  const end = edge ? portion(a, b, 0.445) : b;
  const { box } = side(kit, a, end);
  const width = span(a, end);
  const n = edge ? 1 : 4;
  box(0, 0.691, 0, width, 1.321, 0.027, 0x829eae, 0, "glass");
  for (let i = 0; i <= n; i++)
    box(
      width * (i / n - 0.5),
      0.682,
      0,
      i === 0 || i === n ? 0.044 : 0.017,
      1.332,
      0.042,
      steel,
    );
  for (const y of [0.062, 1.321]) box(0, y, 0, width, 0.042, 0.09, steel);
  for (const y of [0.604, 0.801])
    box(
      0,
      y,
      0,
      width - 0.044,
      0.174,
      0.034,
      y < 0.7 ? 0xc1d4e0 : 0xa2b4c1,
      0,
      "glass",
    );
  if (!edge) return;
  const wall = side(kit, end, b);
  const w = len - width;
  wall.box(0, 0.601, 0, w, 1.2, 0.145, 0xe9e0ca);
  wall.box(0, 0.238, 0.082, w, 0.476, 0.016, oak);
  wall.box(-w / 2 + 0.189, 0.81, 0.083, 0.301, 0.103, 0.014, 0xd7b146);
}

function grooves(kit, p) {
  const hall = standardLandings.find((h) => h.building === "В");
  const [right, , , left] = p.points;
  const a = hall.point([2.32, 18.34]),
    b = portion(left, right, 0.537);
  const { box } = side(kit, a, b);
  for (const z of [-0.054, 0, 0.054])
    box(0, 0.012, z, span(a, b), 0.012, 0.023, yellow);
}
export function wingGallery(kit, areas, floor, tile) {
  if (floor.stacked || !floor.galleryClearances) return;
  for (const w of floor.walls || []) {
    if (!w.wingWindow) continue;
    const { wing, kind } = w.wingWindow;
    const link = wingPassages.find((p) => p.wing === wing);
    if (kind.startsWith("v316")) {
      if (areas.has(link.b.hall) || areas.has("v-78--floor-2--a1v"))
        v316(kit, w);
      continue;
    }
    const id = kind === "foyer" ? link.b.hall : link.id;
    if (!areas.has(id)) continue;
    strip(kit, w);
    if (kind === "right" && wing !== "Д") {
      tile([id], {
        tint: wing === "Г" ? 0xb4aca6 : 0xd9d3c8,
        dark: 0x9a8d7e,
        repeat: 3.58,
        rotation: along(w.a, w.b),
      });
      if (wing === "В" && floor.observedLandings?.includes(link.b.hall)) {
        const p = floor.polygons.find((p) => p.id === id);
        if (p) grooves(kit, p);
      }
    }
  }
}

export function linkFrame(kit, item) {
  const { wing, x, z, turn, width } = item;
  if (!wing || wing === "Д") return;
  const { box, dot, beam } = localFrame(kit, x, z, turn);
  const frame = wing === "Г" ? green : ivory;
  box(0, 0.21, 0, width - 0.026, 0.411, 0.08, frame);
  box(0, 0.424, 0, width - 0.017, 0.038, 0.108, frame);
  for (const s of [-1, 1]) {
    const u = item.side * (width / 2 - 0.121),
      v = s * 0.099;
    for (const y of [0.677, 0.878])
      beam([u, y, v], [u, y, s * 0.04], 0.019, frame);
    beam([u, 0.677, v], [u, 0.878, v], 0.022, frame);
  }
  if (item.side === 1) {
    if (wing !== "В") dot(-0.09, 0.992, 0, 0.056, yellow, 0, 0.046);
    if (wing === "Б") {
      // A still detail of the display in 004, never a live clock.
      box(0, 1.58, 0, 0.642, 0.176, 0.107, 0x293740);
      kit.sign(
        x - 0.059 * Math.sin(turn),
        1.58,
        z - 0.059 * Math.cos(turn),
        0.521,
        0.129,
        ["12:21"],
        { angle: turn + Math.PI, color: "#67ebdd", resolution: 192 },
      );
    }
  }
}

// Short strokes in plan mode, inside the existing walls. The centre
// opening, rather than the whole width of the link, is the walking lane.
export function galleryPlan(floor) {
  if (!floor?.galleryClearances) return;
  const lines = [];
  for (const item of corridorFixtures(floor)) {
    const { turn, width, depth, kind, x, z } = item;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    const trace = (u, v) =>
      lines.push(x + u * c + v * s, 0.147, z - u * s + v * c);
    const w = width / 2,
      d = depth / 2;
    for (const dir of [-1, 1]) {
      trace(-w, d * dir);
      trace(w, d * dir);
      trace(w * dir, -d);
      trace(w * dir, d);
    }
    if (kind === "bench") {
      trace(-w, 0);
      trace(w, 0);
    }
  }
  return lines.length ? lines : null;
}
