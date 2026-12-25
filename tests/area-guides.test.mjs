import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { areaGuide } from "../src/data/area-guides.js";

const places = JSON.parse(
  readFileSync(
    new URL("../public/data/search-index.json", import.meta.url),
    "utf8",
  ),
);
test("Student offices frame all documented rooms without making a new map pin", () => {
  for (const [query, label] of [
    ["Студсоюз", "401"],
    ["студенческий союз МИРЭА", "401"],
    ["Профсоюз", "411"],
    ["ПРОФКОМ МИРЭА", "411"],
  ]) {
    const guide = areaGuide("s-20", { query });
    assert.match(guide.note, /2023/);
    const [
      {
        level,
        bounds: [x, z, X, Z],
      },
    ] = guide.areas;
    const rooms = places.filter(
      (p) => p.campusId === "s-20" && p.label === label,
    );
    assert.equal(rooms.length, label === "401" ? 7 : 1);
    for (const room of rooms) {
      const [u, v] = room.center;
      assert.equal(level, room.level);
      assert.ok(u >= x && u <= X && v >= z && v <= Z);
    }
    const chemistry = areaGuide("v-86", { query });
    if (label === "401") {
      const [
        {
          bounds: [x, z, X, Z],
          level,
        },
      ] = chemistry.areas;
      assert.match(chemistry.note, /К-115/);
      const candidates = places.filter(
        (place) => place.campusId === "v-86" && place.label === "К-115",
      );
      assert.equal(candidates.length, 4);
      for (const room of candidates) {
        const [u, v] = room.center;
        assert.equal(level, room.level);
        assert.ok(u >= x && u <= X && v >= z && v <= Z);
      }
    } else assert.equal(chemistry, null);
    assert.equal(areaGuide("s-20", { query, category: "cafeteria" }), null);
  }
});
test("В-78 street searches show both platforms and the pass office as exterior views only", () => {
  for (const [query, x, z] of [
    ["остановки", 142.48, 106],
    ["автобус м27", 81.46, 129],
    ["остановка МИРЭА", 81.46, 129],
    ["автобус 667", 142.48, 106],
    ["проходная", 43, 105],
    ["бюро пропусков", 56, 106],
  ]) {
    const guide = areaGuide("v-78", { query });
    assert.equal(guide.areas.length, 2);
    assert.ok(
      guide.areas.every((a) => a.outdoor && !a.floorId && a.level == null),
    );
    assert.ok(
      guide.areas.some(
        ({ bounds: [left, top, right, bottom] }) =>
          x > left && x < right && z > top && z < bottom,
      ),
    );
    assert.equal(areaGuide("v-86", { query }), null);
    assert.equal(areaGuide("v-78", { query, category: "toilet" }), null);
  }
});

test("Free text guides respect the selected campus and category", () => {
  assert.match(areaGuide("v-86", { query: "фортепиано" }).title, /Пианино/);
  assert.equal(areaGuide("s-20", { query: "пианино" }), null);
  assert.equal(areaGuide("mp-1", { query: "чилл-аут" }), null);
  assert.equal(
    areaGuide("v-86", { query: "пианино", category: "toilet" }),
    null,
  );
  assert.equal(areaGuide("v-86", { query: "Банкомат" }).areas[0].level, 1);
  assert.equal(
    areaGuide("v-86", { query: "Настольный теннис" }).areas[0].level,
    0,
  );
});

test("ИИТ photos distinguish the library, reading room and two billiard halls", () => {
  for (const [queries, levels, centres] of [
    [
      [
        "Бильярд",
        "биллиярд",
        "бильярдные столы",
        "Русский бильярд",
        "американский пул",
      ],
      [1, 2],
      [
        [-58.116, 48.962],
        [-42.99, 63.564],
      ],
    ],
    [
      ["библиотека", "ИБЦ", "Информационно-библиотечный центр"],
      [1, 2],
      [
        [-12, 40],
        [-8, 61],
      ],
    ],
    [["читальный зал", "читалка"], [2], [[-8, 61]]],
  ]) {
    for (const query of queries) {
      const guide = areaGuide("v-78", { query });
      assert.deepEqual(
        guide?.areas.map((area) => area.level),
        levels,
        query,
      );
      for (const [i, area] of guide.areas.entries()) {
        const [u, v] = centres[i],
          [x, z, X, Z] = area.bounds;
        assert.ok(u >= x && u <= X && v >= z && v <= Z, query);
      }
      assert.equal(areaGuide("v-78", { query, category: "toilet" }), null);
    }
  }
  assert.equal(areaGuide("s-20", { query: "Бильярд" }), null);
  assert.equal(areaGuide("v-78", { query: "автопилот" }), null);
});
