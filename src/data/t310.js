// ITHT 141–144, see scripts/vr-audit/t310_fit.py. Fitted proportions
// transferred to the original six-sided room, including its slight skew.
import { planOutlineKey } from "./plan-guard.js";
import {
  tHall,
  withTCorridorAccess,
  withTCorridorFloor,
} from "./t-corridor.js";
import {
  fixturePolygon,
  registerRoomAisles,
  registerRoomOpenings,
  registeredThreshold,
} from "./room-registration.js";

export const t310 = "v-86--floor-5--5bi";
const floorId = "v-86-floor3",
  prefix = "v-86:floor-5:5bi:",
  reason = "t310";
export const t310Point = ([x, z]) => [85.76 + x, 3.1 + z - 0.021 * x];
export const t310Door = registeredThreshold({
  a: [85.7605, 7.7855],
  b: [90.5185, 7.6605],
  u: 0.8384,
  width: 0.2109,
  id: floorId + "-door-99",
  original: [
    [87.9767, 7.7273],
    [88.3765, 7.7168],
  ],
  edge: "v-86:edge:4542",
  ends: [
    [prefix + "door:58o", t310, [88.17005, 7.47211]],
    ["v-86:floor-5:5c5:door:58o", tHall, [88.18318, 7.97194]],
  ],
});

export const t310Angle = 0.021;
export const t310Fixtures = [
  ["window", 0.22, 0.052, 4.61, 0.2],
  ["rack", 0.095, 0.24, 0.75, 0.742],
  ["blue", 0.095, 0.78, 0.807, 2.185],
  ["low", 0.095, 2.21, 0.55, 2.965],
  ["south", 0.335, 4.01, 1.694, 4.578],
  ["sink", 1.695, 3.99, 2.696, 4.578],
  ["cold", 2.92, 4.085, 3.397, 4.579],
  ["fire", 3.405, 4.35, 3.534, 4.566],
  ["east", 4.248, 2.753, 4.655, 3.997],
  ["hood", 4.022, 1.284, 4.655, 2.733],
  ["counter", 4.084, 0.243, 4.655, 1.256],
  ["pc", 1.852, 0.221, 3.041, 1.016],
  ["island", 1.901, 1.021, 3.007, 2.182],
  ["scale", 2.107, 2.185, 2.795, 2.652],
  ["chair", 1.44, 0.41, 1.85, 0.865],
  ["chair", 3.042, 0.403, 3.46, 0.863],
  ["stool", 1.537, 1.076, 1.881, 1.42],
].map(([type, x, z, u, v]) => ({
  type,
  x,
  z,
  u,
  v,
  areaId: t310,
  source: reason,
  points: fixturePolygon(x, z, u, v, t310Point, t310Angle),
}));

const plans = new WeakMap(),
  graphs = new WeakMap();
export function withT310Floor(f) {
  if (f?.id !== floorId || f.t310 || f.units !== "meters") return f;
  if (plans.has(f)) return plans.get(f);
  const room = f.polygons?.find((p) => p.id === t310);
  if (
    room?.label !== "Т-310" ||
    room.kind !== "room" ||
    room.building !== "Т" ||
    planOutlineKey(room) !== "5087d1a7" ||
    !withTCorridorFloor(f).tHall
  )
    return f;
  const changes = registerRoomOpenings(f, [t310Door]);
  if (!changes) return f;
  const out = {
    ...f,
    ...changes,
    doors: changes.doors.map((d) =>
      d.id === t310Door.id ? { ...d, gFrame: true } : d,
    ),
    t310: true,
    polygons: f.polygons.map((p) => (p === room ? { ...p, t310: true } : p)),
    fixedObstacles: [...(f.fixedObstacles || []), ...t310Fixtures],
  };
  plans.set(f, out);
  return out;
}

const room = {
  id: t310,
  prefix,
  moves: [
    ["n0", [88.2485, 5.3195], t310Point([3.56, 2.72])],
    ["n1", [87.9485, 5.4195], t310Point([3.122, 3.352])],
    ["anchor", [88.1275, 5.3915], t310Point([3.64, 3.26])],
  ],
  aisles: [
    [3.637, 0.63],
    [3.511, 1.281],
    [3.56, 2.089],
    [2.46, 3.326],
    [1.369, 3.342],
    [0.47, 3.465],
    [1.181, 2.207],
    [1.161, 1.347],
    [1.1, 0.447],
  ].map(t310Point),
};
export function withT310Access(g) {
  if (g?.campusId !== "v-86" || g.t310 || g.units !== "meters") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (
    g.rooms?.[t310]?.label !== "Т-310" ||
    g.rooms[t310].floorId !== floorId ||
    !withTCorridorAccess(g).tHall
  )
    return g;
  const out = registerRoomAisles(g, {
    reason,
    thresholds: [t310Door],
    fixtures: t310Fixtures,
    rooms: [room],
    // The existing T-hall simplifier must still be able to centre the
    // corridor walk after repricing its approach to the moved portal.
    allowSimplification: new Set([tHall]),
    flag: "t310",
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}
