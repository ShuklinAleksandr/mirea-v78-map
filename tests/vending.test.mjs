import { withPublicStops } from "../src/data/hall-stops.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  vendingStops as allStops,
  cyberVending,
  vendingStop,
} from "../src/data/vending.js";
import { foodGuide } from "../src/data/area-guides.js";
import {
  findPlaces,
  categoryForPlaceQuery,
  vendingQuery,
} from "../src/data/place-search.js";
import { pointInLocationPolygon } from "../src/location.js";
import { placeLocation, placeDescription } from "../src/data/place-location.js";
import { manualPlaceLocation } from "../src/data/user-location.js";
import { rankNearbyPlaces } from "../src/data/nearby-places.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { vendingFocus } from "../src/map/vending-machine.js";

const read = (file) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + file + ".json", import.meta.url),
      "utf8",
    ),
  );
const graph = read("routing/v-86");
const floor = read("campuses/v-86/v-86-floor1");
const entrance = "v-86--floor-3--2ni";
const vendingStops = allStops.filter((v) => v.campusId === graph.campusId);
const [k, l] = vendingStops;
const records = [
  ...read("search-index").filter((r) => r.campusId === "v-86"),
  ...vendingStops,
];

test("Food shows all photographed stops while requests for one type are specific", () => {
  assert.equal(findPlaces(records, { query: "еда" }).length, 3);
  assert.equal(findPlaces(records, { category: "cafeteria" }).length, 3);
  for (const query of [
    "автоматы",
    "Автомат с едой",
    "где автоматы с кофе рядом?",
    "Вендинговые автоматы",
    "снековый автомат",
    "ПОКАЖИ МНЕ ВЕНДИНГ",
    "снэки",
    "кофейные автоматы",
    "кофеавтомат",
    "vending machines",
    "автоматы с напитками",
    "ближайший автомат",
  ]) {
    assert.equal(categoryForPlaceQuery(query), "cafeteria", query);
    assert.deepEqual(
      new Set(findPlaces(records, { query })),
      new Set(vendingStops),
      query,
    );
  }
  for (const query of ["кафе", "столовая", "Где ближайший буфет?"])
    assert.deepEqual(
      findPlaces(records, { query }).map((r) => r.kind),
      ["cafeteria"],
    );
  for (const query of [
    "кафедра",
    "кофе",
    "банкомат",
    "автоматизация",
    "на автомате",
  ])
    assert.equal(vendingQuery(query), false, query);
  assert.equal(vendingStop("v-78-vending-l"), undefined);
  for (const query of ["банкомат", "банкоматы", "ATM"])
    assert.deepEqual(findPlaces(records, { query }), [], query);
  assert.deepEqual(
    findPlaces(records, { query: "автоматы у банкомата" }).map((r) => r.id),
    ["v-86-vending-l"],
  );
  assert.deepEqual(
    findPlaces(records, { query: "автоматы", category: "medical" }),
    [],
  );
});

test("Food references without a measured location can only open a general area", () => {
  assert.equal(foodGuide("s-20"), null);
  assert.equal(foodGuide("v-86", { vending: true }), null);
  assert.equal(foodGuide("v-78", { vending: true }).areas[0].level, 1);
  for (const [id, opts] of [
    ["v-78", { brand: true }],
    ["mp-1", {}],
  ]) {
    const { areas } = foodGuide(id, opts);
    assert.deepEqual(
      areas.map((a) => a.level),
      id === "v-78" ? [1, 2, 1] : [1, 2],
    );
    for (const area of areas) {
      assert.equal(area.id, undefined);
      assert.equal(area.center, undefined);
      assert.ok(area.bounds.every(Number.isFinite));
    }
  }
});

test("Both cabinet banks and their approach points are in the photographed corridor", () => {
  for (const stop of vendingStops) {
    const poly = floor.polygons.find((p) => p.id === stop.approach.area);
    assert.equal(stop.floorId, floor.id);
    for (const point of [stop.center, stop.machine])
      assert.ok(pointInLocationPolygon(point, poly));
    assert.equal(placeLocation(stop, floor).physicalLevel, 1);
    assert.match(placeLocation(stop, floor).landmark, /примерно/);
    assert.match(placeDescription(stop), /коридоре/);
  }
});

test("vending close-ups face the controls and keep both the bank and walking point in frame", () => {
  for (const stop of allStops) {
    const {
      bounds: [left, near, right, far],
      direction: [x, , z],
    } = vendingFocus(stop);
    const { machineAngle, center, machine } = stop;
    const c = Math.cos(machineAngle),
      s = Math.sin(machineAngle);
    assert.ok((s * x + c * z) / Math.hypot(x, z) > 0.9, stop.id);
    for (const [point, margin] of [
      [center, 0.6],
      [machine, 1.1],
    ]) {
      assert.ok(
        point[0] - left >= margin && right - point[0] >= margin,
        stop.id,
      );
      assert.ok(point[1] - near >= margin && far - point[1] >= margin, stop.id);
    }
    // The displayed footprints must not span a doorway or cut through a wall.
    const floor = read(`campuses/${stop.campusId}/${stop.floorId}`);
    const poly = floor.polygons.find((p) => p.id === stop.approach.area);
    for (const u of [-0.95, 0, 0.95])
      for (const v of [-0.34, 0.45])
        assert.ok(
          pointInLocationPolygon(
            [machine[0] + u * c + v * s, machine[1] - u * s + v * c],
            poly,
          ),
          stop.id,
        );
  }
});

test("The added approach preserves the source distance, geometry and original graph", () => {
  const before = JSON.stringify(graph);
  const extended = withPublicStops(graph);
  assert.equal(extended.rooms[l.id].nodeId, l.approach.node);
  assert.equal(extended.nodes.length, graph.nodes.length + 1);
  const edges = extended.edges.slice(graph.edges.length);
  const source = graph.edges.find((e) => e.id === k.approach.edge);
  assert.equal(edges.length, 2);
  assert.equal(edges[0].from, source.from);
  assert.equal(edges[1].to, source.to);
  assert.equal(edges[0].to, extended.rooms[k.id].nodeId);
  assert.equal(edges[1].from, edges[0].to);
  for (const key of ["distanceMeters", "cost"])
    assert.equal(edges[0][key] + edges[1][key], source[key]);
  for (const edge of edges) {
    assert.equal(edge.originalSourceEdgeId, source.id);
    assert.equal(edge.ephemeral, true);
    assert.equal(edge.eligible, true);
  }
  assert.equal(JSON.stringify(graph), before);
});

test("Changed, blocked or one-way source corridors never acquire a new approach", () => {
  for (const source of [
    { ...graph, source: {} },
    { ...graph, campusId: "s-20" },
    ...[
      { eligible: false },
      { bidirectional: false },
      { kind: "door" },
      { cost: NaN },
      { ephemeral: true },
    ].map((changes) => ({
      ...graph,
      edges: graph.edges.map((e) =>
        e.id === k.approach.edge ? { ...e, ...changes } : e,
      ),
    })),
    {
      ...graph,
      nodes: graph.nodes.map((n) =>
        n.areaId === k.approach.area ? { ...n, position: [0, 0] } : n,
      ),
    },
  ])
    assert.equal(withPublicStops(source).rooms[k.id], undefined);
  const route = findIRouteOptions(graph, entrance, k, {
    blockedEdgeIds: [k.approach.edge],
  });
  assert.equal(route.code, "endpoint-unavailable");
  assert.equal(
    withPublicStops({
      ...graph,
      nodes: graph.nodes.filter((n) => n.id !== l.approach.node),
    }).rooms[l.id],
    undefined,
  );
});

test("V-86 routes work in all six directions and point at a corridor, never a room entrance", () => {
  const endpoints = [entrance, k, l];
  for (const from of endpoints)
    for (const to of endpoints) {
      if (from === to) continue;
      const route = findIRouteOptions(graph, from, to);
      assert.ok(route.ok, route.message);
      for (const [point, place] of [
        [route.start, from],
        [route.end, to],
      ])
        if (place.kind === "vending") {
          assert.equal(point.endpointKind, "vending");
          assert.equal(point.roomId, place.id);
          assert.ok(
            Math.hypot(...point.point.map((v, i) => v - place.center[i])) <
              1e-5,
          );
        }
      if (to.kind === "vending")
        assert.match(route.steps.at(-1).text, /ориентир в коридоре/);
      const reverse = findIRouteOptions(graph, to, from);
      assert.ok(
        Math.abs(reverse.distanceMeters - route.distanceMeters) < 0.00001,
      );
    }
});

test("Current point on either half of the same edge does not detour to its end", () => {
  for (const offset of [0, 0.5, -5.5]) {
    const position = {
      ...manualPlaceLocation(k, floor, "v-86"),
      placeId: null,
      point: [k.center[0], k.center[1] + offset],
    };
    const start = makeCurrentRouteEndpoint(position).endpoint;
    for (const [a, b] of [
      [start, k],
      [k, start],
    ]) {
      const route = findIRouteOptions(graph, a, b, { floors: [floor] });
      assert.ok(route.ok, route.message);
      assert.ok(Math.abs(route.distanceMeters - Math.abs(offset)) < 0.025);
      assert.ok(
        route.edges.some((e) => e.originalSourceEdgeId === k.approach.edge),
      );
    }
  }
});

test("Nearby results use the same path distances as a route to either bank", () => {
  for (const origin of vendingStops) {
    const position = manualPlaceLocation(origin, floor, "v-86");
    const rank = rankNearbyPlaces(vendingStops, {
      position,
      graph,
      sourceFloor: floor,
      interfaceMode: "next",
    });
    assert.equal(rank.mode, "routes");
    assert.equal(rank.nearest.room.id, origin.id);
    assert.equal(rank.items[0].distanceMeters, 0);
    const other = rank.items[1];
    const route = findIRouteOptions(graph, origin, other.room);
    assert.ok(Math.abs(route.distanceMeters - other.distanceMeters) < 0.00001);
  }
});

test("В-78 food and vending include the И hall, never a new passage", () => {
  const source = read("routing/v-78");
  const first = read("campuses/v-78/v-78-floor1");
  const places = [...read("search-index"), ...allStops].filter(
    (p) => p.campusId === "v-78",
  );
  for (const query of [
    "автоматы",
    "вендинг",
    "автомат с едой",
    "автоматы в холле и",
  ]) {
    assert.deepEqual(
      findPlaces(places, { query }).map((p) => p.id),
      [cyberVending.id],
      query,
    );
  }
  assert.ok(
    findPlaces(places, { category: "cafeteria" }).some(
      (p) => p.id === cyberVending.id,
    ),
  );
  assert.deepEqual(findPlaces(places, { query: "бильярд" }), []);
  const poly = first.polygons.find((p) => p.id === cyberVending.approach.area);
  for (const point of [cyberVending.center, cyberVending.machine])
    assert.ok(pointInLocationPolygon(point, poly));
  assert.match(placeLocation(cyberVending, first).landmark, /примерно/);
  assert.match(placeDescription(cyberVending), /могли переставить/);
  const resolved = withPublicStops(source);
  assert.equal(
    resolved.rooms[cyberVending.id].nodeId,
    cyberVending.approach.node,
  );
  // The new ATM stop splits a corridor on level 2 only. The vending
  // landmark must still use its unmodified public waypoint on level 1.
  const groundNodes = new Set(
    source.nodes.filter((n) => n.floorId === first.id).map((n) => n.id),
  );
  const groundEdge = (e) => groundNodes.has(e.from) || groundNodes.has(e.to);
  assert.deepEqual(
    resolved.nodes.filter((n) => n.floorId === first.id),
    source.nodes.filter((n) => n.floorId === first.id),
  );
  assert.deepEqual(
    resolved.edges.filter(groundEdge),
    source.edges.filter(groundEdge),
  );
  assert.equal(resolved.rooms[k.id], undefined);
  assert.equal(
    withPublicStops({ ...source, source: {} }).rooms[cyberVending.id],
    undefined,
  );
  assert.equal(
    withPublicStops({
      ...source,
      nodes: source.nodes.map((n) =>
        n.id === cyberVending.approach.node ? { ...n, position: [0, 0] } : n,
      ),
    }).rooms[cyberVending.id],
    undefined,
  );
});

test("Routes to the И vending hall use its public waypoint on either approach", () => {
  const source = read("routing/v-78");
  const first = read("campuses/v-78/v-78-floor1");
  const main = "v-78--floor-2--9yb",
    club = "v-78--floor-1--6h2";
  for (const target of [cyberVending, cyberVending.id]) {
    const result = findIRouteOptions(source, main, target);
    assert.equal(result.ok, true);
    assert.deepEqual(
      result.routeOptions.map((option) => option.id),
      ["library", "street"],
    );
    for (const { route } of result.routeOptions) {
      assert.equal(route.end.roomId, cyberVending.id);
      assert.equal(route.end.endpointKind, "vending");
      assert.deepEqual(route.end.point, cyberVending.center);
      assert.match(route.steps.at(-1).text, /ориентир/);
    }
    const back = findIRouteOptions(source, target, main);
    assert.equal(back.ok, true);
    assert.deepEqual(back.start.point, cyberVending.center);
    assert.equal(findIRouteOptions(source, target, target).code, "same-place");
  }
  const from = read("search-index").find((p) => p.id === club);
  const rank = rankNearbyPlaces([cyberVending], {
    position: manualPlaceLocation(from, first, "v-78"),
    graph: source,
    sourceFloor: first,
    interfaceMode: "next",
  });
  const route = findIRouteOptions(source, club, cyberVending);
  assert.equal(rank.mode, "routes");
  assert.ok(
    Math.abs(route.distanceMeters - rank.items[0].distanceMeters) < 0.00001,
  );
});
