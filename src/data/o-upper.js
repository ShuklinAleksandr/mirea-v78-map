// ITHT 102–110. The photo menu groups the rooms on "Этаж 5", but the
// plates and plan agree on level 6. Do not infer a door to the stair.
// Coordinates are ratios on the corresponding walls. See o_upper_fit.py.
import { planOutlineKey } from "./plan-guard.js";
import { withInnerApproaches } from "./inner-approaches.js";
import {
  registeredRoom,
  aisleBarriers,
  registeredThreshold,
  registerRoomOpenings,
  registerRoomAisles,
} from "./room-registration.js";

export const o604 = "v-86--floor-8--6ur",
  o607 = "v-86--floor-8--6uo",
  o608 = "v-86--floor-8--6uf";
const floor = "v-86-floor6",
  corridor = floor + "-area-3",
  reason = "o-upper";
const c = "v-86:floor-8:6u5:",
  s = "v-86:floor-8:6ur:",
  l = "v-86:floor-8:6uo:",
  b = "v-86:floor-8:6uf:";
const classroomCorner = [-51.6705, 49.9345],
  labCorner = [-42.3955, 46.5645];
export const oUpperDoors = [
  registeredThreshold({
    id: floor + "-door-8",
    edge: "v-86:edge:5652",
    a: classroomCorner,
    b: [-47.1325, 49.9805],
    u: 0.8969,
    width: 0.1704,
    original: [
      [-51.2028, 49.9392],
      [-50.4029, 49.9473],
    ],
    ends: [
      [c + "door:6te", corridor, [-50.8003, 49.69331]],
      [s + "door:6te", o604, [-50.80537, 50.19328]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-5",
    edge: "v-86:edge:5649",
    a: [-53.9935, 46.4455],
    b: labCorner,
    u: 1 - 0.4622,
    width: 0.0654,
    original: [
      [-48.6954, 46.4999],
      [-47.8954, 46.5081],
    ],
    ends: [
      [c + "door:6tb", corridor, [-48.29797, 46.75395]],
      [l + "door:6tb", o607, [-48.29284, 46.25398]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-4",
    edge: "v-86:edge:5653",
    a: labCorner,
    b: [-42.3375, 41.6405],
    u: 0.1121,
    width: 0.1613,
    original: [
      [-42.3554, 43.1587],
      [-42.346, 42.3588],
    ],
    ends: [
      [b + "door:6ta", o608, [-42.10069, 42.76168]],
      [l + "door:6ta", o607, [-42.60065, 42.7558]],
    ],
  }),
];

// Students face +x. At the window the desk with the monitor faces back
// into the room. Include the pulled-in chairs in each occupied rectangle.
const classroom = registeredRoom(
  reason,
  o604,
  s,
  classroomCorner,
  -0.01014,
  [
    ["window", 0.209, 4.496, 4.298, 4.59],
    ["cases", 0.097, 2.573, 0.427, 4.459],
    ["return", 0.093, 0.622, 0.444, 1.719],
    ["counter", 0.093, 0.088, 1.713, 0.617],
    ["hood", 1.72, 0.092, 2.627, 0.627],
    ["sink", 2.634, 0.095, 3.443, 0.624],
    ["board", 4.26, 1.074, 4.449, 3.333],
    ["low", 4.211, 3.399, 4.443, 3.84],
    ...[1.048, 2.334, 3.628].flatMap((z, i) =>
      [0.519, 1.321, 2.12, 2.928].map((x, j) =>
        i === 2 && j === 3
          ? ["teacher", 3.289, z, 4.169, 4.466]
          : ["desk", x, z, x + 0.766, z + 0.837, i * 4 + j],
      ),
    ),
  ],
  [
    ["n0", [-49.4565, 52.2345], [4.067, 0.838]],
    ["n1", [-49.4565, 52.3345], [3.976, 2.04]],
    ["anchor", [-49.4335, 52.2915], [4.035, 1.072]],
  ],
  [
    ...[0.831, 2.108, 3.404].flatMap((z) =>
      [3.95, 2.927, 1.987, 0.962, 0.678].map((x) => [x, z]),
    ),
    [3.981, 2.79],
    [3.687, 0.709],
    [0.348, 2.125],
    [3.088, 3.401],
    [3.088, 3.955],
    [3.088, 4.286],
  ],
);
const stations = [0.248, 0.4991, 0.7473].map((t) => t * 11.598);
const lab = registeredRoom(
  reason,
  o607,
  l,
  labCorner,
  Math.PI - 0.01026,
  [
    ["window", 0.214, 4.703, 11.337, 4.832],
    ...[0.4143, 0.8059].map((t) => [
      "column",
      t * 11.598 - 0.17,
      4.364,
      t * 11.598 + 0.17,
      4.699,
    ]),
    ["stand", 0.212, 1.443, 0.639, 1.983],
    ["bench", 0.094, 2.213, 0.768, 4.681, 0],
    ["row", 0.788, 2.591, 1.165, 3.951, 3],
    ["table", 0.857, 0.101, 2.186, 0.735],
    ["tall", 2.222, 0.098, 2.922, 0.573],
    ["office", 3.195, 0.096, 4.291, 1.076],
    ["fire", 4.609, 0.127, 4.781, 0.304],
    ["bins", 5.81, 0.108, 6.273, 0.586],
    ["hood", 6.331, 0.1, 8.243, 0.847],
    ["fridge", 8.259, 0.102, 8.778, 0.69],
    ["low", 8.797, 0.11, 9.221, 0.637],
    ["board", 9.349, 0.134, 11.047, 0.661],
    ["teacher", 9.47, 0.69, 10.617, 1.661],
    ["cases", 11.069, 1.093, 11.506, 2.482],
    ["bench", 10.813, 2.5, 11.497, 4.676, 1],
    ["row", 10.393, 2.704, 10.782, 4.497, 4],
    ...stations.map((x, i) => ["bank", x - 0.49, 2.106, x + 0.49, 4.604, i]),
    ...[
      [0, -1, 2.854, 3],
      [0, 1, 2.711, 2],
      [1, 1, 2.793, 3],
      [2, -1, 2.758, 2],
      [2, 1, 2.712, 3],
    ].map(([i, side, z, n]) => {
      const x = stations[i] + 0.694 * side;
      return ["row", x - 0.177, z, x + 0.177, z + 0.443 * n, n];
    }),
  ],
  [
    ["n0", [-51.4935, 44.0205], [5.344, 1.521]],
    ["n1", [-44.8935, 44.0205], [0.911, 1.196]],
    ["anchor", [-48.1655, 44.0425], [5.352, 1.093]],
  ],
  [
    ...[0.974, 1.749, 2.725, 3.67, 4.396, 5.63, 6.927, 7.982, 9.236].map(
      (x) => [x, 1.547],
    ),
    ...[1.566, 4.281, 7.215, 9.913].flatMap((x) =>
      [2.351, 3.357, 4.124, 4.464].map((z) => [x, z]),
    ),
    [1.759, 1.103],
    [2.73, 1.058],
    [4.655, 0.686],
    [5.336, 0.728],
    [5.751, 1.143],
    [6.423, 1.277],
    [8.778, 1.211],
    [9.207, 1.151],
    [9.257, 1.879],
    [9.513, 1.887],
    [9.768, 2.132],
    [10.804, 2.193],
    [10.836, 1.193],
    [10.841, 0.861],
    [11.281, 0.867],
    [11.281, 0.356],
    [10.102, 3.113],
    [10.039, 4.244],
    [0.589, 1.156],
  ],
);
export const oUpperRooms = [classroom, lab];
const fixtures = oUpperRooms.flatMap((r) => r.fixtures);
const clearance = aisleBarriers(oUpperRooms);
const plans = new WeakMap(),
  graphs = new WeakMap();
const records = [
  [o604, "О-604", "e366ccda"],
  [o607, "О-607", "bcda799e"],
  [o608, "О-607, О-608", "ed5a6872"],
];
const matches = (p, title) =>
  p?.label === title && p.kind === "room" && p.building === "О";
export function withOUpperFloor(f) {
  if (
    f?.id !== floor ||
    f.campusId !== "v-86" ||
    f.units !== "meters" ||
    f.oUpper
  )
    return f;
  if (plans.has(f)) return plans.get(f);
  const areas = new Map(f.polygons?.map((p) => [p.id, p]));
  if (planOutlineKey(areas.get(corridor)) !== "01605ce1") return f;
  for (const [id, title, key] of records) {
    const p = areas.get(id);
    if (!matches(p, title) || planOutlineKey(p) !== key) return f;
  }
  const changes = registerRoomOpenings(f, oUpperDoors);
  if (!changes) return f;
  const result = {
    ...f,
    ...changes,
    oUpper: true,
    doors: changes.doors.map((d) =>
      oUpperDoors.some((t) => t.id === d.id)
        ? { ...d, oLab: true, gFrame: true }
        : d,
    ),
    polygons: f.polygons.map((p) =>
      records.some(([id]) => id === p.id) ? { ...p, oLab: true } : p,
    ),
    fixedObstacles: [...(f.fixedObstacles || []), ...fixtures],
  };
  plans.set(f, result);
  return result;
}
export function withOUpperAccess(g) {
  if (g?.campusId !== "v-86" || g.oUpper || g.units !== "meters") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (
    g.source?.geometrySha256?.[floor] !==
    "ab6584825930e4e0d9e418807f587c0523e44074b6680b84845c3338c892c1b9"
  )
    return g;
  for (const [id, title] of records) {
    const p = g.rooms?.[id];
    if (!matches(p, title) || p.floorId !== floor) return g;
  }
  // Validate the suite against the original thresholds before moving them.
  const checked = withInnerApproaches(g);
  const link = checked.innerApproaches?.links[o608];
  if (
    link?.entranceVia !== o607 ||
    link.entranceEdge !== oUpperDoors[2].edge ||
    link.outerEdge !== oUpperDoors[1].edge
  )
    return g;
  const out = registerRoomAisles(checked, {
    reason,
    thresholds: oUpperDoors,
    fixtures: clearance,
    rooms: oUpperRooms.map((r) => r.walk),
    allowSimplification: new Set([corridor]),
    flag: "oUpper",
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}
export function oUpperCue(graph, id, atDoor, depart = false) {
  if (!graph.oUpper || !atDoor || !records.some(([k]) => id === k)) return;
  const t = oUpperDoors.find((t) =>
    t.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key)),
  );
  if (!t) return;
  if (t === oUpperDoors[2]) {
    if (id === o608)
      return depart
        ? "О-608. Выйдите через серую дверь"
        : "О-608 · серая дверь у стены коридора";
    return depart
      ? "О-607. Пройдите к серой двери О-608 у стены коридора"
      : "О-607 · лаборатория с тремя столами";
  }
  if (id === o604)
    return depart
      ? "О-604. Выйдите в коридор через дверь у экрана"
      : "О-604 · вход у проекционного экрана";
  return depart
    ? "О-607. Выйдите в коридор через дверь у огнетушителя"
    : "О-607 · три стола с мойками и двойная вытяжка";
}
