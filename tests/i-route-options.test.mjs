import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findRoute } from "../src/data/routing.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { E_PATH, E_CLOSED_GATE } from "../src/data/e-path.js";
import { AI_OUTDOOR_PASSAGE } from "../src/data/outdoor-passage.js";
import { LIBRARY_PASSAGE_EDGE_ID } from "../src/data/library-passage.js";

const graph = JSON.parse(
  readFileSync(new URL("../public/data/routing/v-78.json", import.meta.url)),
);
const floors = [0, 1, 2, 3, 4].map((n) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../public/data/campuses/v-78/v-78-floor${n}.json`,
        import.meta.url,
      ),
    ),
  ),
);
const id = (label) =>
  Object.entries(graph.rooms).find(([, room]) => room.label === label)?.[0];
const onStreet = (route) =>
  route.graphNodes.some((node) => node.areaId === AI_OUTDOOR_PASSAGE.id);

test("I routes offer two actual disjoint access choices, preserving the requested indexed origin", () => {
  for (const label of [
    "Главный вход",
    "А-177.1",
    "Г-209",
    "В-301",
    "Б-301",
    "Д-204",
  ]) {
    const from = id(label);
    assert.ok(from, label);
    const result = findIRouteOptions(graph, from, id("И-205-а"), { floors });
    assert.equal(result.ok, true, label);
    assert.deepEqual(
      result.routeOptions?.map((option) => option.id),
      ["library", "street"],
      label,
    );
    const [inside, outside] = result.routeOptions.map((option) => option.route);
    assert.ok(inside.edges.some((edge) => edge.id === LIBRARY_PASSAGE_EDGE_ID));
    assert.equal(onStreet(inside), false, `${label}: indoor route uses street`);
    assert.equal(onStreet(outside), true);
    assert.ok(
      !outside.edges.some((edge) => edge.id === LIBRARY_PASSAGE_EDGE_ID),
    );
    assert.notDeepEqual(
      inside.graphNodes.map((node) => node.id),
      outside.graphNodes.map((node) => node.id),
    );
    for (const route of [inside, outside]) {
      assert.equal(route.end.roomId, id("И-205-а"));
      if (label === "А-177.1") {
        assert.equal(route.requestedOrigin.roomId, from);
        assert.equal(route.firstLeg.geometryAvailable, false);
        assert.equal(route.steps[0].text, "Начните у входа в А-177");
      }
    }
  }
});

test("other destinations keep one path and an Е landmark retains two distinct approaches to И", () => {
  for (const [a, b] of [
    ["И-200", "И-205-а"],
    ["Главный вход", "Г-209"],
  ]) {
    const result = findIRouteOptions(graph, id(a), id(b), { floors });
    assert.equal(result.ok, true);
    assert.equal(result.routeOptions, undefined);
  }
  const e = Object.entries(graph.rooms).find(
    ([, room]) => room.building === "Е" && room.kind === "room",
  );
  assert.ok(e);
  const result = findIRouteOptions(graph, e[0], id("И-205-а"), { floors });
  assert.equal(result.ok, true);
  assert.deepEqual(
    result.routeOptions.map((o) => o.id),
    ["library", "street"],
  );
  for (const { id: option, route } of result.routeOptions) {
    assert.equal(route.firstLeg.kind, "area-landmark");
    assert.equal(route.requestedOrigin.roomId, e[0]);
    assert.equal(route.end.roomId, id("И-205-а"));
    assert.ok(route.graphNodes.some((n) => n.areaId === E_PATH));
    assert.ok(!route.edges.some((e) => e.id === E_CLOSED_GATE));
    assert.ok(!route.graphNodes.some((n) => n.areaId === "v-78--floor-2--9y1"));
    assert.equal(
      route.edges.some((x) => x.id === LIBRARY_PASSAGE_EDGE_ID),
      option === "library",
    );
    assert.equal(
      route.graphNodes.some((n) => n.areaId === AI_OUTDOOR_PASSAGE.id),
      option === "street",
    );
  }
});

test("blocking both existing entrances cannot return an invented I path or mutate the graph", () => {
  const original = JSON.stringify(graph);
  const street = new Set(
    graph.nodes
      .filter((node) => node.areaId === AI_OUTDOOR_PASSAGE.id)
      .map((node) => node.id),
  );
  const blockedEdgeIds = [
    LIBRARY_PASSAGE_EDGE_ID,
    ...graph.edges
      .filter((edge) => street.has(edge.from) || street.has(edge.to))
      .map((edge) => edge.id),
  ];
  const result = findRoute(graph, id("Главный вход"), id("И-205-а"), {
    blockedEdgeIds,
  });
  assert.equal(result.ok, false);
  assert.equal(JSON.stringify(graph), original);
});

const gate = "v-78:edge:9144";
const outsideIds = AI_OUTDOOR_PASSAGE.portals.map((p) => p.edgeId);
const navigate = (from, to, blockedEdgeIds = []) =>
  withCheckpointCues(
    findIRouteOptions(graph, from, to, {
      floors,
      walkingFloors: floors,
      blockedEdgeIds,
    }),
    graph,
    floors,
  );

test("И2 → А2 · give a choice in reverse and announce the hall before the turn to the library", () => {
  const result = navigate(id("И-205-а"), id("Главный вход"));
  assert.equal(result.leavingI, true);
  const [inside, outside] = result.routeOptions.map((o) => o.route);
  assert.deepEqual(
    inside.transitions.map((t) => t.sourceEdgeId),
    ["v-78:edge:20736", "v-78:edge:20734"],
  );
  assert.deepEqual(
    outside.edges.map((e) => e.id).filter((k) => outsideIds.includes(k)),
    [...outsideIds].reverse(),
  );
  assert.equal(
    outside.steps.some((s) => s.text.includes("к выходу во двор")),
    true,
  );
  assert.ok(!outside.steps.some((s) => s.text.includes("библиотек")));
  const toHall = inside.steps.findIndex((s) =>
    s.text.includes("в холл корпуса И"),
  );
  assert.ok(toHall > 0);
  assert.match(inside.steps[toHall + 1].text, /направо в коридор библиотеки/);
  assert.ok(!inside.steps[toHall].text.includes("библиотек"));
  assert.ok(!onStreet(inside));
  assert.equal(
    navigate(id("И-205-а"), id("Главный вход"), [gate, outsideIds[1]]).ok,
    false,
  );
});

test("corridor-facing rooms · both legitimate doors survive without walking through a third room", () => {
  for (const [label, insideDoor, outsideDoor] of [
    ["И-103", "64z", "64z"],
    ["И-105, И-106", "650", "64s"],
  ]) {
    for (const leaving of [true, false]) {
      const pair = [id("Главный вход"), id(label)];
      if (leaving) pair.reverse();
      const result = navigate(...pair);
      assert.equal(result.leavingI, leaving);
      const [inside, outside] = result.routeOptions.map((o) => o.route);
      for (const [route, door] of [
        [inside, insideDoor],
        [outside, outsideDoor],
      ]) {
        assert.ok(!route.partial);
        assert.equal(route.start.roomId, pair[0]);
        assert.equal(route.end.roomId, pair[1]);
        assert.equal(
          route.edges.filter((e) => e.kind === "door").at(leaving ? 0 : -1)
            .sourceId,
          door,
        );
        assert.equal(
          route.edges.some((e) => e.id === gate),
          route === inside,
        );
        assert.equal(
          route.edges.some((e) => e.id === LIBRARY_PASSAGE_EDGE_ID),
          route === outside,
        );
        assert.equal(onStreet(route), route === outside);
      }
      const outdoor = navigate(...pair, [gate]);
      assert.equal(outdoor.routeOptions, undefined);
      assert.equal(outdoor.routeOptionId, "street");
      const indoor = navigate(...pair, [LIBRARY_PASSAGE_EDGE_ID]);
      assert.equal(indoor.routeOptions, undefined);
      assert.equal(indoor.routeOptionId, "library");
      assert.equal(navigate(...pair, [gate, outsideIds[0]]).ok, false);
    }
  }
});

test("the turn at the second vestibule door is separate from the first and only on the way to corridor 440", () => {
  const street = (label) =>
    navigate(id("Главный вход"), id(label)).routeOptions[1].route;
  for (const label of ["И-103", "И-105, И-106"]) {
    const steps = street(label).steps;
    const i = steps.findIndex((s) =>
      s.text.includes("Войдите с улицы в корпус И"),
    );
    assert.ok(i > 0);
    assert.match(steps[i + 1].text, /налево за второй дверью/);
    const gap = steps[i + 1].checkpoint.distance - steps[i].checkpoint.distance;
    assert.ok(gap > 1.8 && gap < 1.9);
  }
  assert.ok(
    !street("И-205-а").steps.some((s) => s.text.includes("за второй дверью")),
  );
});

test("partial access through an adjacent landmark remains explicitly partial in either direction and variant", () => {
  for (const label of ["И-100", "И-101", "И-102", "И-104"]) {
    for (const leaving of [false, true]) {
      const pair = [id("Главный вход"), id(label)];
      if (leaving) pair.reverse();
      const result = navigate(...pair);
      assert.equal(result.routeOptions.length, 2);
      for (const { route } of result.routeOptions) {
        assert.equal(route.partial, true);
        assert.equal(
          (leaving ? route.firstLeg : route.lastLeg).geometryAvailable,
          false,
        );
        assert.equal(
          (leaving ? route.requestedOrigin : route.requestedDestination).roomId,
          id(label),
        );
        assert.equal(
          (leaving ? route.start : route.end).roomId,
          (leaving ? result.start : result.end).roomId,
        );
      }
    }
  }
});

test("a manual start in И has no catalogue building, both crossings retain the exact pin", () => {
  for (const point of [
    [-50, 46],
    [-20, 34],
  ]) {
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: "v-78-floor1",
        floorEvidence: "manual",
        point,
        timestamp: 1000,
      },
      { now: 1000 },
    );
    const result = navigate(endpoint, id("Главный вход"));
    assert.equal(result.routeOptions.length, 2);
    for (const { route } of result.routeOptions) {
      assert.deepEqual(route.start.point, point);
      assert.equal(route.leavingI, true);
    }
    assert.equal(navigate(endpoint, id("И-205-а")).routeOptions, undefined);
  }
});
