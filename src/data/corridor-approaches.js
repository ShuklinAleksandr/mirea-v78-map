// Landmarks on reviewed stretches of a corridor. Coordinates of the shared
// wall are for deriving the side of arrival only. There is NO edge to that
// wall or to the target room. See scripts/vr-audit/corridor_stops.py.
import controls from "./corridor-controls.json" with { type: "json" };
import { tHall } from "./t-corridor.js";
import { adjacentDirections } from "./corridor-side.js";
import { nearPortal } from "./standard-stairs.js";
import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";

const records = new Map(),
  endpoints = new Map();
for (const [campusId, plan] of Object.entries(controls)) {
  for (const section of plan.sections) {
    const [[, a], [, b]] = section.ends;
    for (const [
      roomId,
      anchor,
      label,
      building,
      physicalLevel,
      fraction,
      wall,
    ] of section.targets) {
      const id = "corridor:" + roomId;
      const position = a.map((v, i) => v + fraction * (b[i] - v));
      const corridor = {
        id,
        kind: "plan-landmark-point",
        label: "Коридор у " + label,
        campusId,
        floorId: section.floor,
        building,
        physicalLevel,
        nodeId: id + ":stop",
        position,
        endpointKind: "corridor",
        originAreaId: section.area,
      };
      const target = {
        roomId,
        anchor,
        label,
        section,
        corridor,
        wall,
        fraction,
      };
      records.set(roomId, target);
      endpoints.set(id, target);
    }
  }
}

// Only parts made below are exact subsegments of a validated, two-way
// corridor. Other temporary edges (manual points, pins, transitions) must
// continue to interrupt any line-of-sight simplification.
const corridorParts = new WeakSet();
export const isCorridorPart = (edge) => corridorParts.has(edge);

const cache = new WeakMap();
function validated(g) {
  const plan = controls[g.campusId];
  if (
    !plan ||
    g.units !== "meters" ||
    plan.graph !== g.source?.sha256 ||
    !g.rooms ||
    !g.nodes ||
    !g.edges
  )
    return;
  if (cache.has(g)) return cache.get(g);
  const nodes = new Map(g.nodes.map((n) => [n.id, n]));
  const edges = new Map(g.edges.map((e) => [e.id, e]));
  const allowed = new Map();
  for (const section of plan.sections) {
    const e = edges.get(section.edge);
    if (
      plan.geometry[section.floor] !==
        g.source?.geometrySha256?.[section.floor] ||
      !e?.eligible ||
      e.kind !== "corridor" ||
      !e.bidirectional ||
      e.ephemeral ||
      e.from !== section.ends[0][0] ||
      e.to !== section.ends[1][0] ||
      !Number.isFinite(e.cost) ||
      e.cost < 0 ||
      !Number.isFinite(e.distanceMeters) ||
      e.distanceMeters <= 0 ||
      (section.area === tHall
        ? !g.tHall || g.rooms[tHall]?.kind !== "corridor"
        : g.rooms[section.area])
    )
      continue;
    const valid = section.ends.every(([id, p]) => {
      const n = nodes.get(id);
      return (
        n?.floorId === section.floor &&
        n.areaId === section.area &&
        n.kind === "waypoint" &&
        !n.roomId &&
        nearPortal(n.position, p)
      );
    });
    if (!valid) continue;
    for (const [id] of section.targets) {
      const { anchor, label, corridor } = records.get(id),
        room = g.rooms[id];
      if (
        room?.kind !== "room" ||
        room.label !== label ||
        room.floorId !== section.floor ||
        room.nodeId !== anchor ||
        room.building !== corridor.building ||
        room.physicalLevel !== corridor.physicalLevel ||
        nodes.get(anchor)?.areaId !== id ||
        nodes.has(corridor.nodeId)
      )
        continue;
      allowed.set(id, e);
    }
  }
  const state = { nodes, allowed };
  cache.set(g, state);
  return state;
}

export function corridorApproach(graph, id, previous = null) {
  const record = records.get(id);
  if (!record || !validated(graph)?.allowed.has(id)) return null;
  const { corridor, wall, section } = record;
  const [x, z] = corridor.position;
  return {
    via: corridor.id,
    scope: "same-floor",
    edge: section.edge,
    building: corridor.building ?? previous?.building,
    physicalLevel: corridor.physicalLevel ?? previous?.physicalLevel,
    meters: Math.round(Math.hypot(wall[0] - x, wall[1] - z) * 10) / 10,
    corridor,
    previous,
  };
}

export function sectionEndpoint(graph, value) {
  const target = endpoints.get(value?.id);
  if (
    !target ||
    value.kind !== "plan-landmark-point" ||
    value.campusId !== graph.campusId ||
    value.floorId !== target.corridor.floorId ||
    value.nodeId !== target.corridor.nodeId ||
    !nearPortal(value.position, target.corridor.position) ||
    !graph.corridorEndpoints?.has(value.id)
  )
    return [];
  return [target.corridor];
}

// Add a single chain per parent edge. Two stops on the same segment
// share the piece between them, without doubling back to either end.
// Retain the source edge. Runtime closures also match originalSourceEdgeId.
export function withCorridorEndpoints(graph, from, to) {
  if (
    ![from, to].some(
      (v) => v?.kind === "plan-landmark-point" && endpoints.has(v.id),
    )
  )
    return graph;
  const state = validated(graph);
  if (!state) return graph;
  if (state.view) return state.view;
  const blocked = new Set([
    ...getStairBlockedEdges(graph),
    ...getSurveyBlockedEdges(graph),
  ]);
  const nodes = [],
    edges = [],
    corridorEndpoints = new Set(),
    subdividedCorridors = new Set();
  for (const section of controls[graph.campusId].sections) {
    if (blocked.has(section.edge)) continue;
    const stops = section.targets
      .map(([id]) => records.get(id))
      .filter((t) => state.allowed.has(t.roomId))
      .sort((a, b) => a.fraction - b.fraction);
    if (!stops.length) continue;
    const e = state.allowed.get(stops[0].roomId);
    const first = state.nodes.get(e.from);
    // A recessed door can obscure the final stop. Preserve the point
    // directly in front of it on the existing axis, in both directions.
    // No edge connects it to the door. The surface guard will decide
    // whether that turn is usable for the selected walking line.
    if (section.alignment) {
      const [id, point, fraction] = section.alignment;
      const door = state.nodes.get(id),
        end = state.nodes.get(e.to);
      const nodeId = e.id + ":alignment";
      if (
        door?.floorId === section.floor &&
        door.areaId === section.area &&
        door.kind === "door" &&
        nearPortal(door.position, point) &&
        fraction > 0 &&
        fraction < 1 &&
        !state.nodes.has(nodeId) &&
        stops.every((s) => Math.abs(s.fraction - fraction) > 1e-6)
      ) {
        const position = first.position.map(
          (v, i) => v + fraction * (end.position[i] - v),
        );
        stops.push({ fraction, corridor: { nodeId, position } });
        stops.sort((a, b) => a.fraction - b.fraction);
        subdividedCorridors.add(e.id);
      }
    }
    let prev = first,
      at = 0;
    function advance(n, t) {
      const part = {
        ...e,
        id: e.id + ":part:" + n.id,
        from: prev.id,
        to: n.id,
        cost: e.cost * (t - at),
        distanceMeters: e.distanceMeters * (t - at),
        originalSourceEdgeId: e.id,
        source: "source-edge-partial",
        ephemeral: true,
      };
      corridorParts.add(part);
      edges.push(part);
      prev = n;
      at = t;
    }
    for (const { corridor, fraction } of stops) {
      const n = {
        ...first,
        id: corridor.nodeId,
        position: corridor.position,
        sourceEdgeId: e.id,
        sourceFraction: fraction,
      };
      nodes.push(n);
      if (corridor.id) corridorEndpoints.add(corridor.id);
      advance(n, fraction);
    }
    advance(state.nodes.get(e.to), 1);
  }
  state.view = {
    ...graph,
    corridorEndpoints,
    subdividedCorridors,
    nodes: [...graph.nodes, ...nodes],
    edges: [...graph.edges, ...edges],
  };
  return state.view;
}

export function corridorText(route, id, atStart) {
  const { label, corridor, section, wall } = records.get(id);
  const [x, z] = corridor.position;
  const directions = adjacentDirections(route, label, atStart, section.area, [
    wall[0] - x,
    wall[1] - z,
  ]);
  return {
    directions,
    message:
      (atStart
        ? `Начните в коридоре у ${label}. `
        : "Маршрут заканчивается в коридоре. ") + directions,
  };
}
