import { planOutlineKey } from "./plan-guard.js";

// Ninja floor_3.svg. The uninterrupted dark walkways bend at 327 and
// pass 383. The short spur x=2411, y=591, rotated -90°, enters the
// stair between 360 and 362. The 2023 guide (p. 83) and Kot plan agree.
// Pulse supplies five adjacent open-space polygons. Their outlines made
// three automatic barriers. There are no explicit wall strokes here.
const floorId = "s-20-floor3",
  area = (i) => floorId + "-area-" + i;
const shapes = [
  [36, "eb34dbc9"],
  [107, "5ba5ac51"],
  [135, "d42312d9"],
  [27, "a21b2fc9"],
  [28, "a396591c"],
];
const gaps = [
  [
    [-51.625, -56.254],
    [-51.705, -59.472],
  ],
  [
    [53.334, 52.637],
    [50.383, 52.594],
  ],
  [
    [50.383, 52.594],
    [50.32, 48.066],
  ],
];
const matches = (p, q) => p?.[0] === q[0] && p[1] === q[1];
const stem = "s-20:floor-2:";
export const crossingIds = ["327", "383", "beta"].map(
  (k) => stem + "crossing:" + k,
);
const beta = crossingIds[2];
// Centred plan symbol only. Half-length at the same drawing scale as d96
// on floor 2. These values encode neither the clear width nor a door leaf.
const [a, b] = gaps[2];
const center = a.map((v, i) => (v + b[i]) / 2),
  span = Math.hypot(a[0] - b[0], a[1] - b[1]);
const direction = a.map((v, i) => (b[i] - v) / span);
const along = (t) => center.map((v, i) => v + direction[i] * t);
const across = (t) =>
  center.map((v, i) => v + (i ? direction[0] : -direction[1]) * t);
export function thirdFloorPassages(f) {
  if (
    f.id !== floorId ||
    f.stromynkaPassages ||
    !f.walls ||
    !f.doors ||
    f.doors.some((d) => d.id === beta) ||
    shapes.some(
      ([i, key]) =>
        planOutlineKey(f.polygons?.find((p) => p.id === area(i))) !== key,
    )
  )
    return f;
  const replace = new Map();
  for (const [index, [a, b]] of gaps.entries()) {
    const hit = f.walls.filter(
      (w) =>
        matches(w.a, a) &&
        matches(w.b, b) &&
        w.source === "source-svg-boundary",
    );
    if (hit.length !== 1) return f;
    const [part] = hit;
    replace.set(
      part,
      index === 2
        ? [
            { ...part, b: along(-0.25) },
            { ...part, a: along(0.25) },
          ]
        : [],
    );
  }
  return {
    ...f,
    stromynkaPassages: true,
    walls: f.walls.flatMap((w) => replace.get(w) || [w]),
    doors: [
      ...f.doors,
      {
        id: beta,
        a: along(-0.25),
        b: along(0.25),
        source: "registered-plan-opening",
        confidence: "plan-position-approximate",
        outerAreaId: area(135),
        innerAreaId: area(28),
      },
    ],
  };
}
const refs = [
  ["2t7:n0", 36, [-53.433, -59.681]],
  ["2t7:n1", 36, [-53.433, -25.381]],
  ["2t7:door:2q5", 36, [-54.94455, -56.53706]],
  ["2t7:door:2qx", 36, [-51.82384, -52.66792]],
  ["2v6:n0", 107, [-50.005, -57.906]],
  ["2vy:n3", 135, [51.751, 50.877]],
  ["2sy:n0", 27, [50.939, 54.994]],
  ["2sz:portal:2wq", 28, [43.888, 49.098]],
  ["2sz:portal:2wr", 28, [48.064, 50.568]],
];
const pairs = [
  [36, 107],
  [135, 27],
  [135, 28],
];
export function thirdFloorAccess(g) {
  if (g.stromynkaPassages || !g.stromynkaUpper || g.campusId !== "s-20")
    return g;
  const index = new Map(g.nodes.map((n) => [n.id, n]));
  for (const [key, i, p] of refs) {
    const n = index.get(stem + key);
    if (
      n?.areaId !== area(i) ||
      n.floorId !== floorId ||
      n.physicalLevel !== 3 ||
      !matches(n.position, p)
    )
      return g;
  }
  // A new connection in a future source, even a closed one, supersedes
  // this review. A user closure still blocks each individual crossing.
  for (const e of g.edges) {
    if (crossingIds.includes(e.id)) return g;
    const left = index.get(e.from),
      right = index.get(e.to);
    if (
      left?.floorId !== floorId ||
      right?.floorId !== floorId ||
      left.areaId === right.areaId
    )
      continue;
    if (
      pairs.some((pair) =>
        pair.map(area).every((id) => id === left.areaId || id === right.areaId),
      )
    )
      return g;
  }
  const nodes = [...g.nodes],
    edges = [...g.edges];
  function node(id, i, position, kind = "waypoint") {
    nodes.push({
      id,
      areaId: area(i),
      position,
      kind,
      roomId: null,
      floorId,
      physicalLevel: 3,
      sourceLevel: 3,
      building: "Основной",
    });
    index.set(id, nodes.at(-1));
    return id;
  }
  function join(from, to, id, kind = "corridor") {
    const p = index.get(from).position,
      q = index.get(to).position;
    const cost = Math.hypot(p[0] - q[0], p[1] - q[1]);
    edges.push({
      from,
      to,
      id,
      kind,
      sourceId: kind === "door" ? beta : null,
      bidirectional: true,
      cost,
      distanceMeters: cost,
      eligible: true,
      preserveShape: true,
      geometrySource: "stromynka-plans",
    });
  }
  const corner = node(crossingIds[0] + ":turn", 36, [-53.433, -57.906]);
  for (const [k] of refs.slice(0, 4)) join(stem + k, corner, corner + ":" + k);
  join(corner, stem + "2v6:n0", crossingIds[0]);
  join(stem + "2vy:n3", stem + "2sy:n0", crossingIds[1]);
  const hall = node(beta + ":hall", 135, across(0.25), "door");
  const landing = node(beta + ":landing", 28, across(-0.25), "door");
  join(hall, landing, beta, "door");
  join(hall, stem + "2vy:n3", beta + ":exit");
  for (const [k] of refs.slice(-2)) join(landing, stem + k, beta + ":" + k);
  return { ...g, stromynkaPassages: true, nodes, edges };
}
