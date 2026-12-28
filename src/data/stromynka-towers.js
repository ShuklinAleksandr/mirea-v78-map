import {
  withMaterialsFloor,
  withMaterialsAccess,
} from "./stromynka-materials.js";
import {
  withInstrumentFloor,
  withInstrumentAccess,
} from "./stromynka-instruments.js";
import {
  withElectronicsFloor,
  withElectronicsAccess,
} from "./stromynka-electronics.js";
import { withForensicAccess, withForensicFloor } from "./stromynka-399.js";
import { withVrBayFloor } from "./stromynka-vr.js";
import { withClassFloor } from "./stromynka-classes.js";
import { withPrinterFloor } from "./stromynka-printers.js";
import { withSLabFloor } from "./stromynka-labs.js";
import { thirdFloorPassages, thirdFloorAccess } from "./stromynka-crossings.js";
import {
  withAdminFloor,
  withAdminAccess,
  adminTurn,
} from "./stromynka-gallery.js";
import { planOutlineKey } from "./plan-guard.js";
import {
  withParadeFloor,
  paradeRegistration,
  paradeProfile,
} from "./stromynka-main.js";

// Student Union guide, p.83, the three upper plans and Pulse. The two
// halves of the main stair are on opposite sides of the second floor.
// Only the part up to the mirror and its two returns has a known profile.
// See docs/vr-audit/stromynka-towers.md for registration and limitations.
const campus = "s-20";
const floorId = (level) => campus + "-floor" + level;
const hashes = [
  null,
  "cd125830931b1a9823651256e236a95f03aea538b585464973fe4fd9243fc341",
  "ddd12b661a1d3888ba47ce10a97230ba6ca33287a3cb5349698784a6cf4c26f9",
  "b17769856b1e2662f4a45f646d5d51c4cc600c1cd81af23dff9c3588b62b4767",
  "f14d2a59350f9bdc57c5c08af0cf483eb14a5dbb9f5d5923b9743ca44ed62af1",
];
const layers = [
  null,
  "a1c5f8b014049b07b19be90c820635ba576b96eff21da4d1d21326e68141a841",
  "f10a9b8e68f6cce6007fe7ec5450019ce8f1697e1533776a4e460c74a25991ab",
  "1f0c4ff2dbd890f200461dd63c2174a9ffd5f7269ff834977b7328455adde147",
  "7d7c2b1bcf35cbc6f7bb0c25fbb3dc60d006174c9bff216ebbb7c16b6e2997cd",
];
const names = {
  main: [
    "Главная лестница",
    "главной лестнице",
    "напротив лестницы у зеркала",
    "у кабинета 301",
    "у кабинета 402",
  ],
  rector: [
    "Ректорская лестница",
    "ректорской лестнице",
    "у кабинета 121",
    "напротив 223",
    "между 314 и 327",
    "между 416 и 429",
  ],
  cafe: [
    "Вкусная лестница",
    "вкусной лестнице",
    "со стороны 183",
    "между 236 и 242",
    "рядом с 336.1",
  ],
  beta: [
    "Бета-лестница",
    "бета-лестнице",
    "со стороны 188",
    "между 262 и 264",
    "между 360 и 362",
    "у актового зала",
  ],
};
const cell = (shaft, level, area, key, node, position) => ({
  shaft,
  level,
  key,
  position,
  areaId: floorId(level) + "-area-" + area,
  floorId: floorId(level),
  node: node ? campus + ":floor-" + (level - 1) + ":" + node : null,
});
const main = [
  cell("main", 2, 40, "d0f033f6", "1xj:n1", [-49.16, 6.481]),
  cell("main", 3, 36, "eb34dbc9", "2t7:n5", [-48.813, 7.519]),
  cell("main", 4, 8, "61dc2923", "3bg:n0", [-49.48, 9.551]),
];
const links = new Map();
for (const [i, lower] of main.slice(0, -1).entries()) {
  const upper = main[i + 1];
  const id = campus + ":stairs:main:" + lower.level + "-" + upper.level;
  links.set(id, {
    id,
    sourceId: id,
    lower,
    upper,
    start: lower.position,
    end: upper.position,
  });
}
// Flight gate coordinates are independent. In particular, do not draw a
// diagonal flight along the line between two archival portal markers.
function register(shaft, rows) {
  const cells = rows.map(([area, key], i) => cell(shaft, i + 1, area, key));
  for (const [i, [, , edge, sourceId, start, end]] of rows
    .slice(0, -1)
    .entries()) {
    const id = campus + ":edge:" + edge;
    links.set(id, {
      id,
      sourceId,
      start,
      end,
      lower: cells[i],
      upper: cells[i + 1],
    });
  }
}
register("rector", [
  [5, "b282b749", 2721, "tr-ywvl74nyC", [-46.406, -52.079], [-49.877, -55.608]],
  [
    12,
    "fd40cf4f",
    2724,
    "tr-nMAthIimx",
    [-47.171, -53.079],
    [-49.877, -55.138],
  ],
  [151, "54d43177", 2727, "tr-5ucEZPLNX", [-46.759, -51.02], [-49.7, -52.726]],
  [63, "1c52914a"],
]);
register("cafe", [
  [84, "4525c1c2", 2723, "tr-bCK1BB-FK", [47.343, -47.878], [44.582, -50.955]],
  [48, "767c9471", 2726, "tr-2tDQtBZOf", [49.354, -50.994], [44.384, -49.022]],
  [85, "72d4611c"],
]);
register("beta", [
  [25, "f5812c2d", 2722, "tr-1AHnRt4Os", [45.888, 51.333], [45.535, 49.215]],
  [53, "a87d22c0", 2725, "tr-3-fo76EAV", [48.711, 51.098], [48.064, 50.568]],
  [28, "a396591c", 2728, "tr-Fim6Uxzv0", [43.888, 49.098], [45.005, 47.098]],
  [13, "19c71d05"],
]);
function endpoint(link, floor) {
  if (!link) return;
  const { lower, upper, start, end } = link;
  if (lower.floorId === floor)
    return {
      here: lower,
      there: upper,
      position: start,
      target: end,
      up: true,
    };
  if (upper.floorId === floor)
    return {
      here: upper,
      there: lower,
      position: end,
      target: start,
      up: false,
    };
}
const same = (a, b) =>
  a?.length === 2 && b?.length === 2 && a[0] === b[0] && a[1] === b[1];
function reviewed(f, here) {
  return (
    f?.campusId === campus &&
    f.level === here.level &&
    f.id === here.floorId &&
    f.units === "meters" &&
    f.buildingLevels?.Основной === here.level &&
    f.source?.svgSha256 === layers[here.level] &&
    planOutlineKey(f.polygons?.find((p) => p.id === here.areaId)) === here.key
  );
}
const floorCache = new WeakMap();
export function withStromynkaFloor(raw) {
  const f = withVrBayFloor(
    withClassFloor(
      withPrinterFloor(
        withSLabFloor(withInstrumentFloor(withParadeFloor(raw))),
      ),
    ),
  );
  if (f?.campusId !== campus || f.stromynkaUpper || f.level < 2) return f;
  if (floorCache.has(f)) return floorCache.get(f);
  const here = main.find((c) => c.floorId === f.id);
  if (
    !here ||
    !reviewed(f, here) ||
    !f.markers ||
    !f.transitions ||
    (here.level === 2 && !f.stromynkaMain)
  )
    return f;
  const extra = [];
  for (const link of links.values()) {
    const end = endpoint(link, f.id);
    if (end?.here !== here) continue;
    if (
      [f.markers, f.transitions].some((rows) =>
        rows.some((r) => r.id === link.id || same(r.position, end.position)),
      )
    )
      return f;
    extra.push({
      id: link.id,
      sourceId: link.sourceId,
      position: end.position,
      kind: "stairs",
      targetFloorId: end.there.floorId,
      targetPosition: end.target,
      source: "stromynka-plans",
      confidence: "plan-and-guide",
    });
  }
  const value = {
    ...withMaterialsFloor(
      withElectronicsFloor(
        withForensicFloor(withAdminFloor(thirdFloorPassages(f))),
      ),
    ),
    stromynkaUpper: true,
    markers: [...f.markers, ...extra],
    transitions: [...f.transitions, ...extra],
  };
  floorCache.set(f, value);
  return value;
}
function current(graph, c) {
  return (
    graph.campusId === campus &&
    graph.source?.geometrySha256?.[c.floorId] === hashes[c.level]
  );
}
function matches(node, c, pos) {
  return (
    node?.areaId === c.areaId &&
    node.floorId === c.floorId &&
    node.physicalLevel === c.level &&
    node.building === "Основной" &&
    same(node.position, pos) &&
    (!c.node || c.node === node.id)
  );
}
const graphs = new WeakMap();
export function withStromynkaAccess(graph) {
  if (
    !graph?.stromynkaMain ||
    graph.stromynkaUpper ||
    graph.campusId !== campus ||
    graph.units !== "meters"
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const gates = new Set();
  const edges = [...graph.edges];
  for (const c of main) {
    const found = graph.nodes.filter((n) => n.id === c.node);
    if (
      !current(graph, c) ||
      found.length !== 1 ||
      found[0].kind !== "waypoint" ||
      !matches(found[0], c, c.position)
    )
      return graph;
    gates.add(c.node);
  }
  for (const { id, sourceId, lower, upper } of links.values()) {
    if (lower.shaft !== "main") continue;
    if (
      graph.edges.some(
        (e) =>
          e.id === id ||
          e.sourceId === sourceId ||
          (e.kind === "stairs" && (gates.has(e.from) || gates.has(e.to))),
      )
    )
      return graph;
    edges.push({
      id,
      sourceId,
      from: lower.node,
      to: upper.node,
      kind: "stairs",
      bidirectional: true,
      distanceMeters: null,
      cost: 20,
      eligible: true,
    });
  }
  // The upper return gates and the onward departure share the open
  // second-floor gallery. The archive only went via the room centroid.
  for (const n of graph.nodes) {
    if (
      n.areaId !== main[0].areaId ||
      ![
        "s-20:floor-1:1xj:parade-200",
        "s-20:floor-1:1xj:parade-corridor",
      ].includes(n.id)
    )
      continue;
    const cost = Math.hypot(
      n.position[0] - main[0].position[0],
      n.position[1] - main[0].position[1],
    );
    edges.push({
      id: n.id + ":across",
      from: n.id,
      to: main[0].node,
      kind: "corridor",
      bidirectional: true,
      distanceMeters: cost,
      cost,
      sourceId: null,
      eligible: true,
      geometrySource: "stromynka-plans",
    });
  }
  const result = withMaterialsAccess(
    withInstrumentAccess(
      withElectronicsAccess(
        withForensicAccess(
          withAdminAccess(
            thirdFloorAccess({
              ...graph,
              stromynkaUpper: true,
              edges,
              nodes: graph.nodes.map((n) =>
                gates.has(n.id) ? { ...n, kind: "stairs" } : n,
              ),
            }),
          ),
        ),
      ),
    ),
  );
  graphs.set(graph, result);
  return result;
}

function landmark(c) {
  return names[c.shaft][c.level + (c.shaft === "main" ? 0 : 1)];
}
export function stromynkaMarker(f, m) {
  if (
    m.kind !== "stairs" ||
    !m.sourceIds.length ||
    m.sourceIds.length !== m.targets.length
  )
    return m;
  const ends = [];
  for (const id of m.sourceIds) {
    const link = links.get(id),
      end = endpoint(link, f.id);
    if (
      !end ||
      !reviewed(f, end.here) ||
      !same(m.center, end.position) ||
      !m.targets.some(
        (t) =>
          t.floorId === end.there.floorId &&
          t.sourceId === link.sourceId &&
          same(t.center, end.target),
      )
    )
      return m;
    for (const rows of [f.markers, f.transitions]) {
      const copies = rows?.filter((r) => r.id === id);
      if (copies?.length !== 1) return m;
      const raw = copies[0];
      if (
        raw.kind !== "stairs" ||
        raw.sourceId !== link.sourceId ||
        raw.targetFloorId !== end.there.floorId ||
        !same(raw.position, end.position) ||
        !same(raw.targetPosition, end.target)
      )
        return m;
    }
    ends.push(end);
  }
  const { here, up, there } = ends[0],
    { shaft } = here;
  if (
    ends.some((e) => e.here !== here) ||
    [...links.values()].some((l) => {
      const e = endpoint(l, f.id);
      return (
        e?.here === here &&
        same(e.position, m.center) &&
        !m.sourceIds.includes(l.id)
      );
    })
  )
    return m;
  const both = ends.length > 1;
  const title = names[shaft][0];
  const action = both
    ? "Спуск на 2 этаж и подъём на 4 этаж"
    : (up ? "Подъём" : "Спуск") + " на " + there.level + " этаж";
  const explanation =
    shaft === "main"
      ? "На 2 этаже путь к зеркалу проходит через холл."
      : shaft === "cafe"
        ? "Ведёт с 1 по 3 этаж. Выше эта лестница не идёт."
        : shaft === "rector"
          ? "На 4 этаже выходит в крыло главной лестницы."
          : "На 4 этаже выходит к актовому залу. Прямого пути в другое крыло на этом этаже нет.";
  const limit =
    shaft === "beta" && (here.level === 3 || there.level === 3)
      ? " Ориентир на 3 этаже — дверь 383."
      : "";
  return {
    ...m,
    building: "Основной",
    physicalLevel: f.level,
    shaftId: campus + "-" + shaft,
    stromynkaShaft: shaft,
    localLanding: here.areaId,
    siteLocation: landmark(here),
    stairDirection: both ? null : up ? 1 : -1,
    label: title + " · " + action.toLowerCase(),
    destinationLabel: action,
    searchAliases: [
      title,
      ...(shaft === "beta"
        ? ["бета лестница", "лестница бета", "β лестница"]
        : []),
      ...(shaft === "main" ? ["продолжение главной лестницы"] : []),
      title + " " + f.level + " этаж",
    ],
    note: explanation + limit + " Марши показаны условно.",
  };
}
export function stromynkaTransition(graph, e, from, to) {
  if (graph.campusId !== campus || e?.kind !== "stairs" || !e.eligible) return;
  const link = links.get(e.id),
    end = endpoint(link, from.floorId);
  if (!end || link.sourceId !== e.sourceId) return;
  const { here, there, up, position, target } = end;
  if (
    !current(graph, here) ||
    !current(graph, there) ||
    !matches(from, here, position) ||
    !matches(to, there, target) ||
    (here.shaft === "main" && !graph.stromynkaUpper)
  )
    return;
  const [name, via] = names[here.shaft];
  return {
    stromynkaShaft: here.shaft,
    stairDirection: up ? 1 : -1,
    landing: here.areaId,
    nextLanding: there.areaId,
    label:
      (up ? "Поднимитесь" : "Спуститесь") +
      " по " +
      via +
      " на " +
      there.level +
      " этаж",
    mapLabel:
      (up ? "↑ " : "↓ ") + there.level + " этаж · " + name.split(" ")[0],
    arrivalLabel:
      (here.level === 2 ? "Со " : "С ") +
      here.level +
      " этажа · " +
      name.toLowerCase(),
  };
}
// Preserve the angle chosen by the guidance engine. Give it a physical
// reference only at an identified corner or along a known threshold.
function wayfinding(g, nodes, steps, incoming, outgoing) {
  if (!g.stromynkaPassages) return;
  const through = (key) =>
    nodes.some((n) => n.id === key || n.sourceNodeIds?.includes(key));
  const beta3 = through("s-20:floor-2:crossing:beta:hall");
  const beta4 = through("s-20:floor-3:3bl:door:3a9");
  const walk = steps.find((s) => s.kind === "walk");
  if (walk && incoming?.stromynkaShaft === "beta") {
    if (beta3) walk.text = "Выйдите с бета-лестницы в коридор напротив 383";
    if (beta4) walk.text = "На 4 этаже выйдите в холл у актового зала";
  }
  if (
    walk &&
    incoming?.stromynkaShaft === "rector" &&
    through("s-20:floor-2:2we:door:2qx")
  )
    walk.text = "Выйдите с ректорской лестницы к кабинету 321";
  if (
    walk &&
    incoming?.stromynkaShaft === "beta" &&
    through("s-20:floor-0:12q:door:xd")
  )
    walk.text = "От бета-лестницы пройдите к общему входу 188";
  if (
    walk &&
    incoming?.stromynkaShaft === "cafe" &&
    through("s-20:floor-0:11s:door:yp")
  )
    walk.text = "От вкусной лестницы пройдите к общему входу 183";
  for (const s of steps) {
    if (s.kind !== "turn" || !s.direction) continue;
    const n = nodes.find((n) => same(n.position, s.position));
    if (!n) continue;
    const way = s.direction === "right" ? "направо" : "налево";
    adminTurn(g, nodes, s, n, way);
    if (
      ["s-20:floor-3:3bm:door:3a6", "s-20:floor-3:3bv:door:3a6"].includes(n.id)
    )
      s.text = "У ректорской лестницы поверните " + way;
    if (
      g.approach418 &&
      n.id === "s-20:floor-3:3bv:door:39q:turn" &&
      nodes.at(-1)?.roomId === "s-20--floor-3--3bu" &&
      through("s-20:floor-3:3bu:door:39q")
    )
      s.text = "Поверните " + way + " в нишу к двери 418";
    if (
      ["s-20:floor-1:1yk:door:1tp", "s-20:floor-1:20v:door:1tp"].includes(n.id)
    )
      s.text = "Рядом с ректорской лестницей поверните " + way;
    if (
      ["s-20:floor-1:1z5:door:1ul", "s-20:floor-1:1zy:door:1ul"].includes(n.id)
    )
      s.text = "В холле у вкусной лестницы поверните " + way;
    if (
      n.id === "s-20:floor-1:1xw:door:1w7" &&
      incoming?.stromynkaShaft === "beta"
    )
      s.text = "У выхода с бета-лестницы поверните " + way;
    if (
      n.id === "s-20:floor-1:1z5:door:1ve" &&
      outgoing?.stromynkaShaft === "cafe"
    )
      s.text = "Поверните " + way + " на вкусную лестницу";
    if (n.id === "s-20:floor-2:crossing:327:turn")
      s.text = "У кабинета 327 поверните " + way;
    if (
      ["s-20:floor-2:2vy:anchor", "s-20:floor-2:2vy:n2"].includes(n.id) &&
      through("s-20:floor-2:2vy:door:2qa")
    )
      s.text = "В холле у вкусной лестницы поверните " + way;
    if (
      beta3 &&
      n.id === "s-20:floor-2:2vy:n3" &&
      outgoing?.stromynkaShaft === "beta"
    )
      s.text = "У двери 383 поверните " + way + " на бета-лестницу";
    if (n.id === "s-20:floor-2:2t7:n4" && outgoing?.stromynkaShaft === "main")
      s.text = "В конце коридора поверните " + way + " к главной лестнице";
    if (
      n.id === "s-20:floor-2:2t7:door:2qx" &&
      outgoing?.stromynkaShaft === "rector"
    )
      s.text = "У кабинета 321 поверните " + way + " на ректорскую лестницу";
    if (
      n.id === "s-20:floor-1:207:door:1w7" &&
      outgoing?.stromynkaShaft === "beta"
    )
      s.text = "Напротив 285 поверните " + way + " на бета-лестницу";
  }
}
export function stromynkaInstructions(graph, segments, steps, transitions, i) {
  if (graph.campusId !== campus) return;
  const incoming = transitions[i - 1],
    outgoing = transitions[i];
  const { nodes, floorId } = segments[i];
  const walk = steps.find((s) => s.kind === "walk");
  if (
    outgoing?.paradeSide &&
    transitions[i + 1]?.stromynkaShaft === "main" &&
    segments[i + 1]?.nodes.every((n) => n.areaId === main[0].areaId)
  ) {
    outgoing.label = outgoing.label.replace(
      /к (коридору|аудитории 200)$/u,
      outgoing.paradeSide < 0
        ? "со стороны коридора"
        : "со стороны аудитории 200",
    );
  }
  if (
    incoming?.paradeSide &&
    outgoing?.stromynkaShaft === "main" &&
    nodes.every((n) => n.areaId === main[0].areaId)
  ) {
    steps.splice(0, steps.length, {
      kind: "walk",
      floorId,
      position: nodes[0].position,
      text: "Пересеките холл на 2 этаже. Продолжение главной лестницы прямо напротив",
    });
    return;
  }
  if (
    incoming?.stromynkaShaft === "main" &&
    outgoing?.paradeSide &&
    nodes.every((n) => n.areaId === main[0].areaId)
  ) {
    steps.splice(0, steps.length, {
      kind: "walk",
      floorId,
      position: nodes[0].position,
      text:
        "Пересеките холл к спуску у зеркала. Держитесь стороны " +
        (outgoing.paradeSide < 0 ? "длинного коридора" : "аудитории 200"),
    });
    return;
  }
  if (
    incoming?.stromynkaShaft &&
    incoming.stromynkaShaft === outgoing?.stromynkaShaft &&
    incoming.stairDirection === outgoing.stairDirection &&
    incoming.nextLanding === outgoing.landing &&
    nodes.every((n) => n.areaId === incoming.nextLanding)
  ) {
    if (nodes.length > 1)
      steps.splice(0, steps.length, {
        kind: "walk",
        floorId,
        position: nodes[0].position,
        text: "Останьтесь на лестничной площадке. Перейдите к следующему маршу",
      });
    return;
  }
  wayfinding(graph, nodes, steps, incoming, outgoing);
  if (!walk || incoming?.stromynkaShaft !== "main") return;
  if (
    floorId === main[1].floorId &&
    nodes.some((n) => n.areaId === main[1].areaId && n.position[1] < 0)
  )
    walk.text = "На 3 этаже поверните направо в длинный коридор";
  if (
    floorId === main[2].floorId &&
    nodes.some((n) => n.id.endsWith(":3bg:door:3a5"))
  )
    walk.text = "На 4 этаже поверните направо в коридор к кабинету 402";
  if (floorId === main[0].floorId) {
    if (nodes.some((n) => n.id.endsWith(":1xj:door:1to")))
      walk.text = "В холле 2 этажа поверните направо в длинный коридор";
    if (nodes.some((n) => n.id.endsWith(":1xj:door:1ww")))
      walk.text = "В холле 2 этажа поверните налево к аудитории 200";
  }
  if (floorId === main[1].floorId) {
    if (nodes.some((n) => n.id.endsWith(":2t7:door:2po")))
      walk.text = "В холле пройдите прямо к двери 301";
    if (nodes.some((n) => n.id.endsWith(":2t7:door:2r0")))
      walk.text = "На 3 этаже поверните налево к двери 300";
    if (nodes.some((n) => n.id.endsWith(":2t7:door:2qf")))
      walk.text = "На 3 этаже держитесь правее. Дверь 303 у входа в коридор";
  }
  if (floorId === main[2].floorId) {
    if (nodes.some((n) => n.id.endsWith(":3bg:door:3ai")))
      walk.text = "На 4 этаже поверните налево к двери 401";
    if (
      nodes.some(
        (n) => n.id.endsWith(":3bg:door:39j") || n.id.endsWith(":3bg:door:39p"),
      )
    )
      walk.text = "В холле идите прямо к дверям 401";
  }
  const direction = walk.text.includes("поверните направо")
    ? "right"
    : walk.text.includes("поверните налево")
      ? "left"
      : null;
  const duplicate = steps.findIndex(
    (s) =>
      s.kind === "turn" &&
      direction &&
      s.direction === direction &&
      Math.hypot(
        s.position[0] - walk.position[0],
        s.position[1] - walk.position[1],
      ) < 6.4,
  );
  if (duplicate !== -1) steps.splice(duplicate, 1);
}
// Translate entire sheets at the one surveyed lower stair and then at
// the upper landing gates. Do not equate different portal ends within
// the rectangular cells of the other towers with a measured flight.
export function stromynkaRegistration(f, id, point) {
  const parade = paradeRegistration(f, id, point);
  if (parade) return parade;
  const link = links.get(id),
    end = endpoint(link, f.id);
  if (!end || !reviewed(f, end.here) || !same(point, end.position)) return;
  const view = withStromynkaFloor(f);
  const c = main.find((c) => c.floorId === f.id);
  if (c ? !view.stromynkaUpper : !view.stromynkaMain) return;
  const origin =
    c?.position ||
    main[0].position.map(
      (v, i) => v + paradeProfile.frames[0][i] - paradeProfile.frames[1][i],
    );
  return {
    name: "s20-upper",
    frame: { origin, axisU: [1, 0], axisV: [0, 1], size: [1, 1] },
  };
}

// A small wayfinding preference for the signed route from the gates.
// Only one level pair carries the charge. The weights on all stored
// edges and the distances displayed to the visitor remain unmodified.
export function fromStromynkaGates(g, from, to) {
  if (!g.stromynkaUpper || g.campusId !== campus) return false;
  return [from, to].some(
    (n, i) =>
      n.areaId === "s-20--floor-0--11j" && [to, from][i].physicalLevel >= 3,
  );
}
export function otherStromynkaStair(edge) {
  const link = links.get(edge.id);
  return link?.lower.level === 2 &&
    link.lower.shaft !== "main" &&
    link.sourceId === edge.sourceId
    ? 5
    : 0;
}
