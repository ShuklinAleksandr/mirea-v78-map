// Select a few room numbers near actual waypoints. A projected room label
// remains a map feature, never a new endpoint or a segment through its wall.
export function routeRoomNumbers(floor, route) {
  if (!floor?.polygons?.length || !route?.segments?.length) return null;
  const path = route.segments
    .filter((s) => s.floorId === floor.id)
    .flatMap((s) => s.points);
  if (!path.length) return null;
  const priority = new Set(
    (route.steps || [])
      .filter((s) => s.floorId === floor.id)
      .map(
        (s) =>
          s.landmarkRoomId ||
          (route.schematic && s.planCue?.stroke ? s.planCue.roomId : null),
      )
      .filter(Boolean),
  );
  if (route.schematic) {
    for (const id of [
      route.start?.roomId,
      route.end?.roomId,
      route.firstLeg?.viaRoomId,
      route.lastLeg?.viaRoomId,
    ]) {
      if (id) priority.add(id);
    }
  }
  const radius = route.schematic ? 7.5 : 6;
  const candidates = new Map();
  for (const p of floor.polygons) {
    if (p.kind !== "room" || !p.center || !p.label || !/\d/u.test(p.label))
      continue;
    const id = p.roomId || p.id;
    const distance = priority.has(id)
      ? -1
      : Math.min(
          ...path.map(([x, z]) => Math.hypot(p.center[0] - x, p.center[1] - z)),
        );
    if (distance <= radius && distance < (candidates.get(p.id) ?? Infinity))
      candidates.set(p.id, distance);
  }
  return new Set(
    [...candidates]
      .sort((a, b) => a[1] - b[1])
      .slice(0, route.schematic ? 8 : 6)
      .map(([id]) => id),
  );
}

// If the route can only reach a known door or landing, retain the requested
// room's own number at its real label anchor. No second finish marker.
export function requestedRoomLabels(floor, route, labels) {
  if (!route?.partial || route.schematic || !floor) return [];
  const rooms = [];
  for (const [request, leg, end] of [
    [route.requestedOrigin, route.firstLeg, route.start],
    [route.requestedDestination, route.lastLeg, route.end],
  ]) {
    if (
      !request ||
      request.floorId !== floor.id ||
      end?.floorId !== floor.id ||
      leg?.kind !== "area-landmark" ||
      leg.scope !== "same-floor"
    )
      continue;
    const room = labels.find((l) => l.id === request.roomId && l.position);
    if (!room) continue;
    const point = [room.position.x, room.position.z];
    const distance = Math.hypot(
      point[0] - end.point[0],
      point[1] - end.point[1],
    );
    if (distance < 2.8 || distance > 18) continue;
    const text = floor.polygons.find((p) => p.id === request.roomId)?.label;
    if (!text || text.length > 19) continue;
    rooms.push({ id: request.roomId, text, point });
  }
  return rooms;
}
