// Г-201 «Индустрия 4.0». See docs/vr-audit/g201.md. Four rooms share
// one local frame. The source walls and all four openings remain in place.
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
} from "./standard-stairs.js";
import { planOutlineKey } from "./plan-guard.js";
import {
  registeredRoom,
  registerRoomAisles,
  aisleBarriers,
  fixturePolygon,
} from "./room-registration.js";

const flag = "industry201",
  sheet = "v-78-floor1",
  reason = flag;
const origin = [-21.826, -69.5376],
  angle = Math.atan2(2.772, 7.672),
  side = Math.PI / 2;
function room(id, prefix, objects, moves, points) {
  const result = registeredRoom(
    flag,
    "v-78--floor-1--" + id,
    "v-78:floor-1:" + prefix + ":",
    origin,
    angle,
    objects,
    moves,
    points,
  );
  result.walk.connectEntrances = true;
  return result;
}

const meetings = [
  ["meeting", 13.105, 12.214, 15.371, 13.553],
  ["meeting", 16.766, 12.234, 19.254, 13.55],
  ["meeting", 21.048, 12.331, 23.412, 13.542],
  ["pier", 15.555, 13.315, 16.402, 13.619],
  ["power-panel", 23.881, 12.257, 24.042, 13.158, -side],
];
const training = [
  ["cupboard", 8.31, 0.284, 8.837, 1.284, side],
  ["waiting", 13.964, 0.193, 15.952, 0.674],
  ["power-panel", 15.878, 7.609, 16.058, 8.61, -side],
  ["projection", 15.952, 3.271, 16.142, 6.796, -side],
];
for (const [x, u, a] of [
  [8.835, 10.367, -side],
  [11.197, 12.677, side],
  [13.351, 14.772, -side],
])
  for (const z of [0.927, 3.411, 5.972])
    training.push(["controller", x, z, u, z + 1.611, a]);

const sensing = [
  ["power-panel", 23.921, 8.384, 24.078, 9.289, -side],
  ["projection", 24.012, 3.496, 24.141, 7.741, -side],
  ["cupboard", 16.459, 0.297, 16.946, 1.092, side],
  ["dual-robot", 16.448, 1.775, 18.742, 3.135],
  ["fence", 16.452, 3.532, 18.31, 5.912, side],
  ["fence", 16.428, 6.449, 18.266, 8.774, side],
  ["paired", 18.46, 6.911, 20.36, 8.745],
  ["paired", 18.495, 3.375, 20.164, 5.212],
  ["paired", 20.794, 0.651, 22.404, 2.184],
  ["sensor-bench", 20.798, 2.235, 22.938, 3.212, Math.PI],
  ["teaching", 21.563, 6.991, 22.69, 8.695, side],
];

// The high frames at the ends of the line and in the extension are
// visible on 213, 214, 215 and 216. Keep the whole line impassable.
const line = [
  ["delta", 0.29, 0.869, 2.638, 2.4],
  ["line", 0.251, 2.458, 2.661, 10.891, side],
  ["delta", 0.25, 10.93, 2.613, 12.473],
  ["delta", 9.27, 12.069, 10.943, 13.553],
  ["waiting", 3.926, 13.083, 7.223, 13.602, Math.PI],
  ["waiting", 8.532, 13.153, 9.208, 13.596, Math.PI],
  ["pier", 7.557, 13.071, 8.481, 13.554],
  ["teaching", 5.544, 0.481, 7.05, 1.614, Math.PI],
  ["projection", 7.808, 3.257, 7.963, 8.335, -side],
  ["power-panel", 7.706, 8.464, 7.897, 9.247, -side],
];
for (const z of [1.357, 2.961, 4.479, 7.248, 8.823, 10.404])
  line.push(["paired", 2.771, z, 4.37, z + 1.484, side]);
export const gallery = room(
  "6eh",
  "6fs",
  meetings,
  [
    ["n0", [3.81, -67.67057], [22.931, 10.631]],
    ["n1", [3.11, -66.27057], [21.945, 11.316]],
    ["n2", [3.61, -65.87057], [22.977, 11.773]],
    ["n3", [-1.29, -64.47057], [17.31, 11.424]],
    ["n4", [-5.39, -63.77057], [13.351, 10.4]],
    ["n5", [-4.19, -63.77057], [14.481, 11.251]],
    ["n6", [-4.89, -63.57057], [13.675, 11.143]],
    ["n7", [-4.89, -63.27057], [13.349, 11.67]],
    ["n8", [-5.79, -61.37057], [12.409, 12.518]],
    ["anchor", [-4.462, -63.55457], [14.357, 11.647]],
  ],
  [
    [12.229, 10.015],
    [12.674, 11.31],
    [12.559, 13.245],
    [14.866, 10.25],
    [15.979, 10.708],
    [15.956, 11.805],
    [16.045, 12.775],
    [18.059, 10.665],
    [19.722, 11.245],
    [20.331, 12.005],
    [20.33, 13.033],
    [21.385, 10.654],
    [23.287, 11.309],
    [22.148, 11.815],
  ],
);
export const production = room(
  "6ef",
  "6fq",
  line,
  [
    ["n0", [-14.826, -70.90957], [6.744, 2.035]],
    ["n1", [-16.626, -67.20957], [4.973, 4.027]],
    ["n2", [-8.226, -63.10957], [10.405, 10.714]],
    ["n3", [-14.926, -62.10957], [5.843, 8.981]],
    ["n4", [-8.726, -62.00957], [9.359, 11.45]],
    ["n5", [-14.726, -61.80957], [5.14, 9.688]],
    ["n6", [-15.026, -61.50957], [4.98, 10.756]],
    ["n7", [-13.226, -61.10957], [6.355, 10.824]],
    ["n8", [-16.826, -57.70957], [0.747, 13.042]],
    ["anchor", [-14.987, -62.18857], [5.061, 8.832]],
  ],
  [
    [10.9, 11.355],
    [10.564, 9.966],
    [9.119, 10.159],
    [7.411, 10.098],
    [7.677, 11.383],
    [8.576, 11.96],
    [6.676, 12.18],
    [5.094, 12.369],
    [3.82, 12.551],
    [2.484, 12.979],
    [7.201, 8.827],
    [6.472, 7.976],
    [6.951, 6.182],
    [6.301, 4.603],
    [6.892, 3.218],
    [5.007, 2.057],
    [4.727, 0.691],
    [3.377, 0.65],
    [1.726, 0.475],
    [0.501, 0.431],
    [5.059, 5.691],
    [5.172, 7.018],
    [4.451, 6.597],
    [3.421, 6.605],
    [6.12, 2.541],
    [6.054, 6.589],
  ],
);
export const controllers = room(
  "6eo",
  "6fz",
  training,
  [
    ["n0", [-6.654, -74.56457], [15.367, 1.249]],
    ["n1", [-8.954, -69.96457], [12.216, 3.009]],
    ["n2", [-8.654, -68.76457], [12.049, 5.538]],
    ["n3", [-10.754, -64.26457], [8.615, 8.414]],
    ["anchor", [-8.917, -69.62157], [13.004, 4.471]],
  ],
  [
    [14.481, 8.259],
    [15.332, 8.73],
    [15.272, 7.48],
    [15.248, 6.075],
    [15.362, 4.058],
    [15.346, 2.87],
    [13.532, 2.962],
    [11.068, 2.966],
    [9.358, 2.979],
    [8.54, 2.023],
    [8.502, 4.564],
    [8.518, 6.458],
    [9.384, 5.542],
    [10.739, 5.547],
    [12.958, 5.497],
    [14.196, 5.555],
    [12.994, 7.486],
    [12.084, 8.413],
    [10.757, 8.419],
    [10.772, 6.959],
    [10.789, 4.219],
    [10.795, 1.898],
    [10.794, 0.564],
    [12.39, 0.548],
    [13.015, 1.697],
    [9.446, 0.501],
    [13.016, 2.992],
    [13.016, 0.498],
  ],
);
export const sensors = room(
  "6dt",
  "6f4",
  sensing,
  [
    ["n0", [0.855, -77.38857], [23.471, 0.716]],
    ["n1", [-1.345, -72.78857], [20.958, 4.217]],
    ["n2", [-0.945, -70.88857], [19.328, 6.015]],
    ["n3", [-3.145, -66.38857], [17.235, 9.323]],
    ["anchor", [-0.985, -71.48157], [20.966, 5.521]],
  ],
  [
    [18.651, 9.354],
    [20.574, 9.271],
    [21.93, 9.251],
    [23.463, 9.12],
    [23.39, 7.672],
    [23.39, 6.064],
    [23.225, 4.491],
    [23.718, 2.759],
    [23.615, 1.507],
    [22.002, 4.382],
    [21.936, 5.643],
    [20.956, 6.866],
    [20.969, 8.194],
    [20.058, 2.344],
    [20.074, 1.007],
    [18.415, 0.805],
    [17.576, 0.854],
    [17.345, 6.17],
    [18.554, 6.103],
    [20.53, 3.743],
    [20.38, 2.617],
    [19.232, 1.577],
    [19.274, 2.553],
  ],
);
const corridor = "v-78-floor1-area-312";
export const industryRooms = [gallery, production, controllers, sensors];
const shapes = ["44917c70", "027070aa", "fafe901f", "d3dac2db", "02ac7226"];
const codes = ["Г-201", "Г-201-1", "Г-201-2", "Г-201-3"];
const portals = [
  [
    331,
    9071,
    [4.7349, -67.1175],
    [4.9984, -66.3621],
    "6fd:door:62i",
    [5.10269, -66.82217],
    "6fs:door:62i",
    [4.63059, -66.65748],
  ],
  [
    22,
    9081,
    [-6.9792, -63.2973],
    [-6.7166, -62.5416],
    "6fq:door:622",
    [-7.08403, -62.83738],
    "6fs:door:622",
    [-6.61172, -63.00148],
  ],
  [
    342,
    9083,
    [-5.7543, -65.3829],
    [-5.0002, -65.6503],
    "6fs:door:62t",
    [-5.29371, -65.28097],
    "6fz:door:62t",
    [-5.46078, -65.75223],
  ],
  [
    27,
    9055,
    [-0.1505, -67.0193],
    [0.6035, -67.2864],
    "6f4:door:627",
    [0.14301, -67.38851],
    "6fs:door:627",
    [0.30999, -66.91722],
  ],
];
const rooms = new Set(industryRooms.map((r) => r.id));
// Match undivided source spans only. Rounding the SVG's split at
// door 27 leaves a 0.0001-unit difference between wall and jamb.
function panelWalls(walls, areas) {
  const [g, a, b, c] = industryRooms.map((r) => areas.get(r.id).points);
  const fitting = new Map();
  const close = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]) < 0.00016;
  for (const [p, q, style] of [
    [c[0], c[1], "windows"],
    [a[0], a[1], "windows"],
    [a[4], a[5], "windows"],
    [g[4], g[5], "windows"],
    [b[4], b[0], "windows"],
    [c[3], portals[3][2], "glass"],
    [portals[3][3], c[4], "glass"],
    [a[1], portals[1][3], "glass"],
    [portals[1][2], a[2], "glass"],
    [a[2], a[3], "glass"],
    [b[3], portals[2][3], "glass"],
    [portals[2][2], b[2], "glass"],
  ]) {
    const hits = walls?.filter(
      (w) =>
        w.source === "source-svg-boundary" && close(w.a, p) && close(w.b, q),
    );
    if (hits?.length !== 1) return walls;
    fitting.set(hits[0], style);
  }
  return walls.map((w) =>
    fitting.has(w) ? { ...w, industryPanel: fitting.get(w) } : w,
  );
}
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withIndustryFloor(floor) {
  if (floor?.id !== sheet || floor[flag] || !knownWingPlan(floor)) return floor;
  if (plans.has(floor)) return plans.get(floor);
  const areas = new Map(floor.polygons?.map((p) => [p.id, p]));
  if (planOutlineKey(areas.get(corridor)) !== shapes[4]) return floor;
  for (const [j, { id }] of industryRooms.entries()) {
    const p = areas.get(id);
    const [number, , a, b] = portals[j];
    const d = floor.doors?.find((d) => d.id === sheet + "-door-" + number);
    if (
      p?.label !== codes[j] ||
      p.kind !== "room" ||
      p.building !== "Г" ||
      planOutlineKey(p) !== shapes[j] ||
      d?.source !== "source-svg-door-opening" ||
      !nearPortal(d.a, a) ||
      !nearPortal(d.b, b)
    )
      return floor;
  }
  const result = {
    ...floor,
    walls: panelWalls(floor.walls, areas),
    [flag]: true,
    polygons: floor.polygons.map((p) =>
      rooms.has(p.id) ? { ...p, [flag]: true } : p,
    ),
    fixedObstacles: [
      ...(floor.fixedObstacles || []),
      ...industryRooms.flatMap((r) => r.fixtures),
    ],
  };
  plans.set(floor, result);
  return result;
}

export function withIndustryAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g[flag] ||
    g.units !== "meters" ||
    !knownWingGeometry(g, 1) ||
    !g.nodes ||
    !g.edges
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const nodes = new Map(g.nodes.map((n) => [n.id, n]));
  for (const [j, { id, walk }] of industryRooms.entries()) {
    const r = g.rooms?.[id];
    const [, num, , , a, x, b, y] = portals[j];
    const edge = g.edges.find((e) => e.id === "v-78:edge:" + num);
    if (
      r?.label !== codes[j] ||
      r.kind !== "room" ||
      r.floorId !== sheet ||
      r.physicalLevel !== 2 ||
      r.building !== "Г" ||
      r.nodeId !== walk.prefix + "anchor" ||
      !edge?.eligible ||
      edge.kind !== "door" ||
      !edge.bidirectional ||
      edge.from !== "v-78:floor-1:" + a ||
      edge.to !== "v-78:floor-1:" + b ||
      (j && (r.entranceEdge !== edge.id || r.entranceVia !== gallery.id))
    )
      return g;
    const [outside, inside] =
      j === 2 ? [gallery.id, id] : [j ? id : corridor, gallery.id];
    for (const [k, p, area] of [
      [edge.from, x, outside],
      [edge.to, y, inside],
    ]) {
      const n = nodes.get(k);
      if (
        n?.floorId !== sheet ||
        n.kind !== "door" ||
        n.areaId !== area ||
        !nearPortal(n.position, p)
      )
        return g;
    }
  }
  // The annex and the step in the gallery are concave. Exclude the
  // neighbouring part of the building when connecting any two nodes.
  const fixtures = aisleBarriers(industryRooms, 0.139);
  for (const [room, x, z, u, v] of [
    [production, 7.838, -0.25, 12.41, 9.546],
    [gallery, 15.991, 8.925, 24.401, 9.868],
  ])
    fixtures.push({
      areaId: room.id,
      points: fixturePolygon(x, z, u, v, room.point, angle),
    });
  const adjusted = registerRoomAisles(g, {
    reason,
    flag,
    rooms: industryRooms.map((r) => r.walk),
    thresholds: [],
    fixtures,
  });
  if (!adjusted) return g;
  const result = {
    ...adjusted,
    rooms: {
      ...adjusted.rooms,
      [gallery.id]: {
        ...adjusted.rooms[gallery.id],
        sharedEntranceHall: true,
        nodeId: entry,
      },
    },
  };
  graphs.set(g, result);
  return result;
}
const entry = "v-78:floor-1:6fs:door:62i";
const destinations = [
  "Г-201 · общая галерея центра «Индустрия 4.0»",
  "Г-201-1 · стеклянная дверь в торце. За ней стенд в высокой раме",
  "Г-201-2 · за стеклом коричневые столы со стендами",
  "Г-201-3 · за стеклом белые столы и ограждения стендов",
];
const bearings = [
  "",
  "В галерее Г-201 пройдите прямо до стеклянной двери в торце",
  "В галерее Г-201 пройдите мимо Г-201-3. Вторая дверь справа ведёт в Г-201-2",
  "В галерее Г-201 первая стеклянная дверь справа ведёт в Г-201-3",
];
export function industryHint(room, floor) {
  if (!room || floor?.id !== sheet || !withIndustryFloor(floor)?.industry201)
    return null;
  const i = industryRooms.findIndex((r) => r.id === (room?.roomId || room?.id));
  if (i < 1 || codes[i] !== room.label) return null;
  return {
    viaRoomId: gallery.id,
    viaLabel: "Г-201",
    label: "Вход через Г-201",
    note:
      bearings[i] +
      ". Сверьтесь с табличкой, двери на схеме показаны приблизительно.",
  };
}
export function industryArrival(graph, id, last, door) {
  if (!graph?.industry201) return null;
  if (id === gallery.id && last?.id === entry)
    return "Г-201 · у серой двери выхода из галереи";
  if (!door) return null;
  return destinations[industryRooms.findIndex((r) => r.id === id)] ?? null;
}
export function industryDirections(graph, segment, steps, toId) {
  if (!graph?.industry201 || segment.floorId !== sheet) return;
  const i = industryRooms.findIndex((r) => r.id === toId);
  if (i < 1) return;
  const j = segment.nodes.findIndex((n) => n.id === entry);
  if (j < 0 || j === segment.nodes.length - 1) return;
  const position = segment.nodes[j].position;
  if (j === 0 && steps[0]?.kind === "walk") {
    steps[0].text = bearings[i];
    return;
  }
  // Only give the door order on a trip through the public entry, never
  // for the opposite direction or a shortcut between adjacent labs.
  if (j < 1 || segment.nodes[j - 1].areaId !== corridor) return;
  steps.push({
    kind: "walk",
    environment: "indoor",
    floorId: sheet,
    position,
    text: bearings[i],
  });
  steps.sort(
    (a, b) =>
      segment.points.indexOf(a.position) - segment.points.indexOf(b.position),
  );
}
