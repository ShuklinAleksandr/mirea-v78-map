// Strominka 051–053. The three door positions fitted from pairs agree
// on the same side of the centre line. The department's present address
// is a different question. See docs/vr-audit/stromynka-rooms.md.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
const id = "s-20--floor-2--2wh",
  floor = "s-20-floor3",
  hall = floor + "-area-58";
const reason = "stromynka-399",
  prefix = "s-20:floor-2:",
  origin = [21.642, 63.7];
export const forensicDoor = registeredThreshold({
  id: floor + "-door-24",
  edge: "s-20:edge:2289",
  a: origin,
  b: [27.503, 63.689],
  u: 0.577,
  width: 0.139,
  original: [
    [24.2365, 63.6951],
    [24.6365, 63.6944],
  ],
  ends: [
    [prefix + "2tt:door:2px", hall, [24.43606, 63.44476]],
    [prefix + "2wh:door:2px", id, [24.43699, 63.94475]],
  ],
});
const items = [
  ["files", 0.133, 0.118, 0.635, 1.173, 1],
  ["files", 5.092, 0.116, 5.732, 1.014, -1],
  ["dummy", 4.331, 0.164, 4.873, 0.746],
  ["lectern", 1.397, 0.107, 2.617, 0.648],
  ["teacher", 0.205, 1.281, 1.775, 1.846],
  ["chair", 0.883, 0.794, 1.277, 1.177, 2],
  ["bench", 0.131, 1.873, 0.704, 6.328, 1],
  ["bench", 5.111, 1.048, 5.721, 5.577, -1],
  ["audio", 5.084, 5.602, 5.71, 6.592, -1],
  ["scope", 3.226, 6.115, 4.248, 6.648, 2],
  ["rack", 0.94, 6.169, 1.391, 6.619],
  ["heat", 0.178, 6.55, 2.946, 6.694],
  ["heat", 4.343, 6.549, 5.047, 6.697],
];
// The narrower desk on the right is separate from the double desk.
// The 2D plan shows both. The guards include tucked-in chairs.
for (const z of [1.993, 3.271, 4.635]) {
  items.push(
    ["double", 2.016, z, 3.49, z + 0.598],
    ["single", 3.503, z + 0.019, 4.197, z + 0.571],
  );
  for (const x of [2.4, 3.117, 3.852])
    items.push(["chair", x - 0.188, z + 0.61, x + 0.188, z + 0.904, 0]);
}
for (const z of [2.157, 3.033, 3.931, 4.869])
  items.push(["chair", 0.72, z, 0.998, z + 0.38, 1]);
for (const z of [1.438, 2.328, 3.211, 4.087, 4.953])
  items.push(["chair", 4.821, z, 5.101, z + 0.38, -1]);
const lane = (x, zs) => zs.map((z) => [x, z]);
export const forensicRoom = registeredRoom(
  reason,
  id,
  prefix + "2wh:",
  origin,
  Math.atan2(0.011, 5.861),
  items,
  [
    ["n0", [24.542, 66.689], [4.377, 1.329]],
    ["n1", [24.542, 67.489], [2.217, 1.311]],
    ["anchor", [24.578, 67.102], [3.379, 1.027]],
  ],
  [
    [1.714, 0.967],
    [2.686, 1.629],
    [3.236, 1.662],
    [4.025, 1.651],
    [4.718, 1.079],
    [2.924, 0.375],
    [3.987, 0.418],
    ...lane(4.5, [1.867, 2.942, 3.676, 4.354, 5.242, 5.884, 6.282]),
    ...lane(1.547, [2.094, 2.857, 3.616, 4.301, 5.188, 5.807]),
    [2.017, 1.621],
    [1.874, 6.228],
    [2.711, 6.239],
    [2.243, 5.815],
    [3.081, 5.824],
    [3.99, 5.828],
    [4.857, 5.811],
    [4.725, 6.24],
    [1.063, 5.805],
  ],
);
const layout = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "forensicRoom",
  hash: "b17769856b1e2662f4a45f646d5d51c4cc600c1cd81af23dff9c3588b62b4767",
  records: [[id, "399б", "708f0238"]],
  corridors: [[hall, "c03ef48b"]],
  rooms: [forensicRoom],
  doors: [forensicDoor],
  areaFlag: "sLab",
  sillFlag: "sLabSill",
  windows: [
    [
      [21.672, 70.519],
      [27.498, 70.512],
    ],
  ],
});
export const withForensicFloor = layout.view,
  withForensicAccess = layout.access;
export function forensicCue(g, key, door, origin = false) {
  if (
    !g.forensicRoom ||
    key !== id ||
    !forensicDoor.ends.every(([n]) => door?.sourceNodeIds?.includes(n))
  )
    return null;
  return origin
    ? "Выйдите из 399б через дверь справа от экрана. Напротив — 372."
    : "399б · напротив 372, между 399а и 399в. При входе сразу справа экран.";
}
