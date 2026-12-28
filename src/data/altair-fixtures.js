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
  return registeredRoom(
    reason,
    id(n),
    "v-86:floor-3:" + suffix + ":",
    [0, 0],
    0,
    fixtures,
    moves,
    aisles,
  );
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
export const altairGround = [vr, radio, racks, micro, hood, chem, junior];
const benches = altairGround.slice(1);
export function fitAltairLabs(g) {
  const bound = g.rooms[junior.id];
  if (bound?.label !== "108" || bound.nodeId !== junior.walk.prefix + "anchor")
    return null;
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
// the two independent entrance leaves, these four are double doors with
// a single clear opening. Local source endpoints round to 0.1 mm.
const wide = [
  [229, [-72.8053, 6.2261], [-72.7831, 5.4265], 1.442],
  [235, [-87.2456, 2.9284], [-87.2451, 3.7283], 1.464],
  [233, [-72.7442, -10.9395], [-72.741, -10.1396], 1.416],
  [241, [-87.1347, -10.0404], [-87.1271, -10.8404], 1.416],
];
const windows = [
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
