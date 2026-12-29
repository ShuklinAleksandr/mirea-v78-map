// Add the dated map findings to the offline reader, retaining the entire
// original survey. Run entrances.mjs first, then this file with --write.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { roomViews, reviewedRefs, viewRef } from "./room-views.mjs";
import { cache, campuses, root, load, read } from "./maps.mjs";
import { findIRouteOptions } from "../../src/data/i-route-options.js";
import { withRouteSections } from "../../src/data/route-sections.js";
import {
  entryForPart,
  routeMarkOptions,
  numberedRouteTitle,
  numberedCaption,
} from "../../src/data/numbered-rooms.js";
import { diningToilet } from "../../src/data/stromynka-suites.js";
import { entranceHint } from "../../src/data/entrance-hints.js";
import {
  placeLocation,
  placeCaution,
  placeDescription,
  presentPlaceIdentity,
} from "../../src/data/place-location.js";
import { resolveRoom } from "../../src/data/utils.js";
import { getHallAdjacencyView } from "../../src/map/hall-adjacency.js";
import { presentStairIdentity } from "../../src/map/stairs.js";
import {
  sportsHallTitle,
  SPORTS_LOBBY,
  sportsSupport,
} from "../../src/data/sports-complex.js";
import { annexPlace } from "../../src/data/itht-links.js";
import { withPirogovskayaPlan } from "../../src/data/pirogovskaya-navigation.js";
import openingIndex from "../../src/data/selection-openings.json" with { type: "json" };
const dir = path.join(root, "docs/vr-audit");
const source =
  process.argv.find((s) => s.startsWith("--input="))?.slice(8) ||
  path.join(cache, "current-main.json");
const current = read(source);
const [fields, ...rows] = fs
  .readFileSync(path.join(dir, "entrances.tsv"), "utf8")
  .trimEnd()
  .split(/\r?\n/)
  .map((s) => s.split("\t"));
const old = new Map(
  rows.map((row) => {
    assert.equal(row.length, fields.length);
    const x = Object.fromEntries(fields.map((f, i) => [f, row[i]]));
    return [x.id, x];
  }),
);
const diff = {},
  counts = {},
  records = [];
const note = (r) => r.note || r.message || "";
const stairs = (r) => r.stairs?.join(",") || "-";
const record = (key, n = 1) => (counts[key] = (counts[key] || 0) + n);

for (const c of campuses) {
  const { graph, places, rawFloors, floors } = load(c);
  const placesById = new Map(places.map((p) => [p.id, p]));
  const options = { floors: rawFloors, walkingFloors: floors };
  const route = (from, to) => findIRouteOptions(graph, from, to, options);
  const { entrance, rows } = current[c];
  for (const item of rows) {
    const { id, go, back } = item;
    const prev = old.get(id),
      p = placesById.get(id);
    assert.ok(prev && p && !diff[id], id);
    assert.equal(prev.campus, c);
    assert.equal(prev.sheet, item.floor);
    assert.equal(go.outcome, back.outcome);
    const f = withPirogovskayaPlan(rawFloors.find((a) => a.id === p.floorId));
    const fields = {
      after: go.outcome,
      endLabel: go.approach || "",
      goNote: note(go),
      upDownTo: stairs(go),
      upDownBack: stairs(back),
    };
    const changes = Object.fromEntries(
      Object.entries(fields).filter(([k, v]) => v !== prev[k]),
    );
    const moved = prev.endId !== (go.via || "");
    const updated = Object.keys(changes).length > 0;
    assert.equal(moved, updated, id);
    if (updated) {
      assert.equal(go.outcome, "partial");
      assert.ok(["no-path", "partial"].includes(prev.after));
      assert.notEqual(prev.backStartId, back.via);
      record(prev.after === "no-path" ? "added" : "moved");
      changes.update = prev.after === "no-path" ? "added" : "moved";
    }
    const extra = {};
    const title = numberedRouteTitle(p);
    if (title && title !== prev.label) extra.display = title;
    const card = presentPlaceIdentity(
      presentStairIdentity(resolveRoom(getHallAdjacencyView(f), p) || p, f),
      f,
    );
    const location = placeLocation(card, f);
    const building = annexPlace(p, f)
      ? "Строение 2"
      : sportsHallTitle(p.id) || sportsSupport(card) || p.id === SPORTS_LOBBY
        ? "Спорткомплекс"
        : location.building;
    if (building && prev.building) assert.equal(prev.building, building, id);
    if (building && !prev.building) extra.building = building;
    if (Number.isFinite(location.physicalLevel)) {
      if (prev.localFloor)
        assert.equal(prev.localFloor, String(location.physicalLevel), id);
      else extra.localFloor = String(location.physicalLevel);
    }
    if (card.placeEvidence?.inventoryRows) extra.subject = card.placeType;
    if (go.outcome === "partial") extra.backNote = note(back);
    if (go.outcome === "no-path") {
      const both = [];
      for (const [a, b] of [
        [entrance, id],
        [id, entrance],
      ]) {
        const failure = route(a, b);
        assert.equal(failure.code, "no-path", id);
        const choice = withRouteSections(graph, a, b, options, failure);
        assert.ok(!choice.ok);
        const labels = [];
        for (const section of choice.sectionChoices || []) {
          const part = withRouteSections(
            graph,
            a,
            b,
            options,
            failure,
            section.id,
          );
          assert.ok(
            part.ok && part.partial && part.edges.length,
            id + " " + section.id,
          );
          labels.push(section.label);
        }
        both.push(labels);
      }
      const [there, here] = both;
      assert.equal(there.length, here.length, id);
      if (there.length) {
        extra.parts = there.join(" / ");
        extra.reverse = here.join(" / ");
        record("separate");
        record("options", there.length);
      }
      const alt = diningToilet(p)?.alternative;
      const shared = entryForPart(p, places);
      const others = shared
        ? [shared]
        : alt
          ? [placesById.get(alt)]
          : routeMarkOptions(p, places);
      const labels = [];
      for (const other of others) {
        assert.ok(other && other.id !== id);
        const to = route(entrance, other.id),
          from = route(other.id, entrance);
        assert.ok(to.ok && from.ok && !to.partial && !from.partial, other.id);
        labels.push(
          diningToilet(other)?.hint || numberedCaption(other) || other.label,
        );
      }
      if (labels.length) {
        extra.switch = shared
          ? "К двери соседней части " + shared.label
          : "Другая отметка · " + labels.join(" / ");
        extra.switchIds = others.map((o) => o.id).join(",");
        record("switch");
      }
      const hint = entranceHint(p, f);
      extra.mapNote =
        hint?.note ||
        placeCaution(p, f) ||
        (p.id === "v-86--floor-3--2r3"
          ? placeDescription(p, { generic: false })
          : undefined);
      if (hint?.viaRoomId) extra.nearby = hint.viaRoomId;
      if (extra.mapNote) record("hint");
      assert.ok(extra.parts || extra.switch || extra.mapNote, id);
      extra.backNote = note(back);
    }
    const count = (openingIndex[id]?.length || 1) - 1;
    if (count) extra.marks = count;
    if (Object.keys(extra).length || updated)
      diff[id] = { ...changes, ...extra };
    record(go.outcome);
    if (go.outcome !== "exact")
      records.push({
        campus: c,
        building: extra.building || prev.building,
        level: extra.localFloor || prev.localFloor,
        sheet: item.floor,
        id,
        label: prev.label,
        display: extra.display,
        was: prev.after,
        now: go.outcome,
        change: changes.update,
        stop: go.via,
        target: go.approach,
        forward: note(go),
        back: note(back),
        section: extra.parts,
        reverseSection: extra.reverse,
        alternative: extra.switch,
        alternativeIds: extra.switchIds,
        planHint: extra.mapNote,
        neighbour: extra.nearby,
        sourceRows: card.placeEvidence?.inventoryRows,
        symbols: count,
      });
    old.delete(id);
  }
  console.log(c, counts);
}
assert.equal(old.size, 0);
assert.deepEqual(
  [
    counts.exact,
    counts.partial,
    counts["no-path"],
    counts["endpoint-unavailable"],
    counts.added,
    counts.moved,
  ],
  [2097, 507, 119, 9, 17, 62],
);
assert.deepEqual(
  [counts.separate, counts.options, counts.switch, counts.hint],
  [75, 111, 9, 39],
);
const keys = Object.keys(records[0]);
const tsv =
  [
    keys,
    ...records.map((row) =>
      keys.map((k) => String(row[k] ?? "").replace(/[\r\n\t]/g, " ")),
    ),
  ]
    .map((a) => a.join("\t"))
    .join("\n") + "\n";
const header =
  "// Generated by scripts/vr-audit/update-review.mjs from the route checks.\n";
assert.equal(roomViews.length, 11);
assert.equal(reviewedRefs.size, 43);
const rooms = roomViews.map(([ids, id, file]) => {
  assert.ok(
    current["v-78"].rows.some((p) => p.id === id),
    id,
  );
  assert.ok(fs.existsSync(path.join(dir, file + ".md")), file);
  return [ids.map(viewRef), id, file];
});
const js =
  header +
  "window.vrRoomViews = " +
  JSON.stringify(rooms) +
  ";\n" +
  "window.vrMapUpdate = {\n" +
  Object.entries(diff)
    .map(([id, row]) => "  " + JSON.stringify(id) + ": " + JSON.stringify(row))
    .join(",\n") +
  "\n};\n";
for (const [file, content] of [
  ["review-update.js", js],
  ["approaches-2026-12-29.tsv", tsv],
]) {
  const filename = path.join(dir, file);
  if (process.argv.includes("--write")) fs.writeFileSync(filename, content);
  else
    assert.ok(
      fs.readFileSync(filename, "utf8") === content,
      file + " requires review",
    );
}
console.log("Verified", records.length, "limited targets");
