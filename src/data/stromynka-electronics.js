// Stromynka, rooms 329, 331 and 333. Local coordinates start at the
// left end of the door wall facing out. +u runs to the right, +v to the
// windows. See the separate camera fits in stromynka_electronics_fit.py.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
const prefix = "s-20:floor-2:",
  reason = "stromynka-electronics",
  floor = "s-20-floor3",
  hall = floor + "-area-107";
const a = [-36.491, -59.448],
  b = [-28.775, -59.45],
  c = [-20.945, -59.417],
  west = [-44.184, -59.465];
const room = (k) => "s-20--floor-2--" + k,
  green = room("2v8"),
  motors = room("2u1"),
  doubleDoor = room("2tb");
export const electronicsDoors = [
  registeredThreshold({
    id: floor + "-door-99",
    edge: "s-20:edge:2312",
    a: west,
    b: a,
    u: 1 - 0.225,
    width: 0.121,
    original: [
      [-40.8952, -59.4577],
      [-40.4952, -59.4568],
    ],
    ends: [
      [prefix + "2v6:door:2s0", hall, [-40.69578, -59.20729]],
      [prefix + "2v8:door:2s0", green, [-40.69467, -59.70729]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-22",
    edge: "s-20:edge:2293",
    a,
    b,
    u: 1 - 0.151,
    width: 0.12,
    original: [
      [-33.0815, -59.4489],
      [-32.6815, -59.449],
    ],
    ends: [
      [prefix + "2u1:door:2pv", motors, [-32.88152, -59.69894]],
      [prefix + "2v6:door:2pv", hall, [-32.88139, -59.19894]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-69",
    edge: "s-20:edge:2274",
    a: b,
    b: c,
    u: 1 - 0.232,
    width: 0.106,
    original: [
      [-24.5581, -59.4322],
      [-24.1581, -59.4305],
    ],
    ends: [
      [prefix + "2tb:door:2r6", doubleDoor, [-24.35704, -59.68138]],
      [prefix + "2v6:door:2r6", hall, [-24.35915, -59.18139]],
    ],
  }),
];
// The pale side door of 333 is visible from the classroom only.
// Keep its wall intact, with a closed panel and no routine passage.
export const closed333 = { centre: 0.386 * 6.285, width: 0.821 };
function row(items, type, x, z, u, v, count, turn = 0) {
  items.push([type, x, z, u, v, { count, turn }]);
  const dx = Math.round(Math.sin((turn * Math.PI) / 2)),
    dz = Math.round(Math.cos((turn * Math.PI) / 2));
  const span = (dx ? v - z : u - x) / count;
  for (let i = 0; i < count; i++) {
    const y = (i + 0.5) * span;
    const cx = dx ? (dx > 0 ? u + 0.173 : x - 0.173) : x + y;
    const cz = dz ? (dz > 0 ? v + 0.17 : z - 0.17) : z + y;
    const w = dx ? 0.16 : 0.192,
      d = dx ? 0.192 : 0.159;
    items.push([
      "seat",
      cx - w,
      cz - d,
      cx + w,
      cz + d,
      { turn, blue: i % 2 === 0 },
    ]);
  }
}
const first = [
  ["oak", 0.116, 0.132, 0.643, 1.205, { turn: 1 }],
  ["side", 6.942, 0.106, 7.577, 1.641, { turn: -1 }],
  ["operator", 2.124, 2.673, 3.051, 3.923, { turn: -1 }],
  ["deskSeat", 1.654, 3.1, 2.086, 3.527, { turn: -1 }],
  ["pier", 3.546, 6.014, 4.073, 6.259],
];
row(first, "scope", 2.378, 0.163, 6.124, 0.821, 5);
row(first, "scope", 3.062, 2.672, 7.548, 3.287, 6, 2);
row(first, "scope", 3.062, 3.299, 7.548, 3.919, 6);
row(first, "scope", 1.173, 5.32, 7.471, 5.991, 8, 2);
const second = [
  ["metal", 0.12, 0.166, 0.668, 1.143, { turn: 1 }],
  ["metal", 6.326, 0.115, 7.577, 0.669],
  ["teacher", 0.129, 1.409, 1.334, 1.993],
  ["deskSeat", 0.951, 0.874, 1.372, 1.298, { turn: 2 }],
  ["seat", 0.249, 2.064, 0.673, 2.482, { blue: true, turn: -1 }],
  ["heat", 4.933, 6.03, 6.562, 6.211],
];
row(second, "scope", 0.131, 2.648, 0.762, 6.104, 5, 1);
row(second, "scope", 6.91, 1.622, 7.53, 6.065, 7, -1);
row(second, "scope", 5.079, 0.115, 6.288, 0.702, 2);
row(second, "motor", 2.928, 1.562, 3.595, 6.143, 7, -1);
row(second, "motor", 3.607, 1.562, 4.276, 6.143, 7, 1);
const third = [
  ["metal", 0.196, 0.128, 0.716, 1.734, { turn: 1 }],
  ["metal", 0.172, 3.059, 0.706, 3.772, { turn: 1 }],
  ["copy", 0.127, 3.793, 0.66, 5.184, { turn: 1 }],
  ["bin", 0.865, 0.178, 1.203, 0.538],
  ["fire", 2.412, 0.296, 2.603, 0.532],
  ["deskSeat", 1.721, 3.352, 2.113, 3.765, { turn: -1 }],
];
row(third, "scope", 2.671, 0.153, 7.584, 0.807, 7);
row(third, "operator", 2.163, 2.883, 7.55, 3.5, 7, 2);
row(third, "scope", 2.163, 3.512, 7.55, 4.12, 7);
row(third, "scope", 0.344, 5.493, 7.528, 6.119, 8, 2);
const along = (v, us) => us.map((u) => [u, v]),
  into = (u, vs) => vs.map((v) => [u, v]);
const turn = (start, end) => Math.atan2(start[1] - end[1], end[0] - start[0]);
export const electronicsRooms = [
  registeredRoom(
    reason,
    green,
    prefix + "2v8:",
    a,
    turn(a, west),
    first,
    [
      ["n0", [-40.658, -62.686], [1.271, 1.711]],
      ["n1", [-39.658, -62.686], [2.774, 1.695]],
      ["n2", [-40.758, -59.586], [1.839, 0.927]],
      ["anchor", [-40.354, -62.617], [1.748, 1.218]],
    ],
    [
      ...along(1.717, [0.452, 2.025, 3.588, 4.619, 5.726, 6.485]),
      ...into(1.122, [0.53, 2.586, 3.581, 4.615]),
      ...along(4.619, [0.4, 1.945, 2.644, 3.637, 4.67, 5.862, 6.996, 7.452]),
      [0.453, 5.839],
      [1.622, 2.599],
      [2.61, 2.216],
      [6.533, 0.36],
      [6.598, 1.126],
      [6.765, 2.026],
    ],
  ),
  registeredRoom(
    reason,
    motors,
    prefix + "2u1:",
    b,
    turn(b, a),
    second,
    [
      ["n0", [-33.302, -62.686], [1.877, 0.584]],
      ["n1", [-32.002, -62.586], [2.259, 1.014]],
      ["anchor", [-32.65, -62.6], [1.796, 0.774]],
    ],
    [
      ...along(0.781, [2.803, 3.905, 4.746]),
      [0.936, 0.452],
      [1.416, 0.635],
      [2.12, 0.315],
      [3.019, 0.282],
      [4.602, 0.299],
      ...into(1.845, [1.403, 2.444, 3.586, 4.855, 5.919]),
      ...into(5.596, [1.518, 2.653, 3.611, 4.866, 5.759]),
      [4.858, 1.277],
      [4.853, 2.243],
      [4.873, 4.979],
      [4.874, 5.788],
      [6.708, 1.124],
      [7.309, 1.13],
      [6.351, 1.424],
    ],
  ),
  registeredRoom(
    reason,
    doubleDoor,
    prefix + "2tb:",
    c,
    turn(c, b),
    third,
    [
      ["n0", [-25.605, -62.621], [1.658, 1.827]],
      ["n1", [-24.205, -62.621], [2.329, 1.718]],
      ["anchor", [-24.874, -62.576], [1.813, 0.931]],
    ],
    [
      ...along(1.812, [1.068, 3.126, 4.028, 5.374, 6.557, 7.408]),
      ...into(1.224, [0.902, 2.447, 3.536, 4.655]),
      [0.442, 2.402],
      [0.921, 2.478],
      [1.882, 2.696],
      [1.873, 4.173],
      ...along(4.795, [1.854, 2.919, 3.927, 5.062, 6.17, 7.277]),
      [1.851, 1.379],
    ],
  ),
];
const reg = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "electronics",
  hash: "b17769856b1e2662f4a45f646d5d51c4cc600c1cd81af23dff9c3588b62b4767",
  records: [
    [green, "329", "8e3a3e47"],
    [motors, "331", "48cc9474"],
    [doubleDoor, "333", "5dc2dcf0"],
    [room("2vs"), "333а", "7d8e20bd"],
  ],
  corridors: [[hall, "5ba5ac51"]],
  rooms: electronicsRooms,
  doors: electronicsDoors,
  areaFlag: "sLab",
  sillFlag: "sLabSill",
  windows: [
    [
      [-36.502, -65.786],
      [-44.258, -65.753],
    ],
    [
      [-28.805, -65.721],
      [-36.502, -65.786],
    ],
    [
      [-20.982, -65.717],
      [-28.805, -65.721],
    ],
  ],
});
export const withElectronicsFloor = reg.view,
  withElectronicsAccess = reg.access;
export function electronicsCue(g, id, atDoor, start = false) {
  if (!g.electronics || !atDoor) return null;
  const i = electronicsRooms.findIndex((a) => a.id === id);
  if (
    i < 0 ||
    !electronicsDoors[i].ends.every(([n]) => atDoor.sourceNodeIds?.includes(n))
  )
    return null;
  return (
    start
      ? [
          "Выйдите из 329 у деревянного шкафа. С другой стороны двери ряд приборов.",
          "Выйдите из 331 у металлического шкафа рядом с преподавательским столом.",
          "Выйдите из 333 через тёмную дверь у огнетушителя. Светлая дверь между шкафами ведёт в сторону 333а.",
        ]
      : [
          "329 · за дверью справа деревянный шкаф, дальше экран и зелёная доска.",
          "331 · за порогом обойдите стол слева. По центру класса синие электродвигатели.",
          "333 · между 331 и 333а. Вход из коридора у ряда приборов с огнетушителем.",
        ]
  )[i];
}
