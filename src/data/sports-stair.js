// Plan of building 5, sheets ГМ 7.1/7.2, stair Б. +V points into the
// sports building, +U is right when coming from Д. Both turns are left.
// The placement follows the field report, dimensions are illustrative.
export const HALL_STAIR_EDGE = "v-78:edge:20719";
const hallLayoutId = (level) => "v78-source-floor" + level + "-schematic-20719";
export const LOWER_HALL_STAIR = "photo-stair:" + hallLayoutId(0);
// Only the detached sports building on the two saved В78 plans is in
// this quadrant. Keep the two visits to source plan 1 distinct (Д / hall).
export const inSportsWing = (p) => p?.[0] > 215 && p[1] < -60;
export const upperSportsSegment = (segment) =>
  segment?.floorId === "v-78-floor1" && inSportsWing(segment.points?.[0]);
// A route starting on the lower deck and heading to Д can reach the stairs
// without entering the sports wing itself. Д1 has no gallery slab.
export const lowerSportsSegment = (segment) =>
  segment?.floorId === "v-78-floor0" &&
  Boolean(
    segment.nodes?.some((n) => n.areaId === "v-78-floor0-sports-gallery") ||
      segment.points?.some(inSportsWing),
  );
export function sportsSegmentTitle(segment) {
  if (upperSportsSegment(segment)) return "Большой зал";
  if (lowerSportsSegment(segment)) return "Спорткомплекс";
  return null;
}
export function isUpperSportsPlace(p) {
  return (
    (p?.roomId || p?.id) === "v-78--floor-1--6kk" ||
    ((p?.sourcePlanId || p?.floorId) === "v-78-floor1" &&
      (p?.sourceIds?.includes(HALL_STAIR_EDGE) ||
        p?.geometrySource === "sports-hall-flight" ||
        p.id === "v-78-floor1-area-546"))
  );
}
export function isLowerSportsPlace(p) {
  return (
    (p?.sourcePlanId || p?.floorId) === "v-78-floor0" &&
    (inSportsWing(p.center) ||
      p.geometrySource === "sports-gallery" ||
      p.geometrySource === "sports-hall-flight")
  );
}
const lowerViews = new WeakMap();
export function withLowerSportsView(floor) {
  if (floor?.id !== "v-78-floor0" || !floor.sportsPassage || floor.sportsLower)
    return floor;
  if (!lowerViews.has(floor))
    lowerViews.set(floor, { ...floor, sportsLower: true });
  return lowerViews.get(floor);
}
const upperViews = new WeakMap();
export function withUpperSportsView(floor) {
  if (floor?.id !== "v-78-floor1" || !floor.sportsPassage || floor.sportsUpper)
    return floor;
  if (!upperViews.has(floor))
    upperViews.set(floor, { ...floor, sportsUpper: true });
  return upperViews.get(floor);
}
const origin = [262.946, -65.0156];
const length = Math.hypot(5.396, 2.191);
const axisU = [5.396 / length, 2.191 / length],
  axisV = [axisU[1], -axisU[0]];
const offset = (x, y) => origin.map((n, i) => n + x * axisU[i] + y * axisV[i]);
const frame = {
  origin: offset(0.12, 0.18),
  axisU,
  axisV,
  size: [5.44, 9.18],
};
export { frame as hallStairFrame };
const world = ([u, v]) =>
  offset(0.12 + frame.size[0] * u, 0.18 + frame.size[1] * v);
const rect = (x, z, X, Z) => [
  [x, z],
  [X, z],
  [X, Z],
  [x, Z],
];
const width = 0.26,
  a = width / 2,
  b = 1 - a;
const lowerStart = [a, 0.723],
  upperEnd = [b, 0.785];
const mid = world([0.5, 0.5]);
const portals = [
  [
    "v-78:floor-0:240:portal:25h",
    "v-78-floor0-area-40",
    [266.047, -68.85957],
    lowerStart,
  ],
  [
    "v-78:floor-1:6lu:portal:6ou",
    "v-78-floor1-area-546",
    [268.049, -71.20257],
    upperEnd,
  ],
];
const aisle = offset(2.92, 7.99);
const returnToStair = offset(0.12 + frame.size[0] * a, 7.99);
const approach = offset(2.93, 2.08);
const underpass = offset(2.95, 6.52);
export const atHallStair = (n) => portals.some(([id]) => n.id === id);
export function sportsHallStair(layout, floor) {
  if (!floor.sportsPassage || !layout.sourceMarkerIds.includes(HALL_STAIR_EDGE))
    return layout;
  const up = floor.id === "v-78-floor1",
    base = up ? -1 : 0;
  // The crossing is raised over the entrance. The two flights have
  // different rises to leave a clear passage below the schematic landing.
  const half = base + 0.635;
  const wall = (from, to) => ({
    from,
    to,
    bottomFraction: -1.04,
    topFraction: -0.02,
    thickness: 0.105,
  });
  const note =
    "Из перехода пройдите прямо между маршами под площадкой к раздевалкам. В большой зал поднимайтесь слева в сторону перехода, затем дважды поверните налево. Второй марш ведёт на площадку перед залом. Размеры и ступени условны.";
  const flight = (from, to, lo, hi) => ({
    ...layout.flights[0],
    from,
    to,
    widthFraction: width,
    baseFraction: lo,
    topFraction: hi,
  });
  const first = rect(0, 0.01, width, 0.815),
    last = rect(1 - width, 0.01, 1, 0.955);
  return {
    ...layout,
    frame,
    geometryCenter: mid,
    center: world([up ? b : a, 0.5]),
    shape: "side-flights-over-through-aisle",
    geometrySource: "sports-hall-flight",
    geometryEvidence: "user-report-in-stair-b",
    placementStatus: "paired-plan-aligned",
    verticalRise: 3.6,
    label: up ? "Лестница к раздевалкам" : "Лестница в большой зал",
    destinationLabel: up ? "К раздевалкам" : "В большой зал",
    pairedLayoutId: hallLayoutId(up ? 0 : 1),
    note,
    evidence: { ...layout.evidence, description: note },
    focusDirectionLocal: [-0.38, 1.64, -1],
    footprint: [
      [0, 0.01],
      [1, 0.01],
      [1, 0.955],
      [1 - width, 0.955],
      [1 - width, 0.18],
      [width, 0.18],
      [width, 0.815],
      [0, 0.815],
    ],
    planFootprints: up ? null : [first, last],
    routeLanding: [
      [a, 0.095],
      [b, 0.095],
    ],
    flights: [
      flight(lowerStart, [a, 0.18], base, half),
      flight([b, 0.18], upperEnd, half, base + 1),
    ],
    landings: [
      { points: rect(0, lowerStart[1], width, 0.815), elevationFraction: base },
      {
        points: rect(0, 0.01, width, 0.18),
        elevationFraction: half,
        railEdges: [0, 3],
      },
      {
        points: rect(width, 0.01, 1 - width, 0.18),
        elevationFraction: half,
        railEdges: [0, 2],
        overPassage: !up,
      },
      {
        points: rect(1 - width, 0.01, 1, 0.18),
        elevationFraction: half,
        railEdges: [0, 1],
      },
      {
        points: rect(1 - width, upperEnd[1], 1, 0.955),
        elevationFraction: base + 1,
        railEdges: [1],
      },
      // Continue the floor below the upper landing. Stopping at the lip
      // would expose the background at oblique camera angles.
      ...(up
        ? [{ points: rect(0, -0.022, 1, 1.05), elevationFraction: base }]
        : []),
    ],
    ...(up
      ? {
          displayCutout: true,
          displayCutoutFootprints: [rect(0, 0.005, 1, upperEnd[1])],
          enclosureWalls: [
            wall([0, 0.005], [0, 1.05]),
            wall([1, 0.005], [1, 1.05]),
            wall([0, 1.05], [1, 1.05]),
            // Keep the passage under the transverse landing open towards Д.
            wall([0, 0.005], [width, 0.005]),
            wall([1 - width, 0.005], [1, 0.005]),
            {
              ...wall([width, 0.005], [1 - width, 0.005]),
              bottomFraction: half,
            },
          ],
        }
      : {}),
  };
}

// Preserve the source chain and the two real door positions. Only the
// illustrated walk inside the vestibule moves to the centre of its aisle.
export function sportsHallWalkingNodes(nodes, edges) {
  const edge = edges.find((e) => e.id === HALL_STAIR_EDGE);
  if (
    edge &&
    (edge.kind !== "stairs" ||
      edge.sourceId !== "tr-H_O_yV9dl" ||
      edge.from !== portals[0][0] ||
      edge.to !== portals[1][0])
  )
    return nodes;
  return nodes.flatMap((n, i) => {
    const prev = nodes[i - 1],
      next = nodes[i + 1];
    if (
      n.sportsPassage &&
      n.areaId === portals[0][1] &&
      n.kind === "waypoint"
    ) {
      const towardsHall = prev?.sportsPassage && prev.areaId !== n.areaId;
      const neighbor = towardsHall ? next : prev;
      const direct = neighbor?.id === "v-78:floor-0:240:door:1wo";
      const head = {
        ...n,
        position: approach,
        ...(direct && towardsHall
          ? {
              passageInstruction:
                "Идите прямо под площадкой между маршами к раздевалкам",
            }
          : {}),
      };
      if (!direct) return [head];
      const through = { ...n, id: n.id + ":aisle", position: underpass };
      if (!towardsHall)
        through.passageInstruction =
          "Идите между маршами под площадкой к переходу в корпус Д";
      return towardsHall ? [head, through] : [through, head];
    }
    const data = portals.find(([id]) => id === n.id);
    if (
      !data ||
      n.kind !== "stairs" ||
      n.areaId !== data[1] ||
      n.position.some((c, j) => Math.abs(c - data[2][j]) > 0.0001)
    )
      return [n];
    const departing = next?.floorId && next.floorId !== n.floorId;
    const arriving = prev?.floorId && prev.floorId !== n.floorId;
    if (!departing && !arriving && i > 0 && i < nodes.length - 1) return [n];
    const atStep = {
      ...n,
      position: world(data[3]),
      sourcePosition: n.position,
      sportsHallStair: true,
    };
    const toward = departing || i === nodes.length - 1;
    const neighbor = toward ? prev : next;
    if (data === portals[1] && neighbor?.id === "v-78:floor-1:6lu:door:65h") {
      // The short change of bearing at the door is not another turn.
      // Stay on the upper landing all the way to the doorway.
      if (arriving)
        atStep.passageWalk = "С верхней площадки войдите в большой зал";
      const top = [
        offset(0.12 + frame.size[0] * b, 8.48),
        offset(2.35, 8.48),
      ].map((position, k) => ({
        ...n,
        id: n.id + ":landing:" + k,
        position,
        kind: "waypoint",
        onSportsLanding: true,
      }));
      const path = [atStep, ...top];
      return toward ? path.reverse() : path;
    }
    if (arriving && data === portals[0])
      atStep.passageWalk = neighbor?.sportsPassage
        ? "Вернитесь к проходу между маршами и идите в сторону корпуса Д"
        : "Сойдите с лестницы в холл спорткомплекса";
    if (!neighbor || data !== portals[0] || neighbor.floorId !== n.floorId)
      return [atStep];
    const leg = [aisle, returnToStair].map((position, k) => ({
      ...n,
      id: n.id + ":aisle:" + k,
      kind: "waypoint",
      position,
      approachToHall: true,
    }));
    if (neighbor.sportsPassage && toward)
      leg[0].passageInstruction = "Поверните налево к лестнице в большой зал";
    leg.push(atStep);
    return toward ? leg : leg.reverse();
  });
}
export function hallStairTransition(node) {
  const down = node.floorId === "v-78-floor1";
  return {
    label: down
      ? "Спуститесь от зала. На площадке дважды поверните направо"
      : "Поднимитесь в сторону перехода. На площадке дважды поверните налево",
    destinationLabel: down ? "К раздевалкам" : "В большой зал",
    mapLabel: down ? "↓ К раздевалкам" : "↑ В большой зал",
    arrivalLabel: down ? "Из большого зала" : "Из холла спорткомплекса",
    geometryStatus: "sports-hall-flight",
  };
}
