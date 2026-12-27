import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import {
  digitalRoom,
  digitalFrame,
  digitalObstacles,
  sectors,
  withDigitalFloor,
  withDigitalAccess,
} from "../src/data/g302.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { digitalPlan, digitalInterior } from "../src/map/g302.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";

const { source, graph, floors, rawFloors, places } = load("v-78");
const floor = floors[2],
  raw = rawFloors[2],
  byId = (f, id) => f.polygons.find((a) => a.id === id);
const room = byId(floor, digitalRoom),
  near = "v-78--floor-2--a3z",
  end = "v-78--floor-2--a4u",
  entrance = "v-78--floor-2--9yb",
  stair = "v-78--floor-1--6ey";
const edge = (n) => "v-78:edge:" + n;
const short = [15513, 15554, 15556].map(edge);
const route = (from, to, blocked = [], floors = rawFloors) =>
  findNavigationRoute(graph, from, to, {
    floors,
    walkingFloors: floors,
    blockedEdgeIds: blocked.map(edge),
  });
const portals = (r) =>
  r.edges.map((e) => e.id).filter((k) => short.includes(k));

test("Г-302 · corridor portal fits the ratio of plan width to both door and opposite glass wall in all four leave-one-out fits", () => {
  const data = read("docs/vr-audit/g302-fit.json");
  assert.equal(data.lab.controls, 87);
  assert.equal(data.leaveOneViewOut.length, 4);
  assert.ok(data.lab.medianDegrees < 0.8);
  const [single, both] = data.candidates;
  assert.equal(single.door, "v-78-floor2-door-257");
  assert.deepEqual(room.points.at(-1), digitalFrame.origin);
  for (const sample of [data.ratios, ...data.leaveOneViewOut])
    for (const k of ["aspect", "jambCenterPerWidth"])
      assert.ok(
        Math.abs(sample[k] - single[k]) < Math.abs(sample[k] - both[k]),
      );
  assert.equal(data.technicalRoomIndependent.controls, 13);
});
test("Г-302 · three numbers and outlines, no doorway through the mural and no leak through the frosted glass", () => {
  assert.ok(floor.g302 && graph.g302 && !raw.g302 && !source.g302);
  assert.equal(withCampusAccess(graph), graph);
  assert.equal(getObservedFloorView(floor), floor);
  for (const id of [digitalRoom, near, end]) {
    assert.deepEqual(byId(floor, id).points, byId(raw, id).points);
    assert.equal(byId(floor, id).label, graph.rooms[id].label);
    assert.equal(classroomKind(byId(floor, id), floor), null);
  }
  const opening = raw.doors.find((d) => d.id === "v-78-floor2-door-252");
  assert.ok(!floor.doors.some((d) => d.id === opening.id));
  assert.ok(
    floor.walls.some(
      (w) =>
        w.digitalSide === "mural" && w.a === opening.a && w.b === opening.b,
    ),
  );
  assert.equal(graph.edges.find((e) => e.id === edge(15512)).eligible, false);
  assert.equal(source.edges.find((e) => e.id === edge(15512)).eligible, true);
  assert.deepEqual(
    floor.doors.filter((d) => d.id === "v-78-floor2-door-257").map((d) => d.a),
    [[7.624, -69.2975]],
  );
  for (const [a, i] of [
    [digitalRoom, 15513],
    [near, 15554],
    [end, 15556],
  ]) {
    for (const [b, j] of [
      [digitalRoom, 15513],
      [near, 15554],
      [end, 15556],
    ]) {
      if (a === b) continue;
      const r = route(a, b);
      assert.ok(r.ok && !r.partial);
      assert.deepEqual(portals(r), [edge(i), edge(j)]);
      assert.ok(r.nodes.every((n) => n.kind === "door"));
      assert.ok(
        r.nodes.slice(1, -1).every((n) => n.areaId === "v-78-floor2-area-217"),
      );
      for (const close of [i, j])
        assert.equal(route(a, b, [close]).code, "no-path");
    }
  }
});
test("Г-302 · two outer doors in their correct order from ЛК1, unchanged ascent, no false continuation or fallback", () => {
  for (const [target, key, re] of [
    [digitalRoom, 15513, /Вторая дверь справа/],
    [near, 15554, /Первая дверь справа/],
    [end, 15556, /Дверь прямо перед вами/],
  ]) {
    for (const from of [stair, entrance]) {
      const r = route(from, target);
      if (from === stair)
        assert.deepEqual(
          r.edges.filter((e) => e.kind === "stairs").map((e) => e.id),
          [edge(20738)],
        );
      assert.ok(r.steps.some((s) => re.test(s.text)));
      assert.deepEqual(portals(r), [edge(key)]);
      const back = route(target, from);
      assert.deepEqual(portals(back), [edge(key)]);
      assert.deepEqual(back.nodes[0].position, r.nodes.at(-1).position);
      assert.ok(!back.steps.some((s) => re.test(s.text)));
      for (const pair of [
        [target, from],
        [from, target],
      ])
        assert.equal(route(...pair, [key]).code, "no-path");
    }
  }
});
test("Г-302 · changes in a source corner, door centre, portal or plan version invalidate the patch", () => {
  const moved = {
    ...raw,
    doors: raw.doors.map((d) =>
      d.id === "v-78-floor2-door-252" ? { ...d, a: [0, 0] } : d,
    ),
  };
  for (const f of [
    moved,
    { ...raw, walls: [] },
    { ...raw, source: {} },
    {
      ...raw,
      polygons: raw.polygons.map((p) =>
        p.id === end ? { ...p, points: [] } : p,
      ),
    },
  ]) {
    assert.equal(withDigitalFloor(f), f);
    assert.equal(route(entrance, digitalRoom, [], [f]).code, "no-path");
  }
  const changed = {
    ...source,
    nodes: source.nodes.map((n) =>
      n.id === "v-78:floor-2:a4n:door:9uo" ? { ...n, position: [0, 0] } : n,
    ),
  };
  assert.equal(withDigitalAccess(changed), changed);
});

test("Г-302 · search identifies the digital centre without renaming any source room or the neighbouring annex", () => {
  const index = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["диджитал центр", "Росатом Г-302", "Г-302-1"])
    assert.equal(findPlaces(index, { query })[0].id, digitalRoom, query);
  for (const id of [near, digitalRoom, end]) {
    const found = index.find((p) => p.id === id);
    assert.equal(found.label, source.rooms[id].label);
    assert.equal(found.physicalLevel, 3);
    assert.match(
      placeDescription(found),
      id === near ? /первая дверь/ : id === end ? /в торце/ : /вторая дверь/,
    );
  }
});
test("Г-302 · all internal walks have a path to the same entry and avoid the furniture", () => {
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === digitalRoom).map((n) => [n.id, n]),
  );
  const links = graph.edges.filter(
    (e) => e.eligible && nodes.has(e.from) && nodes.has(e.to),
  );
  assert.ok(links.length >= 20);
  for (const e of links) {
    const a = nodes.get(e.from).position,
      b = nodes.get(e.to).position;
    assert.equal(e.kind, "corridor");
    assert.ok(
      Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) < 0.001,
    );
    for (const p of digitalObstacles)
      assert.ok(!crosses(a, b, p.points), e.id + " " + p.type);
  }
  const reached = new Set(["v-78:floor-2:a4n:door:9uo"]);
  for (let i = 0; i < nodes.size; i++)
    for (const e of links)
      if (reached.has(e.from) || reached.has(e.to))
        reached.add(e.from).add(e.to);
  assert.deepEqual(reached, new Set(nodes.keys()));
  assert.ok(
    digitalObstacles.every((o) => o.points.every((p) => inside(p, room))),
  );
  for (const { position } of nodes.values()) assert.ok(inside(position, room));
});
test("Г-302 · three hexagons, two half tables, 24 visible PCs, four flags, five supports, no protruding fixtures", () => {
  assert.equal(sectors.length, 24);
  assert.equal(sectors.filter((s) => s.display).length, 23);
  assert.equal(digitalPlan(raw), null);
  assert.ok(digitalPlan(floor).length > 300);
  const box = [],
    poles = [],
    sections = [],
    signs = [];
  const kit = {
    box(x, y, z, w, h, d, color, angle = 0) {
      box.push({ x, y, z, w, h, d, color, angle });
    },
    hexSection(...args) {
      sections.push(args);
    },
    round(x, y, z, r, h) {
      if (h > 1.8) poles.push([x, z]);
    },
    shade() {},
    dot() {},
    sign(...args) {
      signs.push(args[5]);
    },
    beam() {},
  };
  digitalInterior(kit, floor, () => {});
  assert.equal(sections.length, 24);
  assert.equal(poles.length, 4);
  assert.equal(box.filter((b) => b.y === 1.055 && b.h === 0.292).length, 24);
  assert.equal(box.filter((b) => b.y === 1.021).length, 5);
  assert.equal(box.filter((b) => b.h === 0.484).length, 12);
  assert.ok(signs.flat().includes("РОСАТОМ"));
  for (const { x, y, z, w, d, angle } of box)
    for (const a of [-w / 2, w / 2])
      for (const b of [-d / 2, d / 2]) {
        const p = [
          x + a * Math.cos(angle) + b * Math.sin(angle),
          z - a * Math.sin(angle) + b * Math.cos(angle),
        ];
        assert.ok(inside(p, room), JSON.stringify({ x, y, z, w, d, angle }));
        if (y < 1.88)
          assert.ok(
            digitalObstacles.some((o) => inside(p, o)),
            JSON.stringify({ x, y, z, w, d, angle }),
          );
      }
  const model = createCampusInterior(floor);
  assert.ok(model.userData.observedRoomIds.includes(digitalRoom));
  assert.ok(!model.userData.roomIds.includes(digitalRoom));
  const tables = model.children.filter((c) => c.name === "section-stone");
  assert.equal(tables.length, 1);
  assert.equal(tables[0].count, 24);
});
