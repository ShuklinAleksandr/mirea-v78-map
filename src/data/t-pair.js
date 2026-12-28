// ITHT, second floor, almost opposite doors 125 and 124. Each local X
// axis points right when looking at the door. See t_pair_fit.py.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
export const t216 = "v-86--floor-4--4i6",
  t228 = "v-86--floor-4--4hx";
const floor = "v-86-floor2",
  cor = floor + "-area-120",
  reason = "t-pair";
const aisle = "v-86:floor-4:4h6:",
  n = "v-86:floor-4:4i6:",
  s = "v-86:floor-4:4hx:";
const north = [99.8995, 7.5345],
  south = [95.6565, 11.0215];
export const tPairDoors = [
  registeredThreshold({
    id: floor + "-door-125",
    edge: "v-86:edge:3875",
    a: [95.6795, 7.5675],
    b: north,
    u: 1 - 0.2252,
    width: 0.1525,
    original: [
      [97.8562, 7.5505],
      [98.6562, 7.5442],
    ],
    ends: [
      [aisle + "door:4bt", cor, [98.25819, 7.79734]],
      [n + "door:4bt", t216, [98.25428, 7.29736]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-124",
    edge: "v-86:edge:3872",
    a: south,
    b: [99.9165, 10.9545],
    u: 0.8564,
    width: 0.1575,
    original: [
      [96.3492, 11.0106],
      [97.1491, 10.998],
    ],
    ends: [
      [aisle + "door:4bs", cor, [96.74526, 10.75435]],
      [s + "door:4bs", t228, [96.75312, 11.25428]],
    ],
  }),
];

// Two pairs of swivel chairs face each other, one at the end faces the
// window. The actual room boundaries remain those of the source sheet.
function desk(x, z, back = 0.834) {
  return [
    ["desk", x - 0.301, z, x + 0.301, z + 1.11],
    ["chair", x - 0.161, z - 0.347, x + 0.161, z - 0.025, 0],
    ...[-1, 1].flatMap((side) =>
      [0.283, back].map((t) => [
        "chair",
        x + side * 0.482 - 0.174,
        z + t - 0.174,
        x + side * 0.482 + 0.174,
        z + t + 0.174,
        side,
      ]),
    ),
  ];
}

const a = registeredRoom(
  reason,
  t216,
  n,
  north,
  Math.atan2(-0.033, -4.22),
  [
    ["window", 0.143, 4.105, 4.07, 4.194],
    ["case", 0.089, 0.091, 0.384, 0.439, 0],
    ["case", 0.089, 0.445, 0.384, 1.099, 1],
    ["glass", 0.089, 1.108, 0.384, 1.755],
    ["weigh", 0.089, 1.784, 0.397, 2.407],
    ["fire", 1.397, 0.088, 1.586, 0.308],
    ["hood", 1.65, 0.084, 3.052, 0.536],
    ["furnace", 3.069, 0.085, 4.104, 0.547],
    ["drums", 3.629, 0.582, 4.104, 1.81],
    ["wheel", 3.578, 1.832, 4.104, 3.029],
    ["wheel", 3.612, 3.054, 4.104, 3.993, 1],
    ["sink", 1.873, 1.286, 2.77, 1.82],
    ["island", 1.764, 1.825, 2.879, 3.973],
    ...desk(0.949, 2.669, 0.911),
  ],
  [
    ["anchor", [97.7845, 5.4135], [1.026, 0.918]],
    ["n0", [97.7725, 5.3785], [1.126, 1.238]],
  ],
  [
    [0.785, 0.58],
    [0.756, 1.74],
    [1.463, 1.667],
    [0.936, 2.106],
    [1.545, 2.32],
    [1.644, 0.929],
    [2.248, 0.925],
    [3.17, 0.92],
    [3.228, 1.562],
    [3.233, 2.123],
    [3.252, 3.078],
    [3.256, 3.817],
  ],
);
const b = registeredRoom(
  reason,
  t228,
  s,
  south,
  Math.atan2(0.067, 4.26),
  [
    ["window", 0.154, 4.147, 4.093, 4.239],
    ["case", 3.738, 0.518, 4.16, 0.831, 0],
    ["glass", 3.738, 0.841, 4.16, 1.506],
    ["case", 3.738, 1.514, 4.16, 2.169, 1],
    ["weigh", 3.802, 2.196, 4.147, 2.867],
    ["fire", 3.007, 0.086, 3.184, 0.305],
    ["hood", 1.394, 0.082, 2.972, 0.554],
    ["balance", 0.107, 0.081, 1.371, 0.465],
    ["stand", 0.106, 0.478, 0.56, 1.067],
    ["wash", 0.093, 1.092, 0.596, 2.365],
    ["canopy", 0.093, 2.376, 0.596, 3.943],
    ["bevel", 1.266, 1.526, 2.399, 1.984],
    ["island", 1.266, 1.989, 2.399, 4.108],
    ...desk(3.304, 2.921),
  ],
  [
    ["anchor", [97.7905, 13.1725], [3.076, 1.148]],
    ["n0", [97.7565, 13.1545], [2.761, 1.129]],
    ["n1", [97.8565, 13.1545], [3.477, 0.391]],
  ],
  [
    [3.337, 1.557],
    [2.874, 2.018],
    [2.691, 2.579],
    [3.513, 2.231],
    [2.201, 1.034],
    [1.374, 1.065],
    [0.919, 1.026],
    [0.907, 1.759],
    [0.93, 2.529],
    [0.936, 3.256],
    [0.925, 3.838],
  ],
);
export const tPairRooms = [a, b];
export const { view: withTPairFloor, access: withTPairAccess } = labLayout({
  floor,
  building: "Т",
  hash: "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383",
  reason,
  flag: "tPair",
  areaFlag: "tPair",
  sillFlag: "tPairSill",
  records: [
    [t216, "Т-216", "6ef11567"],
    [t228, "Т-228", "d2367b4e"],
  ],
  corridors: [[cor, "a895ced1"]],
  rooms: tPairRooms,
  doors: tPairDoors,
  windows: [
    [
      [99.9135, 3.2855],
      [95.6725, 3.2785],
    ],
    [
      [95.6665, 15.3965],
      [99.9085, 15.3295],
    ],
  ],
});
export function tPairCue(g, id, atDoor, depart = false) {
  if (!g.tPair || !atDoor || (id !== t216 && id !== t228)) return;
  const left = id === t216,
    door = tPairDoors[left ? 0 : 1];
  if (!door.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key))) return;
  if (depart)
    return left
      ? "Т-216. Выйдите в коридор через коричневую дверь у двойной мойки"
      : "Т-228. Выйдите в коридор через коричневую дверь у стеклянного шкафа";
  return left
    ? "Т-216 · почти напротив Т-228. Внутри у входа двойная мойка"
    : "Т-228 · почти напротив Т-216. У островного стола срезаны углы";
}
