// The long room and the computer room share 185 in Pulse. The two
// cameras point to the light side door and the edge of a lowered screen.
// Preserve the original internal connection. There is no verified way
// from the dark door / landing to the main circulation of the campus.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
import { nearPortal } from "./standard-stairs.js";

const floor = "s-20-floor1",
  hash = "cd125830931b1a9823651256e236a95f03aea538b585464973fe4fd9243fc341";
const reason = "stromynka-printers",
  prefix = "s-20:floor-0:12a:",
  hall = floor + "-area-54";
export const printerId = "s-20--floor-0--12a";
const start = [42.174, -44.206],
  finish = [42.49, -19.308],
  angle = Math.atan2(0.316, 24.898);
const x = 3.217,
  width = 1.256;
export const printerDoor = registeredThreshold({
  id: floor + "-door-37",
  edge: "s-20:edge:951",
  a: finish,
  b: [49.187, -19.396],
  u: x / 6.69758,
  width: width / 6.69758,
  original: [
    [45.6066, -19.349],
    [45.8066, -19.3516],
  ],
  ends: [
    ["s-20:floor-0:156:door:y9", hall, [45.70985, -19.10029]],
    [prefix + "door:y9", printerId, [45.70328, -19.60024]],
  ],
});
export const printSteps = {
  x,
  width,
  top: 24.9,
  rise: 0.155,
  tread: 0.294,
  niche: 0.622,
};
export const windows185 = [
  0.927, 3.253, 5.891, 8.494, 11.003, 13.461, 16.144, 18.821, 21.481, 23.663,
];
// Each obstacle is shared by the pick floor, pin connectors, 2D and 3D.
// Aisles at both ends of each island keep a route off the work surfaces.
const items = [
  ["infill", 4.017, 24.314, 6.677, 24.834],
  ["locker", 4.494, 23.697, 6.253, 24.211],
  ["locker", 6.275, 23.602, 6.619, 24.3, 1],
  ["jamb", x - width / 2 - 0.121, 24.273, x - width / 2, 24.874],
  ["jamb", x + width / 2, 24.273, x + width / 2 + 0.121, 24.874],
  ["partition", 6.683, 17.415, 6.835, 21.433],
  ["reveal", 6.842, 17.436, 8.851, 20.402],
  ["partition", 6.683, 22.415, 6.835, 24.832],
  ["fire", 6.36, 20.975, 6.56, 21.179],
  ["leaf", 6.856, 21.451, 7.691, 21.529],
  ["screen", 8.291, 20.51, 8.378, 22.792],
  ["flip", 9.037, 24.144, 9.638, 24.552],
  ["teacher", 10.162, 17.771, 10.914, 19.393],
  ["seat", 9.582, 18.336, 10.051, 18.804, 1],
  ["seat", 10.947, 18.718, 11.315, 19.086, -1],
  ["bench", 1.074, 0.167, 2.973, 0.879],
  ["console", 3.016, 0.139, 4.217, 0.807],
  ["cutter", 4.242, 0.176, 5.772, 1.023],
  ["sofa", 0.372, 1.433, 1.227, 2.789],
  ["spools", 6.51, 0.959, 7.148, 2.84],
  ["display", 6.29, 4.346, 6.886, 8.637, 5],
  ["display", 6.224, 9.588, 6.806, 13.725, 5],
  ["press", 0.938, 3.154, 4.092, 4.81],
  ["black", 4.157, 3.651, 5.318, 4.81],
  ["board", 4.15, 3.062, 5.024, 3.608],
  ["resin", 1.027, 6.891, 5.226, 8.851],
  ["filament", 1.208, 11.034, 5.471, 13.526],
  ["desk", 0.465, 13.68, 1.535, 15.542],
  ["mill", 1.423, 15.627, 5.478, 17.318],
  ["instructor", 1.084, 17.99, 2.402, 19.926],
  ["seat", 0.552, 18.737, 1, 19.204, 1],
  ["seat", 3.041, 17.379, 3.421, 17.761, 0],
  ["seat", 4.053, 17.399, 4.462, 17.806, 0],
];
const aisles = [];
for (const [v, side, seats] of [
  [3.154, -1, [1.774, 2.553, 3.664]],
  [4.81, 1, [1.704, 2.814, 4.876]],
  [6.891, -1, [1.698, 3.797, 4.907]],
  [8.851, 1, [2.141, 3.57, 4.687]],
  [11.034, -1, [1.729, 2.851, 3.958, 4.991]],
  [13.526, 1, [2.085, 3.714, 4.688]],
  [15.627, -1, [2.019, 3.61, 4.94]],
]) {
  const z = v + side * 0.238;
  for (const x of seats)
    items.push([
      "seat",
      x - 0.189,
      z - 0.175,
      x + 0.189,
      z + 0.175,
      side > 0 ? 0 : 2,
    ]);
}
for (const [x0, z0, x1, z1, direction] of [
  [11.729, 17.768, 15.527, 18.479, 1],
  [11.642, 20.241, 15.527, 21.012, -1],
  [11.642, 21.056, 15.527, 21.827, 1],
  [11.729, 23.544, 15.527, 24.255, -1],
]) {
  items.push(["computers", x0, z0, x1, z1, direction]);
  const z = (direction > 0 ? z1 : z0) + direction * 0.235;
  for (let j = 0; j < 6; j++) {
    const u = x0 + ((x1 - x0) * (j + 0.5)) / 6;
    items.push([
      "seat",
      u - 0.176,
      z - 0.166,
      u + 0.176,
      z + 0.166,
      direction > 0 ? 0 : 2,
    ]);
  }
}
for (const z of [19.367, 22.665]) {
  for (const x of [11.546, 12.42, 13.718, 15.65]) aisles.push([x, z]);
}
for (const z of [18.189, 19.852, 21.011, 22.439, 24.229])
  aisles.push([15.793, z]);
aisles.push(
  [9.312, 17.898],
  [9.284, 19.047],
  [9.285, 20.102],
  [10.23, 19.727],
  [11.407, 19.946],
  [9.034, 21.436],
  [10.166, 21.15],
  [11.03, 20.16],
  [11.093, 21.736],
  [9.272, 22.609],
  [10.926, 23.582],
  [10.2, 24.15],
  [9.024, 23.523],
  // Approach and leave the screen on its free side.
  [8.013, 23.423],
  [7.632, 22.543],
  [7.327, 20.951],
  [7.966, 20.943],
  [7.969, 21.843],
  [7.559, 21.944],
  [7.175, 21.927],
  [6.398, 21.921],
  [5.684, 21.851],
  [4.721, 22.262],
  [5.86, 23.029],
  [4.442, 23.159],
  [6.067, 19.621],
  [4.727, 19.646],
  [3.173, 19.213],
  [3.216, 23.402],
  [2.107, 23.472],
  [1.552, 22.338],
  [0.812, 20.545],
  [1.759, 20.702],
  [2.977, 21.097],
  [3.704, 20.966],
  [2.876, 18.348],
  [4.849, 18.357],
  [5.948, 18.222],
);
for (const z of [
  1.61, 3.151, 4.528, 5.958, 7.947, 9.491, 10.6, 12.385, 13.694, 14.968, 16.264,
  17.397,
])
  aisles.push([5.823, z]);
for (const z of [
  3.671, 5.299, 7.299, 8.54, 10.231, 11.74, 13.278, 15.978, 17.215,
])
  aisles.push([0.557, z]);
for (const z of [2.153, 5.882, 9.897, 14.565])
  for (const x of [1.866, 3.092, 4.29, 5.197]) aisles.push([x, z]);
aisles.push(
  [0.693, 0.515],
  [0.714, 1.161],
  [1.567, 1.161],
  [11.507, 18.149],
  [11.52, 18.825],
  [1.511, 1.477],
  [4.953, 2.411],
  [6.203, 0.673],
  [6.561, 3.621],
  [0.756, 19.729],
  [1.257, 17.624],
  [2.737, 17.623],
  [2.741, 18.212],
);
for (const z of windows185)
  items.push(["radiator", 0.073, z - 0.484, 0.248, z + 0.484]);
for (const z of [18.671, 21.099, 23.515])
  items.push(["east-window", 16.045, z - 0.544, 16.239, z + 0.544]);
// Preserve the anchor near the entrance. The six old points and every
// door approach are checked before adding any intermediate waypoints.
export const printRoom = registeredRoom(
  reason,
  printerId,
  prefix,
  start,
  angle,
  items,
  [
    ["n0", [47.564, -42.446], [5.701, 2.101]],
    ["n1", [46.574, -41.566], [4.324, 1.893]],
    ["n2", [45.694, -40.136], [3.351, 2.001]],
    ["n3", [45.804, -23.636], [3.217, 22.806]],
    ["n4", [46.244, -23.196], [4.137, 21.357]],
    ["n5", [55.044, -23.196], [10.356, 22.136]],
    ["anchor", [46.756, -23.544], [4.319, 20.719]],
  ],
  aisles,
);
const old = [
  [42.3198, -32.7187],
  [42.3236, -32.4187],
];
const registration = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "printerLab",
  hash,
  records: [[printerId, "185", "7a2637cb"]],
  corridors: [[hall, "7df4859c"]],
  rooms: [printRoom],
  doors: [printerDoor],
  areaFlag: "printerLab",
  sillFlag: "printerSill",
  windows: [
    [start, old[0]],
    [old[1], finish],
    [
      [58.788, -19.438],
      [58.723, -26.83],
    ],
  ],
});
const plans = new WeakMap();
export function withPrinterFloor(f) {
  if (f?.id !== floor || f.printerLab) return f;
  if (plans.has(f)) return plans.get(f);
  // Neither the graph nor any of the seven positions in the long room
  // has an exit here. The old symbol cut into a window above a radiator.
  const matches = f.doors?.filter((d) => d.id === floor + "-door-43");
  const d = matches?.[0];
  if (
    matches?.length !== 1 ||
    d.source !== "source-svg-door-opening" ||
    !nearPortal(d.a, old[0]) ||
    !nearPortal(d.b, old[1])
  )
    return f;
  const v = registration.view(f);
  if (v === f) return f;
  const out = {
    ...v,
    doors: v.doors.filter((a) => a.id !== d.id),
    walls: [
      ...v.walls,
      {
        a: d.a,
        b: d.b,
        source: "registered-window-sill",
        confidence: "virtual-tour-and-plan",
        printerSill: true,
      },
    ],
  };
  plans.set(f, out);
  return out;
}
// Enter the stair head-on. Keep the 37 doorway connection and its
// facing point. Remove the diagonal shortcuts across the upper nose.
const graphViews = new WeakMap();
export function withPrinterAccess(g) {
  if (g?.campusId !== "s-20" || g.printerLab) return g;
  if (graphViews.has(g)) return graphViews.get(g);
  const view = registration.access(g);
  if (view === g) return g;
  const door = prefix + "door:y9",
    foot = prefix + "n3";
  if (
    !view.edges.some(
      (e) =>
        e.eligible &&
        e.bidirectional &&
        e.from === door &&
        e.to === foot &&
        e.kind === "corridor",
    )
  )
    return g;
  const out = {
    ...view,
    edges: view.edges.map((e) =>
      e.kind === "corridor" &&
      e.eligible &&
      ((e.from === door && e.to !== foot) || (e.to === door && e.from !== foot))
        ? { ...e, eligible: false, blockedBy: reason }
        : e,
    ),
  };
  graphViews.set(g, out);
  return out;
}

export function printerGap(g, id, origin) {
  const r = g.rooms?.[id];
  if (
    id !== printerId ||
    g.campusId !== "s-20" ||
    g.source?.geometrySha256?.[floor] !== hash ||
    r?.label !== "185" ||
    r.floorId !== floor ||
    r.nodeId !== prefix + "anchor"
  )
    return null;
  return origin
    ? "Из зала 185 две ступени ведут вверх к тёмной двери. Дальнейший путь до главного входа не проверен. Уточните выход на месте."
    : "Подход к 185 от главного входа не подтверждён. Внутри у тёмной двери две ступени вниз в зал с 3D-принтерами. Уточните проход у сотрудников.";
}
