import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stairSearchRecords } from "../src/data/stair-search.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import { getFloorMarkers, resolveRoom } from "../src/data/utils.js";
import {
  presentStairIdentity,
  withConfirmedStairSearch,
} from "../src/map/stairs.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  findPlaces,
  PLACE_CATEGORIES,
  normalizePlaceQuery,
  placeSuggestions,
  stairQuery,
} from "../src/data/place-search.js";

const source = JSON.parse(
  readFileSync(new URL("../public/data/search-index.json", import.meta.url)),
);
const records = (Array.isArray(source) ? source : source.rooms).filter(
  (room) => room.campusId === "v-78",
);

test("room numbers accept Latin letters and separators and put the exact room first", () => {
  assert.equal(findPlaces(records, { query: "g 103.1" })[0].label, "Г-103-1");
  assert.equal(findPlaces(records, { query: "Г—209" })[0].label, "Г-209");
  assert.equal(findPlaces(records, { query: "Г‑213" })[0].label, "Г-213");
  assert.deepEqual(findPlaces(records), []);
});

test("useful place categories use verified types instead of guesses from room numbers", () => {
  for (const [category, count] of [
    ["cafeteria", 6],
    ["toilet", 94],
    ["cloakroom", 2],
    ["medical", 1],
    ["entrance", 1],
  ]) {
    const results = findPlaces(records, { category });
    assert.equal(results.length, count);
    assert.ok(results.every((room) => room.kind === category));
  }
  assert.equal(findPlaces(records, { query: "еда" }).length, 6);
  assert.equal(findPlaces(records, { query: "санузел" }).length, 94);
  assert.deepEqual(
    findPlaces(records, { category: "toilet", query: "Г-209" }),
    [],
  );
});

test("typing the displayed category name finds the same places as its button", () => {
  for (const { id, label } of PLACE_CATEGORIES) {
    assert.deepEqual(
      findPlaces(records, { query: label }),
      findPlaces(records, { category: id }),
      label,
    );
  }
});

test("the current floor is prioritized without pretending that the phone location is known", () => {
  const results = findPlaces(records, {
    category: "toilet",
    floorId: "v-78-floor2",
  });
  const count = results.filter((room) => room.floorId === "v-78-floor2").length;
  assert.ok(count > 0 && count < results.length);
  assert.ok(
    results.slice(0, count).every((room) => room.floorId === "v-78-floor2"),
  );
  assert.ok(
    results.slice(count).every((room) => room.floorId !== "v-78-floor2"),
  );
});

test("numbered searches accept a room prefix without conflating numbered signs", () => {
  for (const query of [
    "аудитория Г-209",
    "ауд. № g 209",
    "каб. Г—209",
    "кабинет Г209",
    "аудиторию Г 209",
  ])
    assert.equal(findPlaces(records, { query })[0].label, "Г-209", query);
  assert.notEqual(normalizePlaceQuery("№3"), normalizePlaceQuery("3"));
  assert.equal(normalizePlaceQuery("кабинет врача"), "кабинетврача");
});

test("short suggestions keep the full category and every exact homonym available", () => {
  for (const query of ["туалеты", "туалет", "где санузел", "WC"]) {
    const matches = findNextPlaces(records, {
      query,
      campusId: "v-78",
      floorId: "v-78-floor2",
    });
    assert.equal(placeSuggestions(matches, query, 30).length, 94);
  }
  for (const query of ["", "1", "А"]) {
    const matches = findNextPlaces(records, { query, campusId: "v-78" });
    assert.equal(placeSuggestions(matches, query, 30).length, 30);
  }
  const exact = Array.from({ length: 64 }, () => ({ label: "А–205" }));
  assert.deepEqual(
    placeSuggestions([...exact, { label: "А–205а" }], "a205", 30),
    exact,
  );
});

test("stair discovery keeps source landings, real targets and unlinked schematic symbols separate", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../public/data/manifest.json", import.meta.url)),
  );
  const expected = { "v-78": 39, "v-86": 62, "s-20": 16, "mp-1": 70 };
  assert.equal(stairQuery("лестничная клетка 7"), false);
  for (const campus of manifest.campuses) {
    const campusId = campus.id;
    const floors = campus.floors.map((f) =>
      JSON.parse(
        readFileSync(
          new URL(
            `../public/data/campuses/${campusId}/${f.id}.json`,
            import.meta.url,
          ),
        ),
      ),
    );
    const index = withConfirmedStairSearch(
      source
        .filter((r) => r.campusId === campusId)
        .map((r) => presentStairIdentity(r)),
      floors,
    );
    const original = JSON.stringify(index);
    const results = stairSearchRecords(index, floors, campusId);
    if (campusId === "v-78") {
      for (const query of [
        "стеклянная лестница",
        "лестница ИИТ",
        "ИИТ лестница",
        "малая лестница холла",
      ]) {
        const landings = findPlaces(results, { query });
        assert.deepEqual(landings.map((item) => item.floorId).sort(), [
          "v-78-floor3",
          "v-78-floor4",
        ]);
        for (const m of landings) {
          assert.deepEqual(m.sourceIds, ["v-78:edge:20756"]);
          assert.equal(m.targets.length, 1);
          assert.equal(
            m.targets[0].floorId,
            m.floorId === "v-78-floor3" ? "v-78-floor4" : "v-78-floor3",
          );
        }
      }
    }
    assert.equal(JSON.stringify(index), original);
    assert.equal(
      new Set(results.map((r) => r.id)).size,
      expected[campusId],
      campusId,
    );
    for (const query of [
      "Лестница",
      "лестницы",
      "где лестница",
      "найти лестницу",
    ]) {
      const found = findNextPlaces(results, {
        query,
        manifest,
        campusId,
        floorId: campusId + "-floor1",
      });
      assert.equal(
        placeSuggestions(found, query, 60).length,
        expected[campusId],
        campusId + " " + query,
      );
      assert.ok(
        found.every((r) => r.campusId === campusId && r.kind === "stairs"),
      );
    }
    if (campusId === "mp-1") {
      assert.ok(
        results.every(
          (item) => !item.targets?.length && !item.searchSummary.includes("→"),
        ),
      );
      assert.ok(
        results.some((item) => item.searchSummary.startsWith("Цоколь")),
      );
    }
    if (campusId === "v-86" || campusId === "s-20") {
      const markers = new Map(
        floors.flatMap(getFloorMarkers).map((m) => [m.id, m]),
      );
      for (const r of results) {
        const marker = markers.get(r.id);
        assert.deepEqual(r.targets, marker.targets);
        assert.deepEqual(r.center, marker.center);
        assert.match(r.searchSummary, /(?:этаж|Уровень 0) →/);
      }
    }
  }
});

test("vertically aligned landings open on the saved floor even after changing plans", () => {
  const floors = [1, 2].map((n) =>
    JSON.parse(
      readFileSync(
        new URL(
          `../public/data/campuses/v-86/v-86-floor${n}.json`,
          import.meta.url,
        ),
      ),
    ),
  );
  const old = "v-86:edge:5794@stairs:8.5285,2.5015";
  for (const [i, floor] of floors.entries()) {
    const landing = resolveRoom(floor, old);
    assert.ok(landing && landing.id !== old);
    for (const resolve of [resolveSavedMapPlace, resolveSavedRoutePlace]) {
      assert.equal(resolve(old, [], floors, floor).id, landing.id);
      const saved = resolve(landing.id, [], floors, floors[1 - i]);
      assert.equal(saved.floorId, floor.id);
      assert.equal(saved.targets[0].floorId, floors[1 - i].id);
      assert.deepEqual(saved.sourceIds, ["v-86:edge:5794"]);
    }
  }
});

test("Exact recorded place numbers sort ahead of a similarly named room on the current floor", () => {
  const office = {
    id: "office",
    label: "Медпункт Л-036",
    searchAliases: ["Л-036"],
    floorId: "other",
    campusId: "v-86",
    kind: "medical",
  };
  const annex = {
    id: "annex",
    label: "Л-036.1",
    floorId: "here",
    campusId: "v-86",
    kind: "room",
  };
  for (const finder of [findPlaces, findNextPlaces])
    for (const query of ["Л-036", "каб. Л 036", "л036"]) {
      const results = finder([annex, office], {
        query,
        campusId: "v-86",
        floorId: "here",
      });
      assert.deepEqual(
        results.map((r) => r.id),
        ["office", "annex"],
      );
    }
});
