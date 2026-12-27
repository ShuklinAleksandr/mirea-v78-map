import polygonClipping from "polygon-clipping";
import { entranceBays, entranceColumn } from "../data/entrance-steps.js";
import { knownWingPlan, toPlan } from "../data/standard-stairs.js";
import hallAdjacency from "../data/hall-adjacency.json" with { type: "json" };

const HALL_ID = "v-78-floor2-area-6";
const FRONT_WALL = entranceBays[0].wall;
const EXPECTED_PLACES = {
  "v-78--floor-2--9yc": {
    kind: "cloakroom",
    center: [24.382, 12.1754],
    points: [
      [18.957, 9.0584],
      [20.281, 13.8364],
      [21.597, 18.0174],
      [24.706, 31.2064],
      [27.548, 30.6744],
      [32.125, 29.8304],
      [27.905, 6.8954],
      [27.661, 6.4064],
    ],
    holes: [],
  },
  "v-78--floor-2--9yb": {
    kind: "entrance",
    center: [49.6884, 36.8394],
    points: [
      [43.5, 38.5824],
      [55.565, 39.2074],
      [56.252, 34.9524],
      [43.352, 34.2784],
      [43.359, 35.0964],
    ],
    holes: [],
  },
};
const epsilon = 1e-7;
const samePoint = (a, b) =>
  Array.isArray(a) &&
  a.length === 2 &&
  a.every(Number.isFinite) &&
  Math.hypot(a[0] - b[0], a[1] - b[1]) < epsilon;
const sameRing = (a, b) =>
  Array.isArray(a) &&
  a.length === b.length &&
  a.every((point, i) => samePoint(point, b[i]));
const rectangle = (u0, v0, u1, v1) => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1],
];

function matchingPlace(floor, id, expected) {
  const found = floor.polygons.filter((polygon) => polygon.id === id);
  if (found.length !== 1) return null;
  const polygon = found[0];
  return polygon.kind === expected.kind &&
    samePoint(polygon.center, expected.center) &&
    sameRing(polygon.points, expected.points) &&
    Array.isArray(polygon.holes) &&
    polygon.holes.length === expected.holes.length &&
    polygon.holes.every((ring, i) => sameRing(ring, expected.holes[i]))
    ? polygon
    : null;
}

function matchingHall(floor) {
  const expected = hallAdjacency.expectedPolygons[HALL_ID];
  const raw = matchingPlace(floor, HALL_ID, expected);
  if (raw) return raw;
  const view = floor.userConfirmedDisplayAdjacency;
  const found = floor.polygons.filter((polygon) => polygon.id === HALL_ID);
  if (
    found.length !== 1 ||
    view?.applied !== true ||
    view.type !== "user-confirmed-room-adjacency" ||
    view.sourceHallId !== HALL_ID ||
    view.sourceGeometrySha256 !== hallAdjacency.sourceGeometrySha256
  )
    return null;
  const hall = found[0];
  if (
    hall.kind !== expected.kind ||
    !samePoint(hall.center, expected.center) ||
    hall.sourcePolygonId !== HALL_ID ||
    hall.geometryStatus !== "user-adjacency-approximate-dimensions" ||
    hall.displayEvidence?.sourceGeometrySha256 !==
      hallAdjacency.sourceGeometrySha256 ||
    !Array.isArray(hall.points) ||
    !Array.isArray(hall.holes)
  )
    return null;
  // The documented buffet adjacency changes the distant back of the hall.
  // Its entrance/wardrobe boundary must still match every local source edge.
  // Boolean clipping may rotate or reverse the ring, hence undirected edges.
  const localBoundary = [
    [32.125, 29.8304],
    [27.548, 30.6744],
    ...FRONT_WALL,
    [35.895, 32.8094],
    [39.849, 32.4304],
  ];
  const hasEdge = (a, b) =>
    hall.points.some((point, i) => {
      const next = hall.points[(i + 1) % hall.points.length];
      return (
        (samePoint(point, a) && samePoint(next, b)) ||
        (samePoint(point, b) && samePoint(next, a))
      );
    });
  return localBoundary
    .slice(1)
    .every((point, i) => hasEdge(localBoundary[i], point))
    ? hall
    : null;
}

const LOWER_AREAS = {
  "v-78-floor1-area-475": {
    kind: "unclassified",
    center: [44.5641, 20.1614],
    points: [
      [40.112, 13.3934],
      [35.559, 14.3884],
      [30.448, 15.9504],
      [31.649, 19.8904],
      [33.996, 27.2324],
      [38.236, 25.9444],
      [42.898, 25.0024],
      [42.452, 21.1334],
      [47.287, 20.4324],
      [52.467, 20.4404],
      [54.808, 20.6234],
      [57.26, 20.9524],
      [58.601, 12.9494],
      [52.361, 12.5984],
      [46.783, 12.7274],
    ],
    holes: [],
  },
  "v-78-floor1-area-480": {
    kind: "unclassified",
    center: [63.0803, 18.4049],
    points: [
      [65.941, 26.8034],
      [69.242, 15.8574],
      [65.897, 14.6604],
      [62.508, 13.6144],
      [58.601, 12.9494],
      [57.26, 20.9524],
      [56.765, 24.9284],
      [56.969, 24.9704],
      [60.085, 25.5214],
      [63.086, 26.2254],
      [64.965, 26.7384],
    ],
    holes: [],
  },
};
function matchPortal(floor, side, opposite) {
  return [floor.markers, floor.transitions].every((collection) => {
    const found =
      Array.isArray(collection) &&
      collection.filter((p) => p.id === side.sourceEdgeId);
    if (!found || found.length !== 1) return false;
    const m = found[0];
    return (
      m.kind === "stairs" &&
      m.sourceId === side.sourceTransitionId &&
      m.source === "source-navigation-graph" &&
      m.confidence === "source-graph" &&
      samePoint(m.position, side.position) &&
      m.targetFloorId === opposite.floorId &&
      samePoint(m.targetPosition, opposite.position)
    );
  });
}

function entrancePlace(floor, side, lower, right) {
  if (lower) return matchingPlace(floor, side.area, LOWER_AREAS[side.area]);
  const hall = matchingHall(floor);
  if (
    !hall ||
    !Object.entries(EXPECTED_PLACES).every(
      ([id, spec]) =>
        (right && spec.kind === "cloakroom") || matchingPlace(floor, id, spec),
    )
  )
    return;
  if (right) {
    const chain = [
      [60.303, 33.3444],
      [63.232, 33.9174],
      ...entranceBays[1].wall,
      [83.248, 11.0044],
    ];
    if (
      !chain.slice(1).every((b, i) =>
        hall.points.some((a, j) => {
          const q = hall.points[(j + 1) % hall.points.length];
          return (
            (samePoint(a, chain[i]) && samePoint(q, b)) ||
            (samePoint(a, b) && samePoint(q, chain[i]))
          );
        }),
      )
    )
      return;
  }
  return hall;
}

// Keep separate floor coordinates and the original source keys. Only the
// relative flight profile, size and entrance wall direction are shared.
function view(floor, bay, lower) {
  const { right } = bay;
  const side = lower ? bay.lower : bay.upper;
  const opposite = lower ? bay.upper : bay.lower;
  const area = entrancePlace(floor, side, lower, right);
  if (!area || !matchPortal(floor, side.ref, opposite.ref)) return null;
  const frame = {
    size: [...side.frame.size],
    origin: [...side.frame.origin],
    axisU: [...side.frame.axisU],
    axisV: [...side.frame.axisV],
  };
  const world = (p) => toPlan(frame, p);
  const footprint = rectangle(0.04, 0.04, 0.96, 0.98);
  if (
    polygonClipping.difference(
      [footprint.map(world)],
      [area.points, ...area.holes],
    ).length
  )
    return null;
  const base = lower ? 0 : -1,
    nose = 0.2,
    turn = 0.78;
  const opening = rectangle(0.04, nose, 0.96, 0.98);
  const flight = (u, a, b, start, end) => ({
    from: [u, a],
    to: [u, b],
    baseFraction: base + start,
    topFraction: base + end,
    widthFraction: 0.4,
    treadCount: null,
    treadCountStatus: "model-tessellation-not-measured",
    sourceTransitionId: bay.edgeId,
  });
  const flights = [
    { ...flight(0.75, nose, turn, 0, 0.5), approach: [...bay.lower.anchor] },
    { ...flight(0.25, turn, nose, 0.5, 1), exit: [...bay.upper.anchor] },
  ];
  const open = lower && !right;
  const [colX, colZ] = entranceColumn.center;
  const [w, d] = frame.size.map((n) => entranceColumn.width / (2 * n));
  const pier = rectangle(colX - w, colZ - d, colX + w, colZ + d);
  const label = lower
    ? "Лестница к главному входу · " + (right ? "справа" : "слева")
    : right
      ? "Спуск справа от главного входа"
      : "Спуск к библиотеке · корпус И";
  const note = lower
    ? "Выход у санузлов. Поднимитесь к наружной стене и развернитесь на площадке. Положение нижнего марша и размеры приблизительные."
    : (right ? "Спуск у столиков." : "Спуск рядом с гардеробом.") +
      " Спускайтесь к стене главного входа. На площадке развернитесь на 180°. Размеры приблизительные. Точное совмещение планов не установлено.";
  return {
    id: side.ref.layoutId,
    campusId: "v-78",
    floorId: floor.id,
    building: null,
    ...(!lower ? { physicalFloor: 2 } : {}),
    label,
    center: [...side.center],
    geometryCenter: world([0.5, 0.5]),
    focusDirectionLocal: [0.12, 3, -0.2],
    frame,
    sourcePolygonIds: [area.id],
    fitAreaId: area.id,
    sourceMarkerIds: [bay.edgeId],
    sourcePortals: [
      { sourceEdgeId: bay.edgeId, position: [...side.ref.position] },
    ],
    strictSourceMarkerMatch: true,
    sourcePhotoIds: [],
    sourcePhotos: [],
    shapeSourcePhotoIds: [],
    shapeSourcePhotos: [],
    shape:
      lower || right
        ? "user-confirmed-entrance-return-stair"
        : "user-confirmed-library-return-stair",
    layoutMode: "u-return",
    shapeStatus: "user-confirmed-topology-schematic-dimensions",
    shapeReviewStatus: "user-confirmed-schematic",
    geometryStatus: "user-confirmed-schematic",
    geometrySource: "user-description",
    geometryEvidence: "user-description",
    existenceStatus: "user-confirmed-existence",
    dimensionsStatus: "model-assumptions-not-measured",
    placementStatus: "schematic-within-known-hall-approximate",
    verticalStatus: "approximate",
    ascentDirectionStatus: "user-confirmed-descent-toward-entrance-wall",
    levelRole: lower ? "lower-departure" : "upper-arrival",
    levelRoleSource: "user-confirmed-entrance-stair-counterpart",
    pairedLayoutId: opposite.ref.layoutId,
    entranceReturn: true,
    colors: {
      structure: "#c4bcb5",
      landing: "#d7d0cc",
      nosing: "#958d85",
      railing: "#74828a",
      enclosure: "#d6d5d4",
    },
    // Keep an open approach to the upper flight. The guard crosses the
    // opening above the return, not the walking strip by the wardrobe.
    rimGuards: [
      {
        points: [
          [0.04, nose],
          [0.04, 0.98],
          [0.96, 0.98],
          [0.96, nose],
          [0.46, nose],
        ],
        elevationFraction: base + 1,
        screen: right,
      },
    ],
    registrationStatus: "entrance-wall-local-fit",
    footprint,
    planFootprints: [footprint],
    ...(!lower && right
      ? { planPiers: [pier], interiorReference: "mirea-317" }
      : {}),
    displayCutout: !lower,
    ...(!lower ? { displayCutoutFootprints: [opening] } : {}),
    walkingBarriers: side.barriers.map((r) => r.map((p) => [...p])),
    enclosureStatus: open
      ? "user-confirmed-open-landing"
      : "user-confirmed-walls-approximate-interior",
    interiorDisplayStatus:
      !lower && !right
        ? "local-stairwell-cutaway-not-a-lower-floor-plan"
        : "local-stairwell-inside-existing-source-plan",
    enclosureWalls: open
      ? []
      : footprint.map((from, i) => ({
          from,
          to: lower && i === 0 ? [0.46, 0.04] : footprint[(i + 1) % 4],
          bottomFraction: base,
          topFraction: base + 1,
          thickness: 0.14,
        })),
    flights,
    routeLanding: [
      [0.75, 0.88],
      [0.25, 0.88],
    ],
    joinedRails: true,
    handrailJoints: [
      [0.45, 0.55].map((u) => ({ point: [u, turn], fraction: base + 0.5 })),
    ],
    landings: [
      {
        role: "intermediate",
        points: rectangle(0.04, turn, 0.96, 0.98),
        elevationFraction: base + 0.5,
        railEdges: [1, 2, 3],
      },
      {
        role: lower ? "arrival-display-only" : "departure",
        points: rectangle(0.04, 0.04, 0.46, nose),
        elevationFraction: base + 1,
        railEdges: [],
      },
      {
        role: lower ? "departure" : "arrival-display-only",
        points: rectangle(0.54, 0.04, 0.96, nose),
        elevationFraction: base,
        railEdges: [],
      },
      {
        role: "shaft-bottom-display-only",
        points: footprint.map((p) => [...p]),
        elevationFraction: base - 0.05,
        railEdges: [],
      },
    ],
    destinationLabel: lower
      ? "Главный вход · 2 этаж"
      : right
        ? "Коридор этажом ниже"
        : "Библиотечный коридор · этаж уточняется",
    destinationStatus: "physical-level-and-lower-placement-unconfirmed",
    routingStatus: "source-link-with-schematic-return",
    evidence: {
      type: "user-confirmed-topology",
      confirmedAt: !lower && !right ? "2026-10-25" : "2026-11-12",
      description:
        "Лестницы у главного входа, промежуточная площадка и разворот на 180°. Размеры не обмерены.",
    },
    note,
  };
}

export function libraryStairLayoutsForFloor(floor) {
  if (
    !knownWingPlan(floor) ||
    ![1, 2].includes(floor.level) ||
    !Array.isArray(floor.polygons)
  )
    return [];
  return entranceBays
    .map((bay) => view(floor, bay, floor.level === 1))
    .filter(Boolean);
}

// Match the exact exterior segment and the confirmed hall portal together.
// Neither the floor footprint nor the walking graph gets a new exit.
export function rightStairWindow(floor, walls) {
  if (
    !knownWingPlan(floor) ||
    floor.level !== 2 ||
    !Array.isArray(floor.polygons) ||
    !Array.isArray(walls)
  )
    return;
  const bay = entranceBays[1];
  const [a, b] = bay.wall;
  const found = walls.filter(
    (w) =>
      (samePoint(w.a, a) && samePoint(w.b, b)) ||
      (samePoint(w.a, b) && samePoint(w.b, a)),
  );
  if (found.length === 1 && view(floor, bay, false)) return found[0];
}

// In an overview of two unregistered plans, cut both *actual* endpoints
// at the landing. No duplicate floor-height shaft through a neighbour's
// room. The only possible schematic join now runs between the landings.
export function entranceSection(layout, registered) {
  if (
    !layout?.entranceReturn ||
    !registered ||
    registered.has(layout.sourceMarkerIds[0])
  )
    return layout;
  const upper = layout.levelRole === "upper-arrival";
  const y = upper ? -0.5 : 0.5;
  const [a, b] = layout.routeLanding;
  const mid = [0.5, a[1]];
  return {
    ...layout,
    sectionAtLanding: true,
    handrailJoints: [],
    flights: upper
      ? [{ ...layout.flights[1], approach: b }]
      : [{ ...layout.flights[0], exit: a }],
    ...(upper ? { landingStart: mid } : { landingEnd: mid }),
    landings: layout.landings.filter(
      (l) => Math.abs(l.elevationFraction) <= 0.5,
    ),
    rimGuards: upper ? layout.rimGuards : [],
    enclosureWalls: layout.enclosureWalls.map((w) =>
      upper ? { ...w, bottomFraction: y } : { ...w, topFraction: y },
    ),
  };
}
