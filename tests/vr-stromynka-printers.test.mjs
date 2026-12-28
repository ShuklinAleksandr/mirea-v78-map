import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { withRouteSections } from "../src/data/route-sections.js";
import { routePreviewInfo } from "../src/ui/next-route.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";

import { printerPlan } from "../src/map/stromynka-printers.js";
import {
  printRoom as r,
  printerId as id,
  printerDoor as threshold,
  printSteps,
  withPrinterFloor,
  withPrinterAccess,
} from "../src/data/stromynka-printers.js";
import { routeLandmark } from "../src/data/route-landmark.js";
const { graph, floors, rawFloors, places, source } = load("s-20");
const raw = rawFloors[0],
  f = floors[0],
  before = JSON.stringify(raw);
const main = "s-20--floor-0--11j";
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "s-20",
      floorId: f.id,
      building: "Основной",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));

const prefix = r.walk.prefix;
test("185 · the old symbol inside a window is closed at the sill, leaving the measured end doorway", () => {
  assert.ok(f.printerLab && graph.printerLab);
  assert.equal(withPrinterFloor(f), f);
  assert.equal(withPrinterAccess(graph), graph);
  assert.ok(!f.doors.some((d) => d.id === f.id + "-door-43"));
  const old = raw.doors.find((d) => d.id === f.id + "-door-43");
  assert.equal(f.walls.filter((w) => w.printerSill).length, 4);
  assert.ok(
    f.walls.some((w) => w.printerSill && near(w.a, old.a) && near(w.b, old.b)),
  );
  assert.ok(!f.doors.some((d) => near(d.a, old.a) || near(d.b, old.b)));
  const d = f.doors.find((d) => d.id === threshold.id);
  assert.ok(
    d.printerLab &&
      near(d.a, threshold.opening.a) &&
      near(d.b, threshold.opening.b),
  );
  assert.ok(
    Math.abs(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) - printSteps.width) <
      1e-4,
  );
  assert.ok(
    Math.hypot(
      ...threshold.centre.map(
        (a, i) => a - r.point([printSteps.x, printSteps.top])[i],
      ),
    ) < 0.005,
  );
  const [a, b] = threshold.ends.map(([k]) => nodes.get(k));
  const p = a.position.map((x, i) => (x + b.position[i]) / 2);
  assert.ok(near(p, threshold.centre));
  assert.ok(graph.edges.find((e) => e.id === threshold.edge).eligible);
  const inward = graph.edges.filter(
    (e) => e.kind === "corridor" && e.eligible && [e.from, e.to].includes(b.id),
  );
  assert.deepEqual(
    inward.map((e) => e.to),
    [prefix + "n3"],
  );
  assert.deepEqual(withPrinterFloor(raw).transitions, raw.transitions);
  assert.equal(JSON.stringify(raw), before);
});
test("185 · no transfer to the opposite end of the room by door 183", () => {
  assert.equal(routeLandmark(graph, id), null);
  for (const other of [main, "s-20--floor-0--11s", "s-20--floor-0--102"]) {
    const out = path(other, id),
      back = path(id, other);
    assert.deepEqual(out.unavailableEndpoints, ["to"]);
    assert.deepEqual(back.unavailableEndpoints, ["from"]);
    assert.match(out.message, /Подход к 185.+две ступени вниз/);
    assert.match(back.message, /185.+две ступени ведут вверх/);
    for (const p of [out, back]) {
      assert.ok(!p.ok && !p.segments && !p.partial);
      assert.equal(p.code, "no-path");
      assert.doesNotMatch(p.message, /183/);
    }
  }
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["аддитивные технологии", "3D-принтеры"]) {
    const hit = findPlaces(items, { query }).find((p) => p.id === id);
    assert.ok(hit);
    assert.match(placeDescription(hit), /в торце|В торце/);
  }
});
test("185 · the aisle weaves around the lowered screen and all printing benches", () => {
  const guard = createRouteTrackingSurfaceGuard(raw);
  assert.equal(r.fixtures.length, 96);
  const area = f.polygons.find((a) => a.id === id);
  const linked = new Set([prefix + "anchor"]);
  const links = graph.edges.filter(
    (e) =>
      e.eligible && e.kind === "corridor" && nodes.get(e.from).areaId === id,
  );
  let size;
  do {
    size = linked.size;
    for (const e of links) {
      if (linked.has(e.from)) linked.add(e.to);
      if (linked.has(e.to)) linked.add(e.from);
    }
  } while (size !== linked.size);
  assert.equal(linked.size, 109);
  for (const [k, n] of nodes)
    if (n.areaId === id)
      assert.ok(linked.has(k) && inside(n.position, area), k);
  for (const e of links) {
    const [p, q] = [e.from, e.to].map((k) => nodes.get(k).position);
    assert.ok(
      Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - e.distanceMeters) <
        0.00001,
    );
    assert.ok(!r.fixtures.some((o) => crosses(p, q, o.points)), e.id);
    for (let t = 0; t <= 20; t++)
      assert.ok(
        inside(
          p.map((a, i) => a + ((q[i] - a) * t) / 20),
          area,
        ),
        e.id,
      );
  }
  for (const o of r.fixtures) {
    const p = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
    assert.equal(guard(p, p, id), false, o.type);
    assert.equal(path(pin(p), id).code, "location-connector-unavailable");
  }
  for (const local of [
    [12.34, 19.36],
    [10.322, 22.07],
    [15.771, 22.771],
    [1.592, 2.117],
    [0.539, 9.112],
    [3.214, 24.136],
  ]) {
    const q = path(pin(r.point(local)), id);
    assert.ok(q.ok && !q.partial, local.join("/"));
    assert.ok(!q.transitions.length);
    for (const s of q.segments) {
      if (local[0] > 9)
        assert.ok(
          s.points.some((p) => p[0] > 49.6 && p[0] < 51.6 && p[1] > -21.42),
        );
      for (let i = 1; i < s.points.length; i++)
        assert.ok(
          !r.fixtures.some((o) =>
            crosses(s.points[i - 1], s.points[i], o.points),
          ),
        );
    }
  }
});
test("185 · plan and model replace generic desks only inside the reviewed contour", () => {
  assert.ok(printerPlan(f).every(Number.isFinite));
  assert.equal(printerPlan(raw), null);
  assert.equal(printerPlan({ ...f, polygons: [] }), null);
  const g = createCampusInterior(f);
  assert.ok(
    g.userData.observedRoomIds.includes(id) && !g.userData.roomIds.includes(id),
  );
  for (const [type, n] of [
    ["computers", 4],
    ["radiator", 10],
    ["east-window", 3],
    ["screen", 1],
    ["cutter", 1],
    ["partition", 2],
  ])
    assert.equal(r.fixtures.filter((o) => o.type === type).length, n);
  for (const change of [
    (h) => {
      h.polygons.find((p) => p.id === id).points[0][1] += 0.011;
    },
    (h) => {
      h.doors.find((d) => d.id === threshold.id).a[0] -= 0.03;
    },
    (h) => {
      h.doors = h.doors.filter((d) => d.id !== h.id + "-door-43");
    },
  ]) {
    const h = structuredClone(raw);
    change(h);
    assert.equal(withPrinterFloor(h), h);
  }
  for (const edit of [
    (h) => {
      h.rooms[id].label = "185а";
    },
    (h) => {
      h.source.geometrySha256[f.id] = "other";
    },
    (h) => {
      h.edges.find((e) => e.id === threshold.edge).eligible = false;
    },
  ]) {
    const h = structuredClone(source);
    edit(h);
    assert.equal(withPrinterAccess(h), h);
    assert.ok(!withCampusAccess(h).printerLab);
  }
});

test("185 · show the room side only on explicit selection, in both directions", () => {
  const size = Object.keys(graph.rooms).length;
  for (const leaving of [true, false]) {
    const [a, b] = leaving ? [id, main] : [main, id];
    const failure = path(a, b);
    const choose = (selection, extra, source = graph) =>
      withRouteSections(
        source,
        a,
        b,
        { floors: [], walkingFloors: [raw], ...extra },
        failure,
        selection,
      );
    for (const choice of [undefined, "reference", "hall", "invalid"]) {
      const initial = choose(choice);
      assert.equal(initial.code, "no-path");
      assert.ok(!initial.ok && !initial.segments);
      assert.deepEqual(
        initial.sectionChoices.map((p) => p.id),
        ["classroom", "workbench"],
      );
    }
    for (const [choice, local, cue, length] of [
      ["classroom", "n5", /кра[яй] экрана/, 10],
      ["workbench", "aisle:93", /вдоль принтеров/, 27],
    ]) {
      const route = withCheckpointCues(choose(choice), graph, [raw]);
      assert.ok(route.ok && route.partial);
      assert.equal(route.routeSection.id, choice);
      assert.equal(
        route.graphNodes.at(leaving ? -1 : 0).id,
        threshold.ends[1][0],
      );
      assert.equal(route.graphNodes.at(leaving ? 0 : -1).id, prefix + local);
      assert.ok(route.graphNodes.every((n) => n.areaId === id));
      assert.ok(route.edges.every((e) => e.eligible && e.kind === "corridor"));
      assert.equal(route.transitions.length, 0);
      assert.equal(route.segments.length, 1);
      assert.equal(Math.round(route.distanceMeters), length);
      assert.match(
        routePreviewInfo(route).note,
        leaving ? /ступени вверх/ : /ступени вниз/,
      );
      assert.match(routePreviewInfo(route).note, /не подтверждён/);
      assert.match(route.steps[0].text, cue);
      assert.doesNotMatch(
        JSON.stringify(route),
        /Моё местоположение|user-location/,
      );
      const points = route.segments[0].points;
      for (let i = 1; i < points.length; i++) {
        assert.ok(
          !r.fixtures.some((o) => crosses(points[i - 1], points[i], o.points)),
        );
      }
      for (const extra of [
        { walkingFloors: [] },
        { walkingFloors: [{ ...raw, doors: [] }] },
        { withoutStairs: true },
        { accessible: true },
        { blockedEdgeIds: [threshold.edge] },
        { blockedEdgeIds: [route.edges.at(leaving ? -1 : 0).id] },
      ]) {
        assert.equal(choose(choice, extra), failure);
      }
      const moved = {
        ...graph,
        nodes: graph.nodes.map((n) =>
          n.id === prefix + local ? { ...n, position: [0, 0] } : n,
        ),
      };
      const stale = choose(choice, {}, moved);
      assert.ok(
        !stale.ok && !stale.sectionChoices.some((c) => c.id === choice),
      );
    }
  }
  assert.equal(Object.keys(graph.rooms).length, size);
  assert.equal(JSON.stringify(raw), before);
  const local = pin(r.point([10.322, 22.07]));
  const complete = path(local, id);
  assert.equal(
    withRouteSections(graph, local, id, opts, complete, "workbench"),
    complete,
  );
});
