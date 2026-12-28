// A display hint may measure from a known landing to a numbered door on
// the same floor. It must not turn a staircase into part of a nearby wing.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { buildPlaceLandmarks } from "../src/data/place-location.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { withCampusAccess } from "../src/data/routing.js";
import { getFloorMarkers } from "../src/data/utils.js";

function read(name) {
  return JSON.parse(
    readFileSync(new URL("../public/data/" + name + ".json", import.meta.url)),
  );
}
export function deriveStairHints() {
  const hints = {};
  const index = read("search-index");
  for (const campus of read("manifest").campuses) {
    if (!["v-86", "s-20"].includes(campus.id)) continue;
    const graph = withCampusAccess(read("routing/" + campus.id));
    if (graph.units !== "meters" || graph.campusId !== campus.id)
      throw new Error("Missing metric graph for " + campus.id);
    const markers = campus.floors
      .flatMap((f) =>
        getFloorMarkers(read("campuses/" + campus.id + "/" + f.id)),
      )
      .filter((m) => m.kind === "stairs" && m.targets.length);
    const stairPortals = new Map(
      markers.map((marker) => [
        marker.id,
        (stairEndpointCandidates(graph, marker) || []).map((p) => p.nodeId),
      ]),
    );
    if (stairPortals.size !== markers.length)
      throw new Error("Duplicate landing in " + campus.id);
    const near = buildPlaceLandmarks(graph, [...index, ...markers], {
      maxDistance: 20,
      stairPortals,
    });
    for (const [id, h] of near)
      hints[id] = [
        h.floorId,
        h.label,
        Math.max(1, Math.round(h.distanceMeters)),
      ];
  }
  return hints;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const hints = deriveStairHints();
  const target = new URL("../src/data/stair-landmarks.json", import.meta.url);
  if (process.argv.includes("--check")) {
    if (
      JSON.stringify(JSON.parse(readFileSync(target))) !== JSON.stringify(hints)
    )
      throw new Error(
        "Stair landmarks are stale. Run node scripts/build-stair-landmarks.mjs",
      );
  } else writeFileSync(target, JSON.stringify(hints, null, 2) + "\n");
  console.log(Object.keys(hints).length, "numbered doors near stair landings");
}
