// Upper-floor axial aisles. All furniture envelopes are shared between the
// floor plan, detailed cutaway, placement exclusions and route graph.
import {
  registeredRoom,
  aisleBarriers,
  registerRoomAisles,
} from "./room-registration.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { upperId } from "./altair-partitions.js";

const reason = "altair-classes";
const room = (id, suffix, fixtures, moves, aisles) => {
  const r = registeredRoom(
    reason,
    upperId(id),
    "v-86:floor-4:" + suffix + ":",
    [0, 0],
    0,
    fixtures,
    moves,
    aisles,
  );
  r.walk.connectEntrances = true;
  return r;
};
// From the corridor outside 200 the three movable partitions open at
// their east end. The door of 208 is at the far, window end of 207г.
function section(i, n, suffix, z, lanes, points) {
  const west = i === 3 ? -95.316 : -95.337;
  const east = i === 0 ? -87.762 : -87.841;
  const fixtures = lanes.map(([a, b], j) => [
    i === 0 ? "amber" : i === 3 ? "ivory" : "lime",
    -94.601,
    a,
    j === 0 && i !== 3 ? -88.946 : -88.634,
    b,
    i,
  ]);
  const bottom = lanes.at(-1)[1];
  fixtures.push([
    "sectionScreen",
    -96.286,
    bottom - 1.154,
    -95.758,
    bottom - 0.107,
    i,
  ]);
  if (i !== 3)
    fixtures.push([
      "board",
      -96.284,
      lanes[0][0] + 0.13,
      -95.954,
      lanes[0][0] + 1.262,
      i,
    ]);
  const dest =
    i === 0
      ? [
          [east, z],
          [west, z],
          [-89.727, z],
          [-92.051, z],
        ]
      : [
          [west, z],
          [east, z],
          [-91.837, z],
        ];
  const moves = points.map((point, t) => [
    t === points.length - 1 ? "anchor" : "n" + t,
    point,
    dest[t],
  ]);
  const walk = [
    [-93.6, z],
    [-90.016, z],
    ...lanes.map(([a, b]) => [east, (a + b) * 0.5]),
  ];
  if (i === 3) walk.push([west, -6.256]);
  return room(n, suffix, fixtures, moves, walk);
}
const sections = [
  section(
    0,
    215,
    "4jt",
    9.153,
    [
      [6.976, 8.615],
      [9.677, 11.353],
    ],
    [
      [-89.29138, 8.92241],
      [-94.07551, 9.14237],
      [-89.62132, 9.14237],
      [-91.80113, 9.16272],
    ],
  ),
  section(
    1,
    225,
    "4k3",
    3.685,
    [
      [2.245, 3.223],
      [4.152, 5.193],
      [5.355, 6.445],
    ],
    [
      [-94.1723, 4.32965],
      [-89.38817, 4.32965],
      [-91.76483, 4.34504],
    ],
  ),
  section(
    2,
    220,
    "4jy",
    -1.02,
    [
      [-2.477, -1.471],
      [-0.57, 0.512],
      [0.68, 1.723],
    ],
    [
      [-94.17945, -0.41984],
      [-89.34033, -0.36485],
      [-91.73734, -0.35935],
    ],
  ),
  section(
    3,
    226,
    "4k4",
    -5.011,
    [
      [-7.034, -5.474],
      [-4.557, -2.974],
    ],
    [
      [-94.17945, -5.03185],
      [-89.17536, -5.03185],
      [-91.66255, -5.01535],
    ],
  ),
];
const hall = room(
  "4jx",
  "4jx",
  [
    ...[-82.318, -77.476].flatMap((x) =>
      [-7.129, -2.162].map((z) => [
        "pier",
        x - 0.238,
        z - 0.237,
        x + 0.238,
        z + 0.237,
      ]),
    ),
    ["hallScreen", -82.29, -11.029, -77.508, -10.841],
    ["flags", -83.674, -10.97, -82.517, -10.464],
    ["speaker", -82.467, -8.355, -81.794, -7.696],
    ["display", -83.337, -7.658, -82.616, -7.249],
    ["display", -77.164, -7.611, -76.433, -7.261],
    ["display", -76.537, -10.784, -75.139, -10.257],
    ["blue", -86.491, -7.151, -83.648, -1.182, 5],
    ["blue", -81.928, -6.795, -77.867, -1.182, 7],
    ["blue", -76.214, -7.151, -73.317, -1.182, 5],
    ["blue", -86.398, 0.402, -83.636, 1.847, 5],
    ["blue", -80.771, 0.542, -79.012, 1.818, 3],
    ["blue", -76.106, 0.478, -73.372, 1.871, 5],
  ],
  [
    ["n0", [-80.06681, -4.57433], [-83.065, -4.437]],
    ["n1", [-79.49492, -4.50285], [-76.798, -4.437]],
    ["n2", [-84.42752, -0.42809], [-84.227, -0.354]],
    ["anchor", [-79.86995, -4.47975], [-79.868, -0.361]],
  ],
  [
    ...[-82.968, -76.883].flatMap((x) =>
      [-6.58, -4.892, -3.296, -1.549, -0.361, 1.215].map((z) => [x, z]),
    ),
    ...[
      -86.024, -84.236, -82.713, -81.339, -79.925, -78.469, -77.112, -75.685,
      -74.175, -73.551,
    ].map((x) => [x, -9.288]),
    ...[-81.283, -79.891, -78.516].map((x) => [x, -7.986]),
    ...[-85.764, -83.588, -81.413, -78.489, -76.185, -74.377].map((x) => [
      x,
      -0.361,
    ]),
    [-81.317, 1.119],
    [-78.395, 1.119],
  ],
);
// 28–30. Four blue computer islands flank the viewing aisle. Keep the
// stand by the unverified side door and the square pier out of the walk.
const it = room(
  "4k2",
  "4k2",
  [
    ["pier", -68.658, -2.635, -68.104, -2.063],
    ["school", -69.836, -5.611, -67.618, -2.997, 1],
    ["school", -66.37, -5.617, -63.811, -3.006, -1],
    ["school", -69.959, -1.749, -67.676, 0.871, 1],
    ["school", -66.322, -1.773, -63.835, 0.814, -1],
    ["schoolBoard", -68.674, 1.819, -66.635, 2.073],
    ["stand", -65.203, -6.938, -63.742, -6.209],
  ],
  [
    ["n0", [-66.97369, -3.19188], [-67.037, -6.193]],
    ["n1", [-66.97369, -1.81713], [-67.036, 0.025]],
    ["anchor", [-66.96489, -2.46767], [-67.016, -2.469]],
  ],
  [
    [-70.351, -5.071],
    [-70.28, -6.354],
    [-68.547, -6.332],
    [-67.034, -4.373],
    [-67.028, 1.375],
    [-65.769, -2.371],
    [-64.125, -2.37],
    [-70.298, -2.293],
    [-70.398, -3.733],
    [-70.374, -0.779],
    [-70.347, 1.401],
    [-68.564, 1.403],
    [-65.561, 1.379],
    [-63.713, 1.385],
  ],
);
// The blue benches in 31 can also be seen through both sides of 202.
// Leave the grey door between them and both recessed corridors clear.
const couches = registeredRoom(
  "altair-benches",
  upperId(234),
  "v-86:floor-4:4kc:",
  [0, 0],
  0,
  [
    ["sofa", -79.006, -15.268, -77.498, -14.782],
    ["sofa", -81.867, -15.277, -80.213, -14.823],
    ["sofa", -85.047, -15.311, -83.97, -14.852],
  ],
  [],
  [],
);
export const corridorSeats = couches.fixtures;
const small = room(
  "4k0",
  "4k0",
  [
    ["butter", -91.387, -21.41, -90.497, -17.678, 1],
    ["butter", -89.639, -21.203, -88.678, -17.655, 1],
    ["butter", -88.262, -21.298, -87.397, -18.484, -1],
    ["ictScreen", -87.292, -20.215, -87.081, -18.047, -1],
  ],
  [
    ["n0", [-89.28918, -19.70868], [-90.064, -20.171]],
    ["n1", [-89.23419, -19.15878], [-90.04, -18.462]],
    ["anchor", [-89.23749, -19.40899], [-90.067, -19.398]],
  ],
  [
    [-88.225, -17.4],
    [-89.169, -17.209],
    [-90.032, -17.236],
    [-90.044, -21.443],
  ],
);
const double = room(
  "4ka",
  "4ka",
  [
    ["ictScreen", -77.765, -21.056, -77.583, -18.197, -1],
    ["board", -78.002, -20.525, -77.772, -19.154],
    ["board", -86.76, -20.126, -86.543, -18.727],
    ...[-85.237, -83.601, -81.527, -79.801].flatMap((x, i) =>
      [
        [-21.45, -19.919],
        [-18.721, -17.032],
      ].map(([a, b]) => ["butter", x - 0.544, a, x + 0.544, b, i < 2 ? -1 : 1]),
    ),
    ["pier", -82.781, -17.338, -82.297, -16.848],
  ],
  [
    ["n0", [-84.262, -19.38974], [-84.697, -19.35]],
    ["n1", [-80.08276, -19.33475], [-79.57, -19.35]],
    ["anchor", [-82.16743, -19.35235], [-82.137, -19.35]],
  ],
  [
    [-78.57, -17.568],
    [-78.509, -19.389],
    [-78.51, -20.91],
    [-80.919, -19.32],
    [-83.36, -19.329],
    [-86.113, -19.326],
  ],
);
const lyceum = room(
  "4ju",
  "4ju",
  [
    ["ictScreen", -68.548, -21.071, -68.205, -19.398, -1],
    ["copier", -68.841, -19.301, -68.252, -18.747],
    ["board", -68.472, -18.667, -68.234, -17.173],
    ...[-75.007, -73.263, -71.354, -69.701].flatMap((x) =>
      [
        [-21.407, -19.865],
        [-18.613, -16.959],
      ].map(([a, b]) => ["ivoryPC", x - 0.518, a, x + 0.518, b, 1]),
    ),
    ["pier", -72.582, -17.197, -72.145, -16.752],
  ],
  [
    ["n0", [-74.77842, -19.28306], [-74.65, -19.244]],
    ["n1", [-70.70916, -19.28306], [-70.701, -19.244]],
    ["anchor", [-72.67561, -19.27591], [-72.681, -19.237]],
  ],
  [
    [-76.242, -17.623],
    [-76.258, -19.294],
    [-76.333, -20.791],
    [-73.639, -19.229],
    [-71.131, -19.24],
    [-69.245, -19.241],
  ],
);
const corner = room(
  "4jr",
  "4jr",
  [
    ["schoolBoard", -67.682, -21.381, -66.263, -21.148],
    ["pier", -67.848, -17.389, -67.403, -16.943],
    ...[-19.88, -18.294, -16.356, -14.625].flatMap((z, i) =>
      [
        [-67.721, -66.122],
        [-65.107, -63.486],
      ].map(([a, b], j) => [
        "ivoryPC",
        i === 1 && !j ? a + 0.139 : a,
        z - 0.472,
        b,
        z + 0.472,
        0,
      ]),
    ),
    ["stand", -68.883, -13.471, -67.559, -12.742],
  ],
  [
    ["n0", [-65.42902, -19.14393], [-65.632, -19.311]],
    ["n1", [-65.48401, -14.68974], [-65.565, -14.876]],
    ["n2", [-65.86894, -14.3598], [-65.566, -13.68]],
    ["n3", [-67.02373, -14.30481], [-67.756, -13.858]],
    ["anchor", [-65.67263, -15.1874], [-65.634, -15.458]],
  ],
  [
    [-68.495, -15.289],
    [-67.026, -15.435],
    [-65.642, -17.659],
    [-65.639, -20.845],
    [-66.966, -20.733],
    [-64.185, -20.804],
    [-64.163, -13.441],
  ],
);
// Only the area visible through the return glazing of 212 is furnished.
const office = room(
  "4kd",
  "4kd",
  [
    ["office", -77.114, -14.288, -76.366, -11.655, 1],
    ["sofa", -75.63, -11.984, -74.445, -11.404],
    ["case", -74.946, -13.016, -74.377, -12.151],
  ],
  [
    ["n0", [-75.81443, -13.06534], [-75.676, -13.795]],
    ["n1", [-75.81443, -12.7354], [-75.706, -12.515]],
    ["anchor", [-75.81443, -12.92017], [-75.725, -13.055]],
  ],
  [],
);
export const altairUpper = [
  ...sections,
  hall,
  it,
  small,
  double,
  lyceum,
  corner,
  office,
];
export function fitClasses(g) {
  const inside = registerRoomAisles(g, {
    reason,
    thresholds: [],
    fixtures: aisleBarriers(altairUpper, 0.19),
    rooms: altairUpper.map((r) => r.walk),
    flag: "altairClasses",
  });
  if (!inside) return null;
  // The old fan from door 191 used only tangential arcs along the wall.
  // Keep a straight approach to each of the small offices between sofas.
  const strip = inside.nodes.filter(
    (n) =>
      n.areaId === couches.id &&
      n.position[0] >= -86.92 &&
      n.position[0] <= -74.21 &&
      n.position[1] >= -16.64 &&
      n.position[1] <= -14.73,
  );
  const base = strip.find((n) => n.id === couches.walk.prefix + "n2");
  if (!base) return null;
  const nodes = [...inside.nodes],
    edges = [...inside.edges];
  for (const [i, x] of [
    -85.268, -83.378, -81.828, -79.547, -77.728, -76.232,
  ].entries()) {
    const position = [x, -15.881];
    const n = {
      ...base,
      id: couches.walk.prefix + "clear:" + i,
      position,
      walkingAdjustment: "altair-benches",
    };
    for (const q of strip) {
      const d = Math.hypot(x - q.position[0], position[1] - q.position[1]);
      if (d > 2.65) continue;
      edges.push({
        id: n.id + ":" + q.id.split(":").at(-1),
        from: n.id,
        to: q.id,
        kind: "corridor",
        distanceMeters: d,
        cost: d,
        bidirectional: true,
        eligible: true,
        sourceId: null,
        preserveShape: true,
      });
    }
    nodes.push(n);
    strip.push(n);
  }
  return fitWalkingSurface(
    { ...inside, nodes, edges },
    {
      reason: "altair-benches",
      barriers: new Map([
        [couches.id, aisleBarriers([couches], 0.149).map((a) => a.points)],
      ]),
    },
  );
}
