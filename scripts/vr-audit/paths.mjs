// Preserve the door-to-door routes in numbered areas that serve another
// room. These display constraints never add edges or turn an inner room
// into a public shortcut. The plan stays usable before a graph download.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { load, campuses, root } from "./maps.mjs";
import { classroomKind } from "../../src/map/classroom-layout.js";
import { planOutlineKey } from "../../src/data/plan-guard.js";

export function guards(campus) {
  const { graph, floors, blocked } = load(campus);
  const parents = new Set(
    [
      ...Object.values(graph.rooms),
      ...Object.values(graph.innerApproaches?.links || {}),
    ]
      .map((r) => r.entranceVia)
      .filter(Boolean),
  );
  const result = {};
  if (!parents.size) return result;
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const within = new Map(),
    exits = new Map();
  const add = (map, id, data) => {
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(data);
  };
  for (const e of graph.edges) {
    if (!e.eligible || blocked.has(e.id)) continue;
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    if (a.areaId !== b.areaId) {
      if (e.kind === "door")
        for (const n of [a, b])
          if (parents.has(n.areaId)) add(exits, n.areaId, n);
      continue;
    }
    if (!parents.has(a.areaId) || a.floorId !== b.floorId) continue;
    assert.equal(e.kind, "corridor");
    add(within, a.id, [b, e.cost]);
    if (e.bidirectional) add(within, b.id, [a, e.cost]);
  }
  for (const f of floors)
    for (const p of f.polygons) {
      if (!parents.has(p.id) || !classroomKind(p, f)) continue;
      const terminals = exits.get(p.id) || [];
      if (terminals.length < 2) continue;
      const paths = new Map();
      for (const start of terminals) {
        // A room is not simplified as an open public corridor. Preserve
        // all equal-cost local alternatives and optional changes of heading.
        const cost = new Map([[start, 0]]),
          incoming = new Map(),
          queue = new Set([start]);
        while (queue.size) {
          const a = [...queue].reduce((x, y) =>
            cost.get(x) <= cost.get(y) ? x : y,
          );
          queue.delete(a);
          for (const [b, w] of within.get(a.id) || []) {
            const score = cost.get(a) + w,
              prev = cost.get(b) ?? Infinity;
            if (score < prev - 1e-7) {
              cost.set(b, score);
              incoming.set(b, [a]);
              queue.add(b);
            } else if (Math.abs(score - prev) < 1e-7 && w > 0)
              add(incoming, b, a);
          }
        }
        const visited = new Set();
        function store(n) {
          if (visited.has(n) || n === start) return;
          visited.add(n);
          for (const a of incoming.get(n) || []) {
            const order = [n, a].sort((a, b) => (a.id < b.id ? -1 : 1));
            paths.set(order.map((t) => t.id).join("/"), order);
            store(a);
          }
        }
        for (const goal of terminals) store(goal);
      }
      if (!paths.size) continue;
      // Index local points once even for the 13-way А-101-1 vestibule.
      const corners = [...new Set([...paths.values()].flat())];
      const sides = [...paths.values()].map((pair) =>
        pair.map((n) => corners.indexOf(n)),
      );
      result[p.id] = {
        outline: planOutlineKey(p),
        points: corners.map((n) => n.position),
        sides: sides.flat(),
      };
    }
  return result;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const filename = path.join(root, "src/data/room-walks.json");
  const data = Object.assign({}, ...campuses.map(guards));
  const body = execFileSync(
    path.join(root, "node_modules/.bin/prettier"),
    ["--parser", "json"],
    { cwd: root, input: JSON.stringify(data) },
  );
  if (process.argv.includes("--check"))
    assert.deepEqual(JSON.parse(fs.readFileSync(filename)), data);
  else fs.writeFileSync(filename, body);
  console.log(
    Object.keys(data).length,
    "numbered intermediate rooms,",
    Object.values(data).reduce((s, p) => s + p.sides.length / 2, 0),
    "undirected segments",
  );
}
