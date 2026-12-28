// О-101 and О-137. ITHT 21–27 and 28–34. Each frame looks out from
// the benches to the corridor, right is positive local X. The opposite
// walls have opposite axes. See scripts/vr-audit/o_physical_fit.py.
import { registeredThreshold, registeredRoom } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
export const o101 = "v-86--floor-3--2tg",
  o137 = "v-86--floor-3--2tf";
const floor = "v-86-floor1",
  corridor = floor + "-area-248",
  reason = "o-physical";
const beige = "v-86:floor-3:2tg:",
  blue = "v-86:floor-3:2tf:",
  path = "v-86:floor-3:2th:";
const south = [-48.3355, 50.5095],
  north = [-37.3985, 46.9285];
export const physicalDoors = [
  registeredThreshold({
    id: floor + "-door-120",
    edge: "v-86:edge:2699",
    a: south,
    b: [-37.4725, 50.6515],
    u: 0.9241,
    width: 0.0834,
    original: [
      [-47.4917, 50.5205],
      [-46.6917, 50.531],
    ],
    ends: [
      [beige + "door:2is", o101, [-47.09495, 50.77574]],
      [path + "door:2is", corridor, [-47.08842, 50.27578]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-121",
    edge: "v-86:edge:2698",
    a: [-48.2975, 46.7915],
    b: north,
    u: 1 - 0.9341,
    width: 0.0797,
    original: [
      [-38.4154, 46.9157],
      [-37.6154, 46.9258],
    ],
    ends: [
      [blue + "door:2it", o137, [-38.01224, 46.67077]],
      [path + "door:2it", corridor, [-38.01853, 47.17073]],
    ],
  }),
];

// Stools are pushed partway under the benches, three next to each
// working edge. Keep their exposed legs out of the walking envelopes.
function benches(centres, width, begin, end) {
  const half = width / 2;
  return centres.flatMap((x, i) => [
    ["island", x - half, begin, x + half, end, i],
    ...(i === 0 ? [1] : i === 3 ? [-1] : [-1, 1]).map((side) => {
      const edge = x + side * (half + 0.02);
      return [
        "stools",
        edge - 0.16,
        begin + 0.88,
        edge + 0.16,
        end - 0.48,
        side,
      ];
    }),
  ]);
}
const oSand = registeredRoom(
  reason,
  o101,
  beige,
  south,
  -0.01307,
  [
    ["window", 0.155, 4.935, 10.611, 5.048],
    ["column", 5.128, 4.504, 5.562, 4.932],
    ["column", 0.096, 1.67, 0.224, 1.869],
    ["column", 10.647, 4.471, 10.76, 4.987],
    ["stands", 0.12, 0.13, 2.011, 0.646],
    ["hood", 2.041, 0.087, 4.491, 0.622, 0],
    ["cart", 4.881, 0.125, 6.13, 0.756],
    ["hood", 6.608, 0.087, 9.058, 0.622, 1],
    ["fire", 9.238, 0.104, 9.454, 0.366],
    ["cupboard", 10.552, 0.129, 10.779, 1.387, 1],
    ...benches([1.657, 4.16, 6.862, 9.53], 1.29, 2.063, 4.776),
    ...[2.641, 3.097, 7.959, 8.415].map((x) => [
      "seat",
      x - 0.16,
      4.527,
      x + 0.16,
      4.847,
    ]),
  ],
  [
    ["n0", [-45.8755, 53.1095], [2.857, 1.342]],
    ["n1", [-40.1755, 53.1095], [10.04, 1.328]],
    ["anchor", [-42.9345, 53.1455], [5.436, 1.334]],
  ],
  [
    ...[0.52, 1.599, 2.857, 4.014, 5.351, 6.884, 8.16, 9.574, 10.299].map(
      (x) => [x, 1.337],
    ),
    ...[0.52, 2.857, 5.436, 8.16].flatMap((x) =>
      [2.263, 3.217, 3.958, 4.272].map((z) => [x, z]),
    ),
    [0.545, 4.673],
    [10.427, 1.763],
    [10.537, 2.24],
    [10.524, 3.424],
    [10.42, 4.081],
    [10.411, 4.687],
    [2.975, 4.312],
    [8.112, 4.306],
  ],
);
const oBlue = registeredRoom(
  reason,
  o137,
  blue,
  north,
  Math.PI - 0.012569,
  [
    ["window", 0.104, 5.109, 10.684, 5.206],
    ["column", 10.674, 4.666, 10.737, 5.106],
    ["column", 5.18, 4.647, 5.588, 5.106],
    ["cupboard", 0.153, 0.093, 0.988, 0.535, 0],
    ["hood", 1.009, 0.09, 3.434, 0.49, 0],
    ["cart", 4.837, 0.242, 5.724, 0.98],
    ["stands", 5.748, 0.097, 7.092, 0.68],
    ["hood", 7.096, 0.09, 9.521, 0.49, 1],
    ["fire", 9.546, 0.098, 9.718, 0.302],
    ["side", 0.098, 0.55, 0.44, 0.99],
    ...benches([1.098, 3.819, 6.682, 9.428], 1.443, 1.874, 4.53),
    ...[4.791, 7.609].map((x) => ["seat", x - 0.16, 4.698, x + 0.16, 5.018]),
  ],
  [
    ["n0", [-45.6975, 44.1625], [10.2, 1.235]],
    ["n1", [-40.0975, 44.2625], [2.466, 1.195]],
    ["anchor", [-42.7965, 44.2075], [5.213, 1.394]],
  ],
  [
    ...[
      0.188, 1.091, 2.384, 3.879, 4.487, 5.214, 6.592, 8.065, 9.43, 10.51,
    ].map((x) => [x, 1.327]),
    ...[2.466, 5.24, 8.065].flatMap((x) =>
      [2.187, 3.305, 3.921, 4.303].map((z) => [x, z]),
    ),
    ...[0.188, 10.509].flatMap((x) =>
      [1.912, 2.477, 3.309, 4.211].map((z) => [x, z]),
    ),
    [2.478, 4.816],
    [0.394, 4.821],
    [1.143, 4.821],
    [1.983, 4.821],
    [3.301, 4.805],
    [4.219, 4.811],
    [5.933, 4.808],
    [6.522, 4.808],
    [7.133, 4.804],
    [8.025, 4.809],
    [9.002, 4.809],
    [10.383, 4.862],
    [4.858, 4.384],
    [5.774, 4.38],
    [5.774, 4.785],
  ],
);
export const physicalRooms = [oSand, oBlue];
export const { view: withPhysicalFloor, access: withPhysicalAccess } =
  labLayout({
    floor,
    building: "О",
    hash: "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3",
    reason,
    flag: "oPhysical",
    records: [
      [o101, "О-101", "53419d32"],
      [o137, "О-137", "9ebeaacf"],
    ],
    corridors: [[corridor, "e57bcd55"]],
    rooms: physicalRooms,
    doors: physicalDoors,
    windows: [
      [
        [-48.3755, 55.6395],
        [-37.5635, 55.7875],
      ],
      [
        [-37.3315, 41.6335],
        [-48.1425, 41.4625],
      ],
    ],
  });

export function physicalCue(g, id, atDoor, depart = false) {
  if (!g.oPhysical || !atDoor || (id !== o101 && id !== o137)) return;
  const first = id === o101,
    t = physicalDoors[first ? 0 : 1];
  if (!t.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key))) return;
  if (depart)
    return first
      ? "О-101. Выйдите в коридор через серую дверь у белого шкафа"
      : "О-137. Выйдите в коридор через серую дверь рядом с вытяжным шкафом";
  return first
    ? "О-101 · дверь рядом с площадкой О. Внутри бежевые стены и белый шкаф"
    : "О-137 · у О-136. Внутри голубые стены, у входа вытяжной шкаф";
}
