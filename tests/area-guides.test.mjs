import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { areaSurvey } from "../src/ui/area-surveys.js";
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

test("Only the library level still has billiards. The lower hall has a café", () => {
  for (const [queries, levels, centres] of [
    [
      [
        "Бильярд",
        "биллиярд",
        "бильярдные столы",
        "Русский бильярд",
        "американский пул",
      ],
      [2],
      [[-42.99, 63.564]],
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

test("Стромынка. Спорные номера тура только открывают нужный участок своего этажа", () => {
  for (const [queries, level, labels] of [
    [
      ["322", "322.2", "ауд. 322/1", "№322.1"],
      3,
      ["320а", "324", "157", "324а"],
    ],
    [
      [
        "Sun",
        "Sun Ray",
        "Терминальный класс",
        "класс терминальных станций Sun",
      ],
      4,
      ["457", "459"],
    ],
  ]) {
    for (const query of queries) {
      const guide = areaGuide("s-20", { query });
      assert.equal(guide.areas.length, 1);
      const [area] = guide.areas;
      assert.equal(area.level, level);
      assert.equal(area.id, undefined);
      const [x, z, u, v] = area.bounds;
      for (const label of labels) {
        const p = places.find(
          (p) =>
            p.campusId === "s-20" && p.level === level && p.label === label,
        );
        assert.ok(
          p &&
            p.center[0] > x &&
            p.center[0] < u &&
            p.center[1] > z &&
            p.center[1] < v,
          label,
        );
      }
      assert.equal(areaGuide("v-78", { query }), null);
      assert.equal(areaGuide("s-20", { category: "entrance", query }), null);
    }
  }
  for (const query of [
    "322.3",
    "3221",
    "А-322",
    "459",
    "457",
    "324",
    "Sunshine",
    "Класс",
  ])
    assert.equal(areaGuide("s-20", { query }), null, query);
});

test("Музей РТУ МИРЭА · показываем весь второй этаж И, без выбора неподтверждённой двери", () => {
  for (const query of [
    "Музей",
    "Музей РТУ МИРЭА",
    "музей истории университета",
    "Немые свидетели войны",
  ]) {
    const guide = areaGuide("v-78", { query });
    assert.match(guide.note, /Номер двери на плане не подтверждён/);
    const [frame] = guide.areas;
    assert.equal(frame.id, undefined);
    assert.equal(frame.level, 2);
    const [x, z, u, v] = frame.bounds;
    const rooms = places.filter(
      (p) => p.campusId === "v-78" && p.level === 2 && p.building === "И",
    );
    assert.ok(rooms.length > 20);
    assert.ok(
      rooms.every(
        (p) =>
          p.center[0] > x &&
          p.center[0] < u &&
          p.center[1] > z &&
          p.center[1] < v,
      ),
    );
    for (const campus of ["v-86", "s-20", "mp-1"])
      assert.equal(areaGuide(campus, { query }), null);
  }
  for (const query of [
    "музей ИТХТ",
    "музей войск связи",
    "Музей радиотехники",
    "И-215",
  ])
    assert.equal(areaGuide("v-78", { query }), null);
});

test("Выставка радио открывает только холл ИРИ на листе А2 и не подменяет музей в И2", () => {
  for (const query of ["Музей радио", "Выставка истории радио", "радиомузей"]) {
    const guide = areaGuide("v-78", { query });
    assert.match(guide.note, /Этаж и номер самого музея не подтверждены/);
    assert.equal(guide.survey, "radio");
    assert.equal(guide.areas.length, 1);
    const [frame] = guide.areas;
    assert.equal(frame.level, 2);
    assert.match(frame.label, /холл ИРИ · Б, 3 этаж/);
    assert.equal(frame.id, undefined);
    const [x, z, u, v] = frame.bounds;
    assert.ok(x < 163.96599 && z < 8.04611 && u > 163.96599 && v > 8.04611);
    for (const campus of ["v-86", "s-20", "mp-1"])
      assert.equal(areaGuide(campus, { query }), null);
    assert.equal(areaGuide("v-78", { query, category: "cafeteria" }), null);
  }
});

test("Внутренние схемы показывают ориентиры из панорам без точек маршрута", () => {
  for (const [campus, query, expected] of [
    ["s-20", "322.1", /три окна/],
    ["s-20", "322.2", /две двери/],
    ["s-20", "Sun", /длинный стол/],
    ["v-78", "Музей РТУ МИРЭА", /синие флаги/],
    ["v-78", "Музей радио", /кубки и ряд приборов/],
  ]) {
    const survey = areaSurvey(areaGuide(campus, { query }).survey);
    assert.match(survey, expected);
    assert.match(survey, /role="img" aria-label="[^"]+"/);
    assert.match(survey, /без масштаба/);
    assert.doesNotMatch(survey, /href=|data-id=|<button/);
  }
  assert.equal(areaSurvey("__proto__"), "");
  assert.equal(areaSurvey(undefined), "");
});
