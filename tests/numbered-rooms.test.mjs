import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { findPlaces } from "../src/data/place-search.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  entryForPart,
  numberedDestinations,
  secondaryRoomIds,
} from "../src/data/numbered-rooms.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import pairs from "../src/data/numbered-room-parts.json" with { type: "json" };
const read = (path) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + path + ".json", import.meta.url),
      "utf8",
    ),
  );
const all = read("search-index");
const byId = new Map(all.map((r) => [r.id, r]));
test("All secondary pieces have an adjacent numbered entry with an exact route ending at a real door", () => {
  const text = execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("../scripts/build-numbered-room-parts.mjs", import.meta.url),
      ),
      "--check",
    ],
    { encoding: "utf8" },
  );
  assert.match(text, /57 door-bearing destinations, 79 other parts/);
  const hidden = secondaryRoomIds(all);
  assert.equal(hidden.size, 79);
  for (const [label, entrance, ...others] of pairs) {
    const place = byId.get(entrance);
    const floor = read("campuses/" + place.campusId + "/" + place.floorId);
    const hiddenLabels = secondaryRoomIds(floor.polygons);
    const matches = findPlaces(all, { query: label });
    assert.ok(matches.includes(place));
    for (const id of others) {
      const room = byId.get(id);
      assert.equal(entryForPart(room, all), place);
      assert.equal(entryForPart(room, [room]), null);
      assert.equal(entryForPart({ ...room, label: "Changed" }, all), null);
      assert.ok(hidden.has(id) && hiddenLabels.has(id));
      assert.ok(!matches.includes(room));
      assert.deepEqual(numberedDestinations([room]), [room]);
      assert.equal(resolveSavedMapPlace(id, all, [floor], floor).id, id);
      assert.equal(resolveSavedRoutePlace(id, all, [floor], floor).id, id);
    }
  }
});
test("A search for 109 on Stromynka offers the connected door just once, without merging lookalikes", () => {
  const local = all.filter((r) => r.campusId === "s-20");
  const matches = findNextPlaces(local, { query: "109" }).filter(
    (r) => r.label === "109",
  );
  assert.deepEqual(
    matches.map((r) => r.id),
    ["s-20--floor-0--11h"],
  );
  const other = { ...matches[0], id: "elsewhere", building: "Б" };
  assert.deepEqual(numberedDestinations([...matches, other]), [
    ...matches,
    other,
  ]);
  assert.equal(
    secondaryRoomIds([
      { ...matches[0], label: "117" },
      byId.get("s-20--floor-0--11u"),
    ]).size,
    0,
  );
});
