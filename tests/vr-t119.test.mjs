import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  t119,
  bioRoom,
  bioApproach,
  bioEndpoint,
  withBioFloor,
  withBioAccess,
} from "../src/data/t119.js";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { aisleBarriers } from "../src/data/room-registration.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { bioInterior, bioPlan } from "../src/map/t119.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";

const { source, places, graph, rawFloors, floors } = load("v-86");
const entry = "v-86--floor-3--2ni";
const f = floors.find((q) => q.level === 1),
  raw = rawFloors.find((q) => q.level === 1);
const lab = f.polygons.find((a) => a.id === t119),
  stop = bioApproach(source).corridor;
const options = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      point,
      timestamp: 1000,
      floorId: f.id,
      campusId: "v-86",
      physicalLevel: 1,
      building: "Т",
      floorEvidence: "manual",
    },
    { now: 1000 },
  ).endpoint;
test("Т-119 · the public approach stops in the corridor on both legs, without jumping into the glazed enclosure", () => {
  for (const g of [source, graph]) {
    assert.equal(findRoute(g, entry, t119).code, "no-path");
    for (const other of [entry, "v-86--floor-0--hz"]) {
      const a = findNavigationRoute(g, other, t119),
        b = findNavigationRoute(g, t119, other);
      assert.ok(a.ok && a.partial && b.ok && b.partial);
      assert.equal(a.requestedDestination.roomId, t119);
      assert.equal(b.requestedOrigin.roomId, t119);
      assert.equal(a.lastLeg.geometryAvailable, false);
      assert.equal(b.firstLeg.geometryAvailable, false);
      assert.equal(a.nodes.at(-1).id, stop.nodeId);
      assert.equal(b.nodes[0].id, stop.nodeId);
      assert.deepEqual(a.end.point, [66.6235, 9.2725]);
      assert.deepEqual(b.start.point, a.end.point);
      assert.equal(a.steps.at(-1).kind, "manual-entry");
      assert.match(a.steps.at(-1).text, /ниши.*три окна.*микроскопы/);
      assert.match(b.steps[0].text, /Начните в коридоре/);
      if (other === entry)
        assert.ok(
          a.steps.some(
            (s) => s.towerCrossing && s.text.includes("Оставайтесь на 1 этаже"),
          ),
        );
      for (const r of [a, b])
        assert.ok(r.nodes.every((n) => n.areaId !== t119));
    }
  }
  const hits = findPlaces(
    places.map((p) => presentPlaceIdentity(p)),
    { query: "лаборатория общей биотехнологии" },
  );
  assert.equal(hits[0].id, t119);
  assert.equal(hits[0].placeEvidence.scene, "itht-035");
  assert.match(placeDescription(hits[0]), /Вход на плане не показан/);
});
test("Т-119 · a stale point, missing link or edited corridor cannot create a shortcut", () => {
  assert.deepEqual(
    bioEndpoint(graph, { ...stop, nodeId: graph.rooms[t119].nodeId }),
    [],
  );
  const clone = structuredClone(source);
  clone.nodes.find((n) => n.id === stop.nodeId).position[1] += 0.31;
  assert.equal(bioApproach(clone), null);
  assert.equal(findNavigationRoute(clone, entry, t119).code, "no-path");
  const closed = { blockedEdgeIds: ["v-86:edge:2616"] };
  for (const [a, b] of [
    [t119, entry],
    [entry, t119],
  ])
    assert.equal(findNavigationRoute(graph, a, b, closed).code, "no-path");
  const version = structuredClone(source);
  version.source.geometrySha256[f.id] = "changed";
  assert.equal(withBioAccess(version), version);
  assert.equal(bioApproach(version), null);
  const edit = structuredClone(raw);
  edit.polygons.find((q) => q.id === t119).points[0][0] += 0.01;
  assert.equal(withBioFloor(edit), edit);
  assert.equal(withBioFloor(f), f);
  assert.equal(withBioAccess(graph), graph);
});
test("Т-119 · there is an internal passage through the partition and no public exit in the source wall", () => {
  const safe = createRouteTrackingSurfaceGuard(raw);
  const { point, fixtures, walk } = bioRoom;
  assert.equal(fixtures.length, 49);
  assert.equal(f.walls.filter((w) => w.bioSill).length, 2);
  assert.deepEqual(withBioFloor(raw).doors, raw.doors);
  assert.ok(safe(point([6.83, 1.219]), point([6.83, 1.733]), t119));
  assert.ok(!safe(point([5.98, 1.219]), point([5.98, 1.733]), t119));
  assert.ok(!safe(point([6.83, -0.4]), point([6.83, 0.41]), t119));
  for (const a of fixtures) {
    assert.ok(a.points.every((p) => inside(p, lab)));
    const p = point([0.5 * (a.x + a.u), 0.5 * (a.z + a.v)]);
    assert.ok(!safe(p, p, t119));
    assert.equal(
      findNavigationRoute(source, pin(p), t119, options).code,
      "location-connector-unavailable",
      a.type,
    );
  }
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === t119).map((n) => [n.id, n]),
  );
  assert.equal(nodes.size, 29);
  const barriers = aisleBarriers([bioRoom]);
  for (const e of graph.edges.filter(
    (e) => e.eligible && (nodes.has(e.from) || nodes.has(e.to)),
  )) {
    assert.equal(e.kind, "corridor");
    assert.ok(e.bidirectional && nodes.has(e.from) && nodes.has(e.to));
    for (const o of barriers)
      assert.ok(
        !crosses(
          nodes.get(e.from).position,
          nodes.get(e.to).position,
          o.points,
        ),
      );
  }
  for (const p of walk.aisles) {
    const r = findNavigationRoute(source, pin(p), t119, options);
    assert.ok(r.ok && !r.partial, String(p));
    assert.ok(r.nodes.every((n) => n.areaId === t119));
    assert.equal(
      findNavigationRoute(source, pin(p), entry, options).code,
      "no-path",
    );
  }
});

test("Т-119 · plan and model agree on the worktops, window piers and 49 fixture envelopes", () => {
  assert.equal(bioPlan(raw), null);
  assert.ok(bioPlan(f).every(Number.isFinite));
  assert.ok(bioPlan(f).length > 600);
  const kit = withContactShadows(landmarkKit("Т"));
  assert.deepEqual(bioInterior(kit, f), [t119]);
  const view = kit.finish(),
    v = new THREE.Vector3(),
    m = new THREE.Matrix4();
  let count = 0;
  view.traverse((mesh) => {
    if (!mesh.isInstancedMesh || mesh.name === "Тени у пола") return;
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      count++;
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z]) {
            v.set(x, y, z).applyMatrix4(m);
            assert.ok(inside([v.x, v.z], lab));
            if (v.y < 0.785)
              assert.ok(bioRoom.fixtures.some((p) => inside([v.x, v.z], p)));
          }
    }
  });
  assert.ok(count >= 680 && count < 800);
});
