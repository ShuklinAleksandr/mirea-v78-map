// Bulletin dated 07.02.2026, effective 09.02.2026. Registered on the offline
// site plan by scripts/vr-audit/e_path.py. This path is schematic, on grade,
// and connects only two existing approaches. It does not open a new doorway.
import fit from "./e-path.json" with { type: "json" };
import { planOutlineKey } from "./plan-guard.js";

export const E_PATH = "v-78-floor2-path-to-e";
export const E_CLOSED_GATE = "v-78:edge:15295";
const evidence = {
  source: "rtu-mirea-20518",
  url: "https://t.me/s/rtumirea_official/20518",
  effectiveFrom: "2026-02-09",
  geometry: "registered-schematic",
};
const plans = new WeakMap(),
  graphs = new WeakMap();
const onCampus = (asset) =>
  asset?.campusId === "v-78" && asset.units === "meters";

export function withEPathFloor(floor) {
  if (
    !onCampus(floor) ||
    floor.id !== fit.floorId ||
    floor.ePath ||
    floor.source?.svgSha256 !== fit.svg ||
    !floor.polygons ||
    !floor.footprints ||
    !floor.outdoorPolygons
  )
    return floor;
  if (plans.has(floor)) return plans.get(floor);
  const valid = Object.entries(fit.outlines).every(([id, key]) => {
    const matches = floor.polygons.filter((p) => p.id === id);
    return (
      matches.length === 1 &&
      matches[0].kind === "outdoor" &&
      planOutlineKey(matches[0]) === key
    );
  });
  if (!valid || floor.polygons.some((p) => p.id === E_PATH)) return floor;
  const path = {
    id: E_PATH,
    kind: "outdoor",
    environment: "outdoor",
    building: null,
    roomId: null,
    label: "КПП № 2 ↔ корпус Е",
    note: "По внутренней территории. Проход показан ориентировочно по схеме РТУ МИРЭА от 07.02.2026. Уточните режим доступа на проходной.",
    confidence: "schematic",
    sourceGeometry: evidence.geometry,
    exteriorEligible: false,
    placeEvidence: evidence,
    center: fit.center,
    points: fit.points,
    holes: [],
  };
  const view = {
    ...floor,
    ePath: evidence,
    polygons: [...floor.polygons, path],
    outdoorPolygons: [...floor.outdoorPolygons, path],
    // The existing approaches, sidewalk and façades remain intact.
    footprints: [...floor.footprints, { points: fit.points, holes: [] }],
  };
  plans.set(floor, view);
  return view;
}

const waypointId = (i) => E_PATH + ":n" + i;
const [start, end] = fit.anchors;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function buildPath(anchors) {
  const waypoints = fit.waypoints.map((position, i) => ({
    id: waypointId(i),
    position,
    floorId: fit.floorId,
    areaId:
      i === 0 ? start.area : i === fit.waypoints.length - 1 ? end.area : E_PATH,
    roomId: null,
    kind: "waypoint",
    building: null,
    physicalLevel: null,
    sourceLevel: 2,
    source: evidence.source,
    confidence: "schematic",
  }));
  const seq = [anchors[0], ...waypoints, anchors[1]];
  const edges = seq.slice(1).map((b, i) => {
    const a = seq[i],
      length = distance(a.position, b.position);
    return {
      id: E_PATH + ":e" + i,
      from: a.id,
      to: b.id,
      ...(a.areaId === b.areaId
        ? { kind: "corridor", areaId: a.areaId }
        : { kind: "passage" }),
      bidirectional: true,
      distanceMeters: length,
      cost: length,
      eligible: true,
      preserveShape: true,
      source: evidence.source,
      confidence: "schematic",
      distanceStatus: "registered-schematic",
    };
  });
  return { waypoints, edges };
}

export function withEPath(graph) {
  if (
    !onCampus(graph) ||
    graph.ePath ||
    graph.source?.geometrySha256?.[fit.floorId] !== fit.geometry ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const matches = graph.edges.filter((e) => e.id === E_CLOSED_GATE);
  const gate = matches[0];
  if (
    matches.length !== 1 ||
    gate.kind !== "door" ||
    gate.sourceId !== "9nk" ||
    gate.from !== "v-78:floor-2:9zb:door:9nk" ||
    gate.to !== "v-78:floor-2:9zc:door:9nk"
  )
    return graph;
  // Close the obsolete link even if registration is unavailable. Never turn
  // a caller's disabled door or substituted endpoint into a usable link.
  const anchors = fit.anchors.map((ref) =>
    graph.nodes.find((n) => n.id === ref.id),
  );
  const registered =
    anchors.every(
      (n, i) =>
        n?.areaId === fit.anchors[i].area &&
        n.kind === "waypoint" &&
        n.floorId === fit.floorId &&
        n.position?.length === 2 &&
        distance(n.position, fit.anchors[i].position) < 1e-6,
    ) &&
    !graph.nodes.some((n) => n.id.startsWith(E_PATH + ":")) &&
    !graph.edges.some((e) => e.id.startsWith(E_PATH + ":"));
  const path = registered ? buildPath(anchors) : { waypoints: [], edges: [] };
  const view = {
    ...graph,
    ePath: { ...evidence, registered, closedGate: gate.id },
    nodes: [...graph.nodes, ...path.waypoints],
    edges: [
      ...graph.edges.map((e) =>
        e === gate ? { ...e, eligible: false, closedBy: evidence.source } : e,
      ),
      ...path.edges,
    ],
  };
  graphs.set(graph, view);
  return view;
}

// Preserve the surveyed portal sequence. A series of short changes of
// heading around a single corner should produce just one instruction.
export function withEPathDirections(graph, segment, steps) {
  if (!graph.ePath?.registered || segment.floorId !== fit.floorId) return steps;
  const nodes = segment.nodes;
  const first = nodes.findIndex((n) => n.areaId === E_PATH);
  if (first < 0) return steps;
  const indexOf = (id) => nodes.findIndex((n) => n.id === id);
  const a = indexOf(start.id),
    b = indexOf(end.id);
  if (a < 0 && b < 0) return steps;
  const towardE = a >= 0 ? a < first : b > first;
  const doorA = indexOf("v-78:floor-2:9zd:door:9z9");
  const doorE = indexOf("v-78:floor-2:9zb:door:9za");
  const atGate = indexOf("v-78:floor-2:9zd:door:9nj");
  const leave = towardE ? doorA : doorE;
  const enter = towardE ? doorE : doorA;
  const instructions = [];
  function add(i, text, direction, environment = "outdoor") {
    const n = nodes[i];
    if (!n) return;
    instructions.push({
      kind: direction ? "turn" : "walk",
      ...(direction ? { direction } : {}),
      floorId: segment.floorId,
      position: n.position,
      text,
      environment,
      sourceAreaId: n.areaId,
      source: evidence.source,
      schematic: true,
    });
  }
  if (leave >= 0)
    add(
      leave,
      towardE
        ? "Выйдите на улицу к КПП № 2. Оставайтесь на территории университета"
        : "Выйдите из корпуса Е. Дальше идите по территории к КПП № 2",
    );
  const library = indexOf(waypointId(fit.bends.library));
  const wing = indexOf(waypointId(fit.bends.wing));
  if (towardE) {
    if (doorA >= 0)
      add(a, "Перед КПП № 2 поверните направо вдоль ограды", "right");
    else
      add(
        a,
        atGate >= 0
          ? "От КПП № 2 идите вдоль ограды в сторону библиотеки"
          : "Идите вдоль ограды в сторону библиотеки",
      );
    add(
      library,
      "За библиотекой поверните направо. Обогните торец корпуса А",
      "right",
    );
    add(wing, "Поверните налево к корпусу Е", "left");
    if (enter >= 0) add(b, "Поверните направо ко входу в корпус Е", "right");
  } else {
    if (doorE >= 0)
      add(b, "Поверните налево и идите вдоль фасада корпуса Е", "left");
    add(wing, "Поверните направо. Обогните торец корпуса А", "right");
    add(library, "Поверните налево вдоль ограды к КПП № 2", "left");
    if (enter >= 0)
      add(a, "У КПП № 2 поверните налево к главному входу", "left");
    else if (atGate >= 0) add(a, "Продолжайте путь к КПП № 2");
  }
  if (enter >= 0 && nodes[enter + 1] && enter + 1 < nodes.length - 1)
    add(
      enter + 1,
      towardE ? "Войдите в корпус Е" : "Войдите через главный вход",
      null,
      "indoor",
    );
  const order = (s) => segment.points.indexOf(s.position);
  const result = steps.filter((s) => {
    const i = order(s);
    if (i < 0) return true;
    if (
      s.kind === "turn" &&
      [start.area, end.area, E_PATH].includes(nodes[i].areaId)
    )
      return false;
    return !(
      s.kind === "walk" &&
      !s.environment &&
      i === 0 &&
      leave >= 0 &&
      leave <= 1
    );
  });
  return [...result, ...instructions].sort((a, b) => order(a) - order(b));
}
