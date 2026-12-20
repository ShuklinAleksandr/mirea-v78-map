// The same buildings may be spread out on a desktop and practically
// superimposed after rotating a phone. Compare their projected anchors,
// not the screen type. Wait for a little extra room before expanding.
export function shortCampusNames(points, alreadyShort) {
  const gap = alreadyShort ? 12 : 4;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    for (let j = 0; j < i; j++) {
      const b = points[j];
      if (
        Math.abs(a.x - b.x) < (a.nameWidth + b.nameWidth) / 2 + gap &&
        Math.abs(a.y - b.y) < 44 + gap
      )
        return true;
    }
  }
  return false;
}

// Keep each badge anchored to its own roof. Share small displacements
// between adjacent targets. If they cannot both fit near the anchor,
// normal label culling still applies instead of moving a letter to a
// different wing.
export function separateCampusBadges(points) {
  const limit = 16;
  function shift(point, axis, distance) {
    const key = axis === "x" ? "dx" : "dy";
    point[key] = Math.max(-limit, Math.min(limit, point[key] + distance));
  }
  for (const p of points) p.dx = p.dy = 0;
  for (let pass = 0; pass < 8; pass++) {
    let adjusted = false;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      for (let j = 0; j < i; j++) {
        const b = points[j];
        const dx = a.x - b.x + (a.dx - b.dx);
        const dy = a.y - b.y + (a.dy - b.dy);
        const overlapX = (a.w + b.w) / 2 + 2 - Math.abs(dx);
        const overlapY = (a.h + b.h) / 2 + 2 - Math.abs(dy);
        if (
          overlapX <= 0 ||
          overlapY <= 0 ||
          Math.min(overlapX, overlapY) > limit * 2
        )
          continue;
        const axis = overlapX < overlapY ? "x" : "y";
        const amount =
          Math.sign((axis === "x" ? dx : dy) || 1) *
          Math.min(overlapX, overlapY) *
          0.5;
        shift(a, axis, amount);
        shift(b, axis, -amount);
        adjusted = true;
      }
    }
    if (!adjusted) break;
  }
}

// Both the outdoor view and whole-floor view use the same projected
// anchors. Recompute from the model each time so rotation cannot accumulate
// offsets and a zoom always moves the badges back to their own wings.
export function projectedBadges(labels, camera, width, height) {
  const points = [];
  for (const label of labels) {
    label.nudgeX = label.nudgeY = 0;
    const p = label.position.clone().project(camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) >= 1) continue;
    points.push({
      label,
      x: ((p.x + 1) * width) / 2,
      y: ((1 - p.y) * height) / 2 + (label.offsetY || 0),
    });
  }
  return points;
}

export function prepareCampusLabels(labels, camera, width, height) {
  if (!labels.length) return null;
  const points = projectedBadges(labels, camera, width, height);
  for (const point of points) {
    const { label } = point;
    if (!label.shortName && label.boxWidth) label.nameWidth = label.boxWidth;
    point.nameWidth = label.nameWidth || 72 + 10 * label.id.length;
  }
  const short = shortCampusNames(points, labels[0].shortName);
  let changed = false;
  for (const label of labels) {
    if (Boolean(label.shortName) === short) continue;
    label.shortName = short;
    label.el.textContent = short ? label.id : label.campusName;
    label.el.classList.toggle("campus-initial", short);
    label.metricVersion = -1;
    changed = true;
  }
  return { changed, points: short ? points : null };
}

// A row of adjacent wings can run out of space when the phone is folded.
// Try two parallel rows, preserving the order of the buildings in each.
// The original anchors must stay inside their own tap targets. Otherwise
// leave the normal overlap checks in charge.
function fitCompactWings(points, overlapsHud) {
  const size = points[0]?.w;
  if (!size || size >= 44 || points.some((p) => p.w !== size || p.h !== size))
    return;
  const crowded = points.some(
    (p, i) =>
      overlapsHud(p.x + p.dx, p.y + p.dy, size, size) ||
      points.some(
        (q, j) =>
          j < i &&
          Math.abs(p.x + p.dx - q.x - q.dx) < size &&
          Math.abs(p.y + p.dy - q.y - q.dy) < size,
      ),
  );
  if (!crowded) return;
  const step = size + 1;
  const limit = Math.min(16, size / 2);
  const span = (k) => {
    const values = points.map((p) => p[k]);
    return Math.max(...values) - Math.min(...values);
  };
  const [along, across] = span("x") > span("y") ? ["x", "y"] : ["y", "x"];
  const order = points.slice().sort((a, b) => a[across] - b[across]);
  function row(items, edge, side) {
    items.sort((a, b) => a[along] - b[along]);
    let start = -Infinity;
    for (const p of items) {
      p.cross = side * Math.max(0, side * (edge - p[across]));
      start = Math.max(start + step, p[along] - limit);
      if (start > p[along] + limit || Math.abs(p.cross) > limit) return false;
      p.minimum = start;
    }
    let end = Infinity;
    for (const p of items.reverse()) {
      end = Math.min(end - step, Math.max(p.minimum, p[along]));
      p.delta = end - p[along];
      const cross = p[across] + p.cross;
      if (
        overlapsHud(
          along === "x" ? end : cross,
          along === "x" ? cross : end,
          size,
          size,
        )
      )
        return false;
    }
    return true;
  }
  for (let i = 1; i < order.length; i++) {
    const mid = (order[i - 1][across] + order[i][across]) / 2;
    if (
      !row(order.slice(0, i), mid - step / 2, -1) ||
      !row(order.slice(i), mid + step / 2, 1)
    )
      continue;
    for (const p of order) {
      p["d" + along] = p.delta;
      p["d" + across] = p.cross;
    }
    break;
  }
}

export function positionCampusLabels(points, overlapsHud = null) {
  for (const p of points) {
    p.w = p.label.boxWidth || 44;
    p.h = p.label.boxHeight || 44;
  }
  separateCampusBadges(points);
  if (overlapsHud) fitCompactWings(points, overlapsHud);
  for (const { label, dx, dy } of points) {
    label.nudgeX = dx;
    label.nudgeY = dy;
  }
}
