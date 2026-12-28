// Fit a door to its existing common edge. The two sides of the graph move
// by the same vector, keeping the normal, the threshold length and its ID.
// A changed wall, an extra joint, a closure, or a stale door cancels the fit.
import { nearPortal, rect } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { segmentCrossesSurveyInterior as crosses } from "./survey-routing.js";

// The outer room may be very slightly skewed. Keep every rigid object
// rectangular in plan, centred by the same transform as its 3D instance.
export function fixturePolygon(x, z, u, v, point, angle, pad = 0.001) {
  const [a, b] = point([(x + u) / 2, (z + v) / 2]);
  const w = (u - x) / 2 + pad,
    d = (v - z) / 2 + pad,
    c = Math.cos(angle),
    s = Math.sin(angle);
  return rect(-w, -d, w, d).map(([m, n]) => [
    a + m * c + n * s,
    b - m * s + n * c,
  ]);
}

export function registeredThreshold({ a, b, u, width, ...meta }) {
  const lerp = (t) => a.map((v, i) => v + (b[i] - v) * t);
  return {
    ...meta,
    a,
    b,
    opening: { a: lerp(u - width / 2), b: lerp(u + width / 2) },
    centre: lerp(u),
  };
}

export function registerRoomOpenings(f, thresholds) {
  const changes = new Map();
  if (!f.doors || !f.walls) return null;
  for (const { a, b, id, original, opening } of thresholds) {
    const ds = f.doors.filter((d) => d.id === id);
    const d = ds[0];
    if (
      ds.length !== 1 ||
      d.source !== "source-svg-door-opening" ||
      !nearPortal(d.a, original[0]) ||
      !nearPortal(d.b, original[1])
    )
      return null;
    // An already matching threshold still validates its adjacent walls.
    // Preserve the measured door, including its original provenance.
    const unchanged = ["a", "b"].every((key) =>
      opening[key].every((v, i) => v === d[key][i]),
    );
    const confidence = "approximate-plan-registration";
    for (const [end, far] of [
      ["a", a],
      ["b", b],
    ]) {
      const ws = f.walls.filter(
        (w) => nearPortal(w.a, d[end]) || nearPortal(w.b, d[end]),
      );
      const w = ws[0];
      if (
        ws.length !== 1 ||
        w.source !== "source-svg-boundary" ||
        changes.has(w)
      )
        return null;
      const k = nearPortal(w.a, d[end]) ? "a" : "b";
      if (!nearPortal(w[k === "a" ? "b" : "a"], far)) return null;
      changes.set(w, unchanged ? w : { ...w, [k]: opening[end], confidence });
    }
    if (unchanged) continue;
    changes.set(d, {
      ...d,
      ...opening,
      source: "registered-plan-opening",
      confidence,
      sourceEndpoints: original,
    });
  }
  const update = (item) => changes.get(item) || item;
  return { doors: f.doors.map(update), walls: f.walls.map(update) };
}

// All added edges are internal to the surveyed room. Use only in rooms
// with convex walking envelopes. Obstacles are the same footprints as in
// the plan and location guard, not a second list of decorative clearances.
export function registerRoomAisles(
  g,
  { reason, thresholds, fixtures, rooms, flag, allowSimplification },
) {
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const added = [],
    links = [],
    positions = new Map(),
    barriers = new Map();
  for (const { edge, ends, centre } of thresholds) {
    const door = g.edges.find((e) => e.id === edge);
    if (
      !door?.eligible ||
      door.kind !== "door" ||
      !door.bidirectional ||
      door.from !== ends[0][0] ||
      door.to !== ends[1][0]
    )
      return null;
    const mid = ends[0][2].map((x, i) => (x + ends[1][2][i]) / 2);
    for (const [id, area, point] of ends) {
      const n = byId.get(id);
      if (
        n?.kind !== "door" ||
        n.areaId !== area ||
        !nearPortal(n.position, point)
      )
        return null;
      positions.set(
        id,
        point.map((x, i) => x + centre[i] - mid[i]),
      );
      // Reprice every incident corridor arc, including the gallery side.
      barriers.set(area, []);
    }
  }
  for (const { id, prefix, moves, aisles, connectEntrances } of rooms) {
    const blocks = fixtures.filter((a) => a.areaId === id).map((a) => a.points);
    if (!blocks.length) return null;
    barriers.set(id, blocks);
    const original = [];
    for (const [k, p, q] of moves) {
      const n = byId.get(prefix + k);
      if (
        n?.kind !== "waypoint" ||
        n.areaId !== id ||
        !nearPortal(n.position, p)
      )
        return null;
      if (k === "anchor" && (n.roomId !== id || g.rooms?.[id]?.nodeId !== n.id))
        return null;
      if (!n.roomId) original.push(n);
      positions.set(n.id, q);
    }
    if (!original.length) return null;
    const prev = [...original];
    // In the Altair conference and lecture rooms the nearest aisle
    // starts at a side door, not at an original centreline waypoint.
    if (connectEntrances)
      for (const n of g.nodes)
        if (n.areaId === id && (n.kind === "door" || n.roomId === id))
          prev.push(n);
    for (const [index, position] of aisles.entries()) {
      const n = {
        ...original[0],
        id: prefix + "aisle:" + index,
        position,
        walkingAdjustment: reason,
      };
      if (byId.has(n.id)) return null;
      for (const b of prev) {
        const q = positions.get(b.id) || b.position;
        const cost = Math.hypot(position[0] - q[0], position[1] - q[1]);
        if (cost > 2.65 || blocks.some((r) => crosses(position, q, r)))
          continue;
        links.push({
          id: g.campusId + ":" + reason + ":" + links.length,
          from: n.id,
          to: b.id,
          kind: "corridor",
          bidirectional: true,
          distanceMeters: cost,
          cost,
          eligible: true,
          sourceId: null,
          preserveShape: true,
        });
      }
      prev.push(n);
      added.push(n);
    }
  }
  return fitWalkingSurface(
    {
      ...g,
      [flag]: true,
      nodes: [...g.nodes, ...added],
      edges: [...g.edges, ...links],
    },
    { reason, positions, barriers, allowSimplification },
  );
}

export function registeredRoom(
  reason,
  id,
  prefix,
  origin,
  angle,
  layout,
  moves,
  aisles,
) {
  const point = ([x, z]) => [
    origin[0] + x * Math.cos(angle) + z * Math.sin(angle),
    origin[1] - x * Math.sin(angle) + z * Math.cos(angle),
  ];
  const fixtures = layout.map(([type, x, z, u, v, index]) => ({
    areaId: id,
    type,
    index,
    x,
    z,
    u,
    v,
    source: reason,
    points: fixturePolygon(x, z, u, v, point, angle),
  }));
  const walk = {
    id,
    prefix,
    moves: moves.map(([k, a, b]) => [k, a, point(b)]),
    aisles: aisles.map(point),
  };
  return { id, origin, angle, point, fixtures, walk };
}

// Give fixed aisle lines a margin for the visitor. The visible object
// footprints stay exact, so pins can still start beside a bench.
export function aisleBarriers(rooms, padding = 0.181) {
  return rooms.flatMap(({ fixtures, angle, point }) =>
    fixtures.map(({ x, z, u, v, areaId, clearance }) => ({
      areaId,
      // Allow a non-rectangular landing or a flight on a second axis.
      points: clearance || fixturePolygon(x, z, u, v, point, angle, padding),
    })),
  );
}
