import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { withCampusAccess, findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  gIds as ids,
  gLocal as T,
  gPoint as P,
  gFrame,
  gLeaf,
  gOpenings,
  gObstacles,
  withG322Floor,
} from "../src/data/g322.js";
import { withG322Access } from "../src/data/g322-routing.js";
import { gFixtures } from "../src/data/g322-furniture.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { nearPortal, rect } from "../src/data/standard-stairs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { g322Plan, g322Interior } from "../src/map/g322.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";

const { graph, floors, source, rawFloors, places, blocked } = load("v-78");
const floor = floors[2],
  raw = rawFloors[2],
  main = "v-78--floor-2--9yb";
const mid = ({ a, b }) => a.map((v, i) => (v + b[i]) / 2);
const rooms = ["A", "B", "B1", "V", "G"];
const door = (name) =>
  name === "V" ? "v-78:edge:15569" : "edge:" + gOpenings[name].id;
const entry = "v-78:edge:15551",
  seam = "v-78:edge:15552";
const byNode = new Map(graph.nodes.map((n) => [n.id, n]));
const byEdge = new Map(graph.edges.map((e) => [e.id, e]));
const outlines = floor.polygons.filter((p) => p.g322);
const face = (k) => outlines.find((p) => p.g322 === k);
const options = { floors: rawFloors, walkingFloors: rawFloors };
const route = (from, to, blockedEdgeIds = []) =>
  findNavigationRoute(graph, from, to, { ...options, blockedEdgeIds });
const chain = (r) =>
  r.edges
    .filter((e) => [entry, seam, ...rooms.map(door)].includes(e.id))
    .map((e) => e.id);
const area = ({ points }) =>
  Math.abs(
    points.reduce((sum, [x, z], i) => {
      const [u, v] = points[(i + 1) % points.length];
      return sum + x * v - z * u;
    }, 0),
  ) * 0.5;

test("Г-322 · all eight polygons retain the same perimeter and area, without the cross-wall in the window aisle", () => {
  assert.ok(floor.g322 && graph.g322);
  assert.equal(getObservedFloorView(floor), floor);
  assert.equal(withCampusAccess(graph), graph);
  assert.ok(!source.g322 && !raw.g322);
  assert.equal(outlines.length, 8);
  const original = raw.polygons.filter((p) =>
    outlines.some((a) => a.id === p.id),
  );
  const total = (a) => a.reduce((s, p) => s + area(p), 0);
  assert.ok(Math.abs(total(original) - total(outlines)) < 1e-8);
  assert.ok(Math.abs(total(outlines) - 351.15296) < 1e-5);
  for (const p of outlines) {
    assert.ok(inside(p.center, p), p.id);
    assert.equal(original.find((q) => q.id === p.id).label, p.label);
    assert.ok(p.points.every((point) => point.every(Number.isFinite)));
  }
  for (const p of original)
    for (const pt of p.points) {
      const [u, v] = T(pt);
      if (v < -9 || v > 3.78 || u < -0.05 || u > 25.27)
        assert.ok(
          outlines.some((q) => q.points.some((q) => nearPortal(pt, q))),
          String(pt),
        );
    }
  assert.deepEqual(
    floor.polygons.find((a) => a.id === ids.out),
    raw.polygons.find((a) => a.id === ids.out),
  );
  const former = byEdge.get(seam);
  assert.equal(former.kind, "corridor");
  assert.equal(former.formerKind, "door");
  assert.ok(!floor.doors.some((d) => d.id === floor.id + "-door-239"));
  for (const n of [former.from, former.to])
    assert.equal(byNode.get(n).kind, "waypoint");
  assert.equal(floor.walls.filter((w) => w.gWindow).length, 9);
  assert.equal(floor.walls.filter((w) => w.gGlass).length, 10);
  assert.ok(
    floor.walls.some(
      (w) =>
        w.source === "plan-door-no-public-link" &&
        nearPortal(mid(w), mid(gLeaf)),
    ),
  );
});

test("Г-322 · the ten independent poses agree on the jambs. Door centrelines meet both rooms and the walk passes through the opening", () => {
  const fit = read("docs/vr-audit/g322-fit.json");
  assert.deepEqual(fit.frame.origin, gFrame.origin);
  assert.equal(fit.controls, 149);
  assert.ok(fit.medianDegrees <= 0.6 && fit.maxDegrees < 3.7);
  assert.equal(Object.keys(fit.scenes).length, 10);
  for (const estimate of [fit.estimate, ...fit.leaveOneViewOut])
    for (const [k, axis, field] of [
      ["A", 0, "m"],
      ["B", 0, "n"],
      ["V", 1, "v"],
      ["A", 1, "a"],
      ["B", 1, "b"],
    ]) {
      const value = T(mid(gOpenings[k]))[axis];
      assert.ok(Math.abs(value - estimate[field]) < 0.1, k + ":" + field);
    }
  for (const d of Object.values(gOpenings)) {
    const e = byEdge.get(d.name === "entry" ? entry : door(d.name));
    const [a, b] = [byNode.get(e.from), byNode.get(e.to)];
    assert.ok(e.eligible && e.bidirectional && e.kind === "door");
    assert.ok(nearPortal(mid(d), mid({ a: a.position, b: b.position })));
    for (const name of [d.outer, d.inner]) {
      const region = floor.polygons.find((p) => p.id === ids[name]);
      assert.ok(inside(mid(d), region), d.name + " " + name);
      assert.ok(
        inside([a, b].find((n) => n.areaId === ids[name]).position, region),
      );
    }
    assert.equal(floor.doors.filter((p) => p.id === d.id).length, 1);
    for (const p of [d.a, d.b])
      assert.ok(
        floor.walls.some((w) => nearPortal(p, w.a) || nearPortal(p, w.b)),
      );
  }
});

test("Г-322 · every retained segment clears the expanded fixtures, all waypoints can reach the entry, and the unobserved rear of А stays separate", () => {
  const wanted = new Map(
    outlines.filter((p) => p.id !== ids.A1).map((p) => [p.id, p]),
  );
  const barriers = new Map(
    [...wanted].map(([id, p]) => [
      id,
      gFixtures[p.g322].map(({ u, v, x, z }) =>
        rect(u - 0.199, v - 0.199, x + 0.199, z + 0.199).map(P),
      ),
    ]),
  );
  const links = new Map();
  for (const edge of graph.edges) {
    if (!edge.eligible || blocked.has(edge.id)) continue;
    const a = byNode.get(edge.from),
      b = byNode.get(edge.to);
    if (!wanted.has(a.areaId) && !wanted.has(b.areaId)) continue;
    for (const [n, m] of [
      [a, b],
      [b, a],
    ]) {
      if (!links.has(n.id)) links.set(n.id, []);
      links.get(n.id).push(m.id);
      for (const ring of barriers.get(n.areaId) || [])
        assert.ok(!crosses(n.position, m.position, ring), edge.id);
      if (wanted.has(n.areaId))
        assert.ok(inside(n.position, wanted.get(n.areaId)), n.id);
    }
    if (a.areaId === b.areaId)
      for (const t of [0.1, 0.25, 0.5, 0.75, 0.9])
        assert.ok(
          inside(
            a.position.map((x, i) => x + t * (b.position[i] - x)),
            wanted.get(a.areaId),
          ),
          edge.id,
        );
  }
  const connected = new Set(["v-78:floor-2:a5x:door:9tq"]);
  for (const n of connected)
    for (const other of links.get(n) || []) connected.add(other);
  assert.equal(connected.size, 105);
  for (const n of graph.nodes) {
    if (wanted.has(n.areaId)) assert.ok(connected.has(n.id), n.id);
    if (n.areaId === ids.A1) assert.ok(!connected.has(n.id));
  }
  assert.equal(
    graph.edges.filter((e) => e.blockedBy === "g322-plan-and-panorama").length,
    47,
  );
});

test("Г-322 · all 30 ordered trips use only doors of the endpoint chain and no occupied space", () => {
  const keys = [main, ...rooms.map((k) => ids[k])];
  for (const a of keys)
    for (const b of keys) {
      if (a === b) continue;
      const r = route(a, b);
      assert.ok(r.ok && !r.partial, a + " " + b);
      assert.equal(r.transitions.length, 0);
      assert.equal(r.start.roomId, a);
      assert.equal(r.end.roomId, b);
      const related = new Set([
        a,
        b,
        graph.rooms[a].entranceVia,
        graph.rooms[b].entranceVia,
      ]);
      for (const n of r.graphNodes)
        if (graph.rooms[n.areaId]?.g322)
          assert.ok(related.has(n.areaId), n.areaId);
      for (const s of r.segments)
        for (let i = 1; i < s.points.length; i++)
          for (const zone of [...gObstacles, face("A1")])
            assert.ok(
              !crosses(s.points[i - 1], s.points[i], zone.points),
              a + " " + b + " " + i,
            );
      if (![a, b].includes(main)) assert.ok(!chain(r).includes(entry));
      if (graph.rooms[b].entranceVia === a || graph.rooms[a].entranceVia === b)
        assert.ok(r.horizontalDistanceMeters > 7);
      const reverse = route(b, a);
      assert.deepEqual(chain(r), chain(reverse).reverse());
      assert.ok(
        Math.abs(
          reverse.horizontalDistanceMeters - r.horizontalDistanceMeters,
        ) < 0.001,
      );
    }
  assert.deepEqual(chain(route(main, ids.A)), [entry, door("A")]);
  assert.deepEqual(chain(route(main, ids.B1)), [
    entry,
    seam,
    door("B"),
    door("B1"),
  ]);
  assert.deepEqual(chain(route(main, ids.G)), [
    entry,
    seam,
    door("V"),
    door("G"),
  ]);
  assert.deepEqual(chain(route(ids.G, ids.B1)), [
    door("G"),
    door("V"),
    door("B"),
    door("B1"),
  ]);
});

test("Г-322 · instruction order stays tied to the side of the glass wall and to the two real turns", () => {
  const prompts = (a, b) =>
    withCheckpointCues(route(a, b), graph, floors).steps;
  const inwards = prompts(main, ids.G);
  const outwards = prompts(ids.G, main);
  assert.match(inwards.at(-5).text, /тёмную дверь.*вдоль окон/);
  assert.match(inwards.at(-4).text, /прямо через стеклянную дверь Г-322-в/);
  assert.match(inwards.at(-3).text, /После двери.*налево.*шкафов/);
  assert.match(inwards.at(-2).text, /направо.*перегородке/);
  assert.match(outwards[0].text, /Г-322-в.*направо/);
  assert.match(outwards[1].text, /шкафами.*налево/);
  assert.match(outwards[2].text, /направо.*коридор/);
  assert.match(outwards[3].text, /тёмную дверь.*налево/);
  assert.ok(T(inwards.at(-4).position)[0] < 16.75);
  assert.ok(T(inwards.at(-3).position)[0] > 18);
  for (const [a, b] of [
    [ids.B1, ids.G],
    [ids.V, ids.G],
    [ids.G, ids.V],
  ]) {
    assert.ok(!prompts(a, b).some((p) => p.text.includes("тёмн")));
  }
  assert.match(
    prompts(main, ids.B1).at(-2).text,
    /столами и голубыми кушетками/,
  );
  assert.match(
    prompts(main, ids.A).at(-2).text,
    /Первая стеклянная дверь слева/,
  );
});

test("Г-322 · closures never use another classroom. Only the exact outer door can substitute for an unverified section", () => {
  for (const [k, parent] of [
    ["B1", "B"],
    ["G", "V"],
    ["A1", "A"],
  ]) {
    const block = k === "A1" ? [] : [door(k)];
    for (const [a, b] of [
      [main, ids[k]],
      [ids[k], main],
    ]) {
      assert.equal(findRoute(graph, a, b, { blockedEdgeIds: block }).ok, false);
      const p = route(a, b, block);
      assert.ok(p.ok && p.partial);
      const leg = a === main ? p.lastLeg : p.firstLeg;
      assert.equal(leg.viaRoomId, ids[parent]);
      assert.equal(leg.geometryAvailable, false);
      for (const e of [
        entry,
        door(parent),
        ...(parent === "A" ? [] : [seam]),
      ]) {
        assert.equal(route(a, b, [e]).ok, false);
      }
    }
  }
  for (const k of ["A", "B", "V"])
    assert.equal(route(main, ids[k], [door(k)]).ok, false);
  const inside = route(ids.A, ids.A1);
  assert.ok(inside.partial && inside.nodes.length === 1);
  assert.equal(inside.lastLeg.viaRoomId, ids.A);
});

test("Г-322 · five distinct rooms, unchanged plan numbers and three searchable entrances for the centre", () => {
  const index = places.map((p) => presentPlaceIdentity(p));
  const main = findPlaces(index, {
    query: "НОЦ медицинской радиологии и дозиметрии",
  });
  assert.deepEqual(
    new Set(main.map((p) => p.id)),
    new Set([ids.A, ids.B, ids.V]),
  );
  for (const [k, word] of [
    ["A", /оранжевыми/],
    ["B", /кушетки/],
    ["V", /вытяжные/],
    ["B1", /беговая/],
    ["G", /Номер секции указан на плане/],
  ]) {
    const p = index.find((p) => p.id === ids[k]);
    assert.equal(p.physicalLevel, 3);
    assert.equal(p.building, "Г");
    assert.equal(p.label, source.rooms[ids[k]].label);
    assert.match(placeDescription(p), word);
    assert.equal(findPlaces(index, { query: p.label })[0].id, p.id);
  }
});

test("Г-322 · 2D strokes, student pairs, PCs, stands and classroom partitions belong to the same visible rooms", () => {
  const items = Object.values(gFixtures).flat();
  const plan = g322Plan(floor);
  assert.equal(items.length, gObstacles.length);
  assert.equal(
    plan.length,
    items.reduce(
      (n, f) => n + 6 * (["pc", "paired"].includes(f.type) ? 5 : 4),
      0,
    ),
  );
  for (let i = 0; i < plan.length; i += 3)
    assert.ok(gObstacles.some((o) => inside([plan[i], plan[i + 2]], o)));
  const signs = [],
    monitors = [],
    chairs = [],
    boxes = [];
  const kit = {
    box(x, y, z, w, h, d, color, angle = 0) {
      if (y === 1.078) monitors.push([x, z]);
      if (y === 0.468 && color === 0xe48b39) chairs.push([x, z]);
      boxes.push({ x, y, z, w, d, angle });
    },
    round(x, y, z, r, h) {
      kit.box(
        x,
        y,
        z,
        2 * r,
        h,
        2 * r,
        0,
        -Math.atan2(gFrame.axisU[1], gFrame.axisU[0]),
      );
    },
    beam() {},
    shade() {},
    sign(...args) {
      signs.push(args[5][0]);
    },
    dot() {},
  };
  g322Interior(kit, { ...floor, stacked: true }, () => {});
  assert.equal(monitors.filter((p) => inside(p, face("A"))).length, 20);
  assert.equal(chairs.length, 39);
  assert.equal(signs.length, 0);
  for (const { x, y, z, w, d, angle } of boxes) {
    for (const a of [-w / 2, w / 2])
      for (const b of [-d / 2, d / 2]) {
        const [u, v] = T([
          x + a * Math.cos(angle) + b * Math.sin(angle),
          z - a * Math.sin(angle) + b * Math.cos(angle),
        ]);
        assert.ok(
          items.some(
            (r) =>
              u >= r.u - 0.0001 &&
              u <= r.x + 0.0001 &&
              v >= r.v - 0.0001 &&
              v <= r.z + 0.0001,
          ),
          JSON.stringify({ x, y, z, u, v }),
        );
      }
  }
  const labIds = g322Interior(kit, floor, () => {});
  assert.deepEqual(new Set(labIds), new Set(rooms.map((k) => ids[k])));
  assert.deepEqual(signs, ["ВЫХОД", "322А", "322Б", "322В"]);
  const model = createCampusInterior(floor);
  assert.ok(labIds.every((id) => model.userData.observedRoomIds.includes(id)));
  assert.ok(!model.userData.observedRoomIds.includes(ids.A1));
  assert.ok(
    !model.userData.roomIds.some((id) => outlines.some((p) => p.id === id)),
  );
  const filtered = {
    ...floor,
    polygons: floor.polygons.filter((p) => !p.g322),
  };
  assert.equal(g322Plan(filtered), null);
  assert.deepEqual(
    g322Interior(kit, filtered, () => {}),
    [],
  );
});

test("Г-322 · do not apply the fit to an altered floor, new doorway, relocated anchor or closed crossing", () => {
  const invalid = {
    ...raw,
    polygons: raw.polygons.filter((p) => p.id !== ids.A),
  };
  for (const patch of [
    invalid,
    { ...raw, campusId: "v-86" },
    { ...raw, source: {} },
    { ...raw, doors: raw.doors.filter((d) => d.id !== gOpenings.V.id) },
  ])
    assert.equal(withG322Floor(patch), patch);
  for (const patch of [
    { ...source, source: {} },
    { ...source, edges: source.edges.filter((e) => e.id !== entry) },
    {
      ...source,
      nodes: source.nodes.map((n) =>
        n.id === source.rooms[ids.A].nodeId ? { ...n, position: [0, 0] } : n,
      ),
    },
    {
      ...source,
      nodes: source.nodes.concat({
        kind: "door",
        id: "new",
        floorId: raw.id,
        areaId: ids.B,
        position: P([11, 1.66]),
      }),
    },
  ]) {
    assert.equal(withG322Access(patch), patch);
  }
  assert.equal(findRoute(graph, main, ids.B, { floors: [invalid] }).ok, false);
  assert.equal(
    findRoute(graph, main, ids.V, { walkingFloors: [invalid] }).ok,
    false,
  );
  const closed = withG322Access({
    ...source,
    edges: source.edges.map((e) =>
      e.id === entry ? { ...e, eligible: false } : e,
    ),
  });
  assert.equal(closed.g322, true);
  assert.equal(findRoute(closed, main, ids.A).ok, false);
});
