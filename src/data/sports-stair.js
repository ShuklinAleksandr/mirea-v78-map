import {
  rect,
  toPlan,
  nearPortal,
  knownWingGeometry,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import {
  hallDimensions,
  lowerStart,
  upperEnd,
  sportA,
  sportB,
  sportsBayMatches,
  bayObstacles,
} from "./sports-bays.js";

// Plan of building 5, sheets ПМ 7.1/7.2, stair Б. +V points into the
// sports building, +U is right when coming from Д. Both turns are left.
// The placement follows the field report, dimensions are illustrative.
export const isSportsStairModel = (layout) =>
  ["sports-hall-flight", "sports-stair-a", "sports-gallery"].includes(
    layout?.geometrySource,
  );
export const HALL_STAIR_EDGE = "v-78:edge:20719";
const hallLayoutId = (level) => "v78-source-floor" + level + "-schematic-20719";
export const LOWER_HALL_STAIR = "photo-stair:" + hallLayoutId(0);
// Only the detached sports building on the two saved В78 plans is in
// this quadrant. Keep the two visits to source plan 1 distinct (Д / hall).
export const inSportsWing = (p) => p?.[0] > 215 && p[1] < -60;
export const upperSportsSegment = (segment) =>
  segment?.floorId === "v-78-floor1" && inSportsWing(segment.points?.[0]);
// A route starting on the lower deck and heading to Д can reach the stairs
// without entering the sports wing itself. Д1 has no gallery slab.
export const lowerSportsSegment = (segment) =>
  segment?.floorId === "v-78-floor0" &&
  Boolean(
    segment.nodes?.some((n) => n.areaId === "v-78-floor0-sports-gallery") ||
      segment.points?.some(inSportsWing),
  );
export function sportsSegmentTitle(segment) {
  if (upperSportsSegment(segment)) return "Большой зал";
  if (lowerSportsSegment(segment)) return "Спорткомплекс";
  return null;
}
export function isUpperSportsPlace(p) {
  return (
    (p?.roomId || p?.id) === "v-78--floor-1--6kk" ||
    ((p?.sourcePlanId || p?.floorId) === "v-78-floor1" &&
      (p?.sourceIds?.includes(HALL_STAIR_EDGE) ||
        p?.geometrySource === "sports-hall-flight" ||
        p.id === "v-78-floor1-area-546" ||
        p.geometrySource === "sports-stair-a" ||
        p.id === "v-78-floor1-area-545"))
  );
}
export function isLowerSportsPlace(p) {
  return (
    (p?.sourcePlanId || p?.floorId) === "v-78-floor0" &&
    (inSportsWing(p.center) ||
      p.geometrySource === "sports-gallery" ||
      p.geometrySource === "sports-hall-flight")
  );
}
const lowerViews = new WeakMap();
export function withLowerSportsView(floor) {
  if (floor?.id !== "v-78-floor0" || !floor.sportsPassage || floor.sportsLower)
    return floor;
  if (!lowerViews.has(floor))
    lowerViews.set(floor, { ...floor, sportsLower: true });
  return lowerViews.get(floor);
}
const upperViews = new WeakMap();
export function withUpperSportsView(floor) {
  if (floor?.id !== "v-78-floor1" || !floor.sportsPassage || floor.sportsUpper)
    return floor;
  if (!upperViews.has(floor))
    upperViews.set(floor, { ...floor, sportsUpper: true });
  return upperViews.get(floor);
}
export const hallStairFrame = sportB.frame;
const { width, turn, lip } = hallDimensions;
const a = lowerStart[0],
  b = upperEnd[0];
const world = (p) => toPlan(hallStairFrame, p);
const basePad = [a, 0.84],
  topPad = [b, 0.88];
const portals = [
  [
    "v-78:floor-0:240:portal:25h",
    "v-78-floor0-area-40",
    [266.047, -68.85957],
    basePad,
  ],
  [
    "v-78:floor-1:6lu:portal:6ou",
    "v-78-floor1-area-546",
    [268.049, -71.20257],
    topPad,
  ],
];
const aisle = world([0.51, 0.84]);
const approach = world([0.51, 0.2]);
const underpass = world([0.51, 0.61]);
export const atHallStair = (n) => portals.some(([id]) => n.id === id);
export function sportsHallStair(layout, floor) {
  if (
    !layout.sourceMarkerIds.includes(HALL_STAIR_EDGE) ||
    !sportsBayMatches(floor, sportB)
  )
    return layout;
  return sportsBayLayout(layout, floor, sportB);
}

function sportsBayLayout(layout, floor, bay) {
  const frame = bay.frame;
  const mid = toPlan(frame, [0.5, 0.5]);
  const up = floor.id === "v-78-floor1",
    base = up ? -1 : 0;
  // The crossing is raised over the entrance. The two flights have
  // different rises to leave a clear passage below the schematic landing.
  const half = base + 0.635;
  const wall = (from, to) => ({
    from,
    to,
    bottomFraction: -1.04,
    topFraction: -0.02,
    thickness: 0.105,
  });
  const note =
    "Из перехода пройдите прямо между маршами под площадкой к раздевалкам. В большой зал поднимайтесь слева в сторону перехода, затем дважды поверните налево. Второй марш ведёт на площадку перед залом. Пропорции по поэтажным планам. Высота и число ступеней условны.";
  const flight = (from, to, lo, hi) => ({
    ...layout.flights[0],
    from,
    to,
    widthFraction: width,
    treadCount: null,
    treadCountStatus: "schematic-not-observed",
    baseFraction: lo,
    topFraction: hi,
  });
  const first = rect(0, 0.01, width, 0.882),
    last = rect(1 - width, 0.01, 1, 0.955);
  return {
    ...layout,
    frame,
    geometryCenter: mid,
    center: toPlan(frame, [up ? b : a, 0.5]),
    walkingBarriers: bayObstacles(bay, up),
    shape: "side-flights-over-through-aisle",
    geometrySource: "sports-hall-flight",
    geometryEvidence: "user-report-in-stair-b-and-pm-7",
    placementStatus: "paired-plan-aligned",
    verticalRise: 3.6,
    label: up ? "Лестница к раздевалкам" : "Лестница в большой зал",
    destinationLabel: up ? "К раздевалкам" : "В большой зал",
    pairedLayoutId: hallLayoutId(up ? 0 : 1),
    note,
    evidence: { ...layout.evidence, description: note },
    focusDirectionLocal: [-0.38, 1.64, -1],
    footprint: [
      [0, 0.01],
      [1, 0.01],
      [1, 0.955],
      [1 - width, 0.955],
      [1 - width, turn],
      [width, turn],
      [width, 0.882],
      [0, 0.882],
    ],
    planFootprints: up ? [rect(0, 0.01, 1, lip)] : [first, last],
    landingStart: basePad,
    landingEnd: topPad,
    routeLanding: [
      [a, (turn + 0.01) / 2],
      [b, (turn + 0.01) / 2],
    ],
    flights: [
      flight(lowerStart, [a, turn], base, half),
      flight([b, turn], upperEnd, half, base + 1),
    ],
    landings: [
      { points: rect(0, lowerStart[1], width, 0.882), elevationFraction: base },
      {
        points: rect(0, 0.01, width, turn),
        elevationFraction: half,
        railEdges: [0, 3],
      },
      {
        points: rect(width, 0.01, 1 - width, turn),
        elevationFraction: half,
        railEdges: [0, 2],
        overPassage: !up,
      },
      {
        points: rect(1 - width, 0.01, 1, turn),
        elevationFraction: half,
        railEdges: [0, 1],
      },
      {
        points: rect(1 - width, upperEnd[1], 1, 0.955),
        elevationFraction: base + 1,
        railEdges: [1],
      },
      // Continue the floor below the upper landing. Stopping at the lip
      // would expose the background at oblique camera angles.
      ...(up
        ? [{ points: rect(0, -0.022, 1, 1.02), elevationFraction: base }]
        : []),
    ],
    ...(up
      ? {
          railSegments: [
            { a: [0, lip], b: [1 - width, lip], elevationFraction: 0 },
          ],
          displayCutout: true,
          displayCutoutFootprints: [rect(0, 0.005, 1, upperEnd[1])],
          enclosureWalls: [
            wall([0, 0.005], [0, 1.02]),
            wall([1, 0.005], [1, 1.02]),
            wall([0, 1.02], [1, 1.02]),
            // Keep the passage under the transverse landing open towards Д.
            wall([0, 0.005], [width, 0.005]),
            wall([1 - width, 0.005], [1, 0.005]),
            {
              ...wall([width, 0.005], [1 - width, 0.005]),
              bottomFraction: bay === sportB ? half : -1.04,
            },
          ],
        }
      : {}),
  };
}

// The opposite end of the hall has a separate stair on both BTI sheets.
// Its doors exist on the plans. It has no authorised cross-floor route.
const stairAId = (level) => "v78-sports-a-" + level;
export function sportALayoutsForFloor(floor) {
  if (!sportsBayMatches(floor, sportA)) return [];
  const i = floor.level;
  const area = sportA.levels[i].area;
  const note =
    "Лестница А спорткомплекса. На поэтажных планах видны две площадки у зала и коридора 7. Высота и ступени условны. Проход для посетителей не проверен. К большому залу маршрут ведёт через лестницу Б у крытого перехода.";
  const layout = sportsBayLayout(
    {
      id: stairAId(i),
      campusId: floor.campusId,
      floorId: floor.id,
      building: null,
      physicalFloor: null,
      fitAreaId: area,
      containerAreaId: area,
      sourcePolygonIds: [area],
      strictSourceMarkerMatch: true,
      sourcePortals: [],
      sourceMarkerIds: [],
      sourcePhotoIds: [],
      sourcePhotos: [],
      shapeSourcePhotoIds: [],
      shapeSourcePhotos: [],
      levelRole: i ? "upper-arrival" : "lower-departure",
      levelRoleSource: "plan-pm-7",
      shapeStatus: "plan-observed",
      shapeReviewStatus: "bti-plan",
      geometryStatus: "bti-plan-approximate-height",
      existenceStatus: "bti-plan",
      dimensionsStatus: "proportions-from-plan",
      verticalStatus: "approximate-not-measured",
      ascentDirectionStatus: "plan-schematic",
      routingStatus: "display-only-no-source-transition",
      flights: [{ sourceTransitionId: null }],
    },
    floor,
    sportA,
  );
  return [
    {
      ...layout,
      shape: "side-flights-in-stair-a",
      label: "Лестница А · спорткомплекс",
      destinationLabel: null,
      pairedLayoutId: stairAId(1 - i),
      note,
      evidence: { type: "bti-plan", description: note },
      geometrySource: "sports-stair-a",
      geometryEvidence: "building-5-pm-7",
    },
  ];
}

// The outline alone does not make the entire vestibule walkable. Register
// the Dijkstra endpoints to the same decks used by the 3D route. Otherwise
// closing the short upper spur can send a walk across the void. No new links.
const entry = "v-78:floor-0:240:portal:25g";
const turnNode = "v-78:floor-0:240:n0";
const passageNode = "v-78:floor-0:240:n1";
const lowerDoor = "v-78:floor-0:240:door:1wo";
const upperDoor = "v-78:floor-1:6lu:door:65h";
export function fitSportsLandings(graph) {
  if (
    !graph.sportsJunction ||
    graph.sportsLandings ||
    !knownWingGeometry(graph, 0) ||
    !knownWingGeometry(graph, 1)
  )
    return graph;
  const expected = [
    [HALL_STAIR_EDGE, "stairs", "tr-H_O_yV9dl", portals[0][0], portals[1][0]],
    [
      "v-78:edge:20718",
      "stairs",
      "tr-3yHldtukG",
      "v-78:floor-1:6hq:portal:6ot",
      entry,
    ],
  ];
  for (const [id, kind, source, from, to] of expected) {
    const hits = graph.edges.filter((e) => e.id === id);
    const e = hits[0];
    if (
      hits.length !== 1 ||
      typeof e.eligible !== "boolean" ||
      !e.bidirectional ||
      e.kind !== kind ||
      e.sourceId !== source ||
      e.from !== from ||
      e.to !== to
    )
      return graph;
  }
  const low = portals[0][1];
  const adjustments = [
    ...portals.map(([id, area, p, end]) => [id, area, p, "stairs", world(end)]),
    [entry, low, [267.197, -65.36657], "stairs", approach],
    [turnNode, low, [269.046, -70.78757], "waypoint", aisle],
    [passageNode, low, [268.146, -70.28757], "waypoint", underpass],
    [lowerDoor, low, [270.69254, -72.19243], "door"],
    [upperDoor, portals[1][1], [268.73404, -73.07055], "door"],
  ];
  const positions = new Map();
  for (const [id, area, p, kind, point] of adjustments) {
    const hits = graph.nodes.filter((n) => n.id === id);
    if (
      hits.length !== 1 ||
      hits[0].kind !== kind ||
      hits[0].areaId !== area ||
      hits[0].roomId ||
      hits[0].floorId !== area.split("-area-")[0] ||
      !nearPortal(hits[0].position, p)
    )
      return graph;
    if (point) positions.set(id, point);
  }
  const barriers = new Map(
    [sportA, sportB].flatMap((bay) =>
      bay.levels.map(({ area }, i) => [area, bayObstacles(bay, i === 1)]),
    ),
  );
  const registered = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "sports-landing",
  });
  registered.sportsLandings = true;
  return registered;
}

// The flat segments now come straight from the registered graph. Add
// instructions on the actual aisle and door nodes, including when a closure
// changes which nodes lie between the gallery and the start of the stairs.
export function sportsHallWalkingNodes(nodes, edges) {
  const edge = edges.find((e) => e.id === HALL_STAIR_EDGE);
  if (
    edge &&
    (edge.kind !== "stairs" ||
      edge.sourceId !== "tr-H_O_yV9dl" ||
      edge.from !== portals[0][0] ||
      edge.to !== portals[1][0])
  )
    return nodes;
  const index = (id) => nodes.findIndex((n) => n.id === id);
  const gallery = index(entry + ":gallery:0"),
    left = index(turnNode);
  const inner = index(lowerDoor),
    outer = index(upperDoor);
  const base = index(portals[0][0]),
    top = index(portals[1][0]);
  const between = (i, a, b) =>
    a >= 0 && b >= 0 && i > Math.min(a, b) && i < Math.max(a, b);
  const climbing = between(left, gallery, base) && gallery < left;
  return nodes.map((n, i) => {
    if (i === base || i === top) {
      const ascending = i === top && base >= 0 && base < i;
      const descending = i === base && top >= 0 && top < i;
      return {
        ...n,
        sportsHallStair: true,
        ...(i === top && outer >= 0 ? { onSportsLanding: true } : {}),
        ...(ascending && outer >= 0
          ? { passageWalk: "С верхней площадки войдите в большой зал" }
          : {}),
        ...(descending
          ? {
              passageWalk:
                gallery >= 0
                  ? "Вернитесь к проходу между маршами и идите в сторону корпуса Д"
                  : "Сойдите с лестницы в холл спорткомплекса",
            }
          : {}),
      };
    }
    if (i === left && climbing)
      return {
        ...n,
        approachToHall: true,
        passageInstruction: "Поверните налево к лестнице в большой зал",
      };
    if (
      inner >= 0 &&
      gallery >= 0 &&
      n.areaId === portals[0][1] &&
      (i === gallery || between(i, inner, gallery))
    ) {
      const head = gallery < inner;
      const cue = head ? i === gallery : i === left;
      return {
        ...n,
        sportsPassage: true,
        ...(cue
          ? {
              passageInstruction: head
                ? "Идите прямо под площадкой между маршами к раздевалкам"
                : "Идите между маршами под площадкой к переходу в корпус Д",
            }
          : {}),
      };
    }
    return n;
  });
}
export function hallStairTransition(node) {
  const down = node.floorId === "v-78-floor1";
  return {
    label: down
      ? "Спуститесь от зала. На площадке дважды поверните направо"
      : "Поднимитесь в сторону перехода. На площадке дважды поверните налево",
    destinationLabel: down ? "К раздевалкам" : "В большой зал",
    mapLabel: down ? "↓ К раздевалкам" : "↑ В большой зал",
    arrivalLabel: down ? "Из большого зала" : "Из холла спорткомплекса",
    geometryStatus: "sports-hall-flight",
  };
}
