import { planOutlineKey } from "./plan-guard.js";
import {
  nearPortal,
  knownWingGeometry,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { iMainStairReferences } from "./i-main-stair.js";
import { fitWalkingSurface } from "./walk-surface.js";

const { frame, floorId } = iMainStairReferences[0];
export const cyberArea = "v-78--floor-1--6h2";
export const cyberFrame = { ...frame, size: [1, 1] };
const point = (uv) => toPlan(cyberFrame, uv);

// Ground-plane control and residuals: docs/vr-audit/ground-fit.json.
// These rounded coordinates represent the vestibule in mirea-238/239.
// They are neither surveyed dimensions nor entrances to new rooms.
const front = 11,
  corner = 7.55,
  left = 5.56,
  right = 7.03;
export const cyberEntry = { front, corner, left, right };
const glass = "cyber-vestibule-glass";
const areaKey = "0985e10b";
const limits = [
  [4.91, corner - 0.19, front + 0.19, corner + 0.19],
  [front - 0.19, 4.91, front + 0.19, left + 0.18],
  [front - 0.19, right - 0.18, front + 0.19, corner + 0.19],
  // The trophy case against the same wall as the exit.
  [9.47, 4.93, 10.51, 5.63],
].map((r) => rect(...r).map(point));
const west = [
  [-53.372, 57.5074],
  [-52.375, 60.5804],
];
const panel = [
  [-52.9438, 58.8272],
  [-52.6969, 59.5882],
];
const main = [
  [-51.004, 56.7657],
  [-50.2406, 56.5265],
];
const same = (w, [a, b]) => nearPortal(w.a, a) && nearPortal(w.b, b);
function joint(a, b, axis, target) {
  const local = (p) =>
    (p[0] - frame.origin[0]) * axis[0] + (p[1] - frame.origin[1]) * axis[1];
  const t = (target - local(a)) / (local(b) - local(a));
  return a.map((v, i) => v + (b[i] - v) * t);
}

// Use the existing SVG closed stroke inside the continuous west wall.
// Keep the full barrier, with a different material only on that panel.
// No catalogue destination, connection to area 457 or room split.
export function cyberVestibule(floor, byId) {
  if (
    floor.id !== floorId ||
    floor.cyberVestibule ||
    planOutlineKey(byId.get(cyberArea)) !== areaKey ||
    planOutlineKey(byId.get("v-78-floor1-area-457")) !== "8a80b0fb" ||
    !floor.doors.some((d) => d.id === floorId + "-door-397" && same(d, main))
  )
    return floor;
  const [cover, leaf] = [west, panel].map((segment) => {
    const matches = floor.walls.filter(
      (w) => w.source === "source-svg-boundary" && same(w, segment),
    );
    return matches.length === 1 ? matches[0] : null;
  });
  if (!cover || !leaf) return floor;
  const end = joint(...west, frame.axisV, corner);
  const [a, b] = panel.map((p) =>
    joint(
      ...west,
      frame.axisV,
      (p[0] - frame.origin[0]) * frame.axisV[0] +
        (p[1] - frame.origin[1]) * frame.axisV[1],
    ),
  );
  const start = joint(
    [-42.994, 54.2624],
    [-48.012, 55.8284],
    frame.axisU,
    front,
  );
  const walls = floor.walls.flatMap((w) =>
    w === leaf
      ? []
      : w === cover
        ? [
            { ...cover, b: a },
            {
              ...leaf,
              a,
              b,
              source: "plan-door-no-public-link",
              width: 0.11,
              scene: "mirea-238",
              tint: 0x754836,
            },
            { ...cover, a: b, b: end },
            { ...cover, a: end },
          ]
        : [w],
  );
  const turn = point([front, corner]);
  for (const [a, b] of [
    [start, point([front, left])],
    [point([front, right]), turn],
    [turn, end],
  ]) {
    walls.push({
      a,
      b,
      width: 0.066,
      source: glass,
      confidence: "approximate-plan-registration",
      areaId: cyberArea,
    });
  }
  return {
    ...floor,
    cyberVestibule: true,
    walls,
    fixedObstacles: [
      ...(floor.fixedObstacles || []),
      ...limits.map((points) => ({ areaId: cyberArea, points, source: glass })),
    ],
  };
}

const cache = new WeakMap();
const prefix = "v-78:floor-1:6id:";
const moves = [
  ["n27", [-48.542, 58.85743], [front, 6.33]],
  ["n32", [-49.802, 59.27743], [7.8, 6.33]],
  ["n37", [-50.012, 59.69743], [6.88, 6.33]],
];
export function withCyberVestibuleAccess(graph) {
  if (
    !graph?.vrLocations ||
    !graph.iMainStair ||
    graph.cyberVestibule ||
    !knownWingGeometry(graph, 1) ||
    graph.rooms[cyberArea]?.nodeId !== prefix + "anchor"
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === cyberArea).map((n) => [n.id, n]),
  );
  const door = nodes.get(prefix + "door:64x");
  if (
    door?.kind !== "door" ||
    !nearPortal(door.position, [-50.54759, 56.88467])
  )
    return graph;
  const positions = new Map();
  for (const [key, old, uv] of moves) {
    const n = nodes.get(prefix + key);
    if (n?.kind !== "waypoint" || n.roomId || !nearPortal(n.position, old))
      return graph;
    positions.set(n.id, point(uv));
  }
  const result = fitWalkingSurface(graph, {
    positions,
    barriers: new Map([[cyberArea, limits]]),
    reason: glass,
  });
  result.cyberVestibule = true;
  cache.set(graph, result);
  return result;
}
