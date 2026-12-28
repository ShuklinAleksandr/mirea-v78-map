// The opposite sides of the second floor have different axes. Frames
// run to the right as seen facing the corridor. The ratio along that
// wall comes from stromynka_materials_fit.py, dimensions from the plan.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
const hashes = {
  2: "ddd12b661a1d3888ba47ce10a97230ba6ca33287a3cb5349698784a6cf4c26f9",
  3: "b17769856b1e2662f4a45f646d5d51c4cc600c1cd81af23dff9c3588b62b4767",
  4: "f14d2a59350f9bdc57c5c08af0cf483eb14a5dbb9f5d5923b9743ca44ed62af1",
};
const point = (x, vs) => vs.map((v) => [x, v]);
const across = (v, xs) => xs.map((x) => [x, v]);
function bench(store, type, x, z, u, v, count, turn = 0, seatSide = true) {
  store.push([type, x, z, u, v, { turn, count }]);
  if (!seatSide) return;
  const along = Math.abs(turn) === 1;
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5) / count;
    const cx = along ? (turn === 1 ? u + 0.169 : x - 0.169) : x + t * (u - x);
    const cz = along ? z + t * (v - z) : turn === 2 ? z - 0.165 : v + 0.165;
    const h = along ? 0.158 : 0.181,
      d = along ? 0.18 : 0.157;
    store.push(["seat", cx - h, cz - d, cx + h, cz + d, { turn }]);
  }
}
function room({
  id,
  label,
  key,
  level,
  hall,
  area,
  gate,
  a,
  b,
  ratio,
  width,
  threshold,
  original,
  ends,
  windows,
  items,
  moves,
  aisles,
}) {
  const floor = "s-20-floor" + level,
    stem = "s-20:floor-" + (level - 1) + ":",
    prefix = stem + id + ":",
    region = "s-20--floor-" + (level - 1) + "--" + id;
  const corridor = floor + "-area-" + area[0],
    node = "door:" + gate;
  const w = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const door = registeredThreshold({
    id: floor + "-door-" + threshold[0],
    edge: "s-20:edge:" + threshold[1],
    a,
    b,
    u: ratio,
    width: width / w,
    original,
    ends: [
      [prefix + node, region, ends[0]],
      [stem + hall + ":" + node, corridor, ends[1]],
    ],
  });
  const angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
  const flag = "materials" + level;
  return {
    ...registeredRoom(
      "stromynka-" + flag,
      region,
      prefix,
      a,
      angle,
      items,
      moves,
      aisles,
    ),
    door,
    level,
    flag,
    label,
    w,
    windows,
    record: [region, label, key],
    hall: [corridor, area[1]],
  };
}

const research = [
  ["grey", 0.123, 0.906, 0.653, 2.127, { turn: 1 }],
  ["drawers", 0.121, 2.159, 0.641, 3.257, { turn: 1 }],
  ["small", 0.643, 6.617, 1.526, 7.53, { turn: 2 }],
  ["drawerStack", 6.086, 4.307, 6.63, 4.865, { turn: -1 }],
  ["fire", 0.487, 0.366, 0.674, 0.563],
];
bench(research, "test", 2.05, 0.142, 5.307, 0.764, 4);
bench(research, "test", 6.041, 1.611, 6.665, 4.219, 4, -1);
bench(research, "samples", 6.039, 4.924, 6.668, 7.546, 4, -1);
for (const [x, u] of [
  [1.836, 2.347],
  [3.166, 3.667],
  [4.451, 4.949],
])
  for (const [z, v] of [
    [1.625, 4.033],
    [5.06, 7.525],
  ])
    bench(research, "students", x, z, u, v, 4, 1);
const production = [
  ["grey", 0.116, 0.168, 0.703, 1.045, { turn: 1 }],
  ["machine", 3.382, 0.249, 4.457, 1.155, { turn: 2 }],
  ["fire", 2.556, 0.481, 2.743, 0.68],
];
bench(production, "desk", 0.151, 1.095, 0.761, 3.258, 3, 1);
bench(production, "microscope", 0.112, 3.309, 0.851, 5.409, 2, 1, false);
bench(production, "desk", 0.132, 5.436, 0.749, 7.558, 3, 1);
bench(production, "desk", 3.891, 1.171, 4.512, 3.485, 3, -1);
bench(production, "microscope", 3.793, 3.495, 4.524, 5.987, 2, -1, false);
bench(production, "desk", 3.893, 6.022, 4.49, 7.549, 2, -1);
bench(production, "oak", 1.866, 1.832, 2.316, 6.411, 7, -1);
bench(production, "oak", 2.318, 1.832, 2.777, 6.411, 7, 1);
const materials = [
  ["tall", 0.144, 0.123, 0.719, 0.867, { turn: 1 }],
  ["vitrine", 0.145, 3.631, 0.72, 4.571, { turn: 1 }],
  ["fire", 1.784, 0.141, 1.969, 0.34],
  ["chair", 3.886, 6.167, 4.342, 6.582, { turn: 2 }],
  ["pier", 5.304, 3.741, 5.797, 4.228],
];
bench(materials, "white", 0.145, 0.925, 0.821, 3.548, 3, 1);
bench(materials, "white", 0.152, 4.618, 0.825, 6.69, 2, 1);
bench(materials, "white", 2.074, 0.146, 4.165, 0.807, 3);
bench(materials, "operator", 4.187, 0.151, 5.703, 0.859, 1, 0, false);
bench(materials, "process", 5.022, 1.059, 5.7, 3.709, 3, -1, false);
bench(materials, "vertical", 5.028, 4.278, 5.714, 6.618, 3, -1);
for (const [start, end] of [
  [1.712, 2.944],
  [3.067, 4.327],
  [4.463, 5.548],
  [5.656, 6.661],
]) {
  bench(materials, "white", 2.219, start, 2.792, end, 2, -1);
  bench(materials, "white", 2.807, start, 3.452, end, 2, 1);
}
const analytical = [];
bench(analytical, "blue", 0.112, 0.139, 0.724, 6.975, 9, 1);
bench(analytical, "staff", 3.233, 0.494, 4.512, 0.995, 2, 2);
bench(analytical, "blue", 3.895, 1.132, 4.505, 6.941, 8, -1);
bench(analytical, "blue", 1.785, 1.492, 2.266, 6.67, 7, -1);
bench(analytical, "blue", 2.284, 1.492, 2.764, 6.67, 7, 1);
const chemistry = [
  ["return", 0.023, 0.022, 1.777, 0.43],
  ["vitrine", 1.823, 0.082, 2.609, 0.513, { turn: 0 }],
  ["fire", 3.539, 0.219, 3.731, 0.412],
  ["oven", 0.153, 0.647, 0.916, 1.62, { turn: 1 }],
  ["drawerStack", 0.155, 1.655, 0.836, 2.395, { turn: 1 }],
  ["drawerStack", 0.155, 2.421, 0.836, 3.049, { turn: 1 }],
  ["cup", 0.147, 3.086, 0.874, 4.611, { turn: 1 }],
  ["sink", 0.129, 4.636, 0.642, 5.371, { turn: 1 }],
  ["printer", 3.098, 4.932, 3.569, 5.471],
];
bench(chemistry, "micros", 1.855, 1.427, 2.407, 4.568, 5, -1);
bench(chemistry, "micros", 2.409, 1.427, 2.955, 4.568, 5, 1);
bench(chemistry, "meter", 0.309, 5.493, 3.542, 6.103, 4, 2);

export const materialsRooms = [
  room({
    id: "1xt",
    label: "242",
    key: "b3367359",
    level: 2,
    hall: "1zy",
    area: [127, "b423e091"],
    gate: "1vj",
    a: [50.699, -48.503],
    b: [50.718, -41.683],
    ratio: 0.206,
    width: 0.892,
    threshold: [72, 1618],
    original: [
      [50.7083, -45.1548],
      [50.7097, -44.6548],
    ],
    ends: [
      [50.45903, -44.90407],
      [50.95902, -44.90546],
    ],
    windows: [
      [42.897, -48.538],
      [42.959, -41.695],
    ],
    items: research,
    moves: [
      ["n0", [46.397, -45.138], [1.263, 4.53]],
      ["n1", [47.399, -45.09], [1.24, 2.553]],
      ["n2", [50.597, -44.938], [1.374, 0.5]],
      ["anchor", [46.816, -45.108], [1.389, 1.181]],
    ],
    aisles: [
      ...point(1.208, [1.743, 3.396, 5.437, 6.278]),
      ...point(0.343, [3.827, 4.692, 5.726, 6.24, 7.166]),
      ...across(4.541, [1.982, 2.894, 3.594, 4.211, 5.002, 5.583]),
      ...across(1.361, [2.065, 2.925, 3.704, 4.211, 5.483]),
      ...[2.917, 4.211, 5.483].flatMap((x) =>
        point(x, [1.835, 2.941, 3.924, 5.393, 6.453, 7.231]),
      ),
      [6.153, 0.647],
      [1.67, 0.31],
    ],
  }),
  room({
    id: "1y3",
    label: "244",
    key: "53a9f306",
    level: 2,
    hall: "1zy",
    area: [127, "b423e091"],
    gate: "1u2",
    a: [50.718, -41.683],
    b: [50.786, -36.993],
    ratio: 0.374,
    width: 0.888,
    threshold: [19, 1636],
    original: [
      [50.7514, -39.3783],
      [50.7587, -38.8784],
    ],
    ends: [
      [50.50507, -39.12473],
      [51.00501, -39.13198],
    ],
    windows: [
      [42.959, -41.695],
      [42.972, -37.028],
    ],
    items: production,
    moves: [
      ["n0", [45.359, -39.395], [1.31, 5.91]],
      ["n1", [48.359, -39.395], [1.319, 1.598]],
      ["anchor", [46.862, -39.347], [1.721, 0.973]],
    ],
    aisles: [
      ...point(1.31, [0.28, 0.97, 2.614, 3.749, 4.786, 6.883, 7.42]),
      ...point(3.333, [1.393, 2.55, 3.75, 4.895, 5.95, 6.867, 7.426]),
      ...across(1.238, [2.128, 2.993]),
      [3.043, 0.46],
      [2.217, 0.343],
      [2.182, 7.01],
      [2.923, 7.26],
    ],
  }),
  room({
    id: "213",
    label: "266а",
    key: "f7dd96fb",
    level: 2,
    hall: "1y0",
    area: [57, "c7b70e55"],
    gate: "1ts",
    a: [49.029, 63.58],
    b: [54.881, 63.661],
    ratio: 0.205,
    width: 0.916,
    threshold: [9, 1593],
    original: [
      [51.945, 63.6204],
      [52.4449, 63.6273],
    ],
    ends: [
      [52.19147, 63.8738],
      [52.19839, 63.37384],
    ],
    windows: [
      [49.076, 70.483],
      [54.899, 70.547],
    ],
    items: materials,
    moves: [
      ["n0", [51.929, 66.68], [1.505, 2.063]],
      ["n1", [51.929, 67.48], [1.57, 3.436]],
      ["anchor", [51.97, 67.065], [1.398, 1.12]],
    ],
    aisles: [
      ...point(1.541, [1.41, 2.782, 4.625, 5.638, 6.433]),
      [1.265, 0.529],
      ...across(1.432, [2.288, 3.448, 4.27]),
      ...point(4.235, [2.27, 3.169, 4.193, 5.317, 5.907]),
      [4.732, 1.378],
      [4.536, 2.885],
      [4.599, 3.712],
      [4.479, 4.213],
    ],
  }),

  room({
    id: "2vw",
    label: "358",
    key: "ce8f6720",
    level: 3,
    hall: "2vy",
    area: [135, "d42312d9"],
    gate: "2qp",
    a: [50.321, 36.416],
    b: [50.342, 41.037],
    ratio: 0.496,
    width: 0.83,
    threshold: [52, 2325],
    original: [
      [50.3314, 38.703],
      [50.3332, 39.103],
    ],
    ends: [
      [50.0823, 38.90416],
      [50.5823, 38.90189],
    ],
    windows: [
      [42.841, 36.436],
      [42.863, 41.037],
    ],
    items: analytical,
    moves: [
      ["n0", [45.141, 38.716], [1.255, 5.417]],
      ["n1", [47.941, 38.716], [1.399, 1.071]],
      ["anchor", [46.594, 38.731], [2.256, 0.748]],
    ],
    aisles: [
      ...point(1.255, [0.424, 2.093, 3.257, 4.422, 6.426, 7.049]),
      ...point(3.331, [1.437, 2.258, 3.352, 4.434, 5.547, 6.557, 7.113]),
      ...across(1.122, [1.937, 2.785]),
      [2.244, 7.116],
      [2.819, 7.175],
      [2.731, 0.479],
    ],
  }),
  room({
    id: "3bu",
    label: "418",
    key: "e234fe66",
    level: 4,
    hall: "3bv",
    area: [23, "7d7d1012"],
    gate: "39q",
    a: [-32.921, -54.52],
    b: [-29.092, -54.52],
    ratio: 0.79,
    width: 0.843,
    threshold: [8, 2696],
    original: [
      [-30.9765, -54.52],
      [-30.6765, -54.52],
    ],
    ends: [
      [-30.82654, -54.27],
      [-30.82654, -54.77],
    ],
    windows: [
      [-32.991, -48.155],
      [-29.16, -48.247],
    ],
    items: chemistry,
    moves: [
      ["n0", [-30.991, -52.62], [1.561, 1.017]],
      ["n1", [-31.191, -50.12], [1.228, 4.219]],
      ["anchor", [-31.046, -51.36], [2.997, 0.833]],
    ],
    aisles: [
      ...point(1.297, [0.904, 1.586, 2.349, 3.317, 4.822]),
      ...across(0.968, [1.937, 2.472, 3.51]),
      ...point(3.505, [1.739, 2.794, 3.903, 4.612]),
      [2.733, 4.874],
      [1.878, 4.867],
      [0.931, 4.829],
    ],
  }),
];
const adapters = [2, 3, 4].map((level) => {
  const rooms = materialsRooms.filter((r) => r.level === level);
  return labLayout({
    campusId: "s-20",
    building: "Основной",
    floor: "s-20-floor" + level,
    reason: "stromynka-" + rooms[0].flag,
    flag: rooms[0].flag,
    hash: hashes[level],
    records: rooms.map((r) => r.record),
    corridors: rooms.map((r) => r.hall),
    rooms,
    doors: rooms.map((r) => r.door),
    windows: rooms.map((r) => r.windows),
    areaFlag: "sLab",
    sillFlag: "sLabSill",
  });
});
export function withMaterialsFloor(f) {
  return adapters[f?.level - 2]?.view(f) ?? f;
}
// The wall of 420 steps 0.54 m into corridor 23 next to the newly
// registered threshold of 418. Approach 418 on its normal. Chords 8053
// and 8069 would cut the corner, and 7892 grazes the wall thickness.
const approached = new WeakMap();
function approach418(g, raw) {
  if (!g?.materials4 || g.approach418) return g;
  if (approached.has(g)) return approached.get(g);
  const door = materialsRooms[4].door;
  const at = door.ends[1][0],
    id = at + ":turn";
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const template = byId.get("s-20:floor-3:3bv:n11"),
    location = byId.get(at);
  if (
    template?.kind !== "waypoint" ||
    template.areaId !== location?.areaId ||
    template.floorId !== "s-20-floor4" ||
    byId.has(id)
  )
    return raw;
  const position = [door.centre[0], -55.672];
  const turn = {
    ...template,
    id,
    position,
    walkingAdjustment: "stromynka-materials4",
  };
  const edges = [];
  let count = 0;
  for (const e of g.edges) {
    if (
      e.kind !== "corridor" ||
      !e.eligible ||
      (e.from !== at && e.to !== at)
    ) {
      edges.push(e);
      continue;
    }
    const other = byId.get(e.from === at ? e.to : e.from);
    if (!e.bidirectional || other?.areaId !== template.areaId) return raw;
    const d = Math.hypot(
      position[0] - other.position[0],
      position[1] - other.position[1],
    );
    edges.push({
      ...e,
      from: e.from === at ? id : e.from,
      to: e.to === at ? id : e.to,
      preserveShape: true,
      distanceMeters: d,
      cost: d + (e.cost - e.distanceMeters),
    });
    count++;
  }
  if (count !== 12) return raw;
  const d = Math.hypot(
    position[0] - location.position[0],
    position[1] - location.position[1],
  );
  edges.push({
    id: id + ":leg",
    from: at,
    to: id,
    kind: "corridor",
    bidirectional: true,
    cost: d,
    distanceMeters: d,
    eligible: true,
    sourceId: null,
    preserveShape: true,
  });
  const result = { ...g, nodes: [...g.nodes, turn], edges, approach418: true };
  approached.set(g, result);
  return result;
}
export function withMaterialsAccess(g) {
  for (const [i, a] of adapters.entries()) {
    const source = g;
    g = a.access(g);
    if (i === 2) g = approach418(g, source);
  }
  return g;
}
