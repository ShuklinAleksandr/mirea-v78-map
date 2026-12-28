import { findIRouteOptions } from "./i-route-options.js";
import { towerBreak } from "./tower-breaks.js";

const key = (v) => (typeof v === "string" ? v : v?.roomId || v?.id);

// Offer each piece separately only after the normal request has failed.
// Never return an implicitly selected route or connect the two endpoints.
// Each click and shared link recomputes both paths with the same constraints.
export function withRouteSections(graph, from, to, options, failure, selected) {
  if (
    failure.ok ||
    failure.code !== "no-path" ||
    failure.unavailableEndpoints?.length !== 1 ||
    graph.campusId !== "v-86" ||
    options.accessible ||
    options.withoutStairs
  )
    return failure;
  const leaving = failure.unavailableEndpoints[0] === "from";
  const room = graph.rooms[key(leaving ? from : to)];
  const ends = towerBreak(graph, room);
  if (!ends) return failure;
  const { landing, hall } = ends;
  const floor = room.physicalLevel;
  const gap = `Корпус ${room.building}, ${floor} этаж. Проход между площадкой и коридором не подтверждён.`;
  const pieces = [
    {
      id: "landing",
      point: landing,
      atStart: leaving,
      label:
        (leaving ? "С площадки " : "До площадки ") +
        room.building +
        " · " +
        floor +
        " этаж",
      location: `на площадке лестницы корпуса ${room.building} на ${floor} этаже`,
    },
    {
      id: "hall",
      point: hall,
      atStart: !leaving,
      label:
        (leaving ? "До коридора" : "Из коридора") +
        hall.label.slice("Коридор".length),
      location: "в " + hall.label.replace(/^Коридор/u, "коридоре"),
    },
  ];
  if (leaving) pieces.reverse();
  const choices = [];
  let chosen;
  for (const piece of pieces) {
    const { id, point, atStart, label } = piece;
    const route = findIRouteOptions(
      graph,
      atStart ? point : from,
      atStart ? to : point,
      options,
    );
    if (
      !route.ok ||
      !route.edges.length ||
      (atStart ? route.start : route.end).roomId !== point.id ||
      (atStart ? route.graphNodes[0] : route.graphNodes.at(-1)).id !==
        point.nodeId
    )
      continue;
    // The local path must stay entirely on the requested floor.
    if (
      id === "hall" &&
      (route.segments.length !== 1 ||
        route.segments[0].floorId !== room.floorId)
    )
      continue;
    choices.push({ id, label });
    if (id === selected) chosen = { route, piece };
  }
  if (!choices.length) return failure;
  if (!chosen) return { ...failure, sectionChoices: choices };
  const {
    route,
    piece: { point, atStart, label, location },
  } = chosen;
  const requested = atStart ? from : to;
  const place = graph.rooms[key(requested)] || requested;
  const message =
    (atStart ? "Начните " : "Участок заканчивается ") + location + ". " + gap;
  const leg = {
    kind: "unmapped-section",
    geometryAvailable: false,
    label: place.label,
    viaRoomId: point.id,
    viaLabel: point.label,
    message,
    directions: gap,
  };
  const boundary = atStart ? route.start : route.end;
  const steps = atStart
    ? route.steps.map((s, i) => (i === 0 ? { ...s, text: message } : s))
    : [
        ...route.steps.filter((s) => s.kind !== "arrive"),
        {
          kind: "manual-entry",
          text: message,
          position: boundary.point,
          floorId: boundary.floorId,
        },
      ];
  return {
    ...route,
    partial: true,
    steps,
    routeSection: { id: selected, label, gap },
    sectionChoices: choices,
    [atStart ? "requestedOrigin" : "requestedDestination"]: {
      roomId: key(requested),
      label: place.label,
      floorId: place.floorId,
    },
    [atStart ? "firstLeg" : "lastLeg"]: leg,
    [atStart ? "originStatus" : "distanceStatus"]: "section-only",
    durationModel:
      "Время указано только для выбранного участка. Скорость по плану 1,1 м/с." +
      (route.transitions.length
        ? " На каждый переход по лестнице заложено 30 секунд."
        : "") +
      " Ожидание и ограничения не учтены.",
  };
}
