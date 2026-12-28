// MIREA 249–259. Only the large room is registered. The reception,
// meeting room and the closed side door stay separate from the public
// network. See docs/vr-audit/situation-centre.md for model residuals.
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

const floor = "v-78-floor1",
  id = "v-78--floor-1--6hc",
  prefix = "v-78:floor-1:6in:",
  flag = "situationCentre";
// Preserve the source threshold and reserve the full width between
// the measured and plan openings. Nothing is placed across that strip.
const layout = [
  ["video", 4.423, 0.083, 13.674, 0.609],
  ["printer", 13.762, 0.176, 14.334, 0.791],
  ["panels", 0.125, 1.763, 0.36, 5.174],
  ["pier", 5.05, 5.073, 5.674, 5.762],
  ["pier", 10.468, 5.073, 11.092, 5.762],
  ["aisle-console", 5.54, 2.822, 10.618, 4.889],
  ["waiting", 15.527, 1.946, 16.028, 9.432],
  ["west", 0.594, 5.927, 0.812, 10.389],
];
// Two pairs of articulated workstations by the blinds.
for (const x of [1.209, 3.187])
  for (const z of [6.286, 8.376])
    layout.push(["arc", x, z, x + 1.516, z + 1.698]);
for (const x of [5.768, 8.687])
  for (const z of [5.981, 8.317])
    layout.push(["desk", x, z, x + 1.823, z + 1.543]);
layout.push(
  ["quad", 12.653, 2.98, 14.71, 4.561],
  ["desk", 12.657, 5.963, 14.715, 7.53],
);
for (const [x, u] of [
  [0.98, 5.093],
  [5.625, 10.511],
  [11.078, 15.955],
])
  layout.push(["blinds", x, 10.34, u, 10.589]);

const aisles = [
  [1.156, 0.994],
  [2.569, 1.059],
  [4.419, 1.107],
  [6.083, 1.622],
  [8.013, 1.83],
  [9.787, 1.759],
  [11.862, 1.56],
  [13.582, 1.619],
  [1.476, 2.546],
  [3.417, 2.421],
  [1.77, 3.784],
  [2.913, 5.146],
  [1.245, 5.415],
  [4.15, 5.635],
  [11.871, 2.98],
  [11.855, 4.384],
  [11.846, 5.389],
  [11.83, 6.884],
  [11.839, 8.093],
  [11.864, 9.61],
  [13.723, 5.241],
  [13.401, 8.632],
  [14.903, 9.633],
  [5.36, 7.763],
  [6.924, 7.94],
  [8.148, 7.89],
  [9.548, 7.866],
  [10.824, 7.838],
  [8.111, 6.539],
  [8.183, 9.295],
  [5.533, 10.037],
  [5.158, 6.924],
  [5.16, 8.531],
  [5.159, 9.763],
  [3.033, 4.309],
  [2.91, 6.243],
  [2.934, 7.246],
  [2.938, 8.143],
  [2.939, 9.496],
];
export const situationRoom = registeredRoom(
  flag,
  id,
  prefix,
  [-60.488, 71.1004],
  Math.atan2(4.73, 15.46),
  layout,
  [
    ["n0", [-45.488, 67.17043], [15.125, 1.137]],
    ["n1", [-48.447, 72.89143], [9.942, 5.438]],
    ["n2", [-56.188, 73.37043], [3.448, 3.429]],
    ["n3", [-55.388, 73.37043], [4.38, 4.12]],
    ["n4", [-52.888, 74.27043], [6.34, 5.391]],
    ["n5", [-53.488, 74.37043], [4.5, 5.068]],
    ["n6", [-53.688, 75.07043], [3.187, 5.669]],
    ["n7", [-56.488, 80.47043], [2.91, 10.031]],
  ],
  aisles,
);
situationRoom.walk.connectEntrances = true;

const floors = new WeakMap(),
  graphs = new WeakMap();
export function withSituationFloor(f) {
  if (f?.id !== floor || f[flag] || !knownWingPlan(f)) return f;
  if (floors.has(f)) return floors.get(f);
  const room = f.polygons?.find((p) => p.id === id);
  const byId = new Map(f.polygons?.map((p) => [p.id, p]));
  const entry = f.doors?.find((d) => d.id === floor + "-door-392");
  if (
    room?.label !== "ВСЦМ" ||
    room.kind !== "room" ||
    (room.building && room.building !== "И") ||
    planOutlineKey(room) !== "2881676d" ||
    planOutlineKey(byId.get(floor + "-area-415")) !== "984bd807" ||
    planOutlineKey(byId.get(floor + "-area-457")) !== "8a80b0fb" ||
    planOutlineKey(byId.get("v-78--floor-1--6h2")) !== "0985e10b" ||
    entry?.source !== "source-svg-door-opening" ||
    !nearPortal(entry.a, [-57.3055, 70.1202]) ||
    !nearPortal(entry.b, [-56.5409, 69.8847])
  )
    return f;
  const out = {
    ...f,
    [flag]: true,
    polygons: f.polygons.map((p) => (p === room ? { ...p, [flag]: true } : p)),
    fixedObstacles: [...(f.fixedObstacles || []), ...situationRoom.fixtures],
  };
  floors.set(f, out);
  return out;
}

export function withSituationAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g[flag] ||
    g.units !== "meters" ||
    !g.cyberVestibule ||
    !knownWingGeometry(g, 1)
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const room = g.rooms?.[id];
  const edge = g.edges.find((e) => e.id === "v-78:edge:9138");
  if (
    room?.floorId !== floor ||
    room.label !== "ВСЦМ" ||
    room.kind !== "room" ||
    room.building !== "И" ||
    room.physicalLevel !== 1 ||
    room.nodeId !== prefix + "anchor" ||
    !edge?.eligible ||
    !edge.bidirectional ||
    edge.kind !== "door" ||
    edge.from !== "v-78:floor-1:6i8:door:64r" ||
    edge.to !== prefix + "door:64r"
  )
    return g;
  for (const [key, area, pos] of [
    [edge.from, floor + "-area-415", [-56.9968, 69.76354]],
    [edge.to, id, [-56.84962, 70.24139]],
    [room.nodeId, id, [-50.758, 73.71843]],
  ]) {
    const n = g.nodes.find((v) => v.id === key);
    if (
      n?.areaId !== area ||
      n.floorId !== floor ||
      !nearPortal(n.position, pos)
    )
      return g;
  }
  const result = registerRoomAisles(g, {
    reason: flag,
    flag,
    rooms: [situationRoom.walk],
    thresholds: [],
    fixtures: aisleBarriers([situationRoom], 0.155),
  });
  if (!result) return g;
  graphs.set(g, result);
  return result;
}
