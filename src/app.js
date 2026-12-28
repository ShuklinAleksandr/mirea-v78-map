import {
  LARGE_HALL,
  SPORTS_HALLS,
  SPORTS_LOBBY,
  sportsHallTitle,
  sportsDescription,
  sportsSupport,
} from "./data/sports-complex.js";
import { roomFocusBounds } from "./map/room-labels.js";
import {
  buildingLabel,
  physicalLabel,
  planLabel,
} from "./data/wayfinding-labels.js";
import {
  entryForPart,
  numberedCaption,
  otherNumberedPlaces,
} from "./data/numbered-rooms.js";
import {
  withPirogovskayaPlan,
  withPirogovskayaPlaces,
} from "./data/pirogovskaya-navigation.js";
import { withEPathFloor } from "./data/e-path.js";
import { withObservedDoors } from "./data/observed-doors.js";
import { withGalleryFloor } from "./data/v78-hall-layout.js";
import { withOUpperFloor } from "./data/o-upper.js";
import { withOLabFloor } from "./data/o-labs.js";
import { withKClassesFloor } from "./data/k-classes.js";
import { withRGalleryFloor } from "./data/r-gallery.js";
import { withT310Floor } from "./data/t310.js";
import { withTCorridorFloor } from "./data/t-corridor.js";
import { withMuseumFloor } from "./data/itht-museum.js";
import { withCosmosFloor } from "./data/cosmos.js";
import { withLaserFloor } from "./data/v316.js";
import { withDigitalFloor } from "./data/g302.js";
import { withG322Floor } from "./data/g322.js";
import { withConferenceFloor } from "./data/conference.js";
import { withDClassFloor } from "./data/d-class.js";
import { withStandardLandings } from "./data/standard-landings.js";
import { withAltairCatalog } from "./data/altair-rooms.js";
import { withAltairFloor } from "./data/altair.js";
import { withG309Room, withG309Search } from "./data/g309.js";
import { withFirstFloorPassages } from "./data/v78-first-floor.js";
import { publicStops } from "./data/hall-stops.js";
import { campusArrivals, isOutdoorApproach } from "./data/campus-arrivals.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "./data/saved-map-place.js";
import { hasRouteEndpoint } from "./data/route-endpoint-availability.js";
import { $, escape } from "./ui/dom.js";
import { icon } from "./ui/icons.js";
import { campusEntrance, campusHasRoutes } from "./data/campus-directory.js";
import { openPlanFallback } from "./ui/plan-fallback.js";
import {
  bindCampusDirectory,
  updateCampusDirectory,
} from "./ui/campus-directory.js";
import "./ui/campus-directory.css";
import { layout } from "./ui/layout.js";
import {
  initializeInterface,
  getInterfaceVariant,
  isNextInterface,
  getInterfaceStorage,
} from "./ui/variant.js";
import "./ui/interface-comparison.css";
import "./ui/next-route.css";
import { bindBuildingRooms } from "./ui/building-rooms.js";
import "./ui/building-rooms.css";
import { getJSON } from "./data/client.js";
import { replaceMapView } from "./mobile.js";
import { loadBootstrapData } from "./data/bootstrap.js";
import { mainEntranceFraming, resolveInitialView } from "./data/navigation.js";
import { mergedFloorView } from "./data/floor-view.js";
import {
  resolveCameraFloorContext,
  resolveFloorContext,
  resolveGpsFloorContext,
  resolveRouteFloorContext,
  resolveRoutePassageContext,
} from "./data/floor-context.js";
import { roomOpeningControls } from "./ui/room-openings.js";
import { roomSurvey } from "./ui/room-surveys.js";
import { techStairs } from "./ui/tech-stairs.js";
import { bindPlaceMap } from "./ui/place-map.js";
import { bindSearch } from "./ui/search.js";
import { bindExperience, readSaved, shareView } from "./ui/experience.js";
import { bindRoutes } from "./ui/routes.js";
import { bindLocation } from "./ui/location.js";
import { bindCleanMap } from "./ui/clean-map.js";
import { createMapLinks } from "./ui/map-links.js";
import { bindMapHud } from "./ui/map-hud.js";
import { bindMapViewSwitch } from "./ui/map-view-switch.js";
import "./ui/map-view-switch.css";
import { bindMapTools } from "./ui/map-tools.js";
import { bindNotice } from "./ui/notice.js";
import { bindDestinationPicker } from "./ui/destination-picker.js";
import "./ui/map-tools.css";
import { bindDesktopNavigation } from "./ui/desktop.js";
import { isCurrentUserLocation } from "./data/user-location.js";
import { resolveRoom, geometryEvidence } from "./data/utils.js";
import {
  placeCaution,
  placeDescription,
  placeLocation,
  presentPlaceIdentity,
} from "./data/place-location.js";
import placeLandmarks from "./data/place-landmarks.json" with { type: "json" };
import {
  getMapStairMarkers,
  presentStairIdentity,
  resolveStairTarget,
  getStairWalkingBarriers,
  withConfirmedStairSearch,
} from "./map/stairs.js";
import { AtlasScene } from "./map/scene.js";
import { cutawaySpans } from "./map/silhouette-fit.js";
import {
  getHallAdjacencyView,
  getObservedFloorView,
} from "./map/hall-adjacency.js";
import {
  entranceHint,
  facilityDestinations,
  isClinicAnnex,
} from "./data/entrance-hints.js";
import { pickLocationSurface } from "./map/location-view.js";
import { getBuildingFloorView } from "./map/building-view.js";
import { withStromynkaFloor } from "./data/stromynka-towers.js";
import { withSportsPassageFloors } from "./data/sports-passage.js";
import {
  isUpperSportsPlace,
  isLowerSportsPlace,
  withLowerSportsView,
  withUpperSportsView,
  sportsSegmentTitle,
  upperSportsSegment,
} from "./data/sports-stair.js";
import {
  viewportLayout,
  shouldFocusRouteInput,
  landscapeMapPadding,
  portraitMapPadding,
  desktopMapPadding,
} from "./ui/map-viewport.js";

const state = {
  campus: null,
  floor: null,
  previousFloorId: null,
  interiorReturnView: null,
  floorProjection: "3d",
  exteriorLocked: false,
  building: null,
  mode: "overview",
  floorData: [],
  selected: null,
  labels: true,
  photos: [],
  manifest: null,
  search: [],
  loading: 0,
  userLocation: null,
  floorContext: null,
  locationTracking: null,
  neighborsPreference: null,
};
let lastCameraFloorProbe = null;
let floorContextOwner = "camera";
$("#app").innerHTML = layout;
initializeInterface();
const toast = bindNotice();
const campusDirectory = bindCampusDirectory(state, currentMapView);
const buildingRooms = bindBuildingRooms({
  state,
  navigateRoom,
  getBuilding: () => floorContextBuilding(),
});

const searchUI = bindSearch({
  state,
  navigateRoom,
  floorName,
  onShowMap: (places, category) => scene.placeMap.show(places, category),
  onShowArea: ({ level, bounds, label, direction, outdoor }) => {
    if (outdoor) {
      overview({ perspective: true, keepCamera: true });
      scene.fit(bounds, true, roomPadding(), {
        direction,
        verticalBounds: [-0.16, 3.6],
        targetY: 1.65,
      });
      toast(label);
      return;
    }
    userPosition?.cancelPicking();
    userPosition?.pauseFollowing();
    routes?.pauseGuidance?.();
    state.building = null;
    revealMap();
    if (
      chooseFloor(`${state.campus.id}-floor${level}`, {
        fit: false,
        showNeighbors: true,
      })
    ) {
      scene.fit(bounds, true, roomPadding(), {
        direction:
          direction ??
          (state.campus.id === "mp-1" ? [0, 1.9, -1] : [0, 1.9, 1]),
      });
      toast(label + " · Примерная зона");
    }
  },
  onOpen: () => {
    scene?.placeMap?.clear();
    dismissRoom();
    experience?.expand(true);
  },
  onFinishEditing: () => experience?.finishInputEditing(),
  onLabelCategoryChange: (category) => scene?.setPlaceLabelCategory(category),
  onLocate: () =>
    state.userLocation?.point
      ? userPosition?.beginPicking()
      : userPosition?.locate(),
  getPosition: () => userPosition?.nearbyOrigin(),
});
let scene,
  experience,
  routes,
  userPosition,
  mapHud,
  mapView,
  cleanMap,
  destinationPicker;
try {
  scene = new AtlasScene($("#viewport"), {
    interfaceVariant: getInterfaceVariant(),
    getViewportPadding: () =>
      destinationPicker?.active
        ? {}
        : isNextInterface() && routes?.getRoute()
          ? routes.getViewportPadding()
          : roomPadding(),
    shouldFollowHeading: () => routes?.isFollowingHeading(),
    shouldFollowRouteCamera: () => routes?.isFollowingHeading(),
    shouldFollowUserLocation: () =>
      state.locationTracking?.enabled && state.locationTracking.following,
    shouldFollowRouteLine: () => state.routeSnapEnabled,
    isExteriorLocked: () => state.exteriorLocked,
    getRouteLocationMatch: (location) => routes?.routeLocationMatch(location),
    getWideFloorPadding: () => roomPadding(true),
    getResizePadding: () =>
      routes?.getRoute() ? routes.getViewportPadding() : roomPadding(),
    onMapInteraction: () => {
      if (floorContextOwner !== "camera") lastCameraFloorProbe = null;
      floorContextOwner = "camera";
      userPosition?.pauseFollowing();
      routes?.pauseGuidance?.();
    },
    onCameraChange: () => {
      refreshCampusCutaway();
      refreshCameraFloorContext();
      destinationPicker?.cameraChanged();
    },
    onMapTap: () => mapHud?.onMapTap(),
    // The user has already framed this part of the map. Only search and
    // explicit navigation should move the camera to a room.
    onRoom: (room) => {
      if (room.sourcePlanId) {
        state.building = room.sourceWing;
        if (
          !chooseFloor(room.sourcePlanId, {
            keepCamera: Boolean(room.id),
            sportsUpper: isUpperSportsPlace(room),
            sportsFocus: isLowerSportsPlace(room),
          })
        )
          return;
        if (!room.id || !room.label) return;
      }
      selectRoom(room, false);
    },
    getStairTargets: stairTargetsFor,
    onStairTarget: (target) => openStairTarget(target, { keepCamera: true }),
    getRouteStairAction: () => routes?.getStairAction(),
    onPositionPickPreview: (pick) => userPosition?.previewPicking(pick),
    onPickTap: (event) => userPosition?.tapPicking(event),
    onBuilding: (b) => chooseBuilding(b),
    onRouteFloor: (id) =>
      routes?.getRoute()
        ? routes.showFloor(id, false, { keepCamera: true })
        : chooseFloor(id, { keepCamera: true }),
    onEmpty: () => dismissRoom(),
    onUncertainty: () => toast("Положение этого участка требует уточнения"),
    onHover: (r) => {
      const tip = $("#hover-tip");
      tip.hidden = !r?.label;
      tip.textContent = r?.label || "";
    },
  });
} catch (e) {
  console.warn("WebGL unavailable", e);
}
if (scene) {
  scene.placeMap = bindPlaceMap({
    state,
    scene,
    getPadding: roomPadding,
    navigateRoom,
    openFloor(id) {
      userPosition?.cancelPicking();
      userPosition?.pauseFollowing();
      routes?.pauseGuidance?.();
      state.building = null;
      revealMap();
      return chooseFloor(id, { fit: false, showNeighbors: true });
    },
  });
  cleanMap = bindCleanMap(scene, () => {
    scene.placeMap.clear();
    userPosition?.cancelPicking();
  });
  mapView = bindMapViewSwitch(selectMapView);
  experience = bindExperience({
    findSavedPlace,
    state,
    scene,
    navigateRoom,
    toast,
    onRouteSnapChange: () => routes?.routeSnapChanged(),
    onOpenSearch: () => routes?.showSearch(),
  });
  routes = bindRoutes({
    state,
    findSavedPlace: (id) =>
      resolveSavedRoutePlace(id, state.search, state.floorData, state.floor),
    scene,
    loadCampus,
    chooseFloor,
    closeRoom,
    toast,
    experience,
    saveView,
    updateUI,
    getSearchLabelCategory: searchUI.getLabelCategory,
    getUserOrigin: () => userPosition?.routeOrigin(),
    onLocate: (options) => userPosition?.locate(options),
    onPauseFollowing: () => userPosition?.pauseFollowing(),
    getLiveFloorContext: (location) =>
      state.mode === "floor" && state.campus?.id === location?.campusId
        ? resolveGpsFloorContext(state.floor, location)
        : null,
    onFloorContext: (sample, nodes) => {
      if (sample.floorId !== state.floor?.id) return;
      floorContextOwner = "route";
      const context =
        resolveRouteFloorContext(state.floor, sample.position, nodes) ||
        resolveRoutePassageContext(state.floor, sample.position, nodes) ||
        resolveFloorContext(state.floor, sample.position);
      applyFloorContext(context, "route");
    },
    onConfirmFloor: (selection) => userPosition?.confirmRouteFloor(selection),
    onShowPlace: navigateRoom,
    onPickOrigin: (options) =>
      userPosition?.beginPicking({ ...options, purpose: "route-origin" }),
    onPickDestination: (options) =>
      userPosition?.beginPicking({ ...options, purpose: "route-destination" }),
    onPinChange: (pin) => destinationPicker?.showPin(pin),
    onRefineLocation: () =>
      userPosition?.beginPicking({
        onPicked: () => routes.chooseCurrentOrigin(),
      }),
  });
  bindDesktopNavigation({ experience, dismissRoom });
  destinationPicker = bindDestinationPicker({
    scene,
    state,
    validate: routes.previewDestination,
    setContext: (floorId, building) => {
      if (
        floorId !== state.floor?.id ||
        !Number.isFinite(state.floor?.buildingLevels?.[building])
      )
        return;
      state.wideFloor = false;
      applyFloorContext(
        { building, physicalLevel: state.floor.buildingLevels[building] },
        "camera",
      );
    },
  });
  userPosition = bindLocation({
    destinationPicker,
    surveyStorage: getInterfaceStorage(),
    state,
    scene,
    experience,
    routes,
    closeRoom,
    chooseFloor,
    openForPicking: () => {
      if (state.floor)
        return chooseFloor(state.floor.id, {
          fit: false,
          sportsUpper: state.floor.sportsUpper,
          sportsFocus: state.sportsFocus,
        });
      if (state.campus?.id === "v-78" && !state.building) {
        const entrance = state.floorData.find((f) => f.buildingLevels?.А === 2);
        if (entrance) {
          state.building = "А";
          return chooseFloor(entrance.id);
        }
      }
      return openInterior({ returning: true });
    },
    toast,
    allowTrackingPoint: (
      point,
      selection,
      { acrossBuildings = false } = {},
    ) => {
      const source = state.floorData.find((f) => f.id === selection?.floorId);
      if (!source) return false;
      const hall = getObservedFloorView(source);
      const building = acrossBuildings ? null : selection.building;
      const floor = building
        ? getBuildingFloorView(hall, selection.building)
        : hall;
      const surface = pickLocationSurface(floor, point, {
        building,
        cutouts: getStairWalkingBarriers(floor),
      });
      return Boolean(
        surface &&
          (acrossBuildings
            ? !surface.building ||
              Number.isFinite(source.buildingLevels?.[surface.building])
            : (!Number.isFinite(selection.physicalLevel) ||
                !surface.building ||
                source.buildingLevels?.[surface.building] ===
                  selection.physicalLevel) &&
              (!surface.building ||
                !selection.building ||
                surface.building === selection.building)),
      );
    },
    onChange: () => {
      searchUI.refreshPosition?.();
      routes?.locationChanged?.();
      refreshLocationFloorContext();
      if (state.campus) updateUI();
    },
  });
  mapHud = bindMapHud(() => scene.invalidate());
  bindMapTools(() => {
    scene.invalidate();
    if (scene.placeMap?.active && !scene.manualCamera) scene.placeMap.fit();
    else scene.refreshAutomaticFrame?.();
  });
  window.addEventListener("resize", () => scene.syncViewport());
}
function showError(message, e) {
  console.error(e);
  $("#loading").hidden = true;
  $("#error").hidden = false;
  $("#error").innerHTML =
    `${icon("info", 30)}<h2>Карта пока недоступна</h2><p>${escape(message)}</p><button onclick="location.reload()">Попробовать снова</button>`;
}
function busy(value, message = "Читаем планы кампуса") {
  $("#loading").hidden = !value;
  $("#load-message").textContent = message;
}
function floorPhysical(f, building = state.building) {
  return f.buildingLevels?.[building] ?? f.level;
}
function floorContextBuilding() {
  if (
    floorContextOwner === "camera" &&
    state.wideFloor &&
    state.mode === "floor"
  )
    return null;
  const contextual =
    state.floorContext && state.floorContext.floorId === state.floor?.id
      ? state.floorContext.building
      : null;
  return (
    contextual ||
    placeLocation(state.selected, state.floor).building ||
    state.building ||
    null
  );
}
function applyFloorContext(context, source) {
  if (
    (!context?.building && !context?.passage) ||
    !state.floor ||
    state.mode !== "floor"
  )
    return;
  if (
    state.floorContext?.floorId === state.floor.id &&
    state.floorContext.building === context.building &&
    state.floorContext.passage === context.passage
  )
    return;
  state.floorContext = { ...context, floorId: state.floor.id, source };
  // Only the readout changes, never the current plan, geometry or route.
  renderFloors();
  renderFocusedFloorStatus();
}
function refreshLocationFloorContext() {
  const location = state.userLocation;
  if (
    !location?.point ||
    !state.floor ||
    state.mode !== "floor" ||
    location.campusId !== state.campus?.id ||
    (location.floorId && location.floorId !== state.floor.id)
  )
    return;
  if (
    location.source === "gps" &&
    (!state.locationTracking?.following ||
      scene.locationPicking ||
      state.selected)
  )
    return;
  const context =
    location.source === "gps"
      ? resolveGpsFloorContext(state.floor, location)
      : resolveFloorContext(state.floor, location.point);
  if (!context) return;
  floorContextOwner = "location";
  applyFloorContext(context, "location");
}
const cutawayHint = "Отдалите карту, чтобы увидеть здание";
let cutawayHintShown = false;
function restoreExterior(keepCamera) {
  overview({ perspective: true, keepCamera });
}

function refreshCampusCutaway() {
  // Compare settled views. The final frames of an eased zoom are separated
  // by a fraction of a pixel, even after a large change in scale.
  if (
    !scene ||
    state.exteriorLocked ||
    !campusArrivals[state.campus?.id] ||
    scene.transition
  )
    return;
  const spanPerUnit = scene.cameraHalfFovTangent() * 2;
  const span = scene.cameraViewDistance() * spanPerUnit;
  const previous = state.zoomSpan;
  state.zoomSpan = span;
  if (
    !scene.manualCamera ||
    scene.plan ||
    scene.streetApproach ||
    scene.locationPicking ||
    scene.placeMap?.active ||
    state.selected ||
    routes?.getRoute() ||
    state.locationTracking?.following ||
    !Number.isFinite(previous)
  )
    return;
  const threshold = cutawaySpans(
    scene.host.clientWidth < scene.host.clientHeight,
    scene.fittedZoomDistance * spanPerUnit,
    scene.controls.maxDistance * spanPerUnit,
  );
  if (
    state.mode === "overview" &&
    span < threshold.open &&
    previous - span > 0.05
  ) {
    // At street height, the visitor wants to inspect the facade. Tilting or
    // panning at a constant distance should also leave the roof in place.
    if (
      scene.controls.getPolarAngle() > 1.12 ||
      isOutdoorApproach(state.campus.id, scene.controls.target)
    )
      return;
    const zoomOrigin = scene.buttonZoomOrigin;
    if (openInterior({ returning: true })) {
      state.cutawayFloor = state.floor;
      // Moving the pivot down to the floor is part of this same zoom. A
      // subsequent drag, pinch or explicit fit still cancels the button series.
      scene.buttonZoomOrigin = zoomOrigin;
      if (!cutawayHintShown) {
        toast(cutawayHint);
        cutawayHintShown = true;
      }
    }
  } else if (
    state.mode === "floor" &&
    state.cutawayFloor === state.floor &&
    span > threshold.close &&
    span - previous > 0.05
  ) {
    restoreExterior(true);
  }
}

function refreshCameraFloorContext() {
  if (
    !scene ||
    floorContextOwner !== "camera" ||
    !state.floor ||
    state.mode !== "floor" ||
    scene.transition ||
    scene.locationPicking ||
    (state.locationTracking?.following && state.locationTracking?.enabled) ||
    routes?.isFollowingHeading?.()
  )
    return;
  // Probe the optical centre. Opening a sheet, hiding controls or moving
  // the zoom buttons to the other hand must not move this point.
  const point = scene.floorFocusPoint({}, { maxSpan: 120 });
  if (!point) {
    lastCameraFloorProbe = null;
    if (!state.wideFloor) {
      state.wideFloor = true;
      renderFloors();
      renderFocusedFloorStatus();
    }
    return;
  }
  const wasWide = state.wideFloor;
  const floor = scene.sportsCompanion?.campusSide
    ? scene.sportsCompanion.floor
    : scene.locationFloor || state.floor;
  const last = lastCameraFloorProbe;
  // Rendering can continue for route or HUD updates while the map is still.
  if (
    last?.floor === floor &&
    last.context === state.floorContext &&
    point[0] === last.point[0] &&
    point[1] === last.point[1]
  )
    return;
  const context =
    resolveCameraFloorContext(floor, point) ||
    (scene.peerFloor && resolveCameraFloorContext(scene.peerFloor, point));
  const previous = state.floorContext;
  state.wideFloor = !context;
  applyFloorContext(context, "camera");
  if (previous === state.floorContext && wasWide !== state.wideFloor) {
    renderFloors();
    renderFocusedFloorStatus();
  }
  lastCameraFloorProbe = { floor, point, context: state.floorContext };
}
function floorName(f, building = state.building) {
  return building
    ? physicalLabel(floorPhysical(f, building))
    : planLabel(f, true);
}
function availableFloors() {
  if (!state.building) return state.campus.floors;
  return state.campus.floors.filter((f) =>
    state.floorData
      .find((d) => d.id === f.id)
      ?.polygons.some((p) => p.building === state.building),
  );
}
// When the camera is inside the sports wing, its original plan still
// owns the route. The campus and its floor controls follow the adjoining Д.
function visibleCampusFloor(fallback = state.floor) {
  if (
    scene?.peerFloor &&
    floorContextOwner === "camera" &&
    !state.wideFloor &&
    Number.isFinite(
      scene.peerFloor.buildingLevels[state.floorContext?.building],
    )
  )
    return scene.peerFloor;
  return scene?.sportsCompanion?.campusSide
    ? scene.sportsCompanion.floor
    : fallback;
}
function activePassage() {
  return floorContextOwner === "route" &&
    state.floorContext?.floorId === state.floor?.id &&
    state.floorContext?.passage &&
    routes?.getRoute()
    ? state.floorContext
    : null;
}
function renderFloors() {
  const activeRoute = routes?.getRoute();
  const passage = activePassage();
  const segment = activeRoute?.segments.find(
    (s) =>
      s.floorId === state.floor?.id &&
      upperSportsSegment(s) === Boolean(state.floor?.sportsUpper),
  );
  const candidate = passage
    ? null
    : floorContextBuilding() ||
      segment?.nodes[0]?.building ||
      (state.selected?.geometrySource === "sports-gallery" &&
      state.floor?.id === "v-78-floor1"
        ? "Д"
        : null);
  const visibleFloor = visibleCampusFloor();
  // Never combine a building left over from another plan with this plan's
  // source number. In particular Д2 and А2 are on different source plans.
  const railBuilding =
    (floorContextOwner !== "camera" || !state.wideFloor) &&
    Number.isFinite(visibleFloor?.buildingLevels?.[candidate])
      ? candidate
      : null;
  // Source plans 0 and 1 are not signed floor numbers in the sports wing.
  const sportsFocus =
    !railBuilding &&
    state.floor?.sportsPassage &&
    (state.floor.sportsUpper ||
      state.sportsFocus ||
      sportsSegmentTitle(segment) ||
      state.selected?.id === SPORTS_LOBBY ||
      SPORTS_HALLS[state.selected?.id] ||
      sportsSupport(state.selected) ||
      state.selected?.geometrySource === "sports-hall-flight" ||
      state.selected?.geometrySource === "sports-stair-a" ||
      (state.selected?.geometrySource === "sports-gallery" &&
        state.floor.id === "v-78-floor0"));
  const sportsName = sportsFocus
    ? state.floor.sportsUpper
      ? "Большой зал"
      : "Вход и раздевалки"
    : null;
  const railFloors = state.campus.floors.filter(
    (f) => !railBuilding || Object.hasOwn(f.buildingLevels || {}, railBuilding),
  );
  $("#floor-rail").hidden = state.mode !== "floor";
  $("#floor-rail").innerHTML =
    `<span>${railBuilding ? "ЭТАЖ" : "УРОВЕНЬ"}</span>` +
    railFloors
      .slice()
      .reverse()
      .map(
        (f) =>
          `<button data-rail-floor="${escape(f.id)}" aria-label="${railBuilding ? "Этаж" : "Уровень плана"} ${floorPhysical(f, railBuilding)}${railBuilding ? ` ${escape(buildingLabel(railBuilding, "of"))}` : ""}" aria-pressed="${visibleFloor?.id === f.id}" class="${visibleFloor?.id === f.id ? "active" : ""}">${floorPhysical(f, railBuilding)}</button>`,
      )
      .join("");
  for (const button of $("#floor-rail").querySelectorAll("button"))
    button.onclick = () => {
      const id = button.dataset.railFloor;
      if (activeRoute?.segments.some((s) => s.floorId === id)) {
        if (routes.showFloor(id, false, { keepCamera: true }) === false) return;
        floorContextOwner = "selection";
        applyFloorContext(
          {
            building: railBuilding,
            physicalLevel: floorPhysical(visibleCampusFloor(), railBuilding),
          },
          "selection",
        );
      } else {
        state.building = railBuilding || null;
        chooseFloor(id, { keepCamera: true });
      }
    };
  {
    const picker = $("#next-floor-open");
    picker.hidden = state.mode !== "floor";
    const number = floorPhysical(visibleFloor || {}, railBuilding);
    const description =
      passage?.description ||
      (sportsName
        ? "Спорткомплекс · " + sportsName
        : railBuilding
          ? `${buildingLabel(railBuilding)} · ${physicalLabel(number)}`
          : planLabel(visibleFloor));
    const wing =
      railBuilding && railBuilding !== "Основной" ? railBuilding : "";
    const value = sportsName
      ? state.floor.sportsUpper
        ? "Зал"
        : "Холл"
      : number === -1
        ? "Ц"
        : (number ?? "—");
    const compact =
      passage?.passage || (wing ? `${wing} · ${value}` : String(value));
    picker.innerHTML = `${wing ? "" : icon("layers", 18)}<span class="floor-picker-number${sportsName || passage ? " sports-floor-name" : wing ? " wing-floor" : ""}" aria-hidden="true">${escape(compact)}</span><span class="floor-picker-description">${escape(description)}</span><span class="floor-picker-chevron">${icon("down", 16)}</span>`;
    // Voice control needs the visible label in either layout, including
    // short forms such as “Л · 0” and the sports hall on narrow screens.
    const name = description.includes(compact)
      ? description
      : `${compact}. ${description}`;
    picker.setAttribute("aria-label", `Выбрать этаж. ${name}`);
    picker.title = description;
    if (!$("#next-floor-dialog").open)
      renderFloorOptions(railBuilding, Boolean(sportsName));
  }
}

// A plan may contain several different physical floors. The picker can follow
// the camera, but its explicit choice must survive a GPS or route update.
function renderFloorOptions(railBuilding, sportsFocus = false) {
  const selector = $("#next-floor-wing");
  const buildings = [
    ...new Set(
      state.campus.floors.flatMap((f) => Object.keys(f.buildingLevels || {})),
    ),
  ].sort((a, b) => a.localeCompare(b, "ru"));
  selector.innerHTML =
    '<option value="">Все корпуса</option>' +
    buildings
      .map(
        (name) =>
          `<option value="${escape(name)}">${escape(buildingLabel(name))}</option>`,
      )
      .join("");
  const sports =
    state.campus.id === "v-78" &&
    state.floorData?.some((f) => f.sportsJunction && f.sportsPassage);
  if (sports)
    selector.innerHTML += '<option value="sports">Спорткомплекс</option>';
  selector.value = sports && sportsFocus ? "sports" : railBuilding || "";
  const list = $("#next-floor-list");
  function show(wing) {
    if (sports && wing === "sports") {
      $("#next-floor-title").textContent = "Спорткомплекс";
      $("#next-floor-rooms").hidden = true;
      $("#floor-entry-tip").hidden = true;
      list.className = "next-floor-list all-wings";
      const levels = [
        ["v-78-floor1", "Большой зал", "Баскетбол, волейбол и мини-футбол"],
        ["v-78-floor0", "Вход и раздевалки", "Переход из Д, нижние залы"],
      ];
      list.innerHTML = levels
        .map(([id, title, detail]) => {
          const current = sportsFocus && state.floor?.id === id;
          return `<button type="button" data-next-floor="${id}" aria-pressed="${current}"><span class="floor-option-description">${title}<small>${detail}</small></span>${current ? ' <small class="floor-current">На экране</small>' : ""}</button>`;
        })
        .join("");
      for (const button of list.querySelectorAll("button"))
        button.onclick = () => {
          $("#next-floor-dialog").close();
          const id = button.dataset.nextFloor;
          state.building = null;
          if (
            !chooseFloor(id, {
              sportsUpper: id === "v-78-floor1",
              sportsFocus: true,
              keepCamera: true,
            })
          )
            return;
          if (!sportsFocus) {
            const hall = state.floorData
              .find((f) => f.id === "v-78-floor1")
              ?.polygons.find((p) => p.id === "v-78--floor-1--6kk");
            if (hall)
              scene.fit(roomFocusBounds(hall.points), true, roomPadding());
          }
        };
      return;
    }
    $("#next-floor-title").textContent = wing
      ? `${buildingLabel(wing)} · этажи`
      : "Уровни карты";
    $("#next-floor-rooms").hidden = !wing || !!scene?.locationPicking;
    $("#floor-entry-tip").hidden = !(
      state.campus.id === "v-78" && wing === "А"
    );
    list.className = wing ? "next-floor-list" : "next-floor-list all-wings";
    list.innerHTML = state.campus.floors
      .filter((f) => !wing || Object.hasOwn(f.buildingLevels || {}, wing))
      .reverse()
      .map((f) => {
        const level = floorPhysical(f, wing);
        const current = visibleCampusFloor()?.id === f.id;
        const floorLabel = level === -1 ? "Цоколь" : `${level} этаж`;
        const heading = wing ? floorLabel : planLabel(f);
        const byLevel = new Map();
        for (const [building, number] of Object.entries(
          f.buildingLevels || {},
        )) {
          if (!byLevel.has(number)) byLevel.set(number, []);
          byLevel.get(number).push(building);
        }
        const wings =
          f.id === "v-78-floor4"
            ? "А, Б, В, Г, Д · 4 этаж"
            : [...byLevel]
                .map(
                  ([number, names]) =>
                    `${names.join(", ")} · ${number === -1 ? "цоколь" : number + " этаж"}`,
                )
                .join(" / ");
        const hint = wing
          ? state.campus.id === "v-78" && wing === "А" && level === 2
            ? "Главный вход"
            : ""
          : heading === floorLabel
            ? [...byLevel.values()]
                .flat()
                .map((x) => (x === "Основной" ? "Главный корпус" : x))
                .join(", ")
            : wings;
        // Compact plans hide the description, leaving only an aria-hidden
        // number. Preserve every visible word across both layouts.
        const spoken = [heading, hint, current && "На экране"]
          .filter(Boolean)
          .join(" ");
        const aria = wing
          ? ` aria-label="${escape(spoken)} · ${escape(buildingLabel(wing, "inline"))}"`
          : "";
        return `<button type="button" data-next-floor="${escape(f.id)}"${aria} aria-pressed="${current}"><span aria-hidden="true" class="floor-option-number">${level === -1 ? "Ц" : level}</span> <span class="floor-option-description">${heading}${hint ? ` <small>${escape(hint)}</small>` : ""}</span>${current ? ' <small class="floor-current">На экране</small>' : ""}</button>`;
      })
      .join("");
    for (const button of list.querySelectorAll("button"))
      button.onclick = () => {
        $("#next-floor-dialog").close();
        const id = button.dataset.nextFloor;
        if ((wing || null) === (railBuilding || null)) {
          const original = [
            ...$("#floor-rail").querySelectorAll("button"),
          ].find((item) => item.dataset.railFloor === id);
          original?.click();
          return;
        }
        state.building = wing || null;
        chooseFloor(id, {
          showNeighbors: !wing || (state.neighborsPreference ?? true),
        });
      };
  }
  selector.onchange = () => show(selector.value);
  show(sports && sportsFocus ? "sports" : railBuilding);
}
function updateUI() {
  if (
    document.body?.dataset?.locationPicking === "true" &&
    !scene.locationPicking
  )
    userPosition?.cancelPicking();
  const building = state.building
    ? buildingLabel(state.building)
    : "Все корпуса";
  const displayFloor = visibleCampusFloor();
  $(".map-shell").dataset.mode = state.mode;
  $("#breadcrumb").innerHTML =
    `${escape(state.campus.title)} <span>/</span> ${escape(building)}${state.mode === "floor" ? ` <span>/</span> ${floorName(displayFloor)}` : ""}`;
  $("#campus-overview").hidden = !state.building && state.mode !== "floor";
  $("#facades").closest("label").hidden = state.mode !== "overview";
  $("#neighbors").closest("label").hidden =
    state.mode !== "floor" || !state.building;
  $("#exterior-actions").hidden = state.mode !== "overview";
  $("#building-rooms-open").hidden = !state.building;
  $("#view-eyebrow").textContent =
    state.mode === "overview" ? "ПРОСТРАНСТВО УНИВЕРСИТЕТА" : "ВНУТРИ КАМПУСА";
  $("#view-title").innerHTML =
    state.mode === "overview"
      ? `${escape(state.campus.title)}<span class="title-level">${state.building ? escape(building) : "Внешний вид кампуса"}</span>`
      : `${escape(building)}<span class="title-level">${floorName(displayFloor)}</span>`;
  $("#open-interior").hidden = !state.building;
  $("#view-description").textContent =
    state.mode === "overview"
      ? "Выберите корпус, чтобы заглянуть внутрь"
      : "Наведите на помещение или найдите его по номеру";
  $("#caption-title").textContent =
    state.mode === "overview"
      ? "Контуры и связи корпусов"
      : `${building} · ${floorName(displayFloor)}`;
  const count =
    state.mode === "floor"
      ? (state.floor.polygons || []).filter(
          (p) => p.label && (!state.building || p.building === state.building),
        ).length
      : state.floorData.reduce(
          (s, f) => s + (f.polygons || []).filter((p) => p.label).length,
          0,
        );
  $("#caption-subtitle").textContent =
    state.mode === "overview"
      ? `${state.campus.floors.length} уровней · ${count} подписанных объектов`
      : `${count} подписанных объектов · верхние этажи скрыты`;
  $("#metric-badge").textContent =
    state.campus.id === "mp-1" ? "Схема ≈" : "Высоты ≈";
  $("#scale-note").textContent =
    state.campus.id === "mp-1"
      ? "Схематичные проходы · расстояния не измерены"
      : "Масштаб источника: метры · высоты приблизительны";

  const approach = $("#entrance-view");
  const arrival = campusArrivals[state.campus.id];
  approach.hidden =
    !arrival ||
    scene.plan ||
    !!scene.locationPicking ||
    !!scene.placeMap?.active ||
    state.mode !== "overview" ||
    !!routes?.getRoute();
  approach.toggleAttribute(
    "data-enter",
    !!scene.streetApproach && !approach.hidden,
  );
  if (!approach.hidden) {
    const title = scene.streetApproach
      ? (arrival.insideLabel ?? "Войти в холл")
      : (arrival.streetLabel ?? "Главный вход");
    approach.innerHTML =
      icon(scene.streetApproach ? "entrance" : "pin", 18) +
      `<span>${title}</span>`;
    approach.setAttribute("aria-label", title);
  }
  const mapMode = currentMapView();
  const buildingActive = mapMode === "building";
  if (!buildingActive) state.floorProjection = mapMode;
  mapView.update(state.floorProjection, buildingActive, state.exteriorLocked);

  const touch = matchMedia("(pointer: coarse)").matches;
  $("#interaction-hint").textContent = touch
    ? "Один палец — перемещение · щипок — масштаб · разворот двух пальцев — поворот"
    : scene.plan
      ? "Перетаскивание — перемещение · колесо — масштаб"
      : "Перетаскивание — перемещение · ПКМ или Shift — поворот 3D · колесо — масштаб";
  renderFloors();
  renderFocusedFloorStatus();
  routes?.syncView();
}
function renderFocusedFloorStatus() {
  const selectedLocation = placeLocation(state.selected, state.floor);
  const focusBuilding = floorContextBuilding();
  const building = state.building
    ? buildingLabel(state.building)
    : "Все корпуса";
  const focusLocation = focusBuilding
    ? placeLocation({ building: focusBuilding }, visibleCampusFloor())
    : selectedLocation;
  const level =
    activePassage()?.description ||
    (state.mode === "floor"
      ? focusBuilding
        ? focusLocation.physicalLevel == null
          ? focusLocation.summary
          : `${focusLocation.physicalLevel === -1 ? "Цоколь" : `${focusLocation.physicalLevel} этаж`} · ${buildingLabel(focusBuilding, "inline")}`
        : state.selected &&
            floorContextOwner !== "camera" &&
            focusLocation.physicalLevel != null
          ? focusLocation.summary
          : planLabel(visibleCampusFloor())
      : state.building
        ? building
        : "Обзор кампуса");
  $("#focus-floor-status").innerHTML =
    `${icon("layers", 16)}<span>${escape(level)}</span>`;
  if (
    state.mode === "floor" &&
    (focusBuilding || floorContextOwner === "camera")
  ) {
    const focusedBuilding = focusBuilding
      ? buildingLabel(focusBuilding)
      : "Все корпуса";
    const focusedFloor = floorName(visibleCampusFloor(), focusBuilding);
    $("#breadcrumb").innerHTML =
      `${escape(state.campus.title)} <span>/</span> ${escape(focusedBuilding)} <span>/</span> ${focusedFloor}`;
    $("#view-title").innerHTML =
      `${escape(focusedBuilding)}<span class="title-level">${focusedFloor}</span>`;
    $("#caption-title").textContent = `${focusedBuilding} · ${focusedFloor}`;
  }
}
function cancelPendingNavigation() {
  state.loading++;
  busy(false);
}
async function loadCampus(
  id,
  { navigationToken = null, initialFloorId = null } = {},
) {
  const token = navigationToken ?? ++state.loading;
  if (token !== state.loading) return false;
  busy(true);
  $("#error").hidden = true;
  closeRoom();
  try {
    const campus = state.manifest.campuses.find((c) => c.id === id);
    if (!campus) throw new Error("Кампус отсутствует в доступном каталоге.");
    const floors = withSportsPassageFloors(
      (await Promise.all(campus.floors.map((f) => getJSON(f.url))))
        .map(withPirogovskayaPlan)
        .map(withStromynkaFloor)
        .map(withG309Room)
        .map(withFirstFloorPassages)
        .map(withStandardLandings)
        .map(withConferenceFloor)
        .map(withDClassFloor)
        .map(withG322Floor)
        .map(withGalleryFloor)
        .map(withDigitalFloor)
        .map(withLaserFloor)
        .map(withCosmosFloor)
        .map(withMuseumFloor)
        .map(withTCorridorFloor)
        .map(withT310Floor)
        .map(withRGalleryFloor)
        .map(withKClassesFloor)
        .map(withOLabFloor)
        .map(withOUpperFloor)
        .map(withAltairFloor)
        .map(withObservedDoors)
        .map(withEPathFloor),
    );
    if (token !== state.loading) return false;
    const changingCampus = state.campus && state.campus.id !== id;
    scene.placeMap?.clear();
    if (changingCampus) userPosition?.clearLocation?.();
    state.campus = campus;
    state.floorData = floors;
    state.zoomSpan = null;
    state.exteriorLocked = false;
    state.search = withConfirmedStairSearch(
      facilityDestinations(
        withG309Search(
          state.searchCatalog.filter((item) => item.campusId === id),
          floors,
        ),
        floors,
      ),
      floors,
    );
    state.building = null;
    state.floor = null;
    state.previousFloorId = null;
    state.interiorReturnView = null;
    state.floorContext = null;
    state.mode = "overview";
    updateCampusDirectory(campus);
    if (changingCampus) experience?.renderSaved?.();
    document.title = `МИРЭА · ${campus.title}`;
    // Both an indoor share link and a cross-campus room selection synchronously
    // install their floor next. Leave the exterior lazy until it is visible.
    const opensFloor =
      initialFloorId != null &&
      floors.some((floor) => floor.id === initialFloorId);
    scene.setCampus(campus, floors, { deferOverview: opensFloor });
    if (typeof userPosition !== "undefined") userPosition?.refresh?.();
    if (typeof routes !== "undefined") routes?.changedCampus();
    updateUI();
    busy(false);
    saveView();
    return true;
  } catch (e) {
    if (token !== state.loading) return false;
    showError(e.message, e);
    return false;
  }
}
function revealMap() {
  if (viewportLayout() !== "desktop") experience?.minimize?.();
}
function defaultBuildingFloor(floors, building = state.building) {
  if (!building) return null;
  return (
    floors.find((f) => floorPhysical(f, building) === 3) ||
    floors.reduce(
      (highest, f) =>
        !highest ||
        floorPhysical(f, building) > floorPhysical(highest, building)
          ? f
          : highest,
      null,
    )
  );
}
function chooseBuilding(b) {
  cancelPendingNavigation();
  if (state.building !== b) state.interiorReturnView = null;
  state.building = b;
  revealMap();
  if (state.mode === "overview") {
    closeRoom();
    scene.setOverview(b);
    updateUI();
    saveView();
    return;
  }
  const fs = availableFloors();
  const candidate =
    defaultBuildingFloor(fs, b) ||
    fs.find((f) => f.id === state.floor?.id) ||
    fs.find((f) => floorPhysical(f, b) === 2) ||
    fs.find((f) => f.level === 1) ||
    fs[0];
  if (candidate) {
    chooseFloor(candidate.id);
    if (scene.locationPicking) experience.minimize();
  }
}
function chooseFloor(
  id,
  {
    fit = true,
    preserveViewport = false,
    keepCamera = false,
    navigationToken = null,
    showNeighbors,
    sportsUpper = false,
    sportsFocus = false,
  } = {},
) {
  if (navigationToken == null) cancelPendingNavigation();
  else if (navigationToken !== state.loading) return false;
  busy(false);
  const floor = state.floorData.find((f) => f.id === id);
  if (!floor) return false;
  scene.placeMap?.clear();
  // A camera move determines the building for the floor number. It is
  // not a request to isolate that building. Use the same display policy
  // on entry, floor changes, stair taps and re-opening a shared view.
  if (state.campus.id === "v-78" && showNeighbors == null)
    showNeighbors = state.neighborsPreference ?? true;
  if (typeof showNeighbors === "boolean") {
    scene.neighborsOn = showNeighbors;
    $("#neighbors").checked = showNeighbors;
  }
  state.cutawayFloor = null;
  state.floor = mergedFloorView(
    floor,
    state.campus.floors.find((f) => f.id === id),
  );
  if (sportsUpper) state.floor = withUpperSportsView(state.floor);
  else if (sportsFocus) state.floor = withLowerSportsView(state.floor);
  state.sportsFocus = sportsFocus;
  state.wideFloor = false;
  lastCameraFloorProbe = null;
  state.exteriorLocked = false;
  state.mode = "floor";
  state.interiorReturnView = null;
  floorContextOwner = "selection";
  state.floorContext = state.building
    ? { floorId: floor.id, building: state.building, source: "selection" }
    : null;
  closeRoom();
  const keepPicking = Boolean(scene.locationPicking);
  scene.setFloor(state.floor, state.building, {
    fit: fit && !preserveViewport && !keepCamera,
    ...(keepCamera ? { keepCamera: true } : {}),
  });
  if (preserveViewport && !keepCamera) scene.keepFloorViewport();
  if (keepPicking) scene.setLocationPicking(true);
  updateUI();
  if (fit && !preserveViewport && !keepCamera) scene.refreshAutomaticFrame?.();
  saveView();
  return true;
}
function overview({ building, perspective = false, keepCamera = false } = {}) {
  cancelPendingNavigation();
  userPosition?.cancelPicking();
  if (!state.campus) return;
  if ($("#toast").textContent === cutawayHint) toast.dismiss();
  scene.placeMap?.clear();
  revealMap();
  busy(false);
  state.interiorReturnView =
    perspective && state.floor
      ? {
          floorId: state.floor.id,
          building: state.building,
          neighborsOn: Boolean(scene.neighborsOn),
          sportsUpper: state.floor.sportsUpper,
          sportsFocus: state.floor.sportsLower,
        }
      : null;
  if (state.floor)
    state.previousFloorId = routes?.getRoute()
      ? state.floor.id
      : visibleCampusFloor().id;
  state.mode = "overview";
  state.building = building ?? null;
  state.floor = null;
  state.floorContext = null;
  closeRoom();
  if (perspective) {
    userPosition?.pauseFollowing();
    routes?.pauseGuidance();
    scene.setProjection(false, { rebuild: false });
  }
  state.cutawayFloor = null;
  if (keepCamera) scene.setOverview(building, { fit: false });
  else scene.setOverview(building);
  updateUI();
  saveView();
}
function currentMapView() {
  if (scene.plan) return "2d";
  return state.mode === "overview" ? "building" : "3d";
}
function saveView({ mainEntrance = false } = {}) {
  const projection = currentMapView();
  const p = new URLSearchParams({
    campus: state.campus.id,
    view: state.mode,
    projection,
  });
  if (state.building) p.set("building", state.building);
  const floorId =
    state.floor?.id || (projection === "building" && state.previousFloorId);
  if (floorId) p.set("floor", floorId);
  if (projection === "building" && state.floorProjection === "2d")
    p.set("floorProjection", "2d");
  routes?.appendURL(p);
  if (state.selected?.id) p.set("room", state.selected.id);
  // A bare map link must reopen the visible pair, even after dismissing
  // the hall card. Room and route links keep their original source IDs.
  if (
    state.floor &&
    scene.sportsCompanion?.campusSide &&
    !p.has("room") &&
    !p.has("from") &&
    !p.has("to")
  )
    p.set("floor", visibleCampusFloor().id);
  replaceMapView(`#${p}`, mainEntrance ? { atlasMainEntrance: true } : null);
}
function closeRoom() {
  state.selected = null;
  $("#room-card").hidden = true;
  $(".sidebar").dataset.place = "false";
  scene?.selectRoom(null);
}
function dismissRoom() {
  closeRoom();
  if (state.campus) {
    updateUI();
    saveView();
  }
}
function roomPadding(wideFloor = false) {
  if (document.body?.dataset.cleanMap === "true")
    return { top: 64, bottom: 16, left: 16, right: 16 };
  if (viewportLayout() === "landscape")
    return landscapeMapPadding(wideFloor === true);
  if (viewportLayout() === "portrait") return portraitMapPadding();
  return desktopMapPadding();
}
const kindNames = {
  room: "Помещение",
  stairs: "Лестница",
  toilet: "Туалет",
  elevator: "Лифт",
  corridor: "Коридор",
  entrance: "Вход",
  cafeteria: "Еда",
  vending: "Еда и напитки",
  atm: "Банковские услуги",
  medical: "Медпункт",
  cloakroom: "Гардероб",
  lounge: "Зона отдыха",
  unknown: "Назначение не уточнено",
  hall: "Холл",
};
function stairTargetsFor(room) {
  const sourceFloor = room.sourcePlanId
    ? state.floorData.find((f) => f.id === room.sourcePlanId) || state.floor
    : state.floor;
  return (room.targets || [])
    .filter((target) => target.floorId !== sourceFloor.id)
    .map((target) => {
      const targetFloor = state.floorData.find(
        (floor) => floor.id === target.floorId,
      );
      const resolved = targetFloor
        ? resolveStairTarget(room, sourceFloor, targetFloor, target)
        : null;
      const targetMarker = targetFloor
        ? presentPlaceIdentity(
            {
              ...(resolved || {
                id: "transition-target",
                label: "Лестничный переход",
                kind: "stairs",
                center: target.center,
                hasPolygon: false,
              }),
              floorId: targetFloor.id,
              campusId: state.campus.id,
            },
            targetFloor,
          )
        : null;
      const targetLocation = targetMarker
        ? placeLocation(targetMarker, targetFloor)
        : null;
      const physical = targetLocation?.physicalLevel;
      const passage =
        ["sports-gallery", "sports-hall-flight"].includes(
          room.geometrySource,
        ) && room.destinationLabel;
      return {
        ...target,
        targetFloor,
        targetMarker,
        targetBuilding: targetLocation?.building || null,
        planLevel:
          !passage && !Number.isFinite(physical) ? targetFloor?.level : null,
        buttonLabel:
          room.siteTarget ||
          passage ||
          (physical === -1
            ? "В цоколь"
            : Number.isFinite(physical)
              ? `На этаж ${physical}`
              : "Продолжение лестницы"),
        label: passage
          ? passage
          : physical != null
            ? targetLocation.building
              ? `${physicalLabel(physical)} ${buildingLabel(targetLocation.building, "of")}`
              : targetLocation.summary
            : Number.isFinite(targetFloor?.level)
              ? `Уровень ${targetFloor.level} плана`
              : "Этаж пока недоступен",
      };
    })
    .filter(
      (target, index, targets) =>
        target.targetFloor &&
        target.targetMarker &&
        targets.findIndex(
          (other) =>
            other.floorId === target.floorId &&
            other.targetMarker?.id === target.targetMarker.id,
        ) === index,
    );
}
function openStairTarget(target, { keepCamera = false } = {}) {
  if (!target?.targetFloor || !target.targetMarker) return;
  const previousBuilding = state.building;
  // The source stair's wing does not establish the destination's floor.
  state.building = target.targetBuilding;
  if (
    !chooseFloor(target.floorId, {
      fit: false,
      keepCamera,
      sportsUpper: isUpperSportsPlace(target.targetMarker),
      sportsFocus: isLowerSportsPlace(target.targetMarker),
    })
  ) {
    state.building = previousBuilding;
    return;
  }
  if (!keepCamera) selectRoom(target.targetMarker, true);
}
const sourceNotes = {
  "plan-conflict": "План и панорама расходятся.",
  "virtual-tour-and-plan":
    "Ориентиры сверены с панорамами и планом. Размеры в модели приблизительные.",
  "virtual-tour-and-campus-photo":
    "Вход и ориентиры сверены с панорамами и фотографиями. Размеры в модели приблизительные.",
  "campus-photo": "Ориентиры сверены с фотографиями кампуса.",
  "campus-video-and-plan": "Ориентиры сверены с видео университета и планом.",
  "university-announcement": "По сообщению университета.",
  "university-inventory-and-plan":
    "По перечню оборудования университета и плану.",
  "floor-plan": "По поэтажному плану. Уточните доступ на месте.",
};

function selectRoom(room, focus = true) {
  if (!room || !state.floor || !state.campus || state.mode !== "floor") return;
  scene.placeMap?.clear();
  if (scene.locationPicking) userPosition?.cancelPicking();
  room = presentPlaceIdentity(
    presentStairIdentity(
      resolveRoom(getHallAdjacencyView(state.floor), room) || room,
      state.floor,
    ),
    state.floor,
  );
  state.selected = room;
  state.focusSelected = focus;
  floorContextOwner = "selection";
  const selectedBuilding = placeLocation(room, state.floor).building;
  if (
    state.floor.sportsPassage &&
    (room.id === SPORTS_LOBBY ||
      SPORTS_HALLS[room.id] ||
      sportsSupport(room) ||
      room.geometrySource === "sports-hall-flight" ||
      room.geometrySource === "sports-stair-a")
  ) {
    state.floorContext = null;
    state.sportsFocus = true;
  }
  if (selectedBuilding)
    state.floorContext = {
      floorId: state.floor.id,
      building: selectedBuilding,
      source: "selection",
    };
  const card = $("#room-card");
  card.hidden = false;
  $(".sidebar").dataset.place = "true";
  const availableTargets = stairTargetsFor(room);
  const stairDescription =
    room.note ||
    (availableTargets.length
      ? "Выберите этаж, чтобы посмотреть продолжение пути."
      : "Переход на другой этаж пока не указан.");
  const caution = placeCaution(room, state.floor);
  const evidence =
    sourceNotes[room.placeEvidence?.type] ||
    (room.shapeReviewStatus === "requires-correction" ||
    room.shapeReviewStatus === "bti-plan" ||
    room.shapeReviewStatus === "user-confirmed-schematic" ||
    room.shapeReviewStatus === "user-authorized-schematic" ||
    room.displayEvidence?.type === "user-confirmed-room-adjacency"
      ? geometryEvidence(room, state.campus).label
      : room.existenceStatus === "user-confirmed-existence"
        ? "Спуск подтверждён командой · форма приблизительная"
        : "Местоположение по плану");
  const placeInfo = placeLocation(room, state.floor, placeLandmarks.hints);
  const sharedLanding =
    room.towerLanding || room.localCluster || room.localLanding;
  const nearbyStairs = sharedLanding
    ? getMapStairMarkers(state.floor).filter(
        (marker) =>
          (marker.towerLanding ||
            marker.localCluster ||
            marker.localLanding) === sharedLanding && marker.id !== room.id,
      )
    : room.kind === "stairs" && room.layoutId && room.center
      ? getMapStairMarkers(state.floor).filter(
          (marker) =>
            marker.layoutId &&
            marker.layoutId !== room.layoutId &&
            marker.center &&
            Math.hypot(
              marker.center[0] - room.center[0],
              marker.center[1] - room.center[1],
            ) < 1,
        )
      : [];
  const hallTitle = sportsHallTitle(room.id);
  const title = hallTitle || room.label || "Без подписи";
  const landmarkNote = placeInfo.landmark || placeInfo.approach;
  const subtitle = hallTitle
    ? room.id === LARGE_HALL
      ? "Баскетбол, волейбол и мини-футбол"
      : "На этаже раздевалок"
    : placeInfo.summary;
  const roomType = hallTitle
    ? "Спорткомплекс"
    : sportsSupport(room) && room.kind === "room"
      ? "Помещение"
      : room.placeType || kindNames[room.kind] || "Место на карте";
  const details =
    sportsDescription(room) ||
    (room.kind === "stairs"
      ? stairDescription
      : room.photoHint ||
        placeDescription(room, { generic: room.kind !== "room" }));
  const description =
    details === landmarkNote || (caution && !room.photoHint) ? "" : details;
  card.innerHTML = `<button class="card-close icon-button" aria-label="Закрыть карточку">${icon("close", 17)}</button><div class="eyebrow">${escape(roomType)}</div><h2>${escape(title)}</h2><p class="room-location">${escape(subtitle)}</p>${room.placeEvidence?.inventoryRows ? `<p class="source-status">${escape(evidence)}</p>` : ""}${landmarkNote ? `<p class="room-note">${escape(landmarkNote)}</p>` : ""}${caution ? `<p class="room-note place-caution">${escape(caution)}</p>` : ""}${description ? `<details class="place-details"><summary>Подробнее о месте</summary><p class="room-note">${escape(description)}</p>${room.placeEvidence?.inventoryRows ? "" : `<p class="source-status">${escape(evidence)}</p>`}</details>` : ""}${
    availableTargets.length
      ? `<div class="stair-targets">${availableTargets
          .map(
            (t, i) =>
              `<button data-target="${i}" title="${escape(t.label)}">${escape(t.buttonLabel)}</button>`,
          )
          .join("")}</div>`
      : ""
  }${nearbyStairs.length ? `<div class="stair-targets">${nearbyStairs.map((marker, i) => `<button data-stair-variant="${i}">${escape(marker.destinationLabel || marker.label)} →</button>`).join("")}</div>` : ""}`;
  techStairs(card, room);
  roomSurvey(card, room, state.floor);
  if (room.id === SPORTS_LOBBY) {
    const choices = document.createElement("details");
    choices.className = "place-details";
    choices.innerHTML =
      '<summary>Выбрать зал</summary><div class="stair-targets"></div>';
    const links = choices.querySelector(".stair-targets");
    for (const id of Object.keys(SPORTS_HALLS)) {
      const hall = state.search.find((p) => p.id === id);
      if (!hall) continue;
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = sportsHallTitle(id) + " →";
      link.onclick = () => navigateRoom(hall);
      links.append(link);
    }
    if (links.childElementCount)
      card.querySelector(".place-details")?.before(choices);
  }
  for (const button of card.querySelectorAll("[data-stair-variant]"))
    button.onclick = () =>
      selectRoom(nearbyStairs[+button.dataset.stairVariant], true);
  for (const b of card.querySelectorAll("[data-target]"))
    b.onclick = () => openStairTarget(availableTargets[+b.dataset.target]);
  const searchRecord = state.search?.find(
    (r) => r.id === room.roomId || r.id === room.id,
  );
  const indexed = searchRecord || {
    ...room,
    campusId: state.campus.id,
    floorId: state.floor.id,
  };
  if (typeof experience !== "undefined" && experience) {
    experience.remember(indexed);
    const actions = document.createElement("div");
    actions.className = "room-actions";
    const displayOnly =
      room.routingStatus === "display-only-no-source-transition";
    const entry = entryForPart(indexed, state.search);
    const canRoute =
      campusHasRoutes(state.campus.id) &&
      hasRouteEndpoint(entry || indexed, entry || searchRecord, state.floor);
    actions.innerHTML =
      (displayOnly ? "" : '<button id="room-from">Я здесь</button>') +
      (canRoute
        ? `<button id="room-to">${entry ? "К двери " + escape(entry.label) : "Маршрут сюда"}</button>`
        : `<small>${campusHasRoutes(state.campus.id) ? "У объекта нет подтверждённой точки маршрута." : "Для этой площадки доступны поэтажные схемы и поиск."}</small>`);
    card.querySelector(".room-location").after(actions);
    const utilities = document.createElement("div");
    utilities.className = "room-utilities";
    utilities.innerHTML = `<button id="room-favorite">${icon("star", 16)}${readSaved("favorites", []).includes(indexed.id) ? "В избранном" : "В избранное"}</button><button id="room-share">${icon("share", 16)}Поделиться</button>`;
    actions.after(utilities);
    const entrance = entry
      ? {
          label: "Общий номер на плане",
          note: "У соседней части с тем же номером есть дверь из коридора. Маршрут закончится у неё. Проход внутри не отмечен.",
          viaRoomId: entry.id,
          viaLabel: "дверь на плане",
        }
      : isNextInterface() || isClinicAnnex(indexed)
        ? entranceHint(indexed, state.floor)
        : null;
    if (entrance) {
      const hint = document.createElement("div");
      hint.className = "entrance-hint";
      hint.innerHTML = `<strong>${escape(entrance.label)}</strong><p>${escape(entrance.note)}</p>`;
      const via = state.search.find((item) => item.id === entrance.viaRoomId);
      if (via) {
        const open = document.createElement("button");
        open.type = "button";
        open.className = "secondary-button";
        open.textContent = `Показать ${entrance.viaLabel}`;
        open.onclick = () => navigateRoom(via);
        hint.append(open);
      }
      actions.before(hint);
    }
    const alternatives = otherNumberedPlaces(indexed, state.search);
    if (alternatives.length) {
      const group = document.createElement("details");
      group.className = "numbered-places";
      const title = document.createElement("summary");
      title.textContent = "Другие отметки «" + indexed.label + "» на этаже";
      group.append(title);
      const note = document.createElement("p");
      note.textContent =
        "Выбрана отметка " +
        numberedCaption(indexed) +
        ". У помещений с одним номером могут быть разные входы.";
      group.append(note);
      for (const peer of alternatives) {
        const button = document.createElement("button");
        button.className = "secondary-button";
        button.type = "button";
        button.textContent = "Показать · " + numberedCaption(peer);
        button.onclick = () => navigateRoom(peer);
        group.append(button);
      }
      actions.before(group);
    }
    if (!displayOnly)
      $("#room-from").onclick = () => {
        if (userPosition.setPlace(indexed)) {
          dismissRoom();
          experience.minimize();
          scene.focusUserLocation();
        }
      };
    if (canRoute)
      $("#room-to").onclick = (event) => {
        if (
          !routes.getEndpoints().from &&
          (viewportLayout() !== "desktop" ||
            isCurrentUserLocation(state.userLocation))
        )
          routes.useCurrentLocation?.({ open: false, quiet: true });
        const hasOrigin = Boolean(routes.getEndpoints().from);
        const focusOrigin =
          shouldFocusRouteInput(event) ||
          !campusEntrance(state.campus.id, state.search);
        routes.setEndpoint("to", entry || indexed, {
          open: !hasOrigin,
          focus: focusOrigin,
        });
        if (hasOrigin) routes.build();
      };
    $("#room-favorite").onclick = () => {
      const saved = experience.favorite(indexed);
      $("#room-favorite").innerHTML =
        `${icon("star", 16)}${saved ? "В избранном" : "В избранное"}`;
    };
    $("#room-share").onclick = () => {
      saveView();
      const roomParams = new URLSearchParams(location.hash.slice(1));
      roomParams.delete("from");
      roomParams.delete("to");
      roomParams.delete("routeOption");
      shareView(`#${roomParams}`, toast);
    };
    experience.expand(false);
    saveView();
  }
  $(".card-close").onclick = dismissRoom;
  scene.selectRoom(room, { focus, padding: roomPadding() });
  roomOpeningControls(card, scene, roomPadding);
  updateUI();
}
function findSavedPlace(id) {
  return (
    resolveSavedMapPlace(id, state.search, state.floorData, state.floor) ||
    state.searchCatalog?.find((place) => place.id === id)
  );
}

async function navigateRoom(r) {
  const token = ++state.loading;
  $("#results").hidden = true;
  if (r.campusId !== state.campus?.id) {
    if (
      !(await loadCampus(r.campusId, {
        navigationToken: token,
        initialFloorId: r.floorId,
      }))
    )
      return false;
  }
  if (token !== state.loading || r.campusId !== state.campus?.id) return false;
  const targetFloor = state.floorData.find((f) => f.id === r.floorId);
  if (!targetFloor) return false;
  // A numbered facility can name its own wing even when the source catalog's
  // building field is empty. A nearby landmark never supplies this identity.
  state.building = placeLocation(r, targetFloor).building;
  if (
    !chooseFloor(r.floorId, {
      fit: false,
      navigationToken: token,
      sportsUpper: isUpperSportsPlace(r),
      sportsFocus: isLowerSportsPlace(r),
    })
  )
    return false;
  const polygon = resolveRoom(state.floor, r);
  selectRoom(polygon || r, true);
  state.searchSelectionLabel = r.label;
  searchUI.showSelection(r);
  return true;
}

$("#campus-overview").onclick = overview;
$("#next-floor-open").onclick = () => {
  renderFloors();
  positionFloorMenu();
  $("#next-floor-dialog").showModal();
};
function positionFloorMenu() {
  const button = $("#next-floor-open").getBoundingClientRect();
  const style = $("#next-floor-dialog").style;
  style.setProperty("--floors-top", Math.round(button.bottom + 8) + "px");
  style.setProperty(
    "--floors-right",
    Math.max(12, Math.round(innerWidth - button.right - 46)) + "px",
  );
}
window.addEventListener("resize", () => {
  if ($("#next-floor-dialog").open) positionFloorMenu();
});
$("#next-floor-close").onclick = () => $("#next-floor-dialog").close();
$("#next-floor-dialog").addEventListener("click", (event) => {
  if (event.target !== $("#next-floor-dialog")) return;
  const rect = event.target.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    event.target.close();
});
$("#next-floor-rooms").onclick = () => {
  $("#next-floor-dialog").close();
  buildingRooms.open($("#next-floor-wing").value);
};
$(".brand").onclick = (e) => {
  e.preventDefault();
  overview();
};
$("#fit").onclick = () => {
  if (scene.placeMap?.active) return scene.placeMap.fit();
  if (state.mode === "overview" && !scene.plan && !routes?.getRoute()) {
    scene.setOverview(state.building);
    updateUI();
    return;
  }
  scene.fit(
    state.building && (state.mode === "floor" || scene.plan)
      ? scene.boundsForBuilding(state.building, state.floor)
      : null,
    false,
    roomPadding(),
  );
};
function zoomByButton(factor) {
  scene.zoom(factor);
  // An exact reversal re-enables automatic framing. A cutaway discarded the
  // original bounds, so restore the exterior fit before the next rotation.
  if (scene.manualCamera || scene.lastBounds || scene.plan) return;
  if (state.mode === "overview") scene.setOverview(state.building);
  else if (state.floor && state.cutawayFloor === state.floor)
    restoreExterior(false);
}
$("#zoom-in").onclick = () => zoomByButton(0.75);
$("#zoom-out").onclick = () => zoomByButton(1 / 0.75);
$("#labels").onchange = () => {
  scene.labelsOn = $("#labels").checked;
  scene.invalidate();
};
$("#facades").onchange = () => {
  scene.facadesOn = $("#facades").checked;
  if (state.mode === "overview") {
    const street = scene.streetApproach;
    scene.setOverview(state.building, { fit: false });
    scene.streetApproach = street;
    updateUI();
  }
};
$("#entrance-view").onclick = () => {
  if (!scene.streetApproach) return $("#street-view").click();
  state.building = null;
  const arrival = campusArrivals[state.campus.id];
  if (
    !arrival ||
    !chooseFloor(arrival.floorId, { fit: false, showNeighbors: true })
  )
    return;
  scene.fit(arrival.inside, true, roomPadding(), {
    direction: [0, 1.7, arrival.direction[2]],
  });
  $("#viewport").focus({ preventScroll: true });
};
$("#street-view").onclick = () => {
  scene.streetView();
  updateUI();
  saveView();
};
$("#aerial-view").onclick = () => $("#fit").click();
function openInterior({ returning = false } = {}) {
  if (state.mode === "floor" && state.floor) return true;
  const previous = returning && state.interiorReturnView;
  if (previous) {
    // Changing a camera view does not change the selected floor or visibility.
    state.building = previous.building;
    return chooseFloor(previous.floorId, {
      preserveViewport: true,
      showNeighbors: state.neighborsPreference ?? previous.neighborsOn,
      sportsUpper: previous.sportsUpper,
      sportsFocus: previous.sportsFocus,
    });
  }
  const fs = availableFloors();
  const f =
    fs.find((floor) => floor.id === state.previousFloorId) ||
    (state.campus.id === "v-86" && fs.find((floor) => floor.level === 1)) ||
    defaultBuildingFloor(fs) ||
    fs.find((floor) => floorPhysical(floor) === 2) ||
    fs.find((floor) => floor.level === 1) ||
    fs[0];
  if (!f) return false;
  return chooseFloor(f.id, {
    preserveViewport: state.mode === "overview",
    // The outside building is a camera focus, not a request to remove the rest
    // of this source plan. A later explicit visibility choice wins in this session.
    showNeighbors: state.neighborsPreference ?? true,
  });
}
function selectMapView(view) {
  if (!state.campus || (state.mode === "floor" && currentMapView() === view))
    return;
  if (view === "lock-exterior") {
    if (currentMapView() !== "building") return;
    // Keep the live camera, route and return floor. The lock only applies
    // to this visit, so shared links still open with normal zoom behaviour.
    state.exteriorLocked = true;
    mapView.update(state.floorProjection, true, true);
    return;
  }
  if (view === "building") {
    if (state.mode !== "overview" || scene.plan)
      overview({ building: floorContextBuilding(), perspective: true });
    return;
  }
  const entering = state.mode === "overview";
  const route = routes?.getRoute();
  scene.setProjection(view === "2d", { rebuild: !route && !entering });
  if (route) {
    if (
      !routes.projectionChanged({
        floorId: state.floor?.id || state.previousFloorId,
        showNeighbors: entering
          ? (state.neighborsPreference ??
            state.interiorReturnView?.neighborsOn ??
            true)
          : undefined,
      })
    )
      return;
  } else if (entering && !openInterior({ returning: true })) return;
  updateUI();
  if (scene.placeMap?.active) scene.placeMap.fit();
  saveView();
}
$("#neighbors").onchange = () => {
  state.neighborsPreference = $("#neighbors").checked;
  scene.neighborsOn = state.neighborsPreference;
  if (state.mode === "floor")
    scene.setFloor(state.floor, state.building, { fit: false });
};
$("#open-interior").onclick = openInterior;
new ResizeObserver(([{ target: sidebar }]) => {
  if (sidebar.classList.contains("minimized"))
    document.documentElement.style.setProperty(
      "--compact-sheet-height",
      sidebar.offsetHeight + "px",
    );
  if (
    state.selected &&
    state.focusSelected &&
    !scene.manualCamera &&
    state.mode === "floor"
  ) {
    const active = $("#room-card [data-opening][aria-pressed='true']")?.dataset
      .opening;
    if (active && scene.selectedOpenings?.some((d) => d.id === active))
      scene.focusOpening(active, roomPadding());
    else
      scene.selectRoom(state.selected, { focus: true, padding: roomPadding() });
  }
}).observe($(".sidebar"));

function restoreInitialCamera(view) {
  const source = state.floorData.find((floor) => floor.id === view.floorId);
  const entranceBounds = view.focusMainEntrance
    ? mainEntranceFraming(source)
    : null;
  if (entranceBounds) revealMap();
  const startOnPlan = view.mode === "floor" && view.projection === "2d";
  if (startOnPlan)
    scene.setProjection(true, { fit: false, rebuild: false, initial: true });
  if (view.mode === "floor")
    chooseFloor(view.floorId, {
      fit: !entranceBounds,
      navigationToken: state.loading,
    });
  else if (view.building) scene.setOverview(view.building);
  if (view.projection === "2d" && !startOnPlan)
    scene.setProjection(true, { fit: !entranceBounds });
  if (entranceBounds)
    scene.fit(entranceBounds, false, roomPadding(), {
      direction: [0.08, 1.3, 1],
    });
  return Boolean(entranceBounds);
}

async function boot() {
  try {
    const hash = location.hash;
    const resumeMainEntrance = history.state?.atlasMainEntrance === true;
    const data = await loadBootstrapData();
    const {
      manifest,
      assumptions,
      photos,
      exterior,
      nearbyRoads,
      facadeStyle,
      hall,
      special,
    } = data;
    state.manifest = manifest;
    state.searchCatalog = withAltairCatalog(
      withPirogovskayaPlaces([...data.search, ...publicStops]),
    ).map((place) => presentPlaceIdentity(presentStairIdentity(place)));
    state.photos = Array.isArray(photos)
      ? photos
      : photos.photos || photos.images;
    scene.setAssumptions(assumptions);
    scene.setExterior(
      exterior,
      facadeStyle,
      hall,
      special,
      nearbyRoads,
      data.campusGrounds,
    );
    await mapLinks.start(hash, resumeMainEntrance);
    if (!state.campus) return;
    if (data.unavailable.length)
      toast(
        "Часть дополнительных материалов недоступна. Поиск и карта этажей работают.",
      );
  } catch (e) {
    bootstrapFailed = true;
    showError(e.message, e);
  }
}

let bootstrapFailed = false;
const mapLinks = createMapLinks(
  restoreMapView,
  (e) => showError(e.message, e),
  cancelPendingNavigation,
);

export function openLinkedView(hash, sameView) {
  if (!scene || bootstrapFailed) return false;
  mapLinks.open(hash, sameView);
  return true;
}

function dismissPreviousView() {
  for (const dialog of document.querySelectorAll("dialog[open]"))
    dialog.close();
  campusDirectory.close();
  cleanMap.close();
  mapHud.onMapTap();
  experience.finishInputEditing({ focusHandle: false });
  document.activeElement?.blur?.();
  userPosition.cancelPicking();
  userPosition.pauseFollowing();
  scene.placeMap.clear();
  searchUI.reset();
  routes.clear();
  scene.setProjection(false, { rebuild: false });
  state.floorProjection = "3d";
}

// Use the very same catalogue, camera and route validation for a launch URL
// and for links opened while Capacitor is running. Reloading the WebView can
// lose the next intent before the new document registers its listeners.
async function restoreMapView({ hash, resumeMainEntrance }, superseded) {
  const initial = new URLSearchParams(hash.slice(1));
  const restored = resolveInitialView(initial, state.manifest, {
    resumeMainEntrance,
  });
  if (!restored) return;
  if (state.campus) dismissPreviousView();
  const showExterior = restored.projection === "building";
  if (
    !(await loadCampus(restored.campusId, {
      initialFloorId:
        !showExterior && restored.mode === "floor" ? restored.floorId : null,
    })) ||
    superseded()
  )
    return;
  state.building = restored.building;
  const mainEntrance = !showExterior && restoreInitialCamera(restored);
  updateUI();
  searchUI.renderCategories();
  experience.renderSaved();
  const initialRoom = findSavedPlace(initial.get("room"));
  await routes.restore(initial);
  if (superseded()) return;
  if (initialRoom) await navigateRoom(initialRoom);
  if (superseded()) return;
  if (showExterior) {
    const previousFloor = restored.floorId || initial.get("floor");
    if (state.campus.floors.some(({ id }) => id === previousFloor))
      state.previousFloorId = previousFloor;
    state.floorProjection =
      initial.get("floorProjection") === "2d" ? "2d" : "3d";
    overview({ building: restored.building, perspective: true });
  }
  saveView({ mainEntrance });
  window.__atlas = {
    state,
    scene,
    routes,
    getStats: () => scene.stats(),
    navigateRoom,
    chooseFloor,
    chooseBuilding,
    overview,
  };
}
export function startApp() {
  // Both renderers must read the URL after the native launch intent settles.
  return scene ? boot() : openPlanFallback();
}

export function canReloadMap() {
  if (!scene) return false;
  const query = $("#search").value.trim();
  return !(
    routes?.getRoute() ||
    scene.placeMap?.active ||
    state.locationTracking?.enabled ||
    document.body.dataset.locationPicking === "true" ||
    document.querySelector(
      'dialog[open], #campus-directory-open[aria-expanded="true"], #route-panel:not([hidden]), #search:focus',
    ) ||
    (query && query !== state.searchSelectionLabel) ||
    $("#route-from").value.trim() ||
    $("#route-to").value.trim()
  );
}
