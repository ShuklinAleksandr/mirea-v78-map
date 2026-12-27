// A3/A4, photo 3230 and the two inner windows (mirea-273, 276) locate
// mirea-260. The portals and door pairs come from the plan. The intermediate
// ridge and the split under the screen are fitted, not measured elevations.
export const iitEdge = "v-78:edge:20756";
export const iitSource = "tr-KGr2h4yUI";
export const iitLower = [47.689, -10.97757];
export const iitUpper = [50.604, -11.28257];
const hall = "v-78:floor-3:crg:";
const first = hall + "portal:d1d";
const last = "v-78:floor-4:dhu:portal:diq";
const split = hall + "n74";
const door341 = hall + "door:cir";
const door340 = hall + "door:cke";
const cache = new WeakMap();
export const iitProfile = {
  foot: [47.55, -10.77],
  top: [49.94, -10.77],
  shoulder: [47.55, -8.38],
  lowerTurn: [47.55, -7.82],
  upperTurn: [49.94, -7.82],
  centre: [48.69, -7.82],
  aisle: [48.69, -6.67],
  west: [47.9, -6.67],
  east: [49.48, -6.67],
  entry341: [46.33648, -6.68972],
  entry340: [51.01911, -6.64542],
  fraction: 10 / 22,
};

export const matchesIitPoint = (p, point) =>
  p?.length === 2 && Math.hypot(p[0] - point[0], p[1] - point[1]) < 0.0001;

// Keep the two original stair anchors and both real door crossings. Accept
// only the reviewed version, even if a future package reuses a short ID.
export function withIitAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.iitStair ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const versions = graph.source?.geometrySha256;
  if (
    versions?.["v-78-floor3"] !==
      "13632c80179a77d6316257a5d91dc2ddb0db31d013b59a385056fbd83a7a6ab3" ||
    versions?.["v-78-floor4"] !==
      "7d2107e1af01759bdfc5874876e352673fd0e0c21f8fa8ea30a2deb2f5734850"
  )
    return graph;
  const p = iitProfile;
  const expected = new Map([
    [first, iitLower],
    [last, iitUpper],
    [split, [48.667, -8.78757]],
    [door341, p.entry341],
    [door340, p.entry340],
  ]);
  const found = graph.nodes.filter(
    (n) =>
      expected.has(n.id) && matchesIitPoint(n.position, expected.get(n.id)),
  );
  const portal = graph.edges.find((e) => e.id === iitEdge);
  if (
    found.length !== expected.size ||
    portal?.kind !== "stairs" ||
    portal.sourceId !== iitSource ||
    !portal.bidirectional ||
    !portal.eligible ||
    portal.from !== first ||
    portal.to !== last ||
    ![door341, door340].every((id) =>
      graph.edges.some((e) => e.from === id && e.kind === "door" && e.eligible),
    )
  )
    return graph;

  const nodes = graph.nodes.map((n) => {
    if (n.id === split)
      return {
        ...n,
        position: p.centre,
        stairFraction: p.fraction,
        iitPart: "landing",
      };
    if (n.id === last) return { ...n, building: "А", physicalLevel: 4 };
    return n;
  });
  const special = new Set([door341, door340, split]);
  const edges = graph.edges.map((e) =>
    e.kind === "corridor" && (special.has(e.from) || special.has(e.to))
      ? { ...e, eligible: false, blockedBy: "iit-stair-rails" }
      : e,
  );
  const byId = new Map(
    nodes.filter((n) => expected.has(n.id)).map((n) => [n.id, n]),
  );
  for (const key of [
    "foot",
    "shoulder",
    "lowerTurn",
    "aisle",
    "west",
    "east",
  ]) {
    const id = hall + "iit:" + key;
    const node = {
      ...byId.get(split),
      id,
      position: p[key],
      stairFraction: key === "foot" ? 0 : p.fraction,
      iitPart: key,
    };
    nodes.push(node);
    byId.set(id, node);
  }
  const link = (from, to) => {
    const a = byId.get(from),
      b = byId.get(to);
    const d = Math.hypot(
      b.position[0] - a.position[0],
      b.position[1] - a.position[1],
    );
    edges.push({
      id: "v-78:iit:" + from.slice(hall.length) + "-" + to.slice(hall.length),
      from,
      to,
      kind: "corridor",
      bidirectional: true,
      distanceMeters: d,
      cost: d,
      sourceId: "mirea-260",
      eligible: true,
      preserveShape: true,
    });
  };
  const id = (k) => hall + "iit:" + k;
  link(first, id("foot"));
  link(id("foot"), id("shoulder"));
  link(id("shoulder"), id("lowerTurn"));
  link(id("lowerTurn"), split);
  link(split, id("aisle"));
  link(id("aisle"), id("west"));
  link(id("west"), door341);
  link(id("aisle"), id("east"));
  link(id("east"), door340);
  const view = { ...graph, nodes, edges, iitStair: true };
  cache.set(graph, view);
  return view;
}

// A route between A4 and either side door leaves the main stair on the
// turn. Retain the native transition ID, never tell the visitor to double
// back via A3. graphNodes and edges keep the reversible source chain.
export function iitWalkingNodes(graph, nodes) {
  if (!graph.iitStair || !nodes.some((n) => n.iitPart)) return nodes;
  const path = nodes.slice();
  const landing = path.findIndex((n) => n.id === split);
  if (landing >= 0)
    for (const direction of [1, -1]) {
      const at = (i) => path[landing + i * direction];
      if (
        at(1)?.iitPart !== "lowerTurn" ||
        at(2)?.iitPart !== "shoulder" ||
        at(3)?.iitPart !== "foot" ||
        at(4)?.id !== first ||
        at(5)?.id !== last
      )
        continue;
      const turn = { ...at(0), id: first, kind: "stairs", iitPartial: true };
      path.splice(Math.min(landing, landing + 4 * direction), 5, turn);
      break;
    }
  return path.map((n, i) => {
    const next = path[i + 1],
      previous = path[i - 1];
    let instruction;
    if (n.iitPart === "foot" && next?.iitPart === "shoulder")
      instruction = "Поднимитесь по стеклянному маршу к экрану ИИТ";
    if (n.iitPart === "landing" && next?.iitPart === "lowerTurn")
      instruction = "С площадки спуститесь по стеклянным ступеням в холл";
    if ([door340, door341].includes(n.id) && next?.iitPart)
      instruction = "Поднимитесь по боковым ступеням к проходу под экраном";
    if (n.iitPart === "aisle") {
      if (next?.iitPart === "east")
        instruction =
          previous?.iitPart === "west"
            ? "Спуститесь по ступеням напротив к А-340"
            : "Под экраном поверните налево и спуститесь к А-340";
      if (next?.iitPart === "west")
        instruction =
          previous?.iitPart === "east"
            ? "Спуститесь по ступеням напротив к А-341"
            : "Под экраном поверните направо и спуститесь к А-341";
      if (next?.iitPart === "landing")
        instruction = "Выйдите из-под экрана на стеклянную площадку";
    }
    return instruction
      ? {
          ...n,
          iitPart: n.iitPart || "sideDoor",
          passageInstruction: instruction,
        }
      : n;
  });
}

export function iitTransition(edge, before, after) {
  if (edge?.id !== iitEdge || edge.sourceId !== iitSource) return {};
  const partial = Boolean(before.iitPartial || after.iitPartial);
  const up = before.id === first;
  return {
    iitPartial: partial,
    mapLabel: up
      ? "↑ 4 этаж · ИИТ"
      : partial
        ? "↓ к экрану ИИТ"
        : "↓ 3 этаж · ИИТ",
    label: up
      ? partial
        ? "С площадки поднимитесь по стеклянной лестнице ИИТ к дверям 4-го этажа"
        : "Поднимитесь по стеклянной лестнице ИИТ на 4-й этаж. У экрана развернитесь налево"
      : partial
        ? "Спуститесь по стеклянной лестнице ИИТ до площадки. Пройдите под экраном"
        : "Спуститесь по стеклянной лестнице ИИТ на 3-й этаж. У экрана развернитесь направо",
    arrivalLabel: up
      ? "С площадки ИИТ на 4-й этаж"
      : partial
        ? "С 4-го этажа к экрану ИИТ"
        : "С 4-го этажа · ИИТ",
  };
}
