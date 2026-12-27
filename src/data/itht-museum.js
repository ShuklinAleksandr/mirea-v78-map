// The two first-floor rooms off the K gallery. Coordinates below are fitted
// to the plan, X to the right on entry, Z back toward the gallery. See the
// 207 bearing controls in scripts/vr-audit/museum_itht_fit.py.
import { planOutlineKey } from "./plan-guard.js";
import { rect } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { segmentCrossesSurveyInterior as crosses } from "./survey-routing.js";

const prefix = "v-86:floor-3:",
  floorId = "v-86-floor1",
  reason = "itht-museum";
const geometry =
  "ddca8ead8ebdd4d50eaa8f0787353ad9aca4737b396357b766948240192fe488";
export const museumHalls = [
  {
    id: "v-86--floor-3--2n8",
    cell: "2n8",
    label: "К-101",
    outline: "48188b8b",
    door: 40,
    hinge: "2gk",
    edge: 2594,
    x: -0.802,
    z: 48.31,
    entry: [-0.5963, 53.38262],
    history: true,
  },
  {
    id: "v-86--floor-3--2nd",
    cell: "2nd",
    label: "К-124",
    outline: "cb430aac",
    door: 28,
    hinge: "2g8",
    edge: 2599,
    x: 4.211,
    z: 48.342,
    entry: [4.27097, 53.442515],
    history: false,
  },
];
const [h, e] = museumHalls;
const near = (p, q) =>
  Array.isArray(p) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0002;
export const museumFixtures = [];
function block(r, type, x, z, u, v) {
  museumFixtures.push({
    type,
    areaId: r.id,
    source: reason,
    x,
    z,
    u,
    v,
    points: rect(x + r.x, z + r.z, u + r.x, v + r.z),
  });
}
for (const r of museumHalls) {
  block(r, "window", -2.43, 0.045, 2.43, 0.235);
  for (const s of [-1, 1]) {
    const both = (type, x, z, u, v) =>
      block(r, type, s === 1 ? x : -u, z, s === 1 ? u : -x, v);
    both("gallery", 2.01, 0.22, 2.43, 4.73);
    for (const z of [1.01, 2.99]) both("bay", 1.866, z, 2.036, z + 0.77);
    if (r.history) both("cabinet", 1.012, 4.199, 2.011, 4.93);
    else both("return", 1.154, 4.28, 2.051, 4.93);
  }
}
block(h, "statue", 0.002, 0.668, 0.61, 1.278);
block(h, "book", -0.056, 1.389, 0.652, 1.972);
for (const c of [-0.61, 1.261])
  block(h, "medal", c - 0.268, 0.623, c + 0.268, 1.162);
block(h, "fire", -0.984, 4.464, -0.736, 4.865);
block(e, "lectern", 0.567, 4.139, 1.144, 4.81);
block(e, "fire", 0.531, 4.731, 0.756, 4.974);
block(e, "flags", -1.632, 0.197, -0.603, 0.956);
block(e, "low", -0.154, 0.232, 1.96, 0.882);
block(e, "table", -0.837, 1.268, 0.593, 1.948);
// Six chairs nearest the screen, a central gap in row two (the camera
// tripod in scene 10), then eight. Reserve the entire footprint for walking.
block(e, "chairs", -1.382, 2.037, 1.463, 3.349);

const views = new WeakMap();
const marker = (n) => floorId + "-door-" + n;
export function withMuseumFloor(f) {
  if (
    f?.id !== floorId ||
    f.ithtMuseum ||
    f.units !== "meters" ||
    !f.doors ||
    !f.walls ||
    !f.polygons
  )
    return f;
  if (views.has(f)) return views.get(f);
  for (const room of museumHalls) {
    const p = f.polygons.find((a) => a.id === room.id);
    const d = f.doors.find((d) => d.id === marker(room.door));
    if (
      p?.label !== room.label ||
      p.kind !== "room" ||
      planOutlineKey(p) !== room.outline ||
      !d?.a ||
      !d.b ||
      !near(
        d.a.map((q, i) => (q + d.b[i]) / 2),
        room.entry,
      )
    )
      return f;
  }
  // 44 has no physical door edge. The sill, heating cover and both low
  // showcases are visible at this position in 9–12. Show it as glazing.
  // Do not relocate a portal to the floor-length glazing behind the flags.
  const outside = f.doors.filter((d) => d.id === marker(44));
  const [d] = outside;
  if (
    outside.length !== 1 ||
    !near(d.a, [4.8343, 48.3447]) ||
    !near(d.b, [5.6343, 48.3488]) ||
    !f.walls.some((w) => near(w.b, d.b)) ||
    !f.walls.some((w) => near(w.a, d.a))
  )
    return f;
  const result = {
    ...f,
    ithtMuseum: true,
    polygons: f.polygons.map((p) =>
      museumHalls.some((r) => r.id === p.id) ? { ...p, ithtMuseum: true } : p,
    ),
    doors: f.doors.filter((a) => a !== d),
    walls: [
      ...f.walls,
      {
        a: d.a,
        b: d.b,
        source: reason,
        sourceDoor: d.id,
        confidence: "observed",
        glazed: true,
      },
    ],
    fixedObstacles: [...(f.fixedObstacles || []), ...museumFixtures],
  };
  views.set(f, result);
  return result;
}

const graphs = new WeakMap();
export function withMuseumAisles(g) {
  if (
    g?.campusId !== "v-86" ||
    g.ithtMuseum ||
    g.units !== "meters" ||
    g.source?.geometrySha256?.[floorId] !== geometry ||
    !g.nodes?.length ||
    !g.edges?.length
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const nodes = new Map(g.nodes.map((n) => [n.id, n]));
  const added = [],
    links = [],
    positions = new Map(),
    barriers = new Map();
  for (const r of museumHalls) {
    const key = prefix + r.cell + ":";
    const path = g.edges.find((e) => e.id === "v-86:edge:" + r.edge);
    const inner = nodes.get(key + "door:" + r.hinge),
      outer = nodes.get(prefix + "2nm:door:" + r.hinge);
    const first = nodes.get(key + "n0"),
      anchor = nodes.get(key + "anchor");
    if (
      path?.kind !== "door" ||
      !path.eligible ||
      !path.bidirectional ||
      !inner ||
      !outer ||
      path.from !== inner.id ||
      path.to !== outer.id ||
      inner.areaId !== r.id ||
      outer.areaId !== floorId + "-area-37" ||
      !near(
        inner.position.map((q, i) => (q + outer.position[i]) / 2),
        r.entry,
      ) ||
      !first ||
      !anchor ||
      first.areaId !== r.id ||
      anchor.roomId !== r.id ||
      g.rooms?.[r.id]?.nodeId !== anchor.id ||
      !near(
        first.position,
        r.history ? [-0.8025, 50.7855] : [4.1885, 50.7285],
      ) ||
      !near(anchor.position, r.history ? [-0.7965, 50.8455] : [4.2085, 50.8875])
    )
      return g;
    const blocks = museumFixtures
      .filter((f) => f.areaId === r.id)
      .map((f) => f.points);
    barriers.set(r.id, blocks);
    if (!r.history) {
      positions.set(first.id, [4.192, 52.113]);
      positions.set(anchor.id, [4.242, 52.344]);
    }
    // Detours for manually placed origins. Every new edge stays inside one
    // convex room and rejoins an existing waypoint, never another room.
    const aisle = (p, i) => {
      const position = [p[0] + r.x, p[1] + r.z],
        id = key + "aisle:" + i;
      const n = { ...first, id, position, walkingAdjustment: reason };
      added.push(n);
      return n;
    };
    const rows = r.history
      ? [
          [-1.42, 0.621],
          [-1.42, 2.25],
          [-1.42, 3.8],
          [1.68, 0.64],
          [1.68, 2.32],
          [1.48, 3.71],
          [-0.385, 1.753],
          [0.81, 1.858],
        ]
      : [
          [-1.701, 1.112],
          [-1.621, 2.303],
          [-1.611, 3.726],
          [1.655, 1.062],
          [1.677, 2.27],
          [1.687, 3.74],
          [-0.395, 1.065],
        ];
    const waypoints = [first, ...rows.map(aisle)];
    for (let i = 1; i < waypoints.length; i++) {
      const a = waypoints[i];
      for (const b of waypoints.slice(0, i)) {
        const p = a.position,
          q = positions.get(b.id) || b.position;
        const cost = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (cost > 2.66 || blocks.some((r) => crosses(p, q, r))) continue;
        links.push({
          id: "v-86:museum:" + links.length,
          from: a.id,
          to: b.id,
          kind: "corridor",
          bidirectional: true,
          distanceMeters: cost,
          cost,
          eligible: true,
          sourceId: null,
          preserveShape: true,
        });
      }
    }
  }
  const result = fitWalkingSurface(
    {
      ...g,
      ithtMuseum: true,
      nodes: [...g.nodes, ...added],
      edges: [...g.edges, ...links],
    },
    { reason, positions, barriers },
  );
  graphs.set(g, result);
  return result;
}

export function museumArrival(graph, id, atDoor) {
  if (!atDoor || !graph.ithtMuseum) return;
  if (id === h.id) return "К-101 · белая дверь в исторический зал";
  if (id === e.id) return "К-124 · белая дверь в зал сменных экспозиций";
}
