// ИТХТ 80–85. The teaching block and the portrait hall share a continuous
// passage. The archived boundary still separates two routing areas, with
// the same edge and closure ID. See scripts/vr-audit/r_gallery_fit.py.
import { planOutlineKey } from "./plan-guard.js";
import {
  registerRoomOpenings,
  registeredThreshold,
  registerRoomAisles,
} from "./room-registration.js";
import { nearPortal, rect } from "./standard-stairs.js";

const floor = "v-86-floor1",
  node = "v-86:floor-3:",
  edge = "v-86:edge:";
export const rRoom = (id) => "v-86--floor-3--" + id;
export const rGallery = floor + "-area-315",
  rPassage = floor + "-area-355";
const marks = [
  [rGallery, "277d8f63"],
  [rPassage, "f2c103ad"],
  [rRoom("2um"), "6a886bec", "Р-105"],
  [rRoom("2v0"), "2d832bd5", "Р-105"],
  [rRoom("2vb"), "184bd337", "Р-116"],
  [rRoom("2w9"), "a7b24833", "Р-117"],
  [rRoom("2wu"), "ba066709", "Р-103"],
];
const door = (n) => floor + "-door-" + n;
export const r105 = registeredThreshold({
  a: [-28.4945, 77.0865],
  b: [-24.4065, 77.2195],
  u: 2.47 / 4.09,
  width: 1.25 / 4.09,
  id: door(198),
  edge: edge + 2752,
  original: [
    [-26.5121, 77.151],
    [-26.2123, 77.1608],
  ],
  ends: [
    [node + "2v0:door:2ky", rRoom("2v0"), [-26.37033, 77.40574]],
    [node + "2wg:door:2ky", rPassage, [-26.35407, 76.90601]],
  ],
});
export const r116 = registeredThreshold({
  a: [-31.3685, 73.0275],
  b: [-28.4255, 73.0125],
  u: 1 - 1.68 / 2.943,
  width: 0.82 / 2.943,
  id: door(216),
  edge: edge + 2757,
  original: [
    [-30.1109, 73.0211],
    [-29.8109, 73.0196],
  ],
  ends: [
    [node + "2vb:door:2lg", rRoom("2vb"), [-29.96214, 72.77033]],
    [node + "2vc:door:2lg", rGallery, [-29.95959, 73.27032]],
  ],
});
export const rSeam = registeredThreshold({
  a: [-28.4945, 77.0865],
  b: [-28.4535, 75.2955],
  u: 0.5,
  width: 1,
  id: door(199),
  edge: edge + 2761,
  original: [
    [-28.4769, 76.3191],
    [-28.4701, 76.0192],
  ],
  ends: [
    [node + "2vc:door:2kz", rGallery, [-28.72343, 76.16343]],
    [node + "2wg:door:2kz", rPassage, [-28.22357, 76.17487]],
  ],
});
const thresholds = [r105, r116, rSeam];
const reason = "r-gallery";

// Inset wall of «Вехи истории». A quadratic fitted to the bottom edge
// in 83, projected into the existing straight-sided plan of room 117.
export const historyArc = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12,
    b = 4 * t * (1 - t);
  // The drawing locates the centre of the return wall. Finish the last
  // panel at its exposed face, half the 0.15 m cutaway thickness away.
  return [
    -29.549 + 1.0955 * t + 0.207 * b - 0.075 * t ** 3,
    73.73 + 1.5655 * t - 0.125 * b,
  ];
});
const fixture = (type, points) => ({
  type,
  points,
  source: reason,
  areaId: rGallery,
});
export const rFixtures = [
  fixture("history", [
    [-29.549, 73.04],
    ...historyArc,
    [-28.4535, 75.2955],
    [-28.444, 73.04],
  ]),
  fixture("mitxt", rect(-38.621, 73.23, -38.06, 73.732)),
  fixture("mitxt", rect(-38.655, 73.913, -38.22, 74.299)),
  fixture("mitxt", rect(-38.677, 74.465, -38.262, 74.901)),
  ...Array.from({ length: 9 }, (_, i) => {
    const x = -37.435 + 0.697 * i,
      z = 76.898 + 0.0095 * (x + 38.59);
    return fixture("flowers", rect(x - 0.324, z - 0.445, x + 0.324, z));
  }),
];
const aisleClearance = fixture(
  "clearance",
  rect(-37.835, 76.205, -31.45, 76.945),
);
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withRGalleryFloor(f) {
  if (f?.id !== floor || f.units !== "meters" || f.rGallery) return f;
  if (plans.has(f)) return plans.get(f);
  for (const [id, key, label] of marks) {
    const area = f.polygons?.find((a) => a.id === id);
    if (
      !area ||
      planOutlineKey(area) !== key ||
      (label && (area.label !== label || area.building !== "Р"))
    )
      return f;
  }
  const result = registerRoomOpenings(f, thresholds);
  if (!result) return f;
  const walls = result.walls.filter(
    (w) =>
      !(
        w.confidence === "approximate-plan-registration" &&
        [rSeam.a, rSeam.b].some((p) => nearPortal(p, w.a) && nearPortal(p, w.b))
      ),
  );
  if (walls.length !== f.walls.length - 2) return f;
  const doors = result.doors.map((d) =>
    d.id === rSeam.id
      ? { ...d, source: "vr-open-passage", openSeam: true }
      : d.id === r105.id || d.id === r116.id
        ? { ...d, gFrame: true, rFrame: true }
        : d,
  );
  const out = {
    ...f,
    walls,
    doors,
    rGallery: true,
    fixedObstacles: [...(f.fixedObstacles || []), ...rFixtures],
    walkClearances: [...(f.walkClearances || []), aisleClearance],
  };
  plans.set(f, out);
  return out;
}

export function withRGalleryAccess(g) {
  if (g?.campusId !== "v-86" || g.rGallery || g.units !== "meters") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (
    g.source?.geometrySha256?.[floor] !==
      "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3" ||
    marks.some(
      ([id, , name]) =>
        name &&
        (g.rooms?.[id]?.label !== name || g.rooms[id].floorId !== floor),
    )
  )
    return g;
  const out = registerRoomAisles(g, {
    reason,
    thresholds,
    flag: "rGallery",
    // Keep the main walk clear of leaves overhanging the row of nine pots.
    // Snapping a manual pin still uses the individual physical footprints.
    fixtures: [...rFixtures, aisleClearance],
    rooms: [
      {
        id: rGallery,
        prefix: node + "2vc:",
        // Pull the shortcut between the stair-side corridor and 116
        // away from the newly registered corner. No inferred openings.
        moves: [
          ["n4", [-30.0005, 73.0535], [-30.106, 73.602]],
          ["n7", [-30.0005, 74.3535], [-30.114, 74.354]],
          ["n15", [-29.4005, 76.1535], [-29.908, 75.793]],
        ],
        aisles: [],
      },
    ],
    allowSimplification: new Set([rGallery, rPassage]),
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}

const arrivals = new Map([
  [rRoom("2v0"), "Р-105 · двойная деревянная дверь напротив Р-117"],
  [rRoom("2w9"), "Р-117 · тёмная дверь напротив Р-105"],
  [rRoom("2vb"), "Р-116 · дверь рядом со стендом «Вехи истории»"],
  [
    rRoom("2wu"),
    "Р-103 · точка по плану рядом с Р-104. На панораме вход не виден. Уточните его на месте.",
  ],
  [rRoom("2us"), "Р-106 · проверьте номер боковой двери перед Р-107"],
  [rRoom("2v4"), "Р-107 · дверь в торце коридора"],
]);
export function rStart(graph, id) {
  if (!graph.rGallery) return;
  if (id === rRoom("2wu"))
    return "Р-103. Уточните выход к Р-104. Начните на повороте коридора";
  if (id === rRoom("2us"))
    return "Р-106. Начните в коридоре у боковой двери со стороны Р-107";
}

export function rArrival(graph, id, atDoor) {
  if (graph.rGallery && atDoor) return arrivals.get(id);
}

export function rDirections(graph, s, steps) {
  if (!graph.rGallery || s.floorId !== floor) return;
  const ns = s.nodes,
    at = (n) => ns.indexOf(n),
    tag = (n, x) => n?.id?.endsWith(":" + x);
  if (!ns.some((n) => n.areaId === rPassage || n.areaId === rGallery)) return;
  const find = (area, t) => ns.find((n) => n.areaId === area && tag(n, t));
  const join = find(rPassage, "2kz"),
    inside = find(rGallery, "2kz");
  const enters = inside && join && at(inside) === at(join) + 1;
  const leaves = inside && join && at(join) === at(inside) + 1;
  const at116 = find(rGallery, "2lg");
  const around = ns.some((n) => n.areaId === rGallery && n.position[0] < -38.8);
  const corner = find(rPassage, "2lf");
  const atBend = ns.find(
    (n) =>
      n.areaId === rPassage &&
      n.position[1] > 75.4 &&
      n.position[0] > -24 &&
      n.kind === "waypoint",
  );
  const order = (step) => ns.findIndex((n) => n.position === step.position);
  for (const step of steps) {
    if (step.kind !== "turn") continue;
    const n = ns[order(step)];
    if (atBend && n === atBend && corner) {
      if (enters) step.text += " к галерее портретов";
      else if (leaves || at(corner) > at(atBend))
        step.text += " в коридор к Р-118";
      else if (find(rPassage, "2ky")) step.text += " к двойной двери";
      else if (find(rPassage, "2lh")) step.text += " к тёмной двери";
    }
    if (at116 && enters && (n === join || n === inside))
      step.text += " к стенду «Вехи истории»";
    if (at116 && leaves && (n === join || n === inside))
      step.text += " в коридор к Р-105";
  }
  if (enters && around) {
    const j = steps.findIndex((step) => order(step) > at(inside));
    steps.splice(j < 0 ? steps.length : j, 0, {
      text: "Идите вдоль подсвеченных портретов. У красной надписи МИТХТ продолжайте прямо",
      position: inside.position,
      kind: "walk",
      floorId: floor,
      environment: "indoor",
      rGallery: true,
    });
  }
  if (leaves && around && corner && at(corner) > at(join)) {
    const j = steps.findIndex((step) => order(step) > at(inside));
    steps.splice(j < 0 ? steps.length : j, 0, {
      text: "Пройдите мимо Р-105 и Р-117",
      position: inside.position,
      kind: "walk",
      floorId: floor,
      environment: "indoor",
      rGallery: true,
    });
  }
}
