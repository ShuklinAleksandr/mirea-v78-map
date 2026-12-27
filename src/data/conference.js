import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
} from "./standard-stairs.js";

export const auditorium = "v-78--floor-1--6kc";
export const platform = "v-78-floor1-area-534";
const sheet = "v-78-floor1";
const cache = new WeakMap();

// The drawing traced both sides of the curved apron separately. The two
// outlines overlap by 0.309 m². mirea-319 looks over the edge, 320 faces
// its wood fascia. Keep a single non-traversable break at the change of
// level. No access to the stage, the wings or the foyer is implied.
export function withConferenceFloor(floor) {
  if (floor?.id !== sheet || floor.conference || !knownWingPlan(floor))
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  const room = floor.polygons?.find((p) => p.id === auditorium);
  const stage = floor.polygons?.find((p) => p.id === platform);
  if (
    planOutlineKey(room) !== "5b13909f" ||
    planOutlineKey(stage) !== "0bae811b" ||
    !floor.walls
  )
    return floor;
  const section = (start, count, code) => {
    const at = floor.walls.findIndex((w) => nearPortal(w.a, start));
    if (at < 0) return null;
    const rows = floor.walls.slice(at, at + count);
    return rows.every((w) => w.source === "source-svg-boundary") &&
      planOutlineKey({ points: rows.map((w) => [w.a, w.b]) }) === code
      ? rows
      : null;
  };
  const first = section(stage.points[17], 108, "cb792f4f"),
    second = section(room.points[59], 107, "f596a0ad");
  if (!first || !second) return floor;
  const edge = room.points.slice(60, 161);
  const raised = {
    ...stage,
    points: [
      ...stage.points.slice(0, 18),
      ...edge.slice().reverse(),
      ...stage.points.slice(119),
    ],
  };
  const erase = new Set([...first, ...second]);
  const walls = floor.walls.filter((w) => !erase.has(w));
  walls.push(
    { ...first[0], b: edge.at(-1) },
    { ...first.at(-1), a: edge[0] },
    { ...second[0], b: edge[0] },
  );
  for (let i = 1; i < edge.length; i++)
    walls.push({
      a: edge[i - 1],
      b: edge[i],
      source: "conference-apron",
      confidence: "tour-and-plan",
    });
  const result = {
    ...floor,
    conference: true,
    polygons: floor.polygons.map((p) => (p === stage ? raised : p)),
    walls,
  };
  cache.set(floor, result);
  return result;
}

export const conferenceNote =
  "Круглый зал под куполом. Между тремя секциями синих кресел поднимаются два прохода со ступенями. Проход из холла в зал не подтверждён.";
export function isConference(room) {
  return (
    (room?.id === auditorium || room?.roomId === auditorium) &&
    room.kind === "room" &&
    room.label === 'Конференц-зал "Черепаха"' &&
    (!room.floorId || room.floorId === sheet) &&
    (!room.campusId || room.campusId === "v-78") &&
    (!room.center || nearPortal(room.center, [94.629, 56.7514]))
  );
}

// A partial itinerary can end at the foot of the stairs on the same
// sheet as door 435. The alleged A-128 approach crosses two branches of
// the lobby. Neither that door nor the landing is a door to the venue.
export function conferenceLanding(graph, room) {
  if (
    !isConference({ ...room, id: auditorium }) ||
    room.nodeId !== "v-78:floor-1:6ln:anchor" ||
    !knownWingGeometry(graph, 1) ||
    !knownWingGeometry(graph, 2)
  )
    return null;
  const edge = "v-78:edge:20735";
  const ref = graph.edges.find((e) => e.id === edge);
  const n = graph.nodes.find((n) => n.id === "v-78:floor-1:6k0:portal:6or");
  if (
    !ref?.eligible ||
    !ref.bidirectional ||
    ref.from !== n?.id ||
    n?.kind !== "stairs" ||
    n.areaId !== "v-78-floor1-area-480" ||
    n.floorId !== sheet ||
    !nearPortal(n.sourcePosition || n.position, [58.988, 24.2044])
  )
    return null;
  const via = edge + "@stairs:" + (n.sourcePosition || n.position).join(",");
  return {
    via,
    edge,
    scope: "plan-landmark",
    landing: {
      id: via,
      kind: "stairs",
      floorId: sheet,
      campusId: "v-78",
      label: "Нижняя площадка лестницы у столиков",
      position: n.sourcePosition || n.position,
      sourceIds: [edge],
      nodeId: n.id,
    },
  };
}
