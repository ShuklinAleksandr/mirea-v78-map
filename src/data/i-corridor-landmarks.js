// These are places to stop in an existing corridor. None is a doorway.
// The first three sections share a wall with the corridor on sheet 1.
// The far ends are separated from the rooms by other spaces. Name the
// last known junction there, never an entrance to the requested outline.
import { nearPortal } from "./standard-stairs.js";
import { LIBRARY_I_PASSAGE } from "./library-passage.js";
import { floorId, areaId } from "./v78-first-floor.js";

const prefix = "v-78:floor-1:";
const stops = new Map(),
  targets = new Map();
function stop(key, area, waypoint, position, label, rooms) {
  const id = "v-78-i-corridor-" + key;
  const point = {
    id,
    label,
    kind: "plan-landmark-point",
    endpointKind: "corridor",
    campusId: "v-78",
    floorId,
    building: "И",
    physicalLevel: 1,
    nodeId: prefix + waypoint,
    position,
  };
  const entry = { point, area: areaId(area), original: area === 440 };
  stops.set(id, entry);
  for (const [suffix, anchor, number, meters] of rooms)
    targets.set(areaId(suffix), {
      entry,
      anchor: prefix + anchor + ":anchor",
      label: "И-" + number,
      meters,
    });
}

// Distances are to the nearest point of each individual outline.
// Repeated numbers refer to distinct polygons, never interchangeable IDs.
stop("100", 440, "6ix:n3", [27.234, 19.45943], "Коридор у И-100", [
  ["6hn", "6iy", 100, 2.3],
]);
stop("101", 440, "6ix:n33", [17.394, 22.57943], "Коридор у И-101", [
  ["6hy", "6j9", 101, 2.3],
]);
stop("102", 440, "6ix:n53", [7.314, 25.69943], "Коридор у И-102", [
  ["6hl", "6iw", 102, 2.3],
]);
stop(
  "west",
  446,
  "access:west-end",
  [-83.57, 71.94],
  "Конец коридора у И-116",
  [
    ["6ie", "6jp", 118, 9.3],
    ["6hq", "6j1", 118, 6.2],
    ["6hg", "6ir", 119, 12.7],
    ["6h1", "6ic", 119, 6.1],
    ["6hs", "6j3", 119, 12.7],
    ["6i6", "6jh", 119, 6.3],
  ],
);
stop(
  "east",
  418,
  "access:east-end",
  [-76.25, 67.73],
  "Конец коридора у И-122",
  [
    ["6gr", "6i2", 126, 3.5],
    ["6gt", "6i4", 126, 6.9],
  ],
);

const checked = new WeakMap();
function location(graph, entry) {
  if (
    !entry ||
    graph.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.source?.sha256 !== LIBRARY_I_PASSAGE.sourceGraphSha256 ||
    graph.source?.geometrySha256?.[floorId] !==
      LIBRARY_I_PASSAGE.sourceGeometrySha256 ||
    (!entry.original && !graph.firstFloorPassages)
  )
    return null;
  let points = checked.get(graph);
  if (!points) {
    points = new Map();
    for (const { point, area } of stops.values()) {
      const ns = graph.nodes?.filter((n) => n.id === point.nodeId);
      const n = ns?.[0];
      if (
        ns?.length === 1 &&
        n.floorId === floorId &&
        n.areaId === area &&
        n.kind === "waypoint" &&
        !n.roomId &&
        nearPortal(n.position, point.position)
      )
        points.set(point.id, n);
    }
    checked.set(graph, points);
  }
  return points.get(entry.point.id);
}

export function iCorridorApproach(graph, id) {
  const target = targets.get(id),
    room = graph.rooms?.[id];
  if (
    !target ||
    !room ||
    room.floorId !== floorId ||
    room.kind !== "room" ||
    room.nodeId !== target.anchor ||
    room.label !== target.label ||
    room.building !== "И" ||
    room.physicalLevel !== 1 ||
    !location(graph, target.entry)
  )
    return null;
  const corridor = target.entry.point;
  return {
    via: corridor.id,
    scope: "same-floor",
    building: "И",
    physicalLevel: 1,
    meters: target.meters,
    corridor,
    adjacent: target.entry.original,
  };
}

// Never accept a free-form point or a substituted graph node. This
// validation also applies when a cached landmark comes back from a worker.
export function iCorridorEndpoint(graph, value) {
  const entry = stops.get(value?.id);
  if (
    !entry ||
    value?.kind !== "plan-landmark-point" ||
    value.nodeId !== entry.point.nodeId ||
    value.floorId !== floorId ||
    value.campusId !== graph.campusId ||
    !nearPortal(value.position, entry.point.position) ||
    !location(graph, entry)
  )
    return [];
  return [entry.point];
}

// All three rooms are on the same side of this straight passage. Compute
// left/right using the direction of arrival (opposite for the two entries).
// Skip short snaps and transverse approaches with no reliable heading.
function wallSide(route) {
  const segment = route.segments.at(-1),
    [x, z] = route.end.point;
  for (let i = segment.points.length - 2; i >= 0; i--) {
    if (segment.nodes[i].areaId !== areaId(440)) break;
    const dx = x - segment.points[i][0],
      dz = z - segment.points[i][1];
    const d = Math.hypot(dx, dz);
    if (d < 1) continue;
    // Unit normal of the long wall into the rooms (source sheet 1).
    const turn = (dx * 0.955 - dz * 0.298) / d;
    if (Math.abs(turn) > 0.88) return turn > 0 ? "справа" : "слева";
    break;
  }
}

export function iCorridorText(landmark, label, atStart, route) {
  const name = landmark.corridor.label.replace(/^К/u, "к");
  const distance = Math.round(landmark.meters);
  const side = landmark.adjacent && !atStart && wallSide(route);
  const gap = landmark.adjacent
    ? `По плану ${label} ${side ? side + " по ходу движения" : "рядом с коридором"}. Точное место двери неизвестно.`
    : `До контура ${label} по прямой около ${distance} м. Проход от коридора не подтверждён.`;
  const message = atStart
    ? `Старт маршрута — ${name}. Как выйти сюда из ${label}, уточните на месте.`
    : `Здесь ${name}. ${gap}`;
  return { message, directions: gap };
}

// With the same waypoint at both ends there is no measured part.
// Show that point once and retain both separate unverified legs.
export function sharedICorridor(graph, marker, options) {
  const entry = stops.get(marker?.via);
  const n = location(graph, entry);
  if (!n || options.accessible || options.withoutStairs) return null;
  const { point } = entry;
  const blocked = new Set(options.blockedEdgeIds);
  if (
    !graph.edges.some(
      (e) =>
        e.eligible &&
        e.bidirectional &&
        e.kind === "corridor" &&
        (e.from === n.id || e.to === n.id) &&
        !blocked.has(e.id),
    )
  )
    return null;
  const end = {
    roomId: point.id,
    label: point.label,
    floorId,
    point: n.position,
    endpointKind: "corridor",
  };
  return {
    ok: true,
    campusId: "v-78",
    start: { ...end },
    end,
    nodes: [n],
    graphNodes: [n],
    edges: [],
    segments: [{ floorId, nodes: [n], points: [n.position] }],
    transitions: [],
    steps: [
      { kind: "start", floorId, position: n.position, text: point.label },
    ],
    distanceMeters: null,
    horizontalDistanceMeters: null,
    durationMinutes: null,
    durationModel:
      "Оба места имеют один ориентир. Путь между самими помещениями не подтверждён.",
    navigationMode: "manual",
    sharedApproach: true,
    estimated: true,
  };
}
