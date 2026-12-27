import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  museumFixtures,
  museumHalls,
  withMuseumAisles,
  withMuseumFloor,
} from "../src/data/itht-museum.js";
import { museumPlan, museumInterior } from "../src/map/itht-museum.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";

const { source, graph, rawFloors, floors } = load("v-86");
const raw = rawFloors[1],
  f = floors[1],
  gallery = "v-86--floor-3--2ni";
const options = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building: "К",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
test("K gallery museum requires both matching outlines, the original registrations and the courtyard stroke", () => {
  assert.ok(f.ithtMuseum && graph.ithtMuseum);
  assert.equal(withMuseumFloor(f), f);
  assert.equal(withMuseumFloor(raw), withMuseumFloor(raw));
  assert.equal(withMuseumAisles(graph), graph);
  for (const room of museumHalls) {
    const altered = structuredClone(raw);
    altered.polygons.find((a) => a.id === room.id).points[1][0] += 0.001;
    assert.equal(withMuseumFloor(altered), altered);
    const other = structuredClone(source);
    other.edges.find((e) => e.id === "v-86:edge:" + room.edge).eligible = false;
    assert.equal(withMuseumAisles(other), other);
  }
  const ext = raw.id + "-door-44";
  const diff = structuredClone(raw);
  diff.doors.find((d) => d.id === ext).a[0] -= 0.2;
  assert.equal(withMuseumFloor(diff), diff);
  assert.ok(raw.doors.some((d) => d.id === ext));
  assert.ok(!f.doors.some((d) => d.id === ext));
  assert.equal(
    f.walls.filter((w) => w.glazed && w.sourceDoor === ext).length,
    1,
  );
  for (const d of [28, 40])
    assert.ok(f.doors.some((a) => a.id === raw.id + "-door-" + d));
  assert.ok(raw.polygons.every((p) => !p.ithtMuseum));
});
test("A route between exhibit rooms goes round the bust, past the seasonal trees and uses both real thresholds", () => {
  for (const r of museumHalls) {
    const t = museumHalls.find((a) => a !== r);
    const route = findNavigationRoute(graph, r.id, t.id, options);
    assert.ok(route.ok && !route.partial);
    assert.equal(route.segments.length, 1);
    const points = route.segments[0].points;
    assert.ok(Math.max(...points.map((p) => p[1])) > 54.8);
    assert.match(
      route.steps.at(-1).text,
      t.history ? /исторический зал/ : /сменных экспозиций/,
    );
    assert.deepEqual(
      route.edges.filter((e) => e.kind === "door").map((e) => e.id),
      [r, t].map((a) => "v-86:edge:" + a.edge),
    );
    for (const room of museumHalls)
      assert.ok(
        !findNavigationRoute(graph, r.id, t.id, {
          ...options,
          blockedEdgeIds: ["v-86:edge:" + room.edge],
        }).ok,
      );
    const winter = createCampusInterior(f)
      .getObjectByName("Новогоднее оформление холла")
      .getObjectByName("cone-stone");
    const m = new THREE.Matrix4();
    for (let j = 0; j < winter.count; j++) {
      winter.getMatrixAt(j, m);
      const v = m.elements;
      for (let i = 1; i < points.length; i++) {
        const line = new THREE.Line3(
          ...[points[i - 1], points[i]].map(
            ([x, z]) => new THREE.Vector3(x, 0, z),
          ),
        );
        const center = new THREE.Vector3(v[12], 0, v[14]);
        assert.ok(
          line
            .closestPointToPoint(center, true, new THREE.Vector3())
            .distanceTo(center) >
            Math.hypot(v[0], v[2]) + 0.055,
        );
      }
    }
  }
});
test("Museum additions stay within the relevant room and leave all active paths clear", () => {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const links = graph.edges.filter((e) => e.id.startsWith("v-86:museum:"));
  assert.ok(links.length > 14);
  for (const r of museumHalls) {
    const poly = f.polygons.find((a) => a.id === r.id);
    const zones = museumFixtures.filter((a) => a.areaId === r.id);
    for (const o of zones) assert.ok(o.points.every((p) => inside(p, poly)));
    for (const e of graph.edges) {
      const a = byId.get(e.from),
        b = byId.get(e.to);
      if (a.areaId !== r.id || !e.eligible || e.kind !== "corridor") continue;
      assert.equal(b.areaId, a.areaId);
      assert.ok(!zones.some((o) => crosses(a.position, b.position, o.points)));
    }
    for (const n of graph.nodes.filter(
      (n) => n.areaId === r.id && n.id.includes(":aisle:"),
    )) {
      assert.ok(inside(n.position, poly));
      assert.ok(links.some((e) => [e.from, e.to].includes(n.id)));
    }
  }
});

test("Manual origins and GPS matches reject showcases and the seating footprint, retaining both side aisles", () => {
  const safe = createRouteTrackingSurfaceGuard(raw);
  for (const r of museumHalls) {
    const zones = museumFixtures.filter((a) => a.areaId === r.id);
    for (const a of zones) {
      const point = [r.x + (a.x + a.u) / 2, r.z + (a.z + a.v) / 2];
      assert.equal(safe(point, point, r.id), false);
      const route = findNavigationRoute(graph, pin(point), gallery, options);
      assert.equal(route.code, "location-connector-unavailable", a.type);
    }
    for (const point of (r.history
      ? [
          [-1.42, 0.84],
          [1.68, 0.64],
        ]
      : [
          [-1.699, 1.118],
          [1.644, 1.19],
        ]
    ).map(([x, z]) => [x + r.x, z + r.z])) {
      assert.ok(safe(point, point, r.id));
      const route = findNavigationRoute(graph, pin(point), gallery, options);
      assert.ok(route.ok && !route.partial);
      assert.ok(route.edges.some((e) => e.id === "v-86:edge:" + r.edge));
      const points = route.segments[0].points;
      assert.ok(points.length >= 4);
      for (let i = 1; i < points.length; i++)
        assert.ok(
          zones.every((a) => !crosses(points[i - 1], points[i], a.points)),
        );
    }
  }
});

test("The two observed museum interiors replace schematic classes and share their low footprints with the 2D plan", () => {
  const model = createCampusInterior(f);
  for (const r of museumHalls) {
    assert.ok(model.userData.observedRoomIds.includes(r.id));
    assert.ok(!model.userData.roomIds.includes(r.id));
  }
  const kit = withContactShadows(landmarkKit("museum"));
  const { ids, glass } = museumInterior(kit, f, () => {});
  assert.deepEqual(
    ids,
    museumHalls.map((r) => r.id),
  );
  assert.ok(
    glass.material.transparent &&
      glass.geometry.attributes.position.count >= 192,
  );
  assert.ok(museumPlan(f).every(Number.isFinite));
  assert.equal(museumPlan(floors[0]), null);
  const v = new THREE.Vector3(),
    m = new THREE.Matrix4();
  let checked = 0;
  kit.finish().traverse((o) => {
    if (!o.isInstancedMesh || o.name === "Тени у пола") return;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const c = m.elements;
      // Upper lintels, signage and jambs coincide with the drawn wall.
      if (c[13] > 1.82 || c[14] > 53.34) continue;
      checked++;
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z]) {
            v.set(x, y, z).applyMatrix4(m);
            assert.ok(
              museumFixtures.some((a) => inside([v.x, v.z], a)),
              o.name + " " + i,
            );
          }
    }
  });
  assert.ok(checked > 950);
});
