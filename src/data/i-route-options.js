import { withSportsComplexGraph } from "./sports-complex.js";
import { withCampusAccess } from "./routing.js";
import { findNavigationRoute } from "./entrance-route.js";
import { AI_OUTDOOR_PASSAGE } from "./outdoor-passage.js";
import { vendingStop } from "./vending.js";
import {
  LIBRARY_PASSAGE_EDGE_ID,
  withLibraryPassageGraph,
} from "./library-passage.js";

const roomKey = (room) =>
  typeof room === "string" ? room : room?.roomId || room?.id;
const streetEdgeCache = new WeakMap();
function streetEdges(graph) {
  if (streetEdgeCache.has(graph)) return streetEdgeCache.get(graph);
  const nodes = new Set(
    graph.nodes
      .filter((node) => node.areaId === AI_OUTDOOR_PASSAGE.id)
      .map((node) => node.id),
  );
  const edges = graph.edges
    .filter((edge) => nodes.has(edge.from) || nodes.has(edge.to))
    .map((edge) => edge.id);
  streetEdgeCache.set(graph, edges);
  return edges;
}

// И-103 and the combined И-105/106 face the library corridor itself.
// From outside, the final few metres to these doors go from И back into
// that corridor. Close the A end when computing the outdoor alternative.
const libraryDoor = "v-78:edge:9144";
function passageSide(route) {
  const edges = route.edges;
  const [a, i] = AI_OUTDOOR_PASSAGE.portals.map((p) =>
    edges.findIndex((e) => e.id === p.edgeId),
  );
  const inside = edges.findIndex((e) => e.id === LIBRARY_PASSAGE_EDGE_ID);
  const gate = edges.findIndex((e) => e.id === libraryDoor);
  const forward = (index) => route.graphNodes[index]?.id === edges[index].from;
  // A pin in the yard itself is already outside. Neither half alone
  // constitutes an alternative between the two buildings.
  if (a >= 0 || i >= 0) {
    if (gate >= 0 || a < 0 || i < 0) return;
    const leaving = i < a;
    if (
      inside >= 0 &&
      (forward(inside) !== leaving || (leaving ? inside > i : inside < i))
    )
      return;
    return { id: "street", leaving, corridorEnd: inside >= 0 };
  }
  if (gate < 0) return;
  const leaving = forward(gate);
  if (inside >= 0 && (forward(inside) === leaving || inside < gate !== leaving))
    return;
  return { id: "library", leaving, corridorEnd: inside < 0 };
}

function sameEndpoints(route, direct) {
  // A different door of the same suite is fine. A fallback to another
  // room or a different location snap must never create a new choice.
  if (!!route.partial !== !!direct.partial) return false;
  for (const key of [
    "start",
    "end",
    "requestedOrigin",
    "requestedDestination",
  ]) {
    const a = route[key],
      b = direct[key];
    if (a?.roomId !== b?.roomId || a?.floorId !== b?.floorId) return false;
    if (
      a?.endpointKind === "user-location" &&
      a.point.some((v, i) => v !== b.point[i])
    )
      return false;
  }
  return true;
}

/** Alternatives constrain existing passages. They never create an approach,
 * replace an unreachable room, or pretend that two identical paths differ. */
export function findIRouteOptions(sourceGraph, from, to, options = {}) {
  const graph = withSportsComplexGraph(
    withLibraryPassageGraph(withCampusAccess(sourceGraph)),
  );
  const direct = findNavigationRoute(graph, from, to, options);
  if (!direct.ok || graph.campusId !== "v-78") return direct;
  const destination = graph.rooms[roomKey(to)] || vendingStop(to) || to;
  const origin = graph.rooms[roomKey(from)] || vendingStop(from) || from;
  if (origin?.building === "И" && destination?.building === "И") return direct;
  // Manual locations and some stair markers have no building in their
  // catalogue row. Derive direction from the actual door order instead.
  const taken = passageSide(direct);
  if (!taken) return direct;
  const { leaving } = taken;
  const variants = [
    {
      id: "library",
      label: "Через библиотеку",
      description: "По внутреннему коридору",
      blocked: streetEdges(graph),
    },
    {
      id: "street",
      label: "По улице",
      description: leaving
        ? "Через двор к посту охраны в А"
        : "От поста охраны в А через двор",
      blocked: [libraryDoor],
    },
  ].flatMap((variant) => {
    const route =
      variant.id === taken.id
        ? direct
        : findNavigationRoute(graph, from, to, {
            ...options,
            blockedEdgeIds: [
              ...(options.blockedEdgeIds || []),
              ...variant.blocked,
            ],
          });
    if (!route.ok || !sameEndpoints(route, direct)) return [];
    const side = passageSide(route);
    if (
      side?.id !== variant.id ||
      side.leaving !== leaving ||
      side.corridorEnd !== taken.corridorEnd
    )
      return [];
    return [
      {
        id: variant.id,
        label: variant.label,
        description:
          variant.id === "library" &&
          route.edges.some((e) => e.id === "v-78:edge:20734")
            ? leaving
              ? "По коридору к лестнице у гардероба"
              : "По лестнице у гардероба и внутреннему коридору"
            : variant.description,
        route: {
          ...route,
          leavingI: leaving,
          routeOptionId: variant.id,
          routeOptionLabel: variant.label,
        },
      },
    ];
  });
  if (variants.length < 2) return variants[0]?.route || direct;
  // Keep the former shortest default on the way out. The picker waits
  // for an explicit choice or a saved URL option.
  const primary = leaving
    ? variants.find((v) => v.id === taken.id)
    : variants[0];
  return { ...primary.route, routeOptions: variants };
}
