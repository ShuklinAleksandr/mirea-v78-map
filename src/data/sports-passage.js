import {
  sportsHallStair,
  sportsHallWalkingNodes,
  atHallStair,
} from "./sports-stair.js";
import { withSportsJunction } from "./sports-complex.js";
import { remainingStairSchematics } from "./remaining-stair-schematics.js";

// The two saved portals bracket the *whole* gallery, not one stair flight.
// See docs/WEB_D_SPORTS.md for the plans, OSM outline and remaining uncertainties.
export const SPORTS_EDGE = "v-78:edge:20718";
export const D_PLAN = "v-78-floor1";
export const SPORTS_PLAN = "v-78-floor0";
const plans = [D_PLAN, SPORTS_PLAN];
const plus = (p, v, scale = 1) => p.map((n, i) => n + v[i] * scale);
const unit = (v) => v.map((n) => n / Math.hypot(...v));
const right = ([x, z]) => [-z, x];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const near = (a, b) =>
  a?.length === 2 &&
  b?.length === 2 &&
  Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0001;
const originalPoint = (n) =>
  n.walkingAdjustment === "sports-landing" ? n.sourcePosition : n.position;
const mouth = (floorId, sha, nodeId) => {
  const ref = remainingStairSchematics.find(
    (r) => r.floorId === floorId && r.portals[0]?.sourceEdgeId === SPORTS_EDGE,
  );
  const [a, b] = ref.sourceArea.points.slice(5, 7);
  return {
    floorId,
    sha,
    nodeId,
    ref,
    a,
    b,
    center: plus(a, plus(b, a, -1), 0.5),
  };
};
const upper = mouth(
  D_PLAN,
  "0bd46ad48eb9d4da130e74b4f7da51bb8ddb2eadf033c3439578f0a5286c03b9",
  "v-78:floor-1:6hq:portal:6ot",
);
const lower = mouth(
  SPORTS_PLAN,
  "6d0694bae1ad2e47b9689341749c92e1ef83b91996676c4120e97d2124867bec",
  "v-78:floor-0:240:portal:25g",
);

// OSM relations 15691038–41 (© OpenStreetMap contributors). The two
// coordinate frames do not agree. Fit the two turns to the plan mouths,
// keeping the initial normal, the return bearing and the relative first run.
// Width, landing position and vertical profile are schematic.
const across = unit(plus(upper.a, upper.b, -1));
const forward = right(across).map((n) => -n);
const last = unit([17.58, -26.08]);
const half = 1.4;
const along = (distance) => plus(upper.center, forward, distance);
const first = along(dot(plus(lower.center, upper.center, -1), forward) * 0.49);
const second = plus(
  lower.center,
  last,
  -dot(plus(lower.center, first, -1), forward) / dot(last, forward),
);
const wallEnd = unit(plus(lower.b, lower.a, -1));
const miter = (a, b) => plus(a, b).map((n) => n / (1 + dot(a, b)));
const side = (center, direction) => [
  plus(center, direction, -half),
  plus(center, direction, half),
];
const top = side(upper.center, across);
const bottom = side(lower.center, wallEnd);
const corner1 = side(first, miter(across, forward));
const corner2 = side(second, miter(forward, right(last)));
// Two short runs meet on the first corner. The first is after the
// windowed section. The second runs in line with the outgoing corridor.
// The outline is documented, the position of this turn in the rise is not.
const run = 3.3,
  margin = 0.7,
  total = 2 * half + run + margin;
const before = (d) => plus(first, forward, -d);
const after = (d) => plus(first, across, -d);
const shaftStart = side(before(half + run + margin), across);
const shaftEnd = side(after(half + run + margin), forward);
const topLanding = before(half + run),
  bottomLanding = after(half + run);
const topEdge = side(topLanding, across),
  baseEdge = side(bottomLanding, forward);
const beforeTurn = side(before(half), across),
  afterTurn = side(after(half), forward);
const rails = [0, 1].map((s) => [
  [top[s], 3.6],
  [topEdge[s], 3.6],
  [beforeTurn[s], 1.8],
  ...(s
    ? [
        [corner1[1], 1.8],
        [afterTurn[1], 1.8],
      ]
    : []),
  [baseEdge[s], 0],
  [corner2[s], 0],
  [bottom[s], 0],
]);
const neck = (run + margin) / total,
  mid = 1 - half / total,
  lip = margin / total;
const elbow = (i = 0, k = i) => [
  [neck + i, k],
  [1 - i, k],
  [1 - i, 1 - i],
  [k, 1 - i],
  [k, neck + i],
  [neck + i, neck + i],
];
const ring = (sections) => [
  ...sections.map((s) => s[0]),
  ...sections.map((s) => s[1]).reverse(),
];
const outline = (parts) => ({ points: ring(parts), holes: [] });
const upperParts = [top, corner1, shaftEnd];
const lowerParts = [shaftStart, corner1, corner2, bottom];
export const sportsGallery = {
  upper: outline(upperParts),
  lower: outline(lowerParts),
  plan: outline([top, corner1, corner2, bottom]),
  // Physical decks end exactly where the modeled flight begins. Plan
  // footprints overlap at the stairs so both plans can host the same symbol.
  topDeck: outline([top, topEdge]),
  baseDeck: outline([baseEdge, corner2, bottom]),
  rails,
  topLanding,
  bottomLanding,
  first,
  second,
  frame: {
    origin: plus(shaftStart[0], across, -run - margin),
    axisU: across,
    axisV: forward,
    size: [total, total],
  },
  center: first,
};
const wallMatches = (w, m) =>
  w.source === "source-svg-boundary" &&
  ((near(w.a, m.a) && near(w.b, m.b)) || (near(w.a, m.b) && near(w.b, m.a)));
const boundaryIndex = (polygon, m) =>
  polygon.points.findIndex(
    (a, i) =>
      near(a, m.a) &&
      near(polygon.points[(i + 1) % polygon.points.length], m.b),
  );
function matches(floor, m) {
  if (
    floor?.campusId !== "v-78" ||
    floor.units !== "meters" ||
    floor.source?.svgSha256 !== m.sha ||
    (m === upper && floor.buildingLevels?.Д !== 2)
  )
    return false;
  const area = floor.polygons?.find((p) => p.id === m.ref.sourceArea.id);
  const portal = m.ref.portals[0];
  return (
    area?.kind === "unclassified" &&
    area.holes?.length === 0 &&
    area.points?.length === m.ref.sourceArea.points.length &&
    area.points.every((p, i) => near(p, m.ref.sourceArea.points[i])) &&
    [floor.footprints, floor.exteriorFootprints].every(
      (rings) => rings?.filter((p) => boundaryIndex(p, m) >= 0).length === 1,
    ) &&
    floor.walls?.filter((w) => wallMatches(w, m)).length === 1 &&
    [floor.markers, floor.transitions].every((items) => {
      const list = items?.filter((p) => p.id === SPORTS_EDGE);
      const p = list?.[0];
      return (
        list?.length === 1 &&
        p.kind === "stairs" &&
        p.source === "source-navigation-graph" &&
        p.confidence === "source-graph" &&
        p.sourceId === portal.sourceTransitionId &&
        p.targetFloorId === portal.targetFloorId &&
        near(p.position, portal.position) &&
        near(p.targetPosition, portal.targetPosition)
      );
    })
  );
}

const originals = new WeakMap();
// Splice into the exact source side, avoiding both a slab across the doorway
// and numerical ambiguity in a union of collinear, nearly touching edges.
function extend(polygon, m) {
  const i = boundaryIndex(polygon, m);
  if (i < 0) return polygon;
  const outline =
    m === upper ? sportsGallery.upper.points : sportsGallery.lower.points;
  const perimeter = [...outline].reverse();
  const start = perimeter.indexOf(m === upper ? top[1] : bottom[0]);
  const points = [
    ...polygon.points.slice(0, i + 1),
    ...perimeter.slice(start),
    ...perimeter.slice(0, start),
    ...polygon.points.slice(i + 1),
  ];
  return { ...polygon, points, sportsBase: polygon };
}

// Treat the unlabelled vestibule and gallery as a single walking surface at
// this open threshold only. Walls, stair openings and holes remain obstacles.
export function sportsTrackingAreas(floor) {
  const areas = floor.polygons;
  if (!floor.sportsPassage) return areas;
  const end = floor.id === D_PLAN ? upper : lower;
  return areas
    .filter((p) => p.id !== floor.sportsPassage.id)
    .map((p) => (p.id === end.ref.sourceArea.id ? extend(p, end) : p));
}

function galleryView(floor, m) {
  const isUpper = m === upper;
  const [left, rightSide] = isUpper ? top : bottom;
  const shape = isUpper ? sportsGallery.upper : sportsGallery.lower;
  const corridor = {
    ...shape,
    id: floor.id + "-sports-gallery",
    kind: "corridor",
    building: isUpper ? "Д" : null,
    label: null,
    center: isUpper ? along(4) : second,
    confidence: "schematic",
    sourceGeometry: "sports-gallery",
    exteriorEligible: true,
  };
  // Preserve the jambs. Only the two exact blank boundary spans open.
  const walls = floor.walls.filter((w) => !wallMatches(w, m));
  const add = (a, b, part = "rail") =>
    walls.push({
      a,
      b,
      source: "sports-gallery",
      part,
      confidence: "schematic",
    });
  add(m.a, isUpper ? rightSide : left, "jamb");
  add(m.b, isUpper ? left : rightSide, "jamb");
  for (const [i, p] of shape.points.entries()) {
    const b = shape.points[(i + 1) % shape.points.length];
    if (!((p === left && b === rightSide) || (p === rightSide && b === left)))
      add(
        p,
        b,
        (
          isUpper
            ? i === shape.points.length / 2 - 1
            : i === shape.points.length - 1
        )
          ? "cap"
          : "rail",
      );
  }
  const view = {
    ...floor,
    sportsPassage: corridor,
    walls,
    polygons: [...floor.polygons, corridor],
    footprints: floor.footprints.map((p) => extend(p, m)),
    exteriorFootprints: floor.exteriorFootprints.map((p) => extend(p, m)),
  };
  originals.set(view, floor);
  return view;
}

// Require both sides of the same version. Never attach a floating half to a
// changed source file or reinterpret a different campus's level numbering.
export function withSportsPassageFloors(floors) {
  const [d, sport] = plans.map((id) => floors.find((f) => f.id === id));
  if (!matches(d, upper) || !matches(sport, lower)) return floors;
  return floors.map((f) =>
    f === d
      ? galleryView(f, upper)
      : f === sport
        ? galleryView(withSportsJunction(f), lower)
        : f,
  );
}

// Workers receive the unmodified JSON plans. A point on a deck can start
// a route only if both ends of this exact passage are still present.
const pinFloors = new WeakMap();
export function sportsPinFloor(source, walkingFloors) {
  if (
    !source ||
    source.sportsPassage ||
    !plans.includes(source.id) ||
    !walkingFloors?.length
  )
    return source;
  const peer = walkingFloors.find(
    (f) => plans.includes(f.id) && f.id !== source.id,
  );
  if (!peer) return source;
  // Keep the derived plan stable for the surface guard while a pin moves.
  // Replacing either immutable plan must trigger the paired checks again.
  const cached = pinFloors.get(source);
  if (cached?.peer === peer) return cached.floor;
  const floor = withSportsPassageFloors([source, peer])[0];
  if (floor !== source) pinFloors.set(source, { peer, floor });
  return floor;
}

export function sportsPinDeck(floor) {
  return floor.id === D_PLAN ? sportsGallery.topDeck : sportsGallery.baseDeck;
}

// Split only the requested approach in a temporary graph. Both original
// stair IDs and the blocked-edge check for 20718 remain authoritative.
// The portal's saved position must still resolve old stair bookmarks.
export function withSportsPinGraph(graph, floor) {
  const end = floor.id === D_PLAN ? upper : lower;
  const portal = graph.nodes.find((n) => n.id === end.nodeId);
  const crossing = graph.edges.find((e) => e.id === SPORTS_EDGE);
  if (
    !graph.sportsJunction ||
    !floor.sportsPassage ||
    portal?.galleryLanding ||
    portal?.kind !== "stairs" ||
    portal.areaId !== end.ref.sourceArea.id ||
    portal.floorId !== end.floorId ||
    !near(originalPoint(portal), end.ref.portals[0].position) ||
    !crossing?.eligible ||
    crossing.kind !== "stairs" ||
    crossing.sourceId !== upper.ref.portals[0].sourceTransitionId ||
    crossing.from !== upper.nodeId ||
    crossing.to !== lower.nodeId
  )
    return graph;
  const areaId = floor.sportsPassage.id;
  const head = {
    ...portal,
    id: portal.id + ":gallery:0",
    kind: "waypoint",
    sportsPassage: true,
  };
  const positions =
    end === upper
      ? [end.center, topLanding]
      : [end.center, second, bottomLanding];
  const walk = positions.map((position, i) => ({
    ...head,
    id: portal.id + ":gallery:" + (i + 1),
    areaId,
    position,
    building: floor.sportsPassage.building,
    physicalLevel: end === upper ? 2 : null,
  }));
  const landing = walk.pop();
  const chain = [head, ...walk, { ...landing, id: portal.id }];
  const links = chain.slice(1).map((b, i) => {
    const a = chain[i],
      meters = Math.hypot(...plus(a.position, b.position, -1));
    return {
      id: head.id + ":walk:" + i,
      kind: "corridor",
      bidirectional: true,
      eligible: true,
      from: a.id,
      to: b.id,
      cost: meters,
      distanceMeters: meters,
      ephemeral: true,
      source: "sports-gallery-walk",
      confidence: "schematic",
    };
  });
  const redirected = graph.edges.map((e) => {
    if (e.kind !== "corridor") return e;
    if (e.to === portal.id) return { ...e, to: head.id };
    if (e.from === portal.id) return { ...e, from: head.id };
    return e;
  });
  return {
    ...graph,
    nodes: [
      ...graph.nodes.map((n) =>
        n === portal
          ? { ...n, galleryLanding: { ...landing, id: portal.id } }
          : n,
      ),
      head,
      ...walk,
    ],
    edges: [...redirected, ...links],
  };
}

export function sportsScopeFloor(floor, building) {
  // The lower corridor belongs to the sports hall, not to the cutaway of Д1.
  return !building || (building === "Д" && floor.id === D_PLAN)
    ? floor
    : originals.get(floor) || floor;
}

export function sportsStairLayout(layout, floor) {
  const upperSide = floor.id === D_PLAN;
  const end = upperSide ? upper : lower;
  if (!floor.sportsPassage || layout.id !== end.ref.layoutId)
    return sportsHallStair(layout, floor);
  const note =
    "Пройдите между Д-225 и Д-201 по коридору с окнами. Спуститесь по лестнице и продолжайте по крытому переходу до холла спорткомплекса. Поворот и положение площадки показаны условно.";
  const base = upperSide ? -1 : 0;
  const flight = (from, to, n) => ({
    ...layout.flights[0],
    from,
    to,
    widthFraction: (2 * half - 0.15) / total,
    baseFraction: base + n,
    topFraction: base + n + 0.5,
  });
  return {
    ...layout,
    label: upperSide ? "Спуск к спорткомплексу" : "Подъём к корпусу Д",
    destinationLabel: upperSide ? "К спорткомплексу" : "К корпусу Д",
    pairedLayoutId: (upperSide ? lower : upper).ref.layoutId,
    center: sportsGallery.center,
    geometryCenter: sportsGallery.center,
    frame: sportsGallery.frame,
    fitAreaId: floor.sportsPassage.id,
    sourcePolygonIds: [floor.sportsPassage.id],
    geometrySource: "sports-gallery",
    geometryEvidence: "user-report-and-osm-15691041",
    placementStatus: "schematic-in-gallery",
    levelRoleSource: "user-confirmed-descent",
    note,
    evidence: { ...layout.evidence, description: note },
    verticalRise: 3.6,
    focusDirectionLocal: [-0.85, 1.3, -0.6],
    footprint: elbow(),
    // Marker matching must still use the small source vestibule at
    // this end of edge 20718, not the new stair geometry at the bend.
    containerAreaId: end.ref.sourceArea.id,
    shape: "quarter-turn-with-landing",
    flights: [
      flight([lip, mid], [neck, mid], 0),
      flight([mid, neck], [mid, lip], 0.5),
    ],
    landings: [
      {
        points: [
          [neck, neck],
          [1, neck],
          [1, 1],
          [neck, 1],
        ],
        elevationFraction: base + 0.5,
      },
    ],
    routeLanding: [[mid, mid]],
    ...(upperSide ? { displayCutoutFootprints: [elbow(0.014, lip)] } : {}),
  };
}

// Expand just the displayed polyline. Dijkstra, its costs, graphNodes, edges
// and the manual floor handoff still refer to the original single crossing.
export function sportsWalkingNodes(graph, nodes, edges, floors) {
  if (
    graph.campusId !== "v-78" ||
    !floors?.length ||
    !nodes.some(
      (n) =>
        n.kind === "stairs" &&
        (n.id === upper.nodeId || n.id === lower.nodeId || atHallStair(n)),
    )
  )
    return nodes;
  const edge = edges.find((e) => e.id === SPORTS_EDGE);
  if (
    edge &&
    (edge.kind !== "stairs" ||
      edge.sourceId !== upper.ref.portals[0].sourceTransitionId ||
      edge.from !== upper.nodeId ||
      edge.to !== lower.nodeId)
  )
    return nodes;
  const endpoints = [upper, lower];
  for (const end of endpoints) {
    const floor = floors.find((f) => f.id === end.floorId);
    if (!(floor?.sportsPassage || matches(floor, end))) return nodes;
    const node = nodes.find((n) => n.id === end.nodeId);
    if (
      (!node && edge) ||
      (node &&
        (node.floorId !== end.floorId ||
          node.kind !== "stairs" ||
          node.areaId !== end.ref.sourceArea.id ||
          !near(originalPoint(node), end.ref.portals[0].position)))
    )
      return nodes;
  }
  const dStair = edges.find(
    (e) =>
      e.id === "v-78:edge:20724" &&
      e.sourceId === "tr-31JYFRXLN" &&
      e.kind === "stairs",
  );
  const galleryNodes = nodes.flatMap((node, i) => {
    // Source portals on the approach have no building. Use the actual
    // numbering of Д only at its matching stair, not on the shared floor.
    if (dStair && (dStair.from === node.id || dStair.to === node.id)) {
      const level = floors.find((f) => f.id === node.floorId)?.buildingLevels
        ?.Д;
      if (level === 2 || level === 3)
        return [{ ...node, building: "Д", physicalLevel: level }];
    }
    const end = endpoints.find((m) => m.nodeId === node.id);
    if (!end) return [node];
    const down = end === upper;
    const other = down ? lower : upper;
    const arriving = nodes[i - 1]?.id === other.nodeId;
    const departing = nodes[i + 1]?.id === other.nodeId;
    if (!arriving && !departing && i !== 0 && i !== nodes.length - 1)
      return [node];
    const landing = {
      ...node,
      position: down ? topLanding : bottomLanding,
      sourcePosition: originalPoint(node),
      areaId: node.floorId + "-sports-gallery",
      sportsPassage: true,
      passageWalk: down
        ? "Идите по переходу к Д-201 и Д-225"
        : "Идите по коридору к спорткомплексу",
    };
    if (
      node.galleryLanding ||
      (departing && i === 0) ||
      (arriving && i === nodes.length - 1)
    )
      return [landing];
    const waypoints = down
      ? [node.position, end.center]
      : [node.position, end.center, second];
    const towardStair = departing || (i > 0 && !arriving);
    const leg = waypoints.map((position, j) => ({
      ...node,
      id: node.id + ":gallery:" + j,
      kind: "waypoint",
      position,
      areaId: j ? landing.areaId : node.areaId,
      sportsPassage: true,
      ...(j === 1 && towardStair
        ? {
            passageInstruction: down
              ? "Пройдите мимо Д-225 и Д-201 по коридору с окнами"
              : "Идите по переходу к корпусу Д",
          }
        : {}),
    }));
    leg.push(landing);
    return towardStair ? leg : leg.reverse();
  });
  return graph.sportsLandings
    ? sportsHallWalkingNodes(galleryNodes, edges)
    : galleryNodes;
}

export function sportsTransition(node) {
  const down = node.floorId === D_PLAN;
  return {
    label: down
      ? "Спуститесь по лестнице в переходе к спорткомплексу"
      : "Поднимитесь по лестнице в переходе к корпусу Д",
    destinationLabel: down ? "К спорткомплексу" : "К корпусу Д",
    mapLabel: down ? "↓ К спорткомплексу" : "↑ К корпусу Д",
    arrivalLabel: down ? "Из корпуса Д" : "Из спорткомплекса",
    geometryStatus: "schematic-gallery",
  };
}
