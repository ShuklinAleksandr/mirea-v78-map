// Find the closest camera that contains a silhouette in the remaining
// viewport, even with a sidebar on just one side. In each projected axis
// a point (u, depth) constrains the camera shift s to
// low <= (u - s) / (distance - depth) <= high.
// Intersect those constraints before choosing a pivot. This avoids shrinking
// a U-shaped campus to make room for an empty corner of its bounding box.
export function fitSilhouette(points, direction, right, up, frame) {
  const { tanY, aspect, usableX, usableY, offsetX, offsetY } = frame;
  const axis = (vector, tan, usable, offset) => {
    const center = tan * offset;
    const spread = tan * usable * 0.91;
    const low = center - spread,
      high = center + spread;
    let min = Infinity,
      max = -Infinity;
    for (const point of points) {
      const along = point.dot(vector);
      const depth = point.dot(direction);
      min = Math.min(min, along + low * depth);
      max = Math.max(max, along + high * depth);
    }
    return { distance: (max - min) / (2 * spread), shift: (max + min) / 2 };
  };
  const x = axis(right, tanY * aspect, usableX, offsetX);
  const y = axis(up, tanY, usableY, offsetY);
  let distance = Math.max(x.distance, y.distance);
  for (const point of points)
    distance = Math.max(distance, point.dot(direction) + 2);
  // placeCamera separately subtracts the viewport offset at this distance.
  return {
    distance,
    shift: right.clone().multiplyScalar(x.shift).addScaledVector(up, y.shift),
  };
}
