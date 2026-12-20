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

export function prepareCampusLabels(labels, camera, width, height) {
  if (!labels.length) return null;
  const points = [];
  for (const label of labels) {
    label.nudgeX = label.nudgeY = 0;
    const p = label.position.clone().project(camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) >= 1) continue;
    if (!label.shortName && label.boxWidth) label.nameWidth = label.boxWidth;
    points.push({
      label,
      x: ((p.x + 1) * width) / 2,
      y: ((1 - p.y) * height) / 2,
      nameWidth: label.nameWidth || 72 + 10 * label.id.length,
    });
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

export function positionCampusLabels(points) {
  for (const p of points) {
    p.w = p.label.boxWidth || 44;
    p.h = p.label.boxHeight || 44;
  }
  separateCampusBadges(points);
  for (const { label, dx, dy } of points) {
    label.nudgeX = dx;
    label.nudgeY = dy;
  }
}
