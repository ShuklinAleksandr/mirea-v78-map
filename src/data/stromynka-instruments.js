// The canopy over the two door reveals ends on the classroom side.
// Fit the RELATIVE features to each plan, keeping the outer walls. See
// stromynka_instruments_fit.py. No identifiable subdivision for 111/2.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
const prefix = "s-20:floor-0:",
  floor = "s-20-floor1",
  hall = floor + "-area-85";
const a = [-48.748, -24.827],
  b = [-48.709, -29.874],
  c = [-48.694, -35.12];
const reason = "stromynka-instruments",
  signals = "s-20--floor-0--14r",
  prototype = "s-20--floor-0--14p";
export const instrumentDoors = [
  registeredThreshold({
    id: floor + "-door-66",
    edge: "s-20:edge:994",
    a,
    b,
    u: 0.613,
    width: 0.17,
    original: [
      [-48.7296, -27.2071],
      [-48.7273, -27.5071],
    ],
    ends: [
      [prefix + "11e:door:z2", hall, [-48.97844, -27.35899]],
      [prefix + "14r:door:z2", signals, [-48.47846, -27.35513]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-94",
    edge: "s-20:edge:992",
    a: b,
    b: c,
    u: 0.501,
    width: 0.162,
    original: [
      [-48.7019, -32.3517],
      [-48.7011, -32.6517],
    ],
    ends: [
      [prefix + "11e:door:zu", hall, [-48.95149, -32.50244]],
      [prefix + "14p:door:zu", prototype, [-48.45149, -32.50101]],
    ],
  }),
];
function bank(items, x, z, u, v, turn, count) {
  items.push(["rack", x, z, u, v, { turn, count }]);
  const side = turn === 1 || turn === -1;
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5) / count;
    const cx = side ? (turn === 1 ? u + 0.183 : x - 0.183) : x + t * (u - x);
    const cz = side ? z + t * (v - z) : turn === 2 ? z - 0.183 : v + 0.183;
    items.push([
      "seat",
      cx - 0.178,
      cz - 0.178,
      cx + 0.178,
      cz + 0.178,
      { turn },
    ]);
  }
}
const first = [
  ["return", 0.023, 0.02, 2.139, 0.768],
  ["return", 3.685, 0.02, 5.015, 0.768],
  ["fire", 1.992, 0.784, 2.19, 1.001],
  ["bin", 2.231, 0.173, 2.482, 0.432],
];
bank(first, 0.151, 0.805, 1.942, 1.494, 0, 2);
bank(first, 0.16, 2.121, 0.944, 4.514, 1, 4);
bank(first, 4.102, 0.882, 4.903, 4.317, -1, 6);
bank(first, 1.003, 5.298, 4.021, 5.927, 2, 4);
const second = [
  ["return", 0.024, 0.02, 1.593, 0.697],
  ["return", 3.305, 0.02, 5.201, 0.697],
  ["bin", 1.768, 0.177, 2.011, 0.434],
  ["drawers", 4.169, 0.758, 5.012, 1.475, { turn: -1 }],
];
bank(second, 0.175, 0.835, 0.948, 4.294, 1, 6);
bank(second, 4.299, 1.508, 5.061, 5.793, -1, 6);
bank(second, 0.181, 5.225, 2.851, 5.866, 2, 4);
const axis = (p, q) => Math.atan2(p[1] - q[1], q[0] - p[0]);
const line = (x, ...zs) => zs.map((z) => [x, z]);
export const instrumentRooms = [
  registeredRoom(
    reason,
    signals,
    prefix + "14r:",
    a,
    axis(a, b),
    first,
    [
      ["n0", [-46.248, -27.41], [2.942, 1.624]],
      ["n1", [-45.248, -27.41], [2.491, 2.471]],
      ["anchor", [-45.681, -27.375], [2.904, 0.985]],
    ],
    [
      ...line(2.965, 0.485, 2.408, 3.407, 4.373),
      ...line(1.758, 2.478, 3.494, 4.283),
      ...line(3.545, 1.114, 2.133, 3.432, 4.31),
      [2.376, 4.017],
      [2.498, 1.206],
      [2.499, 3.052],
      [1.799, 2.139],
      [1.669, 4.649],
      [0.702, 4.801],
      [0.443, 5.592],
      [3.473, 4.613],
      [3.776, 4.654],
      [4.341, 4.824],
      [4.671, 5.612],
    ],
  ),
  registeredRoom(
    reason,
    prototype,
    prefix + "14p:",
    b,
    axis(b, c),
    second,
    [
      ["n0", [-46.209, -32.524], [2.551, 1.662]],
      ["n1", [-45.309, -32.524], [2.581, 2.539]],
      ["anchor", [-45.674, -32.508], [2.571, 0.92]],
    ],
    [
      ...line(2.548, 0.411, 3.607, 4.331),
      ...line(1.768, 1.091, 2.202, 3.45, 4.377),
      ...line(3.538, 1.146, 2.217, 3.363, 4.362, 5.461),
      [3.139, 5.67],
      [3.105, 4.782],
      [3.712, 1.769],
      [1.589, 4.581],
      [0.593, 4.585],
    ],
  ),
];
const reg = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "instruments",
  hash: "cd125830931b1a9823651256e236a95f03aea538b585464973fe4fd9243fc341",
  records: [
    [signals, "112", "67573d2c"],
    [prototype, "114", "d2a60199"],
  ],
  corridors: [[hall, "6c2feb37"]],
  rooms: instrumentRooms,
  doors: instrumentDoors,
  areaFlag: "sLab",
  sillFlag: "sLabSill",
  windows: [
    [
      [-42.592, -24.917],
      [-42.654, -29.91],
    ],
    [
      [-42.654, -29.91],
      [-42.627, -35.124],
    ],
  ],
});
export const withInstrumentFloor = reg.view,
  withInstrumentAccess = reg.access;
const cues = {
  "s-20--floor-0--10v": [
    "2",
    "zr",
    "10t",
    "Дверь у 151, напротив аудитории 1. На этом этаже есть ещё одна комната 2, возле 3.",
    "в коридор у 151, напротив аудитории 1",
  ],
  "s-20--floor-0--13y": [
    "111/2",
    "z0",
    "11e",
    "Вход напротив 112. Внутри голубые стены и доска возле двери.",
    "через коричневую дверь слева от доски",
  ],
  "s-20--floor-0--14r": [
    "112",
    "z2",
    "11e",
    "Вход между 110 и 114. У светлой двери два компьютера и огнетушитель.",
    "через светлую дверь в нише справа от огнетушителя",
  ],
  "s-20--floor-0--14p": [
    "114",
    "zu",
    "11e",
    "Дверь в тёмной раме между 112 и 116. Внутри у столов чёрные вытяжные рукава.",
    "через дверь слева от белой доски",
  ],
  "s-20--floor-1--1xt": [
    "242",
    "1vj",
    "1zy",
    "Между вкусной лестницей и 244. У коричневой двери серые шкафы.",
    "через коричневую дверь у серых шкафов",
  ],
  "s-20--floor-1--1y3": [
    "244",
    "1u2",
    "1zy",
    "Рядом с 242. Внутри длинный стол напротив серой двери.",
    "вдоль длинного стола к серой двери",
  ],
  "s-20--floor-1--213": [
    "266а",
    "1ts",
    "1y0",
    "Бордовая дверь. Внутри между шкафом и доской стоит огнетушитель.",
    "через бордовую дверь между деревянным шкафом и доской",
  ],
  "s-20--floor-2--2vw": [
    "358",
    "2qp",
    "2vy",
    "Тёмно-серая дверь у небольшой белой доски. Напротив входа экран.",
    "через серую дверь у небольшой белой доски",
  ],
  "s-20--floor-3--3bu": [
    "418",
    "39q",
    "3bv",
    "Тёмная дверь. Внутри у входа застеклённый шкаф.",
    "через тёмную дверь рядом с застеклённым шкафом",
  ],
};
export function instrumentCue(g, id, atDoor, start = false) {
  if (
    g.campusId !== "s-20" ||
    !atDoor?.sourceNodeIds ||
    !Object.hasOwn(cues, id)
  )
    return null;
  const [number, door, hall, arrival, exit] = cues[id];
  const [, floorKey, key] = id.split("--");
  const belongs = (k) =>
    atDoor.sourceNodeIds.includes(
      "s-20:" + floorKey + ":" + k + ":door:" + door,
    );
  if (g.rooms?.[id]?.label !== number || !belongs(key) || !belongs(hall))
    return null;
  return start
    ? "Выйдите из " + number + " " + exit + "."
    : number + " · " + arrival;
}
