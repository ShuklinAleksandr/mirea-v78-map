import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { findPlaces } from "../src/data/place-search.js";
import { techCentre, vrObservation } from "../src/data/vr-places.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";

const { graph, floors, places, source } = load("v-78");
const index = places.map((p) => presentPlaceIdentity(p, floors[p.level]));
const entry = "v-78--floor-2--9yb";
const main = index.find((p) => p.id === techCentre);
const adjacent = ["6ix", "6j8", "6j5"].map((s) => "v-78--floor-1--" + s);
test("А-128 · the name of the complex reaches its plan record. The suffixes keep their own shapes and doors", () => {
  for (const term of [
    "Лекторий техноковоркинга",
    "Компьютерные классы техноковоркинга",
    "Проектный класс техноковоркинга",
    "Печатная мастерская техноковоркинга",
    "3D-печать А-128",
    "Антресоль А-128",
    "Классы Apple А-128",
    "Центр молодёжного техноковоркинга",
    "А128",
  ]) {
    const first = findPlaces(index, { query: term })[0];
    assert.equal(first.id, techCentre);
    assert.match(placeDescription(first), /антресоли низкий потолок/);
    assert.equal(first.physicalLevel, 1);
  }
  for (const id of adjacent) {
    const p = index.find((r) => r.id === id);
    assert.equal(findPlaces(index, { query: p.label })[0].id, id);
    assert.equal(vrObservation(p), null);
  }
  const poly = floors[1].polygons.find((p) => p.id === techCentre);
  assert.equal(
    presentPlaceIdentity(poly, floors[1]).placeEvidence.scene,
    "mirea-294",
  );
  for (const patch of [
    { center: [61, 1] },
    { floorId: "v-78-floor2" },
    { label: "А-128.8" },
    { campusId: "v-86" },
  ])
    assert.equal(vrObservation({ ...main, ...patch }), null);
});
test("А-128 · the route stops at the recorded entrance in either direction. No mezzanine link and no shortcut through another room", () => {
  for (const g of [source, graph]) {
    const route = (a, b, blocked = []) =>
      findRoute(g, a, b, { walkingFloors: floors, blockedEdgeIds: blocked });
    const f = route(entry, techCentre),
      b = route(techCentre, entry);
    assert.ok(f.ok && b.ok);
    assert.deepEqual(f.end, b.start);
    assert.match(f.steps.at(-1).text, /дверь по плану.*низкий потолок/);
    assert.equal(f.end.endpointKind, "place");
    const portal = f.nodes.at(-1);
    assert.equal(portal.kind, "door");
    assert.equal(portal.roomId, techCentre);
    assert.deepEqual(portal.position, f.end.point);
    assert.deepEqual(portal.position, b.nodes[0].position);
    assert.deepEqual(portal.sourceNodeIds.slice().sort(), [
      "v-78:floor-1:6km:door:653",
      "v-78:floor-1:6kp:door:653",
    ]);
    for (const r of [f, b]) {
      assert.ok(r.edges.some((e) => e.id === "v-78:edge:9160"));
      assert.equal(r.transitions.length, 1);
      assert.ok(!r.nodes.some((n) => adjacent.includes(n.areaId)));
    }
    assert.equal(route(entry, techCentre, ["v-78:edge:9160"]).code, "no-path");
    for (const id of adjacent) {
      const other = route(entry, id);
      assert.ok(other.ok);
      assert.doesNotMatch(other.steps.at(-1).text, /низкий потолок/);
    }
  }
});
