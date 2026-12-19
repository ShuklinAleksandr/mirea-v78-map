import { withRouteCheckpoints } from "../map/route-guidance.js";
import { createRouteTrackingSurfaceGuard } from "./route-tracking-surface.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import { getStairBlockedEdges } from "./stair-partition-routing.js";

const indexes = new WeakMap();
const guards = new WeakMap();

// Only a public-side door from the same source corridor can identify a
// checkpoint. A nearby centre can be behind a wall or on another level.
function corridorDoors(graph) {
  if (indexes.has(graph)) return indexes.get(graph);
  const index = new Map();
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const blocked = new Set([
    ...getSurveyBlockedEdges(graph),
    ...getStairBlockedEdges(graph),
  ]);
  for (const edge of graph.edges) {
    if (
      edge.kind !== "door" ||
      !edge.eligible ||
      !edge.bidirectional ||
      blocked.has(edge.id)
    )
      continue;
    const a = nodes.get(edge.from),
      b = nodes.get(edge.to);
    if (a?.kind !== "door" || b?.kind !== "door" || a.floorId !== b.floorId)
      continue;
    const [inside, outside] = graph.rooms[a.areaId] ? [a, b] : [b, a];
    const room = graph.rooms[inside.areaId];
    if (
      room?.kind !== "room" ||
      room.floorId !== outside.floorId ||
      !room.connected ||
      !outside.areaId ||
      graph.rooms[outside.areaId] ||
      !/^[А-ЯЁA-Z0-9][А-ЯЁA-Z0-9. /-]{0,20}$/iu.test(room.label) ||
      !/\d/u.test(room.label)
    )
      continue;
    if (!index.has(outside.floorId)) index.set(outside.floorId, []);
    index.get(outside.floorId).push({
      position: outside.position,
      areaId: outside.areaId,
      roomId: inside.areaId,
      label: room.label,
    });
  }
  indexes.set(graph, index);
  return index;
}

function adjacentDoor(graph, floor, route, step) {
  const candidates = corridorDoors(graph).get(floor.id);
  if (!candidates) return null;
  let best = null,
    nearest = 4.75;
  let guard = guards.get(floor);
  if (!guard) {
    guard = createRouteTrackingSurfaceGuard(floor, { requireSourceArea: true });
    guards.set(floor, guard);
  }
  for (const door of candidates) {
    if (
      door.roomId === route.start?.roomId ||
      door.roomId === route.end?.roomId
    )
      continue;
    const d = Math.hypot(
      step.position[0] - door.position[0],
      step.position[1] - door.position[1],
    );
    if (d >= nearest || !guard(step.position, door.position, door.areaId))
      continue;
    nearest = d;
    best = door;
  }
  return best;
}

// Run in the routing worker. The path, distances, prompts at turns and
// manual hand-offs stay unchanged, even for an incomplete itinerary.
export function withCheckpointCues(result, graph, floors) {
  if (!result?.ok) return result;
  const route = withRouteCheckpoints(result);
  if (!route.hasCheckpoints) return result;
  const steps = route.steps.map((step, i, steps) => {
    if (step.kind !== "checkpoint" || graph.units !== "meters") return step;
    const previous = steps[i - 1]?.checkpoint;
    const gap =
      previous?.sectionIndex === step.checkpoint.sectionIndex
        ? Math.round(step.checkpoint.distance - previous.distance)
        : null;
    const floor = floors.find((f) => f.id === step.floorId);
    const door = floor && adjacentDoor(graph, floor, route, step);
    const walk =
      gap > 0 ? `Пройдите ещё около ${gap} м` : "Продолжайте по линии маршрута";
    return door
      ? {
          ...step,
          text: `${walk}. Ориентир — дверь ${door.label}`,
          landmarkRoomId: door.roomId,
        }
      : { ...step, text: walk };
  });
  const prepared = { ...route, steps };
  if (result.routeOptions)
    prepared.routeOptions = result.routeOptions.map((option) => ({
      ...option,
      route: withCheckpointCues(option.route, graph, floors),
    }));
  return prepared;
}
