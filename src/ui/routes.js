import { suggestionSubject } from "../data/room-subjects.js";
import {
  buildingLabel,
  physicalLabel,
  sharedPhysicalLevel,
} from "../data/wayfinding-labels.js";
import {
  entryForPart,
  numberedDestinations,
  numberedCaption,
  numberedRouteTitle,
  routeMarkOptions,
} from "../data/numbered-rooms.js";
import { campusEntrance, campusHasRoutes } from "../data/campus-directory.js";
import { $, escape } from "./dom.js";
import { icon } from "./icons.js";
import { shareView } from "./experience.js";
import {
  viewportLayout,
  shouldFocusRouteInput,
  landscapeMapPadding,
  portraitMapPadding,
  desktopMapPadding,
} from "./map-viewport.js";
import { makeCurrentRouteEndpoint } from "../data/current-route-origin.js";
import {
  lowerSportsSegment,
  upperSportsSegment,
  sportsSegmentTitle,
} from "../data/sports-stair.js";
import { isCurrentUserLocation } from "../data/user-location.js";
import {
  createRouteTracker,
  ROUTE_TRACKING_MAX_AGE_MS,
} from "../data/route-tracking.js";
import { createRouteTrackingSurfaceGuard } from "../data/route-tracking-surface.js";
import { createRouteLocationDisplay } from "../data/route-location-display.js";
import { diningToilet } from "../data/stromynka-suites.js";
import { wingFloorTitle } from "./wing-floor-title.js";
import { areaGuide } from "../data/area-guides.js";
import { findNextPlaces } from "../data/next-place-search.js";
import {
  exactPlaceName,
  normalizePlaceQuery,
  requestedMapCategory,
  placeSuggestions,
} from "../data/place-search.js";
import { placeLocation, presentPlaceIdentity } from "../data/place-location.js";
import placeLandmarks from "../data/place-landmarks.json" with { type: "json" };
import { isNextInterface } from "./variant.js";
import {
  nextRouteReadout,
  partialRouteInfo,
  routeDistanceLabel,
  routeEstimateLabel,
  routePreviewInfo,
} from "./next-route.js";
import { createRouteOptionPicker } from "./route-options.js";
import {
  createRouteGuidance,
  sampleRouteGuidance,
  guidanceAnchorForStep,
  withRouteCheckpoints,
} from "../map/route-guidance.js";

const canChooseEndpoint = (record) =>
  record.routingStatus !== "display-only-no-source-transition";

// Selecting a numbered subdivision on the plan or restoring a link should
// use the same verified corridor door as its room card. Keep the requested
// polygon in the link and leave the uncharted indoor stretch unmeasured.
function markRoomPart(route, place, entry, atStart) {
  const end = atStart ? route.start : route.end;
  if (!entry || end?.roomId !== entry.id) return route;
  const message = atStart
    ? `Проход внутри от выбранной части до двери ${entry.label} не отмечен.`
    : `Проход внутри от двери ${entry.label} до выбранной части не отмечен.`;
  const leg = {
    kind: "area-landmark",
    scope: "same-floor",
    geometryAvailable: false,
    viaRoomId: entry.id,
    viaLabel: entry.label,
    viaFloorId: entry.floorId,
    targetFloorId: place.floorId,
    label: place.label,
    message,
  };
  return {
    ...route,
    partial: true,
    [atStart ? "originStatus" : "distanceStatus"]: "landmark-only",
    [atStart ? "firstLeg" : "lastLeg"]: leg,
    [atStart ? "requestedOrigin" : "requestedDestination"]: {
      roomId: place.roomId || place.id,
      floorId: place.floorId,
      label: place.label,
    },
    steps: route.steps.map((step) =>
      step.kind === (atStart ? "start" : "arrive")
        ? {
            ...step,
            kind: atStart ? "start" : "manual-entry",
            // The worker can merge a turn into the first or last instruction.
            text: step.text.replace(/\.?$/, ". ") + message,
          }
        : step,
    ),
  };
}

// Repeating a plan does not mean returning to the same building. In
// particular, no route crosses straight from the isolated И2 to А2.
function passageVisit(route, segment) {
  if (route?.campusId === "v-86" && segment) {
    if (segment.towerVisit) return segment.towerVisit;
    if (
      route.segments.some(
        (other) => other.towerVisit && other.floorId === segment.floorId,
      )
    ) {
      const n = segment.nodes[0];
      return n?.building && n.physicalLevel != null
        ? n.building + "·" + n.physicalLevel
        : "Уровень " + n.sourceLevel;
    }
  }
  if (
    !route?.routeOptionId ||
    route.adjacentDoor ||
    route.campusId !== "v-78" ||
    !segment
  )
    return;
  if (segment.floorId === "v-78-floor1") {
    if (segment.nodes.some((n) => n.areaId === "v-78-floor1-area-604"))
      return route.leavingI ? "И → двор → А" : "А → двор → И";
    if (segment.nodes.some((n) => n.areaId === "v-78-floor1-area-440"))
      return "Библиотека";
  }
  if (!["v-78-floor2", "v-78-floor3"].includes(segment.floorId)) return;
  const labels = [];
  for (const n of segment.nodes) {
    if (!n.building || n.physicalLevel == null) continue;
    const label = n.building + "·" + n.physicalLevel;
    if (labels.at(-1) !== label) labels.push(label);
  }
  return labels.length ? labels.join(" → ") : null;
}

export function bindRoutes({
  state,
  findSavedPlace = (id) => state.search.find((r) => r.id === id),
  scene,
  loadCampus,
  chooseFloor,
  closeRoom,
  toast,
  experience,
  saveView,
  updateUI,
  getUserOrigin,
  getSearchLabelCategory,
  onLocate,
  onRefineLocation,
  onPickOrigin,
  onPickDestination,
  onPinChange,
  onShowPlace,
  onConfirmFloor,
  onPauseFollowing,
  onFloorContext,
  getLiveFloorContext,
}) {
  const nextInterface = isNextInterface();
  const motionDisabled = () =>
    document.documentElement.dataset.reducedMotion === "true";
  let from = null,
    to = null,
    route = null,
    activeInput = "from",
    revision = 0,
    stepIndex = 0,
    guiding = false,
    worker;
  let guide = { sections: [], anchors: [] },
    guideSection = 0,
    guideDistance = 0,
    displayedSegment = null,
    previewing = false,
    previewFrame = null,
    previewTimestamp = null,
    previewRevision = 0;
  let pendingCurrentOrigin = null;
  let liveTracker = null,
    automatic = false,
    liveProgress = null,
    acceptedProgress = null,
    liveExpiryTimer = null,
    resumeAfterTimestamp = -Infinity;
  const surfaceGuards = new WeakMap();
  const routeDisplay = createRouteLocationDisplay();
  let displayExpiryTimer = null;
  const pending = new Map();
  const routeOptionPicker = createRouteOptionPicker();
  let probeId = 0;
  function calculate(a, b, id, pick, sectionId) {
    if (!worker) {
      worker = new Worker(new URL("../data/route-worker.js", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }) => {
        pending.get(data.id)?.(data.result);
        pending.delete(data.id);
      };
      worker.onerror = () => {
        for (const resolve of pending.values())
          resolve({
            ok: false,
            message: "Не удалось запустить расчёт. Повторите попытку.",
          });
        pending.clear();
        worker.terminate();
        worker = null;
      };
    }
    return new Promise((resolve) => {
      pending.set(id, resolve);
      worker.postMessage(
        pick
          ? { pick, id }
          : {
              from: a,
              to: b,
              id,
              ...(sectionId ? { sectionId } : {}),
              includeGuidance: true,
              walkingFloorIds: state.floorData?.map((floor) => floor.id) || [],
            },
      );
    });
  }
  function showPin() {
    const ready = Boolean((to?.mapPin || from?.mapPin) && from && to && !route);
    $("#route-panel").dataset.pinReady = String(ready);
    if ($("#route-point-heading")) $("#route-point-heading").hidden = !ready;
    for (const [key, endpoint] of [
      ["from", from],
      ["to", to],
    ]) {
      const caption = $("#route-" + key + "-caption");
      if (!caption) continue;
      const mark =
        numberedCaption(endpoint) || diningToilet(endpoint)?.hint || "";
      caption.hidden = !endpoint?.mapPin && !mark;
      caption.textContent = endpoint?.mapPin ? endpoint.caption || "" : mark;
    }
    onPinChange?.(
      !route && !$("#route-panel").hidden && to?.mapPin ? to : null,
    );
  }
  function buildFromShortcut() {
    // Choosing an origin after a map destination must not commit the trip.
    if (!to?.mapPin) return build();
    panel(true);
    experience.expand(false);
    closeResults();
    status("Проверьте начало и финиш.");
  }
  function panel(routeMode) {
    if (routeMode) scene.placeMap?.clear();
    if (!routeMode) {
      pausePreview(false);
      closeResults();
    }
    $("#explore-panel").hidden = routeMode;
    $("#route-panel").hidden = !routeMode;
    showPin();
    const supported = campusHasRoutes(state.campus?.id);
    $("#route-use-entrance").hidden = !campusEntrance(
      state.campus?.id,
      state.search,
    );
    $("#route-build").disabled = !supported;
    if ($("#route-pick-origin"))
      $("#route-pick-origin").hidden = !supported || !onPickOrigin;
    if (routeMode && !supported)
      status(
        "Для этой площадки доступны схемы этажей. Данные о проходах для маршрута отсутствуют.",
      );
    scene.setPlaceLabelCategory?.(
      routeMode ? null : getSearchLabelCategory?.(),
    );
    closeRoom();
  }
  $("#route-use-entrance").onclick = () => {
    const entrance = campusEntrance(state.campus?.id, state.search);
    if (!entrance) return;
    setEndpoint("from", entrance);
    if (to) buildFromShortcut();
  };
  $("#route-back-search").onclick = () => experience.openSearch();
  $("#route-point-close")?.addEventListener("click", () => {
    panel(false);
    minimizePanel();
  });
  $("#route-open").onclick = (event) => {
    panel(true);
    experience.expand(!route && !(from && to && (to.mapPin || from.mapPin)));
    if (campusHasRoutes(state.campus?.id) && !route && (!from || !to)) {
      const key = to ? "from" : "to";
      if (shouldFocusRouteInput(event)) focusEndpoint(key);
      else candidates(key);
    }
  };
  const showPlace = $("#route-show-place");
  let showOtherPlace;
  function showSections(result) {
    const group = $("#route-sections");
    if (!group) return;
    const choices = result?.sectionChoices || [];
    group.hidden = !choices.length;
    const currentRevision = revision;
    $("#route-sections-title").textContent = result?.routeSection
      ? "Показан отдельный участок"
      : choices[0]?.id === "between"
        ? "На плане есть путь между ориентирами"
        : ["classroom", "workbench"].includes(choices[0]?.id)
          ? "Только внутри лаборатории 185"
          : choices[0]?.id === "reference"
            ? result.unavailableEndpoints?.includes("from")
              ? "Доступен путь от ориентира"
              : "Доступен путь только до ориентира"
            : choices.length > 1
              ? "Можно посмотреть по отдельности"
              : "Можно посмотреть отдельный участок";
    [$("#route-section-first"), $("#route-section-second")].forEach(
      (button, i) => {
        const choice = choices[i];
        button.hidden = !choice;
        button.onclick = null;
        if (!choice) return;
        const active = choice.id === result.routeSection?.id;
        button.textContent = choice.label;
        button.setAttribute("aria-pressed", String(active));
        button.disabled = active;
        if (!active)
          button.onclick = () => {
            if (currentRevision !== revision) return;
            if (route) invalidate();
            return build({
              allowAutoStart: false,
              preferredOptionId: choice.id,
            });
          };
      },
    );
  }
  const otherMarks = $("#route-other-marks");
  function markOptions(place) {
    const alternative = diningToilet(place)?.alternative;
    if (!alternative) return routeMarkOptions(place, state.search);
    return state.search.filter(
      (p) => p.id === alternative && diningToilet(p)?.title,
    );
  }
  function showMarkOptions(sides, a, b) {
    if (!otherMarks) return;
    const request = revision;
    for (const side of sides) {
      const selected = side === "from" ? a : b;
      const opposite = side === "from" ? b : a;
      const peers = markOptions(selected).filter(
        (r) => r.id !== opposite?.id && canChooseEndpoint(r),
      );
      if (!peers.length) continue;
      const note = document.createElement("strong");
      const toilets = diningToilet(selected)?.alternative;
      note.textContent = toilets
        ? side === "from"
          ? "Начать путь от соседнего туалета?"
          : "Выбрать соседний туалет?"
        : (side === "from" ? "Сменить начало" : "Сменить цель") +
          " на другую отметку «" +
          selected.label +
          "»?";
      otherMarks.append(note);
      const noteText = document.createElement("span");
      noteText.textContent = toilets
        ? "В него ведёт дверь из второго зала столовой. Проход между туалетами не подтверждён. На карте нет пометок М и Ж."
        : "Это отдельные точки. Проход между ними не подтверждён.";
      otherMarks.append(noteText);
      for (const peer of peers) {
        const button = document.createElement("button");
        button.className = "secondary-button";
        button.type = "button";
        button.textContent =
          (side === "from" ? "Идти отсюда" : "Идти сюда") +
          " · " +
          (numberedCaption(peer) || diningToilet(peer)?.hint || peer.label);
        button.onclick = () => {
          if (
            request !== revision ||
            from !== a ||
            to !== b ||
            !markOptions(selected).includes(peer)
          )
            return;
          setEndpoint(side, peer);
          return build({ allowAutoStart: false });
        };
        otherMarks.append(button);
      }
      otherMarks.hidden = false;
    }
  }
  function status(text, error = false) {
    if (otherMarks) {
      otherMarks.hidden = true;
      otherMarks.replaceChildren();
    }
    for (const button of [showPlace, showOtherPlace]) {
      if (!button) continue;
      button.hidden = true;
      button.onclick = null;
    }
    $("#route-status").textContent = text;
    $("#route-status").classList.toggle("error", error);
  }
  function showUnavailablePlaces(result, a, b) {
    status(result.message, true);
    showSections(result);
    if (
      !showPlace ||
      !onShowPlace ||
      (result.code !== "no-path" && result.code !== "endpoint-unavailable")
    )
      return;
    const sides =
      result.unavailableEndpoints ||
      (result.reason === "target-isolated-source-component"
        ? ["to"]
        : ["to", "from"]);
    showMarkOptions(sides, a, b);
    const places = sides
      .map((side) => (side === "from" ? a : b))
      .filter(
        (place) => place?.id && place.floorId && place.kind !== "user-location",
      );
    if (places.length > 1 && !showOtherPlace) {
      showOtherPlace = document.createElement("button");
      showOtherPlace.id = "route-show-other-place";
      showOtherPlace.className = "secondary-button";
      showOtherPlace.type = "button";
      showPlace.after(showOtherPlace);
    }
    places.forEach((place, index) => {
      const button = index ? showOtherPlace : showPlace;
      button.textContent =
        place.id === "v-86--floor-3--2r3"
          ? "Показать столовую на плане"
          : place === a
            ? "Показать начало на плане"
            : "Показать цель на плане";
      button.hidden = false;
      button.onclick = () => {
        // Opening the plan must not leave the failed trip in the shared URL.
        clear();
        onShowPlace(place);
      };
    });
  }
  function invalidate() {
    routeOptionPicker.cancel();
    pausePreview(false);
    automatic = false;
    liveTracker = liveProgress = null;
    resetAcceptedProgress();
    resumeAfterTimestamp = -Infinity;
    if (typeof clearTimeout === "function") clearTimeout(liveExpiryTimer);
    revision++;
    route = null;
    guiding = false;
    guide = { sections: [], anchors: [] };
    guideSection = guideDistance = 0;
    scene.setRouteGuidance?.(null);
    scene.clearRoute();
    if (state.routeSnapEnabled) scene.refreshUserLocation?.();
    $("#route-panel").dataset.complete = "false";
    $("#route-panel").dataset.guiding = "false";
    for (const id of ["route-summary", "route-steps", "route-actions"])
      $("#" + id).hidden = true;
    $("#route-build").disabled = false;
    $("#route-build").innerHTML = `${icon("route", 18)}Построить маршрут`;
    status("Выберите, откуда и куда идти.");
    showSections();
    renderDock();
    saveView();
  }
  function closeResults() {
    if (!$("#route-panel").hidden) scene.setPlaceLabelCategory?.(null);
    $("#route-results").hidden = true;
    for (const key of ["from", "to"])
      $("#route-" + key).setAttribute("aria-expanded", "false");
  }
  function setEndpoint(key, room) {
    if (key === "from") pendingCurrentOrigin = null;
    invalidate();
    if (key === "from") from = room;
    else to = room;
    $("#route-" + key).value = room.label;
    showPin();
    closeResults();
    if (room.kind !== "user-location") experience.remember(room);
    refreshCurrentOriginButton();
    saveView();
  }
  function refreshCurrentOriginButton() {
    const button = $("#route-use-location");
    if (!button) return;
    button.disabled = false;
    const current = from?.kind === "user-location" && !from.mapPin;
    button.classList.toggle("active", current);
    button.setAttribute(
      "aria-label",
      pendingCurrentOrigin
        ? "Получаем моё местоположение для начала маршрута"
        : "Начать маршрут от моего местоположения",
    );
    button.setAttribute("aria-pressed", String(current));
  }
  function currentOriginResult() {
    const observation = state.userLocation;
    if (state.routeSnapEnabled && observation?.source === "gps") {
      const context =
        observation.floorEvidence === "manual"
          ? getLiveFloorContext?.(observation)
          : null;
      return makeCurrentRouteEndpoint(
        context ? { ...observation, ...context } : observation,
        {
          snapToRoute: true,
          viewFloor: state.mode === "floor" ? state.floor : null,
          campusId: state.campus?.id,
        },
      );
    }
    const location = getUserOrigin ? getUserOrigin() : observation;
    return makeCurrentRouteEndpoint(location);
  }
  function useCurrentLocation({ open = true, quiet = false } = {}) {
    const result = currentOriginResult();
    if (result.ok) {
      pendingCurrentOrigin = null;
      setEndpoint("from", result.endpoint);
      if (open) {
        panel(true);
        experience.expand(true);
        focusEndpoint("to");
      }
      const location = result.endpoint.location;
      status(
        result.endpoint.snapToRoute
          ? location.floorEvidence === "manual-view-selection"
            ? "Подберём ближайший проход на открытом плане. GPS не определяет этаж."
            : "Подберём ближайший проход на указанном этаже."
          : "Начало — отмеченное местоположение. Выберите, куда идти.",
      );
      return true;
    }
    // Opening a destination card may reuse a known origin. Only the
    // explicit "От меня" action should ask for new location or refinement.
    if (quiet) return false;
    if (isCurrentUserLocation(state.userLocation)) {
      pendingCurrentOrigin = null;
      if (state.routeSnapEnabled && state.userLocation?.source === "gps") {
        status(result.message, true);
        toast(result.message);
      } else {
        status(
          "Уточните свою точку на выбранном плане этажа для начала маршрута.",
          true,
        );
        toast("Уточните точку на плане, чтобы начать маршрут от себя.");
        onRefineLocation?.();
      }
    } else if (onLocate) {
      pendingCurrentOrigin = { open };
      status("Получаем геопозицию для начала маршрута…");
      if (onLocate() === false) locationChanged();
    } else {
      status(result.message, true);
      toast(result.message);
    }
    refreshCurrentOriginButton();
    return false;
  }
  function locationChanged() {
    refreshCurrentOriginButton();
    // The location controller refreshes the marker once, after route matching.
    updateLiveGuidance(false);
    if (!pendingCurrentOrigin) return;
    const options = pendingCurrentOrigin;
    if (isCurrentUserLocation(state.userLocation)) {
      pendingCurrentOrigin = null;
      if (useCurrentLocation(options) && to) buildFromShortcut();
    } else if (
      ["error", "stopped"].includes(state.locationTracking?.status) ||
      (state.locationTracking?.enabled === false &&
        state.locationTracking?.status !== "off")
    ) {
      pendingCurrentOrigin = null;
      status(
        "Геопозиция не получена. Уточните своё место на карте или выберите начало вручную.",
        true,
      );
      refreshCurrentOriginButton();
    }
  }
  function liveSurface(point, projectedPoint, section) {
    const floor = state.floorData?.find((item) => item.id === section.floorId);
    if (!floor) return false;
    let guard = surfaceGuards.get(floor);
    if (!guard) {
      guard = createRouteTrackingSurfaceGuard(floor);
      surfaceGuards.set(floor, guard);
    }
    return guard(point, projectedPoint);
  }
  function resetAcceptedProgress() {
    resetRouteDisplay();
    acceptedProgress = null;
    scene.setRoutePreviewProgress?.(null);
    scene.setLiveRouteProgress?.(null);
  }
  function resetRouteDisplay() {
    routeDisplay.reset();
    if (typeof clearTimeout === "function") clearTimeout(displayExpiryTimer);
    displayExpiryTimer = null;
  }
  function displayEnabled(location = state.userLocation) {
    return Boolean(
      state.routeSnapEnabled &&
        guiding &&
        automatic &&
        !previewing &&
        !document.hidden &&
        document.documentElement?.dataset?.appActive !== "false" &&
        !scene.locationPicking &&
        state.mode === "floor" &&
        state.locationTracking?.enabled !== false &&
        location === state.userLocation &&
        state.campus?.id === route?.campusId &&
        liveProgress?.floorId === state.floor?.id &&
        location?.source === "gps",
    );
  }
  function syncRouteDisplay() {
    if (typeof clearTimeout === "function") clearTimeout(displayExpiryTimer);
    displayExpiryTimer = null;
    const match = routeDisplay.update({
      progress: liveProgress,
      location: state.userLocation,
      sourceSegmentIndex:
        guide.sections[liveProgress?.sectionIndex]?.sourceSegmentIndex,
      enabled: displayEnabled(),
      now: Date.now(),
    });
    if (match?.held && typeof setTimeout === "function") {
      displayExpiryTimer = setTimeout(
        () => {
          displayExpiryTimer = null;
          // Expiry only changes the displayed position, never route progress.
          routeDisplay.read(Date.now());
          scene.refreshUserLocation?.();
          updateDockReadout();
        },
        Math.max(1, match.expiresAt - Date.now() + 1),
      );
    }
  }
  function commitLiveProgress() {
    if (
      !liveProgress.matchedPoint ||
      !["tracking", "floor-change", "arrived"].includes(liveProgress.status)
    )
      return;
    const { sectionIndex, distance, stepIndex: nextStepIndex } = liveProgress;
    if (
      acceptedProgress?.sectionIndex === sectionIndex &&
      acceptedProgress.distance === distance &&
      acceptedProgress.nextStepIndex === nextStepIndex
    )
      return;
    const sample = sampleRouteGuidance(guide, sectionIndex, distance);
    if (!sample) return;
    acceptedProgress = { ...sample, nextStepIndex };
    scene.setRouteStepSelection?.(null);
    scene.setLiveRouteProgress?.(acceptedProgress);
  }
  function routeLocationMatch(location) {
    if (!displayEnabled(location)) {
      resetRouteDisplay();
      return null;
    }
    return routeDisplay.read(Date.now());
  }
  function updateLiveGuidance(refreshLocation = true) {
    if (!route || !guiding || !automatic || previewing || !liveTracker) return;
    if (typeof clearTimeout === "function") clearTimeout(liveExpiryTimer);
    if (
      document.hidden ||
      scene.locationPicking ||
      state.campus?.id !== route.campusId
    ) {
      resetRouteDisplay();
      liveProgress = {
        ...liveTracker.snapshot(),
        status: "stale",
        reason: "navigation-paused",
      };
      updateDockReadout();
      if (refreshLocation && state.routeSnapEnabled)
        scene.refreshUserLocation?.();
      return;
    }
    if (state.userLocation?.timestamp <= resumeAfterTimestamp) {
      resetRouteDisplay();
      const last = liveTracker.snapshot();
      liveProgress =
        last.reason === "manual-step" ? last : { ...last, status: "stale" };
      updateDockReadout();
      if (refreshLocation && state.routeSnapEnabled)
        scene.refreshUserLocation?.();
      return;
    }
    const previousTimestamp = liveProgress?.locationTimestamp;
    liveProgress = liveTracker.update(state.userLocation, {
      now: Date.now(),
      floorId: state.mode === "overview" ? null : state.floor?.id,
      floorBuildingLevels:
        state.mode === "floor" ? state.floor?.buildingLevels : null,
      allowPoint: liveSurface,
      pauseOnReverse: state.routeSnapEnabled === true,
    });
    guideSection = liveProgress.sectionIndex;
    guideDistance = liveProgress.distance;
    stepIndex = liveProgress.stepIndex;
    commitLiveProgress();
    syncRouteDisplay();
    // Context follows the same accepted point as the moving marker.
    // It must not override manual map browsing or a pending stair hand-off.
    if (
      liveProgress.matchedPoint &&
      ["tracking", "wrong-way", "floor-change", "arrived"].includes(
        liveProgress.status,
      ) &&
      liveProgress.locationTimestamp !== previousTimestamp &&
      state.locationTracking?.enabled &&
      state.locationTracking.following &&
      !state.selected &&
      state.mode === "floor"
    ) {
      const section = guide.sections[guideSection];
      if (section?.floorId === state.floor?.id)
        onFloorContext?.(
          {
            floorId: section.floorId,
            sourceSegmentIndex: section.sourceSegmentIndex,
            position: liveProgress.matchedPoint,
          },
          route.segments[section.sourceSegmentIndex]?.nodes || [],
        );
    }
    scene.setRouteGuidance?.(null);
    if (refreshLocation && state.routeSnapEnabled)
      scene.refreshUserLocation?.();
    updateProgressReadout();
    const expires =
      state.userLocation?.timestamp +
      ROUTE_TRACKING_MAX_AGE_MS +
      1 -
      Date.now();
    if (expires > 0 && typeof setTimeout === "function")
      liveExpiryTimer = setTimeout(updateLiveGuidance, expires);
  }
  function chooseCurrentOrigin() {
    if (!experience.finishInputEditing?.({ focusHandle: false }))
      $("#route-from").blur();
    closeResults();
    if (useCurrentLocation({ open: !to }) && to) buildFromShortcut();
  }
  const mapOriginButton = $("#route-pick-origin");
  if (mapOriginButton)
    mapOriginButton.onclick = () => {
      if (!onPickOrigin || !campusHasRoutes(state.campus?.id)) return;
      pendingCurrentOrigin = null;
      experience.finishInputEditing?.({ focusHandle: false });
      closeResults();
      const restore = () => {
        panel(true);
        experience.expand(true);
        mapOriginButton.focus({ preventScroll: true });
      };
      onPickOrigin({
        onCanceled: restore,
        onPicked: (location) => {
          if (location.campusId !== state.campus?.id) return;
          const room =
            location.placeId &&
            state.search.find(
              (r) =>
                r.id === location.placeId &&
                r.floorId === location.floorId &&
                canChooseEndpoint(r),
            );
          const endpoint = makeCurrentRouteEndpoint(location);
          if (!room && !endpoint.ok) {
            restore();
            status(endpoint.message, true);
            return;
          }
          setEndpoint(
            "from",
            room || { ...endpoint.endpoint, label: "Точка на плане" },
          );
          panel(true);
          if (to) buildFromShortcut();
          else {
            experience.expand(true);
            focusEndpoint("to");
          }
        },
      });
    };
  function pickDestination() {
    pendingCurrentOrigin = null;
    experience.finishInputEditing?.({ focusHandle: false });
    closeResults();
    const restore = () => {
      panel(true);
      experience.expand(true);
      focusEndpoint("to");
    };
    const started = onPickDestination({
      onCanceled: restore,
      onPicked: (endpoint) => {
        if (endpoint.campusId !== state.campus?.id) return;
        setEndpoint("to", endpoint);
        panel(true);
        experience.expand(!from);
        if (!from) focusEndpoint("from");
        else {
          status("Проверьте начало и финиш.");
          $("#route-build").focus({ preventScroll: true });
        }
      },
    });
    if (started === false) restore();
  }
  const currentOriginButton = $("#route-use-location");
  if (currentOriginButton) currentOriginButton.onclick = chooseCurrentOrigin;
  function focusEndpoint(key) {
    const input = $("#route-" + key);
    if (document.activeElement === input) candidates(key);
    else input.focus({ preventScroll: true });
  }
  function candidates(key) {
    activeInput = key;
    const value = $("#route-" + key).value;
    const selected = key === "from" ? from : to;
    const query = selected?.label === value ? "" : value;
    scene.setPlaceLabelCategory?.(requestedMapCategory(query));
    const q = normalizePlaceQuery(query);
    const list = $("#route-results");
    const destinations = state.search.filter(canChooseEndpoint);
    const matches = (
      nextInterface
        ? findNextPlaces(destinations, {
            query,
            campusId: state.campus?.id,
            building: state.building,
            floorId: state.floor?.id,
            physicalLevel: state.floor?.buildingLevels?.[state.building],
            manifest: state.manifest,
          })
        : numberedDestinations(destinations)
            .filter(
              (r) =>
                r.label &&
                (!q ||
                  normalizePlaceQuery(r.label).includes(q) ||
                  exactPlaceName(r, q)),
            )
            .sort(
              (a, b) =>
                exactPlaceName(b, q) - exactPlaceName(a, q) ||
                (b.campusId === state.campus?.id) -
                  (a.campusId === state.campus?.id) ||
                a.label.localeCompare(b.label, "ru", { numeric: true }),
            )
    ).filter((record) => record.label);
    const records = placeSuggestions(matches, query, 30);
    const area = !records.length && areaGuide(state.campus?.id, { query });
    list.innerHTML = records.length
      ? records
          .map((r) => {
            const c = state.manifest?.campuses.find((c) => c.id === r.campusId);
            const f = c?.floors.find((f) => f.id === r.floorId);
            const level = f?.buildingLevels?.[r.building];
            const identity = presentPlaceIdentity(r, f);
            const subject = suggestionSubject(identity);
            if (nextInterface) {
              const location = placeLocation(identity, f, placeLandmarks.hints);
              return `<button role="option" data-id="${escape(r.id)}"><span class="result-icon">${icon(r.kind === "stairs" ? "stair" : "pin", 17)}</span><span><b>${escape(identity.label)}</b>${subject ? `<small>${escape(subject)}</small>` : ""}<small>${escape(location.summary)}</small>${location.landmark ? `<small>${escape(location.landmark)}</small>` : ""}</span></button>`;
            }
            return `<button role="option" data-id="${escape(r.id)}"><span class="result-icon">${icon("pin", 17)}</span><span><b>${escape(r.label)}</b>${subject ? `<small>${escape(subject)}</small>` : ""}<small>${escape(c?.title)}${r.building ? ` · ${escape(buildingLabel(r.building, "inline"))}` : ""}${level != null ? ` · ${physicalLabel(level)}` : ""}</small></span></button>`;
          })
          .join("")
      : area?.survey
        ? `<div class="search-empty" role="status">${escape(area.note)} Выберите подтверждённый номер для маршрута.</div>`
        : nextInterface
          ? '<div class="search-empty">Ничего не найдено. Попробуйте номер аудитории или категорию: еда, туалеты, гардероб.</div>'
          : '<div class="search-empty">Ничего не найдено. Попробуйте номер аудитории.</div>';
    if (key === "from")
      list.innerHTML =
        `<button type="button" role="option" data-current-origin><span class="result-icon">${icon("locate", 17)}</span><span><b>От моего местоположения</b></span></button>` +
        list.innerHTML;
    if (
      key === "to" &&
      !query.trim() &&
      onPickDestination &&
      campusHasRoutes(state.campus?.id)
    )
      list.innerHTML =
        `<button type="button" role="option" data-map-destination><span class="result-icon">${icon("map", 18)}</span><span><b>Выбрать на карте</b><small>Поставить финиш в проходе</small></span></button>` +
        list.innerHTML;
    list.hidden = false;
    list.scrollTop = 0;
    $("#route-" + (key === "from" ? "to" : "from")).setAttribute(
      "aria-expanded",
      "false",
    );
    $("#route-" + key).setAttribute("aria-expanded", "true");
    for (const b of list.querySelectorAll("button"))
      b.onclick = () => {
        if (b.dataset.mapDestination !== undefined) {
          pickDestination();
          return;
        }
        if (b.dataset.currentOrigin !== undefined) {
          chooseCurrentOrigin();
          return;
        }
        const room = state.search.find((r) => r.id === b.dataset.id);
        if (!room) return;
        setEndpoint(key, room);
        if (!from || !to) {
          // The other input is hidden in focused mode. Reveal it before
          // transferring focus, within the same tap that chose this result.
          experience.finishInputEditing?.({ focusHandle: false });
          focusEndpoint(from ? "to" : "from");
        } else if (!experience.finishInputEditing?.()) {
          $("#route-" + key).blur();
        }
        if (from && to && (from.mapPin || to.mapPin)) experience.expand(false);
      };
  }
  for (const key of ["from", "to"]) {
    const input = $("#route-" + key);
    input.onfocus = () => {
      experience.expand(true);
      candidates(key);
    };
    input.onclick = () => {
      if ($("#route-results").hidden) candidates(key);
    };
    const editEndpoint = () => {
      if (key === "from") {
        from = null;
        pendingCurrentOrigin = null;
        refreshCurrentOriginButton();
      } else to = null;
      showPin();
      invalidate();
      candidates(key);
    };
    input.oninput = editEndpoint;
    $("#route-" + key + "-clear").onclick = () => {
      input.value = "";
      input.focus({ preventScroll: true });
      editEndpoint();
    };
    input.onkeydown = (e) => {
      if (e.key === "ArrowDown") {
        $("#route-results button")?.focus();
        e.preventDefault();
      }
      if (e.key === "Escape") {
        closeResults();
        e.preventDefault();
      }
      if (e.key === "Enter" && !$("#route-results").hidden) {
        const selected = key === "from" ? from : to;
        if (selected?.label === input.value) {
          closeResults();
          if (!experience.finishInputEditing?.()) input.blur();
        } else {
          $("#route-results button[data-id]")?.click();
        }
        e.preventDefault();
      }
    };
  }
  $("#route-results").onkeydown = (e) => {
    const bs = [...$("#route-results").querySelectorAll("button")];
    const i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      bs[
        Math.max(
          0,
          Math.min(bs.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)),
        )
      ]?.focus();
      e.preventDefault();
    }
    if (e.key === "Escape") {
      closeResults();
      e.preventDefault();
      $("#route-" + activeInput).focus();
      closeResults();
    }
  };
  $("#route-swap").onclick = () => {
    const originText = $("#route-from").value;
    $("#route-from").value = $("#route-to").value;
    $("#route-to").value = originText;
    pendingCurrentOrigin = null;
    [from, to] = [to, from];
    invalidate();
    showPin();
    closeResults();
    refreshCurrentOriginButton();
  };
  const padding = () => {
    if (document.body?.dataset.cleanMap === "true")
      return { top: 64, bottom: 16, left: 16, right: 16 };
    if (viewportLayout() === "landscape") return landscapeMapPadding();
    if (viewportLayout() === "portrait") return portraitMapPadding();
    return desktopMapPadding();
  };
  function minimizePanel() {
    if (experience.minimize) experience.minimize();
    else experience.expand(false);
  }
  function viewFloor(
    id,
    focus = true,
    { keepCamera = false, showNeighbors, sportsUpper, visit } = {},
  ) {
    if (!route) return false;
    const active =
      route.segments[guide?.sections?.[guideSection]?.sourceSegmentIndex];
    const selected = route.segments[visit];
    const segment =
      (selected?.floorId === id ? selected : null) ||
      (active?.floorId === id &&
      (sportsUpper == null || upperSportsSegment(active) === sportsUpper)
        ? active
        : null) ||
      route.segments.find(
        (s) =>
          s.floorId === id &&
          (sportsUpper == null || upperSportsSegment(s) === sportsUpper),
      );
    pausePreview(false);
    scene.setRouteGuidance?.(null);
    const previousBuilding = state.building;
    state.building = null;
    if (
      chooseFloor(id, {
        fit: false,
        keepCamera,
        showNeighbors,
        ...(upperSportsSegment(segment)
          ? { sportsUpper: true }
          : lowerSportsSegment(segment)
            ? { sportsFocus: true }
            : {}),
      }) === false
    ) {
      state.building = previousBuilding;
      if (guiding) renderProgress();
      return false;
    }
    // chooseFloor already draws an attached route on its new layer.
    if (scene.route !== route)
      scene.setRoute(route, {
        focus: focus && !keepCamera,
        padding: padding(),
      });
    else if (focus && !keepCamera)
      scene.focusRoute({ padding: padding(), sourceSegmentIndex: visit });
    displayedSegment = segment;
    if (visit != null && segment?.points?.length)
      onFloorContext?.(
        { floorId: id, position: segment.points[0], sourceSegmentIndex: visit },
        segment.nodes,
      );
    renderFloors();
    const n = segment?.nodes[0];
    const title =
      wingFloorTitle(route, segment) ||
      passageVisit(route, segment) ||
      sportsSegmentTitle(segment) ||
      (n?.physicalLevel != null
        ? `${physicalLabel(n.physicalLevel)}${n.building ? ` · ${buildingLabel(n.building, "inline")}` : ""}`
        : "Этаж маршрута");
    $("#focus-floor-status").innerHTML =
      `${icon("layers", 16)}<span>${escape(title)}</span><small>В фокусе</small>`;
    if (guiding) renderProgress();
    return true;
  }
  function renderFloors() {
    if (!route) return;
    // The upper hall and the start of the bridge belong to the same
    // archived plan. They need different views and separate floor chips.
    const floors = route.segments.filter(
      (s, i, list) =>
        i ===
        list.findIndex(
          (t) =>
            t.floorId === s.floorId &&
            (!passageVisit(route, s) || t === s) &&
            upperSportsSegment(t) === upperSportsSegment(s),
        ),
    );
    $("#route-floor-chips").innerHTML = floors
      .map((segment, i) => {
        const id = segment.floorId;
        const upper = upperSportsSegment(segment);
        const n = segment.nodes[0];
        const visit = passageVisit(route, segment);
        const title =
          wingFloorTitle(route, segment) ||
          visit ||
          sportsSegmentTitle(segment) ||
          (n?.physicalLevel != null
            ? `${physicalLabel(n.physicalLevel)}${n.building ? ` · ${n.building}` : ""}`
            : `Уровень ${n?.sourceLevel ?? i + 1}`);
        return `<button data-route-floor="${escape(id)}"${visit ? ' data-route-visit="' + route.segments.indexOf(segment) + '"' : ""}${upper ? ' data-sports-upper="true"' : ""} class="${state.floor?.id === id && Boolean(state.floor.sportsUpper) === upper && (!visit || segment === displayedSegment) ? "active" : ""}">${escape(title)}</button>`;
      })
      .join("");
    for (const b of $("#route-floor-chips").children)
      if (b.dataset.routeFloor)
        b.onclick = () => {
          const visit =
            b.dataset.routeVisit == null
              ? undefined
              : Number(b.dataset.routeVisit);
          if (visit != null) minimizePanel();
          viewFloor(b.dataset.routeFloor, visit != null, {
            keepCamera: visit == null,
            visit,
            sportsUpper: b.dataset.sportsUpper === "true",
          });
        };
  }
  function syncView() {
    if (!route || route.campusId !== state.campus?.id) return;
    // A source level can contain different physical floors in several wings.
    // Keep an explicitly selected place/building's own header when a saved
    // route also happens to cross the same source level.
    if (
      state.selected ||
      state.building ||
      state.floorContext?.floorId === state.floor?.id
    )
      return;
    const segment =
      (displayedSegment?.floorId === state.floor?.id &&
      route.segments.includes(displayedSegment)
        ? displayedSegment
        : null) ||
      route.segments.find(
        (s) =>
          s.floorId === state.floor?.id &&
          upperSportsSegment(s) === Boolean(state.floor?.sportsUpper),
      );
    const n = segment?.nodes[0];
    if (n) {
      const title =
        wingFloorTitle(route, segment) ||
        passageVisit(route, segment) ||
        sportsSegmentTitle(segment) ||
        (n.physicalLevel != null
          ? `${physicalLabel(n.physicalLevel)}${n.building ? ` · ${buildingLabel(n.building, "inline")}` : ""}`
          : `Уровень плана ${n.sourceLevel}`);
      $("#focus-floor-status").innerHTML =
        `${icon("layers", 16)}<span>${escape(title)}</span><small>В фокусе</small>`;
      $("#caption-title").textContent = title + " · маршрут";
    }
  }
  function focusStep(index, { keepCamera = false, correction = false } = {}) {
    if (!route?.steps?.length || index < 0 || index >= route.steps.length)
      return false;
    pausePreview(false);
    closeRoom();
    if (!keepCamera) minimizePanel();
    const previous = { stepIndex, guiding, guideSection, guideDistance };
    stepIndex = index;
    guiding = true;
    renderDock();
    const step = route.steps[index];
    const anchor = guidanceAnchorForStep(guide, index);
    let opened;
    if (anchor) {
      guideSection = anchor.sectionIndex;
      guideDistance = anchor.distance;
      opened = Boolean(
        applyGuidance({ animate: !keepCamera, keepStep: true, keepCamera }),
      );
    } else opened = viewFloor(step.floorId, !keepCamera, { keepCamera });
    if (!opened) {
      ({ stepIndex, guiding, guideSection, guideDistance } = previous);
      if (guiding)
        applyGuidance({ animate: false, keepStep: true, keepCamera });
      toast(
        "Не удалось открыть этаж этого шага. Выберите другой шаг или измените маршрут.",
        { error: true },
      );
    } else if (automatic && liveTracker) {
      resetRouteDisplay();
      liveProgress = liveTracker.seekStep(index);
      const timestamp = state.userLocation?.timestamp;
      if (correction && Number.isFinite(timestamp))
        resumeAfterTimestamp = Math.max(resumeAfterTimestamp, timestamp);
      updateLiveGuidance();
    }
    renderSteps();
    return opened;
  }
  function renderSteps() {
    if (!route) return;
    $("#route-steps").innerHTML = route.steps
      .map(
        (s, i) =>
          `<button type="button" class="route-step ${i === stepIndex ? "active" : ""}" data-step="${i}" aria-current="${i === stepIndex ? "step" : "false"}"><span>${s.kind === "stairs" ? "↕" : i + 1}</span><span>${escape(s.text)}</span></button>`,
      )
      .join("");
    for (const b of $("#route-steps").children)
      b.onclick = () => focusStep(+b.dataset.step);
    renderProgress();
  }
  function startGuidance(index = 0) {
    if (!route) return;
    if (route.sharedApproach) return;
    automatic = !route.schematic;
    if (automatic) liveTracker ||= createRouteTracker(route);
    guiding = true;
    guideSection = guideDistance = 0;
    focusStep(index);
    if (automatic) {
      onLocate?.({ passive: true });
      updateLiveGuidance();
    }
  }
  function clear({ open = false, completed = false } = {}) {
    const completion =
      partialRouteInfo(route)?.completion ||
      (route?.schematic
        ? "Конец пути по схеме. Сверьтесь с указателями."
        : "Вы пришли. Маршрут завершён");
    pendingCurrentOrigin = null;
    from = to = null;
    refreshCurrentOriginButton();
    $("#route-from").value = $("#route-to").value = "";
    invalidate();
    if (completed) toast(completion);
    panel(open);
    if (open) {
      experience.expand(true);
      candidates("to");
    } else minimizePanel();
    updateUI();
    saveView();
  }
  function advanceStep(index, { keepCamera = false } = {}) {
    const targetFloorId = route?.steps[index]?.targetFloorId;
    const nextSection = targetFloorId
      ? guide.sections.find(
          (section, sectionIndex) =>
            sectionIndex > guideSection && section.floorId === targetFloorId,
        )
      : null;
    const target = nextSection
      ? route.segments[nextSection.sourceSegmentIndex]?.nodes?.[0]
      : null;
    if (
      focusStep((route.steps[index]?.walkGroup?.last ?? index) + 1, {
        keepCamera,
        correction: true,
      }) &&
      automatic &&
      targetFloorId
    ) {
      // Pressing the stair action is the user's explicit floor confirmation.
      onConfirmFloor?.({
        campusId: route.campusId,
        floorId: targetFloorId,
        building: target?.building,
        physicalLevel: target?.physicalLevel,
      });
      if (!keepCamera && state.locationTracking?.enabled)
        onLocate?.({ passive: true });
      updateLiveGuidance();
    }
  }
  function getStairAction() {
    const section = guide.sections[guideSection];
    const next = guide.sections[guideSection + 1];
    const transition = section?.transition;
    if (
      !route ||
      previewing ||
      transition?.kind !== "stairs" ||
      transition.fromFloorId !== state.floor?.id ||
      transition.toFloorId === transition.fromFloorId ||
      next?.floorId !== transition.toFloorId
    )
      return null;
    const step = guide.anchors.find(
      (anchor) =>
        anchor.sectionIndex === guideSection &&
        route.steps[anchor.stepIndex]?.targetFloorId === next.floorId,
    )?.stepIndex;
    const target = route.segments[next.sourceSegmentIndex]?.nodes?.[0];
    const targetFloor = state.floorData?.find(
      (floor) => floor.id === next.floorId,
    );
    const level = target?.physicalLevel ?? sharedPhysicalLevel(targetFloor);
    const sourceLevel = target?.sourceLevel ?? targetFloor?.level;
    if (
      step == null ||
      (!Number.isFinite(level) && !Number.isFinite(sourceLevel))
    )
      return null;
    const id = `route-${revision}-${step}`;
    return {
      id,
      point: transition.point,
      sourceEdgeId: transition.sourceEdgeId,
      targetFloorId: next.floorId,
      planLevel:
        !transition.destinationLabel && !Number.isFinite(level)
          ? sourceLevel
          : null,
      label:
        transition.destinationLabel ||
        (level === -1
          ? "В цоколь"
          : Number.isFinite(level)
            ? `На этаж ${level}`
            : "Продолжение лестницы"),
      nearby:
        automatic &&
        ["tracking", "floor-change"].includes(liveProgress?.status) &&
        liveProgress.sectionIndex === guideSection &&
        Date.now() - liveProgress.locationTimestamp <=
          ROUTE_TRACKING_MAX_AGE_MS &&
        section.length - liveProgress.distance <= 8,
      open: () => {
        if (getStairAction()?.id === id)
          advanceStep(step, { keepCamera: true });
      },
    };
  }
  function renderDock() {
    const dock = $("#route-guidance-dock");
    if (document.body) {
      document.body.dataset.routeNavigation = String(Boolean(route && guiding));
      document.body.dataset.routeAvailable = String(Boolean(route));
    }
    if (nextInterface) scene.setNavigationMode?.(Boolean(route && guiding));
    if (!dock) return;
    dock.hidden = !route;
    if (!route) {
      dock.innerHTML = "";
      return;
    }
    dock.classList.toggle("route-guidance-dock", true);
    const activeAction = dock.contains(document.activeElement)
      ? document.activeElement.id
      : null;
    const nextElements = nextInterface
      ? `<span class="next-route-distance" id="route-dock-distance" hidden></span>
        <div class="route-dock-progress" id="route-dock-progress" hidden>
          <progress id="route-dock-progress-bar" max="100" value="0" aria-label="Ход маршрута"></progress>
          <div class="route-dock-progress-labels" aria-hidden="true">
            <span id="route-dock-completed"></span><span id="route-dock-remaining"></span>
          </div>
        </div>`
      : "";
    const chooseSection = route.sectionChoices?.length > 1;
    const detailsLabel = guiding
      ? "Весь маршрут"
      : chooseSection
        ? "Участки"
        : "Изменить";
    dock.innerHTML = `
      ${nextInterface ? `<button type="button" id="route-dock-open" class="route-dock-open" aria-label="Открыть маршрут и поиск" aria-controls="sheet-content">${icon("down", 18)}<span>Маршрут и поиск</span></button>` : ""}
      <div class="route-dock-header"><small class="route-dock-meta" id="route-dock-meta"></small><button type="button" class="route-dock-close icon-button" id="route-dock-close" aria-label="Закрыть маршрут">${icon("close", 18)}</button></div>
      ${nextInterface ? '<span class="next-route-symbol" id="route-dock-symbol" aria-hidden="true"></span>' : ""}
      <div class="route-dock-summary">
        <strong class="route-dock-instruction" id="route-dock-instruction" aria-live="polite"></strong>
        ${nextElements}
        <small class="route-dock-note" id="route-dock-note">Расстояние и время приблизительные</small>
      </div>
      ${nextInterface ? '<button type="button" id="route-dock-context" class="route-dock-context primary-button" hidden></button>' : ""}
      <div class="route-dock-controls" role="group" aria-label="Шаги маршрута">
        <button type="button" class="route-dock-previous" id="route-dock-previous" aria-label="Предыдущий шаг" title="Предыдущий шаг">${nextInterface ? icon("arrow", 18) : ""}<span>Назад</span></button>
        <button type="button" class="route-dock-next primary-button" id="route-dock-next"></button>
      </div>
      <div class="route-dock-secondary" role="group" aria-label="Управление маршрутом">
        <button type="button" id="route-dock-recenter" class="route-dock-recenter" aria-label="Вернуться к текущему шагу" title="Вернуться к текущему шагу">${icon("route", 20)}<span>К шагу</span></button>
        <button type="button" id="route-dock-details" class="route-dock-details" aria-label="${detailsLabel}" title="${detailsLabel}">${icon(guiding || chooseSection ? "list" : "route", 16)}<span>${detailsLabel}</span></button>
      </div>`;
    if (nextInterface) {
      const open = () => {
        pausePreview(false);
        panel(true);
        experience.expand(true);
      };
      const grip = $("#route-dock-open");
      grip?.addEventListener("click", open);
      let touch;
      grip?.addEventListener("pointerdown", (event) => {
        if (
          event.isPrimary === false ||
          (event.button != null && event.button !== 0)
        )
          return;
        touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
        grip.setPointerCapture?.(event.pointerId);
      });
      grip?.addEventListener("pointerup", (event) => {
        if (!touch || touch.id !== event.pointerId) return;
        const { x, y } = touch;
        touch = null;
        if (grip.hasPointerCapture?.(event.pointerId))
          grip.releasePointerCapture(event.pointerId);
        if (
          y - event.clientY > 24 &&
          y - event.clientY > Math.abs(x - event.clientX)
        )
          open();
      });
      grip?.addEventListener("pointercancel", () => {
        touch = null;
      });
      $("#route-dock-context")?.addEventListener("click", () => {
        const action = $("#route-dock-context").dataset.action;
        if (action === "floor") {
          const picker = $("#next-floor-open");
          if (picker?.click) picker.click();
          else onRefineLocation?.();
        } else if (action === "refine") onRefineLocation?.();
        else if (action === "locate") onLocate?.();
      });
    }
    $("#route-dock-next")?.addEventListener("click", () => {
      if (!route) return;
      if (route.sharedApproach) return clear();
      if (!guiding) {
        if (viewportLayout() === "desktop" && from?.kind !== "user-location") {
          automatic = false;
          focusStep(0);
        } else startGuidance();
      } else if (stepIndex === route.steps.length - 1)
        clear({ completed: true });
      else advanceStep(stepIndex);
    });
    $("#route-dock-previous")?.addEventListener("click", () => {
      const index = (route.steps[stepIndex]?.walkGroup?.first ?? stepIndex) - 1;
      focusStep(route.steps[index]?.walkGroup?.first ?? index, {
        correction: true,
      });
    });
    $("#route-dock-recenter")?.addEventListener("click", () => {
      if (guiding && onLocate && !route.schematic) {
        pausePreview(false);
        automatic = true;
        liveTracker ||= createRouteTracker(route);
        scene.setRouteGuidance?.(null);
        onLocate();
        updateLiveGuidance();
      } else if (guiding) focusStep(stepIndex);
      else {
        minimizePanel();
        viewFloor(route.segments[0].floorId, !guide.sections.length);
        if (guide.sections.length) applyGuidance({ animate: true });
      }
    });
    $("#route-dock-details")?.addEventListener("click", () => {
      if (!guiding && !chooseSection) {
        $("#route-edit").onclick();
        return;
      }
      pausePreview();
      panel(true);
      experience.expand(true);
      if (route.steps[stepIndex]?.walkGroup)
        $("#route-steps .active")?.scrollIntoView?.({ block: "center" });
    });
    $("#route-dock-close")?.addEventListener("click", () => clear());
    updateDockReadout();
    if (activeAction) {
      const active = $("#" + activeAction);
      const action =
        active && !active.disabled && !active.hidden
          ? active
          : $("#route-dock-next");
      action?.focus({ preventScroll: true });
    }
  }
  function updateDockReadout() {
    if (!route) return;
    const partial = partialRouteInfo(route);
    const manualEntry = Boolean(
      partial &&
        (route.steps[stepIndex]?.kind === "manual-entry" ||
          liveProgress?.arrived),
    );
    const meta = $("#route-dock-meta");
    const nextDistance =
      automatic &&
      liveProgress?.status !== "wrong-way" &&
      Number.isFinite(liveProgress?.distanceToNextMeters)
        ? ` · ${routeDistanceLabel(liveProgress.distanceToNextMeters)} до шага`
        : "";
    if (meta)
      meta.textContent = guiding
        ? `${partial && !partial.nearby ? `До ${partial.viaTarget || partial.via} · ` : ""}Шаг ${stepIndex + 1} из ${route.steps.length}${nextDistance}`
        : routeEstimateLabel(route, partial);
    const instruction = $("#route-dock-instruction");
    if (instruction)
      instruction.textContent = guiding
        ? liveProgress?.arrived && automatic
          ? partial?.instruction || `Вы пришли · ${to?.label || "назначение"}`
          : route.steps[stepIndex]?.text || "Следуйте по выделенному пути"
        : routePreviewInfo(route)?.summary ||
          `${numberedRouteTitle(from) || diningToilet(from)?.title || from?.label || "Начало"} → ${numberedRouteTitle(to) || diningToilet(to)?.title || to?.label || "Назначение"}`;
    const note = $("#route-dock-note");
    const locationUnavailable =
      state.locationTracking?.enabled === false &&
      (["error", "stopped"].includes(state.locationTracking.status) ||
        state.userLocation?.source === "manual");
    if (note && !guiding && !partial && route.adjacentNote)
      note.textContent = route.adjacentNote;
    if (note && guiding) {
      const notes = {
        waiting: "Ждём GPS. Пока можно переключать шаги вручную.",
        acquiring: "Уточняем положение…",
        uncertain: "Уточняем положение. Продолжайте по линии маршрута.",
        tracking: "По GPS · шаги меняются автоматически",
        "low-accuracy":
          "Точности GPS недостаточно для смены шагов. Уточните точку или идите по кнопке «Далее».",
        stale: "Нет свежего GPS. Автоматическое продвижение приостановлено.",
        "off-route":
          "Положение не совпадает с маршрутом. Можно уточнить точку.",
        "wrong-way": "Продолжайте по линии в сторону назначения.",
        "floor-mismatch":
          "Проверьте свой этаж и уточните точку. GPS не определяет этаж.",
        "floor-change":
          "После лестницы подтвердите, что перешли на следующий этаж.",
        arrived: "Вы у назначения по данным GPS. Проверьте указатель на месте.",
      };
      note.textContent = automatic
        ? locationUnavailable
          ? "Геопозиция недоступна · следуйте по шагам"
          : routeDisplay.read(Date.now())?.held
            ? "Уточняем положение · показана последняя подтверждённая точка"
            : notes[liveProgress?.status] || notes.waiting
        : previewing
          ? "Демонстрация маршрута · это не ваше движение"
          : "Переключайте шаги, когда дойдёте до указанного места";
    }
    if (note && partial && (!guiding || manualEntry))
      note.textContent = previewing
        ? `Демонстрация до ${partial.viaTarget || partial.via} · это не ваше движение`
        : partial.nearby
          ? guiding
            ? ""
            : partial.note
          : guiding && automatic && liveProgress?.arrived
            ? partial.finalNote
              ? `По GPS вы у ориентира «${partial.via}». ${partial.finalNote}`
              : `По GPS — у входа в ${partial.via}. ${partial.note}`
            : partial.finalNote || partial.note;
    const previous = $("#route-dock-previous");
    if (previous) previous.hidden = !guiding || stepIndex === 0;
    if ((route.schematic || route.routeSection) && !guiding) {
      if (route.schematic && meta) meta.textContent = "Маршрут по схеме";
      if (note) note.textContent = routePreviewInfo(route)?.note || "";
    }
    const next = $("#route-dock-next");
    if (next) {
      const transition =
        guiding && automatic && route.steps[stepIndex]?.targetFloorId;
      next.innerHTML = route.sharedApproach
        ? "Понятно"
        : `${guiding ? (stepIndex === route.steps.length - 1 ? (partial ? "Закрыть маршрут" : "Завершить") : transition ? "Я на следующем этаже" : "Далее") : "В путь"}${icon("arrow", 17)}`;
    }
    const recenter = $("#route-dock-recenter");
    if (recenter && guiding && onLocate && !route.schematic) {
      recenter.setAttribute("aria-label", "К моему местоположению");
      recenter.setAttribute("title", "К моему местоположению");
      recenter.innerHTML = `${icon("locate", 20)}<span>Ко мне</span>`;
    }
    if (nextInterface) {
      const step = route.steps[stepIndex];
      const targetSection = step?.targetFloorId
        ? guide.sections.find(
            (section, index) =>
              index > guideSection && section.floorId === step.targetFloorId,
          )
        : null;
      const transitionLevel = targetSection
        ? route.segments[targetSection.sourceSegmentIndex]?.nodes?.[0]
            ?.physicalLevel
        : null;
      const view = nextRouteReadout({
        route,
        to,
        guiding,
        automatic,
        previewing,
        stepIndex,
        liveProgress,
        userLocation: state.userLocation,
        following: state.locationTracking?.following,
        snapToRoute: state.routeSnapEnabled,
        locationHeld: Boolean(routeDisplay.read(Date.now())?.held),
        locationUnavailable,
        transitionLevel,
        guide,
        acceptedProgress,
        manualProgress: automatic
          ? null
          : sampleRouteGuidance(guide, guideSection, guideDistance),
      });
      if (meta) meta.textContent = view.meta;
      if (instruction && view.walk) instruction.textContent = view.walk;
      if (note)
        note.textContent =
          guiding &&
          !manualEntry &&
          !automatic &&
          !previewing &&
          viewportLayout() === "desktop"
            ? "Просмотр маршрута · переключайте шаги кнопками"
            : view.note;
      if (previous) {
        previous.hidden = !guiding;
        previous.disabled = stepIndex === 0;
      }
      if (next) {
        next.hidden = !view.showNext;
        const label =
          !route.sharedApproach &&
          !guiding &&
          viewportLayout() === "desktop" &&
          from?.kind !== "user-location"
            ? "Посмотреть шаги"
            : view.nextLabel;
        next.innerHTML = `<span>${escape(label)}</span>${route.sharedApproach ? "" : icon("arrow", 17)}`;
        next.classList.toggle("primary-button", !view.contextAction);
      }
      if (recenter) recenter.hidden = !view.showRecenter;
      const progress = $("#route-dock-progress");
      if (progress) {
        // A live walk may start before permission or a usable fix. During
        // this interval the status line already explains how to continue.
        // Keep the manual step counter independent of GPS.
        progress.hidden =
          !view.progress || (automatic && !previewing && !acceptedProgress);
        progress.dataset.measured = String(
          Boolean(acceptedProgress) || previewing,
        );
        if (view.progress) {
          const bar = $("#route-dock-progress-bar");
          bar.value = view.progress.percent;
          bar.setAttribute("aria-label", view.progress.label || "Ход маршрута");
          bar.setAttribute("aria-valuetext", view.progress.valueText);
          $("#route-dock-completed").textContent = view.progress.completed;
          $("#route-dock-remaining").textContent = view.progress.remaining;
        }
      }
      const distance = $("#route-dock-distance");
      if (distance) {
        distance.hidden = !view.distance;
        distance.textContent = view.distance;
      }
      const symbol = $("#route-dock-symbol");
      if (symbol) {
        symbol.hidden = !guiding;
        symbol.dataset.direction = view.direction;
        symbol.innerHTML = icon(
          view.direction === "manual-entry"
            ? "info"
            : view.direction === "stairs"
              ? "stair"
              : view.direction === "arrive"
                ? "pin"
                : "arrow",
          28,
        );
      }
      const context = $("#route-dock-context");
      if (context) {
        const available =
          view.contextAction === "refine"
            ? onRefineLocation
            : view.contextAction === "locate"
              ? onLocate
              : view.contextAction === "floor";
        context.hidden = !view.contextAction || !available;
        context.dataset.action = view.contextAction || "";
        context.textContent = view.contextLabel || "";
      }
    }
  }
  function renderProgress() {
    $("#route-panel").dataset.guiding = String(guiding);
    renderDock();
    const host = $("#route-progress");
    if (!host || !route) return;
    const sample = sampleRouteGuidance(guide, guideSection, guideDistance);
    // A demonstration is an optional tool in route details. It never starts
    // when the user presses “В путь”, nor is its moving marker a GPS position.
    const demoOpen = $("#route-demo")?.open;
    host.hidden = !sample;
    host.innerHTML = sample
      ? `<details class="route-demo" id="route-demo" ${demoOpen ? "open" : ""}><summary>Демонстрация маршрута</summary><p class="guidance-status" id="route-guidance-status"></p><label class="guidance-position" for="route-progress-position"><span id="route-progress-label"></span><input id="route-progress-position" type="range" min="0" max="1000" step="1" value="${Math.round(sample.progress * 1000)}" aria-label="Положение указателя в демонстрации маршрута"/></label><div class="guidance-controls"><button type="button" id="route-preview-play">Показать</button></div><button type="button" id="route-next-section" ${sample.atEnd && guideSection < guide.sections.length - 1 ? "" : "hidden"}>${escape(sample.transition?.label || "Следующий этаж")} →</button><p class="guidance-disclaimer">Движение указателя — демонстрация. Она не определяет ваше местоположение.</p></details>`
      : "";
    $("#route-preview-play")?.addEventListener("click", () =>
      previewing ? pausePreview() : playPreview(),
    );
    $("#route-demo")?.addEventListener("toggle", (event) => {
      if (!event.currentTarget.open && previewing) pausePreview();
    });
    $("#route-progress-position")?.addEventListener("input", (event) => {
      pausePreview(false);
      automatic = false;
      onPauseFollowing?.();
      const section = guide.sections[guideSection];
      if (!section) return;
      guideDistance =
        (section.length *
          Math.max(0, Math.min(1000, Number(event.currentTarget.value) || 0))) /
        1000;
      guiding = true;
      applyGuidance({ animate: false });
      updateProgressReadout();
    });
    $("#route-next-section")?.addEventListener("click", () => {
      if (
        !sampleRouteGuidance(guide, guideSection, guideDistance)?.atEnd ||
        guideSection >= guide.sections.length - 1
      )
        return;
      pausePreview(false);
      automatic = false;
      onPauseFollowing?.();
      guideSection++;
      guideDistance = 0;
      guiding = true;
      applyGuidance({ animate: true });
      renderSteps();
    });
    updateProgressReadout();
  }

  function updateProgressReadout() {
    const sample = sampleRouteGuidance(guide, guideSection, guideDistance);
    if (!sample || !route) return;
    $("#route-panel").dataset.guiding = String(guiding);
    if (document.body) document.body.dataset.routeNavigation = String(guiding);
    if (nextInterface) scene.setNavigationMode?.(Boolean(route && guiding));
    const label = $("#route-progress-label");
    if (label)
      label.textContent = `Участок ${guideSection + 1} из ${guide.sections.length} · ${Math.round(sample.progress * 100)}%`;
    const slider = $("#route-progress-position");
    if (slider) slider.value = String(Math.round(sample.progress * 1000));
    const guidanceStatus = $("#route-guidance-status");
    if (guidanceStatus)
      guidanceStatus.textContent = previewing
        ? "Демонстрация · указатель движется по схеме"
        : "Демонстрация · положение указателя задаётся вручную";
    const next = $("#route-next-section");
    if (next)
      next.hidden = !sample.atEnd || guideSection >= guide.sections.length - 1;
    const play = $("#route-preview-play");
    if (play) {
      play.hidden = motionDisabled();
      play.textContent = previewing
        ? "Пауза"
        : sample.atEnd
          ? "Повторить участок"
          : "Показать";
    }
    updateDockReadout();
    for (const button of $("#route-steps").children) {
      const current = Number(button.dataset.step) === stepIndex;
      button.classList.toggle("active", current);
      button.setAttribute("aria-current", current ? "step" : "false");
    }
  }

  function pausePreview(render = true) {
    previewRevision++;
    previewing = false;
    if (previewFrame != null && typeof cancelAnimationFrame === "function")
      cancelAnimationFrame(previewFrame);
    previewFrame = null;
    previewTimestamp = null;
    if (render && route) renderProgress();
  }

  function applyGuidance({
    animate = false,
    keepStep = false,
    keepCamera = false,
    frameOnly = false,
  } = {}) {
    // Frame the entire section before departure, including long walks to
    // a stair. Switch to the local 18 m window only when guidance starts.
    const previewSection = !guiding && !automatic && !previewing;
    const sample = sampleRouteGuidance(
      guide,
      guideSection,
      guideDistance,
      previewSection
        ? { lookAhead: Infinity, lookBehind: Infinity }
        : undefined,
    );
    if (!sample) return null;
    if (previewSection) sample.previewSection = true;
    const segment = route.segments[sample.sourceSegmentIndex];
    const sportsUpper = upperSportsSegment(segment);
    if (
      (scene.routeOverview ||
        (scene.mode && scene.mode !== "floor") ||
        (state.mode && state.mode !== "floor") ||
        state.floor?.id !== sample.floorId ||
        Boolean(state.floor?.sportsUpper) !== sportsUpper ||
        (state.floor?.sportsPassage &&
          Boolean(state.floor.sportsLower) !== lowerSportsSegment(segment))) &&
      !viewFloor(sample.floorId, false, { keepCamera, sportsUpper })
    )
      return null;
    if (displayedSegment !== segment && passageVisit(route, segment)) {
      displayedSegment = segment;
      renderFloors();
    }
    if (!keepStep) stepIndex = sample.stepIndex;
    if (!frameOnly)
      onFloorContext?.(
        sample,
        route.segments[sample.sourceSegmentIndex]?.nodes || [],
      );
    // An explicit step works even with location tracking enabled. A live GPS
    // reading, timeline scrub or autoplay should never take over the camera.
    const manualStep = keepStep && guiding && !previewing;
    const focusDestination = manualStep && stepIndex === route.steps.length - 1;
    if (automatic) {
      scene.setRoutePreviewProgress?.(null);
      if (
        scene.setRouteGuidance?.(sample, {
          padding: padding(),
          animate,
          keepCamera,
          focusDestination,
          manualStep,
          showMarker: false,
        }) === false
      )
        return null;
      if (keepStep)
        scene.setRouteStepSelection?.({ ...sample, nextStepIndex: stepIndex });
      if (!frameOnly) updateProgressReadout();
      return sample;
    }
    if (
      scene.setRouteGuidance?.(sample, {
        padding: padding(),
        animate,
        keepCamera,
        focusDestination,
        manualStep,
        ...(route.hasCheckpoints && {
          showMarker: guiding && (previewing || !keepStep),
        }),
      }) === false
    )
      return null;
    scene.setRouteStepSelection?.(null);
    scene.setRoutePreviewProgress?.({
      ...sample,
      nextStepIndex: keepStep || !guiding ? stepIndex : undefined,
    });
    if (!frameOnly) updateProgressReadout();
    return sample;
  }

  function playPreview() {
    const section = guide.sections[guideSection];
    if (
      !section ||
      motionDisabled() ||
      typeof requestAnimationFrame !== "function"
    )
      return;
    pausePreview(false);
    automatic = false;
    if (state.routeSnapEnabled) scene.refreshUserLocation?.();
    onPauseFollowing?.();
    guiding = true;
    if (guideDistance >= section.length) guideDistance = 0;
    if (!applyGuidance({ animate: true })) return;
    previewing = true;
    resetRouteDisplay();
    const activePreview = previewRevision;
    const navigationRevision = state.loading;
    renderProgress();
    const frame = (timestamp) => {
      if (!previewing || !route || activePreview !== previewRevision) return;
      // Navigation outside the route controller must remain the user's choice.
      // A queued frame cannot bring an overview, selected room or other floor
      // back to the preview's floor.
      if (
        state.campus?.id !== route.campusId ||
        state.loading !== navigationRevision ||
        state.floor?.id !== section.floorId ||
        (state.mode && state.mode !== "floor") ||
        state.selected ||
        scene.routeOverview
      ) {
        pausePreview();
        scene.setRouteGuidance?.(null);
        return;
      }
      // A backgrounded tab never jumps forward on its first visible frame.
      const elapsed =
        previewTimestamp == null
          ? 0
          : Math.max(0, Math.min(0.1, (timestamp - previewTimestamp) / 1000));
      previewTimestamp = timestamp;
      guideDistance = Math.min(section.length, guideDistance + elapsed * 2.2);
      const sample = applyGuidance();
      if (!sample || sample.atEnd) {
        pausePreview(false);
        renderProgress();
        return;
      }
      previewFrame = requestAnimationFrame(frame);
    };
    previewFrame = requestAnimationFrame(frame);
  }
  async function build({ allowAutoStart = true, preferredOptionId } = {}) {
    if (!campusHasRoutes(state.campus?.id)) return;
    // “Done” on a phone and tabbing between fields leave typed text in place.
    // A complete unique label identifies the same record as a tap on its suggestion.
    for (const [key, selected] of [
      ["from", from],
      ["to", to],
    ]) {
      if (selected) continue;
      const query = normalizePlaceQuery($("#route-" + key).value);
      if (!query) continue;
      const exact = numberedDestinations(state.search).filter(
        (record) => canChooseEndpoint(record) && exactPlaceName(record, query),
      );
      if (exact.length === 1) setEndpoint(key, exact[0]);
    }
    if (!from || !to) {
      experience.expand(true);
      focusEndpoint(from ? "to" : "from");
      status("Выберите начало и конец из результатов поиска.", true);
      return;
    }
    if (
      from.kind === "user-location" &&
      from.location?.source === "gps" &&
      (from.snapToRoute || state.routeSnapEnabled)
    ) {
      const freshOrigin = currentOriginResult();
      if (!freshOrigin.ok) {
        useCurrentLocation({ open: false });
        return;
      }
      from = freshOrigin.endpoint;
    }
    closeResults();
    closeRoom();
    if (from.campusId !== to.campusId) {
      status(
        "Для разных площадок нужен внешний маршрут. Выберите точки на одной площадке.",
        true,
      );
      return;
    }
    pausePreview();
    const id = ++revision;
    const a = from,
      b = to;
    $("#route-build").disabled = true;
    $("#route-build").textContent = "Ищем путь…";
    showSections();
    status("Проверяем связи помещений и переходы между этажами…");
    try {
      if (state.campus.id !== a.campusId && !(await loadCampus(a.campusId)))
        throw Error("Не удалось открыть площадку");
      const campusRevision = state.loading;
      let startDoor, endDoor;
      const sectionId = [
        "landing",
        "hall",
        "reference",
        "between",
        "classroom",
        "workbench",
      ].includes(preferredOptionId)
        ? preferredOptionId
        : undefined;
      let result = await calculate(a, b, id, undefined, sectionId);
      // Preserve direct routes and reviewed landmark alternatives (e.g.
      // Г-125 → И-211). A shared door is a fallback for an unreachable part.
      if (
        id === revision &&
        state.loading === campusRevision &&
        state.campus.id === a.campusId &&
        !result.ok &&
        ["no-path", "endpoint-unavailable"].includes(result.code)
      ) {
        const sides = result.unavailableEndpoints || ["from", "to"];
        if (sides.includes("from")) startDoor = entryForPart(a, state.search);
        if (sides.includes("to")) endDoor = entryForPart(b, state.search);
        if (startDoor || endDoor) {
          const fallback = await calculate(startDoor || a, endDoor || b, id);
          if (fallback.ok) result = fallback;
        }
      }
      if (id !== revision) return;
      if (state.loading !== campusRevision || state.campus.id !== a.campusId) {
        status("Карта изменилась во время расчёта. Постройте маршрут ещё раз.");
        return;
      }
      if (!result.ok) {
        showUnavailablePlaces(result, a, b);
        experience.expand(true);
        return;
      }
      result = await routeOptionPicker.choose(result, preferredOptionId);
      if (!result || id !== revision) {
        if (id === revision)
          status("Выберите вариант, когда будете готовы идти.");
        return;
      }
      if (state.loading !== campusRevision || state.campus.id !== a.campusId)
        return;
      toast.dismissSuccess?.();
      result = markRoomPart(result, a, startDoor, true);
      result = markRoomPart(result, b, endDoor, false);
      route = withRouteCheckpoints(result);
      guide = createRouteGuidance(route);
      liveTracker = route.schematic ? null : createRouteTracker(route);
      liveProgress = null;
      resetAcceptedProgress();
      automatic = false;
      guideSection = guideDistance = 0;
      stepIndex = 0;
      guiding = false;
      $("#route-panel").dataset.complete = "true";
      showPin();
      $("#route-share").hidden =
        a.kind === "user-location" || b.kind === "user-location";
      showSections(result);
      const partial = routePreviewInfo(result);
      const originFloorNote =
        a.snapToRoute && a.location.floorEvidence === "manual-view-selection"
          ? '<p class="route-estimate">Начало привязано к проходу на открытом плане. GPS не определяет этаж.</p>'
          : "";
      $("#route-summary").innerHTML =
        `<div class="route-summary-head">${icon("route", 30)}<div><b>${result.schematic ? "Маршрут по схеме" : result.adjacentDoor ? routeDistanceLabel(result.distanceMeters) : result.durationMinutes != null ? `≈ ${result.durationMinutes} мин` : "Путь найден"}</b><small>${escape((!partial && numberedRouteTitle(a)) || result.start?.label || a.label)} → ${escape((!partial && numberedRouteTitle(b)) || result.end?.label || b.label)}${result.distanceMeters != null && !result.adjacentDoor ? ` · ${routeDistanceLabel(result.distanceMeters)}` : ""}</small></div></div>${partial ? `<p class="route-estimate">${result.schematic && !result.partial && !result.sharedApproach ? "" : escape(partial.summary) + " · "}${escape(partial.note)}</p>` : ""}${originFloorNote}${result.schematic ? "" : `<p class="route-estimate">${escape(result.durationModel || "Время и расстояние оценочные.")}</p>`}<div id="route-floor-chips" class="route-floor-chips" aria-label="Этажи маршрута"></div><div id="route-progress" class="route-progress"></div>`;
      if (result.routeOptionLabel) {
        const option = document.createElement(
          result.routeOptions?.length > 1 ? "button" : "p",
        );
        option.className = "route-selected-option";
        option.textContent = result.routeOptionLabel;
        if (option.tagName === "BUTTON") {
          option.type = "button";
          option.setAttribute(
            "aria-label",
            `Изменить путь: ${result.routeOptionLabel}`,
          );
          option.onclick = build;
        }
        $("#route-summary").prepend(option);
      }
      if (result.adjacentNote && !partial) {
        const estimate = $("#route-summary .route-estimate");
        if (estimate) estimate.textContent = result.adjacentNote;
      }
      for (const key of ["route-summary", "route-steps", "route-actions"])
        $("#" + key).hidden = false;
      status(
        partial?.summary ||
          "Маршрут готов. Проходы и доступность на месте могут изменяться.",
      );
      minimizePanel();
      renderSteps();
      viewFloor(route.segments[0].floorId, !guide.sections.length);
      if (
        allowAutoStart &&
        state.routeAutoStart &&
        !partial &&
        guide.sections.length
      )
        startGuidance();
      else if (guide.sections.length) applyGuidance({ animate: true });
      saveView();
    } catch (error) {
      if (id === revision) status(error.message, true);
    } finally {
      if (id === revision) {
        $("#route-build").disabled = false;
        $("#route-build").innerHTML = `${icon("route", 18)}Построить маршрут`;
      }
    }
  }
  $("#route-build").onclick = build;
  $("#route-edit").onclick = () => {
    invalidate();
    updateUI();
    panel(true);
    experience.expand(true);
    focusEndpoint("to");
    $("#route-to").select?.();
  };
  $("#route-fit").onclick = () => {
    pausePreview();
    scene.setRouteGuidance?.(null);
    minimizePanel();
    if (
      !scene.routeOverview &&
      (scene.mode !== "floor" ||
        !route?.segments.some((s) => s.floorId === state.floor?.id))
    )
      viewFloor(route.segments[0].floorId);
    else scene.focusRoute({ padding: padding() });
  };
  $("#route-clear").onclick = () => clear({ open: true });
  $("#route-share").onclick = () => shareView(location.hash, toast);
  document.addEventListener("click", (event) => {
    // Focusing the other endpoint can replace the clicked suggestion before
    // this listener runs. Its event path still includes the result list.
    const path = event.composedPath();
    // Mobile focus can move the field before the tap's click is delivered.
    // The click may land on the sheet around the still-focused route input.
    if (
      document.activeElement === $("#route-" + activeInput) &&
      path.includes($(".sidebar"))
    )
      return;
    if (
      !path.includes($(".route-inputs")) &&
      !path.includes($("#route-results")) &&
      !path.includes($("#route-open")) &&
      !path.includes($("#route-use-location")) &&
      !path.includes($("#route-edit")) &&
      !path.includes($("#route-clear")) &&
      !path.some((element) =>
        [
          "room-to",
          "route-dock-details",
          "location-pick-confirm",
          "location-pick-cancel",
          "destination-back",
        ].includes(element?.id),
      )
    )
      closeResults();
  });
  document.addEventListener("atlas:motion-change", (event) => {
    if (previewing && event.detail.reducedMotion) pausePreview();
    else if (route) updateProgressReadout();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      resetRouteDisplay();
      pausePreview();
      resumeAfterTimestamp = Date.now();
    }
    updateLiveGuidance();
  });
  window.addEventListener("atlas:app-state", (event) => {
    if (event.detail?.isActive === false) {
      resetRouteDisplay();
      pausePreview();
    }
    if (automatic && event.detail?.isActive === false) {
      resumeAfterTimestamp = Date.now();
      if (typeof clearTimeout === "function") clearTimeout(liveExpiryTimer);
      liveProgress = { ...liveTracker.snapshot(), status: "stale" };
      if (state.routeSnapEnabled) scene.refreshUserLocation?.();
      updateDockReadout();
    } else updateLiveGuidance();
  });
  window.addEventListener("pagehide", () => {
    resetRouteDisplay();
    pausePreview();
    resumeAfterTimestamp = Date.now();
    if (automatic) {
      if (typeof clearTimeout === "function") clearTimeout(liveExpiryTimer);
      liveProgress = { ...liveTracker.snapshot(), status: "stale" };
      if (state.routeSnapEnabled) scene.refreshUserLocation?.();
      updateDockReadout();
    }
  });
  window.addEventListener("resize", () => {
    if (route) updateDockReadout();
  });
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => {
      if (automatic) return;
      const section = guide.sections[guideSection];
      if (
        guiding &&
        route &&
        section &&
        scene.mode === "floor" &&
        state.campus?.id === route.campusId &&
        state.floor?.id === section.floorId &&
        !state.selected &&
        !scene.routeOverview
      )
        // The dock is itself being measured. Rewriting its live text,
        // buttons or floor labels here can resize an observed element again
        // in the same frame and drop the notification in WebKit.
        applyGuidance({ animate: false, keepStep: true, frameOnly: true });
    });
    observer.observe($(".sidebar"));
    const dock = $("#route-guidance-dock");
    if (dock) observer.observe(dock);
  }
  return {
    getViewportPadding: padding,
    previewDestination: (pick) =>
      calculate(null, null, "destination-" + ++probeId, pick),
    showSearch: () => panel(false),
    getStairAction,
    routeLocationMatch,
    routeSnapChanged() {
      resetRouteDisplay();
      updateLiveGuidance(false);
      scene.refreshUserLocation?.();
    },
    isFollowingHeading: () =>
      Boolean(
        route &&
          guiding &&
          automatic &&
          !previewing &&
          !document.hidden &&
          !state.selected &&
          state.locationTracking?.enabled &&
          state.locationTracking.following &&
          route.segments.some((segment) => segment.floorId === state.floor?.id),
      ),
    useCurrentLocation,
    chooseCurrentOrigin,
    locationChanged,
    refreshCurrentOrigin: locationChanged,
    showFloor: viewFloor,
    syncView,
    projectionChanged({ floorId, showNeighbors } = {}) {
      if (!route) return false;
      floorId ||= state.floor?.id || route.segments[0].floorId;
      const guidingHere = guide.sections[guideSection]?.floorId === floorId;
      // Inter-wing routes need the entire source floor, including immediately
      // after an exterior camera was focused on a particular building.
      if (!viewFloor(floorId, !guidingHere, { showNeighbors })) return false;
      if (guidingHere) applyGuidance({ animate: true, keepStep: true });
      return true;
    },
    pauseGuidance: () => pausePreview(),
    setEndpoint: (key, room, { open = true, focus = true } = {}) => {
      setEndpoint(key, room);
      if (open) {
        panel(true);
        experience.expand(true);
        if (focus) focusEndpoint(key === "from" ? "to" : "from");
      }
    },
    clearOrigin() {
      if (!from && !pendingCurrentOrigin) return;
      pendingCurrentOrigin = null;
      from = null;
      $("#route-from").value = "";
      showPin();
      refreshCurrentOriginButton();
      invalidate();
    },
    setOrigin: (room, { open = false } = {}) => {
      setEndpoint("from", room);
      if (open) {
        panel(true);
        experience.expand(true);
        focusEndpoint("to");
      }
    },
    getEndpoints: () => ({ from, to }),
    startGuidance,
    clear: () => clear(),
    build,
    appendURL(params) {
      for (const [key, endpoint] of [
        ["from", from],
        ["to", to],
      ]) {
        if (endpoint?.kind !== "user-location" && endpoint?.id)
          params.set(key, endpoint.id);
        else params.delete(key);
      }
      if (
        params.has("from") &&
        params.has("to") &&
        (route?.routeSection?.id ||
          (route?.routeOptions?.length > 1 && route.routeOptionId))
      )
        params.set(
          "routeOption",
          route.routeSection?.id || route.routeOptionId,
        );
      else params.delete("routeOption");
    },
    async restore(params) {
      const a = findSavedPlace(params.get("from")),
        b = findSavedPlace(params.get("to"));
      if (a || b) {
        from = a || null;
        to = b || null;
        $("#route-from").value = from?.label || "";
        $("#route-to").value = to?.label || "";
        panel(true);
        if (a && b)
          await build({
            allowAutoStart: false,
            preferredOptionId: params.get("routeOption"),
          });
        else candidates(b ? "from" : "to");
      }
    },
    changedCampus() {
      if (route && route.campusId !== state.campus.id) invalidate();
      if (
        activeInput &&
        !$("#route-panel").hidden &&
        !$("#route-results").hidden
      )
        candidates(activeInput);
    },
    getRoute: () => route,
  };
}
