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

import { classPlan } from "../src/map/stromynka-classes.js";
import {
  sClasses,
  classDoors,
  withClassAccess,
  withClassFloor,
  classCue,
} from "../src/data/stromynka-classes.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import { routeLandmark } from "../src/data/route-landmark.js";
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

const [six, nine, thirteen] = sClasses.map((r) => r.id),
  old = ["1yl", "209"].map((k) => "s-20--floor-1--" + k);
test("075 · all three original sections fit one single-entry outline with no loss of floor area", () => {
  assert.ok(f.sClasses && graph.sClasses);
  assert.equal(withClassFloor(f), f);
  assert.equal(withClassAccess(graph), graph);
  assert.equal(raw.polygons.length, f.polygons.length + 2);
  const parts = raw.polygons.filter((p) => [six, ...old].includes(p.id));
  const room = f.polygons.find((p) => p.id === six);
  assert.deepEqual(room.legacyRoomIds, old);
  assert.equal(room.label, "№6");
  const area = (p) =>
    Math.abs(
      p.points.reduce((s, [x, z], i, a) => {
        const [u, v] = a[(i + 1) % a.length];
        return s + (x * v - u * z) / 2;
      }, 0),
    );
  assert.ok(
    Math.abs(area(room) - parts.reduce((s, p) => s + area(p), 0)) < 1e-8,
  );
  for (const p of parts) assert.ok(inside(p.center, room));
  const sills = withClassFloor(raw).walls.filter((w) => w.sLabSill);
  assert.equal(sills.length, 4);
  for (const s of sills)
    assert.ok(
      f.walls.some((w) => w.sLabSill && near(s.a, w.a) && near(s.b, w.b)),
    );
  assert.ok(
    !f.walls.some(
      (w) => near(w.a, [29.696, 65.239]) || near(w.b, [29.696, 65.239]),
    ),
  );
  for (const id of old) {
    assert.ok(!f.polygons.some((p) => p.id === id));
    assert.equal(graph.rooms[id].aliasOf, six);
    assert.equal(routeLandmark(graph, id), null);
    for (const resolve of [resolveSavedMapPlace, resolveSavedRoutePlace]) {
      assert.equal(resolve(id, places, floors, f).id, six);
      // A raw floor also works if only the canonical catalogue row was loaded.
      assert.equal(
        resolve(
          id,
          places.filter((p) => p.id === six),
          rawFloors,
          raw,
        ).id,
        six,
      );
    }
    assert.equal(resolveSavedMapPlace(id, [], rawFloors, raw).id, six);
    // An empty catalogue cannot authorise an arbitrary room endpoint.
    assert.equal(resolveSavedRoutePlace(id, [], rawFloors, raw), null);
  }
  assert.equal(JSON.stringify(raw), before);
});
test("075–081 · approach and leave by the same measured threshold, including earlier saved IDs", () => {
  for (const [i, r] of sClasses.entries()) {
    const d = classDoors[i],
      a = f.doors.find((o) => o.id === d.id);
    assert.ok(a.sLab && near(a.a, d.opening.a) && near(a.b, d.opening.b));
    const [u, v] = d.ends.map(([k]) => nodes.get(k).position);
    assert.ok(
      near(
        u.map((x, j) => (x + v[j]) / 2),
        d.centre,
      ),
    );
    assert.equal(classCue(graph, r.id, { sourceNodeIds: ["other"] }), null);
    for (const id of r.id === six ? [r.id, ...old] : [r.id]) {
      for (const other of [main, six, nine, thirteen].filter(
        (k) => k !== r.id,
      )) {
        const out = path(id, other),
          back = path(other, id);
        for (const q of [out, back]) {
          assert.ok(q.ok && !q.partial);
          assert.ok(q.edges.some((e) => e.id === d.edge));
          assert.equal(q.transitions.length, other === main ? 1 : 0);
        }
        assert.equal(out.start.roomId, r.id);
        assert.equal(back.end.roomId, r.id);
        assert.ok(
          near(out.nodes[0].position, d.centre) &&
            near(back.nodes.at(-1).position, d.centre),
        );
        for (const text of [out.steps[0].text, back.steps.at(-1).text])
          assert.match(text, [/13/, /шкаф/, /стойк/][i]);
      }
    }
  }
});
test("The three classroom aisles stay connected and avoid the furniture, even from a manual start", () => {
  const guard = createRouteTrackingSurfaceGuard(raw);
  for (const [i, r] of sClasses.entries()) {
    const area = f.polygons.find((a) => a.id === r.id);
    const linked = new Set([graph.rooms[r.id].nodeId]);
    const list = graph.edges.filter(
      (e) =>
        e.eligible &&
        e.kind === "corridor" &&
        nodes.get(e.from).areaId === r.id,
    );
    let size;
    do {
      size = linked.size;
      for (const e of list) {
        if (linked.has(e.from)) linked.add(e.to);
        if (linked.has(e.to)) linked.add(e.from);
      }
    } while (size !== linked.size);
    assert.equal(linked.size, [26, 25, 21][i]);
    for (const [k, n] of nodes)
      if (n.areaId === r.id)
        assert.ok(linked.has(k) && inside(n.position, area), k);
    for (const e of list) {
      const [a, b] = [e.from, e.to].map((k) => nodes.get(k).position);
      assert.ok(
        Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) <
          0.00001,
      );
      assert.ok(!r.fixtures.some((o) => crosses(a, b, o.points)));
    }
    for (const o of r.fixtures) {
      const p = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
      assert.equal(guard(p, p, r.id), false, o.type);
      assert.equal(path(pin(p), main).code, "location-connector-unavailable");
      assert.ok(o.points.every((pt) => inside(pt, area)));
    }
    for (const p of r.walk.aisles) {
      const q = path(pin(p), main);
      assert.ok(q.ok && !q.partial, JSON.stringify(p));
      assert.ok(q.edges.some((e) => e.id === classDoors[i].edge));
      for (const s of q.segments.filter((z) => z.floorId === f.id))
        for (let j = 1; j < s.points.length; j++)
          assert.ok(
            !r.fixtures.some((o) =>
              crosses(s.points[j - 1], s.points[j], o.points),
            ),
          );
    }
  }
});
test("Search keeps the numbered signs and the spoken variants on a single destination", () => {
  const items = places.map((r) => presentPlaceIdentity(r));
  for (const [id, queries] of [
    [six, ["№6", "ауд. 6", "6", "компьютерный класс 6"]],
    [nine, ["№9", "9", "ауд. №9", "техническая защита информации"]],
    [thirteen, ["13", "№13", "безопасность вычислительных сетей"]],
  ]) {
    for (const query of queries) {
      const list = findPlaces(items, { query });
      assert.equal(list[0].id, id, query);
      assert.ok(!list.some((p) => old.includes(p.id)));
    }
  }
  assert.match(
    placeDescription(items.find((p) => p.id === nine)),
    /может отличаться/,
  );
});
test("The 2D and 3D views represent exactly the same three labs", () => {
  assert.ok(classPlan(f).every(Number.isFinite));
  assert.equal(classPlan(raw), null);
  assert.equal(classPlan({ ...f, polygons: [] }), null);
  const model = createCampusInterior(f);
  for (const [i, r] of sClasses.entries()) {
    assert.equal(r.fixtures.length, [31, 22, 32][i]);
    assert.ok(
      model.userData.observedRoomIds.includes(r.id) &&
        !model.userData.roomIds.includes(r.id),
    );
    assert.equal(
      r.fixtures.filter((o) => o.type === "rack").length,
      Number(i === 2),
    );
    assert.equal(
      r.fixtures.filter((o) => o.type === "locker").length,
      i === 1 ? 2 : 0,
    );
  }
  model.traverse((o) => o.geometry?.dispose());
});
test("Class corrections cannot reopen a closed door or erase a different partition", () => {
  for (const d of classDoors) {
    const closed = {
      ...source,
      edges: source.edges.map((e) =>
        e.id === d.edge ? { ...e, eligible: false } : e,
      ),
    };
    assert.equal(withClassAccess(closed), closed);
    assert.ok(
      !withCampusAccess(closed).edges.find((e) => e.id === d.edge).eligible,
    );
    const changed = { ...raw, doors: raw.doors.filter((o) => o.id !== d.id) };
    assert.equal(withClassFloor(changed), changed);
  }
  for (const change of [
    { source: { ...raw.source, svgSha256: "other" } },
    { walls: raw.walls.filter((w) => !near(w.a, [29.696, 65.239])) },
    {
      polygons: raw.polygons.map((p) =>
        p.id === old[0] ? { ...p, points: p.points.slice(1) } : p,
      ),
    },
    {
      doors: [
        ...raw.doors,
        { id: "internal", a: [29.696, 65.239], b: [29.696, 66.239] },
      ],
    },
  ]) {
    const f = { ...raw, ...change };
    assert.equal(withClassFloor(f), f);
  }
  const stale = {
    ...source,
    rooms: {
      ...source.rooms,
      [old[1]]: { ...source.rooms[old[1]], label: "A" },
    },
  };
  assert.equal(withClassAccess(stale), stale);
});
