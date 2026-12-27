// Export the same local desk and chair envelopes the schematic placement
// tests use. The independent all-segment check lives in furniture.py.
import fs from "node:fs";
import path from "node:path";
import { cache, campuses, root, load, read } from "./maps.mjs";
import { pathToFileURL } from "node:url";
import { getIndoorDisplayGeometry } from "../../src/map/indoor-overrides.js";
import { indoorOpenings } from "../../src/map/indoor-scale.js";
import {
  getStairDisplayCutouts,
  withStairDisplayCutouts,
} from "../../src/map/stairs.js";
import { getStairPartitionView } from "../../src/map/stair-partitions.js";
const before = process.argv.includes("--before"),
  raw = process.argv.includes("--raw");
const { classroomKind, classroomPlan, classroomObstacles } = await import(
  pathToFileURL(
    path.join(
      before ? path.join(cache, "base") : root,
      "src/map/classroom-layout.js",
    ),
  )
);
const walks = read("src/data/room-walks.json");
const dump = {};
for (const campus of campuses)
  for (const f of load(campus).floors) {
    if (!f.polygons.some((p) => walks[p.id])) continue;
    const display = getIndoorDisplayGeometry(f);
    const { walls } = getStairPartitionView({ ...f, walls: display.walls });
    const cuts = getStairDisplayCutouts(f);
    const nearby = classroomObstacles(
      raw ? f : { ...f, ...indoorOpenings(walls, display.doors, f.id) },
    );
    for (const p of f.polygons) {
      const kind = classroomKind(p, f);
      if (!kind || !walks[p.id]) continue;
      const shape = raw ? p : withStairDisplayCutouts(p, cuts);
      const plan = classroomPlan(p, shape, nearby(shape.points), kind);
      const shapes = [];
      if (plan) {
        const { frame, board, desks, teacher } = plan;
        const item = (u, v, w, d, name) => {
          const points = [
            [-1, -1],
            [-1, 1],
            [1, 1],
            [1, -1],
          ].map(([x, z]) => frame.world(u + (x * w) / 2, v + (z * d) / 2));
          shapes.push({ name, points });
        };
        if (board) item(board.u, board.v, board.width, 0.188, "board");
        if (teacher) {
          item(teacher.u, teacher.v, teacher.span, teacher.depth, "teacher");
          item(teacher.u, teacher.v - teacher.chair, 0.46, 0.46, "chair");
        }
        if (plan.hall || plan.labOffset)
          throw Error("Nonstandard room " + p.id);
        for (const d of desks || [])
          item(
            d.u,
            d.v,
            d.span,
            d.seats ? (d.short ? 0.86 : 1.1) : 0.48,
            "desks",
          );
      }
      dump[p.id] = { label: p.label, shapes };
    }
  }
fs.mkdirSync(cache, { recursive: true });
fs.writeFileSync(
  path.join(
    cache,
    "furniture-" +
      (before ? "original" : "effective") +
      (raw ? "-raw" : "") +
      ".json",
  ),
  JSON.stringify(dump),
);
console.log(Object.keys(dump).length, "numbered rooms checked");
