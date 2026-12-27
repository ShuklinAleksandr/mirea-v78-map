import { mappedStairLayouts } from "./stairs.js";
import { toPlan } from "../data/standard-stairs.js";

// The same source staircase can lie at different coordinates on neighbouring
// sheets. A route supplies a local registration point. Translate complete
// stages, including overlays, without changing distances or any source point.
// A repeated level can impose contradictory constraints. In that case keep
// the source placement and its explicitly schematic connector.
function registration(floor, id, point) {
  if (!point || !floor) return;
  const matches = mappedStairLayouts(floor).filter(
    ({ layout: l }) =>
      l?.registrationStatus === "matched-local-corridor-wall" &&
      l.sourceMarkerIds.includes(id),
  );
  if (matches.length !== 1) return;
  const layout = matches[0].layout;
  const side = layout.incomingDisplay?.sourceEdgeIds?.includes(id)
    ? layout.incomingDisplay
    : layout;
  if (side.flights.some((f) => f.sourceTransitionId !== id)) return;
  const uv =
    side.levelRole === "upper-arrival"
      ? side.flights.at(-1).exit
      : side.flights[0].approach;
  if (!uv) return;
  const p = toPlan(side.frame, uv);
  if (Math.hypot(p[0] - point[0], p[1] - point[1]) > 0.001) return;
  return { name: layout.label, frame: side.frame };
}
export function routeStackOffsets(floors, route) {
  const result = new Map();
  if (!route?.transitions?.length || floors.length < 2) return result;
  const byId = new Map(floors.map((f) => [f.id, f]));
  const arcs = new Map(floors.map((f) => [f.id, []]));
  let registered = false;
  for (const t of route.transitions) {
    const from = t.fromFloorId,
      to = t.toFloorId;
    if (from === to || !arcs.has(from) || !arcs.has(to)) continue;
    const a = registration(byId.get(from), t.sourceEdgeId, t.point);
    const b = a && registration(byId.get(to), t.sourceEdgeId, t.targetPoint);
    let dx = 0,
      dz = 0;
    if (
      b &&
      a.name === b.name &&
      ["size", "axisU", "axisV"].every((k) =>
        a.frame[k].every((v, i) => Math.abs(v - b.frame[k][i]) < 0.00001),
      )
    ) {
      dx = a.frame.origin[0] - b.frame.origin[0];
      dz = a.frame.origin[1] - b.frame.origin[1];
      registered = true;
    }
    arcs.get(from).push([to, dx, dz]);
    arcs.get(to).push([from, -dx, -dz]);
  }
  if (!registered) return result;
  const base = [...floors].sort((a, b) => a.level - b.level)[0];
  const pending = [base.id];
  result.set(base.id, [0, 0]);
  for (const id of pending) {
    const [x, z] = result.get(id);
    for (const [to, dx, dz] of arcs.get(id)) {
      const previous = result.get(to);
      const next = [x + dx, z + dz];
      if (previous) {
        if (Math.hypot(previous[0] - next[0], previous[1] - next[1]) > 0.001)
          return new Map();
      } else {
        pending.push(to);
        result.set(to, next);
      }
    }
  }
  return result.size === floors.length ? result : new Map();
}
