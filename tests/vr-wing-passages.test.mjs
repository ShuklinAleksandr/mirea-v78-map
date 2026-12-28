import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withCampusAccess } from "../src/data/routing.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  wingPassages,
  wingOnPlan,
  wingDirections,
} from "../src/data/wing-passages.js";
import { wingFloorTitle } from "../src/ui/wing-floor-title.js";
import { wingStops } from "../src/data/wing-stops.js";
import { publicStops, withPublicStops } from "../src/data/hall-stops.js";
import { findPlaces } from "../src/data/place-search.js";
import { placeLocation } from "../src/data/place-location.js";
import { corridorFixtures } from "../src/data/v78-hall-layout.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { previewDestination } from "../src/data/route-destination.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const graph = withCampusAccess(read("routing/v-78"));
const floors = Object.keys(graph.floors).map((key) =>
    read("campuses/v-78/" + key),
  ),
  f = getObservedFloorView(floors[2]);
const room = (id) => "v-78--floor-2--" + id;
const places = { А: "9yb", Г: "a3d", В: "a1v", Б: "a1m", Д: "a5a" };
const area = (id) => f.polygons.find((p) => p.id === id);
const get = (s, t) => {
  const r = findIRouteOptions(graph, s, t, { floors, walkingFloors: floors });
  assert.ok(r.ok && !r.partial);
  return withCheckpointCues(r, graph, floors);
};
for (const link of wingPassages) {
  const { wing, id, a, b } = link;
  test(
    "А2 ↔ " +
      wing +
      "3 · each way uses both recorded doorways and one instruction on the same level",
    () => {
      const polygon = area(id);
      assert.equal(wingOnPlan(polygon), link);
      assert.equal(
        wingOnPlan({ ...polygon, points: polygon.points.slice(1) }),
        undefined,
      );
      for (const [from, to] of [
        [a, b],
        [b, a],
      ]) {
        const r = get(room(places[from.building]), room(places[to.building]));
        const q = r.steps.filter((s) => s.wingPassage);
        assert.equal(q.length, 1);
        const step = q[0],
          pass = step.wingPassage;
        assert.equal(pass.from, from.building);
        assert.equal(pass.to, to.building);
        assert.equal(pass.physicalLevel, to.physicalLevel);
        assert.equal(pass.id, id);
        assert.ok(inside(pass.point, polygon));
        assert.ok(
          step.text.endsWith(
            to.physicalLevel + "-й этаж корпуса " + to.building,
          ),
        );
        assert.equal(r.transitions.length, 0);
        assert.equal(step.floorId, f.id);
        assert.ok(!step.targetFloorId);
        assert.ok(
          r.edges.findIndex((e) => e.id === from.edge) <
            r.edges.findIndex((e) => e.id === to.edge),
        );
        for (const p of [from, to]) {
          const i = r.nodes.findIndex((n) => n.id === p.inner);
          assert.ok(i > 0);
          const o = r.nodes.find((n) => n.id === p.outer);
          const line = f.doors.find((d) => d.id === p.portal);
          const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
          const mid = line.a.map((v, k) => (v + line.b[k]) / 2);
          assert.ok(
            len(o.position, mid) +
              len(mid, r.nodes[i].position) -
              len(o.position, r.nodes[i].position) <
              0.001,
          );
        }
        const layer = createRouteLayer(r, f.id, { floor: f });
        assert.deepEqual(
          layer.labels.filter((l) => l.type === "passage"),
          [{ text: pass.label, type: "passage", point: pass.point }],
        );
        disposeRouteLayer(layer);
      }
    },
  );
}

test("All twelve inter-wing journeys name the two crossings in order without splitting the plan", () => {
  for (const a of ["Б", "В", "Г", "Д"])
    for (const b of ["Б", "В", "Г", "Д"]) {
      if (a === b) continue;
      const r = get(room(places[a]), room(places[b]));
      assert.equal(r.transitions.length, 0);
      const p = r.steps.filter((s) => s.wingPassage);
      assert.deepEqual(
        p.map((s) => [s.wingPassage.from, s.wingPassage.to]),
        [
          [a, "А"],
          ["А", b],
        ],
      );
      assert.ok(p[0].checkpoint.distance < p[1].checkpoint.distance);
      assert.equal(r.segments.length, 1);
      const stale = [];
      wingDirections({ ...graph, source: {} }, r.segments[0], stale, r.edges);
      assert.equal(stale.length, 0);
      wingDirections(
        graph,
        r.segments[0],
        stale,
        r.edges.filter((e) => e.kind !== "door"),
      );
      assert.equal(stale.length, 0);
    }
});
test("Picking and tracking protect seats in А and sidelights inside the link", () => {
  const guard = createRouteTrackingSurfaceGuard(floors[2]);
  const layout = corridorFixtures(f);
  assert.equal(layout.length, 71);
  for (const { x, z, kind, areaId } of layout) {
    assert.equal(pickLocationSurface(f, [x, z]), null, areaId + " " + kind);
    assert.ok(!guard([x, z], [x, z]), areaId + " " + kind);
  }
  assert.equal(getObservedFloorView(f).fixedObstacles, f.fixedObstacles);
});
test("Meeting in a link uses both level numbers and an exit instruction only on departure", () => {
  for (const { wing, id } of wingPassages) {
    const point = area(id).center;
    const pin = previewDestination(
      graph,
      floors[2],
      {
        campusId: "v-78",
        floorId: f.id,
        point,
        ...pickLocationSurface(f, point),
      },
      floors,
    );
    assert.ok(pin.ok);
    const { endpoint } = pin;
    assert.equal(endpoint.areaId, id);
    assert.equal(endpoint.label, "Переход А–" + wing);
    assert.ok(endpoint.caption.endsWith("А, 2 этаж ↔ " + wing + ", 3 этаж"));
    assert.equal(endpoint.physicalLevel, null);
    for (const to of ["А", wing]) {
      const target = room(places[to]);
      const forward = get(endpoint, target),
        reverse = get(target, endpoint);
      assert.equal(forward.steps[0].wingPassage.to, to);
      assert.ok(!reverse.steps.some((s) => s.wingPassage));
      assert.deepEqual(forward.start.point, reverse.end.point);
    }
  }
});

test("The five long-walk checkpoints across A name two different buffets, the hall entrance and two doors in travel order", () => {
  const g = room(places.Г),
    b = room(places.Б);
  const signs = (a, b) => get(a, b).steps.filter((s) => s.galleryLandmarkId);
  const steps = signs(g, b);
  const ids = steps.map((s) => s.galleryLandmarkId);
  assert.equal(steps.length, 5);
  assert.equal(new Set(ids).size, 5);
  assert.deepEqual(
    signs(b, g).map((s) => s.galleryLandmarkId),
    ids.slice().reverse(),
  );
  assert.match(steps[0].text, /буфет.*со стороны Г/);
  assert.match(steps[1].text, /проход в главный холл/);
  assert.match(steps[2].text, /буфет.*со стороны В/);
  assert.match(steps[3].text, /А-212/);
  assert.match(steps[4].text, /А-3/);
  for (const step of steps) {
    assert.equal(step.kind, "checkpoint");
    assert.ok(!step.targetFloorId && !step.landmarkRoomId);
  }
  const r = findIRouteOptions(graph, g, b, { floors, walkingFloors: floors });
  const stale = withCheckpointCues(r, graph, [{ ...floors[2], source: {} }]);
  assert.ok(!stale.steps.some((s) => s.galleryLandmarkId));
});
test("The long windows and the glass enclosure of В-316 are still walls on exactly the original lines", () => {
  const screens = f.walls.filter((w) => w.wingWindow);
  assert.equal(screens.length, 13);
  assert.equal(screens.filter((w) => w.wingWindow.kind === "foyer").length, 3);
  assert.equal(
    screens.filter((w) => w.wingWindow.kind.startsWith("v316")).length,
    2,
  );
  assert.equal(
    f.fixedObstacles.filter((w) => w.source === "gallery-pipes").length,
    5,
  );
  const guard = createRouteTrackingSurfaceGuard(floors[2]);
  for (const w of screens) {
    const { wingWindow, ...wall } = w;
    assert.ok(floors[2].walls.some((q) => q.a === w.a && q.b === w.b));
    const mid = wall.a.map((v, k) => (v + wall.b[k]) / 2);
    assert.ok(!guard(mid, mid));
    assert.equal(pickLocationSurface(f, mid), null);
  }
  const changed = structuredClone(floors[2]);
  changed.doors.find((d) => d.id === f.id + "-door-185").a[1] += 0.15;
  assert.ok(
    !getObservedFloorView(changed).walls.some((w) =>
      w.wingWindow?.kind.startsWith("v316"),
    ),
  );
});

test("Б, В, Г, Д · destination search keeps the physical floor and each recorded exit separate", () => {
  const all = [...read("search-index"), ...publicStops].filter(
    (p) => p.campusId === "v-78",
  );
  assert.deepEqual(
    new Set(findPlaces(all, { query: "переходы" })),
    new Set(wingStops),
  );
  const extended = withPublicStops(graph);
  for (const [i, p] of wingStops.entries()) {
    const wing = p.building;
    const dest = extended.rooms[p.id];
    assert.equal(dest.originAreaId, p.approach.area);
    assert.equal(dest.nodeId, p.approach.node);
    assert.equal(dest.physicalLevel, 3);
    const node = graph.nodes.find((n) => n.id === dest.nodeId);
    assert.equal(node.kind, "waypoint");
    assert.equal(node.roomId, null);
    assert.deepEqual(node.position, p.center);
    assert.ok(inside(p.center, area(p.approach.area)));
    assert.ok(
      createRouteTrackingSurfaceGuard(floors[2])(
        p.center,
        p.center,
        p.approach.area,
      ),
    );
    assert.equal(placeLocation(p, f).summary, "Корпус " + wing + " · 3 этаж");
    assert.equal(
      p.placeEvidence.scene,
      ["mirea-004", "mirea-073", "mirea-132", undefined][i],
    );
    for (const query of [
      "переход А-" + wing,
      "переход " + wing + " – А",
      "переход в корпус " + wing,
      ["ИРИ", "ИПТИП", "ИИИ", "коридор Д у перехода"][i],
    ])
      assert.equal(findPlaces(all, { query })[0]?.id, p.id, query);
  }
  assert.equal(wingStops.length, 4);
});

test("А2 · the four arrivals are public waypoints. No stairs, extra thresholds or automatic jump past a closure", () => {
  const main = room(places.А);
  for (const p of wingStops) {
    const link = wingPassages.find((q) => q.wing === p.building);
    const inward = get(main, p.id),
      outward = get(p, main);
    assert.deepEqual(inward.end.point, p.center);
    assert.deepEqual(outward.start.point, p.center);
    assert.equal(inward.end.roomId, p.id);
    assert.equal(
      wingFloorTitle(inward, inward.segments[0]),
      "А·2 → " + p.building + "·3",
    );
    assert.equal(
      wingFloorTitle(outward, outward.segments[0]),
      p.building + "·3 → А·2",
    );
    assert.equal(inward.steps.at(-1).text, p.arrival);
    for (const path of [inward, outward]) {
      assert.equal(path.transitions.length, 0);
      assert.equal(path.segments.length, 1);
      const actions = path.steps.filter((s) => s.wingPassage);
      assert.equal(actions.length, 1);
      assert.equal(
        actions[0].wingPassage.to,
        path === inward ? p.building : "А",
      );
      assert.equal(
        actions[0].wingPassage.physicalLevel,
        path === inward ? 3 : 2,
      );
      assert.ok(path.nodes.every((n) => n.floorId === f.id));
    }
    for (const end of [link.a, link.b]) {
      for (const [from, to] of [
        [main, p],
        [p.id, main],
      ]) {
        const r = findIRouteOptions(graph, from, to, {
          floors,
          walkingFloors: floors,
          blockedEdgeIds: [end.edge],
        });
        assert.equal(r.code, "no-path");
        assert.ok(!r.segments);
      }
      const sameWing = findIRouteOptions(
        graph,
        room(places[p.building]),
        p.id,
        { floors, walkingFloors: floors, blockedEdgeIds: [end.edge] },
      );
      assert.ok(sameWing.ok && !sameWing.partial);
      assert.ok(!sameWing.nodes.some((n) => n.areaId === link.id));
    }
    for (const q of wingStops) {
      if (q === p) continue;
      const r = get(p.id, q.id);
      assert.equal(
        wingFloorTitle(r, r.segments[0]),
        p.building + "·3 → А·2 → " + q.building + "·3",
      );
      assert.equal(r.transitions.length, 0);
      assert.deepEqual(
        r.steps.filter((s) => s.wingPassage).map((s) => s.wingPassage.to),
        ["А", q.building],
      );
    }
  }
});

test("А2 · an edited floor, reassigned waypoint or missing threshold cannot create a named wing stop", () => {
  function replace(g, key, which, edit) {
    return {
      ...g,
      [key]: g[key].map((item) =>
        item.id === which ? { ...item, ...edit } : item,
      ),
    };
  }
  const stale = withPublicStops({
    ...graph,
    source: { ...graph.source, sha256: "other" },
  });
  for (const p of wingStops) {
    assert.ok(!stale.rooms[p.id]);
    const link = wingPassages.find((q) => q.wing === p.building);
    for (const g of [
      replace(graph, "nodes", p.approach.node, { position: [0, 0] }),
      replace(graph, "nodes", p.approach.node, {
        roomId: room(places[p.building]),
      }),
      replace(graph, "nodes", link.a.inner, { position: p.center }),
      replace(graph, "nodes", link.b.outer, { areaId: link.id }),
      replace(graph, "edges", link.a.edge, { eligible: false }),
      replace(graph, "edges", link.b.edge, { kind: "corridor" }),
    ])
      assert.ok(!withPublicStops(g).rooms[p.id], p.id);
  }
});

test("И2 and В3 on the same sheet have distinct captions on both sides of the library or outdoor section", () => {
  const front = wingStops.find((p) => p.building === "В");
  const guest = room("a7o");
  for (const [a, b] of [
    [front, guest],
    [guest, front],
  ]) {
    const paths = findIRouteOptions(graph, a, b, {
      floors,
      walkingFloors: floors,
    });
    assert.deepEqual(
      paths.routeOptions.map((o) => o.id),
      ["library", "street"],
    );
    for (const option of paths.routeOptions) {
      const path = withCheckpointCues(option.route, graph, floors);
      const visits = path.segments.filter((s) => s.floorId === f.id);
      assert.deepEqual(
        visits.map((s) => wingFloorTitle(path, s)),
        a === front ? ["В·3 → А·2", null] : [null, "А·2 → В·3"],
      );
    }
  }
  const short = get(front, room(places.В));
  assert.equal(wingFloorTitle(short, short.segments[0]), "В·3");
  const between = get(room(places.А), room(places.Г));
  assert.equal(wingFloorTitle(between, between.segments[0]), "А·2 → Г·3");
  assert.equal(
    wingFloorTitle({ ...between, campusId: "v-86" }, between.segments[0]),
    null,
  );
  assert.equal(
    wingFloorTitle({ ...between, steps: [] }, between.segments[0]),
    null,
  );
});
