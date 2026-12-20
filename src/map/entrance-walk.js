// Midpoints of the entrance approach on the floor plan, extended to the roadside pavilion.
export const ENTRANCE_WALK = {
  centerline: [
    [49.5325, 38.8949],
    [53.2015, 91.6069],
    [49.6, 98.0],
  ],
  width: 12,
  surfaceY: -0.08,
};

const segments = ENTRANCE_WALK.centerline.slice(1).map(([x, z], i) => {
  const [startX, startZ] = ENTRANCE_WALK.centerline[i];
  const length = Math.hypot(x - startX, z - startZ);
  return {
    startX,
    startZ,
    length,
    dx: (x - startX) / length,
    dz: (z - startZ) / length,
  };
});
export const entranceWalkLength = segments.reduce(
  (sum, s) => sum + s.length,
  0,
);

// Average the two edge directions at the junction so snow ribbons join at the bend.
const normals = segments.map(({ dx, dz }) => [dz, -dx]);
const offsets = ENTRANCE_WALK.centerline.map((_, i) => {
  const a = normals[Math.max(0, i - 1)];
  const b = normals[Math.min(normals.length - 1, i)];
  const scale = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / scale, (a[1] + b[1]) / scale];
});

export function sampleEntranceWalk(distance, across = 0) {
  let remaining = Math.min(entranceWalkLength, Math.max(0, distance));
  for (const [i, segment] of segments.entries()) {
    if (remaining > segment.length && i < segments.length - 1) {
      remaining -= segment.length;
      continue;
    }
    const t = remaining / segment.length;
    const [ax, az] = offsets[i];
    const [bx, bz] = offsets[i + 1];
    return {
      x:
        segment.startX + segment.dx * remaining + (ax + (bx - ax) * t) * across,
      z:
        segment.startZ + segment.dz * remaining + (az + (bz - az) * t) * across,
      heading: Math.atan2(segment.dx, segment.dz),
    };
  }
}

// A shallow stone step in front of the five bays. The plan edge is oblique
// to the alley, so the two sides of the snow-covered path reach it at
// different distances. With facade details hidden the ground stays flat.
export const ENTRANCE_STEP = { depth: 3.63, top: 0.081, margin: 1.418 };

export function landingRise(edge, groundY = ENTRANCE_WALK.surfaceY) {
  if (!edge) return () => 0;
  const { a, b } = edge;
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!w) return () => 0;
  const ux = (b[0] - a[0]) / w,
    uz = (b[1] - a[1]) / w;
  const height = ENTRANCE_STEP.top - groundY;
  return (x, z, blend = 0) => {
    const dx = x - a[0],
      dz = z - a[1];
    const along = dx * ux + dz * uz,
      across = dz * ux - dx * uz;
    if (
      along < -ENTRANCE_STEP.margin ||
      along > w + ENTRANCE_STEP.margin ||
      across < 0.11
    )
      return 0;
    const inset = ENTRANCE_STEP.depth - across;
    if (!blend) return inset >= 0 ? height : 0;
    const t = Math.max(0, Math.min(1, 0.5 + inset / blend));
    return height * t * t * (3 - 2 * t);
  };
}
