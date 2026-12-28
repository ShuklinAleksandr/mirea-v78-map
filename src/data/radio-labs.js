// ИРИ, корпус Б. See docs/vr-audit/radio-labs.md. X points right when
// facing the door from inside. Retain the single portal on each drawing.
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

const flag = "radioLabs",
  prefix = "v-78:floor-1:";
const half = Math.PI / 2;
function lab(key, node, origin, angle, layout, moves, aisles) {
  const room = registeredRoom(
    flag,
    "v-78--floor-1--" + key,
    prefix + node + ":",
    origin,
    angle,
    layout,
    moves,
    aisles,
  );
  room.walk.connectEntrances = true;
  return room;
}
// 014–016. The wall row is single. Three paired rows carry screens,
// telephone sets and networking equipment. The two racks and mobile
// boards leave the passage in front of the exit clear.
const networks = [
  ["rack", 5.21, 1.175, 5.876, 2.067],
  ["rack", 10.089, 1.158, 10.877, 1.99],
  ["mobile", 5.964, 1.172, 7.043, 1.808],
  ["mobile", 8.795, 1.178, 9.824, 1.804],
  ["shelf", 0.168, 1.061, 0.942, 1.631],
  ["small", 1.335, 1.243, 2.751, 1.918],
  ["board", 3.046, 1.149, 4.677, 1.307],
  ["pier", 5.242, 7.9, 6.011, 8.263],
];
for (const [x, u, turn] of [
  [0.187, 1.21, half],
  [2.233, 3.257, -half],
  [3.269, 4.288, half],
  [5.511, 6.522, -half],
  [6.536, 7.527, half],
  [8.324, 9.32, -half],
  [9.333, 10.362, half],
]) {
  for (let i = 0; i < 4; i++) {
    const z = 2.911 + i * 1.092;
    networks.push(["network", x, z, u, z + 1.079, turn]);
  }
}
export const networkRoom = lab(
  "6bm",
  "6cx",
  [148.734, -6.2876],
  -Math.atan2(3.812, 10.658),
  networks,
  [
    ["n0", [158.32, -1.98757], [10.858, 2.415]],
    ["n1", [151.32, -0.88757], [4.901, 4.968]],
    ["n2", [154.32, 0.01243], [7.939, 5.122]],
    ["n3", [147.32, 1.01243], [1.712, 7.703]],
    ["anchor", [152.855, -0.36557], [7.93, 2.317]],
  ],
  [
    [7.921, 1.344],
    [6.294, 2.497],
    [4.921, 2.349],
    [3.214, 2.399],
    [1.724, 2.394],
    [1.73, 3.88],
    [1.705, 5.25],
    [1.691, 6.443],
    [3.276, 7.744],
    [4.899, 3.597],
    [4.891, 6.45],
    [4.891, 7.743],
    [6.144, 7.596],
    [7.923, 3.634],
    [7.919, 6.426],
    [7.943, 7.736],
    [9.557, 2.337],
    [10.881, 3.886],
    [10.892, 5.273],
    [10.899, 6.658],
    [10.865, 7.764],
    [9.483, 7.749],
  ],
);

// 020–022. Paired island with a transverse teaching station. A closed
// recess opposite the end of the island does not define a second exit.
const radar = [
  ["board", 0.065, 1.633, 0.203, 5.189, half],
  ["mobile", 0.258, 0.723, 0.821, 2.104, half],
  ["case", 2.013, 1.016, 2.839, 1.463],
  ["instructor", 1.779, 2.912, 2.91, 4.338, -half],
  ["rack-bench", 0.123, 5.227, 1.887, 6.11, Math.PI],
  ["rack-bench", 2.951, 1.029, 6.229, 1.906, 0],
  ["rack-bench", 7.664, 1.104, 8.589, 5.192, -half],
  ["rack-bench", 3.146, 5.236, 6.526, 6.084, Math.PI],
  ["island", 2.933, 2.859, 6.341, 3.669, Math.PI],
  ["island", 2.933, 3.684, 6.341, 4.451, 0],
];
export const radarRoom = lab(
  "6bx",
  "6d8",
  [187.772, -4.8376],
  Math.atan2(8.352, 2.851),
  radar,
  [
    ["n0", [195.972, -10.98957], [7.078, 5.436]],
    ["n1", [192.852, -9.42957], [7.051, 3.636]],
    ["n2", [192.572, -9.28957], [5.109, 4.843]],
    ["n3", [191.772, -6.78957], [2.227, 2.347]],
    ["n4", [191.086, -6.46057], [1.098, 4.818]],
    ["n5", [189.272, -5.58957], [1.391, 1.25]],
    ["anchor", [192.029, -7.66057], [1.337, 2.389]],
  ],
  [
    [1.124, 3.496],
    [2.213, 4.792],
    [3.6, 4.845],
    [6.281, 4.849],
    [7.006, 4.793],
    [3.601, 2.35],
    [5.107, 2.367],
    [6.309, 2.35],
    [7.027, 2.225],
  ],
);

// 031–033. Three lines of tables in front of the whiteboard. The
// window-side row of instruments breaks at the glazed cabinet.
const special = [
  ["rack-bench", 0.09, 1.119, 0.977, 5.25, half],
  ["rack-bench", 10.716, 1.746, 11.551, 5.254, -half],
  ["rack-bench", 1.01, 5.384, 4.842, 6.182, Math.PI],
  ["rack-bench", 6.161, 5.398, 10.674, 6.214, Math.PI],
  ["case", 4.898, 5.22, 6.123, 6.185, Math.PI],
  ["case", 2.689, 1.03, 3.671, 1.457],
  ["board", 3.795, 1.016, 8.084, 1.138],
  ["case", 8.211, 1.018, 10.014, 1.486],
  ["cabinet", 10.603, 1.031, 11.528, 1.689],
  ["pair", 3.492, 2.127, 6.024, 2.918],
  ["lecture", 6.467, 2.145, 9.174, 2.978],
];
for (const [x, u] of [
  [3.496, 6.015],
  [6.523, 9.155],
]) {
  special.push(["seats", x, 3.122, u, 3.956], ["seats", x, 4.148, u, 4.968]);
}
export const specialRoom = lab(
  "6be",
  "6cp",
  [164.572, -35.2176],
  Math.atan2(-11.167, -3.78),
  special,
  [
    ["n0", [163.134, -34.42657], [1.776, 1.106]],
    ["n1", [160.534, -33.22657], [2.243, 3.572]],
    ["n2", [158.834, -28.12657], [8.741, 1.789]],
    ["n3", [156.134, -26.82657], [9.939, 4.831]],
    ["anchor", [159.703, -30.68857], [1.912, 2.194]],
  ],
  [
    [2.83, 1.784],
    [4.376, 1.687],
    [5.532, 1.697],
    [6.249, 1.737],
    [7.54, 1.68],
    [9.937, 1.858],
    [9.921, 3.56],
    [2.263, 4.633],
    [2.917, 4.977],
    [6.251, 2.586],
    [6.264, 3.483],
    [6.265, 4.582],
  ],
);

export const radioRooms = [networkRoom, radarRoom, specialRoom];
const controls = [
  {
    room: networkRoom,
    label: "Б-210",
    shape: "d85e8868",
    hall: "42458fa2",
    area: 243,
    door: 270,
    a: [155.8258, -3.7545],
    b: [156.5788, -3.4844],
    edge: 8973,
    out: "6dg",
    tag: "5zz",
    inside: [156.06725, -3.24293],
    outside: [156.3373, -3.99597],
  },
  {
    room: radarRoom,
    label: "Б-202",
    shape: "261a2ded",
    hall: "8a38c34f",
    area: 221,
    door: 274,
    a: [188.0952, -5.7845],
    b: [188.3537, -6.5416],
    edge: 8966,
    out: "6cu",
    tag: "60d",
    inward: true,
    inside: [188.55569, -6.04997],
    outside: [187.89322, -6.2761],
  },
  {
    room: specialRoom,
    label: "Б-215",
    shape: "8f873b7e",
    hall: "72cf5109",
    area: 217,
    door: 286,
    a: [163.873, -33.1525],
    b: [164.1295, -33.9102],
    edge: 8956,
    out: "6cq",
    tag: "60p",
    inside: [163.6697, -33.64357],
    outside: [164.33274, -33.41914],
  },
];
// МИРЭА 066–072 · fourth floor, В-78. The narrow end table meets the
// window bench, so neither the door nor a pin can route behind the table.
// The entrance landing remains empty between the locker and the bins.
const soldering = [
  ["basin", 0.197, 0.962, 0.768, 1.545],
  ["locker", 0.995, 0.965, 1.707, 1.553],
  ["parts", 3.654, 1.283, 4.185, 2.101, -half],
  ["window", 0.329, 7.649, 4.137, 8.407, Math.PI],
  ["tools", 1.822, 5.745, 2.527, 7.643],
];
for (let i = 0; i < 4; i++) {
  const z = 2.14 + 1.279 * i;
  soldering.push(
    ["extractor", 0.224, z, 1.257, z + 1.251, half],
    ["extractor", 3.125, z, 4.158, z + 1.251, -half],
  );
}
export const assemblyRoom = registeredRoom(
  "assemblyB412",
  "v-78--floor-3--ct2",
  "v-78:floor-3:cuc:",
  [165.256, -0.7736],
  -Math.atan2(1.442, 3.973),
  soldering,
  [
    ["n0", [167.186, 1.62643], [2.974, 1.669]],
    ["n1", [166.486, 1.82643], [2.192, 1.721]],
    ["n2", [166.757, 2.46543], [2.208, 2.903]],
    ["n3", [165.186, 6.02643], [2.837, 6.195]],
    ["n4", [164.903, 6.16143], [1.543, 6.159]],
    ["n5", [162.886, 7.12643], [1.542, 7.349]],
    ["anchor", [165.832, 4.10143], [2.189, 4.471]],
  ],
  [
    [2.314, 1.025],
    [1.588, 2.037],
    [1.548, 3.721],
    [1.551, 5.156],
    [2.822, 2.598],
    [2.831, 3.837],
    [2.834, 5.251],
    [2.833, 7.345],
  ],
);
assemblyRoom.walk.connectEntrances = true;

const assemblyChecks = [
  {
    room: assemblyRoom,
    label: "Б-412",
    shape: "bfba3b4e",
    hall: "27dcbf9a",
    area: 114,
    door: 89,
    a: [167.0723, -0.1143],
    b: [167.8243, 0.1586],
    edge: 19684,
    out: "cuh",
    tag: "cl7",
    inside: [167.32889, 0.35112],
    outside: [167.56771, -0.30688],
  },
];

function guardedLabs(controls, sheet, flag) {
  const level = "v-78-floor" + sheet,
    prefix = "v-78:floor-" + sheet + ":";
  const rooms = controls.map((c) => c.room);
  const floors = new WeakMap(),
    graphs = new WeakMap();
  function withFloor(f) {
    if (f?.id !== level || f[flag] || !knownWingPlan(f)) return f;
    if (floors.has(f)) return floors.get(f);
    const byId = new Map(f.polygons?.map((p) => [p.id, p]));
    const ids = new Set();
    for (const c of controls) {
      const p = byId.get(c.room.id);
      const d = f.doors?.find((x) => x.id === level + "-door-" + c.door);
      if (
        p?.label !== c.label ||
        p.kind !== "room" ||
        p.building !== "Б" ||
        planOutlineKey(p) !== c.shape ||
        planOutlineKey(byId.get(level + "-area-" + c.area)) !== c.hall ||
        d?.source !== "source-svg-door-opening" ||
        !nearPortal(d.a, c.a) ||
        !nearPortal(d.b, c.b)
      )
        return f;
      ids.add(p.id);
    }
    const result = {
      ...f,
      [flag]: true,
      polygons: f.polygons.map((a) =>
        ids.has(a.id) ? { ...a, [flag]: true } : a,
      ),
      fixedObstacles: [
        ...(f.fixedObstacles || []),
        ...rooms.flatMap((r) => r.fixtures),
      ],
    };
    floors.set(f, result);
    return result;
  }
  function withAccess(g) {
    if (
      g?.campusId !== "v-78" ||
      g[flag] ||
      g.units !== "meters" ||
      !knownWingGeometry(g, sheet)
    )
      return g;
    if (graphs.has(g)) return graphs.get(g);
    for (const c of controls) {
      const r = g.rooms?.[c.room.id],
        edge = g.edges.find((e) => e.id === "v-78:edge:" + c.edge);
      const inside = c.room.walk.prefix + "door:" + c.tag,
        outside = prefix + c.out + ":door:" + c.tag;
      if (
        r?.label !== c.label ||
        r.kind !== "room" ||
        r.floorId !== level ||
        r.building !== "Б" ||
        r.physicalLevel !== sheet + 1 ||
        r.nodeId !== c.room.walk.prefix + "anchor" ||
        !edge?.eligible ||
        !edge.bidirectional ||
        edge.kind !== "door" ||
        edge.from !== (c.inward ? outside : inside) ||
        edge.to !== (c.inward ? inside : outside)
      )
        return g;
      for (const [key, area, point] of [
        [outside, level + "-area-" + c.area, c.outside],
        [inside, c.room.id, c.inside],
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
    }
    const result = registerRoomAisles(g, {
      reason: flag,
      flag,
      rooms: rooms.map((r) => r.walk),
      thresholds: [],
      fixtures: aisleBarriers(rooms, 0.168),
    });
    if (!result) return g;
    graphs.set(g, result);
    return result;
  }
  return { withAccess, withFloor };
}
const second = guardedLabs(controls, 1, flag);
const fourth = guardedLabs(assemblyChecks, 3, "assemblyB412");
export const withRadioFloor = second.withFloor;
export const withRadioAccess = second.withAccess;
export const withAssemblyFloor = fourth.withFloor;
export const withAssemblyAccess = fourth.withAccess;
