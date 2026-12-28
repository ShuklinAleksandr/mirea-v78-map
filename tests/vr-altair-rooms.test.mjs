import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withAltairFloor, withAltairAccess } from "../src/data/altair.js";
import {
  altairRooms,
  withAltairCatalog,
  primary101,
  vestibule,
} from "../src/data/altair-rooms.js";
import { altairGround } from "../src/data/altair-fixtures.js";
import { altairUpper, corridorSeats } from "../src/data/altair-classes.js";
import { altairClassPlan } from "../src/map/altair-classes.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { upperId } from "../src/data/altair-partitions.js";
import { altairLabPlan } from "../src/map/altair-labs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { findPlaces } from "../src/data/place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";

const { graph, floors, rawFloors, places, source } = load("v-86");
const via = (x, y, closed = []) =>
  findNavigationRoute(graph, x, y, {
    floors: rawFloors,
    walkingFloors: floors,
    blockedEdgeIds: closed,
  });
const west = "v-86--floor-3--2xk",
  east = "v-86--floor-3--2xe";
const gates = ["v-86:altair:101", "v-86:edge:2794", "v-86:edge:2795"];
test("86с2 · choose the near side of 101. Losing a door must never move a stop behind it or open a shortcut", () => {
  for (const [i, p] of [vestibule, east, west].entries()) {
    for (const reverse of [false, true]) {
      const join = (closed) =>
        reverse ? via(primary101, p, closed) : via(p, primary101, closed);
      const check = (r, j) => {
        assert.equal(r.ok, true);
        assert.equal(r.segments[0].towerVisit, "Стр. 2 · 1");
        assert.equal(r.edges[reverse ? 0 : r.edges.length - 1].id, gates[j]);
        assert.equal(
          r.graphNodes.filter((n) => n.areaId === primary101).length,
          1,
        );
        if (!reverse)
          assert.match(
            r.steps.at(-1).text,
            j ? /стеклянная дверь/ : /двойная дверь/,
          );
      };
      check(join([]), i);
      for (let j = 0; j < 3; j++)
        check(join(gates.filter((g, t) => t !== j)), j);
      assert.equal(join(gates).ok, false);
    }
  }
  for (const [a, b] of [
    [east, west],
    [west, east],
  ]) {
    const r = via(a, b);
    assert.ok(r.ok && !r.graphNodes.some((n) => n.areaId === primary101));
    assert.equal(via(a, b, ["v-86:edge:2801"]).ok, false);
  }
});
test("86с2 · 109а and 109б share a recess, not a threshold. Preserve their side in the last instruction", () => {
  for (const [n, g, other, side] of [
    [386, 2810, 2814, /дверь справа/],
    [402, 2814, 2810, /дальняя дверь/],
  ]) {
    const dest = "v-86-floor1-area-" + n;
    const r = via(vestibule, dest, ["v-86:edge:" + other]);
    assert.equal(r.ok, true);
    assert.match(r.steps.at(-1).text, side);
    for (const gate of [2800, g])
      for (const [a, b] of [
        [vestibule, dest],
        [dest, vestibule],
      ])
        assert.equal(via(a, b, ["v-86:edge:" + gate]).ok, false);
  }
});
function walkable(level, rooms, plan, corridor = false) {
  const f = floors[level];
  assert.ok(f.altairRooms);
  const lines = plan(f);
  assert.ok(lines.length % 6 === 0 && lines.every(Number.isFinite));
  assert.equal(plan(rawFloors[level]), null);
  for (const r of rooms) {
    const p = f.polygons.find((a) => a.id === r.id);
    if (!corridor) assert.ok(p.altairIdentity);
    for (const fixture of r.fixtures) {
      assert.ok(f.fixedObstacles.includes(fixture));
      assert.ok(
        fixture.points.every((q) => inside(q, p)),
        r.id + " " + fixture.type,
      );
    }
    const nodes = graph.nodes.filter((n) => n.areaId === r.id);
    const net = new Map(nodes.map((n) => [n.id, []]));
    for (const n of nodes) {
      assert.ok(inside(n.position, p), n.id);
      for (const q of r.fixtures)
        assert.equal(inside(n.position, q), false, n.id + " " + q.type);
    }
    const pts = new Map(nodes.map((n) => [n.id, n.position]));
    for (const e of graph.edges) {
      if (!e.eligible || !net.has(e.from) || !net.has(e.to)) continue;
      const a = pts.get(e.from),
        b = pts.get(e.to);
      assert.ok(e.bidirectional);
      for (const q of r.fixtures)
        assert.equal(crosses(a, b, q.points), false, e.id + " " + q.type);
      net.get(e.from).push(e.to);
      net.get(e.to).push(e.from);
    }
    const reachable = new Set([
      corridor ? nodes[0].id : graph.rooms[p.id].nodeId,
    ]);
    for (const id of reachable)
      for (const next of net.get(id)) reachable.add(next);
    assert.equal(reachable.size, nodes.length, p.label);
  }
}
test("86с2 · all 11 laboratory aisles are connected, clear of the chamber inside 101, solid furniture and piers", () => {
  walkable(1, altairGround, altairLabPlan);
  assert.equal(floors[1].walls.filter((w) => w.altairGlass).length, 18);
  const gates = floors[1].doors.filter(
    (d) =>
      d.id.startsWith("v-86-floor1-door-") &&
      [229, 233, 235, 237, 241].includes(+d.id.split("-").at(-1)),
  );
  assert.equal(gates.length, 5);
  for (const d of gates) {
    assert.ok(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 1.4);
    for (const [i, x] of d.a.entries())
      assert.ok(
        Math.abs(
          x + d.b[i] - d.sourceEndpoints[0][i] - d.sourceEndpoints[1][i],
        ) < 0.0001,
      );
  }
});
test("86с2 · protect the source identity on both sides. A changed floor cannot silently keep an old alias", () => {
  assert.ok(graph.altairRooms && graph.altairLabs);
  const catalog = places.map((r) => presentPlaceIdentity(r));
  const results = (q) => findPlaces(catalog, { query: q }).map((p) => p.id);
  for (const r of altairRooms)
    assert.ok(results("Альтаир " + r.label).includes(r.id), r.label);
  assert.deepEqual(
    new Set(results("Альтаир 109")),
    new Set(["v-86-floor1-area-386", "v-86-floor1-area-402"]),
  );
  for (const q of [
    "Техстанция радиоволновых систем и комплексов",
    "Биохакинг 109а",
    "Юные исследователи",
  ])
    assert.equal(results(q).length, 1, q);
  for (const change of [
    (f) => (f.polygons.find((p) => p.id === primary101).points[0][0] += 0.01),
    (f) => (f.doors.find((d) => d.id.endsWith("door-241")).b[1] -= 0.01),
    (f) => (f.polygons.find((p) => p.id === east).label = "other"),
  ]) {
    const f = structuredClone(rawFloors[1]);
    change(f);
    const next = withAltairFloor(f);
    assert.ok(!next.altairRooms);
    assert.ok(
      !withAltairCatalog(places, [next]).some((r) => r.id === primary101),
    );
  }
  const g = structuredClone(source);
  g.nodes.find((n) => n.id === "v-86:floor-3:2xw:n0").position[0] += 0.11;
  assert.ok(!withAltairAccess(g).altairRooms);
});

const gate = (n) =>
  Number.isInteger(n) ? "v-86:edge:" + n : "v-86:altair:" + n;
const dest = upperId(236),
  hall200 = upperId("4jx");
const thresholds = (r) =>
  r.edges
    .filter((e) => e.kind === "door" && !e.id.includes("stairs"))
    .map((e) => e.id);
const cue = (r) =>
  withCheckpointCues(r, graph, rawFloors)
    .steps.map((s) => s.text)
    .join(" ");
test("86с2 · the movable doors are usable in both directions. 200 and 207а must never serve as unrequested through rooms", () => {
  for (const [from, doors] of [
    [vestibule, [3968, 3974, 3975, "208"]],
    [hall200, ["207v-200", 3975, "208"]],
    [upperId(215), [3961, 3974, 3975, "208"]],
  ]) {
    for (const forward of [true, false]) {
      const [x, y] = forward ? [from, dest] : [dest, from];
      const route = via(x, y);
      assert.ok(route.ok && !route.partial);
      const used = thresholds(route);
      const expected = doors.map(gate);
      assert.deepEqual(
        forward ? used.slice(-doors.length) : used.slice(0, doors.length),
        forward ? expected : expected.reverse(),
      );
      for (const id of [3975, "208"])
        assert.equal(via(x, y, [gate(id)]).ok, false);
      assert.match(cue(route), /Уточните, открыты ли перегородки/);
      if (from === vestibule) {
        if (forward)
          assert.match(
            cue(route),
            /в 207б через синюю перегородку.*207в и 207г.*между рядами столов.*у окна.*208/,
          );
        for (const id of [3968, 3974])
          assert.equal(via(x, y, [gate(id)]).ok, false);
      }
      if (from === hall200) {
        assert.doesNotMatch(cue(route), /207б/);
        assert.match(
          cue(route),
          forward
            ? /через стеклянные двери в 207в.*207г/
            : /Из 208 выйдите в 207г.*207в.*стеклянной двери 200/,
        );
        const outer = via(x, y, [gate("207v-200")]);
        assert.ok(outer.ok && thresholds(outer).includes(gate(3968)));
        assert.ok(via(x, y, [gate(3968), gate(3974)]).ok);
      }
    }
  }
  for (const id of [upperId("4k2"), upperId("4k5"), upperId("4ka")]) {
    for (const [x, y] of [
      [id, upperId(226)],
      [upperId(226), id],
    ]) {
      const on = via(x, y);
      assert.ok(on.ok && !on.partial);
      assert.equal(
        on.graphNodes.some((n) => [hall200, upperId(215)].includes(n.areaId)),
        false,
      );
      assert.ok(thresholds(on).includes(gate(3968)));
      assert.equal(via(x, y, [gate(3968)]).ok, false);
    }
  }
});
test("86с2 · all 11 furnished spaces and the full corridor beyond the stairs stay connected after adding seats", () => {
  assert.equal(altairUpper.length, 11);
  assert.ok(graph.altairClasses);
  walkable(2, altairUpper, altairClassPlan);
  walkable(
    2,
    [{ id: upperId(234), fixtures: corridorSeats }],
    altairClassPlan,
    true,
  );
  assert.equal(graph.nodes.filter((n) => n.areaId === upperId(234)).length, 43);
  const f = floors[2];
  assert.equal(f.walls.filter((w) => w.altairFold).length, 15);
  assert.equal(f.walls.filter((w) => w.altairGlass).length, 31);
  assert.deepEqual(
    new Set(
      findPlaces(
        places.map((r) => presentPlaceIdentity(r)),
        { query: "Технопарк 207" },
      ).map((r) => r.id),
    ),
    new Set([215, 225, 220, 226].map(upperId)),
  );
  for (const [n, fragment] of [
    ["4k0", /рядом с 202/],
    ["4ka", /жёлтым кругом/],
    ["4ju", /напротив 212/],
    ["4jr", /торце коридора/],
    ["4kd", /синим диваном/],
    ["4k2", /IT-школы/],
  ]) {
    assert.match(via(vestibule, upperId(n)).steps.at(-1).text, fragment);
  }
  assert.deepEqual(
    thresholds(via(hall200, upperId("4k2"))),
    [3972, 3977].map(gate),
  );
});
test("86с2 · shifted or re-labelled sources disable the fitted glass doors and folding partitions", () => {
  for (const n of [186, 187, 188]) {
    const f = structuredClone(rawFloors[2]);
    f.doors.find((d) => d.id.endsWith("-door-" + n)).a[1] += 0.12;
    assert.ok(!withAltairFloor(f).altairRooms);
  }
  const f = structuredClone(rawFloors[2]);
  f.polygons.find((p) => p.id === dest).points[0][0] += 0.13;
  assert.ok(!withAltairFloor(f).altairRooms);
  for (const n of [3974, 3975, 3977]) {
    const g = structuredClone(source);
    const e = g.edges.find((e) => e.id === gate(n));
    g.nodes.find((p) => p.id === e.to).position[1] += 0.21;
    assert.ok(!withAltairAccess(g).altairRooms);
  }
});

test("86с2 · the programming lab has a single confirmed entrance. The four tech stations keep their individual doors", () => {
  const catalog = places.map((r) => presentPlaceIdentity(r));
  for (const [q, suffix, doors, clue] of [
    ["Радиоволновых систем и комплексов", 407, [2809], /102/],
    ["Радиоволновых измерений", "2xh", [2807, 2811], /103.*102/],
    [
      "Технологических процессов радиоэлектронных средств",
      "2xk",
      [2806],
      /104.*101/,
    ],
    ["Микропроцессорных устройств", "2x9", [2804], /105.*104/],
    ["Программирование 86с2", 381, [2802], /двойная серая дверь/],
  ]) {
    const id =
      typeof suffix === "number"
        ? "v-86-floor1-area-" + suffix
        : "v-86--floor-3--" + suffix;
    assert.deepEqual(
      findPlaces(catalog, { query: q }).map((r) => r.id),
      [id],
    );
    const direct = via(vestibule, id);
    assert.ok(direct.ok && !direct.partial);
    assert.deepEqual(thresholds(direct).slice(-doors.length), doors.map(gate));
    assert.match(direct.steps.at(-1).text, clue);
    for (const block of doors)
      for (const [x, y] of [
        [vestibule, id],
        [id, vestibule],
      ])
        assert.equal(via(x, y, [gate(block)]).ok, false);
  }
  const f = floors[1];
  for (const r of altairGround) {
    for (const [i, p] of r.fixtures.entries())
      for (const other of r.fixtures.slice(i + 1)) {
        const dx = Math.min(p.u, other.u) - Math.max(p.x, other.x);
        const dz = Math.min(p.v, other.v) - Math.max(p.z, other.z);
        assert.ok(dx <= 0 || dz <= 0, r.id + " " + p.type + " " + other.type);
      }
  }
  assert.equal(f.fixedObstacles.filter((p) => p.type === "console").length, 15);
});
