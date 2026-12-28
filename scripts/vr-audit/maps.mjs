// Snapshot the geometry that is actually displayed and routed. Never edit public/data here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { hallWalkingNodes } from "../../src/data/v78-hall-clearance.js";
import { frameReturns } from "../../src/map/frame-returns.js";
import { sharedDoorFrames } from "../../src/data/shared-openings.js";
import { cafeFront } from "../../src/data/v78-first-floor.js";
import { withCampusAccess } from "../../src/data/routing.js";
import {
  withPirogovskayaPlan,
  withPirogovskayaPlaces,
} from "../../src/data/pirogovskaya-navigation.js";
import { getObservedFloorView } from "../../src/map/hall-adjacency.js";
import { withSportsPassageFloors } from "../../src/data/sports-passage.js";
import { withSportsComplexGraph } from "../../src/data/sports-complex.js";
import {
  withLibraryPassageGraph,
  withLibraryPassageFloor,
} from "../../src/data/library-passage.js";
import { tHallListing } from "../../src/data/t-corridor.js";
import { withG309Search } from "../../src/data/g309.js";
import { facilityDestinations } from "../../src/data/entrance-hints.js";
import { getStairBlockedEdges } from "../../src/data/stair-partition-routing.js";
import { getSurveyBlockedEdges } from "../../src/data/survey-routing.js";
import {
  getStairDisplayCutouts,
  mappedStairLayouts,
  withConfirmedStairSearch,
} from "../../src/map/stairs.js";
export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
export const cache = path.join(root, ".native-build", "vr-audit");
export const read = (filename) =>
  JSON.parse(fs.readFileSync(path.resolve(root, filename), "utf8"));
export const campuses = read("public/data/manifest.json").campuses.map(
  (c) => c.id,
);

export function load(campus) {
  const source = read("public/data/routing/" + campus + ".json");
  const rawFloors = Object.keys(source.floors).map((id) =>
    read("public/data/campuses/" + campus + "/" + id + ".json"),
  );
  const graph = withSportsComplexGraph(
    withLibraryPassageGraph(withCampusAccess(source)),
  );
  const floors = withSportsPassageFloors(
    rawFloors.map(withPirogovskayaPlan).map(getObservedFloorView),
  ).map(withLibraryPassageFloor);
  const listings = withPirogovskayaPlaces(read("public/data/search-index.json"))
    .filter((row) => row.campusId === campus)
    .map((p) => tHallListing(p));
  const places = withConfirmedStairSearch(
    facilityDestinations(withG309Search(listings, floors), floors),
    floors,
  );
  const blocked = new Set([
    ...getStairBlockedEdges(graph),
    ...getSurveyBlockedEdges(graph),
  ]);
  return { source, rawFloors, graph, floors, places, blocked };
}

function snapshot(campus, directory) {
  const { graph, floors, places, blocked } = load(campus);
  const maps = floors.map((floor) => {
    const { walls, doors } = frameReturns(floor.walls, floor.doors, floor.id);
    return {
      ...floor,
      displayOpenings: sharedDoorFrames(walls, doors),
      frameWalls: walls === floor.walls ? undefined : walls,
      cutouts: getStairDisplayCutouts(floor),
      displays: mappedStairLayouts(floor).filter(
        ({ marker }) => marker.kind === "stairs",
      ),
    };
  });
  const edges = graph.edges.filter((e) => e.eligible && !blocked.has(e.id));
  const vertical = edges.filter((e) => e.kind === "stairs");
  const landings = maps.flatMap((f) => f.displays);
  console.log(
    campus,
    graph.nodes.length,
    edges.length,
    vertical.length,
    landings.length,
    "symbols,",
    landings.filter((r) => r.layout).length,
    "layouts",
  );
  // Preserve the graph and independently audit its adjusted, walkable
  // centreline as drawn before the optional route simplification.
  const walk = Object.fromEntries(
    hallWalkingNodes(graph, graph.nodes)
      .filter((node, i) => node !== graph.nodes[i])
      .map((n) => [n.id, n.position]),
  );
  const openFronts = maps.find(
    (f) => f.id === "v-78-floor1" && f.firstFloorPassages,
  )
    ? { "unifood-a-front": cafeFront }
    : {};
  fs.writeFileSync(
    path.join(directory, campus + ".json"),
    JSON.stringify({
      graph,
      maps,
      places,
      walk,
      openFronts,
      blocked: [...blocked],
    }),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const directory = path.join(cache, "effective");
  fs.mkdirSync(directory, { recursive: true });
  for (const campus of campuses) snapshot(campus, directory);
}
