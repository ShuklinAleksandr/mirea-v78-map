import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import { findRoute } from "../src/data/routing.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";

const { graph, floors, places } = load("v-78");
const items = places.map((p) => presentPlaceIdentity(p, floors[p.level]));
const id = (k) => "v-78--floor-2--" + k,
  first = (query) => findPlaces(items, { query })[0];
test("Plaques and tactile signs stay search terms for the original destinations", () => {
  for (const [k, seconds, terms, hint] of [
    [
      "9zg",
      58,
      [
        "А-211",
        "Аудитория для самостоятельной работы",
        "Самостоятельная работа",
        "самостоятельной работы",
        "Самоподготовка",
      ],
      /две жёлтые/,
    ],
    [
      "9z8",
      67.6,
      [
        "А-214.1",
        "А-214.2",
        "Переговорная №2",
        "Переговорная 2",
        "Вторая переговорная",
      ],
      /с двумя входами/,
    ],
  ]) {
    const raw = places.find((p) => p.id === id(k));
    for (const query of terms) {
      const p = first(query);
      assert.equal(p?.id, raw.id, query);
      assert.equal(p.label, raw.label);
      assert.equal(p.placeEvidence.seconds, seconds);
      assert.match(placeDescription(p), hint);
      assert.equal(p.building, "А");
      assert.equal(p.physicalLevel, 2);
    }
    const polygon = floors[2].polygons.find((p) => p.id === id(k));
    assert.equal(
      presentPlaceIdentity(polygon, floors[2]).placeEvidence.seconds,
      seconds,
    );
    assert.equal(
      presentPlaceIdentity({ ...raw, label: "changed" }).placeEvidence,
      undefined,
    );
  }
  assert.equal(first("А-214").id, id("a04"));
});
test("A2 tactile diagram has two doors to one place and a separate neighbouring office", () => {
  for (const [a, b, doors] of [
    ["9yb", "9zg", [15304, 15306, 15319, 15342]],
    ["9yb", "9z8", [15304, 15306, 15323]],
    ["a04", "9z8", [15328, 15324]],
  ]) {
    for (const back of [false, true]) {
      const [u, v] = back ? [b, a] : [a, b];
      const route = findRoute(graph, id(u), id(v));
      assert.ok(route.ok);
      assert.deepEqual(
        route.edges
          .filter((e) => e.kind === "door")
          .map((e) => Number(e.id.split(":").at(-1))),
        back ? doors.toReversed() : doors,
      );
    }
  }
});
