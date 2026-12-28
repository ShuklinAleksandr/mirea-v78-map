import selection from "./selection-openings.json" with { type: "json" };
import { planOutlineKey } from "./plan-guard.js";

// Badges point to ink already on the plan. No part of this module is used
// to choose a route, move a label or infer a new passage through a wall.
export function openingSignature(floor, area, spans) {
  return planOutlineKey({
    points: [
      floor.campusId,
      floor.id,
      floor.source?.svgSha256,
      floor.units,
      area.id,
      area.label,
      area.kind,
      area.building,
      planOutlineKey(area),
      ...spans.map((s) =>
        s.stroke
          ? [s.stroke, s.roomId, s.front, s.normal, s.width, s.stop, s.point]
          : [s.id, s.source, s.confidence, s.a, s.b, s.openSeam || false],
      ),
    ],
  });
}

export function selectionOpenings(floor, room) {
  const id = room?.roomId || room?.id;
  const row = selection[id];
  if (
    !Array.isArray(row) ||
    !floor ||
    (room.floorId && room.floorId !== floor.id) ||
    (room.campusId && room.campusId !== floor.campusId)
  )
    return [];
  const polygon = floor.polygons?.find((p) => p.id === id);
  if (!polygon || polygon.roomId !== id) return [];
  const printed = floor.campusId === "mp-1";
  const objects = printed ? floor.printedThresholds : floor.doors;
  if (!objects) return [];
  const [signature, ...names] = row;
  const spans = names.map((name) =>
    objects.find((s) =>
      printed ? s.stroke === name && s.roomId === id : s.id === name,
    ),
  );
  if (
    spans.some((s) => !s) ||
    openingSignature(floor, polygon, spans) !== signature
  )
    return [];
  return spans.map((s) => {
    if (printed) {
      // The archive marks an approach, not the position of a surveyed
      // door leaf. Stay on the corridor side of its existing U-shaped sign.
      const [x, z] = s.front,
        [dx, dz] = s.normal;
      return {
        id: s.stroke,
        printed,
        center: [x + dx * 0.235, z + dz * 0.235],
        direction: [dz, -dx],
        length: s.width,
      };
    }
    const [x, z] = s.a,
      [x2, z2] = s.b;
    const length = Math.hypot(x2 - x, z2 - z);
    return {
      id: s.id,
      printed,
      center: [(x2 + x) / 2, (z2 + z) / 2],
      direction: [(x2 - x) / length, (z2 - z) / length],
      length,
    };
  });
}
