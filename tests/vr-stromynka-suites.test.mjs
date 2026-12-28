import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCampusAccess } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { placeLocation } from "../src/data/place-location.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import {
  diningToilet,
  suiteLandmark,
  suiteVestibule,
} from "../src/data/stromynka-suites.js";
const { graph, rawFloors, places, source } = load("s-20");
const id = (s) =>
  Object.keys(graph.rooms).find((n) => n.endsWith("--" + s)) || s;
const p = (s) => places.find((n) => n.id === id(s));
const e = (n) => "s-20:edge:" + n;
const main = "11j",
  options = { floors: rawFloors, walkingFloors: rawFloors };
const raw = (a, b, blocked = []) =>
  findNavigationRoute(graph, p(a), p(b), {
    ...options,
    blockedEdgeIds: blocked.map(e),
  });
const go = (a, b) => withCheckpointCues(raw(a, b), graph, rawFloors);
const text = (a, b) =>
  go(a, b)
    .steps.map((x) => x.text)
    .join(" / ");
const gates = {
  "12n": [930, 1004],
  "14s": [930, 1006],
  147: [930, 944],
  "13w": [930, 944, 945],
  "12v": [930, 1004, 1005],
  108: [930, 1004, 918],
  "10p": [930, 1004, 963],
  "10c": [930, 1004, 956],
  153: [930, 1004, 949],
  "10x": [980, 972],
  "12y": [980, 972, 973],
  "14n": [980, 972, 973, 1007],
  "13c": [980, 1000],
  "11z": [980, 1000, 1001],
  "11f": [980, 1000, 1001, 922, 921],
  "1x8": [1613, 1604],
  "20p": [1613, 1667],
  "20d": [1613, 1666],
  "20x": [1613, 1668],
  205: [1589, 1566],
  "1xz": [1589, 1588],
  206: [1589, 1588, 1567],
  "3dh": [2660, 2661],
  "3br": [2669, 2670],
  "3cy": [2711, 2718],
};
test("Stromynka · seven outer doors, 25 additional destinations, ordered door chains and individual closures", () => {
  const view = graph.innerApproaches;
  assert.equal(Object.keys(view.exits).length, 7);
  assert.equal(Object.keys(view.links).length, 27);
  assert.equal(Object.keys(gates).length, 25);
  for (const [k, nums] of Object.entries(gates)) {
    const chain = entranceChain(graph, id(k));
    assert.equal(chain.length, nums.length);
    const a = view.links[id(k)],
      f = rawFloors.find((q) => q.id === p(k).floorId);
    assert.equal(a.outerEdge, e(nums[0]));
    assert.equal(a.entranceEdge, e(nums.at(-1)));
    assert.ok(suiteLandmark(p(k), f));
    assert.equal(placeLocation(p(k), f).landmark, suiteLandmark(p(k), f));
    for (const back of [false, true]) {
      const [from, to] = back ? [k, main] : [main, k];
      const r = raw(from, to);
      assert.ok(r.ok && !r.partial, k);
      const want = nums.map(e);
      if (back) want.reverse();
      assert.deepEqual(
        r.edges.map((g) => g.id).filter((k) => want.includes(k)),
        want,
        k,
      );
      assert.equal(r.start.roomId, id(from));
      assert.equal(r.end.roomId, id(to));
      for (const n of nums) {
        const stop = raw(from, to, [n]);
        assert.ok(!stop.ok || stop.partial, k + " via " + n);
        if (stop.partial) {
          const leg = back ? stop.firstLeg : stop.lastLeg;
          assert.notEqual(n, nums[0]);
          assert.equal(leg.viaRoomId, a.door);
          assert.match(leg.message, /внутреннюю дверь/);
          assert.ok(!stop.edges.some((x) => x.id === e(n)));
        }
      }
    }
  }
});

test("The far ground-floor wings connect through the second floor in both directions; no stair is needed between neighbouring labs", () => {
  for (const [k, shaft, next] of [
    ["108", "beta", 2722],
    ["12v", "beta", 2722],
    ["10p", "beta", 2722],
    ["13w", "beta", 2722],
    ["10x", "cafe", 2723],
    ["11f", "cafe", 2723],
  ]) {
    const up = go(main, k),
      back = go(k, main);
    assert.deepEqual(
      up.segments.map((s) => s.floorId),
      ["s-20-floor1", "s-20-floor2", "s-20-floor1"],
    );
    assert.match(up.steps[0].text, /через 2 этаж/);
    assert.equal(up.transitions.at(-1).stromynkaShaft, shaft);
    assert.equal(back.transitions[0].sourceEdgeId, e(next));
    assert.ok(!raw(main, k, [next]).ok);
    assert.match(up.steps.map((s) => s.text).join(" "), /ректорской лестниц/);
  }
  for (const a of ["12v", "108", "10p"])
    for (const b of ["12v", "108", "10p"]) {
      if (a === b) continue;
      const r = raw(a, b, [930, 1004]);
      assert.ok(r.ok && !r.partial);
      assert.equal(r.transitions.length, 0);
      assert.ok(
        r.nodes.every((n) => [id(a), id(b), id("12n")].includes(n.areaId)),
      );
      assert.doesNotMatch(text(a, b), /бета-лестниц|войдите в блок/iu);
    }
  for (const [a, b, n] of [
    ["12v", "108", 918],
    ["10p", "12v", 1005],
    ["206", "205", 1567],
    ["12n", "12q", 1004],
    ["3br", "3bh", 2670],
  ]) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const closed = raw(x, y, [n]);
      assert.equal(closed.code, "no-path");
      assert.equal(closed.reason, "only-unmapped-leg");
      assert.equal(closed.segments, undefined);
    }
  }
});
test("A visitor at 188 can distinguish the three branches, the door to 186 and the route back to the stairs", () => {
  assert.match(
    text(main, "12v"),
    /направо к лабораториям.*направо.*до конца к 188\.1/,
  );
  assert.match(
    text(main, "108"),
    /направо к лабораториям.*188\.2 в конце прохода/,
  );
  assert.match(text(main, "10p"), /направо к лабораториям.*левее к 188\.3/);
  assert.match(text("108", main), /налево к бета-лестнице/);
  assert.match(text(main, "13w"), /налево и пройдите через 186/);
  assert.match(text(main, "10x"), /налево в столовую/);
  assert.match(text(main, "11f"), /направо .*183\/2/);
  assert.match(text(main, "20p"), /войдите в 200/iu);
  assert.match(text(main, "206"), /231 · дальняя комната справа/);
  assert.match(text(main, "3br"), /407 · внутренняя комната/);
  assert.doesNotMatch(text(main, "1yu"), /через 2 этаж/);
});
test("The halls of 183 and 188 stay free of teaching furniture and a changed plan cannot inherit a shared passage", () => {
  const floor = rawFloors[0];
  const halls = floor.polygons.filter(suiteVestibule);
  assert.deepEqual(
    new Set(halls.map((q) => q.id)),
    new Set(["11s", "11z", "13c", "12q", "12n"].map(id)),
  );
  for (const h of halls) assert.equal(classroomKind(h, floor), null);
  assert.ok(!suiteLandmark({ ...p("108"), label: "185" }, floor));
  const clone = structuredClone(halls[0]);
  clone.points[0][1] += 0.22;
  assert.ok(!suiteVestibule(clone));
  for (const edit of [
    (g) => (g.edges.find((q) => q.id === e(1004)).eligible = false),
    (g) => (g.rooms[id("108")].label = "other"),
    (g) => (g.source.geometrySha256[floor.id] = "altered"),
  ]) {
    const g = structuredClone(source);
    edit(g);
    const next = withCampusAccess(g);
    assert.ok(!next.innerApproaches?.links[id("108")]);
    assert.ok(!next.innerApproaches?.links[id("12v")]);
    assert.ok(!next.innerApproaches?.links[id("10p")]);
    assert.ok(next.innerApproaches.links[id("205")]);
  }
});

test("Два туалета за вторым залом имеют разные контуры. Проход подтверждён лишь к одному", () => {
  const inner = p("126"),
    outer = p("14n");
  assert.equal(diningToilet(inner).alternative, outer.id);
  assert.match(suiteLandmark(inner), /вход не указан/);
  assert.match(diningToilet(outer).title, /за вторым залом/);
  assert.equal(diningToilet(outer).alternative, undefined);
  assert.deepEqual(
    places
      .filter((q) => diningToilet(q))
      .map((q) => q.id)
      .sort(),
    [inner.id, outer.id],
  );
  assert.ok(
    !graph.nodes.some((n) => n.areaId === inner.id && n.kind === "door"),
  );
  for (const [a, b] of [
    ["126", "14n"],
    ["14n", "126"],
    [main, "126"],
    ["126", main],
  ])
    assert.ok(!raw(a, b).ok);
  for (const item of [inner, outer])
    for (const change of [
      { campusId: "v-78" },
      { building: null },
      { kind: "room" },
      { label: "Туалет М" },
      { floorId: "s-20-floor2" },
      { center: [0, 0] },
      { center: undefined },
    ])
      assert.equal(diningToilet({ ...item, ...change }), undefined);
});
