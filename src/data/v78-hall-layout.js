import { galleryWalls, wingOnPlan } from "./wing-passages.js";

// Wall runs on the main A2 gallery, in the order of the plan vertices.
// Each run stops before a link, doorway or the open space by the main stair.
// Short returns bound each recess. They are never themselves seats.
const rows = new Map([
  [56, [[5, 73]]],
  [
    24,
    [
      [19, 23],
      [33, 41],
      [51, 71],
    ],
  ],
  [
    29,
    [
      [3, 51],
      [78, 78],
      [82, 130],
    ],
  ],
]);
const links = new Set([27, 41, 63, 35]); // Г, В, Б, Д
const source =
  "e8e8a7a002e4370f6213b041fadc92d7244dfc3acf9eee12d6f49c78d3adb828";
const prefix = "v-78-floor2-area-";
const layouts = new WeakMap();

export function corridorFixtures(floor) {
  if (floor?.id !== "v-78-floor2" || floor.source?.svgSha256 !== source)
    return [];
  if (layouts.has(floor)) return layouts.get(floor);
  const result = [];
  for (const polygon of floor.polygons) {
    const { id, points } = polygon;
    if (!id.startsWith(prefix)) continue;
    const key = Number(id.slice(prefix.length));
    const runs = rows.get(key);
    if (!runs && !links.has(key)) continue;
    function along(i, t, length) {
      const a = points[i],
        b = points[i + 1];
      if (!a || !b) return;
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const span = Math.hypot(dx, dz);
      if (span < 2) return;
      const u = dx / span,
        v = dz / span;
      result.push({
        kind: "bench",
        areaId: id,
        x: a[0] + t * dx + 0.34 * v,
        z: a[1] + t * dz - 0.34 * u,
        turn: Math.atan2(-dz, dx),
        width: Math.min(length, span - 0.46),
        depth: 0.444,
      });
    }
    if (runs) {
      for (const [first, last] of runs)
        for (let i = first; i <= last; i++) along(i, 0.5, 2.55);
    } else if (points.length === 4) {
      const wing = wingOnPlan(polygon)?.wing;
      if (!wing) continue;
      // Edge 2 runs back to A, on the left when walking out of A.
      // Leave extra turning room at the A end of the В link.
      if (key === 41) {
        along(2, 0.21, 2.08);
        along(2, 0.515, 2.08);
      } else {
        along(2, 0.3, 2.44);
        along(2, 0.665, 2.44);
      }
      // Only fixed sidelights at the far (wing) end of the link. Leave the
      // centre, the opposite end and the path at floor level entirely open.
      const [, b, a] = points;
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        span = Math.hypot(dx, dz);
      if (span < 3.6) continue;
      const width = 0.74,
        edge = 0.078 + width / 2;
      for (const offset of [edge, span - edge]) {
        result.push({
          kind: "sidelight",
          wing,
          side: offset === edge ? 1 : -1,
          areaId: id,
          width,
          depth: 0.104,
          x: a[0] + (offset * dx - 0.265 * dz) / span,
          z: a[1] + (offset * dz + 0.265 * dx) / span,
          turn: Math.atan2(-dz, dx),
        });
      }
    }
  }
  layouts.set(floor, result);
  return result;
}

// Countertops and their route clearances use the same poses. The ends of
// the A counter line up with the passage corner and the side wall.
export const counterA = {
  x: 60.91642,
  z: -7.90108,
  turn: -0.303 - Math.PI / 2,
  width: 5.84,
  depth: 0.791,
};
export const counterI = {
  x: -57.0187,
  z: 52.00323,
  turn: 0.303 + Math.PI,
  width: 5.94,
  depth: 0.791,
};
export const cafeWaypoint = {
  id: "v-78:floor-1:access:lobby",
  position: [-57.51103, 50.42839],
};
export const tablesA = [
  [55.22, -6.86],
  [57.53, -6.63],
];

// Keep straightened routes off the furniture, with a margin for the line.
export function clearance({ x, z, turn, width, depth }) {
  const u = Math.cos(turn),
    v = Math.sin(turn),
    end = width / 2 + 0.25,
    side = depth / 2 + 0.25;
  const corner = (a, b) => [x + a * u + b * v, z - a * v + b * u];
  return {
    points: [
      corner(-end, -side),
      corner(end, -side),
      corner(end, side),
      corner(-end, side),
    ],
  };
}

export function interiorClearances(floor) {
  if (floor.firstFloorPassages)
    return [
      clearance(counterA),
      clearance(counterI),
      ...(floor.fixedObstacles || []),
      ...tablesA.map(([x, z]) =>
        clearance({ x, z, turn: -0.1, width: 1.94, depth: 1.94 }),
      ),
    ];
  if (floor.galleryClearances) return floor.fixedObstacles;
  return [
    ...corridorFixtures(floor).map(clearance),
    ...(floor.fixedObstacles || []),
  ];
}

// Treat the gallery like the adjoining foyers. Picking, tracking, route
// rounding and the off-thread connector must all see the same exclusions.
export function withGalleryFloor(floor) {
  if (floor?.galleryClearances || !floor?.polygons) return floor;
  const items = corridorFixtures(floor);
  if (!items.length) return floor;
  const walls = galleryWalls(floor),
    pipes = [];
  for (const w of walls || []) {
    if (!w.wingWindow?.pipes) continue;
    const dx = w.b[0] - w.a[0],
      dz = w.b[1] - w.a[1],
      length = Math.hypot(dx, dz);
    const inside = (p, t) => [
      p[0] + (t * dx + 0.257 * dz) / length,
      p[1] + (t * dz - 0.257 * dx) / length,
    ];
    pipes.push({
      source: "gallery-pipes",
      areaId: w.wingWindow.areaId,
      points: [w.a, w.b, inside(w.b, 0), inside(w.a, 0)],
    });
  }
  return {
    ...floor,
    galleryClearances: true,
    walls,
    fixedObstacles: [
      ...(floor.fixedObstacles || []),
      ...pipes,
      ...items.map((item) => ({
        ...clearance(item),
        source: "gallery-" + item.kind,
        areaId: item.areaId,
      })),
    ],
  };
}
