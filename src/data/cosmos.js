// The glass pattern and the number on the corridor side are stronger
// evidence than the two interchanged scene titles. See cosmos-fit.json.
import survey from "./cosmos-portals.json" with { type: "json" };
import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingPlan,
  knownWingGeometry,
  nearPortal,
  rect,
  toPlan,
  toLocal,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { segmentCrossesSurveyInterior } from "./survey-routing.js";

export const cosmosFrame = {
  origin: [183.653, -41.5276],
  axisU: [0.94832232, 0.31730865],
  axisV: [-0.31730865, 0.94832232],
  size: [1, 1],
};
export const cosmosPoint = (p) => toPlan(cosmosFrame, p);
export const cosmosLocal = (p) => toLocal(cosmosFrame, p);
export const cosmosHall = "v-78--floor-3--css";
export const cosmosLabel = "Холл Космоцентра";
const room = (k) =>
  k.startsWith("#") ? "v-78-floor3-area-" + k.slice(1) : "v-78--floor-3--" + k;
const floorId = "v-78-floor3",
  prefix = "v-78:floor-3:",
  reason = "cosmos-hall";
const rooms = [
  ["css", "Холл космоцента", "3d6907ee", "cu2"],
  ["cs6", "Б-420", "238afdfb", "ctg"],
  ["csj", "Б-421", "0f035d72", "ctt"],
  ["csv", "Б-422", "071ca046", "cu5"],
  ["cse", "Б-423", "70154970", "cto"],
  ["csm", "Б-424", "0db7d466", "ctw"],
  ["ct1", "Б-425", "9a44f796", "cub"],
  ["#82", null, "f1b22674", "ctl"],
  ["#107", null, "0c70ecf9", "cua"],
];
export const cosmosLabs = rooms
  .slice(1, 7)
  .map(([key, label]) => ({ id: room(key), label }));
const assigned = Object.fromEntries(
  rooms.map(([k, , , cell]) => [cell, room(k)]),
);
const marker = (n) => floorId + "-door-" + n;
const edge = (n) => "v-78:edge:" + n;
const { portals } = survey;
// Boxes enclose both a worktop and its stool. No route relies on a
// movable chair being tucked underneath a table.
export const cosmosFixtures = [];
function block(cell, type, x, z, u, v, count = 1, angle = 0) {
  const areaId = assigned[cell];
  cosmosFixtures.push({
    areaId,
    cell,
    type,
    x,
    z,
    u,
    v,
    count,
    angle,
    source: reason,
    points: rect(x, z, u, v).map(cosmosPoint),
  });
}
block("cu2", "seats", -3.76, 1.57, 1.52, 3.83, 9);
block("cu2", "desk", -2.54, 0.83, 0.44, 1.46);
block("cu2", "console", -3.95, -3.74, -3.1, -3.02);
block("cu2", "projection", -2.52, -4, 0.57, -3.88);
block("cua", "column", -13.72, -0.32, -13.3, 0.1);
for (const [x, a, b] of [
  [-4.2, -1.69, 1.43],
  [4.29, -1.23, 1.71],
]) {
  // A dot beside the plinth can still be below the sloping brace.
  // Reserve the low part of each beam in the headroom envelope.
  block("cu2", "base", x - 0.17, b - 1.11, x + 0.17, b + 0.012);
  block("cu2", "buttress", x - 0.14, a - 0.005, x + 0.14, a + 0.84);
}
// The axis along a row of instruments need not follow the windows.
// In Б-423, for example, the bench extends from the cupboard to the radiator.
const turn = Math.PI / 2;
for (const [cell, x, z, u, v] of [
  ["ctg", -12.63, -6.42, -4.43, -1.97],
  ["cu5", 4.55, -6.17, 12.61, -1.46],
  ["cto", 4.57, 1.97, 12.21, 7.99],
  ["cub", -12.35, 1.71, -4.5, 7.82],
]) {
  const top = cell === "ctg" || cell === "cu5";
  const long = !top;
  const lo = top ? z : v * -1,
    hi = top ? v : z * -1;
  const row = (i, j, a, b, count, angle) =>
    block(cell, "bench", i, top ? a : -b, j, top ? b : -a, count, angle);
  row(x, x + 1.04, lo + 0.21, hi - 0.61, long ? 4 : 3, turn);
  row(u - 1.04, u, lo + 0.21, hi - 0.71, long ? 4 : 3, -turn);
  const mid = (x + u) / 2;
  row(mid - 0.95, mid + 0.95, lo + 0.52, hi - 0.97, long ? 4 : 3, 0);
}
block("ctw", "bench", -4.01, 4.31, -2.97, 7.86, 3, turn);
block("ctw", "bench", -2.81, 7.01, 3.83, 8, 5, Math.PI);
block("ctw", "bench", -2.8, 4.31, 1.34, 5.38, 4, 0);
block("ctw", "rack", 3.48, 4.35, 4.05, 5.19);
block("cto", "rack", 11.64, 1.92, 12.29, 2.52);
block("cu5", "case", 5.91, -6.32, 6.82, -5.56);

const cache = new WeakMap();
const match = (w, [a, b]) => nearPortal(w.a, a) && nearPortal(w.b, b);
export function withCosmosFloor(f) {
  if (
    f?.id !== floorId ||
    f.cosmos ||
    !knownWingPlan(f) ||
    !f.walls ||
    !f.doors ||
    !f.polygons
  )
    return f;
  if (cache.has(f)) return cache.get(f);
  const members = new Map();
  for (const [key, label, hash] of rooms) {
    const p = f.polygons.find((a) => a.id === room(key));
    if (!p || (p.label ?? null) !== label || planOutlineKey(p) !== hash)
      return f;
    members.set(p, key);
  }
  const marked = new Map();
  for (const [type, segments] of Object.entries(survey.walls)) {
    for (const line of segments) {
      const selected = f.walls.filter((w) => match(w, line));
      if (selected.length !== 1 || selected[0].source !== "source-svg-boundary")
        return f;
      marked.set(selected[0], type);
    }
  }
  const moved = new Map(survey.shift.map(({ a, b }) => [String(a), b]));
  const cues = new Map();
  for (const patch of portals) {
    const doors = f.doors.filter((d) => d.id === marker(patch.id));
    if (doors.length !== 1 || !match(doors[0], patch.before)) return f;
    const d = doors[0];
    cues.set(d, patch);
    if (!["open", "sealed"].includes(patch.role)) {
      // One edge of 103 is rounded to a different tenth of a millimetre
      // in the source wall and the source doorway. Bind the actual wall end.
      for (const [i, p] of [d.a, d.b].entries()) {
        const ends = [...marked.keys()]
          .flatMap((w) => [w.a, w.b])
          .filter((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.00015);
        if (ends.length !== 1) return f;
        moved.set(String(ends[0]), patch.after[i]);
      }
    }
  }
  const update = (q) => moved.get(String(q)) || q;
  const walls = f.walls
    .filter((w) => marked.get(w) !== "drop")
    .map((w) =>
      marked.has(w)
        ? { ...w, a: update(w.a), b: update(w.b), cosmosSide: marked.get(w) }
        : w,
    );
  const doors = [];
  for (const d of f.doors) {
    const patch = cues.get(d);
    if (!patch) {
      doors.push(d);
      continue;
    }
    if (patch.role === "sealed") {
      walls.push({ a: d.a, b: d.b, confidence: "observed", source: reason });
      continue;
    }
    doors.push({
      ...d,
      a: patch.after[0],
      b: patch.after[1],
      cosmosDoor: patch.role,
      gFrame: true,
    });
  }
  const polygons = f.polygons.map((p) => {
    if (!members.has(p)) return p;
    const points = p.points
      .map(update)
      .filter((v, i, a) => !nearPortal(v, a[(i + 1) % a.length]));
    return {
      ...p,
      points,
      cosmos: !members.get(p).startsWith("#") && members.get(p) !== "csj",
      ...(p.id === cosmosHall
        ? {
            label: cosmosLabel,
            building: "Б",
            physicalLevel: 4,
            sharedEntranceHall: true,
          }
        : {}),
    };
  });
  const result = {
    ...f,
    walls,
    doors,
    polygons,
    cosmos: true,
    fixedObstacles: [...(f.fixedObstacles || []), ...cosmosFixtures],
  };
  cache.set(f, result);
  return result;
}

// Preserve the original point IDs and all confirmed links between areas.
// These turns are needed for manual positions as well as room-to-room trips.
const approaches = {
  cu2: [
    [-11.26, 0.01],
    [-9.65, 0.21],
    [-12.22, 0.66],
    [3.25, -2.85],
    [-4.72, -0.16],
    [-3.65, -0.61],
    [1.75, -1.23],
    [-1.95, 0.1],
    [-1.15, 0.19],
    [0.03, -0.52],
    [0.71, -0.25],
    [2.13, -0.25],
    [-3.25, 0.78],
    [3.71, 0.14],
    [-2.72, -2.67],
    [2.45, 1.54],
    [5.41, 0.03],
    [12.1, -0.31],
    [11.27, 0.28],
    [0, 0],
  ],
  cua: [
    [-16.38, -0.7],
    [-13.84, -1.25],
    [-14.99, -0.67],
    [-17.71, 0.69],
    [-14.1, 0.45],
    [-15.23, -0.67],
  ],
  ctg: [
    [-10.89, -4.24],
    [-6.08, -5.75],
    [-6.76, -4.85],
    [-11.26, -2.14],
    [-6.58, -3.11],
    [-6.78, -2.59],
  ],
  cub: [
    [-10.76, 2.65],
    [-6.02, 2.18],
    [-10.57, 4.78],
    [-6.46, 5.63],
    [-6.71, 4.05],
    [-10.8, 6.69],
    [-10.65, 2.12],
  ],
  cu5: [
    [10.97, -5.36],
    [6.68, -3.65],
    [10.23, -4.24],
    [6.32, -2.13],
    [11.31, -1.68],
    [6.78, -2.08],
  ],
  cto: [
    [10.98, 2.23],
    [10.19, 3.71],
    [10.69, 3.43],
    [6.8, 5.08],
    [6.19, 5.71],
    [10.71, 5.07],
    [6.49, 7.39],
    [10.64, 2.87],
  ],
  ctw: [
    [-2.12, 6.26],
    [3.04, 4.81],
    [0.17, 6.16],
    [-2.34, 6.55],
    [1.9, 6.28],
    [2.56, 5.91],
  ],
};
const extras = {
  cu2: [
    [-4.7, 0.3],
    [-3.6, 0.27],
    [2.68, 0.64],
    [3.59, -0.57],
    [4.74, -0.49],
    [3.11, 2.67],
  ],
  cua: [
    [-13.06, -0.73],
    [-13.02, 0.58],
    [-14.26, -0.77],
    [-14.37, 0.37],
  ],
  ctg: [
    [-10.72, -2.25],
    [-7.39, -2.28],
    [-9.81, -2.28],
    [-6.19, -2.25],
    [-10.62, -6.34],
    [-6.62, -6.34],
  ],
  cub: [
    [-10.34, 2.21],
    [-7.12, 2.25],
    [-6.34, 2.23],
    [-10.36, 7.78],
    [-8.44, 7.78],
    [-6.51, 7.78],
  ],
  cu5: [
    [10.78, -1.87],
    [7.21, -1.91],
    [9.81, -1.91],
    [10.54, -6.01],
    [7.28, -6.08],
  ],
  cto: [
    [6.37, 2.51],
    [7.17, 2.44],
    [9.97, 2.37],
    [6.32, 8.08],
    [8.36, 7.91],
    [10.26, 7.91],
  ],
  ctw: [
    [2.24, 5.77],
    [1.62, 6.27],
  ],
};
const graphCache = new WeakMap();
export function withCosmosAccess(g) {
  if (
    g?.campusId !== "v-78" ||
    g.cosmos ||
    !knownWingGeometry(g, 3) ||
    !g.nodes ||
    !g.rooms ||
    !g.edges
  )
    return g;
  if (graphCache.has(g)) return graphCache.get(g);
  const source = new Map(
    g.nodes.filter((n) => n.floorId === floorId).map((n) => [n.id, n]),
  );
  const positions = new Map(),
    retired = new Set(),
    barriers = new Map();
  for (const [k, label, , cell] of rooms) {
    const id = room(k);
    const b = g.rooms[id];
    const anchor = prefix + cell + ":anchor";
    if (
      source.get(anchor)?.areaId !== id ||
      (!k.startsWith("#") &&
        (b?.nodeId !== anchor ||
          b.label !== label ||
          b.floorId !== floorId ||
          b.kind !== (k === "css" ? "hall" : "room")))
    )
      return g;
    barriers.set(id, []);
  }
  for (const p of portals) {
    const e = g.edges.find((e) => e.id === edge(p.edge));
    if (
      e?.kind !== "door" ||
      !e.eligible ||
      !e.bidirectional ||
      e.sourceId !== p.door
    )
      return g;
    for (const [j, id] of [e.from, e.to].entries()) {
      const cell = p.cells[j],
        n = source.get(id);
      if (
        n?.kind !== "door" ||
        n.areaId !== assigned[cell] ||
        id !== prefix + cell + ":door:" + p.door ||
        !nearPortal(n.position, p.source[j])
      )
        return g;
      if (p.role === "sealed") {
        retired.add(id);
        if (cell === "cto") positions.set(id, cosmosPoint([10.8, 6.92]));
      } else positions.set(id, p.positions[j]);
    }
  }
  for (const [cell, list] of Object.entries(approaches)) {
    for (const [i, p] of list.entries()) {
      const id =
        prefix + cell + ":" + (i === list.length - 1 ? "anchor" : "n" + i);
      if (source.get(id)?.areaId !== assigned[cell]) return g;
      positions.set(id, cosmosPoint(p));
    }
  }
  for (const { areaId, x, z, u, v } of cosmosFixtures) {
    const margin = 0.14;
    barriers
      .get(areaId)
      .push(
        rect(x - margin, z - margin, u + margin, v + margin).map(cosmosPoint),
      );
  }
  // The cross hall is concave. Do not straighten diagonal walks through
  // the corners of its four glazed rooms.
  const limits = [
    [-13, -5, -4.04, -1.54],
    [-13, 1.26, -4.13, 5],
    [4.07, 1.52, 13, 5],
  ];
  const sides = limits.map((r) => rect(...r).map(cosmosPoint));
  sides.push(
    [
      [4.13, -5],
      [13.07, -5],
      [13.07, -0.866],
      [4.13, -1.099],
    ].map(cosmosPoint),
  );
  barriers.get(cosmosHall).push(...sides);
  const nodes = g.nodes.map((n) => {
    if (retired.has(n.id)) return { ...n, kind: "waypoint" };
    if (n.areaId === cosmosHall)
      return { ...n, building: "Б", physicalLevel: 4 };
    return n;
  });
  for (const [cell, pts] of Object.entries(extras)) {
    for (const [i, p] of pts.entries()) {
      const id = prefix + cell + ":cosmos:" + i;
      const n = source.get(prefix + cell + ":n0");
      if (!n || source.has(id)) return g;
      const position = cosmosPoint(p);
      nodes.push({ ...n, id, position, building: "Б", physicalLevel: 4 });
      positions.set(id, position);
    }
  }
  const original = g.edges.map((e) =>
    e.id === edge(19650) ? { ...e, eligible: false, blockedBy: reason } : e,
  );
  const pair = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
  const used = new Set(
    original
      .filter((e) => e.from.startsWith(prefix) && e.to.startsWith(prefix))
      .map((e) => pair(e.from, e.to)),
  );
  const walks = [];
  for (const cell of Object.keys(approaches)) {
    const group = nodes.filter((n) => n.areaId === assigned[cell]);
    for (const [i, n] of group.entries()) {
      for (const m of group.slice(i + 1)) {
        const key = pair(n.id, m.id);
        if (used.has(key)) continue;
        const a = positions.get(n.id) || n.position,
          b = positions.get(m.id) || m.position;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d < 0.085 || d > (cell === "cu2" ? 6 : 4.7)) continue;
        if (
          barriers
            .get(n.areaId)
            .some((p) => segmentCrossesSurveyInterior(a, b, p))
        )
          continue;
        walks.push({
          id: "v-78:cosmos:" + key,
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
  }
  const result = fitWalkingSurface(
    {
      ...g,
      cosmos: true,
      nodes,
      edges: original.concat(walks),
      rooms: {
        ...g.rooms,
        ...Object.fromEntries(
          cosmosLabs.map(({ id }) => [id, { ...g.rooms[id], cosmos: true }]),
        ),
        [cosmosHall]: {
          ...g.rooms[cosmosHall],
          building: "Б",
          physicalLevel: 4,
          label: cosmosLabel,
          cosmosCentre: true,
        },
      },
    },
    { positions, reason, barriers },
  );
  graphCache.set(g, result);
  return result;
}
export function cosmosOptions(graph, options) {
  if (graph.cosmos)
    for (const floors of [options.floors, options.walkingFloors]) {
      const f = floors?.find((f) => f.id === floorId);
      if (f && !withCosmosFloor(f)?.cosmos)
        return {
          ...options,
          blockedEdgeIds: [
            ...new Set([
              ...(options.blockedEdgeIds || []),
              ...portals.map((p) => edge(p.edge)),
            ]),
          ],
        };
    }
  return options;
}

const descriptions = [
  "стеклянная дверь с волнами",
  "белая дверь со стороны экрана",
  "стекло с вертикальными полосами",
  "дверь с ромбами в холле Космоцентра",
  "белая дверь за креслами",
  "стеклянная дверь с точками",
];
export function cosmosArrival(graph, id) {
  if (!graph.cosmos) return;
  if (id === cosmosHall)
    return cosmosLabel + " · у кресел между наклонными опорами";
  const i = cosmosLabs.findIndex((a) => a.id === id);
  if (i >= 0) return cosmosLabs[i].label + " · " + descriptions[i];
}
export function cosmosDirections(graph, segment, steps) {
  if (!graph.cosmos || segment.floorId !== floorId) return;
  const ns = segment.nodes;
  if (!ns.some((n) => n.areaId === cosmosHall)) return;
  for (const [idx, n] of ns.entries()) {
    if (idx === 0 || idx === ns.length - 1 || n.areaId !== cosmosHall) continue;
    const dark = n.id === prefix + "cu2:door:cls";
    if (!dark && n.id !== prefix + "cu2:door:clm") continue;
    const into = ns[idx - 1].areaId !== cosmosHall;
    if (!into && ns[idx + 1].areaId === cosmosHall) continue;
    const tip = into
      ? dark
        ? "Войдите в холл Космоцентра через тёмную дверь"
        : "Пройдите мимо белой колонны в холл Космоцентра"
      : dark
        ? "Выйдите из холла через тёмную дверь у Б-422"
        : "Выйдите из холла мимо белой колонны у Б-425";
    const p = segment.points[idx];
    const step = steps.find(
      (s) =>
        s.kind === "turn" &&
        Math.abs(segment.points.indexOf(s.position) - idx) <= 1,
    );
    if (step) step.text = tip + ". " + step.text;
    else
      steps.push({
        kind: "walk",
        floorId,
        environment: "indoor",
        position: p,
        text: tip,
      });
  }
  steps.sort(
    (a, b) =>
      segment.points.indexOf(a.position) - segment.points.indexOf(b.position),
  );
}
