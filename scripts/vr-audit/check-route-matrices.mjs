// Compare every ordered pair by stable ID, including old and new points
// that only appear on the map. Raw matrix data stays outside git.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cache, campuses, load, read } from "./maps.mjs";
import { auditRouteEndpoints } from "../lib/audit-route-endpoints.mjs";

const [folder, before, entrances = path.join(cache, "current-main.json")] =
  process.argv.slice(2);
if (!folder)
  throw Error("Provide the folder containing one matrix directory per campus");
const catalogue = read(entrances);
const reference = read("docs/vr-audit/routes.json");
const report = {};
const codes = [
  "same-place",
  "exact",
  "partial",
  "no-path",
  "endpoint-unavailable",
  "error",
];

function matrix(directory, campus) {
  const info = read(path.join(directory, "summary.json"));
  const ids = read(path.join(directory, "endpoints.json")).map((e) => e.id);
  const bytes = fs.readFileSync(path.join(directory, "matrix.bin"));
  const n = ids.length;
  assert.equal(info.campus, campus);
  assert.deepEqual(info.codes, codes);
  assert.equal(info.endpoints, n);
  assert.equal(info.checkedRows, n);
  assert.equal(new Set(ids).size, n);
  assert.equal(bytes.length, n * n);
  assert.deepEqual(info.errors, []);
  const counts = codes.map(() => 0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const code = bytes[i * n + j];
      if (
        code >= codes.length - 1 ||
        code !== bytes[j * n + i] ||
        (i === j ? code !== 0 && code !== 4 : code === 0)
      )
        throw Error("Bad route status for " + ids[i] + " / " + ids[j]);
      counts[code]++;
    }
  }
  assert.deepEqual(
    counts,
    codes.map((c) => info.counts[c]),
  );
  return { ids, info, at: (i, j) => codes[bytes[i * n + j]] };
}

function compare(campus, current, index) {
  const old = matrix(path.join(before, campus + "-verified"), campus);
  const baseline = reference[campus];
  for (const key of ["counts", "endpoints", "edgesUsed", "guidanceSteps"])
    assert.deepEqual(old.info[key], baseline[key], campus + " " + key);
  const positions = old.ids.map((id) => index.get(id));
  assert.ok(positions.every(Number.isInteger), campus + " lost a previous ID");
  let improved = 0;
  for (const [i, a] of positions.entries()) {
    for (const [j, b] of positions.entries()) {
      const prev = old.at(i, j);
      const next = current.at(a, b);
      if (prev === next) continue;
      if (prev !== "no-path" || next !== "partial")
        throw Error(
          old.ids[i] + " / " + old.ids[j] + ": " + prev + " -> " + next,
        );
      improved++;
    }
  }
  const known = new Set(old.ids);
  return {
    existingPairs: positions.length * (positions.length - 1),
    noPathToPartial: improved,
    otherChanges: 0,
    newEndpoints: current.ids.filter((id) => !known.has(id)),
  };
}

for (const campus of campuses) {
  const directory = path.join(folder, campus);
  const current = matrix(directory, campus);
  const { ids, info, at } = current;
  const { graph, places, floors, blocked } = load(campus);
  const active = auditRouteEndpoints(graph, places, floors);
  assert.deepEqual(new Set(ids), new Set(active.map((p) => p.id)));
  const index = new Map(ids.map((id, i) => [id, i]));
  const { entrance, rows } = catalogue[campus];
  assert.equal(rows.length, places.length - 1);
  assert.deepEqual(
    new Set([entrance, ...rows.map((r) => r.id)]),
    new Set(places.map((p) => p.id)),
  );
  for (const { id, go, back } of rows) {
    assert.equal(at(index.get(entrance), index.get(id)), go.outcome, id);
    assert.equal(at(index.get(id), index.get(entrance)), back.outcome, id);
  }
  const usage = read(path.join(directory, "usage.json"));
  const stairLinks = graph.edges.filter(
    (e) => e.kind === "stairs" && e.eligible && !blocked.has(e.id),
  );
  for (const { id } of stairLinks) {
    const [forward, reverse] = usage[id] || [];
    assert.ok(forward > 0 && reverse > 0, id);
  }
  for (const id of blocked) assert.ok(!usage[id], id);
  if (campus === "v-78") {
    assert.ok(info.independentComparisons > 0);
    assert.equal(info.independentMismatches, 0);
  }
  if (campus === "v-86" || campus === "s-20")
    assert.ok(info.pairsWithSections > 0, "Run with AUDIT_SECTIONS=1");
  const unavailableSelf = ids.length - info.counts["same-place"];
  const outcomes = {
    exact: info.counts.exact,
    partial: info.counts.partial,
    noPath: info.counts["no-path"],
    unavailable: info.counts["endpoint-unavailable"] - unavailableSelf,
  };
  assert.equal(
    Object.values(outcomes).reduce((a, b) => a + b, 0),
    ids.length * (ids.length - 1),
  );
  report[campus] = {
    endpoints: ids.length,
    distinctPairs: ids.length * (ids.length - 1),
    outcomes,
    self: {
      samePlace: info.counts["same-place"],
      unavailable: unavailableSelf,
    },
    catalogueFromEntranceAndBack: rows.length,
    stairLinksBothWays: stairLinks.length,
    asymmetric: 0,
    errors: 0,
    independentComparisons: info.independentComparisons,
    independentMismatches: info.independentMismatches,
    pairsWithSections: info.pairsWithSections,
    againstBf2b04c: before ? compare(campus, current, index) : undefined,
  };
}
console.log(JSON.stringify(report, null, 2));
