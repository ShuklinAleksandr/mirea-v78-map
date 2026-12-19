import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";

// The campus photographs locate the machines relative to the windows, doors,
// stairs and benches. Pins and directions refer to the public walking area
// in front of each bank, not a measured machine footprint or a new room.
export const vendingStops = [
  {
    id: "v-86-vending-k",
    label: "Автоматы у скамеек",
    building: "К",
    center: [23.6745, 30.5055],
    machine: [22.36, 30.75],
    approach: {
      area: "v-86-floor1-area-32",
      edge: "v-86:edge:695",
      fraction: 0.5,
    },
    landmark: "У скамеек вдоль окон внутреннего двора",
    description:
      "От К-119 и К-120 пройдите через стеклянные двери. Автоматы стоят у окон со стороны двора, в ряду скамеек. Метка показывает примерное место в коридоре.",
  },
  {
    id: "v-86-vending-l",
    label: "Автоматы у банкомата",
    building: null,
    center: [30.0555, 60.7965],
    machine: [30.39, 62.36],
    approach: {
      area: "v-86-floor1-area-31",
      node: "v-86:floor-3:2ng:n5",
    },
    landmark: "У белых дверей рядом с Л-101",
    description:
      "Ищите автоматы с едой и кофе напротив банкомата, у белых дверей в переходе к корпусу Л. Метка показывает примерное место в коридоре.",
  },
].map((stop) => ({
  ...stop,
  campusId: "v-86",
  floorId: "v-86-floor1",
  level: 1,
  kind: "vending",
  placeEvidence: { type: "campus-photo", date: "2026-12-19", physicalLevel: 1 },
}));

export function vendingStop(place) {
  const id = typeof place === "string" ? place : place?.id;
  return vendingStops.find((stop) => stop.id === id);
}

const geometry =
  "ddca8ead8ebdd4d50eaa8f0787353ad9aca4737b396357b766948240192fe488";
const cached = new WeakMap();

// Only attach the known corridor waypoint or a subdivision of the existing
// bidirectional corridor. Never connect adjacent rooms or trust a position
// from a URL. An updated floor or blocked source passage fails closed.
export function withVendingStops(graph, blocked = []) {
  if (
    graph?.campusId !== "v-86" ||
    graph.source?.geometrySha256?.["v-86-floor1"] !== geometry ||
    !graph.nodes?.length ||
    !graph.edges
  )
    return graph;
  const skip = new Set(blocked);
  if (!skip.size && cached.has(graph)) return cached.get(graph);
  for (const id of getStairBlockedEdges(graph)) skip.add(id);
  for (const id of getSurveyBlockedEdges(graph)) skip.add(id);
  const addedNodes = [],
    addedEdges = [],
    rooms = {};
  for (const stop of vendingStops) {
    if (graph.rooms[stop.id]) continue;
    const { area, edge, node, fraction } = stop.approach;
    const lookup = (id) =>
      graph.nodes.find(
        (n) =>
          n.id === id &&
          n.areaId === area &&
          n.floorId === stop.floorId &&
          n.kind === "waypoint",
      );
    let anchor = lookup(node);
    if (edge) {
      if (skip.has(edge)) continue;
      const source = graph.edges.find((e) => e.id === edge);
      if (
        !source?.eligible ||
        !source.bidirectional ||
        source.kind !== "corridor" ||
        source.ephemeral ||
        !Number.isFinite(source.cost) ||
        source.cost < 0
      )
        continue;
      const first = lookup(source.from),
        second = lookup(source.to);
      if (!first || !second) continue;
      anchor = {
        ...first,
        id: stop.id + ":approach",
        position: first.position.map(
          (v, i) => v + (second.position[i] - v) * fraction,
        ),
        sourceEdgeId: source.id,
        sourceFraction: fraction,
      };
      if (!samePosition(anchor, stop)) continue;
      addedNodes.push(anchor);
      for (const [from, to, part] of [
        [first, anchor, fraction],
        [anchor, second, 1 - fraction],
      ])
        addedEdges.push({
          ...source,
          id: stop.id + ":" + from.id,
          from: from.id,
          to: to.id,
          cost: source.cost * part,
          distanceMeters: Number.isFinite(source.distanceMeters)
            ? source.distanceMeters * part
            : null,
          originalSourceEdgeId: source.id,
          source: "source-edge-partial",
          ephemeral: true,
        });
    }
    if (!samePosition(anchor, stop)) continue;
    rooms[stop.id] = {
      nodeId: anchor.id,
      originAreaId: area,
      floorId: stop.floorId,
      label: stop.label,
      physicalLevel: 1,
      building: stop.building,
      kind: "circulation",
      endpointKind: "vending",
    };
  }
  const extended = {
    ...graph,
    nodes: [...graph.nodes, ...addedNodes],
    edges: [...graph.edges, ...addedEdges],
    rooms: { ...graph.rooms, ...rooms },
  };
  if (!skip.size) cached.set(graph, extended);
  return extended;
}

function samePosition(node, stop) {
  return stop.center.every((v, i) => Math.abs(node?.position?.[i] - v) < 1e-5);
}
