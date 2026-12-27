import { planOutlineKey } from "./plan-guard.js";
import {
  cellMatches,
  nearPortal,
  rect,
  standardShafts,
  toPlan,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
const floorId = "v-78-floor2";

// The pier at the edge of the crossing corridor on each evacuation
// plan is the notice-board column in the corresponding panorama.
// Fractions of the distance between return walls give a placement,
// not surveyed dimensions. Use a little more room for route centrelines.
function foyer(
  building,
  area,
  key,
  photo,
  scene,
  doors,
  x,
  z,
  r,
  depth = r,
  controls = [],
) {
  const shaft = standardShafts.find((s) => s.building === building),
    { frame } = shaft;
  const cell = shaft.cells[2];
  const point = ([u, v]) =>
    toPlan(frame, [u / frame.size[0], v / frame.size[1]]);
  const column = (d) =>
    rect(x - r - d, z - depth - d, x + r + d, z + depth + d).map(point);
  const fixtures = // Б3, mirea 004. The timetable stands along the pipes on the
    // eastern wall. The low rail meets the mirrored pier at the corner.
    (
      building === "Б"
        ? [
            [3.39, 17.07, 6.85, 19.04],
            [6.22, 12.58, 6.83, 17.11],
            [-0.23, 12.94, 0.13, 18.48],
          ]
        : building === "Г"
          ? [
              [2.4, 7.23, 4.62, 7.76],
              [-0.43, 10.05, 0.21, 13.89],
              [6.1, 10.08, 6.8, 13.89],
              // Corner beyond the side door in MIREA 132.
              [6.27, 14.805, 6.725, 17.77],
              [5.08, 16.56, 6.17, 17.72],
            ]
          : [
              [3.02, 7.68, 5.21, 8.08],
              [0.07, 10.2, 0.36, 12.67],
              [6.42, 10.36, 6.86, 13.21],
            ]
    ).map((bounds) => rect(...bounds).map(point));
  const leaves = (
    building === "Б"
      ? [
          [0.48, 7.14, 0.73, 7.85],
          [7.04, 7.18, 7.35, 7.91],
        ]
      : building === "Г"
        ? [
            [0.13, 6.57, 0.394, 7.28],
            [6.62, 6.57, 6.86, 7.28],
          ]
        : [
            [0.5, 7.0, 0.805, 7.72],
            [7.38, 7.05, 7.67, 7.78],
          ]
  ).map((bounds) => rect(...bounds).map(point));
  return {
    building,
    areaId: floorId + "-area-" + area,
    key,
    photo,
    scene,
    doors,
    layoutId: cell.id,
    cellId: cell.area,
    point,
    frame,
    x,
    z,
    r,
    center: point([x, z]),
    depth,
    controls,
    points: column(0),
    walls: column(-0.04),
    clearance: column(0.24),
    fixtures,
    leaves,
  };
}
export const standardLandings = [
  foyer(
    "Г",
    221,
    "1cddbecd",
    3156,
    132,
    [
      [227, [-9.2595, -26.7691], [-8.5065, -27.0392]],
      [211, [-4.0718, -28.6301], [-3.3188, -28.9002]],
    ],
    3.32,
    9.91,
    0.427,
  ),
  foyer(
    "В",
    151,
    "053684bc",
    3209,
    73,
    [
      [193, [96.8954, -29.8184], [97.6379, -29.5207]],
      [174, [102.3879, -27.6162], [103.1305, -27.3184]],
    ],
    4.04,
    10.72,
    0.36,
  ),
  // Local frame is shared with the stair. See b_lobby.py. The door
  // group at the bend is not a reliable control on corridor depth.
  foyer(
    "Б",
    103,
    "c1cef255",
    3217,
    4,
    [
      [135, [166.9051, -2.9569], [167.3729, -2.7804]],
      [139, [172.369, -0.8955], [172.8368, -0.719]],
    ],
    3.73,
    10.32,
    0.39,
    0.66,
    [
      [103, [164.3878, 1.2153], [164.6569, 0.462]],
      [110, [171.0673, 3.1457], [171.3269, 2.389]],
      [421, [163.632, 7.6544], [164.475, 7.9695]],
    ],
  ),
];
function opening(floor, [n, a, b]) {
  const d = floor.doors.find((d) => d.id === floorId + "-door-" + n);
  return nearPortal(d?.a, a) && nearPortal(d.b, b) ? d : null;
}
export function withStandardLandings(floor) {
  if (
    floor?.id !== floorId ||
    floor.observedLandings ||
    !floor.doors ||
    !floor.walls ||
    !floor.polygons
  )
    return floor;
  const active = standardLandings.filter(
    (j) =>
      cellMatches(floor, { id: j.layoutId, fitAreaId: j.cellId }) &&
      planOutlineKey(floor.polygons.find((a) => a.id === j.areaId)) === j.key &&
      [...j.doors, ...j.controls].every((d) => opening(floor, d)),
  );
  if (!active.length) return floor;
  const walls = [...floor.walls];
  const polygons = floor.polygons.map((p) => {
    const hall = active.find((l) => l.areaId === p.id);
    if (!hall) return p;
    const ring = hall.walls;
    for (const [i, a] of ring.entries())
      walls.push({
        a,
        b: ring[(i + 1) % 4],
        width: 0.08,
        source: "vr-hall-column",
        columnId: hall.areaId,
      });
    return { ...p, holes: [...(p.holes || []), hall.points] };
  });
  const blocked =
    active.some((l) => l.building === "Г") &&
    opening(floor, [240, [-1.3979, -29.5962], [-0.6484, -29.8758]]) &&
    opening(floor, [242, [-3.2435, -32.2233], [-2.98, -31.4679]]);
  // On IMG_3156 the wall beside the lower flight is continuous.
  // Keep the disputed SVG aperture as provenance, not a way into the WC.
  if (blocked)
    walls.push({
      a: blocked.a,
      b: blocked.b,
      source: "g3-wc-stair-conflict",
      sourceDoor: blocked,
    });
  const fixedObstacles = active.flatMap((h) => [
    ...[h.clearance, ...h.fixtures].map((points) => ({
      areaId: h.areaId,
      points,
      source: "vr-hall-furniture",
    })),
    ...h.leaves.map((points) => ({
      areaId: h.cellId,
      points,
      source: "vr-open-door",
    })),
  ]);
  return {
    ...floor,
    polygons,
    walls,
    fixedObstacles: [...(floor.fixedObstacles || []), ...fixedObstacles],
    doors: blocked ? floor.doors.filter((d) => d !== blocked) : floor.doors,
    observedLandings: active.map((l) => l.areaId),
  };
}
// Portal identities are shared with the corridor on one side and the
// existing ЛК2 graph on the other. Keep these positions fixed.
const bControls = new Map(
  [
    ["door:9z8", [164.14101, 7.57775]],
    ["door:9ra", [167.05079, -2.63474]],
    ["door:9re", [172.51462, -0.57338]],
    ["door:9qe", [164.7578, 0.92273]],
    ["door:9ql", [170.96062, 2.68618]],
    ["n8", [169.98, 0.28943], [5.24, 8.94]],
    ["n10", [167.88, 1.12943], [2.48, 10.89]],
    ["n11", [167.88, 1.96943], [3.41, 12.43]],
    ["n18", [167.88, 7.42943], [5.15, 16.49]],
    ["n19", [166.76, 8.40943], [3.03, 17.31]],
  ].map(([key, current, bend]) => [
    "v-78:floor-2:a26:" + key,
    { current, bend },
  ]),
);
function bLandingReady(graph, cell) {
  let count = 0;
  for (const n of graph.nodes) {
    const check = bControls.get(n.id);
    if (!check) continue;
    if (
      n.areaId !== cell.areaId ||
      n.floorId !== floorId ||
      n.kind !== (check.bend ? "waypoint" : "door") ||
      !nearPortal(n.position, check.current)
    )
      return false;
    count++;
  }
  return count === bControls.size;
}
const cache = new WeakMap();
export function withLandingAccess(graph) {
  if (!graph?.standardStairs || graph.landingClearance) return graph;
  if (cache.has(graph)) return cache.get(graph);
  const active = standardLandings.filter(
    (j) =>
      (j.building !== "Б" || bLandingReady(graph, j)) &&
      graph.standardStairs[
        j.building === "Г"
          ? "v-78:edge:20721"
          : j.building === "Б"
            ? "v-78:edge:20723"
            : "v-78:edge:20722"
      ],
  );
  if (!active.length) return graph;
  const positions = new Map(),
    barriers = new Map(),
    furniture = new Map();
  for (const hall of active) {
    barriers.set(hall.areaId, [hall.clearance]);
    furniture.set(hall.areaId, hall.fixtures);
    furniture.set(hall.cellId, hall.leaves);
    if (hall.building === "Б") {
      for (const [id, { bend }] of bControls)
        if (bend) positions.set(id, hall.point(bend));
    }
    if (hall.building === "В") {
      const n = graph.nodes.find((n) => n.id === "v-78:floor-2:a3i:n4");
      if (
        n?.areaId === hall.areaId &&
        nearPortal(n.position, [98.996, -26.06957])
      )
        positions.set(n.id, hall.point([5.04, 10.75]));
    }
  }
  const columns = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "observed-foyer-column",
  });
  const view = fitWalkingSurface(columns, {
    barriers: furniture,
    reason: "observed-foyer-fixture",
  });
  view.landingClearance = [...barriers.keys()];
  cache.set(graph, view);
  return view;
}
