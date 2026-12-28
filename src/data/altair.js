// The Altair annex is the separate, registered inset of the Pulse sheets.
// From the entrance, face room 101 (-Z). The two lower flights are on
// the OUTSIDE, both upper approaches on the INSIDE. The downward flight
// under the right return belongs to a different graph edge.
import { withAltairRoomFloor, withAltairRoomAccess } from "./altair-rooms.js";
import { sitePairs } from "./itht-links.js";
import { planOutlineKey } from "./plan-guard.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { rect, nearPortal as same } from "./standard-stairs.js";

const prefix = "v-86-floor",
  hall = prefix + "1-area-405",
  gallery = prefix + "2-area-218";
const edge = (n) => "v-86:edge:" + n;
const reason = "altair-stairs";
const sheets = [
  "777b5ef9ac60ed70da528c50c2c2327d8a917c324560c4bb95b3c40db068d0c7",
  "f6116753e02191d83ac044aa480549aacbc0efbdfe60a7eef7f1c3e7098283fb",
  "a96754c89d9517b89dcac3304648085969d3f2b72c4c2b3605d610ce59eec06b",
];
const graphs = [
  "e66d6474e8d059a8163c1599e5ccf0e07df43df895126a53dea8dbe249c3d8d2",
  "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3",
  "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383",
];
const refs = sitePairs.filter(([n]) => [5786, 5795, 5796].includes(n));
const area = ([i, k]) => prefix + i + "-area-" + k;
const pair = (n) => refs.find(([id]) => id === n);
const go = {
  5786: [
    [-74.9516, 4.0063],
    [-76.009, 6.214],
  ],
  5795: [
    [-74.598, 6.485],
    [-76.009, 5.474],
  ],
  5796: [
    [-85.237, 6.564],
    [-83.825, 5.662],
  ],
};
// The last riser is at the *front* of the last tread. The rear of
// that tread is already level with the turn. Cap the returns at the
// surveyed inner lips to keep the wall-side corridor clear.
const flights = [
  {
    id: 5795,
    x: -75.304,
    s: 1,
    back: 2.315,
    landing: 3.337,
    foot: 6.042,
    end: 5.407,
    turn: 2.842,
    low: 10,
    high: 11,
    mid: 0.472,
    cell: "4k1",
    gate: "4dc",
    door: 180,
    lip: [
      [-76.7872, 5.6434],
      [-75.2959, 5.6483],
    ],
    old: [
      [-74.8635, 6.2688],
      [-74.0636, 6.2569],
    ],
  },
  {
    id: 5796,
    x: -84.531,
    s: -1,
    back: 2.295,
    landing: 3.286,
    foot: 6.103,
    end: 5.584,
    turn: 2.801,
    low: 11,
    high: 10,
    mid: 0.516,
    cell: "4jz",
    gate: "4df",
    door: 183,
    lip: [
      [-84.5254, 5.832],
      [-83.0577, 5.8408],
    ],
    old: [
      [-85.6642, 6.2007],
      [-84.8646, 6.2212],
    ],
  },
];
const width = 1.36;
const blocked = flights.map(({ x, foot, back }) =>
  rect(x - 1.42, back - 0.08, x + 1.42, foot + 0.094),
);
// A column on either side of the central tactile guide. The approach
// from the left wing needs a dogleg between the stair and this pier.
const pillars = [-82.09, -77.67].map((x) =>
  rect(x - 0.261, 7.03, x + 0.261, 7.586),
);
// Coordinates in the same frame as the surveyed flight noses. Leave
// the clear aisle beside the rightmost reader in line with door 248.
const controls = [
  rect(-82.42, 10.278, -80.575, 11.311),
  rect(-79.738, 10.264, -78.469, 11.185),
  rect(-86.998, 7.478, -86.281, 9.291),
  rect(-86.998, 9.701, -86.281, 11.523),
  rect(-82.955, 10.767, -82.512, 11.311),
];
const noWalk = [...blocked, ...pillars, ...controls];
// Keep the table, blue sofa, pillars and the two rims out of the
// visibility graph. The north side faces the two grey doors of 200.
const topPiers = [-82.39, -77.793, -72.79];
const fixtures = [
  ...topPiers.map((x) => rect(x - 0.299, 6.956, x + 0.299, 7.555)),
  rect(-81.175, 4.4, -78.639, 5.945),
  rect(-77.706, 2.77, -76.955, 5.726),
  rect(-82.936, 7.715, -81.987, 9.041),
  rect(-74.435, 9.502, -71.865, 10.958),
];
export const altairFixtures = {
  1: [...pillars, ...controls].map((points, i) => ({
    areaId: hall,
    points,
    type: ["pier", "pier", "readers", "check", "bench", "bench", "screen"][i],
  })),
  2: fixtures.map((points, i) => ({
    areaId: gallery,
    points,
    type: ["pier", "pier", "pier", "ping", "sofa", "desk", "ping"][i],
  })),
};
const upperBarriers = flights.flatMap(({ x, s, back, foot, end }) => [
  rect(x - 1.43, back - 0.045, x + 1.43, end + 0.056),
  rect(Math.min(x, x + 1.43 * s), end, x + Math.max(0, 1.43 * s), foot + 0.083),
]);
const nearFloor = (f) =>
  f?.campusId === "v-86" &&
  f.units === "meters" &&
  f.id === prefix + f.level &&
  sheets[f.level] &&
  f.source?.svgSha256 === sheets[f.level];
function valid(f) {
  if (!nearFloor(f)) return false;
  for (const [num, src, a, b] of refs) {
    if (f.level !== a[0] && f.level !== b[0]) continue;
    const [loc, dest] = f.level === a[0] ? [a, b] : [b, a];
    if (planOutlineKey(f.polygons?.find((p) => p.id === area(loc))) !== loc[2])
      return false;
    for (const rows of [f.markers, f.transitions]) {
      const ms = rows?.filter((r) => r.id === edge(num));
      if (ms?.length !== 1) return false;
      const m = ms[0];
      if (
        m.sourceId !== src ||
        m.kind !== "stairs" ||
        m.targetFloorId !== prefix + dest[0] ||
        !same(m.position, loc.slice(3)) ||
        !same(m.targetPosition, dest.slice(3))
      )
        return false;
    }
  }
  return true;
}
function seam(f) {
  const doors = [...f.doors];
  for (const r of flights) {
    const k = doors.findIndex((d) => d.id === f.id + "-door-" + r.door);
    const d = doors[k];
    if (!same(d?.a, r.old[0]) || !same(d?.b, r.old[1])) return null;
    const along = (t) => r.lip[0].map((x, i) => x + t * (r.lip[1][i] - x));
    doors[k] = {
      ...d,
      a: along(0.064),
      b: along(0.936),
      openSeam: true,
      source: "vr-open-passage",
      confidence: "vr-plan",
    };
  }
  // Keep the rear wall against 200. Every other edge of the two openings
  // is a low railing or the stair entrance, not a room wall.
  const sides = flights.flatMap(
    (r) => f.polygons.find((p) => p.id === area(pair(r.id)[3])).points,
  );
  sides.push(...flights.flatMap((r) => r.old));
  const at = (p) =>
    sides.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0002);
  const walls = f.walls.filter(
    (w) => !(at(w.a) && at(w.b) && Math.max(w.a[1], w.b[1]) > 2.32),
  );
  return walls.length === f.walls.length - 12 ? { walls, doors } : null;
}
export function withAltairFloor(f) {
  if (f?.altairStairs || !valid(f) || !f.level) return f;
  const adjust = f.level === 2 ? seam(f) : {};
  if (!adjust) return f;
  return withAltairRoomFloor({
    ...f,
    ...adjust,
    altairStairs: true,
    fixedObstacles: [...(f.fixedObstacles || []), ...altairFixtures[f.level]],
  });
}
export function altairMarker(f, m) {
  const n = m.siteId;
  if (!go[n] || !valid(f)) return m;
  const i = f.level - pair(n)[2][0];
  const [center, targetPosition] = [go[n][i], go[n][1 - i]];
  return {
    ...m,
    registeredCenter: m.center,
    center,
    position: center,
    targetPosition,
    targets: m.targets.map((t) => ({ ...t, center: targetPosition })),
    ...(n === 5786 && i === 0
      ? {}
      : {
          layoutId: layoutKey(n, f.level),
          geometrySource: reason,
          shapeReviewStatus: "vr-plan-observed",
          routingStatus: "registered-transition",
          confidence: "vr-plan",
          fitAreaId: m.localLanding,
          graphAnchors: [{ id: m.id, center, sourceIds: m.sourceIds }],
        }),
    searchAliases: [
      ...m.searchAliases,
      "лестница Альтаир",
      n === 5786
        ? "Альтаир нижний переход"
        : n === 5795
          ? "Альтаир правая лестница"
          : "Альтаир левая лестница",
    ],
  };
}
// Force both ends through the archived identity AND the fitted lip. Do
// not let an unrelated move inherit a direction just by sharing the hall.
export function altairPortal(g, n, node, expected) {
  if (!go[n] || !g.altairStairs) return same(node.position, expected);
  const i = node.floorId === prefix + pair(n)[2][0] ? 0 : 1;
  return (
    same(node.position, go[n][i]) &&
    same(node.sourcePosition || node.position, expected)
  );
}
const first = "v-86:floor-3:2xu:",
  up = "v-86:floor-4:";
const routeViews = new WeakMap();
export function withAltairAccess(g) {
  if (
    g?.campusId !== "v-86" ||
    g.altairStairs ||
    g.units !== "meters" ||
    !graphs.every((key, i) => g.source?.geometrySha256?.[prefix + i] === key)
  )
    return g;
  if (routeViews.has(g)) return routeViews.get(g);
  const ns = new Map(g.nodes.map((n) => [n.id, n]));
  const positions = new Map();
  for (const [n, src, a, b] of refs) {
    const e = g.edges.find((e) => e.id === edge(n));
    if (e?.sourceId !== src || e.kind !== "stairs") return g;
    for (const [i, ref] of [a, b].entries()) {
      const node = ns.get(i ? e.to : e.from);
      if (
        node?.areaId !== area(ref) ||
        node.floorId !== prefix + ref[0] ||
        node.kind !== "stairs" ||
        !same(node.position, ref.slice(3))
      )
        return g;
      if (!same(node.position, go[n][i])) positions.set(node.id, go[n][i]);
    }
  }
  // The old fan extended into the central void on both upper landings.
  // Redirect its points to a narrow strip at the open INSIDE end.
  const barriers = new Map([
    [hall, noWalk],
    [gallery, [...upperBarriers, ...fixtures]],
  ]);
  const balcony = up + "4jw:";
  for (const [k, p] of Object.entries({
    n3: [-79.918, 3.54],
    n10: [-78.298, 6.482],
    n11: [-81.486, 8.678],
    n12: [-84.229, 7.452],
    n13: [-81.667, 6.509],
    n14: [-77.534, 8.709],
  }))
    positions.set(balcony + k, p);
  for (const r of flights) {
    const inside = area(pair(r.id)[3]);
    const [x, z] = go[r.id][1];
    const y = (r.lip[0][1] + r.lip[1][1]) * 0.5;
    const cell = up + r.cell + ":";
    for (const [i, k] of ["n0", "n1", "n2", "n3", "anchor"].entries())
      positions.set(cell + k, [x + (i - 2) * 0.153, z + 0.04 + i * 0.026]);
    positions.set(cell + "door:" + r.gate, [x, y - 0.137475]);
    positions.set(up + "4jw:door:" + r.gate, [x, y + 0.137475]);
    barriers.set(inside, [rect(r.x - 1.43, r.back, r.x + 1.43, r.end + 0.028)]);
  }
  for (const [k, p] of Object.entries({
    n0: [-73.38, 6.571],
    n1: [-80.149, 6.521],
    n2: [-76.754, 6.529],
    n3: [-82.837, 6.486],
    n5: [-80.15, 8.589],
    n6: [-86.58, 6.624],
    n7: [-80.17, 11.646],
    anchor: [-82.886, 6.534],
  }))
    positions.set(first + k, p);
  if ([...positions.keys()].some((id) => !ns.has(id))) return g;
  // A turn clear of each *outside* railing is needed after swapping
  // sides. These stay in the same hall and never create a new doorway.
  const additions = [];
  for (const [key, a, b] of [
    ["central-aisle", first + "n5", first + "n1"],
    ["left-aisle", first + "n5", first + "n4"],
    ["sofa-walk", balcony + "n10", balcony + "n13"],
    ["hall-left", balcony + "n13", balcony + "n4"],
    ["hall-east", balcony + "n14", balcony + "n8"],
  ]) {
    if (!ns.has(a) || !ns.has(b) || ns.get(a).areaId !== ns.get(b).areaId)
      return g;
    if (
      g.edges.some(
        (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a),
      )
    )
      continue;
    const [x, z] = positions.get(a) || ns.get(a).position,
      [u, v] = positions.get(b) || ns.get(b).position;
    const d = Math.hypot(u - x, v - z);
    additions.push({
      id: "v-86:altair:" + key,
      from: a,
      to: b,
      kind: "corridor",
      distanceMeters: d,
      cost: d,
      bidirectional: true,
      eligible: true,
      sourceId: a.startsWith(first) ? "altair-001-044" : "altair-017-018",
    });
  }
  const fitted = fitWalkingSurface(
    { ...g, edges: [...g.edges, ...additions] },
    { reason, positions, barriers },
  );
  // Door crossings remain perpendicular to the shared lip. Their original
  // length is preserved to within a few millionths of a plan unit.
  const edges = fitted.edges.map((e) => {
    if (e.kind !== "door" || !positions.has(e.from) || !positions.has(e.to))
      return e;
    const [x, z] = positions.get(e.from),
      [u, v] = positions.get(e.to);
    const d = Math.hypot(u - x, v - z);
    return { ...e, distanceMeters: d, cost: e.cost - e.distanceMeters + d };
  });
  const view = withAltairRoomAccess(
    { ...fitted, edges, altairStairs: true },
    barriers.get(gallery),
  );
  routeViews.set(g, view);
  return view;
}
const layoutKey = (n, level) => "v86-altair-" + n + "-" + level;

function moduleAt(r, f, passage = false) {
  const { x, s, back, foot, landing, id, end, turn, low, high } = r;
  const level = f.level,
    top = level === 2,
    offset = top ? -1 : 0;
  const num = passage ? 5786 : id;
  const side = go[id][0][0],
    arrival = go[id][1][0];
  const center = go[num][passage || top ? 1 : 0];
  const areaId = top ? area(pair(id)[3]) : hall;
  const label = passage
    ? "Спуск в нижний переход"
    : "Альтаир · " + (s === 1 ? "правая" : "левая") + " лестница";
  const fit = (x1, z1) => [(x1 - x + 1.45) / 2.9, (z1 - back) / (foot - back)];
  const band = (l, t, u, b) => rect(l, t, u, b).map((p) => fit(...p));
  const start = x - 1.397,
    finish = x + 1.397;
  const cut = [
    [x - s * 1.396, back],
    [x + s * 1.396, back],
    [x + s * 1.396, foot],
    [x + s * 0.021, foot],
    [x + s * 0.021, end],
    [x - s * 1.396, end],
  ];
  const deck = band(start, back, finish, landing);
  const run = band(side - width / 2, landing, side + width / 2, foot);
  const ret = band(arrival - width / 2, landing, arrival + width / 2, end);
  const lowerLip = 5.766;
  const descent = band(
    arrival - width / 2,
    landing,
    arrival + width / 2,
    lowerLip,
  );
  const lowerWell = rect(arrival - 0.695, back, arrival + 0.695, lowerLip);
  const first = {
    from: fit(side, foot),
    to: fit(side, landing),
    treadCount: low,
    width,
    baseFraction: offset,
    topFraction: r.mid + offset,
    yellowEdge: "first",
  };
  const last = {
    aboveWalkway: s === 1 && !top,
    from: fit(arrival, landing),
    to: fit(arrival, end),
    treadCount: high,
    width,
    baseFraction: r.mid + offset,
    topFraction: 1 + offset,
    yellowEdge: "last",
  };
  const desc = {
    from: fit(arrival, landing),
    to: fit(arrival, lowerLip),
    width,
    treadCount: 9,
    baseFraction: -0.452,
    topFraction: 0,
  };
  const mid = passage ? -0.452 : r.mid + offset;
  const barriers = top
    ? [cut]
    : passage
      ? [lowerWell]
      : [blocked[flights.indexOf(r)]];
  const point = (a, b) => fit(a, b);
  const guard = (a, b, c, d, e = mid) => ({
    a: point(a, b),
    b: point(c, d),
    elevationFraction: e,
    upperRim: !passage && !top && e === 1,
  });
  const out = x + s * 1.396,
    inn = x - s * 1.396;
  const railSegments = passage
    ? [guard(inn, back, inn, lowerLip, 0), guard(x, back, x, lowerLip, 0)]
    : [
        guard(out, back, out, landing),
        guard(inn, back, inn, landing),
        guard(inn, back, inn, end, 1 + offset),
        guard(out, back, out, foot, 1 + offset),
        guard(out, foot, x, foot, 1 + offset),
        guard(x, foot, x, end, 1 + offset),
      ];
  return {
    id: layoutKey(num, level),
    altair: true,
    partialArrival: passage,
    ...(passage ? {} : { pairedLayoutId: layoutKey(num, top ? 1 : 2) }),
    floorId: f.id,
    campusId: "v-86",
    physicalFloor: level,
    building: null,
    label,
    geometrySource: reason,
    shapeReviewStatus: "vr-plan-observed",
    geometryStatus: "vr-plan-approximate-height",
    shape: passage ? "observed-upper-flight" : "u-turn",
    geometryEvidence: passage
      ? "altair-016, altair-001"
      : s === 1
        ? "altair-016, altair-017, altair-001"
        : "altair-044, altair-018, altair-045",
    dimensionsStatus: "approximate",
    existenceStatus: "vr-and-plan",
    routingStatus: "registered-transition",
    sourceMarkerIds: [edge(num)],
    strictSourceMarkerMatch: true,
    sourcePhotoIds: [],
    sourcePhotos: [],
    sourcePolygonIds: [areaId],
    fitAreaId: areaId,
    levelRole: top || passage ? "upper-arrival" : "lower-departure",
    center,
    geometryCenter: [passage ? arrival : x, (foot + back) * 0.5],
    frame: {
      origin: [x - 1.45, back],
      axisU: [1, 0],
      axisV: [0, 1],
      size: [2.9, foot - back],
    },
    footprint: passage
      ? lowerWell.map((p) => fit(...p))
      : band(start, back, finish, foot),
    flights: passage ? [desc] : [first, last],
    landings: [
      {
        points: passage
          ? band(arrival - width / 2, back, arrival + width / 2, landing)
          : deck,
        elevationFraction: mid,
        railEdges: [],
      },
    ],
    walkingBarriers: barriers,
    displayCutout: top || passage,
    displayCutoutPoints: passage ? lowerWell : cut,
    planFlights: passage ? [desc] : top || s < 0 ? [first, last] : [first],
    planFootprints: passage
      ? [descent]
      : top || s < 0
        ? [deck, run, ret]
        : [deck, run],
    railSegments,
    routeStart: passage ? fit(arrival, turn) : fit(...go[id][0]),
    routeEnd: fit(...go[num][1]),
    routeLanding: passage ? undefined : [fit(side, turn), fit(arrival, turn)],
    colors: {
      structure: "#747a82",
      landing: "#848b93",
      railing: "#a0a9b5",
      nosing: "#9ba1a9",
      overhead: "#8d96a6",
      contrast: "#f5d431",
    },
    note: passage
      ? "Из холла виден спуск под правым маршем. Продолжение до уровня 0 в экскурсию не попало. Уточните доступ на месте."
      : "Два марша с разворотом. Форма по панорамам «Альтаира». Высота и число верхних ступеней приблизительны.",
  };
}
export function matchesAltairStep(t) {
  const n = t.siteStep,
    ref = pair(n);
  if (!ref || t.sourceEdgeId !== edge(n)) return false;
  const up = t.fromFloorId === prefix + ref[2][0];
  return (
    t.fromFloorId === prefix + ref[up ? 2 : 3][0] &&
    t.toFloorId === prefix + ref[up ? 3 : 2][0] &&
    same(t.point, go[n][up ? 0 : 1]) &&
    same(t.targetPoint, go[n][up ? 1 : 0])
  );
}

export function altairLayouts(f) {
  if (!valid(f) || !f.level || !withAltairFloor(f)?.altairStairs) return [];
  return [
    ...flights.map((r) => moduleAt(r, f)),
    ...(f.level === 1 ? [moduleAt(flights[0], f, true)] : []),
  ];
}

// Both changes of heading between the upper lip and the two grey
// entrances to 200 are real, even though the usual 4 m filter hides one.
export function altairTurn(g, segment, i) {
  if (!g.altairStairs || segment.floorId !== prefix + 2) return false;
  const ns = segment.nodes;
  const corner = ns[i].id;
  return flights.some((r) => {
    const pivot = up + "4jw:" + (r.s > 0 ? "n10" : "n13");
    const exit = up + "4jw:door:" + r.gate;
    const door = up + "4jw:door:" + (r.s > 0 ? "4do" : "4d8");
    return (
      (corner === pivot && ns[i - 1]?.id === exit && ns[i + 1]?.id === door) ||
      (corner === exit &&
        ns[i - 1]?.id === pivot &&
        ns[i + 1]?.areaId === area(pair(r.id)[3]))
    );
  });
}
