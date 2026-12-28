import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { classroomKind, roomAisles } from "../src/map/classroom-layout.js";
import { routeLandmark } from "../src/data/route-landmark.js";
const { graph, rawFloors, places, source, floors } = load("v-86");
const entry = "v-86--floor-3--2ni";
const key = (i) => "v-86:edge:" + i;
const id = (i) => "v-86--floor-4--" + i;
const rooms = places.map((p) => presentPlaceIdentity(p));
const search = (query) => findPlaces(rooms, { query });
const route = (from, to, blocked = [], g = graph) =>
  withCheckpointCues(
    findNavigationRoute(g, from, to, {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.map(key),
    }),
    g,
    rawFloors,
  );
const doors = (r) =>
  r.edges
    .filter((e) => e.kind === "door")
    .map((e) => Number(e.id.split(":").at(-1)));
const words = (r) => r.steps.map((s) => s.text).join(" ");
const suites = [
  ["4ek", "4fj", [3838, 3802], "О-214", "справа"],
  ["4en", "4ev", [3823, 3806], "О-217", "слева"],
  ["4eo", "4fe", [3840, 3807], "О-225", "справа"],
  ["4et", "4el", [3803, 3804], "О-213", null],
  ["4es", "4el", [3803, 3804, 3822], "О-213", null],
  ["4fn", "4fa", [3835, 3834], "О-206", "справа"],
  ["4hi", "4hl", [3892, 3891], "Т-221", "слева"],
  ["4i2", "4hz", [3899, 3915], "Т-205", "справа"],
  ["4j9", "4ik", [3920, 3919], "С-217", "слева"],
  ["4jk", "4ja", [3943, 3950], "С-207", "справа"],
  ["4jn", "4it", [3929, 3930], "С-215", "справа"],
];

test("The three О-213 choices, Т-221 and С-215 distinguish the numbered entrance from side rooms", () => {
  for (const [q, expected] of [
    ["о213", ["4et", "4es", "4el"]],
    ["О-213 тамбур", ["4el"]],
    ["О-213 внутренняя", ["4es"]],
    ["Т-221", ["4hl", "4hi"]],
    ["с215", ["4it", "4jn"]],
    ["С-217", ["4ik"]],
  ]) {
    const list = search(q);
    assert.deepEqual(
      list.map((r) => r.id),
      expected.map(id),
    );
    assert.equal(new Set(list.map((r) => r.label)).size, expected.length);
    for (const p of list) {
      assert.ok(p.entranceLandmark);
      assert.equal(p.placeEvidence.type, "floor-plan");
      assert.equal(p.placeEvidence.physicalLevel, 2);
    }
  }
  const s = source.rooms[id("4ik")];
  assert.equal(s.label, "(С-217)");
  assert.equal(s.building, "С");
  assert.equal(s.physicalLevel, 2);
  assert.equal(search("С-217")[0].label, "С-217");
  assert.match(placeDescription(search("С-216")[0]), /С-217.*слева/);
});

test("Eleven destinations use the reviewed thresholds both ways with correct hand relative to entry", () => {
  const edges = new Map(graph.edges.map((e) => [e.id, e])),
    nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const heading = (n, a) => {
    let e = edges.get(key(n)),
      p = nodes.get(e.from),
      q = nodes.get(e.to);
    if (q.areaId !== id(a)) [q, p] = [p, q];
    assert.equal(q.areaId, id(a));
    return Math.atan2(
      q.position[1] - p.position[1],
      q.position[0] - p.position[0],
    );
  };
  for (const [end, via, path, name, side] of suites) {
    const a = id(end),
      b = id(via);
    assert.deepEqual(entranceChain(graph, a), [
      a,
      ...(end === "4es" ? [id("4et")] : []),
      b,
    ]);
    for (const outer of entranceChain(graph, a).slice(1)) {
      const area = rawFloors[2].polygons.find((p) => p.id === outer);
      if (outer === id("4el")) {
        assert.equal(classroomKind(area), null);
        assert.equal(classroomKind(area, rawFloors[2]), null);
      } else if (outer === id("4fe")) {
        // The survey replaces the old straight aisle between the thresholds.
        const observed = floors[2].polygons.find((p) => p.id === outer);
        assert.ok(observed.oAnalysis);
        assert.equal(classroomKind(observed, floors[2]), null);
        assert.equal(roomAisles(area).length, 0);
        assert.ok(
          graph.nodes.some(
            (n) => n.areaId === outer && n.walkingAdjustment === "o-analysis",
          ),
        );
      } else assert.ok(roomAisles(area).length, outer);
    }
    for (const reverse of [false, true]) {
      const r = reverse ? route(a, entry) : route(entry, a);
      assert.ok(r.ok && !r.partial, end);
      assert.deepEqual(
        reverse
          ? doors(r).slice(0, path.length).reverse()
          : doors(r).slice(-path.length),
        path,
        end,
      );
      assert.ok(words(r).includes(name));
      if (!reverse && side) {
        const diff = heading(path.at(-1), end) - heading(path[0], via);
        assert.ok(Math.sin(diff) * (side === "справа" ? 1 : -1) > 0.98);
        assert.ok(words(r).includes("Внутренняя дверь " + side), words(r));
      }
    }
  }
});

test("О-213 uses a vestibule followed by the larger room and never sends an internal trip back outside", () => {
  const a = id("4el"),
    b = id("4et"),
    c = id("4es");
  assert.match(
    words(route(id("4ek"), c)),
    /через тамбур О-213.*той же стене слева/,
  );
  assert.match(words(route(c, id("4ek"))), /через тамбур О-213 в коридор/);
  for (const [from, to, path] of [
    [a, b, [3804]],
    [a, c, [3804, 3822]],
    [b, c, [3822]],
  ]) {
    for (const rev of [false, true]) {
      const pair = rev ? [to, from] : [from, to],
        r = route(...pair, [3803]);
      assert.ok(r.ok && !r.partial);
      assert.deepEqual(doors(r), rev ? [...path].reverse() : path);
      assert.notEqual(r.start.label, r.end.label);
      assert.doesNotMatch(words(r), /через тамбур|в коридор/);
      for (const edge of path)
        assert.equal(route(...pair, [edge]).reason, "only-unmapped-leg");
    }
  }
});

test("Closed internal doors stop on their own corridor side. No detours through О-226, О-212 or С-218", () => {
  for (const [end, via, path] of suites) {
    const a = id(end),
      b = id(via),
      marker = routeLandmark(graph, a);
    assert.equal(marker.via, b);
    assert.equal(marker.edge, key(path[0]));
    for (const rev of [false, true]) {
      const pair = rev ? [a, entry] : [entry, a];
      for (const edge of path.slice(1)) {
        const partial = route(...pair, [edge], source);
        assert.ok(partial.ok && partial.partial);
        assert.equal((rev ? partial.start : partial.end).roomId, b);
        assert.match(words(partial), /через внутреннюю дверь/);
        assert.doesNotMatch(words(partial), /у входа в (О-226|О-212|С-218)/);
        assert.ok(!doors(partial).includes(edge));
      }
      assert.equal(route(...pair, [path[0]]).code, "no-path", end);
      const gap = route(...(rev ? [a, b] : [b, a]), [path.at(-1)]);
      assert.equal(gap.reason, "only-unmapped-leg");
    }
  }
});
test("Т-204 and Т-206 use the corridor. Т-205 is not a shortcut through a third room", () => {
  const a = search("Т-204")[0].id,
    b = id("4i2");
  assert.deepEqual(doors(route(a, b)), [3898, 3899, 3915]);
  assert.deepEqual(doors(route(b, a)), [3915, 3899, 3898]);
  for (const [from, to] of [
    [a, entry],
    [entry, a],
  ])
    assert.ok(
      !route(from, to).nodes.some((n) => [b, id("4hz")].includes(n.areaId)),
    );
});
