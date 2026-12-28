import {
  lowerSportsSegment,
  upperSportsSegment,
  sportsSegmentTitle,
} from "../src/data/sports-stair.js";
import {
  buildingLabel,
  planLabel,
  physicalLabel,
  sharedPhysicalLevel,
} from "../src/data/wayfinding-labels.js";
import {
  entryForPart,
  numberedDestinations,
  numberedCaption,
  numberedRouteTitle,
  routeMarkOptions,
} from "../src/data/numbered-rooms.js";
import {
  campusEntrance,
  campusHasRoutes,
} from "../src/data/campus-directory.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { resolveSavedMapPlace } from "../src/data/saved-map-place.js";
import { withConfirmedStairSearch } from "../src/map/stairs.js";
import { isCurrentUserLocation } from "../src/data/user-location.js";
import {
  createRouteTracker,
  ROUTE_TRACKING_MAX_AGE_MS,
} from "../src/data/route-tracking.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { createRouteLocationDisplay } from "../src/data/route-location-display.js";
import { wingFloorTitle } from "../src/ui/wing-floor-title.js";
import { diningToilet } from "../src/data/stromynka-suites.js";
import { areaGuide } from "../src/data/area-guides.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  exactPlaceName,
  normalizePlaceQuery,
  requestedMapCategory,
  placeSuggestions,
} from "../src/data/place-search.js";
import {
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { suggestionSubject } from "../src/data/room-subjects.js";
import placeLandmarks from "../src/data/place-landmarks.json" with { type: "json" };
import {
  nextRouteReadout,
  partialRouteInfo,
  routeDistanceLabel,
  routeEstimateLabel,
  routePreviewInfo,
} from "../src/ui/next-route.js";
import {
  variantStorageKey,
  migrateInterfaceStorage,
} from "../src/ui/variant.js";
import {
  viewportLayout,
  shouldFocusRouteInput,
  measuredPortraitPadding,
  measuredLandscapePadding,
} from "../src/ui/map-viewport.js";
import {
  createRouteGuidance,
  sampleRouteGuidance,
  guidanceAnchorForStep,
  withRouteCheckpoints,
} from "../src/map/route-guidance.js";

// Exercise production controller transitions with DOM/WebGL/Worker as boundaries.
// This does not emulate layout: browser and device visual checks remain separate.
const appearanceBootstrap = readFileSync(
  new URL("../index.html", import.meta.url),
  "utf8",
).match(/<script id="map-appearance">([\s\S]*?)<\/script>/)[1];

function harness(file, exports, saved = {}, options = {}) {
  const elements = new Map();
  const store = new Map(Object.entries(saved));
  const persistedStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  function element(selector) {
    if (elements.has(selector)) return elements.get(selector);
    const listeners = new Map(),
      classes = new Set();
    const el = {
      hidden: false,
      value: "",
      innerHTML: "",
      textContent: "",
      dataset: {},
      children: [],
      attributes: {},
      disabled: false,
      inert: false,
      open: false,
      style: {
        values: new Map(),
        setProperty(name, value) {
          this.values.set(name, value);
        },
        removeProperty(name) {
          this.values.delete(name);
        },
      },
      classList: {
        contains: (name) => classes.has(name),
        toggle(name, force) {
          const on = force ?? !classes.has(name);
          on ? classes.add(name) : classes.delete(name);
          return on;
        },
      },
      setAttribute(name, value) {
        this.attributes[name] = String(value);
      },
      addEventListener(type, fn) {
        listeners.set(type, fn);
      },
      dispatch(type, data = {}) {
        const event = {
          currentTarget: el,
          preventDefault() {},
          detail: 1,
          ...data,
        };
        listeners.get(type)?.(event);
        el[`on${type}`]?.(event);
      },
      dispatchEvent(event) {
        listeners.get(event.type)?.(event);
        return !event.defaultPrevented;
      },
      focus() {
        el.focused = true;
      },
      blur() {},
      setPointerCapture() {},
      hasPointerCapture() {
        return true;
      },
      releasePointerCapture() {},
      contains() {
        return false;
      },
      querySelectorAll(query) {
        if (selector === "#route-choice-list" && query === "button")
          return [...el.innerHTML.matchAll(/data-route-choice="(\d+)"/g)].map(
            (match) => {
              const button = element(`#route-choice-${match[1]}`);
              button.dataset.routeChoice = match[1];
              return button;
            },
          );
        return [];
      },
      querySelector(query) {
        return el.querySelectorAll(query)[0] || null;
      },
      replaceChildren(...items) {
        el.children = items;
      },
      append(child) {
        el.children.push(child);
      },
      after(child) {
        el.nextElementSibling = child;
      },
      prepend(child) {
        el.children.unshift(child);
      },
      showModal() {
        el.open = true;
      },
      close() {
        if (!el.open) return;
        el.open = false;
        if (options.deferDialogClose)
          timers.set(++nextTimer, () => el.dispatch("close"));
        else el.dispatch("close");
      },
      getBoundingClientRect() {
        const width = options.width ?? 390;
        const height = options.height ?? 844;
        if (selector === ".sidebar")
          return {
            left: 0,
            right: width,
            width,
            top: height - 500,
            bottom: height,
            height: 500,
          };
        if ([".map-top", "#settings-open"].includes(selector))
          return {
            left: 16,
            right: width - 16,
            width: width - 32,
            top: 16,
            bottom: 64,
            height: 48,
          };
        if ([".map-tools", "#next-floor-open"].includes(selector))
          return {
            left: width - 52,
            right: width - 8,
            width: 44,
            top: 80,
            bottom: 124,
            height: 44,
          };
        return { height: selector === "#sheet-toggle" ? 44 : 500 };
      },
    };
    elements.set(selector, el);
    return el;
  }
  const workerMessages = [];
  const animationFrames = new Map();
  const timers = new Map();
  let nextTimer = 0;
  const resizeObservers = [];
  const mutationObservers = [];
  const motionQuery = Object.assign(new EventTarget(), {
    matches: options.reducedMotion === true,
  });
  const colorQuery = Object.assign(new EventTarget(), {
    matches: options.systemDark === true,
  });
  let nextAnimationFrame = 0;
  let currentWorker;
  let clock = null;
  class Worker {
    constructor() {
      currentWorker = this;
    }
    postMessage(message) {
      workerMessages.push(message);
    }
    terminate() {}
  }
  const viewport = () => ({
    innerWidth: sandbox.innerWidth,
    innerHeight: sandbox.innerHeight,
  });
  const sandbox = {
    $: element,
    escape: String,
    icon: () => "",
    shareView: () => {},
    makeCurrentRouteEndpoint,
    isCurrentUserLocation,
    createRouteTracker,
    ROUTE_TRACKING_MAX_AGE_MS,
    createRouteTrackingSurfaceGuard,
    createRouteLocationDisplay,
    findNextPlaces,
    wingFloorTitle,
    areaGuide,
    diningToilet,
    buildingLabel,
    planLabel,
    physicalLabel,
    sharedPhysicalLevel,
    entryForPart,
    numberedDestinations,
    numberedCaption,
    numberedRouteTitle,
    routeMarkOptions,
    exactPlaceName,
    normalizePlaceQuery,
    campusEntrance,
    campusHasRoutes: (id) => id === "a" || id === "b" || campusHasRoutes(id),
    requestedMapCategory,
    placeSuggestions,
    placeLocation,
    presentPlaceIdentity,
    suggestionSubject,
    placeLandmarks,
    nextRouteReadout,
    partialRouteInfo,
    routeDistanceLabel,
    routeEstimateLabel,
    routePreviewInfo,
    watchCampusWinter: (onChange) => onChange(false),
    isNextInterface: () => options.nextInterface === true,
    variantStorageKey: (key) =>
      variantStorageKey(key, options.nextInterface ? "next" : "classic"),
    bindInterfaceControls: () => {},
    createRouteGuidance,
    sampleRouteGuidance,
    lowerSportsSegment,
    upperSportsSegment,
    sportsSegmentTitle,
    guidanceAnchorForStep,
    withRouteCheckpoints,
    getBundledMapPackage: async () => null,
    nativeShareLink: () => "",
    matchMedia: (query) =>
      query === "(prefers-reduced-motion: reduce)"
        ? motionQuery
        : query === "(prefers-color-scheme: dark)"
          ? colorQuery
          : {
              matches:
                options.touch === true && query === "(any-pointer: coarse)",
              addEventListener() {},
            },
    localStorage: persistedStorage,
    document: Object.assign(new EventTarget(), {
      body: { dataset: {} },
      documentElement: { dataset: {}, style: {} },
      querySelector: element,
      createElement: (tag) => {
        const el = element(`created-${tag}-${elements.size}`);
        el.tagName = tag.toUpperCase();
        return el;
      },
    }),
    window: new EventTarget(),
    Worker,
    Event,
    CustomEvent,
    URL,
    URLSearchParams,
    Date: class extends Date {
      static now() {
        return clock ?? Date.now();
      }
    },
    innerWidth: options.width ?? 390,
    innerHeight: options.height ?? 844,
    viewportLayout: () => viewportLayout(viewport()),
    shouldFocusRouteInput: (event) => shouldFocusRouteInput(event, viewport()),
    portraitMapPadding: () =>
      measuredPortraitPadding(
        sandbox.innerWidth,
        sandbox.innerHeight,
        mapRectangles({
          top: ".map-top",
          settings: "#settings-open",
          floorPicker: "#next-floor-open",
          tools: ".map-tools",
          sidebar: ".sidebar",
          dock: "#route-guidance-dock",
          location: "#location-pick-banner",
        }),
      ),
    landscapeMapPadding: () =>
      measuredLandscapePadding(
        sandbox.innerWidth,
        sandbox.innerHeight,
        mapRectangles({
          top: ".map-top",
          status: ".focus-floor-status",
          floorPicker: "#next-floor-open",
          floors: "#floor-rail",
          tools: ".map-tools",
          sidebar: ".sidebar",
          dock: "#route-guidance-dock",
          location: "#location-pick-banner",
        }),
      ),
    desktopMapPadding: () =>
      measuredLandscapePadding(
        sandbox.innerWidth,
        sandbox.innerHeight,
        mapRectangles({
          top: ".map-top",
          floorPicker: "#next-floor-open",
          tools: ".map-tools",
          sidebar: ".sidebar",
          dock: "#route-guidance-dock",
          location: "#location-pick-banner",
          route: "#route-open",
        }),
      ),
    location: { hash: "" },
    setTimeout(callback) {
      const id = ++nextTimer;
      timers.set(id, callback);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    requestAnimationFrame(callback) {
      const id = ++nextAnimationFrame;
      animationFrames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      animationFrames.delete(id);
    },
    MutationObserver: class {
      constructor(callback) {
        this.callback = callback;
      }
      observe(target, config) {
        mutationObservers.push({ target, config, callback: this.callback });
      }
    },
    ResizeObserver: class {
      constructor(callback) {
        this.callback = callback;
      }
      observe(target) {
        resizeObservers.push({ target, callback: this.callback });
      }
    },
  };
  function mapRectangles(selectors) {
    return Object.fromEntries(
      Object.entries(selectors).map(([name, selector]) => {
        const el = element(selector);
        return [name, el.hidden ? null : el.getBoundingClientRect()];
      }),
    );
  }
  vm.runInNewContext(appearanceBootstrap, sandbox);
  const startupTheme = sandbox.document.documentElement.dataset.theme;
  migrateInterfaceStorage(persistedStorage);
  const controllerSource = readFileSync(new URL(file, import.meta.url), "utf8");
  const pickerSource = file.endsWith("/routes.js")
    ? readFileSync(
        new URL("../src/ui/route-options.js", import.meta.url),
        "utf8",
      )
    : "";
  const source = `${pickerSource}\n${controllerSource}`
    .replace(/^import[\s\S]*?;\n/gm, "")
    .replace(/export /g, "")
    .replace(/import\.meta\.url/g, '"https://local.test/routes.js"');
  const api = vm.runInNewContext(
    `${source}\n;({${exports.join(",")}})`,
    sandbox,
  );
  return {
    ...api,
    window: sandbox.window,
    element,
    document: sandbox.document,
    store,
    workerMessages,
    startupTheme,
    setSystemDark(value) {
      colorQuery.matches = value;
      colorQuery.dispatchEvent(new Event("change"));
    },
    setSystemReducedMotion(value) {
      motionQuery.matches = value;
      motionQuery.dispatchEvent(new Event("change"));
    },
    setNow(value) {
      clock = value;
    },
    setViewport(width, height) {
      sandbox.innerWidth = width;
      sandbox.innerHeight = height;
      sandbox.document.documentElement.clientHeight = height;
      sandbox.window.dispatchEvent(new Event("resize"));
    },
    tick(timestamp) {
      const next = animationFrames.entries().next().value;
      if (!next) return false;
      animationFrames.delete(next[0]);
      next[1](timestamp);
      return true;
    },
    animationFrames,
    flushTimers() {
      const pending = [...timers.values()];
      timers.clear();
      for (const callback of pending) callback();
    },
    mutate(target, attributeName = "hidden") {
      for (const observer of mutationObservers)
        if (
          observer.target === target &&
          observer.config.attributeFilter.includes(attributeName)
        )
          observer.callback([{ target, attributeName }]);
    },
    resize() {
      for (const { target, callback } of resizeObservers)
        callback([{ target }]);
    },
    reply(result, id = workerMessages.at(-1).id) {
      currentWorker.onmessage({ data: { result, id } });
    },
  };
}
function experienceHarness(saved, visualViewport, options = {}) {
  const h = harness(
    "../src/ui/experience.js",
    ["bindExperience", "readSaved"],
    saved,
    options,
  );
  h.window.visualViewport = visualViewport;
  const qualityCalls = [];
  const sceneThemes = [];
  const state = { search: [] };
  const api = h.bindExperience({
    state,
    scene: {
      setTheme(theme) {
        sceneThemes.push(theme);
      },
      setQuality(value) {
        qualityCalls.push(value);
      },
      setReducedMotion() {},
    },
    navigateRoom() {},
    toast() {},
  });
  return { ...h, ...api, state, qualityCalls, sceneThemes };
}
function routeHarness({
  nextInterface = false,
  findSavedPlace,
  chooseFloor: chooseFloorOverride,
  getUserOrigin,
  onLocate,
  onRefineLocation,
  onConfirmFloor,
  onPauseFollowing,
  onFloorContext,
  onShowPlace,
  finishInputEditing,
} = {}) {
  const h = harness(
    "../src/ui/routes.js",
    ["bindRoutes"],
    {},
    { nextInterface },
  );
  const state = {
    campus: { id: "a" },
    loading: 1,
    floor: { id: "a-floor1" },
    search: [],
    manifest: { campuses: [] },
  };
  const draws = [];
  const guidanceCalls = [];
  const guidanceOptions = [];
  const routeProgressCalls = [];
  const previewProgressCalls = [];
  const stepSelections = [];
  const sheetCalls = [];
  const navigationModes = [];
  const overviewCalls = [];
  const toasts = [];
  const scene = {
    setNavigationMode(active) {
      navigationModes.push(active);
    },
    clearRoute() {},
    setRoute(route) {
      draws.push(route);
    },
    setRouteOverview(value) {
      overviewCalls.push(value);
    },
    setRouteGuidance(sample, options) {
      guidanceCalls.push(sample);
      guidanceOptions.push(options);
    },
    setLiveRouteProgress(sample) {
      routeProgressCalls.push(sample);
    },
    setRoutePreviewProgress(sample) {
      previewProgressCalls.push(sample);
    },
    setRouteStepSelection(sample) {
      stepSelections.push(sample);
    },
  };
  const api = h.bindRoutes({
    state,
    findSavedPlace,
    getUserOrigin,
    onLocate,
    onRefineLocation,
    onConfirmFloor,
    onPauseFollowing,
    onFloorContext,
    onShowPlace,
    scene,
    loadCampus: async (id) => {
      state.campus = { id };
      state.loading++;
      return true;
    },
    chooseFloor(id, options) {
      if (chooseFloorOverride) return chooseFloorOverride(id, state, options);
      state.floor = { id };
      state.loading++;
      return true;
    },
    closeRoom() {},
    toast(message) {
      toasts.push(message);
    },
    updateUI() {},
    saveView() {},
    experience: {
      finishInputEditing,
      openSearch() {
        api.showSearch();
        sheetCalls.push("search");
      },
      expand(value) {
        sheetCalls.push(value ? "expanded" : "peek");
      },
      minimize() {
        sheetCalls.push("minimized");
      },
      remember() {},
    },
  });
  const room = (id, campusId = "a") => ({
    id,
    label: id,
    campusId,
    floorId: `${campusId}-floor1`,
  });
  api.setEndpoint("from", room("start"));
  api.setEndpoint("to", room("finish"));
  const result = {
    ok: true,
    campusId: "a",
    steps: [{ floorId: "a-floor1", text: "Пройдите к аудитории" }],
    segments: [{ floorId: "a-floor1", nodes: [{ physicalLevel: 1 }] }],
  };
  return {
    ...h,
    ...api,
    state,
    scene,
    draws,
    guidanceCalls,
    guidanceOptions,
    routeProgressCalls,
    previewProgressCalls,
    stepSelections,
    sheetCalls,
    navigationModes,
    overviewCalls,
    toasts,
    room,
    result,
  };
}

test("clearing either route input also clears its endpoint, retains the other and refocuses the field", () => {
  for (const key of ["from", "to"]) {
    const h = routeHarness({ nextInterface: true });
    const other = key === "from" ? "to" : "from";
    const keep = h.getEndpoints()[other];
    const labels = [];
    h.scene.setPlaceLabelCategory = (category) => labels.push(category);
    h.element("#route-" + key + "-clear").onclick();
    assert.equal(h.getEndpoints()[key], null);
    assert.equal(h.getEndpoints()[other], keep);
    const input = h.element("#route-" + key);
    assert.equal(input.value, "");
    assert.equal(input.focused, true);
    assert.equal(h.element("#route-results").hidden, false);
    assert.equal(labels.at(-1), null);
    const params = new URLSearchParams();
    h.appendURL(params);
    assert.equal(params.has(key), false);
    assert.equal(params.get(other), keep.id);
    input.value = "туалет Ж";
    input.oninput();
    assert.equal(labels.at(-1), "toilet");
    h.element("#route-swap").onclick();
    assert.equal(h.element("#route-" + other).value, "туалет Ж");
    assert.equal(h.getEndpoints()[key], keep);
  }
});

test("a shared route restores mapped stairs in Д and Г in both directions, including a landing absent from search", async () => {
  const read = (path) =>
    JSON.parse(readFileSync(new URL(path, import.meta.url)));
  const floor = read("../public/data/campuses/v-78/v-78-floor2.json");
  const graph = read("../public/data/routing/v-78.json");
  const search = withConfirmedStairSearch(
    read("../public/data/search-index.json"),
    [floor],
  );
  const d = "photo-stair:v78-Д-scan-v-78-floor2",
    g = "photo-stair:v78-Г-2-ЛК2";
  assert.ok(search.some((place) => place.id === d));
  assert.ok(!search.some((place) => place.id === g));
  for (const [from, to] of [
    [d, g],
    [g, d],
  ]) {
    const h = routeHarness({
      findSavedPlace: (id) => resolveSavedMapPlace(id, search, [floor], floor),
    });
    h.state.campus = { id: "v-78" };
    h.state.search = search;
    const saved = new URLSearchParams({ from, to });
    const pending = h.restore(saved);
    const message = h.workerMessages.at(-1);
    assert.equal(message.from.id, from);
    assert.equal(message.to.id, to);
    const route = findRoute(graph, message.from, message.to);
    assert.ok(route.ok);
    h.reply(route);
    await pending;
    assert.equal(h.getRoute().segments, route.segments);
    assert.ok(h.getRoute().hasCheckpoints);
    const restored = new URLSearchParams();
    h.appendURL(restored);
    assert.equal(restored.toString(), saved.toString());
  }
});

async function buildPreview(h) {
  h.result.segments[0].points = [
    [0, 0],
    [20, 0],
  ];
  h.result.steps[0].position = [0, 0];
  const pending = h.build();
  h.reply(h.result);
  await pending;
}

function routeVariants(base = {}) {
  const options = [
    [
      "library",
      "Через библиотеку",
      [
        [0, 0],
        [20, 0],
      ],
    ],
    [
      "street",
      "По улице",
      [
        [0, 0],
        [0, 30],
      ],
    ],
  ].map(([id, label, points], index) => ({
    id,
    label,
    description: `${label} · проверенный проход`,
    route: {
      ...base,
      ok: true,
      routeOptionId: id,
      routeOptionLabel: label,
      durationMinutes: index + 1,
      segments: [
        { floorId: "a-floor1", points, nodes: [{ physicalLevel: 1 }] },
      ],
      steps: [
        {
          kind: "start",
          text: label,
          floorId: "a-floor1",
          position: points[0],
        },
      ],
      edges: [{ id: `source-edge-${id}` }],
    },
  }));
  return { ...options[0].route, routeOptions: options };
}
const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

test("computed route variants wait for a choice and render the selected geometry and label", async () => {
  for (const choice of [0, 1]) {
    const h = routeHarness({ nextInterface: true });
    const result = routeVariants(h.result);
    const pending = h.build();
    h.reply(result);
    await flushPromises();
    const dialog = h.element("#route-choice-dialog");
    const buttons = h.element("#route-choice-list").querySelectorAll("button");
    assert.equal(dialog.open, true);
    assert.equal(buttons.length, 2);
    assert.equal(buttons[0].focused, true);
    assert.equal(
      h.draws.length,
      0,
      "no default path is drawn before the choice",
    );
    buttons[choice].onclick();
    await pending;
    assert.equal(dialog.open, false);
    assert.equal(h.element("#route-build").disabled, false);
    const selected = h.draws.at(-1);
    assert.equal(selected.routeOptionId, result.routeOptions[choice].id);
    assert.equal(selected.segments, result.routeOptions[choice].route.segments);
    assert.equal(selected.edges, result.routeOptions[choice].route.edges);
    assert.equal(
      h.element("#route-summary").children[0].textContent,
      result.routeOptions[choice].label,
    );
    assert.equal(h.element("#route-summary").children[0].tagName, "BUTTON");
    assert.equal(
      typeof h.element("#route-summary").children[0].onclick,
      "function",
    );
  }
});

test("canceling a first route choice never starts or draws either variant", async () => {
  const h = routeHarness({ nextInterface: true });
  const pending = h.build();
  h.reply(routeVariants(h.result));
  await flushPromises();
  h.element("#route-choice-close").onclick();
  await pending;
  assert.equal(h.draws.length, 0);
  assert.equal(h.element("#route-choice-dialog").open, false);
  assert.equal(h.element("#route-build").disabled, false);
  assert.equal(h.navigationModes.includes(true), false);
  assert.match(h.element("#route-status").textContent, /Выберите вариант/);
});

test("canceling a replacement choice keeps the previous route geometry, selection label and endpoints", async () => {
  const h = routeHarness({ nextInterface: true });
  const endpoints = h.getEndpoints();
  let pending = h.build();
  h.reply(routeVariants(h.result));
  await flushPromises();
  h.element("#route-choice-1").onclick();
  await pending;
  const previous = h.draws.at(-1),
    drawCount = h.draws.length;
  const label = h.element("#route-summary").children[0];
  pending = h.build();
  h.reply(routeVariants(h.result));
  await flushPromises();
  h.element("#route-choice-close").onclick();
  await pending;
  assert.equal(h.draws.length, drawCount);
  assert.equal(h.draws.at(-1), previous);
  assert.equal(previous.routeOptionId, "street");
  assert.equal(h.element("#route-summary").children[0], label);
  assert.equal(label.textContent, "По улице");
  assert.deepEqual(h.getEndpoints(), endpoints);
  assert.equal(h.element("#route-summary").hidden, false);
});

test("changing an endpoint while the choice is open cancels it and ignores stale choice buttons", async () => {
  const h = routeHarness();
  const pending = h.build();
  h.reply(routeVariants(h.result));
  await flushPromises();
  const oldButton = h.element("#route-choice-0").onclick;
  h.setEndpoint("to", h.room("new-destination"));
  await pending;
  oldButton();
  await flushPromises();
  assert.equal(h.element("#route-choice-dialog").open, false);
  assert.equal(h.draws.length, 0);
  assert.equal(h.getEndpoints().to.id, "new-destination");
  assert.equal(h.element("#route-panel").dataset.complete, "false");
});

test("a route with no alternative cancels an older pending choice instead of leaving a stale dialog", async () => {
  const h = harness(
    "../src/ui/route-options.js",
    ["createRouteOptionPicker"],
    {},
    { deferDialogClose: true },
  );
  const picker = h.createRouteOptionPicker();
  const old = picker.choose(routeVariants());
  const single = routeVariants().routeOptions[1].route;
  assert.equal(await picker.choose(single), single);
  assert.equal(await old, null);
  assert.equal(h.element("#route-choice-dialog").open, false);
  h.flushTimers();
});

test("a queued close event from an older choice cannot cancel a newly opened choice", async () => {
  const h = harness(
    "../src/ui/route-options.js",
    ["createRouteOptionPicker"],
    {},
    { deferDialogClose: true },
  );
  const picker = h.createRouteOptionPicker();
  const old = picker.choose(routeVariants());
  const current = picker.choose(routeVariants());
  assert.equal(await old, null);
  let settled = false;
  current.then(() => {
    settled = true;
  });
  h.flushTimers();
  await flushPromises();
  assert.equal(settled, false);
  assert.equal(h.element("#route-choice-dialog").open, true);
  h.element("#route-choice-1").onclick();
  assert.equal((await current).routeOptionId, "street");
  h.flushTimers();
});

test("native dialog close and explicit cancellation both resolve the choice without picking a path", async () => {
  for (const cancel of ["dialog", "picker"]) {
    const h = harness(
      "../src/ui/route-options.js",
      ["createRouteOptionPicker"],
      {},
      { deferDialogClose: true },
    );
    const picker = h.createRouteOptionPicker();
    const pending = picker.choose(routeVariants());
    if (cancel === "dialog") h.element("#route-choice-dialog").close();
    else picker.cancel();
    h.flushTimers();
    assert.equal(await pending, null);
    assert.equal(h.element("#route-choice-dialog").open, false);
  }
});

test("the separate route button opens the same draft and its back control returns to search", () => {
  const h = routeHarness();
  const endpoints = h.getEndpoints();
  h.showSearch();
  assert.equal(h.element("#route-panel").hidden, true);
  h.element("#route-open").dispatch("click");
  assert.equal(h.element("#route-panel").hidden, false);
  assert.equal(h.element("#explore-panel").hidden, true);
  assert.equal(h.sheetCalls.at(-1), "expanded");
  h.element("#route-back-search").dispatch("click");
  assert.equal(h.element("#route-panel").hidden, true);
  assert.equal(h.element("#explore-panel").hidden, false);
  assert.equal(h.sheetCalls.at(-1), "search");
  assert.deepEqual(h.getEndpoints(), endpoints);
});

test("opening a new route shows destination suggestions with both fields available before typing", () => {
  const h = routeHarness({ onLocate: () => assert.fail("GPS requested") });
  h.clear();
  const opener = h.element("#route-open");
  const to = h.element("#route-to");
  const list = h.element("#route-results");
  to.focus = () => assert.fail("the generic route button opened the keyboard");
  opener.onclick();
  h.document.dispatchEvent(
    Object.assign(new Event("click"), { composedPath: () => [opener] }),
  );
  assert.equal(to.value, "");
  assert.equal(list.hidden, false);
  h.state.search = [h.room("Г-209"), h.room("Г-210")];
  h.changedCampus();
  assert.match(list.innerHTML, /Г-209/);
  assert.match(list.innerHTML, /Г-210/);
  assert.doesNotMatch(list.innerHTML, /data-current-origin/);
});

test("tapping the route button on a tablet keeps suggestions visible without a keyboard", () => {
  const h = routeHarness();
  h.clear();
  h.setViewport(1032, 1244);
  h.element("#route-to").focus = () => assert.fail("unexpected focus");
  h.element("#route-open").onclick({ pointerType: "touch", detail: 1 });
  assert.equal(h.element("#route-results").hidden, false);
  assert.deepEqual({ ...h.getEndpoints() }, { from: null, to: null });
});

test("desktop route opening focuses the required field without changing the endpoints", () => {
  const h = routeHarness();
  h.clear();
  h.setViewport(1280, 720);
  let focused = 0;
  h.element("#route-to").focus = () => focused++;
  h.element("#route-open").onclick();
  assert.equal(focused, 1);
  assert.deepEqual({ ...h.getEndpoints() }, { from: null, to: null });
});

test("desktop planning between rooms opens manual steps without requesting GPS", async () => {
  const h = routeHarness({
    nextInterface: true,
    onLocate: () => assert.fail("planning requested GPS"),
  });
  h.setViewport(1280, 720);
  h.result.steps.push({
    floorId: "a-floor1",
    text: "Войдите в аудиторию",
    position: [20, 0],
  });
  await buildPreview(h);
  assert.match(h.element("#route-dock-next").innerHTML, /Посмотреть шаги/);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.document.body.dataset.routeNavigation, "true");
  assert.equal(h.element("#route-dock-progress").hidden, false);
  assert.equal(h.element("#route-dock-progress-bar").value, 0);
  h.element("#route-dock-next").dispatch("click");
  assert.match(h.element("#route-dock-meta").textContent, /шаг 2/);
  assert.equal(h.previewProgressCalls.at(-1).distance, 10);
  assert.equal(h.element("#route-dock-progress-bar").value, 50);
  h.element("#route-dock-next").dispatch("click");
  assert.match(h.element("#route-dock-meta").textContent, /шаг 3/);
  assert.equal(h.previewProgressCalls.at(-1).distance, 20);
  assert.equal(h.element("#route-dock-progress-bar").value, 100);
  assert.match(h.element("#route-dock-completed").textContent, /По шагам/);
  h.element("#route-dock-previous").dispatch("click");
  assert.equal(h.previewProgressCalls.at(-1).distance, 10);
  h.element("#route-dock-previous").dispatch("click");
  assert.match(h.element("#route-dock-meta").textContent, /шаг 1/);
  assert.equal(h.previewProgressCalls.at(-1).distance, 0);
  assert.equal(h.element("#route-dock-progress-bar").value, 0);
  assert.ok(h.routeProgressCalls.every((sample) => sample === null));
});

test("desktop collapse releases content focus and resizing back to mobile restores its normal sheet", () => {
  const h = experienceHarness({}, null, { width: 1280, height: 720 });
  const sidebar = h.element(".sidebar");
  const content = h.element(".sidebar-scroll");
  h.element("#desktop-collapse").onclick();
  assert.equal(sidebar.dataset.desktopCollapsed, "true");
  assert.equal(content.inert, true);
  h.setViewport(1200, 700);
  assert.equal(sidebar.dataset.desktopCollapsed, "true");
  assert.equal(
    h.element("#desktop-search").attributes["aria-expanded"],
    "false",
  );
  assert.equal(content.inert, true);
  h.openSearch();
  assert.equal(sidebar.dataset.desktopCollapsed, "false");
  assert.equal(content.inert, false);
  h.element("#desktop-collapse").onclick();
  h.setViewport(390, 844);
  h.window.dispatchEvent(new Event("resize"));
  assert.equal(sidebar.dataset.desktopCollapsed, "false");
  assert.equal(content.inert, false);
});

test("a tap retargeted to the mobile sheet after focus keeps the empty origin suggestions open", () => {
  const h = routeHarness({ onLocate: () => assert.fail("GPS requested") });
  h.clear();
  const from = h.element("#route-from");
  const results = h.element("#route-results");
  const sidebar = h.element(".sidebar");
  h.document.activeElement = from;
  from.onfocus();
  h.document.dispatchEvent(
    Object.assign(new Event("click"), { composedPath: () => [sidebar] }),
  );
  assert.equal(results.hidden, false);
  assert.match(results.innerHTML, /От моего местоположения/);
  h.document.dispatchEvent(
    Object.assign(new Event("click"), { composedPath: () => [] }),
  );
  assert.equal(results.hidden, true);
  from.onclick();
  assert.equal(
    results.hidden,
    false,
    "tapping the focused field reopens results",
  );
});

test("a fresh installation snaps the walking marker only after an explicit start", async () => {
  const settings = experienceHarness().state;
  assert.equal(settings.routeAutoStart, false);
  assert.equal(settings.routeSnapEnabled, true);
  let calls = 0;
  const h = await liveRouteHarness({
    nextInterface: true,
    onLocate: () => calls++,
    configureRoute(h) {
      h.state.routeSnapEnabled = settings.routeSnapEnabled;
      h.state.routeAutoStart = settings.routeAutoStart;
    },
    beforeStart() {
      assert.equal(calls, 0);
    },
  });
  assert.equal(calls, 1);
  h.emitGps([0, 1]);
  h.emitGps([2, 1]);
  assert.deepEqual(h.routeLocationMatch(h.state.userLocation).point, [2, 0]);
  h.state.routeSnapEnabled = false;
  h.routeSnapChanged();
  assert.equal(h.routeLocationMatch(h.state.userLocation), null);
  assert.equal(h.element("#route-panel").dataset.guiding, "true");
  assert.deepEqual(h.state.userLocation.point, [2, 1]);
  assert.equal(calls, 1);
  h.clear();
});

test("explicit auto-start applies to a route build, while opening a shared route only previews it", async () => {
  let calls = 0;
  const h = routeHarness({ nextInterface: true, onLocate: () => calls++ });
  h.state.routeAutoStart = true;
  h.state.routeSnapEnabled = true;
  h.state.search = [h.room("start"), h.room("finish")];
  h.result.segments[0].points = [
    [0, 0],
    [20, 0],
  ];
  h.result.steps[0].position = [0, 0];
  const restored = h.restore(new URLSearchParams("from=start&to=finish"));
  h.reply(h.result);
  await restored;
  assert.equal(calls, 0);
  assert.equal(h.getRoute().segments, h.result.segments);
  await buildPreview(h);
  assert.equal(calls, 1);
  assert.equal(h.element("#route-panel").dataset.guiding, "true");
  h.clear();
});

test("dragging mobile sheet up/down keeps its position after the synthesized click", () => {
  const h = experienceHarness();
  const handle = h.element("#sheet-toggle"),
    sheet = h.element(".sidebar");
  handle.dispatch("pointerdown", { clientY: 300, pointerId: 1 });
  handle.dispatch("pointerup", { clientY: 200, pointerId: 1 });
  handle.dispatch("click");
  assert.equal(sheet.classList.contains("expanded"), true);
  handle.dispatch("pointerdown", { clientY: 200, pointerId: 2 });
  handle.dispatch("pointerup", { clientY: 300, pointerId: 2 });
  handle.dispatch("click");
  assert.equal(sheet.classList.contains("expanded"), false);
  handle.dispatch("click", { detail: 0 });
  assert.equal(
    sheet.classList.contains("expanded"),
    true,
    "keyboard activation still toggles",
  );
});

test("the sheet can be swiped to the bottom, reopened and revealed by search/navigation", () => {
  const h = experienceHarness();
  const handle = h.element("#sheet-toggle"),
    sheet = h.element(".sidebar"),
    content = h.element(".sidebar-scroll");
  const search = h.element("#search");
  let focused = false;
  search.focus = () => {
    assert.equal(content.inert, false, "the input is enabled before focus");
    focused = true;
    search.dispatch("focus");
  };
  assert.equal(sheet.classList.contains("minimized"), true);
  handle.dispatch("pointerdown", { clientY: 400, pointerId: 1 });
  handle.dispatch("pointermove", { clientY: 530, pointerId: 1 });
  assert.equal(sheet.style.values.get("--sheet-drag"), "130px");
  handle.dispatch("pointerup", { clientY: 530, pointerId: 1 });
  handle.dispatch("click");
  assert.equal(sheet.classList.contains("minimized"), true);
  assert.equal(content.inert, true, "offscreen controls cannot receive focus");
  assert.equal(content.attributes["aria-hidden"], "true");
  assert.equal(
    handle.attributes["aria-label"],
    "Аудитория или место — открыть поиск",
  );
  assert.equal(sheet.style.values.has("--sheet-drag"), false);
  handle.dispatch("click", { detail: 0 });
  assert.equal(sheet.classList.contains("minimized"), false);
  assert.equal(sheet.classList.contains("expanded"), true);
  assert.equal(content.inert, false);
  assert.equal(focused, true, "one tap focuses the actual search input");
  assert.equal(sheet.dataset.editingField, "search");
  h.finishInputEditing();
  h.expand(true);
  handle.dispatch("pointerdown", { clientY: 200, pointerId: 2 });
  handle.dispatch("pointerup", { clientY: 650, pointerId: 2 });
  handle.dispatch("click");
  assert.equal(
    sheet.classList.contains("minimized"),
    true,
    "one long downward swipe can pass the middle position",
  );
  h.expand(false);
  assert.equal(
    sheet.classList.contains("minimized"),
    false,
    "a selected room or completed route reveals its card again",
  );
  assert.equal(content.inert, false);
});

test("canceled or unrelated pointers cannot collapse the sheet; keyboard arrows reach every position", () => {
  const h = experienceHarness();
  const handle = h.element("#sheet-toggle"),
    sheet = h.element(".sidebar");
  h.expand(true);
  handle.dispatch("pointerdown", { clientY: 200, pointerId: 1 });
  handle.dispatch("pointermove", { clientY: 600, pointerId: 2 });
  handle.dispatch("pointerup", { clientY: 600, pointerId: 2 });
  assert.equal(sheet.classList.contains("expanded"), true);
  handle.dispatch("pointercancel", { pointerId: 1 });
  handle.dispatch("click");
  assert.equal(sheet.classList.contains("expanded"), true);
  assert.equal(sheet.classList.contains("minimized"), false);
  handle.dispatch("keydown", { key: "ArrowDown" });
  assert.equal(sheet.classList.contains("expanded"), false);
  handle.dispatch("keydown", { key: "ArrowDown" });
  assert.equal(sheet.classList.contains("minimized"), true);
  handle.dispatch("keydown", { key: "ArrowUp" });
  assert.equal(sheet.classList.contains("minimized"), false);
  handle.dispatch("keydown", { key: "ArrowUp" });
  assert.equal(sheet.classList.contains("expanded"), true);
});

test("plain mobile search returns directly to its compact entry and keeps the query", () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const h = experienceHarness({}, null, { width, height });
    const sidebar = h.element(".sidebar"),
      handle = h.element("#sheet-toggle"),
      search = h.element("#search"),
      content = h.element(".sidebar-scroll");
    h.element("#explore-panel").hidden = false;
    h.element("#route-panel").hidden = true;
    h.element("#room-card").hidden = true;
    search.focus = () => {
      h.document.activeElement = search;
      search.dispatch("focus");
    };
    search.blur = () => {
      h.document.activeElement = null;
    };
    handle.focus = () => {
      h.document.activeElement = handle;
    };
    for (const query of ["", "Г-209"]) {
      search.value = query;
      h.openSearch();
      assert.equal(h.getSheetState(), "expanded");
      assert.equal(sidebar.dataset.editingField, "search");
      assert.equal(h.document.activeElement, search);
      assert.equal(h.finishInputEditing(), true);
      assert.equal(h.getSheetState(), "minimized");
      assert.equal(sidebar.dataset.inputEditing, "false");
      assert.equal(content.inert, true);
      assert.equal(h.document.activeElement, handle);
      assert.equal(search.value, query);
      handle.dispatch("click", { detail: 0 });
      assert.equal(h.getSheetState(), "expanded");
      assert.equal(h.document.activeElement, search);
      assert.equal(search.value, query);
      h.finishInputEditing();
    }
  }
});

test("phone place cards have no empty full-screen stop and tapping the handle returns to the map", () => {
  const h = experienceHarness({}, null, { width: 390, height: 844 });
  const handle = h.element("#sheet-toggle");
  h.element(".sidebar").dataset.place = "true";
  h.element("#room-card").hidden = false;
  h.element("#route-panel").hidden = true;
  h.expand(false);
  assert.equal(handle.attributes["aria-expanded"], "true");
  assert.equal(handle.attributes["aria-label"], "Свернуть панель");
  handle.dispatch("keydown", { key: "ArrowUp" });
  assert.equal(h.getSheetState(), "peek");
  handle.dispatch("click");
  assert.equal(h.getSheetState(), "minimized");
  assert.equal(handle.attributes["aria-expanded"], "false");
  h.element(".sidebar").dataset.place = "false";
  h.element("#room-card").hidden = true;
  handle.dispatch("click");
  assert.equal(h.getSheetState(), "expanded");
});

test("plain search skips the middle drag/key stop but place cards and routes keep it", () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const h = experienceHarness({}, null, { width, height });
    const handle = h.element("#sheet-toggle"),
      room = h.element("#room-card"),
      route = h.element("#route-panel");
    h.element("#explore-panel").hidden = false;
    room.hidden = true;
    route.hidden = true;
    h.expand(true);
    handle.dispatch("pointerdown", { clientY: 200, pointerId: 1 });
    handle.dispatch("pointerup", { clientY: 300, pointerId: 1 });
    handle.dispatch("click");
    assert.equal(h.getSheetState(), "minimized");
    handle.dispatch("keydown", { key: "ArrowUp" });
    assert.equal(h.getSheetState(), "expanded");
    handle.dispatch("keydown", { key: "ArrowDown" });
    assert.equal(h.getSheetState(), "minimized");
    room.hidden = false;
    h.expand(false);
    assert.equal(h.getSheetState(), "peek");
    assert.equal(h.element(".sidebar-scroll").inert, false);
    room.hidden = true;
    h.mutate(room);
    assert.equal(
      h.getSheetState(),
      "minimized",
      "closing the card restores compact search",
    );
    route.hidden = false;
    h.element("#explore-panel").hidden = true;
    h.expand(false);
    assert.equal(
      h.getSheetState(),
      "peek",
      "route content retains its middle position",
    );
  }
});

test("Escape and Android Back close plain search without an intermediate panel", () => {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const h = experienceHarness({}, null, { width, height });
    h.element("#route-panel").hidden = true;
    h.element("#room-card").hidden = true;
    const search = h.element("#search");
    search.focus = () => search.dispatch("focus");
    for (const close of [
      () =>
        h.element(".sidebar").dispatch("keydown", {
          key: "Escape",
          stopPropagation() {},
        }),
      () =>
        h.window.dispatchEvent(new Event("atlas:back", { cancelable: true })),
    ]) {
      h.openSearch();
      h.setViewport(width, height - 150);
      assert.equal(
        h.getSheetState(),
        "expanded",
        "keyboard resize keeps the full editor",
      );
      assert.equal(h.element(".sidebar").dataset.editingField, "search");
      close();
      assert.equal(h.getSheetState(), "minimized");
      assert.equal(h.element(".sidebar").dataset.inputEditing, "false");
      h.setViewport(width, height);
    }
  }
});

test("desktop search retains its panel when asked to use the middle position", () => {
  const h = experienceHarness({}, null, { width: 1366, height: 900 });
  h.element("#route-panel").hidden = true;
  h.element("#room-card").hidden = true;
  h.expand(false);
  assert.equal(h.getSheetState(), "peek");
  assert.equal(h.element(".sidebar-scroll").inert, false);
});

test("Android Back closes search suggestions before collapsing the sheet or leaving the app", () => {
  const h = experienceHarness();
  const back = () => {
    const event = new Event("atlas:back", { cancelable: true });
    h.window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  h.element("#results").hidden = false;
  h.element("#route-results").hidden = true;
  h.expand(true);
  assert.equal(back(), true);
  assert.equal(h.element("#results").hidden, true);
  assert.equal(h.element("#search").attributes["aria-expanded"], "false");
  assert.equal(h.element(".sidebar").classList.contains("expanded"), false);
  assert.equal(back(), false);
  h.element("#route-results").hidden = false;
  h.expand(true);
  assert.equal(back(), true);
  assert.equal(h.element("#route-results").hidden, true);
  assert.equal(h.element("#route-from").attributes["aria-expanded"], "false");
  assert.equal(h.element("#route-to").attributes["aria-expanded"], "false");
  assert.equal(h.element(".sidebar").classList.contains("expanded"), true);
  assert.equal(back(), true);
  assert.equal(h.element(".sidebar").classList.contains("expanded"), false);
});

test("the expanded sheet follows an overlay keyboard and releases its viewport offsets when collapsed", () => {
  const visualViewport = Object.assign(new EventTarget(), {
    scale: 1,
    height: 500,
    offsetTop: 24,
  });
  const h = experienceHarness(undefined, visualViewport);
  const bounds = h.element(".sidebar").style.values;
  h.expand(true);
  assert.equal(bounds.get("--sheet-viewport-top"), "24px");
  assert.equal(bounds.get("--sheet-viewport-bottom"), "320px");
  visualViewport.height = 844;
  visualViewport.offsetTop = 0;
  visualViewport.dispatchEvent(new Event("resize"));
  assert.equal(bounds.get("--sheet-viewport-bottom"), "0px");
  h.expand(false);
  assert.equal(bounds.has("--sheet-viewport-top"), false);
  assert.equal(bounds.has("--sheet-viewport-bottom"), false);
});

test("recent place chips follow the campus while favorites remain available across campuses", () => {
  const h = experienceHarness({
    "atlas:recent": '["entrance-b","entrance-a","favorite-b"]',
    "atlas:favorites": '["favorite-b"]',
  });
  h.state.search = [
    { id: "entrance-a", campusId: "a", label: "Главный вход" },
    { id: "entrance-b", campusId: "b", label: "Главный вход" },
    { id: "favorite-b", campusId: "b", label: "Буфет" },
  ];
  for (const campus of ["a", "b", "a"]) {
    h.state.campus = { id: campus };
    h.renderSaved();
    const chips = h.element("#saved-places").innerHTML;
    const ids = [...chips.matchAll(/data-saved="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids, ["favorite-b", "entrance-" + campus]);
  }
});

test("malformed saved arrays/settings cannot prevent startup or favorite/history controls", () => {
  for (const value of ["{}", '"broken"', "12", "null"]) {
    const h = experienceHarness({
      "atlas:favorites": value,
      "atlas:recent": value,
      "atlas:settings": value,
    });
    assert.doesNotThrow(() => h.renderSaved());
    assert.doesNotThrow(() => h.remember({ id: "a" }));
    assert.equal(h.favorite({ id: "a" }), true);
  }
  const h = experienceHarness({
    "atlas:favorites": '[1,null,"a"]',
    "atlas:settings": '{"theme":7,"motion":"bad","quality":"unknown"}',
  });
  assert.equal(JSON.stringify(h.readSaved("favorites", [])), '["a"]');
  const settingsKey = variantStorageKey("atlas:settings");
  const settings = JSON.parse(h.store.get(settingsKey));
  assert.deepEqual(settings, {
    theme: "system",
    quality: "balanced",
    frameRate: "auto",
    animations: true,
    headingFollow: true,
    routeSnap: true,
    routeAutoStart: false,
  });
  h.element("#heading-follow-setting").onchange({ target: { checked: false } });
  assert.equal(JSON.parse(h.store.get(settingsKey)).headingFollow, false);
  h.element("#route-snap-setting").onchange({ target: { checked: false } });
  assert.equal(JSON.parse(h.store.get(settingsKey)).routeSnap, false);
  const restored = experienceHarness(Object.fromEntries(h.store));
  assert.equal(restored.element("#route-snap-setting").checked, false);
});

test("one finger zoom and left side controls default off and persist independently", () => {
  const h = experienceHarness();
  const zoom = h.element("#quick-zoom-setting"),
    left = h.element("#left-controls-setting");
  assert.equal(zoom.checked, false);
  assert.equal(left.checked, false);
  left.checked = true;
  left.onchange();
  const h2 = experienceHarness(Object.fromEntries(h.store));
  assert.equal(h2.element("#left-controls-setting").checked, true);
  assert.equal(h2.element("#quick-zoom-setting").checked, false);
  zoom.checked = true;
  zoom.onchange();
  left.checked = false;
  left.onchange();
  const h3 = experienceHarness(Object.fromEntries(h.store));
  assert.equal(h3.element("#left-controls-setting").checked, false);
  assert.equal(h3.element("#quick-zoom-setting").checked, true);
});

test("existing route preferences survive migration and auto-start can be changed independently", () => {
  const key = variantStorageKey("atlas:settings");
  for (const old of [false, true]) {
    const h = experienceHarness({ [key]: JSON.stringify({ routeSnap: old }) });
    assert.equal(h.state.routeSnapEnabled, old);
    assert.equal(h.state.routeAutoStart, old);
    h.element("#route-auto-start-setting").onchange({
      target: { checked: !old },
    });
    const restored = experienceHarness(Object.fromEntries(h.store));
    assert.equal(restored.state.routeSnapEnabled, old);
    assert.equal(restored.state.routeAutoStart, !old);
  }
});

test("browser scheme, viewport tint and WebGL follow the same effective theme", () => {
  const key = variantStorageKey("atlas:settings");
  const legacy = "atlas:settings";
  const migration = "atlas:single-interface-storage:v1";
  const saved = (theme) => JSON.stringify({ theme });
  for (const [store, startup, preference] of [
    [{}, "dark", "system"],
    [{ [key]: saved("light") }, "light", "light"],
    [{ [legacy]: saved("light") }, "light", "light"],
    [{ [legacy]: saved("light"), [key]: saved("dark") }, "dark", "dark"],
    [{ [legacy]: saved("light"), [migration]: "1" }, "dark", "system"],
    [{ [key]: saved("winter") }, "dark", "system"],
    [{ [key]: "{broken" }, "dark", "system"],
  ]) {
    const h = experienceHarness(store, undefined, { systemDark: true });
    assert.equal(h.startupTheme, startup);
    assert.deepEqual(h.sceneThemes, [startup]);
    assert.equal(h.element("#theme-setting").value, preference);
  }
  const h = experienceHarness({}, undefined, { systemDark: true });
  const appearance = (theme) => {
    const root = h.document.documentElement;
    const color = theme === "dark" ? "#111a28" : "#eef1f5";
    assert.equal(root.dataset.theme, theme);
    assert.equal(root.style.colorScheme, theme);
    assert.equal(h.element('meta[name="color-scheme"]').content, theme);
    assert.equal(root.style.backgroundColor, color);
    assert.equal(h.element('meta[name="theme-color"]').content, color);
    assert.equal(h.sceneThemes.at(-1), theme);
  };
  const select = (value) => {
    h.element("#theme-setting").dispatch("change", { target: { value } });
    assert.equal(JSON.parse(h.store.get(key)).theme, value);
  };
  appearance("dark");
  select("light");
  appearance("light");
  h.setSystemDark(false);
  h.setSystemDark(true);
  appearance("light");
  select("system");
  appearance("dark");
  select("dark");
  h.setSystemDark(false);
  appearance("dark");
  select("system");
  appearance("light");
  h.setSystemDark(true);
  appearance("dark");
  assert.deepEqual(h.sceneThemes, ["dark", "light", "dark", "light", "dark"]);
});

test("animations are on by default and remember app and legacy choices independently of system motion", () => {
  const key = variantStorageKey("atlas:settings");
  const h = experienceHarness({}, undefined, { reducedMotion: true });
  const setting = h.element("#motion-setting");
  const { dataset } = h.document.documentElement;
  assert.equal(setting.checked, true);
  assert.equal(dataset.animations, "true");
  assert.equal(dataset.reducedMotion, "true");
  const changes = [];
  h.document.addEventListener("atlas:motion-change", (event) => {
    changes.push(event.detail.reducedMotion);
  });
  h.setSystemReducedMotion(false);
  assert.equal(dataset.reducedMotion, "false");
  assert.equal(JSON.parse(h.store.get(key)).animations, true);

  setting.dispatch("change", { target: { checked: false } });
  assert.equal(dataset.animations, "false");
  assert.equal(dataset.reducedMotion, "true");
  assert.deepEqual(changes, [false, true]);
  const restored = experienceHarness(Object.fromEntries(h.store));
  assert.equal(restored.element("#motion-setting").checked, false);
  assert.equal(restored.document.documentElement.dataset.reducedMotion, "true");
  restored.element("#motion-setting").dispatch("change", {
    target: { checked: true },
  });
  assert.equal(
    restored.document.documentElement.dataset.reducedMotion,
    "false",
  );
  assert.equal(JSON.parse(restored.store.get(key)).animations, true);

  for (const motion of [true, false]) {
    const legacy = experienceHarness({ [key]: JSON.stringify({ motion }) });
    const migrated = JSON.parse(legacy.store.get(key));
    assert.equal(legacy.element("#motion-setting").checked, !motion);
    assert.equal(migrated.animations, !motion);
    assert.equal(Object.hasOwn(migrated, "motion"), false);
  }
});

test("canceling a route during worker calculation cannot restore its path", async () => {
  const h = routeHarness();
  const pending = h.build();
  assert.equal(h.workerMessages.length, 1);
  h.element("#route-clear").onclick();
  h.reply(h.result);
  await pending;
  assert.equal(h.getRoute(), null);
  assert.equal(h.draws.length, 0);
  assert.equal(h.element("#route-build").disabled, false);
});

test("manual floor navigation during calculation cancels result and resolves loading status", async () => {
  const h = routeHarness();
  const pending = h.build();
  h.state.loading++;
  h.reply(h.result);
  await pending;
  assert.equal(h.getRoute(), null);
  assert.match(h.element("#route-status").textContent, /изменилась|отмен/);
  assert.equal(h.element("#route-build").disabled, false);
});

test("an older worker result cannot overwrite a newer endpoint selection", async () => {
  const h = routeHarness();
  const first = h.build();
  const firstId = h.workerMessages[0].id;
  h.setEndpoint("to", h.room("new-finish"));
  const second = h.build();
  h.reply({ ...h.result, marker: "new" });
  await second;
  h.reply({ ...h.result, marker: "old" }, firstId);
  await first;
  assert.equal(h.getRoute().marker, "new");
  assert.equal(h.draws.length, 1);
});

test("cross-campus endpoints never start an indoor worker calculation", async () => {
  const h = routeHarness();
  h.setEndpoint("to", h.room("other-campus", "b"));
  await h.build();
  assert.equal(h.workerMessages.length, 0);
  assert.match(h.element("#route-status").textContent, /внешний маршрут/);
});

test("editing a built route retains both validated endpoints and recalculates changed destination", async () => {
  const h = routeHarness();
  const first = h.build();
  h.reply(h.result);
  await first;
  h.element("#route-edit").onclick();
  assert.equal(h.getRoute(), null);
  assert.equal(h.element("#route-panel").dataset.complete, "false");
  assert.equal(h.element("#route-from").value, "start");
  assert.equal(h.element("#route-to").value, "finish");
  const params = new URLSearchParams();
  h.appendURL(params);
  assert.equal(params.get("from"), "start");
  assert.equal(params.get("to"), "finish");
  h.setEndpoint("to", h.room("new-finish"));
  const second = h.build();
  assert.equal(h.workerMessages.at(-1).from.id, "start");
  assert.equal(h.workerMessages.at(-1).to.id, "new-finish");
  h.reply({ ...h.result, marker: "edited" });
  await second;
  assert.equal(h.getRoute().marker, "edited");
});

test("a saved route never replaces the header of an explicitly selected place or wing", async () => {
  const h = routeHarness();
  h.result.segments[0].nodes[0] = {
    physicalLevel: 2,
    sourceLevel: 1,
    building: "Г",
  };
  const pending = h.build();
  h.reply(h.result);
  await pending;
  const header = h.element("#focus-floor-status");
  h.state.selected = { id: "А-146", building: "А" };
  header.innerHTML = "1 этаж · корпус А";
  h.syncView();
  assert.equal(header.innerHTML, "1 этаж · корпус А");
  h.state.selected = null;
  h.state.building = "А";
  h.syncView();
  assert.equal(header.innerHTML, "1 этаж · корпус А");
  h.state.building = null;
  h.syncView();
  assert.match(
    header.innerHTML,
    /2 этаж · корпус Г/,
    "route focus still provides its header when the map returns to the route",
  );
});

test("route build focuses its first local section and preview pauses before a manual floor hand-off", async () => {
  const h = routeHarness();
  h.result.steps = [
    {
      kind: "start",
      floorId: "a-floor1",
      position: [0, 0],
      text: "Начните здесь",
    },
    {
      kind: "stairs",
      floorId: "a-floor1",
      targetFloorId: "a-floor2",
      position: [0.44, 0],
      text: "Поднимитесь по лестнице",
    },
    {
      kind: "arrive",
      floorId: "a-floor2",
      position: [20.44, 20],
      text: "Назначение",
    },
  ];
  h.result.segments = [
    {
      floorId: "a-floor1",
      points: [
        [0, 0],
        [0.44, 0],
      ],
      nodes: [{ physicalLevel: 1 }],
    },
    {
      floorId: "a-floor2",
      points: [
        [20, 20],
        [20.44, 20],
      ],
      nodes: [{ physicalLevel: 2 }],
    },
  ];
  h.result.transitions = [
    {
      fromFloorId: "a-floor1",
      toFloorId: "a-floor2",
      point: [0.44, 0],
      targetPoint: [20, 20],
      label: "Поднимитесь на 2 этаж",
    },
  ];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  assert.equal(h.guidanceCalls.at(-1).floorId, "a-floor1");
  assert.deepEqual(Array.from(h.guidanceCalls.at(-1).position), [0, 0]);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  h.tick(0);
  h.tick(100);
  assert.ok(h.guidanceCalls.at(-1).distance > 0);
  h.tick(200);
  assert.equal(h.guidanceCalls.at(-1).atEnd, true);
  assert.equal(h.state.floor.id, "a-floor1");
  assert.equal(h.animationFrames.size, 0, "no frame crosses the stair gap");
  assert.equal(h.element("#route-next-section").hidden, false);
  h.element("#route-next-section").dispatch("click");
  assert.equal(h.state.floor.id, "a-floor2");
  assert.deepEqual(Array.from(h.guidanceCalls.at(-1).position), [20, 20]);
  assert.equal(
    h.animationFrames.size,
    0,
    "the next section waits for its own preview action",
  );
});

test("manual guidance slider and map interaction pause preview, while cancellation clears its marker", async () => {
  const h = routeHarness();
  h.result.segments[0].points = [
    [0, 0],
    [20, 0],
  ];
  h.result.steps[0].position = [0, 0];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  h.tick(0);
  h.tick(100);
  h.pauseGuidance();
  assert.equal(h.animationFrames.size, 0);
  const slider = h.element("#route-progress-position");
  slider.value = "500";
  slider.dispatch("input");
  assert.deepEqual(Array.from(h.guidanceCalls.at(-1).position), [10, 0]);
  assert.equal(h.previewProgressCalls.at(-1).distance, 10);
  assert.equal(h.animationFrames.size, 0);
  h.element("#route-clear").onclick();
  assert.equal(h.guidanceCalls.at(-1), null);
  assert.equal(h.previewProgressCalls.at(-1), null);
  assert.equal(h.getRoute(), null);
});

test("disabling animations cancels route playback and leaves manual route preview available", async () => {
  const h = routeHarness();
  h.result.segments[0].points = [
    [0, 0],
    [20, 0],
  ];
  h.result.steps[0].position = [0, 0];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  const play = h.element("#route-preview-play");
  play.dispatch("click");
  assert.equal(h.animationFrames.size, 1);

  function setReducedMotion(reducedMotion) {
    h.document.documentElement.dataset.reducedMotion = String(reducedMotion);
    h.document.dispatchEvent(
      new CustomEvent("atlas:motion-change", { detail: { reducedMotion } }),
    );
  }
  setReducedMotion(true);
  assert.equal(play.hidden, true);
  assert.equal(h.animationFrames.size, 0);
  play.dispatch("click");
  assert.equal(h.animationFrames.size, 0);
  const slider = h.element("#route-progress-position");
  slider.value = "500";
  slider.dispatch("input");
  assert.deepEqual(Array.from(h.guidanceCalls.at(-1).position), [10, 0]);

  setReducedMotion(false);
  assert.equal(play.hidden, false);
  assert.equal(h.animationFrames.size, 0, "playback restarts on demand");
  play.dispatch("click");
  assert.equal(h.animationFrames.size, 1);
});

test("external overview, floor or place navigation pauses preview without returning to its section", async () => {
  for (const navigate of [
    (state) => {
      state.mode = "overview";
      state.floor = null;
    },
    (state) => (state.floor = { id: "a-floor2" }),
    (state) => (state.selected = { id: "a-room", floorId: "a-floor1" }),
    (state) => state.loading++,
  ]) {
    const h = routeHarness();
    await buildPreview(h);
    h.element("#route-dock-next").dispatch("click");
    h.element("#route-preview-play").dispatch("click");
    const drawCount = h.draws.length;
    navigate(h.state);
    const selectedFloor = h.state.floor;
    h.tick(100);
    assert.equal(h.animationFrames.size, 0);
    assert.equal(h.draws.length, drawCount, "no preview floor rebuild occurs");
    assert.equal(h.state.floor, selectedFloor);
    assert.equal(h.guidanceCalls.at(-1), null);
  }
});

test("a canceled animation callback cannot move or schedule frames for a newer preview", async () => {
  const h = routeHarness();
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  const oldCallback = h.animationFrames.values().next().value;
  h.pauseGuidance();
  h.element("#route-preview-play").dispatch("click");
  const callCount = h.guidanceCalls.length;
  oldCallback(1000);
  assert.equal(h.guidanceCalls.length, callCount);
  assert.equal(h.animationFrames.size, 1);
  h.tick(1000);
  h.tick(1100);
  assert.ok(h.guidanceCalls.at(-1).distance > 0);
});

test("returning from an exterior wing opens the full route floor once and keeps the attached route", async () => {
  const openings = [];
  const h = routeHarness({
    chooseFloor(id, state) {
      openings.push([id, state.building]);
      state.floor = { id };
      state.mode = "floor";
      return true;
    },
  });
  await buildPreview(h);
  h.state.mode = "overview";
  h.state.building = "Д";
  h.state.floor = null;
  h.scene.route = h.getRoute();
  const draws = h.draws.length;
  openings.length = 0;
  assert.ok(h.projectionChanged({ floorId: "a-floor1", showNeighbors: true }));
  assert.deepEqual(openings, [["a-floor1", null]]);
  assert.equal(h.draws.length, draws);
  assert.equal(h.state.floor.id, "a-floor1");
});

test("a projection change preserves a manually selected route floor", async () => {
  const h = routeHarness();
  h.result.segments.push({
    floorId: "a-floor2",
    points: [
      [30, 0],
      [40, 0],
    ],
    nodes: [{ physicalLevel: 2 }],
  });
  await buildPreview(h);
  h.showFloor("a-floor2");
  h.projectionChanged();
  assert.equal(h.state.floor.id, "a-floor2");
  assert.equal(h.guidanceCalls.at(-1), null);
  assert.equal(h.animationFrames.size, 0);
});

test("an unavailable floor never receives a route marker or a false floor header", async () => {
  const h = routeHarness({
    chooseFloor(id, state) {
      if (id === "a-floor2") return false;
      state.floor = { id };
      state.loading++;
      return true;
    },
  });
  await buildPreview(h);
  const drawCount = h.draws.length;
  const oldHeader = h.element("#focus-floor-status").innerHTML;
  assert.equal(h.showFloor("a-floor2"), false);
  assert.equal(h.state.floor.id, "a-floor1");
  assert.equal(h.draws.length, drawCount);
  assert.equal(h.element("#focus-floor-status").innerHTML, oldHeader);
  assert.equal(h.guidanceCalls.at(-1), null);
  h.element("#route-clear").onclick();
  assert.equal(h.showFloor("a-floor2"), false);
});

test("co-located instructions share a step and next selects the next position", async () => {
  const h = routeHarness();
  h.result.steps = [
    { floorId: "a-floor1", position: [0, 0], text: "Начните у двери" },
    { floorId: "a-floor1", position: [0, 0], text: "Пройдите по коридору" },
    { floorId: "a-floor1", position: [20, 0], text: "Прибытие" },
  ];
  const firstStep = h.element("#first-step");
  firstStep.dataset.step = "0";
  h.element("#route-steps").children = [firstStep];
  await buildPreview(h);
  firstStep.onclick();
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Начните у двери. Пройдите по коридору",
  );
  h.element("#route-dock-next").dispatch("click");
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Продолжайте по линии маршрута",
  );
  assert.equal(h.previewProgressCalls.at(-1).distance, 10);
});

test("dragging progress updates the paused state and finish action without replacing the slider", async () => {
  const h = routeHarness();
  h.result.steps = [
    { floorId: "a-floor1", position: [0, 0], text: "Начало" },
    { floorId: "a-floor1", position: [20, 0], text: "Прибытие" },
  ];
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  const slider = h.element("#route-progress-position");
  slider.value = "1000";
  slider.dispatch("input");
  assert.equal(h.animationFrames.size, 0);
  assert.match(h.element("#route-guidance-status").textContent, /вручную/);
  assert.match(h.element("#route-dock-next").innerHTML, /Завершить/);
  slider.value = "0";
  slider.dispatch("input");
  assert.match(h.element("#route-dock-next").innerHTML, /Далее/);
  assert.deepEqual(Array.from(h.guidanceCalls.at(-1).position), [0, 0]);
});

test("native pause and pagehide cancel movement, and returning never advances or restarts preview", async () => {
  for (const eventName of ["atlas:app-state", "pagehide"]) {
    const h = routeHarness();
    await buildPreview(h);
    h.element("#route-dock-next").dispatch("click");
    h.element("#route-preview-play").dispatch("click");
    h.tick(0);
    h.tick(100);
    const distance = h.guidanceCalls.at(-1).distance;
    const progress = h.element("#route-progress-position").value;
    const callCount = h.guidanceCalls.length;
    assert.ok(distance > 0);
    h.window.dispatchEvent(
      Object.assign(new Event(eventName), { detail: { isActive: false } }),
    );
    assert.equal(h.animationFrames.size, 0);
    h.window.dispatchEvent(
      Object.assign(new Event("atlas:app-state"), {
        detail: { isActive: true },
      }),
    );
    assert.equal(h.tick(60000), false, "returning never restarts preview");
    assert.equal(h.guidanceCalls.length, callCount);
    assert.equal(h.element("#route-progress-position").value, progress);
    h.element("#route-preview-play").dispatch("click");
    h.tick(60000);
    assert.equal(h.guidanceCalls.at(-1).distance, distance);
    h.tick(60100);
    assert.ok(h.guidanceCalls.at(-1).distance > distance);
  }
});

test("guidance supplies the actual mobile panel occupation after its controls expand", async () => {
  const h = routeHarness();
  const panel = h.element("#route-panel");
  h.element(".sidebar").getBoundingClientRect = () =>
    panel.dataset.guiding === "true"
      ? { height: 590, top: 254, bottom: 844, left: 0, right: 390, width: 390 }
      : { height: 340, top: 504, bottom: 844, left: 0, right: 390, width: 390 };
  await buildPreview(h);
  assert.equal(panel.dataset.guiding, "false");
  assert.equal(h.guidanceOptions.at(-1).padding.bottom, 352);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  assert.equal(panel.dataset.guiding, "true");
  h.tick(0);
  assert.deepEqual(
    { ...h.guidanceOptions.at(-1).padding },
    { top: 76, bottom: 602, left: 16, right: 64 },
  );
  h.element("#route-clear").onclick();
  assert.equal(panel.dataset.guiding, "false");
});

test("resizing a paused guidance panel updates padding without returning from another place or floor", async () => {
  const h = routeHarness();
  h.scene.mode = "floor";
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-preview-play").dispatch("click");
  h.tick(0);
  h.tick(100);
  h.pauseGuidance();
  const distance = h.guidanceCalls.at(-1).distance;
  const instruction = h.element("#route-dock-instruction");
  const currentInstruction = instruction.textContent;
  let announcements = 0;
  Object.defineProperty(instruction, "textContent", {
    get: () => currentInstruction,
    set: () => announcements++,
  });
  h.element(".sidebar").getBoundingClientRect = () => ({
    top: 400,
    bottom: 844,
    left: 0,
    right: 390,
    width: 390,
    height: 444,
  });
  h.resize();
  assert.equal(h.guidanceOptions.at(-1).padding.bottom, 456);
  assert.equal(
    announcements,
    0,
    "measuring the dock must not rewrite its live instruction",
  );
  assert.equal(h.guidanceCalls.at(-1).distance, distance);
  assert.equal(h.animationFrames.size, 0);
  const callCount = h.guidanceCalls.length;
  h.state.floor = { id: "a-floor2" };
  h.resize();
  assert.equal(h.state.floor.id, "a-floor2");
  assert.equal(h.guidanceCalls.length, callCount);
  h.state.floor = { id: "a-floor1" };
  h.state.selected = { id: "another-place" };
  h.resize();
  assert.equal(h.guidanceCalls.length, callCount);
  h.state.selected = null;
  h.scene.routeOverview = true;
  h.resize();
  assert.equal(h.guidanceCalls.length, callCount);
});

test("compact navigation stays on the map, advances floors only on explicit next and supports back/finish", async () => {
  const h = routeHarness();
  h.result.steps = [
    {
      kind: "start",
      floorId: "a-floor1",
      position: [0, 0],
      text: "От входа к лестнице",
    },
    {
      kind: "stairs",
      floorId: "a-floor1",
      position: [10, 0],
      targetFloorId: "a-floor2",
      text: "Поднимитесь на 2 этаж",
    },
    {
      kind: "arrive",
      floorId: "a-floor2",
      position: [15, 20],
      text: "Вы у аудитории",
    },
  ];
  h.result.segments = [
    {
      floorId: "a-floor1",
      points: [
        [0, 0],
        [10, 0],
      ],
      nodes: [{ physicalLevel: 1 }],
    },
    {
      floorId: "a-floor2",
      points: [
        [10, 20],
        [15, 20],
      ],
      nodes: [{ physicalLevel: 2 }],
    },
  ];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  assert.equal(h.element("#route-guidance-dock").hidden, false);
  assert.match(h.element("#route-dock-next").innerHTML, /В путь/);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.sheetCalls.at(-1), "minimized");
  assert.equal(h.document.body.dataset.routeNavigation, "true");
  assert.equal(
    h.animationFrames.size,
    0,
    "starting a real walk never starts a demonstration",
  );
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "От входа к лестнице",
  );
  assert.equal(h.element("#route-dock-meta").textContent, "Шаг 1 из 3");
  assert.equal(h.element("#route-dock-previous").hidden, true);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Поднимитесь на 2 этаж",
  );
  assert.equal(h.stepSelections.at(-1).distance, 10);
  assert.equal(h.stepSelections.at(-1).nextStepIndex, 1);
  assert.equal(h.previewProgressCalls.at(-1), null);
  assert.equal(
    h.state.floor.id,
    "a-floor1",
    "the stair instruction remains on its source floor",
  );
  h.element("#route-dock-next").dispatch("click");
  assert.equal(
    h.state.floor.id,
    "a-floor2",
    "only explicit completion of the stair step changes floors",
  );
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Вы у аудитории",
  );
  h.element("#route-dock-previous").dispatch("click");
  assert.equal(h.state.floor.id, "a-floor1");
  assert.equal(h.element("#route-dock-meta").textContent, "Шаг 2 из 3");
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.getRoute(), null);
  assert.equal(h.element("#route-guidance-dock").hidden, true);
  assert.equal(h.document.body.dataset.routeNavigation, "false");
  assert.equal(h.guidanceCalls.at(-1), null);
  assert.equal(h.sheetCalls.at(-1), "minimized");
});

test("the route camera reserves the compact card's actual area, and a manual origin does not open the sheet", async () => {
  const h = routeHarness();
  h.element("#route-guidance-dock").getBoundingClientRect = () => ({
    top: 630,
    left: 16,
    right: 374,
    width: 358,
    bottom: 780,
    height: 150,
  });
  h.element(".sidebar").getBoundingClientRect = () => ({
    top: 800,
    bottom: 844,
    left: 0,
    right: 390,
    width: 390,
    height: 44,
  });
  const calls = h.sheetCalls.length;
  h.setOrigin(h.room("I am here"));
  assert.equal(h.sheetCalls.length, calls);
  assert.equal(h.getEndpoints().from.label, "I am here");
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.guidanceOptions.filter(Boolean).at(-1).padding.bottom, 226);
  assert.equal(h.guidanceOptions.filter(Boolean).at(-1).showMarker, false);
  assert.equal(h.sheetCalls.at(-1), "minimized");
  assert.equal(h.animationFrames.size, 0);
  h.element("#route-dock-close").dispatch("click");
  assert.equal(h.getRoute(), null);
  assert.equal(h.getEndpoints().from, null);
});

test("Next dock opens route details without discarding the path and enables navigation visuals only while guiding", async () => {
  const h = routeHarness({ nextInterface: true });
  await buildPreview(h);
  const route = h.getRoute();
  const endpoints = h.getEndpoints();
  assert.equal(h.document.body.dataset.routeAvailable, "true");
  assert.equal(h.navigationModes.at(-1), false);
  h.element("#route-dock-open").dispatch("click");
  assert.equal(h.sheetCalls.at(-1), "expanded");
  assert.equal(h.getRoute(), route);
  assert.deepEqual(h.getEndpoints(), endpoints);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.navigationModes.at(-1), true);
  h.clear();
  assert.equal(h.navigationModes.at(-1), false);
  assert.equal(h.document.body.dataset.routeAvailable, "false");
});

test("Next route endpoint search shares food categories while Classic preserves its label-only candidates", () => {
  for (const nextInterface of [false, true]) {
    const h = routeHarness({ nextInterface });
    h.state.search = [
      {
        id: "food",
        label: "Буфет",
        kind: "cafeteria",
        campusId: "a",
        floorId: "a-floor1",
        building: "Г",
      },
      {
        id: "room",
        label: "Г-209",
        kind: "room",
        campusId: "a",
        floorId: "a-floor1",
        building: "Г",
      },
    ];
    h.state.manifest.campuses = [
      {
        id: "a",
        title: "Кампус",
        floors: [{ id: "a-floor1", buildingLevels: { Г: 2 } }],
      },
    ];
    h.element("#route-to").value = "еда";
    h.element("#route-to").oninput();
    const markup = h.element("#route-results").innerHTML;
    if (nextInterface) {
      assert.match(markup, /Буфет/);
      assert.match(markup, /Корпус Г · 2 этаж/);
      assert.doesNotMatch(markup, /Г-209/);
    } else assert.match(markup, /Ничего не найдено/);
  }
});

test("selecting a route endpoint reveals the other field before focusing it and retains its suggestions", () => {
  let editing = "from";
  const exitFocus = [];
  const h = routeHarness({
    finishInputEditing({ focusHandle = true } = {}) {
      exitFocus.push(focusHandle);
      editing = "";
      return true;
    },
  });
  h.clear();
  const origin = h.room("Главный вход");
  const destination = h.room("Г-209");
  h.state.search = [origin, destination];
  const from = h.element("#route-from");
  const to = h.element("#route-to");
  const list = h.element("#route-results");
  const originButton = { dataset: { id: origin.id } };
  const destinationButton = { dataset: { id: destination.id } };
  list.querySelectorAll = () => [
    editing === "from" ? originButton : destinationButton,
  ];
  to.focus = () => {
    assert.equal(editing, "", "the destination must be visible before focus");
    editing = "to";
    to.onfocus();
  };
  from.value = origin.label;
  from.oninput();
  originButton.onclick();
  h.document.dispatchEvent(
    Object.assign(new Event("click"), {
      composedPath: () => [originButton, list],
    }),
  );
  assert.equal(editing, "to");
  assert.equal(list.hidden, false);
  assert.equal(to.attributes["aria-expanded"], "true");
  assert.equal(h.getEndpoints().from, origin);

  destinationButton.onclick();
  assert.equal(editing, "");
  assert.equal(list.hidden, true);
  assert.deepEqual(exitFocus, [false, true]);
  assert.equal(from.value, origin.label);
  assert.equal(to.value, destination.label);
  assert.equal(h.getEndpoints().to, destination);
});

test("after choosing Куда, the focused Откуда list starts with my location and builds after GPS arrives", async () => {
  let editing = "to",
    requests = 0;
  const h = routeHarness({
    onLocate: () => requests++,
    onRefineLocation: () => assert.fail("requested a manual pin"),
    finishInputEditing() {
      editing = "";
      return true;
    },
  });
  h.clear();
  h.state.mode = "floor";
  h.state.routeSnapEnabled = true;
  const destination = h.room("Г-209");
  const otherRoom = h.room("Г-210");
  h.state.search = [destination, otherRoom];
  const from = h.element("#route-from");
  const to = h.element("#route-to");
  const list = h.element("#route-results");
  const destinationButton = { dataset: { id: destination.id } };
  const locationButton = { dataset: { currentOrigin: "" } };
  list.querySelectorAll = () => [
    editing === "to" ? destinationButton : locationButton,
  ];
  from.focus = () => {
    assert.equal(editing, "", "reveal Откуда before handing over focus");
    editing = "from";
    from.onfocus();
  };
  to.focus = () => assert.fail("destination was already chosen");
  to.value = destination.label;
  to.oninput();
  assert.doesNotMatch(list.innerHTML, /data-current-origin/);
  destinationButton.onclick();
  assert.equal(editing, "from");
  assert.match(list.innerHTML, /^<button [^>]+data-current-origin/);
  assert.match(list.innerHTML, /От моего местоположения/);
  assert.equal(list.scrollTop, 0);
  locationButton.onclick();
  assert.equal(editing, "");
  assert.equal(list.hidden, true);
  assert.equal(requests, 1);
  assert.equal(h.getEndpoints().to, destination);
  h.state.userLocation = {
    source: "gps",
    campusId: "a",
    point: [2, 3],
    timestamp: Date.now(),
    accuracyMeters: 5,
    trackingStatus: "live",
  };
  h.locationChanged();
  assert.equal(h.workerMessages.length, 1);
  assert.equal(h.workerMessages[0].from.kind, "user-location");
  assert.equal(h.workerMessages[0].from.snapToRoute, true);
  assert.equal(h.workerMessages[0].to.id, destination.id);
  h.reply(h.result);
  await new Promise((resolve) => setImmediate(resolve));
});

test("typing an origin and pressing Enter selects the first room, not the location action", () => {
  let selected = 0;
  const h = routeHarness({ onLocate: () => assert.fail("GPS requested") });
  const input = h.element("#route-from");
  h.state.search = [h.room("Г-209")];
  h.element("#route-results button[data-id]").click = () => selected++;
  h.element("#route-results button").click = () =>
    assert.fail("pressed the location action");
  input.value = "Г-209";
  input.oninput();
  assert.match(
    h.element("#route-results").innerHTML,
    /От моего местоположения/,
  );
  input.onkeydown({ key: "Enter", preventDefault() {} });
  assert.equal(selected, 1);
});

test("opening a route to a room keeps origin suggestions and editing a chosen endpoint shows alternatives", () => {
  const h = routeHarness({ onLocate: () => assert.fail("GPS requested") });
  h.clear();
  const destination = h.room("Г-209");
  h.state.search = [destination, h.room("Г-210")];
  const from = h.element("#route-from");
  const to = h.element("#route-to");
  const list = h.element("#route-results");
  from.focus = () => from.onfocus();
  h.setEndpoint("to", destination);
  h.document.dispatchEvent(
    Object.assign(new Event("click"), {
      composedPath: () => [{ id: "room-to" }],
    }),
  );
  assert.equal(list.hidden, false);
  assert.match(list.innerHTML, /От моего местоположения/);
  assert.match(list.innerHTML, /Г-210/);

  to.onfocus();
  assert.equal(from.attributes["aria-expanded"], "false");
  assert.equal(to.attributes["aria-expanded"], "true");
  assert.doesNotMatch(list.innerHTML, /data-current-origin/);
  assert.match(list.innerHTML, /Г-210/);
  to.onkeydown({ key: "Escape", preventDefault() {} });
  assert.equal(list.hidden, true);
  assert.equal(h.getEndpoints().to, destination);
  to.value = "";
  to.oninput();
  assert.equal(h.getEndpoints().to, null);
  assert.equal(list.hidden, false);
  assert.match(list.innerHTML, /Г-210/);
});

test("a step with an unavailable destination floor cannot claim arrival or discard the previous instruction", async () => {
  const h = routeHarness({
    chooseFloor(id, state) {
      if (id === "a-floor2") return false;
      state.floor = { id };
      state.loading++;
      return true;
    },
  });
  h.result.steps = [
    {
      kind: "start",
      floorId: "a-floor1",
      position: [0, 0],
      text: "Оставайтесь у лестницы",
    },
    {
      kind: "arrive",
      floorId: "a-floor2",
      position: [20, 20],
      text: "Вы пришли",
    },
  ];
  h.result.segments.push({
    floorId: "a-floor2",
    points: [
      [20, 20],
      [25, 20],
    ],
    nodes: [{ physicalLevel: 2 }],
  });
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.state.floor.id, "a-floor1");
  assert.equal(h.element("#route-dock-meta").textContent, "Шаг 1 из 2");
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Оставайтесь у лестницы",
  );
  assert.equal(h.guidanceCalls.filter(Boolean).at(-1).floorId, "a-floor1");
});

test("changing 2D/3D preserves the selected map checkpoint and its instruction", async () => {
  const h = routeHarness();
  h.result.steps = [
    { floorId: "a-floor1", position: [0, 0], text: "Начните у двери" },
    { floorId: "a-floor1", position: [0, 0], text: "Далее по коридору" },
    { floorId: "a-floor1", position: [20, 0], text: "Прибытие" },
  ];
  await buildPreview(h);
  h.element("#route-dock-next").dispatch("click");
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.stepSelections.at(-1).distance, 10);
  h.projectionChanged();
  assert.equal(h.stepSelections.at(-1).distance, 10);
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Продолжайте по линии маршрута",
  );
  assert.equal(h.element("#route-dock-meta").textContent, "Шаг 2 из 3");
});

test("opening a destination quietly never asks for GPS or point refinement", () => {
  const h = routeHarness({
    onLocate: () => assert.fail("unexpected GPS request"),
    onRefineLocation: () => assert.fail("unexpected refinement dialog"),
  });
  h.clear();
  assert.equal(h.useCurrentLocation({ open: false, quiet: true }), false);
  assert.equal(h.getEndpoints().from, null);
  h.state.userLocation = {
    source: "gps",
    campusId: "a",
    point: [2, 3],
    timestamp: Date.now(),
  };
  assert.equal(h.useCurrentLocation({ open: false, quiet: true }), false);
  assert.equal(h.getEndpoints().from, null);
});

test("the small current-origin button waits for one fix, then snapshots and builds without following later GPS", async () => {
  let position = null,
    requests = 0;
  const h = routeHarness({
    getUserOrigin: () => position,
    onLocate: () => requests++,
  });
  h.clear();
  h.setEndpoint("to", h.room("finish"));
  h.element("#route-use-location").onclick();
  assert.equal(requests, 1);
  assert.equal(h.getEndpoints().from, null);
  position = {
    source: "manual",
    campusId: "a",
    floorId: "a-floor1",
    point: [2, 3],
    physicalLevel: 1,
    building: "Г",
    timestamp: Date.now(),
  };
  h.state.userLocation = position;
  h.locationChanged();
  const snapshot = h.getEndpoints().from;
  assert.equal(snapshot.kind, "user-location");
  assert.deepEqual(snapshot.location.point, [2, 3]);
  assert.equal(h.workerMessages.length, 1);
  position = { ...position, point: [8, 9] };
  h.state.userLocation = position;
  h.locationChanged();
  assert.equal(h.getEndpoints().from, snapshot);
  assert.equal(h.workerMessages.length, 1);
  h.reply(h.result);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.element("#route-share").hidden, true);
  const params = new URLSearchParams("from=old-room");
  h.appendURL(params);
  assert.equal(params.has("from"), false);
  assert.equal(params.get("to"), "finish");
});

test("a fresh GPS point without usable selected-plan context asks to refine instead of guessing a nearby room", () => {
  let refinements = 0,
    requests = 0;
  const h = routeHarness({
    getUserOrigin: () => null,
    onLocate: () => requests++,
    onRefineLocation: () => refinements++,
  });
  h.clear();
  h.state.userLocation = {
    source: "gps",
    campusId: "a",
    point: [2, 3],
    timestamp: Date.now(),
    trackingStatus: "live",
  };
  assert.equal(h.useCurrentLocation({ open: false }), false);
  assert.equal(refinements, 1);
  assert.equal(requests, 0);
  assert.equal(h.getEndpoints().from, null);
});

test("route-line mode builds from fresh GPS on the open plan without requesting a manual pin", async () => {
  let refinements = 0;
  const h = routeHarness({
    getUserOrigin: () => null,
    onRefineLocation: () => refinements++,
  });
  h.clear();
  h.state.routeSnapEnabled = true;
  h.state.mode = "overview";
  h.state.userLocation = {
    source: "gps",
    campusId: "a",
    point: [2, 3],
    timestamp: Date.now(),
    accuracyMeters: 5,
    trackingStatus: "live",
  };
  assert.equal(h.useCurrentLocation({ open: false }), false);
  assert.equal(refinements, 0);
  assert.match(h.toasts.at(-1), /Откройте план этажа/);
  h.state.mode = "floor";
  h.setEndpoint("to", h.room("finish"));
  h.element("#route-use-location").onclick();
  assert.equal(refinements, 0);
  assert.equal(h.workerMessages.length, 1);
  const from = h.workerMessages[0].from;
  assert.equal(from.snapToRoute, true);
  assert.equal(from.floorId, "a-floor1");
  assert.equal(from.location.floorEvidence, "manual-view-selection");
  assert.equal(h.state.userLocation.floorId, undefined);
  h.reply(h.result);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(h.element("#route-summary").innerHTML, /GPS не определяет этаж/);
});

test("a manually selected origin cancels a pending current-location action", () => {
  let position = null;
  const h = routeHarness({ getUserOrigin: () => position, onLocate() {} });
  h.clear();
  h.useCurrentLocation({ open: false });
  h.setOrigin(h.room("chosen-room"));
  position = {
    source: "manual",
    campusId: "a",
    floorId: "a-floor1",
    point: [2, 3],
    timestamp: Date.now(),
  };
  h.state.userLocation = position;
  h.locationChanged();
  assert.equal(h.getEndpoints().from.id, "chosen-room");
  assert.equal(h.workerMessages.length, 0);
});

test("typing a different origin cancels a pending GPS selection before a late fix arrives", () => {
  let position = null;
  const h = routeHarness({ getUserOrigin: () => position, onLocate() {} });
  h.clear();
  h.useCurrentLocation({ open: false });
  h.element("#route-from").value = "Г-1";
  h.element("#route-from").oninput();
  position = {
    source: "manual",
    campusId: "a",
    floorId: "a-floor1",
    point: [2, 3],
    timestamp: Date.now(),
  };
  h.state.userLocation = position;
  h.locationChanged();
  assert.equal(h.getEndpoints().from, null);
  assert.equal(h.element("#route-from").value, "Г-1");
  assert.equal(h.workerMessages.length, 0);
});

async function liveRouteHarness(options = {}) {
  const h = routeHarness({ onLocate() {}, ...options });
  h.state.mode = "floor";
  h.state.locationTracking = { enabled: true, status: "live", following: true };
  const points = [
    [-5, -5],
    [40, -5],
    [40, 30],
    [-5, 30],
  ];
  h.state.floorData = [
    {
      id: "a-floor1",
      campusId: "a",
      units: "meters",
      polygons: [{ id: "hall", kind: "corridor", points }],
      footprints: [{ points }],
      walls: [],
      doors: [],
    },
  ];
  h.result.distanceMeters = 28;
  h.result.segments = [
    {
      floorId: "a-floor1",
      points: [
        [0, 0],
        [12, 0],
        [12, 16],
      ],
      nodes: [{ physicalLevel: 1, building: "Г" }],
    },
  ];
  h.result.steps = [
    {
      kind: "start",
      floorId: "a-floor1",
      position: [0, 0],
      text: "Начните здесь",
    },
    {
      kind: "walk",
      floorId: "a-floor1",
      position: [0, 0],
      text: "По коридору",
    },
    {
      kind: "turn",
      floorId: "a-floor1",
      position: [12, 0],
      text: "Поверните налево",
    },
    {
      kind: "arrive",
      floorId: "a-floor1",
      position: [12, 16],
      text: "У аудитории",
    },
  ];
  options.configureRoute?.(h);
  const pending = h.build();
  h.reply(h.result);
  await pending;
  const base = Date.now();
  h.setNow(base);
  let tick = 0;
  h.emitGps = (point, overrides = {}) => {
    const now = base + ++tick * 1000;
    h.setNow(now);
    h.state.userLocation = {
      source: "gps",
      status: "inside",
      campusId: "a",
      point,
      timestamp: now,
      accuracyMeters: 3,
      accuracyRadiusMap: 3,
      floorEvidence: "unknown",
      trackingStatus: "live",
      ...overrides,
    };
    h.locationChanged();
  };
  options.beforeStart?.();
  h.element("#route-dock-next").dispatch("click");
  return h;
}

test("route heading is paused with map following and restored by recenter", async () => {
  let state;
  const h = await liveRouteHarness({
    onLocate() {
      if (state) state.locationTracking.following = true;
    },
  });
  state = h.state;
  assert.equal(h.isFollowingHeading(), true);
  state.locationTracking.following = false;
  assert.equal(h.isFollowingHeading(), false);
  h.element("#route-dock-recenter").dispatch("click");
  assert.equal(h.isFollowingHeading(), true);
  state.floor = { id: "off-route-floor" };
  assert.equal(h.isFollowingHeading(), false);
  h.clear();
  assert.equal(h.isFollowingHeading(), false);
});

test("Next tracking keeps manual step controls and surfaces a working refinement action", async () => {
  let refinements = 0;
  const h = await liveRouteHarness({
    nextInterface: true,
    onRefineLocation() {
      refinements++;
    },
  });
  h.emitGps([0, 0]);
  h.emitGps([1, 0]);
  assert.equal(h.element("#route-dock-next").hidden, false);
  assert.equal(h.element("#route-dock-recenter").hidden, true);
  assert.equal(h.element("#route-dock-context").hidden, true);
  assert.equal(h.element("#route-dock-previous").hidden, false);
  assert.equal(h.element("#route-dock-previous").disabled, false);
  assert.match(h.element("#route-dock-distance").textContent, /м/);
  const instruction = h.element("#route-dock-instruction").textContent;
  h.emitGps([2, 0], { accuracyMeters: 40, accuracyRadiusMap: 40 });
  assert.equal(h.element("#route-dock-next").hidden, false);
  assert.equal(h.element("#route-dock-context").textContent, "Уточнить точку");
  assert.equal(h.element("#route-dock-context").hidden, false);
  assert.equal(h.element("#route-dock-distance").hidden, true);
  assert.equal(h.element("#route-dock-instruction").textContent, instruction);
  h.element("#route-dock-context").dispatch("click");
  assert.equal(refinements, 1);
  assert.ok(h.getRoute());
});

test("ambiguous GPS holds dock and map progress, and step correction keeps keyboard focus without replaying the fix", async () => {
  const h = await liveRouteHarness({ nextInterface: true });
  h.state.routeSnapEnabled = true;
  h.emitGps([0, 0]);
  h.emitGps([3, 0]);
  h.emitGps([5, 0]);
  const progress = h.element("#route-dock-progress-bar");
  assert.equal(h.element("#route-dock-progress").hidden, false);
  assert.ok(progress.value > 0);
  const confirmed = h.routeProgressCalls.at(-1);
  assert.equal(confirmed.nextStepIndex, 1);
  const percent = progress.value;
  const instruction = h.element("#route-dock-instruction").textContent;
  h.emitGps([6, 9], { accuracyMeters: 10, accuracyRadiusMap: 10 });
  assert.equal(h.routeLocationMatch(h.state.userLocation)?.status, "uncertain");
  assert.match(h.element("#route-dock-note").textContent, /Уточняем положение/);
  assert.equal(h.element("#route-dock-distance").hidden, true);
  assert.equal(h.element("#route-dock-instruction").textContent, instruction);
  assert.equal(progress.value, percent);
  assert.equal(h.routeProgressCalls.at(-1), confirmed);
  assert.equal(h.element("#route-dock-previous").hidden, false);

  const previous = h.element("#route-dock-previous");
  previous.id = "route-dock-previous";
  h.document.activeElement = previous;
  h.element("#route-guidance-dock").contains = (node) => node === previous;
  let restored = false;
  h.element("#route-dock-next").focus = () => (restored = true);
  previous.dispatch("click");
  h.locationChanged();
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Начните здесь",
  );
  assert.equal(h.stepSelections.at(-1).nextStepIndex, 0);
  assert.equal(restored, true);
  assert.equal(progress.value, percent);
  assert.equal(h.routeProgressCalls.at(-1), confirmed);
  assert.deepEqual(h.state.userLocation.point, [6, 9]);
  h.clear();
  assert.equal(h.routeProgressCalls.at(-1), null);
});

test("line following keeps bounded lateral GPS drift on the route and advances without a manual refinement", async () => {
  const h = await liveRouteHarness({ nextInterface: true });
  h.state.routeSnapEnabled = true;
  h.emitGps([0, 0]);
  h.emitGps([3, 0]);
  h.emitGps([5, 0]);
  const initial = h.element("#route-dock-progress-bar").value;
  for (const point of [
    [7, 6],
    [9, -6],
    [11, 6],
  ]) {
    h.emitGps(point, { accuracyMeters: 10, accuracyRadiusMap: 10 });
    assert.equal(
      h.routeLocationMatch(h.state.userLocation)?.status,
      "tracking",
    );
    assert.deepEqual(h.routeLocationMatch(h.state.userLocation)?.point, [
      point[0],
      0,
    ]);
    assert.deepEqual(h.state.userLocation.point, point);
    assert.equal(h.element("#route-dock-context").hidden, true);
    assert.equal(h.element("#route-dock-distance").hidden, false);
  }
  assert.ok(h.element("#route-dock-progress-bar").value > initial);
  h.clear();
});

test("one rejected GPS fix retains only a labelled historical point and does not advance the route", async () => {
  const h = await liveRouteHarness({ nextInterface: true });
  h.state.routeSnapEnabled = true;
  h.emitGps([0, 0]);
  h.emitGps([2, 0]);
  h.emitGps([3, 0]);
  const confirmedPoint = h.routeLocationMatch(h.state.userLocation).point;
  const confirmedProgress = h.routeProgressCalls.at(-1);
  const percent = h.element("#route-dock-progress-bar").value;
  h.emitGps([22, 23]);
  const held = h.routeLocationMatch(h.state.userLocation);
  assert.equal(held.held, true);
  assert.deepEqual(held.point, confirmedPoint);
  assert.deepEqual(h.state.userLocation.point, [22, 23]);
  assert.equal(h.routeProgressCalls.at(-1), confirmedProgress);
  assert.equal(h.element("#route-dock-progress-bar").value, percent);
  assert.match(
    h.element("#route-dock-note").textContent,
    /последняя подтверждённая точка/,
  );
  h.locationChanged();
  assert.equal(
    h.routeLocationMatch(h.state.userLocation).expiresAt,
    held.expiresAt,
  );
  h.emitGps([4, 0]);
  assert.equal(
    h.routeLocationMatch(h.state.userLocation).held,
    true,
    "one returning fix still needs confirmation",
  );
  h.emitGps([5, 0]);
  assert.equal(h.routeLocationMatch(h.state.userLocation).held, false);
  assert.match(h.element("#route-dock-note").textContent, /автоматически/);
});

test("a held GPS point expires without another GPS update and cannot survive floor browsing", async () => {
  const h = await liveRouteHarness({ nextInterface: true });
  h.state.routeSnapEnabled = true;
  h.emitGps([0, 0]);
  h.emitGps([2, 0]);
  h.emitGps([22, 23]);
  const held = h.routeLocationMatch(h.state.userLocation);
  assert.equal(held.held, true);
  h.setNow(held.expiresAt + 1);
  h.flushTimers();
  assert.equal(h.routeLocationMatch(h.state.userLocation), null);
  assert.doesNotMatch(
    h.element("#route-dock-note").textContent,
    /показана последняя подтверждённая/,
  );
  assert.deepEqual(h.state.userLocation.point, [22, 23]);

  const other = await liveRouteHarness({ nextInterface: true });
  other.state.routeSnapEnabled = true;
  other.emitGps([0, 0]);
  other.emitGps([2, 0]);
  other.emitGps([22, 23]);
  assert.equal(other.routeLocationMatch(other.state.userLocation).held, true);
  other.state.floor = { id: "another-floor" };
  assert.equal(other.routeLocationMatch(other.state.userLocation), null);
  other.state.floor = { id: "a-floor1" };
  assert.equal(
    other.routeLocationMatch(other.state.userLocation),
    null,
    "returning to the old floor cannot resurrect held evidence",
  );
});

test("live GPS advances to upcoming instructions and arrival without opening the sheet or creating a demonstration", async () => {
  const h = await liveRouteHarness();
  const sheetCount = h.sheetCalls.length;
  h.emitGps([0, 0]);
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Начните здесь",
  );
  h.locationChanged();
  h.locationChanged();
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Начните здесь",
    "refreshes are not fresh evidence",
  );
  h.emitGps([1, 0]);
  assert.equal(
    h.element("#route-dock-instruction").textContent,
    "Поверните налево",
  );
  assert.match(h.element("#route-dock-note").textContent, /автоматически/);
  assert.match(h.element("#route-dock-meta").textContent, /м до шага/);
  for (const point of [
    [2, 0],
    [6, 0],
    [10, 0],
    [12, 0],
    [12, 2],
    [12, 6],
    [12, 10],
    [12, 14],
    [12, 15],
    [12, 16],
    [12, 16],
  ])
    h.emitGps(point);
  assert.match(h.element("#route-dock-instruction").textContent, /Вы пришли/);
  assert.equal(h.sheetCalls.length, sheetCount);
  assert.equal(
    h.guidanceCalls.at(-1),
    null,
    "GPS never gains an orange preview marker",
  );
  assert.equal(h.animationFrames.size, 0);
  assert.deepEqual(h.state.userLocation.point, [12, 16]);
  h.element("#route-dock-next").dispatch("click");
  assert.equal(h.getRoute(), null);
});

test("before the first usable position the navigation bar omits empty distance labels", async () => {
  const h = await liveRouteHarness({ nextInterface: true });
  assert.equal(h.element("#route-dock-progress").hidden, true);
  h.emitGps([0, 0]);
  h.emitGps([3, 0]);
  assert.equal(h.element("#route-dock-progress").hidden, false);
});

test("live navigation holds poor or stale positions and retains actual GPS coordinates", async () => {
  const h = await liveRouteHarness();
  h.emitGps([0, 0]);
  h.emitGps([1, 0]);
  const instruction = h.element("#route-dock-instruction").textContent;
  h.emitGps([12, 16], { accuracyMeters: 40 });
  assert.equal(h.element("#route-dock-instruction").textContent, instruction);
  assert.match(
    h.element("#route-dock-note").textContent,
    /Точности GPS недостаточно/,
  );
  assert.deepEqual(h.state.userLocation.point, [12, 16]);
  h.setNow(h.state.userLocation.timestamp + 11_000);
  h.locationChanged();
  assert.match(h.element("#route-dock-note").textContent, /Нет свежего GPS/);
  assert.equal(h.element("#route-dock-instruction").textContent, instruction);
});

test("live floor context receives only accepted fresh route samples while following, without moving or confirming GPS", async () => {
  const contexts = [];
  let confirmations = 0;
  const h = await liveRouteHarness({
    onFloorContext(sample, nodes) {
      contexts.push({ sample, nodes });
    },
    onConfirmFloor() {
      confirmations++;
    },
    configureRoute(h) {
      const segment = h.result.segments[0];
      segment.nodes = segment.points.map((position) => ({
        position,
        floorId: segment.floorId,
        building: "Г",
        physicalLevel: 1,
      }));
    },
  });
  contexts.length = 0;
  h.emitGps([0, 0]);
  assert.equal(contexts.length, 0, "one observation is still acquiring");
  h.emitGps([1, 0.6]);
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].sample.sourceSegmentIndex, 0);
  assert.equal(contexts[0].sample.floorId, h.state.floor.id);
  assert.equal(contexts[0].nodes, h.result.segments[0].nodes);
  assert.deepEqual(
    [...contexts[0].sample.position],
    [1, 0],
    "uses the marker's latest accepted point, not delayed progress or raw GPS",
  );
  h.locationChanged();
  assert.equal(contexts.length, 1, "a UI refresh is not a new accepted fix");
  h.state.locationTracking.following = false;
  h.emitGps([2, 0]);
  assert.equal(contexts.length, 1, "manual browsing retains camera context");
  h.state.locationTracking.following = true;
  h.state.selected = { id: "place-card" };
  h.emitGps([3, 0]);
  assert.equal(
    contexts.length,
    1,
    "an explicitly selected place retains its context",
  );
  h.state.selected = null;
  h.emitGps([4, 0], { accuracyMeters: 40 });
  assert.equal(contexts.length, 1, "uncertain GPS cannot update context");
  h.emitGps([5, 0]);
  h.emitGps([6, 0]);
  assert.equal(
    contexts.length,
    2,
    "following resumes only after new accepted evidence",
  );
  const actualLocation = structuredClone(h.state.userLocation);
  h.setNow(h.state.userLocation.timestamp + 11_000);
  h.locationChanged();
  assert.equal(
    contexts.length,
    2,
    "expired samples retain the last known context",
  );
  assert.equal(confirmations, 0, "context is not automatic floor confirmation");
  assert.deepEqual(h.state.userLocation, actualLocation);
  assert.equal(
    h.guidanceCalls.at(-1),
    null,
    "no demonstration camera or marker is introduced",
  );
});

test("an on-map stair handoff waits for explicit floor confirmation and uses the physical destination floor", async () => {
  const confirmations = [];
  let locateCalls = 0;
  const h = routeHarness({
    onLocate() {
      locateCalls++;
    },
    onConfirmFloor: (floor) => confirmations.push(floor),
  });
  h.state.mode = "floor";
  const points = [
    [-5, -5],
    [30, -5],
    [30, 20],
    [-5, 20],
  ];
  h.state.floorData = [1, 2].map((n) => ({
    id: `a-floor${n}`,
    campusId: "a",
    polygons: [{ id: `hall${n}`, kind: "corridor", points }],
    footprints: [{ points }],
    walls: [],
    doors: [],
  }));
  h.result.distanceMeters = 22;
  h.result.segments = [
    {
      floorId: "a-floor1",
      points: [
        [0, 0],
        [12, 0],
      ],
      nodes: [{ physicalLevel: 3, building: "Г" }],
    },
    {
      floorId: "a-floor2",
      points: [
        [12, 0],
        [12, 10],
      ],
      nodes: [{ physicalLevel: 4, sourceLevel: 2, building: "Г" }],
    },
  ];
  h.result.transitions = [
    {
      fromFloorId: "a-floor1",
      toFloorId: "a-floor2",
      point: [12, 0],
      targetPoint: [12, 0],
      label: "Лестница",
      kind: "stairs",
    },
  ];
  h.result.steps = [
    { kind: "start", floorId: "a-floor1", position: [0, 0], text: "Начало" },
    {
      kind: "stairs",
      floorId: "a-floor1",
      targetFloorId: "a-floor2",
      position: [12, 0],
      text: "Поднимитесь на 4 этаж",
    },
    {
      kind: "walk",
      floorId: "a-floor2",
      position: [12, 0],
      text: "По 4 этажу",
    },
    {
      kind: "arrive",
      floorId: "a-floor2",
      position: [12, 10],
      text: "У двери",
    },
  ];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  const base = Date.now();
  h.setNow(base);
  h.element("#route-dock-next").dispatch("click");
  for (const [i, x] of [0, 1, 5, 9, 11, 12, 12].entries()) {
    const now = base + i * 1000;
    h.setNow(now);
    h.state.userLocation = {
      source: "gps",
      status: "inside",
      campusId: "a",
      point: [x, 0],
      timestamp: now,
      accuracyMeters: 3,
      trackingStatus: "live",
    };
    h.locationChanged();
  }
  assert.equal(h.state.floor.id, "a-floor1");
  assert.equal(confirmations.length, 0);
  assert.match(h.element("#route-dock-next").innerHTML, /Я на следующем этаже/);
  const action = h.getStairAction();
  assert.equal(action.label, "На этаж 4");
  const target = h.result.segments[1].nodes[0];
  delete target.physicalLevel;
  assert.equal(h.getStairAction().label, "Продолжение лестницы");
  target.sourceLevel = 0;
  assert.equal(h.getStairAction().label, "Продолжение лестницы");
  target.sourceLevel = 2;
  target.physicalLevel = -1;
  assert.equal(h.getStairAction().label, "В цоколь");
  target.physicalLevel = 4;
  assert.deepEqual(action.point, [12, 0]);
  assert.equal(action.nearby, true);
  const sheetCalls = h.sheetCalls.length;
  const guidanceCalls = h.guidanceOptions.length;
  const previousLocateCalls = locateCalls;
  action.open();
  assert.equal(h.state.floor.id, "a-floor2");
  assert.equal(h.sheetCalls.length, sheetCalls);
  assert.equal(locateCalls, previousLocateCalls);
  const cameraOptions = h.guidanceOptions
    .slice(guidanceCalls)
    .filter(Boolean)
    .at(-1);
  assert.equal(cameraOptions.keepCamera, true);
  assert.equal(cameraOptions.animate, false);
  assert.equal(h.getStairAction(), null);
  action.open();
  assert.equal(confirmations.length, 1);
  assert.equal(confirmations[0].floorId, "a-floor2");
  assert.equal(confirmations[0].physicalLevel, 4);
});

test("live guidance does not refit the route after manual pan or a dock resize, and waits for new GPS after resume", async () => {
  const h = await liveRouteHarness();
  h.emitGps([0, 0]);
  h.emitGps([1, 0]);
  h.state.locationTracking.following = false;
  const calls = h.guidanceCalls.length;
  h.resize();
  assert.equal(
    h.guidanceCalls.length,
    calls,
    "automatic route framing cannot override manual map view",
  );
  const pause = new Event("atlas:app-state");
  Object.defineProperty(pause, "detail", { value: { isActive: false } });
  h.window.dispatchEvent(pause);
  assert.match(h.element("#route-dock-note").textContent, /Нет свежего GPS/);
  const resume = new Event("atlas:app-state");
  Object.defineProperty(resume, "detail", { value: { isActive: true } });
  h.window.dispatchEvent(resume);
  assert.match(h.element("#route-dock-note").textContent, /Нет свежего GPS/);
  h.emitGps([2, 0]);
  assert.match(h.element("#route-dock-note").textContent, /автоматически/);
});

test("an unavailable destination keeps the honest graph explanation visible instead of leaving an empty minimized route", async () => {
  const h = routeHarness();
  const pending = h.build();
  h.reply({
    ok: false,
    code: "no-path",
    message: "У Г-424-1 не задан подтверждённый вход в графе проходов.",
  });
  await pending;
  assert.equal(h.getRoute(), null);
  assert.match(h.element("#route-status").textContent, /Г-424-1.*вход/);
  assert.equal(h.sheetCalls.at(-1), "expanded");
  assert.equal(h.element("#route-guidance-dock").hidden, true);
});

test("the plan action opens the disconnected endpoint in either direction and clears the failed link", async () => {
  const graph = JSON.parse(
    readFileSync(new URL("../public/data/routing/v-86.json", import.meta.url)),
  );
  const entrance = "v-86--floor-3--2ni";
  const canteen = "v-86--floor-3--2r3";
  const wing = "v-86--floor-0--go";
  for (const [from, to, target, label] of [
    [wing, entrance, wing, /начало/],
    [entrance, wing, wing, /цель/],
    [canteen, entrance, canteen, /столовую/],
    [entrance, canteen, canteen, /столовую/],
    [wing, canteen, wing, /начало/],
    [wing, canteen, canteen, /столовую/],
  ]) {
    const shown = [];
    const h = routeHarness({ onShowPlace: (place) => shown.push(place.id) });
    h.state.campus = { id: graph.campusId };
    const room = (id) => ({ id, campusId: graph.campusId, ...graph.rooms[id] });
    h.setEndpoint("from", room(from));
    h.setEndpoint("to", room(to));
    const pending = h.build();
    h.reply(findNavigationRoute(graph, room(from), room(to)));
    await pending;
    assert.match(
      h.element("#route-status").textContent,
      /нет непрерывного пути/,
    );
    const first = h.element("#route-show-place");
    const both = ![from, to].includes(entrance);
    assert.equal(Boolean(first.nextElementSibling), both);
    const action = both && target === to ? first.nextElementSibling : first;
    assert.equal(action.hidden, false);
    assert.match(action.textContent, label);
    action.onclick();
    assert.deepEqual(shown, [target]);
    const params = new URLSearchParams();
    h.appendURL(params);
    assert.equal(params.toString(), "");
    for (const button of [first, first.nextElementSibling].filter(Boolean)) {
      assert.equal(button.hidden, true);
      assert.equal(button.onclick, null);
    }
  }
});

test("a saved part of 207 and a manual start use its verified door without renaming the shared polygon", async () => {
  const read = (file) =>
    JSON.parse(
      readFileSync(
        new URL("../public/data/" + file + ".json", import.meta.url),
      ),
    );
  const graph = read("routing/s-20");
  const search = read("search-index").filter(
    (p) => p.campusId === graph.campusId,
  );
  const part = "s-20--floor-1--1y4",
    door = "s-20--floor-1--20r",
    entrance = "s-20--floor-0--11j";
  const byId = (id) => search.find((p) => p.id === id);
  assert.equal(findRoute(graph, entrance, part).code, "no-path");
  for (const start of [false, true]) {
    const h = routeHarness();
    h.state.campus = { id: graph.campusId };
    h.state.search = search;
    const saved = new URLSearchParams({
      from: start ? part : entrance,
      to: start ? entrance : part,
    });
    if (start) {
      h.setOrigin(byId(part));
      h.setEndpoint("to", byId(entrance));
    }
    const pending = start ? h.build() : h.restore(saved);
    const first = h.workerMessages.at(-1);
    assert.equal((start ? first.from : first.to).id, part);
    const direct = findNavigationRoute(graph, first.from, first.to);
    assert.equal(direct.code, "no-path");
    h.reply(direct);
    await Promise.resolve();
    const message = h.workerMessages.at(-1);
    assert.equal((start ? message.from : message.to).id, door);
    const route = withCheckpointCues(
      findNavigationRoute(graph, message.from, message.to),
      graph,
      [],
    );
    h.reply(route);
    await pending;
    const shown = h.getRoute();
    assert.equal(
      (start ? shown.requestedOrigin : shown.requestedDestination).roomId,
      part,
    );
    assert.equal((start ? shown.start : shown.end).roomId, door);
    assert.equal(
      (start ? shown.firstLeg : shown.lastLeg).geometryAvailable,
      false,
    );
    assert.equal(shown.partial, true);
    assert.equal(shown.distanceMeters, route.distanceMeters);
    assert.equal(shown.segments, route.segments);
    const instruction = shown.steps.at(start ? 0 : -1).text;
    assert.ok(instruction.startsWith(route.steps.at(start ? 0 : -1).text));
    assert.match(instruction, /Проход внутри.*двери 207.*не отмечен/);
    const restored = new URLSearchParams();
    h.appendURL(restored);
    assert.equal(restored.toString(), saved.toString());
  }
});

test("the single interface uses balanced quality and migrates legacy auto only once", () => {
  for (const nextInterface of [false, true]) {
    const variant = nextInterface ? "next" : "classic";
    const settingsKey = variantStorageKey("atlas:settings", variant);
    const versionKey = variantStorageKey(
      "atlas:quality-default-version",
      variant,
    );
    const options = { nextInterface };
    const fresh = experienceHarness({}, undefined, options);
    assert.deepEqual(fresh.qualityCalls, ["balanced"]);
    assert.equal(fresh.element("#quality-setting").value, "balanced");
    assert.equal(fresh.store.get(versionKey), "1");

    const preferences = {
      quality: "auto",
      theme: "dark",
      frameRate: "30",
      animations: false,
      headingFollow: false,
    };
    const migrated = experienceHarness(
      { [settingsKey]: JSON.stringify(preferences) },
      undefined,
      options,
    );
    assert.deepEqual(migrated.qualityCalls, ["balanced"]);
    assert.deepEqual(JSON.parse(migrated.store.get(settingsKey)), {
      ...preferences,
      quality: "balanced",
      routeSnap: true,
      routeAutoStart: false,
    });
    assert.equal(migrated.store.get(versionKey), "1");

    migrated
      .element("#quality-setting")
      .onchange({ target: { value: "auto" } });
    const restarted = experienceHarness(
      Object.fromEntries(migrated.store),
      undefined,
      options,
    );
    assert.deepEqual(
      restarted.qualityCalls,
      ["auto"],
      "explicit auto after migration survives restart",
    );
    assert.equal(restarted.element("#quality-setting").value, "auto");

    for (const quality of ["low", "balanced", "high"]) {
      const existing = experienceHarness(
        { [settingsKey]: JSON.stringify({ ...preferences, quality }) },
        undefined,
        options,
      );
      assert.deepEqual(existing.qualityCalls, [quality]);
      assert.deepEqual(JSON.parse(existing.store.get(settingsKey)), {
        ...preferences,
        quality,
        routeSnap: true,
        routeAutoStart: false,
      });
    }
  }
});

test("quality migration updates only the active Next settings and retains the Classic backup", () => {
  const classic = "atlas:settings",
    next = "atlas:next:atlas:settings";
  const h = experienceHarness({
    [classic]: '{"quality":"auto"}',
    [next]: '{"quality":"auto"}',
  });
  assert.equal(JSON.parse(h.store.get(classic)).quality, "auto");
  assert.equal(JSON.parse(h.store.get(next)).quality, "balanced");
  assert.equal(h.store.get("atlas:next:atlas:quality-default-version"), "1");
  const newUI = experienceHarness(Object.fromEntries(h.store), undefined, {
    nextInterface: true,
  });
  assert.equal(JSON.parse(newUI.store.get(next)).quality, "balanced");
  assert.equal(
    newUI.store.get("atlas:next:atlas:quality-default-version"),
    "1",
  );
});

test("the route controller restores the gallery when Д1 has the same source floor as the current step", async () => {
  const floorId = "v-78-floor0";
  const h = routeHarness({
    nextInterface: true,
    chooseFloor(id, state, options) {
      state.floor = { id, sportsPassage: {}, sportsLower: options.sportsFocus };
      return true;
    },
  });
  const points = [
    [256.003877, -49.61894],
    [270.162569, -44.632922],
  ];
  const nodes = points.map((position) => ({
    position,
    floorId,
    areaId: floorId + "-sports-gallery",
  }));
  h.result.segments = [{ floorId, nodes, points }];
  h.result.steps = [
    { kind: "start", floorId, position: points[0], text: "Крытый переход" },
    { kind: "arrive", floorId, position: points[1], text: "У лестницы" },
  ];
  const pending = h.build();
  h.reply(h.result);
  await pending;
  assert.equal(h.state.floor.sportsLower, true);
  assert.match(h.element("#route-floor-chips").innerHTML, /Спорткомплекс/);
  h.state.floor = { id: floorId, sportsPassage: {} };
  h.startGuidance();
  assert.equal(h.state.floor.sportsLower, true);
});

test("both route interfaces keep individual floors and transitions without an all-floor control", async () => {
  for (const nextInterface of [false, true]) {
    const h = routeHarness({ nextInterface });
    const chips = ["a-floor1", "a-floor2"].map((floor) => ({
      dataset: { routeFloor: floor },
    }));
    h.element("#route-floor-chips").children = chips;
    h.result.segments = [1, 2].map((level) => ({
      floorId: `a-floor${level}`,
      points: [
        [0, 0],
        [10, 0],
      ],
      nodes: [{ physicalLevel: level }],
    }));
    h.result.steps = [
      {
        kind: "stairs",
        floorId: "a-floor1",
        position: [10, 0],
        targetFloorId: "a-floor2",
        text: "Поднимитесь на 2 этаж",
      },
      {
        kind: "arrive",
        floorId: "a-floor2",
        position: [10, 0],
        text: "Вы у аудитории",
      },
    ];
    const pending = h.build();
    h.reply(h.result);
    await pending;
    const content = h.element("#route-floor-chips").innerHTML;
    assert.doesNotMatch(content, /route-all-floors|Все этажи/);
    assert.match(content, /data-route-floor="a-floor1"/);
    assert.match(content, /data-route-floor="a-floor2"/);
    chips[1].onclick();
    assert.equal(h.state.floor.id, "a-floor2");
    chips[0].onclick();
    assert.equal(h.state.floor.id, "a-floor1");
    h.startGuidance();
    h.element("#route-dock-next").dispatch("click");
    assert.equal(
      h.state.floor.id,
      "a-floor2",
      "the explicit staircase transition remains available",
    );
    assert.ok(
      h.overviewCalls.every((value) => value === false),
      "no route action enables a stacked view",
    );
  }
});

test("search and route inputs keep suggestions within the visual viewport in both mobile orientations and variants", () => {
  for (const nextInterface of [false, true]) {
    for (const [width, height, keyboardHeight] of [
      [390, 844, 344],
      [844, 390, 190],
    ]) {
      for (const selector of ["#search", "#route-from", "#route-to"]) {
        const viewport = Object.assign(new EventTarget(), {
          scale: 1,
          height,
          offsetTop: 0,
        });
        const h = experienceHarness(undefined, viewport, {
          nextInterface,
          width,
          height,
        });
        const sidebar = h.element(".sidebar");
        const content = h.element(".sidebar-scroll");
        content.scrollTop = 240;
        h.minimize();
        h.element(selector).dispatch("focus");
        assert.equal(h.getSheetState(), "expanded");
        assert.equal(
          content.scrollTop,
          0,
          "sheet-local scroll reveals field and list",
        );
        assert.equal(sidebar.dataset.inputEditing, "true");
        viewport.height = height - keyboardHeight;
        viewport.offsetTop = 12;
        viewport.dispatchEvent(new Event("resize"));
        assert.equal(sidebar.style.values.get("--sheet-viewport-top"), "12px");
        assert.equal(
          sidebar.style.values.get("--sheet-viewport-bottom"),
          `${keyboardHeight - 12}px`,
        );
        assert.equal(
          sidebar.style.values.get("--sheet-viewport-height"),
          `${height - keyboardHeight}px`,
        );
        assert.equal(sidebar.dataset.keyboardOpen, "true");
        viewport.scale = 1.5;
        viewport.dispatchEvent(new Event("resize"));
        assert.equal(
          sidebar.dataset.keyboardOpen,
          "false",
          "pinch zoom is not a keyboard",
        );
        assert.equal(
          sidebar.style.values.has("--sheet-viewport-bottom"),
          false,
        );
        viewport.scale = 1;
        viewport.height = height;
        viewport.offsetTop = 0;
        h.element(selector).dispatch("blur");
        viewport.dispatchEvent(new Event("resize"));
        assert.equal(sidebar.dataset.inputEditing, "false");
        assert.equal(sidebar.dataset.keyboardOpen, "false");
        assert.equal(
          sidebar.style.values.get("--sheet-viewport-bottom"),
          "0px",
        );
        h.minimize();
        assert.equal(
          sidebar.style.values.has("--sheet-viewport-height"),
          false,
        );
      }
    }
  }
});

test("native layout resize reserves the remaining input area without double-counting the keyboard", () => {
  const h = experienceHarness(undefined, undefined);
  const sidebar = h.element(".sidebar");
  h.element("#search").dispatch("focus");
  h.setViewport(390, 440);
  assert.equal(h.getSheetState(), "expanded");
  assert.equal(sidebar.dataset.keyboardOpen, "true");
  assert.equal(sidebar.style.values.get("--sheet-viewport-bottom"), "0px");
  assert.equal(sidebar.style.values.get("--sheet-viewport-height"), "440px");
  h.element("#search").dispatch("blur");
  h.setViewport(844, 390);
  h.element("#route-to").dispatch("focus");
  assert.equal(sidebar.dataset.inputEditing, "true");
  assert.equal(
    sidebar.dataset.keyboardOpen,
    "false",
    "rotation alone is not a keyboard",
  );
  h.setViewport(844, 180);
  assert.equal(sidebar.dataset.keyboardOpen, "true");
  assert.equal(sidebar.style.values.get("--sheet-viewport-height"), "180px");
});

test("a wide touch tablet gives suggestions its visible keyboard space and keeps its desktop sidebar with a hardware keyboard", () => {
  for (const touch of [true, false]) {
    const h = experienceHarness(undefined, undefined, {
      width: 1280,
      height: 720,
      touch,
    });
    const sidebar = h.element(".sidebar");
    const input = h.element("#route-from");
    input.dispatch("focus");
    assert.equal(sidebar.dataset.inputEditing, "false");
    h.setViewport(1280, 318);
    assert.equal(sidebar.dataset.inputEditing, String(touch));
    assert.equal(sidebar.dataset.keyboardOpen, String(touch));
    if (touch) {
      assert.equal(sidebar.dataset.editingField, "route-from");
      assert.equal(
        sidebar.style.values.get("--sheet-viewport-height"),
        "318px",
      );
      h.setViewport(1280, 720);
      assert.equal(sidebar.dataset.inputEditing, "false");
      h.setViewport(1280, 318);
      h.element("#sheet-toggle").dispatch("click");
      assert.equal(sidebar.dataset.editingField, "");
      assert.equal(h.element("#desktop-search").focused, true);
    }
  }
});

test("keyboard suggestion navigation retains only its active field until leaving or choosing a result", () => {
  for (const nextInterface of [false, true]) {
    for (const field of ["search", "route-from", "route-to"]) {
      const h = experienceHarness(undefined, undefined, {
        nextInterface,
        width: 844,
        height: 390,
      });
      const input = h.element(`#${field}`);
      const list = h.element(
        field === "search" ? "#results" : "#route-results",
      );
      const firstResult = {};
      list.contains = (node) => node === firstResult;
      input.dispatch("focus");
      input.dispatch("blur", { relatedTarget: firstResult });
      const sidebar = h.element(".sidebar");
      assert.equal(sidebar.dataset.inputEditing, "true");
      assert.equal(sidebar.dataset.editingField, field);
      list.dispatch("focusout", { relatedTarget: {} });
      assert.equal(sidebar.dataset.inputEditing, "false");
      assert.equal(sidebar.dataset.editingField, "");
      input.dispatch("focus");
      input.dispatch("blur", { relatedTarget: firstResult });
      h.expand(false);
      assert.equal(
        sidebar.dataset.inputEditing,
        "false",
        "choosing a removed result cannot leave an editing layout behind",
      );
      assert.equal(sidebar.dataset.editingField, "");
    }
  }
});

test("Done, Escape and Android Back exit focused editing without rewriting the form", () => {
  for (const [field, exit] of [
    ["search", "done"],
    ["route-from", "escape"],
    ["route-to", "back"],
  ]) {
    const h = experienceHarness();
    const input = h.element(`#${field}`);
    const other = h.element(
      field === "route-from" ? "#route-to" : "#route-from",
    );
    const list = h.element(field === "search" ? "#results" : "#route-results");
    const handle = h.element("#sheet-toggle");
    let blurred = false;
    let searchEnded = false;
    input.value = "Черновик";
    other.value = "Выбранная аудитория";
    input.blur = () => (blurred = true);
    input.addEventListener(
      "atlas:input-editing-end",
      () => (searchEnded = true),
    );
    input.dispatch("focus");
    assert.equal(handle.attributes["aria-label"], "Готово — завершить ввод");
    assert.equal(h.document.body.dataset.inputEditing, "true");

    if (exit === "done") handle.dispatch("click");
    else if (exit === "escape") {
      h.element(".sidebar").dispatch("keydown", {
        key: "Escape",
        stopPropagation() {},
      });
    } else {
      const back = new Event("atlas:back", { cancelable: true });
      assert.equal(h.window.dispatchEvent(back), false);
    }

    assert.equal(input.value, "Черновик");
    assert.equal(other.value, "Выбранная аудитория");
    assert.equal(searchEnded, field === "search");
    assert.equal(blurred, true);
    assert.equal(list.hidden, true);
    assert.equal(input.attributes["aria-expanded"], "false");
    assert.equal(h.document.body.dataset.inputEditing, "false");
    assert.equal(h.getSheetState(), "peek");
    input.dispatch("focus");
    assert.equal(h.document.body.dataset.inputEditing, "true");
    assert.equal(input.value, "Черновик");
  }
});

test("floating search responds to keyboard and viewport zoom and closes on the shade", () => {
  const viewport = Object.assign(new EventTarget(), {
    scale: 1,
    height: 956,
    offsetTop: 0,
  });
  const h = experienceHarness(undefined, viewport, { width: 440, height: 956 });
  const input = h.element("#search");
  const sidebar = h.element(".sidebar");
  const shade = h.element("#editor-shade");
  input.value = "Г-209";
  input.dispatch("focus");
  assert.equal(sidebar.dataset.floatingEditor, "true");
  for (const [height, scale, floating] of [
    [455, 1, true],
    [265, 1, false],
    [130, 1, false],
    [455, 1.5, false],
    [455, 1, true],
  ]) {
    Object.assign(viewport, { height, scale });
    viewport.dispatchEvent(new Event("resize"));
    assert.equal(sidebar.dataset.floatingEditor, String(floating));
    assert.equal(sidebar.dataset.editingField, "search");
  }
  let prevented = false;
  shade.dispatch("pointerdown", {
    preventDefault: () => {
      prevented = true;
    },
  });
  assert.equal(prevented, true);
  shade.dispatch("click");
  assert.equal(sidebar.dataset.floatingEditor, "false");
  assert.equal(h.document.body.dataset.inputEditing, "false");
  assert.equal(h.getSheetState(), "peek");
  assert.equal(input.value, "Г-209");
});

test("a tap on Done stays in place until click when Safari blurs the input", () => {
  const viewport = Object.assign(new EventTarget(), {
    scale: 1,
    height: 52,
    offsetTop: 0,
  });
  const h = experienceHarness(undefined, viewport, { width: 844, height: 390 });
  const input = h.element("#route-to");
  const handle = h.element("#sheet-toggle");
  const sidebar = h.element(".sidebar");
  input.dispatch("focus");
  handle.dispatch("pointerdown", { pointerId: 7 });
  input.dispatch("blur", { relatedTarget: null });
  viewport.height = 390;
  viewport.dispatchEvent(new Event("resize"));
  assert.equal(sidebar.style.values.get("--sheet-viewport-height"), "52px");
  assert.equal(h.document.body.dataset.inputEditing, "true");
  h.window.dispatchEvent(
    Object.assign(new Event("pointerup"), { pointerId: 7 }),
  );
  handle.dispatch("click");
  h.flushTimers();
  assert.equal(h.document.body.dataset.inputEditing, "false");
  assert.equal(h.getSheetState(), "peek");
});

test("a very short Safari keyboard viewport keeps its active field through rotation and clears compact editing on blur", () => {
  for (const nextInterface of [false, true]) {
    const viewport = Object.assign(new EventTarget(), {
      scale: 1,
      height: 844,
      offsetTop: 0,
    });
    const h = experienceHarness(undefined, viewport, { nextInterface });
    const sidebar = h.element(".sidebar");
    h.element("#route-to").dispatch("focus");
    viewport.height = 52;
    h.setViewport(844, 390);
    viewport.dispatchEvent(new Event("resize"));
    assert.equal(h.getSheetState(), "expanded");
    assert.equal(sidebar.dataset.editingField, "route-to");
    assert.equal(sidebar.dataset.shortViewport, "true");
    assert.equal(sidebar.dataset.keyboardOpen, "true");
    assert.equal(sidebar.style.values.get("--sheet-viewport-height"), "52px");
    viewport.scale = 1.5;
    viewport.dispatchEvent(new Event("resize"));
    assert.equal(
      sidebar.dataset.shortViewport,
      "false",
      "pinch zoom must not activate the tiny-keyboard layout",
    );
    viewport.scale = 1;
    viewport.height = 180;
    viewport.dispatchEvent(new Event("resize"));
    assert.equal(sidebar.dataset.shortViewport, "false");
    viewport.height = 52;
    viewport.dispatchEvent(new Event("resize"));
    assert.equal(sidebar.dataset.shortViewport, "true");
    h.element("#route-to").dispatch("blur");
    assert.equal(sidebar.dataset.shortViewport, "false");
    assert.equal(sidebar.dataset.inputEditing, "false");
  }
});

test("Safari null-target blur cannot move a touched suggestion before its click in either interface", () => {
  for (const nextInterface of [false, true]) {
    for (const [field, section] of [
      ["search", "#results"],
      ["search", "#place-categories"],
      ["search", "#saved-places"],
      ["route-from", "#route-results"],
      ["route-to", "#route-results"],
    ]) {
      const viewport = Object.assign(new EventTarget(), {
        scale: 1,
        height: 52,
        offsetTop: 0,
      });
      const h = experienceHarness(undefined, viewport, {
        nextInterface,
        width: 844,
        height: 390,
      });
      const sidebar = h.element(".sidebar");
      const input = h.element(`#${field}`);
      const list = h.element(section);
      input.dispatch("focus");
      let prevented = false;
      list.scrollTop = 75;
      list.dispatch("pointerdown", {
        pointerId: 7,
        preventDefault() {
          prevented = true;
        },
      });
      input.dispatch("blur", { relatedTarget: null });
      viewport.height = 390;
      viewport.dispatchEvent(new Event("resize"));
      assert.equal(sidebar.dataset.inputEditing, "true");
      assert.equal(sidebar.dataset.shortViewport, "true");
      assert.equal(
        sidebar.style.values.get("--sheet-viewport-height"),
        "52px",
        "keyboard dismissal must not move the tapped row",
      );
      assert.equal(list.scrollTop, 75);
      assert.equal(
        prevented,
        false,
        "native vertical scrolling is never prevented",
      );
      h.window.dispatchEvent(
        Object.assign(new Event("pointerup"), { pointerId: 7 }),
      );
      assert.equal(
        sidebar.dataset.editingField,
        field,
        "pointerup precedes the native click",
      );
      let clicked = false;
      list.onclick = () => {
        clicked = true;
        h.expand(false);
      };
      list.dispatch("click");
      h.flushTimers();
      assert.equal(clicked, true);
      assert.equal(sidebar.dataset.inputEditing, "false");
      assert.equal(sidebar.dataset.shortViewport, "false");
    }
  }
});

test("suggestion pointer cleanup preserves route handoff and canceled native scrolling", () => {
  const h = experienceHarness(undefined, undefined, {
    width: 844,
    height: 390,
  });
  const from = h.element("#route-from"),
    to = h.element("#route-to");
  const list = h.element("#route-results"),
    sidebar = h.element(".sidebar");
  from.dispatch("focus");
  list.dispatch("pointerdown", { pointerId: 1 });
  from.dispatch("blur", { relatedTarget: null });
  h.window.dispatchEvent(
    Object.assign(new Event("pointerup"), { pointerId: 1 }),
  );
  to.dispatch("focus");
  h.document.activeElement = to;
  h.flushTimers();
  assert.equal(
    sidebar.dataset.editingField,
    "route-to",
    "late cleanup cannot clear the next endpoint field",
  );
  list.scrollTop = 140;
  list.dispatch("pointerdown", { pointerId: 2 });
  h.window.dispatchEvent(
    Object.assign(new Event("pointercancel"), { pointerId: 2 }),
  );
  h.flushTimers();
  assert.equal(
    sidebar.dataset.editingField,
    "route-to",
    "scroll cancellation leaves the focused input active",
  );
  assert.equal(list.scrollTop, 140);
  list.dispatch("pointerdown", { pointerId: 3 });
  to.dispatch("blur", { relatedTarget: null });
  h.document.activeElement = null;
  h.window.dispatchEvent(
    Object.assign(new Event("pointercancel"), { pointerId: 3 }),
  );
  h.flushTimers();
  assert.equal(
    sidebar.dataset.inputEditing,
    "false",
    "an abandoned touch must not leave frozen editing state",
  );
});

test("suggestion compatibility mousedown preserves input focus but leaves touch scrolling and other mouse buttons alone", () => {
  for (const nextInterface of [false, true]) {
    const h = experienceHarness(undefined, undefined, { nextInterface });
    for (const selector of ["#results", "#route-results"]) {
      const list = h.element(selector);
      const button = {};
      list.contains = (node) => node === button;
      const target = { closest: (tag) => (tag === "button" ? button : null) };
      let prevented = 0;
      const preventDefault = () => prevented++;
      list.dispatch("mousedown", { button: 0, target, preventDefault });
      assert.equal(
        prevented,
        1,
        "primary completed tap keeps the text input focused until click",
      );
      list.dispatch("mousedown", { button: 2, target, preventDefault });
      list.dispatch("mousedown", {
        button: 0,
        target: { closest: () => null },
        preventDefault,
      });
      list.dispatch("pointerdown", {
        button: 0,
        pointerId: 1,
        target,
        preventDefault,
      });
      list.dispatch("touchstart", { target, preventDefault });
      assert.equal(
        prevented,
        1,
        "right click, empty space and scroll initiation remain native",
      );
      let clicked = false;
      list.onclick = () => {
        clicked = true;
      };
      list.dispatch("click", { target });
      assert.equal(clicked, true);
    }
  }
});

function configurePartialRoute(h, { manualOnly = false } = {}) {
  const label = "Г-424-3";
  const message = `Войдите в Г-424 и найдите ${label}. Положение внутренней двери пока не нанесено.`;
  h.setEndpoint("to", { ...h.room("inside"), label });
  h.result.partial = true;
  h.result.requestedDestination = {
    roomId: "inside",
    label,
    floorId: "a-floor1",
  };
  h.result.end = {
    roomId: "parent",
    label: "Г-424",
    floorId: "a-floor1",
    point: [12, 16],
  };
  h.result.lastLeg = {
    kind: "inside-parent",
    viaRoomId: "parent",
    viaLabel: "Г-424",
    label,
    message,
    geometryAvailable: false,
  };
  h.result.durationModel =
    "Время и расстояние оценены только до входа в Г-424.";
  const last = {
    kind: "manual-entry",
    floorId: "a-floor1",
    position: [12, 16],
    text: message,
  };
  if (manualOnly) {
    h.result.segments = [
      {
        floorId: "a-floor1",
        points: [[12, 16]],
        nodes: [{ physicalLevel: 4, building: "Г", position: [12, 16] }],
      },
    ];
    h.result.steps = [last];
  } else {
    h.result.steps[h.result.steps.length - 1] = last;
  }
}

test("partial route preview and manual completion identify only the parent entrance in both dock variants", async () => {
  for (const nextInterface of [false, true]) {
    const h = routeHarness({ nextInterface });
    h.result.distanceMeters = 20;
    h.result.durationMinutes = 1;
    h.result.segments = [
      {
        floorId: "a-floor1",
        points: [
          [0, 0],
          [12, 16],
        ],
        nodes: [{ physicalLevel: 4, building: "Г" }],
      },
    ];
    h.result.steps = [
      {
        kind: "start",
        floorId: "a-floor1",
        position: [0, 0],
        text: "Начните здесь",
      },
      { kind: "arrive" },
    ];
    configurePartialRoute(h);
    const pending = h.build();
    h.reply(h.result);
    await pending;
    assert.match(
      h.element("#route-status").textContent,
      /до входа в Г-424\. Дальше найдите Г-424-3 внутри/,
    );
    assert.match(
      h.element("#route-summary").innerHTML,
      /только до входа в Г-424/,
    );
    assert.match(
      h.element("#route-summary").innerHTML,
      /внутри Г-424 пока не нанесён/,
    );
    assert.match(
      h.element("#route-dock-instruction").textContent,
      /до входа в Г-424\. Дальше найдите Г-424-3 внутри/,
    );
    assert.equal(h.getRoute().end.roomId, "parent");
    assert.equal(h.getEndpoints().to.id, "inside");
    h.element("#route-dock-next").dispatch("click");
    h.element("#route-dock-next").dispatch("click");
    h.element("#route-dock-next").dispatch("click");
    assert.match(
      h.element("#route-dock-instruction").textContent,
      /Войдите в Г-424 и найдите Г-424-3/,
    );
    assert.match(h.element("#route-dock-next").innerHTML, /Закрыть маршрут/);
    h.element("#route-dock-next").dispatch("click");
    assert.equal(h.getRoute(), null);
    assert.match(h.toasts.at(-1), /Маршрут до Г-424 завершён/);
    assert.doesNotMatch(h.toasts.at(-1), /Вы пришли/);
  }
});

test("GPS reaching the partial geometry keeps the manual interior instruction and never announces the inner room as reached", async () => {
  for (const nextInterface of [false, true]) {
    const h = await liveRouteHarness({
      nextInterface,
      configureRoute: configurePartialRoute,
    });
    for (const point of [
      [0, 0],
      [1, 0],
      [2, 0],
      [6, 0],
      [10, 0],
      [12, 0],
      [12, 2],
      [12, 6],
      [12, 10],
      [12, 14],
      [12, 15],
      [12, 16],
      [12, 16],
    ])
      h.emitGps(point);
    assert.match(
      h.element("#route-dock-instruction").textContent,
      /Войдите в Г-424 и найдите Г-424-3/,
    );
    assert.doesNotMatch(
      h.element("#route-dock-instruction").textContent,
      /Вы пришли/,
    );
    assert.match(
      h.element("#route-dock-note").textContent,
      /По GPS — у входа в Г-424/,
    );
    assert.doesNotMatch(
      h.element("#route-dock-note").textContent,
      /у назначения|Г-424-3/,
    );
    if (nextInterface)
      assert.equal(
        h.element("#route-dock-symbol").dataset.direction,
        "manual-entry",
      );
    assert.equal(h.guidanceCalls.at(-1), null);
    assert.deepEqual(h.state.userLocation.point, [12, 16]);
    h.element("#route-dock-next").dispatch("click");
    assert.equal(h.getRoute(), null);
    assert.match(h.toasts.at(-1), /Маршрут до Г-424 завершён/);
  }
});

test("starting inside the parent shows a single manual instruction without drawing an interior connection", async () => {
  const h = routeHarness({ nextInterface: true });
  configurePartialRoute(h, { manualOnly: true });
  const pending = h.build();
  h.reply(h.result);
  await pending;
  assert.equal(h.getRoute().segments[0].points.length, 1);
  h.element("#route-dock-next").dispatch("click");
  assert.match(
    h.element("#route-dock-instruction").textContent,
    /Войдите в Г-424 и найдите Г-424-3/,
  );
  assert.match(
    h.element("#route-dock-note").textContent,
    /внутри Г-424 пока не нанесён/,
  );
  assert.equal(h.element("#route-dock-context").hidden, true);
  assert.match(h.element("#route-dock-next").innerHTML, /Закрыть маршрут/);
  h.element("#route-dock-next").dispatch("click");
  assert.match(h.toasts.at(-1), /Маршрут до Г-424 завершён/);
});

test("О6 · choose or switch a section, restore its link, ignore stale choices and never auto-start", async () => {
  const { load } = await import("../scripts/vr-audit/maps.mjs");
  const { withRouteSections } = await import("../src/data/route-sections.js");
  const { graph, places, rawFloors, floors } = load("v-86");
  const options = { floors: rawFloors, walkingFloors: floors };
  const from = "v-86--floor-3--2ni",
    to = "v-86--floor-8--6uo";
  const response = (h) => {
    const m = h.workerMessages.at(-1);
    const basic = findNavigationRoute(graph, m.from, m.to, options);
    const result = withRouteSections(
      graph,
      m.from,
      m.to,
      options,
      basic,
      m.sectionId,
    );
    h.reply(withCheckpointCues(result, graph, floors));
  };
  for (const nextInterface of [false, true]) {
    const h = routeHarness({
      nextInterface,
      findSavedPlace: (id) => places.find((p) => p.id === id),
      onShowPlace: () => {},
    });
    h.state.campus = { id: "v-86" };
    h.state.floorData = floors;
    h.state.search = places;
    h.state.routeAutoStart = true;
    const params = new URLSearchParams({ from, to });
    const pending = h.restore(params);
    response(h);
    await pending;
    assert.equal(h.getRoute(), null);
    assert.equal(h.element("#route-sections").hidden, false);
    assert.equal(h.element("#route-show-place").hidden, false);
    const first = h.element("#route-section-first"),
      second = h.element("#route-section-second");
    assert.match(first.textContent, /До площадки/);
    assert.match(second.textContent, /О-601/);
    const stale = second.onclick;
    for (const [button, id] of [
      [first, "landing"],
      [second, "hall"],
    ]) {
      const click = button.onclick();
      assert.equal(h.workerMessages.at(-1).sectionId, id);
      response(h);
      await click;
      assert.equal(h.getRoute().routeSection.id, id);
      assert.equal(h.element("#route-panel").dataset.guiding, "false");
      assert.equal(h.element("#route-show-place").hidden, true);
      assert.equal(button.disabled, true);
      h.appendURL(params);
      assert.equal(params.get("from"), from);
      assert.equal(params.get("to"), to);
      assert.equal(params.get("routeOption"), id);
      const n = h.workerMessages.length;
      stale();
      assert.equal(h.workerMessages.length, n);
    }
    h.clear();
    const restore = h.restore(params);
    assert.equal(h.workerMessages.at(-1).sectionId, "hall");
    response(h);
    await restore;
    assert.equal(h.getRoute().routeSection.id, "hall");
    assert.match(h.element("#route-dock-note").textContent, /не подтверждён/);
    h.element("#route-swap").onclick();
    assert.equal(h.element("#route-sections").hidden, true);
    h.appendURL(params);
    assert.equal(params.get("routeOption"), null);
  }
});

test("Стромынка. У каждого поля маршрута объясняем спорный номер, не подставляя возможные комнаты", () => {
  for (const nextInterface of [true, false]) {
    const h = routeHarness({ nextInterface });
    h.state.campus = { id: "s-20" };
    for (const field of ["route-from", "route-to"]) {
      const input = h.element("#" + field);
      for (const [query, note] of [
        ["322.2", /двумя дверями/],
        ["Sun", /459/],
      ]) {
        input.value = query;
        input.oninput();
        const results = h.element("#route-results").innerHTML;
        assert.match(results, note);
        assert.doesNotMatch(results, /data-id=|data-map-destination/);
        assert.equal(input.value, query);
      }
    }
  }
});

test("Р-116, 2, 188, 300. Замена одноимённой точки только по выбору, туда и обратно, без автостарта", async () => {
  const { load } = await import("../scripts/vr-audit/maps.mjs");
  const { findIRouteOptions } = await import("../src/data/i-route-options.js");
  let tested = 0;
  for (const [campus, main] of [
    ["s-20", "s-20--floor-0--11j"],
    ["v-86", "v-86--floor-3--2ni"],
  ]) {
    const { graph, places, rawFloors, floors } = load(campus);
    const options = { floors: rawFloors, walkingFloors: floors };
    for (const p of places) {
      const peers = routeMarkOptions(p, places);
      if (!peers.length) continue;
      for (const reverse of [false, true]) {
        const [from, to] = reverse ? [p.id, main] : [main, p.id];
        const sides = reverse ? ["from", "to"] : ["to", "from"];
        const direct = findIRouteOptions(graph, from, to, options);
        if (direct.ok) {
          // Two other areas labelled Р-116 already have their own approach.
          assert.ok(direct.firstLeg || direct.lastLeg);
          continue;
        }
        assert.equal(direct.code, "no-path");
        for (const [i, peer] of peers.entries()) {
          const h = routeHarness({
            nextInterface: reverse,
            findSavedPlace: (id) => places.find((x) => x.id === id),
            onShowPlace: () => {},
          });
          h.state.campus = { id: campus };
          h.state.floorData = floors;
          h.state.search = places;
          h.state.routeAutoStart = true;
          const params = new URLSearchParams({ from, to });
          const pending = h.restore(params);
          h.reply(direct);
          await pending;
          const group = h.element("#route-other-marks");
          assert.equal(group.hidden, false, p.id);
          assert.equal(h.getRoute(), null);
          assert.equal(h.getEndpoints()[sides[0]].id, p.id);
          assert.equal(h.getEndpoints()[sides[1]].id, main);
          assert.equal(h.workerMessages.length, 1);
          const buttons = group.children.filter((b) => b.tagName === "BUTTON");
          assert.equal(buttons.length, peers.length);
          assert.ok(buttons[i].textContent.includes(numberedCaption(peer)));
          const click = buttons[i].onclick;
          const changed = click();
          const m = h.workerMessages.at(-1);
          assert.equal(m[sides[0]].id, peer.id);
          assert.equal(m[sides[1]].id, main);
          const result = findIRouteOptions(graph, m.from, m.to, options);
          assert.ok(result.ok && !result.lastLeg && !result.firstLeg);
          h.reply(withCheckpointCues(result, graph, floors));
          await changed;
          assert.equal(group.hidden, true);
          assert.equal(h.element("#route-panel").dataset.guiding, "false");
          const caption = h.element("#route-" + sides[0] + "-caption");
          assert.equal(caption.hidden, false);
          assert.equal(caption.textContent, numberedCaption(peer));
          assert.ok(
            h
              .element("#route-dock-instruction")
              .textContent.includes(numberedRouteTitle(peer)),
          );
          assert.ok(
            h
              .element("#route-summary")
              .innerHTML.includes(numberedRouteTitle(peer)),
          );
          h.appendURL(params);
          assert.equal(params.get(sides[0]), peer.id);
          assert.equal(params.get(sides[1]), main);
          h.clear();
          click();
          assert.equal(h.workerMessages.length, 2);
          tested++;
        }
      }
    }
  }
  assert.equal(tested, 22);
});

test("Музеи без точной двери. Оба поля маршрута объясняют, что известно о расположении", () => {
  for (const nextInterface of [true, false]) {
    const h = routeHarness({ nextInterface });
    h.state.campus = { id: "v-78" };
    for (const field of ["route-from", "route-to"]) {
      const input = h.element("#" + field);
      for (const [query, note] of [
        ["Музей радио", /холла ИРИ/],
        ["Музей РТУ МИРЭА", /Корпус И, второй этаж/],
      ]) {
        input.value = query;
        input.oninput();
        const results = h.element("#route-results").innerHTML;
        assert.match(results, note);
        assert.doesNotMatch(results, /data-id=|data-map-destination/);
        assert.equal(input.value, query);
      }
    }
  }
});

test("Между площадками О и Т · отдельный выбор и ссылка сохраняют обе исходные аудитории", async () => {
  const { load } = await import("../scripts/vr-audit/maps.mjs");
  const { withRouteSections } = await import("../src/data/route-sections.js");
  const { graph, places, rawFloors, floors } = load("v-86");
  const options = { floors: rawFloors, walkingFloors: floors };
  const from = "v-86--floor-8--6uq",
    to = "v-86--floor-5--5bi";
  for (const nextInterface of [true, false]) {
    const h = routeHarness({
      nextInterface,
      findSavedPlace: (id) => places.find((p) => p.id === id),
      onShowPlace: () => {},
    });
    h.state.campus = { id: "v-86" };
    h.state.floorData = floors;
    h.state.search = places;
    h.state.routeAutoStart = true;
    const complete = async (promise, selection) => {
      const m = h.workerMessages.at(-1);
      assert.equal(m.sectionId, selection);
      const full = findNavigationRoute(graph, m.from, m.to, options);
      const route = withRouteSections(
        graph,
        m.from,
        m.to,
        options,
        full,
        m.sectionId,
      );
      h.reply(withCheckpointCues(route, graph, floors));
      await promise;
    };
    const params = new URLSearchParams({ from, to });
    await complete(h.restore(params));
    assert.equal(h.getRoute(), null);
    assert.equal(h.element("#route-show-place").hidden, false);
    assert.match(
      h.element("#route-sections-title").textContent,
      /между ориентирами/,
    );
    const button = h.element("#route-section-first");
    assert.match(button.textContent, /Площадка О .* → Площадка Т/);
    assert.equal(h.element("#route-section-second").hidden, true);
    await complete(button.onclick(), "between");
    h.appendURL(params);
    assert.equal(params.get("from"), from);
    assert.equal(params.get("to"), to);
    assert.equal(params.get("routeOption"), "between");
    h.clear();
    await complete(h.restore(params), "between");
    assert.equal(h.getRoute().requestedOrigin.roomId, from);
    assert.equal(h.getRoute().requestedDestination.roomId, to);
    assert.equal(h.element("#route-panel").dataset.guiding, "false");
    assert.match(
      h.element("#route-dock-note").textContent,
      /обеим выбранным точкам не подтверждены/,
    );
    h.element("#route-swap").onclick();
    h.appendURL(params);
    assert.equal(params.get("routeOption"), null);
    assert.equal(h.getRoute(), null);
  }
});

test("Стромынка · новая цель у столовой требует выбора. В обоих направлениях остаётся дверь из второго зала", async () => {
  const { load } = await import("../scripts/vr-audit/maps.mjs");
  const { graph, places, rawFloors, floors } = load("s-20");
  const entrance = "s-20--floor-0--11j",
    blank = "s-20--floor-0--126",
    door = "s-20--floor-0--14n";
  for (const side of ["from", "to"]) {
    const h = routeHarness({
      nextInterface: true,
      findSavedPlace: (id) => places.find((q) => q.id === id),
      onShowPlace: () => {},
    });
    h.state.campus = { id: "s-20" };
    h.state.floorData = floors;
    h.state.search = places;
    h.state.routeAutoStart = true;
    const complete = async (promise) => {
      const m = h.workerMessages.at(-1);
      const r = findNavigationRoute(graph, m.from, m.to, {
        floors: rawFloors,
        walkingFloors: floors,
      });
      h.reply(withCheckpointCues(r, graph, floors));
      await promise;
    };
    const other = side === "from" ? "to" : "from";
    const params = new URLSearchParams({ [side]: blank, [other]: entrance });
    await complete(h.restore(params));
    assert.equal(h.getRoute(), null);
    assert.equal(h.getEndpoints()[side].id, blank);
    const group = h.element("#route-other-marks");
    const buttons = group.children.filter((b) => b.tagName === "BUTTON");
    assert.equal(buttons.length, 1);
    assert.match(buttons[0].textContent, /вторым залом столовой/);
    const click = buttons[0].onclick;
    await complete(click());
    const route = h.getRoute();
    assert.ok(route.ok && !route.partial);
    assert.ok(!route.graphNodes.some((n) => n.areaId === blank));
    assert.ok(route.edges.some((e) => e.id === "s-20:edge:1007"));
    assert.equal(h.getEndpoints()[side].id, door);
    assert.equal(h.getEndpoints()[other].id, entrance);
    assert.equal(h.element("#route-panel").dataset.guiding, "false");
    assert.match(
      h.element("#route-" + side + "-caption").textContent,
      /за вторым залом/i,
    );
    assert.match(
      h.element("#route-dock-instruction").textContent,
      /за вторым залом/,
    );
    h.appendURL(params);
    assert.equal(params.get(side), door);
    click();
    assert.equal(h.workerMessages.length, 2);
  }
});
