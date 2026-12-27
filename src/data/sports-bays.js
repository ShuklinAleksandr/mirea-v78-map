import { planOutlineKey } from "./plan-guard.js";
import { knownWingPlan, nearPortal, rect, toPlan } from "./standard-stairs.js";

// Building 5 · ПМ 7.1/7.2, PDF pages 82–83. The two levels share a
// module inside the intersection of each pair of native cells.
// Width 5.38 m on the lower plan. Length 9.22 m on the upper plan.
// On the upper plan the entrance platform ends 30 pixels into a
// 109-pixel cell. The flights are 22 of 63 pixels wide, 43 pixels long.
// The lower plate shows only the cut of each flight. Do not copy its
// visible number of lines as the number of real steps.
function cell(origin, span, inset, ids, keys, doors) {
  const axisU = span.map((x) => x / Math.hypot(...span));
  const axisV = [axisU[1], -axisU[0]];
  const frame = {
    axisU,
    axisV,
    size: [5.38, 9.22],
    origin: origin.map((x, i) => x + axisU[i] * inset + axisV[i] * 0.26),
  };
  return {
    frame,
    levels: ids.map((n, i) => ({
      area: "v-78-floor" + i + "-area-" + n,
      key: keys[i],
      doorId: "v-78-floor" + i + "-door-" + doors[i][0],
      a: doors[i][1],
      b: doors[i][2],
    })),
  };
}

export const sportA = cell(
  [235.515, -75.9426],
  [5.481, 2.179],
  0.335,
  [271, 545],
  ["2517f354", "fd488908"],
  [
    [148, [239.9702, -84.762], [240.7123, -84.4633]],
    [406, [242.1525, -83.9114], [242.8985, -83.6224]],
  ],
);
export const sportB = cell(
  [262.946, -65.0156],
  [5.396, 2.191],
  0.16,
  [40, 546],
  ["2b0fbde7", "9336a1c6"],
  [
    [140, [270.4185, -72.5764], [271.1577, -72.2705]],
    [405, [268.4515, -73.4482], [269.1974, -73.159]],
  ],
);
export function sportsBayMatches(floor, bay) {
  if (!floor?.sportsPassage || !knownWingPlan(floor)) return false;
  const ref = bay.levels[floor.level];
  if (!ref) return false;
  const areas = floor.polygons?.filter((p) => p.id === ref.area);
  const doors = floor.doors?.filter((d) => d.id === ref.doorId);
  return (
    areas?.length === 1 &&
    areas[0].kind === "unclassified" &&
    !areas[0].roomId &&
    planOutlineKey(areas[0]) === ref.key &&
    doors?.length === 1 &&
    nearPortal(doors[0].a, ref.a) &&
    nearPortal(doors[0].b, ref.b)
  );
}

const width = 22 / 63,
  turn = 36 / 109,
  lip = 79 / 109;
export const hallDimensions = { width, turn, lip };
export const lowerStart = [width / 2, lip],
  upperEnd = [1 - width / 2, lip];
export function bayObstacles(bay, up) {
  // Allow for a handrail and a little clearance as the path turns past a nosing.
  const bounds = up
    ? [rect(-0.15, -0.05, 1.15, lip + 0.015)]
    : [
        rect(-0.15, -0.05, width + 0.044, lip + 0.02),
        rect(1 - width - 0.044, -0.05, 1.15, lip + 0.02),
      ];
  return bounds.map((r) => r.map((p) => toPlan(bay.frame, p)));
}
