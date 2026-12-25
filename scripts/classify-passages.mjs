// Derive a small display index without downloading the route graph on page load.
// The indoor plans also call store rooms "unclassified". Use only areas with
// a public walking path and at least two distinct neighbours on that floor.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { withLectureAccess } from "../src/data/lecture-entrances.js";
import { withG309Access } from "../src/data/g309.js";
import { getStairBlockedEdges } from "../src/data/stair-partition-routing.js";
import { getSurveyBlockedEdges } from "../src/data/survey-routing.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";

const read = (path) =>
  JSON.parse(
    readFileSync(new URL("../public" + path, import.meta.url), "utf8"),
  );

export function passageAreas() {
  const result = {};
  for (const campus of read("/data/manifest.json").campuses) {
    const graph = withG309Access(
      withLectureAccess(read("/data/routing/" + campus.id + ".json")),
    );
    if (graph.status !== "source-graph") continue;
    const blocked = new Set([
      ...getStairBlockedEdges(graph),
      ...getSurveyBlockedEdges(graph),
    ]);
    const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
    const regions = new Map();
    for (const edge of graph.edges) {
      if (
        !edge.eligible ||
        blocked.has(edge.id) ||
        !["corridor", "door"].includes(edge.kind)
      )
        continue;
      const a = nodes.get(edge.from),
        b = nodes.get(edge.to);
      if (!a || !b || !a.areaId || !b.areaId || a.floorId !== b.floorId)
        continue;
      for (const [from, to] of [
        [a, b],
        [b, a],
      ]) {
        const area = from.areaId;
        if (!regions.has(area))
          regions.set(area, { links: new Set(), path: new Set() });
        const region = regions.get(area);
        if (to.areaId !== area) region.links.add(to.areaId);
        else if (from.kind === "waypoint") region.path.add(from.id);
      }
    }
    for (const { url } of campus.floors) {
      const floor = read(url);
      const ids = [];
      for (const polygon of floor.polygons) {
        const area = regions.get(polygon.id);
        if (
          polygon.roomId ||
          polygon.label ||
          area?.links.size < 2 ||
          !area ||
          area.path.size < 2 ||
          presentPlaceIdentity(polygon, floor).kind !== "unclassified"
        )
          continue;
        const prefix = floor.id + "-area-";
        if (!polygon.id.startsWith(prefix)) continue;
        const index = Number(polygon.id.slice(prefix.length));
        if (Number.isInteger(index)) ids.push(index);
      }
      if (ids.length) result[floor.id] = ids.sort((a, b) => a - b);
    }
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(
    new URL("../src/data/passage-areas.json", import.meta.url),
    JSON.stringify(passageAreas()) + "\n",
  );
