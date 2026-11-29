import reference from "./route-landmarks.json" with { type: "json" };

export function routeLandmark(graph, id) {
  if (graph.source?.sha256 !== reference.sourceSha256) return null;
  return reference.rooms[id] || null;
}

// Keep the actual graph endpoints and all visible geometry. The uncharted
// distance is a plan-space separation, never part of walking time or length.
export function labelLandmark(route, graph, id, landmark, atStart) {
  const room = graph.rooms[id];
  const via = graph.rooms[landmark.via];
  const end = atStart ? route.start : route.end;
  const node = atStart ? route.nodes[0] : route.nodes.at(-1);
  if (
    end.roomId !== landmark.via ||
    node.kind !== "door" ||
    (node.sourceDoorEdgeId !== landmark.edge &&
      !route.edges.some(
        (edge) =>
          edge.id === landmark.edge &&
          node.sourceNodeIds?.includes(edge.from) &&
          node.sourceNodeIds?.includes(edge.to),
      ))
  )
    return null;
  const message = atStart
    ? `Начните у двери ${via.label}. Путь от ${room.label} до этой двери не нанесён.`
    : `Вы у двери ${via.label}. Дальше путь к ${room.label} уточните на месте.`;
  const leg = {
    kind: "area-landmark",
    geometryAvailable: false,
    viaRoomId: landmark.via,
    viaLabel: via.label,
    viaBuilding: via.building,
    viaPhysicalLevel: via.physicalLevel,
    viaFloorId: via.floorId,
    label: room.label,
    targetBuilding: landmark.building,
    targetPhysicalLevel: landmark.physicalLevel,
    targetFloorId: room.floorId,
    proximityMeters: landmark.meters,
    scope: landmark.scope,
    message,
  };
  const requested = { roomId: id, label: room.label, floorId: room.floorId };
  if (atStart)
    return {
      ...route,
      partial: true,
      requestedOrigin: requested,
      firstLeg: leg,
      originStatus: "landmark-only",
      steps: route.steps.map((step, i) =>
        i === 0 && step.kind === "start" ? { ...step, text: message } : step,
      ),
    };
  return {
    ...route,
    partial: true,
    requestedDestination: requested,
    lastLeg: leg,
    distanceStatus: "landmark-only",
    steps: [
      ...route.steps.filter((step) => step.kind !== "arrive"),
      {
        kind: "manual-entry",
        text: message,
        floorId: end.floorId,
        position: end.point,
      },
    ],
  };
}
