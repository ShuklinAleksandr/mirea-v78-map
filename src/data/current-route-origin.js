import {
  withSportsJunction,
  withSportsComplexGraph,
} from "./sports-complex.js";
import {
  sportsPinDeck,
  sportsPinFloor,
  withSportsPinGraph,
} from "./sports-passage.js";
import { withPirogovskayaPlan } from "./pirogovskaya-navigation.js";
import { isCurrentUserLocation } from "./user-location.js";
import { getStairWalkingBarriers } from "../map/stairs.js";
import { getObservedFloorView } from "../map/hall-adjacency.js";
import { getEntranceLayout } from "../map/entrance-layout.js";
import { interiorClearances } from "./v78-hall-layout.js";
import { hallWalkingNodes } from "./v78-hall-clearance.js";
import { withLibraryPassageFloor } from "./library-passage.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import {
  currentStairBarriers,
  getStairBlockedEdges,
} from "./stair-partition-routing.js";
import {
  routeTrackingMatchRadius,
  ROUTE_TRACKING_MAX_ACCURACY_METERS,
  ROUTE_TRACKING_MAX_AGE_MS,
} from "./route-tracking.js";
import { isRouteTrackingConnectorClear } from "./route-tracking-surface.js";

const EPS = 1e-7;
const finitePoint = (p) =>
  Array.isArray(p) && p.length >= 2 && p.slice(0, 2).every(Number.isFinite);
const failure = (code, message) => ({ ok: false, code, message });
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cross = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const ringEdges = (ring) =>
  ring.map((a, i) => [a, ring[(i + 1) % ring.length]]);
function onSegment(p, a, b) {
  return (
    Math.abs(cross(a, b, p)) <= EPS &&
    p[0] >= Math.min(a[0], b[0]) - EPS &&
    p[0] <= Math.max(a[0], b[0]) + EPS &&
    p[1] >= Math.min(a[1], b[1]) - EPS &&
    p[1] <= Math.max(a[1], b[1]) + EPS
  );
}
function intersects(a, b, c, d) {
  const x = cross(a, b, c),
    y = cross(a, b, d),
    z = cross(c, d, a),
    w = cross(c, d, b);
  return (
    (((x > EPS && y < -EPS) || (x < -EPS && y > EPS)) &&
      ((z > EPS && w < -EPS) || (z < -EPS && w > EPS))) ||
    onSegment(a, c, d) ||
    onSegment(b, c, d) ||
    onSegment(c, a, b) ||
    onSegment(d, a, b)
  );
}
function inRing(p, ring) {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  let inside = false;
  for (const [a, b] of ringEdges(ring)) {
    if (onSegment(p, a, b)) return false;
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
function inside(p, area) {
  return (
    inRing(p, area.points) &&
    !(area.holes || []).some(
      (h) => inRing(p, h) || ringEdges(h).some(([a, b]) => onSegment(p, a, b)),
    )
  );
}
/** A temporary endpoint is a snapshot selected by the user, not a catalogue room. */
export function makeCurrentRouteEndpoint(
  location,
  { now = Date.now(), snapToRoute = false, viewFloor, campusId } = {},
) {
  if (!isCurrentUserLocation(location, now))
    return failure(
      "location-unavailable",
      "Получите свежую геопозицию или уточните своё место на карте.",
    );
  snapToRoute = snapToRoute && location.source === "gps";
  if (snapToRoute) {
    if (
      (campusId && location.campusId !== campusId) ||
      (location.status && location.status !== "inside") ||
      location.timestamp > now + 2_000 ||
      now - location.timestamp > ROUTE_TRACKING_MAX_AGE_MS ||
      !Number.isFinite(location.accuracyMeters) ||
      location.accuracyMeters <= 0 ||
      location.accuracyMeters > ROUTE_TRACKING_MAX_ACCURACY_METERS
    )
      return failure(
        "location-unreliable",
        "Ждём более точную геопозицию. Попробуйте «От меня» ещё раз после обновления точки.",
      );
    if (!location.floorId && viewFloor?.id) {
      location = {
        ...location,
        floorId: viewFloor.id,
        building: null,
        physicalLevel: null,
        floorEvidence: "manual-view-selection",
      };
    }
  }
  if (
    !location.campusId ||
    !location.floorId ||
    !finitePoint(location.point) ||
    (location.source === "gps" &&
      !["manual", "manual-view-selection"].includes(location.floorEvidence))
  )
    return failure(
      "location-floor-unknown",
      snapToRoute
        ? "Откройте план этажа, на котором вы сейчас, и нажмите «От меня»."
        : "Откройте свой этаж и уточните точку на плане, чтобы начать маршрут.",
    );
  return {
    ok: true,
    endpoint: {
      kind: "user-location",
      campusId: location.campusId,
      floorId: location.floorId,
      label: "Моё местоположение",
      selectedAt: now,
      ...(snapToRoute ? { snapToRoute: true } : {}),
      location: { ...location, point: location.point.slice(0, 2) },
    },
  };
}

/** Exact source-area containment plus a fully visible local connector. No
 * nearest-room assignment and no interpolation through a wall, hole or door. */
export function attachCurrentRouteEndpoint(
  graph,
  endpoint,
  sourceFloor,
  key = "from",
  blockedEdgeIds = [],
  walkingFloors = [],
) {
  if (endpoint?.kind !== "user-location") return { ok: true, graph, endpoint };
  const selected = makeCurrentRouteEndpoint(endpoint.location, {
    now: endpoint.selectedAt,
    snapToRoute: endpoint.snapToRoute,
  });
  if (!selected.ok) return selected;
  const location = endpoint.location;
  const snapToRoute = selected.endpoint.snapToRoute;
  const noAttachment = (code, message) =>
    snapToRoute
      ? failure(
          "location-snap-unavailable",
          "Рядом с точкой GPS на выбранном этаже нет подтверждённого прохода. Проверьте этаж или выберите начало маршрута.",
        )
      : failure(code, message);
  if (
    sourceFloor?.id !== location.floorId ||
    sourceFloor.campusId !== graph.campusId ||
    location.campusId !== graph.campusId
  )
    return noAttachment(
      "location-floor-unavailable",
      "Для этой точки не найден выбранный план этажа. Уточните своё место.",
    );
  if (graph.units === "map-units" && (snapToRoute || location.source === "gps"))
    return failure(
      "location-schematic",
      "На этой схеме место нужно отметить вручную. Выберите точку в коридоре.",
    );
  sourceFloor = sportsPinFloor(sourceFloor, walkingFloors);
  const floor = withPirogovskayaPlan(
    withLibraryPassageFloor(
      getObservedFloorView(withSportsJunction(sourceFloor)),
    ),
  );
  const walkAreas =
    floor.hasPirogovskayaPassages && graph.floors?.[floor.id]?.walkAreas;
  if (
    !walkAreas &&
    floor.footprints?.length &&
    !floor.footprints.some((p) => inside(location.point, p))
  )
    return noAttachment(
      "location-area-unavailable",
      "Точка находится вне пола выбранного плана. Уточните её на карте.",
    );
  const areas = (walkAreas || floor.polygons || []).filter((p) =>
    inside(location.point, p),
  );
  if (areas.length !== 1)
    return noAttachment(
      "location-area-unavailable",
      walkAreas
        ? "Выберите место внутри коридора или холла. Для аудитории воспользуйтесь поиском."
        : "Отметьте точное место внутри коридора, холла или помещения на плане.",
    );
  const area = areas[0];
  const onGallery = Boolean(
    floor.sportsPassage && floor.sportsPassage.id === area.id,
  );
  if (
    ["stairs", "elevator", "lift"].includes(area.kind) ||
    (onGallery && !inside(location.point, sportsPinDeck(floor)))
  )
    return noAttachment(
      "location-on-transition",
      "Начните маршрут с площадки или коридора рядом с лестницей.",
    );
  if (
    (area.building &&
      location.building &&
      area.building !== location.building) ||
    (area.building &&
      Number.isFinite(location.physicalLevel) &&
      floor.buildingLevels?.[area.building] !== location.physicalLevel)
  )
    return noAttachment(
      "location-context-mismatch",
      "Точка находится в другом корпусе или на другом физическом этаже. Уточните её на плане.",
    );
  const areaId =
    area.sourcePolygonId || area.sourceAreaId || area.roomId || area.id;
  // A meeting point is deliberately more restrictive than a manual start.
  // Repeat this check when building the route, even after a valid preview.
  if (
    endpoint.mapPin &&
    (!["circulation", "corridor", "unclassified", "hall"].includes(area.kind) ||
      area.roomId ||
      (graph.rooms[areaId] &&
        !(
          floor.tHall &&
          graph.tHall &&
          area.corridorAnchor &&
          graph.rooms[areaId].corridorAnchor
        )) ||
      (endpoint.areaId && areaId !== endpoint.areaId))
  )
    return failure(
      "destination-not-public",
      "Выберите точку в коридоре или холле.",
    );
  const boundaries = [area.points, ...(area.holes || [])].flatMap(ringEdges);
  const barriers = [...(floor.walls || []), ...(floor.doors || [])].filter(
    (b) => finitePoint(b.a) && finitePoint(b.b),
  );
  if (
    barriers.some((barrier) => onSegment(location.point, barrier.a, barrier.b))
  )
    return noAttachment(
      "location-connector-unavailable",
      "Точка находится на стене или границе двери. Отметьте место внутри прохода.",
    );
  const protectedAreas = (floor.polygons || []).filter(
    (p) => p !== area && ["stairs", "elevator", "lift"].includes(p.kind),
  );
  // Endpoint connectors are never straightened. Check the same furniture as
  // the walking path here, including when a pin is reused as the origin.
  const furniture = [
    ...interiorClearances(floor),
    ...(getEntranceLayout(sourceFloor)?.furnitureFootprints || []).map(
      (points) => ({ points }),
    ),
  ];
  if (furniture.some((p) => inside(location.point, p)))
    return noAttachment(
      "location-connector-unavailable",
      "Выберите свободное место в проходе рядом с мебелью.",
    );
  protectedAreas.push(
    ...getStairWalkingBarriers(floor),
    ...currentStairBarriers(graph).filter(
      (region) =>
        region.floorId === location.floorId && region.areaId === areaId,
    ),
  );
  if (protectedAreas.some((p) => inside(location.point, p)))
    return noAttachment(
      "location-connector-unavailable",
      "Выберите точку на площадке или в коридоре рядом с лестницей.",
    );
  protectedAreas.push(...furniture);
  const clear = (node) => {
    if (!inside(node.position, area)) return false;
    if (distance(location.point, node.position) < EPS) return true;
    if (
      boundaries.some(([a, b]) =>
        intersects(location.point, node.position, a, b),
      )
    )
      return false;
    if (
      barriers.some((b) => intersects(location.point, node.position, b.a, b.b))
    )
      return false;
    return !protectedAreas.some(
      (p) =>
        inside(node.position, p) ||
        ringEdges(p.points).some(([a, b]) =>
          intersects(location.point, node.position, a, b),
        ),
    );
  };
  if (onGallery)
    graph = withSportsPinGraph(withSportsComplexGraph(graph), floor);
  // Project the pin onto the same segment it will walk. Otherwise the
  // two halves of a split edge use the old diagonal behind the seats
  // and a different endpoint after the route is straightened.
  const walkingNodes =
    location.floorId === "v-78-floor2"
      ? hallWalkingNodes(graph, graph.nodes)
      : graph.nodes;
  const sourceNodes = new Map(
    walkingNodes.map((node) => [node.id, node.galleryLanding ?? node]),
  );
  const blocked = new Set([
    ...blockedEdgeIds,
    ...getSurveyBlockedEdges(graph),
    ...getStairBlockedEdges(graph),
  ]);
  const candidates = [];
  const maxGap = snapToRoute ? routeTrackingMatchRadius(location) : 12;
  for (const edge of graph.edges) {
    if (
      !edge.eligible ||
      (edge.ephemeral &&
        !(onGallery && edge.source === "sports-gallery-walk")) ||
      edge.kind !== "corridor" ||
      blocked.has(edge.id) ||
      (edge.originalSourceEdgeId && blocked.has(edge.originalSourceEdgeId)) ||
      !Number.isFinite(edge.cost) ||
      edge.cost < 0
    )
      continue;
    const a = sourceNodes.get(edge.from),
      b = sourceNodes.get(edge.to);
    if (
      !a ||
      !b ||
      a.floorId !== location.floorId ||
      b.floorId !== location.floorId ||
      a.areaId !== areaId ||
      b.areaId !== areaId ||
      !finitePoint(a.position) ||
      !finitePoint(b.position)
    )
      continue;
    if (
      [a, b].some(
        (node) =>
          (node.building &&
            location.building &&
            node.building !== location.building) ||
          (Number.isFinite(node.physicalLevel) &&
            Number.isFinite(location.physicalLevel) &&
            node.physicalLevel !== location.physicalLevel),
      )
    )
      continue;
    const dx = b.position[0] - a.position[0],
      dy = b.position[1] - a.position[1],
      square = dx * dx + dy * dy;
    if (square < EPS * EPS) continue;
    const fraction = Math.max(
      0,
      Math.min(
        1,
        ((location.point[0] - a.position[0]) * dx +
          (location.point[1] - a.position[1]) * dy) /
          square,
      ),
    );
    const position = [
      a.position[0] + fraction * dx,
      a.position[1] + fraction * dy,
    ];
    const gap = distance(location.point, position);
    if (
      gap <= maxGap &&
      clear({ position }) &&
      (!snapToRoute ||
        isRouteTrackingConnectorClear(sourceFloor, location.point, position))
    )
      candidates.push({ edge, a, b, fraction, position, gap });
  }
  candidates.sort(
    (a, b) => a.gap - b.gap || a.edge.id.localeCompare(b.edge.id),
  );
  const target = candidates[0];
  if (!target)
    return noAttachment(
      "location-connector-unavailable",
      "Из этой точки нет проверенного короткого выхода к графу. Уточните место ближе к известному проходу.",
    );
  const id = `user-location:${key}`,
    nodeId = `${id}:snapshot`,
    projectionId = `${id}:source-projection`;
  const node = {
    id: nodeId,
    position: location.point.slice(0, 2),
    floorId: location.floorId,
    areaId,
    roomId: null,
    kind: "waypoint",
    building:
      area.building ||
      location.building ||
      (walkAreas && target.a.building === target.b.building
        ? target.a.building
        : null),
    physicalLevel:
      location.physicalLevel ??
      floor.buildingLevels?.[area.building] ??
      (walkAreas ? floor.level : null),
    sourceLevel: floor.level,
    endpointKind: "user-location",
  };
  const projection = {
    ...node,
    id: projectionId,
    position: target.position,
    sourceEdgeId: target.edge.id,
    sourceFraction: target.fraction,
    endpointKind: snapToRoute ? "user-location" : "source-edge-projection",
  };
  const connector = {
    id: `${id}:connector`,
    from: nodeId,
    to: projectionId,
    kind: "corridor",
    eligible: true,
    bidirectional: true,
    cost: target.gap,
    distanceMeters: graph.units === "meters" ? target.gap : null,
    source: "validated-local-user-connector",
    ephemeral: true,
    areaId,
  };
  const partial = (from, to, fraction, suffix) => ({
    ...target.edge,
    id: `${id}:partial:${suffix}`,
    from,
    to,
    cost: target.edge.cost * fraction,
    distanceMeters: Number.isFinite(target.edge.distanceMeters)
      ? target.edge.distanceMeters * fraction
      : null,
    source: "source-edge-partial",
    originalSourceEdgeId: target.edge.id,
    ephemeral: true,
  });
  const connectors = [
    ...(snapToRoute ? [] : [connector]),
    partial(target.a.id, projectionId, target.fraction, "before"),
    partial(projectionId, target.b.id, 1 - target.fraction, "after"),
  ];
  // Both snapshots may lie inside the same source edge. Join their
  // projections along that edge, preserving its direction and cost.
  const other = graph.nodes.find(
    (item) =>
      item.sourceEdgeId === target.edge.id &&
      Number.isFinite(item.sourceFraction),
  );
  if (other) {
    const delta = target.fraction - other.sourceFraction;
    connectors.push({
      ...partial(
        delta >= 0 ? other.id : projectionId,
        delta >= 0 ? projectionId : other.id,
        Math.abs(delta),
        "between",
      ),
      bidirectional: target.edge.bidirectional || delta === 0,
    });
  }
  const record = {
    nodeId: snapToRoute ? projectionId : nodeId,
    label: endpoint.label,
    kind: "circulation",
    floorId: location.floorId,
    building: node.building,
    physicalLevel: node.physicalLevel,
    originAreaId: areaId,
    endpointKind: "user-location",
  };
  return {
    ok: true,
    ...(endpoint.mapPin && {
      areaId,
      projection: target.position,
      gap: target.gap,
    }),
    graph: {
      ...graph,
      nodes: [...graph.nodes, ...(snapToRoute ? [] : [node]), projection],
      edges: [...graph.edges, ...connectors],
      rooms: { ...graph.rooms, [id]: record },
    },
    endpoint: { ...endpoint, id },
    connectorIds: connectors.map((e) => e.id),
  };
}
