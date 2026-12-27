import { fitWalkingSurface } from "./walk-surface.js";

// The contract keeps the two source connections and the accepted ascent
// from the outer ends to the middle. One profile serves both storeys.
// A2 (3166/3167) shows the whole run. A3 (3230/3232) shows only its
// visible upper groups. The archived grand-upper mesh resolves the count.
export const grandBranches = [
  {
    name: "left",
    sign: -1,
    id: "v-78:edge:20745",
    transition: "tr-7OgPzSJ65",
    bottom: [39.761, -19.05057],
    top: [46.322, -20.32857],
    landing: [49.42, -19.02],
    bottomId: "v-78:floor-2:9zz:portal:ada",
    topId: "v-78:floor-3:crg:portal:d1c",
  },
  {
    name: "right",
    sign: 1,
    id: "v-78:edge:20744",
    transition: "tr-iL5GUSTYp",
    bottom: [60.678, -18.66757],
    top: [49.006, -20.28557],
    landing: [50.58, -19.02],
    bottomId: "v-78:floor-2:9zz:portal:ad9",
    topId: "v-78:floor-3:crg:portal:d1b",
  },
];
export const grandLowerId = "v-78-floor2-photo-stair-wide-hall";
export const grandUpperId = "v-78-floor3-photo-stair-wide-hall";
const span = [9.8, 8.51, 7.6, 6.29, 5.08, 3.77, 2.65, 1.32];
const width = 2.03;
const center = 50;
export const grandMatches = (a, b) =>
  a?.length === 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0001;

// The scan has no survey tie. Fit the shallow arc, flared landings and
// relative rises in the already accepted A2 frame. No raw XYZ in the app.
export function grandProfile({ sign }) {
  const sections = span.map((d) => [
    center + sign * d,
    -19.02 + 1.29 * (d / span[0]) ** 2,
  ]);
  const runs = [],
    platforms = [];
  const ends = ([x, z], side) => [x + side[0], z + side[1]];
  for (let i = 0; i < 4; i++) {
    const from = sections[2 * i],
      to = sections[2 * i + 1];
    const dx = to[0] - from[0],
      dz = to[1] - from[1],
      length = Math.hypot(dx, dz);
    const side = [(-dz * width) / (2 * length), (dx * width) / (2 * length)];
    const edge = (point) => [
      ends(point, side),
      ends(
        point,
        side.map((d) => -d),
      ),
    ];
    const start = edge(from),
      end = edge(to);
    if (i > 0) platforms.push([...runs[i - 1].end, ...start.slice().reverse()]);
    runs.push({ from, to, start, end, width });
  }
  return { runs, platforms };
}
// The outer runs on A2 are low overhead. Keep access to the
// central landing and the confirmed stair underneath them open.
const grandSides = grandBranches.map(({ sign }) => [
  [center + sign * 10.08, -20.4],
  [center + sign * 5, -20.4],
  [center + sign * 5, -16.2],
  [center + sign * 10.08, -16.2],
]);
const grandArms = grandBranches.map(grandRail);
export function mainHallStair(layout, floor) {
  const upper = layout.id === grandUpperId;
  if (!upper && layout.id !== grandLowerId) return layout;
  if (
    floor.campusId !== "v-78" ||
    floor.units !== "meters" ||
    floor.buildingLevels?.А !== (upper ? 3 : 2) ||
    !floor.polygons.some((p) => p.id === layout.containerAreaId) ||
    !grandBranches.every((b) =>
      [floor.markers, floor.transitions].every((list) =>
        list?.some(
          (m) =>
            m.id === b.id &&
            m.sourceId === b.transition &&
            m.kind === "stairs" &&
            m.targetFloorId === (upper ? "v-78-floor2" : "v-78-floor3") &&
            grandMatches(m.position, upper ? b.top : b.bottom) &&
            grandMatches(m.targetPosition, upper ? b.bottom : b.top),
        ),
      ),
    )
  )
    return layout;
  const frame = {
    origin: [38, -20.2],
    axisU: [1, 0],
    axisV: [0, 1],
    size: [24, 4.4],
    status: "approximate-photo-region-inside-native-hall",
  };
  const uv = (point) =>
    point.map((c, i) => (c - frame.origin[i]) / frame.size[i]);
  const flights = [],
    landings = [],
    planFootprints = [];
  const arrivals = [],
    rimGuards = [];
  const base = upper ? -1 : 0;
  const paths = {};
  for (const branch of grandBranches) {
    const { runs, platforms } = grandProfile(branch);
    for (const [i, r] of runs.entries()) {
      flights.push({
        branch: branch.name,
        sourceTransitionId: branch.id,
        from: uv(r.from),
        to: uv(r.to),
        width: r.width,
        baseFraction: base + i / 4,
        topFraction: base + (i + 1) / 4,
        treadCount: [9, 8, 9, 9][i],
        treadCountStatus: "scan-band-estimate-not-measured",
      });
      planFootprints.push([...r.start, ...r.end.slice().reverse()].map(uv));
    }
    for (const [i, points] of platforms.entries()) {
      const ring = points.map(uv);
      landings.push({
        branch: branch.name,
        points: ring,
        elevationFraction: base + (i + 1) / 4,
        railEdges: [1, 3],
      });
      planFootprints.push(ring);
    }
    // The top guard follows the outside of the cutout. At the deck
    // both ends remain open to the actual steps. Four sections on each
    // side approximate the scanned arc without importing its mesh.
    const corners = runs.flatMap((r) => [r.start, r.end]);
    const edge = (side) =>
      [0, 2, 4, 6, 7].map((i) => {
        const [x, z] = corners[i].reduce((a, b) =>
          a[1] * side > b[1] * side ? a : b,
        );
        return uv([x + (i === 0 ? branch.sign * 0.13 : 0), z + side * 0.105]);
      });
    rimGuards.push({
      points: [...edge(1).reverse(), ...edge(-1)],
      elevationFraction: base + 1,
    });
    arrivals.push(
      runs
        .at(-1)
        .end.slice()
        .sort((a, b) => a[1] - b[1]),
    );
    paths[branch.id] = { start: uv(branch.bottom), end: uv(branch.landing) };
  }
  const centerDeck = [...arrivals[0], ...arrivals[1].slice().reverse()].map(uv);
  landings.push({
    points: centerDeck,
    elevationFraction: base + 1,
    railEdges: [3],
  });
  planFootprints.push(centerDeck);
  return {
    ...layout,
    frame,
    center: [50, -18],
    geometryCenter: [50, -18],
    flights,
    landings,
    planFootprints,
    rimGuards,
    walkingBarriers: upper ? grandArms : grandSides,
    branchPaths: paths,
    joinedRails: true,
    geometrySource: "grand-upper-profile",
    geometryEvidence: [
      "photo-3166",
      "photo-3167",
      "photo-3230",
      "photo-3232",
      "grand-upper",
    ],
    geometryStatus: "scan-plan-profile-approximate",
    pairedLayoutId: upper ? grandLowerId : grandUpperId,
    footprint: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    note: "Две ветви главной лестницы сходятся на площадке 3-го этажа. Изгиб и площадки сверены со сканом. Размеры, высоты и число ступеней приблизительные.",
  };
}

// From the inside of the deck to the outer end of each arm. The guard follows
// the front rail with clearance and covers the strip behind the staircase,
// where the plan has no confirmed public way along the window.
export function grandRail(branch) {
  const front = grandProfile(branch).runs.flatMap(({ start, end }) =>
    [start, end].map((pair) => pair.reduce((a, b) => (a[1] > b[1] ? a : b))),
  );
  const outer = center + branch.sign * (span[0] + 0.35),
    inner = center + branch.sign * (span.at(-1) - 0.25);
  return [
    [outer, -23],
    [inner, -23],
    [inner, front.at(-1)[1] + 0.2],
    ...front
      .slice()
      .reverse()
      .map(([x, z]) => [x, z + 0.2]),
    [outer, front[0][1] + 0.2],
  ];
}

const cache = new WeakMap();
export function withGrandAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.grandStair ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const versions = graph.source?.geometrySha256;
  if (
    versions?.["v-78-floor2"] !==
      "7074bf6da38338271a4465bfc6db9ede9c0ea75e03aeff2d06ad457e71aed427" ||
    versions?.["v-78-floor3"] !==
      "13632c80179a77d6316257a5d91dc2ddb0db31d013b59a385056fbd83a7a6ab3"
  )
    return graph;
  const upper = "v-78-floor3-area-5",
    lower = "v-78-floor2-area-24";
  const byId = new Map(
    graph.nodes
      .filter((n) => n.areaId === upper || n.areaId === lower)
      .map((n) => [n.id, n]),
  );
  for (const b of grandBranches) {
    const edge = graph.edges.find((e) => e.id === b.id),
      a = byId.get(b.bottomId),
      c = byId.get(b.topId);
    if (
      edge?.kind !== "stairs" ||
      !edge.bidirectional ||
      !edge.eligible ||
      edge.sourceId !== b.transition ||
      ![edge.from, edge.to].includes(b.bottomId) ||
      ![edge.from, edge.to].includes(b.topId) ||
      a?.areaId !== lower ||
      a.floorId !== "v-78-floor2" ||
      a.physicalLevel !== 2 ||
      a.building !== "А" ||
      a.kind !== "stairs" ||
      c?.areaId !== upper ||
      c.floorId !== "v-78-floor3" ||
      c.physicalLevel !== 3 ||
      c.building !== "А" ||
      c.kind !== "stairs" ||
      !grandMatches(a.position, b.bottom) ||
      !grandMatches(c.position, b.top)
    )
      return graph;
  }
  const positions = new Map(grandBranches.map((b) => [b.topId, b.landing]));
  const barriers = new Map([
    [upper, grandArms],
    [lower, grandSides],
  ]);
  const view = {
    ...fitWalkingSurface(graph, {
      reason: "grand-stair-rail",
      positions,
      barriers,
    }),
    grandStair: true,
  };
  cache.set(graph, view);
  return view;
}

export function grandTransition(edge, before) {
  const b = grandBranches.find(
    (b) => b.id === edge?.id && b.transition === edge.sourceId,
  );
  if (!b) return {};
  const up = before.id === b.bottomId;
  // Facing the stair from A3, toward the back (negative Z), X grows right.
  const side = b.sign === -1 ? "левой" : "правой";
  return {
    label: up
      ? "Поднимитесь по главной лестнице к центральной площадке 3-го этажа"
      : "На центральной площадке спуститесь по " +
        side +
        " ветви главной лестницы на 2-й этаж",
    mapLabel: up
      ? "↑ 3 этаж · к центру"
      : b.sign === -1
        ? "↓ 2 этаж · налево"
        : "↓ 2 этаж · направо",
    arrivalLabel: up
      ? "Со 2-го этажа · центр холла"
      : "С 3-го этажа · главный холл",
  };
}

const lowerCache = new WeakMap();
const returnId = "v-78:edge:20725",
  continuationId = "v-78:edge:20726";
const entryId = "v-78:floor-2:9zz:portal:adb",
  returnPortal = "v-78:floor-1:6bq:portal:6og";
const nearId = "v-78:floor-1:6bq:portal:6oh",
  farId = "v-78:floor-1:6c8:portal:6oi";
export const lowerHallFit = {
  x: 43,
  width: 13,
  left: 0.4,
  right: 0.6,
  turn: 0.225,
};
export const lowerHallAccess = [49.45, -16.4];

export function lowerHallBarriers() {
  const { x, width, left, right } = lowerHallFit;
  return [
    [x, x + width * left + 0.1],
    [x + width * right - 0.1, x + width],
  ].map(([a, b]) => [
    [a, -20],
    [b, -20],
    [b, -15.31],
    [a, -15.31],
  ]);
}
export function withLowerHallAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.lowerHallFit ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (lowerCache.has(graph)) return lowerCache.get(graph);
  const versions = graph.source?.geometrySha256;
  if (
    versions?.["v-78-floor1"] !==
      "00662efaf0d44e68ba615e0e8cb2d3a77b5e8a4a6d0eafadeae0052b9084da7c" ||
    versions?.["v-78-floor2"] !==
      "7074bf6da38338271a4465bfc6db9ede9c0ea75e03aeff2d06ad457e71aed427"
  )
    return graph;
  const hall = "v-78-floor1-area-181";
  const accepted = [
    [returnId, "tr-JYfKJk8DW", entryId, returnPortal],
    [continuationId, "tr-PEd_H7xye", nearId, farId],
  ].every(([id, sourceId, from, to]) =>
    graph.edges.some(
      (e) =>
        e.id === id &&
        e.sourceId === sourceId &&
        e.eligible &&
        e.bidirectional &&
        e.kind === "stairs" &&
        e.from === from &&
        e.to === to,
    ),
  );
  if (
    !accepted ||
    ![
      [entryId, [49.73, -17.64457], "v-78-floor2-area-24"],
      [returnPortal, [49.985, -18.58157], hall],
      [nearId, [46.279, -18.79457], hall],
      [farId, [45.938, -28.03957], "v-78-floor1-area-199"],
    ].every(([id, p, area]) =>
      graph.nodes.some(
        (n) =>
          n.id === id &&
          n.areaId === area &&
          n.floorId === area.split("-area-")[0] &&
          n.kind === "stairs" &&
          grandMatches(n.position, p),
      ),
    )
  )
    return graph;
  // The walking end of 20726 in the hall was in mid-air above the left
  // return. Use the crossing of the central landings, toward the corridor.
  // The remote portal stays at the same native sheet and unknown level.
  const positions = new Map([[nearId, lowerHallAccess]]);
  const barriers = new Map([[hall, lowerHallBarriers()]]);
  const view = {
    ...fitWalkingSurface(graph, {
      positions,
      barriers,
      reason: "lower-hall-landings",
    }),
    lowerHallFit: true,
  };
  lowerCache.set(graph, view);
  return view;
}

export function lowerHallTransition(edge, before) {
  if (edge?.id === returnId) {
    const down = before.id === entryId;
    return {
      label: down
        ? "В центре холла спуститесь по одной из двух ветвей. На боковой площадке развернитесь к центру 1-го этажа"
        : "Поднимитесь по одной из двух ветвей. На боковой площадке развернитесь к центру 2-го этажа",
      mapLabel: down ? "↓ 1 этаж · обе ветви" : "↑ 2 этаж · обе ветви",
    };
  }
  if (edge?.id !== continuationId) return {};
  return before.id === nearId
    ? {
        label:
          "Со стороны коридора пройдите по лестничному переходу к ИВЦ. Сверьтесь с указателями на выходе",
        mapLabel: "К ИВЦ · переход",
        arrivalLabel: "Из холла А · проверьте выход",
      }
    : {
        label: "Пройдите по лестничному переходу в холл А на 1-м этаже",
        mapLabel: "В холл А · переход",
        arrivalLabel: "Со стороны ИВЦ",
      };
}

// Preserve the short walk between landings even when A2 is visible overhead.
export function lowerHallUnderpass({ floorId, nodes, points }) {
  if (
    floorId !== "v-78-floor1" ||
    !nodes?.some((n) => n.id === returnPortal) ||
    !nodes.some((n) => n.id === nearId)
  )
    return -1;
  const match = (a, b) =>
    grandMatches(a, [49.985, -18.58157]) && grandMatches(b, lowerHallAccess);
  return points.findIndex(
    (p, i) => match(p, points[i + 1]) || match(points[i + 1], p),
  );
}
