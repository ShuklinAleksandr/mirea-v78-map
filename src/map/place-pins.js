// Merge in screen space, never by room name. Several plans can share an
// identical X/Z position. Keep the anchor of a real place and every record.
export function groupPlacePins(points, obstacles, width, height) {
  const groups = [];
  for (const point of points) {
    const { x, y } = point;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 24 ||
      x > width - 25 ||
      y < 26 ||
      y > height - 23
    )
      continue;
    if (
      obstacles.some(
        (rect) =>
          x + 25 > rect.x &&
          x - 24 < rect.x + rect.w &&
          y + 23 > rect.y &&
          y - 26 < rect.y + rect.h,
      )
    )
      continue;
    const nearby = groups.find(
      (group) => Math.abs(x - group.x) < 49 && Math.abs(y - group.y) < 49,
    );
    if (nearby) nearby.items.push(point.item);
    else groups.push({ x, y, items: [point.item] });
  }
  return groups;
}

export function placeBounds(places) {
  if (!places.length) return null;
  const x = places.map((item) => item.center[0]);
  const z = places.map((item) => item.center[1]);
  return [
    Math.min(...x) - 7,
    Math.min(...z) - 7,
    Math.max(...x) + 7,
    Math.max(...z) + 7,
  ];
}
