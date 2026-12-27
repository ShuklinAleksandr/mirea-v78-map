// Confirmed at the scale of an existing destination, not of individual
// studio doors. Only the small set of display attributes ships in the app.
// Survey log and the original tour URLs live in docs/vr-audit.
const observations = {
  "v-78--floor-2--a5r": {
    campusId: "v-78",
    floorId: "v-78-floor2",
    label: "Д-313",
    kind: "room",
    typeLabel: "Компьютерный класс",
    aliases: [
      "Кафедра информационных технологий в атомной энергетике",
      "ИТ в атомной энергетике",
      "Информационных технологий в атомной энергетике",
      "Атомная энергетика Д-313",
      "Росатом Д-313",
    ],
    center: [222.887, 17.3474],
    nodeId: "v-78:floor-2:a72:anchor",
    building: "Д",
    level: 2,
    physicalLevel: 3,
    evidence: {
      type: "virtual-tour-and-plan",
      scene: "mirea-286",
      physicalLevel: 3,
    },
    description:
      "Вход из коридора через тёмную полуторную дверь. В классе три ряда компьютеров, синяя перегородка с жалюзи и большой экран у флагов.",
  },
  "v-78--floor-1--6h2": {
    campusId: "v-78",
    floorId: "v-78-floor1",
    label: "Киберзона",
    kind: "room",
    typeLabel: "Киберспортивный центр",
    aliases: [
      "Киберспортивный центр",
      "Киберспорт",
      "Кибер зона",
      "Киберспортивный клуб",
    ],
    center: [-19.577, 58.1684],
    nodeId: "v-78:floor-1:6id:anchor",
    building: "И",
    level: 1,
    physicalLevel: 1,
    evidence: {
      type: "virtual-tour-and-campus-photo",
      scene: "mirea-238",
      physicalLevel: 1,
    },
    description:
      "Из холла корпуса И пройдите под лестничной площадкой. У входа в Киберзону видны стеклянные двери и витрина с кубками. В залах — розовая сакура, ряды компьютеров и подсветка в форме шестиугольников.",
  },
};
const near = (a, b) =>
  a?.length === 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.001;
export function vrObservation(room, floor) {
  const match = observations[room?.roomId || room?.id];
  if (
    !match ||
    room.kind !== match.kind ||
    room.label !== match.label ||
    (room.floorId || floor?.id) !== match.floorId ||
    (floor?.id && floor.id !== match.floorId) ||
    (room.campusId && room.campusId !== match.campusId) ||
    (floor?.campusId && floor.campusId !== match.campusId) ||
    (room.center && !near(room.center, match.center)) ||
    (room.level != null && room.level !== match.level) ||
    (room.building && room.building !== match.building) ||
    (room.physicalLevel != null &&
      room.physicalLevel !== match.physicalLevel) ||
    (floor?.buildingLevels &&
      floor.buildingLevels[match.building] !== match.physicalLevel)
  )
    return null;
  return match;
}
const cache = new WeakMap();

// Restore the physical location on both the index and the graph. The route
// planner can be called with just IDs (deep links, history, favourites).
// Don't change access, any node's position, its cost or its room membership.
export function withVrLocations(graph) {
  if (!graph?.nodes || !graph.rooms || graph.vrLocations) return graph;
  if (cache.has(graph)) return cache.get(graph);
  const patches = new Map();
  for (const [id, match] of Object.entries(observations)) {
    if (match.campusId !== graph.campusId) continue;
    const r = graph.rooms[id];
    if (r?.nodeId !== match.nodeId || !vrObservation({ ...r, id })) continue;
    if (
      r.building === match.building &&
      r.physicalLevel === match.physicalLevel
    )
      continue;
    const n = graph.nodes.find((node) => node.id === r.nodeId);
    if (
      n?.areaId === id &&
      n.roomId === id &&
      n.floorId === match.floorId &&
      n.sourceLevel === match.level &&
      near(n.position, match.center)
    ) {
      patches.set(id, {
        building: match.building,
        physicalLevel: match.physicalLevel,
      });
    }
  }
  if (!patches.size) return graph;
  const rooms = { ...graph.rooms };
  for (const [id, p] of patches) rooms[id] = { ...rooms[id], ...p };
  const nodes = graph.nodes.map((n) => {
    const location = patches.get(n.areaId);
    return location && n.floorId === rooms[n.areaId].floorId
      ? { ...n, ...location }
      : n;
  });
  const result = { ...graph, rooms, nodes, vrLocations: true };
  cache.set(graph, result);
  return result;
}
