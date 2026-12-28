import { pirogovskayaCheckpoint } from "./pirogovskaya-signposts.js";
import { galleryCheckpoint } from "./pirogovskaya-directions.js";
import { withRouteCheckpoints } from "../map/route-guidance.js";
import { createRouteTrackingSurfaceGuard } from "./route-tracking-surface.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { knownWingPlan, knownWingGeometry } from "./standard-stairs.js";
import { isV78Lecture } from "./wayfinding-labels.js";

const indexes = new WeakMap();
const guards = new WeakMap();
const gallerySigns = new WeakMap();
const central = "v-78-floor2-area-24";
const gallery = new Set([
  central,
  "v-78-floor2-area-29",
  "v-78-floor2-area-56",
]);
// Doorways on the public side, retained as landmarks even when the
// rendering shows an open counter area rather than the old partition.
const openings = new Map([
  ["v-78--floor-2--9z2", "буфет у лестницы со стороны Г"],
  ["v-78--floor-2--a05", "буфет у лестницы со стороны В"],
  ["v-78-floor2-area-6", "проход в главный холл"],
]);

// Only a public-side door from the same source corridor can identify a
// checkpoint. A nearby centre can be behind a wall or on another level.
function corridorDoors(graph) {
  if (indexes.has(graph)) return indexes.get(graph);
  const index = new Map(),
    signs = [];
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
    if (a.areaId === central || b.areaId === central) {
      const [hall, other] = a.areaId === central ? [a, b] : [b, a];
      const label = openings.get(other.areaId);
      if (label)
        signs.push({
          position: hall.position,
          areaId: central,
          id: other.areaId,
          label,
        });
    }
    const [inside, outside] =
      graph.rooms[a.areaId] && !graph.rooms[a.areaId].corridorAnchor
        ? [a, b]
        : [b, a];
    const room = graph.rooms[inside.areaId];
    if (
      room?.kind !== "room" ||
      // Archival names 155, 157, 158 and 160 on the third floor of
      // Stromynka conflict with two public schemes. Keep the saved
      // records, but do not ask a visitor to rely on these door signs.
      /^s-20--floor-2--2s[789a]$/u.test(inside.areaId) ||
      room.floorId !== outside.floorId ||
      !room.connected ||
      !outside.areaId ||
      (graph.rooms[outside.areaId] &&
        !graph.rooms[outside.areaId].corridorAnchor) ||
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
  if (signs.length) gallerySigns.set(graph, signs);
  indexes.set(graph, index);
  return index;
}

export function adjacentDoor(graph, floor, route, step, maxDistance = 4.75) {
  const candidates = corridorDoors(graph).get(floor.id);
  if (!candidates) return null;
  let best = null,
    nearest = maxDistance;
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

// The wide A gallery is up to several metres across. Directions from
// farther away are orientation cues only. Do not instruct the user to
// walk to them, or combine them into a destination for a straight leg.
function galleryMark(graph, floor, route, step) {
  if (
    floor?.id !== "v-78-floor2" ||
    !knownWingPlan(floor) ||
    !knownWingGeometry(graph, 2) ||
    !route.steps.some((s) => s.wingPassage)
  )
    return;
  const guard = guards.get(floor);
  if (!guard) return;
  const door = adjacentDoor(graph, floor, route, step, 8.35);
  let nearest = 8.35,
    best;
  if (door && gallery.has(door.areaId)) {
    nearest = Math.hypot(
      step.position[0] - door.position[0],
      step.position[1] - door.position[1],
    );
    const room = graph.rooms[door.roomId];
    best = {
      id: door.roomId,
      label:
        (isV78Lecture({ ...room, roomId: door.roomId })
          ? "лекторий "
          : "дверь ") + door.label,
    };
  }
  for (const sign of gallerySigns.get(graph) || []) {
    if ([route.start?.roomId, route.end?.roomId].includes(sign.id)) continue;
    const d = Math.hypot(
      step.position[0] - sign.position[0],
      step.position[1] - sign.position[1],
    );
    if (d >= nearest || !guard(step.position, sign.position, sign.areaId))
      continue;
    nearest = d;
    best = sign;
  }
  return best;
}

// Group only targets on one uninterrupted, measured public edge. A turn
// often sits on the near side of a 50 cm doorway at the start of the edge.
// Never infer a straight path by joining the ends of a simplified polyline.
function groupWalks(route, graph, steps) {
  const edges = new Map();
  for (const edge of route.edges || []) {
    if (!edge.eligible || !["corridor", "door"].includes(edge.kind)) continue;
    edges.set(edge.from + "|" + edge.to, edge);
    if (edge.bidirectional) edges.set(edge.to + "|" + edge.from, edge);
  }
  const spans = route.segments.map(({ points, nodes }) => {
    if (!nodes?.length || nodes.length !== points.length) return [];
    const straight = [];
    let distance = 0;
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1],
        b = nodes[i],
        start = distance;
      distance += Math.hypot(
        points[i][0] - points[i - 1][0],
        points[i][1] - points[i - 1][1],
      );
      if (
        distance - start < 30 ||
        !a.areaId ||
        a.areaId !== b.areaId ||
        a.building !== b.building ||
        graph.rooms[a.areaId] ||
        edges.get(a.id + "|" + b.id)?.kind !== "corridor"
      )
        continue;
      // The A gallery turns slightly deeper into the hall to clear the
      // benches. Count that inset only on the actual door crossing that
      // leads into this edge, never across a junction or a corridor leg.
      const inset =
        a.hallInset && edges.get(nodes[i - 2]?.id + "|" + a.id)?.kind === "door"
          ? a.hallInset
          : 0;
      straight.push({ start: start - inset, end: distance });
    }
    return straight;
  });
  for (let first = 1; first < steps.length; first++) {
    if (steps[first].kind !== "checkpoint") continue;
    const { sectionIndex, distance: start } = steps[first - 1].checkpoint;
    const edge = spans[sectionIndex]?.find(
      (e) => start >= e.start - 0.6 && start < e.end,
    );
    if (!edge) continue;
    let last = first - 1;
    const signs = [];
    for (let i = first; i < steps.length; i++) {
      const s = steps[i];
      if (
        s.kind !== "checkpoint" ||
        s.checkpoint.sectionIndex !== sectionIndex ||
        s.checkpoint.distance > edge.end ||
        s.checkpoint.distance - start > 96
      )
        break;
      if (s.landmarkRoomId) {
        const room = graph.rooms[s.landmarkRoomId];
        const name =
          (isV78Lecture({ ...room, roomId: s.landmarkRoomId })
            ? "лектория "
            : "") + room.label;
        if (!signs.some((sign) => sign.name === name))
          signs.push({ index: i, name });
      }
      last = i;
    }
    if (last <= first) continue;
    const end = steps[last].checkpoint.distance;
    const dest = signs.at(-1)?.index === last ? signs.pop().name : "";
    const via = signs[0]?.name;
    const group = {
      first,
      last,
      end,
      meters: Math.round((end - start) / 10) * 10,
      detail: dest
        ? "До " + dest + (via ? ", мимо " + via : "")
        : via
          ? "Мимо " + via
          : "",
    };
    for (let i = first; i <= last; i++) steps[i].walkGroup = group;
    first = last;
  }
}

// Run in the routing worker. The path, distances, prompts at turns and
// manual hand-offs stay unchanged, even for an incomplete itinerary.
export function withCheckpointCues(result, graph, floors) {
  if (!result?.ok) return result;
  const route = withRouteCheckpoints(result);
  if (!route.hasCheckpoints) return result;
  const steps = route.steps.map((step, i, steps) => {
    if (step.kind !== "checkpoint") return step;
    if (graph.campusId === "mp-1" && graph.units === "map-units") {
      const museum = galleryCheckpoint(step);
      return museum !== step
        ? museum
        : pirogovskayaCheckpoint(step, route, graph);
    }
    if (graph.units !== "meters") return step;
    const previous = steps[i - 1]?.checkpoint;
    const gap =
      previous?.sectionIndex === step.checkpoint.sectionIndex
        ? Math.round(step.checkpoint.distance - previous.distance)
        : null;
    const floor = floors.find((f) => f.id === step.floorId);
    const door = floor && adjacentDoor(graph, floor, route, step);
    const walk =
      gap > 0 ? `Пройдите ещё около ${gap} м` : "Продолжайте по линии маршрута";
    const mark = !door && galleryMark(graph, floor, route, step);
    if (mark)
      return {
        ...step,
        text: walk + ". Ориентир — " + mark.label,
        galleryLandmarkId: mark.id,
      };
    return door
      ? {
          ...step,
          text: `${walk}. Ориентир — дверь ${door.label}`,
          landmarkRoomId: door.roomId,
        }
      : { ...step, text: walk };
  });
  if (graph.units === "meters" && steps.some((s) => s.kind === "checkpoint"))
    groupWalks(route, graph, steps);
  const prepared = { ...route, steps };
  if (result.routeOptions)
    prepared.routeOptions = result.routeOptions.map((option) => ({
      ...option,
      route: withCheckpointCues(option.route, graph, floors),
    }));
  return prepared;
}
