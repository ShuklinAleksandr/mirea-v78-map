import { findIRouteOptions } from "./i-route-options.js";
import {
  localBreak,
  referenceBreak,
  sectionEndpointMatches,
} from "./local-sections.js";
import { printerBreak } from "./printer-sections.js";
import { towerBreak } from "./tower-breaks.js";

const key = (v) => (typeof v === "string" ? v : v?.roomId || v?.id);

function towerPieces(graph, room, leaving) {
  const ends = towerBreak(graph, room);
  if (!ends) return;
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
  return { pieces, gap };
}

// Offer each piece separately only after the normal request has failed.
// Never return an implicitly selected route or connect the two endpoints.
// Each click and shared link recomputes both paths with the same constraints.
export function withRouteSections(graph, from, to, options, failure, selected) {
  if (
    failure.ok ||
    failure.code !== "no-path" ||
    failure.unavailableEndpoints?.length !== 1 ||
    !["v-86", "s-20"].includes(graph.campusId) ||
    options.accessible ||
    options.withoutStairs
  )
    return failure;
  const leaving = failure.unavailableEndpoints[0] === "from";
  const target = key(leaving ? from : to);
  const room = graph.rooms[target];
  const info =
    printerBreak(graph, target, leaving, options) ||
    towerPieces(graph, room, leaving) ||
    localBreak(graph, target, leaving) ||
    referenceBreak(graph, target, leaving);
  if (!info) return failure;
  const { pieces, gap } = info;
  const choices = [];
  let chosen;
  for (const piece of pieces) {
    const { id, point, atStart, label } = piece;
    const route = findIRouteOptions(
      info.graph || graph,
      atStart ? point : piece.inner || from,
      atStart ? piece.inner || to : point,
      options,
    );
    if (
      !route.ok ||
      !route.edges.length ||
      !sectionEndpointMatches(route, piece) ||
      (info.valid && !info.valid(route, piece))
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
    piece: { point, atStart, label, location, walk },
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
    viaLabel: point.approachLabel || point.label,
    message,
    directions: gap,
  };
  const boundary = atStart ? route.start : route.end;
  const guided = route.steps.map((s, i) =>
    i === 0 && (walk || atStart) ? { ...s, text: walk || message } : s,
  );
  const steps = atStart
    ? guided
    : [
        ...guided.filter((s) => s.kind !== "arrive"),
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
