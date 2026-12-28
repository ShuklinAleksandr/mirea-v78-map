import { stromynkaRegistration } from "../data/stromynka-towers.js";
import { mappedStairLayouts } from "./stairs.js";
import {
  containsPoint,
  getBuildingFloorView,
  getBuildingFloorComponentScopes,
} from "./building-view.js";
import { knownWingPlan, toPlan } from "../data/standard-stairs.js";

// The same source staircase can lie at different coordinates on neighbouring
// sheets. A route supplies a local registration point. Translate complete
// stages, including overlays, without changing distances or any source point.
// A repeated level can impose contradictory constraints. In that case keep
// the source placement and its explicitly schematic connector.
function registration(floor, id, point) {
  if (!point || !floor) return;
  if (floor.campusId === "s-20") return stromynkaRegistration(floor, id, point);
  const matches = mappedStairLayouts(floor).filter(
    ({ layout: l }) =>
      [
        "matched-local-corridor-wall",
        "entrance-wall-local-fit",
        "i-main-common-deck",
      ].includes(l?.registrationStatus) && l.sourceMarkerIds.includes(id),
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
  return {
    name: layout.entranceReturn ? "entrance:" + id : layout.label,
    frame: side.frame,
  };
}
const stage = (floor) => ({ floor, floorId: floor.id, key: floor.id });
export function routeStageAt(stages, floorId, point) {
  return stages.find((s) => s.floorId === floorId && !s.exclude?.(point));
}

function fit(stages, route, registered) {
  const result = new Map();
  if (!route?.transitions?.length || stages.length < 2) return result;
  const arcs = new Map(stages.map((s) => [s.key, []]));
  const matches = new Set();
  for (const t of route.transitions) {
    const left = routeStageAt(stages, t.fromFloorId, t.point),
      right = routeStageAt(stages, t.toFloorId, t.targetPoint);
    if (!left || !right || left === right) continue;
    const from = left.key,
      to = right.key;
    const a = registration(left.floor, t.sourceEdgeId, t.point);
    const b = a && registration(right.floor, t.sourceEdgeId, t.targetPoint);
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
      matches.add(t.sourceEdgeId);
    }
    arcs.get(from).push([to, dx, dz]);
    arcs.get(to).push([from, -dx, -dz]);
  }
  if (!matches.size) return result;
  const base = [...stages].sort((a, b) => a.floor.level - b.floor.level)[0];
  const pending = [base.key];
  result.set(base.key, [0, 0]);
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
  if (result.size !== stages.length) return new Map();
  for (const id of matches) registered?.add(id);
  return result;
}

export function routeStackOffsets(floors, route) {
  return fit(floors.map(stage), route);
}

// On routes between А and И the same source sheet can occur twice, with a
// *different, disjoint* upper building on each visit. The main hall and
// И must not drag each other away from their respective lower landings.
// Fit entire existing outlines, never subdivide a continuous corridor.
function upperParts(floor, route) {
  if (!knownWingPlan(floor) || ![2, 3].includes(floor.level)) return;
  const segments = route.segments.filter((s) => s.floorId === floor.id);
  if (segments.length < 2) return;
  const scopes = getBuildingFloorComponentScopes(floor, "И");
  if (
    scopes.length !== 1 ||
    scopes[0].owners.length !== 1 ||
    scopes[0].owners[0] !== "И"
  )
    return;
  const separated = scopes[0].footprint;
  const inI = (p) => Array.isArray(p) && containsPoint(separated, p);
  const a = segments.filter((s) => !inI(s.points[0]));
  if (!a.length || a.length === segments.length) return;
  const name =
    floor.level === 2
      ? "А"
      : a[0].nodes?.find((n) => n.building)?.building || "А";
  if (name === "И") return;
  const parts = [name, "И"].map((building) => {
    const f = getBuildingFloorView(floor, building);
    return {
      ...stage(f),
      key: floor.id + "-" + building,
      exclude: (p) =>
        !Array.isArray(p) || !f.footprints.some((r) => containsPoint(r, p)),
    };
  });
  if (
    parts[0].floor.footprints.some((f) => parts[1].floor.footprints.includes(f))
  )
    return;
  // A segment can include an outdoor or unclassified approach. In that
  // case leave the original stage whole, even if its first point matched.
  if (
    !segments.every((s) =>
      parts.some((p) => s.points.every((q) => !p.exclude(q))),
    )
  )
    return;
  return parts;
}
export function routeStackStages(floors, route) {
  const registered = new Set();
  const whole = floors.map(stage);
  const ids = new Set(route?.transitions?.map((t) => t.sourceEdgeId));
  if (ids.has("v-78:edge:20736") && Array.isArray(route.segments)) {
    const parts = floors.flatMap((f) => upperParts(f, route) || [stage(f)]);
    if (parts.length > whole.length) {
      const offsets = fit(parts, route, registered);
      if (registered.size) return { views: parts, offsets, registered };
      registered.clear();
    }
  }
  return { views: whole, offsets: fit(whole, route, registered), registered };
}
