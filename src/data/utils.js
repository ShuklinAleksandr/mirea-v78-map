import { physicalLabel } from "./wayfinding-labels.js";
import { paradeMarkers } from "./stromynka-main.js";
import { withStromynkaFloor, stromynkaMarker } from "./stromynka-towers.js";
import { towerMarker } from "./itht-towers.js";

/** Data adapters. These functions never infer dimensions or a room's identity. */
export function pointOf(object) {
  for (const value of [object?.center, object?.position]) {
    if (
      Array.isArray(value) &&
      value.length >= 2 &&
      value.slice(0, 2).every(Number.isFinite)
    ) {
      return value.slice(0, 2);
    }
  }
  return null;
}

/** Return the physical floor only if a named building has an explicit mapping.
 * With no building selected, the return value is the source level.
 */
export function physicalLevel(floor, building = null) {
  if (!floor) return null;
  if (!building) return Number.isFinite(floor.level) ? floor.level : null;
  const value = floor.buildingLevels?.[building];
  return Number.isFinite(value) ? value : null;
}

export function levelLabel(floor, building = null) {
  const value = physicalLevel(floor, building);
  if (building && value != null) return physicalLabel(value);
  return Number.isFinite(floor?.level)
    ? `Уровень ${floor.level}`
    : "Уровень не указан";
}

export function floorsForBuilding(floors, building = null) {
  if (!building) return floors;
  return floors.filter(
    (floor) =>
      floor.buildings?.includes(building) ||
      Object.hasOwn(floor.buildingLevels || {}, building) ||
      floor.polygons?.some((p) => p.building === building) ||
      floor.markers?.some((p) => p.building === building),
  );
}

/** Normalized point markers, including stairs without polygon footprints.
 * Two graph transitions meeting at one location become one marker with targets.
 * Do not infer missing connections from the proximity of icons on a floor.
 */
export function getFloorMarkers(floor) {
  floor = withStromynkaFloor(floor);
  const groups = new Map();
  for (const source of [
    ...(floor.markers || []),
    ...(floor.transitions || []),
  ]) {
    const center = pointOf(source);
    if (!center) continue;
    const kind = source.kind || "unknown";
    const key = `${kind}:${center.map((n) => n.toFixed(4)).join(",")}`;
    let marker = groups.get(key);
    if (!marker) {
      // Georeferencing a detached inset moves its portals. Only the
      // archived key belongs in saved URLs. All hit-testing and grouping
      // continues to use the current, registered centre above.
      const saved = source.sourcePosition || center;
      const savedTarget = source.sourceTargetPosition || source.targetPosition;
      const id = source.targetFloorId
        ? `${source.id || floor.id}@${kind}:${saved.map((n) => n.toFixed(4)).join(",")}`
        : source.id || `${floor.id}:marker:${groups.size}`;
      // Both ends of a vertical connection may use the same graph edge
      // and the same X/Z. Preserve old links but give each landing its own ID.
      const stacked =
        source.targetFloorId &&
        saved.every((n, i) => n.toFixed(4) === savedTarget?.[i]?.toFixed?.(4));
      marker = {
        ...source,
        ...(stacked ? { id: `${id}@${floor.id}`, legacyId: id } : { id }),
        floorId: floor.id,
        campusId: floor.campusId,
        level: floor.level,
        center,
        position: center,
        label:
          source.label || (kind === "stairs" ? "Лестница" : "Объект плана"),
        hasPolygon: false,
        sourceIds: [],
        targets: [...(source.targets || [])],
      };
      groups.set(key, marker);
    }
    if (source.id && !marker.sourceIds.includes(source.id))
      marker.sourceIds.push(source.id);
    if (
      source.targetFloorId &&
      !marker.targets.some(
        (t) =>
          t.floorId === source.targetFloorId &&
          JSON.stringify(t.center) === JSON.stringify(source.targetPosition),
      )
    ) {
      marker.targets.push({
        floorId: source.targetFloorId,
        center: source.targetPosition || null,
        sourceId: source.sourceId || source.id,
      });
    }
  }
  const markers = [...groups.values()];
  if (floor.campusId === "s-20")
    return paradeMarkers(floor, markers).map((m) => stromynkaMarker(floor, m));
  return floor.campusId === "v-86"
    ? markers.map((m) => towerMarker(floor, m))
    : markers;
}

/** Resolve an index result without losing its source URL or marker coordinates.
 * `roomId` also covers an area whose polygon was split when repairing SVG rings.
 * A saved fragment of a unified classroom resolves to its current footprint.
 */
export function resolveRoom(floor, query) {
  if (!floor || !query) return null;
  const incoming = typeof query === "string" ? { id: query } : query;
  const polygons = (floor.polygons || []).filter(
    (p) =>
      p.id === incoming.id ||
      p.roomId === incoming.id ||
      p.legacyRoomIds?.includes(incoming.id),
  );
  const marker = getFloorMarkers(floor).find(
    (m) =>
      m.id === incoming.id ||
      (m.legacyId && m.legacyId === incoming.id) ||
      m.sourceIds.includes(incoming.id),
  );
  const geometry = polygons[0] || marker || {};
  const center = pointOf(geometry) || pointOf(incoming);
  if (!center && !polygons.length) return null;
  return {
    ...incoming,
    ...geometry,
    center,
    floorId: floor.id,
    campusId: floor.campusId,
    level: floor.level,
    hasPolygon: polygons.length > 0,
    polygons,
  };
}

/** A point marker has no measured room boundary, even in a metric campus. */
export function geometryEvidence(room, campus = null) {
  if (room?.shapeReviewStatus === "vr-plan-observed")
    return {
      kind: "vr-plan",
      label: "Марши по панорамам и плану · размеры приблизительные",
    };
  if (room?.shapeReviewStatus === "bti-plan")
    return { kind: "bti-plan", label: "По поэтажным планам · высота ≈" };
  if (room?.shapeReviewStatus === "user-authorized-schematic")
    return {
      kind: "provisional-schematic",
      label: "Условная модель · форма уточняется",
    };
  if (room?.shapeReviewStatus === "user-confirmed-schematic")
    return {
      kind: "user-schematic",
      label: "Схема по вашему описанию · размеры ≈",
    };
  if (room?.shapeReviewStatus === "requires-correction")
    return {
      kind: "review",
      label: "Схема лестницы уточняется · условная отметка",
    };
  if (room?.displayEvidence?.type === "user-confirmed-room-adjacency")
    return {
      kind: "user-adjacency",
      label: "Примыкание уточнено по описанию · размеры ≈",
    };
  if (room?.sourcePhotoIds?.length)
    return { kind: "photo-plan", label: "Марши по пожарному плану · высота ≈" };
  const hasPolygon = room?.hasPolygon ?? Boolean(room?.points?.length);
  if (!hasPolygon)
    return { kind: "point", label: "Точка из источника · контур не задан" };
  if (room?.kind === "outdoor")
    return {
      kind: "outdoor",
      label:
        room.confidence === "schematic"
          ? "Уличный проход по схеме университета"
          : "Открытая область из плана",
    };
  if (
    room?.confidence === "schematic" ||
    campus?.layoutStatus === "schematic" ||
    campus?.id === "mp-1"
  ) {
    return { kind: "schematic", label: "Схематичная геометрия" };
  }
  return { kind: "source-plan", label: "Контур из векторного плана" };
}
