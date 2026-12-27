import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
  rect,
  toPlan,
  toLocal,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

// No renumbering. Compare the two possible registrations in g302-fit.json.
// The brown leaf falls at 0.106 of the room width from the mural (0.105
// in the panoramas). The plan opening of the next room is at 0.238.
const floorId = "v-78-floor2",
  prefix = "v-78:floor-2:",
  reason = "g302-rosatom-mural";
export const digitalFrame = {
  origin: [7.929, -68.3426],
  axisU: [0.95065535, -0.31024894],
  axisV: [0.31024894, 0.95065535],
  size: [1, 1],
};
export const digitalPoint = (uv) => toPlan(digitalFrame, uv);
export const digitalLocal = (p) => toLocal(digitalFrame, p);
const id = (k) => "v-78--floor-2--" + k;
export const digitalRoom = id("a3c");
const nearby = id("a3z"),
  wing = id("a4u");
const areas = [
  [digitalRoom, "Г-302-1", "15624316"],
  [nearby, "Г-302", "555e1cd2"],
  [wing, "Г-302(2)", "c6e3fa94"],
];
const step = Math.PI / 3;
const front = -Math.PI / 2;
const offset = (x, z, r, a) => [x + r * Math.sin(a), z + r * Math.cos(a)];
export const workstationGroups = [
  // Looking from the video wall towards the blue blinds, left to right.
  [2.969, -9.142, 1.065, front + 0.139, 6],
  [2.97, -5.375, 1.048, front - 0.16, 6],
  [2.86, -2.047, 1.025, front + 0.1, 6],
  // One bare white segment between two PCs at the first blue column.
  [5.47, -2.796, 0.977, front - step, 3, 1],
  [5.47, -6.951, 0.987, front - step, 3],
];
export const sectors = workstationGroups.flatMap(([x, z, r, a, n, bare]) =>
  Array.from({ length: n }, (_, i) => ({
    x,
    z,
    r,
    angle: a + i * step,
    white: i % 2 === 1,
    display: i !== bare,
  })),
);
function fixtures(margin = 0) {
  const result = [];
  const item = (type, points) =>
    result.push({
      type,
      source: reason,
      areaId: digitalRoom,
      points: points.map(digitalPoint),
    });
  const block = (type, x, z, u, v) =>
    item(type, rect(x - margin, z - margin, u + margin, v + margin));
  for (const [x, z, r, a, n] of workstationGroups) {
    // Include chair backs. The shaded outlines on the plan use just
    // the table, while a walk requires room outside the occupied chairs.
    item(n === 6 ? "cluster" : "bay", [
      ...Array.from({ length: n }, (_, i) => [
        offset(x, z, r + margin, a + (i - 0.5) * step),
        offset(x, z, r + 0.191 + margin, a + i * step - 0.181),
        offset(x, z, r + 0.191 + margin, a + i * step + 0.181),
      ]).flat(),
      ...(n < 6 ? [offset(x, z, r + margin, a + (n - 0.5) * step)] : []),
    ]);
  }
  block("screen", 0.045, -6.698, 0.403, -1.653);
  block("extinguisher", 0.052, -1.585, 0.31, -1.303);
  block("glass", 0.057, -11.079, 0.248, -7.039);
  item("mural", [
    [0.047, -0.075],
    [5.61, -0.208],
    [5.61, -0.283],
    [0.047, -0.214],
  ]);
  block("frame", 0.009, -1.288, 0.168, -1.006);
  block("frame", 0.009, -0.197, 0.168, -0.072);
  block("portable", 0.766, -10.539, 1.634, -9.679);
  block("flags", 0.119, -9.932, 0.757, -8.42);
  block("tutor", 4.067, -1.552, 5.485, -0.32);
  block("corner", 4.144, -10.842, 5.57, -9.593);
  block("convectors", 5.395, -11.005, 5.673, -0.235);
  block("convectors", 0.086, -11.065, 5.672, -10.801);
  for (const x of [1.32, 5.124])
    block("pier", x - 0.216, -10.968, x + 0.216, -10.692);
  return result;
}
export const digitalObstacles = fixtures();
const keys = [252, 253, 257, 259].map((n) => floorId + "-door-" + n);
const doorEnds = [
  [
    [8.721, -68.6239],
    [9.4749, -68.8917],
  ],
  [
    [8.2505, -67.3705],
    [8.5016, -66.6109],
  ],
  [
    [7.624, -69.2975],
    [7.8674, -68.5354],
  ],
  [
    [6.1521, -68.842],
    [6.9078, -69.1044],
  ],
];
const cache = new WeakMap();
export function withDigitalFloor(floor) {
  if (
    floor?.id !== floorId ||
    floor.g302 ||
    !knownWingPlan(floor) ||
    !floor.doors ||
    !floor.walls ||
    !floor.polygons
  )
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  for (const [id, label, hash] of areas) {
    const p = floor.polygons.find((a) => a.id === id);
    if (p?.label !== label || planOutlineKey(p) !== hash) return floor;
  }
  const matches = keys.map((k) => floor.doors.filter((d) => d.id === k));
  if (
    !matches.every(
      ([d, ...etc], i) =>
        d &&
        !etc.length &&
        nearPortal(d.a, doorEnds[i][0]) &&
        nearPortal(d.b, doorEnds[i][1]),
    )
  )
    return floor;
  const [[closed], , [entry]] = matches;
  const [b, c, d, e, a] = floor.polygons.find(
    (p) => p.id === digitalRoom,
  ).points;
  const sides = [
    [a, closed.a, "mural"],
    [closed.b, b, "mural"],
    [b, c, "window"],
    [c, d, "window"],
    [d, e, "screen"],
    [e, entry.a, "screen"],
    [entry.b, a, "screen"],
  ];
  const marked = new Map();
  for (const [a, b, k] of sides) {
    const selection = floor.walls.filter(
      (w) =>
        w.source === "source-svg-boundary" &&
        nearPortal(w.a, a) &&
        nearPortal(w.b, b),
    );
    if (selection.length !== 1) return floor;
    marked.set(selection[0], k);
  }
  const walls = floor.walls.map((w) =>
    marked.has(w) ? { ...w, digitalSide: marked.get(w) } : w,
  );
  // No doorway through the continuous illustration. Only a drawn door
  // on a source plan. The corridor-side leaf remains at the same place.
  walls.push({
    a: closed.a,
    b: closed.b,
    source: reason,
    confidence: "observed",
    digitalSide: "mural",
  });
  const view = {
    ...floor,
    g302: true,
    walls,
    doors: floor.doors
      .filter((d) => d !== closed)
      .map((d) => (d === entry ? { ...d, gFrame: true } : d)),
    polygons: floor.polygons.map((p) =>
      areas.some(([id]) => p.id === id) ? { ...p, g302: true } : p,
    ),
    fixedObstacles: [...(floor.fixedObstacles || []), ...digitalObstacles],
  };
  cache.set(floor, view);
  return view;
}

const edges = [
  [15512, "9uj", "a4n", "a5a", [9.01428, -68.99338], [9.18164, -68.52223]],
  [15513, "9uo", "a4n", "a5c", [7.98386, -68.99249], [7.50756, -68.84036]],
  [15554, "9uk", "a5a", "a5c", [8.61341, -67.06917], [8.13869, -66.91219]],
];
const key = (n) => "v-78:edge:" + n;
const graphCache = new WeakMap();
export function withDigitalAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.g302 ||
    !knownWingGeometry(graph, 2) ||
    !graph.nodes ||
    !graph.rooms ||
    !graph.edges
  )
    return graph;
  if (graphCache.has(graph)) return graphCache.get(graph);
  for (const [id, label] of areas) {
    const r = graph.rooms[id];
    if (
      r?.label !== label ||
      r.floorId !== floorId ||
      r.building !== "Г" ||
      r.physicalLevel !== 3 ||
      r.entranceVia
    )
      return graph;
  }
  const src = graph.nodes.filter((n) => n.floorId === floorId);
  const byId = new Map(src.map((n) => [n.id, n]));
  for (const [number, door, x, y, a, b] of edges) {
    const e = graph.edges.find((e) => e.id === key(number));
    if (
      e?.kind !== "door" ||
      !e.eligible ||
      !e.bidirectional ||
      e.sourceId !== door ||
      e.from !== prefix + x + ":door:" + door ||
      e.to !== prefix + y + ":door:" + door ||
      !nearPortal(byId.get(e.from)?.position, a) ||
      !nearPortal(byId.get(e.to)?.position, b)
    )
      return graph;
  }
  const head = prefix + "a4n:";
  if (
    graph.rooms[digitalRoom].nodeId !== head + "anchor" ||
    !nearPortal(byId.get(head + "anchor")?.position, [8.861, -74.71957])
  )
    return graph;
  const pos = {
    anchor: [0.785, -0.635],
    n0: [0.953, -8.258],
    n1: [1.143, -6.898],
    n2: [1.115, -4.04],
    n3: [1.022, -2.745],
    "door:9uj": [1.25, -1.17],
  };
  const positions = new Map();
  for (const [k, p] of Object.entries(pos)) {
    if (byId.get(head + k)?.areaId !== digitalRoom) return graph;
    positions.set(head + k, digitalPoint(p));
  }
  const more = [
    [1.287, -8.308],
    [1.164, -3.681],
    [2.43, -3.671],
    [3.62, -3.682],
    [4.145, -4.196],
    [1.473, -7.174],
    [2.658, -7.012],
    [3.996, -7.271],
    [4.168, -8.584],
    [2.05, -0.592],
    [3.75, -0.621],
    [4.659, -8.948],
  ];
  const extra = more.map((p, i) => ({
    ...byId.get(head + "n0"),
    id: head + "aisle-" + i,
    position: digitalPoint(p),
  }));
  if (extra.some((n) => byId.has(n.id))) return graph;
  for (const n of extra) positions.set(n.id, n.position);
  const rooms = { ...graph.rooms };
  for (const [id] of areas) rooms[id] = { ...rooms[id], g302: true };
  const nodes = graph.nodes
    .map((n) =>
      n.floorId === floorId && n.id.endsWith(":door:9uj")
        ? { ...n, kind: "waypoint" }
        : n,
    )
    .concat(extra);
  const original = graph.edges.map((e) =>
    e.id === key(15512) ? { ...e, eligible: false, blockedBy: reason } : e,
  );
  const pair = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
  const used = new Set(
    original
      .filter((e) => e.from.startsWith(head) && e.to.startsWith(head))
      .map((e) => pair(e.from, e.to)),
  );
  const walks = [];
  const group = nodes.filter((n) => n.areaId === digitalRoom);
  if (group.length !== 7 + more.length) return graph;
  for (const [i, n] of group.entries()) {
    if (!n.id.startsWith(head)) return graph;
    for (const m of group.slice(i + 1)) {
      const k = pair(n.id, m.id);
      if (used.has(k)) continue;
      const [x, z] = positions.get(n.id) || n.position;
      const [u, v] = positions.get(m.id) || m.position;
      const d = Math.hypot(u - x, v - z);
      if (d < 0.07 || d > 4.65) continue;
      walks.push({
        id: "v-78:g302:walk:" + k,
        from: n.id,
        to: m.id,
        kind: "corridor",
        distanceMeters: d,
        cost: d,
        bidirectional: true,
        eligible: true,
        sourceId: null,
        preserveShape: true,
      });
    }
  }
  const view = fitWalkingSurface(
    { ...graph, nodes, rooms, edges: original.concat(walks) },
    {
      positions,
      reason,
      barriers: new Map([[digitalRoom, fixtures(0.138).map((o) => o.points)]]),
    },
  );
  view.edges = view.edges.filter((e, i) => i < original.length || e.eligible);
  view.g302 = true;
  graphCache.set(graph, view);
  return view;
}
export function digitalOptions(graph, options) {
  if (graph.g302)
    for (const list of [options.floors, options.walkingFloors]) {
      const f = list?.find((f) => f.id === floorId);
      if (f && !withDigitalFloor(f)?.g302)
        return {
          ...options,
          blockedEdgeIds: [
            ...new Set([
              ...(options.blockedEdgeIds || []),
              key(15513),
              key(15554),
            ]),
          ],
        };
    }
  return options;
}

// From the side stair the two entrances are on the same side less
// than three metres apart. The numbering alone can send a visitor to
// the first one. A turn at the rear door is too late to make the choice.
export function digitalDirections(
  graph,
  { floorId: level, nodes, points },
  steps,
) {
  if (!graph.g302 || level !== floorId || nodes.length < 3) return;
  const i = nodes.findIndex((n) => n.id === prefix + "a5c:door:9tp");
  if (i < 1 || nodes[i - 1].areaId === nodes[i].areaId) return;
  const key = nodes.at(-1)?.roomId;
  const order =
    key === digitalRoom
      ? "Вторая дверь справа, сразу за Г-302"
      : key === nearby
        ? "Первая дверь справа, перед Г-302-1"
        : key === wing
          ? "Дверь прямо перед вами"
          : null;
  if (!order || nodes.at(-1).kind !== "door") return;
  const prev = steps
    .slice()
    .reverse()
    .find(
      (s) =>
        s.kind === "turn" &&
        points.indexOf(s.position) <= i &&
        points.indexOf(s.position) >= i - 3,
    );
  if (prev) prev.text += " в короткий коридор. " + order;
  else
    steps.push({
      kind: "walk",
      floorId: level,
      environment: "indoor",
      position: points[i],
      text: order,
    });
  steps.sort((a, b) => points.indexOf(a.position) - points.indexOf(b.position));
}
