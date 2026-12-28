import { getObservedFloorView } from "../map/hall-adjacency.js";
import { adjacentDoors, floorSources, graphSources } from "./adjacent-doors.js";
import { findIRouteOptions } from "./i-route-options.js";
import { planOutlineKey } from "./plan-guard.js";
import { createRouteTrackingSurfaceGuard } from "./route-tracking-surface.js";

const pairs = new Map();
for (const row of adjacentDoors) {
  const [, a, b] = row;
  pairs.set(a + "|" + b, row);
  pairs.set(b + "|" + a, row);
}
const key = (v) => (typeof v === "string" ? v : v?.roomId || v?.id);

function reviewedOpenings(graph, floor, row, passage) {
  const [fid, a, b, labelA, labelB, , , numbers, shapes, outline] = row;
  if (
    graph.source?.sha256 !== graphSources[graph.campusId] ||
    floor?.source?.svgSha256 !== floorSources[fid] ||
    floor?.campusId !== graph.campusId ||
    !Array.isArray(floor.doors) ||
    !Array.isArray(floor.polygons) ||
    graph.rooms[a]?.floorId !== fid ||
    graph.rooms[b]?.floorId !== fid ||
    graph.rooms[a]?.kind !== "room" ||
    graph.rooms[b]?.kind !== "room" ||
    graph.rooms[a]?.label !== labelA ||
    graph.rooms[b]?.label !== labelB
  )
    return;
  const areas = [a, passage, b].map((id) =>
    floor.polygons.find((p) => p.id === id),
  );
  if (areas.some((p, i) => planOutlineKey(p) !== shapes[i])) return;
  const ids = numbers.map((n) => fid + "-door-" + n);
  const raw = ids.map((id) => floor.doors.find((d) => d.id === id));
  if (
    raw.some((d) => d?.source !== "source-svg-door-opening") ||
    planOutlineKey({ points: raw.flatMap((d) => [d.a, d.b]) }) !== outline
  )
    return;
  // Some doors (О-203 and the Altair partition) are aligned with the
  // panoramas on the displayed plan. Compare the graph against that plan.
  const view = getObservedFloorView(floor);
  return ids.map((id) => view.doors.find((d) => d.id === id));
}

// Check every change of area in order, even when the path includes
// invisible anchors or the simplified line ends on a door centre.
function matches(route, floor, areas, edges, openings) {
  if (
    !route?.ok ||
    route.partial ||
    route.routeSection ||
    route.routeOptions ||
    route.segments.length !== 1 ||
    route.segments[0].floorId !== floor.id ||
    route.transitions.length ||
    route.start.roomId !== areas[0] ||
    route.end.roomId !== areas.at(-1) ||
    route.graphNodes.length !== route.edges.length + 1
  )
    return false;
  let index = 0;
  for (const [i, e] of route.edges.entries()) {
    const a = route.graphNodes[i],
      b = route.graphNodes[i + 1];
    if (a.areaId !== areas[index] || !e.eligible || !e.bidirectional)
      return false;
    if (e.kind !== "door") {
      if (b.areaId !== a.areaId) return false;
      continue;
    }
    const door = openings[index];
    if (!door || e.id !== edges[index] || b.areaId !== areas[index + 1])
      return false;
    const delta = (k) =>
      (a.position[k] + b.position[k] - door.a[k] - door.b[k]) / 2;
    if (!(Math.hypot(delta(0), delta(1)) < 0.03)) return false;
    index++;
  }
  if (index !== edges.length) return false;
  const points = route.segments[0].points;
  if (index === 1) return points.length === 2;
  // Thresholds are covered by the door checks above. Inside the passage,
  // the displayed line must also clear partitions, walls and fixed obstacles.
  const clear = createRouteTrackingSurfaceGuard(floor, {
    requireSourceArea: true,
  });
  return (
    points.length >= 4 &&
    points.slice(2, -1).every((p, i) => clear(points[i + 1], p, areas[1]))
  );
}

function choice(route, id, label, description, departure) {
  return {
    id,
    label,
    description,
    route: {
      ...route,
      // Keep any more specific instruction from the walkthrough, including
      // the balance row and the fire extinguisher at О-203.
      steps: route.steps.map((step) =>
        step.kind === "start" && departure
          ? {
              ...step,
              text: step.text.replace(/Начните у двери(?=\.|$)/u, departure),
            }
          : step,
      ),
      adjacentDoor: true,
      adjacentNote:
        id === "corridor"
          ? label + " · две отдельные двери"
          : route.adjacentNote || label + " · проверьте, открыт ли проход",
      routeOptionId: id,
      routeOptionLabel: label,
    },
  };
}

const warning =
  "Общая дверь есть на плане. Проход не подтверждён, уточните на месте.";

// The old route is always preserved. Only offer an alternative for a
// reviewed pair of real rooms when both complete paths still exist.
export function withAdjacentDoorOptions(graph, from, to, options, result) {
  if (
    !result?.ok ||
    result.partial ||
    result.routeOptions ||
    result.routeSection ||
    from?.kind === "user-location" ||
    to?.kind === "user-location"
  )
    return result;
  const start = key(from),
    end = key(to);
  const row = pairs.get(start + "|" + end);
  if (!row) return result;
  const [fid, a, , , , middle, numbers] = row;
  const [inside, left, right] = numbers.map(
    (n) => graph.campusId + ":edge:" + n,
  );
  const passage = fid + "-area-" + middle;
  const disputed = inside === "v-78:edge:19664";
  const direct =
    disputed && result.edges.some((e) => e.id === inside)
      ? {
          ...result,
          adjacentNote: "Общая дверь на плане. Проход не подтверждён.",
          steps: result.steps.map((step) =>
            step.kind === "start"
              ? { ...step, text: step.text.replace(/\.?$/, ". ") + warning }
              : step,
          ),
        }
      : result;
  const floor = options.walkingFloors?.find((f) => f?.id === fid);
  const doors = reviewedOpenings(graph, floor, row, passage);
  if (!doors || !matches(direct, floor, [start, end], [inside], [doors[0]]))
    return direct;
  const corridor = findIRouteOptions(graph, from, to, {
    ...options,
    blockedEdgeIds: [...(options.blockedEdgeIds || []), inside],
  });
  const forward = start === a;
  if (
    !matches(
      corridor,
      floor,
      [start, passage, end],
      forward ? [left, right] : [right, left],
      forward ? [doors[1], doors[2]] : [doors[2], doors[1]],
    )
  )
    return direct;
  const altair = inside === "v-86:edge:3961";
  const variants = [
    choice(
      corridor,
      "corridor",
      altair ? "Через холл" : "Через коридор",
      altair
        ? "Через две двери у лестницы"
        : "Две отдельные двери на одном этаже.",
      altair ? "Выйдите в холл у лестницы" : "Выйдите через дверь в коридор",
    ),
    choice(
      direct,
      "shared-door",
      altair ? "Через перегородку" : "Через общую дверь",
      disputed
        ? warning
        : altair
          ? "Если открыта дверь в синей перегородке."
          : "Уточните на месте, открыта ли дверь между помещениями.",
      disputed
        ? null
        : altair
          ? "Проверьте, открыта ли синяя перегородка"
          : "В соседнее помещение ведёт общая дверь. Проверьте, открыта ли она",
    ),
  ];
  return { ...variants[0].route, routeOptions: variants };
}
