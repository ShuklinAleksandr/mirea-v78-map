import { buildingLabel } from "../data/wayfinding-labels.js";
/** The drawn route ends at the recorded entrance, not an unknown target door. */
export function partialRouteInfo(route) {
  const leg = route?.lastLeg;
  if (
    !route?.partial ||
    !["inside-parent", "nearby-room", "area-landmark"].includes(leg?.kind) ||
    leg.geometryAvailable !== false
  )
    return null;
  const via = leg.viaLabel || route.end?.label;
  const destination = route.requestedDestination?.label || leg.label;
  if (!via || !destination) return null;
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
  function locationText(building, level) {
    return [
      building && buildingLabel(building, "inline"),
      Number.isFinite(level) && (level === -1 ? "цоколь" : `${level} этаж`),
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
  if (!route?.partial || !first || first.geometryAvailable !== false)
    return end;
  const via = first.viaLabel || route.start?.label;
  const requested = route.requestedOrigin?.label || first.label;
  if (!via || !requested) return end;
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
  const walked = metres
    ? Math.round((route.distanceMeters * covered) / length)
    : 0;
  const left = metres ? Math.round(route.distanceMeters) - walked : 0;
  const prefix =
    mode === "live"
      ? "Пройдено"
      : mode === "preview"
        ? "Просмотрено"
        : "По шагам";
  return {
    percent,
    completed: metres
      ? `${prefix} ≈ ${walked} м`
      : sample
        ? `${prefix} ${percent}%`
        : prefix,
    remaining: metres
      ? `Осталось ≈ ${left} м`
      : sample
        ? `Осталось ${100 - percent}%`
        : "Осталось",
    valueText: sample
      ? `${prefix} ${percent}% нанесённого пути`
      : "Уточняем положение",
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
  const distance =
    guiding &&
    tracking &&
    !manualOnly &&
    Number.isFinite(liveProgress?.distanceToNextMeters)
      ? `≈ ${Math.max(0, Math.round(liveProgress.distanceToNextMeters))} м${manualEntry ? ` до ${partial.via}` : ""}`
      : "";
  return {
    status,
    direction,
    distance,
    progress:
      guiding && automatic && !previewing
        ? pathProgress(route, guide, acceptedProgress)
        : guiding && manualProgress
          ? pathProgress(
              route,
              guide,
              manualProgress,
              previewing ? "preview" : "steps",
            )
          : null,
    meta: guiding
      ? `${partial && !partial.nearby ? `До ${partial.via}` : to?.label || "Назначение"} · шаг ${stepIndex + 1} из ${route.steps.length}`
      : `${route?.durationMinutes != null ? `≈ ${route.durationMinutes} мин · ` : ""}${route?.distanceMeters != null ? `≈ ${Math.round(route.distanceMeters)} м` : "Маршрут готов"}${partial ? ` · до ${partial.via}` : ""}`,
    note: guiding
      ? previewing
        ? `${partial ? `Демонстрация до ${partial.via}` : "Демонстрация"} · это не ваше движение`
        : manualEntry
          ? partial.nearby
            ? ""
            : liveProgress?.arrived && automatic
              ? `По GPS — у входа в ${partial.via}. ${partial.note}`
              : partial.note
          : locationHeld
            ? "Уточняем положение · показана последняя подтверждённая точка"
            : notes[status] || notes.waiting
      : routePreviewInfo(route)?.note ||
        "Путь по карте · расстояние и время приблизительные",
    nextLabel: !guiding
      ? "В путь"
      : finalStep
        ? partial
          ? "Закрыть маршрут"
          : "Завершить"
        : transition
          ? Number.isFinite(transitionLevel)
            ? transitionLevel === -1
              ? "Я в цоколе"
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
