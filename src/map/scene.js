import {
  courtFloor,
  courtWalls,
  isMainCourt,
  sportsEquipment,
  courtCamera,
  LARGE_HALL,
} from "./sports-interior.js";
import { routeStackStages, routeStageAt } from "./stack-registration.js";
import { selectionOpenings } from "../data/selection-openings.js";
import {
  openingFrame,
  openingHighlights,
  matchOpeningFrames,
} from "./selection-openings.js";
import { conferencePlan } from "./conference.js";
import { galleryPlan } from "./wing-gallery.js";
import { bLobbyPlan } from "./b-foyer.js";
import { rGalleryPlan } from "./r-gallery.js";
import { oUpperPlan, oUpperDetail } from "./o-upper.js";
import { catalysisPlan, catalysisDetail } from "./catalysis.js";
import { analysisPlan, analysisDetail } from "./o-analysis.js";
import { computersPlan, computersDetail } from "./o-computers.js";
import { materialsPlan, materialsDetail } from "./stromynka-materials.js";
import { signalPlan } from "./pirogovskaya-gallery.js";
import {
  amphitheatrePlan,
  amphitheatreDetail,
  updateAmphitheatres,
} from "./pirogovskaya-halls.js";
import { altairClassPlan, altairClassDetail } from "./altair-classes.js";
import { altairLabPlan, altairLabDetail } from "./altair-labs.js";
import { altairPlan } from "./altair.js";
import { polymerPlan, polymerDetail } from "./pirogovskaya-machines.js";
import { limitPlanDetail } from "./equipment-plan.js";
import { thresholdPlan } from "./pirogovskaya-thresholds.js";
import { instrumentPlan, instrumentDetail } from "./stromynka-instruments.js";
import { electronicsPlan, electronicsDetail } from "./stromynka-electronics.js";
import { forensicPlan, forensicDetail } from "./stromynka-399.js";
import { vrBayPlan, vrBayDetail } from "./stromynka-vr.js";
import { classPlan, classDetail } from "./stromynka-classes.js";
import { printerPlan, printerDetail } from "./stromynka-printers.js";
import { sLabPlan, sLabDetail } from "./stromynka-labs.js";
import { tPairPlan, tPairDetail } from "./t-pair.js";
import { bioPlan, bioDetail } from "./t119.js";
import { physicalPlan, physicalDetail } from "./o-physical.js";
import { oLabPlan, oLabDetail } from "./o-labs.js";
import { kClassesPlan, kClassesDetail } from "./k-classes.js";
import { t310Plan, t310Detail } from "./t310.js";
import { museumPlan } from "./itht-museum.js";
import { cosmosPlan, cosmosDetail } from "./cosmos.js";
import { industryPlan, industryDetail } from "./g201.js";
import { gLabPlan, gLabDetail } from "./g-labs.js";
import { radioPlan, radioDetail } from "./radio-labs.js";
import { geoPlan, geoDetail } from "./b217.js";
import { situationPlan, situationDetail } from "./situation-centre.js";
import { laserPlan, laserDetail } from "./v316.js";
import { digitalPlan, digitalDetail } from "./g302.js";
import { g322Plan, g322Detail } from "./g322.js";
import {
  adminPlan,
  adminFootprints,
  updateAdminView,
} from "./stromynka-gallery.js";
import { paradePlan } from "./stromynka-interior.js";
import { dClassPlan, dClassDetail } from "./d-class.js";
import { iStairScreen } from "./i-hall.js";
import {
  kGeometry,
  kWallView,
  kPlan,
  kOffset,
  kRayHit,
} from "./k-vestibule.js";
import { riseAtMarker } from "./k-approaches.js";
import { kHeight } from "../data/k-vestibule.js";
import { aStairPanels } from "./a-stairs.js";
import { addPassageBelow, sportsWalkway } from "./sports-walkway.js";
import {
  pairedSportsLevel,
  campusWithoutUpperDeck,
  focusedSportsLevel,
  addSportsWing,
  sportsRouteExclusion,
  sportsEntryCamera,
} from "./sports-levels.js";
import {
  buildingLabel,
  isV78Lecture,
  physicalLabel,
  planLabel,
} from "../data/wayfinding-labels.js";
import { schematicStairIcon, otherStairIcons } from "./pirogovskaya-symbols.js";
import {
  pirogovskayaPassages,
  pirogovskayaRooms,
} from "./pirogovskaya-passages.js";
import { routeRoomNumbers, requestedRoomLabels } from "./route-context.js";
import { detailedNumberIds, secondaryRoomIds } from "../data/numbered-rooms.js";
import {
  indoorOpenings,
  isFramedDoor,
  streetThreshold,
  cutawayBox,
  cutawayThickness,
  wallContactShade,
  setWalkwayHeight,
} from "./indoor-scale.js";
import { publicStop, publicStops } from "../data/hall-stops.js";
import { vendingFocus } from "./vending-machine.js";
import { isGalleryRail } from "./pirogovskaya-interior.js";
import { rightStairWindow } from "./library-stair.js";
import { isCafeCounter } from "./v78-cafeteria.js";
import { createPirogovskayaExterior } from "./pirogovskaya.js";
import {
  hasClinicEntrance,
  isClinicAnnex,
  sportsHallLevel,
} from "../data/entrance-hints.js";
import { createStromynkaExterior } from "./stromynka.js";
import { campusArrivals } from "../data/campus-arrivals.js";
import {
  campusViewDirection,
  fitSilhouette,
  walkViewYaw,
  fitFlatFloor,
  floorCamera,
} from "./silhouette-fit.js";
import {
  prepareCampusLabels,
  positionCampusLabels,
  projectedBadges,
} from "./campus-labels.js";
import { setSnowCover } from "./snow-cover.js";
import * as THREE from "three";
import { iitPlan, iitDetail, isIitWindow } from "./iit-interior.js";
import { icon } from "../ui/icons.js";
import polygonClipping from "polygon-clipping";
import { buildingAtPoint, convexHull } from "../data/spatial.js";
import { getMainEntranceApproach } from "../data/navigation.js";
import { createCampusGround } from "./campus-ground.js";
import {
  createCampusGrounds,
  createMappedSite,
  createStromynkaCourt,
} from "./campus-grounds.js";
import { applySceneLighting } from "./scene-light.js";
import campusSites from "../data/campus-sites.json" with { type: "json" };
import { setRooftopWinter } from "./rooftop-details.js";
import { createExterior } from "./exterior.js";
import { fourthFloorWings, planWings } from "./physical-floor.js";
import { createCampusInterior } from "./campus-interior.js";
import { visibleBatches, roomAtFace } from "./view-batches.js";
import { updateClassroomDetails } from "./classroom-detail.js";
import { createV86Exterior } from "./vernadsky86.js";
import { createCampusExterior } from "./campus-exterior.js";
import { createWinterExterior } from "./winter-exterior.js";
import { sportsScopeFloor } from "../data/sports-passage.js";
import { SPORTS_LOBBY } from "../data/sports-complex.js";
import {
  LOWER_HALL_STAIR,
  HALL_STAIR_EDGE,
  isSportsStairModel,
} from "../data/sports-stair.js";
import { sportsGalleryExterior } from "./sports-gallery.js";
import { ENTRANCE_WALK } from "./entrance-walk.js";
import { nearbyRoadPolygons } from "./nearby-roads.js";
import { createEntranceHall, createIndoorHallDetails } from "./hall.js";
import { createEntranceDetails } from "./entrance-details.js";
import { presentPlaceIdentity } from "../data/place-location.js";
import {
  roomFocusBounds,
  roomLabelAnchor,
  detailLabelVisibleAtScale,
  isDisplayPassage,
  serviceSign,
  serviceSignSize,
  pairToiletSigns,
  fitRoomBadge,
  roomNumberFocus,
  roomNumberInFocus,
} from "./room-labels.js";
import { placeCategory, PLACE_CATEGORY_COLORS } from "../data/place-search.js";
import { GPS_MAX_AGE_MS, pointInLocationPolygon } from "../location.js";
import {
  pickLocationSurface,
  presentLocationOnMap,
  presentUserHeading,
  USER_HEADING_MAX_AGE_MS,
} from "./location-view.js";
import { createCheckpointMarks, isOutsideJoin, eApproach } from "./e-path.js";
import { getObservedFloorView } from "./hall-adjacency.js";
import { withLibraryPassageFloor } from "../data/library-passage.js";
import {
  outdoorPassageFloorView,
  outdoorPassageExteriorView,
  withOutdoorPassageDisplay,
  withOutdoorPassageRoads,
} from "./outdoor-passage.js";
import { getStairPartitionView } from "./stair-partitions.js";
import { getIndoorDisplayGeometry } from "./indoor-overrides.js";
import { createStairOpeningPlan } from "./stair-opening-view.js";
import hallAdjacency from "../data/hall-adjacency.json" with { type: "json" };
import {
  getBuildingFloorView,
  getBuildingFloorComponentScopes,
  getBuildingScopePoints,
  restrictFloorDisplayBounds,
  BUILDING_DISPLAY_MARGIN,
} from "./building-view.js";
import {
  createStaircase,
  mappedStairLayouts,
  getStairDisplayCutouts,
  getStairWalkingBarriers,
  getStairRoutePaths,
  presentStairIdentity,
  stairLayoutFor,
  withStairDisplayCutouts,
} from "./stairs.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRenderLifecycle } from "./render-lifecycle.js";
import { mapQuality } from "./quality.js";
import { createAdaptiveQuality } from "./adaptive-quality.js";
import {
  navigationLookAhead,
  styleNavigationWalls,
} from "./navigation-view.js";
import { bindMapTouchRotation, configureMapTouchControls } from "./gestures.js";
import { bindMapTapActions } from "./pointer-actions.js";
import { sampleRouteCamera } from "./route-guidance.js";
import {
  createRouteLayer,
  nearestRouteLinePosition,
  routeLinePointAtDistance,
  createSchematicConnection,
  disposeRouteLayer,
  routeBounds,
  updateRouteCues,
  ROUTE_WAYPOINT_HEIGHT,
} from "./route.js";

const COLORS = {
  room: 0xc3daed,
  corridor: 0xa2d7cf,
  stairs: 0xcbd9ee,
  elevator: 0xcbd9ee,
  unknown: 0xe8e5df,
  unclassified: 0xf6f2e7,
  hall: 0xf5f3ec,
  outdoor: 0xa9b4bf,
};
const vec = (p) => new THREE.Vector3(p[0], 0, p[1]);
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const PLAN_ALTITUDE = 1500;
const HEADING_DEADBAND = (2 * Math.PI) / 180;
const ROUTE_CAMERA_POLAR_ANGLE = (55 * Math.PI) / 180;
const LABEL_OBSTACLES =
  ".sidebar,.topbar > button,.map-top > *,.map-title,.map-tools,.floor-rail,.focus-floor-status,.route-guidance-dock,.location-pick-banner,#clean-map-exit,#next-floor-open,#route-open,#desktop-help-open,#place-map-bar,#entrance-view,#map-notice";
const shapes = (polygon) => {
  if (!polygon.points || polygon.points.length < 3) return null;
  const s = new THREE.Shape(
    polygon.points.map((p) => new THREE.Vector2(p[0], -p[1])),
  );
  for (const h of polygon.holes || [])
    if (h.length > 2)
      s.holes.push(
        new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))),
      );
  return s;
};
function flatGeometry(p, y = 0.12) {
  const s = shapes(p);
  if (!s) return null;
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
function surfaceMaterial(plan, { roughness = 1, ...options }) {
  return plan
    ? new THREE.MeshBasicMaterial(options)
    : new THREE.MeshStandardMaterial({ roughness, ...options });
}
function planOutline(vertices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  const material = new THREE.LineBasicMaterial({ color: 0x5e7080 });
  material.userData.darkColor = 0x869bb8;
  return new THREE.LineSegments(geometry, material);
}
function solidGeometry(p, depth, elevation = 0) {
  const s = shapes(p);
  if (!s) return null;
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 2,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, elevation, 0);
  return g;
}
function cleanup(group) {
  const mats = new Set();
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    o.geometry?.dispose();
    if (o.material) for (const m of [].concat(o.material)) mats.add(m);
  });
  for (const m of mats) {
    m.map?.dispose();
    m.dispose();
  }
  group.clear();
}
function disposeMapView(view) {
  const root = new THREE.Group();
  for (const mesh of [...view.model, ...view.context]) root.add(mesh);
  cleanup(root);
}
export class AtlasScene {
  constructor(host, callbacks = {}) {
    this.host = host;
    this.callbacks = callbacks;
    this.interfaceVariant =
      callbacks.interfaceVariant === "next" ? "next" : "classic";
    this.adaptiveQuality =
      this.interfaceVariant === "next" ? createAdaptiveQuality() : null;
    this.navigationMode = false;
    this.mapViews = new Map();
    this.mode = "overview";
    this.plan = false;
    this.labelsOn = true;
    this.cleanMap = false;
    this.theme = "light";
    this.reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    this.materialColors = new WeakMap();
    this.pickables = [];
    this.roomLabels = [];
    this.floorHeight = 3.6;
    this.wallHeight = 2.7;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#eef1f5");
    this.perspectiveCamera = new THREE.PerspectiveCamera(38, 1, 0.5, 5000);
    // The top-down camera stays at a fixed height. A 400 m slice covers
    // every plan and keeps 3 cm outlines distinct even at 16-bit depth.
    this.planCamera = new THREE.OrthographicCamera(
      -100,
      100,
      100,
      -100,
      PLAN_ALTITUDE - 200,
      PLAN_ALTITUDE + 200,
    );
    this.planCamera.up.set(0, 0, -1);
    this.camera = this.perspectiveCamera;
    this.dirty = true;
    this.frameRateLimit = 60;
    this.quality = "auto";
    this.deviceQuality = {
      touch: window.matchMedia("(pointer: coarse)").matches,
      cores: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
    };
    this.qualityProfile = this.renderQuality();
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.qualityProfile.detail,
      alpha: false,
      powerPreference: this.qualityProfile.detail
        ? "high-performance"
        : "default",
    });
    this.renderer.setPixelRatio(this.qualityProfile.pixelRatio);
    this.renderer.shadowMap.enabled = this.qualityProfile.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.localClippingEnabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.domElement.addEventListener("webglcontextlost", () => {
      this.gpuContextLost = true;
    });
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      this.gpuContextLost = false;
      // WebGL resets its viewport to the integer drawing buffer size. At a
      // fractional pixel ratio Three rounded the original viewport instead
      // of flooring it. Restore that exact projection before the next zoom.
      this.renderer.setViewport(this.renderer.getViewport(new THREE.Vector4()));
      // The renderer has new GPU buffers even when the camera has been idle.
      this.invalidate(true);
    });
    host.prepend(this.renderer.domElement);
    this.renderer.domElement.setAttribute(
      "aria-label",
      "Интерактивная 3D-карта кампуса",
    );
    // Canvas and HTML labels are one gesture surface. Otherwise a finger on
    // a label never reaches OrbitControls and Safari may zoom the page.
    this.controls = new OrbitControls(this.camera, host);
    this.controls.enableDamping = !this.reducedMotion;
    this.controls.dampingFactor = 0.09;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 250;
    this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    this.controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    this.controls.listenToKeyEvents(host);
    host.addEventListener(
      "keydown",
      (event) => {
        if (
          !event.defaultPrevented &&
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
            event.key,
          )
        )
          this.beginMapInteraction();
      },
      true,
    );
    host.addEventListener("pointerdown", (event) => {
      if (
        event.pointerType === "mouse" &&
        event.target === this.renderer.domElement
      )
        host.focus({ preventScroll: true });
    });
    configureMapTouchControls(this.controls, this.plan);
    this.touchRotation = bindMapTouchRotation(this.controls);
    this.controls.addEventListener("start", () => this.beginMapInteraction());
    this.controls.addEventListener("change", () => {
      this.invalidate();
      this.updateLocationPickPreview();
    });
    this.hemisphere = new THREE.HemisphereLight(0xf8fbff, 0xa7adb5, 1.9);
    this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight(0xfff7ed, 2.2);
    this.sun.position.set(-150, 240, 130);
    this.sun.castShadow = false;
    this.scene.add(this.sun, this.sun.target);
    this.model = new THREE.Group();
    this.context = new THREE.Group();
    this.selection = new THREE.Group();
    this.hover = new THREE.Group();
    this.scene.add(this.model, this.context, this.selection, this.hover);
    this.ground = createCampusGround();
    this.scene.add(this.ground);
    this.labelLayer = document.createElement("div");
    this.labelLayer.className = "map-labels";
    host.append(this.labelLayer);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.mapTapActions = bindMapTapActions(
      host,
      (e, label) => {
        if (this.locationPicking) {
          this.callbacks.onPickTap?.(e);
          this.updateLocationPickPreview({ force: true });
          return;
        }
        const revealed = this.callbacks.onMapTap?.();
        if (revealed && !label?.classList.contains("stair-action")) return;
        if (label?.isConnected) {
          label.click();
          return;
        }
        const hit = this.hit(e);
        if (hit?.routeFloor) this.callbacks.onRouteFloor?.(hit.routeFloor);
        else if (hit?.room) this.callbacks.onRoom?.(hit.room);
        else if (hit?.building) this.callbacks.onBuilding?.(hit.building);
        else this.callbacks.onEmpty?.();
      },
      {
        dragZoomEnabled: () => this.oneFingerZoom,
        canZoomAt: (event, label) =>
          !this.locationPicking &&
          !this.placeMap?.active &&
          (label
            ? !label.classList.contains("stair-action")
            : !this.hit(event)?.routeFloor),
        startQuickZoom: (event, allowDrag) =>
          this.touchRotation.startQuickZoom(event, allowDrag),
        zoomTap: (event) => this.touchRotation.zoomTap(event),
      },
    );
    host.addEventListener("pointermove", (e) => {
      if (
        this.cleanMap ||
        this.locationPicking ||
        e.buttons ||
        e.pointerType === "touch"
      )
        return;
      this.mouseEvent = e;
      this.renderLifecycle?.requestFrame();
    });
    host.addEventListener("pointerleave", () => {
      this.mouseEvent = null;
      this.showHover(null);
    });
    // Text scaling can change a badge's intrinsic width without resizing the map.
    const fontProbe = document.createElement("span");
    fontProbe.className = "map-label-font-probe";
    fontProbe.textContent = "Г-213 Туалет Ж";
    fontProbe.setAttribute("aria-hidden", "true");
    host.append(fontProbe);
    this.labelMetricVersion = 0;
    document.fonts?.addEventListener("loadingdone", () => {
      this.labelMetricVersion++;
      this.invalidate();
    });
    this.labelObstacles = [...document.querySelectorAll(LABEL_OBSTACLES)];
    this.resizeObserver = new ResizeObserver((entries) => {
      if (entries.some(({ target }) => target === fontProbe))
        this.labelMetricVersion++;
      if (entries.some(({ target }) => target === host)) this.syncViewport();
      else this.invalidate();
    });
    this.resizeObserver.observe(host);
    this.resizeObserver.observe(fontProbe);
    for (const element of this.labelObstacles)
      this.resizeObserver.observe(element);
    // Moving the window between monitors can change pixel density without
    // changing its CSS size, in which case ResizeObserver has nothing to report.
    const watchPixelRatio = () => {
      window
        .matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
        .addEventListener(
          "change",
          () => {
            watchPixelRatio();
            this.resize();
          },
          { once: true },
        );
    };
    watchPixelRatio();
    this.startRendering();
  }
  startRendering(options = {}) {
    this.renderLifecycle?.dispose();
    this.renderPausedAt ??= performance.now();
    this.renderLifecycle = createRenderLifecycle({
      frameRate: this.frameRateLimit,
      ...options,
      render: (time) => this.animate(time),
      onPause: () => {
        this.adaptiveQuality?.suspend();
        this.renderPausedAt = performance.now();
        this.mouseEvent = null;
      },
      onResume: () => {
        if (this.renderPausedAt != null)
          this.winterPausedMs =
            (this.winterPausedMs || 0) +
            performance.now() -
            this.renderPausedAt;
        if (this.transition && this.renderPausedAt != null) {
          // Preserve the camera transition's progress across time in background.
          this.transition.start +=
            performance.now() -
            Math.max(this.transition.start, this.renderPausedAt);
        }
        this.renderPausedAt = null;
        this.resize();
        this.invalidate(true);
      },
    });
  }
  invalidate(shadows = false) {
    this.dirty = true;
    if (shadows) this.renderer.shadowMap.needsUpdate = true;
    this.renderLifecycle?.requestFrame();
  }
  setFrameRate(fps, { automatic = false } = {}) {
    this.automaticFrameRate = automatic;
    if (!Number.isFinite(fps) || fps < 1 || fps > 240) fps = 60;
    if (fps === this.frameRateLimit) return;
    this.frameRateLimit = fps;
    this.renderLifecycle?.setFrameRate(fps);
    this.invalidate();
  }
  setNavigationMode(active) {
    const next = this.interfaceVariant === "next" && Boolean(active);
    if (next === this.navigationMode) return;
    this.navigationMode = next;
    this.applyNavigationStyle();
    this.invalidate();
  }
  applyNavigationStyle() {
    setWalkwayHeight(this.navigationWalls, Boolean(this.route));
    if (this.interfaceVariant !== "next") return;
    styleNavigationWalls(
      this.navigationWalls,
      Boolean(
        this.navigationMode &&
          this.mode === "floor" &&
          !this.plan &&
          !this.stackDisplay,
      ),
    );
  }
  setCleanMap(enabled) {
    const cleanMap = Boolean(enabled);
    if (cleanMap === this.cleanMap) return;
    this.cleanMap = cleanMap;
    if (cleanMap) {
      this.mouseEvent = null;
      this.showHover(null);
    }
    this.invalidate();
  }
  syncViewport() {
    // Both window.resize and ResizeObserver can report the same turn.
    // Fit once, after the controls have adopted their new positions.
    const bounds = this.host.getBoundingClientRect();
    if (
      bounds.width === this.viewportWidth &&
      bounds.height === this.viewportHeight
    )
      return;
    this.labelMetricVersion++;
    this.resize(bounds);
  }
  resize({ width, height } = this.host.getBoundingClientRect()) {
    if (!width || !height) return;
    const previousWidth = this.viewportWidth;
    const previousHeight = this.viewportHeight;
    this.viewportWidth = width;
    this.viewportHeight = height;
    this.qualityProfile = this.renderQuality();
    const ratio = this.qualityProfile.pixelRatio;
    if (
      previousWidth !== width ||
      previousHeight !== height ||
      this.renderer.getPixelRatio() !== ratio
    )
      this.renderer.setDrawingBufferSize(width, height, ratio);
    const aspect = width / height;
    this.perspectiveCamera.aspect = aspect;
    this.perspectiveCamera.updateProjectionMatrix();
    const half = (this.planCamera.top - this.planCamera.bottom) / 2;
    this.planCamera.left = -half * aspect;
    this.planCamera.right = half * aspect;
    this.planCamera.updateProjectionMatrix();
    // Keyboard/browser bars change the height without navigation intent.
    // After a manual pan/pinch, even rotation must keep the chosen camera.
    const widthChanged = previousWidth != null && previousWidth !== width;
    // At low frame rates the previous projection can survive one paint
    // underneath the new card. Do not leave those stale buttons tappable.
    if (widthChanged && this.labelLayer?.style)
      this.labelLayer.style.visibility = "hidden";
    const refitApproach = this.streetApproach && previousHeight !== height;
    if (this.placeMap?.active) {
      // The window resize event can precede this observer. Fit with the
      // new camera aspect, and include the category toolbar in the padding.
      this.placeMap.fit();
    } else if (
      this.lastBounds &&
      (widthChanged || refitApproach) &&
      !this.manualCamera
    ) {
      this.fit(
        this.lastBounds,
        false,
        this.callbacks?.getResizePadding?.() ?? this.lastFitPadding,
        this.lastFitOptions,
      );
    } else {
      this.updateZoomLimits(this.cameraViewDistance());
    }
    this.updateLocationPickPreview({ force: true });
    this.invalidate();
  }
  beginMapInteraction() {
    this.buttonZoomOrigin = null;
    this.manualCamera = true;
    this.routeCameraPaused = true;
    this.transition = null;
    this.userLocationFollowPath = false;
    this.callbacks?.onMapInteraction?.();
  }
  floorFocusPoint(padding = {}, { maxSpan = Infinity } = {}) {
    if (this.mode !== "floor") return null;
    const width = this.host.clientWidth,
      height = this.host.clientHeight;
    if (!width || !height) return null;
    const left = Math.min(width - 1, Math.max(0, padding.left || 0));
    const right = Math.min(width - left - 1, Math.max(0, padding.right || 0));
    const top = Math.min(height - 1, Math.max(0, padding.top || 0));
    const bottom = Math.min(height - top - 1, Math.max(0, padding.bottom || 0));
    const pointer = new THREE.Vector2(
      (left - right) / width,
      (bottom - top) / height,
    );
    const raycaster = new THREE.Raycaster();
    this.camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, this.camera);
    const point = raycaster.ray.intersectPlane(
      new THREE.Plane(UP_AXIS, 0),
      new THREE.Vector3(),
    );
    if (!point) return null;
    // At wide scales a camera centred on the campus is not inspecting a wing.
    const span = this.camera.isOrthographicCamera
      ? (this.camera.top - this.camera.bottom) / this.camera.zoom
      : 2 *
        point.distanceTo(this.camera.position) *
        this.cameraHalfFovTangent();
    return span <= maxSpan ? [point.x, point.z] : null;
  }
  setProjection(plan, { fit = false, rebuild = true, initial = false } = {}) {
    if (rebuild && plan && (this.routeOverview || this.buildingOverview))
      this.setRouteOverview(false);
    if (plan === this.plan) return;
    this.buttonZoomOrigin = null;
    this.transition = null;
    const target = this.controls.target.clone(),
      distance = this.cameraViewDistance();
    if (plan) {
      // When a link opens the plan directly, no 3D view has been framed yet.
      // Give the first 3D toggle a normal tilt instead of a top-down offset.
      this.lastPerspectiveOffset = initial
        ? new THREE.Vector3(0, 1.3, 1)
        : this.camera.position.clone().sub(target);
      // Keep the bearing when switching projection, including a touch twist.
      // A flat plan rotates through its up vector rather than camera tilt.
      const bearing = this.lastPerspectiveOffset.clone().setY(0);
      if (bearing.lengthSq() > 1e-8)
        this.planCamera.up.copy(bearing.normalize().negate());
      const half = distance * this.cameraHalfFovTangent();
      this.planCamera.top = half;
      this.planCamera.bottom = -half;
      this.planCamera.left = -half * this.perspectiveCamera.aspect;
      this.planCamera.right = half * this.perspectiveCamera.aspect;
      this.planCamera.zoom = 1;
      this.planCamera.position
        .copy(target)
        .addScaledVector(UP_AXIS, PLAN_ALTITUDE);
      this.planCamera.lookAt(target);
      this.planCamera.updateProjectionMatrix();
      this.camera = this.planCamera;
    } else {
      const direction = (
        this.lastPerspectiveOffset || new THREE.Vector3(0.35, 0.9, 1)
      )
        .clone()
        .normalize();
      const horizontal = Math.hypot(direction.x, direction.z);
      const bearing = this.planCamera.up.clone().setY(0).normalize();
      if (bearing.lengthSq() > 0) {
        direction.x = -bearing.x * horizontal;
        direction.z = -bearing.z * horizontal;
      }
      this.perspectiveCamera.position
        .copy(target)
        .addScaledVector(direction, distance);
      this.camera = this.perspectiveCamera;
    }
    this.plan = plan;
    this.controls.object = this.camera;
    this.controls.enableRotate = !plan;
    this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    configureMapTouchControls(this.controls, plan);
    this.controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    if (this.locationPicking) this.configureLocationPickingControls();
    // Lock the plan even when switching during a damped drag. Disabling input
    // alone would leave OrbitControls' existing rotation momentum active.
    this.controls.minPolarAngle = plan ? 0.000001 : 0;
    this.controls.maxPolarAngle = plan ? 0.000001 : Math.PI / 2 - 0.04;
    this.controls.target.copy(target);
    this.updateZoomLimits(distance);
    this.controls.update();
    if (this.renderer) this.applyProjectionStyle();
    if (rebuild && this.campus) {
      const selected = this.selectedRoom;
      if (this.floor) {
        this.setFloor(this.floor, this.building, { fit: false });
        if (selected) this.selectRoom(selected, { focus: false });
      } else {
        this.setOverview(this.building, { fit: false });
      }
    }
    if (fit)
      this.fit(this.lastBounds, true, this.lastFitPadding, this.lastFitOptions);
    this.invalidate();
  }
  setAssumptions(a) {
    this.floorHeight = a.floorHeight;
    this.wallHeight = a.wallHeight;
    this.assumptions = a;
  }
  setExterior(
    data,
    style = {},
    hall = null,
    special = null,
    roads = [],
    grounds = null,
  ) {
    this.discardMapViews();
    this.specialExterior = special;
    this.entranceHall = hall;
    this.exteriorStyle = style;
    this.exteriorData = data.campuses;
    this.exteriorRoads = roads;
    this.campusGrounds = grounds;
  }
  streetView() {
    this.setProjection(false);
    if (this.mode !== "overview") this.setOverview();
    const arrival = campusArrivals[this.campus.id];
    if (!arrival) return;
    const [dx, dy, dz] = arrival.direction;
    this.streetApproach = true;
    this.fit(arrival.outside, true, null, {
      direction: [dx, this.perspectiveCamera.aspect < 0.82 ? 0.29 : dy, dz],
      verticalBounds: [0, arrival.height],
      ...arrival.approach,
    });
  }
  setCampus(campus, floors, { deferOverview = false } = {}) {
    this.discardMapViews();
    this.floorDisplay = null;
    this.floorDisplayCache = [];
    this.buildingPointsCache = new WeakMap();
    this.clearRoute({ rebuild: false });
    this.campus = campus;
    this.floors = floors;
    this.buildingCenters = {};
    for (const f of floors)
      for (const p of f.polygons || []) {
        if (!p.building || !p.center) continue;
        (this.buildingCenters[p.building] ??= []).push(p.center);
      }
    for (const [b, ps] of Object.entries(this.buildingCenters)) {
      this.buildingCenters[b] = [
        ps.reduce((s, p) => s + p[0], 0) / ps.length,
        ps.reduce((s, p) => s + p[1], 0) / ps.length,
      ];
    }
    if (deferOverview) {
      this.clear();
      this.mode = "overview";
      this.floor = this.building = null;
      this.streetApproach = false;
    } else this.setOverview();
  }
  setUserLocation(location) {
    clearTimeout(this.userLocationExpiryTimer);
    this.userLocation = location || null;
    if (!location) {
      this.userLocationFollowAnchor = null;
      this.userLocationFollowContext = null;
      this.userLocationFollowPath = false;
    }
    if (location?.source === "gps") {
      const expiresAt = Math.min(
        location.expiresAt ?? location.timestamp + GPS_MAX_AGE_MS,
        location.correction?.expiresAt ?? Infinity,
      );
      const remaining = expiresAt - Date.now();
      if (remaining > 0)
        this.userLocationExpiryTimer = setTimeout(
          () => this.refreshUserLocation(),
          remaining + 10,
        );
    }
    this.refreshUserLocation();
  }
  setUserHeading(heading) {
    clearTimeout(this.userHeadingExpiryTimer);
    this.userHeading = heading || null;
    const presentation = presentUserHeading(
      this.userHeading,
      this.userLocation,
    );
    this.navigationBearing =
      presentation && (presentation.accuracyDegrees ?? 0) <= 35
        ? Math.atan2(-presentation.vector[0], -presentation.vector[1])
        : null;
    const remaining = heading?.timestamp + USER_HEADING_MAX_AGE_MS - Date.now();
    if (remaining > 0)
      this.userHeadingExpiryTimer = setTimeout(() => {
        this.updateUserHeading();
        this.updateUserLocationOverlay();
        this.invalidate();
      }, remaining + 10);
    this.updateUserHeading();
    this.updateUserLocationOverlay();
    this.invalidate();
  }
  setHeadingFollow(enabled) {
    if (this.headingFollowEnabled === enabled) return;
    this.headingFollowEnabled = enabled;
    this.lastHeadingFrame = null;
    this.invalidate();
  }
  updateNavigationHeading(time) {
    const routeCamera = Boolean(this.callbacks.shouldFollowRouteCamera?.());
    if (
      this.routeCameraPaused ||
      (!routeCamera && !this.headingFollowEnabled) ||
      this.mode !== "floor" ||
      this.stackDisplay ||
      this.locationPicking ||
      this.routePreviewProgress ||
      this.userLocationLayer?.userData.presentation?.stale ||
      this.userLocationLayer?.userData.presentation?.routeHeld ||
      (!routeCamera && !this.callbacks.shouldFollowHeading?.())
    ) {
      this.lastHeadingFrame = null;
      return;
    }
    const bearing =
      routeCamera || this.callbacks.shouldFollowRouteLine?.()
        ? this.routeLocationBearing()
        : Date.now() - this.userHeading?.timestamp <= USER_HEADING_MAX_AGE_MS
          ? this.navigationBearing
          : null;
    if (bearing == null) {
      this.lastHeadingFrame = null;
      return;
    }
    if (
      routeCamera &&
      this.userLocationLayer?.visible &&
      this.routeCameraFollowContext !== this.locationFollowContextKey()
    )
      this.focusUserLocation();

    const target = this.controls.target;
    const current = this.plan
      ? Math.atan2(-this.camera.up.x, -this.camera.up.z)
      : Math.atan2(
          this.camera.position.x - target.x,
          this.camera.position.z - target.z,
        );
    const elapsed = THREE.MathUtils.clamp(
      time - (this.lastHeadingFrame ?? time - 16),
      0,
      50,
    );
    this.lastHeadingFrame = time;
    const difference = bearing - current;
    const shortest = Math.atan2(Math.sin(difference), Math.cos(difference));
    if (Math.abs(shortest) < HEADING_DEADBAND) {
      this.lastHeadingFrame = null;
      return;
    }
    let turn = this.reducedMotion
      ? shortest
      : shortest * -Math.expm1(-elapsed / (routeCamera ? 350 : 190));
    if (routeCamera && !this.reducedMotion) {
      const maxTurn = (elapsed * Math.PI * 2) / 3000;
      turn = THREE.MathUtils.clamp(turn, -maxTurn, maxTurn);
    }
    const marker = this.userLocationLayer;
    // Rotate around the visible position, so the marker stays in the same part
    // of the screen even when the route dock shifts the camera framing.
    const pivot =
      marker?.visible && !marker.userData.presentation?.stale
        ? marker.position
        : target.clone();
    const rotate = (point) =>
      point.sub(pivot).applyAxisAngle(UP_AXIS, turn).add(pivot);
    rotate(this.camera.position);
    rotate(target);
    if (this.transition) {
      rotate(this.transition.from);
      rotate(this.transition.to);
      rotate(this.transition.fromTarget);
      rotate(this.transition.toTarget);
    }
    if (this.plan) this.camera.up.applyAxisAngle(UP_AXIS, turn);
    this.invalidate();
    return true;
  }
  routeLocationBearing() {
    const fix = this.routeLocationFix;
    if (!["tracking", "wrong-way"].includes(fix?.status) || fix.held)
      return null;
    const distance = this.routeLocationMotion?.distance ?? fix.distance;
    return (
      sampleRouteCamera(fix.path.points, distance, fix.travelDirection)
        ?.bearing ?? null
    );
  }
  updateUserHeading() {
    const layer = this.userLocationLayer;
    if (!layer) return;
    const presentation =
      !layer.userData.presentation?.stale &&
      presentUserHeading(this.userHeading, this.userLocation);
    let arrow = layer.userData.heading;
    if (!presentation || !layer.visible) {
      if (arrow) arrow.visible = false;
      layer.userData.headingPresentation = null;
      return;
    }
    if (!arrow || arrow.parent !== layer) {
      arrow = new THREE.Group();
      arrow.name = "phone-facing-heading";
      const geometry = (points) => {
        const shape = new THREE.BufferGeometry();
        shape.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(points.flat(), 3),
        );
        return shape;
      };
      const cone = new THREE.Mesh(
        geometry([
          [0, 0.04, 0],
          [-2.6, 0.04, -6],
          [2.6, 0.04, -6],
        ]),
        new THREE.MeshBasicMaterial({
          color: 0x2585ff,
          transparent: true,
          opacity: 0.18,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      cone.renderOrder = 31;
      const pointer = new THREE.Mesh(
        geometry([
          [0, 0.06, -3.3],
          [-1.05, 0.06, -1.25],
          [0, 0.06, -1.85],
          [0, 0.06, -3.3],
          [0, 0.06, -1.85],
          [1.05, 0.06, -1.25],
        ]),
        new THREE.MeshBasicMaterial({
          color: 0x1769d2,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      pointer.renderOrder = 33;
      arrow.add(cone, pointer);
      arrow.userData.cone = cone;
      layer.add(arrow);
      layer.userData.heading = arrow;
    }
    arrow.visible = true;
    arrow.rotation.y = Math.atan2(
      -presentation.vector[0],
      -presentation.vector[1],
    );
    arrow.userData.cone.scale.x = THREE.MathUtils.clamp(
      (presentation.accuracyDegrees ?? 30) / 30,
      0.5,
      2.5,
    );
    layer.userData.headingPresentation = presentation;
    this.updateUserLocationScale();
  }
  refreshUserLocation() {
    // Stack builders inherit this scene. Their temporary floor rebuilds must
    // never own, hide or dispose either real location marker.
    if (this.stackDisplay) return;
    const match =
      this.mode === "floor" && !this.locationPicking
        ? this.callbacks?.getRouteLocationMatch?.(this.userLocation)
        : null;
    const path = match
      ? this.routeLayer?.paths?.find(
          (item) => item.sourceSegmentIndex === match.sourceSegmentIndex,
        )
      : null;
    const routePosition = path
      ? nearestRouteLinePosition(
          path.points,
          match.point,
          match.matchedDistance,
        )
      : null;
    if (!routePosition) {
      if (this.routeLocationFix && this.callbacks.shouldFollowRouteCamera?.()) {
        this.transition = null;
        this.lastHeadingFrame = null;
      }
      this.routeLocationFix = this.routeLocationMotion = null;
      this.userLocationFollowPath = false;
      this.refreshLocationMarker(this.userLocation);
      return;
    }
    const previous = this.routeLocationFix;
    const held = match.held === true;
    if (held && this.callbacks.shouldFollowRouteCamera?.()) {
      this.transition = null;
      this.lastHeadingFrame = null;
    }
    const timestamp = this.userLocation.timestamp;
    const floorId = this.floor?.id;
    const samePath =
      previous?.path === path &&
      previous.floorId === floorId &&
      previous.layer === this.routeLayer;
    const elapsed = timestamp - previous?.timestamp;
    const from = this.routeLocationMotion?.distance ?? previous?.distance;
    const delta = Math.abs(routePosition.distance - from);
    // The tracker confirms reverse walking against stable progress and its
    // accuracy-aware deadband. A displayed point may wobble several metres
    // while standing still, so its local extrema cannot establish direction.
    const travelDirection = held
      ? (previous?.travelDirection ?? 1)
      : match.status === "wrong-way"
        ? -1
        : match.status === "tracking"
          ? 1
          : (previous?.travelDirection ?? 1);
    // A held route point is old evidence, not another live GPS fix. Stop any
    // pending movement immediately and never animate across the uncertain gap.
    if (held || previous?.held || this.reducedMotion || !samePath)
      this.routeLocationMotion = null;
    else if (elapsed > 0) {
      // Move only between successive nearby fixes on the same visible line.
      this.routeLocationMotion =
        delta >= 0.04 && delta <= 12
          ? {
              path,
              floorId,
              layer: this.routeLayer,
              start: performance.now(),
              duration: THREE.MathUtils.clamp(elapsed * 0.8, 180, 650),
              from,
              to: routePosition.distance,
              distance: from,
            }
          : null;
    } else if (previous.distance !== routePosition.distance) {
      this.routeLocationMotion = null;
    }
    this.routeLocationFix = {
      path,
      floorId,
      layer: this.routeLayer,
      timestamp,
      distance: routePosition.distance,
      status: match.status,
      held,
      travelDirection,
      confirmedAt: match.confirmedAt,
      expiresAt: match.expiresAt,
    };
    if (held) this.userLocationFollowPath = false;
    this.refreshLocationMarker(
      {
        ...this.userLocation,
        point: routePosition.point,
        routeMatched: true,
        routeHeld: held,
        routeConfirmedAt: match.confirmedAt,
        routeHoldExpiresAt: match.expiresAt,
      },
      this.routeLocationMotion
        ? routeLinePointAtDistance(
            path.points,
            this.routeLocationMotion.distance,
          )
        : routePosition.point,
    );
  }
  updateRouteLocationMotion(time) {
    const motion = this.routeLocationMotion;
    const layer = this.userLocationLayer;
    if (!motion) return false;
    if (
      this.routeLayer !== motion.layer ||
      this.mode !== "floor" ||
      this.floor?.id !== motion.floorId ||
      this.locationPicking
    ) {
      this.routeLocationMotion = null;
      this.refreshUserLocation();
      return false;
    }
    if (!layer?.visible || layer.userData.presentation?.routeHeld) {
      this.routeLocationMotion = null;
      return false;
    }
    const t = this.reducedMotion
      ? 1
      : THREE.MathUtils.clamp((time - motion.start) / motion.duration, 0, 1);
    motion.distance = THREE.MathUtils.lerp(
      motion.from,
      motion.to,
      1 - (1 - t) ** 3,
    );
    const [x, z] = routeLinePointAtDistance(
      motion.path.points,
      motion.distance,
    );
    layer.position.x = x;
    layer.position.z = z;
    if (this.locationFloor?.kVestibule)
      layer.position.y = layer.userData.presentation.y + kOffset(this, [x, z]);
    if (
      this.userLocationFollowPath &&
      !this.routeCameraPaused &&
      !this.routePreviewProgress &&
      this.callbacks?.shouldFollowUserLocation?.() !== false &&
      this.userLocationFollowContext === this.locationFollowContextKey()
    )
      this.translateFollowCamera(layer.position, false);
    if (layer.userData.accuracyCircle) {
      const [rawX, rawZ] = this.userLocation.point;
      layer.userData.accuracyCircle.position.set(rawX - x, 0, rawZ - z);
    }
    this.dirty = true;
    if (t === 1) this.routeLocationMotion = null;
    return t < 1;
  }
  refreshLocationMarker(location, displayPoint = location?.point) {
    const prefix = "userLocation";
    this.invalidate();
    const layer = this[`${prefix}Layer`];
    if (this[`${prefix}Overlay`]) this[`${prefix}Overlay`].hidden = true;
    if (layer) {
      cleanup(layer);
      layer.visible = false;
    }
    const companion = this.sportsCompanion?.floor?.footprints.some((p) =>
      pointInLocationPolygon(displayPoint, p),
    )
      ? this.sportsCompanion
      : null;
    const presentation = presentLocationOnMap(location, {
      campusId: this.campus?.id,
      mode: this.mode,
      floor: companion?.floor || this.floor,
      floors: this.floors,
      stages: this.routeStages,
    });
    if (!this.scene || !presentation) return;
    if (companion) presentation.y += companion.height;
    const gps = location.source === "gps";
    const group = layer || new THREE.Group();
    if (!layer) {
      this[`${prefix}Layer`] = group;
      group.name = "current-user-location";
      this.scene.add(group);
    }
    group.userData.role = gps
      ? presentation.floorState === "unknown"
        ? "gps-location-floor-unknown"
        : "gps-user-location"
      : "manual-user-location";
    group.userData.location = location;
    group.userData.presentation = presentation;
    const [dx, dz] = presentation.stageOffset || [0, 0];
    group.position.set(
      displayPoint[0] + dx,
      presentation.y + kOffset(this, displayPoint),
      displayPoint[1] + dz,
    );
    group.userData.accuracyCircle = null;
    const color = presentation.stale ? 0x8997a7 : 0x2585ff;
    if (gps && Number.isFinite(location.accuracyRadiusMap)) {
      const circle = new THREE.Mesh(
        new THREE.CircleGeometry(Math.max(0.5, location.accuracyRadiusMap), 64),
        new THREE.MeshBasicMaterial({
          color,
          opacity: presentation.stale ? 0.08 : 0.16,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      circle.name = "gps-provider-accuracy";
      circle.rotation.x = -Math.PI / 2;
      if (location.routeMatched) {
        const [rawX, rawZ] = this.userLocation.point;
        circle.position.set(rawX - displayPoint[0], 0, rawZ - displayPoint[1]);
      }
      circle.renderOrder = 30;
      group.add(circle);
      group.userData.accuracyCircle = circle;
    }
    const dot = new THREE.Group();
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(1, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        opacity: presentation.stale ? 0.6 : 1,
        transparent: presentation.stale,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const center = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 32),
      new THREE.MeshBasicMaterial({
        color,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    halo.rotation.x = center.rotation.x = -Math.PI / 2;
    center.position.y = 0.02;
    halo.renderOrder = 31;
    center.renderOrder = 32;
    dot.add(halo, center);
    group.add(dot);
    group.userData.dot = dot;
    group.visible = true;
    this.updateUserHeading();
    this.updateUserLocationScale();
    this.updateLocationOverlay();
    this.invalidate();
  }
  updateUserLocationOverlay() {
    return this.updateLocationOverlay();
  }
  updateLocationOverlay() {
    const prefix = "userLocation";
    const layer = this[`${prefix}Layer`];
    const width = this.host.clientWidth,
      height = this.host.clientHeight;
    if (
      !layer?.visible ||
      this.stackDisplay ||
      !this.camera ||
      !width ||
      !height
    ) {
      if (this[`${prefix}Overlay`]) this[`${prefix}Overlay`].hidden = true;
      return null;
    }
    const projected = layer.position.clone().project(this.camera);
    const x = (projected.x * 0.5 + 0.5) * width,
      y = (-projected.y * 0.5 + 0.5) * height;
    const visible =
      projected.z > -1 &&
      projected.z < 1 &&
      x > 8 &&
      x < width - 8 &&
      y > 8 &&
      y < height - 8;
    const location = layer.userData.location;
    const presentation = layer.userData.presentation;
    const label = presentation.label;
    const hasHeading = Boolean(layer.userData.headingPresentation);
    const w = Math.max(hasHeading ? 84 : 64, label.length * 7 + 18);
    const gap = hasHeading ? 48 : 14;
    // The usual caption sits above the dot. On a short walk the next
    // door can fall directly under it. Flip only the text, never the fix
    // or the projected route, and reserve its new side for other labels.
    let below = false;
    if (
      visible &&
      !this.routeOverview &&
      this.routeLayer?.markers?.length &&
      y + gap + 33 < height
    ) {
      const v = new THREE.Vector3();
      let aboveBlocked = false,
        belowBlocked = false;
      for (const pin of this.routeLayer.markers) {
        if (!pin.visible) continue;
        pin.getWorldPosition(v).project(this.camera);
        if (
          Math.abs(v.z) >= 1 ||
          Math.abs(((v.x + 1) * width) / 2 - x) > w / 2 + 13
        )
          continue;
        const dy = ((1 - v.y) * height) / 2 - y;
        if (Math.abs(dy) < gap - 10 || Math.abs(dy) > gap + 39) continue;
        if (dy < 0) aboveBlocked = true;
        else belowBlocked = true;
      }
      below = aboveBlocked && !belowBlocked;
    }
    let overlay = this[`${prefix}Overlay`];
    if (!overlay && globalThis.document?.createElement && this.host.append) {
      overlay = document.createElement("div");
      overlay.className = "user-location-marker";
      overlay.setAttribute("role", "img");
      const dot = document.createElement("span");
      dot.className = "user-location-dot";
      const caption = document.createElement("span");
      caption.className = "user-location-label";
      overlay.append(dot, caption);
      this[`${prefix}Overlay`] = overlay;
      this[`${prefix}Caption`] = caption;
      this.host.append(overlay);
    }
    if (overlay) {
      overlay.hidden = !visible;
      overlay.dataset.source = location.source;
      overlay.dataset.floorState = presentation.floorState;
      overlay.dataset.projection = String(presentation.projection);
      overlay.dataset.stale = String(presentation.stale);
      overlay.dataset.routeHeld = String(presentation.routeHeld);
      overlay.dataset.heading = String(hasHeading);
      overlay.style.opacity = presentation.stale ? "0.65" : "1";
      overlay.style.transform = `translate(${x}px,${y}px)`;
      overlay.setAttribute(
        "aria-label",
        [
          label,
          layer.userData.headingPresentation?.label,
          presentation.floorState === "unknown"
            ? "этаж не определён автоматически"
            : null,
          presentation.projection ? "проекция на видимый уровень карты" : null,
          location.source === "gps"
            ? "привязка карты приблизительная"
            : "точка указана вручную",
        ]
          .filter(Boolean)
          .join(", "),
      );
      this[`${prefix}Caption`].textContent = label;
      // Leave the phone-facing arrow visible when it points toward the label.
      const style = this[`${prefix}Caption`].style;
      style.bottom = below ? "auto" : gap + "px";
      style.top = below ? gap + "px" : "auto";
    }
    if (!visible) return null;
    // Actual projected pixels reserve space ahead of room and route labels.
    return {
      x,
      y: y + (below ? 1 : -1) * (hasHeading ? 24 : 13),
      w,
      h: hasHeading ? 120 : 48,
    };
  }
  updateUserLocationScale() {
    for (const layer of [this.userLocationLayer]) {
      if (!layer?.visible || !layer.userData.dot || !this.camera) continue;
      const height = Math.max(1, this.host.clientHeight);
      const unitsPerPixel = this.camera.isOrthographicCamera
        ? (this.camera.top - this.camera.bottom) / this.camera.zoom / height
        : (2 *
            this.camera.position.distanceTo(layer.position) *
            Math.tan((this.camera.fov * Math.PI) / 360)) /
          height;
      layer.userData.dot.scale.setScalar(Math.max(0.04, unitsPerPixel * 7));
      if (layer.userData.heading)
        layer.userData.heading.scale.setScalar(
          Math.max(0.04, unitsPerPixel * 7),
        );
    }
  }
  focusUserLocation({ padding } = {}) {
    this.refreshUserLocation();
    if (!this.userLocationLayer?.visible) return false;
    this.routeCameraPaused = false;
    const marker = this.userLocationLayer;
    const { y } = marker.position;
    const [x, z] = this.routeLocationFix
      ? [marker.position.x, marker.position.z]
      : marker.userData.location.point;
    const radius = 12;
    const routeCamera = Boolean(
      this.callbacks.shouldFollowRouteCamera?.() &&
        !this.routePreviewProgress &&
        !marker.userData.presentation?.stale &&
        this.routeLocationBearing() != null,
    );
    const currentBearing = !routeCamera
      ? 0
      : this.plan
        ? Math.atan2(-this.camera.up.x, -this.camera.up.z)
        : Math.atan2(
            this.camera.position.x - this.controls.target.x,
            this.camera.position.z - this.controls.target.z,
          );
    padding ??= this.callbacks.getViewportPadding?.();
    const viewDistance =
      routeCamera && this.routeCameraFollowContext
        ? this.cameraViewDistance()
        : null;
    // At close zoom a fixed 3 m of look-ahead can put the marker below
    // the card. Reserve at most a fifth of the unobstructed map height.
    const usableY = Math.max(
      0.25,
      1 -
        ((padding?.top || 0) + (padding?.bottom || 0)) /
          (this.host?.clientHeight || 800),
    );
    const lead = viewDistance
      ? Math.min(3, 0.4 * viewDistance * this.cameraHalfFovTangent() * usableY)
      : 3;
    const [leadX, leadZ] = routeCamera
      ? [-Math.sin(currentBearing) * lead, -Math.cos(currentBearing) * lead]
      : navigationLookAhead({
          enabled:
            !this.callbacks.shouldFollowRouteCamera?.() &&
            this.navigationMode &&
            !marker.userData.presentation?.routeHeld &&
            this.headingFollowEnabled &&
            this.callbacks?.shouldFollowHeading?.(),
          bearing: this.navigationBearing,
          headingTimestamp: this.userHeading?.timestamp,
          now: Date.now(),
          maxAge: USER_HEADING_MAX_AGE_MS,
        });
    this.fit(
      [
        x + leadX - radius,
        z + leadZ - radius,
        x + leadX + radius,
        z + leadZ + radius,
      ],
      true,
      padding,
      {
        targetY: y,
        verticalBounds: [y - 1, y + 2],
        ...(routeCamera
          ? {
              direction: [
                Math.sin(currentBearing) * Math.sin(ROUTE_CAMERA_POLAR_ANGLE),
                Math.cos(ROUTE_CAMERA_POLAR_ANGLE),
                Math.cos(currentBearing) * Math.sin(ROUTE_CAMERA_POLAR_ANGLE),
              ],
              viewDistance,
            }
          : {}),
      },
    );
    if (routeCamera)
      this.routeCameraFollowContext = this.locationFollowContextKey();
    this.userLocationFollowAnchor = new THREE.Vector3(x, y, z);
    this.userLocationFollowContext = this.locationFollowContextKey();
    this.userLocationFollowPath = Boolean(
      this.routeLocationFix && !this.routeLocationFix.held,
    );
    return true;
  }
  locationFollowContextKey() {
    return [
      this.campus?.id,
      this.mode,
      this.floor?.id,
      this.building,
      this.plan ? "2d" : "3d",
    ].join(":");
  }
  followUserLocation() {
    if (
      this.routeCameraPaused ||
      this.routePreviewProgress ||
      !this.userLocationLayer?.visible ||
      this.userLocationLayer.userData.presentation?.stale ||
      this.locationPicking
    )
      return false;
    if (
      !this.userLocationFollowAnchor ||
      !this.controls?.target ||
      this.userLocationFollowContext !== this.locationFollowContextKey()
    )
      return this.focusUserLocation();
    const marker = this.userLocationLayer;
    this.userLocationFollowPath = Boolean(this.routeLocationFix);
    if (this.userLocationFollowPath)
      return this.translateFollowCamera(marker.position, false);
    const [x, z] = marker.userData.location.point;
    return this.translateFollowCamera(
      new THREE.Vector3(x, marker.position.y, z),
    );
  }
  translateFollowCamera(anchor, animate = true) {
    const delta = anchor.clone().sub(this.userLocationFollowAnchor);
    if (delta.lengthSq() < 1e-12) return true;
    if (animate) {
      const position = (this.transition?.to || this.camera.position)
        .clone()
        .add(delta);
      const target = (this.transition?.toTarget || this.controls.target)
        .clone()
        .add(delta);
      this.moveCamera(position, target);
    } else {
      // Move with the rendered marker through bends, preserving any explicit
      // recenter tween and keeping the marker's screen position stable.
      this.camera.position.add(delta);
      this.controls.target.add(delta);
      if (this.transition)
        for (const point of [
          this.transition.from,
          this.transition.to,
          this.transition.fromTarget,
          this.transition.toTarget,
        ])
          point.add(delta);
      this.dirty = true;
    }
    if (this.lastBounds)
      this.lastBounds = this.lastBounds.map(
        (value, i) => value + (i % 2 ? delta.z : delta.x),
      );
    if (this.lastFitOptions && delta.y)
      this.lastFitOptions = {
        ...this.lastFitOptions,
        ...(Number.isFinite(this.lastFitOptions.targetY)
          ? { targetY: this.lastFitOptions.targetY + delta.y }
          : {}),
        ...(this.lastFitOptions.verticalBounds
          ? {
              verticalBounds: this.lastFitOptions.verticalBounds.map(
                (value) => value + delta.y,
              ),
            }
          : {}),
      };
    this.userLocationFollowAnchor.copy(anchor);
    return true;
  }
  configureLocationPickingControls() {
    if (!this.controls) return;
    this.controls.enableRotate = !this.plan && !this.locationPicking;
    this.controls.enableTouchRotate = !this.locationPicking;
    if (this.controls.mouseButtons)
      this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    if (this.controls.touches)
      configureMapTouchControls(this.controls, this.plan);
  }
  setLocationPicking(value) {
    const enabled = Boolean(value && this.mode === "floor");
    this.locationPicking = enabled;
    if (this.userLocationLayer?.userData.location?.routeMatched)
      this.refreshUserLocation();
    this.configureLocationPickingControls();
    if (this.host.dataset) this.host.dataset.locationPicking = String(enabled);
    if (this.labelLayer) this.labelLayer.inert = enabled;
    if (enabled) {
      this.mouseEvent = null;
      this.showHover(null);
    }
    this.host.style.cursor = "grab";
    this.lastLocationPickPreviewAt = null;
    if (enabled) this.updateLocationPickPreview({ force: true });
    else this.callbacks?.onPositionPickPreview?.(null);
    return enabled;
  }
  locationPickAnchor({ padding } = {}) {
    if (!this.locationPicking || this.mode !== "floor") return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const inset = padding || this.callbacks?.getViewportPadding?.() || {};
    const x = THREE.MathUtils.clamp(
      ((inset.left || 0) + rect.width - (inset.right || 0)) / 2,
      8,
      rect.width - 8,
    );
    const y = THREE.MathUtils.clamp(
      ((inset.top || 0) + rect.height - (inset.bottom || 0)) / 2,
      8,
      rect.height - 8,
    );
    this.host?.style?.setProperty?.("--location-pick-x", `${x}px`);
    this.host?.style?.setProperty?.("--location-pick-y", `${y}px`);
    return { clientX: rect.left + x, clientY: rect.top + y };
  }
  getCenterLocationPick(options) {
    const event = this.locationPickAnchor(options);
    return event ? this.pickUserLocation(event) : null;
  }
  projectMapPin({ floorId, point }) {
    if (this.mode !== "floor" || !point) return null;
    const height =
      floorId === this.floor?.id
        ? kOffset(this, point) + (this.locationFloor?.kVestibule ? 0.16 : 0)
        : floorId === this.sportsCompanion?.floor.id
          ? this.sportsCompanion.height
          : null;
    if (height == null) return null;
    const mark = new THREE.Vector3(point[0], height, point[1]).project(
      this.camera,
    );
    if (Math.abs(mark.z) > 1 || Math.abs(mark.x) > 1 || Math.abs(mark.y) > 1)
      return null;
    return [(mark.x + 1) * 50, (1 - mark.y) * 50];
  }
  centerPickOnTap(event, { allowBlocked = false } = {}) {
    let tap = this.pickUserLocation(event);
    if (!tap && allowBlocked) {
      const ground = this.floorPlanePoint(event);
      if (ground)
        tap = { point: [ground.x, ground.z], floorId: this.floor?.id };
    }
    const anchor = this.locationPickAnchor();
    if (!tap || !anchor) return false;
    // The reticle can initially be outside every footprint. Intersect the
    // unbounded plane for panning only. Confirmation validates the new point.
    const center = this.floorPlanePoint(
      anchor,
      tap.floorId === this.sportsCompanion?.floor.id
        ? this.sportsCompanion?.height
        : kOffset(this, tap.point),
    );
    if (!center) return false;
    const delta = new THREE.Vector3(
      tap.point[0] - center.x,
      0,
      tap.point[1] - center.z,
    );
    this.beginMapInteraction();
    this.moveCamera(
      this.camera.position.clone().add(delta),
      this.controls.target.clone().add(delta),
      false,
    );
    this.camera.updateMatrixWorld();
    return true;
  }
  updateLocationPickPreview({ force = false } = {}) {
    if (!this.locationPicking) return;
    const now = performance.now();
    if (
      !force &&
      this.lastLocationPickPreviewAt != null &&
      now - this.lastLocationPickPreviewAt < 100
    )
      return;
    this.lastLocationPickPreviewAt = now;
    this.callbacks?.onPositionPickPreview?.(this.getCenterLocationPick());
  }
  floorPlanePoint(event, height = 0) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16 - height),
      new THREE.Vector3(),
    );
  }
  pickUserLocation(event) {
    if (this.mode !== "floor" || !this.floor || !this.locationPicking)
      return null;
    const companion = this.sportsCompanion;
    if (companion) {
      const hit = this.floorPlanePoint(event, companion.height);
      if (
        hit &&
        !this.clipPlanes?.some((plane) => plane.distanceToPoint(hit) < 0)
      ) {
        const point = [hit.x, hit.z];
        const surface = pickLocationSurface(companion.floor, point, {
          cutouts: companion.cutouts,
          wallThickness: this.assumptions?.wallThickness || 0.2,
        });
        if (surface)
          return {
            point,
            floorId: companion.floor.id,
            campusId: this.campus.id,
            ...surface,
          };
      }
    }
    let hit = this.floorPlanePoint(event);
    if (
      !this.plan &&
      this.locationFloor?.kVestibule &&
      this.locationFloor.level === 1
    )
      hit = kRayHit(
        this.raycaster.ray,
        hit,
        this.floorHeight,
        this.locationFloor,
      );
    if (
      !hit ||
      this.clipPlanes?.some((plane) => plane.distanceToPoint(hit) < 0)
    )
      return null;
    const point = [hit.x, hit.z];
    const floor = this.locationFloor || this.floor;
    const surface = pickLocationSurface(floor, point, {
      building: this.building || null,
      cutouts:
        this.locationBarriers ||
        this.locationCutouts ||
        getStairWalkingBarriers(floor),
      wallThickness: this.assumptions?.wallThickness || 0.2,
    });
    if (!surface) return null;
    return {
      point,
      floorId: this.floor.id,
      campusId: this.campus.id,
      ...surface,
    };
  }

  setReducedMotion(value) {
    const reducedMotion = Boolean(value);
    if (this.reducedMotion === reducedMotion) return;
    this.reducedMotion = reducedMotion;
    if (this.controls) {
      if (this.reducedMotion && this.controls.enableDamping)
        this.touchRotation?.drainDamping();
      this.controls.enableDamping = !this.reducedMotion;
    }
    if (this.reducedMotion && this.transition) {
      this.moveCamera(this.transition.to, this.transition.toTarget, false);
      this.transition = null;
    }
    if (this.reducedMotion && this.routeLocationMotion)
      this.updateRouteLocationMotion(performance.now());
    this.invalidate();
  }
  renderQuality() {
    this.displayPixelRatio = globalThis.devicePixelRatio;
    return mapQuality(this.quality, {
      ...this.deviceQuality,
      pixelRatio: this.displayPixelRatio,
      plan: this.plan,
      adaptiveLevel: this.adaptiveQuality?.level ?? 0,
      width: this.viewportWidth,
      height: this.viewportHeight,
      maxDimension: this.renderer?.capabilities?.maxTextureSize,
    });
  }
  applyProjectionStyle() {
    this.qualityProfile = this.renderQuality();
    if (this.renderer.getPixelRatio() !== this.qualityProfile.pixelRatio)
      this.renderer.setPixelRatio(this.qualityProfile.pixelRatio);
    this.renderer.shadowMap.enabled = this.qualityProfile.shadows;
    this.sun.castShadow = false;
    const shadow = this.sun.shadow;
    const size = this.qualityProfile.shadowSize;
    if (!size || shadow.mapSize.x !== size) {
      shadow.map?.dispose();
      shadow.map = null;
      if (size) shadow.mapSize.set(size, size);
    }
    if (this.hallDetails)
      this.hallDetails.visible =
        !this.stackDisplay || this.qualityProfile.detail;
    applySceneLighting(this);
    this.renderer.domElement.setAttribute(
      "aria-label",
      this.plan
        ? "Интерактивный 2D-план кампуса"
        : "Интерактивная 3D-карта кампуса",
    );
    this.ground.visible = !this.plan;
  }
  setQuality(quality = "auto") {
    const hadDetail = this.qualityProfile.detail;
    this.quality = quality;
    this.adaptiveQuality?.reset();
    this.applyProjectionStyle();
    if (
      this.campus &&
      this.mode === "overview" &&
      hadDetail !== this.qualityProfile.detail
    )
      this.setOverview(this.building, { fit: false });
    this.invalidate(true);
    return this.qualityProfile;
  }
  refreshWinterExterior() {
    const enabled =
      this.winterTheme &&
      this.mode === "overview" &&
      !this.plan &&
      this.campus?.id === "v-78";
    const entranceEdge =
      this.facadesOn !== false
        ? this.entranceHall?.entranceFrontSegment
        : undefined;
    if (!enabled || this.winterExterior?.entranceEdge !== entranceEdge) {
      if (this.winterExterior) {
        this.winterExterior.group.removeFromParent();
        cleanup(this.winterExterior.group);
        this.winterExterior = null;
      }
    }
    if (!enabled || this.winterExterior) return;
    const floor = this.floors.find((item) => getMainEntranceApproach(item));
    if (!floor) return;
    const exterior = createWinterExterior({
      floor,
      entranceEdge,
      detail: this.qualityProfile?.detail !== false,
    });
    if (!exterior.group.children.length) return;
    exterior.entranceEdge = entranceEdge;
    exterior.updateBatches = visibleBatches(exterior.group);
    this.winterExterior = exterior;
    this.context.add(exterior.group);
  }
  setWinterCovered(covered) {
    if (covered === (this.winterCoveredAt != null)) return;
    // Work in foreground time so a trip to the app switcher with a dialog
    // open doesn't pause the clock twice. GPS and explicit redraws stay live.
    const now =
      (this.renderPausedAt ?? performance.now()) - (this.winterPausedMs || 0);
    if (covered) {
      this.winterCoveredAt = now;
      return;
    }
    this.winterPausedMs =
      (this.winterPausedMs || 0) + Math.max(0, now - this.winterCoveredAt);
    this.winterCoveredAt = null;
    if (this.winterExterior || this.gateSmoke) this.invalidate();
  }
  animatedAreaVisible(bounds, distance) {
    if (
      this.reducedMotion ||
      bounds.distanceToPoint(this.camera.position) >= distance
    )
      return false;
    const frustum = (this.winterFrustum ??= new THREE.Frustum());
    const matrix = (this.winterProjection ??= new THREE.Matrix4());
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse,
      ),
    );
    return frustum.intersectsBox(bounds);
  }
  updateGateSmoke(time) {
    const smoke = this.gateSmoke;
    if (
      !smoke ||
      this.winterCoveredAt != null ||
      this.plan ||
      this.mode !== "overview"
    )
      return false;
    const bounds = smoke.geometry.boundingBox;
    const distance = bounds.distanceToPoint(this.camera.position);
    smoke.visible = distance < 55;
    if (!smoke.visible) return false;
    const { seconds, visibility } = smoke.material.uniforms;
    visibility.value = 1 - THREE.MathUtils.smoothstep(distance, 31, 55);
    if (!this.animatedAreaVisible(bounds, 55)) return false;
    // Share redraws with the snow crew but not their animation time. Their
    // playhead stops when the alley leaves the frustum, even while the gate
    // is in view. Switching clocks there would make the smoke jump.
    const now = Math.max(0, time - (this.winterPausedMs || 0));
    const cadence =
      this.winterExterior?.lastActiveAt != null ? this.winterPlayhead : now;
    const rate = this.qualityProfile?.detail === false ? 15 : 24;
    const tick = Math.floor(((cadence + 0.75) * rate) / 1000);
    if (tick !== smoke.userData.lastTick) {
      smoke.userData.lastTick = tick;
      seconds.value = now / 1000;
      this.dirty = true;
    }
    return true;
  }
  updateWinterExterior(time) {
    if (!this.winterExterior) return false;
    if (this.winterCoveredAt != null && !this.reducedMotion) return false;
    const { bounds, update } = this.winterExterior;
    const animated = this.animatedAreaVisible(bounds, 180);
    // Distance and frustum culling pause the current pose. Only an explicit
    // reduced-motion preference should send the walkers back to their start.
    // Keep the playhead when a zoom through the roof recreates the courtyard.
    const exterior = this.winterExterior;
    const now = Math.max(0, time - (this.winterPausedMs || 0));
    if (animated) {
      this.winterPlayhead ??= now;
      if (exterior.lastActiveAt != null)
        this.winterPlayhead += Math.max(0, now - exterior.lastActiveAt);
    } else {
      this.winterPlayhead ??= 0;
    }
    exterior.lastActiveAt = animated ? now : null;
    if (update(this.winterPlayhead, Boolean(this.reducedMotion)))
      this.dirty = true;
    return animated;
  }
  applyTheme() {
    applySceneLighting(this);
    if (!this.materialColors) this.materialColors = new WeakMap();
    const dark = this.theme === "dark";
    const uniforms = this.ground?.material?.uniforms;
    if (uniforms?.exterior) {
      const outside = this.mode === "overview" && !this.plan;
      uniforms.exterior.value = outside ? 1 : 0;
      this.scene.background.set(
        dark
          ? 0x111a28
          : outside
            ? this.winterTheme
              ? 0xd4e3f3
              : 0xd9e9eb
            : 0xd5e4ef,
      );
      uniforms.baseColor.value.copy(this.scene.background);
    }
    for (const group of [this.model, this.context, this.placeBackdrop]) {
      group?.traverse((object) => {
        if (object.userData.groundsSeason === "winter")
          object.visible = Boolean(this.winterTheme);
        if (object.userData.groundsSeason === "summer")
          object.visible = !this.winterTheme;
        if (object.userData.exteriorRole === "rooftop-equipment")
          setRooftopWinter(object, Boolean(this.winterTheme));
        const snowRoof =
          this.winterTheme &&
          this.mode === "overview" &&
          !object.userData.separateSnow &&
          (object.userData.exteriorRole === "roof" ||
            object.userData.role === "roof");
        if (
          object.userData.snowSurface ||
          object.userData.exteriorRole === "snow" ||
          object.userData.exteriorRole === "roof" ||
          object.userData.role === "roof"
        )
          setSnowCover(
            object,
            Boolean(
              this.winterTheme &&
                (snowRoof ||
                  object.userData.snowSurface ||
                  object.userData.exteriorRole === "snow"),
            ),
          );
        for (const material of [].concat(object.material || [])) {
          if (!material.color) continue;
          if (!this.materialColors.has(material))
            this.materialColors.set(material, material.color.clone());
          material.color.copy(this.materialColors.get(material));
          if (snowRoof) {
            material.color.setHex(dark ? 0x9aafcb : 0xe3eef7);
          } else if (
            this.winterTheme &&
            material.userData.winterLight !== undefined
          ) {
            material.color.setHex(
              dark
                ? material.userData.winterDark
                : material.userData.winterLight,
            );
          } else if (dark && material.userData.darkColor !== undefined) {
            material.color.setHex(material.userData.darkColor);
          } else if (dark) {
            const hsl = {};
            material.color.getHSL(hsl);
            material.color.setHSL(
              0.61,
              Math.min(0.28, hsl.s + 0.09),
              0.08 + hsl.l * 0.19,
            );
          }
        }
      });
    }
  }
  setTheme(theme = "light", { winter = false } = {}) {
    this.winterTheme = winter;
    this.theme = theme === "dark" ? "dark" : "light";
    const dark = this.theme === "dark";
    this.scene.background.set(dark ? 0x111a28 : 0xd5e4ef);
    const { baseColor, gridInk } = this.ground.material.uniforms;
    baseColor.value.copy(this.scene.background);
    gridInk.value = dark ? 1 : 0;
    if (this.routeOverview || this.buildingOverview) {
      this.setRouteOverview(true, {
        focusFloorId: this.floor?.id,
        building: this.buildingOverview ? this.stackBuilding : null,
      });
      return;
    }
    this.refreshWinterExterior();
    this.applyTheme();
    this.refreshRoute();
    this.invalidate(true);
  }
  setRoute(route, { focus = true, padding, paddingBottom } = {}) {
    const hadRoute = Boolean(this.route);
    const next = route?.ok === false ? null : route;
    if (this.route !== next) {
      this.liveRouteProgress = this.routePreviewProgress = null;
      this.routeStepSelection = null;
      this.routeCameraFollowContext = null;
    }
    this.route = next;
    // A route uses an unclipped floor cutaway so inter-wing corridors remain
    // visible. Floor choice itself stays with the application controller.
    if (this.floor && (!hadRoute || !this.route || this.clipPlanes))
      this.setFloor(this.floor, this.building, { fit: false });
    else this.refreshRoute();
    if (focus) this.focusRoute({ padding, paddingBottom });
  }
  clearRoute({ rebuild = true } = {}) {
    this.routeCameraFollowContext = null;
    this.setNavigationMode(false);
    const hadRoute = Boolean(this.route);
    this.setRouteGuidance(null);
    this.route = null;
    this.liveRouteProgress = null;
    this.routePreviewProgress = null;
    this.routeStepSelection = null;
    this.refreshRoute();
    if (hadRoute && rebuild && this.floor)
      this.setFloor(this.floor, this.building, { fit: false });
    this.invalidate();
  }
  setLiveRouteProgress(sample) {
    if (!this.route && sample) return;
    this.liveRouteProgress = sample || null;
    this.refreshRouteProgress();
  }
  setRoutePreviewProgress(sample) {
    if (!this.route && sample) return;
    this.routePreviewProgress = sample || null;
    this.refreshRouteProgress();
  }
  setRouteStepSelection(sample) {
    if (!this.route && sample) return;
    this.routeStepSelection = sample || null;
    this.refreshRouteProgress();
  }
  refreshRouteProgress() {
    const displayed = this.routePreviewProgress || this.liveRouteProgress;
    const layers = this.routeOverview ? this.routeLayers : [this.routeLayer];
    let changed = false;
    for (const layer of layers || [])
      changed =
        Boolean(layer?.setProgress?.(displayed, this.routeStepSelection)) ||
        changed;
    if (changed) this.invalidate();
  }
  setRouteGuidance(
    sample,
    {
      padding,
      animate = false,
      showMarker = true,
      keepCamera = false,
      focusDestination = false,
      manualStep = false,
    } = {},
  ) {
    if (!sample) {
      this.setRoutePreviewProgress(null);
      if (this.guidanceLayer) {
        cleanup(this.guidanceLayer);
        this.guidanceLayer.removeFromParent();
      }
      this.guidanceLayer =
        this.guidanceAnchor =
        this.guidanceKey =
        this.guidanceViewport =
          null;
      this.invalidate();
      return true;
    }
    const validPoint = (point) =>
      Array.isArray(point) &&
      point.length >= 2 &&
      point.slice(0, 2).every(Number.isFinite);
    if (
      this.mode !== "floor" ||
      this.floor?.id !== sample.floorId ||
      !validPoint(sample.position) ||
      !validPoint(sample.heading) ||
      !sample.cameraPoints?.length ||
      !sample.cameraPoints.every(validPoint)
    )
      return false;
    if (!this.guidanceLayer) {
      const group = (this.guidanceLayer = new THREE.Group());
      group.name = "route-preview-position";
      group.userData.role = "route-preview-not-geolocation";
      const material = new THREE.MeshBasicMaterial({
        color: 0xf28a27,
        depthTest: false,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.63, 32),
        material,
      );
      ring.rotation.x = -Math.PI / 2;
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.85, 3),
        material,
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.z = 0.45;
      group.add(ring, arrow);
      group.traverse((object) => (object.renderOrder = 25));
      this.scene.add(group);
    }
    this.guidanceLayer.visible = showMarker;
    this.guidanceLayer.position.set(
      sample.position[0],
      0.65 + kOffset(this, sample.position),
      sample.position[1],
    );
    this.guidanceLayer.rotation.y = Math.atan2(
      sample.heading[0],
      sample.heading[1],
    );
    if (keepCamera) {
      this.invalidate();
      return true;
    }
    const xs = sample.cameraPoints.map((point) => point[0]);
    const zs = sample.cameraPoints.map((point) => point[1]);
    // The two pins can be only 28 cm apart across the partition.
    // Keep them on their real thresholds and fit the space around them.
    const adjacent =
      this.route?.adjacentDoor &&
      !this.route.partial &&
      this.route.segments?.length === 1 &&
      this.route.distanceMeters > 0;
    const shared = adjacent && this.route.routeOptionId === "shared-door";
    const margin = shared ? 0.7 : adjacent ? 1.25 : 2;
    const bounds = [
      Math.min(...xs) - margin,
      Math.min(...zs) - margin,
      Math.max(...xs) + margin,
      Math.max(...zs) + margin,
    ];
    const anchor = new THREE.Vector3(
      (bounds[0] + bounds[2]) / 2,
      0,
      (bounds[1] + bounds[3]) / 2,
    );
    // The source window has at most 18 m ahead + 3 m behind. A fixed square
    // includes that window at every turn without changing zoom/azimuth as a
    // formerly horizontal leg becomes vertical in world coordinates.
    const halfSpan = Math.max(
      13,
      (bounds[2] - bounds[0]) / 2,
      (bounds[3] - bounds[1]) / 2,
    );
    // A long thin corridor can use the screen's long axis. Keep the
    // stable square for movement and refit once when leaving the preview.
    // A five metre link used to be hidden between its own start and
    // finish dots on a phone. Frame short measured previews more closely.
    // A flight has no measured length. Its *horizontal* approach still
    // has one. Use the actual section on screen, never a sum over floors.
    const single = this.route?.segments?.length === 1;
    const segment = this.route?.segments?.[sample.sourceSegmentIndex];
    const metres = single
      ? this.route.distanceMeters
      : this.route?.transitions?.length &&
          Number.isFinite(this.route.horizontalDistanceMeters) &&
          segment?.floorId === sample.floorId
        ? sample.length
        : null;
    // A trip may start directly on the stairs. Frame that single
    // recorded landing without assigning a length to the flight.
    const landing =
      !single &&
      metres === 0 &&
      segment?.points?.length === 1 &&
      segment.nodes?.[0]?.kind === "stairs" &&
      sample.cameraPoints.length === 1 &&
      this.route.transitions.some((t) => {
        if (t.kind !== "stairs") return false;
        const point =
          t.fromFloorId === sample.floorId
            ? t.point
            : t.toFloorId === sample.floorId
              ? t.targetPoint
              : null;
        return (
          validPoint(point) &&
          point.every(
            (v, i) => v === segment.points[0][i] && v === sample.position[i],
          )
        );
      });
    const previewRadius = shared
      ? THREE.MathUtils.clamp(metres * 2.4, 1.05, 1.8)
      : adjacent
        ? 2.3
        : sample.previewSection &&
            !this.route?.schematic &&
            Number.isFinite(metres) &&
            (metres > 0 || landing)
          ? THREE.MathUtils.clamp(metres / 2, single ? 4 : 5, 13)
          : 13;
    const halfWidth =
      sample.previewSection || adjacent
        ? Math.max(previewRadius, (bounds[2] - bounds[0]) / 2)
        : halfSpan;
    const halfDepth =
      sample.previewSection || adjacent
        ? Math.max(previewRadius, (bounds[3] - bounds[1]) / 2)
        : halfSpan;
    const framingBounds = [
      anchor.x - halfWidth,
      anchor.z - halfDepth,
      anchor.x + halfWidth,
      anchor.z + halfDepth,
    ];
    const stop =
      !this.plan &&
      focusDestination &&
      sample.atEnd &&
      !sample.transition &&
      !sample.previewSection &&
      publicStop(this.route?.end);
    const destination = stop && stop.floorId === sample.floorId ? stop : null;
    const entry =
      manualStep &&
      !this.plan &&
      sportsEntryCamera(this.floor, sample.position);
    const key =
      `${sample.floorId}:${sample.sectionIndex}` +
      (entry ? ":sports-entry" : "") +
      (sample.previewSection ? ":preview" : "") +
      (destination ? ":" + destination.id : "");
    const inset = padding || this.callbacks?.getViewportPadding?.() || {};
    const viewport = [
      this.host.clientWidth,
      this.host.clientHeight,
      ...["top", "bottom", "left", "right"].map((side) =>
        Math.round(inset[side] || 0),
      ),
    ].join(":");
    if (
      animate ||
      this.guidanceKey !== key ||
      !this.guidanceAnchor ||
      this.guidanceViewport !== viewport
    ) {
      if (destination)
        this.fitPublicStop(destination, animate, padding, sample.cameraPoints);
      else if (entry) this.fit(entry.bounds, animate, padding, entry.options);
      else if (adjacent)
        this.fit(framingBounds, animate, padding, {
          doorView: true,
          direction: [0.35, shared ? 4 : 2.1, 1],
          verticalBounds: [0, 1.1],
        });
      else this.fit(framingBounds, animate, padding);
    } else {
      // Keep the chosen zoom and angle during movement, including manual
      // panning. Re-fitting every animation frame would rotate and pump zoom.
      const delta = anchor.clone().sub(this.guidanceAnchor);
      if (this.transition) {
        this.transition.to.add(delta);
        this.transition.toTarget.add(delta);
      } else {
        this.camera.position.add(delta);
        this.controls.target.add(delta);
        this.controls.update();
      }
      if (this.lastBounds)
        this.lastBounds = this.lastBounds.map(
          (value, i) => value + (i % 2 ? delta.z : delta.x),
        );
    }
    this.guidanceKey = key;
    this.guidanceAnchor = anchor;
    this.guidanceViewport = viewport;
    this.invalidate();
    return true;
  }
  refreshRoute() {
    disposeRouteLayer(this.routeLayer);
    this.routeLayer = null;
    for (const label of this.roomLabels || [])
      if (label.kind === "route") label.el.remove?.();
    this.roomLabels = (this.roomLabels || []).filter(
      (label) => label.kind !== "route",
    );
    if (!this.route || !this.floor || !this.scene) return;
    const routeFloor = getObservedFloorView(this.floor);
    const exclude =
      this.stackExclude ||
      sportsRouteExclusion(this.floor, this.sportsCompanion, this.route);
    this.routeLayer = createRouteLayer(this.route, this.floor.id, {
      exclude,
      dark: this.theme === "dark",
      overlay: Boolean(this.stackDisplay),
      overlayEndpoints: !this.plan,
      showUnderpass: !this.plan,
      floorRise: this.plan ? 0 : this.floorHeight,
      floor: routeFloor,
      protectedRegions: [
        ...(routeFloor.fixedObstacles || []).map((o) => o.points),
        ...mappedStairLayouts(this.floor).flatMap(({ layout }) => {
          return layout
            ? [
                layout.footprint.map(([u, v]) => [
                  layout.frame.origin[0] +
                    layout.frame.axisU[0] * u * layout.frame.size[0] +
                    layout.frame.axisV[0] * v * layout.frame.size[1],
                  layout.frame.origin[1] +
                    layout.frame.axisU[1] * u * layout.frame.size[0] +
                    layout.frame.axisV[1] * v * layout.frame.size[1],
                ]),
              ]
            : [];
        }),
        ...(routeFloor.userConfirmedDisplayAdjacency?.applied
          ? hallAdjacency.addedRoomRegions.map((region) => region.points)
          : []),
      ],
      stairPaths: this.plan
        ? this.floor.stromynkaMain || this.floor.altairStairs
          ? getStairRoutePaths(this.route, this.floor, this.floorHeight)
              .filter((path) => path.status === "stromynka-main" || path.altair)
              .map((path) => ({
                ...path,
                points: path.points.map(([x, , z]) => [x, 0.335, z]),
              }))
          : []
        : getStairRoutePaths(this.route, this.floor, this.floorHeight, {
            stack: Boolean(this.stackDisplay),
            registered: this.registeredStairs,
          }).filter(
            (path) =>
              !this.stackDisplay ||
              path.partialArrival ||
              path.sectionAtLanding ||
              !path.points.some((point) => point[1] < 0),
          ),
    });
    const displayedProgress =
      this.routePreviewProgress || this.liveRouteProgress;
    if (displayedProgress || this.routeStepSelection)
      this.routeLayer.setProgress(displayedProgress, this.routeStepSelection);
    this.routeLayer.contextRooms = routeRoomNumbers(this.floor, this.route);
    this.scene.add(this.routeLayer.group);
    for (const [index, label] of this.routeLayer.labels.entries()) {
      const fromUser =
        label.type === "end" &&
        this.route.start?.endpointKind === "user-location";
      const element = this.addLabel(
        label.text,
        label.point,
        (this.route.adjacentDoor || fromUser ? ROUTE_WAYPOINT_HEIGHT : 0.55) +
          kOffset(this, label.point),
        "route",
        () => {},
        `route-${index}`,
      );
      element.style.pointerEvents = "none";
      element.setAttribute("aria-hidden", "true");
      this.roomLabels.at(-1).offsetY = this.route.adjacentDoor
        ? -34
        : fromUser
          ? -29
          : -24;
      this.roomLabels.at(-1).fromUserEnd = fromUser;
      this.roomLabels.at(-1).routeTransition = label.type === "transition";
    }
    for (const { text, point, id } of requestedRoomLabels(
      this.floor,
      this.route,
      this.roomLabels,
    )) {
      if (exclude?.(point)) continue;
      this.routeLayer.contextRooms?.delete(id);
      const el = this.addLabel(
        text,
        point,
        0.2,
        "route",
        null,
        "route-room-" + id,
        null,
        { interactive: false },
      );
      el.classList.add("route-room");
      el.setAttribute("aria-hidden", "true");
    }
    this.invalidate();
  }
  focusRoute({
    floorId = this.floor?.id,
    sourceSegmentIndex,
    animate = true,
    padding,
    paddingBottom,
  } = {}) {
    if (this.routeOverview) {
      const bounds = this.routeOverviewBounds || this.allBounds();
      this.fit(
        bounds,
        animate,
        padding || {
          top: 90,
          bottom: paddingBottom ?? 100,
          left: 35,
          right: 70,
        },
      );
      return true;
    }
    const visit = this.route?.segments?.[sourceSegmentIndex];
    const bounds = routeBounds(
      visit && visit.floorId === floorId ? { segments: [visit] } : this.route,
      floorId,
      3,
      sportsRouteExclusion(this.floor, this.sportsCompanion, this.route),
    );
    if (!bounds) return false;
    const viewportPadding = padding || {
      top: 105,
      left: 35,
      right: 70,
      bottom: paddingBottom ?? (this.host.clientWidth < 760 ? 280 : 100),
    };
    this.fit(bounds, animate, viewportPadding);
    return true;
  }
  updateRoute() {
    const layers = this.routeOverview
      ? this.routeLayers || []
      : [this.routeLayer].filter(Boolean);
    updateRouteCues(
      layers,
      this.camera,
      this.host.clientWidth,
      this.host.clientHeight,
    );
  }
  setRouteOverview(
    enabled,
    {
      padding,
      paddingBottom,
      focusFloorId = this.floor?.id,
      building = null,
    } = {},
  ) {
    if (!enabled) {
      if (!this.routeOverview && !this.buildingOverview) return;
      const floor =
        this.floors.find((item) => item.id === focusFloorId) || this.floor;
      const wasBuilding = this.buildingOverview;
      this.setFloor(floor, this.building, { fit: false });
      if (wasBuilding)
        this.fit(this.boundsForBuilding(this.building, floor), true, padding);
      else this.focusRoute({ padding, paddingBottom });
      return;
    }
    if (!this.route?.segments?.length && !building) return;
    const route = building ? null : this.route;
    let activeFloor =
      this.floors.find((item) => item.id === focusFloorId) || this.floor;
    const visited = this.floors
      .filter((item) =>
        building
          ? item.polygons.some((polygon) => polygon.building === building)
          : route.segments.some((segment) => segment.floorId === item.id),
      )
      .sort((a, b) => a.level - b.level);
    if (!visited.length) return false;
    if (!visited.some((floor) => floor.id === activeFloor?.id))
      activeFloor = visited[0];
    this.setProjection(false);
    this.clear();
    disposeRouteLayer(this.routeLayer);
    this.routeLayer = null;
    const stages = [],
      labels = [],
      pickables = [],
      layers = [];
    const {
      views,
      offsets,
      registered: registeredStairs,
    } = routeStackStages(visited, route);
    const floorBounds = views.map(({ floor, exclude }) => {
      if (building) return this.boundsForBuilding(building, floor);
      const routeBox = routeBounds(route, floor.id, 10, exclude);
      const buildings = [
        ...new Set(
          route.segments
            .filter(
              (segment) =>
                segment.floorId === floor.id && !exclude?.(segment.points[0]),
            )
            .flatMap((segment) =>
              (segment.nodes || [])
                .map((node) => node.building)
                .filter(Boolean),
            ),
        ),
      ];
      const boxes = [
        routeBox,
        ...buildings
          .map((name) => this.boundsForBuilding(name, floor))
          .filter(Boolean),
      ];
      return [
        Math.min(...boxes.map((b) => b[0])),
        Math.min(...boxes.map((b) => b[1])),
        Math.max(...boxes.map((b) => b[2])),
        Math.max(...boxes.map((b) => b[3])),
      ];
    });
    for (const [index, { floor, key, exclude }] of views.entries()) {
      // Reuse the regular floor builder in an isolated view object. Each stage
      // owns its geometry once; no clone shares disposable GPU resources.
      const view = Object.create(this);
      const active = floor.id === activeFloor.id;
      Object.assign(view, {
        scene: new THREE.Scene(),
        model: new THREE.Group(),
        context: new THREE.Group(),
        selection: new THREE.Group(),
        hover: new THREE.Group(),
        labelLayer: document.createElement("div"),
        roomLabels: [],
        pickables: [],
        routeLayer: null,
        route,
        routeOverview: false,
        buildingOverview: false,
        routeLayers: [],
        ground: null,
        neighborsOn: true,
        stackDisplay: true,
        stackActive: active,
        upperVestibule:
          floor.id === "v-86-floor0" &&
          views.some((v) => v.floor.id === "v-86-floor1"),
        lowerVestibule:
          floor.id === "v-86-floor1" &&
          views.some((v) => v.floor.id === "v-86-floor0"),
        stackExclude: exclude,
        registeredStairs,
        invalidate() {},
      });
      view.setFloor(floor, building, { fit: false });
      const stage = new THREE.Group();
      stage.name = `Stacked level ${key}`;
      const [dx, dz] = offsets.get(key) || [0, 0];
      stage.position.set(
        dx,
        (floor.level - visited[0].level) * this.floorHeight,
        dz,
      );
      stage.userData.routeFloorId = floor.id;
      stage.add(view.model, view.context);
      const bounds = floorBounds[index].map((x, i) => x + (i % 2 ? dz : dx));
      const clipPlanes = [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), -bounds[0]),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), bounds[2]),
        new THREE.Plane(new THREE.Vector3(0, 0, 1), -bounds[1]),
        new THREE.Plane(new THREE.Vector3(0, 0, -1), bounds[3]),
      ];
      view.model.traverse((object) => {
        object.userData.routeFloorId = floor.id;
        if (!active) {
          object.castShadow = false;
          object.receiveShadow = false;
        }
        for (const material of [].concat(object.material || [])) {
          material.clippingPlanes = [
            ...(material.clippingPlanes || []),
            ...clipPlanes,
          ];
          material.clipShadows = true;
          material.transparent = true;
          // Render the actual supporting treads between the contextual slabs
          // and the line. Depth within the stair keeps its rails and landings
          // readable at both ends of a climb through several ghost floors.
          if (object.userData.routeStair) {
            material.opacity = Math.min(material.opacity, active ? 0.96 : 0.86);
            material.depthWrite = material.opacity > 0.7;
            object.renderOrder = 5;
          } else {
            material.opacity = active
              ? 0.94
              : object.isLineSegments
                ? 0.3
                : 0.14;
            material.depthWrite = false;
          }
        }
      });
      if (view.routeLayer) {
        if (!active) {
          for (const material of view.routeLayer.materials) {
            material.transparent = true;
            // Keep the whole journey legible: focused architecture and the
            // slightly wider active stroke already establish the floor focus.
            material.opacity = 0.88;
            material.linewidth *= 0.9;
          }
        }
        stage.add(view.routeLayer.group);
        layers.push(view.routeLayer);
      }
      for (const label of view.roomLabels) {
        if (label.kind !== "route" && (!active || label.kind !== "stairs"))
          continue;
        label.position.add(stage.position);
        if (
          label.position.x < bounds[0] ||
          label.position.x > bounds[2] ||
          label.position.z < bounds[1] ||
          label.position.z > bounds[3]
        )
          continue;
        labels.push(label);
      }
      const segment = route?.segments.find(
        (item) => item.floorId === floor.id && !exclude?.(item.points[0]),
      );
      const physicalNodes = (segment?.nodes || []).filter(
        (node) => node.physicalLevel != null,
      );
      const physical = building
        ? [
            `${building === "Основной" ? buildingLabel(building) : building} · ${floor.buildingLevels?.[building] != null ? physicalLabel(floor.buildingLevels[building]) : planLabel(floor, true)}`,
          ]
        : [
            ...new Set(
              (physicalNodes.length ? physicalNodes : segment?.nodes || []).map(
                (node) =>
                  node.physicalLevel != null
                    ? `${node.building ? `${node.building} · ` : ""}${node.physicalLevel} этаж`
                    : floor.label,
              ),
            ),
          ];
      const text = `${active ? "В фокусе · " : ""}${physical.join(" / ") || floor.label}`;
      const button = document.createElement("button");
      button.className = "map-label route floor-level";
      button.textContent = text;
      button.title = "Открыть этот этаж";
      button.onclick = () => this.callbacks.onRouteFloor?.(floor.id);
      button.style.pointerEvents = "auto";
      labels.push({
        el: button,
        position: new THREE.Vector3(
          (bounds[0] + bounds[2]) / 2,
          stage.position.y + 1.4,
          bounds[3] - 1,
        ),
        kind: "route",
        id: `level-${key}`,
        activeFloor: active,
      });
      pickables.push(...view.pickables);
      stages.push({
        group: stage,
        floorId: floor.id,
        bounds,
        y: stage.position.y,
        offset: offsets.get(key),
        exclude,
        view,
      });
    }
    cleanup(this.model);
    this.hallDetails = null;
    for (const stage of stages) this.model.add(stage.group);
    this.roomLabels = labels;
    this.labelLayer.replaceChildren(...labels.map((label) => label.el));
    this.pickables = pickables;
    this.routeLayers = layers;
    this.routeStages = stages;
    this.routeOverview = !building;
    this.buildingOverview = Boolean(building);
    this.stackBuilding = building;
    this.mode = building ? "building-overview" : "route-overview";
    this.floor = activeFloor;
    this.building = building;
    this.ground.position.y = -this.floorHeight - 0.5;
    for (const transition of route?.transitions || []) {
      const from = routeStageAt(
        stages,
        transition.fromFloorId,
        transition.point,
      );
      const to = routeStageAt(
        stages,
        transition.toFloorId,
        transition.targetPoint,
      );
      if (!from || !to) continue;
      const fromPath = getStairRoutePaths(
        route,
        from.view.floor,
        this.floorHeight,
        { stack: true, registered: registeredStairs },
      ).find(
        (path) =>
          path.sourceEdgeId === transition.sourceEdgeId &&
          (path.partialArrival ||
            path.sectionAtLanding ||
            !path.points.some((point) => point[1] < 0)),
      );
      const toPath = getStairRoutePaths(
        route,
        to.view.floor,
        this.floorHeight,
        { stack: true, registered: registeredStairs },
      ).find(
        (path) =>
          path.sourceEdgeId === transition.sourceEdgeId &&
          (path.partialArrival ||
            path.sectionAtLanding ||
            !path.points.some((point) => point[1] < 0)),
      );
      const a = fromPath
        ? [...fromPath.points.at(-1)]
        : [transition.point[0], 0.31, transition.point[1]];
      const b = toPath
        ? [...toPath.points[0]]
        : [transition.targetPoint[0], 0.31, transition.targetPoint[1]];
      for (const [point, stage] of [
        [a, from],
        [b, to],
      ]) {
        point[0] += stage.group.position.x;
        point[1] += stage.y;
        point[2] += stage.group.position.z;
      }
      if (Math.hypot(...a.map((value, i) => value - b[i])) < 0.35) continue;
      const connector = createSchematicConnection(
        [a, b],
        this.theme === "dark",
      );
      this.model.add(connector.group);
      this.routeLayers.push(connector);
    }
    this.model.updateMatrixWorld(true);
    const bounds = [
      Math.min(...stages.map((stage) => stage.bounds[0])),
      Math.min(...stages.map((stage) => stage.bounds[1])),
      Math.max(...stages.map((stage) => stage.bounds[2])),
      Math.max(...stages.map((stage) => stage.bounds[3])),
    ];
    // Frame the journey, retaining the surrounding floor geometry for panning.
    // Fitting entire buildings makes short stair routes unreadably small on phones.
    let framingBounds = bounds;
    if (route) {
      const routeBox = new THREE.Box3();
      for (const layer of this.routeLayers)
        routeBox.expandByObject(layer.group);
      if (!routeBox.isEmpty())
        framingBounds = [
          routeBox.min.x - 8,
          routeBox.min.z - 8,
          routeBox.max.x + 8,
          routeBox.max.z + 8,
        ];
    }
    this.refreshUserLocation();
    this.routeOverviewBounds = framingBounds;
    this.fit(
      framingBounds,
      true,
      padding || {
        top: 90,
        bottom: paddingBottom ?? (this.host.clientWidth < 760 ? 280 : 100),
        left: 35,
        right: 70,
      },
    );
    this.invalidate(true);
    return true;
  }
  setBuildingOverview(building, options = {}) {
    if (!building) return false;
    return this.setRouteOverview(true, { ...options, building });
  }
  discardMapViews() {
    for (const view of this.mapViews?.values() || []) {
      // The visible view still belongs to the scene; clear() will dispose it.
      if (view !== this.attachedMapView) disposeMapView(view);
    }
    this.mapViews?.clear();
    this.attachedMapView = null;
  }
  useMapView(slot, inputs, build) {
    // Stacked floors are separate owners with different clipping and opacity.
    if (this.stackDisplay || !slot || !this.mapViews) return build();
    let view = this.mapViews.get(slot);
    if (view && inputs.every((value, i) => value === view.inputs[i])) {
      for (const mesh of view.model) this.model.add(mesh);
      for (const mesh of view.context) this.context.add(mesh);
      Object.assign(this, view.state);
      this.roomLabels = view.labels.slice();
      this.labelLayer.append(...view.labels.map(({ el }) => el));
    } else {
      if (view) disposeMapView(view);
      build();
      if (!this.plan)
        this.updateBatches = visibleBatches(this.model, this.context);
      // Capture before route, seasonal animation, hover or selection are added.
      // Those always follow the live controller when this geometry is revisited.
      const state = {};
      for (const key of [
        "pickables",
        "floorDisplay",
        "locationFloor",
        "openingFrames",
        "peerFloor",
        "locationCutouts",
        "locationBarriers",
        "sportsCompanion",
        "preserveSharedComponents",
        "openCorridorPartitions",
        "stairPartitions",
        "clipPlanes",
        "clipBounds",
        "hallDetails",
        "gateSmoke",
        "updateBatches",
        "navigationWalls",
        "stairCandidates",
        "exteriorDepthBounds",
      ])
        state[key] = this[key];
      view = {
        inputs,
        state,
        model: this.model.children.slice(),
        context: this.context.children.slice(),
        labels: this.roomLabels.slice(),
      };
      this.mapViews.set(slot, view);
    }
    this.attachedMapView = view;
  }
  clear() {
    this.invalidate(true);
    this.mapTapActions?.reset();
    this.exteriorDepthBounds = null;
    this.lastExteriorEye = this.lastExteriorTarget = null;
    if (this.ground?.material) {
      this.ground.material.depthWrite = true;
      this.ground.renderOrder = 0;
    }
    if (!this.stackDisplay) {
      this.routeLocationFix = this.routeLocationMotion = null;
      for (const prefix of ["userLocation"]) {
        if (this[`${prefix}Layer`]) this[`${prefix}Layer`].visible = false;
        if (this[`${prefix}Overlay`]) this[`${prefix}Overlay`].hidden = true;
      }
      if (this.locationPicking) this.setLocationPicking(false);
    }
    this.locationFloor = null;
    this.openingFrames = null;
    this.peerFloor = null;
    this.locationCutouts = null;
    this.locationBarriers = null;
    this.floorDisplay = null;
    this.preserveSharedComponents = false;
    this.openCorridorPartitions = 0;
    this.stairPartitions = null;
    this.setRouteGuidance(null);
    this.clipBounds = null;
    this.clipPlanes = null;
    this.loadRevision = (this.loadRevision || 0) + 1;
    this.selectedId = null;
    this.selectedRoom = null;
    this.selectedOpenings = [];
    this.routeOverview = false;
    this.buildingOverview = false;
    this.routeLayers = [];
    this.routeStages = [];
    this.navigationWalls = [];
    this.winterExterior = null;
    this.gateSmoke = null;
    this.updateBatches = null;
    if (!this.stackDisplay && this.attachedMapView) {
      for (const mesh of this.attachedMapView.model) this.model.remove(mesh);
      for (const mesh of this.attachedMapView.context)
        this.context.remove(mesh);
      this.attachedMapView = null;
    }
    this.hallDetails = null;
    this.sportsCompanion = null;
    cleanup(this.model);
    cleanup(this.context);
    cleanup(this.selection);
    cleanup(this.hover);
    this.pickables = [];
    this.roomLabels = [];
    this.labelLayer.replaceChildren();
    this.stairCandidates = [];
    this.stairActionKey = null;
    this.hoverId = null;
    this.mouseEvent = null;
  }
  setOverview(building = null, { fit = true } = {}) {
    this.clear();
    this.mode = "overview";
    this.streetApproach = false;
    this.floor = null;
    if (this.ground) {
      this.ground.position.y = -0.28;
      // The background and the lawn are only 5 cm apart. From the full-campus
      // camera they can share a depth value across entire scan lines.
      this.ground.renderOrder = -1;
      this.ground.material.depthWrite = false;
    }
    this.building = building;
    this.useMapView(
      this.plan ? null : "exterior",
      [
        this.campus,
        this.facadesOn,
        this.qualityProfile?.detail,
        this.floorHeight,
      ],
      () => this.buildOverviewModel(),
    );
    if (fit) {
      if (
        !this.plan &&
        building === "А" &&
        this.entranceHall?.campusId === this.campus.id &&
        this.campus.id === "v-78"
      ) {
        // Approach from the avenue. Keep the courtyard, doors and roadside pavilion
        // in the initial frame even on narrow screens; the full-campus fit is still available.
        const [doorX, doorZ] = ENTRANCE_WALK.centerline[0];
        const [gateX, gateZ] = ENTRANCE_WALK.centerline.at(-1);
        const portrait = this.perspectiveCamera.aspect < 0.8;
        const margin = portrait ? 8 : 13;
        this.fit(
          [
            doorX - margin,
            doorZ - (portrait ? 3 : 6),
            gateX + margin,
            gateZ + (portrait ? 4 : 5),
          ],
          true,
          null,
          {
            direction: portrait ? [0.06, 0.55, 1] : [0.26, 0.91, 1.1],
            verticalBounds: [0, portrait ? 6 : 9],
          },
        );
      } else {
        const fullExterior =
          !this.plan &&
          !building &&
          this.model.children.find((o) => o.userData.fitPoints?.length);
        const campusView =
          fullExterior &&
          {
            "v-78": [
              [0.5, [1, 1.3, -0.105]],
              [0.75, [1, 1.22, 0.12]],
              [1.1, [1, 1.07, 0.44]],
              [1.45, [1, 1.08, 0.68]],
              [1.85, [1, 1.12, 0.94]],
              [2.4, [0.74, 0.96, 1]],
            ],
            "v-86": {
              wide: [0.64, 0.95, 1],
              square: [1, 1.16, 0.49],
              tall: [-1, 1.53, 0.28],
            },
            "s-20": {
              wide: [0.66, 0.68, 0.78],
              square: [0.39, 0.84, 1],
              tall: [0.1, 0.83, 1],
            },
            "mp-1": {
              wide: [0.83, 0.78, -1],
              square: [1, 0.87, -0.43],
              tall: [1, 1.23, -0.17],
            },
          }[this.campus.id];
        this.fit(
          building
            ? this.boundsForBuilding(building)
            : fullExterior
              ? this.exteriorData?.[this.campus.id]?.bounds
              : null,
          true,
          null,
          campusView
            ? { campusView, fitPoints: fullExterior.userData.fitPoints }
            : null,
        );
      }
    }
    this.refreshWinterExterior();
    this.applyTheme();
    this.refreshRoute();
    this.refreshUserLocation();
    this.applyNavigationStyle();
  }
  buildOverviewModel() {
    const passageFloor = this.floors.find(
      (floor) => floor.id === "v-78-floor1",
    );
    const exteriorData = sportsGalleryExterior(
      outdoorPassageExteriorView(
        this.exteriorData?.[this.campus.id],
        passageFloor,
      ),
      passageFloor,
    );
    let exteriorReady = this.plan;
    if (this.plan) {
      let footprints = exteriorData?.planFootprints || exteriorData?.footprints;
      if (!footprints?.length) {
        const source = this.floors.flatMap((floor) => {
          const view = outdoorPassageFloorView(floor);
          return view.exteriorFootprints || view.footprints || [];
        });
        // Several floors can cover the same area. Draw the fallback silhouette once.
        footprints = source.length
          ? polygonClipping
              .union(...source.map((p) => [p.points, ...(p.holes || [])]))
              .map(([points, ...holes]) => ({
                points: points.slice(0, -1),
                holes: holes.map((ring) => ring.slice(0, -1)),
              }))
          : [];
      }
      this.addPlanFootprints(footprints);
    } else if (exteriorData) {
      const staging = new THREE.Group();
      try {
        const hall =
          this.campus.id === this.entranceHall?.campusId
            ? this.entranceHall
            : null;
        const landmarks = this.campus.id === "v-78" && this.facadesOn !== false;
        const photoDetail = landmarks && this.qualityProfile?.detail !== false;
        const exterior =
          createCampusExterior(this.campus.id, {
            facades: this.facadesOn !== false,
            detail: this.qualityProfile?.detail !== false,
          }) ??
          createExterior(exteriorData, {
            facades: landmarks,
            photoDetail,
            style: this.exteriorStyle,
            hall,
            special:
              this.campus.id === this.specialExterior?.campusId
                ? this.specialExterior
                : null,
          });
        if (this.campus.id === "v-78") {
          exterior.group.userData.fitPoints = (
            exteriorData.displayShells || exteriorData.shells
          ).flatMap(({ points, base = 0, height }) =>
            points.flatMap(([x, z]) => [
              [x, base, z],
              [x, base + height + 1, z],
            ]),
          );
          exterior.group.userData.fitPoints.push([40, 0, 107], [59, 0, 107]);
        }
        staging.add(exterior.group);
        if (this.campus.id === "mp-1" && this.facadesOn !== false)
          staging.add(
            createPirogovskayaExterior({
              detail: this.qualityProfile?.detail !== false,
            }),
          );
        if (this.campus.id === "s-20" && this.facadesOn !== false)
          staging.add(
            createStromynkaExterior({
              site: campusSites[this.campus.id],
              detail: this.qualityProfile?.detail !== false,
            }),
          );
        if (this.campus.id === "v-86" && this.facadesOn !== false) {
          staging.add(
            createV86Exterior({
              detail: this.qualityProfile?.detail !== false,
            }),
          );
          exterior.group.userData.fitPoints.push([-17, 0, 112], [21, 0, 112]);
        }
        const pickables = [...exterior.pickables];
        if (hall) {
          const entrance = createEntranceHall(hall, {
            photoDetail,
            landmarks,
            onTextureReady: () => this.invalidate(),
          });
          staging.add(entrance.group);
          pickables.push(...entrance.pickables);
        }
        this.model.add(...staging.children);
        this.pickables.push(...pickables);
        exteriorReady = true;
      } catch {
        cleanup(staging);
        // A damaged optional facade/hall must not prevent the indoor map from
        // opening. Disable this package until setExterior supplies fresh data.
        this.exteriorData = { ...this.exteriorData, [this.campus.id]: null };
      }
    }
    if (!exteriorReady) {
      this.floors.forEach((f, i) => {
        const view = outdoorPassageFloorView(f);
        const gs = (view.exteriorFootprints || view.footprints || [])
          .map((p) =>
            solidGeometry(p, this.floorHeight - 0.12, i * this.floorHeight),
          )
          .filter(Boolean);
        if (!gs.length) return;
        const g = mergeGeometries(gs);
        gs.forEach((g) => g.dispose());
        const material = new THREE.MeshStandardMaterial({
          color: i === this.floors.length - 1 ? 0xdce2d5 : 0xc7d1c6,
          roughness: 0.85,
        });
        const mesh = new THREE.Mesh(g, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.floor = f;
        this.model.add(mesh);
        this.pickables.push(mesh);
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(g, 32),
          new THREE.LineBasicMaterial({
            color: 0x8b9993,
            transparent: true,
            opacity: 0.48,
          }),
        );
        this.model.add(edges);
      });
    }
    let roadShapes = [];
    if (
      this.campus.id === "v-78" &&
      exteriorData?.footprints?.length &&
      this.exteriorRoads?.length
    ) {
      try {
        const sportsHall = this.floors
          .find((floor) => floor.id === "v-78-floor1")
          ?.polygons.find((room) => room.id === "v-78--floor-1--6kk");
        // The detached sports hall remains visible. Its rear service spur
        // should not pull a separate road fragment into the campus view.
        const detachedSportsFootprint = exteriorData.footprints.find((p) =>
          pointInLocationPolygon(sportsHall?.center, p),
        );
        roadShapes = nearbyRoadPolygons(
          this.exteriorRoads,
          exteriorData.footprints,
          detachedSportsFootprint,
        );
      } catch {
        // Optional roads cannot stop the building view from opening.
        this.exteriorRoads = [];
      }
    }
    const approachToE = eApproach(this.floors.find((f) => f.ePath));
    if (approachToE) roadShapes = [...roadShapes, approachToE];
    this.addNearbyRoads(withOutdoorPassageRoads(roadShapes, passageFloor));
    if (!this.plan && this.campus.id === "v-78" && this.campusGrounds) {
      const grounds = createCampusGrounds(this.campusGrounds, {
        flatGeometry,
        facades: this.facadesOn !== false,
        shells: exteriorData?.displayShells || exteriorData?.shells,
        detail: this.qualityProfile?.detail !== false,
      });
      if (grounds) {
        this.context.add(grounds);
        this.gateSmoke = grounds.getObjectByName("Дым у проходной");
      }
    } else if (!this.plan && campusSites[this.campus.id]) {
      this.context.add(
        createMappedSite(campusSites[this.campus.id], {
          campusId: this.campus.id,
          landscaped: this.campus.id === "v-86",
          flatGeometry,
          detail: this.qualityProfile?.detail !== false,
        }),
      );
    }
    for (const [b, p] of Object.entries(this.buildingCenters)) {
      // Keep low wings over their own roofs. Some campuses have an
      // underground floor or a high tower on only one side of the site.
      const topLevel = Math.max(
        1,
        ...this.floors.map((f) => f.buildingLevels?.[b] ?? 0),
      );
      this.addLabel(
        b === "Основной" ? "Главный корпус" : `Корпус ${b}`,
        p,
        this.plan ? 0.5 : this.floorHeight * topLevel + 2,
        "building",
        () => this.callbacks.onBuilding?.(b),
        b,
        undefined,
        { campusName: b !== "Основной" },
      );
    }
    if (!this.plan)
      this.exteriorDepthBounds = new THREE.Box3()
        .setFromObject(this.model)
        .expandByObject(this.context);
  }
  addPlanFootprints(footprints) {
    const geometries = footprints.map((p) => flatGeometry(p)).filter(Boolean);
    if (!geometries.length) return false;
    const mesh = new THREE.Mesh(
      mergeGeometries(geometries),
      surfaceMaterial(true, { color: 0xcdd9e5 }),
    );
    geometries.forEach((geometry) => geometry.dispose());
    this.model.add(mesh);
    this.pickables.push(mesh);
    const edges = new THREE.EdgesGeometry(mesh.geometry).translate(0, 0.015, 0);
    const vertices = [...edges.attributes.position.array];
    edges.dispose();
    this.model.add(planOutline(vertices));
    return true;
  }
  prepareFloorDisplay(floor, scopedBuilding) {
    const scopedFloor = sportsScopeFloor(floor, scopedBuilding);
    const hallFloor = outdoorPassageFloorView(
      withLibraryPassageFloor(
        pirogovskayaRooms(getObservedFloorView(scopedFloor)),
      ),
    );
    const components = scopedBuilding
      ? getBuildingFloorComponentScopes(hallFloor, scopedBuilding)
      : [];
    const preserveSharedComponents = components.some(
      ({ owners }) => owners.length > 1,
    );
    const sourceFootprints = hallFloor.exteriorFootprints?.length
      ? hallFloor.exteriorFootprints
      : hallFloor.footprints;
    // A shared connected component has identical source contours for every
    // selected wing it contains. Cache that common display once, not per label.
    const approach = scopedBuilding === "А" && getMainEntranceApproach(floor);
    const scopeKey =
      preserveSharedComponents && !approach
        ? `components:${components.map(({ footprint }) => sourceFootprints.indexOf(footprint)).join(",")}`
        : scopedBuilding;
    const cache = (this.floorDisplayCache ??= []);
    const index = cache.findIndex(
      (entry) => entry.floor === floor && entry.scopeKey === scopeKey,
    );
    if (index >= 0) {
      const [cached] = cache.splice(index, 1);
      cache.push(cached);
      this.floorDisplay = cached;
      return cached;
    }
    let renderFloor = scopedBuilding
      ? getBuildingFloorView(hallFloor, scopedBuilding)
      : hallFloor;
    renderFloor = withOutdoorPassageDisplay(
      renderFloor,
      hallFloor,
      scopedBuilding,
    );
    const bounds = scopedBuilding
      ? this.boundsForBuilding(scopedBuilding, floor)
      : null;
    if (bounds && !preserveSharedComponents)
      renderFloor = restrictFloorDisplayBounds(renderFloor, [
        bounds[0] - BUILDING_DISPLAY_MARGIN,
        bounds[1] - BUILDING_DISPLAY_MARGIN,
        bounds[2] + BUILDING_DISPLAY_MARGIN,
        bounds[3] + BUILDING_DISPLAY_MARGIN,
      ]);
    const stairCutouts = getStairDisplayCutouts(renderFloor);
    const openings = new Set();
    const cut = (polygon) =>
      withStairDisplayCutouts(polygon, stairCutouts, openings);
    const slabs = (renderFloor.footprints || []).map(cut);
    // The building cutaway omits the campus sidewalks. Keep only the
    // documented approach directly attached to the main entrance.
    if (approach) slabs.push(cut(approach));
    const rooms = (renderFloor.polygons || []).map(cut);
    const display = getIndoorDisplayGeometry(renderFloor);
    const stairPartitions = getStairPartitionView({
      ...renderFloor,
      walls: display.walls,
    });
    // Six recently used floor/scope combinations cover adjacent-floor returns.
    // These are immutable CPU contours only: every scene still owns and disposes
    // its GPU geometry/materials, including independently built stacked stages.
    const prepared = {
      floor,
      scopedBuilding,
      scopeKey,
      preserveSharedComponents,
      renderFloor,
      stairCutouts,
      openings,
      slabs,
      rooms,
      display,
      stairPartitions,
    };
    cache.push(prepared);
    if (cache.length > 6) cache.shift();
    return (this.floorDisplay = prepared);
  }
  setFloor(floor, building = null, { fit = true, keepCamera = false } = {}) {
    if (keepCamera) {
      this.transition = null;
      this.lastBounds = null;
      this.lastFitOptions = null;
    }
    const keepPicking = Boolean(this.locationPicking);
    this.clear();
    this.mode = "floor";
    this.streetApproach = false;
    this.floor = floor;
    this.building = building;
    const scopedBuilding = !this.neighborsOn && !this.route ? building : null;
    this.useMapView(
      this.plan ? "plan" : "floor",
      [
        floor,
        building,
        Boolean(building && this.neighborsOn),
        building || floor.id === "v-78-floor4" ? Boolean(this.route) : false,
        this.assumptions,
        this.floorHeight,
        this.wallHeight,
      ],
      () => {
        const pair =
          !this.stackDisplay &&
          (focusedSportsLevel(floor, this.floors) ||
            pairedSportsLevel(floor, this.floors, scopedBuilding));
        this.buildFloorModel(
          pair?.main ||
            (this.stackDisplay || scopedBuilding
              ? floor
              : campusWithoutUpperDeck(floor)),
          building,
          scopedBuilding,
          pair,
        );
        if (pair) {
          addSportsWing(this, pair);
          if (!pair.lower) addPassageBelow(this, flatGeometry);
        }
      },
    );
    if (this.ground) {
      this.ground.position.y =
        this.sportsCompanion ||
        this.locationCutouts.length ||
        (!this.plan &&
          this.locationFloor?.kVestibule &&
          this.locationFloor.level === 1) ||
        (!this.plan &&
          floor.hasPirogovskayaPassages &&
          floor.id === "mp-1-floor2")
          ? -this.floorHeight - 0.5
          : -0.28;
      // The court, like the outdoor map, paints paving over lawns without
      // writing to the depth buffer. Draw the grid first on every cache hit.
      if (this.context?.children.some((child) => child.userData.cutawayCourt)) {
        this.ground.renderOrder = -1;
        this.ground.material.depthWrite = false;
      }
    }
    if (this.hallDetails)
      this.hallDetails.visible =
        !this.stackDisplay || this.qualityProfile?.detail !== false;
    this.applyNavigationStyle();
    if (fit && !keepCamera)
      this.fit(building ? this.boundsForBuilding(building, floor) : null, true);
    this.applyTheme();
    this.refreshRoute();
    this.refreshUserLocation();
    if (keepPicking && !this.stackDisplay) this.setLocationPicking(true);
  }
  buildFloorModel(floor, building, scopedBuilding, pair = null) {
    const {
      renderFloor,
      stairCutouts,
      openings,
      slabs: slabShapes,
      rooms: roomShapes,
      display,
      stairPartitions,
      preserveSharedComponents,
    } = this.prepareFloorDisplay(floor, scopedBuilding);
    this.preserveSharedComponents = preserveSharedComponents;
    const kRise =
      !this.plan && renderFloor.kVestibule && renderFloor.level === 1
        ? this.floorHeight
        : 0;
    this.locationFloor = renderFloor;
    this.locationCutouts = stairCutouts;
    this.locationBarriers = getStairWalkingBarriers(renderFloor, stairCutouts);
    const peers =
      !scopedBuilding && !this.stackDisplay && !this.route
        ? fourthFloorWings(floor, this.floors)
        : null;
    this.peerFloor = peers
      ? {
          id: "v-78-floor3",
          campusId: floor.campusId,
          polygons: peers.polygons,
          exteriorFootprints: peers.footprints,
          buildingLevels: Object.fromEntries(
            peers.centers.map((c) => [c.sourceWing, 4]),
          ),
        }
      : null;
    const walkway =
      !this.stackDisplay &&
      sportsWalkway(
        renderFloor,
        this.plan,
        solidGeometry,
        flatGeometry,
        pair?.lower,
      );
    if (walkway) this.model.add(walkway);
    let court = null;
    const cutaway = walkway && !this.plan;
    const slabs = [];
    for (const shape of peers
      ? [...slabShapes, ...peers.footprints]
      : slabShapes) {
      const g = this.plan
        ? flatGeometry(shape, 0)
        : kRise
          ? kGeometry(shape, kRise, (p) => solidGeometry(p, 0.3, -0.3))
          : solidGeometry(
              cutaway && shape.sportsBase
                ? withStairDisplayCutouts(shape.sportsBase, stairCutouts)
                : shape,
              0.3,
              -0.3,
            );
      if (g) slabs.push(g);
    }
    if (slabs.length) {
      const g = mergeGeometries(slabs);
      g.userData.batchByView = true;
      slabs.forEach((x) => x.dispose());
      const mesh = new THREE.Mesh(
        g,
        surfaceMaterial(this.plan, {
          color: this.stackDisplay && !this.stackActive ? 0xcbd7e6 : 0xf7f7f1,
          roughness: 1,
        }),
      );
      mesh.receiveShadow = true;
      this.model.add(mesh);
    }
    const fillGeoms = [],
      faceRooms = [];
    const shapes = peers ? [...roomShapes, ...peers.polygons] : roomShapes;
    const showClinicDoor = hasClinicEntrance(renderFloor.polygons);
    const secondaryParts = secondaryRoomIds(shapes);
    const detailedNumbers = detailedNumberIds(shapes);
    const hallId = renderFloor.userConfirmedDisplayAdjacency?.sourceHallId;
    const hall = hallId && renderFloor.polygons.find((p) => p.id === hallId);
    for (const [index, shape] of shapes.entries()) {
      const p = index < roomShapes.length ? renderFloor.polygons[index] : shape;
      if (cutaway && p.sourceGeometry === "sports-gallery") continue;
      const indexed = kGeometry(shape, kRise, flatGeometry);
      if (!indexed) continue;
      const g = indexed.toNonIndexed();
      indexed.dispose();
      const displayPlace = presentPlaceIdentity(
        presentStairIdentity(p, floor),
        floor,
      );
      const placeColor =
        displayPlace.id === SPORTS_LOBBY
          ? 0xb9cfd9
          : PLACE_CATEGORY_COLORS[placeCategory(displayPlace)];
      const dim = building && p.building && p.building !== building;
      // Subtraction at the buffet can leave small disconnected patches of the
      // same hall. A tap on any patch must resolve to the original place.
      const pocket = hall && p.sourcePolygonId === hall.id && p.id !== hall.id;
      if (isMainCourt(renderFloor, p)) {
        court = courtFloor(g, p);
      } else {
        const sportsFill =
          sportsHallLevel(p) && (p.id.endsWith("--24v") ? 0x92b7b3 : 0x9ab5d0);
        const color = new THREE.Color(
          placeColor ||
            sportsFill ||
            (isDisplayPassage(displayPlace) && COLORS.corridor) ||
            (dim ? 0xd3e2ef : COLORS[p.kind] || COLORS.room),
        );
        if (placeColor && dim) color.lerp(new THREE.Color(0xe9ece7), 0.55);
        const colors = [];
        for (let i = 0; i < g.attributes.position.count; i++)
          colors.push(color.r, color.g, color.b);
        g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        for (let i = 0; i < g.attributes.position.count / 3; i++)
          faceRooms.push(pocket ? hall : p);
        fillGeoms.push(g);
      }
      if (pocket) continue;
      const kind = displayPlace.kind === "stairs" ? "stairs" : "room";
      const indoorRoom = kind === "room" && p.kind !== "outdoor";
      if (
        displayPlace.label &&
        !p.underParade &&
        !(showClinicDoor && isClinicAnnex(displayPlace)) &&
        (indoorRoom ||
          !building ||
          p.building === building ||
          (!p.building && displayPlace.placeEvidence)) &&
        p.kind !== "corridor"
      ) {
        // The selected building is a camera focus. Other rooms retained in
        // the shared cutaway still need names when the user pans into them.
        const anchor = indoorRoom
          ? roomLabelAnchor(p.center, shape, g.attributes.position)
          : null;
        const point = anchor?.point || p.center;
        if (point)
          this.addLabel(
            displayPlace.label,
            point,
            (anchor ? 0.13 : 0.5) +
              (kRise ? kRise * kHeight(point, renderFloor) : 0),
            kind,
            () => this.callbacks.onRoom?.(displayPlace),
            p.id,
            anchor?.radius,
            {
              roomNumber: p.kind === "room" && /\d/u.test(displayPlace.label),
              roomShape: p.kind === "room" ? shape : null,
              lecture: isV78Lecture(displayPlace),
              sign: serviceSign(displayPlace),
              detailNumber:
                detailedNumbers.has(p.id) || secondaryParts.has(p.id),
              floorId: p.floorId ?? floor.id,
              category: placeCategory(displayPlace),
            },
          );
      }
    }
    if (fillGeoms.length) {
      const g = mergeGeometries(fillGeoms);
      fillGeoms.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(
        g,
        surfaceMaterial(this.plan, {
          vertexColors: true,
          roughness: 1,
          side: THREE.DoubleSide,
        }),
      );
      mesh.userData.faceRooms = faceRooms;
      // Cache the outline with its matching rendered floor, including the
      // physical fourth-floor wings and any non-rectangular corridors.
      if (!building && !this.stackDisplay)
        mesh.userData.floorHull = convexHull(
          [...slabShapes, ...shapes, ...(peers?.footprints || [])].flatMap(
            (p) => p.points || [],
          ),
        );
      mesh.receiveShadow = true;
      this.model.add(mesh);
      this.pickables.push(mesh);
    }
    this.openCorridorPartitions = display.appliedOverrides.length;
    if (court) {
      this.model.add(court);
      this.pickables.push(court);
      if (!this.plan && !this.stackDisplay) {
        this.model.add(sportsEquipment());
        const walls = courtWalls(court.userData.faceRooms[0]);
        if (walls) this.model.add(walls);
      }
    }
    this.locationFloor = { ...renderFloor, walls: stairPartitions.walls };
    this.stairPartitions = stairPartitions.partitions;
    const floorDoors = peers
      ? [...display.doors, ...peers.doors]
      : display.doors;
    let drawn = iStairScreen(
      renderFloor,
      indoorOpenings(
        peers
          ? [...stairPartitions.walls, ...peers.walls]
          : streetThreshold(
              renderFloor,
              pirogovskayaPassages(renderFloor, stairPartitions.walls),
            ),
        renderFloor.ePath
          ? floorDoors.filter((d) => !isOutsideJoin(renderFloor, d))
          : floorDoors,
        renderFloor.id,
      ),
    );
    if (kRise) drawn = kWallView(drawn, kRise);
    if (this.plan && renderFloor.adminGallery) {
      const feet = adminFootprints(renderFloor);
      if (feet) this.model.add(feet);
    }
    if (this.plan) {
      const strokes = [
        polymerDetail,
        digitalDetail,
        laserDetail,
        situationDetail,
        geoDetail,
        radioDetail,
        gLabDetail,
        industryDetail,
        iitDetail,
        cosmosDetail,
        amphitheatreDetail,
        dClassDetail,
        g322Detail,
        bioDetail,
        t310Detail,
        tPairDetail,
        kClassesDetail,
        catalysisDetail,
        computersDetail,
        physicalDetail,
        analysisDetail,
        oLabDetail,
        oUpperDetail,
        altairClassDetail,
        altairLabDetail,
        printerDetail,
        vrBayDetail,
        materialsDetail,
        forensicDetail,
        classDetail,
        electronicsDetail,
        instrumentDetail,
        sLabDetail,
      ].flatMap((draw) => draw(renderFloor));
      if (strokes.length) {
        const details = planOutline(strokes);
        details.name = "Оборудование вблизи";
        details.material.color.setHex(0x66849a);
        details.material.userData.darkColor = 0xa2c8d8;
        details.onBeforeRender = limitPlanDetail;
        this.model.add(details);
      }
    }
    if (this.plan && renderFloor.kVestibule)
      this.model.add(planOutline(kPlan(renderFloor)));
    if (this.plan)
      for (const plan of [
        paradePlan,
        adminPlan,
        dClassPlan,
        g322Plan,
        digitalPlan,
        laserPlan,
        situationPlan,
        geoPlan,
        radioPlan,
        gLabPlan,
        industryPlan,
        iitPlan,
        cosmosPlan,
        museumPlan,
        t310Plan,
        kClassesPlan,
        oLabPlan,
        tPairPlan,
        sLabPlan,
        printerPlan,
        classPlan,
        materialsPlan,
        signalPlan,
        thresholdPlan,
        amphitheatrePlan,
        altairPlan,
        altairLabPlan,
        altairClassPlan,
        polymerPlan,
        instrumentPlan,
        electronicsPlan,
        forensicPlan,
        vrBayPlan,
        computersPlan,
        analysisPlan,
        catalysisPlan,
        bioPlan,
        physicalPlan,
        oUpperPlan,
        rGalleryPlan,
        bLobbyPlan,
        galleryPlan,
        conferencePlan,
      ]) {
        const rows = plan(renderFloor);
        if (rows) {
          const desks = planOutline(rows);
          if (plan === thresholdPlan) {
            desks.material.color.setHex(0x116c75);
            desks.material.userData.darkColor = 0x80e0cf;
          } else
            desks.material.color.setHex(
              plan === adminPlan ? 0x597c86 : 0x9caec2,
            );
          this.model.add(desks);
        }
      }
    const stairWindow = rightStairWindow(renderFloor, drawn.walls);
    this.addWalls(
      walkway
        ? drawn.walls.filter(
            (w) =>
              w.source !== "sports-gallery" ||
              w.part === "jamb" ||
              (this.plan && w.part === "rail"),
          )
        : drawn.walls,
      drawn.doors,
      stairWindow,
    );
    if (!building && !this.stackDisplay) {
      const centers = peers ? [...peers.centers] : planWings(floor);
      if (peers)
        for (const outline of floor.exteriorFootprints || []) {
          const xs = outline.points.map((p) => p[0]),
            zs = outline.points.map((p) => p[1]);
          if (Math.max(...xs) - Math.min(...xs) > 30)
            centers.push({
              sourcePlanId: floor.id,
              sourceWing: "А",
              center: [
                (Math.min(...xs) + Math.max(...xs)) / 2,
                (Math.min(...zs) + Math.max(...zs)) / 2,
              ],
            });
        }
      for (const [index, linked] of centers.entries()) {
        const badge = this.addLabel(
          linked.sourceWing,
          linked.center,
          1.3,
          "building",
          () => this.callbacks.onRoom?.(linked),
          `wing-${linked.sourceWing}-${index}`,
        );
        if (badge) {
          badge.className += " wing-number";
          badge.ariaLabel = `${buildingLabel(linked.sourceWing)}, ${physicalLabel(linked.level ?? 4)}`;
          badge.title = badge.ariaLabel;
        }
      }
    }
    if (renderFloor.hasPirogovskayaPassages && !this.stackDisplay) {
      for (const gate of renderFloor.markers) {
        if (gate.corridorSign && (!building || building === gate.building)) {
          this.addLabel(
            gate.label,
            gate.center,
            this.plan ? 0.33 : 1.55,
            "room",
            () => this.callbacks.onRoom?.(gate),
            gate.id,
            1.05,
            {
              category: "room",
              roomNumber: /\d/.test(gate.label),
              floorId: renderFloor.id,
            },
          );
          continue;
        }
        if (
          gate.kind !== "entrance" ||
          (building && building !== gate.building)
        )
          continue;
        const label = this.addLabel(
          gate.label,
          gate.center,
          this.plan ? 0.3 : 1.4,
          "room",
          () => this.callbacks.onRoom?.(gate),
          gate.id,
          gate.id === "mp-1-main-entrance" ? 1.6 : 1,
          { category: "entrance" },
        );
        if (label) {
          label.classList.add("plan-entrance");
          label.title = gate.label;
          label.insertAdjacentHTML("afterbegin", icon("entrance", 14));
        }
      }
    }
    for (const stop of publicStops) {
      if (renderFloor.id !== stop.floorId) continue;
      if (stop.approach.passage && building && stop.building !== building)
        continue;
      if (!renderFloor.polygons.some((p) => p.id === stop.approach.area))
        continue;
      const caption =
        stop.shortLabel ||
        (stop.machine ? stop.label : stop.label.split(" ")[0]);
      const badge = this.addLabel(
        caption,
        stop.machine || stop.center,
        // In И the wall-mounted screen sits above the machines.
        this.plan
          ? 0.34
          : stop.campusId === "v-78" && stop.kind === "vending"
            ? 3.24
            : stop.machine
              ? 2.56
              : 1.65,
        "room",
        () => this.callbacks.onRoom?.(stop),
        stop.id,
        1.35,
        {
          category: stop.kind === "vending" ? "cafeteria" : stop.kind,
          sign: serviceSign({
            ...stop,
            label: caption,
          }),
        },
      );
      if (badge && !stop.machine) {
        badge.title = stop.label;
        badge.setAttribute("aria-label", stop.label);
      }
    }
    if (display.entrance) {
      // Entrance controls are navigation landmarks, visible in both map modes
      // and at low detail. They do not create routing obstacles or new POIs.
      this.model.add(createEntranceDetails(renderFloor, { plan: this.plan }));
      const guard = display.entrance.guard;
      this.addLabel(
        guard.label,
        guard.center,
        this.plan ? 0.2 : 1.05,
        "room",
        null,
        "main-entrance-security-landmark",
        0.9,
        { interactive: false },
      );
    }
    if (!this.plan && !floor.sportsWingOnly) {
      this.hallDetails = createIndoorHallDetails(renderFloor, display);
      if (
        !this.stackDisplay &&
        !scopedBuilding &&
        renderFloor.id?.startsWith("s-20-floor")
      )
        this.context.add(
          createStromynkaCourt(campusSites["s-20"], flatGeometry),
        );
      const extras = createCampusInterior(
        {
          ...renderFloor,
          walls: drawn.walls,
          doors: drawn.doors,
          // Keep the plan anchors for furniture tied to a surveyed opening.
          sourceDoors: renderFloor.doors,
          floorRise: this.floorHeight,
          stairBuffets: this.hallDetails.userData.buffets,
          entranceLayout: display.entrance,
          stairWindow,
          polygons: peers
            ? [...renderFloor.polygons, ...peers.polygons]
            : renderFloor.polygons,
          stacked: Boolean(this.stackDisplay),
        },
        flatGeometry,
        shapes,
      );
      if (extras) this.hallDetails.add(extras);
      if (renderFloor.printedThresholds) {
        const faces = extras?.getObjectByName("printed-approaches");
        if (faces) {
          this.navigationWalls.push(faces);
          this.applyNavigationStyle();
        }
      }
      this.hallDetails.visible =
        !this.stackDisplay || this.qualityProfile?.detail !== false;
      this.model.add(this.hallDetails);
    }
    // Source doors plus explicit user-confirmed open corridor corrections.
    this.openingFrames = drawn.doors;
    const doorGeoms = [];
    const marks = createCheckpointMarks(renderFloor, this.plan);
    if (marks) {
      this.model.add(marks.group);
      if (!this.stackDisplay) {
        this.addLabel(
          "КПП № 2",
          marks.gate,
          2.4,
          "room",
          null,
          "e-gate",
          null,
          { interactive: false },
        );
        this.addLabel(
          "КПП № 4 · к Е прохода нет",
          marks.closed,
          0.45,
          "room",
          null,
          "e-closed-gate",
          null,
          { interactive: false },
        );
      }
    }
    for (const d of drawn.doors) {
      if (!d.a || !d.b || d.openSeam) continue;
      const dx = d.b[0] - d.a[0],
        dz = d.b[1] - d.a[1],
        len = Math.hypot(dx, dz);
      if (len < 0.05 || len > 8) continue;
      // Leave a visible break between independent entrances that share
      // one return. Only the coloured mark is inset, never the walkable edge.
      const stripe = d.sharedJamb ? len - 0.09 : len;
      const g = this.plan
        ? new THREE.PlaneGeometry(stripe, 0.25).rotateX(-Math.PI / 2)
        : new THREE.BoxGeometry(stripe, 0.045, 0.25);
      g.rotateY(-Math.atan2(dz, dx));
      g.translate(
        (d.a[0] + d.b[0]) / 2,
        0.16 + (d.baseY || 0),
        (d.a[1] + d.b[1]) / 2,
      );
      doorGeoms.push(g);
    }
    if (doorGeoms.length) {
      const g = mergeGeometries(doorGeoms);
      g.userData.batchByView = true;
      doorGeoms.forEach((g) => g.dispose());
      this.model.add(
        new THREE.Mesh(g, surfaceMaterial(this.plan, { color: 0x5e9290 })),
      );
    }
    this.addConnections(renderFloor);
    if (this.plan && openings.size)
      this.model.add(createStairOpeningPlan(openings));
    this.addUncertainty(renderFloor.uncertaintyRegions || []);
    if (
      building &&
      !this.neighborsOn &&
      !this.route &&
      !preserveSharedComponents
    ) {
      const b = this.boundsForBuilding(building, floor);
      if (b) {
        const margin = BUILDING_DISPLAY_MARGIN;
        // A rotated building needs a rotated cutaway; an axis-aligned box leaves
        // fragments of adjacent wings in its corners.
        const hull = convexHull([
          ...this.pointsForBuilding(building, floor),
          ...(pair?.wing.footprints.flatMap((p) => p.points) || []),
        ]);
        const planes = hull.map((a, i) => {
          const next = hull[(i + 1) % hull.length];
          const normal = new THREE.Vector3(
            -(next[1] - a[1]),
            0,
            next[0] - a[0],
          ).normalize();
          return new THREE.Plane(
            normal,
            -normal.x * a[0] - normal.z * a[1] + margin,
          );
        });
        this.clipPlanes = planes;
        this.clipBounds = [
          b[0] - margin,
          b[1] - margin,
          b[2] + margin,
          b[3] + margin,
        ];
        this.model.traverse((o) => {
          if (o.material)
            for (const m of [].concat(o.material)) {
              m.clippingPlanes = planes;
              m.clipShadows = true;
            }
        });
      }
    }
  }
  addWalls(walls, doors = [], stairWindow) {
    const wallHeight = Math.min(this.wallHeight, 1.2);
    const valid = aStairPanels(this.floor, walls).filter(
      (w) => w.a && w.b && Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 0.03,
    );
    const closed = valid.filter((w) => w.source === "plan-door-no-public-link");
    if (this.plan) {
      const vertices = valid.flatMap(({ a, b }) => [
        a[0],
        0.15,
        a[1],
        b[0],
        0.15,
        b[1],
      ]);
      // Keep the continuous wall stroke. A pair of ticks and a second
      // stroke distinguish a closed door from the green passable opening.
      for (const { a, b } of closed) {
        const r = 0.15 / Math.hypot(b[0] - a[0], b[1] - a[1]);
        const dx = (b[1] - a[1]) * r,
          dz = (a[0] - b[0]) * r;
        for (const [x, z] of [a, b])
          vertices.push(x - dx, 0.18, z - dz, x + dx, 0.18, z + dz);
        for (const sign of [-1, 1])
          for (const [x, z] of [a, b])
            vertices.push(x + sign * dx * 0.67, 0.18, z + sign * dz * 0.67);
      }
      this.model.add(planOutline(vertices));
      return;
    }
    const wood = this.floor?.campusId === "s-20";
    const framed = this.stackDisplay
      ? []
      : doors.filter(
          (d) =>
            isFramedDoor(d) &&
            !d.gFrame &&
            d.a &&
            d.b &&
            Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) >= 0.55,
        );
    framed.push(
      ...closed.filter(
        (w) => !(w.dClassGlass || w.gSolid) || this.stackDisplay,
      ),
    );
    const mesh = new THREE.InstancedMesh(
      cutawayBox(),
      new THREE.MeshStandardMaterial({
        color: this.stackDisplay ? 0xc3cfda : wood ? 0xe5ddd1 : 0xc9d5e0,
        vertexColors: true,
        roughness: 0.94,
      }),
      valid.length + framed.length * 2,
    );
    mesh.material.userData.darkColor = 0x647995;
    mesh.userData.cutaway = true;
    const dummy = new THREE.Object3D();
    const heightOf = (wall) => {
      if (wall.kSill) return 0.09;
      if (!this.stackDisplay && wall.signalSill) return 0.128;
      if (
        !this.stackDisplay &&
        (wall.labSill ||
          wall.bioSill ||
          wall.tPairSill ||
          wall.sLabSill ||
          wall.vrBaySill ||
          wall.printerSill ||
          wall.computerSill ||
          wall.analysisSill ||
          wall.catalysisSill)
      )
        return 0.879;
      if (wall.source === "conference-apron") return 0.902;
      if (wall.source === "cyber-vestibule-glass") return 0.075;
      if (!this.stackDisplay && wall.industryPanel)
        return wall.industryPanel === "windows" ? 0.718 : 0.078;
      if (!this.stackDisplay && wall.altairGlass)
        return wall.altairGlass === "window"
          ? 0.745
          : wall.altairGlass === "interior"
            ? 0.875
            : 0.064;
      if (!this.stackDisplay && wall.laserSide)
        return wall.laserSide === "windows" ? 0.69 : 1.65;
      if (!this.stackDisplay && wall.wingWindow)
        return wall.wingWindow.kind.startsWith("v316") ? 0.055 : 0.49;
      if (!this.stackDisplay && wall.cosmosSide) {
        if (wall.cosmosSide === "windows") return 0.712;
        if (["roundels", "leaves"].includes(wall.cosmosSide)) return 2.193;
        return 0.069;
      }
      if (!this.stackDisplay && wall.digitalSide)
        return wall.digitalSide === "window" ? 0.744 : 2.118;
      if (!this.stackDisplay && (wall.dClassSolid || wall.gSolid)) return 2.118;
      if (!this.stackDisplay && (wall.dClassGlass || wall.gGlass)) return 0.075;
      if (!this.stackDisplay && (wall.dClassWindow || wall.gWindow))
        return 0.716;
      if (wall.iScreen) return 0.19;
      if (wall === stairWindow) return 0.225;
      if (this.floor?.id === "v-78-floor4" && isIitWindow(wall)) return 0.724;
      if (this.floor?.id === "mp-1-floor2" && isGalleryRail(wall)) return 0.184;
      if (this.floor?.id === "v-78-floor2" && isCafeCounter(wall))
        return Math.min(wallHeight, 0.83);
      return wallHeight;
    };
    for (let i = 0; i < valid.length; i++) {
      const w = valid[i],
        dx = w.b[0] - w.a[0],
        dz = w.b[1] - w.a[1];
      const height = heightOf(w);
      dummy.position.set(
        (w.a[0] + w.b[0]) / 2,
        height / 2 + 0.13 + (w.baseY || 0),
        (w.a[1] + w.b[1]) / 2,
      );
      dummy.scale.set(
        Math.hypot(dx, dz),
        height,
        cutawayThickness(w, this.assumptions?.wallThickness),
      );
      dummy.rotation.y = -Math.atan2(dz, dx);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (w.source === "conference-apron")
        mesh.setColorAt(
          i,
          new THREE.Color(Math.floor(i / 5) % 3 === 1 ? 0x57616a : 0xb6a188),
        );
      else if (w.altairFold) mesh.setColorAt(i, new THREE.Color(0x7798d2));
      else if (w.source === "plan-door-no-public-link")
        mesh.setColorAt(i, new THREE.Color(w.tint ?? 0xcd9460));
    }
    // A slim reveal reads as a door without adding a leaf across the path.
    const trim = new THREE.Color(wood ? 0x94674e : 0x70869a);
    let next = valid.length;
    const shared = new Set();
    for (const { a, b, baseY = 0, sharedJamb, slimJamb } of framed) {
      dummy.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const p of [a, b]) {
        const end = p === a ? "a" : "b";
        if (end === sharedJamb) {
          const key = [p[0], p[1], baseY].join("/");
          if (shared.has(key)) continue;
          shared.add(key);
        }
        dummy.scale.set(
          end === slimJamb ? 0.04 : 0.065,
          wallHeight + 0.012,
          0.198,
        );
        dummy.position.set(p[0], wallHeight / 2 + 0.13 + baseY, p[1]);
        dummy.updateMatrix();
        mesh.setMatrixAt(next, dummy.matrix);
        mesh.setColorAt(next++, trim);
      }
    }
    mesh.count = next;
    if (!this.stackDisplay && valid.length)
      this.model.add(wallContactShade(valid, this.assumptions?.wallThickness));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    this.model.add(mesh);
    // Thin dark caps make the floor plan readable even at a distant zoom.
    (this.navigationWalls ??= []).push(mesh);
    const vertices = [];
    for (const w of valid) {
      const top = heightOf(w) + 0.15 + (w.baseY || 0);
      vertices.push(w.a[0], top, w.a[1], w.b[0], top, w.b[1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.userData.batchByView = true;
    const caps = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({
        color: 0x406281,
        transparent: true,
        opacity: 0.75,
      }),
    );
    caps.userData.cutaway = true;
    this.model.add(caps);
    this.navigationWalls.push(caps);
    this.applyNavigationStyle();
  }
  addConnections(floor) {
    const batches = new Map(),
      placed = [];
    const treads = [];
    const activeStairs =
      this.stackDisplay && this.route?.transitions?.length
        ? new Set(
            this.route.transitions.map((t) => t.sourceEdgeId).filter(Boolean),
          )
        : null;
    const bounds =
      this.building && !this.neighborsOn
        ? this.boundsForBuilding(this.building, floor)
        : null;
    for (const { marker: rawMarker, layout: stairLayout } of mappedStairLayouts(
      floor,
    )) {
      const marker = presentPlaceIdentity(rawMarker, floor);
      const p = marker.center;
      // Registered upper arrivals repeat the physical module rendered below.
      // A display-only basement descent has no lower source module to repeat.
      if (
        this.stackDisplay &&
        marker.shapeReviewStatus !== "requires-correction" &&
        (!stairLayout?.entranceReturn ||
          this.registeredStairs?.has(stairLayout.sourceMarkerIds[0])) &&
        stairLayout?.levelRole === "upper-arrival" &&
        !(stairLayout.altair && stairLayout.partialArrival) &&
        (stairLayout.pairedLayoutId ||
          (stairLayout.sourceMarkerIds?.length &&
            marker.shapeReviewStatus !== "user-confirmed-schematic"))
      )
        continue;
      const outsideFocus =
        bounds &&
        (p[0] < bounds[0] - 6 ||
          p[0] > bounds[2] + 6 ||
          p[1] < bounds[1] - 6 ||
          p[1] > bounds[3] + 6);
      if (outsideFocus && !this.preserveSharedComponents) continue;
      const stair =
        (!stairLayout &&
          schematicStairIcon(floor, marker, {
            relief: !this.plan && !this.stackDisplay,
          })) ||
        (this.plan &&
        (stairLayout?.altair ||
          (!marker.stairDirection && !marker.stromynkaShaft))
          ? null
          : createStaircase(marker, floor, this.assumptions, {
              layout: stairLayout,
              stack: this.stackDisplay,
              lowerVestibule: this.lowerVestibule,
              upperVestibule: this.upperVestibule,
              registered: this.registeredStairs,
            }));
      const center =
        stair?.userData.geometryCenter ||
        stairLayout?.geometryCenter ||
        stairLayout?.center ||
        p;
      const layoutId = stairLayout?.id || null;
      // A photographed ascent and a basement descent can share an x/z anchor.
      // Their explicit layouts identify distinct physical modules. Only repeated
      // views of one layout (or unresolved nearby point symbols) are duplicates.
      if (
        placed.some((previous) =>
          layoutId && previous.layoutId
            ? layoutId === previous.layoutId
            : Math.hypot(
                previous.center[0] - center[0],
                previous.center[1] - center[1],
              ) < 1,
        )
      ) {
        if (stair) cleanup(stair);
        continue;
      }
      placed.push({ center, layoutId });
      const sportsStair = isSportsStairModel(stairLayout);
      // Keep the label on the same landing as the selection ring at every
      // zoom. Offsetting a point by metres can push it outside a phone view.
      const lift = this.plan ? 0 : riseAtMarker(floor, p, this.floorHeight);
      if (stair && lift) stair.position.y += lift;
      const labelHeight =
        lift +
        (stairLayout?.kVestibule && !this.plan
          ? 0.5 + (floor.level ? kHeight(p) * this.floorHeight : 0)
          : sportsStair && !this.plan
            ? ((stairLayout.levelRole === "lower-departure" ? 1 : -1) *
                stairLayout.verticalRise) /
                2 +
              0.32
            : stair?.userData.svgIcon
              ? this.plan || this.stackDisplay
                ? 0.19
                : 0.34
              : this.plan
                ? 0.5
                : marker.shapeReviewStatus === "requires-correction"
                  ? 0.55
                  : marker.shapeReviewStatus === "user-confirmed-schematic" ||
                      marker.shapeReviewStatus ===
                        "user-authorized-schematic" ||
                      stairLayout?.incomingDisplay ||
                      stairLayout?.levelRole === "upper-arrival"
                    ? 1.25
                    : marker.layoutId
                      ? 4.2
                      : 0.55);
      const stairLabel = this.addLabel(
        marker.shapeReviewStatus === "requires-correction"
          ? "Спуск · схема уточняется"
          : marker.layoutId && !stairLayout?.altair
            ? stairLayout?.layoutMode === "opposed-branches"
              ? "Главная лестница"
              : stairLayout?.building
                ? marker.label.split(" · ")[0]
                : marker.label
            : marker.placeEvidence
              ? marker.label
              : "",
        p,
        labelHeight,
        "stairs",
        () => this.callbacks.onRoom?.(marker),
        marker.id,
      );
      if (stairLabel) {
        stairLabel.title = marker.label;
        if (sportsStair) {
          const label = this.roomLabels.at(-1);
          label.sportsStair = true;
          label.offsetY = -28;
        }
        if (stairLabel.textContent === "") {
          // A Unicode up/down arrow can render as an emoji on iOS and as
          // a pair of tiny dots in WebView. Use the same icon on every OS.
          stairLabel.innerHTML = icon(
            marker.stairDirection
              ? marker.stairDirection > 0
                ? "stairUp"
                : "stairDown"
              : "stair",
            18,
          );
          stairLabel.classList.add("stair-symbol");
          stairLabel.setAttribute("aria-label", marker.label || "Лестница");
          this.roomLabels.at(-1).stairSymbol = true;
          this.roomLabels.at(-1).fixedSymbol = Boolean(stair?.userData.svgIcon);
        }
        if (
          !this.stackDisplay &&
          marker.targets?.some((target) => target.floorId !== floor.id)
        )
          (this.stairCandidates ??= []).push({
            marker,
            point: p,
            labelHeight,
          });
      }
      if (!stair) {
        if (!batches.has("plan"))
          batches.set("plan", {
            geometries: [],
            rooms: [],
            material: surfaceMaterial(true, { color: 0xa8c2dd }),
          });
        const batch = batches.get("plan");
        const [x, z] = p;
        if (
          stairLayout?.planFootprints ||
          stairLayout?.geometrySource === "sports-gallery" ||
          stairLayout?.geometrySource === "sports-hall-flight"
        ) {
          const { axisU, axisV, size, origin } = stairLayout.frame;
          const world = ([u, v]) =>
            origin.map(
              (c, i) => c + axisU[i] * size[0] * u + axisV[i] * size[1] * v,
            );
          for (const ring of stairLayout.planFootprints || [
            stairLayout.footprint,
          ]) {
            const shape = flatGeometry({ points: ring.map(world) }, 0.22);
            const icon = shape.toNonIndexed();
            shape.dispose();
            batch.geometries.push(icon);
            for (let i = 0; i < icon.attributes.position.count / 3; i++)
              batch.rooms.push(marker);
          }
          for (const ring of stairLayout.planPiers || []) {
            const q = ring.map(world);
            for (const [i, p] of q.entries()) {
              const edge = (end) =>
                treads.push(p[0], 0.235, p[1], end[0], 0.235, end[1]);
              edge(q[(i + 1) % q.length]);
              if (i < 2) edge(q[i + 2]);
            }
          }
          // On the lower plan the bridge is overhead. A dashed outline
          // leaves the centre aisle visible and selectable.
          for (const slab of stairLayout.landings.filter(
            (l) => l.overPassage,
          )) {
            for (const k of [0, 2]) {
              const a = world(slab.points[k]),
                b = world(slab.points[k + 1]);
              for (let j = 0; j < 8; j += 2)
                for (const t of [j / 8, (j + 1) / 8]) {
                  treads.push(
                    a[0] + (b[0] - a[0]) * t,
                    0.23,
                    a[1] + (b[1] - a[1]) * t,
                  );
                }
            }
          }
          for (const flight of stairLayout.planFlights || stairLayout.flights) {
            if (
              stairLayout.planAdjacentOnly &&
              flight.baseFraction !== 0 &&
              flight.topFraction !== 0
            )
              continue;
            const a = world(flight.from),
              b = world(flight.to);
            const dx = b[0] - a[0],
              dz = b[1] - a[1],
              r = Math.hypot(dx, dz);
            const half =
              (flight.width ??
                flight.widthFraction *
                  size[
                    Math.abs(flight.to[0] - flight.from[0]) >
                    Math.abs(flight.to[1] - flight.from[1])
                      ? 1
                      : 0
                  ]) * 0.45;
            const divisions = Math.min(20, flight.treadCount ?? 10);
            for (let j = 1; j < divisions; j++) {
              const u = a[0] + (dx * j) / divisions,
                v = a[1] + (dz * j) / divisions;
              treads.push(
                u + (dz / r) * half,
                0.23,
                v - (dx / r) * half,
                u - (dz / r) * half,
                0.23,
                v + (dx / r) * half,
              );
            }
          }
          continue;
        }
        const icon = new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2);
        for (const dz of [-0.7, -0.23, 0.23, 0.7])
          treads.push(x - 0.8, 0.23, z + dz, x + 0.8, 0.23, z + dz);
        icon.translate(x, 0.22, z);
        batch.geometries.push(icon.toNonIndexed());
        icon.dispose();
        batch.rooms.push(marker, marker);
        continue;
      }
      const routeStair =
        !!activeStairs &&
        stairLayout?.flights?.some((f) =>
          activeStairs.has(f.sourceTransitionId),
        );
      stair.updateMatrixWorld(true);
      stair.traverse((o) => {
        if (!o.isMesh) return;
        // Scan display tones add a color attribute. Keep their material apart
        // from uncolored procedural stairs, even when the base color matches.
        const key = `${o.material.color.getHex()}:${!!o.material.vertexColors}:${o.castShadow}:${o.receiveShadow}:${o.material.opacity}:${routeStair ? 1 : 0}`;
        if (!batches.has(key))
          batches.set(key, {
            geometries: [],
            rooms: [],
            material: o.material.clone(),
            routeStair,
            castShadow: o.castShadow,
            receiveShadow: o.receiveShadow,
          });
        const batch = batches.get(key);
        let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        if (g.index) {
          const unindexed = g.toNonIndexed();
          g.dispose();
          g = unindexed;
        }
        batch.geometries.push(g);
        for (let i = 0; i < g.attributes.position.count / 3; i++)
          batch.rooms.push(marker);
      });
      cleanup(stair);
    }
    for (const {
      geometries,
      rooms,
      material,
      castShadow = false,
      receiveShadow = false,
      routeStair = false,
    } of batches.values()) {
      const geo = mergeGeometries(geometries);
      geometries.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = this.plan ? "Stair symbols" : "Approximate stair flights";
      mesh.userData.faceRooms = rooms;
      if (routeStair) mesh.userData.routeStair = true;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      this.model.add(mesh);
      this.pickables.push(mesh);
    }
    if (treads.length) this.model.add(planOutline(treads));
    if (!this.building || this.neighborsOn)
      for (const icon of otherStairIcons(floor, placed)) this.model.add(icon);
  }
  addNearbyRoads(polygons) {
    const geometries = polygons
      .map((p) => flatGeometry(p, -0.12))
      .filter(Boolean);
    if (!geometries.length) return;
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    if (!geometry) return;
    const material = new THREE.MeshBasicMaterial({ color: 0xc8ced4 });
    material.userData.darkColor = 0x465363;
    const mesh = new THREE.Mesh(geometry, material);
    if (this.mode === "overview") {
      material.depthWrite = false;
      mesh.renderOrder = -0.12;
    }
    mesh.name = "Nearby campus access roads";
    this.context.add(mesh);
  }
  addUncertainty(regions) {
    for (const p of regions) {
      const geo = flatGeometry(p, -0.08);
      if (geo)
        this.context.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({
              color: 0xbda374,
              transparent: true,
              opacity: 0.1,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      const points = [...p.points, p.points[0]].map(
        (p) => new THREE.Vector3(p[0], 0.07, p[1]),
      );
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineDashedMaterial({
          color: 0xb59155,
          dashSize: 2,
          gapSize: 1,
          transparent: true,
          opacity: 0.8,
        }),
      );
      line.computeLineDistances();
      this.context.add(line);
      const c = [
        p.points.reduce((s, q) => s + q[0], 0) / p.points.length,
        p.points.reduce((s, q) => s + q[1], 0) / p.points.length,
      ];
      this.addLabel(
        "Положение не подтверждено",
        c,
        25,
        "uncertain",
        () => this.callbacks.onUncertainty?.(),
        p.kind,
      );
    }
  }
  pointsForBuilding(building, floor) {
    floor = sportsScopeFloor(floor, building);
    const cache = (this.buildingPointsCache ??= new WeakMap());
    let buildings = cache.get(floor);
    if (buildings?.has(building)) return buildings.get(building);
    if (!buildings) cache.set(floor, (buildings = new Map()));
    // Photographed stairs identify unlabelled hall regions belonging to a wing.
    // Include their source containers in the cutaway without rewriting source data.
    const sourceIds = new Set(
      mappedStairLayouts(floor)
        .filter(({ marker }) => marker.building === building && marker.layoutId)
        .flatMap(({ layout }) => {
          return [...(layout?.sourcePolygonIds || []), layout?.containerAreaId];
        }),
    );
    const points = [
      ...getBuildingScopePoints(floor, building),
      ...(floor.polygons || [])
        .filter((p) => sourceIds.has(p.id))
        .flatMap((p) => p.points || []),
    ];
    // Floors are immutable source/metadata views. Weak identity keys release
    // evicted derived views and a changed source object gets fresh bounds.
    buildings.set(building, points);
    return points;
  }
  boundsForBuilding(building, floor = null) {
    const pts = (floor ? [floor] : this.floors).flatMap((f) =>
      this.pointsForBuilding(building, f),
    );
    if (!pts.length) return null;
    return [
      Math.min(...pts.map((p) => p[0])),
      Math.min(...pts.map((p) => p[1])),
      Math.max(...pts.map((p) => p[0])),
      Math.max(...pts.map((p) => p[1])),
    ];
  }
  allBounds() {
    const box = new THREE.Box3().setFromObject(this.model);
    if (this.mode === "overview" && !this.plan && this.context)
      box.expandByObject(this.context);
    return [box.min.x, box.min.z, box.max.x, box.max.z];
  }
  updateExteriorCamera() {
    const eye = this.camera.position;
    const target = this.controls.target;
    const lastEye = (this.lastExteriorEye ??= eye.clone());
    const lastTarget = (this.lastExteriorTarget ??= target.clone());
    // At close range the orbit centre can be several floors below a roof.
    // Sweep the eye's path, including a fast pinch crossing a whole wing in
    // one frame. Use only the building shells, never furniture or snow.
    const clearance = 1.8;
    if (
      this.manualCamera &&
      this.callbacks?.isExteriorLocked?.() &&
      this.exteriorDepthBounds &&
      Math.min(eye.y, lastEye.y) < this.exteriorDepthBounds.max.y + clearance &&
      eye.distanceToSquared(lastEye) > 1e-10
    ) {
      const probe = (this.exteriorProbe ??= new THREE.Raycaster());
      const distance = lastEye.distanceTo(eye);
      probe.ray.origin.copy(lastEye);
      probe.ray.direction.subVectors(eye, lastEye).normalize();
      probe.far = distance + clearance;
      const hit = probe.intersectObjects(this.pickables, false)[0];
      if (hit) {
        const fraction = THREE.MathUtils.clamp(
          (hit.distance - clearance) / distance,
          0,
          1,
        );
        eye.lerpVectors(lastEye, eye, fraction);
        target.lerpVectors(lastTarget, target, fraction);
        this.camera.lookAt(target);
        if (this.transition?.buttonZoom) this.transition = null;
      }
    }
    lastEye.copy(eye);
    lastTarget.copy(target);
  }
  updateExteriorDepthRange() {
    if (!this.camera.isPerspectiveCamera) return;
    let near = 0.2;
    if (this.exteriorDepthBounds && !this.exteriorDepthBounds.isEmpty()) {
      const bounds = (this.cameraSpaceBounds ??= new THREE.Box3());
      bounds
        .copy(this.exteriorDepthBounds)
        .applyMatrix4(this.camera.matrixWorldInverse);
      // Half the distance to the nearest possible campus geometry leaves room
      // for labels and roof details. Inside the bounds we retain close zoom.
      near = Math.max(near, Math.min(this.camera.far / 2, -bounds.max.z / 2));
      if (this.ground?.visible) {
        // At a shallow angle the bottom of the screen sees ground much closer
        // than the campus. Keep all four near-plane corners above that ground.
        const world = this.camera.matrixWorld.elements;
        const projection = this.camera.projectionMatrix.elements;
        const descent =
          world[9] +
          Math.abs(world[1] / projection[0]) +
          Math.abs(world[5] / projection[5]);
        const height = this.camera.position.y - this.ground.position.y;
        if (height > 0 && descent > 0)
          near = Math.max(0.2, Math.min(near, (0.95 * height) / descent));
      }
    }
    // At campus scale a constant 20 cm near plane can quantize the floor
    // and its slab to the same depth. Single-floor cutaways contain at most
    // one extra flight. Leave two full storeys of clearance for all details.
    if (this.mode === "floor" && !this.stackDisplay) {
      const clearance =
        this.camera.position.y - Math.max(12, 2 * (this.floorHeight || 3.6));
      near = Math.max(near, Math.min(this.camera.far / 2, clearance / 4));
    }
    if (near !== this.camera.near) {
      this.camera.near = near;
      this.camera.updateProjectionMatrix();
    }
  }
  cameraHalfFovTangent() {
    return Math.tan(THREE.MathUtils.degToRad(this.perspectiveCamera.fov / 2));
  }
  cameraViewDistance() {
    if (!this.plan)
      return this.camera.position.distanceTo(this.controls.target);
    const { top, bottom, zoom } = this.planCamera;
    return (top - bottom) / (2 * zoom * this.cameraHalfFovTangent());
  }
  updateZoomLimits(currentDistance = 0) {
    const [left, top, right, bottom] = this.clipBounds ??
      this.floor?.bounds ??
      this.campus?.bounds ?? [0, 0, 0, 0];
    const halfHeight =
      Math.max((right - left) / this.perspectiveCamera.aspect, bottom - top) /
      2;
    const tangent = this.cameraHalfFovTangent();
    const limit = Math.max(
      250,
      (halfHeight * 1.2) / tangent,
      (this.fittedZoomDistance || 0) * 1.15,
      currentDistance,
    );
    // Orthographic zoom changes the frustum, not the camera height.
    this.controls.maxDistance = this.plan ? Infinity : limit;
    if (this.plan)
      this.controls.minZoom =
        (this.planCamera.top - this.planCamera.bottom) / (2 * limit * tangent);
  }
  fit(bounds = null, animate = true, padding = null, options = null) {
    this.buttonZoomOrigin = null;
    this.manualCamera = false;
    // Floor/building changes and «Показать целиком» need the same clear map
    // area as a room focus. Otherwise a long wing fits behind the sidebar.
    padding ??= this.callbacks?.getViewportPadding?.() || {};
    const hull =
      !bounds &&
      !options &&
      !this.route &&
      !this.building &&
      this.mode === "floor"
        ? this.model?.children.find((m) => m.userData.floorHull?.length >= 3)
            ?.userData.floorHull
        : null;
    bounds ??= this.allBounds();
    if (!bounds.every(Number.isFinite)) return;
    const [x, z, X, Z] = bounds,
      width = Math.max(options?.doorView ? 2 : 12, X - x),
      depth = Math.max(options?.doorView ? 2 : 12, Z - z),
      modelBox = new THREE.Box3().setFromObject(this.model);
    const modelMin = Number.isFinite(options?.verticalBounds?.[0])
      ? options.verticalBounds[0]
      : Number.isFinite(modelBox.min.y)
        ? modelBox.min.y
        : 0;
    const modelMax = Number.isFinite(options?.verticalBounds?.[1])
      ? options.verticalBounds[1]
      : Number.isFinite(modelBox.max.y)
        ? modelBox.max.y
        : 3;
    if (hull) {
      options = {
        floorView: true,
        campusView: floorCamera(width, depth),
        fitPoints: hull.flatMap(([u, v]) => [
          [u, modelMin, v],
          [u, modelMax, v],
        ]),
      };
    }
    if (options?.floorView && width > depth * 1.55)
      padding = this.callbacks?.getWideFloorPadding?.() ?? padding;
    const target = new THREE.Vector3(
      (x + X) / 2,
      Number.isFinite(options?.targetY)
        ? options.targetY
        : this.mode === "overview" || this.mode.endsWith("-overview")
          ? (modelMin + modelMax) / 2
          : 0,
      (z + Z) / 2,
    );
    const aspect = this.perspectiveCamera.aspect;
    const viewportWidth = this.host?.clientWidth || 1000;
    const viewportHeight = this.host?.clientHeight || 800;
    const pad = {
      left: Math.max(0, padding?.left || 0),
      right: Math.max(0, padding?.right || 0),
      top: Math.max(0, padding?.top || 0),
      bottom: Math.max(0, padding?.bottom || 0),
    };
    // Never reduce the useful viewport below a quarter, including when a
    // mobile keyboard temporarily takes most of the screen.
    const usableX = Math.max(0.25, 1 - (pad.left + pad.right) / viewportWidth);
    const usableY = Math.max(0.25, 1 - (pad.top + pad.bottom) / viewportHeight);
    const offsetX = (pad.left - pad.right) / viewportWidth;
    const offsetY = (pad.bottom - pad.top) / viewportHeight;
    const placeCamera = (position) => {
      const direction = position.clone().sub(target).normalize();
      const right = new THREE.Vector3()
        .crossVectors(this.camera.up, direction)
        .normalize();
      const up = new THREE.Vector3().crossVectors(direction, right);
      const halfY = this.plan
        ? (this.planCamera.top - this.planCamera.bottom) /
          (2 * this.planCamera.zoom)
        : position.distanceTo(target) * this.cameraHalfFovTangent();
      const shift = right
        .multiplyScalar(-offsetX * halfY * aspect)
        .addScaledVector(up, -offsetY * halfY);
      position.add(shift);
      const pivot = target.clone().add(shift);
      // Framing an asymmetric floor or fitting above the search sheet shifts
      // the optical axis vertically. Put the zoom centre back on the map
      // along the same sight line so a pinch cannot dive below it.
      if (
        !this.plan &&
        (this.mode === "floor" || this.mode === "overview") &&
        direction.y > 0.001
      ) {
        const height =
          options?.targetY ?? (this.streetApproach ? Math.max(0, pivot.y) : 0);
        let distance = (position.y - height) / direction.y;
        // When recentring during guidance, preserve the user's orbit radius
        // as well as the marker's framing above the card. Scale the offset
        // and eye together around the focus, never the map itself.
        if (preserveDistance && distance > 0.001) {
          const radius = Math.max(
            options.viewDistance,
            this.controls.minDistance,
          );
          position
            .sub(target)
            .multiplyScalar(radius / distance)
            .add(target);
          distance = radius;
        }
        if (distance >= this.controls.minDistance) {
          pivot.copy(position).addScaledVector(direction, -distance);
          pivot.y = height;
          this.fittedZoomDistance = distance;
        }
      }
      this.updateZoomLimits();
      this.moveCamera(position, pivot, animate);
    };
    let position;
    const preserveDistance =
      Number.isFinite(options?.viewDistance) && options.viewDistance > 0;
    if (this.plan) {
      const up = this.planCamera.up.clone().setY(0).normalize();
      const framing =
        options?.floorView && !preserveDistance
          ? fitFlatFloor(
              options.fitPoints.map((p) => new THREE.Vector3(...p).sub(target)),
              up,
              (aspect * usableX) / usableY,
            )
          : null;
      const outline = framing?.outline;
      if (framing) {
        this.planCamera.up.copy(framing.up);
        target.add(outline.shift);
      }
      const right = new THREE.Vector3().crossVectors(up, UP_AXIS);
      const visibleWidth =
        outline?.width ?? Math.abs(right.x) * width + Math.abs(right.z) * depth;
      const visibleDepth =
        outline?.depth ?? Math.abs(up.x) * width + Math.abs(up.z) * depth;
      const height =
        Math.max(visibleWidth / (aspect * usableX), visibleDepth / usableY) *
        (outline ? 1.09 : 1.2);
      if (!preserveDistance) {
        this.planCamera.top = height / 2;
        this.planCamera.bottom = -height / 2;
        this.planCamera.left = (-height * aspect) / 2;
        this.planCamera.right = (height * aspect) / 2;
        this.planCamera.zoom = 1;
        this.planCamera.updateProjectionMatrix();
      }
      this.fittedZoomDistance = this.cameraViewDistance();
      position = target.clone().addScaledVector(UP_AXIS, PLAN_ALTITUDE);
    } else {
      const tanY = (this.cameraHalfFovTangent() * usableY) / 0.92,
        tanX = (tanY * aspect * usableX) / usableY;
      const corners = (options?.fitPoints || []).map((p) =>
        new THREE.Vector3(...p).sub(target),
      );
      if (!corners.length)
        for (const cx of [x, X])
          for (const cy of [modelMin, modelMax])
            for (const cz of [z, Z])
              corners.push(new THREE.Vector3(cx, cy, cz).sub(target));
      // Classify the map, not the physical screen. A side panel can easily
      // turn a landscape monitor into a narrow, nearly square viewport.
      const mapAspect = (aspect * usableX) / usableY;
      const viewDirection =
        campusViewDirection(options?.campusView, mapAspect) ??
        options?.direction;
      const preferred =
        Array.isArray(viewDirection) &&
        viewDirection.length === 3 &&
        viewDirection.every(Number.isFinite) &&
        viewDirection[1] > 0
          ? new THREE.Vector3(...viewDirection)
          : null;
      const directions = preferred
        ? [preferred]
        : !this.mode.endsWith("-overview") && aspect < 1 && width > depth * 1.4
          ? [new THREE.Vector3(1, 0.95, 0.25), new THREE.Vector3(0.6, 1, 1)]
          : [new THREE.Vector3(0.35, 0.95, 1)];
      let best = null;
      for (const direction of directions) {
        if (options?.alignWithWalk)
          direction.applyAxisAngle(
            UP_AXIS,
            walkViewYaw(
              direction,
              this.cameraHalfFovTangent(),
              aspect,
              offsetX,
              offsetY,
            ),
          );
        direction.normalize();
        const right = new THREE.Vector3()
            .crossVectors(new THREE.Vector3(0, 1, 0), direction)
            .normalize(),
          up = new THREE.Vector3().crossVectors(direction, right);
        if (
          options?.campusView &&
          options?.fitPoints?.length &&
          !preserveDistance
        ) {
          const fit = fitSilhouette(corners, direction, right, up, {
            tanY: this.cameraHalfFovTangent(),
            aspect,
            usableX,
            usableY,
            offsetX,
            offsetY,
          });
          target.add(fit.shift);
          best = { direction, distance: fit.distance, silhouette: true };
          break;
        }
        let d = 0;
        for (const c of corners)
          d = Math.max(
            d,
            Math.abs(c.dot(right)) / tanX + c.dot(direction),
            Math.abs(c.dot(up)) / tanY + c.dot(direction),
          );
        if (!best || d < best.distance) best = { direction, distance: d };
      }
      const dist = preserveDistance
        ? options.viewDistance
        : best.distance *
          (best.silhouette ? 1 : options?.fitPoints ? 1.11 : 1.18);
      this.fittedZoomDistance = dist;
      this.camera.far = Math.max(2500, dist * 5);
      this.camera.updateProjectionMatrix();
      position = target.clone().addScaledVector(best.direction, dist);
    }
    placeCamera(position);
    const span = Math.max(width, depth);
    this.sun.target.position.copy(target);
    this.sun.position
      .copy(target)
      .add(new THREE.Vector3(-span * 0.4, span * 0.9, span * 0.45));
    const size = span * 0.8;
    Object.assign(this.sun.shadow.camera, {
      left: -size,
      right: size,
      top: size,
      bottom: -size,
      near: 0.5,
      far: Math.max(500, span * 3),
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.lastBounds = bounds;
    this.lastFitPadding = pad;
    this.lastFitOptions = options;
    this.invalidate(true);
  }
  refreshAutomaticFrame() {
    // Tools may reflow a frame after rotation (a column becomes a square
    // on narrow foldables). Measure the settled layout for the whole campus
    // as well as a full floor and the automatic entrance view. Preserve any
    // chosen room or gesture, including a hand-adjusted street view.
    const floor = this.mode === "floor" && this.lastFitOptions?.floorView;
    const preview =
      this.mode === "floor" &&
      this.route &&
      this.guidanceAnchor &&
      !this.navigationMode &&
      !this.routeOverview;
    const exterior =
      this.mode === "overview" &&
      (this.lastFitOptions?.campusView || this.streetApproach) &&
      !this.lastFitOptions?.floorView;
    if (
      this.manualCamera ||
      (!floor && !exterior && !preview) ||
      !this.lastBounds ||
      !this.lastFitPadding ||
      (this.route && !preview) ||
      this.placeMap?.active ||
      this.selectedId ||
      this.locationPicking
    )
      return;
    const [x, z, X, Z] = this.lastBounds;
    const padding =
      floor && X - x > 1.55 * (Z - z)
        ? this.callbacks?.getWideFloorPadding?.()
        : this.callbacks?.getViewportPadding?.();
    if (
      !padding ||
      !Object.keys(padding).some(
        (key) => Math.abs(padding[key] - this.lastFitPadding[key]) > 0.5,
      )
    )
      return;
    this.fit(
      this.lastBounds,
      Boolean(this.transition),
      padding,
      this.lastFitOptions,
    );
  }
  keepFloorViewport() {
    const current = this.controls.target;
    const target = current.clone();
    // At the cutaway the orbit pivot moves from roof height to floor height.
    // Follow the same sight line so the point under the reticle stays put.
    if (this.manualCamera && !this.plan && campusArrivals[this.campus?.id]) {
      const direction = this.camera.position.clone().sub(current).normalize();
      if (direction.y > 0.35)
        target.addScaledVector(direction, -current.y / direction.y);
    }
    const bounds =
      (this.building && this.boundsForBuilding(this.building, this.floor)) ||
      this.allBounds();
    if (bounds.every(Number.isFinite)) {
      const [left, top, right, bottom] = bounds;
      const margin = 16;
      if (
        target.x < left - margin ||
        target.x > right + margin ||
        target.z < top - margin ||
        target.z > bottom + margin
      ) {
        // A view panned away from campus still opens on the floor at its current zoom.
        target.x = (left + right) / 2;
        target.z = (top + bottom) / 2;
      }
    }
    target.y = 0;
    this.lastBounds = null;
    this.lastFitOptions = null;
    const position = this.camera.position.clone().add(target).sub(current);
    this.moveCamera(position, target, false);
  }
  moveCamera(position, target, animate = true) {
    this.buttonZoomOrigin = null;
    this.invalidate();
    // A repeated fit still needs one frame for the new floor/selection, but an
    // unchanged camera must not keep rendering a 650 ms stationary tween.
    const unchanged =
      this.camera.position.distanceToSquared(position) <= 1e-12 &&
      this.controls.target.distanceToSquared(target) <= 1e-12;
    if (!animate || this.reducedMotion || unchanged) {
      this.transition = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.transition = {
      start: performance.now(),
      from: this.camera.position.clone(),
      to: position,
      fromTarget: this.controls.target.clone(),
      toTarget: target,
    };
  }
  zoom(factor) {
    // Consecutive taps are discrete steps, even midway through the tween.
    // Remember only an untouched overview. Going back to that exact scale
    // should restore its automatic fit on rotation, never undo a pan/pinch.
    const pending = this.transition?.buttonZoom ? this.transition : null;
    const distance = pending
      ? pending.to.distanceTo(pending.toTarget)
      : this.cameraViewDistance();
    const origin =
      this.buttonZoomOrigin ??
      (!this.manualCamera &&
      (!this.transition || pending) &&
      this.lastBounds &&
      this.lastFitOptions?.campusView &&
      !this.route &&
      !this.streetApproach &&
      !this.placeMap?.active
        ? distance
        : null);
    this.beginMapInteraction();
    let next;
    if (this.plan) {
      this.camera.zoom = THREE.MathUtils.clamp(
        this.camera.zoom / factor,
        this.controls.minZoom,
        80,
      );
      this.camera.updateProjectionMatrix();
      this.invalidate();
      next = this.cameraViewDistance();
    } else {
      next = THREE.MathUtils.clamp(
        distance * factor,
        this.controls.minDistance,
        this.controls.maxDistance,
      );
      const delta = (pending?.to || this.camera.position)
        .clone()
        .sub(this.controls.target)
        .setLength(next);
      this.moveCamera(
        this.controls.target.clone().add(delta),
        this.controls.target.clone(),
      );
      if (this.transition) this.transition.buttonZoom = true;
    }
    if (origin && Math.abs(next / origin - 1) < 1e-6) this.manualCamera = false;
    else this.buttonZoomOrigin = origin;
  }
  togglePlan() {
    this.setProjection(!this.plan, { fit: true });
    return this.plan;
  }
  fitPublicStop(stop, animate, padding, approach = []) {
    const { bounds, ...view } = stop.view || vendingFocus(stop);
    // Keep both the cue and the last part of the walk in view. The cue can
    // be several metres beyond the point where the verified line ends.
    const framing = [...bounds];
    for (const [x, z] of approach) {
      framing[0] = Math.min(framing[0], x - 0.65);
      framing[1] = Math.min(framing[1], z - 0.65);
      framing[2] = Math.max(framing[2], x + 0.65);
      framing[3] = Math.max(framing[3], z + 0.65);
    }
    this.fit(framing, animate, padding, {
      verticalBounds: [0, 2.85],
      targetY: 0.87,
      ...view,
    });
  }
  focusOpening(id, padding) {
    const mark = this.selectedOpenings?.find((d) => d.id === id);
    if (!this.selectedRoom || !mark || this.mode !== "floor") return;
    const floor = getObservedFloorView(this.floor);
    const height =
      !this.plan && floor.kVestibule && floor.level === 1
        ? this.floorHeight * kHeight(mark.center, floor)
        : 0;
    const { bounds, options } = openingFrame(mark, height, this.plan);
    if (!this.plan) {
      // Preserve the current bearing, raising the view above the jambs.
      const offset = this.camera.position.clone().sub(this.controls.target);
      const horizontal = Math.hypot(offset.x, offset.z);
      if (horizontal > 0)
        options.direction = [offset.x / horizontal, 4, offset.z / horizontal];
    }
    this.fit(bounds, true, padding, options);
  }
  selectRoom(room, { focus = true, padding } = {}) {
    this.invalidate();
    cleanup(this.selection);
    const floor = room && pirogovskayaRooms(getObservedFloorView(this.floor));
    const hallId = floor?.userConfirmedDisplayAdjacency?.sourceHallId;
    const id = hallId && room?.sourcePolygonId === hallId ? hallId : room?.id;
    this.selectedId = id;
    this.selectedRoom = room || null;
    this.selectedOpenings = room
      ? matchOpeningFrames(selectionOpenings(floor, room), this.openingFrames)
      : [];
    if (!room) return;
    const polygon = floor?.polygons?.find((p) => p.id === id) || room;
    const pieces =
      hallId && id === hallId
        ? floor.polygons.filter((p) => p.sourcePolygonId === hallId)
        : [polygon];
    for (const piece of pieces) {
      if (!piece.points?.length) continue;
      const kLift =
        !this.plan && floor?.kVestibule && floor.level === 1
          ? this.floorHeight
          : 0;
      const g = kGeometry(
        this.floor
          ? withStairDisplayCutouts(
              piece,
              this.locationCutouts ?? getStairDisplayCutouts(this.floor),
            )
          : piece,
        kLift,
        (p) => flatGeometry(p, 0.19),
      );
      if (g)
        this.selection.add(
          new THREE.Mesh(
            g,
            surfaceMaterial(this.plan, {
              color: 0x6a9aec,
              roughness: 1,
              transparent: true,
              opacity: sportsHallLevel(polygon) ? 0.16 : 0.6,
              side: THREE.DoubleSide,
            }),
          ),
        );
      const points = [...piece.points, piece.points[0]].map(
        (p) => new THREE.Vector3(p[0], 0.23 + kLift * kHeight(p, floor), p[1]),
      );
      this.selection.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineBasicMaterial({ color: 0x246bfd }),
        ),
      );
    }
    if (this.selectedOpenings.length) {
      const lift =
        !this.plan && floor.kVestibule && floor.level === 1
          ? this.floorHeight
          : 0;
      this.selection.add(
        openingHighlights(this.selectedOpenings, (p) =>
          lift ? lift * kHeight(p, floor) : 0,
        ),
      );
    }
    if (room.center) {
      const selectedStairLayout =
        room.kind === "stairs" && this.floor
          ? stairLayoutFor(room, this.floor)
          : null;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1, 40),
        new THREE.MeshBasicMaterial({
          color: 0x246bfd,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      const stop = publicStop(room);
      if (!this.plan && stop) ring.scale.setScalar(0.52);
      ring.position.set(
        room.center[0],
        !this.plan &&
          floor?.kVestibule &&
          (floor.level === 1 || selectedStairLayout?.kVestibule)
          ? 0.26 +
              (floor.level ? kHeight(room.center, floor) * this.floorHeight : 0)
          : !this.plan && isSportsStairModel(selectedStairLayout)
            ? (selectedStairLayout.levelRole === "lower-departure"
                ? 1.8
                : -1.8) + 0.32
            : !this.plan && selectedStairLayout?.levelRole === "lower-departure"
              ? (this.floorHeight || 3.6) + 0.26
              : 0.26,
        room.center[1],
      );
      this.selection.add(ring);
      if (focus) {
        const layout = selectedStairLayout;
        if (!this.plan && stop) {
          this.fitPublicStop(stop, true, padding);
          return;
        }
        if (isMainCourt(this.floor, polygon)) {
          this.fit(
            roomFocusBounds(polygon.points),
            true,
            padding,
            courtCamera(polygon.points),
          );
          return;
        }
        const radius = room.kind === "vending" ? 7 : 8;
        const stairPoints = layout?.footprint.map(([u, v]) => [
          layout.frame.origin[0] +
            layout.frame.axisU[0] * u * layout.frame.size[0] +
            layout.frame.axisV[0] * v * layout.frame.size[1],
          layout.frame.origin[1] +
            layout.frame.axisU[1] * u * layout.frame.size[0] +
            layout.frame.axisV[1] * v * layout.frame.size[1],
        ]);
        const margin =
          isSportsStairModel(layout) &&
          layout.geometrySource !== "sports-gallery"
            ? 1.1
            : 2.5;
        const bounds = stairPoints?.length
          ? [
              Math.min(...stairPoints.map((p) => p[0])) - margin,
              Math.min(...stairPoints.map((p) => p[1])) - margin,
              Math.max(...stairPoints.map((p) => p[0])) + margin,
              Math.max(...stairPoints.map((p) => p[1])) + margin,
            ]
          : polygon.points?.length
            ? roomFocusBounds(polygon.points)
            : [
                room.center[0] - radius,
                room.center[1] - radius,
                room.center[0] + radius,
                room.center[1] + radius,
              ];
        const localDirection = layout?.focusDirectionLocal;
        const direction = localDirection
          ? [
              layout.frame.axisU[0] * localDirection[0] +
                layout.frame.axisV[0] * localDirection[2],
              localDirection[1],
              layout.frame.axisU[1] * localDirection[0] +
                layout.frame.axisV[1] * localDirection[2],
            ]
          : !this.plan && this.camera && this.controls
            ? this.camera.position.clone().sub(this.controls.target).toArray()
            : null;
        const fit = direction ? { direction } : null;
        if (fit && stairPoints?.length && isSportsStairModel(layout)) {
          // A tall room card leaves only part of the phone for the stair.
          // Fit this stair's actual corners instead of every campus elevation.
          const low = this.plan
            ? 0
            : layout.levelRole === "upper-arrival"
              ? -layout.verticalRise
              : 0;
          const high = this.plan ? 0 : low + layout.verticalRise + 1;
          fit.targetY = (low + high) / 2;
          fit.fitPoints = stairPoints.flatMap(([x, z]) => [
            [x, low, z],
            [x, high, z],
          ]);
        }
        this.fit(bounds, true, padding, fit);
      }
    }
  }
  showHover(room) {
    if (this.hoverId === room?.id) return;
    this.hoverId = room?.id;
    this.invalidate();
    cleanup(this.hover);
    if (room?.points) {
      const g = kGeometry(
        this.floor
          ? withStairDisplayCutouts(
              room,
              this.locationCutouts ?? getStairDisplayCutouts(this.floor),
            )
          : room,
        this.locationFloor?.kVestibule &&
          this.locationFloor.level === 1 &&
          !this.plan
          ? this.floorHeight
          : 0,
        (p) => flatGeometry(p, 0.17),
      );
      if (g)
        this.hover.add(
          new THREE.Mesh(
            g,
            new THREE.MeshBasicMaterial({
              color: 0x9bbfb2,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
            }),
          ),
        );
    }
    this.host.style.cursor = room ? "pointer" : "grab";
    this.callbacks.onHover?.(room);
  }
  hit(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      (-(e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster
      .intersectObjects(this.pickables, false)
      .find(
        (candidate) =>
          !(
            this.clipPlanes ||
            [].concat(candidate.object.material || [])[0]?.clippingPlanes
          )?.some((plane) => plane.distanceToPoint(candidate.point) < 0),
      );
    if (!hit) return null;
    if (
      (this.routeOverview || this.buildingOverview) &&
      hit.object.userData.routeFloorId
    )
      return { routeFloor: hit.object.userData.routeFloorId };
    if (hit.object.userData.room) return { room: hit.object.userData.room };
    if (hit.object.userData.faceRooms) return { room: roomAtFace(hit) };
    if (this.mode === "overview") {
      return {
        building: buildingAtPoint(this.floors, [hit.point.x, hit.point.z]),
      };
    }
    return null;
  }
  addLabel(text, p, y, kind, onclick, id, roomRadius, options = {}) {
    const interactive = options.interactive !== false;
    const el = document.createElement(interactive ? "button" : "span");
    el.className = `map-label ${kind}${options.roomNumber ? " room-number" : ""}`;
    el.textContent = text;
    if (options.roomNumber || options.campusName) el.title = text;
    if (options.lecture) {
      el.classList.add("lecture-number");
      el.insertAdjacentHTML("afterbegin", icon("lecture", 16));
      el.setAttribute("aria-label", "Лекторий " + text);
    }
    if (options.sign) {
      const { type, caption } = options.sign;
      el.classList.add("service-sign", type);
      el.title = text;
      // The visible prefix is also the accessible name used by voice control.
      el.setAttribute(
        "aria-label",
        type === "wc" ? `WC${caption} — ${text}` : text,
      );
      el.textContent = type === "wc" ? "WC" : "";
      if (type === "food")
        el.insertAdjacentHTML("afterbegin", icon("cafeteria", 16));
      const detail = document.createElement("span");
      detail.textContent = caption;
      if (type === "wc" && caption) {
        el.classList.add("identified");
        if (caption.includes("/")) el.classList.add("shared");
      }
      el.append(detail);
    }
    if (options.campusName) {
      el.classList.add("campus-name");
      el.setAttribute("aria-label", text);
    }
    if (interactive) {
      el.tabIndex = -1;
      el.onclick = onclick;
    } else {
      el.style.pointerEvents = "none";
    }
    el.dataset.id = id;
    this.labelLayer.append(el);
    this.roomLabels.push({
      el,
      position: new THREE.Vector3(p[0], y, p[1]),
      kind,
      id,
      roomRadius,
      campusName: options.campusName ? text : null,
      roomNumber: options.roomNumber,
      roomShape: options.roomShape,
      detailNumber: options.detailNumber,
      category: options.category,
      sign: options.sign?.type,
      gender:
        options.sign?.type === "wc" ? options.sign.caption.slice(3) : null,
      floorId: options.floorId,
    });
    return el;
  }
  updateStairActions() {
    const actions = [];
    if (
      this.mode === "floor" &&
      !this.routeOverview &&
      !this.cleanMap &&
      !this.placeMap?.active &&
      !this.locationPicking
    ) {
      const routeAction = this.callbacks?.getRouteStairAction?.();
      const close =
        Boolean(this.stairCandidates?.length || routeAction) &&
        this.cameraViewDistance() * this.cameraHalfFovTangent() * 2 <
          (this.stairsClose ? 61 : 54);
      this.stairsClose = close;
      const projected =
        close || routeAction?.nearby ? new THREE.Vector3() : null;
      const onScreen = ([x, z], y) => {
        projected.set(x, y, z).project(this.camera);
        return (
          Math.abs(projected.x) < 1 &&
          Math.abs(projected.y) < 1 &&
          Math.abs(projected.z) < 1
        );
      };
      const upcoming =
        routeAction &&
        (close || routeAction.nearby) &&
        onScreen(routeAction.point, 0.55)
          ? routeAction
          : null;
      if (upcoming)
        actions.push({
          ...upcoming,
          label: Number.isFinite(upcoming.planLevel)
            ? `Уровень ${upcoming.planLevel}`
            : upcoming.label,
          labelHeight: 0.55,
          // The line first passes this flight, then turns back towards it.
          // Leave its turning point visible above the boarding marker.
          offsetY:
            upcoming.sourceEdgeId === HALL_STAIR_EDGE &&
            this.floor?.id === "v-78-floor0"
              ? -76
              : -29,
          onRoute: true,
        });
      // Explore freely before departure. Once walking, only offer the
      // transition belonging to this route, even in a short landscape view.
      if (close && !this.navigationMode && !this.guidanceLayer) {
        for (const stair of this.stairCandidates || []) {
          const { marker, point, labelHeight } = stair;
          // MP-1 often prints a pair of arrows per landing. Reveal actions
          // only for the chosen symbol or the upcoming route instruction.
          if (
            marker.shaftId &&
            this.floor?.campusId === "mp-1" &&
            marker.id !== this.selectedId
          )
            continue;
          if (!onScreen(point, labelHeight)) continue;
          stair.targets ??= this.callbacks?.getStairTargets?.(marker) || [];
          const seen = new Set();
          const followsRouteStair =
            upcoming &&
            (marker.sourceIds?.includes(upcoming.sourceEdgeId) ||
              [
                point,
                ...(marker.graphAnchors || []).map((anchor) => anchor.center),
              ].some(
                ([x, z]) =>
                  Math.hypot(x - upcoming.point[0], z - upcoming.point[1]) <
                  2.5,
              ));
          for (const target of stair.targets) {
            if (seen.has(target.floorId)) continue;
            seen.add(target.floorId);
            if (followsRouteStair && target.floorId === upcoming.targetFloorId)
              continue;
            actions.push({
              id: `${marker.id}:${target.floorId}`,
              sportsTrigger: ["sports-hall-flight", "sports-gallery"].includes(
                marker.geometrySource,
              )
                ? marker.id
                : null,
              point,
              labelHeight,
              offsetY:
                marker.geometrySource === "sports-hall-flight"
                  ? -52
                  : marker.geometrySource === "sports-gallery"
                    ? -48
                    : seen.size === 1
                      ? 36
                      : -36,
              label: Number.isFinite(target.planLevel)
                ? `Уровень ${target.planLevel}`
                : target.buttonLabel,
              accessibleLabel: `${marker.label}: ${target.label || target.buttonLabel}`,
              open: () => this.callbacks.onStairTarget?.(target),
            });
          }
        }
      }
    }
    const key = actions.map((action) => action.id).join("|") || null;
    if ((this.stairActionKey ?? null) === key) return;
    this.stairActionKey = key;
    const added = new Set(actions.map(({ id }) => `stair-action-${id}`));
    this.roomLabels = this.roomLabels.filter((label) => {
      if (label.kind !== "stair-action" || added.delete(label.id)) return true;
      label.el.remove();
      return false;
    });
    for (const target of actions) {
      const id = `stair-action-${target.id}`;
      if (!added.has(id)) continue;
      const button = this.addLabel(
        target.label,
        target.point,
        target.labelHeight,
        "stair-action",
        target.open,
        id,
      );
      button.tabIndex = 0;
      if (target.accessibleLabel)
        button.ariaLabel = target.accessibleLabel.includes(target.label)
          ? target.accessibleLabel
          : `${target.label}. ${target.accessibleLabel}`;
      const label = this.roomLabels.at(-1);
      label.sportsTrigger = target.sportsTrigger;
      label.offsetY = target.offsetY;
      label.onRoute = target.onRoute;
    }
  }
  setPlaceBackdrop(floorIds = []) {
    if (this.placeBackdrop) {
      this.placeBackdrop.removeFromParent();
      cleanup(this.placeBackdrop);
      this.placeBackdrop = null;
    }
    const ids = new Set(floorIds);
    ids.delete(this.floor?.id);
    if (!ids.size) return;
    // A pin can be over a wing present only on a different plan. Draw a
    // subdued silhouette below the current plan without creating pick surfaces.
    const outlines = this.floors
      .filter((f) => ids.has(f.id))
      .flatMap((f) =>
        f.exteriorFootprints?.length
          ? f.exteriorFootprints
          : f.footprints || [],
      );
    const geometries = outlines
      .map((p) => flatGeometry(p, -0.09))
      .filter(Boolean);
    if (!geometries.length) return;
    const material = new THREE.MeshBasicMaterial({ color: 0xb4c9d9 });
    material.userData.darkColor = 0x243b52;
    const group = new THREE.Group();
    group.name = "Контуры других уровней";
    group.add(new THREE.Mesh(mergeGeometries(geometries), material));
    geometries.forEach((g) => g.dispose());
    this.placeBackdrop = group;
    this.scene.add(group);
    this.applyTheme();
    this.invalidate();
  }
  setPlaceLabelCategory(category) {
    if (category === this.placeLabelCategory) return;
    this.placeLabelCategory = category;
    this.invalidate();
  }
  measureLabelBoxes() {
    if (
      this.measuredLabelOrder === this.labelOrder &&
      this.measuredLabelVersion === this.labelMetricVersion
    )
      return;
    this.measuredLabelOrder = this.labelOrder;
    this.measuredLabelVersion = this.labelMetricVersion;
    const pending = [];
    for (const label of this.roomLabels) {
      const selected = label.id != null && label.id === this.selectedId;
      if (
        !label.el.isConnected ||
        (label.metricVersion === this.labelMetricVersion &&
          label.selected === selected)
      )
        continue;
      label.selected = selected;
      label.el.classList.toggle("selected", selected);
      if (label.sign) {
        label.el.classList.remove("sign-small");
        if (label.gender)
          label.el.lastElementChild.textContent = " · " + label.gender;
        label.signSize = null;
      }
      label.el.style.display = "block";
      pending.push(label);
    }
    // Batch style writes and reads. Placement restores display before paint.
    // Pan/zoom reuses these dimensions, including the phone's enlarged font.
    for (const label of pending) {
      label.boxWidth = label.el.offsetWidth;
      label.boxHeight = label.el.offsetHeight;
      label.metricVersion = this.labelMetricVersion;
    }
  }
  updateLabels() {
    this.updateStairActions();
    const width = this.host.clientWidth,
      height = this.host.clientHeight;
    const routeShown = Boolean(
      this.routeOverview || this.routeLayer?.group.children.length,
    );
    const placeLabelsEnabled = this.labelsOn && !this.cleanMap;
    const showContext =
      placeLabelsEnabled && !routeShown && !this.streetApproach;
    const contextLimit = THREE.MathUtils.clamp(
      Math.floor((width * height) / 24_000),
      5,
      24,
    );
    const currentPosition = this.updateUserLocationOverlay();
    const occupied = currentPosition ? [currentPosition] : [];
    // Across a shared door a caption above the lower pin can cover
    // the other pin. Reserve both before placing either caption.
    if (this.route?.adjacentDoor && !this.routeOverview) {
      for (const marker of this.routeLayer?.markers || []) {
        const point = marker
          .getWorldPosition(new THREE.Vector3())
          .project(this.camera);
        if (!marker.visible || Math.abs(point.z) >= 1) continue;
        occupied.push({
          x: ((1 + point.x) * width) / 2,
          y: ((1 - point.y) * height) / 2,
          w: 22,
          h: 22,
        });
      }
    }
    const hostRect = this.host.getBoundingClientRect();
    const hudHidden =
      globalThis.document?.body?.dataset?.mapHudHidden === "true";
    let sidebar;
    const obstacles = [];
    for (const el of this.labelObstacles ??
      document.querySelectorAll(LABEL_OBSTACLES)) {
      if (
        hudHidden &&
        !el.matches(
          ".route-guidance-dock,.location-pick-banner,#clean-map-exit,#map-notice",
        )
      )
        continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const obstacle = {
        x: rect.x - hostRect.x,
        y: rect.y - hostRect.y,
        w: rect.width,
        h: rect.height,
      };
      if (el.classList?.contains("sidebar")) sidebar = obstacle;
      obstacles.push(obstacle);
    }
    if (this.placeMap?.active) {
      this.placeMap.draw(this.camera, obstacles, width, height);
      for (const { el } of this.roomLabels)
        if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    const numberFocus = roomNumberFocus(width, height, sidebar);
    const previous = this.labelOrder;
    if (
      previous?.source !== this.roomLabels ||
      previous.count !== this.roomLabels.length ||
      previous.selectedId !== this.selectedId ||
      previous.category !== this.placeLabelCategory
    ) {
      pairToiletSigns(this.roomLabels);
      this.labelOrder = {
        source: this.roomLabels,
        count: this.roomLabels.length,
        selectedId: this.selectedId,
        category: this.placeLabelCategory,
        campusNames:
          this.mode === "overview"
            ? this.roomLabels.filter((label) => label.campusName)
            : [],
        wingNumbers: this.roomLabels.filter((label) =>
          String(label.id).startsWith("wing-"),
        ),
        labels: [...this.roomLabels].sort(
          (a, b) =>
            Number(Boolean(b.activeFloor)) - Number(Boolean(a.activeFloor)) ||
            String(b.id).startsWith("level-") -
              String(a.id).startsWith("level-") ||
            Number(Boolean(b.onRoute)) - Number(Boolean(a.onRoute)) ||
            (b.kind === "route") - (a.kind === "route") ||
            Number(Boolean(b.sportsTrigger)) -
              Number(Boolean(a.sportsTrigger)) ||
            (b.id === this.selectedId) - (a.id === this.selectedId) ||
            // Fixed pair first. Nearby stair buttons have several safe
            // placements above and below their anchor; route actions win.
            Number(Boolean(b.neighbor)) - Number(Boolean(a.neighbor)) ||
            (b.kind === "stairs") - (a.kind === "stairs") ||
            (b.kind === "stair-action") - (a.kind === "stair-action") ||
            (b.kind === "building") - (a.kind === "building") ||
            Number(
              Boolean(
                this.placeLabelCategory &&
                  b.category === this.placeLabelCategory,
              ),
            ) -
              Number(
                Boolean(
                  this.placeLabelCategory &&
                    a.category === this.placeLabelCategory,
                ),
              ) ||
            Number(Boolean(b.gender)) - Number(Boolean(a.gender)) ||
            Number(Boolean(a.detailNumber)) - Number(Boolean(b.detailNumber)),
        ),
      };
    }
    const campusLayout = prepareCampusLabels(
      this.labelOrder.campusNames,
      this.camera,
      width,
      height,
    );
    if (campusLayout?.changed) this.measuredLabelOrder = null;
    this.measureLabelBoxes();
    if (campusLayout?.points) positionCampusLabels(campusLayout.points);
    const overlapsHud = (cx, cy, w, h) =>
      obstacles.some(
        (r) =>
          cx + w / 2 > r.x &&
          cx - w / 2 < r.x + r.w &&
          cy + h / 2 > r.y &&
          cy - h / 2 < r.y + r.h,
      );
    const wings = this.labelOrder.wingNumbers;
    const showWings =
      wings.length > 0 &&
      showContext &&
      !this.locationPicking &&
      !this.route &&
      this.cameraViewDistance() * this.cameraHalfFovTangent() * 2 >= 125;
    if (showWings)
      positionCampusLabels(
        projectedBadges(wings, this.camera, width, height),
        overlapsHud,
      );
    let contextCount = 0;
    const p = new THREE.Vector3();
    const forward = this.camera.getWorldDirection(new THREE.Vector3());
    const cameraToLabel = new THREE.Vector3();
    const badgeRay = new THREE.Vector3();
    const orthographicScale = this.camera.isOrthographicCamera
      ? (this.camera.top - this.camera.bottom) / (this.camera.zoom * height)
      : null;
    const perspectiveScale =
      orthographicScale == null
        ? (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) /
          (this.camera.zoom * height)
        : null;
    let activeStairButtons, activeRouteButton;
    for (const label of this.labelOrder.labels) {
      // Only hide the duplicate name when its own named destination
      // button actually fits. If it is clipped, keep the regular badge.
      if (
        (label.routeTransition &&
          activeRouteButton &&
          label.position.x === activeRouteButton.x &&
          label.position.z === activeRouteButton.z) ||
        (label.sportsStair && activeStairButtons?.has(label.id)) ||
        // The lobby and the landing above it share the same footprint.
        (label.id === SPORTS_LOBBY && this.selectedId === LOWER_HALL_STAIR)
      ) {
        label.el.style.display = "none";
        continue;
      }
      const wingBadge = String(label.id).startsWith("wing-");
      if (wingBadge && !showWings) {
        label.el.style.display = "none";
        continue;
      }
      const stairAction = label.kind === "stair-action";
      const stairName = label.kind === "stairs";
      const routeLabel = label.kind === "route" || stairAction;
      const selected = label.id != null && label.id === this.selectedId;
      const roomLabel = Boolean(label.roomRadius);
      const detailLabel = label.kind === "room" || stairName;
      const compact = label.roomNumber && !selected;
      const routeNumber =
        routeShown &&
        compact &&
        placeLabelsEnabled &&
        !this.routeOverview &&
        this.routeLayer?.contextRooms?.has(label.id);
      const showSelectedRoom =
        placeLabelsEnabled &&
        selected &&
        label.kind === "room" &&
        !this.routeOverview &&
        !this.buildingOverview;
      const showStairName =
        stairName &&
        ((!this.navigationMode && !this.guidanceLayer) || selected) &&
        (!routeShown || !label.stairSymbol || selected) &&
        placeLabelsEnabled &&
        this.mode === "floor" &&
        !this.routeOverview &&
        !this.buildingOverview;
      const countsTowardLimit =
        !roomLabel &&
        !routeLabel &&
        !showStairName &&
        !selected &&
        label.kind !== "building";
      if (
        (selected && label.id === LARGE_HALL && label.kind === "room") ||
        (label.id === "sports-passage-below" &&
          (routeShown || !placeLabelsEnabled || this.locationPicking)) ||
        (!routeLabel &&
          !showContext &&
          !showSelectedRoom &&
          !showStairName &&
          !routeNumber) ||
        (routeLabel && this.cleanMap && this.buildingOverview) ||
        (countsTowardLimit && contextCount >= contextLimit)
      ) {
        if (label.el.style.display !== "none") label.el.style.display = "none";
        continue;
      }
      let unitsPerPixel;
      if (detailLabel) {
        unitsPerPixel =
          orthographicScale ??
          cameraToLabel
            .copy(label.position)
            .sub(this.camera.position)
            .dot(forward) * perspectiveScale;
        label.detailVisible = detailLabelVisibleAtScale(
          label.detailVisible,
          unitsPerPixel,
          compact
            ? label.detailNumber
              ? "detail-number"
              : "room-number"
            : label.kind,
        );
        if (!selected && !label.detailVisible) {
          if (label.el.style.display !== "none")
            label.el.style.display = "none";
          label.inRoomFocus = false;
          continue;
        }
      }
      p.copy(label.position).project(this.camera);
      if (
        (roomLabel || stairName || stairAction) &&
        (Math.abs(p.x) >= 1 || Math.abs(p.y) >= 1 || Math.abs(p.z) >= 1)
      ) {
        if (label.el.style.display !== "none") label.el.style.display = "none";
        continue;
      }
      let x = (p.x * 0.5 + 0.5) * width,
        y = (-p.y * 0.5 + 0.5) * height + (label.offsetY || 0);
      if (label.sign) {
        let size = serviceSignSize(label.signSize, unitsPerPixel, selected);
        if (
          size === "hidden" ||
          (showWings &&
            !label.gender &&
            !selected &&
            this.placeLabelCategory !== label.category)
        ) {
          label.signSize = "hidden";
          label.el.style.display = "none";
          continue;
        }
        if (label.neighbor && (!selected || unitsPerPixel < 0.235)) {
          const other = cameraToLabel
            .copy(label.neighbor.position)
            .project(this.camera);
          const dx = ((p.x - other.x) * width) / 2;
          const dy = ((other.y - p.y) * height) / 2;
          // Use the actual projection, including the tilt and rotation. As
          // two signs approach, shorten both before hiding either one.
          // A selected sign still shares the available space with its
          // neighbour. Keep its outline and reserve room for that outline.
          const pairedSelection =
            selected || label.neighbor.id === this.selectedId;
          const gap =
            (label.signSize === "small" ? 9 : 4) + (pairedSelection ? 3 : 0);
          if (
            Math.abs(dx) <
              (label.boxWidth + label.neighbor.boxWidth) / 2 + gap &&
            Math.abs(dy) <
              (label.boxHeight + label.neighbor.boxHeight) / 2 + gap
          )
            size = "small";
          if (size === "small") {
            const span = Math.max(
              Math.abs(dx) / (pairedSelection ? 35 : 32),
              Math.abs(dy) / (pairedSelection ? 39 : 36),
            );
            if (span > 0 && span < 1) {
              // Keep the pair centred on the two doors. Each half remains
              // on its own side, one half-badge from the common centre.
              const shift = (1 / span - 1) / 2;
              x += dx * shift;
              y += dy * shift;
            }
          }
        }
        if (size !== label.signSize) {
          label.el.classList.toggle("sign-small", size === "small");
          if (label.gender) {
            const caption = (size === "small" ? " " : " · ") + label.gender;
            label.el.lastElementChild.textContent = caption;
            label.el.setAttribute(
              "aria-label",
              "WC" + caption + " — " + label.el.title,
            );
          }
          label.signSize = size;
        }
      }
      if (label.shortName || wingBadge) {
        x += label.nudgeX || 0;
        y += label.nudgeY || 0;
      }
      if (compact) {
        label.inRoomFocus = roomNumberInFocus(
          label.inRoomFocus,
          unitsPerPixel,
          x,
          y,
          numberFocus,
        );
        if (!label.inRoomFocus) {
          if (label.el.style.display !== "none")
            label.el.style.display = "none";
          continue;
        }
      }
      const levelLabel = String(label.id).startsWith("level-");
      // Reserve the tap area as well as the visible badge for floor buttons.
      const tappableFloor = stairAction || levelLabel;
      const w =
        (label.signSize === "small"
          ? label.sign === "wc"
            ? label.gender?.length === 1
              ? 28
              : 42
            : 34
          : label.boxWidth ||
            (compact
              ? Math.min(112, Math.max(24, label.el.textContent.length * 7 + 8))
              : Math.max(24, label.el.textContent.length * 7.5 + 16))) +
        (tappableFloor ? 4 : 0);
      // Avoid drawing a room badge across the walking line on a small plan.
      if (routeNumber && label.roomRadius / unitsPerPixel < w * 0.33) {
        label.el.style.display = "none";
        continue;
      }
      const h =
        (label.signSize === "small" && label.gender
          ? 32
          : label.boxHeight || 24) + (tappableFloor ? 16 : 0);
      const inset = h / 2 + 4;
      // Reintroduce a number only once it has enough space to stay legible.
      // This also prevents subpixel camera damping at screen edges from
      // repeatedly adding and removing a neighbour.
      const returnGap = compact && label.el.style.display === "none" ? 1 : 0;
      // Each wing already reserves a transparent tap margin.
      const labelGapX =
        wingBadge || label.campusName
          ? 0
          : compact || label.gender
            ? 3 + returnGap
            : roomLabel
              ? 4
              : routeLabel || stairName
                ? 6
                : 16;
      const labelGapY =
        wingBadge || label.campusName
          ? 0
          : compact || label.gender
            ? 3 + returnGap
            : roomLabel || routeLabel || stairName
              ? 4
              : 10;
      const collides = (cx, cy) =>
        overlapsHud(cx, cy, w, h) ||
        occupied.some(
          (r) =>
            Math.abs(cx - r.x) < (w + r.w) / 2 + labelGapX &&
            Math.abs(cy - r.y) < (h + r.h) / 2 + labelGapY,
        );
      // Keep both bends visible as the map turns. At very close zoom the
      // ends may be off screen. Do not send the caption off with them.
      if (label.passageBoundary) {
        const edge = label.passageBoundary;
        let left = x,
          right = x;
        for (let i = 0; i < edge.count; i++) {
          const v = cameraToLabel
            .fromBufferAttribute(edge, i)
            .project(this.camera);
          const px = ((v.x + 1) * width) / 2;
          left = Math.min(left, px);
          right = Math.max(right, px);
        }
        const centre = y;
        y -= h / 2 + 14;
        placement: for (const cy of [
          centre - h * 0.8,
          centre,
          centre + h * 0.8,
        ]) {
          if (cy < inset || cy > height - inset) continue;
          for (const cx of [left - w / 2 - 9, right + w / 2 + 9]) {
            if (
              cx < w / 2 + 5 ||
              cx > width - w / 2 - 5 ||
              Math.abs(cx - x) > w / 2 + 88 ||
              collides(cx, cy)
            )
              continue;
            x = cx;
            y = cy;
            break placement;
          }
        }
      }
      // Keep the last metres visible between a nearby user fix and a door.
      // Prefer the outside of the line, unless it runs into the HUD.
      if (
        label.fromUserEnd &&
        currentPosition &&
        y > currentPosition.y &&
        y - currentPosition.y < 128 &&
        Math.abs(x - currentPosition.x) < w / 2 + 28
      ) {
        const lower = y - 2 * label.offsetY;
        if (
          x > w / 2 + 4 &&
          x < width - w / 2 - 4 &&
          lower < height - inset &&
          !collides(x, lower)
        )
          y = lower;
      }
      // Route labels normally sit directly above their marker. If the end
      // of a name touches the toolbar, allow a small horizontal adjustment
      // while keeping the marker inside the label's horizontal span.
      if (
        label.kind === "route" &&
        label.offsetY < 0 &&
        Math.abs(p.x) < 1 &&
        Math.abs(p.y) < 1 &&
        (x <= w / 2 || x >= width - w / 2 || y <= inset || collides(x, y))
      ) {
        const shift = Math.min(42, Math.max(0, w / 2 - 8));
        const offsets = [
          0,
          -shift / 3,
          shift / 3,
          (-shift * 2) / 3,
          (shift * 2) / 3,
          -shift,
          shift,
        ];
        endpoint: for (const cy of [y, y - 2 * label.offsetY]) {
          if (cy <= inset || cy >= height - inset) continue;
          for (const dx of offsets) {
            const cx = x + dx;
            if (cx < w / 2 + 4 || cx > width - w / 2 - 4 || collides(cx, cy))
              continue;
            x = cx;
            y = cy;
            break endpoint;
          }
        }
      }
      if ((levelLabel || stairName || stairAction) && p.z > -1 && p.z < 1) {
        const anchored = stairName || (stairAction && !label.onRoute);
        const horizontal =
          levelLabel || label.fixedSymbol
            ? [0]
            : anchored
              ? [0, -24, 24]
              : [0, -w * 0.65, w * 0.65];
        const vertical = label.fixedSymbol
          ? [0]
          : levelLabel
            ? [0, -40, 40, -80, 80, -120, 120]
            : anchored
              ? stairAction
                ? [0, -label.offsetY * 2, label.offsetY, -label.offsetY * 3]
                : [0, -28, 28, -56, 56]
              : [0, -44, 44, -68, 68, -96, 96, -120, 120];
        const baseX = x;
        const baseY = y;
        x = THREE.MathUtils.clamp(baseX, w / 2 + 10, width - w / 2 - 10);
        let placed = false;
        placement: for (const dx of horizontal) {
          const cx = THREE.MathUtils.clamp(
            baseX + dx,
            w / 2 + 10,
            width - w / 2 - 10,
          );
          // Do not detach a long stair name from its actual stair to fit it
          // around another label or the viewport edge. Hide it instead.
          if (anchored && Math.abs(cx - baseX) > (label.fixedSymbol ? 0 : 24))
            continue;
          for (const dy of vertical) {
            const cy = baseY + dy;
            if (cy <= inset || cy >= height - inset || collides(cx, cy))
              continue;
            x = cx;
            y = cy;
            placed = true;
            break placement;
          }
        }
        if (anchored && !placed) {
          label.el.style.display = "none";
          continue;
        }
      }
      if (
        (compact || label.gender) &&
        !routeNumber &&
        label.roomRadius &&
        (x <= w / 2 + returnGap ||
          x >= width - w / 2 - returnGap ||
          y <= inset + returnGap ||
          y >= height - inset - returnGap ||
          collides(x, y))
      ) {
        const fit = fitRoomBadge(
          (p.x * 0.5 + 0.5) * width,
          (-p.y * 0.5 + 0.5) * height,
          w,
          h,
          label.roomRadius / unitsPerPixel - 2 * returnGap,
          Math.abs(forward.y),
          width,
          height,
          obstacles,
          occupied,
          labelGapX,
          collides,
          // Narrow classrooms have usable space beyond the inscribed
          // circle. Permit a shift only if the centre is still in this room.
          compact && label.roomShape && unitsPerPixel <= 0.125
            ? (px, py) => {
                const point = cameraToLabel
                  .set((2 * px) / width - 1, 1 - (2 * py) / height, p.z)
                  .unproject(this.camera);
                const ray = this.camera.isOrthographicCamera
                  ? forward
                  : badgeRay.subVectors(point, this.camera.position);
                if (Math.abs(ray.y) < 1e-6) return false;
                point.addScaledVector(
                  ray,
                  (label.position.y - point.y) / ray.y,
                );
                return pointInLocationPolygon(
                  [point.x, point.z],
                  label.roomShape,
                );
              }
            : null,
        );
        if (fit) [x, y] = fit;
      }
      let visible =
        p.z < 1 &&
        p.z > -1 &&
        x > w / 2 + returnGap &&
        x < width - w / 2 - returnGap &&
        y > inset + returnGap &&
        y < height - inset - returnGap;
      if (
        !detailLabel &&
        label.kind !== "building" &&
        !routeLabel &&
        !selected &&
        !this.building &&
        (this.plan
          ? (this.camera.top - this.camera.bottom) / this.camera.zoom > 140
          : this.camera.position.distanceTo(label.position) > 200)
      )
        visible = false;
      if (
        this.clipPlanes?.some(
          (plane) => plane.distanceToPoint(label.position) < 0,
        )
      )
        visible = false;
      if (visible && collides(x, y)) visible = false;
      const display = visible ? "block" : "none";
      if (label.el.style.display !== display) label.el.style.display = display;
      if (visible) {
        if (stairAction && label.onRoute) activeRouteButton = label.position;
        if (label.sportsTrigger)
          (activeStairButtons ??= new Set()).add(label.sportsTrigger);
        occupied.push({ x, y, w, h });
        if (countsTowardLimit) contextCount++;
        if (label.screenX !== x || label.screenY !== y) {
          label.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
          label.screenX = x;
          label.screenY = y;
        }
        if (label.selected !== selected) {
          label.el.classList.toggle("selected", selected);
          label.selected = selected;
        }
      }
    }
  }
  animate(time = performance.now()) {
    if (this.gpuContextLost) return false;
    if (
      this.viewportWidth &&
      this.displayPixelRatio !== globalThis.devicePixelRatio
    )
      this.resize();
    const measuredAt =
      this.adaptiveQuality && this.quality === "auto"
        ? performance.now()
        : null;
    if (this.transition) {
      const t = THREE.MathUtils.clamp(
          (time - this.transition.start) / 650,
          0,
          1,
        ),
        k = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(
        this.transition.from,
        this.transition.to,
        k,
      );
      this.controls.target.lerpVectors(
        this.transition.fromTarget,
        this.transition.toTarget,
        k,
      );
      this.dirty = true;
      if (t === 1) this.transition = null;
    }
    const markerMoving = this.updateRouteLocationMotion(time);
    const headingMoved = this.updateNavigationHeading(time);
    const controlsMoved = this.controls.update();
    if (this.dirty && this.mode === "overview" && !this.plan)
      this.updateExteriorCamera();
    // A zoom can replace the whole campus with a cutaway (or vice versa).
    // Resolve that switch before picking, culling, projecting labels and
    // painting, so a frame never pairs old geometry with new HTML controls.
    if (this.dirty) this.callbacks?.onCameraChange?.();
    if (
      !this.locationPicking &&
      this.mouseEvent &&
      time - (this.lastHover ?? -Infinity) > 75
    ) {
      this.showHover(this.hit(this.mouseEvent)?.room);
      this.lastHover = time;
      this.mouseEvent = null;
    }
    const mapChanged = this.dirty;
    if (mapChanged) {
      this.camera.updateMatrixWorld();
      this.updateExteriorDepthRange();
    }
    const winterMoving = this.winterExterior && this.updateWinterExterior(time);
    const smokeMoving = this.gateSmoke && this.updateGateSmoke(time);
    let rendered = false;
    if (this.dirty) {
      this.dirty = false;
      if (mapChanged) {
        if (this.updateBatches)
          this.updateBatches(
            this.camera,
            this.controls.target,
            this.qualityProfile?.detail === false,
          );
        else updateClassroomDetails(this.hallDetails, this.controls.target);
        if (this.floor?.id === "mp-1-floor2" && !this.stackDisplay)
          updateAmphitheatres(
            this.hallDetails,
            this.camera.position,
            this.controls.target,
            Boolean(this.route),
          );
        if (this.floor?.id === "s-20-floor3" && !this.stackDisplay)
          updateAdminView(
            this.hallDetails,
            this.camera.position,
            Boolean(this.route),
          );
        this.winterExterior?.updateBatches?.(this.camera, this.controls.target);
        this.updateRoute();
        this.updateLabels();
        if (this.labelLayer?.style?.visibility === "hidden")
          this.labelLayer.style.removeProperty("visibility");
        this.updateUserLocationScale();
      }
      this.renderer.render(this.scene, this.camera);
      rendered = true;
      this.renderedFrames = (this.renderedFrames || 0) + 1;
      if (mapChanged) {
        this.host.dataset.stats = JSON.stringify(this.stats());
        this.host.dataset.camera = JSON.stringify({
          projection: this.plan ? "orthographic" : "perspective",
          position: this.camera.position.toArray(),
          target: this.controls.target.toArray(),
          zoom: this.camera.zoom,
          bounds: this.lastBounds,
        });
      }
    }
    // Momentum, compass easing and camera transitions may continue after the
    // event that woke the scene. A static frame doesn't keep the loop alive.
    const continuous = Boolean(
      this.transition || markerMoving || headingMoved || controlsMoved === true,
    );
    if (measuredAt != null) {
      const changed = this.adaptiveQuality.observe({
        time,
        cost: performance.now() - measuredAt,
        active: rendered && continuous,
        // RAF follows the monitor refresh rate. A manual 144 fps limit on a
        // 60 Hz display is not evidence that the renderer is falling behind.
        frameRate: Math.min(60, this.frameRateLimit),
      });
      if (changed != null) {
        this.applyProjectionStyle();
        if (this.automaticFrameRate)
          this.setFrameRate(this.qualityProfile.autoFrameRate, {
            automatic: true,
          });
        this.invalidate(true);
      }
    }
    return Boolean(
      this.transition ||
        markerMoving ||
        headingMoved ||
        controlsMoved === true ||
        winterMoving ||
        smokeMoving ||
        (!this.locationPicking && this.mouseEvent) ||
        this.dirty,
    );
  }
  stats() {
    return {
      mode: this.mode,
      campus: this.campus?.id,
      floor: this.floor?.id || null,
      projection: this.plan ? "2d" : "3d",
      frameRateLimit: this.frameRateLimit ?? 60,
      pixelRatio: this.renderer.getPixelRatio?.() ?? 1,
      shadows: Boolean(this.renderer.shadowMap.enabled),
      shadowSize: this.qualityProfile?.shadowSize ?? 0,
      adaptiveLevel: this.adaptiveQuality?.level ?? 0,
      navigationWallsTransparent: Boolean(
        this.navigationMode &&
          this.mode === "floor" &&
          !this.plan &&
          !this.stackDisplay,
      ),
      renderedFrames: this.renderedFrames,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      labels: this.roomLabels.length,
      openCorridorPartitions:
        this.mode === "floor" ? this.openCorridorPartitions || 0 : 0,
      roundedRouteCorners: (this.stackDisplay
        ? this.routeLayers || []
        : [this.routeLayer]
      ).reduce(
        (total, layer) =>
          total + (layer?.group.userData.roundedRouteCorners || 0),
        0,
      ),
    };
  }
}
