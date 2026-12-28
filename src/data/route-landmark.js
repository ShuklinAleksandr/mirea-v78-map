import { corridorApproach, corridorText } from "./corridor-approaches.js";
import { iCorridorApproach, iCorridorText } from "./i-corridor-landmarks.js";
import { entryForPart } from "./numbered-rooms.js";
import { paradeApproach, underParade } from "./stromynka-main.js";
import { bioApproach, t119 } from "./t119.js";
import { auditorium, conferenceLanding } from "./conference.js";
import reference from "./route-landmarks.json" with { type: "json" };

import campusPlans from "./campus-route-landmarks.json" with { type: "json" };
import { g322Landmark } from "./g322-routing.js";
import { v86Observation } from "./vernadsky86-places.js";
import { lockerPosition } from "./sports-complex.js";
import { isClinicAnnex } from "./entrance-hints.js";

// Student Union freshman guides, 2022 p. 83 and 2023 p. 81. After К-8
// the only down flight towards the Л-021…Л-037 wing is the one at Л-116.
// No source door connects Л-036, so stop at the *lower* stair portal.
function medicalLanding(graph, room) {
  const edgeId = "v-86:edge:5787";
  const point = graph.nodes.find((n) => n.id === "v-86:floor-0:gz:portal:j6");
  if (
    room.label !== "Л-036" ||
    room.building !== "Л" ||
    point?.floorId !== room.floorId ||
    point.kind !== "stairs"
  )
    return null;
  const via = edgeId + "@stairs:" + point.position.join(",");
  return {
    via,
    edge: edgeId,
    scope: "same-floor",
    building: room.building,
    physicalLevel: room.physicalLevel,
    landing: {
      id: via,
      kind: "stairs",
      floorId: point.floorId,
      campusId: graph.campusId,
      label: "Лестница у К-8",
      position: point.position,
      sourceIds: [edgeId],
      nodeId: point.id,
    },
  };
}

export function routeLandmark(graph, id) {
  const previous = originalLandmark(graph, id);
  return corridorApproach(graph, id, previous) || previous;
}

function originalLandmark(graph, id) {
  const room = graph.rooms?.[id];
  const plan =
    graph.campusId === "v-78" ? reference : campusPlans[graph.campusId];
  if (!room || !plan || graph.source?.sha256 !== plan.sourceSha256) return null;
  if (graph.g322 && room.g322) return g322Landmark(room);
  if (plan === reference && id === auditorium)
    return conferenceLanding(graph, room);
  if (plan === reference) {
    const corridor = iCorridorApproach(graph, id);
    const previous = plan.rooms[id] || null;
    return corridor ? { ...corridor, previous } : previous;
  }
  const hash = plan.geometrySha256[room.floorId];
  if (!hash || hash !== graph.source.geometrySha256?.[room.floorId])
    return null;
  if (id === "v-86--floor-0--hz") return medicalLanding(graph, room);
  if (id === t119) return bioApproach(graph);
  if (underParade.includes(id)) return paradeApproach(graph, id);
  const marker = plan.rooms[id],
    via = graph.rooms[marker?.via];
  if (
    !marker ||
    !via ||
    via.floorId !== room.floorId ||
    (room.building && room.building !== via.building)
  )
    return null;
  return {
    ...marker,
    scope: "same-floor",
    building: room.building,
    physicalLevel: room.physicalLevel,
  };
}

export function landmarkEndpoint(marker) {
  return (
    marker.corridor ||
    marker.landing || {
      kind: "plan-landmark-door",
      roomId: marker.via,
      doorEdgeId: marker.edge,
    }
  );
}

// The only known landmark may coincide with the other selected point.
// That leaves no mapped part of the trip. Keep a no-path response with
// a precise description rather than announcing a zero-distance arrival.
export function landingGap(failure, id, atStart) {
  let message;
  if (id === auditorium)
    message = atStart
      ? "От зала «Черепаха» до нижней площадки лестницы у столиков проход на плане не подтверждён. Уточните выход у организаторов."
      : "Выбрана нижняя площадка лестницы у столиков. От неё до зала «Черепаха» проход на плане не подтверждён. Уточните вход у организаторов.";
  else if (id === "v-86--floor-0--hz")
    message = atStart
      ? "От медпункта Л-036 до нижней площадки лестницы у К-8 путь на плане не отмечен. Уточните выход у сотрудников."
      : "Выбрана нижняя площадка лестницы у К-8. По памятке идите прямо по коридору и ищите дверь Л-036 справа. Этот участок на плане не отмечен.";
  else return null;
  return { ...failure, reason: "only-unmapped-leg", message };
}

// Keep the actual graph endpoints and all visible geometry. The uncharted
// distance is a plan-space separation, never part of walking time or length.
export function labelLandmark(route, graph, id, landmark, atStart) {
  const room = graph.rooms[id];
  const via =
    landmark.corridor || landmark.landing || graph.rooms[landmark.via];
  const end = atStart ? route.start : route.end;
  const node = atStart ? route.nodes[0] : route.nodes.at(-1);
  if (!via || end.roomId !== landmark.via) return null;
  const iStop = landmark.corridor && iCorridorApproach(graph, id);
  const section = landmark.corridor && corridorApproach(graph, id);
  if (landmark.corridor) {
    if (
      (id !== t119 &&
        !underParade.includes(id) &&
        iStop?.via !== landmark.via &&
        section?.via !== landmark.via) ||
      node.id !== via.nodeId ||
      node.kind !== "waypoint" ||
      end.floorId !== room.floorId
    )
      return null;
  } else if (landmark.landing) {
    if (
      node.kind !== "stairs" ||
      node.id !== via.nodeId ||
      end.floorId !== room.floorId
    )
      return null;
    // The guide uses the nearest landmark, while a direct route to the
    // stair uses its own floor-specific name. Keep the two uses distinct.
    if (via.label && via.label !== end.label)
      route = {
        ...route,
        [atStart ? "start" : "end"]: { ...end, label: via.label },
      };
  } else if (
    node.kind !== "door" ||
    (node.sourceDoorEdgeId !== landmark.edge &&
      !route.edges.some(
        (edge) =>
          edge.id === landmark.edge &&
          node.sourceNodeIds?.includes(edge.from) &&
          node.sourceNodeIds?.includes(edge.to),
      ))
  )
    return null;
  const label =
    v86Observation({ ...room, id, campusId: graph.campusId })?.label ||
    room.label;
  const locker = lockerPosition({ ...room, id });
  let directions, message;
  if (section) {
    ({ directions, message } = corridorText(route, id, atStart));
  } else if (iStop) {
    ({ directions, message } = iCorridorText(iStop, label, atStart, route));
  } else if (landmark.corridor && underParade.includes(id)) {
    directions = atStart
      ? "Начните у пожарного шкафа в холле перед длинным коридором. Выход из помещения 99 уточните на месте."
      : "Вход в помещение 99 не подтверждён. Уточните проход у сотрудников.";
    message = atStart
      ? directions
      : "Вы у пожарного шкафа рядом с главной лестницей. " + directions;
  } else if (
    graph.vrBay &&
    id === "s-20--floor-1--1zv" &&
    room.label === "250" &&
    landmark.via === "s-20--floor-1--1yg"
  ) {
    directions =
      "Вход в 250 по плану не подтверждён. Если нужен зал из экскурсии, найдите «Зал VR» между 248 и 252.";
    message = (atStart ? "Начните у 254А. " : "Вы у 254А. ") + directions;
  } else if (
    graph.vrBay &&
    id === "s-20--floor-1--204" &&
    room.label === "254б" &&
    landmark.via === "s-20--floor-1--1x7"
  ) {
    directions =
      "Прямой проход к 254б не подтверждён для этого маршрута. Номера на схемах различаются. Уточните вход на месте.";
    message = (atStart ? "Начните у 248. " : "Вы у 248. ") + directions;
  } else if (landmark.corridor && id === t119) {
    directions = atStart
      ? "Выход из Т-119 на плане не показан. Начните в коридоре у ниши между Т-119 и Т-120."
      : "Ищите три окна лаборатории со стороны коридора. За ними стоят микроскопы. Уточните вход на месте.";
    message = atStart
      ? directions
      : "Вы у ниши между Т-120 и Т-119. Дальше путь не показан. " + directions;
  } else if (landmark.landing && id === auditorium) {
    directions = atStart
      ? "Путь из «Черепахи» к лестнице на плане не подтверждён. Уточните выход к главному холлу на месте."
      : "Путь от лестницы до зала «Черепаха» не подтверждён. Уточните вход у организаторов.";
    message = atStart
      ? "Начните на нижней площадке лестницы у столиков."
      : "Здесь заканчивается маршрут. Уточните вход в «Черепаху» у организаторов.";
  } else if (landmark.landing) {
    directions = atStart
      ? "От Л-036 дойдите до нижней площадки лестницы у К-8. Этот участок на плане не отмечен."
      : "От нижней площадки идите прямо по коридору. Ищите дверь Л-036 справа. Этот участок на плане не отмечен.";
    message = atStart
      ? "Начните на нижней площадке лестницы у К-8."
      : "Дальше по памятке идите прямо по коридору. Дверь Л-036 справа. На плане участок не отмечен.";
  } else if (
    graph.rGallery &&
    ["v-86--floor-3--2um", "v-86--floor-3--2ws"].includes(id) &&
    via.label === room.label
  ) {
    const door = id.endsWith("--2um")
      ? "двойной двери Р-105"
      : "двери Р-116 рядом со стендом «Вехи истории»";
    directions =
      "Вход в эту часть помещения не показан. Уточните проход у сотрудников.";
    message = (atStart ? "Начните у " : "Вы у ") + door + ". " + directions;
  } else if (
    ["v-86", "s-20"].includes(graph.campusId) &&
    graph.innerApproaches?.links[id]?.door === landmark.via &&
    graph.innerApproaches.links[id].outerEdge === landmark.edge
  ) {
    const entrance = via.label.replace(/[()]/g, "");
    directions = `Проход через внутреннюю дверь ${entrance} сейчас недоступен для этого маршрута. Уточните доступ на месте.`;
    message =
      (atStart
        ? `Начните у входа в ${entrance} со стороны коридора. `
        : `Вы у входа в ${entrance} со стороны коридора. `) + directions;
  } else if (graph.innerApproaches?.links[id]?.door === landmark.via) {
    directions =
      "Внутренний проход по плану сейчас недоступен для этого маршрута. Уточните доступ на месте.";
    message = atStart
      ? `Начните у входа в ${via.label}. Уточните выход из «${label}» на месте.`
      : `Вы у входа в ${via.label}. Уточните проход к «${label}» на месте.`;
  } else if (
    entryForPart({ ...room, id }, [{ ...via, id: landmark.via }]) &&
    room.building === via.building
  ) {
    // A saved interior outline can have the same number as its verified
    // entry. Do not send someone from the numbered door to the same door.
    directions = atStart
      ? "Путь из выбранной части помещения до этой двери на плане не показан."
      : "Дальше проход к выбранной части помещения на плане не показан. Уточните его на месте.";
    if (graph.electronics && id === "s-20--floor-2--2vs")
      directions += " Проход через лабораторию 333 не подтверждён.";
    message =
      (atStart
        ? `Начните у входа в ${via.label}. `
        : `Вы у входа в ${via.label}. `) + directions;
  } else if (landmark.via === "v-78--floor-0--24d" && locker?.uncertain) {
    directions = locker.description;
    message = atStart
      ? "Начните у двери физкультурного зала. Выход из раздевалки не проверен."
      : "Вы у двери физкультурного зала. Уточните у сотрудников, как пройти к раздевалке.";
  } else if (isClinicAnnex({ ...room, id }) && via.kind === "medical") {
    directions =
      "На плане отмечен общий вход в медпункт со стороны коридора. Проход между комнатами уточните у сотрудников.";
    message = atStart
      ? "Начните у двери медпункта 103 со стороны коридора."
      : "Вы у входа в медпункт 103. Уточните у сотрудников, как пройти во вторую комнату.";
  } else {
    message = atStart
      ? `Начните у двери ${via.label}. Путь от ${label} до этой двери не нанесён.`
      : `Вы у двери ${via.label}. Уточните на месте, как пройти к «${label}».`;
  }
  const leg = {
    kind: "area-landmark",
    geometryAvailable: false,
    viaRoomId: landmark.via,
    viaLabel: via.label,
    viaBuilding: via.building,
    viaPhysicalLevel: via.physicalLevel,
    viaFloorId: via.floorId,
    label,
    ...(directions ? { directions } : {}),
    targetBuilding: landmark.building,
    targetPhysicalLevel: landmark.physicalLevel,
    targetFloorId: room.floorId,
    proximityMeters: landmark.meters,
    scope: landmark.scope,
    message,
  };
  const requested = { roomId: id, label, floorId: room.floorId };
  if (atStart)
    return {
      ...route,
      partial: true,
      requestedOrigin: requested,
      firstLeg: leg,
      originStatus: "landmark-only",
      steps: route.steps.map((step, i) =>
        i === 0 && step.kind === "start" ? { ...step, text: message } : step,
      ),
    };
  return {
    ...route,
    partial: true,
    requestedDestination: requested,
    lastLeg: leg,
    distanceStatus: "landmark-only",
    steps: [
      ...route.steps.filter((step) => step.kind !== "arrive"),
      {
        kind: "manual-entry",
        text: message,
        floorId: end.floorId,
        position: end.point,
      },
    ],
  };
}
