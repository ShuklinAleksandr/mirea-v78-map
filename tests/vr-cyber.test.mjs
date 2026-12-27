import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { withCampusAccess } from "../src/data/routing.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeLocation,
  placeDescription,
} from "../src/data/place-location.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import { withFirstFloorPassages } from "../src/data/v78-first-floor.js";
import { withVrLocations, vrObservation } from "../src/data/vr-places.js";
import {
  cyberArea,
  cyberEntry,
  cyberFrame,
  withCyberVestibuleAccess,
} from "../src/data/cyber-entrance.js";
import { nearPortal, toLocal, toPlan } from "../src/data/standard-stairs.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { iStairScreen } from "../src/map/i-hall.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
const { graph, floors, places, source, rawFloors } = load("v-78");
const floor = floors[1];
const main = "v-78--floor-2--9yb";
const sign = "v-78--floor-1--6hv";
const target = places.find((p) => p.id === cyberArea);
const glass = "cyber-vestibule-glass";
const byNode = new Map(graph.nodes.map((n) => [n.id, n]));
const atThreshold = (p) => nearPortal(p, [-50.62232, 56.6461]);

test("Киберзона · one building and physical floor in search, card and routing, without rewriting the index", () => {
  const index = places.map((r) => presentPlaceIdentity(r));
  const place = index.find((p) => p.id === cyberArea);
  for (const query of [
    "Киберзона",
    "кибер зона",
    "Киберспортивный центр",
    "киберспорт",
  ]) {
    assert.equal(findPlaces(index, { query })[0]?.id, place.id, query);
  }
  for (const r of [
    target,
    place,
    floor.polygons.find((p) => p.id === cyberArea),
  ]) {
    const info = placeLocation(r, floor);
    assert.equal(info.summary, "Корпус И · 1 этаж");
    assert.equal(info.locationEvidence.scene, "mirea-238");
    assert.equal(
      placeDescription(presentPlaceIdentity(r, floor)),
      place.photoHint,
    );
  }
  assert.equal(place.placeType, "Киберспортивный центр");
  assert.match(place.photoHint, /витрина с кубками/);
  assert.equal(places.filter((r) => r.id === cyberArea).length, 1);
  assert.equal(target.building, null);
  assert.equal(source.rooms[cyberArea].building, null);
  assert.equal(graph.rooms[cyberArea].building, "И");
  assert.equal(graph.rooms[cyberArea].nodeId, source.rooms[cyberArea].nodeId);
  assert.equal(graph.rooms[cyberArea].physicalLevel, 1);
  assert.deepEqual(presentPlaceIdentity(place), place);
  assert.equal(withVrLocations(graph), graph);
});

test("И1 · the library and street alternatives both reach 64x, internal trips stay in И", () => {
  for (const g of [source, graph]) {
    for (const to of [target, cyberArea]) {
      const r = findIRouteOptions(g, main, to, {
        floors,
        walkingFloors: floors,
      });
      assert.deepEqual(
        r.routeOptions.map((o) => o.id),
        ["library", "street"],
      );
      for (const { route } of r.routeOptions) {
        assert.equal(route.end.roomId, cyberArea);
        assert.ok(atThreshold(route.end.point));
        assert.ok(
          route.steps.some((s) => s.text.includes("под лестничной площадкой")),
        );
        const end = route.segments.at(-1).nodes.at(-1);
        assert.equal(end.physicalLevel, 1);
        assert.equal(end.building, "И");
        assert.ok(end.sourceNodeIds.every((id) => id.endsWith(":door:64x")));
      }
      const same = findIRouteOptions(g, sign, to, { floors });
      assert.equal(same.routeOptions, undefined);
      assert.equal(same.segments.length, 1);
      assert.ok(atThreshold(same.end.point));
      const back = findIRouteOptions(g, to, "v-78--floor-3--cy7", { floors });
      assert.ok(atThreshold(back.start.point));
      assert.deepEqual(
        back.segments.map((s) => [
          s.nodes[0].building,
          s.nodes[0].physicalLevel,
        ]),
        [
          ["И", 1],
          ["И", 2],
          ["И", 3],
        ],
      );
    }
  }
});

test("mirea-238/239 · L-shaped glass, two open pivots, a closed panel and the original single entrance", () => {
  assert.ok(floor.cyberVestibule);
  const screen = floor.walls.filter((w) => w.source === glass);
  assert.equal(screen.length, 3);
  const [l, r] = screen;
  assert.deepEqual(r.b, screen[2].a);
  const { front, left, right } = cyberEntry;
  assert.ok(nearPortal(l.b, toPlan(cyberFrame, [front, left])));
  assert.ok(nearPortal(r.a, toPlan(cyberFrame, [front, right])));
  const panels = floor.walls.filter(
    (w) => w.scene === "mirea-238" && w.source === "plan-door-no-public-link",
  );
  assert.equal(panels.length, 1);
  const [leaf] = panels;
  const i = floor.walls.indexOf(leaf);
  assert.deepEqual(floor.walls[i - 1].b, leaf.a);
  assert.deepEqual(floor.walls[i + 1].a, leaf.b);
  assert.ok(
    floor.walls.every(
      (w) =>
        !nearPortal(w.a, [-53.372, 57.5074]) ||
        !nearPortal(w.b, [-52.375, 60.5804]),
    ),
  );
  const doors = graph.nodes.filter(
    (n) => n.areaId === cyberArea && n.kind === "door",
  );
  assert.deepEqual(
    doors.map((d) => d.id),
    ["v-78:floor-1:6id:door:64x"],
  );
  assert.ok(floor.doors.every((d) => !nearPortal(d.a, leaf.a)));
  assert.equal(rawFloors[1].cyberVestibule, undefined);
  assert.ok(floor.walls.some((w) => nearPortal(w.a, screen[2].b)));
});

test("The five shortcuts through the glass are absent, all internal points still connect through the inner opening", () => {
  const room = graph.nodes.filter((n) => n.areaId === cyberArea);
  const adj = new Map(room.map((n) => [n.id, []]));
  const doors = floor.fixedObstacles.filter((w) => w.source === glass);
  assert.equal(doors.length, 4);
  let cut = 0,
    transits = 0;
  for (const e of graph.edges) {
    if (!adj.has(e.from) || !adj.has(e.to)) continue;
    const a = byNode.get(e.from),
      b = byNode.get(e.to);
    const hits = doors.some((w) =>
      segmentCrossesSurveyInterior(a.position, b.position, w.points),
    );
    if (e.blockedBy === glass) {
      cut++;
      assert.ok(hits && !e.eligible);
    } else if (e.eligible) {
      assert.ok(!hits, e.id);
      if (a.walkingAdjustment === glass || b.walkingAdjustment === glass) {
        transits++;
        const d = Math.hypot(...a.position.map((v, j) => v - b.position[j]));
        assert.ok(Math.abs(e.distanceMeters - d) < 1e-6);
      }
      adj.get(e.from).push(e.to);
      if (e.bidirectional) adj.get(e.to).push(e.from);
    }
  }
  assert.equal(cut, 5);
  assert.ok(transits >= 4);
  const queue = new Set(["v-78:floor-1:6id:door:64x"]);
  for (const key of queue) for (const id of adj.get(key)) queue.add(id);
  assert.equal(queue.size, room.length);
  const uv = toLocal(cyberFrame, byNode.get("v-78:floor-1:6id:n27").position);
  assert.ok(Math.abs(uv[0] - cyberEntry.front) < 1e-5);
  assert.ok(uv[1] > cyberEntry.left + 0.45 && uv[1] < cyberEntry.right - 0.45);
});

test("И2 · glass only on three fixed lengths around the same two landing doors", () => {
  for (const f of floors) {
    const drawn = indoorOpenings(f.walls, f.doors, f.id);
    const screen = iStairScreen(f, drawn);
    if (f.level !== 2) {
      assert.equal(screen, drawn);
      continue;
    }
    const panes = screen.walls.filter((w) => w.iScreen);
    assert.equal(panes.length, 3);
    assert.equal(screen.doors, drawn.doors);
    const doors = [326, 325].map((i) =>
      screen.doors.find((d) => d.id === f.id + "-door-" + i),
    );
    for (const [i, d] of doors.entries()) {
      assert.ok(nearPortal(panes[i].b, d.a));
      assert.ok(nearPortal(panes[i + 1].a, d.b));
    }
    const changed = {
      ...drawn,
      doors: drawn.doors.filter((d) => d !== doors[0]),
    };
    assert.equal(iStairScreen(f, changed), changed);
    assert.equal(iStairScreen({ ...f, source: null }, drawn), drawn);
  }
  const objects = createCampusInterior({
    ...floor,
    polygons: floor.polygons.filter((p) => p.id === cyberArea),
  });
  assert.ok(objects.getObjectByName("box-glass")?.count >= 6);
  objects.traverse((c) => {
    c.geometry?.dispose();
    c.material?.map?.dispose();
    c.material?.dispose();
  });
});

test("VR observations are scoped to matching documents, plans, controls and graph positions", () => {
  for (const patch of [
    { center: [0, 0] },
    { label: "Другое" },
    { kind: "hall" },
    { floorId: "v-78-floor2" },
    { building: "В" },
    { physicalLevel: 3 },
    { campusId: "s-20" },
  ]) {
    const p = { ...target, ...patch };
    assert.equal(vrObservation(p), null);
    assert.equal(presentPlaceIdentity(p), p);
  }
  const bad = {
    ...source,
    nodes: source.nodes.map((n) =>
      n.id === source.rooms[cyberArea].nodeId ? { ...n, position: [0, 0] } : n,
    ),
  };
  assert.equal(withVrLocations(bad), bad);
  const moved = withCampusAccess({
    ...source,
    nodes: source.nodes.map((n) =>
      n.id === "v-78:floor-1:6id:n27" ? { ...n, position: [0, 0] } : n,
    ),
  });
  assert.equal(moved.cyberVestibule, undefined);
  assert.equal(withCyberVestibuleAccess(graph), graph);
  const raw = rawFloors[1];
  for (const p of [
    { polygons: raw.polygons.filter((p) => p.id !== cyberArea) },
    { walls: raw.walls.filter((w) => !nearPortal(w.a, [-52.9438, 58.8272])) },
    { doors: raw.doors.filter((d) => !d.id.endsWith("-397")) },
  ]) {
    const f = withFirstFloorPassages({ ...raw, ...p });
    assert.equal(f.cyberVestibule, undefined);
    assert.ok(!(f.fixedObstacles || []).some((w) => w.source === glass));
  }
});
