import { entranceStairPortals } from "./entrance-stair-portals.js";
import {
  knownWingGeometry,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

// Schematic cutaway of the column next to the return seen in mirea-317.
// Leave clearance around the plinth when fitting a route in the hall.
export const entranceColumn = { center: [0.645, 0.119], width: 0.48 };

// Both descents turn back at the exterior wall. Seen from the lower
// landing the first ascending flight must head to that same wall.
// The raw symbols sit within the bays, not on the corridor-side edge.
// Retain each local placement. Slide the *walking* endpoint only far
// enough to fit the return in the corridor clear of the toilet wall.
function entranceBay(right) {
  const edgeId = right ? "v-78:edge:20735" : "v-78:edge:20734";
  const [upper, lower] = entranceStairPortals.filter(
    (p) => p.sourceEdgeId === edgeId,
  );
  const wall = right
    ? [
        [61.54, 40.2034],
        [71.465, 43.0334],
      ]
    : [
        [29.075, 40.5804],
        [36.786, 39.0154],
      ];
  const length = Math.hypot(wall[1][0] - wall[0][0], wall[1][1] - wall[0][1]);
  const along = wall[1].map((x, i) => (x - wall[0][i]) / length);
  const axisV = [-along[1], along[0]],
    axisU = right ? along.map((x) => -x) : along;
  const size = [3.6, right ? 4.9 : 5.5];
  const retreat = right ? 3.7 : 2.5;
  const make = (ref, low) => {
    const anchor = [low ? 0.75 : 0.25, 0.1];
    const center = ref.position.map(
      (x, i) => x - (low ? retreat * axisV[i] : 0),
    );
    const origin = center.map(
      (x, i) =>
        x - axisU[i] * size[0] * anchor[0] - axisV[i] * size[1] * anchor[1],
    );
    const frame = { axisU, axisV, origin, size };
    const area = low
      ? "v-78-floor1-area-" + (right ? "480" : "475")
      : "v-78-floor2-area-6";
    const barriers = [rect(0.01, 0.17, 0.99, 1)];
    if (!low && right) {
      const [u, v] = entranceColumn.center,
        clearance = entranceColumn.width / 2 + 0.2;
      const du = clearance / size[0],
        dv = clearance / size[1];
      barriers.push(rect(u - du, v - dv, u + du, v + dv));
    }
    if (low && right)
      barriers.push(
        rect(0.008, 0.015, 0.505, 0.176),
        rect(0.93, 0.015, 0.99, 0.176),
      );
    return {
      ref,
      anchor,
      area,
      frame,
      center,
      barriers: barriers.map((r) => r.map((p) => toPlan(frame, p))),
    };
  };
  return {
    edgeId,
    right,
    wall,
    upper: make(upper, false),
    lower: make(lower, true),
  };
}
export const entranceBays = [entranceBay(false), entranceBay(true)];

const cache = new WeakMap();
export function withEntranceSteps(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.entranceSteps ||
    graph.units !== "meters" ||
    !knownWingGeometry(graph, 1) ||
    !knownWingGeometry(graph, 2) ||
    !graph.edges ||
    !graph.nodes
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const positions = new Map(),
    barriers = new Map(),
    directions = {};
  for (const bay of entranceBays) {
    const hits = graph.edges.filter((e) => e.id === bay.edgeId);
    const e = hits[0];
    if (
      hits.length !== 1 ||
      !e.eligible ||
      !e.bidirectional ||
      e.kind !== "stairs" ||
      e.sourceId !== bay.upper.ref.sourceTransitionId
    )
      continue;
    const ends = graph.nodes.filter((n) => n.id === e.from || n.id === e.to);
    const views = [bay.lower, bay.upper];
    if (
      ends.length !== 2 ||
      !views.every(({ ref, area }, i) =>
        ends.some(
          (n) =>
            n.kind === "stairs" &&
            n.areaId === area &&
            !n.roomId &&
            n.floorId === ref.floorId &&
            n.sourceLevel === i + 1 &&
            nearPortal(n.position, ref.position),
        ),
      )
    )
      continue;
    const lower = ends.find((n) => n.sourceLevel === 1);
    positions.set(lower.id, bay.lower.center);
    for (const v of views) {
      if (!barriers.has(v.area)) barriers.set(v.area, []);
      barriers.get(v.area).push(...v.barriers);
    }
    directions[e.id] = { right: bay.right };
  }
  if (!positions.size) return graph;
  const fitted = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "entrance-return-landing",
  });
  // Only the upper lobby is on the documented second floor of А.
  // Never infer a physical level for either lower landing from sheet 1.
  fitted.nodes = fitted.nodes.map((n) =>
    !n.building &&
    n.sourceLevel === 2 &&
    (n.areaId === "v-78-floor2-area-6" || n.areaId === "v-78--floor-2--9yb")
      ? { ...n, building: "А", physicalLevel: 2 }
      : n,
  );
  fitted.entranceSteps = directions;
  cache.set(graph, fitted);
  return fitted;
}

export function entranceStepTransition(graph, edge, from) {
  const bay = graph.entranceSteps?.[edge?.id];
  if (!bay) return {};
  const down = from.sourceLevel === 2;
  const direction = down
    ? bay.right
      ? "у столиков"
      : "у гардероба к библиотеке"
    : "в холл главного входа на 2 этаже";
  const short = bay.right ? "У столиков" : "У гардероба";
  return {
    label:
      (down ? "Спуститесь" : "Поднимитесь") +
      " по лестнице " +
      direction +
      ". На площадке развернитесь",
    mapLabel: down
      ? bay.right
        ? "↓ У столиков"
        : "↓ К библиотеке"
      : "↑ Главный вход · 2 этаж",
    arrivalLabel: down
      ? bay.right
        ? "От столиков"
        : "От гардероба"
      : short + " · 2 этаж",
    geometryStatus: "schematic-entrance-return",
  };
}

export function entranceWalk(graph, segment) {
  if (!graph.entranceSteps) return;
  const { nodes } = segment;
  const start = nodes[0],
    end = nodes.at(-1);
  const at = (node, view) =>
    node.kind === "stairs" &&
    node.areaId === view.area &&
    nearPortal(node.position, view.center);
  for (const bay of entranceBays) {
    if (!graph.entranceSteps[bay.edgeId]) continue;
    if (at(start, bay.lower)) {
      if (!bay.right && nodes.some((n) => n.areaId === "v-78-floor1-area-440"))
        return "Идите по коридору библиотеки в сторону корпуса И";
      return "Выйдите с площадки в коридор";
    }
    if (at(start, bay.upper))
      return "Идите по холлу главного входа на втором этаже";
    if (at(end, bay.upper))
      return bay.right
        ? "Идите к лестнице у столиков справа от главного входа"
        : "Идите к лестнице в конце гардероба";
    if (at(end, bay.lower))
      return !bay.right &&
        nodes.some((n) => n.areaId === "v-78-floor1-area-440")
        ? "Пройдите по коридору библиотеки к лестнице у санузлов"
        : "Идите к лестнице у санузлов";
  }
}

// Preserve the calculated turn and checkpoint. Distinguish the two
// successive right turns from the lobby by their actual neighbours.
export function entranceTurn(graph, segment, i, turn) {
  if (!graph.entranceSteps || segment.floorId !== "v-78-floor2") return turn;
  const nodes = segment.nodes;
  const next = nodes[i + 1];
  if (nodes[i].id === "v-78:floor-2:9zh:n136") {
    const door = "v-78:floor-2:9zh:door:9q4";
    if (nodes[i - 1].id === door && nodes[0].roomId === "v-78--floor-2--9yb") {
      const left = entranceBays[0];
      if (
        graph.entranceSteps[left.edgeId] &&
        next?.id === "v-78:floor-2:9zh:n193" &&
        nearPortal(nodes.at(-1).position, left.upper.center)
      )
        return turn + " после турникетов, к гардеробу";
      return turn + " после турникетов";
    }
    if (next?.id === door && nodes.at(-1).roomId === "v-78--floor-2--9yb")
      return turn + " к турникетам";
  }
  if (next?.kind === "stairs" && next.areaId === nodes[i].areaId) {
    for (const bay of entranceBays) {
      if (
        graph.entranceSteps[bay.edgeId] &&
        nearPortal(next.position, bay.upper.center)
      )
        return (
          turn +
          (bay.right ? " к лестнице у столиков" : " к лестнице у гардероба")
        );
    }
  }
  return turn;
}
