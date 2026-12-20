import { pointInLocationPolygon } from "../location.js";
import {
  getBuildingFloorComponentScopes,
  getBuildingFloorView,
} from "./building-view.js";

const cache = new WeakMap();

// В-78 has two source plans for the fourth floor. Draw only the detached
// components whose owners are known. Their walls and rooms are display data,
// never input for routing, GPS matching, stair discovery, or manual picking.
export function fourthFloorWings(floor, floors) {
  if (floor?.id !== "v-78-floor4" || floor.buildingLevels?.А !== 4) return null;
  const source = floors?.find((other) => other.id === "v-78-floor3");
  if (!source) return null;
  if (cache.has(source)) return cache.get(source);
  const wings = {
    footprints: [],
    walls: [],
    doors: [],
    polygons: [],
    centers: [],
  };
  for (const name of ["Б", "В", "Г", "Д"]) {
    if (source.buildingLevels?.[name] !== 4) continue;
    const scopes = getBuildingFloorComponentScopes(source, name);
    if (!scopes.length || !scopes.every((scope) => scope.exclusive)) continue;
    const view = getBuildingFloorView(source, name);
    if (
      !view.polygons.length ||
      view.polygons.some((p) => p.building && p.building !== name)
    )
      continue;
    const points = scopes.flatMap((scope) => scope.footprint.points);
    const middle = (axis) => {
      const row = points.map((p) => p[axis]);
      return (Math.min(...row) + Math.max(...row)) / 2;
    };
    const link = { sourcePlanId: source.id, sourceWing: name };
    wings.centers.push({ ...link, center: [middle(0), middle(1)] });
    wings.footprints.push(...scopes.map((scope) => scope.footprint));
    wings.walls.push(...view.walls);
    wings.doors.push(...view.doors);
    wings.polygons.push(...view.polygons.map((p) => ({ ...p, ...link })));
  }
  cache.set(source, wings);
  return wings;
}

// A whole-floor view can span several physical storeys. Use only a wing's
// own mapped rooms on this plan, never the default floor of that building.
// Prefer a real room centre. In the four ring wings at V-78 the enclosed
// courtyard is the one place where a badge will not obscure a classroom.
export function planWings(floor) {
  const groups = new Map();
  for (const area of floor.polygons || []) {
    const wing = area.building;
    if (
      !Number.isFinite(floor.buildingLevels?.[wing]) ||
      area.kind === "outdoor" ||
      !pointInLocationPolygon(area.center, area)
    )
      continue;
    if (!groups.has(wing)) groups.set(wing, []);
    groups.get(wing).push(area.center);
  }
  if (groups.size < 2) return [];
  return [...groups].map(([sourceWing, points]) => {
    const midpoint = (axis) => {
      const coords = points.map((p) => p[axis]);
      return (Math.min(...coords) + Math.max(...coords)) / 2;
    };
    const x = midpoint(0),
      z = midpoint(1);
    const d = (p) => (x - p[0]) ** 2 + (z - p[1]) ** 2;
    const ring =
      floor.campusId === "v-78" && ["Б", "В", "Г", "Д"].includes(sourceWing);
    const center = ring
      ? [x, z]
      : points.reduce((a, b) => (d(a) < d(b) ? a : b));
    return {
      sourcePlanId: floor.id,
      sourceWing,
      center,
      level: floor.buildingLevels[sourceWing],
    };
  });
}
