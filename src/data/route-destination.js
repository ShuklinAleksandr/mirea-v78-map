import { wingOnPlan } from "./wing-passages.js";
import { attachCurrentRouteEndpoint } from "./current-route-origin.js";
import { isRouteTrackingConnectorClear } from "./route-tracking-surface.js";
import { withLibraryPassageGraph } from "./library-passage.js";
import { withSportsComplexGraph } from "./sports-complex.js";
import { sportsPinFloor } from "./sports-passage.js";
import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import { adjacentDoor } from "./checkpoint-cues.js";
import { presentPlaceIdentity } from "./place-location.js";
import {
  isV78Lecture,
  physicalLabel,
  planLabel,
  buildingLabel,
} from "./wayfinding-labels.js";

const publicAreas = new WeakMap();
// Unlabelled polygons also include closets. A through passage must link at
// least two different spaces, or connect a public staircase to a doorway.
function throughAreas(graph) {
  if (publicAreas.has(graph)) return publicAreas.get(graph);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const blocked = new Set([
    ...getStairBlockedEdges(graph),
    ...getSurveyBlockedEdges(graph),
  ]);
  const links = new Map();
  for (const e of graph.edges) {
    if (
      !e.eligible ||
      blocked.has(e.id) ||
      !["door", "stairs", "corridor"].includes(e.kind)
    )
      continue;
    const a = nodes.get(e.from)?.areaId,
      b = nodes.get(e.to)?.areaId;
    if (!a || !b || a === b) continue;
    if (!links.has(a)) links.set(a, new Set());
    if (!links.has(b)) links.set(b, new Set());
    links.get(a).add(b);
    links.get(b).add(a);
  }
  const result = new Set(
    [...links.keys()].filter((a) => links.get(a).size >= 2),
  );
  publicAreas.set(graph, result);
  return result;
}

const unavailable = { ok: false, message: "Сдвиньте метку в коридор или холл" };

// Runs in the existing route worker on a settled position. No location
// observation is recorded, requested, or looked up by this operation.
export function previewDestination(source, floor, pick, walkingFloors = []) {
  if (
    !floor ||
    !pick ||
    source?.campusId !== floor.campusId ||
    pick.floorId !== floor.id ||
    pick.campusId !== floor.campusId ||
    !Array.isArray(pick.point) ||
    pick.point.length !== 2 ||
    !pick.point.every(Number.isFinite) ||
    pick.roomId ||
    !["unclassified", "corridor", "circulation", "hall"].includes(pick.kind)
  )
    return unavailable;
  const graph = withSportsComplexGraph(withLibraryPassageGraph(source));
  // The worker receives archived plans. Both the attachment and the final
  // surface check need the same validated pair of gallery decks.
  floor = sportsPinFloor(floor, walkingFloors);
  const { campusId, floorId } = pick;
  const location = {
    campusId,
    floorId,
    source: "manual",
    floorEvidence: "manual",
    point: pick.point,
  };
  const endpoint = {
    campusId,
    floorId,
    kind: "user-location",
    mapPin: true,
    location,
    label: "Точка на карте",
  };
  const attach = () =>
    attachCurrentRouteEndpoint(graph, endpoint, floor, "to", [], walkingFloors);
  const exact = attach();
  if (!exact.ok) return unavailable;
  endpoint.areaId = exact.areaId;
  const area = floor.polygons.find((p) => p.id === exact.areaId);
  const gallery = floor.sportsPassage?.id === exact.areaId;
  const identity = area && presentPlaceIdentity(area, floor);
  const hall = identity?.kind === "hall";
  if (
    area?.kind === "unclassified" &&
    !hall &&
    !throughAreas(graph).has(exact.areaId)
  )
    return unavailable;
  const metric = graph.units === "meters";
  let adjusted = false;
  if (metric) {
    // Both ends must be walkable, including wall thickness and stair voids.
    // Never use a nearby point to rescue an invalid room or a different floor.
    if (!isRouteTrackingConnectorClear(floor, pick.point, exact.projection))
      return unavailable;
    if (exact.gap > 0.3 && exact.gap <= 1.5) {
      location.point = exact.projection;
      if (attach().ok) adjusted = true;
      else location.point = pick.point;
    }
  }
  const door =
    metric &&
    !hall &&
    adjacentDoor(graph, floor, {}, { position: location.point }, 9);
  const room = door && door.areaId === exact.areaId && graph.rooms[door.roomId];
  const stairs =
    !room &&
    !hall &&
    metric &&
    graph.nodes.find(
      (n) =>
        n.floorId === floorId &&
        n.areaId === exact.areaId &&
        n.kind === "stairs" &&
        Math.hypot(
          n.position[0] - location.point[0],
          n.position[1] - location.point[1],
        ) < 5,
    );
  const record = exact.graph.rooms[exact.endpoint.id];
  // A doorway supplies an orientation cue, never a different walking surface.
  const building =
    record.building || room?.building || stairs?.building || null;
  const level =
    record.physicalLevel ??
    floor.buildingLevels?.[building] ??
    identity?.placeEvidence?.physicalLevel;
  const passage = wingOnPlan(area);
  endpoint.building = passage ? null : building;
  endpoint.physicalLevel = passage ? null : level;
  const where = passage
    ? "А, 2 этаж ↔ " + passage.wing + ", 3 этаж"
    : [
        building && buildingLabel(building, "inline"),
        Number.isFinite(level)
          ? physicalLabel(level)
          : gallery
            ? "со стороны спорткомплекса"
            : planLabel(floor, true),
      ]
        .filter(Boolean)
        .join(", ");
  endpoint.caption =
    "Точка на карте · " +
    (!passage && building && building !== "Основной"
      ? where.replace(/^корпус /u, "")
      : where);
  endpoint.label = passage
    ? "Переход А–" + passage.wing
    : gallery
      ? "Крытый переход"
      : hall
        ? identity.label
        : room
          ? "У " +
            (isV78Lecture({ ...room, roomId: door.roomId })
              ? "лектория "
              : "") +
            room.label
          : stairs
            ? "У лестницы"
            : "Точка в коридоре";
  return {
    ok: true,
    endpoint,
    adjusted,
    detail:
      (adjusted
        ? "Метка на проходе"
        : passage
          ? "Переход"
          : hall
            ? "Холл"
            : "Коридор") +
      " · " +
      where,
  };
}
