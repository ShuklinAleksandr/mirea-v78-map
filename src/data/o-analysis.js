// ITHT 167–174. The two sides of the glazed door look into one another.
// The room numbers are assigned from plan proportions and equipment (B).
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
import { withInnerApproaches } from "./inner-approaches.js";
export const o225 = "v-86--floor-4--4fe",
  o225a = "v-86--floor-4--4eo";
const floor = "v-86-floor2",
  cor = floor + "-area-66",
  reason = "o-analysis";
const aisle = "v-86:floor-4:4fo:",
  large = "v-86:floor-4:4fe:",
  small = "v-86:floor-4:4eo:";
const joint = [-60.3145, 46.6275],
  east = [-57.8515, 46.6575];
export const analysisDoors = [
  registeredThreshold({
    id: floor + "-door-6",
    edge: "v-86:edge:3840",
    a: [-68.8705, 46.4835],
    b: joint,
    u: 1 - 0.81971,
    width: 0.10496,
    original: [
      [-62.5437, 46.59],
      [-61.7438, 46.6034],
    ],
    ends: [
      [large + "door:496", o225, [-62.13957, 46.34675]],
      [aisle + "door:496", cor, [-62.14798, 46.84668]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-52",
    edge: "v-86:edge:3807",
    a: joint,
    b: [-60.2485, 41.3695],
    u: 0.32507,
    width: 0.14594,
    original: [
      [-60.3039, 45.7866],
      [-60.2939, 44.9866],
    ],
    ends: [
      [small + "door:49s", o225a, [-60.04894, 45.38975]],
      [large + "door:49s", o225, [-60.5489, 45.38347]],
    ],
  }),
];
const stool = (x, z) => ["stool", x - 0.145, z - 0.145, x + 0.145, z + 0.145];
const a = registeredRoom(
  reason,
  o225,
  large,
  joint,
  Math.atan2(0.144, -8.556),
  [
    ["window", 0.118, 5.024, 8.409, 5.121],
    ["pier", 2.403, 4.745, 2.699, 5.01],
    ["pier", 7.525, 4.745, 7.835, 5.01],
    ["windowDesk", 0.775, 4.318, 2.385, 4.991, 0],
    ["windowDesk", 2.72, 4.318, 5.126, 4.987, 1],
    ["windowDesk", 5.144, 4.33, 7.508, 4.984, 2],
    ["shelf", 0.108, 2.209, 0.756, 4.969],
    ["gas", 0.265, 0.194, 0.489, 0.432],
    ["analyser", 0.611, 0.087, 1.804, 0.683],
    ["hood", 1.82, 0.094, 2.668, 0.693],
    ["hood", 2.674, 0.094, 3.519, 0.693],
    ["basin", 3.533, 0.09, 4.547, 0.696],
    ["hood", 4.573, 0.098, 5.414, 0.689],
    ["hood", 5.419, 0.098, 6.273, 0.689],
    ["fire", 7.934, 0.121, 8.105, 0.298],
    ["glass", 8.13, 0.098, 8.448, 0.848],
    ["balance", 7.922, 0.875, 8.446, 1.897],
    ["teacher", 7.249, 2.577, 7.785, 3.984],
    ["island", 1.629, 1.935, 5.247, 3.311],
    ["sinkEnd", 5.259, 1.935, 5.662, 3.311],
    ["stool", 1.381, 2.507, 1.623, 2.749],
    ["stool", 0.768, 2.776, 1.01, 3.018],
    ["stool", 0.768, 3.492, 1.01, 3.734],
    stool(7.716, 1.493),
    ...[2.91, 3.411, 4.48, 4.968].flatMap((x) => [
      stool(x, 1.772),
      stool(x, 3.478),
    ]),
    ...[1.341, 1.696, 3.164, 3.602, 5.448, 5.821, 6.214, 6.689].map((x) =>
      stool(x, 4.165),
    ),
    stool(1.038, 0.851),
  ],
  [
    ["anchor", [-64.5365, 43.9485], [6.646, 0.742]],
    ["n0", [-66.2705, 43.9005], [6.311, 1.289]],
    ["n1", [-62.8705, 43.9005], [1.281, 1.524]],
  ],
  [
    [7.349, 0.582],
    [7.38, 1.851],
    [6.637, 2.09],
    [6.448, 2.905],
    [6.593, 3.821],
    [7.042, 3.76],
    [7.042, 4.114],
    [5.803, 3.821],
    [4.963, 3.821],
    [3.892, 3.821],
    [2.99, 3.821],
    [2.214, 3.81],
    [1.471, 3.809],
    [1.195, 3.333],
    [1.195, 2.406],
    [1.163, 1.754],
    [0.645, 1.698],
    [0.634, 1.172],
    [2.094, 1.217],
    [3.018, 1.13],
    [4.126, 1.17],
    [5.252, 1.221],
    [5.815, 1.288],
    [7.521, 2.277],
    [8.156, 2.252],
    [8.137, 3.257],
    [8.137, 4.522],
  ],
);
const b = registeredRoom(
  reason,
  o225a,
  small,
  east,
  Math.atan2(0.03, -2.463),
  [
    ["window", 0.108, 5.076, 2.362, 5.164],
    ["hood", 0.097, 0.099, 1.279, 0.69],
    ["basin", 1.295, 0.093, 2.342, 0.705],
    ["tall", 0.102, 1.276, 0.61, 2.151],
    ["instrument", 0.097, 2.169, 0.726, 3.842],
    ["monitor", 0.105, 3.86, 0.728, 4.949],
    ["fire", 2.174, 2.159, 2.34, 2.338],
    ["book", 2.005, 2.39, 2.364, 3.814],
    ["narrow", 1.865, 3.855, 2.351, 5.041],
    stool(0.893, 2.693),
    stool(0.918, 3.63),
    stool(1.003, 4.631),
    stool(1.47, 4.666),
    stool(1.671, 4.192),
  ],
  [
    ["anchor", [-59.0495, 44.0105], [1.457, 2.291]],
    ["n0", [-59.0145, 42.5695], [1.31, 3.436]],
    ["n1", [-59.1145, 45.3695], [1.642, 1.66]],
  ],
  [
    [1.113, 1.193],
    [1.935, 1.144],
    [1.196, 1.785],
    [1.468, 2.844],
    [1.541, 3.625],
    [1.29, 4.052],
  ],
);
export const analysisRooms = [a, b];
const layout = labLayout({
  floor,
  building: "О",
  hash: "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383",
  reason,
  flag: "oAnalysis",
  areaFlag: "oAnalysis",
  sillFlag: "analysisSill",
  records: [
    [o225, "О-225", "86637c0e"],
    [o225a, "О-225а", "ceac17ce"],
  ],
  corridors: [[cor, "65d16ae1"]],
  rooms: analysisRooms,
  doors: analysisDoors,
  windows: [
    [
      [-60.2485, 41.3695],
      [-68.7515, 41.3005],
    ],
    [
      [-57.7835, 41.3895],
      [-60.2485, 41.3695],
    ],
  ],
});
export const withAnalysisFloor = layout.view;
export function withAnalysisAccess(g) {
  if (g?.campusId !== "v-86" || g.oAnalysis) return g;
  const checked = withInnerApproaches(g);
  const link = checked.innerApproaches?.links[o225a];
  if (
    link?.entranceVia !== o225 ||
    link.entranceEdge !== analysisDoors[1].edge ||
    link.outerEdge !== analysisDoors[0].edge
  )
    return g;
  const out = layout.access(checked);
  return out.oAnalysis ? out : g;
}
export function analysisCue(g, id, atDoor, depart = false) {
  if (!g.oAnalysis || !atDoor || (id !== o225 && id !== o225a)) return;
  const door = analysisDoors.find((t) =>
    t.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key)),
  );
  if (!door) return;
  if (door === analysisDoors[1]) {
    if (id === o225a)
      return depart
        ? "О-225а. Через белую дверь со стеклом выйдите в О-225"
        : "О-225а · белая дверь со стеклом";
    return depart
      ? "О-225. Пройдите к белой двери со стеклом у стеллажей"
      : "О-225 · большой зал с островным столом";
  }
  return depart
    ? "О-225. Выйдите в коридор через серую дверь у вытяжных шкафов"
    : "О-225 · внутри справа ряд вытяжных шкафов";
}
