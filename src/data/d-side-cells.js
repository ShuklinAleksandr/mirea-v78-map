import { planOutlineKey } from "./plan-guard.js";
import {
  knownWingGeometry,
  knownWingPlan,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";

// ПМ 8.1–8.4, building 6. Only the six unlabelled upper cells
// are complete pairs on consecutive plans. The ground projection on the
// east is a room (№ 5) in the newer data, so it is intentionally absent.
function common(origin, axisU, size, reverse = false) {
  const u = axisU.map((x) => x / Math.hypot(...axisU));
  return {
    origin,
    axisU: u,
    axisV: reverse ? [u[1], -u[0]] : [-u[1], u[0]],
    size,
    status: "interior-of-registered-side-plans",
  };
}
const west = common(
  [225.395582, -22.396463],
  [0.32455372, -0.94586726],
  [4.26, 8.24],
);
const east = common(
  [271.573562, -6.126592],
  [0.328324, -0.94456517],
  [3.96, 8.44],
  true,
);
const entry = common([227.398777, -22.195437], west.axisU, [4.01, 9.34]);

function cell(level, side, id, outline, door, frame, profile) {
  const floorId = "v-78-floor" + level;
  return {
    level,
    side,
    id: "v78-d-" + side + "-" + (level + 1),
    area: floorId + "-area-" + id,
    floorId,
    outline,
    door: door && {
      id: floorId + "-door-" + door[0],
      a: door[1],
      b: door[2],
      node: door[3],
    },
    frame,
    profile,
  };
}
// Upper runs on the rear wall side of each corridor. The nose of the
// incoming flight ends short of the departing one on both sets of plans.
const w = { rear: 0.023, turn: 0.217, nose: 0.668, arrivalNose: 0.62 };
const e = { rear: 0.024, turn: 0.247, nose: 0.696, arrivalNose: 0.657 };
export const dSideCells = [
  cell(0, "west", 21, "fac80892", null, entry, {
    nose: 0.841,
    turn: 0.57,
    rear: 0.465,
  }),
  cell(
    1,
    "west",
    399,
    "55316f89",
    [372, [234.2814, -20.8891], [234.5316, -21.6489], [234.16905, -21.34717]],
    west,
    w,
  ),
  cell(
    2,
    "west",
    280,
    "d7b70b84",
    [311, [233.8354, -21.1823], [234.0848, -21.9424], [233.72255, -21.64031]],
    west,
    w,
  ),
  cell(
    3,
    "west",
    231,
    "6abd9251",
    [235, [234.1808, -21.1985], [234.4217, -21.9614], [234.06283, -21.65521]],
    west,
    w,
  ),
  cell(
    1,
    "east",
    353,
    "1d7a4172",
    [380, [263.8785, -10.1109], [264.135, -10.8686], [264.24356, -10.4096]],
    east,
    e,
  ),
  cell(
    2,
    "east",
    309,
    "abee3968",
    [299, [264.1637, -10.8902], [264.4118, -11.6508], [264.5254, -11.19296]],
    east,
    e,
  ),
  cell(
    3,
    "east",
    224,
    "8565c35e",
    [209, [264.0045, -10.6059], [264.2511, -11.367], [264.36559, -10.90939]],
    east,
    e,
  ),
];
export function dSideOnPlan(floor) {
  if (!knownWingPlan(floor) || floor.buildingLevels?.Д !== floor.level + 1)
    return [];
  return dSideCells.filter((c) => {
    if (c.floorId !== floor.id) return false;
    const p = floor.polygons.find((a) => a.id === c.area);
    if (
      p?.kind !== "unclassified" ||
      p.roomId ||
      planOutlineKey(p) !== c.outline
    )
      return false;
    const d = c.door;
    if (!d) return true;
    const hits = floor.doors?.filter((v) => v.id === d.id);
    return (
      hits?.length === 1 &&
      nearPortal(hits[0].a, d.a) &&
      nearPortal(hits[0].b, d.b)
    );
  });
}
// Clip to each source area on the map. In the graph these barriers act
// only on waypoints in that same area, never on a neighbouring vestibule.
export function dSideBarriers(c) {
  const { nose, arrivalNose, rear } = c.profile;
  const rings = c.level
    ? [
        [
          [-0.24, -0.25],
          [1.24, -0.25],
          [1.24, arrivalNose + 0.022],
          [0.515, arrivalNose + 0.022],
          [0.515, nose + 0.022],
          [-0.24, nose + 0.022],
        ],
      ]
    : [rect(0.002, rear - 0.025, 0.521, nose + 0.018)];
  return rings.map((r) => r.map((p) => toPlan(c.frame, p)));
}
export function dSideGraphBarriers(graph) {
  const byArea = new Map(dSideCells.map((c) => [c.area, []]));
  for (const n of graph.nodes) byArea.get(n.areaId)?.push(n);
  const result = new Map();
  for (const c of dSideCells) {
    if (
      !knownWingGeometry(graph, c.level) ||
      graph.floors?.[c.floorId]?.buildingLevels?.Д !== c.level + 1
    )
      continue;
    const nodes = byArea.get(c.area);
    if (
      !nodes.length ||
      nodes.some(
        (n) =>
          n.floorId !== c.floorId ||
          n.roomId ||
          !["waypoint", "door"].includes(n.kind),
      )
    )
      continue;
    const doors = nodes.filter((n) => n.kind === "door");
    if (
      c.door
        ? doors.length !== 1 || !nearPortal(doors[0].position, c.door.node)
        : doors.length
    )
      continue;
    result.set(c.area, dSideBarriers(c));
  }
  return result;
}
