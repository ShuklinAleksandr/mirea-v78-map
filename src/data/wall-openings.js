// Subtract only the collinear overlap, preserving both wall ends and the source metadata.
const tolerance = 0.005;
const epsilon = 1e-7;
function spanCoordinates(point, opening) {
  const dx = opening.b[0] - opening.a[0],
    dz = opening.b[1] - opening.a[1];
  const length = Math.hypot(dx, dz);
  const x = point[0] - opening.a[0],
    z = point[1] - opening.a[1];
  return {
    along: (x * dx + z * dz) / length,
    across: (x * dz - z * dx) / length,
    length,
  };
}

export function onOpening(segment, opening, endTolerance = tolerance) {
  return [segment.a, segment.b].every((point) => {
    const { along, across, length } = spanCoordinates(point, opening);
    return (
      Math.abs(across) <= tolerance &&
      along >= -endTolerance &&
      along <= length + endTolerance
    );
  });
}

export function subtractOpening(segment, opening) {
  const a = spanCoordinates(segment.a, opening),
    b = spanCoordinates(segment.b, opening);
  if (
    Math.abs(a.across) > tolerance ||
    Math.abs(b.across) > tolerance ||
    Math.min(a.along, b.along) >= a.length - epsilon ||
    Math.max(a.along, b.along) <= epsilon
  )
    return [segment];
  const delta = b.along - a.along;
  if (Math.abs(delta) < epsilon) return [segment];
  const t0 = Math.max(
    0,
    Math.min((0 - a.along) / delta, (a.length - a.along) / delta),
  );
  const t1 = Math.min(
    1,
    Math.max((0 - a.along) / delta, (a.length - a.along) / delta),
  );
  if (t1 - t0 < epsilon) return [segment];
  const point = (t) =>
    segment.a.map((value, i) => value + (segment.b[i] - value) * t);
  const parts = [];
  if (t0 > epsilon) parts.push({ ...segment, b: point(t0) });
  if (t1 < 1 - epsilon) parts.push({ ...segment, a: point(t1) });
  return parts;
}

export const samePoint = (a, b) =>
  Array.isArray(a) &&
  Array.isArray(b) &&
  Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0001;
export const boundarySegments = (points, close = false) =>
  points
    .slice(0, close ? undefined : -1)
    .map((a, i) => ({ a, b: points[(i + 1) % points.length] }));
export const hasSourceEdge = (polygon, segment) =>
  boundarySegments(polygon.points || [], true).some(
    (edge) =>
      (samePoint(edge.a, segment.a) && samePoint(edge.b, segment.b)) ||
      (samePoint(edge.a, segment.b) && samePoint(edge.b, segment.a)),
  );
