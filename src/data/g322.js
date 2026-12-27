import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingPlan,
  nearPortal,
  toLocal,
  toPlan,
} from "./standard-stairs.js";
import { gFixtures } from "./g322-furniture.js";

// See docs/vr-audit/g322-fit.json. Upper case keys are the rooms in
// order along the courtyard windows. H and K are the two parts of one
// corridor. The seam between them is not a wall or a security barrier.
export const gFrame = {
  origin: [-34.139, -55.1926],
  axisU: [0.94373937, -0.33069019],
  axisV: [0.33069019, 0.94373937],
  size: [1, 1],
};
export const gPoint = (uv) => toPlan(gFrame, uv);
export const gLocal = (p) => toLocal(gFrame, p);
const room = (k) => "v-78--floor-2--" + k;
const common = (k) => "v-78-floor2-area-" + k;
export const gIds = {
  H: common(213),
  K: common(243),
  out: common(238),
  A: room("a46"),
  A1: room("a3f"),
  B: room("a4x"),
  B1: room("a4a"),
  V: room("a50"),
  G: room("a4d"),
};
const outlines = {
  H: "47770ea3",
  K: "83a3a4db",
  out: "390316f0",
  A: "1a5a4452",
  A1: "a96a1adf",
  B: "690fca23",
  B1: "9a3e6ead",
  V: "c8f6996e",
  G: "2fa99a88",
};
const key = (i) => "v-78-floor2-door-" + i;
const registration = "g322-plan-and-panorama";
const confidence = "approximate-plan-registration";
const upperLeft = [-36.426, -62.0776],
  lowLeft = [-36.179, -61.3126],
  left = [-34.139, -55.1926],
  bottomLeft = [-32.968, -51.5036];
const x0 = [-28.463, -64.7936],
  x1 = [-26.262, -57.9466],
  x2 = [-24.924, -53.8606];
const y0 = [-20.513, -67.5816],
  y1 = [-18.303, -60.7416],
  y2 = [-16.954, -56.6426];
const east = [-12.628, -70.3136],
  eastEnd = [-10.758, -64.5986];
const onLine = (a, b, z) => {
  const v = gLocal(a)[1];
  const t = (z - v) / (gLocal(b)[1] - v);
  return a.map((n, i) => n + t * (b[i] - n));
};
// Keep structural lines and the perimeter on the original sheet.
// Only the light partitions slide along these lines.
const start = onLine(left, bottomLeft, 0.36),
  L = onLine(x1, x2, 0.36);
const M = onLine(x1, x2, 1.87),
  N = onLine(y1, y2, 1.87);
const S = onLine(upperLeft, lowLeft, -6.7),
  S2 = onLine(x0, x1, -6.7);
const T = onLine(x0, x1, -5.5),
  T2 = onLine(y0, y1, -5.5);
const Y = onLine(y0, y1, -5.2),
  Y2 = onLine(east, eastEnd, -5.2);
function door(name, outer, inner, axis, offset, span, a, b, no) {
  const p = (x) => (axis ? onLine(a, b, x) : gPoint([x, gLocal(a)[1]]));
  return {
    name,
    outer,
    inner,
    axis,
    id: no ? key(no) : "observed-door:" + gIds[inner],
    a: p(offset - span / 2),
    b: p(offset + span / 2),
    start: a,
    end: b,
  };
}
export const gOpenings = {
  entry: door("entry", "out", "H", 1, 1.27, 1.5, start, bottomLeft, 223),
  A: door("A", "H", "A", 0, 1.83, 1.23, start, L),
  B: door("B", "K", "B", 0, 12.59, 1.23, M, N),
  V: door("V", "K", "V", 1, 2.86, 1.23, N, y2, 216),
  B1: door("B1", "B", "B1", 0, 13.23, 0.85, T, T2),
  G: door("G", "V", "G", 0, 21.33, 0.86, Y, Y2),
};
export const gLeaf = door("A1", "A", "A1", 0, 0.626, 0.855, S, S2);
export const gObstacles = Object.entries(gFixtures).flatMap(([k, items]) =>
  items.map(({ ring }) => ({
    areaId: gIds[k],
    points: ring.map(gPoint),
    source: registration,
  })),
);

function shapes({ H, K, A1, B1, G, V }) {
  return {
    H: [...H.slice(0, 5), M, L, start, ...H.slice(7)],
    K: [K[0], N, M, ...K.slice(3)],
    A: [L, x1, T, S2, S, lowLeft, left, start],
    A1: [...A1.slice(0, 5), S, S2, ...A1.slice(5)],
    B: [T2, T, x1, L, M, N, y1, Y],
    B1: [...B1, T, T2],
    V: [Y2, Y, y1, N, ...V.slice(3)],
    G: [...G.slice(0, 5), T2, Y, Y2, ...G.slice(5)],
  };
}
const original = {
  223: [
    [-33.5692, -53.3977],
    [-33.3272, -52.6352],
  ],
  239: [
    [-25.916, -56.8901],
    [-25.6671, -56.1298],
  ],
  216: [
    [-17.9539, -59.6807],
    [-17.7038, -58.9208],
  ],
};
const oldWalls = [
  [upperLeft, x0],
  [x0, y0],
  [y0, east],
  [x1, left],
  [y1, x1],
  [left, original[223][0]],
  [original[223][1], bottomLeft],
  [x1, original[239][0]],
  [original[239][1], x2],
  [y1, original[216][0]],
  [original[216][1], y2],
];
const same = (w, [a, b]) =>
  (nearPortal(w.a, a) && nearPortal(w.b, b)) ||
  (nearPortal(w.a, b) && nearPortal(w.b, a));
const cache = new WeakMap();
export function withG322Floor(floor) {
  if (floor?.id !== "v-78-floor2" || floor.g322 || !knownWingPlan(floor))
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  if (!floor.polygons || !floor.doors || !floor.walls) return floor;
  const pts = {},
    byId = new Map();
  for (const [k, id] of Object.entries(gIds)) {
    const a = floor.polygons.find((p) => p.id === id);
    if (planOutlineKey(a) !== outlines[k]) return floor;
    pts[k] = a.points;
    byId.set(id, k);
  }
  const replaced = new Set();
  for (const [n, pair] of Object.entries(original)) {
    const matches = floor.doors.filter((d) => d.id === key(n) && same(d, pair));
    if (matches.length !== 1) return floor;
    replaced.add(matches[0]);
  }
  const old = floor.walls.filter((w) => w.source === "source-svg-boundary");
  const cut = new Set();
  for (const pair of oldWalls) {
    const hits = old.filter((w) => same(w, pair));
    if (hits.length !== 1) return floor;
    cut.add(hits[0]);
  }
  const windows = [
    [pts.H[9], pts.H[0]],
    [pts.H[3], x2],
    [x2, pts.K[4]],
    [pts.K[4], y2],
    [y2, pts.V[4]],
    [pts.B1[2], pts.B1[1]],
    [pts.B1[5], pts.B1[6]],
    [pts.G[2], pts.G[3]],
    [pts.G[6], pts.G[7]],
  ];
  const walls = floor.walls
    .filter((w) => !cut.has(w))
    .map((w) =>
      windows.some((pair) => same(w, pair)) ? { ...w, gWindow: true } : w,
    );
  const doors = floor.doors.filter((d) => !replaced.has(d));
  const add = (a, b, style) =>
    walls.push({
      a,
      b,
      width: 0.084,
      source: registration,
      confidence,
      gSolid: !style?.gGlass,
      ...style,
    });
  add(left, start);
  add(L, M);
  for (const d of Object.values(gOpenings)) {
    if (doors.some((o) => o.id === d.id)) return floor;
    const { a, b, id } = d;
    const style = d.name === "entry" ? {} : { gGlass: d.name };
    add(d.start, a, style);
    add(b, d.end, style);
    doors.push({
      a,
      b,
      id,
      confidence,
      registration,
      gFrame: true,
      source: "registered-plan-opening",
      outerAreaId: gIds[d.outer],
      ...(d.name === "entry" ? {} : { roomId: gIds[d.inner] }),
    });
  }
  // This door is visible beside the projection screen, but the far side
  // cannot be identified in the tour. Keep the physical barrier continuous.
  add(S, gLeaf.a);
  add(gLeaf.a, gLeaf.b, {
    source: "plan-door-no-public-link",
    scene: "mirea-141",
    tint: 0xd9d8d1,
  });
  add(gLeaf.b, S2);
  const rings = shapes(pts);
  const result = {
    ...floor,
    g322: true,
    walls,
    doors,
    polygons: floor.polygons.map((p) => {
      const k = byId.get(p.id);
      return rings[k]
        ? {
            ...p,
            building: "Г",
            g322: k,
            points: rings[k],
            sourceGeometry: registration,
          }
        : p;
    }),
    fixedObstacles: [...(floor.fixedObstacles || []), ...gObstacles],
  };
  cache.set(floor, result);
  return result;
}
