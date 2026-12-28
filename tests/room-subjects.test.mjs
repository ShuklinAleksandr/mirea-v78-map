import test from "node:test";
import assert from "node:assert/strict";
import { campuses, load } from "../scripts/vr-audit/maps.mjs";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import {
  withRoomSubject,
  suggestionSubject,
} from "../src/data/room-subjects.js";
import { findPlaces } from "../src/data/place-search.js";

const expected = { "v-78": 92, "v-86": 68, "s-20": 24, "mp-1": 36 };
const inventory = (p) => p?.placeEvidence?.inventoryRows;
const tours = {
  "v-78--floor-3--ct2": "mirea-066",
  "v-78--floor-1--6ef": "mirea-213",
  "v-78--floor-1--6eo": "mirea-217",
  "v-78--floor-1--6dt": "mirea-207",
  "v-78--floor-1--6e0": "mirea-202",
  "v-78--floor-3--cux": "mirea-197",
};
const terms = new Set();
const references = new Set();
const all = {};
for (const campus of campuses) {
  const { places, floors } = load(campus);
  all[campus] = places.map((p) => presentPlaceIdentity(p));
  const records = places.map((p) => withRoomSubject(p)).filter(inventory);
  test(campus + " · названия из перечня одинаковы в поиске и на плане", () => {
    const results = records;
    assert.equal(results.length, expected[campus]);
    for (const item of results) {
      const room = places.find((p) => p.id === item.id);
      const floor = floors.find((f) => f.id === item.floorId);
      const polygon = floor.polygons.find((p) => p.id === item.id);
      const display = withRoomSubject(polygon, floor);
      const actual = presentPlaceIdentity(polygon, floor);
      if (tours[item.id]) {
        assert.equal(actual.placeEvidence.scene, tours[item.id]);
        assert.ok(
          item.searchAliases.every((term) =>
            actual.searchAliases.includes(term),
          ),
        );
      } else {
        assert.equal(actual.placeType, item.placeType);
        assert.equal(inventory(actual), inventory(item));
      }
      assert.equal(suggestionSubject(actual), item.placeType);
      assert.equal(
        suggestionSubject(presentPlaceIdentity(actual, floor)),
        item.placeType,
      );
      assert.equal(display.placeType, item.placeType);
      assert.equal(inventory(display), inventory(item));
      assert.equal(item.placeEvidence.type, "university-inventory-and-plan");
      assert.match(inventory(item), /^[sp]\d+(?:\+[sp]\d+)*$/);
      assert.equal(item.placeEvidence.scene, undefined);
      assert.deepEqual(display.searchAliases, item.searchAliases);
      assert.equal(withRoomSubject(item, floor), item);
      assert.equal(results.filter((p) => p.label === item.label).length, 1);
      const { placeType, searchAliases, placeEvidence, ...original } = item;
      assert.deepEqual(original, room);
      assert.equal(polygon.label, item.label);
      assert.equal(polygon.building, item.building);
      for (const q of [placeType, placeType + " " + item.label]) {
        const choices = findPlaces(all[campus], { query: q });
        assert.ok(
          choices.some((p) => p.id === item.id),
          q,
        );
        if (q !== placeType) assert.equal(choices[0].id, item.id, q);
      }
    }
  });
  for (const item of records) {
    terms.add(item.placeType);
    for (const ref of inventory(item).split("+")) references.add(ref);
  }
  test(
    campus + " · сдвиг точки, новая подпись или чужой этаж отменяют привязку",
    () => {
      const item = all[campus].find(inventory);
      const raw = places.find((p) => p.id === item.id);
      const floor = floors.find((f) => f.id === raw.floorId);
      for (const patch of [
        { id: raw.id + "-1" },
        { campusId: "another" },
        { floorId: "other" },
        { building: "Ю" },
        { kind: "stairs" },
        { label: raw.label + "а" },
        { center: null },
        { center: [raw.center[0] + 1, raw.center[1]] },
        { placeEvidence: { type: "user-confirmed" } },
        { placeType: "Сверено" },
      ])
        assert.ok(
          !inventory(presentPlaceIdentity({ ...raw, ...patch }, floor)),
        );
      assert.ok(
        !inventory(presentPlaceIdentity(raw, { ...floor, id: "other" })),
      );
      assert.ok(
        !inventory(
          presentPlaceIdentity(raw, { ...floor, campusId: "another" }),
        ),
      );
      const added = presentPlaceIdentity(
        { ...raw, searchAliases: ["Из карточки"] },
        floor,
      );
      assert.ok(added.searchAliases.includes("Из карточки"));
      assert.ok(added.searchAliases.includes(added.placeType));
    },
  );
}

test("Указатели по описи не присваивают конфликтным панорамам двери", () => {
  assert.equal(terms.size, 110);
  assert.equal(references.size, 199);
  for (const [campus, labels] of Object.entries({
    "v-78": ["Б-413", "Г-208", "В-402", "Г-304", "Г-322-а", "Б-217"],
    "s-20": ["3", "№3", "2", "459", "385", "183"],
    "v-86": ["О-605", "С-418-419", "С-206", "С-214"],
  }))
    for (const label of labels) {
      const hits = all[campus].filter((r) => r.label === label);
      assert.ok(hits.length, label);
      assert.ok(
        hits.every((r) => !inventory(r)),
        label,
      );
    }
  const radio = findPlaces(all["v-78"], {
    query: "радиоволновые технологии",
  }).filter(inventory);
  assert.deepEqual(radio.map((r) => r.label).sort(), [
    "Б-207",
    "Б-208",
    "Б-411",
  ]);
  for (const r of radio)
    assert.ok(!r.searchAliases.some((a) => /tesla|тесла/iu.test(a)));
  assert.equal(
    findPlaces(all["v-86"], { query: "масс спектрометрия" })[0].label,
    "О-220",
  );
  assert.equal(
    findPlaces(all["s-20"], { query: "зондовая микроскопия" })[0].label,
    "118",
  );
  assert.equal(
    findPlaces(all["mp-1"], { query: "термодинамика" })[0].label,
    "А-254",
  );
});

test("Стромынка · точное название 244 идёт перед подписью с номером 242 и обеими записями из перечня", () => {
  const query = "Технологическое обеспечение производства";
  const places = all["s-20"];
  assert.deepEqual(
    findPlaces(places, { query }).map((p) => p.label),
    ["244", "242", "254", "267"],
  );
  for (const number of ["242", "254", "267"]) {
    assert.equal(
      findPlaces(places, { query: query + " " + number })[0].label,
      number,
    );
  }
});

test("По теме находится основной вход, по номеру доступны обе части лаборатории", () => {
  for (const [label, query, opening] of [
    ["Т-501", "Состав и структура материалов", 57],
    ["С-601", "Технология синтеза полимеров", 9],
    ["С-607", "Химия и физика полимеров", 12],
  ]) {
    const hits = findPlaces(all["v-86"], { query: label });
    const [main, inside] = hits;
    assert.equal(hits.length, 2);
    assert.equal(main.label, label);
    assert.match(inside.label, /внутренняя комната/);
    assert.equal(main.placeEvidence.opening, opening);
    assert.ok(main.entranceLandmark);
    assert.equal(main.placeType, query);
    assert.ok(inventory(main));
    assert.ok(!inventory(inside));
    assert.equal(
      findPlaces(all["v-86"], { query: query + " " + label })[0].id,
      main.id,
    );
  }
  const topics = findPlaces(all["v-78"], { query: "Индустрия 4.0" }).filter(
    (r) => r.label.startsWith("Г-201-"),
  );
  assert.deepEqual(topics.map((p) => p.label).sort(), [
    "Г-201-1",
    "Г-201-2",
    "Г-201-3",
  ]);
  assert.equal(new Set(topics.map((p) => p.placeType)).size, 3);
  assert.equal(
    findPlaces(all["v-78"], { query: "Контроль многослойных печатных плат" })[0]
      .label,
    "Б-413-а",
  );
});
