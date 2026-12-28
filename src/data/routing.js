import {
  withIndustryAccess,
  industryDirections,
  industryArrival,
} from "./g201.js";
import { withGLabAccess, gLabArrival } from "./g-labs.js";
import {
  towerTransition,
  towerInstructions,
  towerEndpoint,
} from "./itht-towers.js";
import { towerHallEndpoint } from "./tower-breaks.js";
import { withAnalysisAccess, analysisCue } from "./o-analysis.js";
import { withOUpperAccess, oUpperCue } from "./o-upper.js";
import { withCatalysisAccess, catalysisCue } from "./catalysis.js";
import { withComputersAccess, computersCue } from "./o-computers.js";
import { withTPairAccess, tPairCue } from "./t-pair.js";
import { instrumentCue } from "./stromynka-instruments.js";
import { electronicsCue } from "./stromynka-electronics.js";
import { forensicCue } from "./stromynka-399.js";
import { withClassAccess, classCue } from "./stromynka-classes.js";
import { withVrBayAccess, vrBayCue } from "./stromynka-vr.js";
import { withPrinterAccess } from "./stromynka-printers.js";
import { withSLabAccess, sLabCue } from "./stromynka-labs.js";
import {
  fromStromynkaGates,
  otherStromynkaStair,
  withStromynkaAccess,
  stromynkaTransition,
  stromynkaInstructions,
} from "./stromynka-towers.js";
import {
  withParadeAccess,
  paradeTransition,
  paradeEndpoint,
  paradeStart,
  paradeWalk,
} from "./stromynka-main.js";
import { adminCue } from "./stromynka-gallery.js";
import {
  sectionEndpoint,
  withCorridorEndpoints,
} from "./corridor-approaches.js";
import { iCorridorEndpoint } from "./i-corridor-landmarks.js";
import { withBioAccess, bioEndpoint } from "./t119.js";
import { withPhysicalAccess, physicalCue } from "./o-physical.js";
import { withOLabAccess, oLabCue } from "./o-labs.js";
import { altairArrival, sectionDirections } from "./altair-rooms.js";
import { withAltairAccess, altairTurn } from "./altair.js";
import { withKClassesAccess } from "./k-classes.js";
import { galleryArrival } from "./k-gallery.js";
import { approachDirections } from "./k-approaches.js";
import {
  withRGalleryAccess,
  rArrival,
  rDirections,
  rStart,
} from "./r-gallery.js";
import { withT310Access } from "./t310.js";
import { withTCorridorAccess, tSuiteDirections } from "./t-corridor.js";
import { withMuseumAisles, museumArrival } from "./itht-museum.js";
import {
  withKVestibule,
  kWalkNodes,
  kTransition,
  kInstructions,
} from "./k-vestibule.js";
import {
  withEntranceSteps,
  entranceStepTransition,
  entranceTurn,
  entranceWalk,
} from "./entrance-steps.js";
import {
  withIMainAccess,
  iMainTransition,
  iLandingTurn,
  iVestibuleTurn,
  iMainWalk,
  iUnderpassCue,
} from "./i-main-stair.js";
import { withCyberVestibuleAccess } from "./cyber-entrance.js";
import {
  withCosmosAccess,
  cosmosOptions,
  cosmosArrival,
  cosmosDirections,
} from "./cosmos.js";
import { withVrLocations, vrObservation, techCentre } from "./vr-places.js";
import {
  withLectureSteps,
  lectureStepDirections,
  backStairLabel,
} from "./lecture-wing.js";
import { withAStairAccess } from "./a-stairs.js";
import {
  withObservedAccess,
  observedDoorOptions,
  suiteInstructions,
} from "./observed-doors.js";
import { withSideAccess, sideTransition } from "./side-stairs.js";
import { withLandingAccess } from "./standard-landings.js";
import { withStandardAccess, standardTransition } from "./standard-stairs.js";
import {
  withGrandAccess,
  grandTransition,
  withLowerHallAccess,
  lowerHallTransition,
} from "./grand-stair.js";
import { withIitAccess, iitTransition, iitWalkingNodes } from "./iit-stair.js";
import { hallStairTransition, inSportsWing } from "./sports-stair.js";
import { sportsHallTitle, withSportsComplexGraph } from "./sports-complex.js";
import { schematicDirections } from "./schematic-directions.js";
import { buildingLabel, physicalLabel } from "./wayfinding-labels.js";
import {
  hallDirections,
  hallLanding,
  publicStop,
  withPublicStops,
} from "./hall-stops.js";
import { getJSON } from "./client.js";
import { attachCurrentRouteEndpoint } from "./current-route-origin.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import {
  withInnerApproaches,
  innerApproachDirections,
  innerRoomLabel,
} from "./inner-approaches.js";
import { entranceChain, planEntranceAccess } from "./plan-entrances.js";
import { simplifyWalkingSegment } from "./route-simplification.js";
import {
  getStairOpeningBlockedEdges,
  getStairPartitionBlockedEdges,
} from "./stair-partition-routing.js";
import { withEStairAccess, eStairTransition, eStairCue } from "./e-stair.js";
import { E_PATH, withEPath, withEPathDirections } from "./e-path.js";
import { withAIOutdoorInstructions } from "./outdoor-passage.js";
import { sportsTransition, sportsWalkingNodes } from "./sports-passage.js";
import { withLibraryPassageGraph } from "./library-passage.js";
import { withDClassAccess } from "./d-class.js";
import {
  withDigitalAccess,
  digitalOptions,
  digitalDirections,
} from "./g302.js";
import { withRadioAccess, withAssemblyAccess } from "./radio-labs.js";
import { withGeoAccess } from "./b217.js";
import { withSituationAccess } from "./situation-centre.js";
import { withLaserAccess } from "./v316.js";
import { withG322Access, g322Options, g322Directions } from "./g322-routing.js";
import { withG309Access } from "./g309.js";
import { withFirstFloorAccess } from "./v78-first-floor-routing.js";
import { sharedDoorClosures } from "./shared-openings.js";
import { wingDirections } from "./wing-passages.js";
import { hallWalkingNodes, withHallClearance } from "./v78-hall-clearance.js";
import { withLectureAccess } from "./lecture-entrances.js";
import { v86Observation } from "./vernadsky86-places.js";

import {
  stairEndpointCandidates,
  staircasePreferencePenalty,
} from "./stair-routing.js";

const prepared = new WeakMap();
const publicRoomKinds = new Set([
  "entrance",
  "circulation",
  "corridor",
  "hall",
]);
const verticalKinds = new Set(["stairs", "elevator", "lift"]);
const failure = (code, message) => ({ ok: false, code, message });
export const estimateWalkingSeconds = (horizontalMetres, transitions) =>
  horizontalMetres / 1.1 + transitions * 30;
const pointDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function withCampusAccess(graph) {
  graph = withStromynkaAccess(withParadeAccess(graph));
  graph = withT310Access(
    withTCorridorAccess(withMuseumAisles(withKVestibule(graph))),
  );
  graph = withComputersAccess(withAltairAccess(graph));
  graph = withCatalysisAccess(
    withTPairAccess(withBioAccess(withPhysicalAccess(graph))),
  );
  graph = withOLabAccess(withKClassesAccess(withRGalleryAccess(graph)));
  graph = withLectureAccess(graph);
  graph = withG309Access(graph);
  graph = withFirstFloorAccess(graph);
  graph = withHallClearance(graph);
  graph = withIitAccess(graph);
  graph = withGrandAccess(graph);
  graph = withLowerHallAccess(graph);
  graph = withStandardAccess(graph);
  graph = withLandingAccess(graph);
  graph = withSideAccess(graph);
  graph = withLectureSteps(withAStairAccess(graph));
  graph = withEntranceSteps(graph);
  graph = withIMainAccess(graph);
  graph = withEStairAccess(graph);
  graph = withEPath(graph);
  graph = withAnalysisAccess(withOUpperAccess(withInnerApproaches(graph)));
  graph = withDClassAccess(
    withClassAccess(withPrinterAccess(withSLabAccess(graph))),
  );
  graph = withCosmosAccess(withDigitalAccess(withG322Access(graph)));
  graph = withGeoAccess(withLaserAccess(graph));
  graph = withAssemblyAccess(withRadioAccess(graph));
  return withSituationAccess(
    withCyberVestibuleAccess(
      withVrLocations(
        withVrBayAccess(
          withIndustryAccess(withGLabAccess(withObservedAccess(graph))),
        ),
      ),
    ),
  );
}

/** Apply entrance observations to a copy, keeping the archived graph intact. */
export function loadRouting(campusId) {
  if (!/^(v-78|v-86|s-20|mp-1)$/.test(campusId))
    return Promise.reject(new Error("Неизвестная площадка"));
  return getJSON(`/data/routing/${campusId}.json`).then(withCampusAccess);
}

function rootOf(components, i) {
  while (components[i] !== i) {
    components[i] = components[components[i]];
    i = components[i];
  }
  return i;
}

function prepare(graph) {
  if (prepared.has(graph)) return prepared.get(graph);
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const count = graph.nodes.length;
  const indices = new Map(graph.nodes.map((node, index) => [node.id, index]));
  const adjacency = Array.from({ length: count }, () => []);
  const restrictedArea = graph.nodes.map(({ areaId }) =>
    graph.innerApproaches?.links[areaId] ||
    (graph.rooms[areaId] && !publicRoomKinds.has(graph.rooms[areaId].kind))
      ? areaId
      : null,
  );
  const components = Int32Array.from({ length: count }, (_, i) => i);
  const surveyBlockedEdges = getSurveyBlockedEdges(graph);
  const stairOpeningBlockedEdges = getStairOpeningBlockedEdges(graph);
  const stairPartitionBlockedEdges = getStairPartitionBlockedEdges(graph);
  for (const edge of graph.edges) {
    // The full-length edge remains indexed for closures. On the temporary
    // view walk its equal-cost pieces so both approaches see the same bend.
    if (
      !edge.eligible ||
      graph.subdividedCorridors?.has(edge.id) ||
      surveyBlockedEdges.has(edge.id) ||
      stairPartitionBlockedEdges.has(edge.id) ||
      stairOpeningBlockedEdges.has(edge.id) ||
      !nodes.has(edge.from) ||
      !nodes.has(edge.to) ||
      !Number.isFinite(edge.cost) ||
      edge.cost < 0
    )
      continue;
    const from = indices.get(edge.from),
      to = indices.get(edge.to);
    const penalty = staircasePreferencePenalty(graph, edge);
    adjacency[from].push({ to, edge, penalty });
    if (edge.bidirectional) adjacency[to].push({ to: from, edge, penalty });
    // Contract edges within public circulation or within one private room.
    // A route between these components can use only endpoint-room entrances.
    if (restrictedArea[from] === restrictedArea[to])
      components[rootOf(components, from)] = rootOf(components, to);
  }
  for (let i = 0; i < count; i++) components[i] = rootOf(components, i);
  const doorsByArea = new Map();
  for (let from = 0; from < count; from++) {
    for (const { to } of adjacency[from]) {
      const a = components[from],
        b = components[to];
      if (a === b) continue;
      for (const area of [restrictedArea[from], restrictedArea[to]]) {
        if (area == null) continue;
        let links = doorsByArea.get(area);
        if (!links) doorsByArea.set(area, (links = []));
        if (
          !links.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
        )
          links.push([a, b]);
      }
    }
  }
  const result = {
    nodes,
    indices,
    adjacency,
    components,
    doorsByArea,
    restrictedArea,
    edgesById: new Map(graph.edges.map((edge) => [edge.id, edge])),
    isolated: null,
    // Searches are synchronous. Reuse graph-sized arrays; the generation
    // distinguishes initialized entries without clearing them for every route.
    generation: 0,
    seen: new Uint32Array(count),
    costs: new Float64Array(count),
    previous: new Int32Array(count),
    previousEdges: new Array(count),
    surveyBlockedEdgeIds: [...surveyBlockedEdges],
    stairPartitionBlockedEdgeIds: [...stairPartitionBlockedEdges],
    stairOpeningBlockedEdgeIds: [...stairOpeningBlockedEdges],
  };
  prepared.set(graph, result);
  return result;
}

// This undirected test can reject disconnected endpoints cheaply. Every edge
// Dijkstra may use either stays in one component or occurs in an endpoint's
// connector list. Directed edges and temporary closures are enforced later.
function canReachEndpoint(index, start, target, allowedAreas) {
  const a = index.components[start],
    b = index.components[target];
  if (a === b) return true;
  // Dijkstra may leave its starting node even if it is in an unlisted area.
  if (
    index.restrictedArea[start] &&
    !allowedAreas.includes(index.restrictedArea[start])
  )
    return true;
  const links = [];
  for (const area of new Set(allowedAreas))
    if (index.doorsByArea.has(area)) links.push(...index.doorsByArea.get(area));
  const reached = new Set([a]);
  let previousSize;
  do {
    previousSize = reached.size;
    for (const [from, to] of links) {
      if (reached.has(from)) reached.add(to);
      else if (reached.has(to)) reached.add(from);
    }
  } while (!reached.has(b) && reached.size > previousSize);
  return reached.has(b);
}

/** Diagnose only a truly isolated destination in the retained source graph.
 * Rejected, directed and runtime-blocked external edges still count as source
 * exits here: their existence must not be misreported as a missing entrance.
 * Internal edges are walked undirected for this diagnostic, never for routing.
 */
function isolatedRoomComponentSize(graph, index, roomId, anchorIndex) {
  if (graph.nodes[anchorIndex].areaId !== roomId) return null;
  if (!index.isolated) {
    const count = graph.nodes.length;
    const components = Int32Array.from({ length: count }, (_, i) => i);
    const hasExit = new Uint8Array(count);
    for (const edge of graph.edges) {
      const from = index.indices.get(edge.from),
        to = index.indices.get(edge.to);
      if (
        from != null &&
        to != null &&
        graph.nodes[from].areaId === graph.nodes[to].areaId
      )
        components[rootOf(components, from)] = rootOf(components, to);
      else {
        if (from != null) hasExit[from] = 1;
        if (to != null) hasExit[to] = 1;
      }
    }
    const sizes = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const root = rootOf(components, i);
      components[i] = root;
      sizes[root]++;
      hasExit[root] |= hasExit[i];
    }
    index.isolated = Uint32Array.from(components, (root) =>
      hasExit[root] ? 0 : sizes[root],
    );
  }
  return index.isolated[anchorIndex] || null;
}

class MinHeap {
  data = [];
  push(id, cost) {
    const value = { id, cost };
    let i = this.data.length;
    this.data.push(value);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.data[parent].cost <= cost) break;
      this.data[i] = this.data[parent];
      i = parent;
    }
    this.data[i] = value;
  }
  pop() {
    const first = this.data[0];
    const last = this.data.pop();
    if (this.data.length) {
      let i = 0;
      while (i * 2 + 1 < this.data.length) {
        let child = i * 2 + 1;
        if (
          child + 1 < this.data.length &&
          this.data[child + 1].cost < this.data[child].cost
        )
          child++;
        if (this.data[child].cost >= last.cost) break;
        this.data[i] = this.data[child];
        i = child;
      }
      this.data[i] = last;
    }
    return first;
  }
}

function roomKey(graph, room) {
  const id = typeof room === "string" ? room : room?.roomId || room?.id;
  return graph.rooms[id]?.aliasOf || id;
}

function floorName(node) {
  if (node.physicalLevel != null)
    return (
      physicalLabel(node.physicalLevel).toLocaleLowerCase("ru") +
      (node.building && node.physicalLevel !== -1
        ? `, ${buildingLabel(node.building, "inline")}`
        : "")
    );
  return `уровень ${node.sourceLevel} плана`;
}

function arrivalFrom(node) {
  if (node.physicalLevel === -1) return "Из цоколя";
  if (node.physicalLevel > 0)
    return (
      (node.physicalLevel === 2 ? "Со " : "С ") +
      node.physicalLevel +
      "-го этажа"
    );
  const level = node.physicalLevel ?? node.sourceLevel;
  return level == null ? null : "С уровня " + level;
}

function doorwayPoint(a, b, room) {
  return {
    ...a,
    id: `doorway:${a.id}:${b.id}`,
    position: a.position.map((value, i) => (value + b.position[i]) / 2),
    roomId: room,
    kind: "door",
    sourceNodeIds: [a.id, b.id],
  };
}

function turnsForSegment(segment, graph) {
  const schematic = graph.status === "schematic";
  // A reviewed schematic records each bend explicitly. A doorway projection
  // immediately before a corner is not a turn, and a short dogleg has two.
  const windowSize = schematic ? 0 : 2;
  const minInterval = schematic ? 0 : 4;
  const points = segment.points;
  const cumulative = [0];
  for (let i = 1; i < points.length; i++)
    cumulative.push(
      cumulative.at(-1) + pointDistance(points[i - 1], points[i]),
    );
  const turns = [];
  let lastTurnDistance = -Infinity;
  for (let i = 1; i < points.length - 1; i++) {
    if (
      segment.nodes[i]?.approachToHall &&
      segment.nodes.some((n) => n.passageInstruction && n.approachToHall)
    )
      continue;
    if (segment.nodes[i]?.iitPart) continue;
    if (
      cumulative[i] - lastTurnDistance < minInterval &&
      !iVestibuleTurn(graph, segment, i) &&
      !altairTurn(graph, segment, i)
    )
      continue;
    let before = i - 1,
      after = i + 1;
    while (before > 0 && cumulative[i] - cumulative[before] < windowSize)
      before--;
    while (
      after < points.length - 1 &&
      cumulative[after] - cumulative[i] < windowSize
    )
      after++;
    const a = points[before],
      b = points[i],
      c = points[after];
    // A pin and its projection can differ by just a rounding error. That
    // tiny connector has no useful bearing at the start or end of a walk.
    if (
      (segment.nodes[before].endpointKind === "user-location" &&
        pointDistance(a, b) < 0.3) ||
      (segment.nodes[after].endpointKind === "user-location" &&
        pointDistance(b, c) < 0.3)
    )
      continue;
    const u = [b[0] - a[0], b[1] - a[1]],
      v = [c[0] - b[0], c[1] - b[1]];
    const angle = Math.atan2(
      u[0] * v[1] - u[1] * v[0],
      u[0] * v[0] + u[1] * v[1],
    );
    if (Math.abs(angle) < Math.PI * 0.25 || Math.abs(angle) > Math.PI * 0.9)
      continue;
    const turn = angle > 0 ? "Поверните направо" : "Поверните налево";
    turns.push({
      kind: "turn",
      direction: angle > 0 ? "right" : "left",
      text:
        iLandingTurn(graph, segment, i, turn) ||
        entranceTurn(graph, segment, i, turn),
      floorId: segment.floorId,
      position: b,
    });
    lastTurnDistance = cumulative[i];
  }
  return turns;
}

function endpointAnchors(graph, value, otherId) {
  if (value?.kind === "section-waypoint")
    return towerHallEndpoint(graph, value);
  if (
    value?.kind === "plan-landmark-point" &&
    graph.corridorEndpoints?.has(value.id)
  )
    return sectionEndpoint(graph, value);
  if (value?.kind === "plan-landmark-point")
    return graph.campusId === "s-20"
      ? paradeEndpoint(graph, value)
      : graph.campusId === "v-78"
        ? iCorridorEndpoint(graph, value)
        : bioEndpoint(graph, value);
  const id = roomKey(graph, value),
    room = graph.rooms[id];
  // Keep the map marker, spoken instructions and shared route consistent
  // with the number on the door, without renaming the original graph node.
  if (
    graph.campusId === "v-86" &&
    room &&
    value?.kind !== "plan-landmark-door"
  ) {
    if (graph.altairRooms && room.altairDoors)
      return room.altairDoors.map((t) => ({ ...room, ...t }));
    const observed = v86Observation({ ...room, id });
    if (observed?.label) return [{ ...room, label: observed.label }];
  }
  // MP-1: the archive depicts several rooms with two openings to the
  // corridor. Compare the accessible stops at both ends of a journey.
  // Never connect them through the room or convert a symbol into a door.
  if (
    graph.campusId === "mp-1" &&
    graph.status === "schematic" &&
    room &&
    value?.kind !== "plan-landmark-door"
  ) {
    if (room.suiteOptions?.length)
      return room.suiteOptions.map((option) => ({ ...room, ...option }));
    if (room.thresholds?.length)
      return room.thresholds.map((t) => ({
        ...room,
        nodeId: t.nodeId,
        threshold: t,
      }));
  }
  if (value?.kind !== "plan-landmark-door")
    return room ? [room] : stairEndpointCandidates(graph, value);
  if (!room) return [];
  const index = prepare(graph);
  const edge = index.edgesById.get(value.doorEdgeId);
  if (edge?.kind !== "door" || !edge.eligible || !edge.bidirectional) return [];
  const ends = [index.nodes.get(edge.from), index.nodes.get(edge.to)];
  const inside = ends.find((n) => n?.areaId === id);
  const outside = ends.find((n) => n && n.areaId !== id);
  const outerRoom = graph.rooms[outside?.areaId];
  if (
    !inside ||
    !outside ||
    inside.floorId !== outside.floorId ||
    (outerRoom && !publicRoomKinds.has(outerRoom.kind))
  )
    return [];
  // A traveller in a nested room approaches the same physical opening
  // from its interior. Place the terminal across the opening so the last
  // source edge is still the confirmed door, in its actual direction.
  const otherArea = graph.rooms[otherId]?.originAreaId || otherId;
  const interiorApproach = entranceChain(graph, otherArea)
    .slice(1)
    .includes(id);
  return [
    {
      ...room,
      nodeId: interiorApproach ? outside.id : inside.id,
      doorEdgeId: edge.id,
      interiorApproach,
    },
  ];
}

/**
 * Deterministic Dijkstra on validated, directed source edges.
 * Room arguments are search-index records or catalogue IDs. No nearest-node
 * attachment, straight-line fallback, real-time positioning or access claims.
 */
export function findRoute(graph, fromRoom, toRoom, options = {}) {
  graph = withSportsComplexGraph(
    withLibraryPassageGraph(withCampusAccess(graph)),
  );
  if (
    (fromRoom?.campusId && fromRoom.campusId !== graph.campusId) ||
    (toRoom?.campusId && toRoom.campusId !== graph.campusId)
  )
    return failure(
      "different-campus",
      "Между площадками нужен внешний маршрут. Выберите две точки на одной площадке.",
    );
  if (options.accessible || options.withoutStairs)
    return failure(
      "accessibility-unverified",
      "Данных о доступности проходов и лифтах недостаточно для такого маршрута.",
    );
  if (!graph.nodes?.length || graph.status === "unavailable")
    return failure(
      "graph-unavailable",
      "Для этого кампуса пока доступны только планы этажей. Найдите помещение на карте.",
    );
  options = cosmosOptions(graph, options);
  options = digitalOptions(
    graph,
    g322Options(graph, observedDoorOptions(graph, options)),
  );
  if (publicStop(fromRoom) || publicStop(toRoom))
    graph = withPublicStops(graph, options.blockedEdgeIds);
  graph = withCorridorEndpoints(graph, fromRoom, toRoom);
  for (const [key, endpoint] of [
    ["from", fromRoom],
    ["to", toRoom],
  ]) {
    if (endpoint?.kind !== "user-location") continue;
    const floor = options.floors?.find((item) => item.id === endpoint.floorId);
    const attached = attachCurrentRouteEndpoint(
      graph,
      endpoint,
      floor,
      key,
      options.blockedEdgeIds,
      options.walkingFloors,
    );
    if (!attached.ok) return attached;
    graph = attached.graph;
    if (key === "from") fromRoom = attached.endpoint;
    else toRoom = attached.endpoint;
  }
  const fromId = roomKey(graph, fromRoom);
  const toId = roomKey(graph, toRoom);
  const origins = endpointAnchors(graph, fromRoom, toId);
  const destinations = endpointAnchors(graph, toRoom, fromId);
  if (!origins?.length || !destinations?.length)
    return failure(
      "endpoint-unavailable",
      "Вход в одно из выбранных мест пока не отмечен. Выберите ближайшую аудиторию.",
    );
  if (
    (fromId === toId &&
      !(
        fromRoom?.doorEdgeId &&
        toRoom?.doorEdgeId &&
        fromRoom.doorEdgeId !== toRoom.doorEdgeId
      )) ||
    (graph.status !== "schematic" &&
      origins.some((from) =>
        destinations.some((to) => from.nodeId === to.nodeId),
      ))
  )
    return failure("same-place", "Начало и конец совпадают.");
  let best = null;
  for (const from of origins) {
    for (const to of destinations) {
      const route = routeBetweenAnchors(graph, fromId, from, toId, to, options);
      if (
        !best ||
        (route.ok &&
          (!best.ok ||
            route.diagnostics.routingCost < best.diagnostics.routingCost))
      )
        best = route;
    }
  }
  return best;
}

function routeBetweenAnchors(graph, fromId, from, toId, to, options) {
  const index = prepare(graph);
  const {
    nodes,
    indices,
    adjacency,
    restrictedArea,
    costs,
    seen,
    previous,
    previousEdges,
    surveyBlockedEdgeIds,
    stairPartitionBlockedEdgeIds,
    stairOpeningBlockedEdgeIds,
  } = index;
  const startIndexInGraph = indices.get(from.nodeId);
  const targetIndex = indices.get(to.nodeId);
  if (startIndexInGraph == null || targetIndex == null)
    return failure(
      "endpoint-unavailable",
      "На карте не отмечен проход к этой точке. Выберите ближайшую аудиторию.",
    );
  const blockedEdgeIds = sharedDoorClosures(
    index,
    new Set(options.blockedEdgeIds || []),
  );
  const hasClosures = blockedEdgeIds.size > 0;
  const preferStairs = options.preferStaircase !== false;
  const preferMain =
    preferStairs &&
    fromStromynkaGates(
      graph,
      graph.nodes[startIndexInGraph],
      graph.nodes[targetIndex],
    );
  if (index.generation === 0xffffffff) {
    seen.fill(0);
    index.generation = 0;
  }
  const generation = ++index.generation;
  const heap = new MinHeap();
  const entrances = planEntranceAccess(
    graph,
    from.originAreaId || fromId,
    to.originAreaId || toId,
  );
  if (
    canReachEndpoint(index, startIndexInGraph, targetIndex, [
      fromId,
      toId,
      from.originAreaId,
      to.originAreaId,
      ...(entrances?.parents || []),
    ])
  )
    heap.push(startIndexInGraph, 0);
  seen[startIndexInGraph] = generation;
  costs[startIndexInGraph] = 0;
  let visited = 0;
  while (heap.data.length) {
    const current = heap.pop();
    if (current.cost !== costs[current.id]) continue;
    visited++;
    if (current.id === targetIndex) break;
    for (const next of adjacency[current.id]) {
      if (
        hasClosures &&
        (blockedEdgeIds.has(next.edge.id) ||
          (next.edge.originalSourceEdgeId &&
            blockedEdgeIds.has(next.edge.originalSourceEdgeId)))
      )
        continue;
      // Enter and leave a landmark through the indicated opening, including
      // rooms with several doors. Other rooms never become transit areas.
      if (
        from.doorEdgeId &&
        current.id === startIndexInGraph &&
        next.edge.id !== from.doorEdgeId
      )
        continue;
      if (
        to.doorEdgeId &&
        next.to === targetIndex &&
        next.edge.id !== to.doorEdgeId
      )
        continue;
      // Interior approaches belong only to the selected endpoint.
      const area = restrictedArea[next.to];
      if (
        ((from.doorEdgeId && !from.interiorApproach && area === fromId) ||
          (to.doorEdgeId && !to.interiorApproach && area === toId)) &&
        next.to !== targetIndex &&
        next.to !== startIndexInGraph
      )
        continue;
      if (
        area != null &&
        area !== fromId &&
        area !== toId &&
        area !== from.originAreaId &&
        area !== to.originAreaId &&
        !entrances?.parents.has(area)
      )
        continue;
      if (
        entrances &&
        !entrances.allows(restrictedArea[current.id], area, next.edge)
      )
        continue;
      const cost =
        current.cost +
        next.edge.cost +
        (preferStairs ? next.penalty : 0) +
        (preferMain && next.edge.kind === "stairs"
          ? otherStromynkaStair(next.edge)
          : 0);
      if (cost >= (seen[next.to] === generation ? costs[next.to] : Infinity))
        continue;
      seen[next.to] = generation;
      costs[next.to] = cost;
      previous[next.to] = current.id;
      previousEdges[next.to] = next.edge;
      heap.push(next.to, cost);
    }
  }
  if (seen[targetIndex] !== generation) {
    const isolatedNodeCount = isolatedRoomComponentSize(
      graph,
      index,
      toId,
      targetIndex,
    );
    if (isolatedNodeCount != null)
      return {
        ...failure(
          "no-path",
          `Помещение есть на плане. Для «${to.label || "Без названия"}» пока нет подтверждённого входа.`,
        ),
        reason: "target-isolated-source-component",
        details: {
          targetRoomId: toId,
          targetLabel: to.label || null,
          floorId: to.floorId,
          sourceComponentNodeCount: isolatedNodeCount,
        },
      };
    return failure(
      "no-path",
      "Между этими точками на карте отмечены не все проходы. Посмотрите место на плане или выберите другую отправную точку.",
    );
  }
  const graphNodes = [];
  const edges = [];
  for (let i = targetIndex; ; i = previous[i]) {
    graphNodes.push(graph.nodes[i]);
    if (i === startIndexInGraph) break;
    edges.push(previousEdges[i]);
  }
  graphNodes.reverse();
  edges.reverse();
  // Display the route between real source doorways when available. The full
  // anchor-to-anchor chain remains accessible as graphNodes/edges for QA.
  let startIndex = 0;
  let endIndex = graphNodes.length - 1;
  let startDoor = null;
  let endDoor = null;
  for (let i = 0; i < edges.length; i++) {
    const a = graphNodes[i],
      b = graphNodes[i + 1];
    if (edges[i].kind !== "door") continue;
    if (
      from.doorEdgeId
        ? i === 0
        : !startDoor &&
          !from.corridorAnchor &&
          !from.cosmosCentre &&
          a.areaId === fromId &&
          b.areaId !== fromId &&
          !(
            from.sharedEntranceHall &&
            to.endpointKind !== "user-location" &&
            graph.rooms[b.areaId]?.entranceVia === fromId
          )
    ) {
      startDoor =
        a.areaId === fromId
          ? doorwayPoint(a, b, fromId)
          : doorwayPoint(b, a, fromId);
      startIndex = i + 1;
    }
    if (
      to.doorEdgeId
        ? i === edges.length - 1
        : !to.corridorAnchor &&
          !to.cosmosCentre &&
          b.areaId === toId &&
          a.areaId !== toId &&
          !(
            to.sharedEntranceHall &&
            from.endpointKind !== "user-location" &&
            graph.rooms[a.areaId]?.entranceVia === toId
          )
    ) {
      endDoor =
        b.areaId === toId ? doorwayPoint(b, a, toId) : doorwayPoint(a, b, toId);
      endIndex = i;
    }
  }
  let routeNodes =
    startIndex > endIndex
      ? [graphNodes[endIndex], graphNodes[startIndex]]
      : [
          ...(startDoor ? [startDoor] : []),
          ...graphNodes.slice(startIndex, endIndex + 1),
          ...(endDoor ? [endDoor] : []),
        ];
  // Adjacent rooms use the opposite sides of one physical door. Keep the
  // actual short crossing and its direction. Neighbour-room directions also
  // need the source edge to establish that each endpoint really is a door.
  if (startDoor && endDoor && startIndex === endIndex + 1) {
    for (const [i, door] of [startDoor, endDoor].entries()) {
      routeNodes[i] = {
        ...routeNodes[i],
        kind: "door",
        sourceNodeIds: door.sourceNodeIds,
        sourceDoorEdgeId: edges[endIndex].id,
      };
    }
  }
  routeNodes = iitWalkingNodes(graph, hallWalkingNodes(graph, routeNodes));
  routeNodes = kWalkNodes(graph, routeNodes);
  routeNodes = sportsWalkingNodes(
    graph,
    routeNodes,
    edges,
    options.walkingFloors,
  );
  const segments = [];
  const transitions = [];
  for (let i = 0; i < routeNodes.length; i++) {
    const node = routeNodes[i];
    const previousNode = routeNodes[i - 1];
    const transitionEdge =
      previousNode &&
      edges.find(
        (edge) =>
          verticalKinds.has(edge.kind) &&
          ((edge.from === previousNode.id && edge.to === node.id) ||
            (edge.to === previousNode.id && edge.from === node.id)),
      );
    if (
      !previousNode ||
      previousNode.floorId !== node.floorId ||
      transitionEdge
    ) {
      segments.push({ floorId: node.floorId, points: [], nodes: [] });
      if (previousNode) {
        // Do not compare a known physical floor with an unknown source level.
        // These are different numbering systems in V-78.
        const comparablePhysicalLevels =
          node.building &&
          node.building === previousNode.building &&
          node.physicalLevel != null &&
          previousNode.physicalLevel != null;
        const ascending = comparablePhysicalLevels
          ? node.physicalLevel > previousNode.physicalLevel
          : node.sourceLevel > previousNode.sourceLevel;
        const landing = hallLanding(graph, node);
        const origin = hallLanding(graph, previousNode);
        const label =
          previousNode.floorId === node.floorId
            ? "Пройдите по лестничному переходу"
            : landing
              ? `${ascending ? "Поднимитесь" : "Спуститесь"} по лестнице ${landing.to} · уровень ${node.sourceLevel}`
              : `${ascending ? "Поднимитесь" : "Спуститесь"}${previousNode.landmark ? ` по лестнице у ${previousNode.landmark}` : ""} ${node.physicalLevel === -1 ? "в" : "на"} ${floorName(node)}`;
        const fromLevel = origin?.from || arrivalFrom(previousNode);
        transitions.push({
          fromFloorId: previousNode.floorId,
          toFloorId: node.floorId,
          point: previousNode.position,
          targetPoint: node.position,
          label,
          ...(previousNode.floorId !== node.floorId && fromLevel
            ? { arrivalLabel: fromLevel }
            : {}),
          ...(landing
            ? { mapLabel: `${ascending ? "↑" : "↓"} ${landing.name}` }
            : {}),
          ...(graph.status === "schematic" && previousNode.landmark
            ? {
                mapLabel: `${ascending ? "↑" : "↓"} ${node.physicalLevel === -1 ? "Цоколь" : node.physicalLevel + " этаж"} · ${previousNode.landmark}`,
                arrivalLabel: `${fromLevel} · ${node.building}`,
              }
            : {}),
          kind: transitionEdge?.kind || "stairs",
          sourceEdgeId: transitionEdge?.id,
          ...paradeTransition(graph, transitionEdge, previousNode),
          ...stromynkaTransition(graph, transitionEdge, previousNode, node),
          ...kTransition(graph, transitionEdge, previousNode),
          ...towerTransition(graph, transitionEdge, previousNode, node),
          ...entranceStepTransition(graph, transitionEdge, previousNode),
          ...iMainTransition(graph, transitionEdge, routeNodes, i),
          ...eStairTransition(graph, transitionEdge, previousNode),
          ...sideTransition(graph, transitionEdge, previousNode),
          ...standardTransition(
            graph,
            transitionEdge,
            previousNode,
            routeNodes[i - 2],
          ),
          ...(graph.lowerHallFit
            ? lowerHallTransition(transitionEdge, previousNode)
            : {}),
          ...(graph.grandStair
            ? grandTransition(transitionEdge, previousNode)
            : {}),
          ...(graph.iitStair
            ? iitTransition(transitionEdge, previousNode, node)
            : {}),
          ...(previousNode.sportsPassage && node.sportsPassage
            ? sportsTransition(previousNode)
            : previousNode.sportsHallStair && node.sportsHallStair
              ? hallStairTransition(previousNode)
              : {}),
        });
      }
    }
    segments.at(-1).points.push(node.position);
    segments.at(-1).nodes.push(node);
  }
  if (options.walkingFloors?.length) {
    const blockedAreaIds = new Set();
    if (blockedEdgeIds.size) {
      for (const id of blockedEdgeIds) {
        const edge = index.edgesById.get(id);
        if (!edge) continue;
        blockedAreaIds.add(nodes.get(edge.from)?.areaId);
        blockedAreaIds.add(nodes.get(edge.to)?.areaId);
      }
    }
    for (const [index, segment] of segments.entries()) {
      const floor = options.walkingFloors.find(
        (plan) => plan.id === segment.floorId,
      );
      segments[index] = simplifyWalkingSegment(
        segment,
        { campusId: graph.campusId, edges, tHall: graph.tHall },
        floor,
        { blockedAreaIds },
      );
    }
  }
  let horizontalDistance = 0;
  const startLabel =
    innerRoomLabel(graph, fromId) ||
    sportsHallTitle(fromId) ||
    backStairLabel(graph, fromId) ||
    (from.endpointKind === "stairs" && towerEndpoint(graph, routeNodes[0])) ||
    from.label;
  const stairEnd =
    to.endpointKind === "stairs"
      ? towerEndpoint(graph, routeNodes.at(-1))
      : null;
  const endLabel =
    innerRoomLabel(graph, toId) ||
    sportsHallTitle(toId) ||
    backStairLabel(graph, toId) ||
    stairEnd ||
    to.label;
  const steps = [
    {
      kind: "start",
      text:
        from.label === "Главный вход"
          ? "Начните у главного входа"
          : startDoor
            ? (paradeStart(graph, fromId, routeNodes, toId) ??
              oUpperCue(graph, fromId, startDoor, true) ??
              analysisCue(graph, fromId, startDoor, true) ??
              oLabCue(graph, fromId, startDoor, true) ??
              physicalCue(graph, fromId, startDoor, true) ??
              computersCue(graph, fromId, startDoor, true) ??
              tPairCue(graph, fromId, startDoor, true) ??
              catalysisCue(graph, fromId, startDoor, true) ??
              adminCue(graph, fromId, startDoor, true) ??
              sLabCue(graph, fromId, startDoor, true) ??
              instrumentCue(graph, fromId, startDoor, true) ??
              electronicsCue(graph, fromId, startDoor, true) ??
              forensicCue(graph, fromId, startDoor, true) ??
              classCue(graph, fromId, startDoor, true) ??
              vrBayCue(graph, fromId, startDoor, true) ??
              rStart(graph, fromId) ??
              `${startLabel}. Начните у двери`)
            : `Начало пути · ${startLabel}`,
      floorId: routeNodes[0].floorId,
      position: routeNodes[0].position,
    },
  ];
  for (const [segmentIndex, segment] of segments.entries()) {
    for (let i = 1; i < segment.points.length; i++)
      horizontalDistance += pointDistance(
        segment.points[i - 1],
        segment.points[i],
      );
    const segmentSteps = [];
    const upperLanding = segment.nodes.some((n) => n.onSportsLanding);
    if (segment.points.length > 1)
      segmentSteps.push({
        kind: "walk",
        text:
          segment.nodes[0].passageWalk ||
          paradeWalk(graph, segment) ||
          iMainWalk(graph, segment) ||
          entranceWalk(graph, segment) ||
          (upperLanding ? "Из зала пройдите к лестнице" : null) ||
          (segment.nodes[0].areaId === "v-78-floor0-sports-gallery"
            ? "Идите по крытому переходу"
            : null) ||
          (graph.sportsJunction &&
          segment.floorId === "v-78-floor0" &&
          inSportsWing(segment.points[0])
            ? "Следуйте по линии на этаже раздевалок"
            : null) ||
          hallLanding(graph, segment.nodes[0])?.walk ||
          `Следуйте по выделенному пути · ${floorName(segmentIndex === 0 && from.endpointKind === "passage" ? from : segment.nodes[0])}`,
        floorId: segment.floorId,
        position: segment.points[0],
      });
    if (!upperLanding) segmentSteps.push(...turnsForSegment(segment, graph));
    for (const node of segment.nodes) {
      if (!node.passageInstruction) continue;
      segmentSteps.push({
        kind: "walk",
        floorId: node.floorId,
        position: node.position,
        text: node.passageInstruction,
      });
      segmentSteps.sort(
        (a, b) =>
          segment.points.indexOf(a.position) -
          segment.points.indexOf(b.position),
      );
    }
    iUnderpassCue(graph, segment, segmentSteps);
    eStairCue(graph, segment, segmentSteps);
    suiteInstructions(graph, segment, segmentSteps, fromId, toId);
    industryDirections(graph, segment, segmentSteps, toId);
    // The entrance staircase replaces the introductory walk. Attach
    // individual first-floor room directions after that replacement.
    kInstructions(graph, segment, segmentSteps, toId);
    innerApproachDirections(
      graph,
      segment,
      segmentSteps,
      from.endpointKind === "corridor" ? from.originAreaId || fromId : fromId,
      to.endpointKind === "corridor" ? to.originAreaId || toId : toId,
    );
    g322Directions(graph, segment, segmentSteps);
    digitalDirections(graph, segment, segmentSteps);
    cosmosDirections(graph, segment, segmentSteps);
    lectureStepDirections(graph, segment, segmentSteps);
    wingDirections(graph, segment, segmentSteps, edges);
    approachDirections(graph, segment, segmentSteps);
    tSuiteDirections(graph, segment, segmentSteps, fromId, toId);
    rDirections(graph, segment, segmentSteps);
    if (graph.campusId === "s-20")
      stromynkaInstructions(
        graph,
        segments,
        segmentSteps,
        transitions,
        segmentIndex,
      );
    if (graph.campusId === "v-86")
      towerInstructions(
        graph,
        segments,
        segmentSteps,
        transitions,
        segmentIndex,
      );
    sectionDirections(graph, segment, segmentSteps);
    steps.push(
      ...withEPathDirections(
        graph,
        segment,
        withAIOutdoorInstructions(graph, segment, segmentSteps),
      ),
    );
    const transition = transitions.find(
      (t) =>
        t.fromFloorId === segment.floorId &&
        pointDistance(t.point, segment.points.at(-1)) < 0.001,
    );
    if (transition)
      steps.push({
        kind: transition.kind,
        text: transition.label,
        floorId: transition.fromFloorId,
        targetFloorId: transition.toFloorId,
        position: transition.point,
      });
  }
  steps.push({
    kind: "arrive",
    text:
      to.kind === "entrance"
        ? `Конец пути · ${endLabel}`
        : (stairEnd ??
          (to.endpointKind === "passage" ? publicStop(toId)?.arrival : null) ??
          altairArrival(graph, toId, endDoor) ??
          museumArrival(graph, toId, endDoor) ??
          adminCue(graph, toId, endDoor) ??
          sLabCue(graph, toId, endDoor) ??
          instrumentCue(graph, toId, endDoor) ??
          electronicsCue(graph, toId, endDoor) ??
          forensicCue(graph, toId, endDoor) ??
          classCue(graph, toId, endDoor) ??
          vrBayCue(graph, toId, endDoor) ??
          gLabArrival(graph, toId, endDoor) ??
          industryArrival(graph, toId, routeNodes.at(-1), endDoor) ??
          rArrival(graph, toId, endDoor) ??
          galleryArrival(graph, toId, endDoor) ??
          oUpperCue(graph, toId, endDoor) ??
          analysisCue(graph, toId, endDoor) ??
          oLabCue(graph, toId, endDoor) ??
          physicalCue(graph, toId, endDoor) ??
          computersCue(graph, toId, endDoor) ??
          tPairCue(graph, toId, endDoor) ??
          catalysisCue(graph, toId, endDoor) ??
          innerRoomLabel(graph, toId) ??
          cosmosArrival(graph, toId) ??
          (toId === techCentre && endDoor && vrObservation({ ...to, id: toId })
            ? "А-128 · дверь по плану. На антресоли у классов низкий потолок."
            : backStairLabel(graph, toId) && endDoor
              ? endLabel + " · у двери из коридора"
              : `${endLabel}${endDoor ? " · вход в помещение" : to.endpointKind === "vending" ? " · ориентир в коридоре" : " · точка из плана"}`)),
    floorId: routeNodes.at(-1).floorId,
    position: routeNodes.at(-1).position,
  });
  const metric = graph.units === "meters";
  const result = {
    ok: true,
    campusId: graph.campusId,
    start: {
      floorId: routeNodes[0].floorId,
      point: routeNodes[0].position,
      roomId: from.endpointKind === "user-location" ? null : fromId,
      endpointKind: from.endpointKind || "place",
      label: startLabel,
    },
    end: {
      floorId: routeNodes.at(-1).floorId,
      point: routeNodes.at(-1).position,
      roomId: to.endpointKind === "user-location" ? null : toId,
      endpointKind: to.endpointKind || "place",
      label: endLabel,
    },
    nodes: segments.flatMap((segment) => segment.nodes),
    graphNodes,
    edges,
    segments,
    transitions,
    steps,
    // Unknown stair geometry does not become an invented measured distance.
    distanceMeters: metric && !transitions.length ? horizontalDistance : null,
    horizontalDistanceMeters: metric ? horizontalDistance : null,
    durationMinutes: metric
      ? Math.max(
          1,
          Math.ceil(
            estimateWalkingSeconds(horizontalDistance, transitions.length) / 60,
          ),
        )
      : null,
    durationModel:
      "Оценка: 1,1 м/с по плану и 30 секунд на лестничный переход; без учёта ожидания и ограничений.",
    distanceStatus: transitions.length
      ? "stair-length-unknown"
      : "source-plan-estimate",
    estimated: true,
    navigationMode: "manual",
    diagnostics: {
      visitedNodes: visited,
      routingCost: costs[targetIndex],
      stairPreferencePenalty: edges.reduce(
        (sum, edge) =>
          sum +
          (preferMain ? otherStromynkaStair(edge) : 0) +
          staircasePreferencePenalty(
            graph,
            edge,
            options.preferStaircase !== false,
          ),
        0,
      ),
      sourceEdges: edges.filter(
        (edge) => !edge.ephemeral || edge.originalSourceEdgeId,
      ).length,
      localConnectorIds: edges
        .filter((edge) => edge.source === "validated-local-user-connector")
        .map((edge) => edge.id),
      surveyBlockedEdgeIds,
      stairPartitionBlockedEdgeIds,
      stairOpeningBlockedEdgeIds,
    },
  };
  if (graph.ePath?.registered && graphNodes.some((n) => n.areaId === E_PATH)) {
    result.outdoorApproach = graph.ePath;
    result.durationModel =
      "Проход к Е показан примерно по схеме РТУ МИРЭА от 07.02.2026. Сверяйтесь с указателями. Время указано без ожидания на КПП.";
    if (!transitions.length) result.distanceStatus = "registered-schematic";
  }
  return graph.status === "schematic"
    ? schematicDirections(result, from, to, graph)
    : from.endpointKind === "hall-landmark" ||
        to.endpointKind === "hall-landmark"
      ? hallDirections(result)
      : result;
}
