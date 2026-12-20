import * as THREE from "three";
import { getBuildingFloorComponentScopes } from "./building-view.js";
import {
  D_PLAN,
  SPORTS_PLAN,
  SPORTS_EDGE,
  sportsGallery,
} from "../data/sports-passage.js";
import {
  HALL_STAIR_EDGE,
  hallStairFrame,
  inSportsWing,
  upperSportsSegment,
} from "../data/sports-stair.js";

// For instructions in the vestibule, show both flights, the underpass
// and the next few metres of corridor. Keep the same view at the left turn
// and the following stair instruction so the two choices stay legible.
export function sportsEntryCamera(floor, point) {
  if (floor?.id !== SPORTS_PLAN || !floor.sportsJunction || !point) return null;
  const {
    origin,
    axisU: u,
    axisV: v,
    size: [width, length],
  } = hallStairFrame;
  const along = (axis) =>
    (point[0] - origin[0]) * axis[0] + (point[1] - origin[1]) * axis[1];
  const x = along(u),
    z = along(v);
  if (x < 0 || x > width || z < 0 || z > length) return null;
  const fitPoints = [];
  for (const a of [-0.5, width + 0.5])
    for (const b of [-2, length + 2.5])
      for (const y of [0, 4.4])
        fitPoints.push([
          origin[0] + u[0] * a + v[0] * b,
          y,
          origin[1] + u[1] * a + v[1] * b,
        ]);
  const xs = fitPoints.map((p) => p[0]),
    zs = fitPoints.map((p) => p[2]);
  return {
    bounds: [
      Math.min(...xs),
      Math.min(...zs),
      Math.max(...xs),
      Math.max(...zs),
    ],
    options: {
      fitPoints,
      targetY: 1.55,
      direction: [-v[0] - u[0] * 0.15, 1.66, -v[1] - u[1] * 0.15],
    },
  };
}

// The sports building is a separate component on the two original plans.
// Never re-number its rooms or move a routing portal to another plan.
const parts = new WeakMap();
export function sportsRouteExclusion(floor, companion, route) {
  if (floor?.id !== D_PLAN || !floor.sportsPassage) return null;
  if (companion?.floor?.id === SPORTS_PLAN) return inSportsWing;
  if (floor.sportsUpper && route?.segments?.some(upperSportsSegment))
    return (point) => !inSportsWing(point);
  return null;
}
const inHall = (p) => p?.points?.length && p.points.every(inSportsWing);
function split(floor) {
  if (!floor?.sportsPassage) return null;
  if (parts.has(floor)) return parts.get(floor);
  const link = (membership) => ({
    ...floor,
    footprints: floor.footprints
      .map((p) => p.sportsBase || p)
      .filter((p) => inHall(p) === membership),
    exteriorFootprints: floor.exteriorFootprints
      .map((p) => p.sportsBase || p)
      .filter((p) => inHall(p) === membership),
    polygons: floor.polygons.filter((p) => inHall(p) === membership),
    walls: floor.walls.filter((w) =>
      w.source === "sports-gallery"
        ? membership
          ? w.part === "jamb"
          : true
        : inSportsWing(w.a) === membership,
    ),
    doors: floor.doors.filter((w) => inSportsWing(w.a) === membership),
    markers: floor.markers.filter(
      (m) => (m.id === HALL_STAIR_EDGE) === membership,
    ),
    transitions: floor.transitions.filter(
      (m) => (m.id === HALL_STAIR_EDGE) === membership,
    ),
    sportsWingOnly: membership,
  });
  const wing = link(true);
  if (
    wing.footprints.length !== 1 ||
    wing.polygons.length !== (floor.id === SPORTS_PLAN ? 94 : 3) ||
    !wing.transitions.length ||
    !wing.markers.length
  )
    return null;
  const result = { wing };
  if (floor.id === D_PLAN) {
    const campusBase = link(false);
    const campus = { ...campusBase };
    // Keep the extension towards the stair. Only remove the upper hall.
    campus.footprints = floor.footprints.filter((p) => !inHall(p));
    campus.exteriorFootprints = floor.exteriorFootprints.filter(
      (p) => !inHall(p),
    );
    result.campus = campus;
    // When the lower sports floor is active, it owns the whole stair.
    // The upper end in Д must stay open but must not build the stair twice.
    result.above = {
      ...campusBase,
      polygons: campusBase.polygons.filter(
        (p) => p.id !== floor.sportsPassage.id,
      ),
      walls: campusBase.walls.filter(
        (w) => w.source !== "sports-gallery" || w.part === "jamb",
      ),
      markers: campusBase.markers.filter((m) => m.id !== SPORTS_EDGE),
      transitions: campusBase.transitions.filter((m) => m.id !== SPORTS_EDGE),
    };
  } else {
    // The saved lower plan also contains Д1. Keep only the sports wing
    // and its own end of the gallery when entered from the stairs or search.
    const onWing = (p) => inHall(p.sportsBase || p);
    const onLink = (m) => m.id === SPORTS_EDGE || m.id === HALL_STAIR_EDGE;
    result.entrance = {
      ...wing,
      footprints: floor.footprints.filter(onWing),
      exteriorFootprints: floor.exteriorFootprints.filter(onWing),
      polygons: [...wing.polygons, floor.sportsPassage],
      walls: floor.walls.filter(
        (w) => inSportsWing(w.a) || w.source === "sports-gallery",
      ),
      markers: floor.markers.filter(onLink),
      transitions: floor.transitions.filter(onLink),
    };
    // On the ordinary first floor of Д there is no upper portal for the
    // sloping gallery. Keep every building and the indoor hall stairs, but
    // not the floating deck that belongs to Д2. A sports visit uses
    // result.entrance above and shows the complete gallery to Д2.
    result.first = {
      ...floor,
      footprints: floor.footprints.map((p) => p.sportsBase || p),
      exteriorFootprints: floor.exteriorFootprints.map(
        (p) => p.sportsBase || p,
      ),
      polygons: floor.polygons.filter((p) => p.id !== floor.sportsPassage.id),
      walls: floor.walls.filter(
        (w) => w.source !== "sports-gallery" || w.part === "jamb",
      ),
      markers: floor.markers.filter((m) => m.id !== SPORTS_EDGE),
      transitions: floor.transitions.filter((m) => m.id !== SPORTS_EDGE),
    };
  }
  parts.set(floor, result);
  return result;
}

export function campusWithoutUpperDeck(floor) {
  if (floor?.id !== SPORTS_PLAN || floor.sportsLower) return floor;
  return split(floor)?.first || floor;
}

export function pairedSportsLevel(floor, floors, building) {
  if (floor?.campusId !== "v-78" || floor.sportsUpper) return null;
  const lower = floor.id === D_PLAN && floor.buildingLevels?.Д === 2;
  const upper = floor.id === "v-78-floor2" && floor.buildingLevels?.Д === 3;
  if (!lower && !upper) return null;
  // The main entrance opens А2, on the same continuous plan as Д3.
  // Match the visible building component, even before Д is selected.
  if (
    building &&
    building !== "Д" &&
    !(
      upper &&
      getBuildingFloorComponentScopes(floor, building).some(
        ({ owners }) => owners.includes(building) && owners.includes("Д"),
      )
    )
  )
    return null;
  const wing = split(
    floors?.find((f) => f.id === (lower ? SPORTS_PLAN : D_PLAN)),
  )?.wing;
  const main = lower ? split(floor)?.campus : floor;
  return wing && main ? { main, wing, lower } : null;
}

// Source plan 1 is used by both Д2 and the big hall, plan 0 by both
// Д1 and the changing rooms. A sports visit keeps its own route, camera
// and picking plane at zero, with the corresponding campus plan beside it.
export function focusedSportsLevel(floor, floors) {
  if (!floor?.sportsUpper && !floor?.sportsLower) return null;
  const lower = Boolean(floor.sportsLower);
  const sports = split(floor);
  const campus = floors?.find(
    (f) =>
      f.campusId === "v-78" &&
      f.id === (lower ? D_PLAN : "v-78-floor2") &&
      f.buildingLevels?.Д === (lower ? 2 : 3),
  );
  const main = lower ? sports?.entrance : sports?.wing;
  const wing = lower ? split(campus)?.above : campus;
  return main && wing ? { main, wing, lower, fromSports: true } : null;
}

// Separate cutaway at its actual display height.
// Keep the original plan id on label clicks, ray hits and stair buttons.
// The ordinary room/stair builder owns the geometries exactly once.
export function addSportsWing(parent, pair) {
  const floor = pair.wing;
  const height =
    pair.lower && !parent.plan ? (pair.fromSports ? 3.6 : -3.6) : 0;
  const source = (p) => ({
    ...p,
    sourcePlanId: floor.id,
    sourceWing: pair.fromSports ? p.building || null : null,
  });
  const local = Object.create(parent);
  Object.assign(local, {
    floor,
    building: null,
    model: new THREE.Group(),
    context: new THREE.Group(),
    pickables: [],
    stairCandidates: [],
    clipPlanes: null,
    clipBounds: null,
    callbacks: {
      ...parent.callbacks,
      onRoom: (r) => parent.callbacks.onRoom?.(source(r)),
    },
    addLabel(text, point, y, ...args) {
      return parent.addLabel(text, point, y + height, ...args);
    },
  });
  local.buildFloorModel(floor, null, null);
  if (pair.fromSports && local.hallDetails)
    parent.hallDetails = local.hallDetails;
  local.model.name = pair.fromSports
    ? "Кампус · Д" + floor.buildingLevels.Д
    : pair.lower
      ? "Спорткомплекс · нижний этаж"
      : "Спорткомплекс · большой зал";
  local.model.position.y = height;
  parent.model.add(local.model);
  if (local.context.children.length) parent.context.add(local.context);
  // The active plan draws both decks. Pins on the opposite flat deck
  // belong to its own plan in either direction.
  const surface = local.locationFloor;
  const deck = pair.lower && {
    ...surface.sportsPassage,
    ...(pair.fromSports ? sportsGallery.topDeck : sportsGallery.baseDeck),
  };
  const pickFloor = deck
    ? {
        ...surface,
        footprints: [...surface.footprints, deck],
        polygons: [...surface.polygons, deck],
        walls: [
          ...surface.walls,
          ...parent.floors
            .find((f) => f.id === floor.id)
            .walls.filter(
              (w) => w.source === "sports-gallery" && w.part === "rail",
            ),
        ],
      }
    : surface;
  parent.sportsCompanion = {
    floor: pickFloor,
    campusSide: Boolean(pair.fromSports),
    cutouts: local.locationCutouts,
    height,
  };
  for (const mesh of local.pickables) {
    // Share one record per place rather than allocating one per triangle.
    const cache = new Map();
    const meta = mesh.userData;
    if (meta.faceRooms)
      meta.faceRooms = meta.faceRooms.map((p) => {
        if (!cache.has(p)) cache.set(p, source(p));
        return cache.get(p);
      });
    if (meta.room) meta.room = source(meta.room);
    parent.pickables.push(mesh);
  }
  for (const item of local.stairCandidates)
    parent.stairCandidates.push({
      ...item,
      marker: source(item.marker),
      labelHeight: item.labelHeight + height,
    });
}
