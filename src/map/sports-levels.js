import * as THREE from "three";
import { D_PLAN, SPORTS_PLAN, sportsGallery } from "../data/sports-passage.js";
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
    const campus = link(false);
    // Keep the extension towards the stair. Only remove the upper hall.
    campus.footprints = floor.footprints.filter((p) => !inHall(p));
    campus.exteriorFootprints = floor.exteriorFootprints.filter(
      (p) => !inHall(p),
    );
    result.campus = campus;
  }
  parts.set(floor, result);
  return result;
}

export function pairedSportsLevel(floor, floors, building) {
  if (
    (building && building !== "Д") ||
    floor?.campusId !== "v-78" ||
    floor.sportsUpper
  )
    return null;
  const lower = floor.id === D_PLAN && floor.buildingLevels?.Д === 2;
  const upper = floor.id === "v-78-floor2" && floor.buildingLevels?.Д === 3;
  if (!lower && !upper) return null;
  const wing = split(
    floors?.find((f) => f.id === (lower ? SPORTS_PLAN : D_PLAN)),
  )?.wing;
  const main = lower ? split(floor)?.campus : floor;
  return wing && main ? { main, wing, lower } : null;
}

// Independent, small, detached cutaway at its actual display height.
// Keep the original plan id on label clicks, ray hits and stair buttons.
// The ordinary room/stair builder owns the geometries exactly once.
export function addSportsWing(parent, pair) {
  const floor = pair.wing;
  const height = pair.lower && !parent.plan ? -3.6 : 0;
  const source = (p) => ({ ...p, sourcePlanId: floor.id, sourceWing: null });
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
  local.model.name = pair.lower
    ? "Спорткомплекс · нижний этаж"
    : "Спорткомплекс · большой зал";
  local.model.position.y = height;
  parent.model.add(local.model);
  if (local.context.children.length) parent.context.add(local.context);
  // The connecting walkway is drawn by the parent only. Its lower, flat
  // section nevertheless belongs to the lower floor for manual start pins.
  const surface = local.locationFloor;
  const deck = pair.lower && {
    ...surface.sportsPassage,
    ...sportsGallery.baseDeck,
  };
  const pickFloor = deck
    ? {
        ...surface,
        footprints: [...surface.footprints, deck],
        polygons: [...surface.polygons, deck],
        walls: [
          ...surface.walls,
          ...parent.floors
            .find((f) => f.id === SPORTS_PLAN)
            .walls.filter(
              (w) => w.source === "sports-gallery" && w.part === "rail",
            ),
        ],
      }
    : surface;
  parent.sportsCompanion = {
    floor: pickFloor,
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
