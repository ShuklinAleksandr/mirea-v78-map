import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
  rect,
  toLocal,
  toPlan,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

// Registration in docs/vr-audit/d313-fit.json. U looks toward the projector,
// V toward the windows. The SVG facade and the hall are fixed constraints.
export const lab313 = "v-78--floor-2--a5r";
const office = "v-78--floor-2--a5z";
const hall = "v-78-floor2-area-294";
export const dClassFrame = {
  origin: [217.01, 10.5584],
  axisU: [0.94103131, 0.33831949],
  axisV: [-0.33831949, 0.94103131],
  size: [1, 1],
};
const point = (p) => toPlan(dClassFrame, p);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const corner = [221.592, 12.2264],
  end = [228.008, 14.5124];
function atHall(x) {
  const u = (p) => toLocal(dClassFrame, p)[0];
  return lerp(corner, end, (x - u(corner)) / (u(end) - u(corner)));
}
const opening = { a: atHall(6.695), b: atHall(8.045) };
const join = atHall(5.18),
  bend = point([5.2, 1.7]),
  hinge = point([1.5, 5.13]);
const glass = [join, bend, lerp(hinge, bend, 0.18), hinge, [215.288, 15.4904]];
export const dGlass = glass.map((p) => toLocal(dClassFrame, p));
const source = "d313-panorama-registration";
const confidence = "approximate-plan-registration";

// Small discrepancies between camera pairs are rounded to the common row
// axis. The mesh and the no-walk rings share one pose per row.
export const dRows = [
  [9.04, 4.92, -0.392, 0.92, 0.737],
  [7.27, 4.11, -0.458, 0.889, 0.739],
  [4.96, 5.09, -0.381, 0.925, 0.72],
].map(([x, z, u, v, pitch]) => ({ x, z, turn: -Math.atan2(v, u), pitch }));
const obstacles = [
  ...dRows.map(({ x, z, turn, pitch }) => {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    return rect(-4 * pitch, -0.21, 4 * pitch, 0.94).map(([a, b]) =>
      point([x + a * c + b * s, z - a * s + b * c]),
    );
  }),
  ...[
    [0.18, 5.99, 2.2, 8.17], // instructor
    [10.98, 0.2, 11.74, 2.47], // flags
    [11.42, 2.47, 11.76, 6.36], // screens
    [11.04, 6.36, 11.76, 8.02],
    [8.26, 0.016, 8.63, 0.363], // extinguisher
  ].map((args) => rect(...args).map(point)),
];
const floorCache = new WeakMap();
export function withDClassFloor(floor) {
  if (floor?.id !== "v-78-floor2" || floor.dClass || !knownWingPlan(floor))
    return floor;
  if (floorCache.has(floor)) return floorCache.get(floor);
  const [p, q, h] = [lab313, office, hall].map((id) =>
    floor.polygons?.find((a) => a.id === id),
  );
  const door = floor.doors?.find((d) => d.id === "v-78-floor2-door-309");
  if (
    planOutlineKey(p) !== "39c04d50" ||
    planOutlineKey(q) !== "3eee11a9" ||
    planOutlineKey(h) !== "623a54c1" ||
    !Array.isArray(floor.walls) ||
    door?.source !== "source-svg-door-opening" ||
    !nearPortal(door.a, [222.7044, 12.6228]) ||
    !nearPortal(door.b, [223.458, 12.8913])
  )
    return floor;
  const boundary = (a, b) => {
    const matches = floor.walls.filter(
      (w) =>
        w.source === "source-svg-boundary" &&
        nearPortal(w.a, a) &&
        nearPortal(w.b, b),
    );
    return matches.length === 1 ? matches[0] : null;
  };
  const arc = [corner, ...p.points.slice(0, 6)];
  const right = boundary(end, door.b),
    left = boundary(door.a, corner),
    window = boundary(p.points[6], p.points[7]);
  const remove = new Set([
    right,
    left,
    ...arc.slice(1).map((b, i) => boundary(arc[i], b)),
  ]);
  const screens = boundary(end, p.points[7]),
    mural = boundary(p.points[5], p.points[6]);
  if (!window || !screens || !mural || remove.has(null) || remove.size !== 8)
    return floor;
  const walls = floor.walls
    .filter((w) => !remove.has(w))
    .map((w) =>
      w === window
        ? { ...w, dClassWindow: true }
        : w === screens || w === mural
          ? { ...w, dClassSolid: true }
          : w,
    );
  walls.push(
    { ...right, b: opening.b, confidence, dClassSolid: true },
    { ...left, a: opening.a, b: join, confidence, dClassSolid: true },
    { ...left, a: join, confidence },
  );
  for (let i = 1; i < glass.length; i++) {
    // A handle in scene 287 establishes a leaf. It does not establish a
    // public passage to the room on the other side of the partition.
    walls.push({
      a: glass[i - 1],
      b: glass[i],
      width: 0.075,
      dClassGlass: true,
      confidence,
      source: i === 3 ? "plan-door-no-public-link" : source,
      scene: "mirea-287",
      tint: 0x264f96,
    });
  }
  const result = {
    ...floor,
    dClass: true,
    walls,
    doors: floor.doors.map((d) =>
      d === door ? { ...d, ...opening, confidence, registration: source } : d,
    ),
    polygons: floor.polygons.map((a) =>
      a === p
        ? {
            ...p,
            dClass: "lab",
            points: [bend, hinge, ...p.points.slice(5, 9), join],
            sourceGeometry: source,
          }
        : a === q
          ? {
              ...q,
              dClass: "office",
              points: [bend, join, ...q.points.slice(4, 8), hinge],
              sourceGeometry: source,
            }
          : a,
    ),
    fixedObstacles: [
      ...(floor.fixedObstacles || []),
      ...obstacles.map((points) => ({ areaId: lab313, source, points })),
    ],
  };
  floorCache.set(floor, result);
  return result;
}

const prefix = "v-78:floor-2:a72:";
const moves = [
  ["n0", [227.025, 14.92643], [8.91, 0.73]],
  ["n1", [224.325, 16.22643], [10.68, 1.6]],
  ["n2", [223.425, 16.82643], [9.38, 6.85]],
  ["n3", [216.825, 17.22643], [2.57, 7.73]],
  ["n4", [223.025, 17.52643], [8.22, 8.025]],
  ["n5", [220.425, 17.72643], [3.51, 8.07]],
  ["n6", [214.625, 18.32643], [2.6, 5.49]],
  ["anchor", [222.887, 17.34743], [6.95, 1.22]],
];
const inner = {
  a: [4.925, 2.15],
  b: [6.69, 2.12],
  c: [4.8, 6.72],
  d: [9.05, 1.68],
  e: [6.46, 6.68],
  f: [1.16, 5.62],
  g: [5.77, 1.51],
  h: [5.24, 7.66],
};
const aisles = [
  ["n6", "a", "g", "anchor", "b", "c", "h"],
  ["n6", "f", "a"],
  ["n5", "h", "n4"],
  ["n0", "d", "e", "h"],
  ["g", "door:9w4", "b"],
];
const graphCache = new WeakMap();
export function withDClassAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.dClass ||
    !knownWingGeometry(graph, 2) ||
    graph.rooms?.[lab313]?.nodeId !== prefix + "anchor" ||
    !graph.rooms[office] ||
    !graph.edges ||
    !graph.nodes
  )
    return graph;
  if (graphCache.has(graph)) return graphCache.get(graph);
  const nodes = new Map(
    graph.nodes
      .filter(
        (n) =>
          n.floorId === "v-78-floor2" &&
          [hall, lab313, office].includes(n.areaId),
      )
      .map((n) => [n.id, n]),
  );
  const link = graph.edges.find((e) => e.id === "v-78:edge:15597");
  const inside = nodes.get(prefix + "door:9w4"),
    outside = nodes.get("v-78:floor-2:a7h:door:9w4");
  if (
    link?.kind !== "door" ||
    inside?.areaId !== lab313 ||
    outside?.areaId !== hall ||
    link.from !== inside.id ||
    link.to !== outside.id ||
    !nearPortal(inside.position, [222.99725, 12.99251]) ||
    !nearPortal(outside.position, [223.16506, 12.52151])
  )
    return graph;
  const positions = new Map();
  for (const [key, old, uv] of moves) {
    const n = nodes.get(prefix + key);
    if (
      n?.kind !== "waypoint" ||
      n.areaId !== lab313 ||
      !nearPortal(n.position, old)
    )
      return graph;
    positions.set(n.id, point(uv));
  }
  // Translate the two sides together. Keep the 0.50 m door edge and its
  // eligibility, including any external closure at 15597.
  const mid = lerp(opening.a, opening.b, 0.5),
    orig = lerp(inside.position, outside.position, 0.5);
  for (const n of [inside, outside])
    positions.set(
      n.id,
      n.position.map((v, i) => v + mid[i] - orig[i]),
    );
  const extra = [],
    links = [];
  const key = (k) => prefix + (Object.hasOwn(inner, k) ? "vr-" + k : k);
  for (const [name, uv] of Object.entries(inner)) {
    const id = key(name);
    if (nodes.has(id)) return graph;
    extra.push({ ...nodes.get(prefix + "n0"), id, position: point(uv) });
    positions.set(id, point(uv));
  }
  for (const path of aisles)
    for (let i = 1; i < path.length; i++) {
      const from = key(path[i - 1]),
        to = key(path[i]);
      const [x, z] = positions.get(from),
        [X, Z] = positions.get(to);
      const d = Math.hypot(X - x, Z - z);
      links.push({
        id: "v-78:d313:" + path[i - 1] + "-" + path[i],
        from,
        to,
        kind: "corridor",
        bidirectional: true,
        distanceMeters: d,
        cost: d,
        eligible: true,
        sourceId: null,
        preserveShape: true,
      });
    }
  // Empty set for the hall makes the existing approaches reprice against
  // both endpoints. No new links to the hall or the adjacent office.
  const barriers = new Map([
    [hall, []],
    [
      lab313,
      [
        ...obstacles,
        [join, bend, hinge, glass.at(-1), dClassFrame.origin, corner],
      ],
    ],
    [
      office,
      [
        [
          join,
          bend,
          hinge,
          glass.at(-1),
          [214.225, 18.5304],
          [225.311, 22.4984],
          end,
        ],
      ],
    ],
  ]);
  const result = fitWalkingSurface(
    {
      ...graph,
      nodes: [...graph.nodes, ...extra],
      edges: [...graph.edges, ...links],
    },
    { positions, barriers, reason: source },
  );
  result.dClass = true;
  graphCache.set(graph, result);
  return result;
}
