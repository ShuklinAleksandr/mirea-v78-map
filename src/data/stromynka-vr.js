// The physical bay between 248 and 252 is identifiable by its aspect
// ratio, windows, grey doorway and position in the old diagram. The
// numbers in the three sources disagree. Preserve both catalogue IDs.
import { withObservedDoors } from "./observed-doors.js";
import { nearPortal } from "./standard-stairs.js";
import {
  registeredRoom,
  registerRoomAisles,
  aisleBarriers,
} from "./room-registration.js";
export const vrBay = "s-20--floor-1--204";
export const vrGate = "observed-door:" + vrBay;
const floor = "s-20-floor2",
  reason = "stromynka-vr",
  hall = floor + "-area-127";
const p = [50.85, -18.879],
  angle = -Math.atan2(7.359, -0.017);
const equipment = [
  ["work", 0.913, 0.111, 2.486, 0.796],
  ["display", 3.932, 0.111, 5.546, 0.783],
  ["seat", 4.408, 0.793, 4.822, 1.193, 0],
  ["cupboard", 6.533, 0.139, 7.223, 1.136],
  ["console", 6.606, 1.206, 7.242, 6.263],
  ["sensor", 0.133, 0.182, 0.781, 0.819],
  ["sensor", 1.543, 0.924, 1.963, 1.368],
  ["scale", 0.125, 1.032, 0.716, 2.389],
  ["seat", 0.738, 1.785, 1.12, 2.196, 1],
  ["pc", 0.123, 3.291, 1.756, 4.64],
  ["seat", 0.815, 4.685, 1.233, 5.046, 0],
  ["pc", 0.156, 5.459, 1.688, 7.122, 1],
  ["sample", 1.745, 6.735, 2.903, 7.354],
  ["seat", 1.716, 5.886, 2.112, 6.272, 1],
  ["sensor", 5.778, 6.719, 6.153, 7.128],
  ["sensor", 6.284, 6.815, 6.665, 7.173],
  ["seat", 6.243, 5.889, 6.576, 6.289, 1],
  ["radiator", 3.861, 7.204, 5.178, 7.371],
  ["radiator", 5.971, 7.207, 7.182, 7.371],
];
export const rigs = [
  [3.26, 2.668, 0, 1],
  [3.254, 5.602, 0, -1],
  [5.071, 1.926, -1, 0],
  [5.131, 4.171, -1, 0],
  [5.116, 6.449, -1, 0],
];
const radius = 0.615;
for (const [i, [x, z, j, k]] of rigs.entries()) {
  equipment.push([
    "platform",
    x - radius,
    z - radius,
    x + radius,
    z + radius,
    i,
  ]);
  const u = x + j * 0.763,
    v = z + k * 0.763,
    d = j ? 0.131 : 0.221,
    w = j ? 0.221 : 0.131;
  equipment.push(["ramp", u - d, v - w, u + d, v + w, i]);
}
const lanes = [];
for (const [x, zs] of [
  [2.26, [1.31, 2.181, 3.205, 4.104, 5.151, 6.512]],
  [3.987, [1.201, 2.023, 4.256, 6.561]],
  [4.171, [2.779, 3.156, 5.095, 5.437]],
  [6.179, [0.853, 1.737, 3.118, 4.292, 5.409]],
])
  for (const z of zs) lanes.push([x, z]);
lanes.push(
  [5.951, 5.991],
  [5.98, 6.49],
  [6.523, 6.527],
  [6.955, 6.55],
  [6.961, 6.947],
  [0.447, 5.267],
  [1.281, 5.267],
  [2.012, 5.236],
  [2.899, 1.448],
  [3.708, 1.473],
  [5.437, 1.024],
  [5.879, 0.46],
  [5.87, 1.072],
  [1.124, 1.27],
  [1.324, 1.578],
  [1.642, 1.828],
  [1.592, 2.242],
  [1.399, 2.854],
  [0.583, 2.913],
  [2.774, 4.116],
  [3.388, 4.121],
  [4.99, 3.134],
  [5.081, 5.335],
  [2.532, 6.407],
  [3.178, 6.767],
  [3.703, 6.943],
  [4.277, 6.937],
  [3.978, 6.807],
);
export const vrRoom = registeredRoom(
  reason,
  vrBay,
  "s-20:floor-1:204:",
  p,
  angle,
  equipment,
  [
    ["n0", [47.033, -15.179], [3.23, 1.561]],
    ["anchor", [47.092, -15.199], [3.149, 0.907]],
  ],
  lanes,
);
// Circumscribe the circular tread. Tight diagonal passages along the
// moving platform should not be hidden inside a square bounding box.
for (const o of vrRoom.fixtures) {
  if (o.type !== "platform") continue;
  const [x, z] = rigs[o.index];
  const ring = (margin) =>
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8,
        r = (radius + margin) / Math.cos(Math.PI / 16);
      return vrRoom.point([x + r * Math.cos(a), z + r * Math.sin(a)]);
    });
  o.points = ring(0.001);
  o.clearance = ring(0.181);
}
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withVrBayFloor(f) {
  if (f?.id !== floor || f.vrBay) return f;
  if (plans.has(f)) return plans.get(f);
  const v = withObservedDoors(f);
  if (!v.observedDoors?.includes(vrBay)) return v;
  const sills = v.walls.filter(
    (w) =>
      nearPortal(w.a, [43.35, -18.879]) &&
      nearPortal(w.b, [43.333, -11.52]) &&
      w.source === "source-svg-boundary",
  );
  if (sills.length !== 1) return v;
  const view = {
    ...v,
    vrBay: true,
    polygons: v.polygons.map((a) =>
      a.id === vrBay ? { ...a, vrBay: true } : a,
    ),
    doors: v.doors.map((a) => (a.id === vrGate ? { ...a, gFrame: true } : a)),
    walls: v.walls.map((w) => (w === sills[0] ? { ...w, vrBaySill: true } : w)),
    fixedObstacles: [...(v.fixedObstacles || []), ...vrRoom.fixtures],
  };
  plans.set(f, view);
  return view;
}
export function withVrBayAccess(g) {
  if (
    g?.campusId !== "s-20" ||
    g.vrBay ||
    !g.observedDoorAccess?.includes(vrBay)
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const view = registerRoomAisles(g, {
    reason,
    thresholds: [],
    fixtures: aisleBarriers([vrRoom]),
    rooms: [vrRoom.walk],
    flag: "vrBay",
    allowSimplification: new Set([hall]),
  });
  if (!view) return g;
  graphs.set(g, view);
  return view;
}
export function vrBayCue(g, id, door, start = false) {
  if (
    id !== vrBay ||
    !g.vrBay ||
    !door?.sourceNodeIds?.includes(vrGate + ":inner")
  )
    return null;
  return start
    ? "Начните у серой двери между 248 и 252. В туре зал подписан как 250, на плане как 254б."
    : "254б на плане · серая дверь между 248 и 252. В туре здесь зал VR №250. Сверьте номер на месте.";
}
