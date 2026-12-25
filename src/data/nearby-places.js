import { publicStop, withPublicStops } from "./hall-stops.js";
import { withLibraryPassageGraph } from "./library-passage.js";
import {
  makeCurrentRouteEndpoint,
  attachCurrentRouteEndpoint,
} from "./current-route-origin.js";
import { estimateWalkingSeconds, withCampusAccess } from "./routing.js";
import { findIRouteOptions } from "./i-route-options.js";
import { canRankNearbyRoutes, nearbyFallback } from "./nearby-results.js";
export { canRankNearbyRoutes, nearbyDistanceLabel } from "./nearby-results.js";

// A room anchor can be metres inside a hall. Compare the same doorway-to-
// doorway geometry that the navigation worker draws, including the library
// passage, stair preferences and the walkable-floor simplification. Keep
// the prepared graph and a single free-point attachment for the whole query.
export function rankGraphPlaces(records, position, graph, walkingFloors = []) {
  const origin = graph?.rooms?.[position?.placeId];
  if (
    !origin ||
    (origin.floorId && origin.floorId !== position.floorId) ||
    position.campusId !== graph.campusId ||
    !graph.nodes?.length ||
    graph.status === "unavailable" ||
    !graph.nodes.some((node) => node.id === origin.nodeId)
  )
    return null;

  const items = records.map((room) => {
    const target = graph.rooms[room.id];
    const unavailable = {
      room,
      reachable: false,
      cost: null,
      distanceMeters: null,
      horizontalMeters: null,
      minutes: null,
      transitions: null,
      distanceKind: null,
    };
    if (!target || room.campusId !== graph.campusId) return unavailable;
    if (room.id === position.placeId)
      return {
        room,
        reachable: true,
        cost: 0,
        distanceMeters: 0,
        horizontalMeters: 0,
        minutes: 0,
        transitions: 0,
        distanceKind: "route",
      };
    const route = findIRouteOptions(graph, position.placeId, room, {
      walkingFloors,
      floors: walkingFloors,
    });
    if (!route.ok) return unavailable;
    if (route.partial) return { ...unavailable, distanceKind: "landmark" };
    const changes = route.transitions.length;
    return {
      room,
      reachable: true,
      cost:
        route.horizontalDistanceMeters == null
          ? route.diagnostics.routingCost
          : estimateWalkingSeconds(route.horizontalDistanceMeters, changes),
      distanceMeters: route.distanceMeters,
      horizontalMeters: route.horizontalDistanceMeters,
      minutes: route.durationMinutes,
      transitions: changes,
      distanceKind: "route",
    };
  });
  items.sort(
    (a, b) =>
      Number(b.reachable) - Number(a.reachable) ||
      Number(b.distanceKind === "landmark") -
        Number(a.distanceKind === "landmark") ||
      (a.cost ?? Infinity) - (b.cost ?? Infinity) ||
      String(a.room.label).localeCompare(String(b.room.label), "ru", {
        numeric: true,
      }),
  );
  return {
    mode: "routes",
    items,
    nearest: items.find((entry) => entry.reachable) || null,
    unreachableCount: items.filter((entry) => !entry.reachable).length,
  };
}

export function rankNearbyPlaces(records, options = {}) {
  const {
    position,
    interfaceMode = "classic",
    now = Date.now(),
    sourceFloor,
    walkingFloors,
  } = options;
  const fallback = () => nearbyFallback(records, options);
  if (!options.graph || !canRankNearbyRoutes(position, { interfaceMode, now }))
    return fallback();
  let graph = withLibraryPassageGraph(withCampusAccess(options.graph));
  if (publicStop(position.placeId) || records.some(publicStop))
    graph = withPublicStops(graph);
  if (position.source === "manual" && position.placeId) {
    const fromRoom = rankGraphPlaces(records, position, graph, walkingFloors);
    if (fromRoom) return fromRoom;
  }
  if (
    interfaceMode !== "next" ||
    !sourceFloor ||
    !graph.nodes?.length ||
    graph.status === "unavailable"
  )
    return fallback();
  const snapshot = makeCurrentRouteEndpoint(position, { now });
  if (!snapshot.ok) return fallback();
  const attached = attachCurrentRouteEndpoint(
    graph,
    snapshot.endpoint,
    sourceFloor,
    "nearby",
    [],
    walkingFloors,
  );
  if (!attached.ok) return fallback();
  return (
    rankGraphPlaces(
      records,
      { ...position, placeId: attached.endpoint.id },
      attached.graph,
      walkingFloors,
    ) || fallback()
  );
}
