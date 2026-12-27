// Compact stair enclosures of Г, В and Б. The longer axis goes from
// the half landing towards the corridor. Left and right cells are rotated
// by 180 degrees relative to one another, including the entry threshold.
// The dimensions are fits inside the overlap, never site measurements.
import {
  knownWingGeometry,
  knownWingPlan,
  matchingMarkers,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { dSideGraphBarriers } from "./d-side-cells.js";
import { planOutlineKey } from "./plan-guard.js";
import { fitWalkingSurface } from "./walk-surface.js";

const floorKey = (level) => "v-78-floor" + level;
function side(
  building,
  name,
  reference,
  [x, z, X, Z],
  plans,
  first,
  source = [],
) {
  const [a, b, c, d] = reference;
  const length = Math.hypot(c, d);
  const u = [c / length, d / length],
    v = [-u[1], u[0]];
  const left = name === "ЛК3";
  const point = (p, q) => [a, b].map((o, i) => o + u[i] * p + v[i] * q);
  const frame = {
    origin: left ? point(x, Z) : point(X, z),
    axisU: left ? v.map((t) => -t) : v,
    axisV: left ? u : u.map((t) => -t),
    size: [Z - z, X - x],
    status: "overlap-of-native-side-cells-approximate",
  };
  const links = source.map(([id, key, bottom, top], i) => ({
    id: "v-78:edge:" + id,
    key: "tr-" + key,
    bottom,
    top,
    level: 4 - plans.length + i,
  }));
  const cells = plans.map(([area, outline, photo], i) => {
    const level = 4 - plans.length + i;
    return {
      level,
      area: floorKey(level) + "-area-" + area,
      outline,
      photo: "photo-" + photo,
      id: "v78-" + building + "-" + level + "-" + name,
      down: links[i - 1],
      up: links[i],
    };
  });
  return { building, name, frame, cells, links, first };
}
export const sideShafts = [
  side(
    "Г",
    "ЛК3",
    [-42.9352, -47.698, 0.947108, -0.320915],
    [0.31, 0.3, 7.91, 3.79],
    [
      [162, "ad0b0eaa", 3158],
      [328, "10c013a7", 3151],
      [203, "f828f553", 3156],
      [210, "f4790e68", 3157],
    ],
    { rear: 0.212, turn: 0.367 },
    [
      [20720, "2IoRp8bfO", [-38.322, -48.28457], [-39.173, -46.90357]],
      [20737, "ofTv36DHd", [-35.928, -47.66357], [-38.736, -47.27257]],
      [20754, "nrMDbFI6P", [-35.767, -47.77857], [-39.127, -46.94957]],
    ],
  ),
  side(
    "Г",
    "ЛК1",
    [8.6334, -65.6123, 0.945492, -0.325647],
    [0.015, 0.05, 7.02, 3.54],
    [
      [351, "8e18b713", 3151],
      [235, "aa20db38", 3156],
      [209, "24f5e646", 3157],
    ],
    null,
    [
      [20738, "M0wKdM1T3", [9.713, -64.46057], [13.805, -65.17357]],
      [20755, "_P6igYNT3", [11.119, -64.60657], [10.407, -64.86257]],
    ],
  ),
  // No graph links for В/Б. Display only the enclosures documented on
  // each plan. In particular do not insert an inferred middle descent.
  side(
    "В",
    "ЛК3",
    [89.9752, -67.7956, 0.93453, 0.355884],
    [0.16, 0.29, 8.1, 3.79],
    [
      [102, "06d2b852", 3213],
      [282, "fbac61e5", 3212],
      [156, "2713ead5", 3209],
      [150, "d73100b2", 3210],
    ],
    { rear: 0.2, turn: 0.36 },
  ),
  side(
    "В",
    "ЛК1",
    [124.9501, -54.1362, 0.933418, 0.358792],
    [0.15, 0.09, 7.87, 3.8],
    [
      [108, "5a5ca539", 3213],
      [292, "36302bcd", 3212],
      [168, "d0c26741", 3209],
      [120, "5d9f1df2", 3210],
    ],
    { rear: 0.26, turn: 0.428 },
  ),
  side(
    "Б",
    "ЛК3",
    [158.7865, -41.8088, 0.941345, 0.337445],
    [0.02, 0.16, 7.76, 3.85],
    [
      [247, "d004fe42", 3218],
      [122, "9ef9e1a3", 3217],
      [87, "df2cc513", 3214],
    ],
  ),
  side(
    "Б",
    "ЛК1",
    [195.6519, -28.2869, 0.940691, 0.339265],
    [0.015, 0.01, 8.31, 3.6],
    [
      [215, "a1383f3b", 3218],
      [132, "9511538f", 3217],
      [112, "9b9b67d9", 3214],
    ],
  ),
];
const index = new Map(
  sideShafts.flatMap((shaft) =>
    shaft.cells.map((cell) => [cell.id, { shaft, cell }]),
  ),
);
export function sideCell(layout, floor) {
  const pair = index.get(layout.id);
  if (!pair || !knownWingPlan(floor)) return;
  const { shaft, cell } = pair;
  if (
    cell.level !== floor.level ||
    layout.fitAreaId !== cell.area ||
    floor.buildingLevels?.[shaft.building] !== cell.level + 1 ||
    layout.physicalFloor !== cell.level + 1 ||
    layout.label !== shaft.name ||
    layout.building !== shaft.building ||
    !layout.sourcePhotoIds?.includes(cell.photo) ||
    planOutlineKey(floor.polygons?.find((p) => p.id === cell.area)) !==
      cell.outline ||
    !matchingMarkers(floor, cell)
  )
    return;
  return pair;
}

// A smaller first floor adjoins a vestibule under the rear landing.
// Keep both ground-level doors free. At higher levels the floor ends
// just before the stair noses and the common front landing stays intact.
export const sidePortal = (up) => [up ? 0.25 : 0.75, 0.855];
export const sideRun = (shaft, level) => ({
  nose: 0.725,
  rear: 0.03,
  turn: 0.25,
  ...(level === 0 && shaft.first),
});
export function sideBarriers(shaft, cell) {
  const { nose, turn } = sideRun(shaft, cell.level);
  const ring =
    cell.level === 0
      ? rect(0.008, turn - 0.008, 0.485, nose + 0.012)
      : rect(-0.06, -0.12, 1.06, nose + 0.012);
  return [ring.map((p) => toPlan(shaft.frame, p))];
}

// A bend through the passage under the return run. Use the existing
// triangulation and door connections, including the vestibule side.
// There is no new entrance or claim about the use of an emergency exit.
const passage = {
  "v78-Г-0-ЛК3": {
    n2: [0.78, 0.62],
    n4: [0.77, 0.44],
    n5: [0.75, 0.287],
    n6: [0.26, 0.287],
    anchor: [0.74, 0.56],
  },
  "v78-В-0-ЛК1": {
    n0: [0.73, 0.79],
    n1: [0.67, 0.342],
    n2: [0.77, 0.57],
    n4: [0.75, 0.386],
    anchor: [0.74, 0.64],
  },
  "v78-В-0-ЛК3": {
    n0: [0.75, 0.44],
    n1: [0.72, 0.29],
    anchor: [0.75, 0.65],
  },
};
const cache = new WeakMap();
export function withSideAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    !graph.nodes ||
    !graph.edges ||
    graph.sideStairs
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const cells = new Set(sideShafts.flatMap((s) => s.cells.map((c) => c.area)));
  const byArea = new Map();
  for (const n of graph.nodes) {
    if (!cells.has(n.areaId)) continue;
    if (!byArea.has(n.areaId)) byArea.set(n.areaId, []);
    byArea.get(n.areaId).push(n);
  }
  const transitions = graph.edges.filter((e) => e.kind === "stairs");
  const barriers = dSideGraphBarriers(graph),
    positions = new Map(),
    guidance = {};
  for (const shaft of sideShafts) {
    const checked = new Map();
    const valid = shaft.cells.every((cell) => {
      const list = byArea.get(cell.area);
      const portals = list?.filter((n) => n.kind === "stairs");
      const links = [cell.up, cell.down].filter(Boolean);
      if (
        !knownWingGeometry(graph, cell.level) ||
        !list?.length ||
        portals.length !== links.length ||
        list.some((n) => n.floorId !== floorKey(cell.level) || n.roomId)
      )
        return false;
      for (const link of links) {
        const up = link === cell.up;
        const hits = transitions.filter((e) => e.id === link.id);
        const e = hits[0];
        if (
          hits.length !== 1 ||
          !e.eligible ||
          !e.bidirectional ||
          e.sourceId !== link.key
        )
          return false;
        const node = portals.find(
          (n) =>
            (n.id === e.from || n.id === e.to) &&
            n.building === shaft.building &&
            n.physicalLevel === cell.level + 1 &&
            nearPortal(n.position, up ? link.bottom : link.top),
        );
        if (!node) return false;
        checked.set(node.id, toPlan(shaft.frame, sidePortal(up)));
      }
      for (const [suffix, uv] of Object.entries(passage[cell.id] || {})) {
        const n = list.find(
          (n) => n.kind === "waypoint" && n.id.endsWith(":" + suffix),
        );
        if (!n) return false;
        checked.set(n.id, toPlan(shaft.frame, uv));
      }
      return true;
    });
    if (!valid) continue;
    for (const [id, p] of checked) positions.set(id, p);
    for (const cell of shaft.cells)
      barriers.set(cell.area, sideBarriers(shaft, cell));
    for (const l of shaft.links)
      guidance[l.id] = {
        building: shaft.building,
        name: shaft.name,
        level: l.level,
      };
  }
  if (!barriers.size) return graph;
  const view = fitWalkingSurface(graph, {
    barriers,
    positions,
    reason: "side-stair-runs",
  });
  view.sideStairs = guidance;
  cache.set(graph, view);
  return view;
}
export function sideTransition(graph, edge, before) {
  const info = graph.sideStairs?.[edge?.id] || graph.aStairs?.[edge?.id];
  if (!info) return {};
  const { name, building, level } = info;
  const up = before.floorId === floorKey(level);
  const heading = (up ? "Поднимитесь" : "Спуститесь") + " по " + name;
  const to =
    graph.floors[floorKey(level + (up ? 1 : 0))].buildingLevels[building];
  // Side of departure is a fit to the plans, not a wayfinding cue.
  return {
    label:
      heading +
      " на " +
      to +
      " этаж корпуса " +
      building +
      ". На промежуточной площадке развернитесь",
    mapLabel: (up ? "↑ " : "↓ ") + to + " этаж · " + name + " " + building,
    arrivalLabel:
      "С " + before.physicalLevel + "-го этажа · " + name + " " + building,
  };
}
