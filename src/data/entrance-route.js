import {
  routeLandmark,
  labelLandmark,
  landmarkEndpoint,
  landingGap,
} from "./route-landmark.js";
import { printerGap } from "./stromynka-printers.js";
import { galleryGap } from "./k-gallery.js";
import { withTCorridorAccess } from "./t-corridor.js";
import { towerGap } from "./itht-towers.js";
import { withCosmosAccess } from "./cosmos.js";
import { withDigitalAccess } from "./g302.js";
import { withG322Access } from "./g322-routing.js";
import { withInnerApproaches } from "./inner-approaches.js";
import { withObservedAccess } from "./observed-doors.js";
import { corridorApproach } from "./corridor-approaches.js";
import { sharedICorridor } from "./i-corridor-landmarks.js";
import { withFirstFloorAccess } from "./v78-first-floor-routing.js";
import { findRoute } from "./routing.js";
import { innerRoomGap, innerRoomLabel } from "./inner-approaches.js";
import { entranceHint } from "./entrance-hints.js";
import { indexedRoomNeighbors } from "./indexed-room-neighbors.js";
import { atNeighborDoor } from "./neighbor-door-route.js";
import { campusDirectory } from "./campus-directory.js";

const roomKey = (room) =>
  typeof room === "string" ? room : room?.roomId || room?.id;

// A zero-length route at an already selected parent room needs no fabricated
// doorway or connector. Its only instruction is the uncharted indoor stage.
function atParentRoom(graph, parentId, threshold) {
  const room = graph.rooms[parentId];
  const node = threshold || graph.nodes.find((item) => item.id === room.nodeId);
  if (!node) return null;
  const endpoint = {
    roomId: parentId,
    label: room.label,
    floorId: node.floorId,
    point: node.position,
    endpointKind: "place",
  };
  return {
    ok: true,
    campusId: graph.campusId,
    start: { ...endpoint },
    end: { ...endpoint },
    nodes: [node],
    graphNodes: [node],
    edges: [],
    segments: [
      { floorId: node.floorId, nodes: [node], points: [node.position] },
    ],
    transitions: [],
    steps: [],
    distanceMeters: graph.units === "meters" ? 0 : null,
    horizontalDistanceMeters: graph.units === "meters" ? 0 : null,
    durationMinutes: 0,
    durationModel: "Вы уже в помещении, через которое расположен вход.",
    estimated: true,
    navigationMode: "manual",
  };
}

/** An explicit, labelled route to a confirmed parent entrance. Exact routing
 * remains unchanged: the missing inner door is never invented or marked as
 * reached. Only the user-confirmed G-424 group may use this presentation.
 */
function findParentNavigationRoute(graph, from, to, options, exact) {
  if (
    exact.ok ||
    graph.campusId !== "v-78" ||
    exact.reason !== "target-isolated-source-component"
  )
    return exact;
  const targetId = roomKey(to);
  const hint = entranceHint({ id: targetId });
  const target = graph.rooms[targetId];
  const parent = hint && graph.rooms[hint.viaRoomId];
  if (!parent || !target || parent.floorId !== target.floorId) return exact;
  let route = findRoute(graph, from, hint.viaRoomId, options);
  if (route.code === "same-place" && roomKey(from) === hint.viaRoomId)
    route = atParentRoom(graph, hint.viaRoomId);
  if (!route?.ok) return exact;
  // From a confirmed inner door the walker is already in this suite.
  // Do not lead them back out to the corridor for an uncharted last leg.
  const inside =
    parent.sharedEntranceHall &&
    ((graph.rooms[roomKey(from)]?.entranceVia === hint.viaRoomId &&
      route.nodes[0]?.sourceNodeIds?.length === 2) ||
      (route.start.endpointKind === "user-location" &&
        route.nodes[0]?.areaId === hint.viaRoomId));
  if (inside) {
    route = {
      ...atParentRoom(graph, hint.viaRoomId, route.nodes[0]),
      start: route.start,
    };
  }
  const message = `${inside || roomKey(from) === hint.viaRoomId ? `Вы в ${hint.viaLabel}` : `Войдите в ${hint.viaLabel}`}. Найдите ${target.label} внутри.`;
  return {
    ...route,
    partial: true,
    requestedDestination: {
      roomId: targetId,
      label: target.label,
      floorId: target.floorId,
    },
    lastLeg: {
      kind: "inside-parent",
      viaRoomId: hint.viaRoomId,
      viaLabel: hint.viaLabel,
      label: target.label,
      message,
      geometryAvailable: false,
    },
    steps: [
      ...route.steps.filter((step) => step.kind !== "arrive"),
      {
        kind: "manual-entry",
        text: message,
        floorId: route.end.floorId,
        position: route.end.point,
      },
    ],
    distanceStatus: "parent-entrance-only",
    durationModel: `Оценка только до входа в ${hint.viaLabel}. Путь внутри до ${target.label} не измерен.`,
  };
}

/** A nearby indexed room is a wayfinding endpoint, never a repaired doorway.
 * Prefer the explicitly confirmed parent relationship; otherwise require both
 * plan adjacency and a reachable original door of a room in the same group.
 */
function findDestinationNavigationRoute(graph, from, to, options) {
  const exact = findRoute(graph, from, to, options);
  if (exact.ok || exact.code !== "no-path" || to?.kind === "plan-landmark-door")
    return exact;
  const parentRoute = findParentNavigationRoute(
    graph,
    from,
    to,
    options,
    exact,
  );
  if (parentRoute.ok) return parentRoute;
  if (graph.campusId !== "v-78") return exact;
  const targetId = roomKey(to);
  // A blocked inner door does not authorize entering an adjacent office.
  // Leave the native public landmark as the only fallback for this suite.
  if (
    graph.rooms[targetId]?.g322 ||
    graph.rooms[targetId]?.g302 ||
    graph.rooms[targetId]?.cosmos ||
    entranceHint({ id: targetId }) ||
    graph.innerApproaches?.links[targetId]
  )
    return exact;
  const target = graph.rooms[targetId];
  const floor = options.floors?.find((item) => item.id === target?.floorId);
  for (const candidate of indexedRoomNeighbors(graph, targetId, floor)) {
    let route = findRoute(graph, from, candidate.roomId, options);
    if (route.code === "same-place" && roomKey(from) === candidate.roomId)
      route = atNeighborDoor(graph, candidate.roomId, options) || route;
    const doorway = route.nodes?.at(-1);
    if (
      !route.ok ||
      doorway?.kind !== "door" ||
      doorway.sourceNodeIds?.length !== 2
    )
      continue;
    const message = `Рядом с ${target.label}`;
    return {
      ...route,
      partial: true,
      requestedDestination: {
        roomId: targetId,
        label: target.label,
        floorId: target.floorId,
      },
      lastLeg: {
        kind: "nearby-room",
        viaRoomId: candidate.roomId,
        viaLabel: route.end.label,
        label: target.label,
        message,
        geometryAvailable: false,
        sharedBoundaryMeters: candidate.sharedBoundaryMeters,
      },
      steps: [
        ...route.steps.filter((step) => step.kind !== "arrive"),
        {
          kind: "manual-entry",
          text: message,
          floorId: route.end.floorId,
          position: route.end.point,
        },
      ],
      distanceStatus: "nearby-door-only",
    };
  }
  return exact;
}

/** The same checked neighbouring doorway can start a route from an indexed
 * room whose own exit is missing. Do not draw a connector from that room,
 * rename the real start door, or infer a passage through the shared wall.
 */
function findDoorRoute(graph, from, to, options) {
  const exact = findDestinationNavigationRoute(graph, from, to, options);
  if (
    exact.ok ||
    exact.code !== "no-path" ||
    from?.kind === "plan-landmark-door" ||
    graph.campusId !== "v-78"
  )
    return exact;
  const originId = roomKey(from);
  if (
    graph.rooms[originId]?.g322 ||
    graph.rooms[originId]?.g302 ||
    graph.rooms[originId]?.cosmos ||
    graph.innerApproaches?.links[originId]
  )
    return exact;
  const origin = graph.rooms[originId];
  const floor = options.floors?.find((item) => item.id === origin?.floorId);
  const hint = entranceHint({ id: originId });
  for (const candidate of indexedRoomNeighbors(graph, originId, floor)) {
    // When the user has confirmed a common entrance, a newly drawn
    // sibling door must not replace it as the starting landmark.
    if (hint && candidate.roomId !== hint.viaRoomId) continue;
    let start = candidate.roomId;
    if (
      hint &&
      graph.rooms[roomKey(to)]?.entranceVia === candidate.roomId &&
      graph.rooms[candidate.roomId]?.sharedEntranceHall
    ) {
      const door = atNeighborDoor(graph, candidate.roomId, options)?.nodes[0];
      if (!door) continue;
      start = {
        kind: "plan-landmark-door",
        roomId: candidate.roomId,
        doorEdgeId: door.sourceDoorEdgeId,
      };
    }
    let route = findDestinationNavigationRoute(graph, start, to, options);
    if (route.code === "same-place" && roomKey(to) === candidate.roomId)
      route = atNeighborDoor(graph, candidate.roomId, options) || route;
    if (
      route.ok &&
      route.lastLeg?.kind === "inside-parent" &&
      route.start.roomId === candidate.roomId &&
      route.end.roomId === candidate.roomId &&
      route.edges.length === 0
    ) {
      const waypoint = atNeighborDoor(graph, candidate.roomId, options);
      if (waypoint) {
        const text = `Войдите в ${route.end.label}. Найдите ${route.requestedDestination.label} внутри.`;
        route = {
          ...waypoint,
          partial: true,
          requestedDestination: route.requestedDestination,
          lastLeg: { ...route.lastLeg, message: text },
          steps: [
            ...waypoint.steps,
            {
              kind: "manual-entry",
              text,
              floorId: waypoint.end.floorId,
              position: waypoint.end.point,
            },
          ],
          distanceStatus: "parent-entrance-only",
        };
      }
    }
    const doorway = route.nodes?.[0];
    if (
      !route.ok ||
      doorway?.kind !== "door" ||
      doorway.sourceNodeIds?.length !== 2
    )
      continue;
    const message = `Начните у входа в ${route.start.label}`;
    return {
      ...route,
      partial: true,
      requestedOrigin: {
        roomId: originId,
        label: origin.label,
        floorId: origin.floorId,
      },
      firstLeg: {
        kind: "nearby-room",
        viaRoomId: candidate.roomId,
        viaLabel: route.start.label,
        label: origin.label,
        message,
        geometryAvailable: false,
        sharedBoundaryMeters: candidate.sharedBoundaryMeters,
      },
      steps: route.steps.map((step, index) =>
        index === 0 && step.kind === "start"
          ? { ...step, text: message }
          : step,
      ),
      originStatus: "nearby-door-only",
    };
  }
  return exact;
}

// An indexed sibling (e.g. В-405-2 for В-405-1) is only a fallback.
// When the target also has a reviewed stretch of public hallway, prefer
// its own wall. Never replace a direct door or a confirmed parent. Run
// the same graph search so closures still apply to every piece of a path.
function findKnownRoute(graph, from, to, options) {
  const door = findDoorRoute(graph, from, to, options);
  if (!door.ok || graph.campusId !== "v-78" || !door.partial) return door;
  const fromId = roomKey(from),
    toId = roomKey(to);
  const a =
    door.firstLeg?.kind === "nearby-room" && corridorApproach(graph, fromId);
  const b =
    door.lastLeg?.kind === "nearby-room" && corridorApproach(graph, toId);
  if (!a && !b) return door;
  const choices = [[a, b]];
  if (a && b) choices.push([a, null], [null, b]);
  for (const [start, end] of choices) {
    let candidate = findDoorRoute(
      graph,
      start?.corridor || from,
      end?.corridor || to,
      options,
    );
    if (!candidate.ok) continue;
    // Keep an unrelated exact endpoint, including a manual pin, intact.
    if (!start && candidate.start.roomId !== door.start.roomId) continue;
    if (!end && candidate.end.roomId !== door.end.roomId) continue;
    if (start) candidate = labelLandmark(candidate, graph, fromId, start, true);
    if (end && candidate)
      candidate = labelLandmark(candidate, graph, toId, end, false);
    if (candidate) return candidate;
  }
  return door;
}

function routeWithLandmarks(graph, from, to, options) {
  const known = findKnownRoute(graph, from, to, options);
  if (known.ok || known.code !== "no-path") return known;
  const fromId = roomKey(from),
    toId = roomKey(to);
  graph = withTCorridorAccess(withFirstFloorAccess(graph));
  const start = routeLandmark(graph, fromId),
    end = routeLandmark(graph, toId);
  const gap = innerRoomGap(graph, known, fromId, toId, start, end);
  if (gap) return gap;
  if (!start && !end) return known;
  // First preserve a known origin, then a known destination. Only fall back
  // at both ends when neither can connect to the other confirmed doorway.
  const pairs = [
    [null, end],
    [start, null],
  ];
  // A closure at one end must not push the other end back to a
  // more distant landmark. Still prefer keeping either exact endpoint.
  if (end?.previous) pairs.push([null, end.previous]);
  if (start?.previous) pairs.push([start.previous, null]);
  if (start && end) {
    pairs.push([start, end]);
    if (end.previous) pairs.push([start, end.previous]);
    if (start.previous) pairs.push([start.previous, end]);
    if (start.previous && end.previous)
      pairs.push([start.previous, end.previous]);
  }
  for (const [a, b] of pairs) {
    if (!a && !b) continue;
    const origin = a ? landmarkEndpoint(a) : from;
    const destination = b ? landmarkEndpoint(b) : to;
    let result = findKnownRoute(graph, origin, destination, options);
    if (
      result.code === "same-place" &&
      ((!a && b?.landing) || (!b && a?.landing))
    ) {
      const gap = landingGap(known, a ? fromId : toId, !!a);
      if (gap) return gap;
    }
    if (
      result.code === "same-place" &&
      !a?.landing &&
      !b?.landing &&
      roomKey(origin) === roomKey(destination)
    )
      result =
        (a?.corridor && b?.corridor && sharedICorridor(graph, a, options)) ||
        atNeighborDoor(graph, roomKey(origin), {
          ...options,
          doorEdgeId: a?.edge || b?.edge,
        }) ||
        result;
    if (!result.ok) continue;
    if (a) result = labelLandmark(result, graph, fromId, a, true);
    if (b && result) result = labelLandmark(result, graph, toId, b, false);
    if (result) return result;
  }
  return known;
}

// Two places outside the main entrance's network can still be connected to
// each other. Only diagnose the endpoints after trying the requested route,
// including its existing landmarks. Never use these probes as a detour.
const entranceAccess = new WeakMap();
function missingAccess(graph, entrance, endpoint, side) {
  const id = roomKey(endpoint);
  if (!id || id === entrance || endpoint?.kind === "user-location")
    return false;
  const cacheable = graph.rooms[id] && !endpoint?.doorEdgeId;
  let cache = entranceAccess.get(graph);
  if (!cache) entranceAccess.set(graph, (cache = new Map()));
  const key = side + ":" + id;
  if (cacheable && cache.has(key)) return cache.get(key);
  const probe =
    side === "from"
      ? routeWithLandmarks(graph, endpoint, entrance, {})
      : routeWithLandmarks(graph, entrance, endpoint, {});
  const missing =
    probe.code === "no-path" || probe.code === "endpoint-unavailable";
  if (cacheable) cache.set(key, missing);
  return missing;
}

export function findNavigationRoute(graph, from, to, options = {}) {
  graph = withCosmosAccess(
    withDigitalAccess(
      withG322Access(withInnerApproaches(withObservedAccess(graph))),
    ),
  );
  const route = routeWithLandmarks(graph, from, to, options);
  if (
    route.ok ||
    route.reason === "only-unmapped-leg" ||
    (route.code !== "no-path" && route.code !== "endpoint-unavailable") ||
    (graph.campusId !== "s-20" && graph.campusId !== "v-86") ||
    options.blockedEdgeIds
  )
    return route;
  const entrance = campusDirectory.find(
    (c) => c.id === graph.campusId,
  )?.entranceId;
  if (graph.rooms[entrance]?.kind !== "entrance") return route;
  const unavailableEndpoints = [];
  if (missingAccess(graph, entrance, from, "from"))
    unavailableEndpoints.push("from");
  if (missingAccess(graph, entrance, to, "to")) unavailableEndpoints.push("to");
  if (!unavailableEndpoints.length) return route;
  const origin = unavailableEndpoints[0] === "from";
  const place = origin ? from : to;
  const label =
    innerRoomLabel(graph, roomKey(place)) ||
    place?.label ||
    graph.rooms[roomKey(place)]?.label;
  const name = label
    ? `«${label}»`
    : origin
      ? "точки старта"
      : "места назначения";
  const message =
    unavailableEndpoints.length === 2
      ? "На плане нет непрерывного пути между выбранными точками. Для обеих точек не подтверждён проход к главному входу. Уточните проходы на месте."
      : (printerGap(graph, roomKey(place), origin) ??
        towerGap(graph, graph.rooms[roomKey(place)], name, origin) ??
        galleryGap(
          graph,
          graph.rooms[roomKey(place)],
          roomKey(place),
          name,
          origin,
        ) ??
        (origin
          ? `На плане нет непрерывного пути от ${name} к главному входу. Уточните выход на месте или выберите другое начало маршрута.`
          : `На плане нет непрерывного пути от главного входа до ${name}. Уточните проход на месте или выберите другую цель.`));
  return { ...route, unavailableEndpoints, message };
}
