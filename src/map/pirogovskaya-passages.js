import { pointInLocationPolygon } from "../location.js";

// In this SVG, crossing strokes are already split at the intersections.
// Only skip a whole segment when it separates two large circulation fills.
// The much smaller, rounded symbols by the stairs, named rooms and every
// exterior edge retain their outlines. This affects the drawing alone.
export function pirogovskayaPassages(floor, walls) {
  if (
    floor.campusId !== "mp-1" ||
    floor.source?.geometryStatus !== "schematic" ||
    floor.doors?.length
  )
    return walls;
  const areas = floor.polygons.map((p) => {
    const xs = p.points.map(([x]) => x),
      zs = p.points.map(([, z]) => z);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...zs),
      b = Math.max(...zs);
    return {
      p,
      l,
      r,
      t,
      b,
      path:
        p.kind === "circulation" &&
        !p.label &&
        !p.holes?.length &&
        Math.min(r - l, b - t) > 1.3 &&
        (r - l) * (b - t) > 6,
    };
  });
  return walls.filter((w) => {
    if (w.source !== "source-svg-boundary" || w.confidence !== "schematic")
      return true;
    const [x, z] = w.a,
      dx = w.b[0] - x,
      dz = w.b[1] - z;
    const length = Math.hypot(dx, dz);
    const cx = x + 0.5 * dx,
      cz = z + 0.5 * dz;
    const nearby = areas.filter(
      (a) =>
        cx > a.l - 0.003 &&
        cx < a.r + 0.003 &&
        cz > a.t - 0.003 &&
        cz < a.b + 0.003,
    );
    if (nearby.length < 2 || nearby.some((a) => !a.path) || length < 0.001)
      return true;
    const nx = (-dz * 0.002) / length,
      nz = (dx * 0.002) / length;
    for (const at of [0.5, 0.01, 0.99]) {
      const px = x + at * dx,
        pz = z + at * dz;
      const a = [px - nx, pz - nz],
        b = [px + nx, pz + nz];
      if (
        !nearby.some(
          ({ p }) =>
            pointInLocationPolygon(a, p) &&
            nearby.some((o) => o.p !== p && pointInLocationPolygon(b, o.p)),
        )
      )
        return true;
    }
    return false;
  });
}
