import { knownWingGeometry, nearPortal, rect } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { gIds, gPoint, gOpenings, withG322Floor } from "./g322.js";
import { gFixtures } from "./g322-furniture.js";

const prefix = "v-78:floor-2:",
  floorId = "v-78-floor2";
const ref = {
  // Source node family, exact source anchor, positions of n0..n-1 and
  // anchor in the updated plan. Anchors finish on the room side of the door.
  H: [
    "a58",
    [-31.227, -53.94657],
    [
      [7.43, 2.77],
      [7.43, 1.91],
      [4.28, 1.48],
      [3.1, 1.42],
      [1.83, 1.32],
      [0.851, 2.49],
      [2.46, 1.27],
    ],
  ],
  K: [
    "a62",
    [-21.315, -57.38757],
    [
      [15.66, 2.66],
      [14.76, 2.82],
      [9.33, 2.65],
      [10.49, 2.73],
      [11.37, 2.63],
      [16.02, 3.8],
      [12.52, 3.76],
      [8.73, 3.75],
      [12.55, 2.72],
    ],
  ],
  A: [
    "a5h",
    [-31.45, -59.95857],
    [
      [6.37, -5.533],
      [6.58, -0.11],
      [4.04, -0.15],
      [1.76, -5.68],
      [1.74, -3.39],
      [1.68, -1.69],
      [0.41, -0.09],
      [1.83, -0.31],
    ],
  ],
  B: [
    "a68",
    [-23.385, -62.76457],
    [
      [13.77, -4.99],
      [13.74, -3.35],
      [13.75, -1.91],
      [13.73, -0.84],
      [13.52, 1.17],
      [9.26, 1.06],
      [12.59, 1.21],
    ],
  ],
  V: [
    "a6b",
    [-14.929, -63.89757],
    [
      [21.29, -4.41],
      [18.54, -4.32],
      [18.48, -0.45],
      [18.43, 2.85],
      [17.52, 2.86],
    ],
  ],
  B1: [
    "a5l",
    [-23.527, -67.82757],
    [
      [16.24, -7.12],
      [15.48, -8.92],
      [13.39, -8.93],
      [12.95, -7.37],
      [12.4, -6.69],
      [10.85, -6.21],
      [9.77, -7.82],
      [13.23, -6.01],
    ],
  ],
  G: [
    "a5o",
    [-14.25, -71.08357],
    [
      [24.23, -8.89],
      [22.36, -8.91],
      [21.21, -8.72],
      [21.18, -7.43],
      [19.71, -5.85],
      [17.94, -8.72],
      [18.2, -6.22],
      [21.33, -5.8],
    ],
  ],
};
const more = {
  H: [
    [0.85, 3.61],
    [3.99, 3.47],
    [7.54, 3.54],
    [0.885, 1.841],
  ],
  A: [
    [4.67, -5.71],
    [0.63, -5.86],
    [5.455, -5.65],
    [6.421, -4.42],
    [7.56, -0.53],
    [6.36, -2.07],
  ],
  B: [
    [14.79, -4.93],
    [15.14, -3.26],
    [14.86, -1.53],
    [15.11, -0.06],
    [15.09, 1.19],
    [8.98, -1.98],
    [10.13, -3.4],
    [9.37, -3.33],
    [13.828, -1.525],
    [13.786, -0.033],
  ],
  V: [
    [20.21, -0.57],
    [23.69, -0.39],
    [23.71, -3.85],
    [24.763, -4.009],
    [23.65, 2.91],
    [20.76, 2.96],
    [18.23, -1.88],
  ],
  B1: [
    [9.46, -8.21],
    [11.51, -7.34],
    [14.86, -5.89],
    [16.41, -5.89],
    [9.21, -7.68],
    [9.77, -6.57],
  ],
  G: [
    [18.195, -5.68],
    [18.19, -7.53],
    [17.57, -7.46],
    [19.77, -8.91],
    [22.91, -5.81],
    [24.21, -6.11],
  ],
};
const names = {
  A: "Г-322-а",
  A1: "Г-322-а1",
  B: "Г-322-б",
  B1: "Г-322-б1",
  V: "Г-322-в",
  G: "Г-322-г",
};
const id = (i) => "v-78:edge:" + i;
const links = [
  [
    15551,
    "9tq",
    "a5x",
    [-33.78182, -52.91054],
    "a58",
    [-33.11463, -53.12232],
    "entry",
  ],
  [
    15552,
    "9u6",
    "a58",
    [-26.12418, -56.40101],
    "a62",
    [-25.45894, -56.61885],
    "seam",
  ],
  [
    15569,
    "9tj",
    "a62",
    [-18.16129, -59.19136],
    "a6b",
    [-17.49637, -59.41019],
    "V",
  ],
];
const seam = {
  name: "seam",
  outer: "H",
  inner: "K",
  axis: 1,
  a: gPoint([8.29, 2.8]),
  b: gPoint([8.29, 2.8]),
};
const side = (d, inside, dist) => {
  const axis = d.axis ? [0.94373937, -0.33069019] : [-0.33069019, -0.94373937];
  return d.a.map(
    (v, i) => (v + d.b[i]) * 0.5 + (inside ? dist : -dist) * axis[i],
  );
};
const addedDoors = ["A", "B", "B1", "G"];
const doorId = (name) =>
  name === "V" ? id(15569) : "edge:" + gOpenings[name].id;
const cache = new WeakMap();

export function withG322Access(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.g322 ||
    !knownWingGeometry(graph, 2) ||
    !graph.nodes ||
    !graph.rooms ||
    !graph.edges
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const local = new Set(Object.values(gIds));
  const nodes = new Map(
    graph.nodes
      .filter((n) => n.floorId === floorId && local.has(n.areaId))
      .map((n) => [n.id, n]),
  );
  const rooms = { ...graph.rooms };
  for (const [k, label] of Object.entries(names)) {
    const r = rooms[gIds[k]];
    if (
      r?.label !== label ||
      r.floorId !== floorId ||
      r.building !== "Г" ||
      r.physicalLevel !== 3 ||
      r.entranceVia
    )
      return graph;
    rooms[gIds[k]] = { ...r, g322: k };
  }
  const positions = new Map(),
    add = [],
    edges = [];
  for (const [k, [family, anchor, points]] of Object.entries(ref)) {
    const areaId = gIds[k],
      pre = prefix + family + ":";
    if (names[k] && rooms[areaId].nodeId !== pre + "anchor") return graph;
    if (!nearPortal(nodes.get(pre + "anchor")?.position, anchor)) return graph;
    for (const [i, p] of points.entries()) {
      const n = nodes.get(pre + (i === points.length - 1 ? "anchor" : "n" + i));
      if (!n || n.areaId !== areaId || n.kind !== "waypoint") return graph;
      positions.set(n.id, gPoint(p));
    }
    for (const [i, p] of (more[k] || []).entries()) {
      const n = {
        ...nodes.get(pre + "n0"),
        id: pre + "vr-" + i,
        position: gPoint(p),
      };
      if (nodes.has(n.id)) return graph;
      add.push(n);
    }
  }
  for (const [edge, key, outer, po, inner, pi, name] of links) {
    const a = nodes.get(prefix + outer + ":door:" + key),
      b = nodes.get(prefix + inner + ":door:" + key);
    const e = graph.edges.find((e) => e.id === id(edge));
    const d = name === "seam" ? seam : gOpenings[name];
    if (
      e?.kind !== "door" ||
      !e.bidirectional ||
      a?.areaId !== gIds[d.outer] ||
      b?.areaId !== gIds[d.inner] ||
      !nearPortal(a.position, po) ||
      !nearPortal(b.position, pi) ||
      ![e.from, e.to].includes(a.id) ||
      ![e.from, e.to].includes(b.id)
    )
      return graph;
    positions.set(a.id, side(d, false, 0.35));
    positions.set(b.id, side(d, true, 0.35));
  }
  // Never attach a second entrance to a room that has gained a native
  // public or internal opening since the observation.
  const fresh = new Set(addedDoors.map((k) => gIds[k]));
  if ([...nodes.values()].some((n) => fresh.has(n.areaId) && n.kind === "door"))
    return graph;
  const doorNodes = {};
  for (const k of addedDoors) {
    const d = gOpenings[k];
    const pair = [d.outer, d.inner].map((area, i) => ({
      id: prefix + "g322:door:" + k + ":" + area,
      areaId: gIds[area],
      kind: "door",
      floorId,
      position: side(d, i, 0.25),
      building: "Г",
      physicalLevel: 3,
      sourceLevel: 2,
      roomId: null,
    }));
    if (pair.some((n) => nodes.has(n.id))) return graph;
    add.push(...pair);
    doorNodes[k] = pair.map((n) => n.id);
    edges.push({
      id: doorId(k),
      kind: "door",
      bidirectional: true,
      from: pair[0].id,
      to: pair[1].id,
      sourceId: d.id,
      eligible: true,
      cost: 0.5,
      distanceMeters: 0.5,
    });
  }

  const sourceAreas = Object.keys(ref).map((k) => gIds[k]);
  const active = new Set(sourceAreas);
  const allNodes = graph.nodes
    .concat(add)
    .map((n) =>
      active.has(n.areaId)
        ? {
            ...n,
            building: "Г",
            physicalLevel: 3,
            ...(n.id.endsWith(":door:9u6") ? { kind: "waypoint" } : {}),
          }
        : n,
    );
  const existing = new Set();
  const pairKey = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
  const original = graph.edges.map((e) => {
    if (nodes.has(e.from) && nodes.has(e.to))
      existing.add(pairKey(e.from, e.to));
    return e.id === id(15552)
      ? { ...e, kind: "corridor", formerKind: "door", preserveShape: true }
      : e;
  });
  for (const n of add) positions.set(n.id, n.position);
  const obstacles = new Map([[gIds.out, []]]);
  const walking = [];
  for (const a of sourceAreas) {
    const ns = allNodes.filter((n) => n.areaId === a);
    if (ns.some((n) => !positions.has(n.id))) return graph;
    // Require some breathing room at corners, even if a diagonal
    // technically misses the last edge of a chair. Pin rejection and
    // rendering still use the real outlines. This is not a survey of widths.
    const margin = 0.2;
    const k = Object.keys(ref).find((k) => gIds[k] === a);
    obstacles.set(
      a,
      gFixtures[k].map(({ u, v, x, z }) =>
        rect(u - margin, v - margin, x + margin, z + margin).map(gPoint),
      ),
    );
    // In the room itself all approved points lie in a convex strip inside
    // the window piers. Check full segments, not just endpoint membership.
    for (const [i, n] of ns.entries())
      for (const m of ns.slice(i + 1)) {
        const key = pairKey(n.id, m.id);
        if (existing.has(key)) continue;
        const [x, z] = positions.get(n.id),
          [u, v] = positions.get(m.id);
        const d = Math.hypot(u - x, v - z);
        if (d < 0.04 || d > 6.25) continue;
        walking.push({
          id: "v-78:g322:walk:" + key,
          from: n.id,
          to: m.id,
          kind: "corridor",
          bidirectional: true,
          distanceMeters: d,
          cost: d,
          eligible: true,
          sourceId: null,
          preserveShape: true,
        });
      }
  }
  const inner = graph.innerApproaches || { links: {}, exits: {} };
  const access = { links: { ...inner.links }, exits: { ...inner.exits } };
  for (const [via, child] of [
    ["B", "B1"],
    ["V", "G"],
  ]) {
    const outer = gIds[via];
    const ends =
      via === "B"
        ? doorNodes.B
        : [prefix + "a62:door:9tj", prefix + "a6b:door:9tj"];
    // A trip from the outer laboratory to its own rear section starts just
    // inside the numbered entry. Showing only the last half metre would
    // omit the aisle and both turns around the benches.
    rooms[outer] = {
      ...rooms[outer],
      nodeId: ends[1],
      sharedEntranceHall: true,
    };
    rooms[gIds[child]] = {
      ...rooms[gIds[child]],
      entranceVia: outer,
      entranceEdge: doorId(child),
    };
    access.exits[outer] = {
      nodes: ends,
      edge: doorId(via),
      inner: outer,
      outer: gIds.K,
    };
    access.links[gIds[child]] = {
      entranceEdge: doorId(child),
      entranceVia: outer,
      door: outer,
      outerEdge: doorId(via),
    };
  }
  const knownCount = original.length + edges.length;
  const view = fitWalkingSurface(
    {
      ...graph,
      rooms,
      nodes: allNodes,
      edges: original.concat(edges, walking),
      innerApproaches: access,
    },
    { positions, barriers: obstacles, reason: "g322-plan-and-panorama" },
  );
  // Do not retain rejected candidate walks. Rejected *source* paths stay
  // inspectable and keep their original identifiers and closure state.
  view.edges = view.edges.filter((e, i) => i < knownCount || e.eligible);
  view.g322 = true;
  cache.set(graph, view);
  return view;
}

export function g322Options(graph, options) {
  if (!graph.g322) return options;
  for (const list of [options.floors, options.walkingFloors]) {
    const f = list?.find((f) => f.id === floorId);
    if (f && !withG322Floor(f)?.g322)
      return {
        ...options,
        blockedEdgeIds: [
          ...new Set([
            ...(options.blockedEdgeIds || []),
            ...links.map(([i]) => id(i)),
            ...addedDoors.map(doorId),
          ]),
        ],
      };
  }
  return options;
}

export function g322Landmark(room) {
  // Use the nearest verified *outer* door of this room only. An isolated
  // endpoint must never lead to a sibling classroom instead.
  const via = { A1: "A", B1: "B", G: "V" }[room.g322];
  return via
    ? {
        via: gIds[via],
        edge: doorId(via),
        building: "Г",
        physicalLevel: 3,
        scope: "same-floor",
      }
    : null;
}

// Preserve door order at both turns of the L-shaped aisle. The generic
// 2 m look-ahead conflates a turn after the doorway with turning into it,
// and can hide the second corner on the return trip (less than 4 m).
export function g322Directions(
  graph,
  { nodes, points, floorId: floor },
  steps,
) {
  if (!graph.g322 || floor !== floorId) return;
  const at = (suffix) => nodes.findIndex((n) => n.id === prefix + suffix);
  const order = (step) => points.indexOf(step.position);
  const cue = (i, text, direction) =>
    steps.push({
      kind: direction ? "turn" : "walk",
      ...(direction ? { direction } : { environment: "indoor" }),
      floorId,
      position: points[i],
      text,
    });
  const outer = at("a5x:door:9tq"),
    inner = at("a58:door:9tq");
  if (outer >= 0 && inner >= 0 && Math.abs(outer - inner) === 1) {
    const turn = steps.find(
      (s) => s.kind === "turn" && [outer, inner].includes(order(s)),
    );
    if (outer < inner) {
      const onward = nodes.some((n) => n.areaId === gIds.K)
        ? " Идите вдоль окон."
        : nodes.at(-1)?.areaId === gIds.A
          ? " Первая стеклянная дверь слева."
          : "";
      const text = turn
        ? turn.text + " и войдите в блок Г-322 через тёмную дверь"
        : "Пройдите через тёмную дверь блока Г-322";
      if (turn) turn.text = text + "." + onward;
      else cue(outer, text + "." + onward);
    } else if (turn)
      turn.text =
        "Выйдите через тёмную дверь и " + turn.text.toLocaleLowerCase("ru");
    else cue(inner, "Через тёмную дверь выйдите в коридор корпуса Г");
  }
  const v = at("a6b:door:9tj"),
    k = at("a62:door:9tj"),
    near = at("a6b:n3"),
    far = at("a6b:n1");
  const rear = at("g322:door:G:V");
  if ([v, near, far, rear].every((i) => i >= 0)) {
    const inbound = near < far,
      fromK = k === v - 1 && k >= 0;
    // Only the known bend sequence. A pin inside the aisle may join
    // another node or approach a doorway from the far side.
    if (
      inbound
        ? v < near && near < far && far < rear
        : rear < far && far < near && near < v
    ) {
      const a = Math.min(k >= 0 ? k : v, v, rear),
        b = Math.max(v, k, rear);
      for (let i = steps.length - 1; i >= 0; i--) {
        const s = steps[i],
          j = order(s);
        if (
          j >= a &&
          j <= b &&
          (s.kind === "turn" ||
            (s.kind === "walk" && s.environment === "indoor"))
        )
          steps.splice(i, 1);
      }
      if (inbound) {
        if (fromK) cue(k, "Пройдите прямо через стеклянную дверь Г-322-в");
        cue(near, "После двери поверните налево вдоль вытяжных шкафов", "left");
        cue(
          far,
          "За столами поверните направо к проёму в стеклянной перегородке",
          "right",
        );
      } else {
        cue(rear, "В Г-322-в поверните направо к вытяжным шкафам", "right");
        cue(far, "Перед шкафами поверните налево к окнам", "left");
        cue(
          near,
          k >= 0
            ? "Поверните направо и выйдите в коридор вдоль окон"
            : "Поверните направо к двери Г-322-в",
          "right",
        );
      }
    }
  }
  const b = at("g322:door:B:B"),
    back = at("g322:door:B1:B");
  if (b >= 0 && back > b) {
    const step = steps.find(
      (s) =>
        (s.kind === "turn" || s.environment === "indoor") &&
        Math.abs(order(s) - b) <= 1,
    );
    if (step && step.text.includes("войдите в Г-322-б"))
      step.text += ". Пройдите между столами и голубыми кушетками";
  }
  steps.sort((a, b) => order(a) - order(b));
}
