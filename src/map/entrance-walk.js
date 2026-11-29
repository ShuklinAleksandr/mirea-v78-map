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
