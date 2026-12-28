// Bind rooms to a checked plan. ITHT is the default campus.
// The plan and graph adapters use the same reference frames and thresholds.
// Callers handling suites check internal connections before binding the graph.
import { planOutlineKey } from "./plan-guard.js";
import {
  registerRoomOpenings,
  registerRoomAisles,
  aisleBarriers,
} from "./room-registration.js";

export function labLayout({
  campusId = "v-86",
  floor,
  building,
  hash,
  reason,
  flag,
  records,
  corridors,
  rooms,
  doors,
  windows = [],
  areaFlag = "oLab",
  sillFlag = "labSill",
}) {
  const surveyed = rooms.flatMap((r) => r.fixtures);
  const clearance = aisleBarriers(rooms);
  const plans = new WeakMap(),
    graphs = new WeakMap();
  const match = (area, name) =>
    area?.label === name && area.kind === "room" && area.building === building;

  function view(f) {
    if (
      f?.id !== floor ||
      f.campusId !== campusId ||
      f.units !== "meters" ||
      f[flag]
    )
      return f;
    if (plans.has(f)) return plans.get(f);
    const areas = new Map(f.polygons?.map((p) => [p.id, p]));
    for (const [id, key] of corridors)
      if (planOutlineKey(areas.get(id)) !== key) return f;
    for (const [id, name, key] of records) {
      const p = areas.get(id);
      if (!match(p, name) || planOutlineKey(p) !== key) return f;
    }
    const changes = registerRoomOpenings(f, doors);
    if (!changes) return f;
    // A window affects the 3D sill only. Keep an unbroken wall for
    // the plan, containment and walking surface, including in stacks.
    const sills = new Set();
    const at = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
    for (const [a, b] of windows) {
      const segment = changes.walls.filter(
        (w) =>
          w.source === "source-svg-boundary" &&
          ((at(w.a, a) && at(w.b, b)) || (at(w.b, a) && at(w.a, b))),
      );
      if (segment.length !== 1) return f;
      sills.add(segment[0]);
    }
    const out = {
      ...f,
      ...changes,
      walls: changes.walls.map((w) =>
        sills.has(w) ? { ...w, [sillFlag]: true } : w,
      ),
      [flag]: true,
      polygons: f.polygons.map((p) =>
        rooms.some((r) => r.id === p.id) ? { ...p, [areaFlag]: true } : p,
      ),
      doors: changes.doors.map((d) =>
        doors.some((t) => t.id === d.id)
          ? { ...d, [areaFlag]: true, gFrame: true }
          : d,
      ),
      fixedObstacles: [...(f.fixedObstacles || []), ...surveyed],
    };
    plans.set(f, out);
    return out;
  }
  function access(g) {
    if (
      g?.campusId !== campusId ||
      g[flag] ||
      g.units !== "meters" ||
      g.source?.geometrySha256?.[floor] !== hash
    )
      return g;
    if (graphs.has(g)) return graphs.get(g);
    for (const [id, name] of records) {
      const p = g.rooms?.[id];
      if (!match(p, name) || p.floorId !== floor) return g;
    }
    const out = registerRoomAisles(g, {
      reason,
      thresholds: doors,
      fixtures: clearance,
      rooms: rooms.map((r) => r.walk),
      allowSimplification: new Set(corridors.map(([id]) => id)),
      flag,
    });
    if (!out) return g;
    graphs.set(g, out);
    return out;
  }
  return { view, access };
}
