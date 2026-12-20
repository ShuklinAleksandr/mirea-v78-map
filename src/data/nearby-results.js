import { isCurrentUserLocation } from "./user-location.js";
import { placeLocation } from "./place-location.js";
import { makeCurrentRouteEndpoint } from "./current-route-origin.js";
import {
  ROUTE_TRACKING_MAX_ACCURACY_METERS,
  ROUTE_TRACKING_MAX_AGE_MS,
} from "./route-tracking.js";

const finitePoint = (point) =>
  Array.isArray(point) &&
  point.length >= 2 &&
  point.slice(0, 2).every(Number.isFinite);

/** Next uses live coordinates only at the same quality threshold as route
 * progression. A manually picked point needs no GPS accuracy claim. */
export function canRankNearbyRoutes(
  position,
  { interfaceMode = "classic", now = Date.now() } = {},
) {
  if (
    !position?.floorId ||
    !finitePoint(position.point) ||
    !isCurrentUserLocation(position, now)
  )
    return false;
  if (interfaceMode !== "next")
    return position.source === "manual" && Boolean(position.placeId);
  if (
    position.source === "gps" &&
    (!Number.isFinite(position.accuracyMeters) ||
      position.accuracyMeters < 0 ||
      position.accuracyMeters > ROUTE_TRACKING_MAX_ACCURACY_METERS ||
      now - position.timestamp > ROUTE_TRACKING_MAX_AGE_MS)
  )
    return false;
  return makeCurrentRouteEndpoint(position, { now }).ok;
}

function floorFor(manifest, room) {
  return manifest?.campuses
    ?.find((campus) => campus.id === room?.campusId)
    ?.floors?.find((floor) => floor.id === room?.floorId);
}

// This is also the UI fallback when a worker cannot run or a location
// has no verified way onto the graph. Never present it as a walking path.
export function nearbyFallback(
  records,
  { position, manifest, now = Date.now() } = {},
) {
  if (
    !position ||
    !["manual", "gps"].includes(position.source) ||
    !isCurrentUserLocation(position, now) ||
    !position.floorId ||
    !finitePoint(position.point)
  ) {
    return {
      mode: "no-location",
      items: records.map((room) => ({ room })),
      nearest: null,
    };
  }
  const metric =
    position.campusId !== "mp-1" &&
    manifest?.campuses?.find((campus) => campus.id === position.campusId)
      ?.units !== "map-units";
  const originFloor = floorFor(manifest, position);
  const originLevel = Number.isFinite(position.physicalLevel)
    ? position.physicalLevel
    : placeLocation(position, originFloor).physicalLevel;
  const items = records.map((room) => {
    const level = placeLocation(room, floorFor(manifest, room)).physicalLevel;
    const comparable =
      metric &&
      Number.isFinite(originLevel) &&
      originLevel === level &&
      room.campusId === position.campusId &&
      finitePoint(room.center);
    return {
      room,
      distanceMeters: comparable
        ? Math.hypot(
            room.center[0] - position.point[0],
            room.center[1] - position.point[1],
          )
        : null,
      distanceKind: comparable ? "straight-line" : null,
    };
  });
  items.sort(
    (a, b) =>
      Number(b.distanceMeters != null) - Number(a.distanceMeters != null) ||
      (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity),
  );
  return {
    mode: "straight-line",
    floorContext:
      position.floorEvidence === "manual-view-selection" ? "view" : "confirmed",
    items,
    nearest: items.find((entry) => entry.distanceMeters != null) || null,
  };
}

export function nearbyDistanceLabel(entry, { compact = false } = {}) {
  if (entry?.distanceKind === "landmark") return "Путь только до ориентира";
  if (entry?.distanceKind === "straight-line")
    return `≈ ${Math.round(entry.distanceMeters)} м по прямой${compact ? "" : " · проходы не учтены"}`;
  if (entry?.distanceKind === "route") {
    if (entry.distanceMeters === 0) return "Вы здесь";
    if (entry.distanceMeters == null && entry.minutes == null)
      return "Путь по карте · длина не установлена";
    return entry.distanceMeters != null
      ? `≈ ${Math.round(entry.distanceMeters)} м ${compact ? "пешком" : "по карте"}`
      : entry.horizontalMeters > 0
        ? `от ${Math.round(entry.horizontalMeters)} м по карте · с переходами · ≈ ${entry.minutes} мин`
        : `≈ ${entry.minutes} мин по карте · с переходом между этажами`;
  }
  return "Путь от вашей точки не подтверждён";
}
