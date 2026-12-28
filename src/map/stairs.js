import * as THREE from "three";
import { attachParade } from "./stromynka-main.js";
import {
  paradeLayouts,
  paradePath,
  paradeIdentity,
} from "../data/stromynka-main.js";
import { altairLayouts, matchesAltairStep } from "../data/altair.js";
import { kStairLayouts, kStairPath } from "../data/k-vestibule.js";
import polygonClipping from "polygon-clipping";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  mainHallStair,
  lowerHallFit,
  lowerHallBarriers,
} from "../data/grand-stair.js";
import { backStair as a146Stair } from "../data/lecture-wing.js";
import { lectureStepLayout, lectureAddition } from "./lecture-wing.js";
import { aStairLayout } from "./a-stairs.js";
import { dSideLayouts } from "./d-side-stairs.js";
import { sideStair } from "./return-stairs.js";
import { standardStair } from "./standard-stairs.js";
import { iitStairLayout } from "./iit-stair.js";
import { getFloorMarkers } from "../data/utils.js";
import {
  entranceSection,
  libraryStairLayoutsForFloor,
} from "./library-stair.js";
import { photoCounterpartStairLayoutsForFloor } from "./stair-counterparts.js";
import { iMainStairLayoutsForFloor, iStackSection } from "./i-main-stair.js";
import {
  firstFloorSchematicLayoutsForFloor,
  remainingStairSchematicLayoutsForFloor,
} from "./first-floor-stair-schematics.js";
import { firstFloorStairSchematics } from "../data/first-floor-stair-schematics.js";
import { middleStairArrival } from "./stair-arrivals.js";
import { structuralStairOpenings } from "./stair-structural-openings.js";
import { stairFlightSolid } from "./stair-solid.js";
import {
  scanBackedStairLayoutsForFloor,
  stairScanReference,
} from "./stair-model-bindings.js";
import {
  sportALayoutsForFloor,
  isSportsStairModel,
} from "../data/sports-stair.js";
import defaults from "../../public/data/stair-assumptions.json" with { type: "json" };
import registry from "../../public/data/stair-layouts.json" with { type: "json" };

const finitePoint = (point) =>
  Array.isArray(point) && point.length >= 2 && point.every(Number.isFinite);
const isSchematic = (layout) =>
  ["user-confirmed-schematic", "user-authorized-schematic"].includes(
    layout?.shapeReviewStatus,
  );

const floorStairCache = new WeakMap();
const namedFirstFloorCells = new Set(
  firstFloorStairSchematics
    .filter((ref) => !ref.portals.length)
    .map((ref) => ref.sourceArea.id),
);
// Reuse CPU descriptions only. A source edit must still run every geometry and
// portal guard, even when an editor retains the same floor object. No Three
// geometry, height-dependent mesh or material is shared through this cache.
function stairCacheFor(floor) {
  const signature = JSON.stringify([
    floor.id,
    floor.campusId,
    floor.units,
    floor.level,
    floor.buildingLevels,
    floor.polygons,
    floor.markers,
    floor.transitions,
    floor.userConfirmedDisplayAdjacency,
    floor.source?.svgSha256,
    Boolean(floor.sportsPassage),
    floor.campusId === "v-78" ? floor.doors : null,
  ]);
  const previous = floorStairCache.get(floor);
  if (previous?.signature === signature) return previous;
  const cache = { signature };
  floorStairCache.set(floor, cache);
  return cache;
}

function immutableSnapshot(value) {
  if (!value || typeof value !== "object") return value;
  return Object.freeze(
    Array.isArray(value)
      ? value.map(immutableSnapshot)
      : Object.fromEntries(
          Object.entries(value).map(([key, item]) => [
            key,
            immutableSnapshot(item),
          ]),
        ),
  );
}

// Registry labels include modeling shorthand. Keep it in sourceLabel rather
// than presenting a U-shaped model as if "U" were the name of a campus place.
const stairDisplayLabels = new Map([
  ["v78-А-1-U у А-146", "Лестница А-146"],
  ["v78-А-3-Малая U у А-324", "Лестница у А-324"],
  ["v-78-floor1-photo-stair-A154", "Лестница 2 ↔ 1 (по описанию)"],
  ["v-78-floor2-photo-stair-A154-arrival", "Лестница 2 ↔ 1 (по описанию)"],
  ["v-78-floor1-user-stair-basement", "Спуск к ИВЦ (по описанию)"],
  ["v-78-floor2-photo-stair-wide-hall", "Главная лестница холла"],
  ["v-78-floor3-photo-stair-wide-hall", "Главная лестница холла"],
]);
const userDescribedLowerStairs = new Set([
  "v-78-floor1-photo-stair-A154",
  "v-78-floor2-photo-stair-A154-arrival",
  "v-78-floor1-user-stair-basement",
]);
const lowerStairSchematicNote =
  "Схема подтверждена пользователем по рисунку: от центральной верхней части две зеркальные ветви идут наружу к боковым миниплощадкам на половине высоты, разворачиваются и возвращаются к центру следующего этажа. Последующее уточнение 25 октября: форма сохраняется, начало спуска находится ближе к коридору, а не к стене; нижние модули отражены по глубине. Задние стенки ниже пола добавлены по ответу пользователя «сзади»; боковые и передние стороны не закрываются. Последовательность: 2 этаж → миниплощадки → 1 этаж → миниплощадки → ИВЦ. Размеры, высота, число ступеней и точное положение в холле — допущения модели. Номер этажа ИВЦ не установлен. План нижнего уровня и маршрут по нему уточняются.";

// The user confirmed the topology of BOTH mirrored return branches on 25 Oct.
// This adapter replaces the rejected narrow central U only for display. Its
// footprint fits inside the known A1/A2 halls; its dimensions are model choices,
// never measurements or flight shapes verified by the old fire-plan registry.
function lowerStairSchematic(layout) {
  const arrivalOnFirst = layout.id === "v-78-floor1-photo-stair-A154";
  const toIvc = layout.id === "v-78-floor1-user-stair-basement";
  const top = arrivalOnFirst ? 1 : 0;
  const rectangle = (u0, v0, u1, v1) => [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
  const flight = (branch, from, to, baseFraction, topFraction) => ({
    branch,
    from,
    to,
    baseFraction,
    topFraction,
    widthFraction: 0.32,
    treadCount: 14,
    treadCountStatus: "scan-band-estimate-not-measured",
    // The source edge does not identify a particular physical side branch.
    sourceTransitionId: null,
  });
  return {
    ...layout,
    label: stairDisplayLabels.get(layout.id),
    sourceLabel: layout.label,
    sourceShape: layout.shape,
    shape: "mirrored-side-return-branches",
    layoutMode: "mirrored-side-return-branches",
    shapeStatus: "user-confirmed-topology-schematic-dimensions",
    shapeReviewStatus: "user-confirmed-schematic",
    geometryStatus: "user-confirmed-schematic",
    geometrySource: "user-description",
    geometryEvidence: "user-description-and-sketch",
    dimensionsStatus: "model-assumptions-not-measured",
    existenceStatus: "user-confirmed-existence",
    evidence: {
      type: "user-confirmed-topology",
      confirmedAt: "2026-10-25",
      sketch: "docs/evidence/2026-10-25/user-stair-sketch.png",
      description: lowerStairSchematicNote,
    },
    containerSourcePhotoIds: layout.sourcePhotoIds,
    shapeSourcePhotoIds: [],
    shapeSourcePhotos: [],
    // The lower scan spans about 24 units against 39 for the upper.
    // Its outer half-landings start around |u| = 6.4 of 12. The previous
    // 20-wide box had the first upper treads floating above both holes.
    scanProportions: "grand-lower",
    planAdjacentOnly: true,
    planFootprints: [
      arrivalOnFirst
        ? rectangle(0.02, 0.09, 0.98, 0.41)
        : rectangle(0.02, 0.59, 0.98, 0.91),
    ],
    rimGuards: [0.4, 0.6].map((u) => {
      const outer = u < 0.5 ? 0.012 : 0.988;
      return {
        points: [
          [u, 0.93],
          [(u + outer) / 2, 0.93],
          [outer, 0.93],
          [outer, 0.5],
          [outer, 0.07],
        ],
        elevationFraction: top,
      };
    }),
    solidArrivalAbove: toIvc,
    ...(toIvc ? { walkingBarriers: lowerHallBarriers() } : {}),
    frame: {
      origin: [lowerHallFit.x, -20],
      axisU: [1, 0],
      axisV: [0, 1],
      size: [lowerHallFit.width, 5],
    },
    center: [49.5, arrivalOnFirst ? -18.75 : -16.25],
    geometryCenter: [49.5, -17.5],
    footprint: rectangle(0.02, 0.09, 0.98, 0.91),
    displayCutout: !arrivalOnFirst,
    displayCutoutFootprints: [
      rectangle(0.02, 0.09, 0.4, 0.91),
      rectangle(0.6, 0.09, 0.98, 0.91),
    ],
    levelRole: arrivalOnFirst ? "lower-departure" : "upper-arrival",
    levelRoleSource: "user-confirmed-topology-schematic",
    // A1's 1..0 view and A2's 0..-1 view show the same physical module.
    // The IVC descent has no paired lower source floor and must remain visible.
    pairedLayoutId: toIvc ? undefined : layout.pairedLayoutId,
    placementStatus: "schematic-within-known-hall-approximate",
    verticalStatus: "approximate",
    ascentDirectionStatus: "user-confirmed-outward-then-inward-descent",
    orientationStatus: "user-confirmed-corridor-side-departure",
    enclosureStatus: "user-confirmed-rear-only-approximate-dimensions",
    enclosureWalls: [
      {
        from: [0.02, 0.09],
        to: [0.4, 0.09],
        bottomFraction: top - 1,
        topFraction: top,
      },
      {
        from: [0.6, 0.09],
        to: [0.98, 0.09],
        bottomFraction: top - 1,
        topFraction: top,
      },
    ],
    flights: [
      flight("left", [0.4, 0.75], [0.225, 0.75], top, top - 0.5),
      flight("left", [0.225, 0.25], [0.4, 0.25], top - 0.5, top - 1),
      flight("right", [0.6, 0.75], [0.775, 0.75], top, top - 0.5),
      flight("right", [0.775, 0.25], [0.6, 0.25], top - 0.5, top - 1),
    ],
    landings: [
      {
        role: "intermediate",
        branch: "left",
        points: rectangle(0.02, 0.09, 0.225, 0.91),
        elevationFraction: top - 0.5,
        // Depth reflection swaps edges 0/2; both are railed. The outer
        // side edge stays closed and the inner side stays open to flights.
        railEdges: [0, 2, 3],
      },
      {
        role: "intermediate",
        branch: "right",
        points: rectangle(0.775, 0.09, 0.98, 0.91),
        elevationFraction: top - 0.5,
        railEdges: [0, 1, 2],
      },
      {
        role: "central-departure",
        points: rectangle(0.4, 0.59, 0.6, 0.91),
        elevationFraction: top,
        railEdges: [],
      },
      {
        role: "central-arrival",
        points: rectangle(0.4, 0.09, 0.6, 0.41),
        elevationFraction: top - 1,
        railEdges: [],
      },
    ],
    note: lowerStairSchematicNote,
    ...(toIvc
      ? {
          destinationLabel: "ИВЦ · номер этажа уточняется",
          routingStatus: "display-only-no-source-transition",
        }
      : {}),
  };
}
function inRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j];
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
function polygonArea(points) {
  return (
    Math.abs(
      points.reduce((sum, point, i) => {
        const next = points[(i + 1) % points.length];
        return sum + point[0] * next[1] - next[0] * point[1];
      }, 0),
    ) / 2
  );
}
function containingArea(anchor, floor) {
  return (floor.polygons || [])
    .filter(
      (polygon) =>
        ["unclassified", "stairs"].includes(polygon.kind) &&
        inRing(anchor, polygon.points) &&
        !(polygon.holes || []).some((hole) => inRing(anchor, hole)),
    )
    .sort((a, b) => polygonArea(a.points) - polygonArea(b.points))[0];
}

// The catalogue describes a photographed shape on each level. Most of these
// records have no vertical role, so their 0..1 profiles used to grow another
// storey even on the last available building plan. Keep the source immutable:
// show that same local shape as an arrival from below, not a new roof flight.
// This is a display role, not proof that the real building has no higher level.
function displayLayoutsForFloor(floor, cache = stairCacheFor(floor)) {
  if (cache.layouts) return cache.layouts;
  // A cutaway and a sports wing retain the source plan ID. Photo models
  // belong only to the part containing their actual stair cell or hall.
  // Otherwise the sports companion also draws stairs from unrelated wings.
  const areas = new Set((floor.polygons || []).map((p) => p.id));
  const layouts = registry.layouts.filter(
    (layout) =>
      layout.floorId === floor.id &&
      (areas.has(layout.fitAreaId) ||
        layout.sourcePolygonIds.some((id) => areas.has(id))),
  );
  const markers = getFloorMarkers(floor);
  const displayed = layouts.map((layout) => {
    if (userDescribedLowerStairs.has(layout.id))
      return lowerStairSchematic(layout);
    if (layout.levelRole || !Number.isFinite(layout.physicalFloor))
      return layout;
    const buildingLayouts = registry.layouts.filter(
      (candidate) =>
        candidate.campusId === layout.campusId &&
        candidate.building === layout.building &&
        Number.isFinite(candidate.physicalFloor),
    );
    const lastAvailableFloor = Math.max(
      ...buildingLayouts.map((candidate) => candidate.physicalFloor),
    );
    if (layout.physicalFloor !== lastAvailableFloor) return layout;
    const relatedMarkers = markers.filter(
      (marker) => matchStairLayout(marker, floor, layouts)?.id === layout.id,
    );
    const targets = relatedMarkers.flatMap((marker) => marker.targets || []);
    // Explicit upward connections take precedence, even when their destination
    // is outside our photographed set. An unknown destination cannot be assumed
    // to be below merely because this is the last available plan.
    const targetLevels = targets.map((target) =>
      target.floorId === floor.id
        ? layout.physicalFloor
        : buildingLayouts.find(
            (candidate) => candidate.floorId === target.floorId,
          )?.physicalFloor,
    );
    if (
      targetLevels.some(
        (level) => level == null || level > layout.physicalFloor,
      )
    )
      return layout;
    const topFraction = Math.max(
      ...layout.flights.map((flight) => flight.topFraction),
      ...layout.landings.map((landing) => landing.elevationFraction),
    );
    if (!Number.isFinite(topFraction) || topFraction <= 0) return layout;
    const sourceArea = floor.polygons.find(
      (polygon) => polygon.id === layout.fitAreaId,
    );
    const center = sourceArea?.center;
    const lowerView = buildingLayouts.find(
      (candidate) =>
        candidate.label === layout.label &&
        candidate.physicalFloor === layout.physicalFloor - 1,
    );
    return {
      ...layout,
      levelRole: "upper-arrival",
      levelRoleSource: "last-available-building-plan",
      displayOnlyArrival: true,
      displayCutout: true,
      // The named lower view is used only to avoid rendering a second physical
      // module in a stacked scene. It never supplies a navigation target.
      ...(lowerView ? { pairedLayoutId: lowerView.id } : {}),
      // Use the native stair cell for its opening, rather than a bounding box
      // that could remove a neighbouring room. Leave a thin visible slab rim.
      ...(finitePoint(center)
        ? {
            displayCutoutPoints: sourceArea.points.map(([x, z]) => [
              center[0] + (x - center[0]) * 0.98,
              center[1] + (z - center[1]) * 0.98,
            ]),
          }
        : {}),
      flights: layout.flights.map((flight) => ({
        ...flight,
        baseFraction: flight.baseFraction - topFraction,
        topFraction: flight.topFraction - topFraction,
      })),
      landings: layout.landings.map((landing) => ({
        ...landing,
        elevationFraction: landing.elevationFraction - topFraction,
      })),
    };
  });
  return (cache.layouts = immutableSnapshot(
    [
      ...displayed.map((layout) => {
        const incomingDisplay = middleStairArrival(layout, floor, registry, {
          markers,
        });
        return incomingDisplay
          ? {
              ...layout,
              incomingDisplay,
              ...(layout.shape === "wide-well-U"
                ? { focusDirectionLocal: [0.05, 1.5, 1] }
                : {}),
            }
          : layout;
      }),
      ...libraryStairLayoutsForFloor(floor),
      ...photoCounterpartStairLayoutsForFloor(floor),
      ...iMainStairLayoutsForFloor(floor),
      ...firstFloorSchematicLayoutsForFloor(floor),
      ...remainingStairSchematicLayoutsForFloor(floor),
      ...paradeLayouts(floor),
      ...kStairLayouts(floor),
      ...altairLayouts(floor),
      ...sportALayoutsForFloor(floor),
      ...lectureAddition(floor),
      ...dSideLayouts(floor),
      ...scanBackedStairLayoutsForFloor(floor),
    ].map((layout) =>
      boundWalkingBarriers(
        lectureStepLayout(
          aStairLayout(
            sideStair(
              standardStair(
                mainHallStair(iitStairLayout(layout, floor), floor),
                floor,
              ),
              floor,
            ),
            floor,
          ),
          floor,
        ),
        floor,
      ),
    ),
  ));
}

// The graph filters a stair approach within one source cell. Manual pins
// and trackers query the entire level, so a conservative edge margin must
// end at the wall instead of reaching a neighbouring room. Hall modules
// without an individual cell already use their own local polygons.
function boundWalkingBarriers(layout, floor) {
  if (!layout.walkingBarriers?.length) return layout;
  const cell = floor.polygons?.find((p) => p.id === layout.fitAreaId);
  if (!cell) return layout;
  return {
    ...layout,
    walkingBarriers: layout.walkingBarriers.flatMap((r) =>
      polygonClipping
        .intersection([r], [cell.points, ...(cell.holes || [])])
        .map((p) => p[0].slice(0, -1)),
    ),
  };
}

/** Full footprints of the registered models, including ascending flights. */
export function getStairFootprints(floor) {
  return displayLayoutsForFloor(floor).flatMap((layout) =>
    (layout.incomingDisplay ? [layout, layout.incomingDisplay] : [layout]).map(
      ({ footprint, frame }) => ({
        points: footprint.map(([u, v]) =>
          frame.origin.map(
            (n, i) =>
              n +
              frame.axisU[i] * u * frame.size[0] +
              frame.axisV[i] * v * frame.size[1],
          ),
        ),
      }),
    ),
  );
}

// A pin and the line from it to the corridor must clear the same
// openings and low rails as a walk along the graph. The rest of a
// footprint can include usable landings or a genuine underpass.
export function getStairWalkingBarriers(floor, cutouts) {
  if (!floor?.polygons || !floor.markers) return [];
  return [
    ...(cutouts ?? getStairDisplayCutouts(floor)),
    ...displayLayoutsForFloor(floor).flatMap(({ walkingBarriers, id }) =>
      (walkingBarriers || []).map((points) => ({
        points,
        layoutId: id,
        walkingOnly: true,
      })),
    ),
  ];
}

/** Display-only openings for stairs descending from the selected level.
 * Original floor polygons and navigation geometry remain untouched.
 */
export function getStairDisplayCutouts(floor, { observedCutouts = null } = {}) {
  return displayLayoutsForFloor(floor)
    .flatMap((layout) =>
      layout.incomingDisplay ? [layout, layout.incomingDisplay] : [layout],
    )
    .filter((layout) => layout.displayCutout)
    .flatMap((layout) => {
      const reference = stairScanReference(layout);
      if (
        (!observedCutouts || layout.aProfile) &&
        (reference || layout.centralWell || layout.profileCutout)
      )
        return structuralStairOpenings(
          layout,
          floor,
          reference || { assetId: "plan-only" },
        );
      const scanOpenings = observedCutouts
        ? observedCutouts(layout, { floor })
        : [];
      if (observedCutouts && layout.scanDerivedCutout) return scanOpenings;
      const world = ([u, v]) => [
        layout.frame.origin[0] +
          layout.frame.axisU[0] * u * layout.frame.size[0] +
          layout.frame.axisV[0] * v * layout.frame.size[1],
        layout.frame.origin[1] +
          layout.frame.axisU[1] * u * layout.frame.size[0] +
          layout.frame.axisV[1] * v * layout.frame.size[1],
      ];
      // Only the descent crossing the selected floor needs an opening. Cutting
      // the whole cell would remove the common entrance landing and make the
      // partition appear to float over a black void.
      const middleOpenings =
        layout.incomingDisplayOnly && !layout.iMainProfile
          ? layout.flights
              .filter((flight) => Math.abs(flight.topFraction) < 1e-6)
              .flatMap((flight) => {
                const a = world(flight.from),
                  b = world(flight.to);
                const dx = b[0] - a[0],
                  dz = b[1] - a[1],
                  length = Math.hypot(dx, dz);
                const alongU =
                  Math.abs(flight.to[0] - flight.from[0]) >
                  Math.abs(flight.to[1] - flight.from[1]);
                const half =
                  (flight.width ??
                    flight.widthFraction * layout.frame.size[alongU ? 1 : 0]) /
                    2 +
                  0.03;
                const side = [(-dz / length) * half, (dx / length) * half];
                const opening = [
                  [a[0] + side[0], a[1] + side[1]],
                  [b[0] + side[0], b[1] + side[1]],
                  [b[0] - side[0], b[1] - side[1]],
                  [a[0] - side[0], a[1] - side[1]],
                ];
                // Photo frames are approximate rectangles; native stair cells may
                // have wall notches. Clip inside the known inset cell instead of
                // dropping the entire opening when one corner meets a notch.
                return layout.displayCutoutPoints
                  ? polygonClipping
                      .intersection([opening], [layout.displayCutoutPoints])
                      .map((polygon) => polygon[0].slice(0, -1))
                  : [opening];
              })
          : null;
      const openings =
        middleOpenings ||
        (layout.displayCutoutFootprints
          ? layout.displayCutoutFootprints.map((points) => points.map(world))
          : [layout.displayCutoutPoints || layout.footprint.map(world)]);
      const merged = scanOpenings.length
        ? polygonClipping
            .union(
              ...[...openings, ...scanOpenings.map((o) => o.points)].map(
                (points) => [points],
              ),
            )
            .map((polygon) => polygon[0].slice(0, -1))
        : openings;
      return merged.map((points, index) => ({
        layoutId: layout.id,
        sourcePolygonIds: layout.sourcePolygonIds,
        openingIndex: index,
        points,
        ...(scanOpenings.length
          ? {
              geometryEvidence:
                "existing-opening-union-observed-descending-scan-projection",
              sourceSha256: scanOpenings[0].sourceSha256,
            }
          : {}),
      }));
    });
}

export function withStairDisplayCutouts(polygon, cutouts, applied) {
  const holes = cutouts.filter(
    (cutout) =>
      cutout.points.every((point) => inRing(point, polygon.points)) &&
      !polygonClipping.difference([cutout.points], [polygon.points]).length,
  );
  if (!holes.length) return polygon;
  const mergedHoles = [...(polygon.holes || [])];
  for (const cutout of holes) {
    applied?.add(cutout);
    let ring = cutout.points;
    for (let i = 0; i < mergedHoles.length; ) {
      const union = polygonClipping.union([ring], [mergedHoles[i]]);
      if (union.length === 1 && union[0].length === 1) {
        ring = union[0][0].slice(0, -1);
        mergedHoles.splice(i, 1);
        i = 0;
      } else i++;
    }
    mergedHoles.push(ring);
  }
  return {
    ...polygon,
    holes: mergedHoles,
  };
}

/** A display path through observed flights and their landings.
 * Heights are the same approximate heights used by the stair mesh.
 */
export function getStairRoutePaths(
  route,
  floor,
  floorRise = 3.6,
  { stack = false, registered } = {},
) {
  const layouts = displayLayoutsForFloor(floor).filter(
    (layout) =>
      layout.routingStatus !== "display-only-no-source-transition" &&
      (!isSchematic(layout) ||
        layout.standardProfile ||
        layout.aProfile ||
        layout.iMainProfile ||
        layout.entranceReturn ||
        layout.partialDeparture ||
        layout.geometrySource === "sports-gallery" ||
        layout.geometrySource === "sports-hall-flight"),
  );
  const paths = [];
  for (const transition of route?.transitions || []) {
    const departing = transition.fromFloorId === floor.id;
    const arriving = transition.toFloorId === floor.id;
    if (!departing && !arriving) continue;
    if (transition.geometryStatus === "stromynka-main") {
      const path = paradePath(
        transition,
        floor,
        layouts.find((l) => l.parade),
        floorRise,
        stack,
      );
      if (path) paths.push(path);
      continue;
    }
    if (transition.geometryStatus === "itht-vestibule") {
      const path = kStairPath(
        transition,
        floor,
        layouts.find((l) => l.kVestibule),
        floorRise,
        stack,
      );
      if (path) paths.push(path);
      continue;
    }
    let layout =
      layouts.find((item) =>
        item.sourceMarkerIds?.includes(transition.sourceEdgeId),
      ) ||
      layouts.find((item) => {
        if (item.strictSourceMarkerMatch) return false;
        const anchor = departing ? transition.point : transition.targetPoint;
        const polygon = floor.polygons.find((p) => p.id === item.fitAreaId);
        return polygon && inRing(anchor, polygon.points);
      });
    if (
      !layout ||
      (layout.altair && !matchesAltairStep(transition)) ||
      (layout.iMainProfile &&
        (transition.geometryStatus !== "schematic-i-main" ||
          !layout.branchLandings[transition.iBranch])) ||
      (layout.entranceReturn &&
        transition.geometryStatus !== "schematic-entrance-return") ||
      (layout.geometrySource === "sports-gallery" &&
        transition.geometryStatus !== "schematic-gallery") ||
      (layout.geometrySource === "sports-hall-flight" &&
        transition.geometryStatus !== "sports-hall-flight")
    )
      continue;
    if (stack) layout = entranceSection(layout, registered);
    const middleFloor = Boolean(layout.incomingDisplay);
    if (layout.incomingDisplay?.sourceEdgeIds.includes(transition.sourceEdgeId))
      layout = layout.incomingDisplay;
    const fromLevel = route.segments?.find(
      (segment) => segment.floorId === transition.fromFloorId,
    )?.nodes?.[0]?.sourceLevel;
    const targetLevel = route.segments?.find(
      (segment) => segment.floorId === transition.toFloorId,
    )?.nodes?.[0]?.sourceLevel;
    const arrivingAtLowerLevel =
      arriving && fromLevel != null && fromLevel > floor.level;
    if (
      !departing &&
      layout.levelRole !== "upper-arrival" &&
      !arrivingAtLowerLevel
    )
      continue;
    if (
      departing &&
      targetLevel != null &&
      targetLevel < floor.level &&
      layout.levelRole !== "upper-arrival"
    )
      continue;
    // Same-level graph stairs have no reliable rise in these source data.
    if (transition.fromFloorId === transition.toFloorId) continue;
    let flights = layout.flights.filter(
      (flight) =>
        flight.branch !== "side" &&
        (!layout.iMainProfile || flight.branch === transition.iBranch) &&
        (!flight.sourceTransitionId ||
          flight.sourceTransitionId === transition.sourceEdgeId),
    );
    if (middleFloor && !stack)
      flights = flights.filter(
        (flight) =>
          Math.abs(flight.baseFraction) < 1e-6 ||
          Math.abs(flight.topFraction) < 1e-6,
      );
    if (!flights.length) continue;
    const world = ([u, v], fraction) => [
      layout.frame.origin[0] +
        layout.frame.axisU[0] * u * layout.frame.size[0] +
        layout.frame.axisV[0] * v * layout.frame.size[1],
      defaults.baseElevation + fraction * floorRise + 0.07,
      layout.frame.origin[1] +
        layout.frame.axisU[1] * u * layout.frame.size[0] +
        layout.frame.axisV[1] * v * layout.frame.size[1],
    ];
    const points = [];
    if (layout.landingStart)
      points.push(world(layout.landingStart, flights[0].baseFraction));
    const branchPath = layout.branchPaths?.[transition.sourceEdgeId];
    if (branchPath)
      points.push(world(branchPath.start, flights[0].baseFraction));
    if (flights[0].approach)
      points.push(world(flights[0].approach, flights[0].baseFraction));
    if (layout.routeStart) {
      if (transition.iitPartial) {
        flights = flights.slice(1);
        for (const p of layout.routeLanding.slice(1))
          points.push(world(p, flights[0].baseFraction));
      } else points.push(world(layout.routeStart, flights[0].baseFraction));
    }
    const via =
      layout.branchLandings?.[transition.iBranch] || layout.routeLanding;
    for (const [index, flight] of flights.entries()) {
      const a = world(flight.routeFrom || flight.from, flight.baseFraction),
        b = world(flight.routeTo || flight.to, flight.topFraction);
      const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const n =
        flight.treadCount ??
        Math.max(4, Math.min(28, Math.round(run / defaults.visualTreadLength)));
      const landing = layout.routeJunctions?.[index - 1] || via;
      if (index > 0 && landing)
        for (const p of landing) points.push(world(p, flight.baseFraction));
      points.push(a);
      for (let i = 0; i < n; i++) {
        const last = i + 1 === n;
        const y = last ? b[1] : a[1] + ((b[1] - a[1]) * (i + 1)) / n;
        points.push([
          a[0] + ((b[0] - a[0]) * i) / n,
          y,
          a[2] + ((b[2] - a[2]) * i) / n,
        ]);
        points.push(
          last
            ? b
            : [
                a[0] + ((b[0] - a[0]) * (i + 1)) / n,
                y,
                a[2] + ((b[2] - a[2]) * (i + 1)) / n,
              ],
        );
      }
    }
    if (branchPath)
      points.push(world(branchPath.end, flights.at(-1).topFraction));
    if (flights.at(-1).exit)
      points.push(world(flights.at(-1).exit, flights.at(-1).topFraction));
    if (layout.landingEnd)
      points.push(world(layout.landingEnd, flights.at(-1).topFraction));
    if (layout.routeEnd)
      points.push(world(layout.routeEnd, flights.at(-1).topFraction));
    if (
      (departing && layout.levelRole === "upper-arrival") ||
      arrivingAtLowerLevel
    )
      points.reverse();
    paths.push({
      sourceEdgeId: transition.sourceEdgeId,
      floorId: floor.id,
      points,
      layoutId: layout.id,
      ...(layout.altair ? { altair: true } : {}),
      partialArrival: layout.partialArrival,
      sectionAtLanding: layout.sectionAtLanding,
      behindCore: !!layout.dCore,
      status: layout.dEntry
        ? "bti-plan-approximate-height"
        : layout.iMainProfile
          ? "schematic-i-main"
          : layout.entranceReturn
            ? "schematic-entrance-return"
            : layout.partialDeparture || layout.partialArrival
              ? "conditional-partial-flight"
              : layout.shapeReviewStatus === "vr-plan-observed"
                ? layout.geometryStatus
                : layout.geometrySource === "sports-gallery"
                  ? "schematic-gallery"
                  : layout.geometrySource === "sports-hall-flight"
                    ? "sports-hall-flight"
                    : "photo-shape-approximate-height",
      sourcePoint: departing ? transition.point : transition.targetPoint,
      anchorAtEnd: !departing,
      descending: layout.levelRole === "upper-arrival" && departing,
    });
  }
  return paths;
}

/** Photo evidence adds a physical stair symbol, never an unproven graph edge. */
export function getPhotoStairMarkers(
  floor,
  layouts = displayLayoutsForFloor(floor),
) {
  return layouts.map((layout) => ({
    id: `photo-stair:${layout.id}`,
    layoutId: layout.id,
    fitAreaId: layout.fitAreaId,
    label: `${stairDisplayLabels.get(layout.id) || layout.label}${layout.building ? ` · корпус ${layout.building}` : ""}`,
    ...(stairDisplayLabels.has(layout.id) ? { sourceLabel: layout.label } : {}),
    ...(layout.parade ? paradeIdentity : {}),
    kind: "stairs",
    building: layout.building,
    center: layout.center,
    position: layout.center,
    campusId: layout.campusId,
    floorId: layout.floorId,
    hasPolygon: false,
    source:
      layout.shapeReviewStatus === "bti-plan"
        ? layout.geometryEvidence || "building-5-pm-7"
        : layout.shapeReviewStatus === "vr-plan-observed"
          ? "official-vr-and-plan"
          : layout.existenceStatus === "source-graph-existence"
            ? "source-navigation-graph"
            : layout.existenceStatus === "user-confirmed-existence"
              ? "user-confirmed-location"
              : "photo-fire-plan",
    confidence:
      layout.shapeReviewStatus === "bti-plan"
        ? "source-plan"
        : layout.shapeReviewStatus === "vr-plan-observed"
          ? "vr-plan"
          : layout.existenceStatus === "source-graph-existence"
            ? "source-graph"
            : layout.existenceStatus === "user-confirmed-existence"
              ? "user-confirmed-existence"
              : "photo-plan",
    existenceStatus: layout.existenceStatus,
    destinationLabel:
      layout.id === "v-78-floor1-user-stair-basement"
        ? "ИВЦ · номер этажа уточняется"
        : layout.destinationLabel,
    destinationStatus: layout.destinationStatus,
    routingStatus: layout.routingStatus,
    note:
      ["bti-plan", "vr-plan-observed"].includes(layout.shapeReviewStatus) ||
      layout.geometrySource === "grand-upper-profile" ||
      layout.dCore ||
      layout.aProfile ||
      layout.lectureWing ||
      (layout.sideProfile && !layout.sourceMarkerIds.length)
        ? layout.note
        : layout.incomingDisplay?.partialArrival
          ? layout.note
          : layout.incomingDisplay
            ? "На этом этаже показаны ближайшие марши вверх и вниз в разрезе. Высоты и размеры приблизительные."
            : isSchematic(layout)
              ? layout.note
              : layout.id === a146Stair.layoutId
                ? a146Stair.note
                : layout.displayOnlyArrival
                  ? "На последнем доступном плане корпуса показан приходящий снизу марш. Продолжение выше не подтверждено; высота и направление внутри клетки приблизительны."
                  : layout.note,
    shapeReviewStatus: layout.shapeReviewStatus,
    geometryStatus: layout.geometryStatus,
    geometrySource: layout.geometrySource,
    geometryEvidence: layout.geometryEvidence,
    ...(layout.planEvidence ? { planEvidence: layout.planEvidence } : {}),
    dimensionsStatus: layout.dimensionsStatus,
    enclosureStatus: layout.enclosureStatus,
    anchorLayoutId: layout.anchorLayoutId,
    levelRole: layout.levelRole,
    levelRoleSource: layout.levelRoleSource,
    displayOnlyArrival: layout.displayOnlyArrival,
    incomingDisplay: layout.incomingDisplay
      ? {
          sourceLowerLayoutId: layout.incomingDisplay.sourceLowerLayoutId,
          sourcePhotoIds: layout.incomingDisplay.sourcePhotoIds,
          evidence: layout.incomingDisplay.evidence,
        }
      : undefined,
    sourcePhotoIds:
      layout.incomingDisplay?.sourcePhotoIds || layout.sourcePhotoIds,
    sourcePhotos: layout.incomingDisplay?.sourcePhotos || layout.sourcePhotos,
    shapeSourcePhotoIds: layout.shapeSourcePhotoIds,
    shapeSourcePhotos: layout.shapeSourcePhotos,
    nativeCoverageException: layout.nativeCoverageException,
    targets: [],
  }));
}

/** Resolve by explicit layout ID or the same native containing area. */
export function stairLayoutFor(marker, floor) {
  return matchStairLayout(marker, floor, displayLayoutsForFloor(floor));
}

function matchStairLayout(marker, floor, layouts) {
  const explicit = layouts.find((layout) => layout.id === marker.layoutId);
  if (explicit) return explicit;
  const anchor = marker.position || marker.center;
  if (!finitePoint(anchor)) return null;
  const sourceIds = marker.sourceIds || [marker.id];
  const graphMatch = layouts.find((layout) => {
    if (!layout.sourceMarkerIds?.some((id) => sourceIds.includes(id)))
      return false;
    if (
      layout.strictSourceMarkerMatch &&
      !(layout.sourcePortals?.length
        ? layout.sourcePortals.some(
            (portal) =>
              sourceIds.includes(portal.sourceEdgeId) &&
              Math.hypot(
                anchor[0] - portal.position[0],
                anchor[1] - portal.position[1],
              ) <= 0.0001,
          )
        : Math.hypot(
            anchor[0] - layout.center[0],
            anchor[1] - layout.center[1],
          ) <= 0.0001)
    )
      return false;
    // One graph edge may have several source endpoints on the same level.
    // A hall region only owns the endpoints actually inside its source hall.
    if (!layout.containerAreaId) return true;
    const container = floor.polygons.find(
      (polygon) => polygon.id === layout.containerAreaId,
    );
    return (
      container &&
      inRing(anchor, container.points) &&
      !(container.holes || []).some((hole) => inRing(anchor, hole))
    );
  });
  if (graphMatch) return graphMatch;
  const areaId = marker.fitAreaId || containingArea(anchor, floor)?.id;
  const areaMatch = layouts.find(
    (layout) => !layout.strictSourceMarkerMatch && layout.fitAreaId === areaId,
  );
  if (areaMatch) return areaMatch;
  // Some photographed stair cells retain a room label in the original catalogue.
  return (
    layouts.find((layout) => {
      if (layout.strictSourceMarkerMatch) return false;
      const polygon = floor.polygons.find(
        (candidate) => candidate.id === layout.fitAreaId,
      );
      return (
        polygon &&
        inRing(anchor, polygon.points) &&
        !(polygon.holes || []).some((hole) => inRing(anchor, hole))
      );
    }) || null
  );
}

/** Prefer the other view of this physical stair over a nearby overlapping stair. */
export function resolveStairTarget(marker, sourceFloor, targetFloor, target) {
  const candidates = getMapStairMarkers(targetFloor);
  // Printed parts of the same landing can have different floor ranges.
  // Never recover a closed or stale target from a nearby icon.
  if (sourceFloor.campusId === "mp-1" && marker.kind === "stairs") {
    const current = getMapStairMarkers(sourceFloor).find(
      (m) => m.id === marker.id,
    );
    const exact = (link, dest, plan) =>
      link?.floorId === plan.id &&
      link?.sourceId === dest.id &&
      link.center?.length === 2 &&
      link.center.every((v, i) => v === dest.center?.[i]);
    if (
      !current?.shaftId ||
      !current.symbolSide ||
      !current.targets.some(
        (t) => t.floorId === targetFloor.id && t.sourceId === target?.sourceId,
      )
    )
      return null;
    return (
      candidates.find(
        (dest) =>
          dest.shaftId === current.shaftId &&
          dest.symbolSide === current.symbolSide &&
          exact(target, dest, targetFloor) &&
          dest.targets.some((t) => exact(t, current, sourceFloor)),
      ) || null
    );
  }
  if (marker.geometrySource === "stromynka-main") {
    if (
      !marker.targets?.some(
        (t) =>
          t.sourceId === target?.sourceId &&
          t.floorId === targetFloor.id &&
          target.floorId === t.floorId &&
          t.center.every((v, i) => v === target.center?.[i]),
      )
    )
      return null;
    return (
      candidates.find(
        (c) =>
          c.geometrySource === marker.geometrySource &&
          c.targets?.some(
            (t) =>
              t.floorId === sourceFloor.id && t.sourceId === target.sourceId,
          ) &&
          c.graphAnchors.some((a) =>
            a.center.every((v, i) => v === target.center[i]),
          ),
      ) || null
    );
  }
  if (marker.stromynkaShaft) {
    if (
      sourceFloor.id !== marker.floorId ||
      target?.floorId !== targetFloor.id ||
      !marker.targets?.some(
        (t) =>
          t.floorId === targetFloor.id &&
          t.sourceId === target.sourceId &&
          t.center.every((v, i) => v === target.center?.[i]),
      )
    )
      return null;
    return (
      candidates.find(
        (c) =>
          c.stromynkaShaft === marker.stromynkaShaft &&
          c.center.every((v, i) => v === target.center[i]) &&
          c.targets?.some(
            (t) =>
              t.floorId === sourceFloor.id &&
              t.sourceId === target.sourceId &&
              t.center.every((v, i) => v === marker.center[i]),
          ),
      ) || null
    );
  }
  if (marker.stairDirection)
    return (
      candidates.find(
        (candidate) =>
          candidate.shaftId === marker.shaftId &&
          candidate.stairDirection === -marker.stairDirection &&
          candidate.targets?.some(
            (t) =>
              t.sourceId === target.sourceId && t.floorId === sourceFloor.id,
          ) &&
          candidate.center.every((v, i) => v === target.center?.[i]),
      ) || null
    );
  const paired = stairLayoutFor(marker, sourceFloor)?.pairedLayoutId;
  return (
    (paired && candidates.find((candidate) => candidate.layoutId === paired)) ||
    candidates.find(
      (candidate) =>
        target.center &&
        [
          candidate.center,
          ...(candidate.graphAnchors || []).map((anchor) => anchor.center),
        ].some(
          (point) =>
            point &&
            Math.hypot(
              point[0] - target.center[0],
              point[1] - target.center[1],
            ) < 1,
        ),
    ) ||
    null
  );
}

/** Merge photo shapes with original graph transitions, preserving their endpoints. */
export function getMapStairMarkers(floor, cache = stairCacheFor(floor)) {
  if (cache.markers) return cache.markers;
  const layouts = displayLayoutsForFloor(floor, cache);
  // Altair keeps its registered IDs, individual site labels and old URLs.
  const photos = getPhotoStairMarkers(
    floor,
    layouts.filter((l) => !l.altair),
  ).map((marker) => ({
    ...marker,
    sourceIds: [],
    graphAnchors: [],
  }));
  const byLayout = new Map(photos.map((marker) => [marker.layoutId, marker]));
  const unmatched = [];
  for (const marker of getFloorMarkers(floor)) {
    if (marker.kind === "entrance" || marker.corridorSign) continue;
    const layout = matchStairLayout(marker, floor, layouts);
    const photo = layout && byLayout.get(layout.id);
    if (!photo) {
      unmatched.push(marker);
      continue;
    }
    photo.sourceIds.push(...(marker.sourceIds || [marker.id]));
    if (layout.parade && marker.graphAnchors)
      photo.graphAnchors.push(...marker.graphAnchors);
    else
      photo.graphAnchors.push({
        id: marker.id,
        center: marker.center,
        position: marker.position,
        sourceIds: marker.sourceIds || [marker.id],
      });
    for (const target of marker.targets || []) {
      if (
        !photo.targets.some(
          (existing) =>
            existing.floorId === target.floorId &&
            JSON.stringify(existing.center) === JSON.stringify(target.center),
        )
      )
        photo.targets.push({ ...target });
    }
  }
  for (const photo of photos) photo.sourceIds = [...new Set(photo.sourceIds)];
  return (cache.markers = immutableSnapshot([...photos, ...unmatched]));
}

/** Resolve the whole floor against one checked source snapshot per render. */
export function mappedStairLayouts(floor) {
  const cache = stairCacheFor(floor);
  if (!cache.mapped) {
    const layouts = displayLayoutsForFloor(floor, cache);
    cache.mapped = Object.freeze(
      getMapStairMarkers(floor, cache).map((marker) =>
        Object.freeze({
          marker,
          layout: matchStairLayout(marker, floor, layouts),
        }),
      ),
    );
  }
  return cache.mapped;
}

/** Confirmed display modules are searchable without rewriting the source index. */
export function withConfirmedStairSearch(index = [], floors = []) {
  const entries = index.filter(
    (place) => place.searchEvidence !== "user-confirmed-stair-display",
  );
  for (const floor of floors)
    for (const marker of getMapStairMarkers(floor)) {
      // The campus nickname points to the stair at the main entrance hall.
      const mainStair = marker.layoutId === "v-78-floor2-photo-stair-wide-hall";
      // The lobby is the destination of a straight walk. Its staircase
      // is a different endpoint even though both share one floor polygon.
      const hallStair = marker.geometrySource === "sports-hall-flight";
      const parade = marker.geometrySource === "stromynka-main";
      const iit = marker.geometrySource === "iit-glass-stair";
      const dSide = marker.geometrySource === "d-side-pm-8";
      const centralD =
        marker.planEvidence === "building-6-pm-8" && marker.sourceIds?.length;
      if (
        centralD ||
        parade ||
        marker.stromynkaShaft ||
        dSide ||
        mainStair ||
        hallStair ||
        iit ||
        (isSchematic(marker) &&
          !index.some((place) => place.id === marker.fitAreaId))
      )
        entries.push({
          ...marker,
          ...(dSide
            ? {
                searchSummary:
                  "Корпус Д · " +
                  floor.buildingLevels.Д +
                  " этаж · проход не проверен",
                searchAliases: [
                  "боковая лестница Д",
                  marker.label.split(" · ")[0] + " Д",
                  "лестница Д",
                ],
              }
            : {}),
          ...(centralD
            ? {
                searchAliases: [
                  "лестница Д",
                  "центральная лестница корпуса Д",
                  ...(marker.floorId === "v-78-floor0"
                    ? ["широкие ступени корпуса Д"]
                    : []),
                ],
              }
            : {}),
          ...(iit
            ? {
                searchAliases: [
                  "стеклянная лестница",
                  "малая лестница холла",
                  "малая прямая лестница",
                  "лестница ИИТ",
                  "ИИТ лестница",
                ],
              }
            : {}),
          ...(hallStair
            ? {
                searchAliases:
                  floor.id === "v-78-floor0"
                    ? ["лестница в спортзал", "подъём в большой зал"]
                    : ["спуск к раздевалкам", "спуск из большого зала"],
              }
            : {}),
          ...(mainStair
            ? { label: "Главная лестница", searchAliases: ["штаны"] }
            : {}),
          searchEvidence: "user-confirmed-stair-display",
        });
    }
  return entries;
}

/** Present the one source room polygon identified as a stair on IMG_3221.
 * Keep its original catalogue ID and geometry, so links and route anchors do
 * not move. Other polygons labelled A146 are separate places and stay intact.
 */
export function presentStairIdentity(place, floor = null) {
  // A tap on the relief and a tap on the surrounding polygon lead to
  // the same named doorway. Neither is a portal to another floor.
  if (
    floor?.id === a146Stair.floorId &&
    place?.id === "photo-stair:" + a146Stair.layoutId &&
    place.geometrySource === "a146-door-and-plan" &&
    place.fitAreaId === a146Stair.polygonId
  ) {
    const cell = floor.polygons?.find((a) => a.id === a146Stair.polygonId);
    if (cell)
      return {
        ...presentStairIdentity(cell, floor),
        sourcePlaceId: place.id,
        campusId: floor.campusId,
        floorId: floor.id,
      };
  }
  if (
    floor?.sportsPassage &&
    ["v-78-floor0-area-271", "v-78-floor1-area-545"].includes(place?.id)
  ) {
    const marker = getMapStairMarkers(floor).find(
      (m) => m.geometrySource === "sports-stair-a" && m.fitAreaId === place.id,
    );
    if (marker)
      return {
        ...place,
        ...marker,
        sourcePlaceId: place.id,
        sourceKind: place.kind,
      };
  }
  if (place && floor && namedFirstFloorCells.has(place.id)) {
    const named = firstFloorSchematicLayoutsForFloor(floor).find(
      (layout) =>
        !layout.sourceMarkerIds.length && layout.fitAreaId === place.id,
    );
    if (named) {
      const marker = getMapStairMarkers(floor).find(
        (m) => m.layoutId === named.id,
      );
      if (marker)
        return {
          ...place,
          ...marker,
          sourcePlaceId: place.id,
          sourceLabel: place.label,
          sourceKind: place.kind,
        };
    }
  }
  if (place?.kind === "stairs" && floor) {
    const libraries = libraryStairLayoutsForFloor(floor);
    if (libraries.length) {
      const marker = getMapStairMarkers(floor).find(
        (candidate) =>
          libraries.some((layout) => candidate.layoutId === layout.id) &&
          (candidate.id === place.id ||
            candidate.sourceIds.includes(place.id) ||
            candidate.graphAnchors.some((anchor) => anchor.id === place.id)),
      );
      if (marker) return { ...place, ...marker };
    }
  }
  if (
    !place ||
    place.id !== a146Stair.polygonId ||
    (place.floorId && place.floorId !== a146Stair.floorId) ||
    (place.campusId && place.campusId !== "v-78") ||
    (floor && floor.id !== a146Stair.floorId)
  )
    return place;
  const layout = registry.layouts.find(
    (candidate) => candidate.id === a146Stair.layoutId,
  );
  const marker = floor
    ? getMapStairMarkers(floor).find(
        (candidate) => candidate.layoutId === a146Stair.layoutId,
      )
    : null;
  return {
    ...place,
    kind: "stairs",
    label: stairDisplayLabels.get(a146Stair.layoutId),
    sourceLabel: place.sourceLabel || place.label,
    sourceKind: place.sourceKind || place.kind,
    layoutId: a146Stair.layoutId,
    fitAreaId: a146Stair.polygonId,
    sourcePhotoIds: layout.sourcePhotoIds,
    sourcePhotos: layout.sourcePhotos,
    note: a146Stair.note,
    ...(marker
      ? {
          targets: marker.targets,
          sourceIds: marker.sourceIds,
          graphAnchors: marker.graphAnchors,
        }
      : {}),
  };
}

function pointSymbol(marker, anchor, areaId, compact) {
  const group = new THREE.Group();
  group.name = "Лестница · только исходная точка, форма неизвестна";
  group.position.set(anchor[0], 0, anchor[1]);
  group.userData = {
    room: marker,
    sourceAnchor: [...anchor],
    geometryCenter: [...anchor],
    fitAreaId: areaId,
    geometryStatus: "source-marker-only",
    approximate: true,
    note: "Положение есть в источнике; форма маршей не подтверждена, поэтому объёмная лестница не придумана.",
  };
  const radius = compact
    ? Math.max(0.647, defaults.unknownMarkerRadius)
    : Math.max(defaults.unknownMarkerRadius, 0.95);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({ color: 0x5475a5 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.16;
  disc.userData = { room: marker, geometryStatus: "source-marker-only" };
  group.add(disc);
  // Scene batching retains meshes, not LineSegments. The old white arrows
  // disappeared in the actual map, leaving a tiny, ambiguous coloured dot.
  // Keep this explicitly flat symbol: it is not an invented flight profile.
  const arrow = [
    [-0.09, -0.57],
    [0.09, -0.57],
    [0.09, 0.22],
    [0.27, 0.22],
    [0, 0.56],
    [-0.27, 0.22],
    [-0.09, 0.22],
  ];
  const directions = marker.stairDirection ? [marker.stairDirection] : [-1, 1];
  const shapes = directions.map(
    (direction) =>
      new THREE.Shape(
        arrow.map(
          ([x, z]) =>
            new THREE.Vector2(
              x + (marker.stairDirection ? -0.39 : direction * 0.32),
              z * direction,
            ),
        ),
      ),
  );
  if (marker.stairDirection) {
    // A stepped profile beside the arrow distinguishes a change of level
    // from a compass direction. This is a glyph, never a modeled flight.
    const steps = [
      [-0.12, -0.44],
      [0.04, -0.44],
      [0.04, -0.1],
      [0.29, -0.1],
      [0.29, 0.24],
      [0.49, 0.24],
      [0.49, 0.43],
      [0.69, 0.43],
      [0.69, 0.06],
      [0.47, 0.06],
      [0.47, -0.28],
      [0.22, -0.28],
      [0.22, -0.62],
      [-0.12, -0.62],
    ];
    shapes.push(
      new THREE.Shape(steps.map(([x, z]) => new THREE.Vector2(x, z))),
    );
    group.userData.stairDirection = marker.stairDirection;
  }
  const glyph = new THREE.Mesh(
    new THREE.ShapeGeometry(shapes).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf2f7ef }),
  );
  glyph.position.y = 0.18;
  glyph.scale.setScalar(radius / 0.95);
  glyph.userData = { room: marker, geometryStatus: "source-marker-only" };
  group.add(glyph);
  return group;
}

/**
 * Render observed plan flights/landings in their native frame. Vertical rise,
 * tread count, rail dimensions and ascent direction are explicitly approximate.
 * Unknown layouts remain point symbols instead of receiving a generic U stair.
 */
export function createStaircase(
  marker,
  floor,
  assumptions = {},
  renderOptions = {},
) {
  const anchor = marker?.position || marker?.center;
  if (!finitePoint(anchor)) return new THREE.Group();
  const { layout: registeredLayout = stairLayoutFor(marker, floor) } =
    renderOptions;
  const incoming = !renderOptions.stack
    ? registeredLayout?.incomingDisplay
    : null;
  let layout = renderOptions.stack
    ? entranceSection(registeredLayout, renderOptions.registered)
    : registeredLayout;
  if (
    renderOptions.stack &&
    layout?.kVestibule &&
    floor.level === 0 &&
    renderOptions.upperVestibule
  ) {
    layout = { ...layout, landings: [] };
  }
  if (
    renderOptions.stack &&
    layout?.kVestibule &&
    floor.level === 1 &&
    renderOptions.lowerVestibule
  ) {
    layout = { ...layout, flights: layout.flights.filter((f) => f.local) };
  }
  if (renderOptions.stack && layout?.iMainProfile)
    layout = iStackSection(layout, renderOptions.registered);
  if (renderOptions.stack && layout?.incomingDisplay?.partialArrival) {
    // The lower level only contains a conditional departure. Its top
    // counterpart is attached to this slab, also in a stacked view.
    const half = layout.incomingDisplay;
    layout = {
      ...layout,
      flights: [...half.flights, ...layout.flights],
      landings: [
        ...half.landings.filter((l) => l.elevationFraction <= 0),
        ...layout.landings,
      ],
    };
  }
  if (incoming) {
    const up = layout.flights.filter(
      (flight) => Math.abs(flight.baseFraction) < 1e-6,
    );
    const down = incoming.flights.filter(
      (flight) => Math.abs(flight.topFraction) < 1e-6,
    );
    const upper = Math.max(...up.map((flight) => flight.topFraction));
    const lower = Math.min(...down.map((flight) => flight.baseFraction));
    layout = {
      ...layout,
      flights: [...up, ...down],
      landings: [
        ...layout.landings.filter(
          (landing) => landing.elevationFraction <= upper,
        ),
        ...incoming.landings.filter(
          (landing) =>
            landing.elevationFraction >= lower && landing.elevationFraction < 0,
        ),
      ],
      sourcePhotoIds: incoming.sourcePhotoIds,
      sourcePhotos: incoming.sourcePhotos,
    };
  }
  if (!layout)
    return pointSymbol(
      marker,
      anchor,
      containingArea(anchor, floor)?.id || null,
      ["s-20", "mp-1", "v-86"].includes(floor.campusId),
    );
  const overrides = assumptions.stairs || assumptions;
  const options = {
    ...defaults,
    ...overrides,
    colors: { ...defaults.colors, ...overrides.colors },
  };
  const rise = Number.isFinite(layout.verticalRise)
    ? layout.verticalRise
    : Number.isFinite(overrides.floorRise)
      ? overrides.floorRise
      : assumptions.floorHeight || defaults.floorRise;
  const base = options.baseElevation,
    slab = options.slabThickness;
  const group = new THREE.Group();
  group.position.set(anchor[0], 0, anchor[1]);
  const userConfirmed = layout.existenceStatus === "user-confirmed-existence";
  const schematic = isSchematic(layout);
  const geometryStatus = ["bti-plan", "vr-plan-observed"].includes(
    layout.shapeReviewStatus,
  )
    ? layout.geometryStatus
    : schematic
      ? layout.shapeReviewStatus
      : userConfirmed
        ? "user-confirmed-stair-approximate-geometry"
        : "photo-plan-layout-approximate-vertical";
  group.name = layout.altair
    ? layout.label + " · по панорамам Альтаира"
    : layout.shapeReviewStatus === "bti-plan"
      ? layout.label + " · по поэтажному плану"
      : layout.kVestibule
        ? layout.label + " · по экскурсии ИТХТ"
        : layout.shapeReviewStatus === "user-authorized-schematic"
          ? `${layout.label} · условная модель, форма уточняется`
          : userConfirmed
            ? `${layout.label} · схема по описанию, размеры приблизительные`
            : `${layout.label} · план ${layout.sourcePhotoIds.join(", ")}`;
  group.userData = {
    room: marker,
    approximate: true,
    geometryStatus,
    sourceAnchor: [...anchor],
    geometryCenter: [...(layout.geometryCenter || layout.center)],
    shapeReviewStatus: layout.shapeReviewStatus,
    geometrySource: layout.geometrySource,
    geometryEvidence: layout.geometryEvidence,
    ...(layout.planEvidence ? { planEvidence: layout.planEvidence } : {}),
    dimensionsStatus: layout.dimensionsStatus,
    sourceGraphAnchors: marker.graphAnchors,
    middleFloorCutaway: Boolean(incoming),
    incomingLayoutId: incoming?.id,
    incomingEvidence: incoming?.evidence,
    enclosureStatus: layout.enclosureStatus,
    fitAreaId: layout.fitAreaId,
    layoutId: layout.id,
    sourcePhotoIds: layout.sourcePhotoIds,
    shape: layout.shape,
    horizontalStatus: layout.placementStatus,
    verticalStatus: layout.verticalStatus,
    ascentDirectionStatus: layout.ascentDirectionStatus,
    nativeCoverageException: layout.nativeCoverageException,
    existenceStatus: layout.existenceStatus,
    evidence: layout.evidence,
    destinationStatus: layout.destinationStatus,
    routingStatus: layout.routingStatus,
    levelRole: layout.levelRole,
    levelRoleSource: layout.levelRoleSource,
    displayOnlyArrival: layout.displayOnlyArrival,
    floorRise: rise,
    assumptionsUrl: "/data/stair-assumptions.json",
    layoutsUrl: "/data/stair-layouts.json",
    note:
      ["bti-plan", "vr-plan-observed"].includes(layout.shapeReviewStatus) ||
      layout.geometrySource === "grand-upper-profile" ||
      layout.dCore ||
      layout.aProfile ||
      layout.lectureWing ||
      (layout.sideProfile && !layout.sourceMarkerIds.length)
        ? layout.note
        : layout.displayOnlyArrival
          ? "Приходящий снизу марш на последнем доступном плане корпуса; выше переход не подтверждён. Форма по местному фотоплану, вертикальные размеры приблизительны."
          : schematic || userConfirmed
            ? layout.note
            : "Марши и площадки — по пожарному плану; высота, число ступеней и поручни приблизительны.",
  };
  if (layout.parade)
    return attachParade(group, layout, base, rise, renderOptions.stack);
  const scanned =
    renderOptions.observedRenderer &&
    renderOptions.observedRenderer(registeredLayout, marker, {
      stack: renderOptions.stack,
      floorRise: rise,
      baseElevation: base,
    });
  if (scanned) {
    for (const mesh of [...scanned.children]) group.add(mesh);
    group.userData.scanVisual = scanned.userData.scanVisual;
    group.userData.visualGeometrySource = "observed-user-scan-reconstruction";
    group.userData.visualStepCounts = [];
    group.userData.materialBatches = group.children.length;
    return group;
  }
  const scanReference = stairScanReference(registeredLayout);
  if (scanReference) {
    group.userData.scanReference = scanReference;
    group.userData.visualGeometrySource =
      "clean-supported-flight-and-landing-profile";
    group.userData.visualDimensionStatus = "model-approximation-not-measured";
  }
  const frame = layout.frame;
  const world = ([u, v]) => [
    frame.origin[0] +
      frame.axisU[0] * u * frame.size[0] +
      frame.axisV[0] * v * frame.size[1] -
      anchor[0],
    frame.origin[1] +
      frame.axisU[1] * u * frame.size[0] +
      frame.axisV[1] * v * frame.size[1] -
      anchor[1],
  ];
  const materials = Object.fromEntries(
    Object.entries({
      ...options.colors,
      ...layout.colors,
      ...(layout.glass ? { glass: "#90c3d3" } : {}),
      ...(isSportsStairModel(layout)
        ? {
            structure: "#d6e0e9",
            landing: "#d3dee9",
            nosing: "#7c95ae",
            railing: "#405e80",
          }
        : {}),
      ...(layout.landings.some((l) => l.overPassage)
        ? { overhead: "#9bc9e4" }
        : {}),
      ...(layout.enclosureWalls?.length
        ? { enclosure: layout.colors?.enclosure || "#c4cbd2" }
        : {}),
    }).map(([key, color]) => [
      key,
      new THREE.MeshStandardMaterial({
        color,
        ...(key === "overhead"
          ? { transparent: true, opacity: 0.42, depthWrite: false }
          : {}),
        roughness: key === "railing" ? 0.65 : 0.92,
        metalness: key === "railing" ? 0.15 : 0,
        ...(key === "glass"
          ? {
              transparent: true,
              side: THREE.DoubleSide,
              opacity: 0.32,
              depthWrite: false,
              roughness: 0.18,
            }
          : {}),
        ...(layout.entranceReturn && renderOptions.stack && key === "enclosure"
          ? { transparent: true, opacity: 0.34, depthWrite: false }
          : {}),
        ...layout.finishes?.[key],
      }),
    ]),
  );
  const batches = new Map();
  function add(geometry, key) {
    if (geometry.index) {
      const old = geometry;
      geometry = geometry.toNonIndexed();
      old.dispose();
    }
    for (const name of Object.keys(geometry.attributes))
      if (!["position", "normal"].includes(name))
        geometry.deleteAttribute(name);
    const batch = batches.get(key) || [];
    batch.push(geometry);
    batches.set(key, batch);
  }
  function box(w, h, d, point, y, angle, key) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.rotateY(-angle);
    geometry.translate(point[0], y, point[1]);
    add(geometry, key);
  }
  function rod(a, b, radius = options.railRadius) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      delta = end.clone().sub(start),
      length = delta.length();
    if (length < 0.001) return;
    const geometry = new THREE.CylinderGeometry(radius, radius, length, 6);
    const matrix = new THREE.Matrix4().compose(
      start.add(end).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        delta.normalize(),
      ),
      new THREE.Vector3(1, 1, 1),
    );
    geometry.applyMatrix4(matrix);
    add(geometry, "railing");
  }
  // A sloped pane has vertical ends even when the handrail is inclined.
  function pane(a, b, y0, y1) {
    const low = 0.1,
      high = options.railingHeight - 0.035;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          a[0],
          y0 + low,
          a[1],
          b[0],
          y1 + low,
          b[1],
          b[0],
          y1 + high,
          b[1],
          a[0],
          y0 + high,
          a[1],
        ],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 2, 3, 0]);
    g.computeVertexNormals();
    add(g, "glass");
  }
  function drawGuard(a, b, height) {
    const h = height + options.railingHeight;
    rod([a[0], height, a[1]], [a[0], h, a[1]]);
    rod([b[0], height, b[1]], [b[0], h, b[1]]);
    rod([a[0], h, a[1]], [b[0], h, b[1]]);
    if (
      layout.standardProfile ||
      layout.profileCutout ||
      layout.iMainProfile ||
      layout.lectureRelief
    ) {
      const count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.28);
      for (let i = 1; i < count; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / count,
          z = a[1] + ((b[1] - a[1]) * i) / count;
        rod([x, height, z], [x, h, z]);
      }
    }
    if (layout.altair) {
      const count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.33);
      for (let i = 1; i < count; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / count,
          z = a[1] + ((b[1] - a[1]) * i) / count;
        rod([x, height, z], [x, h, z]);
      }
      for (const gap of [0.22, 0.44, 0.66])
        rod([a[0], h - gap, a[1]], [b[0], h - gap, b[1]], 0.011);
    }
    if (layout.glass) pane(a, b, height, height);
  }
  const displayedSteps = [];
  for (const flight of layout.flights) {
    // Build every solid from its lower end. A descending sawtooth extruded
    // over a sloping underside can self-intersect when a riser exceeds the
    // slab thickness, producing triangles/holes. This changes no flight path.
    const descending = flight.topFraction < flight.baseFraction;
    const a = world(descending ? flight.to : flight.from),
      b = world(descending ? flight.from : flight.to),
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      run = Math.hypot(dx, dz);
    if (run < 0.1) continue;
    const side = [-dz / run, dx / run],
      angle = Math.atan2(dz, dx);
    const alongU =
      Math.abs(flight.to[0] - flight.from[0]) >
      Math.abs(flight.to[1] - flight.from[1]);
    const width =
      flight.width ?? flight.widthFraction * frame.size[alongU ? 1 : 0];
    const y0 = base + rise * Math.min(flight.baseFraction, flight.topFraction),
      y1 = base + rise * Math.max(flight.baseFraction, flight.topFraction);
    // Visual tessellation follows the native run; no universal count is assigned.
    const n =
      flight.treadCount ??
      Math.max(
        4,
        Math.min(28, Math.round(run / (options.visualTreadLength || 0.3))),
      );
    displayedSteps.push(n);
    const step = run / n,
      dy = (y1 - y0) / n;
    const geometry = layout.lectureRelief
      ? new THREE.BoxGeometry(run, slab, width).translate(
          run / 2,
          y0 - slab / 2,
          0,
        )
      : stairFlightSolid({
          run,
          width,
          lower: y0,
          upper: y1,
          count: n,
          slab,
        });
    geometry.rotateY(-angle);
    geometry.translate(a[0], 0, a[1]);
    // A lateral door can be reached below the return. In the single-floor
    // cutaway keep its high slab translucent, with solid nosings and rails.
    add(
      geometry,
      flight.aboveWalkway && !renderOptions.stack
        ? "overhead"
        : flight.finish || "structure",
    );
    for (let i = 0; i < n; i++) {
      const d = (i + 0.04) * step,
        p = [a[0] + (dx * d) / run, a[1] + (dz * d) / run];
      box(
        Math.min(0.035, step * 0.14),
        0.018,
        width,
        p,
        y0 + (i + 1) * dy + 0.012,
        angle,
        flight.finish ? "railing" : "nosing",
      );
    }
    if (flight.yellowEdge) {
      const start = flight.yellowEdge === "first",
        u = start ? 0.35 / n : 1 - 0.32 / n;
      box(
        0.068,
        0.009,
        width - 0.09,
        [a[0] + dx * u, a[1] + dz * u],
        (start ? y0 + dy : y1) + 0.018,
        angle,
        "contrast",
      );
    }
    if (flight.rails === false) continue;
    for (const sign of [-1, 1]) {
      if (layout.joinedRails) {
        const d = (sign * width) / 2;
        const at = (p, h) => [
          p[0] + side[0] * d,
          h + options.railingHeight,
          p[1] + side[1] * d,
        ];
        const from = at(a, y0),
          to = at(b, y1);
        rod(from, to);
        if (
          layout.standardProfile ||
          layout.profileCutout ||
          layout.entranceReturn ||
          layout.iMainProfile ||
          flight.baseFraction === layout.flights[0].baseFraction
        )
          rod([from[0], y0, from[2]], from);
        const mid = Math.floor(n / 2);
        rod(
          [from[0] + (dx * mid) / n, y0 + mid * dy, from[2] + (dz * mid) / n],
          at([a[0] + (dx * mid) / n, a[1] + (dz * mid) / n], y0 + mid * dy),
        );
        if (
          layout.standardProfile ||
          layout.profileCutout ||
          layout.entranceReturn ||
          layout.iMainProfile ||
          flight.topFraction === layout.flights.at(-1).topFraction
        )
          rod([to[0], y1, to[2]], to);
        continue;
      }
      const offset = sign * (width / 2 - options.railRadius * 2),
        postCount = layout.kVestibule
          ? n
          : Math.max(2, Math.ceil(run / 1.2) + 1);
      if (layout.glass)
        pane(
          [
            a[0] + (dx * 0.35) / n + side[0] * offset,
            a[1] + (dz * 0.35) / n + side[1] * offset,
          ],
          [
            b[0] - (dx * 0.65) / n + side[0] * offset,
            b[1] - (dz * 0.65) / n + side[1] * offset,
          ],
          y0 + dy,
          y1,
        );
      for (let i = 0; i < postCount; i++) {
        const t = i / (postCount - 1),
          index = Math.min(n - 1, Math.floor(t * n)),
          distance = (index + 0.35) * step;
        const x = a[0] + (dx * distance) / run + side[0] * offset,
          z = a[1] + (dz * distance) / run + side[1] * offset,
          y = y0 + (index + 1) * dy;
        rod([x, y, z], [x, y + options.railingHeight, z]);
      }
      if (layout.altair) {
        for (const gap of [0.22, 0.44, 0.66]) {
          const h = options.railingHeight - gap;
          rod(
            [
              a[0] + (dx * 0.35) / n + side[0] * offset,
              y0 + dy + h,
              a[1] + (dz * 0.35) / n + side[1] * offset,
            ],
            [
              b[0] - (dx * 0.65) / n + side[0] * offset,
              y1 + h,
              b[1] - (dz * 0.65) / n + side[1] * offset,
            ],
            0.011,
          );
        }
      }
      rod(
        [
          a[0] + (dx * 0.35) / n + side[0] * offset,
          y0 + dy + options.railingHeight,
          a[1] + (dz * 0.35) / n + side[1] * offset,
        ],
        [
          b[0] - (dx * 0.65) / n + side[0] * offset,
          y1 + options.railingHeight,
          b[1] - (dz * 0.65) / n + side[1] * offset,
        ],
      );
    }
  }
  function trim(a, b, y) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    box(
      Math.hypot(dx, dz),
      0.115,
      0.086,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      y - 0.052,
      Math.atan2(dz, dx),
      "nosing",
    );
  }
  for (const landing of layout.landings) {
    const points = landing.points.map(world),
      height = base + rise * landing.elevationFraction;
    const shape = new THREE.Shape(
      points.map(([x, z]) => new THREE.Vector2(x, -z)),
    );
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: slab,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, height - slab, 0);
    add(
      geometry,
      landing.finish ||
        ((landing.overPassage || landing.aboveWalkway) && !renderOptions.stack
          ? "overhead"
          : "landing"),
    );
    if (layout.iMainProfile && landing.overPassage && !renderOptions.stack) {
      trim(points[0], points[1], height);
      trim(points[2], points[3], height);
    }
    // Rails only on explicitly listed free edges; open flight connections stay open.
    for (const edge of landing.railEdges || []) {
      const a = points[edge],
        b = points[(edge + 1) % points.length];
      drawGuard(a, b, height);
    }
  }
  // Guard only an existing slab rim. The isolated lower floor has
  // no slab overhead to carry posts, while the stacked view does.
  for (const guard of layout.rimGuards || []) {
    if (guard.elevationFraction > 0 && !renderOptions.stack) continue;
    if (layout.iMainProfile) {
      const p = guard.points.map(world),
        y = base + rise * guard.elevationFraction;
      for (let j = 1; j < p.length; j++) {
        const a = p[j - 1],
          b = p[j];
        drawGuard(a, b, y);
        trim(a, b, y);
      }
      continue;
    }
    const ring = guard.points.map(world),
      y = base + rise * guard.elevationFraction,
      h = options.railingHeight,
      r = options.railRadius;
    for (const [i, p] of ring.entries()) {
      box(2 * r, h, 2 * r, p, y + h / 2, 0, "railing");
      if (!i) continue;
      const a = ring[i - 1],
        dx = p[0] - a[0],
        dz = p[1] - a[1];
      if (layout.entranceReturn) {
        const length = Math.hypot(dx, dz),
          count = Math.ceil(length / 1.26),
          angle = Math.atan2(dz, dx),
          at = (t) => [a[0] + dx * t, a[1] + dz * t];
        for (let j = 1; j < count; j++)
          box(2 * r, h, 2 * r, at(j / count), y + h / 2, angle, "railing");
        // Give the vertical posts a solid edge even over a ghost floor.
        box(length, 0.065, 0.09, at(0.5), y - 0.006, angle, "railing");
        // MIREA 317. Suggest the openwork metal panels in the rail
        // batch. The motifs and number of repeats are approximate.
        if (guard.screen) {
          const pitch = length / count;
          for (let j = 0; j < count; j++) {
            const strip = (u, v, w, d) =>
              box(
                w * pitch,
                d * h,
                0.028,
                at((j + u) / count),
                y + h * v,
                angle,
                "railing",
              );
            for (const v of [0.17, 0.84]) strip(0.5, v, 1, 0.038);
            for (const sign of [-1, 1]) {
              const trace = (u, v, w, d) =>
                strip(0.5 + sign * u, 0.505 + sign * v, w, d);
              trace(0.422, 0, 0.03, 0.64);
              trace(0.28, 0.155, 0.265, 0.032);
              trace(0.145, 0.235, 0.03, 0.173);
              trace(0.005, 0.04, 0.5, 0.035);
              trace(0.245, -0.03, 0.032, 0.141);
              trace(0.328, -0.102, 0.184, 0.034);
              trace(0.015, 0.194, 0.032, 0.274);
            }
          }
        }
      }
      box(
        Math.hypot(dx, dz) + 2 * r,
        2 * r,
        2 * r,
        [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2],
        y + h,
        Math.atan2(dz, dx),
        "railing",
      );
    }
  }
  for (const segment of layout.railSegments || [])
    if (!segment.upperRim || renderOptions.stack)
      drawGuard(
        world(segment.a),
        world(segment.b),
        base + rise * segment.elevationFraction,
      );
  for (const [a, b] of layout.handrailJoints || []) {
    const place = ({ point, fraction }) => {
      const [x, z] = world(point);
      return [x, base + rise * fraction + options.railingHeight, z];
    };
    rod(place(a), place(b));
  }
  for (const wall of layout.enclosureWalls || []) {
    const a = world(wall.from),
      b = world(wall.to);
    const low =
      base +
      rise *
        (renderOptions.stack
          ? (wall.stackBottomFraction ?? wall.bottomFraction)
          : wall.bottomFraction);
    const high =
      base +
      rise *
        (renderOptions.stack
          ? (wall.stackTopFraction ?? wall.topFraction)
          : wall.topFraction);
    box(
      Math.hypot(b[0] - a[0], b[1] - a[1]),
      high - low,
      wall.thickness || 0.14,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      (low + high) / 2,
      Math.atan2(b[1] - a[1], b[0] - a[0]),
      wall.finish || "enclosure",
    );
  }
  for (const [key, geometries] of batches) {
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    const mesh = new THREE.Mesh(geometry, materials[key]);
    mesh.castShadow = key !== "glass";
    mesh.receiveShadow = true;
    mesh.name = `${layout.label} · ${key}`;
    mesh.userData = {
      room: marker,
      approximate: true,
      layoutId: layout.id,
      sourcePhotoIds: layout.sourcePhotoIds,
      geometryStatus,
    };
    group.add(mesh);
  }
  for (const [key, material] of Object.entries(materials))
    if (!batches.has(key)) material.dispose();
  group.userData.materialBatches = batches.size;
  group.userData.visualStepCounts = displayedSteps;
  return group;
}
