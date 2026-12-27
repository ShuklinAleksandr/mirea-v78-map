import { firstFloorStairSchematics } from "./first-floor-stair-schematics.js";
import { remainingStairSchematics } from "./remaining-stair-schematics.js";
import {
  knownWingGeometry,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

const edgeId = "v-78:edge:20739";
const doorway = [
  ["v-78:floor-2:a91:door:9xa", [-219.36066, 24.55173]],
  ["v-78:floor-2:a9i:door:9xa", [-219.5268, 24.08014]],
];

// The portal on Е1 is in the hall. Area 548 behind it has NO door.
// Avoid filling the hall with a U-turn or cutting through an unbroken wall.
// Both marks are short schematic fragments. Their display lengths reflect
// available space, not an observed flight count, run, rise or turn.
export const eStairEnds = [
  firstFloorStairSchematics,
  remainingStairSchematics,
].map((refs, i) => {
  const ref = refs.find((r) => r.portals[0]?.sourceEdgeId === edgeId);
  const position = ref.portals[0].position;
  const [a, b] = i
    ? ref.sourceArea.points.slice(2)
    : ref.sourceArea.points.slice(26, 28).reverse();
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const axisU = b.map((x, j) => (x - a[j]) / length);
  const axisV = [-axisU[1], axisU[0]];
  const size = i ? [1.4, 2.4] : [1.4, 0.84];
  const origin = position.map(
    (x, j) => x - axisU[j] * (i ? 0.7 : 0.15) - axisV[j] * size[1],
  );
  const frame = { origin, axisU, axisV, size };
  const top = i ? 0.91 : 0.84;
  const outline = rect(0.06, 0.02, 0.94, top);
  const barriers = [outline.map((p) => toPlan(frame, p))];
  return { ref, position, frame, outline, barriers, top };
});

const adjusted = new WeakMap();
export function withEStairAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.eStair ||
    !graph.nodes ||
    !graph.edges ||
    !knownWingGeometry(graph, 1) ||
    !knownWingGeometry(graph, 2)
  )
    return graph;
  if (adjusted.has(graph)) return adjusted.get(graph);
  const hits = graph.edges.filter((e) => e.id === edgeId);
  const link = hits[0];
  const doors = graph.edges.filter((e) => e.id === "v-78:edge:15653");
  if (
    hits.length !== 1 ||
    link.kind !== "stairs" ||
    !link.eligible ||
    !link.bidirectional ||
    link.sourceId !== eStairEnds[0].ref.portals[0].sourceTransitionId ||
    doors.length !== 1 ||
    doors[0].kind !== "door" ||
    doors[0].sourceId !== "9xa" ||
    doors[0].from !== doorway[0][0] ||
    doors[0].to !== doorway[1][0]
  )
    return graph;
  const ends = graph.nodes.filter(
    (n) => n.id === link.from || n.id === link.to,
  );
  if (
    ends.length !== 2 ||
    !eStairEnds.every(({ ref, position }) =>
      ends.some(
        (n) =>
          n.kind === "stairs" &&
          !n.roomId &&
          n.floorId === ref.floorId &&
          n.areaId === ref.sourceArea.id &&
          n.sourceLevel === ref.physicalFloor &&
          nearPortal(n.position, position),
      ),
    ) ||
    !doorway.every(([id, p]) =>
      graph.nodes.some(
        (n) => n.id === id && n.kind === "door" && nearPortal(n.position, p),
      ),
    )
  )
    return graph;
  const barriers = new Map(
    eStairEnds.map(({ ref, barriers }) => [ref.sourceArea.id, barriers]),
  );
  const fitted = fitWalkingSurface(graph, {
    barriers,
    reason: "e-stair-fragments",
  });
  fitted.nodes = fitted.nodes.map((n) =>
    (barriers.has(n.areaId) || n.areaId === "v-78-floor2-area-350") &&
    !n.building
      ? { ...n, building: "Е", physicalLevel: n.sourceLevel }
      : n,
  );
  fitted.eStair = true;
  adjusted.set(graph, fitted);
  return fitted;
}

export function eStairTransition(graph, edge, from) {
  if (!graph.eStair || edge?.id !== edgeId) return;
  const up = from.sourceLevel === 1;
  return {
    label: up
      ? "Поднимитесь на 2 этаж корпуса Е"
      : "Спуститесь на 1 этаж корпуса Е",
    mapLabel: up ? "↑ Е · 2 этаж" : "↓ Е · 1 этаж",
    arrivalLabel: up ? "Е · с 1-го этажа" : "Е · со 2-го этажа",
  };
}

// A generic walk prompt disappears in the compact controls. Place the
// instruction on the actual door, with the turn if it occurs at that door.
export function eStairCue(graph, segment, steps) {
  if (!graph.eStair || segment.floorId !== eStairEnds[1].ref.floorId) return;
  const [outside, inside] = doorway.map(([id]) =>
    segment.nodes.findIndex((n) => n.id === id),
  );
  if (outside < 0 || inside < 0 || Math.abs(outside - inside) !== 1) return;
  const exiting = inside < outside;
  const order = (step) => segment.points.indexOf(step.position);
  const turn = steps.find(
    (s) => s.kind === "turn" && [outside, inside].includes(order(s)),
  );
  if (turn) {
    turn.text = exiting
      ? "Выйдите через дверь в коридор и " + turn.text.toLocaleLowerCase("ru")
      : turn.text + " и пройдите через дверь к лестнице";
    return;
  }
  steps.push({
    kind: "walk",
    environment: "indoor",
    floorId: segment.floorId,
    position: segment.points[Math.min(outside, inside)],
    text: exiting
      ? "Выйдите через дверь с площадки в коридор корпуса Е"
      : "Пройдите через дверь к лестнице корпуса Е",
  });
  steps.sort((a, b) => order(a) - order(b));
}
