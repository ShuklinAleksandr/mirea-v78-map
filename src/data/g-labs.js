// The existing thresholds remain unchanged. See docs/vr-audit/g-labs.md.
import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
} from "./standard-stairs.js";
import {
  registeredRoom,
  registerRoomAisles,
  aisleBarriers,
} from "./room-registration.js";

const half = Math.PI / 2;
const field = [
  ["platform", 1.24, 3.682, 8.925, 6.081],
  ["control", 4.834, 1.305, 8.189, 1.809],
  ["whiteboard", 10.538, 1.699, 10.714, 7.002, -half],
  ["display", 9.908, 6.399, 10.478, 7.896, -half],
  ["pier", 5.339, 7.676, 5.914, 8.192],
];
// Seats are on the side of each narrow desk. Keep the two long
// walkways parallel to the enclosure and a return at its far end.
for (const x of [1.764, 3.135, 4.409, 5.91, 7.19, 8.568]) {
  field.push(
    ["control-desk", x - 0.502, 2.626, x + 0.502, 3.659, Math.PI],
    ["control-desk", x - 0.502, 6.106, x + 0.502, 7.134],
  );
}
export const robotRoom = registeredRoom(
  "robotG210",
  "v-78--floor-1--6e0",
  "v-78:floor-1:6fb:",
  [-1.734, -27.3486],
  Math.atan2(3.72, 10.244),
  field,
  [
    ["n0", [7.766, -29.66857], [9.316, 1.362]],
    ["n1", [6.066, -25.76857], [9.639, 3.342]],
    ["n2", [3.366, -24.56857], [5.043, 2.21]],
    ["n3", [1.366, -20.26857], [0.748, 7.497]],
    ["anchor", [4.803, -25.27857], [9.583, 4.895]],
  ],
  [
    [9.278, 2.218],
    [7.873, 2.218],
    [6.359, 2.218],
    [3.233, 2.218],
    [1.946, 2.218],
    [0.722, 2.218],
    [0.722, 3.35],
    [0.722, 4.75],
    [0.722, 6.159],
    [1.917, 7.506],
    [3.359, 7.506],
    [5.04, 7.42],
    [6.283, 7.426],
    [7.529, 7.513],
    [8.576, 7.513],
    [9.435, 7.512],
    [9.473, 6.071],
    [2.91, 1.191],
    [4.269, 1.213],
  ],
);
robotRoom.walk.connectEntrances = true;

// Г-424-1. The source has a recess at the middle pier. No additional
// doorway is inferred from the image. Keep the whole strip by the door free.
const diagnostics = [
  ["screen", 2.937, 0.14, 4.269, 0.278],
  ["mobile", 0.377, 0.618, 1.82, 1.097],
  ["cupboard", 0.091, 0.122, 0.86, 0.54],
  ["coat", 7.645, 0.223, 8.096, 1.145, -half],
  ["teacher", 3.163, 2.035, 5.087, 3.126, Math.PI],
];
for (const [x, u, start, count, turn] of [
  [0.091, 1.532, 1.33, 8, half],
  [2.767, 4.032, 3.173, 6, -half],
  [4.074, 5.346, 3.173, 6, half],
  [6.647, 8.001, 1.33, 8, -half],
]) {
  for (let i = 0; i < count; i++) {
    const dz = ((count === 6 ? 9.875 : 10.05) - start) / count,
      z = start + dz * i;
    diagnostics.push([
      i % 2 === 0 ? "blue-seat" : "orange-seat",
      x,
      z,
      u,
      z + dz - 0.014,
      turn,
    ]);
  }
}
export const diagnosticRoom = registeredRoom(
  "diagnosticG424",
  "v-78--floor-3--cux",
  "v-78:floor-3:cw7:",
  [-26.087, -57.2906],
  -Math.PI + Math.atan2(2.849, 7.892),
  diagnostics,
  [
    ["n0", [-30.088, -65.77857], [2.143, 9.685]],
    ["n1", [-30.888, -64.17857], [2.143, 8.143]],
    ["n2", [-30.988, -63.07857], [2.143, 6.465]],
    ["n3", [-31.988, -61.87857], [5.98, 7.422]],
    ["n4", [-31.488, -60.07857], [5.98, 5.891]],
    ["n5", [-31.088, -59.77857], [5.98, 4.596]],
    ["n6", [-32.179, -59.44057], [5.98, 3.319]],
    ["n7", [-26.388, -57.37857], [2.143, 2.289]],
    ["n8", [-33.388, -55.77857], [5.98, 1.433]],
    ["anchor", [-31.556, -60.39757], [4.961, 1.137]],
  ],
  [
    [3.938, 1.363],
    [2.187, 1.419],
    [2.143, 3.707],
    [2.143, 5.112],
    [5.773, 0.736],
    [5.974, 2.411],
    [5.98, 8.639],
    [5.98, 9.678],
  ],
);
diagnosticRoom.walk.connectEntrances = true;

const controls = {
  "v-78-floor1": {
    level: 1,
    flag: "robotG210",
    room: robotRoom,
    label: "Г-210",
    shape: "4dfa661f",
    hall: "v-78-floor1-area-300",
    hallKey: "8bdfdd4a",
    door: "v-78-floor1-door-327",
    type: "source-svg-door-opening",
    a: [6.5585, -30.3599],
    b: [7.3105, -30.633],
    edge: "v-78:edge:9045",
    inward: true,
    outside: ["v-78:floor-1:6f1:door:62e", [6.84914, -30.73142]],
    inside: ["v-78:floor-1:6fb:door:62e", [7.01981, -30.26145]],
  },
  "v-78-floor3": {
    level: 3,
    flag: "diagnosticG424",
    room: diagnosticRoom,
    label: "Г-424-1",
    shape: "7e247780",
    hall: "v-78--floor-3--cvi",
    hallKey: "764e2648",
    door: "observed-door:v-78--floor-3--cux",
    type: "registered-plan-opening",
    a: [-30.9772199, -55.525238],
    b: [-30.2247498, -55.7968786],
    edge: "edge:observed-door:v-78--floor-3--cux",
    inside: [
      "observed-door:v-78--floor-3--cux:inner",
      [-30.6858725, -55.8962053],
    ],
    outside: [
      "observed-door:v-78--floor-3--cux:hall",
      [-30.5160972, -55.4259114],
    ],
  },
};
const floors = new WeakMap(),
  graphs = new WeakMap();
export function withGLabFloor(f) {
  const spec = controls[f?.id];
  if (!spec || f[spec.flag] || !knownWingPlan(f)) return f;
  if (floors.has(f)) return floors.get(f);
  const { room, flag, shape, hall, hallKey, door, type, a, b, label } = spec;
  const p = f.polygons?.find((x) => x.id === room.id);
  const portal = f.doors?.find((x) => x.id === door);
  if (
    p?.label !== label ||
    p.kind !== "room" ||
    p.building !== "Г" ||
    planOutlineKey(p) !== shape ||
    planOutlineKey(f.polygons.find((x) => x.id === hall)) !== hallKey ||
    portal?.source !== type ||
    !nearPortal(portal.a, a) ||
    !nearPortal(portal.b, b) ||
    (room === diagnosticRoom &&
      (!f.observedDoors?.includes(room.id) || portal.outerAreaId !== hall))
  )
    return f;
  const result = {
    ...f,
    [flag]: true,
    polygons: f.polygons.map((x) => (x === p ? { ...x, [flag]: true } : x)),
    fixedObstacles: [...(f.fixedObstacles || []), ...room.fixtures],
  };
  floors.set(f, result);
  return result;
}
function attach(g, spec) {
  const { level, flag, room, label, edge, inside, outside, inward, hall } =
    spec;
  if (g[flag] || !knownWingGeometry(g, level)) return g;
  const r = g.rooms?.[room.id],
    opening = g.edges?.find((e) => e.id === edge);
  if (
    r?.label !== label ||
    r.kind !== "room" ||
    r.building !== "Г" ||
    r.floorId !== "v-78-floor" + level ||
    r.physicalLevel !== level + 1 ||
    r.nodeId !== room.walk.prefix + "anchor" ||
    !opening?.eligible ||
    !opening.bidirectional ||
    opening.kind !== "door" ||
    opening.from !== (inward ? outside : inside)[0] ||
    opening.to !== (inward ? inside : outside)[0] ||
    (room === diagnosticRoom &&
      (!r.observedDoor || r.entranceEdge !== edge || r.entranceVia !== hall))
  )
    return g;
  for (const [[id, position], area] of [
    [outside, hall],
    [inside, room.id],
  ]) {
    const n = g.nodes.find((t) => t.id === id);
    if (
      n?.kind !== "door" ||
      n.areaId !== area ||
      n.floorId !== r.floorId ||
      !nearPortal(n.position, position)
    )
      return g;
  }
  return (
    registerRoomAisles(g, {
      reason: flag,
      flag,
      rooms: [room.walk],
      thresholds: [],
      fixtures: aisleBarriers([room], 0.143),
    }) || g
  );
}
export function withGLabAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g.units !== "meters" ||
    (g.robotG210 && g.diagnosticG424)
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const result = Object.values(controls).reduce(attach, g);
  graphs.set(g, result);
  return result;
}

export function gLabArrival(graph, id, atDoor) {
  if (!atDoor) return null;
  if (graph.robotG210 && id === robotRoom.id)
    return "Г-210 · тёмная дверь в нише. Внутри поле для роботов";
  if (graph.diagnosticG424 && id === diagnosticRoom.id)
    return "Г-424-1 · вход из Г-424. Положение двери приблизительное";
  return null;
}
