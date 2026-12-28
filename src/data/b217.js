// Геоинформационные технологии, Б-217. See docs/vr-audit/b217.md.
// The digitised door remains the sole connection to the public hallway.
// Local +x follows the lockers, +z looks from the door to the far wall.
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

const level = "v-78-floor1",
  id = "v-78--floor-1--6bt",
  prefix = "v-78:floor-1:6d4:",
  flag = "geoLab";
const half = Math.PI / 2;
const layout = [
  ["server", -0.391, 1.055, 1.981, 3.737],
  ["lockers", 4.007, 1.063, 6.293, 1.621],
  ["display", 6.715, 1.105, 8.107, 1.854],
  ["desk", 0.173, 5.732, 1.996, 7.757, -half],
  ["table", 0.197, 7.781, 1.977, 9.689, -half],
  ["copier", -0.097, 9.887, 0.783, 10.664],
  ["touch", 0.184, 11.169, 1.152, 13.037],
  ["net", -0.218, 14.299, 2.657, 17.274],
  ["column", -0.671, 8.732, 0.267, 9.654],
  ["column", -0.682, 13.355, -0.065, 13.917],
  // In 017 and 019 the braced bay between piers is not a continuous aisle.
  ["braced", 4.879, 8.732, 10.266, 9.646],
];
const xs = [4.685, 6.646, 9.013, 10.881, 13.494];
// Camera 17 sees the front group behind the display. The long aisle
// between the last two columns is visible from camera 19.
function arc(x, z, turn) {
  const horizontal = Math.abs(turn) === half;
  const w = horizontal ? 0.721 : 0.693,
    d = horizontal ? 0.693 : 0.721;
  layout.push(["arc", x - w, z - d, x + w, z + d, turn]);
}
for (const x of xs.slice(2)) arc(x, 2.072, Math.PI);
arc(xs[4], 3.807, Math.PI);
for (const x of xs) {
  arc(x, 5.867, 0);
  arc(x, 7.907, x === xs[0] ? half : 0);
  arc(x, 10.604, Math.PI);
  arc(x, 12.641, Math.PI);
  arc(x, 16.305, 0);
}
arc(xs[4], 14.529, 0);

const aisles = [
  [3.128, 2.323],
  [3.07, 5.955],
  [3.128, 7.813],
  [3.185, 9.321],
  [3.07, 10.723],
  [3.1, 12.616],
  [3.352, 14.48],
  [3.415, 16.078],
  [5.426, 2.79],
  [10.327, 3.886],
  [12.132, 3.95],
  [12.126, 5.895],
  [12.098, 7.9],
  [12.088, 9.169],
  [12.155, 10.695],
  [12.136, 12.457],
  [12.135, 14.49],
  [7.825, 5.857],
  [7.821, 7.61],
  [7.845, 10.878],
  [7.801, 12.594],
  [5.285, 14.496],
  [7.804, 14.54],
  [9.914, 14.475],
];
export const geoRoom = registeredRoom(
  flag,
  id,
  prefix,
  [168.701, -38.7916],
  Math.atan2(9.323, 3.171),
  layout,
  [
    ["n0", [188.611, -46.18257], [12.144, 16.061]],
    ["n1", [178.051, -42.88257], [7.801, 3.907]],
    ["n2", [180.361, -42.11257], [6.536, 14.557]],
    ["n3", [171.011, -39.47257], [5.171, 4.127]],
    ["n4", [169.581, -39.25257], [3.107, 1.234]],
    ["anchor", [178.952, -42.53657], [3.125, 4.231]],
  ],
  aisles,
);
geoRoom.walk.connectEntrances = true;

const floors = new WeakMap(),
  graphs = new WeakMap();
export function withGeoFloor(f) {
  if (f?.id !== level || f[flag] || !knownWingPlan(f)) return f;
  if (floors.has(f)) return floors.get(f);
  const room = f.polygons?.find((a) => a.id === id);
  const door = f.doors?.find((d) => d.id === level + "-door-261");
  if (
    room?.label !== "Б-217" ||
    room.kind !== "room" ||
    room.building !== "Б" ||
    planOutlineKey(room) !== "782b18ef" ||
    planOutlineKey(f.polygons.find((a) => a.id === level + "-area-223")) !==
      "868cf786" ||
    door?.source !== "source-svg-door-opening" ||
    !nearPortal(door.a, [169.5654, -41.3328]) ||
    !nearPortal(door.b, [169.823, -42.0902])
  )
    return f;
  const result = {
    ...f,
    [flag]: true,
    polygons: f.polygons.map((a) => (a === room ? { ...a, [flag]: true } : a)),
    fixedObstacles: [...(f.fixedObstacles || []), ...geoRoom.fixtures],
  };
  floors.set(f, result);
  return result;
}
export function withGeoAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g[flag] ||
    g.units !== "meters" ||
    !knownWingGeometry(g, 1)
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const room = g.rooms?.[id],
    edge = g.edges.find((e) => e.id === "v-78:edge:8969");
  if (
    room?.label !== "Б-217" ||
    room.kind !== "room" ||
    room.floorId !== level ||
    room.building !== "Б" ||
    room.physicalLevel !== 2 ||
    room.nodeId !== prefix + "anchor" ||
    !edge?.eligible ||
    !edge.bidirectional ||
    edge.kind !== "door" ||
    edge.from !== "v-78:floor-1:6cw:door:5zq" ||
    edge.to !== prefix + "door:5zq"
  )
    return g;
  for (const [key, area, point] of [
    [edge.from, level + "-area-223", [169.3628, -41.82424]],
    [edge.to, id, [170.02551, -41.59883]],
  ]) {
    const node = g.nodes.find((n) => n.id === key);
    if (
      node?.kind !== "door" ||
      node.areaId !== area ||
      node.floorId !== level ||
      !nearPortal(node.position, point)
    )
      return g;
  }
  const result = registerRoomAisles(g, {
    reason: flag,
    flag,
    rooms: [geoRoom.walk],
    thresholds: [],
    fixtures: aisleBarriers([geoRoom], 0.155),
  });
  if (!result) return g;
  graphs.set(g, result);
  return result;
}
