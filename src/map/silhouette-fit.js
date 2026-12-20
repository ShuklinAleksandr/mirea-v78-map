// Spans are the visible height at the orbit target, in map units. On compact
// sites the regular exit threshold can lie beyond the camera's zoom limit.
// Return just before the fitted view, with room for rounding and damping.
export function cutawaySpans(portrait, fittedSpan, maxSpan) {
  const normal = portrait ? 152 : 101;
  const close = Math.min(
    normal * 1.65,
    fittedSpan > 0 ? fittedSpan * 0.98 : Infinity,
    maxSpan > 0 ? maxSpan * 0.95 : Infinity,
  );
  // Keep the thresholds separate when the viewport is resized mid-gesture.
  return { open: Math.min(normal, close * 0.8), close };
}

// The viewport inset translates both the eye and the pivot. On a narrow
// screen that would move the eye into the row of trees along the avenue.
// Yaw the view by the opposite angle, preserving its tilt and the space
// reserved for the controls. The vectors passed to fitSilhouette use this
// same adjusted frame.
export function walkViewYaw(direction, tanY, aspect, offsetX, offsetY) {
  const horizontal = Math.hypot(direction.x, direction.z);
  return Math.atan2(
    offsetX * tanY * aspect * direction.length(),
    horizontal + offsetY * tanY * direction.y,
  );
}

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

// Keep the building upright along its short side when possible. A long wing
// reads more clearly lengthwise on a phone. Keep a little perspective to
// show doors and wall depth, even in a very tall viewport.
export function floorCamera(width, depth) {
  const ratio = width / depth;
  const fromEnd = [1, 2.45, 0.035];
  const fromFront = [0.075, 2.08, 1];
  const diagonal = [0.17, 1.68, 1];
  return {
    tallThreshold: ratio > 1.65 ? 1 : 0.75,
    tall: ratio > 1.15 ? fromEnd : fromFront,
    square: ratio > 1.65 ? fromFront : diagonal,
    wide: ratio < 0.79 ? fromEnd : fromFront,
  };
}

export function fitFlatContour(points, right, up) {
  function range(axis) {
    const coords = points.map((p) => p.dot(axis));
    const a = Math.min(...coords),
      b = Math.max(...coords);
    return { span: b - a, center: (a + b) / 2 };
  }
  const x = range(right),
    y = range(up);
  return {
    width: x.span,
    depth: y.span,
    shift: right.clone().multiplyScalar(x.center).addScaledVector(up, y.center),
  };
}

// A 2D plan inherits the bearing of the last 3D view. On a rotated phone
// that can squeeze a whole campus into a short vertical strip. Only during
// automatic whole-floor framing, compare both axis-aligned views with the
// current bearing. Keep that bearing if the gain would be marginal.
export function fitFlatFloor(points, up, mapAspect) {
  function candidate(axis) {
    const right = axis.clone().set(-axis.z, 0, axis.x);
    const outline = fitFlatContour(points, right, axis);
    return {
      up: axis,
      outline,
      span: Math.max(outline.width / mapAspect, outline.depth),
    };
  }
  const current = candidate(up);
  const front = candidate(up.clone().set(0, 0, -1));
  const side = candidate(up.clone().set(-1, 0, 0));
  const best = front.span <= side.span ? front : side;
  return best.span * 1.1 < current.span ? best : current;
}

// V-78 has a long bent spine. Turning it broadside too early makes
// the whole site tiny, particularly on tablets with an open side panel.
// Interpolate camera bearings using the actual free width and height.
export function campusViewDirection(view, aspect) {
  if (!view) return null;
  if (!Array.isArray(view))
    return (
      view[
        aspect < (view.tallThreshold ?? 0.75)
          ? "tall"
          : aspect < 1.48
            ? "square"
            : "wide"
      ] ?? view.wide
    );
  if (aspect <= view[0][0]) return view[0][1];
  for (let i = 1; i < view.length; i++) {
    const [max, end] = view[i];
    if (aspect > max) continue;
    const [min, start] = view[i - 1];
    const t = (aspect - min) / (max - min);
    return start.map((value, axis) => value + (end[axis] - value) * t);
  }
  return view.at(-1)[1];
}
