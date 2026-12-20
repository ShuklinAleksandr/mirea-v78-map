import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  lowerHallStops,
  withPublicStops,
  publicStops,
} from "../src/data/hall-stops.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { placeLocation } from "../src/data/place-location.js";
import { findPlaces } from "../src/data/place-search.js";
import { rankGraphPlaces } from "../src/data/nearby-places.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import {
  partialRouteInfo,
  routeEstimateLabel,
  routePreviewInfo,
} from "../src/ui/next-route.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const graph = read("routing/v-86");
const floors = Object.keys(graph.floors).map((id) =>
  read("campuses/v-86/" + id),
);
const plan = floors.find((f) => f.id === "v-86-floor0");
const records = [...read("search-index"), ...publicStops].filter(
  (p) => p.campusId === "v-86",
);
const entrance = records.find((p) => p.kind === "entrance");
const [buffet, coats, piano] = lowerHallStops;
const route = (from, to) =>
  withCheckpointCues(
    findIRouteOptions(graph, from, to, { floors, walkingFloors: floors }),
    graph,
    floors,
  );

test("В-86 distinguishes the buffet, coat check, piano and vending machines in one hall search", () => {
  assert.equal(
    findPlaces(records, { query: "буфет", floorId: "v-86-floor1" })[0],
    buffet,
  );
  for (const [query, target] of [
    ["гардероб", coats],
    ["сдать одежду", coats],
    ["фортепиано", piano],
    ["настольный теннис", piano],
    ["пинг понг", piano],
    ["зона отдыха", piano],
  ]) {
    assert.deepEqual(findPlaces(records, { query }), [target], query);
  }
  assert.deepEqual(findPlaces(records, { category: "cloakroom" }), [coats]);
  const food = findPlaces(records, { category: "cafeteria" });
  assert.equal(food.length, 4);
  assert.deepEqual(
    food.filter((p) => p.level === 0),
    [buffet],
  );
  assert.equal(food.filter((p) => p.kind === "vending").length, 2);
  assert.ok(food.some((p) => p.label === "Столовая"));
  for (const item of lowerHallStops) {
    const location = placeLocation(item, plan);
    assert.equal(location.physicalLevel, 0);
    assert.equal(location.locationEvidence.type, "campus-photo");
    assert.match(location.summary, /Нижний холл · уровень 0/);
    assert.match(location.landmark, /примерно/);
  }
});

test("The lower hall binds only to existing public waypoints on a matching floor", () => {
  // The snack machines on the other floor can still be resolved separately.
  const source = {
    ...graph,
    source: {
      geometrySha256: { [plan.id]: graph.source.geometrySha256[plan.id] },
    },
  };
  const attached = withPublicStops(source);
  assert.equal(attached.nodes, graph.nodes);
  assert.equal(attached.edges, graph.edges);
  for (const item of lowerHallStops) {
    const id = attached.rooms[item.id].nodeId;
    assert.equal(attached.rooms[item.id].physicalLevel, 0);
    const anchor = graph.nodes.find((n) => n.id === id);
    assert.equal(anchor.areaId, item.approach.area);
    assert.equal(anchor.kind, "waypoint");
    assert.deepEqual(anchor.position, item.center);
    assert.equal(graph.rooms[item.id], undefined);
    assert.equal(
      withPublicStops({
        ...graph,
        nodes: graph.nodes.map((n) =>
          n === anchor ? { ...n, position: [0, 0] } : n,
        ),
      }).rooms[item.id],
      undefined,
    );
    assert.equal(
      withPublicStops({
        ...graph,
        source: { geometrySha256: { [plan.id]: "changed" } },
      }).rooms[item.id],
      undefined,
    );
  }
  const rank = rankGraphPlaces(
    lowerHallStops,
    { placeId: entrance.id, campusId: "v-86", floorId: entrance.floorId },
    attached,
    floors,
  );
  assert.ok(
    rank.items.every(
      (item) =>
        item.distanceKind === "landmark" &&
        !item.reachable &&
        item.cost === null,
    ),
  );
});

test("Only the stairs between the entrance and lower hall use their names, in both directions", () => {
  const down = route(entrance, buffet);
  assert.equal(down.transitions[0].mapLabel, "↓ Нижний холл");
  assert.equal(down.transitions[0].arrivalLabel, "Из главного вестибюля");
  assert.match(down.steps[1].text, /в нижний холл · уровень 0/);
  const up = route(coats, entrance);
  assert.equal(up.transitions[0].arrivalLabel, "Из нижнего холла");
  assert.match(up.steps[1].text, /у главного входа · уровень 1/);
  assert.equal(up.steps.at(-1).text, "Конец пути · Главный вход");
  const other = route(
    piano,
    records.find((r) => r.kind === "vending"),
  );
  assert.notEqual(
    other.transitions[0].sourceEdgeId,
    up.transitions[0].sourceEdgeId,
  );
  assert.equal(other.transitions[0].arrivalLabel, "С уровня 0");
  assert.doesNotMatch(other.transitions[0].label, /вестибюл|главного входа/);
});

test("Both directions and trips within the hall end at a landmark without reporting a surveyed door", () => {
  const places = [
    ...lowerHallStops,
    entrance,
    ...records.filter((r) => r.kind === "vending"),
  ];
  for (const from of places)
    for (const to of places) {
      if (
        from === to ||
        (!lowerHallStops.includes(from) && !lowerHallStops.includes(to))
      )
        continue;
      const r = route(from, to);
      assert.ok(r.ok && r.partial, from.label + " → " + to.label);
      assert.equal(r.steps.length >= 2, true);
      assert.doesNotMatch(
        JSON.stringify(routePreviewInfo(r)),
        /undefined|до двери|0 этаж/,
      );
      if (lowerHallStops.includes(from)) {
        assert.equal(r.firstLeg.kind, "hall-landmark");
        assert.equal(r.firstLeg.geometryAvailable, false);
        assert.deepEqual(r.start.point, from.center);
        assert.equal(r.steps[0].text, from.startCue);
      }
      if (lowerHallStops.includes(to)) {
        assert.equal(r.lastLeg.kind, "hall-landmark");
        assert.equal(r.lastLeg.geometryAvailable, false);
        assert.deepEqual(r.end.point, to.center);
        assert.equal(r.steps.at(-1).kind, "manual-entry");
        assert.equal(r.steps.at(-1).text, to.directions);
        assert.equal(partialRouteInfo(r).note, to.directions);
        assert.match(routeEstimateLabel(r), /до нижнего холла/iu);
      }
    }
});

// Check the presentation model against the actual routed lines. Substituting
// just its origin graph misses diagonal shortcuts through the table tops.
test("В-86 lower-hall furnishings do not straddle the shown routes or the source walkways", () => {
  const area = buffet.approach.area;
  const hall = createCampusInterior({
    ...plan,
    polygons: plan.polygons.filter((p) => p.id === area),
    doors: [],
    walls: [],
  });
  hall.updateMatrixWorld(true);
  const matrix = new THREE.Matrix4(),
    boxes = [];
  hall.traverse((obj) => {
    if (!obj.isInstancedMesh || obj.name === "Тени у пола") return;
    obj.geometry.computeBoundingBox();
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, matrix);
      const box = obj.geometry.boundingBox
        .clone()
        .applyMatrix4(matrix.premultiply(obj.matrixWorld));
      if (box.min.y > 2.2) continue;
      box.min.y = -1;
      box.max.y = 3;
      boxes.push(box);
    }
  });
  assert.ok(boxes.length > 250);
  const spans = new Set();
  const add = (a, b) => {
    if (
      a.floorId !== plan.id ||
      b.floorId !== plan.id ||
      (a.areaId !== area && b.areaId !== area)
    )
      return;
    spans.add(JSON.stringify([a.position, b.position].sort()));
  };
  const lookup = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const edge of graph.edges)
    if (edge.eligible) add(lookup.get(edge.from), lookup.get(edge.to));
  // Door on the opposite side of the hall and the central staircase.
  for (const from of [entrance, "v-86--floor-0--gr", ...lowerHallStops])
    for (const to of [...lowerHallStops, "v-86--floor-0--gr", entrance]) {
      if (from === to) continue;
      const path = route(from, to);
      assert.ok(path.ok);
      for (const segment of path.segments)
        for (let k = 1; k < segment.nodes.length; k++)
          add(segment.nodes[k - 1], segment.nodes[k]);
    }
  for (const value of spans) {
    const [a, b] = JSON.parse(value).map(
      ([x, z]) => new THREE.Vector3(x, 0, z),
    );
    const ray = new THREE.Ray(a, b.clone().sub(a).normalize());
    const hit = new THREE.Vector3();
    const length = a.distanceTo(b);
    for (const box of boxes) {
      if (
        box.containsPoint(a) ||
        box.containsPoint(b) ||
        (ray.intersectBox(box, hit) && hit.distanceTo(a) <= length)
      )
        assert.fail(value + " crosses " + JSON.stringify(box));
    }
  }
});
