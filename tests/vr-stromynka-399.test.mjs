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

import { forensicPlan } from "../src/map/stromynka-399.js";
import {
  forensicDoor as d,
  forensicRoom as r,
  withForensicAccess,
  withForensicFloor,
} from "../src/data/stromynka-399.js";
const { graph, floors, rawFloors, places, source } = load("s-20");
const raw = rawFloors[2],
  f = floors[2],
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
      physicalLevel: 3,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));

const { id } = r,
  key = d.edge,
  opposite = "s-20--floor-2--2w5",
  other = "s-20--floor-2--2sw";
test("399б · stay opposite 372, now right of centre from the desks", () => {
  assert.ok(f.forensicRoom && graph.forensicRoom);
  assert.equal(withForensicAccess(graph), graph);
  assert.equal(withForensicFloor(f), f);
  const door = f.doors.find((a) => a.id === d.id);
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  assert.ok(near(mid(door.a, door.b), d.centre));
  assert.ok(near(mid(...d.ends.map(([n]) => nodes.get(n).position)), d.centre));
  assert.ok(mid(...door.sourceEndpoints)[0] < 24.58 && d.centre[0] > 25);
  for (const target of [main, opposite, other]) {
    for (const depart of [true, false]) {
      const q = depart ? path(id, target) : path(target, id);
      assert.ok(q.ok && !q.partial);
      assert.equal(q.edges.filter((e) => e.id === key).length, 1);
      assert.ok(near(q.nodes.at(depart ? 0 : -1).position, d.centre));
      assert.match(q.steps.at(depart ? 0 : -1).text, /372/);
      assert.match(q.steps.at(depart ? 0 : -1).text, /экран/);
      if (target === opposite) {
        assert.equal(q.transitions.length, 0);
        assert.equal(q.nodes.length, 4);
      }
      const blocked = findNavigationRoute(graph, q.start.roomId, q.end.roomId, {
        ...opts,
        blockedEdgeIds: [key],
      });
      assert.ok(!blocked.ok || blocked.partial);
      assert.ok(!blocked.edges?.some((e) => e.id === key));
    }
  }
  assert.equal(JSON.stringify(raw), before);
});
test("The name from the tour does not change the separate directory number", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "криминалистика",
    "криминалистическая лаборатория",
    "399б",
    "385",
  ]) {
    const p = findPlaces(items, { query })[0];
    assert.equal(p.id, query === "385" ? other : id);
    const desc = placeDescription(p);
    assert.match(desc, /385/);
    assert.match(desc, /399б/);
  }
  const changed = {
    ...source,
    rooms: { ...source.rooms, [id]: { ...source.rooms[id], label: "385" } },
  };
  assert.ok(!withCampusAccess(changed).forensicRoom);
  assert.ok(
    !withForensicFloor({
      ...raw,
      doors: raw.doors.filter((a) => a.id !== d.id),
    }).forensicRoom,
  );
  assert.ok(
    !withForensicFloor({
      ...raw,
      polygons: raw.polygons.filter((a) => a.id !== d.ends[0][1]),
    }).forensicRoom,
  );
});
test("399б · all 33 waypoints lead around the desks and demonstration equipment", () => {
  const guard = createRouteTrackingSurfaceGuard(raw);
  const area = f.polygons.find((a) => a.id === id);
  assert.equal(r.fixtures.length, 37);
  for (const o of r.fixtures) {
    assert.ok(o.points.every((p) => inside(p, area)));
    const point = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
    assert.equal(guard(point, point, id), false, o.type);
    assert.equal(path(pin(point), main).code, "location-connector-unavailable");
  }
  const local = graph.nodes.filter((n) => n.areaId === id);
  assert.equal(local.length, 33);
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

test("Three pairs of unlike desks, two workbenches and the common window wall", () => {
  assert.ok(forensicPlan(f).every(Number.isFinite));
  assert.equal(forensicPlan(raw), null);
  const model = createCampusInterior(f);
  assert.ok(
    model.userData.observedRoomIds.includes(id) &&
      !model.userData.roomIds.includes(id),
  );
  assert.equal(
    f.walls.filter(
      (w) =>
        w.sLabSill &&
        near(w.a, [21.672, 70.519]) &&
        near(w.b, [27.498, 70.512]),
    ).length,
    1,
  );
  for (const [name, n] of Object.entries({
    double: 3,
    single: 3,
    bench: 2,
    scope: 1,
    rack: 1,
    chair: 19, // 18 student places plus the teacher
  })) {
    assert.equal(r.fixtures.filter((o) => o.type === name).length, n);
  }
  model.traverse((o) => o.geometry?.dispose());
});
