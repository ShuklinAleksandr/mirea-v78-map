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
    assert.equal(areaGuide("v-86", { query }), null);
    assert.equal(areaGuide("s-20", { query, category: "cafeteria" }), null);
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
