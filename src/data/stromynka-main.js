// Stromynka-001 and 002, registered against the two Pulse sheets.
// Local X points from the mirror to the courtyard. Z increases towards
// the turnstiles. One lower portal and one intermediate landing feed two
// returns. The landing by 202 is distinct from the next upward departure.
import { throughSecondFloor } from "./stromynka-suites.js";
import { planOutlineKey } from "./plan-guard.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { rect } from "./standard-stairs.js";

const campus = "s-20",
  building = "Основной";
export const paradeEdge = "s-20:stairs:main:1-2",
  paradeOther = paradeEdge + ":200";
const lower = "s-20-floor1",
  upper = "s-20-floor2",
  reason = "stromynka-main";
const lobby = lower + "-area-29",
  gallery = upper + "-area-40",
  entrance = "s-20--floor-0--11j";
const lo = "s-20:floor-0:131:",
  hi = "s-20:floor-1:1xj:",
  gate = "s-20:floor-0:11j:";
export const underParade = ["10m", "11c", "14a"].map(
  (id) => "s-20--floor-0--" + id,
);
export function paradeRoomId(room) {
  const id = room?.roomId || room?.id;
  return room?.kind === "room" &&
    room.label === "99" &&
    underParade.includes(id) &&
    (!room.floorId || room.floorId === lower)
    ? id
    : null;
}
const solids = [
  "cd125830931b1a9823651256e236a95f03aea538b585464973fe4fd9243fc341",
  "ddd12b661a1d3888ba47ce10a97230ba6ca33287a3cb5349698784a6cf4c26f9",
];
const layers = [
  "a1c5f8b014049b07b19be90c820635ba576b96eff21da4d1d21326e68141a841",
  "f10a9b8e68f6cce6007fe7ec5450019ce8f1697e1533776a4e460c74a25991ab",
];
const outlines = [
  [
    [entrance, "1d5dc83c"],
    [lobby, "7fbf9632"],
    [lower + "-area-171", "b3161e50"],
    [lower + "-area-127", "f1fab79d"],
    ["s-20--floor-0--13p", "95ab1971"],
    [underParade[0], "0cb0fa77"],
    [underParade[1], "8d75e8cb"],
    [underParade[2], "36b3c686"],
  ],
  [
    [gallery, "d0f033f6"],
    [upper + "-area-77", "65aef6f3"],
    ["s-20--floor-1--1yu", "bd8faec8"],
  ],
];
const near = (p, q) => p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.00002;
export const paradeProfile = {
  frames: [
    [-51.0855, 10.122],
    [-54.505, 6.505],
  ],
  // Stair well within both sheets. Keep the 1st floor chamber below
  // the returns distinct from the exposed part of the central run.
  width: 6.62,
  back: 6.2,
  start: 0.822,
  landing: 4.5,
  end: 0.901,
  turn: 5.145,
  side: 2.368,
  riseFraction: 0.491,
  foot: 0.36,
  exit: 0.26,
  risers: 13,
  columns: [
    [1.876, 1.161, 0.297],
    [4.174, 1.213, 0.413],
    [7.263, 1.221, 0.444],
  ],
};
const P = paradeProfile;
export function paradePoint(i, x, z) {
  const [x0, z0] = P.frames[i];
  return [x0 + x, z0 + z];
}
const foot = paradePoint(0, P.foot, 0);
const sides = [-1, 1];
const branches = sides.map((s, i) => ({
  sourceEdgeId: i ? paradeOther : paradeEdge,
  sourceTransitionId: "stromynka-001-002",
  positions: [foot, paradePoint(1, P.exit, s * P.side)],
  side: s,
}));
const passage = (i, b) => ({
  id: b.sourceEdgeId,
  kind: "stairs",
  position: b.positions[i],
  targetFloorId: i ? lower : upper,
  targetPosition: b.positions[1 - i],
  sourceId: b.sourceTransitionId,
  source: "official-vr-and-plan",
  label: "Главная лестница у зеркала",
  confidence: "vr-plan",
});
const corridorPoint = lo + "n1",
  stop = "s-20:point:main-corridor";
export const paradeObstacles = [
  ...P.columns.flatMap(([x, z, d]) =>
    sides.map((s) => {
      const [u, v] = paradePoint(0, x, s * z);
      return rect(
        u - d / 2 - 0.066,
        v - d / 2 - 0.066,
        u + d / 2 + 0.066,
        v + d / 2 + 0.066,
      );
    }),
  ),
  // Sofas under the screen and on the two opposite walls. The ends
  // stop short of the actual courtyard threshold and the white door.
  rect(-48.227, 6.326, -43.952, 7.208),
  rect(-46.93, 12.784, -44.69, 13.665),
  rect(-43.099, 6.353, -42.25, 8.802),
  rect(-51.077, 6.77, -50.823, 7.67),
  rect(-42.581, 10.96, -42.182, 11.331),
];
export const gateDetails = [
  ...[-50.69, -49.67, -48.65, -47.63].map((x) =>
    rect(x - 0.145, 14.822, x + 0.145, 16.104),
  ),
  ...[-50.2, -49.16, -48.12].flatMap((x) =>
    sides.map((s) =>
      rect(x + 0.443 * s - 0.082, 19.312, x + 0.443 * s + 0.082, 19.688),
    ),
  ),
  ...[-50.81, -47.43].map((x) => rect(x - 0.18, 13.83, x + 0.18, 14.19)),
];
const well = rect(-60.76, 3.135, -55.373, 9.875);
// The thin strips between the outline and the rectangular visual
// opening are wall, radiators and window reveals, never a rear bypass.
const wellBoundary = [
  [-55.373, 2.731],
  [-56.681, 2.719],
  [-61.16, 2.681],
  [-61.091, 10.268],
  [-55.373, 10.293],
];
const fixtures = [
  ...paradeObstacles.map((points) => ({ areaId: lobby, points })),
  ...gateDetails.map((points) => ({ areaId: entrance, points })),
];
const boundary = (a, b) => ({
  a,
  b,
  source: "source-svg-boundary",
  confidence: "source-plan",
});
const closed = (a, b, tint) => ({
  a,
  b,
  tint,
  source: "plan-door-no-public-link",
  confidence: "vr-plan",
});
const interpolate = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function fitDoor(walls, doors, id, a, b, first, last, start, end) {
  const d = doors.find((d) => d.id === id);
  if (
    !near(d?.a, a) ||
    !near(d?.b, b) ||
    d.source !== "source-svg-door-opening"
  )
    return false;
  for (const [p, far, t] of [
    [a, first, start],
    [b, last, end],
  ]) {
    const parts = walls.filter(
      (w) =>
        w.source === "source-svg-boundary" &&
        ((near(w.a, p) && near(w.b, far)) || (near(w.b, p) && near(w.a, far))),
    );
    if (parts.length !== 1) return false;
    walls[walls.indexOf(parts[0])] = boundary(far, interpolate(first, last, t));
  }
  doors[doors.indexOf(d)] = {
    ...d,
    a: interpolate(first, last, start),
    b: interpolate(first, last, end),
    paradeEntry: true,
  };
  return true;
}

function register(floor, i) {
  const walls = [...floor.walls],
    doors = [...floor.doors],
    stem = floor.id + "-door-";
  if (!i) {
    // The narrow d83 sits on a continuous wall at the telephone and
    // fire cabinet in scene 001. It cannot certify entry into room 99.
    const d = doors.find((q) => q.id === stem + 83);
    if (!near(d?.a, [-51.0841, 7.7442]) || !near(d?.b, [-51.0839, 7.4442]))
      return;
    const remove = (a, b) => {
      const hits = walls.filter(
        (w) =>
          w.source === "source-svg-boundary" && near(w.a, a) && near(w.b, b),
      );
      if (hits.length !== 1) return false;
      walls.splice(walls.indexOf(hits[0]), 1);
      return true;
    };
    const head = [-51.083, 6.299],
      north = [-51.085, 8.874],
      south = [-51.086, 11.37],
      tail = [-51.088, 13.624];
    if (
      !remove(head, d.b) ||
      !remove(d.a, north) ||
      !remove(north, south) ||
      !remove(south, tail)
    )
      return;
    doors.splice(doors.indexOf(d), 1);
    const p = interpolate(south, tail, 0.381),
      q = interpolate(south, tail, 0.896);
    // A grey service door beside the gates. No confirmed indoor edge.
    walls.push(
      boundary(head, north),
      boundary(south, p),
      closed(p, q, 0x73767c),
      boundary(q, tail),
    );
    const u = [-42.156, 13.755],
      v = [-42.204, 6.207],
      r = interpolate(u, v, 0.384),
      s = interpolate(u, v, 0.575);
    if (!remove(u, v)) return;
    walls.push(boundary(u, r), closed(r, s, 0x514744), boundary(s, v));
    if (
      !fitDoor(
        walls,
        doors,
        stem + 55,
        [-49.4912, 13.6451],
        [-49.1912, 13.6491],
        tail,
        [-47.076, 13.677],
        0.058,
        0.923,
      ) ||
      !fitDoor(
        walls,
        doors,
        stem + 79,
        [-49.7498, 6.2792],
        [-49.4498, 6.2747],
        head,
        [-48.594, 6.262],
        0.063,
        0.927,
      )
    )
      return;
  } else {
    if (
      !fitDoor(
        walls,
        doors,
        stem + 5,
        [-53.4002, 2.7337],
        [-52.9002, 2.7328],
        [-54.668, 2.736],
        [-51.394, 2.73],
        0.267,
        0.662,
      ) ||
      !fitDoor(
        walls,
        doors,
        stem + 121,
        [-53.6279, 10.3069],
        [-53.128, 10.3122],
        [-54.455, 10.298],
        [-52.496, 10.319],
        0.253,
        0.846,
      )
    )
      return;
  }
  return { walls, doors };
}
const floorCache = new WeakMap();
export function withParadeFloor(f) {
  const i = f?.level - 1;
  if (
    f?.campusId !== campus ||
    ![lower, upper].includes(f.id) ||
    f.id !== [lower, upper][i] ||
    f.stromynkaMain ||
    f.buildingLevels?.[building] !== i + 1 ||
    f.source?.svgSha256 !== layers[i] ||
    f.units !== "meters" ||
    !f.walls ||
    !f.doors ||
    !f.polygons ||
    !f.transitions ||
    !f.markers
  )
    return f;
  if (floorCache.has(f)) return floorCache.get(f);
  if (
    outlines[i].some(
      ([id, key]) =>
        planOutlineKey(f.polygons.find((p) => p.id === id)) !== key,
    ) ||
    [...f.markers, ...f.transitions].some((m) =>
      branches.some((b) => b.sourceEdgeId === m.id),
    )
  )
    return f;
  const adjusted = register(f, i);
  if (!adjusted) return f;
  const links = branches.map((b) => passage(i, b));
  const result = {
    ...f,
    ...adjusted,
    stromynkaMain: true,
    markers: [...f.markers, ...links],
    transitions: [...f.transitions, ...links],
    polygons: i
      ? f.polygons
      : f.polygons.map((p) =>
          underParade.includes(p.id) ? { ...p, underParade: true } : p,
        ),
    fixedObstacles: [
      ...(f.fixedObstacles || []),
      ...(i
        ? [
            {
              areaId: gallery,
              id: upper + "-parade-wall",
              points: wellBoundary,
            },
          ]
        : [
            ...fixtures.map((o, k) => ({
              ...o,
              id: lower + "-vestibule-" + k,
            })),
            ...f.polygons
              .filter(
                (p) =>
                  underParade.includes(p.id) || p.id === lower + "-area-127",
              )
              .map((p) => ({
                areaId: p.id,
                id: p.id + "-lower-returns",
                points: p.points,
              })),
          ]),
    ],
  };
  floorCache.set(f, result);
  return result;
}

const graphCache = new WeakMap();
const checks = [
  [lo + "n1", lobby, [-49.588, 7.807]],
  [lo + "anchor", lobby, [-46.611, 9.971]],
  [lo + "door:zj", lobby, [-50.83401, 7.59442]],
  [lo + "door:yr", lobby, [-49.33787, 13.3971]],
  [lo + "door:zf", lobby, [-49.59609, 6.52692]],
  [lo + "door:zv", lobby, [-43.69347, 13.48059]],
  [gate + "door:yr", entrance, [-49.34448, 13.89705]],
  [gate + "n0", entrance, [-49.097, 15.624]],
  [hi + "n0", gallery, [-57.26, 6.481]],
  [hi + "n1", gallery, [-49.16, 6.481]],
  [hi + "anchor", gallery, [-53.243, 6.511]],
  [hi + "door:1to", gallery, [-53.14972, 2.98322]],
  [hi + "door:1ww", gallery, [-53.37526, 10.05956]],
];
const positions = new Map([
  // Neither the lower bowl of a column nor its foot is walkable.
  [lo + "n0", [-49.824, 6.817]],
  [lo + "n6", [-44.018, 13.327]],
  [gate + "n0", [-49.16, 15.381]],
  [gate + "n3", [-49.16, 20.038]],
  // n0 on the upper floor was in the former solid slab above the stair.
  [hi + "n0", [-54.52, 6.481]],
]);
export function withParadeAccess(graph) {
  if (
    graph?.campusId !== campus ||
    graph.stromynkaMain ||
    graph.units !== "meters" ||
    !graph.nodes?.length ||
    !graph.edges?.length ||
    [lower, upper].some(
      (id, i) => graph.source?.geometrySha256?.[id] !== solids[i],
    )
  )
    return graph;
  if (graphCache.has(graph)) return graphCache.get(graph);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const e = graph.edges.find((e) => e.id === "s-20:edge:932");
  if (
    e?.kind !== "door" ||
    e.sourceId !== "zj" ||
    e.from !== lo + "door:zj" ||
    nodes.get(e.to)?.areaId !== underParade[0] ||
    underParade.some((id) => graph.rooms[id]?.label !== "99") ||
    checks.some(
      ([id, area, p]) =>
        nodes.get(id)?.areaId !== area || !near(nodes.get(id).position, p),
    ) ||
    graph.edges.some((e) => branches.some((b) => e.id === b.sourceEdgeId))
  )
    return graph;
  const blocked = new Set(
    graph.nodes
      .filter(
        (n) =>
          underParade.includes(n.areaId) ||
          n.areaId === lower + "-area-127" ||
          n.id === lo + "door:zj",
      )
      .map((n) => n.id),
  );
  const links = graph.edges.map((e) =>
    e.eligible && (blocked.has(e.from) || blocked.has(e.to))
      ? { ...e, eligible: false, blockedBy: "stromynka-fire-cabinet" }
      : e,
  );
  const point = (area, suffix, position, kind = "waypoint") => {
    const id = area + "parade-" + suffix;
    const node = {
      ...nodes.get(area + "n0"),
      id,
      position,
      kind,
      walkingAdjustment: reason,
    };
    nodes.set(id, node);
    return id;
  };
  const walk = (id, ...targets) => {
    for (const to of targets) {
      const a = positions.get(id) || nodes.get(id).position,
        b = positions.get(to) || nodes.get(to).position;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      links.push({
        id: "s-20:parade:" + id.slice(5) + "/" + to.slice(5),
        from: id,
        to,
        kind: "corridor",
        bidirectional: true,
        distanceMeters: d,
        cost: d,
        sourceId: null,
        eligible: true,
        preserveShape: true,
      });
    }
  };
  const base = point(lo, "foot", foot, "stairs");
  const crossing = point(lo, "junction", [-49.842, 10.045]);
  const north = point(lo, "north", [-49.645, 8.472]);
  const south = point(lo, "south", [-49.87, 12.225]);
  walk(
    crossing,
    base,
    north,
    south,
    lo + "n2",
    lo + "anchor",
    lo + "door:zf",
    lo + "door:yr",
  );
  walk(north, lo + "n1", lo + "door:zf", base);
  walk(south, base, lo + "door:yr", lo + "door:zv");
  walk(base, lo + "n1", lo + "n2", lo + "door:zf", lo + "door:yr");
  // Pocket behind the rear pier. A point between the seats must skirt
  // the last column before it can join the central aisle.
  const behind = point(lo, "screen", [-43.472, 7.595]);
  const aisle = point(lo, "terminal", [-43.338, 9.705]);
  walk(behind, aisle);
  walk(aisle, lo + "anchor", lo + "n4");
  const gateLane = point(gate, "lane", [-49.16, 16.56]);
  const gateTurn = point(gate, "turn", [-49.16, 14.443]);
  walk(gateLane, gate + "n0", gate + "n1", gate + "door:yj", gate + "anchor");
  walk(gateTurn, gate + "n0", gate + "door:yr");
  for (const [j, b] of branches.entries()) {
    const to = point(hi, j ? "200" : "corridor", b.positions[1], "stairs");
    links.push({
      id: b.sourceEdgeId,
      from: base,
      to,
      kind: "stairs",
      bidirectional: true,
      distanceMeters: null,
      cost: 20,
      sourceId: b.sourceTransitionId,
      eligible: true,
      ...(j ? { originalSourceEdgeId: paradeEdge } : {}),
    });
    walk(to, hi + "anchor", hi + "n0", hi + (j ? "door:1ww" : "door:1to"));
  }
  const adjusted = fitWalkingSurface(
    { ...graph, nodes: [...nodes.values()], edges: links, stromynkaMain: true },
    {
      reason,
      positions,
      barriers: new Map([
        [lobby, paradeObstacles],
        [entrance, gateDetails],
        [gallery, [wellBoundary]],
      ]),
    },
  );
  graphCache.set(graph, adjusted);
  return adjusted;
}
const through = (nodes, id) =>
  nodes.some((n) => n.id === id || n.sourceNodeIds?.includes(id));
export function paradeStart(g, from, nodes, to) {
  if (
    !g.stromynkaMain ||
    from !== entrance ||
    !through([nodes[0]], gate + "door:yr")
  )
    return;
  const turn = nodes.findIndex((n) => n.floorId !== lower);
  const first = turn === -1 ? nodes : nodes.slice(0, turn);
  if (through(first, lo + "parade-foot"))
    return (
      (throughSecondFloor(g, nodes, to)
        ? "Путь на другую сторону здания идёт через 2 этаж. "
        : "") + "За турникетами поверните налево к главной лестнице"
    );
  if (through(first, lo + "door:zf"))
    return "За турникетами идите прямо в длинный коридор";
  if (first.at(-1)?.id === corridorPoint)
    return "За турникетами идите прямо. Пожарный шкаф будет слева";
}
export function paradeWalk(g, segment) {
  if (!g.stromynkaMain) return;
  const path = segment.nodes;
  const start = path[0].id;
  if (start === hi + "parade-corridor" && through(path, hi + "door:1to"))
    return "На 2 этаже поверните налево в длинный коридор";
  if (start === hi + "parade-corridor" && through(path, hi + "door:1ww"))
    return "На 2 этаже поверните направо и пересеките холл к аудитории 200";
  if (start === hi + "parade-200" && through(path, hi + "door:1ww"))
    return "На 2 этаже поверните направо к аудитории 200";
  if (start === lo + "parade-foot") {
    if (through(path, lo + "door:yr"))
      return "Внизу поверните направо к турникетам";
    if (through(path, lo + "door:zf"))
      return "Внизу поверните налево в длинный коридор";
    if (path.at(-1)?.id === corridorPoint)
      return "Внизу поверните налево к пожарному шкафу";
  }
}
export function paradeTransition(g, e, from) {
  if (!g.stromynkaMain) return {};
  const b = branches.find((r) => r.sourceEdgeId === e?.id);
  if (!b || e.sourceId !== b.sourceTransitionId || !e.eligible) return {};
  const rising = from.floorId === lower;
  if (
    (!rising && from.floorId !== upper) ||
    !near(from.position, b.positions[rising ? 0 : 1])
  )
    return {};
  const towardCorridor = b.side < 0;
  return {
    geometryStatus: reason,
    paradeSide: b.side,
    mapLabel: rising ? "↑ 2 этаж · у зеркала" : "↓ 1 этаж · у зеркала",
    arrivalLabel: rising ? "От турникетов" : "От верхнего холла",
    label: rising
      ? towardCorridor
        ? "Поднимитесь к зеркалу. На площадке развернитесь направо и поднимитесь на 2 этаж к коридору"
        : "Поднимитесь к зеркалу. На площадке развернитесь налево и поднимитесь на 2 этаж к аудитории 200"
      : towardCorridor
        ? "Спуститесь к зеркалу. На площадке поверните налево к центральному маршу и спуститесь на 1 этаж"
        : "Спуститесь к зеркалу. На площадке поверните направо к центральному маршу и спуститесь на 1 этаж",
  };
}

// A source room label 99 survives in the archive and in saved links.
// Use the telephone/fire cabinet as an approach, never as a public door.
export function paradeApproach(g, id) {
  if (
    !underParade.includes(id) ||
    g?.campusId !== campus ||
    g.rooms?.[id]?.label !== "99" ||
    g.source?.geometrySha256?.[lower] !== solids[0]
  )
    return null;
  const n = g.nodes.find((n) => n.id === corridorPoint);
  if (
    n?.kind !== "waypoint" ||
    n.areaId !== lobby ||
    n.floorId !== lower ||
    n.roomId ||
    !near(n.position, [-49.588, 7.807])
  )
    return null;
  return {
    via: stop,
    scope: "same-floor",
    building,
    physicalLevel: 1,
    corridor: {
      id: stop,
      kind: "plan-landmark-point",
      label: "Холл у пожарного шкафа",
      campusId: campus,
      building,
      physicalLevel: 1,
      floorId: lower,
      nodeId: n.id,
      position: n.position,
      endpointKind: "corridor",
    },
  };
}
export function paradeEndpoint(g, value) {
  if (
    value?.kind !== "plan-landmark-point" ||
    value.id !== stop ||
    !g.stromynkaMain
  )
    return [];
  const trusted = paradeApproach(g, underParade[0])?.corridor;
  return trusted && value.nodeId === trusted.nodeId ? [trusted] : [];
}

export const paradeReferences = [lower, upper].map((floorId, i) => ({
  id: "s20-parade-" + (i + 1),
  floorId,
  strictSourceMarkerMatch: true,
  sourceMarkerIds: branches.map((b) => b.sourceEdgeId),
  label: "Главная лестница у зеркала",
  routingPortals: branches.map(
    ({ sourceEdgeId, sourceTransitionId, positions }) => ({
      sourceEdgeId,
      sourceTransitionId,
      floorId,
      position: positions[i],
    }),
  ),
}));
export function paradeLayouts(raw) {
  const floor = withParadeFloor(raw);
  if (!floor?.stromynkaMain) return [];
  const i = floor.level - 1,
    ref = paradeReferences[i],
    area = i ? gallery : lobby;
  if (
    !ref ||
    ref.floorId !== floor.id ||
    floor.source?.svgSha256 !== layers[i] ||
    floor.buildingLevels?.[building] !== i + 1 ||
    !floor.polygons?.some((p) => p.id === area) ||
    branches.some((b) =>
      [floor.transitions, floor.markers].some((list) => {
        const candidates = list?.filter((q) => q.id === b.sourceEdgeId);
        if (candidates?.length !== 1) return true;
        const [q] = candidates;
        return (
          q.kind !== "stairs" ||
          q.sourceId !== b.sourceTransitionId ||
          q.targetFloorId !== (i ? lower : upper) ||
          !near(q.position, b.positions[i]) ||
          !near(q.targetPosition, b.positions[1 - i])
        );
      }),
    )
  )
    return [];
  const frame = {
    origin: paradePoint(i, -6.31, -3.582),
    axisU: [1, 0],
    axisV: [0, 1],
    size: [7.2, 7.164],
  };
  const uv = (x, z) => [(x + 6.31) / 7.2, (z + 3.582) / 7.164];
  const band = (x, z, X, Z) => rect(...uv(x, z), ...uv(X, Z));
  const mid = P.riseFraction - i;
  const flights = [
    {
      from: uv(-P.start, 0),
      to: uv(-P.landing, 0),
      width: 2.396,
      treadCount: P.risers,
      baseFraction: -i,
      topFraction: mid,
      approach: uv(P.foot, 0),
      sourceTransitionId: paradeEdge,
    },
    ...branches.map((b) => ({
      from: uv(-P.landing, b.side * P.side),
      to: uv(-P.end, b.side * P.side),
      width: 1.824,
      treadCount: P.risers,
      baseFraction: mid,
      topFraction: 1 - i,
      exit: uv(P.exit, b.side * P.side),
      sourceTransitionId: b.sourceEdgeId,
    })),
  ];
  const deck = band(-P.back, -3.3, -P.landing, 3.3);
  return [
    {
      ...ref,
      parade: true,
      frame,
      center: i ? paradePoint(i, 0.05, 0) : foot,
      fitAreaId: area,
      sourcePolygonIds: [area],
      physicalFloor: floor.level,
      campusId: campus,
      building,
      sourcePortals: ref.routingPortals,
      geometryCenter: paradePoint(i, -3.534, 0),
      geometryStatus: "vr-plan-approximate-height",
      geometrySource: reason,
      geometryEvidence: "strominka-001, strominka-002",
      shapeReviewStatus: "vr-plan-observed",
      dimensionsStatus: "approximate",
      existenceStatus: "vr-and-plan",
      routingStatus: "registered-transition",
      registrationStatus: "stromynka-main",
      shape: "bifurcated-return",
      sourcePhotoIds: [],
      sourcePhotos: [],
      levelRole: i ? "upper-arrival" : "lower-departure",
      note: "На площадке у зеркала центральный марш расходится на два боковых. Один выходит к длинному коридору, второй к аудитории 200. Форма по двум панорамам. Размеры приблизительные.",
      footprint: band(-P.back, -3.31, -0.81, 3.31),
      planFootprints: [
        deck,
        band(-P.landing, -1.198, -P.start, 1.198),
        ...sides.map((s) =>
          band(-P.landing, s * P.side - 0.912, -P.end, s * P.side + 0.912),
        ),
      ],
      flights,
      landings: [{ elevationFraction: mid, points: deck, railEdges: [] }],
      displayCutout: !!i,
      displayCutoutPoints: i ? well : undefined,
    },
  ];
}
export const paradeIdentity = {
  label: "Главная лестница у зеркала",
  searchAliases: [
    "парадная лестница",
    "лестница у турникетов",
    "лестница с зеркалом",
    "главная лестница",
  ],
  placeEvidence: { type: "virtual-tour-and-plan" },
};
// Both branches meet above the same landing. Keep separate graph
// anchors for drawing and choosing routes, and one result on each sheet.
export function paradeMarkers(f, markers) {
  const [layout] = paradeLayouts(f);
  if (!layout) return markers;
  const isPortal = (m) =>
    m.sourceIds?.some((k) => layout.sourceMarkerIds.includes(k));
  const points = markers.filter(isPortal);
  if (!points.length) return markers;
  const targets = [];
  for (const point of points)
    for (const t of point.targets)
      if (
        !targets.some(
          (k) => k.floorId === t.floorId && near(k.center, t.center),
        )
      )
        targets.push(t);
  const result = {
    ...points[0],
    ...paradeIdentity,
    id: "photo-stair:" + layout.id,
    layoutId: layout.id,
    center: layout.center,
    position: layout.center,
    sourceIds: [...layout.sourceMarkerIds],
    targets,
    building,
    note: layout.note,
    geometrySource: reason,
    shapeReviewStatus: layout.shapeReviewStatus,
    existenceStatus: layout.existenceStatus,
    dimensionsStatus: layout.dimensionsStatus,
    geometryEvidence: layout.geometryEvidence,
    routingStatus: layout.routingStatus,
    graphAnchors: points.map(({ id, center, position, sourceIds }) => ({
      id,
      center,
      position,
      sourceIds,
    })),
  };
  return [...markers.filter((m) => !isPortal(m)), result];
}
export function paradeRegistration(floor, id, point) {
  const i = floor?.level - 1,
    b = branches.find((b) => b.sourceEdgeId === id);
  if (!b || !near(b.positions[i], point) || floor.campusId !== campus) return;
  const [layout] = paradeLayouts(floor);
  if (layout) return { name: reason, frame: layout.frame };
}
export function paradePath(t, floor, display, rise, stack) {
  if (!display || t?.geometryStatus !== reason) return null;
  const i = floor.level - 1,
    up = t.fromFloorId === lower;
  const b = branches.find((r) => r.sourceEdgeId === t.sourceEdgeId);
  if (
    !b ||
    b.side !== t.paradeSide ||
    t.fromFloorId !== (up ? lower : upper) ||
    t.toFloorId !== (up ? upper : lower) ||
    display.floorId !== floor.id ||
    !near(up ? t.point : t.targetPoint, b.positions[0]) ||
    !near(up ? t.targetPoint : t.point, b.positions[1])
  )
    return null;
  const world = (x, z, f, y = 0.31) => {
    const [u, v] = paradePoint(i, x, z);
    return [u, y + (f - i) * rise, v];
  };
  const side = b.side * P.side,
    mid = P.riseFraction;
  const path = [
    world(P.foot, 0, 0),
    world(-P.start, 0, 0, 0.423),
    world(-P.landing, 0, mid, 0.423),
    world(-P.turn, 0, mid),
    world(-P.turn, side, mid),
    world(-P.landing, side, mid, 0.423),
    world(-P.end, side, 1, 0.423),
    world(P.exit, side, 1),
  ];
  // In stack mode align the two sheets and divide the line at the
  // common landing. No lift through the centre well, even in reverse.
  const pts = stack ? (i ? path.slice(3) : path.slice(0, 4)) : path;
  return {
    points: up ? pts : pts.reverse(),
    sourcePoint: b.positions[i],
    sourceEdgeId: b.sourceEdgeId,
    sectionAtLanding: true,
    status: reason,
    anchorAtEnd: floor.id === t.toFloorId,
  };
}
