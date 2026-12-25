import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  hallAtms,
  lowerHallStops,
  withPublicStops,
  publicStops,
} from "../src/data/hall-stops.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import {
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { pointInLocationPolygon } from "../src/location.js";
import { findPlaces } from "../src/data/place-search.js";
import { rankGraphPlaces } from "../src/data/nearby-places.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { getSurveyBlockedEdges } from "../src/data/survey-routing.js";
import { cafeteriaFront } from "../src/map/v78-cafeteria.js";
import { seatingColumns } from "../src/map/v78-foyer.js";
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
test("В-78 keeps the cafeteria name, recognises its sign and locates only the photographed ATMs", () => {
  const all = [...read("search-index"), ...publicStops]
    .filter((p) => p.campusId === "v-78")
    .map((p) => presentPlaceIdentity(p));
  for (const query of [
    "банкомат",
    "ATM",
    "ВТБ",
    "Сбер",
    "Сбербанк",
    "банкоматы рядом",
    "Банкомат ВТБ",
  ]) {
    assert.deepEqual(findPlaces(all, { query }), [hallAtms], query);
  }
  for (const query of ["Unifood", "Юнифуд", "Унифуд"]) {
    const r = findPlaces(all, { query });
    assert.deepEqual(r.map((p) => p.id).sort(), [
      "v-78--floor-1--6ap",
      "v-78--floor-2--9y7",
      "v-78-unifood-i",
    ]);
    assert.equal(
      r.find((p) => p.id === "v-78--floor-2--9y7").label,
      "Столовая",
    );
  }
  assert.ok(!findPlaces(all, { category: "cafeteria" }).includes(hallAtms));
  assert.deepEqual(findPlaces(records, { query: "банкомат" }), []);
  const floor = getObservedFloorView(read("campuses/v-78/v-78-floor2"));
  const hall = floor.polygons.find((r) => r.id === hallAtms.approach.area);
  for (const p of [hallAtms.machine, hallAtms.center])
    assert.ok(pointInLocationPolygon(p, hall));
  assert.equal(placeLocation(hallAtms, floor).summary, "Главный холл · 2 этаж");
});

test("В-78 hall seating and cafeteria furniture leave the active walking lines clear", () => {
  const graph = withPublicStops(read("routing/v-78"));
  const blocked = getSurveyBlockedEdges(graph);
  const positions = new Map(
    graph.nodes
      .filter((n) => n.floorId === hallAtms.floorId)
      .map(({ id, position: [x, z] }) => [id, new THREE.Vector3(x, 0, z)]),
  );
  const segments = graph.edges
    .filter(
      (e) =>
        e.eligible &&
        !blocked.has(e.id) &&
        positions.has(e.from) &&
        positions.has(e.to),
    )
    .map((e) => new THREE.Line3(positions.get(e.from), positions.get(e.to)))
    .filter((s) => s.distanceSq() > 0);
  assert.ok(segments.length > 100);
  const point = new THREE.Vector3();
  function check(x, z, radius) {
    const center = new THREE.Vector3(x, 0, z);
    for (const segment of segments) {
      segment.closestPointToPoint(center, true, point);
      assert.ok(
        point.distanceToSquared(center) > radius * radius,
        `walking line crosses the clearance at ${x},${z}`,
      );
    }
  }
  for (const [x, z] of seatingColumns) check(x, z, 1.26);
  let footprints = 0;
  cafeteriaFront({
    box() {},
    beam() {},
    sign() {},
    shade(x, z, w, d) {
      footprints++;
      check(x, z, Math.hypot(w, d) / 2 + 0.15);
    },
  });
  assert.equal(footprints, 23 * 3 + 4 + 3); // tables with pairs of chairs, stools and sofas
});

test("В-78 ATM approach uses only the existing public corridor, in either direction and subject to closures", () => {
  const source = read("routing/v-78"),
    revised = withPublicStops(source),
    { approach, center, id } = hallAtms;
  const added = revised.edges.slice(source.edges.length);
  const original = source.edges.find((e) => e.id === approach.edge);
  assert.equal(revised.nodes.length, source.nodes.length + 1);
  assert.equal(added.length, 2);
  assert.ok(
    added.every((e) => e.originalSourceEdgeId === original.id && e.ephemeral),
  );
  assert.ok(
    Math.abs(
      added[0].distanceMeters +
        added[1].distanceMeters -
        original.distanceMeters,
    ) < 1e-7,
  );
  assert.equal(revised.nodes.at(-1).kind, "waypoint");
  assert.equal(withPublicStops(source, [approach.edge]).rooms[id], undefined);
  assert.equal(withPublicStops({ ...source, source: {} }).rooms[id], undefined);
  assert.equal(
    withPublicStops({
      ...source,
      nodes: source.nodes.map((n) =>
        n.id === approach.corridorEnd ? { ...n, areaId: "other" } : n,
      ),
    }).rooms[id],
    undefined,
  );
  for (const point of [
    "v-78--floor-2--9yb",
    "v-78--floor-2--9yc",
    "v-78--floor-2--9y7",
    "v-78--floor-2--9z2",
    "v-78--floor-2--a05",
  ]) {
    for (const back of [false, true]) {
      const r = findIRouteOptions(
        source,
        ...(back ? [id, point] : [point, id]),
      );
      assert.ok(r.ok && r.partial, point);
      const p = back ? r.start.point : r.end.point;
      assert.ok(Math.hypot(p[0] - center[0], p[1] - center[1]) < 1e-5);
      assert.match(routePreviewInfo(r).summary, /главного холла/);
      assert.equal((back ? r.firstLeg : r.lastLeg).viaLabel, "Главный холл");
    }
  }
});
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
