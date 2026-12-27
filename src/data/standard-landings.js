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

// The square at the edge of the crossing corridor on each evacuation
// plan is the notice-board column in the corresponding panorama.
// Fractions of the distance between return walls give a placement,
// not surveyed dimensions. Use a little more room for route centrelines.
function foyer(building, area, key, photo, scene, doors, x, z, r) {
  const shaft = standardShafts.find((s) => s.building === building),
    { frame } = shaft;
  const cell = shaft.cells[2];
  const point = ([u, v]) =>
    toPlan(frame, [u / frame.size[0], v / frame.size[1]]);
  const column = (d) => rect(x - d, z - d, x + d, z + d).map(point);
  const fixtures = (
    building === "Г"
      ? [
          [2.4, 7.23, 4.62, 7.76],
          [-0.43, 10.05, 0.21, 13.89],
          [6.1, 10.08, 6.8, 13.89],
        ]
      : [
          [3.02, 7.68, 5.21, 8.08],
          [0.07, 10.2, 0.36, 12.67],
          [6.42, 10.36, 6.86, 13.21],
        ]
  ).map((bounds) => rect(...bounds).map(point));
  const leaves = (
    building === "Г"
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
    points: column(r),
    walls: column(r - 0.04),
    clearance: column(r + 0.24),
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
      j.doors.every((d) => opening(floor, d)),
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
const cache = new WeakMap();
export function withLandingAccess(graph) {
  if (!graph?.standardStairs || graph.landingClearance) return graph;
  if (cache.has(graph)) return cache.get(graph);
  const active = standardLandings.filter(
    (j) =>
      graph.standardStairs[
        j.building === "Г" ? "v-78:edge:20721" : "v-78:edge:20722"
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
