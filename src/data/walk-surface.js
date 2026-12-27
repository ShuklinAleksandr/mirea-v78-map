import { segmentCrossesSurveyInterior } from "./survey-routing.js";

// Adjust only the approach to a retained doorway/landing. The vertical edges,
// directions, floor identities and penalties belong to the source graph.
// Callers validate the source version and both ends before applying a fit.
export function fitWalkingSurface(
  graph,
  { reason, positions = new Map(), barriers = new Map(), allowSimplification },
) {
  const nodesById = new Map();
  const nodes = graph.nodes.map((n) => {
    const position = positions.get(n.id);
    const item = position
      ? {
          ...n,
          sourcePosition: n.sourcePosition || n.position,
          position,
          walkingAdjustment: reason,
        }
      : n;
    if (position || barriers.has(n.areaId)) nodesById.set(n.id, item);
    return item;
  });
  const changed = new Set(positions.keys());
  const edges = graph.edges.map((e) => {
    if (!e.eligible || e.kind !== "corridor") return e;
    const moved = changed.has(e.from) || changed.has(e.to);
    const a = nodesById.get(e.from),
      b = nodesById.get(e.to);
    if (!a || !b || a.floorId !== b.floorId) return e;
    const p = a.position,
      q = b.position;
    const regions = a.areaId === b.areaId ? barriers.get(a.areaId) : null;
    if (regions?.some((r) => segmentCrossesSurveyInterior(p, q, r)))
      return { ...e, eligible: false, blockedBy: reason };
    if (!moved) return e;
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    return {
      ...e,
      distanceMeters: d,
      cost: d + (e.cost - e.distanceMeters),
      preserveShape:
        e.preserveShape ||
        a.areaId !== b.areaId ||
        !allowSimplification?.has(a.areaId),
    };
  });
  return { ...graph, nodes, edges };
}
