// ITHT 159–166 (О-204) and 175–176 (О-203). The chambers share one
// opening, observed independently from opposite sides. Use a single pair
// of jambs and one threshold edge. See scripts/vr-audit/o_labs_fit.py.
import { planOutlineKey } from "./plan-guard.js";
import {
  fixturePolygon,
  registerRoomOpenings,
  registeredThreshold,
  registerRoomAisles,
} from "./room-registration.js";

export const o203 = "v-86--floor-4--4fb",
  o204 = "v-86--floor-4--4fg";
const floor = "v-86-floor2",
  corridor = floor + "-area-66",
  reason = "o-labs";
const s = "v-86:floor-4:4fb:",
  l = "v-86:floor-4:4fg:",
  c = "v-86:floor-4:4fo:";
const join = [-50.3435, 50.2075],
  west = [-62.8605, 50.0185],
  east = [-47.8605, 50.2655];
export const oOpenings = [
  registeredThreshold({
    id: floor + "-door-26",
    edge: "v-86:edge:3837",
    a: join,
    b: east,
    u: 0.7541,
    width: 0.3524,
    original: [
      [-49.4272, 50.2289],
      [-48.6274, 50.2476],
    ],
    ends: [
      [s + "door:48s", o203, [-49.0331, 50.48818]],
      [c + "door:48s", corridor, [-49.02142, 49.98831]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-32",
    edge: "v-86:edge:3841",
    a: west,
    b: join,
    u: 0.4508,
    width: 0.068,
    original: [
      [-56.3861, 50.1163],
      [-55.5862, 50.1283],
    ],
    ends: [
      [l + "door:48y", o204, [-55.98994, 50.37227]],
      [c + "door:48y", corridor, [-55.98239, 49.87233]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-50",
    edge: "v-86:edge:3836",
    a: [-50.4455, 55.3635],
    b: join,
    // This side of the source wall runs from windows back to the corridor.
    u: 1 - 0.241,
    width: 0.155,
    original: [
      [-50.4225, 54.2017],
      [-50.4067, 53.4018],
    ],
    ends: [
      [s + "door:49q", o203, [-50.16465, 53.80669]],
      [l + "door:49q", o204, [-50.66456, 53.7968]],
    ],
  }),
];

function room(id, origin, angle, layout, moves, aisles) {
  const point = ([x, z]) => [
    origin[0] + x * Math.cos(angle) + z * Math.sin(angle),
    origin[1] - x * Math.sin(angle) + z * Math.cos(angle),
  ];
  const fixtures = layout.map(([type, x, z, u, v, index]) => ({
    areaId: id,
    type,
    index,
    x,
    z,
    u,
    v,
    source: reason,
    points: fixturePolygon(x, z, u, v, point, angle),
  }));
  const walk = {
    id,
    prefix: id === o203 ? s : l,
    moves: moves.map(([k, a, b]) => [k, a, point(b)]),
    aisles: aisles.map(point),
  };
  return { id, origin, angle, point, fixtures, walk };
}

const scales = room(
  o203,
  join,
  -0.022,
  [
    ["window", 0.683, 4.963, 1.798, 5.119],
    ["table", 0.106, 0.108, 1.026, 0.62],
    ["stools", 0.205, 0.631, 0.994, 0.985],
    ["fire", 1.097, 0.136, 1.252, 0.295],
    ["balances", 0.109, 1.695, 0.648, 5.078, 0],
    ["balances", 1.825, 1.131, 2.38, 4.764, 1],
  ],
  [
    ["n0", [-49.1455, 51.5075], [1.292, 1.269]],
    ["n1", [-49.2455, 54.1075], [1.267, 4.382]],
    ["anchor", [-49.1475, 52.8215], [1.274, 2.755]],
  ],
  [
    [1.25, 2.43],
    [1.242, 3.535],
    [1.265, 4.702],
    [1.777, 0.776],
    [1.04, 1.361],
  ],
);

const stations = [0.1049, 0.2939, 0.4921, 0.6904, 0.8886].map((u) => 12.51 * u);
const pillars = [0.3906, 0.8012].map((u) => 12.51 * u);
const half = (12.51 * 0.0976) / 2;
const lab = room(
  o204,
  west,
  -0.0151,
  [
    ["window", 0.239, 4.941, 12.328, 5.077],
    ...pillars.map((x) => ["column", x - 0.17, 4.561, x + 0.17, 4.93]),
    ["low", 0.103, 0.093, 0.535, 0.675],
    ["hood", 0.554, 0.1, 2.47, 0.886, 0],
    ["cases", 2.532, 0.095, 4.775, 0.572],
    ["teacher", 6.945, 0.109, 8.207, 1.118],
    ["low", 8.228, 0.113, 8.699, 0.66],
    ["hood", 8.736, 0.104, 10.719, 0.887, 1],
    ["table", 10.799, 0.11, 12.012, 0.755],
    ["fire", 12.057, 0.151, 12.222, 0.315],
    ...stations.map((x, i) => ["bank", x - half, 2.02, x + half, 4.298, i]),
    // Free-standing stools line one bank in each aisle and the window ends.
    // Keep the central line, both column approaches and the shared door clear.
    ...[
      [1, -1, 2.715, 3],
      [1, 1, 2.688, 2],
      [3, -1, 2.548, 2],
      [3, 1, 2.731, 3],
    ].map(([i, side, z, n]) => {
      const x = stations[i] + side * (half + 0.181);
      return ["stack", x - 0.166, z, x + 0.166, z + 0.39 * n, n];
    }),
    ...stations.map((x, i) => ["pair", x - 0.458, 4.32, x + 0.458, 4.701, i]),
  ],
  [
    ["n0", [-60.2305, 52.6185], [2.355, 1.437]],
    ["n1", [-53.0305, 52.7185], [9.486, 1.498]],
    ["n2", [-50.7305, 53.7185], [11.906, 1.319]],
    ["n3", [-51.9305, 53.8185], [11.48, 1.494]],
    ["anchor", [-56.6415, 52.6855], [5.655, 1.449]],
  ],
  [
    ...[0.407, 2.338, 4.984, 5.654, 7.284, 10.124, 12.049].map((x) => [
      x,
      1.505,
    ]),
    ...[0.395, 2.339, 5.012, 7.24, 10.11, 12.059].flatMap((x) =>
      [2.315, 3.363, 4.155, ...(x === 5.012 || x === 10.11 ? [] : [4.493])].map(
        (z) => [x, z],
      ),
    ),
    [4.951, 0.814],
    [5.644, 0.733],
    [6.523, 0.567],
    [6.479, 1.417],
    [4.272, 1.129],
    [3.212, 1.098],
    [1.291, 1.384],
    [10.78, 1.392],
    [4.564, 4.28],
    [5.313, 4.477],
    [9.597, 4.487],
    [10.241, 4.283],
  ],
);
export const oLabs = [scales, lab];
const fixtures = oLabs.flatMap((r) => r.fixtures);
// Give fixed aisle lines a margin for the visitor. The visible object
// footprints stay exact, so pins can still start beside a bench.
const clearance = oLabs.flatMap(({ fixtures, angle, point }) =>
  fixtures.map(({ x, z, u, v, areaId }) => ({
    areaId,
    points: fixturePolygon(x, z, u, v, point, angle, 0.181),
  })),
);
const plans = new WeakMap(),
  graphs = new WeakMap();

export function withOLabFloor(f) {
  if (
    f?.id !== floor ||
    f.campusId !== "v-86" ||
    f.units !== "meters" ||
    f.oLabs
  )
    return f;
  if (plans.has(f)) return plans.get(f);
  const areas = new Map(f.polygons?.map((p) => [p.id, p]));
  if (planOutlineKey(areas.get(corridor)) !== "65d16ae1") return f;
  for (const [id, title, key] of [
    [o203, "О-203", "b34c028e"],
    [o204, "О-204", "ff280936"],
  ]) {
    const p = areas.get(id);
    if (
      p?.label !== title ||
      p.kind !== "room" ||
      p.building !== "О" ||
      planOutlineKey(p) !== key
    )
      return f;
  }
  const changes = registerRoomOpenings(f, oOpenings);
  if (!changes) return f;
  const result = {
    ...f,
    ...changes,
    oLabs: true,
    doors: changes.doors.map((d) =>
      oOpenings.some((t) => t.id === d.id)
        ? { ...d, oLab: true, gFrame: true }
        : d,
    ),
    polygons: f.polygons.map((p) =>
      [o203, o204].includes(p.id) ? { ...p, oLab: true } : p,
    ),
    fixedObstacles: [...(f.fixedObstacles || []), ...fixtures],
  };
  plans.set(f, result);
  return result;
}

export function withOLabAccess(g) {
  if (g?.campusId !== "v-86" || g.oLabs || g.units !== "meters") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (
    g.source?.geometrySha256?.[floor] !==
    "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383"
  )
    return g;
  for (const [id, title] of [
    [o203, "О-203"],
    [o204, "О-204"],
  ]) {
    const p = g.rooms?.[id];
    if (
      p?.label !== title ||
      p.kind !== "room" ||
      p.building !== "О" ||
      p.floorId !== floor
    )
      return g;
  }
  const out = registerRoomAisles(g, {
    reason,
    thresholds: oOpenings,
    fixtures: clearance,
    rooms: oLabs.map((r) => r.walk),
    allowSimplification: new Set([corridor]),
    flag: "oLabs",
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}

export function oLabCue(graph, id, atDoor, depart = false) {
  if (!graph.oLabs || !atDoor || (id !== o203 && id !== o204)) return;
  const t = oOpenings.find((t) =>
    t.ends.every(([key]) => atDoor.sourceNodeIds?.includes(key)),
  );
  if (!t) return;
  const small = id === o203;
  const name = small ? "О-203" : "О-204";
  if (t === oOpenings[2]) {
    if (!depart)
      return (
        name +
        (small ? " · комната с весами" : " · зал с пятью лабораторными столами")
      );
    return small
      ? "О-203. Через боковую дверь у начала ряда весов войдите в О-204"
      : "О-204. Войдите в О-203 через боковую дверь у стола с высоким цилиндром";
  }
  if (depart)
    return (
      name +
      ". Выйдите в коридор" +
      (small
        ? " через дверь рядом с огнетушителем"
        : " через дверь у белой доски")
    );
  return (
    name +
    (small
      ? " · вход из коридора, внутри два ряда весов"
      : " · вход из коридора, внутри пять столов с мойками")
  );
}
