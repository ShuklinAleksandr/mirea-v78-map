import starts from "./room-starts.json" with { type: "json" };
import { getObservedFloorView } from "../map/hall-adjacency.js";
import { createRouteTrackingSurfaceGuard } from "./route-tracking-surface.js";
import { planOutlineKey } from "./plan-guard.js";

const guards = new WeakMap();

// Only a whole-room selection has a representative position. A crosshair,
// GNSS observation and calibration all retain the exact supplied point.
// Each approved position is an existing connected waypoint of this room.
// See scripts/vr-audit/room-starts.mjs for the independent reproduction.
export function roomStart(place, floor, campusId, center) {
  const id = place.roomId || place.id;
  const row = starts[id];
  if (
    !Array.isArray(row) ||
    place.kind !== "room" ||
    place.routingStatus === "display-only-no-source-transition" ||
    place.label !== row[0] ||
    !floor?.polygons ||
    floor.units !== "meters" ||
    floor.campusId !== campusId ||
    (place.campusId && place.campusId !== campusId) ||
    (place.floorId && place.floorId !== floor.id) ||
    Math.hypot(center[0] - row[1][0], center[1] - row[1][1]) > 0.0001
  )
    return;
  const view = getObservedFloorView(floor);
  const polygon = view.polygons.find((p) => p.id === id);
  if (
    polygon?.label !== row[0] ||
    polygon.kind !== "room" ||
    planOutlineKey(polygon) !== row[2]
  )
    return;
  if (!guards.has(floor))
    guards.set(
      floor,
      createRouteTrackingSurfaceGuard(floor, { requireSourceArea: true }),
    );
  const clear = guards.get(floor);
  // A new plan may have moved either the workbench or the aisle.
  if (clear(center, center, id) || !clear(row[3], row[3], id)) return;
  return row[3].slice();
}
