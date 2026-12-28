import test from "node:test";
import { campusGuide } from "../src/ui/directory-guides.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  campusDirectory,
  campusHasRoutes,
} from "../src/data/campus-directory.js";

test("Every directory player opens a scene reviewed for that address, including embedded campuses", () => {
  const read = (p) =>
    readFileSync(new URL("../docs/vr-audit/" + p, import.meta.url), "utf8");
  const { tours } = JSON.parse(read("tours.json"));
  const catalogue = new Map();
  for (const { key, url } of tours) {
    const rows = read("scenes/" + key + ".jsonl")
      .trim()
      .split("\n")
      .map((v) => JSON.parse(v));
    catalogue.set(url, rows[0]);
    for (const row of rows) catalogue.set(row.link, row);
  }
  const opened = new Set(),
    used = new Set();
  for (const entry of campusDirectory) {
    for (const [url, label] of entry.tours || []) {
      const row = catalogue.get(url);
      assert.ok(row, url);
      assert.equal(new URL(url).origin, "https://virtual-excursions.mirea.ru");
      assert.equal(row.campus, entry.id, label);
      assert.equal(row.status, "reviewed");
      assert.ok(!used.has(row.ref), row.ref);
      used.add(row.ref);
      opened.add(row.tour);
    }
  }
  assert.deepEqual(opened, new Set(tours.map((t) => t.key)));
  assert.equal(used.size, 17);
});
test("Address cards give offline wayfinding cues without enabling invented routing", () => {
  for (const [id, numbers] of [
    ["sg-22", ["606", "629"]],
    ["sh-23", ["104", "202", "250", "261А"]],
    ["u-7", ["009", "116", "216", "310"]],
  ]) {
    const entry = campusDirectory.find((r) => r.id === id);
    for (const n of numbers) assert.ok(entry.note.includes(n));
    assert.ok(!campusHasRoutes(id));
    assert.equal(entry.entranceId, undefined);
  }
});

test("The two museums have different addresses and floor instructions", () => {
  for (const [campus, slug, floor] of [
    ["v-78", "museum", "корпус И, 2 этаж"],
    ["v-86", "museum-itht", "корпус К, 1 этаж"],
  ]) {
    const links = campusDirectory
      .find((r) => r.id === campus)
      .tours.filter(
        ([url]) => new URL(url).pathname === "/" + slug + "/index.html",
      );
    assert.equal(links.length, 1);
    assert.ok(links[0][1].endsWith(floor));
  }
});

test("The five address guides stay local and separate from map coordinates", () => {
  for (const entry of campusDirectory) {
    const guide = campusGuide(entry.id);
    if (entry.indoor) {
      assert.equal(guide, "");
      continue;
    }
    assert.ok(!campusHasRoutes(entry.id));
    assert.match(guide, /<figcaption>/);
    assert.doesNotMatch(guide, /<button|href=|data-id|\d+ м\b|минут/);
    for (const [url] of entry.references || [])
      assert.equal(new URL(url).protocol, "https:");
  }
  assert.equal(campusGuide("unknown"), "");
  const college = campusGuide("sh-23");
  assert.match(college, /204 мимо 204А, 203 и 202.*Налево.*250.*261А/);
  assert.match(college, /направо/);
  assert.doesNotMatch(college, /203А|104/);
  assert.match(campusGuide("sg-22"), /606–614.*623–629/s);
  assert.match(campusGuide("sg-22"), /307–318.*320–330/s);
  assert.match(campusGuide("u-7"), /310.*216.*116.*009/s);
  assert.match(campusGuide("stavropol"), /513.*3А.*2А/s);
  assert.match(
    campusGuide("fryazino"),
    /Филиал.*Вокзальная.*Технопарк.*Восточная/s,
  );
});

test("The college diagram follows the ten reciprocal panoramas on floor 2 only", () => {
  const data = readFileSync(
    new URL("../docs/vr-audit/scenes/college.jsonl", import.meta.url),
    "utf8",
  )
    .trim()
    .split("\n")
    .map((row) => JSON.parse(row));
  let last;
  for (const n of [69, 68, 67, 66, 65, 60, 61, 62, 63, 64]) {
    const row = data[n - 1];
    assert.equal(row.campus, "sh-23");
    assert.equal(row.ref, "college-0" + n);
    if (last) {
      assert.ok(last.links.some((link) => link.id === row.stateId));
      assert.ok(row.links.some((link) => link.id === last.stateId));
    }
    last = row;
  }
});
