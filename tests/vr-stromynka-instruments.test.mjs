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

import { instrumentPlan } from "../src/map/stromynka-instruments.js";
import {
  instrumentRooms as rooms,
  instrumentDoors as doors,
  instrumentCue,
  withInstrumentAccess,
  withInstrumentFloor,
} from "../src/data/stromynka-instruments.js";
const { graph, floors, rawFloors, places, source } = load("s-20"),
  raw = rawFloors[0],
  f = floors[0];
const opts = { floors: rawFloors, walkingFloors: rawFloors },
  main = "s-20--floor-0--11j";
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const mid = (a, b) => a.map((v, j) => (v + b[j]) / 2);
const near = (p, q) => Math.hypot(...p.map((x, j) => x - q[j])) < 0.0001;
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "s-20",
      building: "Основной",
      floorId: f.id,
      physicalLevel: 1,
      floorEvidence: "manual",
      timestamp: 1000,
      point,
    },
    { now: 1000 },
  ).endpoint;
const items = places.map((p) => presentPlaceIdentity(p));
for (const [number, query, part, landmark] of [
  ["111/2", "111.2", "13y", /голубые/],
  ["112", "обработка сигналов", "14r", /огнетушител/],
  ["114", "макетирование и прототипирование", "14p", /рукав/],
  ["242", "структура и свойства материалов", "1xt", /шкаф/],
  ["244", "технологическое обеспечение производства", "1y3", /стол/],
  ["266а", "физические свойства материалов", "213", /доск/],
  ["358", "Информационно-аналитические системы безопасности", "2vw", /доск/],
  ["418", "электрохимические методы исследования", "3bu", /шкаф/],
]) {
  test(
    number + " · numbered lab, search and physical landing on both ends",
    () => {
      const [p] = findPlaces(items, { query });
      assert.ok(p?.id.endsWith("--" + part), query);
      assert.equal(p.label, number);
      assert.equal(findPlaces(items, { query: number })[0].id, p.id);
      assert.match(placeDescription(p), landmark);
      const out = path(p.id, main),
        inc = path(main, p.id);
      assert.ok(out.ok && inc.ok && !out.partial && !inc.partial);
      assert.match(inc.steps.at(-1).text, landmark);
      assert.ok(out.steps[0].text.includes("Выйдите из " + number + " "));
      assert.ok(near(out.nodes[0].position, inc.nodes.at(-1).position));
      assert.equal(
        instrumentCue(graph, p.id, {
          sourceNodeIds: [out.nodes[0].sourceNodeIds[0]],
        }),
        null,
      );
    },
  );
}
for (const [i, r] of rooms.entries()) {
  const d = doors[i],
    id = r.id,
    number = i ? 114 : 112;
  test(
    number + " · a single threshold common to the reveal, corridor and route",
    () => {
      const door = f.doors.find((a) => a.id === d.id);
      const ends = d.ends.map(
        ([key]) => graph.nodes.find((a) => a.id === key).position,
      );
      assert.ok(
        near(d.centre, mid(door.a, door.b)) && near(d.centre, mid(...ends)),
      );
      const w = Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]);
      assert.ok(near(d.centre, r.point([w * (i ? 0.501 : 0.613), 0])));
      const shift = Math.hypot(
        ...d.centre.map((x, k) => x - mid(...d.original)[k]),
      );
      assert.ok(i ? shift < 0.02 : shift > 0.54 && shift < 0.62);
      for (const target of [main, rooms[1 - i].id])
        for (const pair of [
          [target, id],
          [id, target],
        ]) {
          const q = path(...pair);
          assert.ok(q.ok && !q.partial);
          assert.equal(q.edges.filter((e) => e.id === d.edge).length, 1);
          const closed = findNavigationRoute(graph, ...pair, {
            ...opts,
            blockedEdgeIds: [d.edge],
          });
          assert.ok(!closed.ok || closed.partial);
          assert.ok(!closed.edges?.some((e) => e.id === d.edge));
        }
    },
  );
  test(
    number + " · furniture and returns protect both pins and tracking",
    () => {
      const guard = createRouteTrackingSurfaceGuard(raw);
      const area = f.polygons.find((a) => a.id === id);
      assert.equal(r.fixtures.length, [24, 23][i]);
      for (const o of r.fixtures) {
        assert.ok(
          o.points.every((p) => inside(p, area)),
          o.type,
        );
        const point = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
        assert.equal(guard(point, point, id), false);
        assert.equal(
          path(pin(point), main).code,
          "location-connector-unavailable",
        );
      }
      const local = graph.nodes.filter((n) => n.areaId === id);
      assert.equal(local.length, [26, 21][i]);
      for (const n of local) {
        const q = path(pin(n.position), main);
        assert.ok(q.ok && !q.partial, n.id);
        assert.ok(q.edges.some((e) => e.id === d.edge));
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
}
test("Both plan views use the same surveyed labs. Keep the unverified extent of 111/2 out of the model", () => {
  assert.ok(f.instruments && graph.instruments && !raw.instruments);
  assert.equal(withInstrumentAccess(graph), graph);
  assert.equal(withInstrumentFloor(f), f);
  assert.ok(
    !withInstrumentFloor({
      ...raw,
      doors: raw.doors.filter((d) => d.id !== doors[1].id),
    }).instruments,
  );
  assert.ok(
    !withCampusAccess({
      ...source,
      rooms: {
        ...source.rooms,
        [rooms[1].id]: { ...source.rooms[rooms[1].id], label: "115" },
      },
    }).instruments,
  );
  assert.equal(instrumentPlan(raw), null);
  assert.ok(instrumentPlan(f).every(Number.isFinite));
  const model = createCampusInterior(f);
  for (const r of rooms) {
    assert.ok(model.userData.observedRoomIds.includes(r.id));
    assert.ok(!model.userData.roomIds.includes(r.id));
  }
  assert.ok(!model.userData.observedRoomIds.includes("s-20--floor-0--13y"));
  model.traverse((o) => o.geometry?.dispose());
});

test("The two 2s remain independent and rank before the prefix №20", () => {
  const by151 = "s-20--floor-0--10v",
    opposite = "s-20--floor-0--143";
  for (const query of ["2", "№2", "№ 2", "ауд. № 2"]) {
    const found = findPlaces(items, { query });
    assert.deepEqual(
      found.slice(0, 2).map((p) => p.id),
      [by151, opposite],
    );
    assert.match(found[0].entranceLandmark, /151/);
    assert.match(found[1].entranceLandmark, /Напротив 3/);
  }
  assert.equal(findPlaces(items, { query: "№20" })[0].label, "№20");
  assert.equal(
    findPlaces(items, { query: "полимерные композиты" })[0].id,
    by151,
  );
  assert.equal(findPlaces(items, { query: "2 напротив 3" })[0].id, opposite);
  assert.match(
    placeDescription(items.find((p) => p.id === opposite)),
    /не подтверждён/,
  );
  for (const [a, b] of [
    [main, by151],
    [by151, main],
  ]) {
    const q = path(a, b);
    assert.ok(q.ok && !q.partial);
    assert.match(q.steps.at(a === main ? -1 : 0).text, /151/);
    assert.ok(q.edges.some((e) => e.id === "s-20:edge:966"));
    assert.ok(!q.nodes.some((n) => n.areaId === opposite));
  }
  assert.ok(!path(main, opposite).ok && !path(opposite, main).ok);
  assert.ok(path(opposite, "s-20--floor-0--10b").ok);
});
