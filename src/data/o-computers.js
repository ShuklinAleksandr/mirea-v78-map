// ITHT 086–093. The local view faces the board, increasing Z towards
// the blinds. The common wall runs the other way in the source plan.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
export const o511 = "v-86--floor-7--6gv",
  o512 = "v-86--floor-7--6gf";
const floor = "v-86-floor5",
  cor = floor + "-area-31",
  reason = "o-computers";
const aisle = "v-86:floor-7:6h7:",
  blue = "v-86:floor-7:6gv:",
  orange = "v-86:floor-7:6gf:";
const joint = [-42.5945, 46.5655],
  east = [-37.2955, 46.6635];
export const computersDoors = [
  registeredThreshold({
    id: floor + "-door-31",
    edge: "v-86:edge:5385",
    a: [-47.3925, 46.4785],
    b: joint,
    u: 1 - 0.873,
    width: 0.16366,
    original: [
      [-43.5716, 46.5478],
      [-42.7718, 46.5623],
    ],
    ends: [
      [blue + "door:6f9", o511, [-43.16717, 46.30507]],
      [aisle + "door:6f9", cor, [-43.17623, 46.80499]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-3",
    edge: "v-86:edge:5365",
    a: joint,
    b: east,
    u: 1 - 0.14756,
    width: 0.15803,
    original: [
      [-41.8112, 46.58],
      [-41.0113, 46.5948],
    ],
    ends: [
      [orange + "door:6eh", o512, [-41.40661, 46.33743]],
      [aisle + "door:6eh", cor, [-41.41586, 46.83734]],
    ],
  }),
];

// Direction of the seat from the display. Each class has a separate
// computer at the end of the island and a stack of spare seats.
function rows(w, m, step) {
  const items = [
    ["window", 0.143, 4.866, w - 0.131, 4.953],
    ["front", m - 0.512, 1.016, m + 0.512, 1.486],
    ["seat", m - 0.165, 0.66, m + 0.165, 0.993, 0],
    ["island", m - 0.512, 1.498, m + 0.512, 4.833],
  ];
  const seats = (x, z, v, count, side) => {
    for (let j = 0; j < count; j++) {
      const t = z + ((v - z) * (j + 0.5)) / count;
      items.push(["seat", x - 0.142, t - 0.157, x + 0.142, t + 0.157, side]);
    }
  };
  for (const side of [-1, 1]) seats(m + side * 0.664, 1.498, 4.833, 6, side);
  const row = (x, z, v, count, side) => {
    const outer = x + side * 0.497;
    items.push([
      "row",
      Math.min(x, outer),
      z,
      Math.max(x, outer),
      v,
      { side, count },
    ]);
    seats(outer + side * 0.153, z, v, count, side);
  };
  if (!step) {
    row(0.106, 0.098, 4.823, 8, 1);
    row(w - 0.107, 0.994, 4.443, 6, -1);
    items.push(
      ["spare", w - 0.489, 4.469, w - 0.128, 4.83, 0],
      ["fire", w - 0.276, 0.32, w - 0.092, 0.684],
    );
  } else {
    row(0.151, 0.995, 4.576, 6, 1);
    row(w - 0.106, 0.113, 3.636, 6, -1);
    // The wall projects into the last bay in 093. Its inner face carries
    // the two offset stations. The outline of the exterior stays unchanged.
    row(w - 0.339, 3.652, 4.823, 2, -1);
    items.push(
      ["pier", w - 0.327, 3.652, w - 0.089, 4.823],
      ["spare", 0.153, 0.599, 0.505, 0.955, 1],
      ["fire", 0.134, 0.183, 0.329, 0.549],
    );
  }
  return items;
}
const a = registeredRoom(
  reason,
  o511,
  blue,
  joint,
  Math.atan2(0.087, -4.798),
  rows(4.799, 2.286, false),
  [
    ["anchor", [-44.9665, 44.0245], [3.629, 0.582]],
    ["n0", [-44.9925, 43.9845], [3.532, 1.261]],
    ["n1", [-44.9925, 44.0845], [3.15, 0.42]],
  ],
  [
    [4.138, 0.551],
    [3.535, 2.05],
    [3.535, 3.15],
    [3.535, 4.375],
    [2.329, 0.361],
    [1.193, 0.464],
    [1.193, 1.376],
    [1.193, 2.493],
    [1.193, 3.52],
    [1.193, 4.419],
  ],
);
const b = registeredRoom(
  reason,
  o512,
  orange,
  east,
  Math.atan2(0.098, -5.299),
  rows(5.3, 2.708, true),
  [
    ["anchor", [-39.9235, 44.0965], [1.244, 0.67]],
    ["n0", [-40.0945, 44.0605], [1.369, 1.534]],
    ["n1", [-41.3945, 45.4605], [1.913, 0.411]],
    ["n2", [-41.4945, 46.2605], [0.949, 0.454]],
  ],
  [
    [1.372, 2.232],
    [1.372, 3.274],
    [1.372, 4.428],
    [2.698, 0.356],
    [3.95, 0.444],
    [3.95, 1.372],
    [3.95, 2.455],
    [3.88, 3.398],
    [3.88, 4.434],
  ],
);
export const computersRooms = [a, b];
export const { view: withComputersFloor, access: withComputersAccess } =
  labLayout({
    floor,
    building: "О",
    hash: "61cff8aadbc0356e4204bd93836eea575a48484011fccf326e6f42dce90c98c8",
    reason,
    flag: "oComputers",
    areaFlag: "oComputers",
    sillFlag: "computerSill",
    records: [
      [o511, "О-511", "d35ef6a6"],
      [o512, "О-512", "7cb05430"],
    ],
    corridors: [[cor, "ef0f1f05"]],
    rooms: computersRooms,
    doors: computersDoors,
    windows: [
      [
        [-42.5535, 41.5605],
        [-47.3295, 41.4845],
      ],
      [
        [-37.2715, 41.5925],
        [-42.5535, 41.5605],
      ],
    ],
  });
export function computersCue(g, id, atDoor, depart = false) {
  if (!g.oComputers || !atDoor || (id !== o511 && id !== o512)) return;
  const first = id === o511,
    door = computersDoors[first ? 0 : 1];
  if (!door.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key))) return;
  if (depart)
    return first
      ? "О-511 · к выходу справа от доски"
      : "О-512 · к выходу слева от доски";
  return first
    ? "О-511 · компьютерный класс с синими сиденьями"
    : "О-512 · компьютерный класс с оранжевыми сиденьями";
}
