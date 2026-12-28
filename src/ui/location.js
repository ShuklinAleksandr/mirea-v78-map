import { buildingLabel, physicalLabel } from "../data/wayfinding-labels.js";
import { hasRouteEndpoint } from "../data/route-endpoint-availability.js";
import { $ } from "./dom.js";
import { Capacitor } from "@capacitor/core";
import { bindGpsSurvey, gpsSurveyAvailable } from "./gps-survey.js";
import {
  isGpsSignalInterruption,
  isTerminalGpsError,
  watchGpsLocation,
} from "../location.js";
import { watchHeading } from "../heading.js";
import {
  manualPlaceLocation,
  manualMapLocation,
  describeUserLocation,
  isCurrentUserLocation,
} from "../data/user-location.js";
import {
  normalizeTrackingFloor,
  createLocationCalibration,
  applyLocationTracking,
} from "../data/location-tracking.js";
import {
  createGpsCalibrationRecord,
  readGpsCalibrationSurvey,
  appendGpsCalibrationRecord,
  clearGpsCalibrationSurvey,
  exportGpsCalibrationSurvey,
} from "../data/gps-calibration-survey.js";
import { exportGpsCalibrationJson } from "../data/gps-calibration-export.js";

/** Foreground location, optional phone heading and explicit point confirmation. */
export function bindLocation({
  state,
  scene,
  experience,
  routes,
  closeRoom,
  chooseFloor,
  openForPicking,
  destinationPicker,
  toast,
  onChange,
  allowTrackingPoint,
  startWatching = watchGpsLocation,
  startHeading = watchHeading,
  surveyStorage,
}) {
  const dialog = $("#location-dialog");
  const headingButton = $("#location-enable-heading");
  const needsHeadingPermission =
    !Capacitor.isNativePlatform() &&
    typeof window.DeviceOrientationEvent?.requestPermission === "function";
  const nativeSurvey = gpsSurveyAvailable({
    native: Capacitor.isNativePlatform(),
    platform: Capacitor.getPlatform(),
  });
  const legacySurveyPanel = dialog.querySelector?.(".gps-refinement-records");
  if (legacySurveyPanel) legacySurveyPanel.hidden = true;
  const tracking = (state.locationTracking = {
    enabled: false,
    status: "off",
    reason: "",
    following: true,
  });
  let floorSelection = null,
    calibration = null,
    rawFix = null,
    holdManual = false,
    controller = null,
    stopWatch = null,
    generation = 0,
    expiryTimer = null,
    headingController = null,
    stopHeading = null,
    headingGeneration = 0,
    headingPermissionGranted = false,
    pickCompletion = null,
    pickCanceled = null,
    pickPurpose = "manual",
    closeOnFix = false,
    showGpsFailure = false;
  state.headingStatus = "off";
  let refinementSurvey = null,
    refinementError = "",
    refinementExporting = false,
    refinementStorage = surveyStorage;
  try {
    refinementStorage ??=
      typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    refinementStorage = null;
  }
  function readRefinements() {
    try {
      refinementSurvey = readGpsCalibrationSurvey(refinementStorage);
      refinementError = "";
    } catch (error) {
      refinementError = error.message || "Не удалось прочитать уточнения GPS.";
    }
  }
  readRefinements();
  function refreshRefinements() {
    const count = refinementSurvey?.records?.length || 0;
    const label = $("#gps-refinement-count");
    if (label) label.textContent = count ? ` · ${count}` : "";
    const info = $("#gps-refinement-state");
    if (info)
      info.textContent =
        refinementError ||
        (count
          ? `Сохранено ${count} уточнений на этом устройстве. Выгрузите их для проверки привязки карты.`
          : "Со включённым GPS уточните своё место на плане. Пара координат сохранится на этом устройстве; карта пока не меняется.");
    const download = $("#gps-refinement-export");
    if (download) {
      download.hidden = !count;
      download.disabled = refinementExporting;
      download.textContent = refinementExporting
        ? "Готовим файл…"
        : "Выгрузить JSON";
    }
    const clear = $("#gps-refinement-clear");
    if (clear) {
      clear.hidden = !count && !refinementError;
      clear.disabled = refinementExporting;
    }
  }
  function recordRefinement(anchor) {
    if (!nativeSurvey || !tracking.enabled || !rawFix) return "";
    try {
      const record = createGpsCalibrationRecord(anchor, rawFix, {
        now: Date.now(),
      });
      refinementSurvey = appendGpsCalibrationRecord(refinementStorage, record, {
        now: Date.now(),
      });
      refinementError = "";
      refreshRefinements();
      return " Пара GPS/карта записана на устройстве.";
    } catch (error) {
      refinementError =
        error.message || "Уточнение не записано; ваша точка сохранена.";
      refreshRefinements();
      return ` GPS-замер не записан: ${refinementError}`;
    }
  }

  const hasGpsRegistration = () => state.campus?.id === "v-78";
  function refresh() {
    const gpsAvailable = hasGpsRegistration();
    const surveyEntry = $("#gps-survey-open");
    if (surveyEntry) surveyEntry.hidden = !gpsAvailable;
    $("#location-gps").hidden = !gpsAvailable;
    refreshRefinements();
    $("#location-current").textContent = describeUserLocation(
      state.userLocation,
      state.floorData,
    );
    $("#location-feedback").textContent = gpsAvailable
      ? tracking.reason
      : "Для этого кампуса геопозиция внутри здания пока не настроена. Укажите точку на плане.";
    $("#location-gps").textContent = tracking.enabled
      ? "Остановить геопозицию"
      : "Включить геопозицию";
    $("#location-tracking-state").textContent =
      {
        off: "Геопозиция выключена",
        acquiring: "Определяем положение…",
        live: "Положение обновляется",
        paused: "Обновление приостановлено в фоне",
        "signal-lost": "Нет свежей геопозиции",
        "needs-refinement": "Нужно уточнить точку",
        error: "Геопозиция недоступна",
        stopped: "Обновление остановлено",
      }[tracking.status] || "Нет свежей геопозиции";
    $("#location-clear").hidden = !state.userLocation && !tracking.enabled;
    $("#location-reset-correction").hidden = !calibration && !holdManual;
    $("#location-follow-row").hidden = !tracking.enabled;
    $("#location-follow").checked = tracking.following;
    $("#location-heading-state").textContent =
      state.headingStatus === "live"
        ? "Стрелка показывает направление телефона."
        : state.headingStatus === "unavailable"
          ? "Направление телефона недоступно на этом устройстве."
          : "";
    headingButton.hidden =
      !needsHeadingPermission ||
      tracking.status !== "live" ||
      headingPermissionGranted;
    headingButton.disabled = Boolean(headingController);
    $("#locate-open").classList.toggle(
      "active",
      tracking.enabled && tracking.following,
    );
    $("#locate-open").dataset.tracking = tracking.status;
    $("#locate-open").setAttribute(
      "aria-label",
      tracking.enabled
        ? "К моему местоположению — включить следование"
        : state.userLocation?.source === "manual"
          ? "К моей точке на карте"
          : "Показать моё местоположение",
    );
    $("#locate-open").setAttribute(
      "aria-pressed",
      String(tracking.enabled && tracking.following),
    );
  }
  function publish(
    location,
    status = tracking.status,
    providerInterrupted = false,
  ) {
    state.userLocation = location
      ? {
          ...location,
          point: location.point?.slice(),
          ...(tracking.enabled || location.trackingStatus
            ? { trackingStatus: status, providerInterrupted }
            : {}),
        }
      : null;
    clearTimeout(expiryTimer);
    if (state.userLocation?.source === "gps") {
      const until = Math.min(
        state.userLocation.expiresAt ?? state.userLocation.timestamp + 60000,
        state.userLocation.correction?.expiresAt ?? Infinity,
      );
      if (until > Date.now())
        expiryTimer = setTimeout(
          () => {
            if (!state.userLocation) return;
            if (tracking.enabled) {
              tracking.status =
                calibration && Date.now() >= calibration.expiresAt
                  ? "needs-refinement"
                  : "signal-lost";
              tracking.reason =
                tracking.status === "needs-refinement"
                  ? "Поправка устарела. Уточните точку на карте."
                  : "Показана последняя позиция. Ждём свежую геопозицию.";
              if (tracking.status === "needs-refinement")
                calibration = { ...calibration, valid: false };
              state.userLocation = {
                ...state.userLocation,
                trackingStatus: tracking.status,
              };
            }
            refresh();
            onChange?.();
            scene.setUserLocation(state.userLocation);
          },
          until - Date.now() + 20,
        );
    }
    refresh();
    onChange?.();
    scene.setUserLocation(state.userLocation);
  }
  function releaseHeading() {
    headingGeneration++;
    headingController?.abort();
    headingController = null;
    const stop = stopHeading;
    stopHeading = null;
    if (stop) Promise.resolve(stop()).catch(() => {});
    scene.setUserHeading?.(null);
    state.headingStatus = "off";
  }
  async function beginHeading({ requestPermission = false } = {}) {
    if (
      !tracking.enabled ||
      headingController ||
      document.hidden ||
      (needsHeadingPermission &&
        !headingPermissionGranted &&
        !requestPermission)
    )
      return;
    const token = ++headingGeneration;
    headingController = new AbortController();
    refresh();
    try {
      const stop = await startHeading({
        signal: headingController.signal,
        requestPermission,
        onHeading: (heading) => {
          if (token !== headingGeneration || !tracking.enabled) return;
          state.headingStatus = "live";
          scene.setUserHeading?.(heading);
          refresh();
        },
        onError: (error) => {
          if (token !== headingGeneration) return;
          if (error?.fatal) releaseHeading();
          scene.setUserHeading?.(null);
          state.headingStatus = "unavailable";
          refresh();
        },
      });
      if (token !== headingGeneration || !tracking.enabled) await stop();
      else {
        stopHeading = stop;
        if (requestPermission) headingPermissionGranted = true;
        refresh();
      }
    } catch (error) {
      if (token !== headingGeneration) return;
      headingController = null;
      scene.setUserHeading?.(null);
      state.headingStatus =
        error?.name === "AbortError" ? "off" : "unavailable";
      refresh();
    }
  }
  function releaseWatch() {
    generation++;
    controller?.abort();
    controller = null;
    const stop = stopWatch;
    stopWatch = null;
    if (stop) Promise.resolve(stop()).catch(() => {});
  }
  function stopTracking() {
    tracking.enabled = false;
    showGpsFailure = false;
    releaseWatch();
    releaseHeading();
    tracking.status = "stopped";
    tracking.reason =
      "Последняя точка сохранена. Новые координаты не запрашиваются.";
    publish(state.userLocation, "stopped");
  }
  function applyFix(fix, { center = true, reapply = false } = {}) {
    showGpsFailure = false;
    rawFix = fix;
    if (holdManual) {
      tracking.status = "needs-refinement";
      tracking.reason =
        "Ручная точка сохранена. Для движения от неё нужен свежий сигнал и новое уточнение.";
      refresh();
      return;
    }
    const result = applyLocationTracking(fix, {
      floor: floorSelection,
      calibration,
      previous: state.userLocation,
      reapply,
      ...(calibration && allowTrackingPoint
        ? {
            allowPoint: (point, selection) =>
              allowTrackingPoint(point, selection, { acrossBuildings: true }),
          }
        : {}),
    });
    calibration = result.calibration;
    tracking.status = result.status === "tracking" ? "live" : result.status;
    tracking.reason =
      tracking.status === "live"
        ? ""
        : tracking.status === "needs-refinement"
          ? "Уточните точку заново или сбросьте поправку."
          : fix?.status === "outside"
            ? fix.message
            : "Нет надёжного обновления. Показана последняя точка.";
    publish(result.location, tracking.status);
    if (
      tracking.status === "live" &&
      center &&
      tracking.following &&
      !scene.locationPicking
    ) {
      if (closeOnFix) {
        closeOnFix = false;
        if (dialog.open) dialog.close();
        experience.minimize();
        scene.focusUserLocation();
      } else if (!dialog.open) scene.followUserLocation?.();
    }
  }
  async function beginWatch() {
    if (!tracking.enabled || controller || document.hidden) return;
    const token = ++generation;
    controller = new AbortController();
    tracking.status = "acquiring";
    tracking.reason = "";
    refresh();
    const fail = (error, startupFailed = false) => {
      if (token !== generation || !tracking.enabled) return;
      if (error?.name === "AbortError") {
        releaseWatch();
        releaseHeading();
        tracking.status = "paused";
        tracking.reason = "Обновление продолжится при возврате в приложение.";
      } else if (startupFailed || isTerminalGpsError(error)) {
        tracking.enabled = false;
        releaseWatch();
        releaseHeading();
        tracking.status = "error";
        tracking.reason = error?.message || "Уточните место на карте.";
        if (
          showGpsFailure &&
          !dialog.open &&
          !scene.locationPicking &&
          !document.hidden &&
          !document.activeElement?.matches?.(
            "input, textarea, [contenteditable]",
          )
        )
          dialog.showModal();
        showGpsFailure = false;
      } else {
        tracking.status = "signal-lost";
        tracking.reason = error?.message || "Уточните место на карте.";
      }
      publish(
        state.userLocation,
        tracking.status,
        tracking.enabled && isGpsSignalInterruption(error),
      );
    };
    try {
      const stop = await startWatching({
        signal: controller.signal,
        onPosition: (fix) => {
          if (token === generation && tracking.enabled) applyFix(fix);
        },
        onError: fail,
      });
      if (token !== generation || !tracking.enabled) await stop();
      else stopWatch = stop;
    } catch (error) {
      fail(error, true);
    }
  }
  function startTracking({ passive = false, revealFailure = false } = {}) {
    if (tracking.enabled || !hasGpsRegistration()) return;
    calibration = null;
    holdManual = false;
    tracking.enabled = true;
    tracking.following = true;
    closeOnFix = !passive;
    showGpsFailure = revealFailure;
    beginHeading();
    beginWatch();
  }
  function stopPicking({ notify = false } = {}) {
    const canceled = pickCanceled;
    if (pickPurpose === "route-destination") destinationPicker.reset();
    pickCompletion = null;
    pickCanceled = null;
    pickPurpose = "manual";
    scene.setLocationPicking(false);
    $("#location-pick-banner").hidden = true;
    $("#location-crosshair").hidden = true;
    document.body.dataset.locationPicking = "false";
    delete document.body.dataset.originPicking;
    if (notify) canceled?.();
  }
  function open() {
    stopPicking();
    readRefinements();
    refresh();
    if (!dialog.open) dialog.showModal();
  }
  function locate({ passive = false, retry = false } = {}) {
    const manual = !tracking.enabled && state.userLocation?.source === "manual";
    if (!hasGpsRegistration() && !manual) {
      if (!passive) open();
      return false;
    }
    if (
      !tracking.enabled &&
      ((tracking.status === "error" && !retry && !manual) ||
        (passive && (tracking.status === "stopped" || manual)))
    ) {
      if (!passive) open();
      return false;
    }
    if (!passive) {
      stopPicking();
      closeRoom();
      if (dialog.open && !retry) dialog.close();
      experience.minimize();
    }
    tracking.following = true;
    if (tracking.enabled) beginHeading();
    else if (!manual || retry)
      startTracking({ passive, revealFailure: !passive && !dialog.open });
    if (!passive && state.userLocation?.point) scene.focusUserLocation();
    refresh();
    return true;
  }
  function assignManual(location, { record = false } = {}) {
    // A room-card action uses a representative point. Only an explicitly
    // confirmed crosshair pin is a control for geographic registration.
    const recordNote = record ? recordRefinement(location) : "";
    floorSelection = normalizeTrackingFloor(location, state.floorData);
    if (tracking.enabled) {
      try {
        calibration = createLocationCalibration(location, rawFix, {
          floor: floorSelection,
        });
        holdManual = false;
        state.userLocation = location;
        applyFix(rawFix, { reapply: true });
        toast(
          (tracking.status === "live"
            ? "Точка уточнена. Дальше показаны приблизительные смещения геопозиции."
            : tracking.reason) + recordNote,
        );
      } catch (error) {
        calibration = null;
        holdManual = true;
        tracking.status = "needs-refinement";
        tracking.reason = error.message;
        publish(location, "needs-refinement");
        toast(error.message + recordNote, { error: true });
      }
    } else {
      if (tracking.status !== "error" && tracking.status !== "stopped") {
        tracking.status = "off";
        tracking.reason = "Точка указана вручную.";
      }
      publish(location);
      toast(
        location.roomAisle
          ? "Метка в проходе. Точное место можно указать на плане."
          : "Точка уточнена",
        { success: true },
      );
    }
    return true;
  }
  function previewPicking(pick) {
    if (!scene.locationPicking) return null;
    // The scene already checked the floor for throttled camera events.
    // A null hit is a result too. Confirm always samples the current frame.
    if (pick === undefined) pick = scene.getCenterLocationPick?.() || null;
    if (pickPurpose === "route-destination")
      return destinationPicker.preview(pick);
    $("#location-pick-confirm").disabled = !pick;
    $("#location-crosshair").dataset.valid = String(Boolean(pick));
    const floor = state.floorData.find((f) => f.id === pick?.floorId);
    const location = pick && manualMapLocation(pick, floor, state.search);
    if (pickPurpose === "route-origin") {
      $("#location-pick-validity").textContent = location
        ? [
            location.label,
            Number.isFinite(location.physicalLevel)
              ? physicalLabel(location.physicalLevel)
              : null,
          ]
            .filter(Boolean)
            .join(" · ")
        : "Выберите помещение или коридор";
      return pick;
    }
    $("#location-pick-validity").textContent = location
      ? [
          location.label,
          location.building ? buildingLabel(location.building, "inline") : null,
          Number.isFinite(location.physicalLevel)
            ? physicalLabel(location.physicalLevel)
            : "этаж участка не установлен",
        ]
          .filter(Boolean)
          .join(" · ")
      : "Поставьте метку на пол, вдали от стен и лестничных проёмов.";
    return pick;
  }
  function beginPicking({ onPicked, onCanceled, purpose = "manual" } = {}) {
    if (
      purpose !== "manual" &&
      purpose !== "route-origin" &&
      !(purpose === "route-destination" && destinationPicker) &&
      !(purpose === "gps-survey" && nativeSurvey)
    )
      return false;
    stopPicking();
    document.activeElement?.blur?.();
    if (dialog.open) dialog.close();
    closeRoom();
    routes.pauseGuidance();
    tracking.following = false;
    if (openForPicking) {
      if (openForPicking() === false) return false;
    } else if (
      state.floor &&
      chooseFloor(state.floor.id, { fit: false }) === false
    )
      return false;
    experience.minimize();
    if (!scene.setLocationPicking(true)) {
      toast("Откройте нужный этаж карты, затем уточните точку.");
      return false;
    }
    pickCompletion = onPicked || null;
    pickCanceled = onCanceled || null;
    pickPurpose = purpose;
    if (purpose === "route-origin")
      document.body.dataset.originPicking = "true";
    if (purpose === "route-destination") destinationPicker.start();
    $("#location-pick-banner").hidden = false;
    $("#location-crosshair").hidden = false;
    $("#location-pick-banner-text").textContent =
      purpose === "gps-survey"
        ? "Отметьте место замера. Эта метка не изменит вашу геопозицию."
        : purpose === "route-origin"
          ? "Нажмите на план или передвиньте карту под меткой"
          : "Выберите этаж и коснитесь своего места на плане или передвиньте карту.";
    $("#location-pick-confirm").textContent =
      purpose === "gps-survey"
        ? "Место замера"
        : purpose === "route-destination"
          ? "Финиш здесь"
          : purpose === "route-origin"
            ? "Отсюда"
            : "Я здесь";
    document.body.dataset.locationPicking = "true";
    previewPicking();
    refresh();
    return true;
  }
  function pick(pick) {
    const floor = state.floorData.find((f) => f.id === pick?.floorId);
    const location = manualMapLocation(pick, floor, state.search);
    if (!location) return false;
    const complete = pickCompletion;
    // A planning point is not an observation of the user's location.
    // It must not move the GPS marker, calibrate the floor or create a log.
    const temporary =
      pickPurpose === "gps-survey" || pickPurpose === "route-origin";
    stopPicking();
    if (temporary) {
      refresh();
      complete?.(location);
      return true;
    }
    assignManual(location, { record: true });
    tracking.following = true;
    experience.minimize();
    scene.focusUserLocation();
    refresh();
    complete?.(location);
    return true;
  }
  // A route/search action may use the floor the user is explicitly viewing.
  // This context is not written back as a GPS measurement of the actual floor.
  function mapPositionContext() {
    const location = state.userLocation;
    if (!isCurrentUserLocation(location)) return null;
    if (location.floorId) return { ...location, point: location.point.slice() };
    if (state.mode !== "floor" || !state.floor) return null;
    return {
      ...location,
      point: location.point.slice(),
      floorId: state.floor.id,
      building: state.building || null,
      physicalLevel: state.floor.buildingLevels?.[state.building] ?? null,
      floorEvidence: "manual-view-selection",
      placeId: null,
    };
  }
  function routeOrigin() {
    const context = mapPositionContext();
    return context &&
      (!allowTrackingPoint || allowTrackingPoint(context.point, context))
      ? context
      : null;
  }
  $("#locate-open").onclick = locate;
  $("#location-options").onclick = () => {
    const settings = $("#settings-dialog");
    if (settings?.open) settings.close();
    open();
  };
  $("#location-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    showGpsFailure = false;
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  $("#location-gps").onclick = () =>
    tracking.enabled ? stopTracking() : locate({ retry: true });
  headingButton.onclick = () => {
    if (tracking.status === "live") beginHeading({ requestPermission: true });
  };
  $("#location-map").onclick = () => beginPicking();
  $("#location-pick-cancel").onclick = () => stopPicking({ notify: true });
  $("#location-pick-confirm").onclick = () => {
    const point = previewPicking();
    if (pickPurpose === "route-destination") {
      if (!point) return;
      const complete = pickCompletion;
      stopPicking();
      refresh();
      complete?.(point);
      return;
    }
    if (point) pick(point);
  };
  function clearLocation() {
    stopTracking();
    calibration = null;
    rawFix = null;
    holdManual = false;
    floorSelection = null;
    stopPicking();
    tracking.status = "off";
    tracking.reason = "";
    publish(null);
  }
  $("#location-clear").onclick = clearLocation;
  $("#location-reset-correction").onclick = () => {
    calibration = null;
    holdManual = false;
    if (state.userLocation?.correction) {
      const location = state.userLocation;
      state.userLocation = {
        ...location,
        point: (location.rawPoint || location.point).slice(),
        correction: null,
      };
    }
    if (rawFix && tracking.enabled) applyFix(rawFix, { reapply: true });
    else refresh();
  };
  const refinementExport = $("#gps-refinement-export");
  if (refinementExport)
    refinementExport.onclick = async () => {
      refinementExporting = true;
      refreshRefinements();
      try {
        let survey,
          backup = false;
        try {
          survey = readGpsCalibrationSurvey(refinementStorage);
        } catch (error) {
          if (!refinementSurvey?.records?.length) throw error;
          survey = refinementSurvey;
          backup = true;
        }
        const json = exportGpsCalibrationSurvey(survey, { now: Date.now() });
        await exportGpsCalibrationJson(json);
        refinementError = "";
        toast(
          backup
            ? "Выгружена проверенная копия записей из памяти. Хранилище не перезаписано."
            : "Файл уточнений подготовлен. Записи остались на устройстве.",
        );
      } catch (error) {
        if (error?.message !== "Share canceled")
          refinementError =
            error.message ||
            "Не удалось выгрузить записи. Они остались на устройстве.";
      } finally {
        refinementExporting = false;
        refreshRefinements();
      }
    };
  const refinementClear = $("#gps-refinement-clear");
  if (refinementClear)
    refinementClear.onclick = () => {
      try {
        clearGpsCalibrationSurvey(refinementStorage);
        refinementSurvey = null;
        refinementError = "";
        refreshRefinements();
        toast("Записи уточнений GPS удалены с этого устройства.");
      } catch (error) {
        refinementError = error.message || "Не удалось удалить записи.";
        refreshRefinements();
      }
    };
  $("#location-follow").onchange = (e) => {
    tracking.following = e.target.checked;
    if (tracking.following) locate();
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#next-floor-dialog")?.open)
      stopPicking({ notify: true });
  });
  window.addEventListener("atlas:back", (e) => {
    if (!$("#location-pick-banner").hidden) {
      stopPicking({ notify: true });
      e.preventDefault();
    }
  });
  const suspend = () => {
    showGpsFailure = false;
    releaseHeading();
    if (!tracking.enabled) return;
    releaseWatch();
    tracking.status = "paused";
    tracking.reason = "Обновление продолжится при возврате в приложение.";
    if (state.userLocation) publish(state.userLocation, "paused");
    else refresh();
  };
  const resume = () => {
    beginHeading();
    beginWatch();
  };
  document.addEventListener("visibilitychange", () =>
    document.hidden ? suspend() : resume(),
  );
  window.addEventListener("atlas:app-state", (e) => {
    if (e.detail?.isActive === true) resume();
  });
  window.addEventListener("pagehide", suspend);
  bindGpsSurvey({
    native: Capacitor.isNativePlatform(),
    platform: Capacitor.getPlatform(),
    storage: refinementStorage,
    beginPicking,
    closeLocation: () => {
      if (dialog.open) dialog.close();
    },
    toast,
    startWatching,
  });
  refresh();
  return {
    open,
    locate,
    refresh,
    beginPicking,
    tapPicking(event) {
      if (!scene.locationPicking || pickPurpose === "gps-survey") return;
      const destination = pickPurpose === "route-destination";
      if (
        !scene.centerPickOnTap(event, { allowBlocked: destination }) &&
        !destination
      )
        toast("Выберите точку внутри помещения или коридора.");
    },
    previewPicking,
    cancelPicking: stopPicking,
    startTracking,
    stopTracking,
    clearLocation,
    routeOrigin,
    confirmRouteFloor(selection) {
      const selected = normalizeTrackingFloor(selection, state.floorData);
      if (!selected || selected.campusId !== state.campus?.id) return false;
      const changed =
        selected.floorId !== floorSelection?.floorId ||
        selected.building !== floorSelection?.building;
      floorSelection = selected;
      // A human confirmed this floor after a staircase. A translation aligned
      // on the previous floor is not silently treated as surveyed here.
      if (changed) {
        calibration = null;
        holdManual = false;
      }
      if (rawFix && tracking.enabled)
        applyFix(rawFix, { reapply: true, center: false });
      else refresh();
      return true;
    },
    nearbyOrigin: mapPositionContext,
    pick,
    pauseFollowing() {
      tracking.following = false;
      refresh();
    },
    setPlace(place) {
      const floor = state.floorData.find((f) => f.id === place.floorId);
      const location = manualPlaceLocation(
        place,
        floor,
        state.campus?.id,
        Date.now(),
        { forCalibration: tracking.enabled },
      );
      if (!location) return false;
      const indexed = state.search?.find(
        (item) => item.id === place.roomId || item.id === place.id,
      );
      if (!hasRouteEndpoint(place, indexed, floor)) location.placeId = null;
      assignManual(location);
      if (tracking.enabled) tracking.following = true;
      refresh();
      if (location.placeId) routes.setOrigin(place, { open: false });
      else routes.clearOrigin();
      return true;
    },
  };
}
