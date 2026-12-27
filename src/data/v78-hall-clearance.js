import { clearance, counterA } from "./v78-hall-layout.js";
import { segmentCrossesSurveyInterior } from "./survey-routing.js";

// Extend the approach on A's side 0.875 m into the hall along each door's
// normal. The route crosses the very same opening, then turns clear of the
// seats instead of clipping the corner on the diagonal to a distant door.
const hallTurns = new Map([
  ["v-78:floor-2:a0v:door:9o9", [-1.28484, -7.16951]],
  ["v-78:floor-2:9zz:door:9oz", [90.28723, -9.51489]],
  ["v-78:floor-2:a04:door:9ou", [160.47957, 17.35524]],
  ["v-78:floor-2:a04:door:9pg", [231.61116, 43.22184]],
  // The old Г and В link waypoints were on the right-hand fixed glass.
  ["v-78:floor-2:a02:n0", [-3.9997, -16.2204]],
  ["v-78:floor-2:a0g:n0", [94.16566, -17.64889]],
]);
const source =
  "7074bf6da38338271a4465bfc6db9ede9c0ea75e03aeff2d06ad457e71aed427";
const cache = new WeakMap();
const endOfCounter = clearance(counterA).points;

// Keep the surveyed door pairs, distances and graph costs intact. Adjust
// only the walked centreline before simplification, turns and distances.
export function hallWalkingNodes(graph, nodes) {
  if (
    graph?.campusId !== "v-78" ||
    graph.source?.geometrySha256?.["v-78-floor2"] !== source
  )
    return nodes;
  return nodes.map((node) => {
    const position = hallTurns.get(node.id);
    if (!position) return node;
    const hallInset = Math.hypot(
      position[0] - node.position[0],
      position[1] - node.position[1],
    );
    return node.kind === "door"
      ? { ...node, position, hallInset }
      : { ...node, position };
  });
}

export function withHallClearance(graph) {
  if (
    graph?.campusId !== "v-78" ||
    !graph.nodes ||
    !graph.edges ||
    !graph.firstFloorPassages ||
    graph.hallClearance
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const targets = new Map([
    // Round the customer side of the counter instead of the staff aisle.
    ["v-78:floor-1:6jm:n8", [-54.27305, 49.62566]],
    // Two existing turns in the passage just past the A-127 display case.
    ["v-78:floor-1:6bq:n62", [60.97, -12.12763]],
    ["v-78:floor-1:6bq:n58", [59.99287, -12.28643]],
  ]);
  const byId = new Map();
  const nodes = graph.nodes.map((n) => {
    const position = targets.get(n.id);
    const current = position ? { ...n, position } : n;
    byId.set(n.id, current);
    return current;
  });
  const edges = graph.edges.map((e) => {
    const moved = targets.has(e.from) || targets.has(e.to);
    const hallLink =
      e.kind === "corridor" &&
      e.from.startsWith("v-78:floor-1:6bq:") &&
      e.to.startsWith("v-78:floor-1:6bq:");
    if (!moved && !hallLink) return e;
    const a = byId.get(e.from),
      b = byId.get(e.to);
    if (!a || !b) return e;
    if (
      hallLink &&
      segmentCrossesSurveyInterior(a.position, b.position, endOfCounter)
    )
      return { ...e, eligible: false };
    if (!moved) return e;
    const d = Math.hypot(
      a.position[0] - b.position[0],
      a.position[1] - b.position[1],
    );
    return { ...e, distanceMeters: d, cost: d + (e.cost - e.distanceMeters) };
  });
  // After shifting the approach to the В gallery, the single 52 m
  // chord from the far door of area 71 cut 0.97 m off the corner west
  // of the eastern buffet. Split that chord in the same hall. Keeping
  // the bend in the graph makes pins on either half follow it too.
  if (graph.source?.geometrySha256?.["v-78-floor2"] === source) {
    const index = edges.findIndex((e) => e.id === "v-78:edge:29571");
    const chord = edges[index];
    const start = byId.get("v-78:floor-2:9zz:door:9oz");
    const end = byId.get("v-78:floor-2:9zz:door:9ov");
    const inPlace = (n, x, z) =>
      n?.areaId === "v-78-floor2-area-24" &&
      n.kind === "door" &&
      Math.hypot(n.position[0] - x, n.position[1] - z) < 0.0001;
    if (
      chord?.eligible &&
      chord.bidirectional &&
      chord.kind === "corridor" &&
      inPlace(start, 90.59225, -10.33501) &&
      inPlace(end, 38.52155, -10.16212) &&
      chord.from === start.id &&
      chord.to === end.id
    ) {
      const bend = {
        id: "v-78:floor-2:9zz:buffet-corner",
        floorId: start.floorId,
        position: [64.416, -11.35],
        areaId: start.areaId,
        roomId: null,
        kind: "waypoint",
        building: "А",
        physicalLevel: 2,
        sourceLevel: 2,
        walkingAdjustment: "buffet-corner",
      };
      nodes.push(bend);
      edges[index] = { ...chord, eligible: false };
      for (const [a, b, side] of [
        [start, bend, "east"],
        [bend, end, "west"],
      ]) {
        const d = Math.hypot(
          b.position[0] - a.position[0],
          b.position[1] - a.position[1],
        );
        edges.push({
          ...chord,
          id: chord.id + ":" + side,
          from: a.id,
          to: b.id,
          originalSourceEdgeId: chord.id,
          distanceMeters: d,
          cost: d,
          preserveShape: true,
        });
      }
    }
  }
  const view = { ...graph, nodes, edges, hallClearance: true };
  cache.set(graph, view);
  return view;
}
