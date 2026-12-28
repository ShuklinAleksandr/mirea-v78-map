// The same conservative envelopes drive the 2D and 3D views, indoor
// placement and the walkable graph. The original surveyed door IDs survive.
// Dimensions in the annex plan frame, estimated from the linked views.
import {
  aisleBarriers,
  registeredRoom,
  registerRoomAisles,
} from "./room-registration.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { nearPortal } from "./standard-stairs.js";

const reason = "altair-labs";
const id = (n) =>
  typeof n === "string" ? "v-86--floor-3--" + n : "v-86-floor1-area-" + n;
function lab(n, suffix, fixtures, moves = [], aisles = []) {
  const model = registeredRoom(
    reason,
    id(n),
    "v-86:floor-3:" + suffix + ":",
    [0, 0],
    0,
    fixtures,
    moves,
    aisles,
  );
  // In the west labs an aisle must begin at the physical threshold
  // before turning around the demonstration table or first cabinet.
  if (["2xh", "2xk", "2x9", "2x6"].includes(suffix))
    model.walk.connectEntrances = true;
  return model;
}
// 2–7. The little four-walled room is a hole in the lab polygon. Keep
// its real door and all four sides of the existing circulation ring.
const vr = lab(374, "2wz", [
  ...[-82.45, -77.45].flatMap((x) =>
    [-7.44, -2.46].map((z) => [
      "pier",
      x - 0.223,
      z - 0.223,
      x + 0.223,
      z + 0.223,
    ]),
  ),
  ["projection", -81.56, -11.753, -78.38, -11.567],
  ["kiosk", -80.432, -3.575, -79.433, -2.973],
  ["sphere", -86.76, -6.162, -84.558, -4.032],
  ["harness", -86.436, -3.595, -84.671, -1.826],
  ["racer", -83.252, -5.398, -81.606, -4.024, -1],
  ["racer", -78.475, -5.702, -76.751, -4.254, 1],
  ["fence", -75.467, -6.48, -73.001, -3.964],
  ["motion", -75.302, -3.766, -73.108, -1.978],
  ["racer", -75.43, 0.347, -73.643, 1.812, -1],
  ["pedestal", -78.385, 0.946, -76.078, 1.846],
  ["podium", -83.653, 0.955, -82.302, 1.789],
]);
// 46–48. Narrow central bank and a line of instruments along each wall.
// An unobstructed aisle connects the entrance to the window.
const radio = lab(
  407,
  "2xw",
  [
    ["electronics", -91.624, 5.651, -90.793, 10.994, 1],
    ["electronics", -88.36, 5.634, -87.472, 11.021, -1],
    ["components", -89.988, 6.037, -89.184, 10.38],
    ["monitor", -89.638, 4.503, -87.621, 4.689],
  ],
  [
    ["n0", [-89.54434, 6.57929], [-90.391, 5.352]],
    ["n1", [-89.59933, 9.43877], [-90.39, 10.992]],
    ["anchor", [-89.53884, 8.04862], [-90.38, 8.13]],
  ],
  [
    [-90.391, 7.23],
    [-90.39, 9.25],
    [-89.58, 11.034],
    [-88.77, 10.989],
    [-88.77, 9.197],
    [-88.77, 7.366],
    [-88.77, 5.388],
  ],
);
const racks = lab(
  372,
  "2wx",
  [
    ["shelves", -72.56, 7.044, -69.692, 8.694],
    ["shelves", -72.56, 9.62, -69.692, 11.436],
    ["shelves", -66.399, 8.384, -63.332, 10.023],
    ["storage", -65.779, 6.946, -63.649, 7.471],
    ["monitor", -69.277, 6.881, -67.903, 7.023],
  ],
  [
    ["n0", [-70.28134, 9.19406], [-71.22, 9.16]],
    ["n1", [-65.49721, 9.24905], [-65.17, 10.886]],
    ["anchor", [-67.90522, 9.22651], [-67.918, 9.21]],
  ],
  [
    [-69.08, 9.178],
    [-67.513, 10.741],
    [-67.147, 7.897],
    [-65.091, 7.924],
  ],
);
// 64–67. An interior window over the worktop looks from 109б into 109а.
const micro = lab(
  386,
  "2xb",
  [
    ["wash", -67.727, -16.606, -67.096, -14.365, 1],
    ["microscopes", -66.493, -15.41, -64.537, -14.298],
    ["bench", -66.748, -16.83, -63.318, -16.172, 0],
    ["incubators", -63.926, -15.949, -63.207, -13.303],
    ["bench", -66.573, -12.927, -63.224, -12.126, 2],
  ],
  [
    ["n0", [-65.47082, -14.55117], [-66.743, -13.608]],
    ["n1", [-65.47082, -14.44119], [-64.253, -13.639]],
    ["anchor", [-65.45762, -14.45879], [-65.518, -13.665]],
  ],
  [
    [-66.758, -14.544],
    [-66.744, -15.765],
    [-65.356, -15.781],
    [-64.25, -15.784],
    [-64.257, -14.682],
  ],
);
const hood = lab(
  402,
  "2xr",
  [
    ["hood", -70.942, -16.686, -70.074, -14.236, 1],
    ["bath", -68.755, -16.733, -68.023, -14.741, -1],
    ["storage", -69.977, -16.854, -68.842, -16.281],
  ],
  [
    ["n0", [-69.62916, -15.4673], [-69.44, -15.871]],
    ["n1", [-69.4092, -15.4673], [-69.353, -14.691]],
    ["anchor", [-69.49113, -15.4882], [-69.384, -15.32]],
  ],
);
// 8–14. White coats by the door. Long shelving and the central
// instrument tables are separated by two parallel work aisles.
const chem = lab(
  391,
  "2xg",
  [
    ["coats", -72.801, -19.651, -72.291, -17.916, 1],
    ["stills", -72.652, -21.547, -64.331, -20.741],
    ["bench", -71.421, -17.955, -63.942, -17.194, 2],
    ["shelves", -71.165, -19.961, -68.487, -18.799],
    ["shelves", -67.778, -19.961, -65.244, -18.799],
    ["incubators", -63.803, -20.531, -63.234, -18.274],
  ],
  [
    ["n0", [-70.60248, -19.36554], [-71.78, -18.366]],
    ["n1", [-65.48841, -19.31055], [-64.597, -18.367]],
    ["anchor", [-68.01025, -19.36334], [-68.113, -18.368]],
  ],
  [
    [-71.757, -20.324],
    [-70.128, -20.333],
    [-68.109, -20.333],
    [-66.422, -20.322],
    [-64.571, -20.336],
    [-68.118, -19.38],
    [-70.124, -18.377],
    [-66.39, -18.346],
  ],
);
// 68–72. A second glazed laboratory at the rear, a glazed corridor side,
// orange chairs by the windows and a pillar at the end of the worktops.
const junior = lab(
  "2xe",
  "2xe",
  [
    ["coats", -69.426, 3.686, -67.477, 4.265, 2],
    ["monitor", -67.122, 4.142, -64.825, 4.381],
    ["pier", -68.161, 0.53, -67.569, 1.147],
    ["yellow", -68.116, 0.061, -67.606, 0.518],
    ["junior", -70.513, -3.062, -69.683, 1.339, 1],
    ["hood", -70.42, -7.41, -69.618, -5.206, 1],
    ["sideGlass", -67.752, -7.45, -67.703, -3.564],
    ["endGlass", -70.485, -3.433, -68.734, -3.389],
    ["shelves", -68.458, -6.947, -67.802, -4.364],
    ...[-5.883, -3.946, -2.01, -0.074, 1.862].map((z) => [
      "desks",
      -66.502,
      z - 0.627,
      -63.521,
      z + 0.518,
    ]),
    ["storage", -66.583, -7.532, -63.663, -6.955],
  ],
  [
    ["n0", [-66.87471, -3.87156], [-67.114, -5.97]],
    ["n1", [-66.87471, 0.58263], [-67.081, 1.622]],
    ["n2", [-67.53459, 1.2975], [-68.736, 2.447]],
    ["anchor", [-66.84832, -1.55483], [-67.067, -1.521]],
  ],
  [
    [-68.96, 1.479],
    [-68.964, -0.588],
    [-68.961, -2.597],
    [-68.159, -3.06],
    [-69.052, -4.592],
    [-69.053, -6.575],
    [-67.112, -4.153],
    [-67.1, -2.207],
    [-67.068, 0.18],
    [-67.03, 2.968],
    [-65.33, 3.11],
    [-63.684, 3.1],
  ],
);
// The corner workshop has a second row of windows along the printer side.
// Two distinct approaches around the narrow table of printers end at the sill.
const signals = lab(
  "2xh",
  "2xh",
  [
    ["electronics", -96.466, 5.439, -95.598, 11.233, 1],
    ["electronics", -92.859, 6.544, -91.985, 11.337, -1],
    ["monitor", -96.016, 4.562, -94.793, 4.773],
    ["flip", -94.787, 4.624, -93.705, 4.829],
    ["storage", -92.574, 4.705, -91.986, 6.319, -1],
    ["drawers", -96.547, 4.571, -96.149, 5.21, 1],
    ["demonstration", -95.321, 5.886, -93.841, 6.54],
    ["printerBank", -94.798, 8.209, -94.312, 11.045, 1],
    ["printerBank", -93.658, 8.209, -93.164, 11.045, -1],
  ],
  [
    ["n0", [-94.24708, 6.85424], [-94.213, 7.144]],
    ["n1", [-94.24708, 9.21881], [-93.989, 9.697]],
    ["anchor", [-94.24488, 8.01343], [-93.981, 7.8]],
  ],
  [
    [-93.198, 5.511],
    [-93.365, 6.988],
    [-95.198, 7.222],
    [-95.195, 9.125],
    [-95.181, 10.89],
    [-93.983, 10.697],
  ],
);
// Opposite shifts of 226 and 227 are intentional. The fume extractors and
// the central chessboard distinguish the first lab. The next has an open middle.
const processes = lab(
  "2xk",
  "2xk",
  [
    ["extractors", -96.333, -2.433, -91.194, -1.621, 0],
    ["extractors", -96.32, 1.091, -90.832, 1.93, 2],
    ["storage", -91.073, -2.474, -89.574, -1.936, 0],
    ["monitor", -89.754, -0.534, -89.532, 1.015, -1],
    ["drawers", -89.932, 1.318, -89.544, 1.938, -1],
    ["chess", -93.707, -0.621, -91.287, 0.172],
    ["printerBank", -94.982, -0.614, -93.842, 0.178, 0],
    ["demonstration", -96.455, -1.102, -95.83, 0.784, 1],
  ],
  [
    ["n0", [-91.69335, -0.31096], [-91.736, -1.131]],
    ["n1", [-94.27788, -0.25597], [-94.274, -1.151]],
    ["n2", [-95.43267, 0.78884], [-95.379, 0.653]],
    ["anchor", [-93.0285, -0.25212], [-92.997, -1.113]],
  ],
  [
    [-90.518, -1.133],
    [-90.513, -0.129],
    [-90.547, 0.621],
    [-91.944, 0.623],
    [-93.776, 0.63],
    [-95.406, -1.167],
    [-95.387, -0.302],
  ],
);
const chips = lab(
  "2x9",
  "2x9",
  [
    ["electronics", -94.493, -7.327, -89.668, -6.482, 0],
    ["electronics", -96.287, -3.641, -90.652, -2.813, 2],
    ["monitor", -89.698, -6.263, -89.472, -4.702, -1],
    ["drawers", -90.062, -3.375, -89.473, -2.894, 2],
    ["storage", -96.379, -7.337, -94.739, -6.797, 0],
    ["flip", -96.146, -6.501, -95.896, -5.509, 1],
    ["demonstration", -91.553, -5.926, -90.749, -4.329, 1],
  ],
  [
    ["n0", [-91.80223, -5.08189], [-92.168, -5.067]],
    ["n1", [-94.22179, -5.0269], [-94.288, -5.043]],
    ["anchor", [-92.67437, -5.09069], [-93.193, -5.064]],
  ],
  [
    [-90.166, -4.013],
    [-91.158, -3.982],
    [-92.149, -4.067],
    [-95.695, -4.957],
    [-92.135, -6.183],
    [-90.167, -5.893],
  ],
);
// Four views of the programming lab. A central post, four back-to-back
// stations in the middle and the perimeter banks are separate obstacles.
// The single closed door on the far side is not a public shortcut.
const consoleAt = (x, z, a) => [
  "console",
  x - 0.754,
  z - 0.765,
  x + 0.754,
  z + 0.765,
  a,
];
const coding = lab(
  381,
  "2x6",
  [
    ["pier", -87.299, -17.262, -86.843, -16.785],
    ...[-90.807, -83.295].flatMap((x, k) =>
      [-18.726, -16.917, -14.971].map((z) => consoleAt(x, z, k ? -1 : 1)),
    ),
    ...[-90.708, -88.936, -87.062, -85.129, -83.317].map((x, i) =>
      consoleAt(x, -20.636, i === 0 ? 0.5 : i === 4 ? -0.5 : 0),
    ),
    ...[-87.99, -86.174].flatMap((x, i) =>
      [-18.332, -15.636].map((z) => consoleAt(x, z, i ? 1 : -1)),
    ),
    ["control", -86.527, -13.503, -84.795, -12.664, 2],
    ["monitor", -84.689, -12.558, -83.411, -12.356, 2],
    ["demonstration", -83.252, -12.87, -82.512, -12.309, 2],
    ["pier", -87.332, -12.534, -86.832, -12.118],
    ["pier", -87.324, -21.76, -86.831, -21.462],
    ["pier", -91.714, -17.269, -91.568, -16.824],
    ["pier", -82.518, -17.233, -82.283, -16.809],
  ],
  [
    ["n0", [-89.32713, -19.36224], [-89.406, -19.62]],
    ["n1", [-83.16825, -12.92841], [-84.629, -13.889]],
    ["anchor", [-87.02085, -16.94983], [-87.166, -14.271]],
  ],
  [
    [-89.269, -13.205],
    [-89.327, -14.785],
    [-89.315, -16.952],
    [-89.315, -18.407],
    [-87.986, -19.555],
    [-86.084, -19.562],
    [-84.736, -19.557],
    [-84.688, -18.134],
    [-84.707, -17.046],
    [-84.679, -16.223],
    [-87.965, -17.041],
    [-86.149, -17.054],
    [-85.295, -14.261],
    [-88.212, -14.182],
    [-90.818, -13.693],
    [-83.426, -13.613],
  ],
);
export const altairGround = [
  vr,
  radio,
  racks,
  micro,
  hood,
  chem,
  junior,
  signals,
  processes,
  chips,
  coding,
];
const benches = altairGround.slice(1);
export function fitAltairLabs(g) {
  for (const [lab, label] of [
    [junior, "108"],
    [signals, "103"],
    [processes, "104"],
    [chips, "105"],
    [coding, "Лаборатория программирования"],
  ]) {
    const bound = g.rooms[lab.id];
    if (bound?.label !== label || bound.nodeId !== lab.walk.prefix + "anchor")
      return null;
  }
  const labGraph = registerRoomAisles(g, {
    reason,
    thresholds: [],
    fixtures: aisleBarriers(benches, 0.199),
    rooms: benches.map((r) => r.walk),
    flag: "altairLabs",
  });
  if (!labGraph) return null;
  return fitWalkingSurface(labGraph, {
    reason,
    barriers: new Map([
      [vr.id, aisleBarriers([vr], 0.217).map((r) => r.points)],
    ]),
  });
}

// Preserve each threshold's axis and both of its graph approaches. Unlike
// the two independent entrance leaves these have one clear width. The
// passage before 103 has an open jamb. Door 237 has two visible leaves.
const wide = [
  [230, [-91.7796, 2.8859], [-91.7791, 3.6858], 1.103],
  [237, [-89.5624, -12.0799], [-88.7626, -12.0687], 1.492],
  [229, [-72.8053, 6.2261], [-72.7831, 5.4265], 1.442],
  [235, [-87.2456, 2.9284], [-87.2451, 3.7283], 1.464],
  [233, [-72.7442, -10.9395], [-72.741, -10.1396], 1.416],
  [241, [-87.1347, -10.0404], [-87.1271, -10.8404], 1.416],
];
const windows = [
  [
    [-96.7766, 4.3417],
    [-96.6353, 11.7093],
  ],
  [
    [-96.6353, 11.7093],
    [-91.7989, 11.7154],
  ],
  [
    [-96.6963, -2.6205],
    [-96.7524, 2.1344],
  ],
  [
    [-96.6183, -7.4943],
    [-96.6963, -2.6205],
  ],
  [
    [-91.7989, 11.7154],
    [-87.3425, 11.8143],
  ],
  [
    [-72.8345, 11.7181],
    [-62.9759, 11.7786],
  ],
  [
    [-62.9759, 11.7786],
    [-62.9391, 6.7608],
  ],
  [
    [-62.9314, 1.9667],
    [-63.0634, -7.6417],
  ],
  [
    [-63.0122, -11.9556],
    [-63.0634, -16.9707],
  ],
  [
    [-63.0634, -16.9707],
    [-63.0326, -21.6927],
  ],
];
const glazing = [
  [
    [-72.6899, 2.0663],
    [-72.741, -10.1396],
  ],
  [
    [-87.1346, -10.0404],
    [-87.2463, 1.9711],
  ],
  [
    [-70.779, 4.5337],
    [-70.7573, 2.9141],
  ],
  [
    [-70.7465, 2.1142],
    [-70.6146, -7.7209],
  ],
  [
    [-64.5228, -11.9617],
    [-67.8717, -11.9595],
  ],
  [[-67.8623, -16.9674], [-67.8904, -13.9738], "interior"],
  [[-78.3742, 12.3285], [-79.7766, 12.3262], "leaf"],
  [[-80.5765, 12.3249], [-81.441, 12.3235], "side"],
];
export function registerAltairGlass(f, patch) {
  const { walls, doors } = patch;
  for (const [a, b, type = "frosted"] of [
    ...glazing,
    ...windows.map((p) => [...p, "window"]),
  ]) {
    const i = walls.findIndex((w) => nearPortal(w.a, a) && nearPortal(w.b, b));
    if (i < 0) return null;
    walls[i] = { ...walls[i], altairGlass: type };
  }
  for (const [k, a, b, width] of wide) {
    const i = doors.findIndex((d) => d.id === f.id + "-door-" + k);
    const d = doors[i];
    if (
      !nearPortal(d?.a, a) ||
      !nearPortal(d?.b, b) ||
      d.source !== "source-svg-door-opening"
    )
      return null;
    const frac = (0.5 * width) / Math.hypot(a[0] - b[0], a[1] - b[1]);
    const point = (u) => a.map((x, j) => x + (b[j] - x) * u);
    const open = {
      ...d,
      a: point(0.5 - frac),
      b: point(0.5 + frac),
      sourceEndpoints: [a, b],
      source: "registered-plan-opening",
      confidence: "approximate-plan-registration",
    };
    for (const end of ["a", "b"]) {
      const adjacent = walls.flatMap((w, j) =>
        ["a", "b"]
          .filter(
            (s) =>
              Math.hypot(w[s][0] - d[end][0], w[s][1] - d[end][1]) < 0.00016,
          )
          .map((s) => [j, s]),
      );
      if (adjacent.length !== 1) return null;
      const [[j, s]] = adjacent;
      if (walls[j].source !== "source-svg-boundary") return null;
      walls[j] = { ...walls[j], [s]: open[end] };
    }
    doors[i] = open;
  }
  return patch;
}
