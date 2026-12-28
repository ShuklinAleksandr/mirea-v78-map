import test from "node:test";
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
