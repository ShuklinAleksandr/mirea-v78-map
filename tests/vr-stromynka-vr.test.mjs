import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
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

import { vrBayPlan } from "../src/map/stromynka-vr.js";
import {
  vrBay as id,
  vrRoom as r,
  vrGate,
  withVrBayFloor,
  withVrBayAccess,
  vrBayCue,
} from "../src/data/stromynka-vr.js";
import { withObservedDoors } from "../src/data/observed-doors.js";
const { graph, floors, rawFloors, places, source } = load("s-20");
const raw = rawFloors[1],
  f = floors[1],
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
      physicalLevel: 2,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));

const key = "edge:" + vrGate;
const suffix = (k) => "s-20--floor-1--" + k,
  conflict = suffix("1zv");
const mid = (a, b) => a.map((x, j) => (x + b[j]) / 2);
test("046–050 · one opening between 248 and 252 joins the common corridor from both directions", () => {
  assert.ok(f.vrBay && graph.vrBay);
  assert.equal(withVrBayAccess(graph), graph);
  assert.equal(withVrBayFloor(f), f);
  assert.ok(withObservedDoors(raw).observedDoors.includes(id));
  const d = f.doors.find((o) => o.id === vrGate);
  assert.equal(d.roomId, id);
  assert.equal(d.outerAreaId, "s-20-floor2-area-127");
  assert.ok(
    Math.abs(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) - 0.92) < 1e-5,
  );
  const edge = graph.edges.find((e) => e.id === key);
  const a = nodes.get(edge.from),
    b = nodes.get(edge.to);
  const centre = mid(d.a, d.b);
  assert.ok(near(centre, mid(a.position, b.position)));
  assert.ok(near(centre, r.point([0.428 * Math.hypot(7.359, 0.017), 0])));
  assert.equal(a.areaId, id);
  assert.equal(b.areaId, d.outerAreaId);
  assert.ok(edge.eligible && edge.bidirectional);
  for (const other of [main, ...["1x7", "1x5", "1zp"].map(suffix)]) {
    for (const depart of [true, false]) {
      const q = depart ? path(id, other) : path(other, id);
      assert.ok(q.ok && !q.partial);
      const e = q.edges.filter((e) => e.id === key);
      assert.equal(e.length, 1);
      assert.ok(near(q.nodes.at(depart ? 0 : -1).position, centre));
      const text = q.steps.at(depart ? 0 : -1).text;
      assert.match(text, /254б/);
      assert.match(text, /250/);
      if (other !== main) {
        assert.equal(q.transitions.length, 0);
        assert.equal(q.nodes.length, 4);
      }
    }
  }
  assert.equal(vrBayCue(graph, id, { sourceNodeIds: ["unknown"] }), null);
  assert.equal(JSON.stringify(raw), before);
});
test("Two disputed labels remain distinct. The bay is searchable by its visible equipment", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["Зал VR", "KAT Walk", "VR-платформы", "VR 250"]) {
    const hit = findPlaces(items, { query })[0];
    assert.equal(hit.id, id, query);
    assert.equal(hit.label, "254б");
    assert.match(placeDescription(hit), /250.+254б/);
  }
  const other = findPlaces(items, { query: "250" })[0];
  assert.equal(other.id, conflict);
  assert.match(placeDescription(other), /между 248 и 252/);
  for (const leg of [
    path(main, conflict).lastLeg,
    path(conflict, main).firstLeg,
  ]) {
    assert.equal(leg.viaRoomId, suffix("1yg"));
    assert.match(leg.message, /Зал VR/);
  }
});
test("The door is disabled by a stale drawing, room or closure, without redirecting 250", () => {
  const lost = { ...raw, walls: raw.walls.filter((_, i) => i !== 18) };
  const changed = {
    ...raw,
    polygons: raw.polygons.map((p) =>
      p.id === id ? { ...p, label: "250" } : p,
    ),
  };
  for (const other of [
    lost,
    changed,
    { ...raw, source: { svgSha256: "next" } },
  ]) {
    assert.equal(withVrBayFloor(other), other);
    const list = rawFloors.map((p) => (p === raw ? other : p));
    for (const k of ["floors", "walkingFloors"]) {
      const q = findNavigationRoute(graph, main, id, { ...opts, [k]: list });
      assert.ok(q.partial && !q.edges.some((e) => e.id === key));
    }
  }
  for (const [a, b] of [
    [main, id],
    [id, main],
  ]) {
    const q = findNavigationRoute(graph, a, b, {
      ...opts,
      blockedEdgeIds: [key],
    });
    assert.ok(q.partial && !q.edges.some((e) => e.id === key));
    const leg = q.lastLeg || q.firstLeg;
    assert.equal(leg.viaRoomId, suffix("1x7"));
    assert.match(leg.message, /Прямой проход/);
  }
  const bad = {
    ...source,
    rooms: { ...source.rooms, [id]: { ...source.rooms[id], label: "250" } },
  };
  assert.ok(!withCampusAccess(bad).vrBay);
});
test("50 connected points avoid all five platforms, rear steps, stands and desk groups", () => {
  const guard = createRouteTrackingSurfaceGuard(raw);
  const area = f.polygons.find((a) => a.id === id);
  assert.equal(r.fixtures.length, 29);
  for (const o of r.fixtures) {
    assert.ok(o.points.every((p) => inside(p, area)));
    const point = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
    assert.equal(guard(point, point, id), false, o.type);
    assert.equal(path(pin(point), main).code, "location-connector-unavailable");
  }
  const local = graph.nodes.filter((n) => n.areaId === id);
  assert.equal(local.length, 50);
  for (const n of local) {
    const q = path(pin(n.position), main);
    assert.ok(q.ok && !q.partial, n.id);
    assert.ok(q.edges.some((e) => e.id === key));
    for (const s of q.segments.filter((z) => z.floorId === f.id))
      for (let j = 1; j < s.points.length; j++)
        assert.ok(
          !r.fixtures.some((o) =>
            crosses(s.points[j - 1], s.points[j], o.points),
          ),
        );
  }
});
test("Two rows of three and two round bases and one monitor bank replace generic desks", () => {
  assert.ok(vrBayPlan(f).every(Number.isFinite));
  assert.equal(vrBayPlan(raw), null);
  const model = createCampusInterior(f);
  assert.ok(
    model.userData.observedRoomIds.includes(id) &&
      !model.userData.roomIds.includes(id),
  );
  assert.equal(
    r.fixtures.filter((o) => o.type === "platform" && o.points.length === 16)
      .length,
    5,
  );
  assert.equal(r.fixtures.filter((o) => o.type === "ramp").length, 5);
  assert.equal(r.fixtures.filter((o) => o.type === "console").length, 1);
  assert.equal(f.walls.filter((w) => w.vrBaySill).length, 1);
  model.traverse((o) => o.geometry?.dispose());
});
