// Run from the repository root. The optional old checkout is a local
// git archive at c69733e with node_modules linked to the installed packages.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { cache, campuses, load, read } from "./maps.mjs";
import { findIRouteOptions } from "../../src/data/i-route-options.js";
import { auditRouteEndpoints } from "../lib/audit-route-endpoints.mjs";

const before = process.argv.includes("--before");
const output = path.join(cache, before ? "old-main.json" : "current-main.json");
const base = path.join(cache, "base");
const previous = async (f) =>
  import(pathToFileURL(path.join(base, "src/data/" + f + ".js")).href);
const plan = before
  ? (await previous("i-route-options")).findIRouteOptions
  : findIRouteOptions;
function archived(c) {
  const {
    graph,
    maps: floors,
    places,
  } = read(path.join(cache, "baseline", c + ".json"));
  const rawFloors = Object.keys(graph.floors).map((f) =>
    read(path.join(base, "public/data/campuses", c, f + ".json")),
  );
  return { graph, floors, places, rawFloors };
}
const result = {};
for (const c of campuses) {
  const { graph, floors, places, rawFloors } = before ? archived(c) : load(c);
  const data = new Map(places.map((p) => [p.id, p]));
  const current = before ? places : auditRouteEndpoints(graph, places, floors);
  const endpoints = current.filter((p) => data.has(p.id));
  assert.equal(endpoints.length, places.length);
  const entry = endpoints.find(
    (p) => p.kind === "entrance" && /^(Вход|Главный вход)$/.test(p.label),
  );
  assert.ok(entry, c);
  const rows = [];
  for (const point of endpoints) {
    if (point.id === entry.id) continue;
    const opts = { floors: rawFloors, walkingFloors: floors };
    function inspect(a, b, from) {
      const r = plan(graph, a, b, opts);
      if (!r.ok) {
        assert.ok(
          ["no-path", "endpoint-unavailable"].includes(r.code),
          point.id + " " + r.code,
        );
        return {
          outcome: r.code,
          reason: r.reason || r.code,
          message: r.message,
        };
      }
      const actual = from ? r.start : r.end;
      const leg = from ? r.firstLeg : r.lastLeg;
      const partial = !!(
        r.partial ||
        r.requestedOrigin ||
        r.requestedDestination
      );
      if (!before) {
        assert.equal(
          (from ? r.requestedOrigin : r.requestedDestination)?.roomId ||
            actual.roomId,
          point.id,
        );
        assert.equal(actual.floorId, point.floorId);
      }
      return {
        outcome: partial ? "partial" : "exact",
        via: actual.roomId,
        approach: actual.label,
        leg: leg?.kind,
        note: leg?.message,
        at: actual.point,
        stairs: r.transitions.map((t) => t.sourceEdgeId),
        distance:
          r.horizontalDistanceMeters == null
            ? null
            : Math.round(r.horizontalDistanceMeters * 100) / 100,
        variants: r.routeOptions?.map((v) => v.id) || [],
      };
    }
    const go = inspect(entry, point, false),
      back = inspect(point, entry, true);
    const p = data.get(point.id);
    if (!before) assert.equal(go.outcome, back.outcome, point.id);
    rows.push({
      id: point.id,
      label: point.label,
      building: p.building,
      physicalLevel: graph.rooms[point.id]?.physicalLevel,
      floor: point.floorId,
      kind: point.kind,
      go,
      back,
    });
  }
  result[c] = { entrance: entry.id, rows };
  console.log(
    c,
    rows.length,
    Object.fromEntries(
      ["exact", "partial", "no-path", "endpoint-unavailable"].map((k) => [
        k,
        rows.filter((r) => r.go.outcome === k).length,
      ]),
    ),
  );
}
fs.writeFileSync(output, JSON.stringify(result));
