import { pointInLocationPolygon } from "../location.js";

export function roomLabelAnchor(center, polygon, triangles) {
  if (pointInLocationPolygon(center, polygon)) {
    let clearance = Infinity;
    for (const ring of [polygon.points, ...(polygon.holes || [])]) {
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i];
        const [nextX, nextZ] = ring[(i + 1) % ring.length];
        const dx = nextX - x,
          dz = nextZ - z;
        const length = dx * dx + dz * dz;
        const t = length
          ? Math.max(
              0,
              Math.min(
                1,
                ((center[0] - x) * dx + (center[1] - z) * dz) / length,
              ),
            )
          : 0;
        clearance = Math.min(
          clearance,
          (center[0] - x - t * dx) ** 2 + (center[1] - z - t * dz) ** 2,
        );
      }
    }
    if (clearance > 0.15 ** 2)
      return { point: center, radius: Math.sqrt(clearance) };
  }

  // A source centroid can land outside a concave room or inside a stair cutout.
  // An inscribed circle in a triangle of the rendered floor stays inside it.
  let anchor = null;
  for (let i = 0; i + 2 < triangles.count; i += 3) {
    const ax = triangles.getX(i),
      az = triangles.getZ(i);
    const bx = triangles.getX(i + 1),
      bz = triangles.getZ(i + 1);
    const cx = triangles.getX(i + 2),
      cz = triangles.getZ(i + 2);
    const a = Math.hypot(bx - cx, bz - cz),
      b = Math.hypot(ax - cx, az - cz),
      c = Math.hypot(ax - bx, az - bz);
    const perimeter = a + b + c;
    if (!perimeter) continue;
    const radius =
      Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) / perimeter;
    if (radius > (anchor?.radius ?? 0))
      anchor = {
        point: [
          (a * ax + b * bx + c * cx) / perimeter,
          (a * az + b * bz + c * cz) / perimeter,
        ],
        radius,
      };
  }
  return anchor;
}

// CSS-sized labels need enough screen detail to identify their map feature.
// Separate show/hide thresholds keep a settled zoom from flickering.
export function detailLabelVisibleAtScale(
  previouslyVisible,
  unitsPerPixel,
  kind = "room",
) {
  if (!Number.isFinite(unitsPerPixel) || unitsPerPixel <= 0) return false;
  const [showBelow, hideAbove] =
    kind === "stairs"
      ? [0.14, 0.18]
      : kind === "detail-number"
        ? [0.048, 0.058]
        : kind === "room-number"
          ? [0.27, 0.31]
          : [0.32, 0.4];
  return previouslyVisible === true
    ? unitsPerPixel < hideAbove
    : unitsPerPixel <= showBelow;
}

// The search sheet occupies the bottom of a phone or the left of a wider
// window. Center the numbers in the part of the map the user can work with.
export function roomNumberFocus(width, height, panel) {
  let left = 0;
  let bottom = height;
  if (panel?.w >= width * 0.55 && panel.y >= height * 0.32) bottom = panel.y;
  if (panel?.w < width * 0.55 && panel.x < width * 0.2)
    left = Math.max(0, panel.x + panel.w);
  return { x: (width + left) / 2, y: bottom / 2, w: width - left, h: bottom };
}

export function roomNumberInFocus(previouslyVisible, scale, x, y, focus) {
  if (scale <= 0.12) return true;
  // Reveal more of the map continuously with zoom, with a small buffer for
  // labels already on screen so tiny pan changes do not switch them on/off.
  const zoom = Math.min(1, (scale - 0.12) / 0.12);
  const margin = previouslyVisible ? 20 : 0;
  const fraction = 0.52 - 0.15 * zoom;
  return (
    Math.abs(x - focus.x) <= focus.w * fraction + margin &&
    Math.abs(y - focus.y) <= focus.h * fraction + margin
  );
}

// Keep nearby doors and the opposite side of the corridor visible. A fixed
// twelve-unit border used to dwarf small classrooms on portrait screens.
export function roomFocusBounds(points) {
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  const x = Math.min(...xs),
    z = Math.min(...zs),
    X = Math.max(...xs),
    Z = Math.max(...zs);
  const margin = Math.max(4.5, Math.min(10, Math.max(X - x, Z - z) * 0.46));
  return [x - margin, z - margin, X + margin, Z + margin];
}
