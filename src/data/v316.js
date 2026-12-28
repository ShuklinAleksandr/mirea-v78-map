// В-316, ОЭПС. See scripts/vr-audit/v_rooms_fit.py, mirea 076–077,
// 081–082. Local x follows the existing glass wall towards the windows.
// The closed panels on the far wall do not define a second entrance.
import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingPlan,
  knownWingGeometry,
  nearPortal,
} from "./standard-stairs.js";
import {
  registeredRoom,
  registerRoomAisles,
  aisleBarriers,
} from "./room-registration.js";

const level = "v-78-floor2",
  prefix = "v-78:floor-2:a36:",
  reason = "v316";
const half = Math.PI / 2;
const layout = [
  ["desk", 0.96, 0.14, 1.66, 1.66, half],
  ["locker", 0.76, 1.68, 1.39, 2.26, half],
  ["drawers", 0.44, 2.29, 1.11, 2.7, half],
  ["console", 1.17, 2.78, 2.43, 3.46, Math.PI],
  ["seat", 1.78, 2.3, 2.23, 2.75, Math.PI],
  ["double", 1.18, 3.49, 2.44, 4.99, 0],
  ["monitor", 1.48, 5.38, 2.27, 6.7, -half],
  ["seat", 1.02, 5.9, 1.47, 6.35, -half],
  ["stand", 0.74, 6.85, 1.49, 8.29, half],
  ["board", 6.28, 7.83, 8.47, 8.38, Math.PI],
  ["drawers", 7.95, 4.39, 8.38, 4.92, -half],
  ["pier", 7.92, 5.57, 8.59, 6.67, -half],
  ["radiator", 8.48, 0.76, 8.68, 4.31, -half],
  ["radiator", 8.46, 6.75, 8.61, 7.74, -half],
];
// Two back-to-back rows. The larger enclosed machines with blue bases
// flank the pair of screens at the glass end of each row. At the opposite
// end, the smaller enclosures stand on the desk tops beside the screens.
for (const left of [true, false]) {
  const turn = left ? -half : half;
  const [a, b, x, u] = left
    ? [3.91, 5.25, 3.44, 3.89]
    : [5.27, 6.61, 6.63, 7.08];
  for (const [type, z, v] of [
    ["laser", 1.43, 2.1],
    ["pair", 2.12, 3.18],
    ["laser", 3.2, 3.91],
    ["tabletop", 4.55, 6.18],
    ["small", 6.2, 7.66],
  ])
    layout.push([type, a, z, b, v, turn]);
  for (const z of [2.4, 2.93, 4.96, 5.65, 6.66, 7.33])
    layout.push(["seat", x, z - 0.225, u, z + 0.225, turn]);
}
export const laserRoom = registeredRoom(
  reason,
  "v-78--floor-2--a1v",
  prefix,
  [95.474, -27.8796],
  -Math.atan2(8.363, -3.078),
  layout,
  [
    ["n0", [94.631, -27.54857], [2.99, 1.3]],
    ["n1", [89.831, -25.04857], [2.94, 4.21]],
    ["n2", [89.194, -24.92557], [2.91, 5.69]],
    ["n3", [86.131, -23.44857], [7.54, 7.13]],
    ["anchor", [89.997, -25.37457], [2.94, 3.46]],
  ],
  [
    [2.94, 2.37],
    [2.95, 6.89],
    [2.91, 7.8],
    [3.67, 0.83],
    [5.3, 0.78],
    [6.91, 0.84],
    [7.66, 1.68],
    [7.56, 2.92],
    [7.55, 4.29],
    [7.5, 5.69],
  ],
);
laserRoom.walk.connectEntrances = true;
const { id, fixtures } = laserRoom;
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withLaserFloor(f) {
  if (f?.id !== level || f.v316 || !knownWingPlan(f)) return f;
  if (plans.has(f)) return plans.get(f);
  const p = f.polygons?.find((a) => a.id === id);
  const entrance = f.doors?.find((d) => d.id === level + "-door-185");
  if (
    p?.label !== "В-316" ||
    p.kind !== "room" ||
    p.building !== "В" ||
    planOutlineKey(p) !== "4e829544" ||
    entrance?.source !== "source-svg-door-opening" ||
    !nearPortal(entrance.a, [94.2404, -24.5278]) ||
    !nearPortal(entrance.b, [94.5167, -25.2786])
  )
    return f;
  const wall = (i, j) =>
    f.walls?.find(
      (w) =>
        w.source === "source-svg-boundary" &&
        nearPortal(w.a, p.points[i]) &&
        nearPortal(w.b, p.points[j]),
    );
  const windows = wall(2, 3),
    panels = wall(1, 2);
  if (!windows || !panels || !wall(0, 1)) return f;
  const out = {
    ...f,
    v316: true,
    walls: f.walls.map((w) =>
      w === windows
        ? { ...w, laserSide: "windows" }
        : w === panels
          ? { ...w, laserSide: "panels" }
          : w,
    ),
    polygons: f.polygons.map((a) => (a === p ? { ...a, v316: true } : a)),
    fixedObstacles: [...(f.fixedObstacles || []), ...fixtures],
  };
  plans.set(f, out);
  return out;
}

export function withLaserAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g.v316 ||
    g.units !== "meters" ||
    !knownWingGeometry(g, 2)
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const listing = g.rooms?.[id];
  if (
    listing?.label !== "В-316" ||
    listing.floorId !== level ||
    listing.building !== "В"
  )
    return g;
  const e = g.edges.find((a) => a.id === "v-78:edge:15454");
  const inside = prefix + "door:9so",
    outside = "v-78:floor-2:a3i:door:9so";
  if (
    !e?.eligible ||
    !e.bidirectional ||
    e.kind !== "door" ||
    e.from !== inside ||
    e.to !== outside
  )
    return g;
  const a = g.nodes.find((n) => n.id === inside),
    b = g.nodes.find((n) => n.id === outside);
  if (
    a?.areaId !== id ||
    a.kind !== "door" ||
    !nearPortal(a.position, [94.14393, -24.98953]) ||
    b?.areaId !== level + "-area-151" ||
    b.kind !== "door" ||
    !nearPortal(b.position, [94.61315, -24.81683])
  )
    return g;
  const out = registerRoomAisles(g, {
    flag: reason,
    reason,
    thresholds: [],
    rooms: [laserRoom.walk],
    fixtures: aisleBarriers([laserRoom], 0.2),
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}
