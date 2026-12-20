import test from "node:test";
import assert from "node:assert/strict";
import { buildingLabel, planLabel } from "../src/data/wayfinding-labels.js";
import { placeLocation } from "../src/data/place-location.js";
import manifest from "../public/data/manifest.json" with { type: "json" };
test("The title of the main building is consistent in cards, filters and directions", () => {
  assert.equal(buildingLabel("Основной"), "Главный корпус");
  assert.equal(buildingLabel("Основной", "inline"), "главный корпус");
  assert.equal(buildingLabel("Основной", "of"), "главного корпуса");
  assert.equal(buildingLabel("ИВЦ"), "Корпус ИВЦ");
  const floor = manifest.campuses.find((c) => c.id === "s-20").floors[0];
  assert.equal(
    placeLocation({ building: "Основной" }, floor).summary,
    "Главный корпус · 1 этаж",
  );
});
test("A mixed wing plan still shows its source level while single-level campuses show a floor", () => {
  for (const campus of manifest.campuses)
    for (const f of campus.floors) {
      assert.equal(
        planLabel(f),
        campus.id === "v-78"
          ? "Уровень плана " + f.level
          : f.level === -1
            ? "Цоколь"
            : f.level === 0
              ? "Уровень 0"
              : f.level + " этаж",
      );
    }
});

test("A stair without a wing retains a uniformly mapped floor but never guesses a V-78 level", () => {
  for (const campus of manifest.campuses)
    for (const f of campus.floors) {
      const room = {
        id: "transition-target",
        kind: "stairs",
        floorId: f.id,
        campusId: campus.id,
      };
      const place = placeLocation(room, f);
      assert.equal(
        place.physicalLevel,
        campus.id === "v-78" ? null : f.level,
        f.id,
      );
      if (f.level === -1) assert.match(place.summary, /Цоколь/);
    }
});
