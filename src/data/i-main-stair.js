import {
  knownWingGeometry,
  nearPortal,
  rect,
  toPlan,
  toLocal,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

// Existing source cells/portals for the one large staircase in building И.
// The user confirmed mirrored return branches on every existing floor, 2026-11-12.
// Dimensions and vertical heights remain model assumptions. This creates no graph edge.
export const iMainStairReferences = [
  {
    layoutId: "v78-И-1-user-main-stair",
    floorId: "v-78-floor1",
    physicalFloor: 1,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor1-area-456",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-47.8928, 51.7864],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-58.943, 56.7924],
        [-58.582, 57.9684],
        [-58.267, 58.9874],
        [-53.372, 57.5074],
        [-48.012, 55.8284],
        [-42.994, 54.2624],
        [-44.458, 49.3514],
        [-59.649, 54.2214],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.53130727172852, 54.224504885140206],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.640193917042849, 4.7567757553248935],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20736",
        sourceTransitionId: "tr-VRDRQG8SZ",
        floorId: "v-78-floor1",
        position: [-51.637, 53.9354],
        targetFloorId: "v-78-floor2",
        targetPosition: [-51.165, 53.6874],
      },
    ],
  },
  {
    layoutId: "v78-И-2-user-main-stair",
    floorId: "v-78-floor2",
    physicalFloor: 2,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor2-area-327",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-51.3873, 54.2734],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-42.902, 54.6134],
        [-43.564, 52.4914],
        [-44.554, 49.4074],
        [-59.875, 53.9334],
        [-59.096, 56.3754],
        [-58.238, 59.0984],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.56227553764734, 54.098334564740824],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.513619072962918, 5.16649214117853],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20736",
        sourceTransitionId: "tr-VRDRQG8SZ",
        floorId: "v-78-floor2",
        position: [-51.165, 53.6874],
        targetFloorId: "v-78-floor1",
        targetPosition: [-51.637, 53.9354],
      },
      {
        sourceEdgeId: "v-78:edge:20753",
        sourceTransitionId: "tr-Pbk12SHFl",
        floorId: "v-78-floor2",
        position: [-52.93, 54.1844],
        targetFloorId: "v-78-floor3",
        targetPosition: [-51.662, 54.0354],
      },
    ],
  },
  {
    layoutId: "v78-И-3-user-main-stair",
    floorId: "v-78-floor3",
    physicalFloor: 3,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor3-area-300",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-50.9622, 54.5684],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-42.674, 54.7324],
        [-44.24, 49.7334],
        [-59.249, 54.4044],
        [-57.739, 59.3694],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.218025847896904, 54.420008604698396],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.662469996778507, 5.138512912200811],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20753",
        sourceTransitionId: "tr-Pbk12SHFl",
        floorId: "v-78-floor3",
        position: [-51.662, 54.0354],
        targetFloorId: "v-78-floor2",
        targetPosition: [-52.93, 54.1844],
      },
    ],
  },
];

// These two source doors face one another under the landing on И1. Keep
// the passage distinct from routes that go up or down the staircase.
export function iStairUnderpass({ floorId, nodes, points }) {
  if (floorId !== "v-78-floor1" || !Array.isArray(nodes)) return -1;
  const hall = "v-78:floor-1:6jc:door:64v";
  const cyber = "v-78:floor-1:6jc:door:64x";
  const start = nodes.findIndex(
    (node, i) =>
      (node?.id === hall && nodes[i + 1]?.id === cyber) ||
      (node?.id === cyber && nodes[i + 1]?.id === hall),
  );
  if (start < 0 || nodes.length === points.length) return start;
  // Rounded turns elsewhere can introduce extra vertices. Door thresholds
  // are preserved, so match their coordinates instead of a stale index.
  const at = (p, n) =>
    p && n.position && p[0] === n.position[0] && p[1] === n.position[1];
  return points.findIndex(
    (p, i) => at(p, nodes[start]) && at(points[i + 1], nodes[start + 1]),
  );
}

// Inscribe a common 15.50 × 4.75 m profile in the three independently
// traced rectangles. The pair of openings at И3 spans u=.37… .60.
// A 4.65 m wide uninterrupted centre deck leaves all six doors clear.
export const iMainDeck = {
  limits: [0.35, 0.65],
  departure: [0.5, 0.25],
  arrival: [0.5, 0.75],
};
export const iMainCells = iMainStairReferences.map((ref) => {
  const size = [15.5, 4.75];
  const frame = {
    ...ref.frame,
    size,
    origin: toPlan(
      ref.frame,
      size.map((s, i) => (1 - s / ref.frame.size[i]) / 2),
    ),
  };
  const [l, r] = iMainDeck.limits;
  const barriers = [
    rect(0.005, 0.005, l, 0.995),
    rect(r, 0.005, 0.995, 0.995),
  ].map((ring) => ring.map((p) => toPlan(frame, p)));
  return { ref, frame, barriers };
});
const iCache = new WeakMap();
export function withIMainAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.iMainStair ||
    graph.units !== "meters" ||
    !graph.nodes ||
    !graph.edges ||
    !iMainCells.every(({ ref }) => knownWingGeometry(graph, ref.physicalFloor))
  )
    return graph;
  if (iCache.has(graph)) return iCache.get(graph);
  const links = new Set(
    iMainCells.flatMap(({ ref }) => ref.portals.map((p) => p.sourceEdgeId)),
  );
  const relevant = graph.edges.filter((e) => links.has(e.id));
  const ids = new Set(relevant.flatMap((e) => [e.from, e.to]));
  const ends = graph.nodes.filter((n) => ids.has(n.id));
  if (relevant.length !== 2 || ids.size !== 4 || ends.length !== 4)
    return graph;
  const positions = new Map(),
    barriers = new Map();
  for (const { ref, frame, barriers: outside } of iMainCells) {
    for (const p of ref.portals) {
      const edge = relevant.find((e) => e.id === p.sourceEdgeId);
      if (
        !edge?.eligible ||
        edge.kind !== "stairs" ||
        !edge.bidirectional ||
        edge.sourceId !== p.sourceTransitionId
      )
        return graph;
      const n = ends.find(
        (n) =>
          n.floorId === ref.floorId && (edge.from === n.id || edge.to === n.id),
      );
      if (
        !n ||
        n.kind !== "stairs" ||
        n.roomId ||
        n.sourceLevel !== ref.physicalFloor ||
        n.areaId !== ref.sourceArea.id ||
        !nearPortal(n.position, p.position)
      )
        return graph;
      positions.set(
        n.id,
        toPlan(
          frame,
          n.id === edge.from ? iMainDeck.departure : iMainDeck.arrival,
        ),
      );
    }
    barriers.set(ref.sourceArea.id, outside);
  }
  // The archived direction is lower → upper. A stale direction would put
  // a departure in the centre of the adjacent arrival platform.
  if (
    positions.size !== 4 ||
    !relevant.every(
      (e) =>
        ends.find((n) => n.id === e.to).sourceLevel ===
        ends.find((n) => n.id === e.from).sourceLevel + 1,
    )
  )
    return graph;
  const fitted = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "i-main-stair-deck",
  });
  // Include the two sides of the actual doorway, so a route starting at
  // its midpoint reports the same physical floor in either direction.
  fitted.nodes = fitted.nodes.map((n) => {
    if (positions.has(n.id))
      return {
        ...n,
        physicalLevel: n.sourceLevel,
        building: "И",
        iMainPortal: true,
      };
    // Both sheltered vestibules belong to their building. Area 604
    // remains outdoors and the unnumbered library descent stays unassigned.
    if (
      !n.building &&
      n.sourceLevel === 1 &&
      n.areaId === "v-78-floor1-area-124"
    )
      return { ...n, physicalLevel: 1, building: "А" };
    if (
      !n.building &&
      (barriers.has(n.areaId) ||
        (["v-78-floor1-area-466", "v-78-floor1-area-437"].includes(n.areaId) &&
          n.sourceLevel === 1))
    )
      return { ...n, physicalLevel: n.sourceLevel, building: "И" };
    return n;
  });
  fitted.iMainStair = true;
  iCache.set(graph, fitted);
  return fitted;
}

// Both mirrored flights belong to the same vertical edge. Draw one
// continuous route next to the door on the highest visited landing. Use
// the same arm in reverse and across the intermediate storey, without
// inferring any one-way rule or a new turn from an arrow in a VR tour.
export function iMainTransition(graph, edge, nodes, i) {
  const from = nodes[i - 1],
    to = nodes[i];
  if (
    !graph.iMainStair ||
    !from.iMainPortal ||
    !to.iMainPortal ||
    edge?.kind !== "stairs"
  )
    return {};
  const up = to.sourceLevel > from.sourceLevel;
  const step = up ? 1 : -1;
  let j = up ? i : i - 1;
  while (nodes[j + step]?.iMainPortal) j += step;
  const door = nodes[j + step];
  const cell = iMainCells.find((c) => c.ref.sourceArea.id === door?.areaId);
  const branch =
    cell && door.kind === "door" && toLocal(cell.frame, door.position)[0] > 0.5
      ? "right"
      : "left";
  return {
    label:
      (up ? "Поднимитесь" : "Спуститесь") +
      " по главной лестнице корпуса И на " +
      to.sourceLevel +
      " этаж. На боковой площадке развернитесь",
    mapLabel: (up ? "↑" : "↓") + " И · " + to.sourceLevel + " этаж",
    arrivalLabel:
      "И · " +
      (from.sourceLevel === 2 ? "со 2-го" : "с " + from.sourceLevel + "-го") +
      " этажа",
    geometryStatus: "schematic-i-main",
    iBranch: branch,
  };
}
export function iMainWalk(graph, segment) {
  if (!graph.iMainStair) return;
  const n = segment.nodes;
  if (n[0]?.iMainPortal && n.at(-1)?.iMainPortal)
    return "Перейдите по центральной площадке к следующему маршу";
  if (n[0]?.iMainPortal && n[1]?.id === "v-78:floor-1:6jc:door:64x")
    return "Пройдите под площадкой к входу в Киберзону";
  if (n[0]?.iMainPortal && n[1]?.id === "v-78:floor-1:6jc:door:64v")
    return n.some((node) => node.id === "v-78:floor-1:6jm:door:64t")
      ? "Через холл корпуса И идите прямо к выходу во двор"
      : "Пройдите через дверь в холл корпуса И";
  if (n[0]?.iMainPortal && n[0].sourceLevel !== 1)
    return "Выйдите с центральной площадки в коридор корпуса И";
  if (n.at(-1)?.iMainPortal && n[0]?.building === "И")
    return "Идите к главной лестнице корпуса И";
}

// A route from the library goes *through* the two existing doors at
// ground level. Put the cue at the opening, not at a distant stair.
export function iUnderpassCue(graph, segment, steps) {
  if (!graph.iMainStair) return;
  const i = iStairUnderpass(segment);
  if (i < 0) return;
  const hall = segment.nodes[i].id.endsWith(":64v");
  const point = segment.nodes[i].position;
  const nearStart =
    i === 1 &&
    Math.hypot(
      point[0] - segment.points[0][0],
      point[1] - segment.points[0][1],
    ) < 0.5;
  steps.push({
    kind: "walk",
    environment: "indoor",
    floorId: segment.floorId,
    position: nearStart ? segment.points[0] : point,
    text: hall
      ? "Пройдите под лестничной площадкой к входу в Киберзону"
      : "Пройдите под лестничной площадкой в холл корпуса И",
  });
  steps.sort(
    (a, b) =>
      segment.points.indexOf(a.position) - segment.points.indexOf(b.position),
  );
}

// Only 1.85 m separate the outside door and the turn after the
// vestibule. The normal four-metre filter would swallow the second turn.
export function iVestibuleTurn(graph, segment, i) {
  return (
    !!graph.iMainStair &&
    segment.nodes[i]?.id === "v-78:floor-1:6jm:door:64t" &&
    segment.nodes[i - 1]?.id === "v-78:floor-1:6iu:door:64t" &&
    segment.nodes[i + 1]?.id === "v-78:floor-1:6jm:n1" &&
    segment.nodes[i + 2]?.source === "user-confirmed-library-passage"
  );
}

export function iLandingTurn(graph, segment, i, turn) {
  if (!graph.iMainStair) return;
  if (iVestibuleTurn(graph, segment, i))
    return turn + " за второй дверью, в коридор библиотеки";
  if (
    segment.nodes[i].id === "v-78:floor-1:6jm:door:64t" &&
    segment.nodes[i - 1]?.id === "v-78:floor-1:6jm:n1" &&
    segment.nodes[i + 1]?.id === "v-78:floor-1:6iu:door:64t"
  )
    return turn + " к выходу во двор";
  if (segment.nodes[i].id !== "v-78:floor-1:6jm:n1") return;
  const previous = segment.nodes[i - 1],
    next = segment.nodes[i + 1];
  if (next?.source === "user-confirmed-library-passage")
    return (
      turn +
      " в коридор библиотеки" +
      (segment.nodes.some((n) => n.id === "v-78:floor-1:6ix:door:66k")
        ? ", к лестнице у санузлов"
        : "")
    );
  if (
    previous?.source === "user-confirmed-library-passage" &&
    next?.id === "v-78:floor-1:6jm:door:64v"
  )
    return (
      turn +
      (iStairUnderpass(segment) >= 0
        ? " к проходу под лестницей"
        : " к главной лестнице корпуса И")
    );
}
