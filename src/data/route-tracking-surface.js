import { withSportsJunction, throughSportsJunction } from "./sports-complex.js";
import { getObservedFloorView } from "../map/hall-adjacency.js";
import {
  withLibraryPassageFloor,
  isConfirmedLibraryPassageConnector,
} from "./library-passage.js";
import { pickLocationSurface } from "../map/location-view.js";
import { getStairWalkingBarriers } from "../map/stairs.js";
import { sportsTrackingAreas } from "./sports-passage.js";

const EPSILON = 1e-7;
const guards = new WeakMap();
const protectedKinds = new Set([
  "door",
  "passage",
  "stairs",
  "elevator",
  "lift",
]);
const finitePoint = (point) =>
  Array.isArray(point) &&
  point.length >= 2 &&
  point.slice(0, 2).every(Number.isFinite);
const cross = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
// Source floors are immutable. Reuse edges for the many line-of-sight
// queries of a route, without retaining a discarded floor or GPS points.
const edgeCache = new WeakMap();
function edges(ring) {
  if (!edgeCache.has(ring))
    edgeCache.set(
      ring,
      ring.map((a, i) => [a, ring[(i + 1) % ring.length]]),
    );
  return edgeCache.get(ring);
}

// Conservative broad phase only. Intersections, endpoints and wall
// thickness are still tested exactly on the candidates in source order.
function indexBounds(items, points, padding = () => 0) {
  const bounds = items.map((item) => {
    let x = Infinity,
      z = Infinity,
      X = -Infinity,
      Z = -Infinity;
    for (const [u, v] of points(item)) {
      x = Math.min(x, u);
      z = Math.min(z, v);
      X = Math.max(X, u);
      Z = Math.max(Z, v);
    }
    const pad = padding(item) + EPSILON;
    return { item, x: x - pad, z: z - pad, X: X + pad, Z: Z + pad };
  });
  return (a, b) => {
    const x = Math.min(a[0], b[0]),
      z = Math.min(a[1], b[1]);
    const X = Math.max(a[0], b[0]),
      Z = Math.max(a[1], b[1]);
    const result = [];
    for (const box of bounds)
      if (box.X >= x && box.Z >= z && box.x <= X && box.z <= Z)
        result.push(box.item);
    return result;
  };
}

const wallRadius = (wall) =>
  (Number.isFinite(wall.width) && wall.width > 0 ? wall.width : 0.2) / 2;
const validRing = (ring) =>
  Array.isArray(ring) &&
  ring.length >= 3 &&
  ring.every(finitePoint) &&
  Math.abs(
    ring.reduce((sum, a, i) => {
      const b = ring[(i + 1) % ring.length];
      return sum + a[0] * b[1] - b[0] * a[1];
    }, 0),
  ) > EPSILON;
const validPolygon = (polygon) =>
  validRing(polygon?.points) &&
  (polygon.holes == null ||
    (Array.isArray(polygon.holes) && polygon.holes.every(validRing)));

function onSegment(point, a, b) {
  return (
    Math.abs(cross(a, b, point)) <= EPSILON &&
    point[0] >= Math.min(a[0], b[0]) - EPSILON &&
    point[0] <= Math.max(a[0], b[0]) + EPSILON &&
    point[1] >= Math.min(a[1], b[1]) - EPSILON &&
    point[1] <= Math.max(a[1], b[1]) + EPSILON
  );
}

function intersects(a, b, c, d) {
  const x = cross(a, b, c),
    y = cross(a, b, d),
    z = cross(c, d, a),
    w = cross(c, d, b);
  return (
    (((x > EPSILON && y < -EPSILON) || (x < -EPSILON && y > EPSILON)) &&
      ((z > EPSILON && w < -EPSILON) || (z < -EPSILON && w > EPSILON))) ||
    onSegment(a, c, d) ||
    onSegment(b, c, d) ||
    onSegment(c, a, b) ||
    onSegment(d, a, b)
  );
}

function pointSegmentDistance(point, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const squared = dx * dx + dz * dz;
  const t = squared
    ? Math.max(
        0,
        Math.min(
          1,
          ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / squared,
        ),
      )
    : 0;
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function segmentDistance(a, b, c, d) {
  if (intersects(a, b, c, d)) return 0;
  return Math.min(
    pointSegmentDistance(a, c, d),
    pointSegmentDistance(b, c, d),
    pointSegmentDistance(c, a, b),
    pointSegmentDistance(d, a, b),
  );
}

function inRing(point, ring) {
  let inside = false;
  for (const [a, b] of edges(ring)) {
    if (onSegment(point, a, b)) return true;
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}

const inside = (point, polygon) =>
  inRing(point, polygon.points) &&
  !(polygon.holes || []).some((hole) => inRing(point, hole));
const crossesRing = (a, b, ring) =>
  edges(ring).some(([c, d]) => intersects(a, b, c, d));
const remainsInside = (a, b, polygon) =>
  inside(a, polygon) &&
  inside(b, polygon) &&
  ![polygon.points, ...(polygon.holes || [])].some((ring) =>
    crossesRing(a, b, ring),
  );

/** Build once per immutable source floor. This only rejects unsupported GPS
 * projections; it never changes the observed point or creates a route edge. */
export function createRouteTrackingSurfaceGuard(sourceFloor, options = {}) {
  if (
    !sourceFloor?.id ||
    !Array.isArray(sourceFloor.polygons) ||
    (sourceFloor.footprints != null &&
      !Array.isArray(sourceFloor.footprints)) ||
    (sourceFloor.walls != null && !Array.isArray(sourceFloor.walls)) ||
    (sourceFloor.doors != null && !Array.isArray(sourceFloor.doors))
  )
    return () => false;
  let floor, cutouts;
  try {
    floor = withLibraryPassageFloor(
      getObservedFloorView(withSportsJunction(sourceFloor)),
    );
    cutouts = options.cutouts ?? [
      ...getStairWalkingBarriers(floor),
      ...(floor.fixedObstacles || []),
    ];
  } catch {
    return () => false;
  }
  const polygons = options.requireSourceArea
      ? floor.polygons
      : sportsTrackingAreas(floor),
    footprints = floor.footprints || [],
    walls = floor.walls || [],
    doors = floor.doors || [];
  if (
    (!polygons.length && !footprints.length) ||
    !polygons.every(validPolygon) ||
    !footprints.every(validPolygon) ||
    !Array.isArray(cutouts) ||
    !cutouts.every(validPolygon) ||
    ![...walls, ...doors].every(
      (wall) => finitePoint(wall.a) && finitePoint(wall.b),
    )
  )
    return () => false;
  const nearPolygons = indexBounds(polygons, (p) => p.points);
  const nearCutouts = indexBounds(cutouts, (p) => p.points);
  const nearHoles = indexBounds(
    [...polygons, ...footprints].flatMap((p) => p.holes || []),
    (ring) => ring,
  );
  const nearWalls = indexBounds(walls, (w) => [w.a, w.b], wallRadius);
  const nearDoors = indexBounds(doors, (d) => [d.a, d.b]);
  return (point, projectedPoint, requiredAreaId) => {
    if (!finitePoint(point) || !finitePoint(projectedPoint)) return false;
    const polygons = nearPolygons(point, projectedPoint);
    const cutouts = nearCutouts(point, projectedPoint);
    const walls = nearWalls(point, projectedPoint);
    // Keep every footprint. An empty footprint list has a specific
    // meaning to pickLocationSurface, unlike an empty room list.
    const surface = { polygons, walls, footprints };
    const same =
      Math.hypot(point[0] - projectedPoint[0], point[1] - projectedPoint[1]) <=
      EPSILON;
    if (
      !pickLocationSurface(surface, point, { cutouts }) ||
      !pickLocationSurface(surface, projectedPoint, { cutouts })
    )
      return false;
    if (
      [...cutouts, ...polygons.filter((p) => protectedKinds.has(p.kind))].some(
        (polygon) =>
          inside(point, polygon) ||
          inside(projectedPoint, polygon) ||
          (!same && crossesRing(point, projectedPoint, polygon.points)),
      ) ||
      nearHoles(point, projectedPoint).some(
        (hole) =>
          inRing(point, hole) ||
          inRing(projectedPoint, hole) ||
          (!same && crossesRing(point, projectedPoint, hole)),
      )
    )
      return false;
    if (
      walls.some(
        (wall) =>
          segmentDistance(point, projectedPoint, wall.a, wall.b) <=
          wallRadius(wall) + EPSILON,
      ) ||
      nearDoors(point, projectedPoint).some((door) =>
        intersects(point, projectedPoint, door.a, door.b),
      )
    )
      return false;
    const pointAreas = polygons.filter((polygon) => inside(point, polygon));
    const projectedAreas = polygons.filter((polygon) =>
      inside(projectedPoint, polygon),
    );
    if (options.requireSourceArea) {
      const area = pointAreas[0];
      if (
        pointAreas.length !== 1 ||
        projectedAreas.length !== 1 ||
        area !== projectedAreas[0] ||
        (area.sourcePolygonId ||
          area.sourceAreaId ||
          area.roomId ||
          area.id) !== requiredAreaId ||
        !remainsInside(point, projectedPoint, area) ||
        polygons.some(
          (other) =>
            other !== area && crossesRing(point, projectedPoint, other.points),
        )
      )
        return false;
    }
    const confirmedPassage =
      throughSportsJunction(floor, point, projectedPoint) ||
      isConfirmedLibraryPassageConnector(floor, point, projectedPoint);
    // An overlapping/ambiguous source area cannot select which parallel room
    // contains the observation, even when both points have the same x/z.
    if (
      !confirmedPassage &&
      (pointAreas.length > 1 || projectedAreas.length > 1)
    )
      return false;
    if (pointAreas.length || projectedAreas.length) {
      if (!confirmedPassage && pointAreas[0] !== projectedAreas[0])
        return false;
      if (
        !confirmedPassage &&
        !same &&
        !remainsInside(point, projectedPoint, pointAreas[0])
      )
        return false;
    } else if (
      !same &&
      polygons.some((polygon) =>
        crossesRing(point, projectedPoint, polygon.points),
      )
    )
      return false;
    if (!footprints.length) return pointAreas.length === 1;
    const common = footprints.filter(
      (polygon) => inside(point, polygon) && inside(projectedPoint, polygon),
    );
    return common.some(
      (polygon) => same || remainsInside(point, projectedPoint, polygon),
    );
  };
}

/** Source floors are immutable after loading; a replaced floor gets a new
 * guard. Explicit options create an uncached guard for alternate cutouts. */
export function isRouteTrackingConnectorClear(
  sourceFloor,
  point,
  projectedPoint,
  options,
) {
  if (!sourceFloor || typeof sourceFloor !== "object") return false;
  if (options)
    return createRouteTrackingSurfaceGuard(sourceFloor, options)(
      point,
      projectedPoint,
    );
  if (!guards.has(sourceFloor))
    guards.set(sourceFloor, createRouteTrackingSurfaceGuard(sourceFloor));
  return guards.get(sourceFloor)(point, projectedPoint);
}
