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

import { electronicsPlan } from "../src/map/stromynka-electronics.js";
import {
  electronicsRooms as rooms,
  electronicsDoors as ds,
  closed333,
  withElectronicsAccess,
  withElectronicsFloor,
  electronicsCue,
} from "../src/data/stromynka-electronics.js";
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

for (const [i, r] of rooms.entries()) {
  const { id } = r,
    d = ds[i],
    key = d.edge,
    number = String(329 + 2 * i);
  test(
    number +
      " · common registration of the portal, graph and route in both directions",
    () => {
      assert.ok(f.electronics && graph.electronics);
      assert.equal(withElectronicsAccess(graph), graph);
      assert.equal(withElectronicsFloor(f), f);
      const door = f.doors.find((a) => a.id === d.id);
      const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
      assert.ok(near(mid(door.a, door.b), d.centre));
      assert.ok(
        near(mid(...d.ends.map(([n]) => nodes.get(n).position)), d.centre),
      );
      const width = Math.hypot(...d.a.map((x, j) => d.b[j] - x));
      assert.ok(near(r.point([width * [0.225, 0.151, 0.232][i], 0]), d.centre));
      assert.ok(d.centre[0] - mid(...door.sourceEndpoints)[0] > 1.584);
      assert.equal(
        electronicsCue(graph, id, { sourceNodeIds: ["unknown"] }),
        null,
      );
      for (const target of [
        main,
        ...rooms.map((a) => a.id).filter((k) => k !== id),
      ]) {
        for (const depart of [true, false]) {
          const q = depart ? path(id, target) : path(target, id);
          assert.ok(q.ok && !q.partial);
          assert.equal(q.edges.filter((e) => e.id === key).length, 1);
          assert.ok(near(q.nodes.at(depart ? 0 : -1).position, d.centre));
          assert.match(q.steps.at(depart ? 0 : -1).text, new RegExp(number));
          if (target !== main) assert.equal(q.transitions.length, 0);
          const blocked = findNavigationRoute(
            graph,
            q.start.roomId,
            q.end.roomId,
            { ...opts, blockedEdgeIds: [key] },
          );
          assert.ok(!blocked.ok || blocked.partial);
          assert.ok(!blocked.edges?.some((e) => e.id === key));
        }
      }
      assert.equal(JSON.stringify(raw), before);
    },
  );
  test(
    number +
      " · observed desks, unobstructed aisles and guards for manual starts",
    () => {
      const guard = createRouteTrackingSurfaceGuard(raw);
      const area = f.polygons.find((a) => a.id === id);
      assert.equal(r.fixtures.length, [34, 39, 39][i]);
      for (const o of r.fixtures) {
        assert.ok(o.points.every((p) => inside(p, area)));
        const point = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
        assert.equal(guard(point, point, id), false, o.type);
        assert.equal(
          path(pin(point), main).code,
          "location-connector-unavailable",
        );
      }
      const local = graph.nodes.filter((n) => n.areaId === id);
      assert.equal(local.length, [29, 29, 25][i]);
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
    },
  );

  test(number + " · searches retain number and ID", () => {
    const items = places.map((p) => presentPlaceIdentity(p));
    for (const query of [
      number,
      "Лаборатория электроники " + number,
      "Кафедра электроники " + number,
    ]) {
      const [p] = findPlaces(items, { query });
      assert.equal(p?.id, id, query);
      assert.equal(p.label, number);
      assert.match(
        placeDescription(p),
        [/шкаф/, /электродвигателями/, /огнетушителя/][i],
      );
    }
  });
}

test("The light side door never creates an inferred walk through 333", () => {
  const r = rooms[2],
    d = closed333.centre;
  const guard = createRouteTrackingSurfaceGuard(raw);
  const inner = "s-20--floor-2--2vs";
  assert.equal(guard(r.point([0.43, d]), r.point([-0.39, d]), r.id), false);
  const g = path(main, inner);
  assert.ok(g.partial && !g.edges.some((e) => e.id === ds[2].edge));
  assert.equal(g.lastLeg.viaRoomId, "s-20--floor-2--2wc");
  const changed = {
    ...source,
    rooms: {
      ...source.rooms,
      [inner]: { ...source.rooms[inner], label: "333" },
    },
  };
  assert.ok(!withCampusAccess(changed).electronics);
  assert.ok(
    !withElectronicsFloor({
      ...raw,
      doors: raw.doors.filter((a) => a.id !== ds[2].id),
    }).electronics,
  );
});
test("Three separate front-door and window walls replace the generic desk groups", () => {
  assert.ok(electronicsPlan(f).every(Number.isFinite));
  assert.equal(electronicsPlan(raw), null);
  const model = createCampusInterior(f);
  for (const r of rooms) {
    assert.ok(
      model.userData.observedRoomIds.includes(r.id) &&
        !model.userData.roomIds.includes(r.id),
    );
  }
  assert.equal(f.walls.filter((w) => w.sLabSill && w.a[1] < -65).length, 3);
  assert.deepEqual(
    rooms.map((r) => r.fixtures.filter((o) => o.type === "motor").length),
    [0, 2, 0],
  );
  model.traverse((o) => o.geometry?.dispose());
});
