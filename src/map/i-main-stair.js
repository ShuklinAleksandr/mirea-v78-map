import polygonClipping from "polygon-clipping";
import {
  iMainStairReferences,
  iMainCells,
  iMainDeck,
} from "../data/i-main-stair.js";
import {
  knownWingPlan,
  rect as rectangle,
  toPlan,
} from "../data/standard-stairs.js";

const samePoint = (a, b) =>
  Array.isArray(a) &&
  a.length === 2 &&
  a.every((n, i) => Number.isFinite(n) && Math.abs(n - b[i]) < 1e-7);
const note =
  "Главная лестница корпуса И по описанию пользователя 12 ноября: из центра две ветви идут к боковым миниплощадкам, разворачиваются и сходятся на общей центральной площадке следующего этажа. Повторяется на имеющихся этажах И1–И3. Размеры, высота, количество ступеней и ориентация в клетке приблизительные. Используются собственные исходные контуры и порталы; новые этажи и соединения не добавлены.";

function profile(id, offset = 0, underpass = false) {
  const [l, r] = iMainDeck.limits;
  const flight = (branch, from, to, base, top) => ({
    branch,
    from,
    to,
    baseFraction: base + offset,
    topFraction: top + offset,
    widthFraction: 0.32,
    treadCount: null,
    treadCountStatus: "model-tessellation-not-measured",
    sourceTransitionId: id,
    ...(base === 0
      ? { approach: [...iMainDeck.departure] }
      : { exit: [...iMainDeck.arrival] }),
  });
  return {
    flights: [
      flight("left", [l, 0.25], [0.12, 0.25], 0, 0.5),
      flight("left", [0.12, 0.75], [l, 0.75], 0.5, 1),
      flight("right", [r, 0.25], [0.88, 0.25], 0, 0.5),
      flight("right", [0.88, 0.75], [r, 0.75], 0.5, 1),
    ],
    joinedRails: true,
    handrailJoints: [0.12, 0.88].map((u) =>
      [0.41, 0.59].map((v) => ({ point: [u, v], fraction: offset + 0.5 })),
    ),
    branchLandings: {
      left: [
        [0.07, 0.25],
        [0.07, 0.75],
      ],
      right: [
        [0.93, 0.25],
        [0.93, 0.75],
      ],
    },
    landings: [
      {
        role: "intermediate",
        branch: "left",
        points: rectangle(0.02, 0.09, 0.12, 0.91),
        elevationFraction: 0.5 + offset,
        railEdges: [0, 2, 3],
      },
      {
        role: "intermediate",
        branch: "right",
        points: rectangle(0.88, 0.09, 0.98, 0.91),
        elevationFraction: 0.5 + offset,
        railEdges: [0, 1, 2],
      },
      {
        role: "central-departure",
        points: rectangle(l, 0.09, r, 0.41),
        elevationFraction: offset,
        railEdges: [],
      },
      {
        role: "central-arrival",
        points: rectangle(l, 0.59, r, 0.91),
        ...(underpass ? { overPassage: true } : {}),
        elevationFraction: 1 + offset,
        railEdges: [],
      },
    ],
  };
}

/** Only the large И staircase confirmed by the user, with exact native guards.
 * Independent first/middle/top views; no copied main-A frame or guessed floor. */
export function iMainStairLayoutsForFloor(floor) {
  const ref = iMainStairReferences.find((r) => r.floorId === floor?.id);
  if (
    !ref ||
    !knownWingPlan(floor) ||
    floor.campusId !== "v-78" ||
    floor.units !== "meters" ||
    floor.level !== ref.physicalFloor ||
    floor.buildingLevels?.И !== ref.physicalFloor ||
    !Array.isArray(floor.polygons)
  )
    return [];
  const found = floor.polygons.filter((p) => p.id === ref.sourceArea.id);
  const area = found[0],
    expected = ref.sourceArea;
  if (
    found.length !== 1 ||
    area.kind !== expected.kind ||
    area.sourceGeometry !== expected.sourceGeometry ||
    !samePoint(area.center, expected.center) ||
    area.points?.length !== expected.points.length ||
    !area.points.every((p, i) => samePoint(p, expected.points[i])) ||
    area.holes?.length !== 0
  )
    return [];
  if (
    !ref.portals.every((portal) =>
      [floor.markers, floor.transitions].every((collection) => {
        const matches = collection?.filter((m) => m.id === portal.sourceEdgeId);
        const marker = matches?.[0];
        return (
          matches?.length === 1 &&
          marker.kind === "stairs" &&
          marker.source === "source-navigation-graph" &&
          marker.confidence === "source-graph" &&
          marker.sourceId === portal.sourceTransitionId &&
          samePoint(marker.position, portal.position) &&
          marker.targetFloorId === portal.targetFloorId &&
          samePoint(marker.targetPosition, portal.targetPosition)
        );
      }),
    )
  )
    return [];
  const { frame, barriers } = iMainCells[ref.physicalFloor - 1];
  const world = (p) => toPlan(frame, p);
  const footprint = rectangle(0, 0, 1, 1);
  if (polygonClipping.difference([footprint.map(world)], [area.points]).length)
    return [];
  const lower = ref.physicalFloor === 1,
    top = ref.physicalFloor === 3;
  const base = {
    id: ref.layoutId,
    campusId: "v-78",
    floorId: floor.id,
    building: "И",
    physicalFloor: ref.physicalFloor,
    label: "Главная лестница",
    center: world(
      lower ? iMainDeck.departure : top ? iMainDeck.arrival : [0.5, 0.5],
    ),
    geometryCenter: world([0.5, 0.5]),
    frame,
    footprint,
    sourceFrame: ref.frame,
    iMainProfile: true,
    registrationStatus: "i-main-common-deck",
    walkingBarriers: barriers,
    planFootprints: iMainDeck.limits.map((u, i) =>
      rectangle(i ? u : 0.02, 0.09, i ? 0.98 : u, 0.91),
    ),
    colors: {
      structure: "#c4bcb0",
      landing: "#d3cdc4",
      nosing: "#817e79",
      railing: "#607181",
    },
    fitAreaId: area.id,
    containerAreaId: area.id,
    sourcePolygonIds: [area.id],
    sourceMarkerIds: ref.portals.map((p) => p.sourceEdgeId),
    sourcePortals: ref.portals,
    strictSourceMarkerMatch: true,
    sourcePhotoIds: [],
    sourcePhotos: [],
    shapeSourcePhotoIds: [],
    shapeSourcePhotos: [],
    shape: "mirrored-side-return-branches",
    layoutMode: "mirrored-side-return-branches",
    shapeStatus: "user-confirmed-topology-schematic-dimensions",
    shapeReviewStatus: "user-confirmed-schematic",
    geometryStatus: "user-confirmed-schematic",
    geometrySource: "user-description",
    geometryEvidence: "user-confirmed-I-main-stair-2026-11-12",
    existenceStatus: "user-confirmed-existence",
    dimensionsStatus: "model-assumptions-not-measured",
    placementStatus: "schematic-within-own-native-I-cell",
    verticalStatus: "approximate",
    orientationStatus: "model-orientation-within-native-cell-not-surveyed",
    ascentDirectionStatus: "user-confirmed-center-side-center-topology",
    evidence: {
      type: "user-confirmed-topology",
      confirmedAt: "2026-11-12",
      description: note,
    },
    levelRole: top ? "upper-arrival" : "lower-departure",
    levelRoleSource: "existing-source-transitions-and-user-confirmed-topology",
    // Look into the narrow native cell rather than hiding the lower flights
    // behind its existing corridor wall when a user selects the staircase.
    focusDirectionLocal: [0.05, 3, 1],
    note,
  };
  const upId = ref.portals.find(
    (p) => p.targetFloorId === "v-78-floor" + (ref.physicalFloor + 1),
  )?.sourceEdgeId;
  const downId = ref.portals.find(
    (p) => p.targetFloorId === "v-78-floor" + (ref.physicalFloor - 1),
  )?.sourceEdgeId;
  // Open the two side bays only. Keep the centre solid, including
  // the full width of both doors on the corridor side of И2 and И3.
  const openings = base.planFootprints;
  const rim = (y, topFloor) =>
    iMainDeck.limits.flatMap((u, i) => {
      const outer = i ? 0.98 : 0.02;
      return [
        {
          points: [
            [u, 0.91],
            [outer, 0.91],
            [outer, 0.09],
            [u, 0.09],
            ...(topFloor ? [[u, 0.59]] : []),
          ],
          elevationFraction: y,
        },
        ...(!topFloor
          ? [
              {
                points: [
                  [u, 0.41],
                  [u, 0.59],
                ],
                elevationFraction: y,
              },
            ]
          : []),
      ];
    });
  const arrival = () => ({
    ...base,
    ...profile(downId, -1),
    levelRole: "upper-arrival",
    pairedLayoutId: iMainStairReferences[ref.physicalFloor - 2].layoutId,
    rimGuards: rim(0, top),
    displayCutout: true,
    displayCutoutFootprints: openings,
  });
  if (top) return [arrival()];
  const up = {
    ...base,
    ...profile(upId, 0, lower),
    rimGuards: lower ? [] : [...rim(0, false), ...rim(1, true)],
  };
  if (lower) return [up];
  return [
    {
      ...up,
      incomingDisplay: {
        ...arrival(),
        id: ref.layoutId + ":incoming",
        incomingDisplayOnly: true,
        sourceLowerLayoutId: iMainStairReferences[0].layoutId,
        sourceEdgeIds: [downId],
      },
    },
  ];
}

// In an exploded view there is only one solid for each interval.
// The upper deck joins the next departure even when its surrounding
// floor is ghosted. Leave the second ascent out of an И1 ↔ И2 route.
export function iStackSection(layout, registered) {
  if (!layout?.iMainProfile || layout.levelRole === "upper-arrival")
    return layout;
  const mid = Boolean(layout.incomingDisplay);
  const arrivalOnly =
    mid &&
    registered?.has(layout.incomingDisplay.sourceEdgeIds[0]) &&
    !registered.has(layout.flights[0].sourceTransitionId);
  const [l, r] = iMainDeck.limits;
  const landings = layout.landings.map((a) =>
    a.role === "central-arrival"
      ? { ...a, points: rectangle(l, mid ? 0.09 : 0.41, r, 0.91) }
      : a,
  );
  return arrivalOnly
    ? {
        ...layout,
        flights: [],
        handrailJoints: [],
        landings: landings.filter((a) => a.role === "central-departure"),
        rimGuards: layout.rimGuards.filter((g) => g.elevationFraction === 0),
      }
    : { ...layout, landings };
}
