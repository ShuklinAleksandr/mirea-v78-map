import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import {
  withSituationAccess,
  withSituationFloor,
  situationRoom as r,
} from "../src/data/situation-centre.js";
import { situationDetail, situationPlan } from "../src/map/situation-centre.js";
import { createCampusInterior } from "../src/map/campus-interior.js";

const { graph, source, floors, rawFloors, places } = load("v-78");
const floor = floors[1],
  raw = rawFloors[1],
  id = r.id;
const room = floor.polygons.find((a) => a.id === id);
const cyber = "v-78--floor-1--6h2",
  main = "v-78--floor-2--9yb";
const door = "v-78-floor1-door-392",
  edge = "v-78:edge:9138";
const nodes = new Map(
  graph.nodes.filter((n) => n.areaId === id).map((n) => [n.id, n]),
);
const route = (from, to) =>
  findIRouteOptions(graph, from, to, {
    floors: rawFloors,
    walkingFloors: floors,
  });
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-78",
      floorId: floor.id,
      building: "И",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const guard = createRouteTrackingSurfaceGuard(raw);

test("ВСЦМ · search by the name on the wall preserves the original label and the gap outside the room", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "ВСЦМ",
    "Ситуационный центр",
    "Ситуационный центр Минобрнауки России",
  ]) {
    const hit = findPlaces(items, { query }).find((p) => p.id === id);
    assert.equal(hit?.label, "ВСЦМ");
    assert.match(
      placeDescription(hit),
      /Проход из общего холла не подтверждён/,
    );
  }
  assert.equal(graph.rooms[id].building, "И");
  assert.equal(source.rooms[id].building, null);
  assert.deepEqual(
    floor.doors.find((d) => d.id === door),
    raw.doors.find((d) => d.id === door),
  );
  assert.deepEqual(
    graph.edges.find((e) => e.id === edge),
    source.edges.find((e) => e.id === edge),
  );
  for (const [a, b] of [
    [main, id],
    [id, main],
  ]) {
    const { routeOptions } = route(a, b);
    assert.deepEqual(
      routeOptions.map((o) => o.id),
      ["library", "street"],
    );
    for (const { route: p } of routeOptions) {
      assert.ok(
        p.partial &&
          p.nodes.every((n) => n.areaId !== cyber && !nodes.has(n.id)),
      );
      const leg = a === main ? p.lastLeg : p.firstLeg;
      assert.match(leg.message, /перед Киберзоной/);
      assert.match(leg.directions, /не подтверждён/);
      assert.equal(leg.proximityMeters, 13.4);
    }
  }
});

test("ВСЦМ · paths from manual pins stay inside the hall, clear of the chairs, the desk and the columns", () => {
  assert.equal(nodes.size, 49);
  assert.equal(r.fixtures.length, 21);
  assert.equal(
    graph.edges.filter((e) => e.blockedBy === "situationCentre").length,
    13,
  );
  const paths = graph.edges.filter(
    (e) => e.eligible && nodes.has(e.from) && nodes.has(e.to),
  );
  assert.equal(paths.length, 107);
  function verify(a, b) {
    assert.ok(guard(a, b, id));
    assert.ok(!r.fixtures.some((o) => crosses(a, b, o.points)));
    for (let t = 0; t <= 20; t++)
      assert.ok(
        inside(
          a.map((x, i) => x + ((b[i] - x) * t) / 20),
          room,
        ),
      );
  }
  for (const e of paths) {
    const [a, b] = [e.from, e.to].map((k) => nodes.get(k).position);
    assert.equal(e.kind, "corridor");
    assert.ok(
      Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) <
        0.00001,
    );
    verify(a, b);
  }
  for (const o of r.fixtures) {
    assert.ok(o.points.every((p) => inside(p, room)));
    const q = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
    assert.ok(!guard(q, q, id));
    assert.equal(
      route(pin(q), id).code,
      "location-connector-unavailable",
      o.type,
    );
  }
  for (const n of nodes.values()) {
    assert.ok(inside(n.position, room));
    for (const p of [route(pin(n.position), id), route(id, pin(n.position))]) {
      assert.ok(p.ok && !p.partial && !p.transitions.length, n.id);
      for (const s of p.segments)
        for (let i = 1; i < s.points.length; i++)
          verify(s.points[i - 1], s.points[i]);
    }
  }
});

test("ВСЦМ · the wide and detailed plans and the 3D meshes occupy the same space", () => {
  const view = {
    ...floor,
    polygons: [room],
    walls: [],
    doors: [],
    markers: [],
  };
  assert.equal(situationPlan(view).length, 84 * 6);
  assert.equal(situationDetail(view).length, 504 * 6);
  const group = createCampusInterior(view);
  assert.ok(group.userData.observedRoomIds.includes(id));
  assert.ok(!group.userData.roomIds.includes(id));
  const local = new THREE.Matrix4()
    .makeRotationY(-r.angle)
    .multiply(
      new THREE.Matrix4().makeTranslation(-r.origin[0], 0, -r.origin[1]),
    );
  let solids = 0;
  for (const mesh of group.children) {
    if (!mesh.isInstancedMesh || mesh.name === "Тени у пола") continue;
    mesh.geometry.computeBoundingBox();
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const { min, max } = mesh.geometry.boundingBox
        .clone()
        .applyMatrix4(matrix.premultiply(local));
      if (min.y > 3) continue;
      solids++;
      assert.ok(
        r.fixtures.some(
          (q) =>
            Math.max(q.x - min.x, max.x - q.u, q.z - min.z, max.z - q.v) <
            0.0001,
        ),
        mesh.name + " " + i,
      );
    }
  }
  assert.equal(solids, 686);
});

test("ВСЦМ · changed neighbours, room, door or approach fail closed", () => {
  assert.equal(withSituationFloor(floor), floor);
  assert.equal(withSituationAccess(graph), graph);
  for (const altered of [
    id,
    cyber,
    raw.id + "-area-415",
    raw.id + "-area-457",
    door,
  ]) {
    const changed = structuredClone(raw);
    if (altered === door) changed.doors.find((d) => d.id === door).a[0] += 0.2;
    else changed.polygons.find((p) => p.id === altered).points[1][0] += 0.2;
    assert.equal(withSituationFloor(changed), changed);
    assert.equal(situationPlan(changed), null);
  }
  for (const mutate of [
    (g) => (g.rooms[cyber].label = "?"),
    (g) => (g.rooms[id].nodeId = g.rooms[cyber].nodeId),
    (g) => (g.edges.find((e) => e.id === edge).eligible = false),
    (g) =>
      (g.nodes.find((n) => n.id === r.walk.prefix + "n3").position[0] += 0.2),
    (g) =>
      (g.nodes.find((n) => n.id === "v-78:floor-1:6i8:door:64r").position[0] +=
        0.2),
  ]) {
    const original = structuredClone(source);
    mutate(original);
    assert.ok(!withCampusAccess(original).situationCentre);
  }
});
