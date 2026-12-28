import { buildingLabel } from "./wayfinding-labels.js";
import { hasRouteEndpoint } from "./route-endpoint-availability.js";
import { presentPlaceIdentity } from "./place-location.js";
import { withLibraryPassageFloor } from "./library-passage.js";
import { getObservedFloorView } from "../map/hall-adjacency.js";
import { outdoorPassageFloorView } from "../map/outdoor-passage.js";
import { getMapStairMarkers, presentStairIdentity } from "../map/stairs.js";

const views = new WeakMap();
function floorPlaces(floor) {
  if (!views.has(floor)) {
    const view = outdoorPassageFloorView(
      withLibraryPassageFloor(getObservedFloorView(floor)),
    );
    const byId = new Map();
    for (const polygon of view.polygons || []) {
      byId.set(polygon.id, polygon);
      for (const alias of polygon.legacyRoomIds || []) byId.set(alias, polygon);
      if (polygon.roomId && !byId.has(polygon.roomId))
        byId.set(polygon.roomId, polygon);
    }
    // A verified sign can replace a contradictory room contour. Retain its
    // old bookmark even when the map is reopened before the catalogue loads.
    for (const sign of view.markers || []) {
      if (sign.corridorSign) byId.set(sign.id, sign);
    }
    for (const marker of getMapStairMarkers(floor)) {
      byId.set(marker.id, marker);
      if (marker.legacyId) byId.set(marker.legacyId, marker);
      for (const alias of [
        ...(marker.sourceIds || []),
        ...(marker.graphAnchors || []).map((anchor) => anchor.id),
      ]) {
        if (!byId.has(alias)) byId.set(alias, marker);
      }
    }
    views.set(floor, byId);
  }
  return views.get(floor);
}

// Saved places and shared links may refer to a map card outside the search
// index. A source transition ID can identify landings on more than one floor.
export function resolveSavedMapPlace(id, search, floors, preferredFloor) {
  if (!id) return null;
  const indexed = search.find(
    (p) => p.id === id || p.legacyRoomIds?.includes(id),
  );
  if (indexed) return indexed;
  for (const floor of [
    preferredFloor,
    ...floors.filter((f) => f !== preferredFloor),
  ]) {
    if (!floor) continue;
    const source = floorPlaces(floor).get(id);
    if (!source) continue;
    const place = presentPlaceIdentity(
      presentStairIdentity(source, floor),
      floor,
    );
    const level = floor.buildingLevels?.[place.building];
    const description = place.building
      ? `${buildingLabel(place.building, "inline")}${Number.isFinite(level) ? `, этаж ${level}` : ""}`
      : `уровень ${floor.level} плана`;
    return {
      ...place,
      campusId: floor.campusId,
      floorId: floor.id,
      label: place.label || `Точка · ${description}`,
    };
  }
  return null;
}

// A shared map view may select any polygon. Only a routable place belongs in
// the route fields, including source stair landings which are absent in search.
export function resolveSavedRoutePlace(id, search, floors, preferredFloor) {
  const place = resolveSavedMapPlace(id, search, floors, preferredFloor);
  if (!place) return null;
  const record = search?.find(
    (item) => item.id === place.roomId || item.id === place.id,
  );
  const floor = floors?.find((item) => item.id === place.floorId);
  return hasRouteEndpoint(place, record, floor) ? place : null;
}
