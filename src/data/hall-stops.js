import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";

import { wingStops, confirmedWingStop } from "./wing-stops.js";
import { vendingStops } from "./vending.js";
import { cafeWaypoint } from "./v78-hall-layout.js";
import adjacency from "./hall-adjacency.json" with { type: "json" };

// Opposite views of the lower hall (19 December 2026) show the counter,
// stairs and piano in relation to the same coat check and courtyard windows.
// The shared space is surveyed. The exact counter/door positions are not.
// Each centre must match a different existing public navigation waypoint.
export const lowerHallStops = [
  {
    id: "v-86-hall-buffet",
    label: "Буфет у гардероба",
    kind: "cafeteria",
    searchAliases: ["буфет", "буфет в нижнем холле", "буфет у лестницы"],
    center: [-4.4335, 58.0405],
    node: "n100",
    landmark: "У короткой лестницы с вывеской «Буфет»",
    description:
      "Маршрут ведёт в нижний холл. Ищите ступени с металлическими перилами и вертикальную вывеску «Буфет». Часы работы уточните на месте.",
    directions: "Ищите короткую лестницу и вертикальную вывеску «Буфет».",
    startCue: "Спуститесь от вывески «Буфет» в нижний холл.",
    view: { bounds: [-9.1, 55.1, -3.8, 61], direction: [1, 0.88, 0.32] },
  },
  {
    id: "v-86-hall-coats",
    label: "Гардероб нижнего холла",
    kind: "cloakroom",
    searchAliases: [
      "гардероб",
      "раздевалка",
      "сдать одежду",
      "гардероб в нижнем холле",
    ],
    center: [8.4015, 58.1205],
    node: "anchor",
    landmark: "Напротив окон и теннисных столов",
    description:
      "Маршрут ведёт в нижний холл. Стойки гардероба находятся вдоль стены напротив окон. Точное место выдачи уточните на месте.",
    directions: "Ищите стойки гардероба напротив теннисных столов.",
    startCue: "Выйдите от стоек гардероба в центр нижнего холла.",
    view: { bounds: [4.6, 53.1, 12.2, 59.1], direction: [0.28, 1, 1] },
  },
  {
    id: "v-86-hall-piano",
    label: "Пианино и настольный теннис",
    kind: "lounge",
    searchAliases: [
      "пианино",
      "фортепиано",
      "пинг-понг",
      "настольный теннис",
      "теннисный стол",
      "теннисные столы",
      "зона отдыха",
      "где отдохнуть",
      "стол для настольного тенниса",
    ],
    center: [20.3165, 58.0405],
    node: "n102",
    landmark: "У окон напротив гардероба",
    description:
      "Маршрут ведёт в нижний холл. Пианино стоит у стены под окнами, рядом со столами для настольного тенниса.",
    directions:
      "Посмотрите в сторону окон. Рядом с теннисными столами стоит пианино.",
    startCue: "Выйдите от пианино в проход напротив гардероба.",
    view: { bounds: [14.2, 57.4, 21.4, 63.1], direction: [-0.46, 1.14, -1] },
  },
].map(({ node, ...stop }) => ({
  ...stop,
  campusId: "v-86",
  floorId: "v-86-floor0",
  level: 0,
  building: null,
  approach: { area: "v-86-floor0-area-39", node: "v-86:floor-0:hp:" + node },
  placeEvidence: { type: "campus-photo", date: "2026-12-19", physicalLevel: 0 },
}));

// The machines are recessed to the left when approaching the main stairs.
// The photo locates their bank, but the verified walk only goes as far
// as the public corridor in front of the green arrow. Stop beyond its
// glass return, clear of the last room's door and of the stair entrance.
const [frontX, frontZ] = adjacency.atmBay.front;
const [backX, backZ] = adjacency.projectedVertices.at(-1);
export const hallAtms = {
  id: "v-78-hall-atm",
  label: "Банкоматы",
  kind: "atm",
  searchAliases: [
    "банкомат",
    "ВТБ",
    "Сбербанк",
    "банкомат ВТБ",
    "банкомат Сбербанка",
    "ATM",
    "Sberbank",
    "VTB",
  ],
  campusId: adjacency.campusId,
  floorId: adjacency.floorId,
  level: 2,
  building: null,
  center: [42.4724196, 4.5713024],
  machine: [40.586, 2.127],
  machineAngle: Math.atan2(frontZ - backZ, backX - frontX),
  approach: {
    area: adjacency.hallPolygonId,
    edge: "v-78:edge:29322",
    fraction: 0.24,
    corridorEnd: "v-78:floor-2:9zh:door:9q0",
  },
  landmark: "У зелёной стрелки на стеклянной перегородке",
  description:
    "Встаньте лицом к главной лестнице. Слева в нише у стеклянной перегородки стоят банкоматы ВТБ и Сбера.",
  directions:
    "Ищите нишу с банкоматами слева, если смотреть из холла на главную лестницу.",
  startCue: "Выйдите из ниши в главный холл к лестнице.",
  hallLabel: "Главный холл",
  hallGenitive: "главного холла",
  view: {
    bounds: [38, -0.6, 43.6, 5.6],
    direction: [1, 0.62, 0.48],
    targetY: 0.92,
  },
  placeEvidence: {
    type: "campus-photo",
    date: adjacency.evidence.date,
    physicalLevel: 2,
  },
};

// The counter faces the machines. Its approach is the existing public
// waypoint in front of it, independent of the doors farther down the hall.
export const cyberCafe = {
  id: "v-78-unifood-i",
  label: "Unifood в корпусе И",
  kind: "cafeteria",
  campusId: "v-78",
  floorId: "v-78-floor1",
  level: 1,
  building: "И",
  searchAliases: [
    "Юнифуд",
    "Унифуд",
    "буфет в корпусе И",
    "кафе у Киберзоны",
    "кафе перед Киберзоной",
    "буфет у Киберзоны",
    "кофе у Киберзоны",
    "кафе напротив автоматов",
    "кафе у лестницы И",
  ],
  center: cafeWaypoint.position,
  approach: { area: "v-78-floor1-area-466", node: cafeWaypoint.id },
  hallLabel: "Холл корпуса И",
  hallGenitive: "холла корпуса И",
  landmark: "У главной лестницы корпуса И",
  description:
    "Стойка вдоль стены главной лестницы, между лестницей и проходом к И-107.",
  directions:
    "Ищите стойку Unifood у стены между главной лестницей и проходом к И-107.",
  startCue: "От стойки Unifood выйдите в холл корпуса И.",
  view: {
    bounds: [-61.2, 48, -52.1, 54.8],
    direction: [-0.3, 1.05, -1],
    targetY: 0.75,
  },
  placeEvidence: {
    type: "user-confirmed-schematic",
    date: "2026-12-26",
    physicalLevel: 1,
  },
};

export const publicStops = [
  ...vendingStops,
  ...lowerHallStops,
  hallAtms,
  cyberCafe,
  ...wingStops,
];
const byId = new Map(publicStops.map((place) => [place.id, place]));
export function publicStop(place) {
  return byId.get(
    typeof place === "string" ? place : place?.roomId || place?.id,
  );
}

// The last few metres are a visual cue. Do not include them in the line,
// walking distance or arrival status, including trips between two landmarks.
export function hallDirections(route) {
  for (const [first, endpoint] of [
    [true, route.start],
    [false, route.end],
  ]) {
    if (endpoint.endpointKind !== "hall-landmark") continue;
    const stop = publicStop(endpoint);
    if (!stop) continue;
    const message = first ? stop.startCue : stop.directions;
    route.partial = true;
    route[first ? "requestedOrigin" : "requestedDestination"] = {
      roomId: stop.id,
      label: stop.label,
      floorId: stop.floorId,
    };
    route[first ? "originStatus" : "distanceStatus"] = "landmark-only";
    route[first ? "firstLeg" : "lastLeg"] = {
      kind: "hall-landmark",
      viaLabel: stop.hallLabel || "Нижний холл",
      viaGenitive: stop.hallGenitive || "нижнего холла",
      viaFloorId: stop.floorId,
      viaPhysicalLevel: stop.level,
      targetFloorId: stop.floorId,
      targetPhysicalLevel: stop.level,
      scope: "same-floor",
      label: stop.label,
      message,
      geometryAvailable: false,
    };
    const step = route.steps.at(first ? 0 : -1);
    step.text = message;
    if (!first) step.kind = "manual-entry";
  }
  return route;
}

const geometry = {
  [adjacency.floorId]: adjacency.sourceGeometrySha256,
  "v-86-floor0":
    "e66d6474e8d059a8163c1599e5ccf0e07df43df895126a53dea8dbe249c3d8d2",
  "v-86-floor1":
    "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3",
  "v-78-floor1":
    "00662efaf0d44e68ba615e0e8cb2d3a77b5e8a4a6d0eafadeae0052b9084da7c",
};

// Only this staircase joins the two photographed halls. Other stairs down
// to plan 0 can lead to different wings, including health services.
export function hallLanding(graph, node) {
  if (
    graph.campusId !== "v-86" ||
    !geometry[node.floorId] ||
    graph.source?.geometrySha256?.[node.floorId] !== geometry[node.floorId]
  )
    return null;
  if (node.areaId === "v-86-floor0-area-39")
    return {
      name: "Нижний холл",
      to: "в нижний холл",
      from: "Из нижнего холла",
      walk: "Пройдите по нижнему холлу",
    };
  if (node.areaId === "v-86-floor1-area-37")
    return {
      name: "Главный вестибюль",
      to: "в вестибюль у главного входа",
      from: "Из главного вестибюля",
      walk: "Пройдите по вестибюлю у главного входа",
    };
  return null;
}
const cached = new WeakMap();

// Only attach the known corridor waypoint or a subdivision of the existing
// bidirectional corridor. Never connect adjacent rooms or trust a position
// from a URL. An updated floor or blocked source passage fails closed.
export function withPublicStops(graph, blocked = []) {
  if (!graph?.nodes?.length || !graph.edges) return graph;
  const stops = publicStops.filter(
    (stop) =>
      stop.campusId === graph.campusId &&
      !graph.rooms?.[stop.id] &&
      graph.source?.geometrySha256?.[stop.floorId] === geometry[stop.floorId],
  );
  if (!stops.length) return graph;
  const skip = new Set(blocked);
  // Wrapping a known waypoint creates no edge. Its path still obeys
  // every closure enforced by the route engine. Only a split needs the
  // parent edge's eligibility and survey checks up front.
  const splitsEdge = stops.some((stop) => stop.approach.edge);
  const cacheable = !splitsEdge || skip.size === 0;
  if (cacheable && cached.has(graph)) return cached.get(graph);
  if (splitsEdge) {
    for (const id of getStairBlockedEdges(graph)) skip.add(id);
    for (const id of getSurveyBlockedEdges(graph)) skip.add(id);
  }
  const addedNodes = [],
    addedEdges = [],
    rooms = {};
  for (const stop of stops) {
    const { area, edge, node, fraction } = stop.approach;
    const lookup = (id) =>
      graph.nodes.find(
        (n) =>
          n.id === id &&
          n.areaId === area &&
          n.floorId === stop.floorId &&
          (n.kind === "waypoint" ||
            (edge && n.kind === "door" && id === stop.approach.corridorEnd)),
      );
    let anchor = lookup(node);
    if (stop.approach.passage && !confirmedWingStop(graph, stop, anchor))
      continue;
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
        kind: "waypoint",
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
      physicalLevel: stop.physicalLevel ?? stop.level,
      building: stop.building,
      kind: "circulation",
      endpointKind: stop.approach.passage
        ? "passage"
        : stop.kind === "vending"
          ? "vending"
          : "hall-landmark",
    };
  }
  if (!Object.keys(rooms).length) return graph;
  const extended = {
    ...graph,
    nodes: addedNodes.length ? [...graph.nodes, ...addedNodes] : graph.nodes,
    edges: addedEdges.length ? [...graph.edges, ...addedEdges] : graph.edges,
    rooms: { ...graph.rooms, ...rooms },
  };
  if (cacheable) cached.set(graph, extended);
  return extended;
}

function samePosition(node, stop) {
  return stop.center.every((v, i) => Math.abs(node?.position?.[i] - v) < 1e-5);
}
