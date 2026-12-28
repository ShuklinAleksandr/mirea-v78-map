import { buildingLabel, physicalLabel } from "../data/wayfinding-labels.js";
import { sportsHallTitle } from "../data/sports-complex.js";
/** The drawn route ends at the recorded entrance, not an unknown target door. */
export function partialRouteInfo(route) {
  const leg = route?.lastLeg;
  if (
    !route?.partial ||
    ![
      "unmapped-section",
      "inside-parent",
      "nearby-room",
      "area-landmark",
      "schematic-landmark",
      "hall-landmark",
    ].includes(leg?.kind) ||
    leg.geometryAvailable !== false
  )
    return null;
  const via = leg.viaLabel || route.end?.label;
  const destination = route.requestedDestination?.label || leg.label;
  if (!via || !destination) return null;
  if (leg.kind === "unmapped-section") {
    return {
      via,
      destination,
      viaTarget: "конца участка",
      summary: route.routeSection.label,
      instruction: leg.message,
      note: leg.directions,
      finalNote: leg.directions,
      completion: "Показанный участок пройден. " + leg.directions,
    };
  }
  if (leg.kind === "hall-landmark") {
    const hall = leg.viaGenitive || "нижнего холла";
    return {
      via,
      destination,
      viaTarget: hall,
      summary: `До ${hall} · ${destination}`,
      instruction: leg.message,
      note: leg.message,
      finalNote: "Точное место в холле уточните по ориентирам.",
      completion: `Путь до ${hall} завершён.`,
    };
  }
  if (leg.kind === "schematic-landmark")
    return {
      via,
      destination,
      summary: `До ориентира «${via}»`,
      instruction: leg.message,
      note:
        leg.approachNote || `Дальше путь к ${destination} уточните на месте.`,
      completion: `Путь до ориентира «${via}» завершён.`,
    };
  if (leg.kind === "area-landmark" && leg.directions) {
    // Directions also exist for the lockers, adjoining offices, the
    // Stromynka clinic and the conference hall. A description alone
    // does not identify a landing or even the campus.
    const id = route.requestedDestination?.roomId;
    const clinic = id === "v-86--floor-0--hz";
    const conference = id === "v-78--floor-1--6kc";
    const viaTarget = clinic
      ? "лестницы у К-8"
      : conference
        ? "нижней площадки лестницы"
        : `ориентира «${via}»`;
    return {
      via,
      destination,
      viaTarget,
      summary: clinic
        ? "К медпункту Л-036"
        : conference
          ? "К залу «Черепаха»"
          : `Финиш у ориентира «${via}»`,
      instruction: leg.message,
      note: leg.directions,
      finalNote: clinic
        ? "Участок до двери Л-036 на плане не отмечен."
        : conference
          ? "Проход от лестницы до зала на плане не подтверждён."
          : leg.directions,
      completion: `Путь до ${viaTarget} завершён.`,
    };
  }
  if (leg.kind === "area-landmark")
    return {
      via,
      destination,
      summary:
        via === destination
          ? `Финиш у ориентира — двери одноимённого помещения «${via}».`
          : `Финиш у ориентира «${via}».`,
      instruction: `Конец нанесённого пути у ориентира «${via}».`,
      note: landmarkNote(leg, destination),
      completion: `Показанный путь до ориентира «${via}» завершён.`,
    };
  if (leg.kind === "nearby-room")
    return {
      via,
      destination,
      nearby: true,
      summary: `До двери ${via}, рядом с ${destination}.`,
      instruction: `Рядом с ${destination}`,
      note: `Путь до собственной двери ${destination} пока не подтверждён.`,
      completion: `Рядом с ${destination}`,
    };
  return {
    via,
    destination,
    summary: `Маршрут до входа в ${via}. Дальше найдите ${destination} внутри.`,
    instruction: leg.message,
    note: `Путь внутри ${via} пока не нанесён.`,
    completion: `Маршрут до ${via} завершён. Дальше найдите ${destination} внутри.`,
  };
}

function landmarkNote(leg, label, origin = false) {
  if (leg.directions) return leg.directions;
  function locationText(building, level) {
    return [
      building && buildingLabel(building, "inline"),
      Number.isFinite(level) && physicalLabel(level).toLocaleLowerCase("ru"),
    ]
      .filter(Boolean)
      .join(", ");
  }
  const layer = /floor(\d+)$/.exec(leg.viaFloorId || "")?.[1];
  const via =
    locationText(leg.viaBuilding, leg.viaPhysicalLevel) ||
    (layer ? `исходный план ${layer}` : "");
  const target = locationText(leg.targetBuilding, leg.targetPhysicalLevel);
  const place =
    !target && leg.scope === "plan-landmark"
      ? `«${label}» (корпус не подписан)`
      : target && target !== via
        ? `«${label}» (${target})`
        : `«${label}»`;
  const gap =
    (leg.scope === "same-floor" ||
      (leg.scope === "plan-landmark" &&
        leg.viaFloorId === leg.targetFloorId)) &&
    Number.isFinite(leg.proximityMeters)
      ? leg.proximityMeters < 1
        ? " До контура помещения по прямой меньше метра."
        : ` До контура помещения по прямой около ${Math.round(leg.proximityMeters)} м.`
      : "";
  const context = via ? `Ориентир — ${via}. ` : "";
  return `${context}${origin ? `Участок от ${place} до старта` : `Участок от финиша до ${place}`} на плане не подтверждён.${gap}`;
}

/** Name the actual starting point even when the requested destination is exact. */
export function routePreviewInfo(route) {
  const end = partialRouteInfo(route);
  const first = route?.firstLeg;
  if (route?.routeSection) {
    if (route.routeSection.id === "between")
      return {
        summary: route.routeSection.label,
        note: route.routeSection.gap,
      };
    const other =
      first?.kind === "unmapped-section" ? end?.note : first?.message;
    return {
      summary:
        first?.kind === "unmapped-section"
          ? `${first.viaLabel || route.start.label} → ${route.end.label}`
          : "Только " +
            route.routeSection.label[0].toLowerCase() +
            route.routeSection.label.slice(1),
      note: [route.routeSection.gap, other].filter(Boolean).join(" "),
    };
  }
  if (route?.schematic) {
    const start = first?.viaLabel || route.start.label;
    const finish = end?.via || route.end.label;
    const shared = route.sharedApproach;
    return {
      summary: shared
        ? `${route.start.label} → ${route.end.label}`
        : `${start} → ${finish}`,
      note: [
        route.accessNote,
        route.approachNote ||
          (shared
            ? start === finish
              ? `Общий ориентир — ${start}. Сверьтесь с табличками.`
              : "Одна точка на схеме. Сверьтесь с табличками."
            : [first?.approachNote, end?.note].filter(Boolean).join(" ") ||
              (first
                ? `Начните у ориентира «${start}».`
                : !route.accessNote &&
                  (route.end.endpointKind === "schematic-approach"
                    ? "Путь до коридора. Вход уточните на месте."
                    : "Сверяйтесь с указателями на месте."))),
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  if (!route?.partial || !first || first.geometryAvailable !== false)
    return end;
  const via = first.viaLabel || route.start?.label;
  const requested = route.requestedOrigin?.label || first.label;
  if (!via || !requested) return end;
  if (
    route.sharedApproach &&
    first.kind === "area-landmark" &&
    end?.via === via
  )
    return {
      summary: `Общий ориентир — «${via}»`,
      note:
        requested === end.destination
          ? `Путь между выбранными частями ${requested} не подтверждён. Уточните проход на месте.`
          : `Путь между ${requested} и ${end.destination} не подтверждён. Уточните проход на месте.`,
    };
  if (first.kind === "hall-landmark")
    return {
      summary: `Из ${first.viaGenitive || "нижнего холла"} → ${end?.destination || route.end.label}`,
      note: [first.message, end?.note].filter(Boolean).join(" "),
    };
  const start = `Старт у ${first.kind === "area-landmark" ? "ориентира" : "двери"} «${via}».`;
  const startNote =
    first.kind === "area-landmark"
      ? landmarkNote(first, requested, true)
      : `Путь от ${requested} до этой двери не нанесён.`;
  return {
    summary: end
      ? `${start} ${end.summary}`
      : `${start} Финиш — ${route.end.label}.`,
    note: end ? `${startNote} ${end.note}` : startNote,
  };
}

// Two distinct corridor positions can be only a fraction of a metre
// apart. Do not turn a positive length into a zero-distance arrival.
export function routeDistanceLabel(metres) {
  return metres > 0 && metres < 1
    ? "менее 1 м"
    : `≈ ${Math.max(0, Math.round(metres))} м`;
}
export function routeEstimateLabel(route, partial = partialRouteInfo(route)) {
  const parts = [];
  if (route?.durationMinutes != null && !route.adjacentDoor)
    parts.push(`≈ ${route.durationMinutes} мин`);
  if (route?.distanceMeters != null)
    parts.push(routeDistanceLabel(route.distanceMeters));
  if (partial && !route?.routeSection)
    parts.push(
      (parts.length ? "до " : "До ") + (partial.viaTarget || partial.via),
    );
  return parts.join(" · ") || "Маршрут готов";
}

function pathProgress(route, guide, sample, mode = "live") {
  const sections = guide?.sections ?? [];
  let length = 0;
  let covered = 0;
  for (const [index, section] of sections.entries()) {
    length += section.length;
    if (index < sample?.sectionIndex) covered += section.length;
    else if (index === sample?.sectionIndex)
      covered += Math.min(section.length, Math.max(0, sample.distance));
  }
  if (!(length > 0)) return null;
  const percent = Math.round((100 * covered) / length);
  const metres = sample && Number.isFinite(route.distanceMeters);
  const walked = metres ? route.distanceMeters * (covered / length) : 0;
  const left = metres ? Math.max(0, route.distanceMeters - walked) : 0;
  const prefix =
    mode === "live"
      ? "Пройдено"
      : mode === "preview"
        ? "Просмотрено"
        : "По шагам";
  return {
    percent,
    completed: metres
      ? `${prefix} ${routeDistanceLabel(walked)}`
      : sample
        ? `${prefix} ${percent}%`
        : prefix,
    remaining: metres
      ? `Осталось ${routeDistanceLabel(left)}`
      : sample
        ? `Осталось ${100 - percent}%`
        : "Осталось",
    valueText: sample
      ? `${prefix} ${percent}% нанесённого пути`
      : "Уточняем положение",
  };
}

// On a schematic the drawing scale can change between floors. A series of
// landings may also have no horizontal extent at all. Count instructions
// between the first and last stops, including each confirmed stair flight.
function schematicProgress(route, stepIndex) {
  const count = route.steps.length;
  if (count < 2) return null;
  return {
    percent: Math.round((100 * stepIndex) / (count - 1)),
    completed: "Начало",
    remaining: "Финиш",
    valueText: `Шаг ${stepIndex + 1} из ${count}`,
    label: "Шаги маршрута",
  };
}

/** Compact navigation uses the same tracker evidence as the classic view.
 * This presentation never changes floors or supplies a synthetic position. */
export function nextRouteReadout({
  route,
  to,
  guiding,
  automatic,
  previewing,
  stepIndex = 0,
  liveProgress,
  userLocation,
  following = false,
  snapToRoute = false,
  locationHeld = false,
  locationUnavailable = false,
  transitionLevel,
  guide,
  acceptedProgress,
  manualProgress,
}) {
  const step = route?.steps?.[stepIndex];
  const partial = partialRouteInfo(route);
  const finalStep = stepIndex === (route?.steps?.length || 0) - 1;
  const manualEntry = Boolean(
    partial && (step?.kind === "manual-entry" || liveProgress?.arrived),
  );
  const manualOnly = manualEntry && route.steps.length === 1;
  const transition = Boolean(step?.targetFloorId);
  const status = automatic
    ? locationUnavailable
      ? "unavailable"
      : liveProgress?.status || "waiting"
    : "manual";
  const tracking = guiding && automatic && status === "tracking";
  const notes = {
    waiting: "Нет геопозиции · пока можно идти по шагам",
    unavailable: "Геопозиция недоступна · следуйте по шагам",
    acquiring: "Уточняем положение…",
    uncertain: "Уточняем положение. Продолжайте по линии маршрута.",
    tracking: "Шаги меняются автоматически",
    "low-accuracy": "Положение неточное · автосмена шагов на паузе",
    stale: "Нет свежей геопозиции · автосмена шагов на паузе",
    "off-route": "Положение не совпадает с маршрутом · можно уточнить точку",
    "wrong-way": "Продолжайте по линии в сторону назначения.",
    "floor-mismatch": "Проверьте этаж · GPS его не определяет",
    "floor-change": "Подтвердите переход по лестнице",
    arrived: "Проверьте номер помещения на месте",
    manual: "Переключайте шаги, когда дойдёте до указанного места",
  };
  let contextAction = null;
  if (guiding && automatic && !previewing && !manualOnly) {
    if (status === "low-accuracy" || (status === "off-route" && !locationHeld))
      contextAction = "refine";
    else if (status === "floor-mismatch") {
      // Changing the viewed floor cannot repair a previously confirmed
      // position. Let the user place it again on the correct floor instead.
      const confirmedLocationMismatch =
        liveProgress?.reason === "confirm-route-physical-floor" ||
        (userLocation?.floorEvidence === "manual" &&
          userLocation.floorId &&
          liveProgress?.floorId &&
          userLocation.floorId !== liveProgress.floorId);
      contextAction = confirmedLocationMismatch ? "refine" : "floor";
    } else if (status === "stale") contextAction = "locate";
  }
  const text = String(step?.text || "");
  const direction = manualEntry
    ? "manual-entry"
    : step?.kind === "stairs"
      ? "stairs"
      : finalStep
        ? "arrive"
        : /налево/iu.test(text)
          ? "left"
          : /направо/iu.test(text)
            ? "right"
            : "straight";
  const group =
    guiding && !previewing && !liveProgress?.arrived && step?.walkGroup;
  const remaining =
    group && tracking && Number.isFinite(liveProgress.distance)
      ? Math.max(0, Math.round(group.end - liveProgress.distance))
      : null;
  const distance = group
    ? group.detail
    : guiding &&
        tracking &&
        !manualOnly &&
        Number.isFinite(liveProgress?.distanceToNextMeters)
      ? `${routeDistanceLabel(liveProgress.distanceToNextMeters)}${manualEntry ? ` до ${partial.viaTarget || partial.via}` : ""}`
      : "";
  return {
    status,
    direction,
    distance,
    walk: group
      ? remaining === null
        ? `По коридору около ${group.meters} м`
        : remaining > 0
          ? `По коридору ещё ${remaining} м`
          : "Продолжайте прямо"
      : null,
    progress:
      guiding && route?.schematic && !previewing
        ? schematicProgress(route, stepIndex)
        : guiding && automatic && !previewing
          ? pathProgress(route, guide, acceptedProgress)
          : guiding && manualProgress
            ? pathProgress(
                route,
                guide,
                manualProgress,
                previewing ? "preview" : "steps",
              )
            : null,
    meta:
      !guiding && route?.schematic
        ? "Маршрут по схеме"
        : group && route.start?.label && to?.label && !partial
          ? `${route.start.label} → ${to.label}`
          : guiding
            ? `${partial && !partial.nearby ? `До ${partial.viaTarget || partial.via}` : sportsHallTitle(to?.roomId || to?.id) || to?.label || "Назначение"} · шаг ${stepIndex + 1} из ${route.steps.length}`
            : routeEstimateLabel(route, partial),
    note: guiding
      ? previewing
        ? `${partial ? `Демонстрация до ${partial.viaTarget || partial.via}` : "Демонстрация"} · это не ваше движение`
        : manualEntry
          ? partial.nearby
            ? ""
            : liveProgress?.arrived && automatic
              ? partial.finalNote
                ? `По GPS вы у ориентира «${partial.via}». ${partial.finalNote}`
                : `По GPS — у входа в ${partial.via}. ${partial.note}`
              : partial.finalNote || partial.note
          : locationHeld
            ? "Уточняем положение · показана последняя подтверждённая точка"
            : notes[status] || notes.waiting
      : routePreviewInfo(route)?.note ||
        route?.adjacentNote ||
        "Расстояние и время приблизительные",
    nextLabel: route?.sharedApproach
      ? "Понятно"
      : !guiding
        ? "В путь"
        : finalStep
          ? partial
            ? "Закрыть маршрут"
            : "Завершить"
          : transition
            ? Number.isFinite(transitionLevel)
              ? transitionLevel === -1
                ? "Я в цоколе"
                : transitionLevel === 0
                  ? "Я на уровне 0"
                  : `Я на ${transitionLevel} этаже`
              : "Я на следующем этаже"
            : "Следующий шаг",
    showNext: Boolean(route?.steps?.length),
    contextAction,
    contextLabel: {
      refine: "Уточнить точку",
      floor: "Выбрать этаж",
      locate: "Обновить геопозицию",
    }[contextAction],
    showRecenter: Boolean(
      guiding && !following && contextAction !== "locate" && !manualOnly,
    ),
  };
}
