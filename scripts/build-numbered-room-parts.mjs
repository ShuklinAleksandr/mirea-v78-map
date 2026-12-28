import { paradeRoomId } from "../src/data/stromynka-main.js";
import { tHallListing } from "../src/data/t-corridor.js";
import { buildPlaceLandmarks } from "../src/data/place-location.js";
// Derive a small display index from the exported plans, never from proximity
// alone. Run with --check after rebuilding campus data.
import { readFileSync, writeFileSync } from "node:fs";
import { findRoute } from "../src/data/routing.js";
import { campusDirectory } from "../src/data/campus-directory.js";

const read = (file) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + file + ".json", import.meta.url),
      "utf8",
    ),
  );
// The legacy point in front of Т-316 is neither a namesake classroom
// nor a numbered door. Its surrounding public corridor carries the walk.
// The three subregions under the main stair share an approach to a
// fire cabinet. Do not nominate the archived door behind it as an entry.
const all = read("search-index").filter(
  (r) => !tHallListing(r).corridorAnchor && !paradeRoomId(r),
);
const index = [];
const alternatives = {};
const segmentKey = (pts, i) =>
  [pts[i].join(","), pts[(i + 1) % pts.length].join(",")].sort().join(";");
function sharedWall(a, b) {
  if (!a || !b) return false;
  const edges = new Set(a.points.map((_, i) => segmentKey(a.points, i)));
  return b.points.some((p, i) => {
    const next = b.points[(i + 1) % b.points.length];
    return (
      Math.hypot(p[0] - next[0], p[1] - next[1]) > 0.35 &&
      edges.has(segmentKey(b.points, i))
    );
  });
}
for (const { id, entranceId } of campusDirectory) {
  if (!entranceId) continue;
  const graph = read("routing/" + id);
  // Corridor approaches cannot establish a shared, measured door.
  if (graph.status === "schematic") continue;
  const byNode = new Map(graph.nodes.map((n) => [n.id, n.areaId]));
  const linked = new Set();
  for (const edge of graph.edges) {
    if (!edge.eligible) continue;
    const a = byNode.get(edge.from),
      b = byNode.get(edge.to);
    if (a !== b) {
      linked.add(a);
      linked.add(b);
    }
  }
  const doors = new Set(
    graph.nodes.filter((n) => n.kind === "door").map((n) => n.areaId),
  );
  const numbered = all.filter(
    (r) => r.campusId === id && r.kind === "room" && /\d/u.test(r.label),
  );
  const groups = Object.groupBy(numbered, (r) =>
    JSON.stringify([r.floorId, r.building, r.label]),
  );
  const plans = new Map();
  function polygon(room) {
    if (!plans.has(room.floorId))
      plans.set(
        room.floorId,
        new Map(
          read("campuses/" + id + "/" + room.floorId).polygons.map((p) => [
            p.id,
            p,
          ]),
        ),
      );
    return plans.get(room.floorId).get(room.id);
  }
  for (const records of Object.values(groups)) {
    if (records.length < 2) continue;
    const entries = records.filter((r) => doors.has(r.id));
    if (entries.length !== 1) continue;
    const [entry] = entries;
    const candidates = records.filter(
      (r) =>
        r !== entry &&
        graph.rooms[r.id] &&
        !linked.has(r.id) &&
        sharedWall(polygon(r), polygon(entry)),
    );
    if (!candidates.length) continue;
    const route = findRoute(graph, entranceId, entry.id);
    if (
      !route.ok ||
      route.partial ||
      route.end?.roomId !== entry.id ||
      route.nodes.at(-1)?.kind !== "door"
    )
      continue;
    index.push([entry.label, entry.id, ...candidates.map((r) => r.id).sort()]);
  }

  // Give only genuinely ambiguous choices a stable index and, where possible,
  // an adjacent destination reached through an eligible horizontal passage.
  const suppressed = new Set(index.flatMap(([, , ...other]) => other));
  const remaining = Object.values(groups)
    .map((rs) => rs.filter((p) => !suppressed.has(p.id)))
    .filter((rs) => rs.length > 1);
  const numberedDoorIds = new Set(remaining.flat().map((p) => p.id));
  const hints = buildPlaceLandmarks(graph, all, {
    maxDistance: 15,
    numberedDoorIds,
  });
  for (const rs of remaining) {
    rs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    rs.forEach((p, i) => {
      const hint = hints.get(p.id);
      alternatives[p.id] = [
        p.label,
        i + 1,
        rs.length,
        doors.has(p.id),
        ...(hint
          ? [hint.label, Math.max(1, Math.round(hint.distanceMeters))]
          : []),
      ];
    });
  }
}
const hintsFile = new URL(
  "../src/data/numbered-room-hints.json",
  import.meta.url,
);
if (process.argv.includes("--check")) {
  if (
    JSON.stringify(JSON.parse(readFileSync(hintsFile, "utf8"))) !==
    JSON.stringify(alternatives)
  )
    throw new Error("Refresh numbered-room-hints.json");
} else writeFileSync(hintsFile, JSON.stringify(alternatives, null, 2) + "\n");
console.log(
  Object.keys(alternatives).length,
  "places with alternatives,",
  Object.values(alternatives).filter((a) => a.length === 6).length,
  "with horizontal landmarks",
);
const output = new URL("../src/data/numbered-room-parts.json", import.meta.url);
const result = JSON.stringify(index);
if (process.argv.includes("--check")) {
  if (JSON.stringify(JSON.parse(readFileSync(output, "utf8"))) !== result)
    throw new Error(
      "Refresh numbered-room-parts.json after reviewing changed plans",
    );
} else writeFileSync(output, JSON.stringify(index, null, 2) + "\n");
console.log(
  index.length,
  "door-bearing destinations,",
  index.reduce((sum, row) => sum + row.length - 2, 0),
  "other parts",
);
