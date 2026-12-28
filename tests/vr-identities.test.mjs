import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  placeCaution,
  placeDescription,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { resolveRoom } from "../src/data/utils.js";
import { getHallAdjacencyView } from "../src/map/hall-adjacency.js";
import { presentStairIdentity } from "../src/map/stairs.js";

const catalogue = read("public/data/search-index.json");
const rooms = catalogue
  .filter((p) => p.campusId === "v-78")
  .map((p) => presentPlaceIdentity(p));

test("В-203, В-316 and the VK classrooms retain their specific floors and IDs in both searches", () => {
  const cases = [
    ["центр диагностики наноматериалов", ["В-203"], 2],
    ["наноматериалы", ["В-203"], 2],
    ["лазерный класс", ["В-316"], 3],
    ["ОЭПС", ["В-316"], 3],
    ["Образовательный центр VK", ["А-422", "А-423"], 4],
    ["VK", ["А-422", "А-423"], 4],
    ["ВК", ["А-422", "А-423"], 4],
    ["Место встречи", ["А-422", "А-423"], 4],
  ];
  const { floors, graph } = load("v-78");
  for (const [query, labels, level] of cases) {
    for (const find of [findNextPlaces, findPlaces]) {
      const hits = find(rooms, { query, campusId: "v-78" }).slice(
        0,
        labels.length,
      );
      assert.deepEqual(
        hits.map((r) => r.label),
        labels,
        query,
      );
      for (const p of hits) {
        const f = floors.find((a) => a.id === p.floorId);
        const source = f.polygons.find((a) => a.id === p.id);
        const room = presentPlaceIdentity(source, f);
        assert.equal(
          p.id,
          graph.nodes.find((a) => a.id === graph.rooms[p.id].nodeId).roomId,
        );
        assert.equal(p.physicalLevel, level);
        assert.equal(room.photoHint, p.photoHint);
        assert.ok(room.photoHint);
        assert.equal(room.placeEvidence.scene, p.placeEvidence.scene);
        assert.equal(
          presentPlaceIdentity({ ...source, label: "В-999" }, f).photoHint,
          undefined,
        );
        assert.equal(
          presentPlaceIdentity({ ...source, center: [0, 0] }, f).photoHint,
          undefined,
        );
        assert.equal(
          presentPlaceIdentity(source, { ...f, id: "outside" }).photoHint,
          undefined,
        );
      }
    }
  }
});

test("Number conflicts appear at both ends of a disputed pair without redirecting search or matching a different floor", () => {
  for (const [campus, expected] of [
    [
      "s-20",
      [
        ["250", "254б"],
        ["254б", "250"],
        ["385", "399б"],
        ["459", "457"],
        ["457", "459"],
        ["399б", "385"],
      ],
    ],
    [
      "mp-1",
      [
        ["А-110", "А-152"],
        ["А-111", "А-151"],
        ["А-151", "А-111"],
        ["А-152", "А-110"],
        ["А-63", "А-60"],
        ...Array.from({ length: 7 }, (_, i) => ["Б-" + (505 + i), "табличка"]),
      ],
    ],
  ]) {
    const { places, floors } = load(campus);
    for (const [label, other] of expected) {
      const p = places.find((x) => x.label === label);
      const f = floors.find((x) => x.id === p.floorId);
      const resolved = resolveRoom(getHallAdjacencyView(f), p) || p;
      const card = presentPlaceIdentity(presentStairIdentity(resolved, f), f);
      assert.equal(card.label, label);
      assert.ok(placeCaution(card, f).includes(other), label);
      assert.equal(placeCaution({ ...card, label: "other" }, f), "");
      assert.equal(placeCaution(card, { ...f, id: "other" }), "");
      assert.equal(placeCaution({ ...card, kind: "stairs" }, f), "");
      assert.ok(!card.searchAliases?.includes(other));
    }
  }
});
test("Altair room hints carry the panorama source and ordinary rooms need no generic notice", () => {
  const { places } = load("v-86");
  const records = places.map((p) => presentPlaceIdentity(p));
  const altair = records.filter((p) =>
    p.placeEvidence?.scene?.startsWith("altair-"),
  );
  assert.ok(altair.length >= 24);
  for (const p of altair) {
    assert.equal(p.placeEvidence.type, "virtual-tour-and-plan");
    assert.match(p.placeEvidence.scene, /^altair-\d{3}$/);
    assert.ok(p.photoHint);
  }
  const entrance = records.find((p) => p.label === "Л-101а");
  assert.match(placeDescription(entrance, { generic: false }), /зал/);
  assert.equal(
    placeDescription({ label: "101", kind: "room" }, { generic: false }),
    "",
  );
});

test("В-203 · a self-contained view for the photographed class never claims the whole floor outline", async () => {
  const { localSurvey } = await import("../src/ui/room-surveys.js");
  const { floors, graph } = load("v-78");
  const floor = floors.find((f) => f.id === "v-78-floor1");
  const id = "v-78--floor-1--6cw";
  const room = presentPlaceIdentity(
    floor.polygons.find((p) => p.id === id),
    floor,
  );
  const before = JSON.stringify(room);
  const plan = localSurvey(room, floor);
  assert.equal(JSON.stringify(room), before);
  assert.match(plan.heading, /В-203/);
  assert.equal(plan.image.match(/Белая дверь/g).length, 2);
  assert.equal(plan.image.match(/M17 -8v16/g).length, 20);
  assert.match(plan.caption, /Видимая часть/);
  assert.ok(!plan.image.includes("data-target"));
  for (const change of [
    { label: "В-204" },
    { floorId: "other" },
    { center: [0, 0] },
    { physicalLevel: 1 },
    { placeEvidence: { scene: "mirea-108" } },
  ])
    assert.equal(localSurvey({ ...room, ...change }, floor), null);
  assert.ok(!graph.nodes.some((n) => n.id.includes("mirea-106")));
});

test("Стромынка · panorama sketches belong only to 111/2 and the possible room 2 near 151", async () => {
  const { localSurvey } = await import("../src/ui/room-surveys.js");
  const { floors, graph } = load("s-20");
  const f = floors.find((v) => v.id === "s-20-floor1");
  const record = (s) =>
    presentPlaceIdentity(
      f.polygons.find((p) => p.id === "s-20--floor-0--" + s),
      f,
    );
  for (const [suffix, scene, feature, limit] of [
    ["13y", "strominka-062", /Стойки/, /контур шире/],
    ["10v", "strominka-090", /Вытяжки/, /Вероятное место съёмки/],
  ]) {
    const room = record(suffix);
    const before = JSON.stringify(room);
    const view = localSurvey(room, f);
    assert.equal(room.placeEvidence.scene, scene);
    assert.match(view.image, feature);
    assert.match(view.image, /role="img" aria-label="[^"]+"/);
    assert.match(view.caption, limit);
    assert.ok(!view.image.includes("data-target"));
    assert.equal(JSON.stringify(room), before);
    for (const patch of [
      { center: [0, 0] },
      { physicalLevel: 2 },
      { label: "other" },
      { placeEvidence: { scene: "strominka-099" } },
    ])
      assert.equal(localSurvey({ ...room, ...patch }, f), null);
    assert.equal(localSurvey(room, { ...f, id: "other" }), null);
    assert.ok(!graph.nodes.some((n) => n.id.includes(scene)));
  }
  const other = record("143");
  assert.equal(other.label, record("10v").label);
  assert.equal(localSurvey(other, f), null);
  assert.equal(
    localSurvey({ ...other, placeEvidence: record("10v").placeEvidence }, f),
    null,
  );
});

test("Пометка о полосе 223 действует только для исходного контура, не для О-223 и С-223", () => {
  const { floors, places } = load("v-86");
  const f = floors.find((x) => x.id === "v-86-floor3");
  const room = places.find((p) => p.id === "v-86--floor-5--58q");
  const card = presentPlaceIdentity(
    resolveRoom(getHallAdjacencyView(f), room) || room,
    f,
  );
  assert.match(placeCaution(card, f), /узкой полосе/);
  assert.equal(placeCaution(card, { ...f, polygons: [] }), "");
  const changed = f.polygons.map((p) =>
    p.id === card.id
      ? {
          ...p,
          points: [
            [0, 0],
            [1, 0],
            [1, 1],
          ],
        }
      : p,
  );
  assert.equal(placeCaution(card, { ...f, polygons: changed }), "");
  for (const other of places.filter((p) => p.label?.endsWith("-223")))
    assert.equal(placeCaution(other, f), "");
});
