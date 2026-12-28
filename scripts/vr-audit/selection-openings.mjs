// Recompute the read-only selection index from the same plans and graph as
// the application. Run with --write only when reviewing a new floor revision.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { campuses, load, root } from "./maps.mjs";
import { pirogovskayaRooms } from "../../src/map/pirogovskaya-passages.js";
import { ringDistanceSquared } from "../../src/data/spatial.js";
import { openingSignature } from "../../src/data/selection-openings.js";

const kinds = new Set([
  "room",
  "cafeteria",
  "toilet",
  "cloakroom",
  "medical",
  "lounge",
]);
const midpoint = ([x, z], [u, v]) => [(x + u) / 2, (z + v) / 2];
const distance = ([x, z], [u, v]) => Math.hypot(x - u, z - v);
const limit = 0.003;
export function auditOpenings({ graph, floors, places, blocked }) {
  const index = {};
  const links = new Map(),
    nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const e of graph.edges) {
    if (
      e.kind !== "door" ||
      !e.bidirectional ||
      !e.eligible ||
      e.ephemeral ||
      blocked.has(e.id)
    )
      continue;
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    if (!a || !b || a.floorId !== b.floorId || a.areaId === b.areaId) continue;
    for (const n of [a, b]) {
      if (!links.has(n.areaId)) links.set(n.areaId, []);
      links
        .get(n.areaId)
        .push({
          center: midpoint(a.position, b.position),
          floorId: n.floorId,
          edge: e.id,
        });
    }
  }
  for (const raw of floors) {
    const f = pirogovskayaRooms(raw);
    const printed = f.campusId === "mp-1";
    const polys = new Map(f.polygons.map((p) => [p.id, p]));
    for (const place of places) {
      if (place.floorId !== f.id || !kinds.has(place.kind)) continue;
      const p = polys.get(place.id);
      if (!p?.points?.length || p.roomId !== p.id) continue;
      const via = links.get(p.id) || [];
      const list = printed
        ? (f.printedThresholds || []).filter(
            (t) => t.roomId === p.id && t.width > 0,
          )
        : f.doors.filter((d) => {
            if (
              !via.length ||
              !d.a ||
              !d.b ||
              d.openSeam ||
              !(distance(d.a, d.b) > 0.1)
            )
              return false;
            if (
              !(
                (d.source === "source-svg-door-opening" &&
                  d.confidence === "source-plan") ||
                (d.source === "altair-vr" && d.confidence === "vr-plan")
              )
            )
              return false;
            // The door between Б-413-а and Б-414 is on the drawing but the
            // intervening partition is disputed. Retain its normal plan symbol.
            if (d.id === "v-78-floor3-door-69") return false;
            const center = midpoint(d.a, d.b);
            if (
              ![d.a, d.b, center].every(
                (q) => ringDistanceSquared(q, p.points) <= limit ** 2,
              )
            )
              return false;
            return (
              via.filter(
                (e) =>
                  e.floorId === f.id && distance(e.center, center) <= limit,
              ).length === 1
            );
          });
      if (!list.length) continue;
      const sorted = list.slice().sort((a, b) => {
        const pos = (s) => (printed ? s.front : midpoint(s.a, s.b));
        const [x, z] = pos(a),
          [u, v] = pos(b);
        return z - v || x - u;
      });
      const names = sorted.map((d) => (printed ? d.stroke : d.id));
      assert.equal(new Set(names).size, names.length, place.id);
      assert.ok(!index[place.id], place.id);
      index[place.id] = [openingSignature(f, p, sorted), ...names];
    }
  }
  return index;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const data = {};
  for (const c of campuses) {
    const slice = auditOpenings(load(c));
    const sizes = Object.values(slice).map((r) => r.length - 1);
    console.log(
      c,
      sizes.length,
      "places",
      sizes.reduce((a, b) => a + b, 0),
      "symbols",
      new Set(Object.values(slice).flatMap((r) => r.slice(1))).size,
      "unique",
      sizes.filter((n) => n > 1).length,
      "multi",
      Math.max(...sizes),
      "max",
    );
    Object.assign(data, slice);
  }
  const file = join(root, "src/data/selection-openings.json");
  if (process.argv.includes("--write")) {
    // One room per line so a floor update produces a readable diff.
    const rows = Object.entries(data).map(
      ([k, v]) => "  " + JSON.stringify(k) + ": " + JSON.stringify(v),
    );
    writeFileSync(file, "{\n" + rows.join(",\n") + "\n}\n");
  } else assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), data);
}
