// The existing photo-based model at doors 20 and 33 shows seven short
// treads before reaching one of the two stair markers for К-7 and К-8.
// The treads are part of plan 1, not two extra graph transitions.
import { pointInLocationPolygon as inside } from "../location.js";
import { planOutlineKey } from "./plan-guard.js";
import { nearPortal as same, rect } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

export const kStep = {
  foot: 25.823,
  head: 27.545,
  fraction: 0.2,
  half: 1.071,
  count: 7,
};
const floorId = "v-86-floor1",
  gallery = floorId + "-area-32";
const key = "v-86:floor-3:",
  edge = (i) => "v-86:edge:" + i;
export const kApproaches = [
  {
    z: 37.0206,
    door: 33,
    jambs: [
      [25.734, 36.8206],
      [25.7341, 37.2206],
    ],
    portal: [28.7925, 33.3345],
    areaId: floorId + "-area-11",
    outline: "de954c08",
    prefix: key + "2mw:",
    suffix: "2gd",
    node: "2yq",
    entry: 2583,
    step: 5797,
    ref: "tr-P_2zwpVGu",
    target: [28.8605, 29.5055],
    walk: 6612,
    panels: [31.381, 31.43],
    lo: 32.9,
    hi: 40.86,
    name: "со стороны главного входа",
  },
  {
    z: 23.6205,
    door: 20,
    jambs: [
      [25.7317, 23.2205],
      [25.7323, 24.0205],
    ],
    portal: [28.4405, 24.0335],
    areaId: floorId + "-area-15",
    outline: "ac5201e6",
    prefix: key + "2n0:",
    suffix: "2g0",
    node: "2yt",
    entry: 2590,
    step: 5799,
    ref: "tr-4rGgVUgwQ",
    target: [25.5445, 29.5055],
    walk: 6670,
    panels: [31.268, 31.793],
    lo: 18.34,
    hi: 25.395,
    name: "со стороны К-113",
  },
];
const { foot, head, fraction, half } = kStep;
function furniture({ z, lo, hi, areaId, panels }) {
  const blocks = [];
  function add(x, b, u, d, role) {
    blocks.push({
      areaId,
      role,
      source: "k-short-run",
      points: rect(x, b, u, d),
    });
  }
  for (const side of [-1, 1]) {
    const h = z + side * 1.038;
    add(foot - 0.004, h - 0.061, head + 0.04, h + 0.061, "rail");
    const [start, end] = side < 0 ? [lo, z - half] : [z + half, hi];
    add(25.816, start, 25.932, end, "rail");
    const m = (start + end) / 2,
      w = Math.min(0.67, (end - start - 0.1) / 2);
    const x = panels[side < 0 ? 0 : 1];
    add(x - 0.074, m - w, x + 0.074, m + w, "panel");
  }
  return blocks;
}

export function approachFloor(f) {
  if (f.id !== floorId || !f.doors || !f.walls || f.kApproaches) return f;
  const areas = [];
  for (const a of kApproaches) {
    const area = f.polygons.find((p) => p.id === a.areaId);
    const d = f.doors.filter((d) => d.id === floorId + "-door-" + a.door);
    const t = f.transitions.filter((t) => t.id === edge(a.step));
    if (
      planOutlineKey(area) !== a.outline ||
      planOutlineKey(f.polygons.find((p) => p.id === gallery)) !== "613ba607" ||
      d.length !== 1 ||
      !same(d[0].a, a.jambs[0]) ||
      !same(d[0].b, a.jambs[1]) ||
      t.length !== 1 ||
      t[0].kind !== "stairs" ||
      t[0].sourceId !== a.ref ||
      t[0].targetFloorId !== "v-86-floor2" ||
      !same(t[0].position, a.portal) ||
      !same(t[0].targetPosition, a.target)
    )
      return f;
    areas.push({ id: a.areaId, z: a.z, points: area.points });
  }
  return {
    ...f,
    kApproaches: areas,
    fixedObstacles: [...f.fixedObstacles, ...kApproaches.flatMap(furniture)],
  };
}

export function approachLevel([x, z], center) {
  if (Math.abs(z - center) > half) return fraction;
  return fraction * Math.max(0, Math.min(1, (x - foot) / (head - foot)));
}
export function approachHeight(p, f) {
  if (
    !f?.kApproaches ||
    p[0] < 25.72 ||
    p[0] > 32 ||
    p[1] < 17.55 ||
    p[1] > 41.6
  )
    return 0;
  const a = f.kApproaches.find((r) => inside(p, r));
  return a ? approachLevel(p, a.z) : 0;
}
const doorway = (a) => a.prefix + "door:" + a.suffix;
const stair = (a) => a.prefix + "portal:" + a.node;
const crown = (a) => a.prefix + "top";
const apron = (a) => a.prefix + "apron";

export function approachGraph(g) {
  if (
    g.kApproaches ||
    g.source?.geometrySha256?.["v-86-floor2"] !==
      "e0c7714857c34f463c737be381330fbb66f48c99d360ef5a0aadc4b93303fc7b"
  )
    return g;
  const ns = new Map(g.nodes.map((n) => [n.id, n]));
  const links = new Map(g.edges.map((e) => [e.id, e]));
  const extra = [],
    newEdges = [],
    positions = new Map(),
    barriers = new Map(),
    removed = new Set();
  const walk = (a, b, via = null) => {
    const p = positions.get(a) || ns.get(a).position,
      q = positions.get(b) || ns.get(b).position;
    const cost = Math.hypot(p[0] - q[0], p[1] - q[1]);
    newEdges.push({
      id: "v-86:k-step:" + newEdges.length,
      from: a,
      to: b,
      kind: "corridor",
      bidirectional: true,
      cost,
      distanceMeters: cost,
      sourceId: null,
      eligible: true,
      preserveShape: true,
      ...(via ? { originalSourceEdgeId: via } : {}),
    });
  };
  for (const a of kApproaches) {
    const d = ns.get(doorway(a)),
      p = ns.get(stair(a)),
      entry = links.get(edge(a.entry)),
      portal = links.get(edge(a.step)),
      direct = links.get(edge(a.walk));
    if (
      [entry, portal, direct].some((e) => !e?.eligible || !e.bidirectional) ||
      !d ||
      !p ||
      d.kind !== "door" ||
      p.kind !== "stairs" ||
      d.areaId !== a.areaId ||
      p.areaId !== a.areaId ||
      entry.kind !== "door" ||
      entry.from !== d.id ||
      entry.to !== key + "2nh:door:" + a.suffix ||
      !same(p.position, a.portal) ||
      Math.hypot(d.position[0] - 25.983, d.position[1] - a.z) > 0.002 ||
      portal.kind !== "stairs" ||
      portal.from !== p.id ||
      portal.sourceId !== a.ref ||
      !same(ns.get(portal.to)?.position, a.target) ||
      direct.kind !== "corridor" ||
      direct.from !== d.id ||
      direct.to !== p.id ||
      ns.has(crown(a)) ||
      ns.has(apron(a))
    )
      return g;
    if (
      ns.get(a.prefix + "n0")?.areaId !== a.areaId ||
      ns.get(entry.to)?.areaId !== gallery
    )
      return g;
    const node = (id, x, z = a.z) => {
      const n = {
        ...ns.get(a.prefix + "n0"),
        id,
        position: [x, z],
        walkingAdjustment: "k-short-run",
      };
      extra.push(n);
      ns.set(id, n);
    };
    node(crown(a), head);
    node(apron(a), 28.038);
    const blocks = furniture(a).map((f) => f.points);
    barriers.set(a.areaId, blocks);
    // Move the one waypoint on a tread onto the deck. Other sources
    // remain reachable around the top rather than through a balustrade.
    if (a.door === 20) {
      const id = a.prefix + "n5";
      if (!same(ns.get(id)?.position, [26.9995, 23.8945])) return g;
      positions.set(id, [28.16, 24.285]);
      node(a.prefix + "corner", 28.142, 25.312);
      if (
        ns.get(a.prefix + "n8")?.areaId !== a.areaId ||
        !links.get(edge(607))?.eligible
      )
        return g;
      walk(id, a.prefix + "corner", edge(607));
      walk(a.prefix + "corner", a.prefix + "n8", edge(607));
    }
    walk(d.id, crown(a));
    walk(crown(a), apron(a));
    // Reattach the same original choices beyond the top. Keeping the
    // source ID on each branch respects closures supplied by the caller.
    for (const e of g.edges) {
      if (
        e.kind !== "corridor" ||
        !e.eligible ||
        (e.from !== d.id && e.to !== d.id)
      )
        continue;
      const target = e.from === d.id ? e.to : e.from;
      if (!e.bidirectional || ns.get(target)?.areaId !== a.areaId) return g;
      removed.add(e.id);
      walk(apron(a), target, e.id);
    }
  }
  const result = fitWalkingSurface(
    {
      ...g,
      kApproaches: true,
      nodes: [...g.nodes, ...extra],
      edges: [
        ...g.edges.map((e) =>
          removed.has(e.id)
            ? { ...e, eligible: false, blockedBy: "k-short-run" }
            : e,
        ),
        ...newEdges,
      ],
    },
    { reason: "k-short-run", positions, barriers },
  );
  return result;
}

export function approachWalk(n) {
  if (n.floorId !== floorId) return null;
  const a = kApproaches.find((r) => r.areaId === n.areaId);
  if (a) return { ...n, stairFraction: approachLevel(n.position, a.z) };
  return null;
}

export function approachDirections(g, segment, steps) {
  if (!g.kApproaches || segment.floorId !== floorId) return;
  const ns = segment.nodes;
  const index = (step) => ns.findIndex((n) => same(n.position, step.position));
  for (const a of kApproaches) {
    let front = ns.findIndex((n) => n.id === key + "2nh:door:" + a.suffix);
    let lip = ns.findIndex((n) => n.id === crown(a));
    // A pin already on the treads projects directly into this edge and
    // does not traverse the door (climbing) or crown (descending).
    const pin = ns[0];
    const onRun =
      pin?.endpointKind === "user-location" &&
      pin.areaId === a.areaId &&
      pin.position[0] >= foot &&
      pin.position[0] < head &&
      Math.abs(pin.position[1] - a.z) < half;
    if (onRun && front < 0 && lip > 0) front = 0;
    else if (onRun && lip < 0 && front > 0) lip = 0;
    else if (lip < 0 || front < 0 || !ns.some((n) => n.id === doorway(a)))
      continue;
    const up = front < lip;
    const outer = ns[front + (up ? -1 : 1)];
    const deck = ns.findIndex((n) => n.id === apron(a));
    const inner = deck >= 0 ? ns[deck + (up ? 1 : -1)] : null;
    const min = Math.min(front, lip, deck < 0 ? lip : deck);
    const max = Math.max(front, lip, deck);
    const kept = steps.filter((s) => index(s) < min || index(s) > max);
    // Keep the turns at opposite ends of the run separate. In particular,
    // a right at the handrail and a left in the gallery must not share an
    // arrow on the raised deck. An arrival pin may have no prior bearing.
    const action = (j, turn, text, flag) => {
      kept.push({
        kind: turn ? "turn" : "walk",
        floorId,
        environment: "indoor",
        position: ns[j].position,
        text,
        ...(turn ? { direction: turn } : {}),
        [flag]: a.door,
      });
    };
    const bearing = (origin, neighbor) => {
      if (!neighbor) return;
      const dx = neighbor.position[0] - origin.position[0],
        dz = neighbor.position[1] - origin.position[1];
      if (Math.abs(dz) < 1 || Math.abs(dz) < Math.abs(dx)) return;
      return (up ? dz > 0 : dz < 0) ? "right" : "left";
    };
    const gallery = bearing(ns[front], outer);
    const landing = bearing(ns[deck], inner);
    const word = (t) => (t === "right" ? "направо" : "налево");
    if (up) {
      action(
        front,
        gallery,
        (gallery
          ? "Поверните " + word(gallery) + " и поднимитесь"
          : "Поднимитесь") + " по коротким ступеням на площадку",
        "kApproach",
      );
      if (landing)
        action(
          deck,
          landing,
          "На площадке поверните " + word(landing) + " к лестнице",
          "kLandingTurn",
        );
    } else {
      action(
        landing ? deck : lip,
        landing,
        (landing
          ? "Поверните " + word(landing) + " и спуститесь"
          : "Спуститесь") + " по коротким ступеням в галерею",
        "kApproach",
      );
      if (gallery)
        action(
          front,
          gallery,
          "В галерее поверните " + word(gallery),
          "kGalleryTurn",
        );
    }
    steps.splice(0, steps.length, ...kept.sort((a, b) => index(a) - index(b)));
  }
}
