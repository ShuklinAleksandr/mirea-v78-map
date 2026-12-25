import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  presentPlaceIdentity,
  placeDescription,
  placeLocation,
} from "../src/data/place-location.js";
import { findPlaces, categoryForPlaceQuery } from "../src/data/place-search.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { pairedToiletBuilding, toiletPlan } from "../src/data/toilet-plans.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const all = read("search-index");
const raw = all.filter((t) => t.kind === "toilet");
const expected = [
  ["9zh", 2, "МЖ", "3161", "А-218"],
  ["crf", 3, "Ж", "3224", "А-311"],
  ["dft", 4, "Ж", "3222", "А-411"],
  ["dfx", 4, "М", "3222", "А-9-а"],
];

test("Only four unnamed V78 areas have unambiguous signs on both evacuation and catalogue plans", () => {
  const photos = read("photo-index").images;
  assert.equal(raw.filter((r) => toiletPlan(r)).length, 4);
  for (const [suffix, level, type, photo, anchor] of expected) {
    const id = "v-78--floor-" + level + "--" + suffix;
    const source = raw.find((r) => r.id === id);
    const floor = read("campuses/v-78/" + source.floorId);
    assert.ok(photos.some((p) => p.id.endsWith(photo)));
    for (const record of [source, floor.polygons.find((r) => r.id === id)]) {
      const display = presentPlaceIdentity(record, floor);
      assert.equal(record.label, "Туалет");
      assert.equal(display.label, "Туалет " + type);
      assert.equal(display.id, id);
      assert.equal(display.center, record.center);
      assert.equal(display.placeEvidence.photo, "IMG_" + photo);
      assert.equal(placeLocation(display, floor).physicalLevel, level);
      assert.ok(placeLocation(display, floor).landmark.includes(anchor));
      assert.ok(placeDescription(display).includes(anchor));
      assert.deepEqual(presentPlaceIdentity(display, floor), display);
      for (const override of [
        { kind: "room" },
        { label: "Туалет для сотрудников" },
        { floorId: "other" },
        { campusId: "v-86" },
        { building: "Г" },
      ])
        assert.equal(toiletPlan({ ...record, ...override }, floor), null);
    }
    assert.equal(toiletPlan(source, { id: "v-78-floor0" }), null);
  }
});
test("Separate WC doors keep their own labels and use the physical wing level in search and cards", () => {
  for (const [level, wing, physical, male, female] of [
    [0, "Г", 1, "20w", "214"],
    [1, "А", 1, "67g", "6a9"],
    [2, "Г", 3, "a4l", "a4h"],
  ]) {
    const floor = read("campuses/v-78/v-78-floor" + level);
    for (const [door, gender] of [
      [male, "М"],
      [female, "Ж"],
    ]) {
      const id = "v-78--floor-" + level + "--" + door;
      const record = raw.find((p) => p.id === id);
      assert.equal(presentPlaceIdentity(record).building, wing);
      for (const source of [record, floor.polygons.find((p) => p.id === id)]) {
        const shown = presentPlaceIdentity(source, floor);
        assert.equal(shown.id, id);
        assert.equal(shown.label, "Туалет " + gender);
        assert.equal(shown.building, wing);
        assert.equal(
          placeLocation(source, floor).summary,
          "Корпус " + wing + " · " + physical + " этаж",
        );
        assert.equal(placeLocation(shown, floor).physicalLevel, physical);
        assert.equal(
          pairedToiletBuilding({ ...source, label: "Туалет" }, floor),
          null,
        );
        assert.equal(
          pairedToiletBuilding(source, { ...floor, id: "v-78-floor4" }),
          null,
        );
        assert.equal(
          pairedToiletBuilding({ ...source, building: "Б" }, floor),
          null,
        );
        assert.equal(
          pairedToiletBuilding({ ...source, campusId: "s-20" }, floor),
          null,
        );
        assert.equal(source.building, null);
      }
    }
  }
});

test("Search and route endpoints accept spoken toilet names, preserving shared entrances and omitting unknowns", () => {
  const records = raw.map((r) => presentPlaceIdentity(r));
  for (const find of [findPlaces, findNextPlaces]) {
    assert.equal(find(records, { query: "туалеты" }).length, 139);
    for (const [queries, tags, count] of [
      [
        [
          "мужской туалет",
          "Туалеты М",
          "мужской",
          "мужской санузел рядом",
          "wc m",
        ],
        ["М", "МЖ"],
        27,
      ],
      [
        [
          "туалет женский",
          "женская уборная",
          "Женский",
          "Туалет Ж",
          "где женские туалеты",
        ],
        ["Ж", "МЖ"],
        24,
      ],
      [["туалет м/ж", "WC МЖ"], ["МЖ"], 5],
    ]) {
      for (const query of queries) {
        const result = find(records, { query });
        assert.equal(result.length, count, query);
        assert.ok(
          result.every((v) => tags.includes(v.label.split(" ").at(-1))),
        );
        assert.ok(result.some((r) => r.id.endsWith("--9zh")));
      }
    }
  }
  for (const prefix of [
    "ж",
    "м",
    "ж-112",
    "М-101",
    "мужская раздевалка",
    "женская сборная",
  ])
    assert.equal(categoryForPlaceQuery(prefix), null);
  assert.equal(findPlaces(records, { query: "К-119" })[0].kind, "toilet");
});
