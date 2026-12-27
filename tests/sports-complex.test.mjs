import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { facilityDestinations } from "../src/data/entrance-hints.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import {
  SPORTS_HALLS,
  SPORTS_LOBBY,
  withSportsJunction,
  withSportsComplexGraph,
} from "../src/data/sports-complex.js";
import {
  D_PLAN,
  SPORTS_PLAN,
  SPORTS_EDGE,
  sportsGallery,
  sportsPinFloor,
  withSportsPassageFloors,
} from "../src/data/sports-passage.js";
import {
  HALL_STAIR_EDGE,
  lowerSportsSegment,
  sportsSegmentTitle,
  upperSportsSegment,
  withUpperSportsView,
  withLowerSportsView,
} from "../src/data/sports-stair.js";
import { pointInLocationPolygon } from "../src/location.js";
import {
  getMapStairMarkers,
  withConfirmedStairSearch,
  mappedStairLayouts,
  getStairRoutePaths,
} from "../src/map/stairs.js";
import { AtlasScene } from "../src/map/scene.js";
import { sportsGalleryExterior } from "../src/map/sports-gallery.js";
import { LARGE_HALL, sportsEquipment } from "../src/map/sports-interior.js";
import {
  pairedSportsLevel,
  focusedSportsLevel,
  sportsEntryCamera,
  sportsRouteExclusion,
} from "../src/map/sports-levels.js";
import {
  createRouteLayer,
  disposeRouteLayer,
  routeBounds,
} from "../src/map/route.js";

const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + name + ".json", import.meta.url)),
  );
const graph = read("routing/v-78");
const plans = [0, 1, 2, 3, 4].map((n) => read("campuses/v-78/v-78-floor" + n));
const floors = withSportsPassageFloors(plans);
const [lower, d2, d3] = floors;
const key = (name) =>
  Object.keys(graph.rooms).find((id) => graph.rooms[id].label === name) || name;
const route = (a, b, blockedEdgeIds = []) =>
  findIRouteOptions(graph, key(a), key(b), {
    floors: plans,
    walkingFloors: plans,
    blockedEdgeIds,
  });
const lowerHall = "v-78--floor-0--24v";
const layout = (floor, edge) =>
  mappedStairLayouts(floor)
    .map((m) => m.layout)
    .find((l) => l?.sourceMarkerIds?.includes(edge));
const approx = (a, b, tolerance = 1e-5) =>
  assert.ok(Math.abs(a - b) < tolerance, a + " vs " + b);

test("Д passage requires both matching plans, source walls and stair portals", () => {
  assert.equal(d2.sportsPassage.building, "Д");
  assert.equal(d2.buildingLevels.Д, 2);
  assert.equal(d3, plans[2]);
  assert.ok(!plans[0].sportsPassage && !plans[1].sportsPassage);
  assert.equal(withSportsPassageFloors(floors), floors);
  for (const plan of plans.slice(0, 2)) {
    const prepared = sportsPinFloor(plan, plans);
    assert.ok(prepared.sportsPassage);
    assert.equal(sportsPinFloor(plan, plans), prepared);
    assert.equal(sportsPinFloor(plan, [plan]), plan);
    const peer = plans[plan === plans[0] ? 1 : 0];
    assert.equal(sportsPinFloor(plan, [plan, { ...peer, walls: [] }]), plan);
  }
  for (const changes of [
    { campusId: "another" },
    { walls: [] },
    { markers: [] },
    { transitions: [] },
    { source: { svgSha256: "updated" } },
  ]) {
    const edited = [plans[0], { ...plans[1], ...changes }];
    assert.equal(withSportsPassageFloors(edited), edited);
  }
  for (const plan of [d2, lower]) {
    assert.equal(
      plan.polygons.filter((p) => p.sourceGeometry === "sports-gallery").length,
      1,
    );
    assert.ok(plan.walls.filter((w) => w.part === "jamb").length === 2);
    for (const id of [SPORTS_EDGE, HALL_STAIR_EDGE]) {
      assert.equal(
        getMapStairMarkers(plan).filter((m) => m.sourceIds.includes(id)).length,
        1,
      );
    }
  }
  const exterior = read("exterior-shells").campuses["v-78"];
  const view = sportsGalleryExterior(exterior, d2);
  assert.equal(view.planFootprints.length, exterior.footprints.length - 1);
  assert.equal(view.displayShells.length, exterior.displayShells.length + 2);
  assert.equal(sportsGalleryExterior(exterior, plans[1]), exterior);
});

test("only four matched corridor intersections open; no source room or door is edited", () => {
  assert.equal(lower.sportsJunction.openings.length, 4);
  const plan = withSportsJunction(plans[0]);
  assert.equal(plan.walls.length, plans[0].walls.length - 4);
  assert.equal(plan.doors, plans[0].doors);
  assert.equal(plan.polygons, plans[0].polygons);
  const missing = { ...plans[0], walls: plan.walls };
  assert.equal(withSportsJunction(missing), missing);
  const view = withSportsComplexGraph(graph);
  assert.equal(view.edges.length, graph.edges.length + 4);
  assert.ok(!graph.rooms[SPORTS_LOBBY] && view.rooms[SPORTS_LOBBY]);
  assert.equal(withSportsComplexGraph(view), view);
  for (const passage of lower.sportsJunction.openings) {
    const edge = view.edges.find((e) => e.id === passage.id);
    assert.ok(edge.eligible && edge.bidirectional && edge.kind === "corridor");
    const moved = {
      ...graph,
      nodes: graph.nodes.map((n) =>
        n.id === edge.from ? { ...n, position: [0, 0] } : n,
      ),
    };
    assert.equal(withSportsComplexGraph(moved), moved);
  }
});
test("sports terms, spaces, inflections and one typo find the right entrance or hall", () => {
  const places = facilityDestinations(
    read("search-index").filter((r) => r.campusId === "v-78"),
    floors,
  );
  const withStairs = withConfirmedStairSearch(places, floors);
  assert.ok(withStairs.some((p) => p.id === SPORTS_LOBBY));
  assert.equal(
    withStairs.filter((p) => p.geometrySource === "sports-hall-flight").length,
    2,
  );
  const search = (query) =>
    findNextPlaces(places, { query, floorId: SPORTS_PLAN, campusId: "v-78" });
  for (const query of [
    "спорт комплекс",
    "спорткомлекс",
    "спортивный комплекс",
    "ФОК",
    "до спорткомплекса",
  ])
    assert.equal(search(query)[0]?.id, SPORTS_LOBBY, query);
  for (const query of [
    "спорт зал",
    "спортзал",
    "спортзалл",
    "спортивный зал",
    "большой зал",
    "баскетбол",
    "волейбол",
    "мини-футбол",
  ])
    assert.equal(search(query)[0]?.id, LARGE_HALL, query);
  for (const query of ["физра", "спортзал"])
    for (const id of Object.keys(SPORTS_HALLS))
      assert.ok(search(query).some((p) => p.id === id));
  for (const q of ["душевые", "раздевалки"]) assert.ok(search(q).length > 2);
  assert.equal(search("спортзал42").length, 0);
  assert.equal(search("Д-201")[0].id, key("Д-201"));
});

test("main entrance, Д and other wings reach all three halls and the lobby via Д in both directions", () => {
  for (const from of ["Главный вход", "Д-201", "Д-225", "Г-103-1", "И-205-а"]) {
    for (const id of [SPORTS_LOBBY, ...Object.keys(SPORTS_HALLS)]) {
      for (const [a, b] of [
        [from, id],
        [id, from],
      ]) {
        const r = route(a, b);
        assert.equal(r.ok, true, a + " → " + b);
        assert.equal(r.start.roomId, key(a));
        assert.equal(r.end.roomId, key(b));
        assert.equal(
          r.transitions.filter((t) => t.sourceEdgeId === SPORTS_EDGE).length,
          1,
        );
        assert.equal(
          r.transitions.filter((t) => t.sourceEdgeId === HALL_STAIR_EDGE)
            .length,
          Number(id === LARGE_HALL),
        );
        assert.ok(!r.firstLeg && !r.lastLeg);
      }
    }
  }
  for (const id of [SPORTS_EDGE, HALL_STAIR_EDGE])
    assert.equal(route("Д-201", LARGE_HALL, [id]).code, "no-path");
  assert.ok(route("Д-201", lowerHall, [HALL_STAIR_EDGE]).ok);
});
test("the walk goes through the windowed section, between flights and under the landing on the way to changing rooms", () => {
  const r = route("Д-201", lowerHall);
  const last = r.segments.at(-1);
  assert.ok(r.steps.some((s) => s.text.includes("окнами")));
  assert.ok(r.steps.some((s) => s.text.includes("под площадкой")));
  const reverse = route(lowerHall, "Д-201");
  assert.ok(
    reverse.steps.some((s) => s.text.includes("под площадкой к переходу")),
  );
  assert.ok(reverse.steps.some((s) => s.text.includes("на этаже раздевалок")));
  assert.ok(!reverse.steps.some((s) => s.text.includes("уровень 0")));
  assert.equal(reverse.start.label, "Нижний зал");
  assert.equal(r.transitions[0].geometryStatus, "schematic-gallery");
  const { frame, flights, landings } = layout(lower, HALL_STAIR_EDGE);
  const shadow = landings.find((l) => l.overPassage);
  const lateral = (p) =>
    p.reduce((v, x, i) => v + (x - frame.origin[i]) * frame.axisU[i], 0) /
    frame.size[0];
  const through = last.nodes.filter(
    (n) => n.sportsPassage && n.areaId === SPORTS_LOBBY,
  );
  assert.ok(through.length >= 2);
  for (const n of through) {
    const x = lateral(n.position);
    assert.ok(x > shadow.points[0][0] && x < shadow.points[1][0]);
  }
  const [left, right] = flights;
  assert.ok(left.from[0] < 0.5 && right.from[0] > 0.5);
  assert.ok(left.from[1] > left.to[1] && right.from[1] < right.to[1]);
  assert.equal(left.topFraction, right.baseFraction);
  assert.equal(left.topFraction, shadow.elevationFraction);
});
test("the turn, straight passage and ascent share a stable close-up only in the lower vestibule", () => {
  const steps = route("Д-201", LARGE_HALL).steps;
  const turn = steps.find((s) => s.text.includes("к лестнице в большой зал"));
  const ascent = steps.find(
    (s) => s.targetFloorId === D_PLAN && s.floorId === SPORTS_PLAN,
  );
  const straight = route("Д-201", lowerHall).steps.find((s) =>
    s.text.includes("под площадкой"),
  );
  const focus = sportsEntryCamera(lower, turn.position);
  assert.ok(focus?.options.fitPoints.length);
  assert.deepEqual(sportsEntryCamera(lower, ascent.position), focus);
  assert.deepEqual(sportsEntryCamera(lower, straight.position), focus);
  assert.equal(sportsEntryCamera(d2, turn.position), null);
  assert.equal(sportsEntryCamera(lower, [0, 0]), null);
  assert.equal(sportsEntryCamera(lower, sportsGallery.first), null);
});
test("flight polylines line up exactly with both landings and retrace the same three-dimensional path on return", () => {
  const outward = route("Д-201", LARGE_HALL);
  const back = route(LARGE_HALL, "Д-201");
  assert.equal(outward.end.label, "Большой зал");
  assert.equal(back.start.label, "Большой зал");
  assert.ok(
    outward.steps.some((s) => s.text.includes("дважды поверните налево")),
  );
  assert.ok(
    back.steps.some((s) => s.text.includes("дважды поверните направо")),
  );
  assert.ok(!outward.steps.slice(-2).some((s) => s.kind === "turn"));
  for (const edge of [SPORTS_EDGE, HALL_STAIR_EDGE]) {
    const path = (r, f) =>
      getStairRoutePaths(r, f).find((p) => p.sourceEdgeId === edge);
    const bottom = path(outward, lower),
      top = path(outward, d2);
    assert.ok(bottom.points.length > 20);
    assert.deepEqual(path(back, lower).points.slice().reverse(), bottom.points);
    assert.equal(top.points.length, bottom.points.length);
    top.points.forEach(([x, y, z], i) => {
      const p = bottom.points[i];
      approx(p[0], x);
      approx(p[1] - y, 3.6);
      approx(p[2], z);
    });
    for (const p of [top, bottom]) {
      const [x, , z] = p.anchorAtEnd ? p.points.at(-1) : p.points[0];
      approx(x, p.sourcePoint[0]);
      approx(z, p.sourcePoint[1]);
    }
  }
});
test("two visits to source plan 1 have distinct route lines, bounds, stairs and endpoints", () => {
  const r = route("Д-201", LARGE_HALL);
  assert.deepEqual(r.segments.map(upperSportsSegment), [false, false, true]);
  const stairPaths = getStairRoutePaths(r, d2);
  for (const upper of [false, true]) {
    const exclude = sportsRouteExclusion(
      { ...d2, sportsUpper: upper },
      upper ? null : { floor: lower },
      r,
    );
    const layer = createRouteLayer(r, D_PLAN, { exclude, stairPaths });
    assert.deepEqual(
      layer.paths.map((p) => p.sourceSegmentIndex),
      [upper ? 2 : 0],
    );
    assert.equal(
      layer.labels.some((p) => p.type === "end"),
      upper,
    );
    assert.equal(
      layer.labels.some((p) => p.type === "start"),
      !upper,
    );
    assert.ok(
      layer.group.children.some(
        (c) =>
          c.userData.sourceEdgeId === (upper ? HALL_STAIR_EDGE : SPORTS_EDGE),
      ),
    );
    assert.ok(
      !layer.group.children.some(
        (c) =>
          c.userData.sourceEdgeId === (upper ? SPORTS_EDGE : HALL_STAIR_EDGE),
      ),
    );
    const bounds = routeBounds(r, D_PLAN, 0, exclude);
    assert.ok(upper ? bounds[3] < -60 : bounds[1] > -60);
    disposeRouteLayer(layer);
  }
  assert.equal(sportsRouteExclusion(plans[1], null, r), null);
});
test("manual and simulated GPS starts resolve to the correct deck without bypassing a closed stair", () => {
  const start = (floor, point, source = "manual") =>
    makeCurrentRouteEndpoint(
      {
        campusId: "v-78",
        source,
        floorEvidence: "manual",
        floorId: floor.id,
        point,
        timestamp: Date.now(),
        accuracyMeters: 6,
      },
      { snapToRoute: true },
    ).endpoint;
  for (const source of ["manual", "gps"]) {
    for (const f of [d2, lower]) {
      const ep = start(f, f.sportsPassage.center, source);
      const forward = route(ep, LARGE_HALL);
      const backward = route(ep, "Д-201");
      assert.ok(forward.ok && backward.ok);
      assert.equal(
        forward.transitions.some((t) => t.sourceEdgeId === SPORTS_EDGE),
        f === d2,
      );
      assert.equal(
        backward.transitions.some((t) => t.sourceEdgeId === SPORTS_EDGE),
        f === lower,
      );
    }
    assert.ok(!route(start(d2, sportsGallery.first, source), LARGE_HALL).ok);
  }
  assert.ok(
    !route(start(d2, d2.sportsPassage.center), LARGE_HALL, [SPORTS_EDGE]).ok,
  );
});
function scene(plan) {
  return Object.assign(Object.create(AtlasScene.prototype), {
    floors,
    campus: { id: "v-78" },
    model: new THREE.Group(),
    context: new THREE.Group(),
    selection: new THREE.Group(),
    hover: new THREE.Group(),
    labelLayer: { replaceChildren() {} },
    addLabel() {
      return null;
    },
    invalidate() {},
    refreshUserLocation() {},
    setRouteGuidance() {},
    floorHeight: 3.6,
    wallHeight: 2.7,
    assumptions: { wallThickness: 0.2 },
    neighborsOn: false,
    plan,
  });
}
test("the first leg from the lower deck to Д-201 keeps its own slab in both 2D and 3D", () => {
  const point = [256.003877, -49.61894];
  const start = makeCurrentRouteEndpoint({
    campusId: lower.campusId,
    floorId: lower.id,
    source: "manual",
    floorEvidence: "manual",
    point,
  }).endpoint;
  const result = route(start, "Д-201");
  assert.equal(result.ok, true);
  const [approach, campus] = result.segments;
  assert.ok(approach.points.every((p) => p[1] > -60));
  assert.equal(lowerSportsSegment(approach), true);
  assert.equal(sportsSegmentTitle(approach), "Спорткомплекс");
  assert.equal(lowerSportsSegment(campus), false);
  assert.equal(
    lowerSportsSegment({ floorId: lower.id, points: [[0, 0]] }),
    false,
  );
  for (const flat of [true, false]) {
    const map = scene(flat);
    map.setFloor(
      lowerSportsSegment(approach) ? withLowerSportsView(lower) : lower,
      null,
      { fit: false },
    );
    map.locationPicking = true;
    map.floorPlanePoint = ({ p }, h = 0) =>
      new THREE.Vector3(p[0], h + 0.16, p[1]);
    const hit = map.pickUserLocation({ p: result.start.point });
    assert.equal(hit?.floorId, lower.id);
    assert.equal(hit.areaId, lower.sportsPassage.id);
    assert.equal(map.sportsCompanion.floor.id, d2.id);
    map.locationPicking = false;
    map.clear();
  }
});
test("Д2 reveals the lower floor and Д3 the upper hall, both campus-wide and scoped, in 2D and 3D", () => {
  assert.equal(pairedSportsLevel(d2, floors, "В"), null);
  assert.equal(pairedSportsLevel(d2, [d2], "Д"), null);
  assert.equal(
    pairedSportsLevel({ ...d2, sportsUpper: true }, floors, null),
    null,
  );
  for (const flat of [true, false])
    for (const building of [null, "Д"]) {
      const map = scene(flat);
      for (const f of [d2, d3, d2]) {
        map.setFloor(f, building, { fit: false });
        const upper = f === d3;
        const source = upper ? d2 : lower;
        const meta = new Map(
          map.pickables
            .flatMap((m) => m.userData.faceRooms || [])
            .filter(Boolean)
            .map((p) => [p.id, p]),
        );
        assert.equal(meta.has(LARGE_HALL), upper);
        assert.equal(meta.has(lowerHall), !upper);
        assert.equal(map.sportsCompanion.floor.id, source.id);
        assert.equal(map.sportsCompanion.height, upper || flat ? 0 : -3.6);
        const room = meta.get(upper ? LARGE_HALL : lowerHall);
        assert.equal(room.sourcePlanId, source.id);
        assert.equal(
          Boolean(map.model.getObjectByName("Большой зал · оборудование")),
          upper && !flat,
        );
        assert.equal(
          Boolean(
            map.model.getObjectByName("Крытый переход Д — спорткомплекс"),
          ),
          !upper && !flat,
        );
        map.locationPicking = true;
        map.floorPlanePoint = ({ p }, height = 0) =>
          new THREE.Vector3(p[0], height + 0.16, p[1]);
        const picked = map.pickUserLocation({ p: room.center });
        assert.equal(picked?.floorId, source.id);
        assert.equal(picked.roomId, room.id);
        if (!upper) {
          const deck = map.pickUserLocation({ p: [260, -55.5] });
          assert.equal(deck?.floorId, SPORTS_PLAN);
          assert.equal(deck.areaId, lower.sportsPassage.id);
          assert.equal(
            map.pickUserLocation({ p: d2.sportsPassage.center })?.floorId,
            D_PLAN,
          );
        }
        map.locationPicking = false;
      }
      map.clear();
    }
});
test("the entrance shares a hall with Д3, while the other detached buildings stay separate", () => {
  for (const building of ["А", "Б", "В", "Г", "Д"])
    assert.equal(
      pairedSportsLevel(d3, floors, building)?.wing.id,
      D_PLAN,
      building,
    );
  for (const building of ["И", "Е", "ИВЦ"])
    assert.equal(pairedSportsLevel(d3, floors, building), null, building);
});

test("each V78 wing retains all named rooms of its plan and only relevant stairs with neighbors on", () => {
  for (const plan of [true, false]) {
    const map = scene(plan);
    map.neighborsOn = true;
    for (const floor of floors) {
      const rooms = floor.polygons.filter(
        (p) => p.kind === "room" && p.label && p.building,
      );
      for (const wing of Object.keys(floor.buildingLevels)) {
        map.setFloor(floor, wing, { fit: false });
        const displayed = new Set(
          map.pickables
            .flatMap((m) => m.userData.faceRooms || [])
            .filter(Boolean),
        );
        const byId = new Map();
        for (const p of displayed) {
          byId.set(p.id, p);
          for (const id of p.legacyRoomIds || []) byId.set(id, p);
        }
        const view = [plan ? "2D" : "3D", floor.id, wing].join(" ");
        assert.ok(!map.clipPlanes?.length, view);
        for (const room of rooms) {
          const hit = byId.get(room.id);
          assert.ok(hit, view + " " + room.label);
          if (hit.id !== room.id) {
            assert.equal(hit.label, room.label);
            assert.equal(hit.building, room.building);
            assert.ok(
              pointInLocationPolygon(room.center, hit),
              view + " " + room.id,
            );
          }
        }
        for (const p of displayed) {
          if (
            p.kind !== "stairs" ||
            !p.sourcePlanId ||
            p.sourcePlanId === floor.id
          )
            continue;
          assert.ok(p.geometrySource?.startsWith("sports-"), view + " " + p.id);
        }
      }
    }
    map.clear();
  }
});

test("Д1 retains the lower hall but no unsupported end of the Д2 gallery", () => {
  for (const plan of [true, false]) {
    const map = scene(plan);
    map.neighborsOn = true;
    map.setFloor(lower, "Д", { fit: false });
    const visible = new Set(
      map.pickables
        .flatMap((m) => m.userData.faceRooms || [])
        .filter(Boolean)
        .map((p) => p.id),
    );
    assert.ok(visible.has(lowerHall));
    assert.ok(!map.model.getObjectByName("Крытый переход Д — спорткомплекс"));
    assert.ok(
      !map.locationFloor.polygons.some(
        (p) => p.sourceGeometry === "sports-gallery",
      ),
    );
    assert.ok(
      !getMapStairMarkers(map.locationFloor).some(
        (m) => m.geometrySource === "sports-gallery",
      ),
    );
    map.clear();
  }
});
test("the sports wing has no stair models from other buildings on the same source plan", () => {
  const geometry = (floor) =>
    getMapStairMarkers(floor)
      .map((m) => m.geometrySource)
      .sort();
  for (const f of [d2, d3]) {
    const { wing } = pairedSportsLevel(f, floors, "Д");
    assert.deepEqual(geometry(wing), ["sports-hall-flight", "sports-stair-a"]);
  }
  const upper = focusedSportsLevel(withUpperSportsView(d2), floors);
  const entrance = focusedSportsLevel(withLowerSportsView(lower), floors);
  assert.deepEqual(geometry(upper.main), [
    "sports-hall-flight",
    "sports-stair-a",
  ]);
  assert.deepEqual(geometry(entrance.main), [
    "sports-gallery",
    "sports-hall-flight",
    "sports-stair-a",
  ]);
});
test("entering the hall, going down and returning never replaces Д3/Д2 with Д2/Д1", () => {
  for (const flat of [true, false]) {
    const map = scene(flat);
    const entrance = withLowerSportsView(lower),
      hall = withUpperSportsView(d2);
    for (const floor of [d3, entrance, hall, entrance, hall, d3]) {
      const upper = floor !== entrance;
      const campus = upper ? d3 : d2;
      const sports = upper ? d2 : lower;
      map.setFloor(floor, floor === d3 ? "А" : null, { fit: false });
      const meta = new Map(
        map.pickables
          .flatMap((m) => m.userData.faceRooms || [])
          .filter(Boolean)
          .map((p) => [p.id, p]),
      );
      assert.deepEqual(
        floors
          .filter((f) =>
            f.polygons.some(
              (p) =>
                p.building === "Д" && /^Д-\d/u.test(p.label) && meta.has(p.id),
            ),
          )
          .map((f) => f.id),
        [campus.id],
      );
      assert.equal(meta.has(LARGE_HALL), upper);
      assert.equal(meta.has(lowerHall), !upper);
      assert.equal(map.sportsCompanion.campusSide, floor !== d3);
      assert.equal(map.sportsCompanion.height, !flat && !upper ? 3.6 : 0);
      assert.equal(
        [...meta.values()].filter(
          (p) => p.geometrySource === "sports-hall-flight",
        ).length,
        1,
      );
      const hint = map.model.getObjectByName("Переход этажом ниже");
      assert.equal(Boolean(hint), upper);
      if (hint) {
        assert.ok(!map.pickables.includes(hint) && hint.material.transparent);
        assert.ok(hint.children[0].material.isLineDashedMaterial);
        assert.deepEqual(
          hint.geometry.attributes.position.count,
          sportsGallery.plan.points.length,
        );
      }
      map.locationPicking = true;
      map.floorPlanePoint = ({ p }, h = 0) =>
        new THREE.Vector3(p[0], h + 0.16, p[1]);
      const room = meta.get(upper ? LARGE_HALL : lowerHall);
      assert.equal(
        map.pickUserLocation({ p: room.center })?.floorId,
        sports.id,
      );
      const inD = [...meta.values()].find(
        (p) => p.building === "Д" && /^Д-\d/u.test(p.label),
      );
      assert.equal(map.pickUserLocation({ p: inD.center })?.floorId, campus.id);
      if (upper) assert.ok(!map.pickUserLocation({ p: [260, -55.5] }));
      else {
        assert.equal(
          map.pickUserLocation({ p: [260, -55.5] })?.floorId,
          SPORTS_PLAN,
        );
        assert.equal(
          map.pickUserLocation({ p: d2.sportsPassage.center })?.floorId,
          D_PLAN,
        );
      }
      map.locationPicking = false;
    }
    map.clear();
  }
});
test("the entire low-cost kit stays within the large hall; no shadows, extra copy of the floor or far LOD geometry", () => {
  const kit = sportsEquipment();
  const court = d2.polygons.find((p) => p.id === LARGE_HALL);
  const position = new THREE.Vector3(),
    matrix = new THREE.Matrix4();
  const meshes = [];
  kit.updateMatrixWorld(true);
  kit.traverse((m) => {
    if (m.isMesh) meshes.push(m);
  });
  assert.equal(meshes.length, 1);
  const [mesh] = meshes;
  assert.ok(mesh.isInstancedMesh && !mesh.castShadow && !mesh.receiveShadow);
  assert.ok((mesh.count * mesh.geometry.index.count) / 3 <= 1800);
  assert.equal(kit.levels.at(-1).object.children.length, 0);
  const vertices = mesh.geometry.attributes.position;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    for (let n = 0; n < vertices.count; n++) {
      position
        .fromBufferAttribute(vertices, n)
        .applyMatrix4(matrix)
        .applyMatrix4(mesh.matrixWorld);
      assert.ok(pointInLocationPolygon([position.x, position.z], court));
    }
  }
});
