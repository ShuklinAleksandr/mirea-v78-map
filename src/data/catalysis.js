// ITHT 145–158. See scripts/vr-audit/catalysis_fit.py. The tour and
// inventory refer to the centre as a whole. Only the long two-bay lab
// has this frame. Its technical platforms are internal to the hall.
import { registeredRoom } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
export const catHall = "v-86--floor-4--4j7";
const floor = "v-86-floor2",
  cor = floor + "-area-187";
const prefix = "v-86:floor-4:4j7:",
  reason = "catalysis";
const origin = [-16.8795, -7.1695],
  end = [-16.8025, -16.6325];
// The entrance is in the confirmed first bay. Keep the existing endpoints.
const original = [
  [-16.8751, -7.7139],
  [-16.8686, -8.5139],
];
export const catalysisDoors = [
  {
    id: floor + "-door-150",
    edge: "v-86:edge:3941",
    a: origin,
    b: end,
    original,
    opening: { a: original[0], b: original[1] },
    centre: [-16.871815, -8.113905],
    ends: [
      ["v-86:floor-4:4j1:door:4ci", cor, [-17.12181, -8.11594]],
      [prefix + "door:4ci", catHall, [-16.62182, -8.11187]],
    ],
  },
];
// Rise is a cutaway convention. The ratio is from the two platforms,
// and the run, width and relative landing positions are in plan units.
// Nine and ten rises include the deck at each end.
const top = 2.758,
  mid = top * 0.4862;
export const catalysisSteps = {
  mid,
  top,
  flights: [
    {
      start: [7.99, 0, 3.8815],
      end: [8.472, mid, 3.8815],
      width: 0.445,
      risers: 9,
    },
    {
      start: [8.266, mid, 1.66],
      end: [8.266, top, 1.061],
      width: 0.412,
      risers: 10,
    },
  ],
  decks: [
    [3.419, 0.48, 8.472, 1.061, mid],
    [8.472, 0.48, 8.962, 4.104, mid],
    [8.06, 1.66, 8.472, 2.137, mid],
    [0.258, 0.48, 8.472, 1.061, top],
    [0.258, 1.061, 0.741, 4.109, top],
    [8.472, 0.48, 8.962, 4.104, top],
  ],
};
const bench = (x, z, u, v, index) => ["desk", x, z, u, v, index];
const hall = registeredRoom(
  reason,
  catHall,
  prefix,
  origin,
  Math.atan2(9.463, 0.077),
  [
    ["window", 0.315, 4.452, 4.505, 4.556],
    ["pier", 4.514, 4.2, 5.047, 4.563],
    ["window", 5.059, 4.45, 9.096, 4.555],
    ["bottle", 0.125, 0.278, 0.303, 0.466],
    bench(0.111, 1.077, 0.694, 1.694, 0),
    ["meter", 0.12, 1.711, 0.73, 3.926, 0],
    bench(0.114, 3.958, 0.677, 4.43, 1),
    ["fire", 1.477, 0.11, 1.641, 0.274],
    ["glass", 1.685, 0.102, 2.84, 0.723],
    ["meter", 2.967, 0.107, 4.47, 0.828, 1],
    ["stand", 4.517, 0.09, 6.449, 0.618],
    bench(6.492, 0.103, 7.36, 0.562, 2),
    ["glass", 7.558, 0.114, 8.392, 0.572, 1],
    ["post", 0.705, 0.999, 0.781, 1.075],
    ["post", 0.705, 3.936, 0.781, 4.012],
    ["post", 3.382, 0.922, 3.458, 0.998],
    ["post", 8.434, 0.999, 8.51, 1.075],
    ["rear", 9.322, 0.187, 9.369, 0.881],
    ["base", 8.712, 1.152, 9.336, 2.214],
    ["base", 8.718, 2.239, 9.337, 2.771],
    ["post", 8.434, 2.099, 8.51, 2.175],
    ["case", 8.653, 2.791, 9.337, 3.6],
    // The post and floor tie occupy the same bay under the first
    // landing. The frame abuts the wardrobe. No pin under the ladder
    // or beyond that tie, between the radiator and the back wall.
    ["steps", 7.954, 3.625, 8.51, 4.142],
    ["underFrame", 8.515, 3.605, 9.34, 4.422],
    ["sink", 6.534, 1.562, 7.516, 2.046],
    ["island", 6.5, 2.06, 7.567, 4.007],
    ["rig", 4.263, 1.846, 5.75, 2.516],
    ["rig", 4.139, 2.997, 5.735, 3.887, 1],
    ["blue", 3.544, 1.464, 4.092, 3.161],
    bench(3.768, 3.954, 4.33, 4.404, 3),
    ["desk", 1.844, 1.971, 3.032, 4.015, 4],
    ["chair", 2.273, 1.646, 2.59, 1.949, 0],
    ...[2.111, 2.702, 3.298].map((z) => [
      "chair",
      1.516,
      z,
      1.815,
      z + 0.31,
      1,
    ]),
  ],
  [
    ["anchor", [-14.5135, -11.8945], [1.046, 0.717]],
    ["n1", [-14.5795, -9.5325], [1.3, 1.133]],
    ["n0", [-14.4795, -14.3325], [1.871, 1.209]],
  ],
  [
    [1.124, 1.564],
    [1.14, 2.028],
    [1.138, 2.912],
    [1.188, 3.78],
    [1.165, 4.18],
    [1.875, 4.232],
    [2.744, 4.232],
    [3.282, 4.205],
    [3.32, 3.609],
    [3.291, 2.391],
    [3.299, 1.265],
    [2.713, 1.161],
    [4.29, 1.236],
    [5.19, 1.123],
    [6.073, 1.244],
    [6.155, 2.332],
    [6.134, 3.248],
    [6.135, 4.141],
    [6.256, 4.242],
    [6.478, 4.228],
    [7.267, 4.228],
    [7.758, 4.228],
    [7.758, 3.973],
    [7.171, 1.09],
    [7.82, 0.956],
    [8.013, 1.629],
    [8.071, 2.477],
    [8.164, 3.316],
    [8.17, 0.786],
    [8.739, 0.786],
    [9.037, 0.813],
  ],
);
export const catalysisRooms = [hall];
export const { view: withCatalysisFloor, access: withCatalysisAccess } =
  labLayout({
    floor,
    building: "С",
    reason,
    hash: "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383",
    flag: "catalysis",
    areaFlag: "catalysis",
    sillFlag: "catalysisSill",
    records: [[catHall, "С-227а", "3265ba40"]],
    corridors: [[cor, "1424ef6e"]],
    rooms: catalysisRooms,
    doors: catalysisDoors,
    windows: [
      [
        [-12.2555, -7.1415],
        [-12.1145, -16.6045],
      ],
    ],
  });
export function catalysisCue(g, id, atDoor, depart = false) {
  if (
    !g.catalysis ||
    id !== catHall ||
    !catalysisDoors[0].ends.every(([key]) =>
      atDoor?.sourceNodeIds?.includes(key),
    )
  )
    return;
  return depart
    ? "С-227а. Выйдите в коридор через нишу у рабочего стола"
    : "С-227а · вход ближе к лестнице С. За дверью голубые металлические мостки";
}
