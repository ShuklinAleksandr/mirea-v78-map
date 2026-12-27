// Fire plans 3221, 3226 and 3236–37 and both ends of sheet A3.
// Locally +U goes out to the end of the wing. +V goes from the numbered
// classroom towards the long windows. At A146 +V goes away from the door.
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { planOutlineKey } from "./plan-guard.js";
import { fitWalkingSurface } from "./walk-surface.js";

export const backStair = {
  polygonId: "v-78--floor-1--68n",
  layoutId: "v78-А-1-U у А-146",
  floorId: "v-78-floor1",
  note: "Лестница между А-144 и А-148. Разворот у дальней стены. Направление подъёма и выход на другой этаж не подтверждены.",
};
const first = {
  ...backStair,
  level: 1,
  key: "69y",
  outline: "1bc8d0d7",
  photo: 3221,
  frame: {
    origin: [93.4819, -3.9476],
    axisU: [-0.947348, -0.320205],
    axisV: [0.320205, -0.947348],
    size: [4.295, 5.9648],
  },
  portals: [["5uo", 79, [90.95178, -4.95638], [90.79602, -4.48126]]],
};
const west = {
  layoutId: "v78-А-3-Малая U у А-324",
  polygonId: "v-78-floor3-area-35",
  key: "csa",
  level: 3,
  outline: "b387bdc0",
  photo: 3236,
  frame: {
    origin: [-83.8178, 25.9097],
    axisU: [-0.958171, 0.286198],
    axisV: [-0.286198, -0.958171],
    size: [5.905, 6.7114],
  },
  portals: [
    ["cj4", 14, [-90.07764, 24.73677], [-90.55307, 24.89161]],
    ["cjm", 32, [-85.44951, 20.97679], [-84.97256, 20.82673]],
    ["cjy", 44, [-86.33835, 26.52689], [-86.19525, 27.00598]],
    ["ck6", 52, [-84.58365, 23.87424], [-84.10264, 23.73774]],
  ],
  room: "А-324",
  lane: 2.92,
};
const east = {
  layoutId: "v78-А-3-ступени у А-313",
  polygonId: "v-78-floor3-area-48",
  key: "csn",
  level: 3,
  outline: "4d7b0a2c",
  photo: 3226,
  frame: {
    origin: [181.46, 24.8304],
    axisU: [0.94931621, 0.31432266],
    axisV: [0.31432266, -0.94931621],
    size: [5.83, 6.88],
  },
  portals: [
    ["cis", 2, [187.58503, 24.22075], [188.05682, 24.38634]],
    ["cj7", 17, [183.86853, 25.36455], [183.71137, 25.83921]],
    ["cje", 24, [182.47884, 22.54926], [182.0042, 22.39207]],
    ["cjl", 31, [169.29136, 15.75448], [168.81627, 15.59864]],
  ],
  room: "А-313",
  lane: 2.5,
};
export const lectureEnds = [first, west, east];
export const lectureUv = (cell, x, z) => [
  x / cell.frame.size[0],
  z / cell.frame.size[1],
];
const prefix = (c) => "v-78:floor-" + c.level + ":" + c.key + ":";

export function lectureEndOnPlan(c, floor) {
  if (
    !knownWingPlan(floor) ||
    floor.level !== c.level ||
    floor.buildingLevels?.А !== c.level ||
    planOutlineKey(floor.polygons?.find((a) => a.id === c.polygonId)) !==
      c.outline
  )
    return false;
  return c.portals.every(([, index, p, q]) => {
    const d = floor.doors?.find((d) => d.id === floor.id + "-door-" + index);
    return (
      d?.a &&
      d.b &&
      nearPortal(
        d.a.map((v, i) => (v + d.b[i]) * 0.5),
        p.map((v, i) => (v + q[i]) * 0.5),
      )
    );
  });
}

// The outside end of just one band meets a door on the same sheet.
// Keep its path clear. The far band has no corresponding exit on A3,
// so neither a transverse shortcut nor an extra floor change is justified.
export function lectureBarriers(c) {
  const local =
    c === first
      ? [rect(-0.08, 0.277, 1.08, 1.06), rect(-0.08, -0.06, 0.49, 0.28)]
      : [
          rect(1.76, c.lane + 0.91, 6.12, 6.42),
          rect(1.76, c.lane - 1.1, 5.63, c.lane - 0.89),
        ].map((r) => r.map(([x, z]) => lectureUv(c, x, z)));
  return local.map((r) => r.map((p) => toPlan(c.frame, p)));
}
function adjustments(c) {
  if (c === first) return { anchor: [2.78, 0.82] };
  const v = c.lane;
  return c === west
    ? {
        n0: [0.82, 5.61],
        n1: [1.08, 3.54],
        n2: [4.82, v],
        n3: [3.1, v],
        n4: [0.79, 2.49],
        n5: [1.12, 1.19],
        n6: [4.68, 0.78],
        anchor: [0.71, v],
      }
    : {
        n4: [0.49, 5.08],
        n5: [1.04, 4.52],
        n6: [1.23, 4.13],
        n7: [0.56, 2.31],
        n8: [4.83, v],
        n9: [1.25, 1.0],
        anchor: [0.96, 3.96],
      };
}

const cache = new WeakMap();
export function withLectureSteps(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.lectureSteps ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const groups = new Map(lectureEnds.map((c) => [c.polygonId, []]));
  const byDoor = new Map(
    lectureEnds.flatMap((c) => c.portals.map(([key]) => [key, []])),
  );
  const opposite = new Map();
  for (const n of graph.nodes) {
    groups.get(n.areaId)?.push(n);
    if (n.kind === "door" && byDoor.has(n.id.split(":").at(-1)))
      opposite.set(n.id, n);
  }
  for (const e of graph.edges)
    if (e.kind === "door") byDoor.get(e.sourceId)?.push(e);
  const positions = new Map(),
    barriers = new Map(),
    lectureSteps = [];
  for (const c of lectureEnds) {
    const f = "v-78-floor" + c.level,
      list = groups.get(c.polygonId),
      stem = prefix(c);
    if (
      !knownWingGeometry(graph, c.level) ||
      graph.floors?.[f]?.buildingLevels?.А !== c.level ||
      !list.length ||
      list.some(
        (n) =>
          n.floorId !== f ||
          n.sourceLevel !== c.level ||
          !n.id.startsWith(stem) ||
          (n.building && n.building !== "А") ||
          !["waypoint", "door"].includes(n.kind),
      ) ||
      list.filter((n) => n.kind === "door").length !== c.portals.length ||
      !c.portals.every(([key, , p, q]) => {
        const local = stem + "door:" + key,
          links = byDoor.get(key);
        if (links.length !== 1) return false;
        const e = links[0],
          other = opposite.get(e.from === local ? e.to : e.from);
        return (
          e.bidirectional &&
          e.eligible &&
          (e.from === local || e.to === local) &&
          other?.floorId === f &&
          nearPortal(list.find((n) => n.id === local)?.position, p) &&
          nearPortal(other.position, q)
        );
      })
    )
      continue;
    const bends = Object.entries(adjustments(c));
    if (
      bends.some(
        ([key]) =>
          !list.some((n) => n.id === stem + key && n.kind === "waypoint"),
      )
    )
      continue;
    for (const [key, p] of bends)
      positions.set(stem + key, toPlan(c.frame, lectureUv(c, ...p)));
    barriers.set(c.polygonId, lectureBarriers(c));
    lectureSteps.push(c.polygonId);
  }
  if (!positions.size) return graph;
  const fit = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "a-lecture-steps",
  });
  const result = { ...fit, lectureSteps };
  cache.set(graph, result);
  return result;
}

export function backStairLabel(graph, id) {
  if (id === first.polygonId && graph.lectureSteps?.includes(id))
    return "Лестница А-146";
}

// Place the cue before the run, including for the reverse journey.
// The arrows are evacuation directions. They do not prove an ascent.
export function lectureStepDirections(
  graph,
  { floorId, nodes, points },
  steps,
) {
  if (floorId !== "v-78-floor3" || !graph.lectureSteps) return;
  for (const c of [west, east]) {
    if (!graph.lectureSteps.includes(c.polygonId)) continue;
    const d = nodes.findIndex(
      (n) => n.id === prefix(c) + "door:" + c.portals[0][0],
    );
    if (d < 0) continue;
    const out = nodes[d + 1]?.areaId !== c.polygonId;
    let i = d;
    if (out) {
      // The A313 area extends back to a portal 20 m from the run.
      // Warn at the actual approach, even on a trip across the whole wing.
      while (
        i > 0 &&
        nodes[i - 1].areaId === c.polygonId &&
        Math.hypot(
          points[d][0] - points[i - 1][0],
          points[d][1] - points[i - 1][1],
        ) <= 7.5
      )
        i--;
    } else if (i > 0) i--;
    const p = points[i],
      message = "У " + c.room + " есть ступени";
    const turn = steps.find((s) => s.kind === "turn" && s.position === p);
    if (turn) turn.text += ". " + message;
    else
      steps.push({
        kind: "walk",
        floorId,
        environment: "indoor",
        position: p,
        text: message,
      });
  }
  steps.sort((a, b) => points.indexOf(a.position) - points.indexOf(b.position));
}
