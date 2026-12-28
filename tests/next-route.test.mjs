import test from "node:test";
import assert from "node:assert/strict";
import {
  nextRouteReadout,
  partialRouteInfo,
  routePreviewInfo,
  routeEstimateLabel,
  routeDistanceLabel,
} from "../src/ui/next-route.js";
import { createRouteTracker } from "../src/data/route-tracking.js";

const route = {
  durationMinutes: 2,
  distanceMeters: 90,
  steps: [
    { kind: "turn", text: "Поверните направо", floorId: "first" },
    { kind: "stairs", text: "Поднимитесь", targetFloorId: "second" },
    { kind: "arrive", text: "У аудитории" },
  ],
};
const view = (options = {}) =>
  nextRouteReadout({
    route,
    to: { label: "Г-209" },
    guiding: true,
    automatic: true,
    following: true,
    liveProgress: { status: "tracking", distanceToNextMeters: 17.7 },
    ...options,
  });

test("Next keeps step correction available while fresh GPS is tracking", () => {
  const current = view();
  assert.equal(current.showNext, true);
  assert.equal(current.showRecenter, false);
  assert.equal(current.contextAction, null);
  assert.equal(current.direction, "right");
  assert.equal(current.distance, "≈ 18 м");
  assert.equal(view({ following: false }).showRecenter, true);
});

test("Next never hides the manual fallback or claims distance after GPS uncertainty", () => {
  for (const status of [
    "waiting",
    "acquiring",
    "uncertain",
    "low-accuracy",
    "stale",
    "off-route",
    "wrong-way",
    "floor-mismatch",
  ]) {
    const current = view({
      liveProgress: { status, distanceToNextMeters: 12 },
    });
    assert.equal(current.showNext, true, status);
    assert.equal(current.distance, "", status);
  }
  assert.equal(
    view({ liveProgress: { status: "low-accuracy" } }).contextAction,
    "refine",
  );
  assert.equal(
    view({ liveProgress: { status: "off-route" } }).contextAction,
    "refine",
  );
  assert.equal(
    view({ liveProgress: { status: "floor-mismatch" } }).contextAction,
    "floor",
  );
  assert.equal(
    view({ liveProgress: { status: "stale" } }).contextAction,
    "locate",
  );
  assert.equal(view({ automatic: false }).contextAction, null);
  const offRoute = view({
    snapToRoute: true,
    liveProgress: { status: "off-route" },
  });
  assert.equal(offRoute.contextAction, "refine");
  assert.match(offRoute.note, /не совпадает с маршрутом/);
  assert.match(
    view({ liveProgress: { status: "wrong-way" } }).note,
    /по линии в сторону назначения/,
  );
});

test("a held route point is clearly historical and never supplies live progress or distance", () => {
  const held = view({
    snapToRoute: true,
    locationHeld: true,
    liveProgress: { status: "off-route", distanceToNextMeters: 17 },
    guide: { sections: [{ length: 20 }] },
    acceptedProgress: { sectionIndex: 0, distance: 4 },
  });
  assert.match(held.note, /последняя подтверждённая точка/);
  assert.equal(held.distance, "");
  assert.equal(held.progress.percent, 20);
  assert.equal(held.contextAction, null);
  assert.equal(held.showNext, true);
  assert.equal(
    view({ snapToRoute: true, liveProgress: { status: "off-route" } })
      .contextAction,
    "refine",
    "after the short hold, offer a real way to refine the raw location",
  );
});

test("camera return remains available beside position refinement after GPS drift", () => {
  for (const status of ["low-accuracy", "off-route", "floor-mismatch"]) {
    const current = view({
      following: false,
      liveProgress: { status },
    });
    assert.equal(current.showRecenter, true, status);
    assert.ok(current.contextAction, status);
    assert.equal(current.distance, "", status);
  }
  const stale = view({ following: false, liveProgress: { status: "stale" } });
  assert.equal(stale.contextAction, "locate");
  assert.equal(stale.showRecenter, false, "one action resumes GPS and camera");
});

test("progress counts the accepted mapped path across sections without inventing a stair distance", () => {
  const guide = { sections: [{ length: 60 }, { length: 30 }] };
  const acceptedProgress = { sectionIndex: 1, distance: 15 };
  const current = view({
    route: { ...route, distanceMeters: null },
    guide,
    acceptedProgress,
    liveProgress: { status: "uncertain", sectionIndex: 1, distance: 20 },
  });
  assert.equal(current.progress.percent, 83);
  assert.equal(current.progress.completed, "Пройдено 83%");
  assert.equal(current.progress.remaining, "Осталось 17%");
  assert.equal(current.progress.valueText, "Пройдено 83% нанесённого пути");
  assert.equal(current.distance, "");
  assert.equal(
    view({ guide, acceptedProgress }).progress.completed,
    "Пройдено ≈ 75 м",
  );
  assert.equal(
    view({ guide, acceptedProgress }).progress.remaining,
    "Осталось ≈ 15 м",
  );
  assert.equal(view({ guide }).progress.valueText, "Уточняем положение");
  assert.equal(
    view({ guide, acceptedProgress, previewing: true }).progress,
    null,
  );
});

test("schematic progress follows steps, including consecutive stairs at one position", () => {
  const steps = [
    { kind: "start" },
    { kind: "passage" },
    { kind: "stairs", targetFloorId: "first" },
    { kind: "stairs", targetFloorId: "second" },
    { kind: "arrive" },
  ];
  const options = {
    route: {
      schematic: true,
      start: { label: "Главный вход" },
      end: { label: "Б-410" },
      steps,
    },
    automatic: false,
    guide: { sections: [{ length: 100 }, { length: 5 }] },
    manualProgress: { sectionIndex: 0, distance: 96 },
  };
  for (const stepIndex of [0, 1, 2, 3, 2, 3, 4]) {
    const { progress } = view({ ...options, stepIndex });
    assert.equal(progress.percent, stepIndex * 25);
    assert.equal(progress.valueText, `Шаг ${stepIndex + 1} из 5`);
    assert.equal(progress.label, "Шаги маршрута");
    assert.equal(progress.completed, "Начало");
    assert.equal(progress.remaining, "Финиш");
  }
  assert.equal(view({ ...options, guiding: false }).progress, null);
  assert.equal(
    view({ ...options, route: { schematic: true, steps: [steps[0]] } })
      .progress,
    null,
  );
  assert.match(
    view({ ...options, previewing: true }).progress.completed,
    /Просмотрено/,
  );
});

test("manual steps and demonstration expose progress without claiming the user walked it", () => {
  const guide = { sections: [{ length: 60 }, { length: 30 }] };
  const manualProgress = { sectionIndex: 1, distance: 15 };
  const manual = view({ guide, manualProgress, automatic: false });
  assert.equal(manual.progress.percent, 83);
  assert.equal(manual.progress.completed, "По шагам ≈ 75 м");
  assert.equal(manual.progress.remaining, "Осталось ≈ 15 м");
  assert.equal(
    view({ guide, manualProgress, automatic: false, previewing: true }).progress
      .completed,
    "Просмотрено ≈ 75 м",
  );
  assert.equal(
    view({
      guide,
      manualProgress,
      acceptedProgress: { sectionIndex: 0, distance: 9 },
    }).progress.percent,
    10,
    "returning to live navigation uses only accepted GPS progress",
  );
});

test("Next staircase confirmation names only an established physical floor", () => {
  const known = view({ stepIndex: 1, transitionLevel: 3 });
  assert.equal(known.showNext, true);
  assert.equal(known.nextLabel, "Я на 3 этаже");
  assert.equal(view({ stepIndex: 1 }).nextLabel, "Я на следующем этаже");
  assert.equal(
    view({ stepIndex: 1, transitionLevel: -1 }).nextLabel,
    "Я в цоколе",
  );
  assert.equal(view({ stepIndex: 2 }).nextLabel, "Завершить");
});

test("Next repairs confirmed-location floor errors without trapping the user in the view-only floor picker", () => {
  const points = [
    [0, 0],
    [20, 0],
  ];
  const guidedRoute = {
    campusId: "v-78",
    distanceMeters: 20,
    segments: [
      {
        floorId: "first",
        points,
        nodes: points.map((position) => ({
          position,
          floorId: "first",
          building: "Г",
          physicalLevel: 4,
        })),
      },
    ],
    steps: [
      { kind: "start", floorId: "first", position: points[0] },
      { kind: "arrive", floorId: "first", position: points[1] },
    ],
  };
  const baseLocation = {
    source: "gps",
    campusId: "v-78",
    floorId: "first",
    floorEvidence: "manual",
    building: "Г",
    physicalLevel: 4,
    point: [1, 0],
    timestamp: 1_800_000_000_000,
    accuracyMeters: 3,
  };
  for (const scenario of [
    {
      location: { floorId: "second" },
      visibleFloor: "first",
      reason: "confirm-route-floor",
      action: "refine",
    },
    {
      location: { physicalLevel: 3 },
      visibleFloor: "first",
      reason: "confirm-route-physical-floor",
      action: "refine",
    },
    {
      location: {},
      visibleFloor: "second",
      reason: "confirm-route-floor",
      action: "floor",
    },
  ]) {
    const userLocation = { ...baseLocation, ...scenario.location };
    const liveProgress = createRouteTracker(guidedRoute).update(userLocation, {
      now: userLocation.timestamp,
      floorId: scenario.visibleFloor,
    });
    assert.equal(liveProgress.status, "floor-mismatch");
    assert.equal(liveProgress.reason, scenario.reason);
    const readout = view({ route: guidedRoute, userLocation, liveProgress });
    assert.equal(readout.contextAction, scenario.action);
    assert.equal(
      readout.contextLabel,
      scenario.action === "refine" ? "Уточнить точку" : "Выбрать этаж",
    );
    assert.equal(readout.showNext, true);
    assert.equal(readout.distance, "");
  }
});

test("Next preview does not advertise automatic navigation or a corrective GPS action", () => {
  const preview = view({ automatic: false, previewing: true });
  assert.match(preview.note, /Демонстрация/);
  assert.equal(preview.contextAction, null);
  assert.equal(preview.showNext, true);
  assert.equal(view({ guiding: false }).nextLabel, "В путь");
});

test("a partial route identifies the parent entrance and never turns GPS arrival into arrival in the inner room", () => {
  const partial = {
    ...route,
    partial: true,
    requestedDestination: {
      roomId: "inside",
      label: "Г-424-3",
      floorId: "first",
    },
    end: { roomId: "parent", label: "Г-424" },
    lastLeg: {
      kind: "inside-parent",
      viaRoomId: "parent",
      viaLabel: "Г-424",
      label: "Г-424-3",
      geometryAvailable: false,
      message:
        "Войдите в Г-424 и найдите Г-424-3. Положение внутренней двери пока не нанесено.",
    },
    steps: [
      ...route.steps.slice(0, 2),
      { kind: "manual-entry", text: "Найдите Г-424-3 внутри Г-424" },
    ],
  };
  const preview = view({ route: partial, guiding: false });
  assert.match(preview.meta, /до Г-424$/);
  assert.match(preview.note, /внутри Г-424 пока не нанесён/);
  const progress = view({ route: partial });
  assert.equal(progress.distance, "≈ 18 м");
  assert.equal(
    view({ route: partial, stepIndex: 2 }).distance,
    "≈ 18 м до Г-424",
  );
  for (const status of ["waiting", "tracking", "arrived"]) {
    const current = view({
      route: partial,
      stepIndex: 2,
      liveProgress: { status, arrived: status === "arrived" },
    });
    assert.equal(current.direction, "manual-entry");
    assert.equal(current.nextLabel, "Закрыть маршрут");
    assert.equal(current.showNext, true);
    assert.match(current.note, /Г-424/);
    assert.doesNotMatch(current.note, /пришли|назначения|Г-424-3/);
    assert.equal(current.distance, "");
  }
  const manualOnly = view({
    route: { ...partial, steps: [partial.steps[2]] },
    liveProgress: { status: "floor-mismatch" },
    following: false,
  });
  assert.equal(manualOnly.contextAction, null);
  assert.equal(manualOnly.showRecenter, false);
});

test("landmark previews distinguish the mapped endpoints from the requested rooms", () => {
  const partial = {
    ...route,
    partial: true,
    start: { label: "Г-201" },
    end: { label: "И-155" },
    lastLeg: {
      kind: "area-landmark",
      label: "И-255",
      viaLabel: "И-155",
      viaBuilding: "И",
      viaPhysicalLevel: 1,
      targetBuilding: "И",
      targetPhysicalLevel: 2,
      proximityMeters: 9,
      scope: "building-approach",
      geometryAvailable: false,
    },
    firstLeg: {
      kind: "area-landmark",
      label: "Г-205",
      viaLabel: "Г-201",
      viaBuilding: "Г",
      viaPhysicalLevel: 2,
      targetBuilding: "Г",
      targetPhysicalLevel: 2,
      proximityMeters: 7.2,
      scope: "same-floor",
      geometryAvailable: false,
    },
    steps: [{ kind: "start" }, { kind: "manual-entry" }],
  };
  const both = routePreviewInfo(partial);
  assert.match(
    both.summary,
    /Старт у ориентира «Г-201».*Финиш у ориентира «И-155»/,
  );
  assert.match(both.note, /Г-205.*7 м/);
  assert.match(both.note, /корпус И, 1 этаж.*И-255.*корпус И, 2 этаж/);
  assert.doesNotMatch(both.note, /9 м/);
  assert.equal(view({ route: partial, guiding: false }).note, both.note);
  assert.match(partialRouteInfo(partial).completion, /до ориентира «И-155»/);
  const startOnly = routePreviewInfo({ ...partial, lastLeg: undefined });
  assert.match(startOnly.summary, /Старт у ориентира «Г-201». Финиш — И-155/);
  assert.match(startOnly.note, /от «Г-205» до старта/);
  assert.equal(routePreviewInfo(route), null);
});

test("sub-metre distances between separate corridor stops stay non-zero", () => {
  assert.equal(routeDistanceLabel(0.182), "менее 1 м");
  assert.equal(routeDistanceLabel(1), "≈ 1 м");
  assert.equal(routeDistanceLabel(29.6), "≈ 30 м");
  const short = { ...route, durationMinutes: 1, distanceMeters: 0.182 };
  assert.equal(routeEstimateLabel(short), "≈ 1 мин · менее 1 м");
  const display = view({
    route: short,
    guide: { sections: [{ length: 0.182 }] },
    liveProgress: { status: "tracking", distanceToNextMeters: 0.091 },
    acceptedProgress: { sectionIndex: 0, distance: 0.091 },
  });
  assert.equal(display.progress.completed, "Пройдено менее 1 м");
  assert.equal(display.progress.remaining, "Осталось менее 1 м");
  assert.equal(display.distance, "менее 1 м");
  assert.equal(display.progress.percent, 50);
});
