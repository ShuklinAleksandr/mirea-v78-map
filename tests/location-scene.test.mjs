import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { AtlasScene } from "../src/map/scene.js";
import { GPS_MAX_AGE_MS } from "../src/location.js";

function harness() {
  const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 200);
  camera.position.set(0, 100, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const room = {
    id: "room-1",
    label: "Г-209",
    building: "Г",
    points: [
      [-10, -10],
      [10, -10],
      [10, 10],
      [-10, 10],
    ],
  };
  return Object.assign(Object.create(AtlasScene.prototype), {
    host: { clientWidth: 400, clientHeight: 400, style: {}, dataset: {} },
    camera,
    scene: new THREE.Scene(),
    renderer: {
      domElement: {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 400,
          height: 400,
        }),
      },
    },
    pointer: new THREE.Vector2(),
    raycaster: new THREE.Raycaster(),
    campus: { id: "v-78" },
    floor: { id: "f2", polygons: [room] },
    mode: "floor",
    labelLayer: { inert: false },
    callbacks: {},
    invalidate() {},
    showHover() {},
  });
}

test("manual current position projects onto another viewed floor without changing its confirmed floor", () => {
  const view = harness();
  view.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  });
  const layer = view.userLocationLayer;
  assert.equal(layer.visible, true);
  assert.equal(layer.userData.role, "manual-user-location");
  assert.deepEqual(layer.position.toArray(), [1, 0.4, 2]);
  assert.equal(
    layer.children.length,
    1,
    "manual position has no invented GPS accuracy circle",
  );
  view.floor = { id: "f3" };
  view.refreshUserLocation();
  assert.equal(layer.visible, true);
  assert.equal(layer.userData.presentation.floorState, "other-floor");
  assert.equal(layer.userData.presentation.projection, true);
  assert.equal(view.userLocation.floorId, "f2");
  view.setUserLocation(null);
});

test("GPS circle appears in floor and campus views, with an unknown floor and one-shot expiry", (t) => {
  const view = harness();
  t.after(() => view.setUserLocation(null));
  const location = {
    source: "gps",
    campusId: "v-78",
    floorId: null,
    point: [1, 2],
    accuracyMeters: 9,
    accuracyRadiusMap: 10,
    timestamp: Date.now(),
  };
  view.setUserLocation(location);
  assert.equal(view.userLocationLayer.visible, true);
  assert.equal(
    view.userLocationLayer.userData.presentation.floorState,
    "unknown",
  );
  assert.equal(
    view.userLocationLayer.userData.presentation.label,
    "GPS · ±9 м",
  );
  view.mode = "overview";
  view.refreshUserLocation();
  const layer = view.userLocationLayer;
  assert.equal(layer.visible, true);
  assert.equal(layer.userData.role, "gps-location-floor-unknown");
  assert.equal(
    layer.getObjectByName("gps-provider-accuracy").geometry.parameters.radius,
    10,
  );
  view.userLocation.timestamp = Date.now() - GPS_MAX_AGE_MS - 1;
  view.refreshUserLocation();
  assert.equal(layer.visible, false);
});

test("the route marker sits on its visible segment while the accuracy circle stays on the GPS fix", (t) => {
  const view = harness();
  t.after(() => view.setUserLocation(null));
  const location = {
    source: "gps",
    campusId: "v-78",
    point: [1, 2],
    accuracyRadiusMap: 5,
    timestamp: Date.now(),
  };
  let matching = true;
  view.callbacks.getRouteLocationMatch = () =>
    matching ? { point: [1, 0], sourceSegmentIndex: 2 } : null;
  view.routeLayer = {
    paths: [
      {
        sourceSegmentIndex: 0,
        points: [
          [0, 0],
          [4, 0],
        ],
      },
      {
        sourceSegmentIndex: 2,
        points: [
          [0, 0.2],
          [4, 0.2],
        ],
      },
    ],
  };
  view.setUserLocation(location);
  const layer = view.userLocationLayer;
  assert.deepEqual(layer.position.toArray(), [1, 0.4, 0.2]);
  assert.equal(layer.getObjectByName("gps-provider-accuracy").position.z, 1.8);
  assert.equal(layer.userData.presentation.floorState, "unknown");
  assert.equal(layer.userData.presentation.label, "GPS · по маршруту");
  assert.equal(view.userLocation, location);
  assert.deepEqual(location.point, [1, 2]);
  matching = false;
  view.refreshUserLocation();
  assert.deepEqual(layer.position.toArray(), [1, 0.4, 2]);
});

test("the marker and camera use the tracked visit at a route crossing", (t) => {
  const view = harness();
  t.after(() => {
    view.callbacks.getRouteLocationMatch = () => null;
    view.setUserLocation(null);
  });
  view.routeLayer = {
    paths: [
      {
        sourceSegmentIndex: 0,
        points: [
          [-4, 0],
          [4, 0],
          [4, 4],
          [0, 4],
          [0, -4],
        ],
      },
    ],
  };
  view.callbacks.getRouteLocationMatch = () => ({
    point: [0, 0],
    matchedDistance: 20,
    sourceSegmentIndex: 0,
    status: "tracking",
  });
  view.setUserLocation({
    source: "gps",
    campusId: "v-78",
    point: [0.2, 0.3],
    timestamp: Date.now(),
  });
  assert.equal(view.routeLocationFix.distance, 20);
});

test("successive GPS fixes move around the visible route corner and cancel when the match is lost", (t) => {
  const view = harness();
  t.after(() => view.setUserLocation(null));
  const now = Date.now();
  let match = [2, 0];
  view.callbacks.getRouteLocationMatch = () =>
    match ? { point: match, sourceSegmentIndex: 0 } : null;
  view.routeLayer = {
    paths: [
      {
        sourceSegmentIndex: 0,
        points: [
          [0, 0],
          [4, 0],
          [4, 4],
        ],
      },
    ],
  };
  const fix = {
    source: "gps",
    campusId: "v-78",
    point: [2, 1],
    accuracyRadiusMap: 5,
    timestamp: now - 1000,
  };
  view.setUserLocation(fix);
  match = [4, 2];
  const nextFix = { ...fix, point: [5, 2], timestamp: now };
  view.setUserLocation(nextFix);
  const layer = view.userLocationLayer;
  assert.deepEqual(layer.position.toArray(), [2, 0.4, 0]);
  const motion = view.routeLocationMotion;
  assert.ok(motion.duration <= 650);
  view.updateRouteLocationMotion(motion.start + motion.duration * 0.1);
  assert.equal(layer.position.z, 0);
  assert.ok(layer.position.x > 2 && layer.position.x < 4);
  view.updateRouteLocationMotion(motion.start + motion.duration * 0.4);
  assert.equal(layer.position.x, 4);
  assert.ok(layer.position.z > 0 && layer.position.z < 2);
  const circle = layer.getObjectByName("gps-provider-accuracy");
  assert.deepEqual(
    [
      layer.position.x + circle.position.x,
      layer.position.z + circle.position.z,
    ],
    nextFix.point,
  );
  view.refreshUserLocation();
  assert.equal(view.routeLocationMotion, motion, "refresh preserves motion");
  view.setReducedMotion(true);
  assert.equal(view.routeLocationMotion, null);
  assert.deepEqual(layer.position.toArray(), [4, 0.4, 2]);

  view.setReducedMotion(false);
  match = [4, 3];
  view.setUserLocation({ ...nextFix, point: [5, 3], timestamp: now + 1000 });
  assert.ok(view.routeLocationMotion);
  match = null;
  view.setUserLocation({ ...nextFix, point: [20, 18], timestamp: now + 1500 });
  assert.equal(view.routeLocationMotion, null);
  assert.deepEqual(layer.position.toArray(), [20, 0.4, 18]);

  match = [4, 2];
  view.setUserLocation({ ...nextFix, timestamp: now + 2000 });
  match = [4, 3];
  view.setUserLocation({ ...nextFix, point: [5, 3], timestamp: now + 3000 });
  assert.ok(view.routeLocationMotion);
  view.floor = { id: "f3" };
  match = null;
  assert.equal(view.updateRouteLocationMotion(motion.start), false);
  assert.equal(view.routeLocationMotion, null);
  assert.deepEqual(layer.position.toArray(), [5, 0.4, 3]);
});

function routeHoldHarness(t) {
  const view = harness();
  withLabelDocument(t, view);
  t.after(() => view.setUserLocation(null));
  const now = Date.now();
  view.controls = { target: new THREE.Vector3() };
  view.routeLayer = {
    paths: [
      {
        sourceSegmentIndex: 0,
        points: [
          [0, 0],
          [4, 0],
          [4, 12],
        ],
      },
    ],
  };
  let match = { point: [2, 0], sourceSegmentIndex: 0, status: "tracking" };
  view.callbacks.getRouteLocationMatch = (location) => location && match;
  const gps = (point, timestamp = now) => ({
    source: "gps",
    campusId: "v-78",
    point,
    timestamp,
    trackingStatus: "live",
    accuracyMeters: 9,
    accuracyRadiusMap: 10,
    floorId: "f2",
    floorEvidence: "manual",
    physicalLevel: 2,
    correction: {
      type: "manual-offset",
      offset: [1, 2],
      expiresAt: now + 20_000,
    },
  });
  return { view, now, gps, setMatch: (value) => (match = value) };
}

test("held route evidence cancels movement and shows a gray last-confirmed point without changing GPS", (t) => {
  const { view, now, gps, setMatch } = routeHoldHarness(t);
  view.setUserLocation(gps([2, 1], now - 1000));
  setMatch({ point: [4, 2], sourceSegmentIndex: 0, status: "tracking" });
  view.setUserLocation(gps([5, 2], now));
  const motion = view.routeLocationMotion;
  view.updateRouteLocationMotion(motion.start + motion.duration * 0.1);
  assert.ok(view.userLocationLayer.position.x < 4);
  setMatch({
    point: [4, 2],
    sourceSegmentIndex: 0,
    status: "uncertain",
    held: true,
    confirmedAt: now,
    expiresAt: now + 12_000,
  });
  const raw = gps([12, -6], now + 1000);
  const snapshot = structuredClone(raw);
  view.setUserLocation(raw);
  const layer = view.userLocationLayer;
  assert.equal(view.routeLocationMotion, null);
  assert.deepEqual(layer.position.toArray(), [4, 0.4, 2]);
  assert.equal(view.updateRouteLocationMotion(motion.start + 5000), false);
  assert.deepEqual(layer.position.toArray(), [4, 0.4, 2]);
  assert.equal(
    layer.userData.dot.children[1].material.color.getHex(),
    0x8997a7,
  );
  assert.equal(layer.userData.presentation.stale, true);
  assert.equal(view.userLocationOverlay.dataset.routeHeld, "true");
  assert.equal(
    view.userLocationCaption.textContent,
    "Последняя подтверждённая точка · Уточняем положение · 2 этаж",
  );
  assert.equal(layer.userData.location.routeConfirmedAt, now);
  assert.equal(layer.userData.location.routeHoldExpiresAt, now + 12_000);
  const circle = layer.userData.accuracyCircle;
  assert.deepEqual(
    [
      layer.position.x + circle.position.x,
      layer.position.z + circle.position.z,
    ],
    raw.point,
  );
  assert.equal(circle.geometry.parameters.radius, raw.accuracyRadiusMap);
  assert.equal(view.userLocation, raw);
  assert.deepEqual(raw, snapshot);
  assert.equal(raw.routeHeld, undefined);
});

test("held evidence stops automatic camera movement but explicit recenter targets the confirmed point", (t) => {
  const { view, now, gps, setMatch } = routeHoldHarness(t);
  setMatch({
    point: [4, 2],
    sourceSegmentIndex: 0,
    status: "tracking",
    held: true,
    confirmedAt: now,
    expiresAt: now + 12_000,
  });
  view.setUserLocation(gps([15, 8]));
  const camera = view.camera.position.clone();
  const target = view.controls.target.clone();
  view.headingFollowEnabled = true;
  view.callbacks.shouldFollowHeading = () => true;
  view.callbacks.shouldFollowRouteLine = () => true;
  assert.equal(view.routeLocationBearing(), null);
  assert.equal(view.followUserLocation(), false);
  assert.equal(view.updateNavigationHeading(performance.now()), undefined);
  assert.ok(view.camera.position.equals(camera));
  assert.ok(view.controls.target.equals(target));
  view.navigationMode = true;
  view.navigationBearing = 0;
  view.userHeading = { timestamp: now };
  let request;
  view.fit = (...args) => (request = args);
  assert.equal(view.focusUserLocation(), true);
  assert.deepEqual(request[0], [-8, -10, 16, 14]);
  assert.deepEqual(view.userLocationFollowAnchor.toArray(), [4, 0.4, 2]);
  assert.equal(view.userLocationFollowPath, false);

  view.setUserLocation(gps([18, 9], now + 1000));
  assert.equal(view.followUserLocation(), false);
  assert.deepEqual(view.userLocationLayer.position.toArray(), [4, 0.4, 2]);
  assert.equal(view.routeLocationMotion, null);
  assert.ok(view.camera.position.equals(camera));
});

test("recovery starts at new confirmed evidence without animating across the held gap", (t) => {
  const { view, now, gps, setMatch } = routeHoldHarness(t);
  setMatch({
    point: [4, 2],
    sourceSegmentIndex: 0,
    status: "uncertain",
    held: true,
    confirmedAt: now - 1000,
    expiresAt: now + 11_000,
  });
  view.setUserLocation(gps([15, 8], now));
  setMatch({ point: [4, 6], sourceSegmentIndex: 0, status: "tracking" });
  view.setUserLocation(gps([5, 6], now + 1000));
  assert.equal(view.routeLocationMotion, null);
  assert.deepEqual(view.userLocationLayer.position.toArray(), [4, 0.4, 6]);
  assert.equal(view.userLocationLayer.userData.presentation.stale, false);
  assert.equal(view.userLocationOverlay.dataset.routeHeld, "false");
  assert.equal(
    view.userLocationLayer.userData.dot.children[1].material.color.getHex(),
    0x2585ff,
  );
  assert.equal(
    view.userLocationCaption.textContent,
    "GPS с поправкой · по маршруту · 2 этаж · ±9 м",
  );
  setMatch({ point: [4, 8], sourceSegmentIndex: 0, status: "tracking" });
  view.setUserLocation(gps([5, 8], now + 2000));
  assert.ok(view.routeLocationMotion, "later fresh fixes interpolate normally");
  view.updateRouteLocationMotion(
    view.routeLocationMotion.start + view.routeLocationMotion.duration,
  );
  assert.deepEqual(view.userLocationLayer.position.toArray(), [4, 0.4, 8]);
});

test("scene never retains a held match after controller expiry or outside its floor route", (t) => {
  const { view, now, gps, setMatch } = routeHoldHarness(t);
  const held = {
    point: [4, 2],
    sourceSegmentIndex: 0,
    status: "uncertain",
    held: true,
    confirmedAt: now,
    expiresAt: now + 12_000,
  };
  const raw = gps([15, 8]);
  setMatch(held);
  view.setUserLocation(raw);
  setMatch(null);
  view.refreshUserLocation();
  assert.equal(view.routeLocationFix, null);
  assert.deepEqual(view.userLocationLayer.position.toArray(), [15, 0.4, 8]);
  assert.equal(view.userLocationLayer.userData.presentation.routeHeld, false);

  setMatch(held);
  view.refreshUserLocation();
  view.floor = { id: "f3" };
  view.routeLayer = { paths: [] };
  view.refreshUserLocation();
  assert.equal(view.routeLocationFix, null);
  assert.deepEqual(view.userLocationLayer.position.toArray(), [15, 0.4, 8]);
  assert.equal(
    view.userLocationLayer.userData.presentation.floorState,
    "other-floor",
  );
  assert.equal(view.userLocation.floorId, "f2");
  assert.equal(view.userLocation.timestamp, now);

  view.floor = { id: "f2" };
  view.mode = "overview";
  view.refreshUserLocation();
  assert.equal(view.routeLocationFix, null);
  assert.equal(view.userLocationLayer.userData.presentation.routeHeld, false);
});

test("manual map picking returns the existing room identity and rejects map gaps", () => {
  const view = harness();
  assert.equal(view.setLocationPicking(true), true);
  assert.equal(view.labelLayer.inert, true);
  const result = view.pickUserLocation({ clientX: 200, clientY: 200 });
  assert.equal(result.floorId, "f2");
  assert.equal(result.roomId, "room-1");
  assert.equal(result.areaId, "room-1");
  assert.equal(result.building, "Г");
  assert.ok(
    Math.abs(result.point[0]) < 1e-8 && Math.abs(result.point[1]) < 1e-8,
  );
  assert.equal(view.pickUserLocation({ clientX: 399, clientY: 399 }), null);
  view.setLocationPicking(false);
  assert.equal(view.pickUserLocation({ clientX: 200, clientY: 200 }), null);
  assert.equal(view.labelLayer.inert, false);
  view.mode = "overview";
  assert.equal(view.setLocationPicking(true), false);
});

test("stack builder views never dispose or move the real user's marker", () => {
  const parent = harness();
  parent.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  });
  const layer = parent.userLocationLayer;
  const count = layer.children.length;
  const stack = Object.assign(Object.create(parent), { stackDisplay: true });
  stack.refreshUserLocation();
  assert.equal(layer.children.length, count);
  assert.equal(layer.visible, true);
  parent.setUserLocation(null);
});

function withLabelDocument(t, view) {
  const previous = globalThis.document;
  const element = () => ({
    style: {},
    dataset: {},
    hidden: false,
    attributes: {},
    children: [],
    textContent: "",
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...children) {
      this.children.push(...children);
    },
    classList: { toggle() {} },
  });
  globalThis.document = { createElement: element, querySelectorAll: () => [] };
  t.after(() => {
    globalThis.document = previous;
  });
  const overlays = [];
  view.host.append = (overlay) => overlays.push(overlay);
  view.host.getBoundingClientRect = () => ({ x: 0, y: 0 });
  view.labelsOn = true;
  return { element, overlays };
}

test("current location owns its projected pixel ahead of a room label without moving world position", (t) => {
  const view = harness();
  const { element, overlays } = withLabelDocument(t, view);
  const ordinaryLabel = element();
  ordinaryLabel.textContent = "Г-209";
  const otherLabel = element();
  otherLabel.textContent = "Другая аудитория";
  view.roomLabels = [
    {
      el: ordinaryLabel,
      id: "room-1",
      kind: "room",
      position: new THREE.Vector3(1, 0.4, 2),
    },
    {
      el: otherLabel,
      id: "room-2",
      kind: "room",
      position: new THREE.Vector3(12, 0.4, -12),
    },
  ];
  const location = {
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  };
  view.setUserLocation(location);
  const originalPosition = view.userLocationLayer.position.clone();
  view.updateLabels();
  assert.equal(
    ordinaryLabel.style.display,
    "none",
    "room text cannot cover the current position",
  );
  assert.equal(
    otherLabel.style.display,
    "block",
    "unrelated labels retain their normal layout",
  );
  assert.equal(overlays.length, 1);
  assert.equal(view.userLocationOverlay.hidden, false);
  assert.equal(view.userLocationCaption.textContent, "Я здесь");
  const projected = originalPosition.clone().project(view.camera);
  const expectedX = (projected.x * 0.5 + 0.5) * view.host.clientWidth;
  const expectedY = (-projected.y * 0.5 + 0.5) * view.host.clientHeight;
  assert.equal(
    view.userLocationOverlay.style.transform,
    `translate(${expectedX}px,${expectedY}px)`,
  );
  assert.deepEqual(
    view.userLocationLayer.position.toArray(),
    originalPosition.toArray(),
  );
  assert.deepEqual(location.point, [1, 2]);
  view.setUserLocation(null);
  assert.equal(view.userLocationOverlay.hidden, true);
});

test("hidden phone controls stop occupying space in front of room labels", (t) => {
  const view = harness();
  const { element } = withLabelDocument(t, view);
  view.host.clientWidth = 390;
  view.host.clientHeight = 844;
  document.body = { dataset: { mapHudHidden: "false" } };
  const label = element();
  label.textContent = "Г-209";
  view.roomLabels = [
    {
      el: label,
      id: "room-1",
      kind: "room",
      roomRadius: 1.8,
      position: new THREE.Vector3(0, 0.13, 0),
    },
  ];
  view.labelObstacles = [
    {
      matches: (selector) => selector.includes(".sidebar"),
      getBoundingClientRect: () => ({ x: 24, y: 390, width: 342, height: 96 }),
    },
  ];
  view.updateLabels();
  assert.equal(label.style.display, "none");
  document.body.dataset.mapHudHidden = "true";
  view.updateLabels();
  assert.equal(label.style.display, "block");
});

test("route clearing and floor rebuilds preserve the current marker with explicit floor projection", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  view.roomLabels = [];
  view.refreshRoute = () => {};
  view.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  });
  const layer = view.userLocationLayer;
  const overlay = view.userLocationOverlay;
  view.clearRoute({ rebuild: false });
  assert.equal(layer.visible, true);
  assert.equal(overlay.hidden, false);
  Object.assign(view, {
    model: new THREE.Group(),
    context: new THREE.Group(),
    selection: new THREE.Group(),
    hover: new THREE.Group(),
    labelLayer: { replaceChildren() {} },
  });
  view.clear();
  assert.deepEqual(
    view.userLocation.point,
    [1, 2],
    "floor rebuild clears geometry without clearing the chosen position",
  );
  assert.equal(overlay.hidden, true);
  view.floor = { id: "f3" };
  view.refreshUserLocation();
  assert.equal(layer.visible, true);
  assert.equal(overlay.hidden, false);
  assert.match(view.userLocationCaption.textContent, /другой этаж/);
  assert.equal(overlay.dataset.projection, "true");
  view.floor = { id: "f2" };
  view.refreshUserLocation();
  assert.equal(layer.visible, true);
  assert.equal(overlay.hidden, false);
  assert.deepEqual(layer.position.toArray(), [1, 0.4, 2]);
  view.setUserLocation(null);
});

test("a route on a short screen keeps useful markers clear of the dock and hides unrelated labels", (t) => {
  const view = harness();
  const { element } = withLabelDocument(t, view);
  view.host.clientWidth = 680;
  view.host.clientHeight = 320;
  view.plan = true;
  document.querySelectorAll = () => [
    {
      getBoundingClientRect: () => ({
        x: 450,
        y: 240,
        width: 210,
        height: 75,
      }),
    },
  ];
  const makeLabel = (id, kind, text, x, z) => {
    const el = element();
    el.textContent = text;
    return { el, id, kind, position: new THREE.Vector3(x, 0.5, z) };
  };
  const room = makeLabel("room-1", "room", "Г-209", -10, -8);
  const unrelatedRoom = makeLabel("room-2", "room", "Г-208", 0, 0);
  const stair = makeLabel("stair-1", "stairs", "ЛК1", 10, -8);
  const start = makeLabel("route-0", "route", "Старт", -10, 14);
  const end = makeLabel("route-1", "route", "Назначение", 10, 14);
  const route = { group: new THREE.Group() };
  route.group.add(new THREE.Object3D());
  view.roomLabels = [room, unrelatedRoom, stair, start, end];
  view.selectedId = room.id;
  view.routeLayer = route;
  view.updateLabels();
  assert.equal(start.el.style.display, "block");
  assert.equal(end.el.style.display, "none");
  assert.equal(room.el.style.display, "block");
  assert.equal(unrelatedRoom.el.style.display, "none");
  assert.equal(stair.el.style.display, "block");

  view.setCleanMap(true);
  view.updateLabels();
  assert.equal(start.el.style.display, "block");
  assert.equal(room.el.style.display, "none");
  assert.equal(stair.el.style.display, "none");

  view.routeLayer = null;
  view.roomLabels = [room, stair];
  view.updateLabels();
  assert.equal(room.el.style.display, "none");

  view.setCleanMap(false);
  view.updateLabels();
  assert.equal(room.el.style.display, "block");
  assert.equal(stair.el.style.display, "block");
});

test("GPS is shown in every map view without assigning the viewed floor", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  t.after(() => view.setUserLocation(null));
  const location = {
    source: "gps",
    campusId: "v-78",
    point: [1, 2],
    floorId: null,
    floorEvidence: "unknown",
    accuracyMeters: 12,
    accuracyRadiusMap: 13,
    timestamp: Date.now(),
    trackingStatus: "live",
  };
  view.setUserLocation(location);
  for (const mode of [
    "overview",
    "floor",
    "building-overview",
    "route-overview",
  ]) {
    view.mode = mode;
    view.routeStages = [{ floorId: "f2", y: 7.2 }];
    view.refreshUserLocation();
    assert.equal(view.userLocationLayer.visible, true, mode);
    assert.equal(view.userLocationOverlay.dataset.floorState, "unknown", mode);
    assert.equal(view.userLocationOverlay.dataset.projection, "true", mode);
    assert.equal(view.userLocationCaption.textContent, "GPS · ±12 м");
    assert.match(
      view.userLocationOverlay.attributes["aria-label"],
      /этаж не определён автоматически/,
    );
    assert.equal(view.userLocation.floorId, null);
    assert.equal(view.userLocation.floorEvidence, "unknown");
    assert.ok(
      Math.abs(
        view.userLocationLayer.position.y -
          (mode.endsWith("-overview") ? 7.6 : 0.4),
      ) < 1e-10,
    );
  }
});

test("confirmed floor uses its real stack stage and a missing stage is visibly a projection", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  view.mode = "building-overview";
  view.floor = { id: "f3" };
  view.routeStages = [
    { floorId: "f2", y: 3.6 },
    { floorId: "f3", y: 7.2 },
  ];
  const location = {
    source: "manual",
    campusId: "v-78",
    point: [1, 2],
    floorId: "f2",
    floorEvidence: "manual",
    physicalLevel: 2,
  };
  view.setUserLocation(location);
  assert.equal(view.userLocationLayer.position.y, 4);
  assert.equal(view.userLocationOverlay.dataset.projection, "false");
  assert.match(view.userLocationCaption.textContent, /2 этаж/);
  view.routeStages = [{ floorId: "f3", y: 7.2 }];
  view.refreshUserLocation();
  assert.ok(Math.abs(view.userLocationLayer.position.y - 7.6) < 1e-10);
  assert.equal(view.userLocationOverlay.dataset.projection, "true");
  assert.equal(location.floorId, "f2");
  view.mode = "overview";
  view.refreshUserLocation();
  assert.equal(view.userLocationLayer.visible, true);
  assert.match(view.userLocationCaption.textContent, /2 этаж/);
  view.setUserLocation(null);
});

test("a live GPS point outside the selected wing remains visible without clamping its position", (t) => {
  const view = harness();
  t.after(() => view.setUserLocation(null));
  view.clipPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -10)];
  view.setUserLocation({
    source: "gps",
    campusId: "v-78",
    point: [1, 2],
    timestamp: Date.now(),
    accuracyRadiusMap: 15,
    accuracyMeters: 14,
    floorEvidence: "unknown",
    trackingStatus: "live",
  });
  assert.equal(view.userLocationLayer.visible, true);
  assert.deepEqual(view.userLocationLayer.position.toArray(), [1, 0.4, 2]);
  assert.equal(
    view.userLocationLayer.getObjectByName("gps-provider-accuracy").geometry
      .parameters.radius,
    15,
  );
});

test("continuous tracking retains a dim last position after expiry or signal loss", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  t.after(() => view.setUserLocation(null));
  const timestamp = Date.now() - GPS_MAX_AGE_MS - 100;
  view.setUserLocation({
    source: "gps",
    campusId: "v-78",
    point: [1, 2],
    timestamp,
    trackingStatus: "signal-lost",
    floorId: "f2",
    floorEvidence: "manual",
    physicalLevel: 2,
  });
  assert.equal(view.userLocationLayer.visible, true);
  assert.equal(view.userLocationOverlay.dataset.stale, "true");
  assert.match(
    view.userLocationCaption.textContent,
    /^Последняя позиция · 2 этаж/,
  );
  assert.equal(view.userLocationOverlay.style.opacity, "0.65");
  assert.equal(
    view.userLocation.timestamp,
    timestamp,
    "rendering never refreshes old evidence",
  );
});

test("the location scene has only the current-position marker after Wi-Fi collection is removed", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  t.after(() => view.setUserLocation(null));
  assert.equal(view.setSurveyLocation, undefined);
  for (const point of [
    [1, 2],
    [4, 5],
  ]) {
    view.setUserLocation({
      source: "gps",
      campusId: "v-78",
      point,
      timestamp: Date.now(),
      trackingStatus: "live",
    });
    assert.equal(view.userLocationLayer.visible, true);
    assert.equal(view.userLocationLayer.position.x, point[0]);
    assert.equal(view.userLocationLayer.position.z, point[1]);
    assert.equal(view.userLocationOverlay.dataset.source, "gps");
    assert.equal(view.surveyLocationLayer, undefined);
  }
});

test("focus current position keeps the map view and targets the visible stack height", () => {
  const view = harness();
  view.mode = "route-overview";
  view.routeStages = [{ floorId: "f2", y: 7.2 }];
  view.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  });
  let request;
  view.fit = (...args) => {
    request = args;
  };
  assert.equal(view.focusUserLocation(), true);
  assert.equal(view.mode, "route-overview");
  assert.deepEqual(request[0], [-11, -10, 13, 14]);
  assert.ok(Math.abs(request[3].targetY - 7.6) < 1e-10);
  assert.ok(Math.abs(request[3].verticalBounds[0] - 6.6) < 1e-10);
  assert.ok(Math.abs(request[3].verticalBounds[1] - 9.6) < 1e-10);
  view.setUserLocation(null);
});

test("active manual GPS offset is labelled as an approximate correction with unchanged provider accuracy", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  t.after(() => view.setUserLocation(null));
  const location = {
    source: "gps",
    campusId: "v-78",
    floorId: "f2",
    floorEvidence: "manual",
    physicalLevel: 2,
    point: [1, 2],
    timestamp: Date.now(),
    trackingStatus: "live",
    accuracyMeters: 23,
    accuracyRadiusMap: 25,
    correction: {
      type: "manual-offset",
      approximate: true,
      expiresAt: Date.now() + 30_000,
      offset: [2, 3],
    },
  };
  view.setUserLocation(location);
  assert.match(
    view.userLocationCaption.textContent,
    /^GPS с поправкой · 2 этаж · ±23 м$/,
  );
  assert.equal(
    view.userLocationLayer.getObjectByName("gps-provider-accuracy").geometry
      .parameters.radius,
    25,
  );
  location.correction.expiresAt = Date.now() - 1;
  view.refreshUserLocation();
  assert.match(view.userLocationCaption.textContent, /^Последняя позиция/);
  assert.equal(view.userLocationOverlay.dataset.stale, "true");
});

test("a manual anchor with no usable GPS update is explicitly labelled manual and unrefreshed", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  view.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    floorEvidence: "manual",
    physicalLevel: 2,
    point: [1, 2],
    trackingStatus: "needs-refinement",
  });
  assert.equal(
    view.userLocationCaption.textContent,
    "Указано вручную · нет обновления · 2 этаж",
  );
  assert.equal(view.userLocationOverlay.dataset.source, "manual");
  assert.equal(view.userLocationOverlay.dataset.stale, "true");
  assert.equal(
    view.userLocationLayer.children.length,
    1,
    "a manual fallback never acquires GPS accuracy evidence",
  );
  view.setUserLocation(null);
});

test("Я здесь · подпись уступает место финишу короткого маршрута, точка остаётся на месте", (t) => {
  const view = harness();
  withLabelDocument(t, view);
  view.setUserLocation({
    source: "manual",
    campusId: "v-78",
    floorId: "f2",
    point: [1, 2],
  });
  const pin = new THREE.Group();
  pin.position.set(1, 0, 9);
  view.routeLayer = { markers: [pin] };
  const above = view.updateUserLocationOverlay();
  const { style } = view.userLocationCaption;
  assert.equal(style.bottom, "14px");
  pin.position.set(1, 0, -1);
  const below = view.updateUserLocationOverlay();
  assert.equal(style.top, "14px");
  assert.equal(style.bottom, "auto");
  assert.equal(below.x, above.x);
  assert.equal(below.y - above.y, 26);
  assert.deepEqual(view.userLocationLayer.userData.location.point, [1, 2]);
  pin.visible = false;
  assert.deepEqual(view.updateUserLocationOverlay(), above);
  assert.equal(style.top, "auto");
  pin.visible = true;
  pin.position.set(1, 0, 5);
  assert.deepEqual(view.updateUserLocationOverlay(), above);
  pin.position.set(15, 0, -1);
  assert.deepEqual(view.updateUserLocationOverlay(), above);
  view.setUserLocation(null);
});
