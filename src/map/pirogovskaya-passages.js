import polygonClipping from "polygon-clipping";
import { pointInLocationPolygon } from "../location.js";

const displayFloors = new WeakMap();

// Seven classrooms in the schematic plan are drawn using two or three
// overlapping SVG shapes with one stable place ID. A single union keeps the
// complete hit surface and avoids double labels and darker selection patches.
// Never join different rooms merely because their names match.
export function pirogovskayaRooms(floor) {
  if (
    floor?.campusId !== "mp-1" ||
    floor.source?.geometryStatus !== "schematic" ||
    !floor.polygons?.length
  )
    return floor;
  if (displayFloors.has(floor)) return displayFloors.get(floor);
  const parts = new Map(),
    merged = new Map();
  for (const p of floor.polygons) {
    if (!p.id || p.kind !== "room" || p.id !== p.roomId) continue;
    if (!parts.has(p.id)) parts.set(p.id, []);
    parts.get(p.id).push(p);
  }
  for (const group of parts.values()) {
    const first = group[0];
    if (
      group.length < 2 ||
      group.some(
        (p) => p.label !== first.label || p.building !== first.building,
      )
    )
      continue;
    const components = polygonClipping.union(
      ...group.map((p) => [p.points, ...(p.holes || [])]),
    );
    if (components.length !== 1) continue;
    const [points, ...holes] = components[0].map((ring) => ring.slice(0, -1));
    merged.set(first.id, { ...first, points, holes });
  }
  const view = merged.size
    ? {
        ...floor,
        polygons: floor.polygons.flatMap((p) => {
          if (!merged.has(p.id)) return [p];
          return p === parts.get(p.id)[0] ? [merged.get(p.id)] : [];
        }),
      }
    : floor;
  displayFloors.set(floor, view);
  return view;
}

// In this SVG, crossing strokes are already split at the intersections.
// Only skip a whole segment when it separates two large circulation fills.
// The much smaller, rounded symbols by the stairs, named rooms and every
// exterior edge retain their outlines. This affects the drawing alone.
export function pirogovskayaPassages(floor, walls) {
  if (
    floor.campusId !== "mp-1" ||
    floor.hasPirogovskayaPassages ||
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
