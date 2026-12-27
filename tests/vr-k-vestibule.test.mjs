import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  withKVestibule,
  withKVestibuleFloor,
  kEdge,
  kHeight,
  kProfile,
} from "../src/data/k-vestibule.js";
import { AtlasScene } from "../src/map/scene.js";
import {
  mappedStairLayouts,
  createStaircase,
  getStairRoutePaths,
} from "../src/map/stairs.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import {
  presentPlaceIdentity,
  placeLocation,
} from "../src/data/place-location.js";
import { findPlaces } from "../src/data/place-search.js";
import { lowerHallStops, publicStops } from "../src/data/hall-stops.js";
import { kGeometry, kPlan, kWallView } from "../src/map/k-vestibule.js";
const { source, graph, floors, rawFloors, places } = load("v-86");
const entry = "v-86--floor-3--2ni";
const history = "v-86--floor-3--2n8";
const exhibitions = "v-86--floor-3--2nd";
const [buffet, coats, piano] = lowerHallStops;
const options = { floors: rawFloors, walkingFloors: rawFloors };
const route = (from, to, extra = {}) =>
  withCheckpointCues(
    findIRouteOptions(graph, from, to, { ...options, ...extra }),
    graph,
    rawFloors,
  );
const near = (p, q, epsilon = 1e-6) =>
  assert.ok(
    Math.hypot(...p.map((v, i) => v - q[i])) < epsilon,
    JSON.stringify([p, q]),
  );

test("ИТХТ split landing requires the same source transition, both landings and both drawing revisions", () => {
  assert.equal(graph.kVestibule, true);
  assert.equal(withKVestibule(graph), graph);
  assert.equal(withKVestibule(source), withKVestibule(source));
  for (const i of [0, 1]) {
    const f = rawFloors[i];
    assert.equal(f.kVestibule, undefined);
    assert.ok(withKVestibuleFloor(f).kVestibule);
    const copy = structuredClone(f);
    copy.transitions.find((t) => t.id === kEdge).position[0] += 0.09;
    assert.equal(withKVestibuleFloor(copy), copy);
    const wall = structuredClone(f);
    wall.polygons.find((p) =>
      p.id.endsWith("area-" + [39, 37][i]),
    ).points[0][0] += 0.012;
    assert.equal(withKVestibuleFloor(wall), wall);
    const altered = structuredClone(source);
    altered.source.geometrySha256[f.id] = "other";
    assert.equal(withKVestibule(altered), altered);
    const shifted = structuredClone(source);
    shifted.nodes.find(
      (n) =>
        n.id === shifted.edges.find((e) => e.id === kEdge)[i ? "to" : "from"],
    ).position[1] += 0.02;
    assert.equal(withKVestibule(shifted), shifted);
  }
  for (const delta of [
    { eligible: false },
    { sourceId: "other" },
    { bidirectional: false },
  ]) {
    const altered = {
      ...source,
      edges: source.edges.map((e) => (e.id === kEdge ? { ...e, ...delta } : e)),
    };
    assert.equal(withKVestibule(altered), altered);
  }
});

test("The central flight stays on sheet 1 in both directions. The two exhibit doors retain distinct names and IDs", () => {
  const catalogue = places.map((p) => presentPlaceIdentity(p));
  for (const [to, dir, alias] of [
    [history, "left", "исторический зал"],
    [exhibitions, "right", "зал сменных экспозиций"],
  ]) {
    const up = route(entry, to),
      down = route(to, entry);
    assert.equal(findPlaces(catalogue, { query: alias })[0].id, to);
    const room = catalogue.find((p) => p.id === to);
    assert.equal(room.placeEvidence.scene, "itht-002");
    assert.equal(placeLocation(room, floors[1]).building, "К");
    assert.equal(up.transitions.length, 0);
    assert.equal(down.transitions.length, 0);
    assert.match(up.steps[0].text, /турникетами поднимитесь прямо/);
    assert.equal(up.steps[1].direction, dir);
    assert.match(
      down.steps.map((s) => s.text).join(" "),
      /Спуститесь по широкой/,
    );
    for (const r of [up, down]) {
      const ns = r.segments[0].nodes;
      const i = ns.findIndex((n) => n.id.endsWith(":rise"));
      const j = ns.findIndex((n) => n.id.endsWith(":gallery"));
      assert.equal(j - i, r === up ? 1 : -1);
      assert.equal(ns[i].stairFraction, -0.5);
      assert.equal(ns[j].stairFraction, 0);
      assert.ok(
        ns
          .filter((n) => n.position[1] > 62.06)
          .every((n) => n.stairFraction === -0.5),
      );
    }
  }
});

test("Routes to the coat check, piano and buffet use actual opposite flanks. Parent closure suppresses both choices", () => {
  for (const [stop, branch] of [
    [buffet, "left"],
    [coats, "right"],
    [piano, "right"],
  ]) {
    for (const from of [entry, history]) {
      for (const down of [true, false]) {
        const r = down ? route(from, stop) : route(stop, from);
        assert.equal(r.transitions.length, 1);
        const t = r.transitions[0];
        assert.equal(t.kBranch, branch);
        assert.equal(t.geometryStatus, "itht-vestibule");
        near(down ? t.point : t.targetPoint, [kProfile[branch], 62.5]);
        near(down ? t.targetPoint : t.point, [kProfile[branch], 58.32]);
        assert.equal(
          r.steps.some((s) => s.text.includes("широкой лестнице")),
          from === history,
        );
        if (from === entry && down)
          assert.ok(
            r.steps[0].text.includes(branch === "right" ? "вправо" : "влево"),
          );
        assert.equal(r.partial, true);
        const blocked = down
          ? route(from, stop, { blockedEdgeIds: [kEdge] })
          : route(stop, from, { blockedEdgeIds: [kEdge] });
        assert.ok(
          !blocked.ok ||
            blocked.transitions.every((q) => !q.sourceEdgeId.startsWith(kEdge)),
        );
      }
    }
  }
  const alternate = route(
    piano,
    publicStops.find((p) => p.id === "v-86-vending-k"),
  );
  assert.notEqual(alternate.transitions[0].geometryStatus, "itht-vestibule");
});

test("The matching half-flight at the apron leaves no diagonal jump in the stack", () => {
  for (const [level, f] of floors.slice(0, 2).entries()) {
    const m = mappedStairLayouts(f).find((row) => row.layout?.kVestibule);
    assert.ok(m && m.marker.targets.length === 1);
    assert.ok(route(entry, m.marker).ok);
    assert.ok(route(m.marker, history).ok);
    assert.ok(kPlan(f).every(Number.isFinite));
    const staircase = createStaircase(m.marker, f);
    assert.deepEqual(
      staircase.userData.visualStepCounts,
      level ? [11, 11, 12] : [11, 11],
    );
    const stack = createStaircase(
      m.marker,
      f,
      {},
      { stack: true, lowerVestibule: true, upperVestibule: true },
    );
    assert.deepEqual(stack.userData.visualStepCounts, level ? [12] : [11, 11]);
  }
  for (const r of [route(coats, history), route(history, buffet)]) {
    const t = r.transitions[0];
    const ends = r.segments.map((seg, i) => {
      const f = floors.find((q) => q.id === seg.floorId);
      const path = getStairRoutePaths(r, f, 3.6, { stack: true })[0];
      const p = [...path.points.at(i ? 0 : -1)];
      p[1] += 3.6 * f.level;
      return p;
    });
    near(ends[0], ends[1]);
    near(ends[0], [kProfile[t.kBranch], 2.21, kProfile.apron]);
  }
});

test("The central aisle and both flanks avoid hardware and do not cut through the support or under-stair room", () => {
  const ns = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const e of graph.edges) {
    if (!e.eligible || e.kind === "stairs") continue;
    const a = ns.get(e.from),
      b = ns.get(e.to);
    const f = floors[a.sourceLevel];
    if (!f?.kVestibule || a.floorId !== b.floorId) continue;
    for (const o of f.fixedObstacles)
      assert.ok(
        !crosses(a.position, b.position, o.points),
        e.id + " / " + o.id,
      );
  }
  const point = (p, level = 1) =>
    makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-86",
        floorId: floors[level].id,
        floorEvidence: "manual",
        point: p,
        timestamp: 1000,
      },
      { now: 1000 },
    ).endpoint;
  for (const i of [0, 1])
    for (const x of [kProfile.left, kProfile.right])
      assert.equal(route(point([x, 60], i), entry).ok, false);
  for (const x of [0.36, 1.81, 3.21]) {
    const p = point([x, 60.17]);
    assert.match(route(p, history).steps[0].text, /Поднимитесь/);
    assert.match(route(p, entry).steps[0].text, /Спуститесь/);
  }
});
test("Projection and tap return exactly the same point on the ramp, gallery, side approaches and entrance deck", () => {
  const f = floors[1];
  for (const e of [
    [0.2, 12, 12],
    [0, 13, -12],
    [-10, 11, 0],
    [11, 12, 5],
  ]) {
    const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 200);
    camera.position.set(1.75 + e[0], e[1], 61 + e[2]);
    camera.lookAt(1.75, -0.8, 61);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const scene = Object.assign(Object.create(AtlasScene.prototype), {
      mode: "floor",
      camera,
      locationFloor: f,
      floor: f,
      locationPicking: true,
      campus: { id: "v-86" },
      floorHeight: 3.6,
      renderer: {
        domElement: {
          getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 400,
            height: 400,
          }),
        },
      },
      raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(),
    });
    let max = 0,
      bad = [];
    for (const point of [
      [1.75, 55.55],
      [1.75, 58.4],
      [2.5, 59.7],
      [0.3, 61.6],
      [5.05, 62.52],
      [1.75, 64.64],
      [1.75, 66.18],
      [-1.55, 62.7],
      [1.75, 67.48],
    ]) {
      let p = scene.projectMapPin({ floorId: f.id, point });
      assert.ok(p);
      const hit = scene.pickUserLocation({
        clientX: p[0] * 4,
        clientY: p[1] * 4,
      });
      if (!hit) bad.push(point);
      else
        max = Math.max(
          max,
          Math.hypot(...hit.point.map((v, i) => v - point[i])),
        );
    }
    assert.deepEqual(bad, []);
    assert.ok(max < 1e-8);
  }
});
test("Only the 3D entry appendage is lowered. The section through all three flights remains open to the lower lobby", () => {
  const f = floors[1];
  const build = (p) =>
    new THREE.ShapeGeometry(
      new THREE.Shape(p.points.map(([x, z]) => new THREE.Vector2(x, z))),
    ).rotateX(Math.PI / 2);
  const check = (area, expected) => {
    const p = f.polygons.find((a) => a.id === area),
      g = kGeometry(p, 3.6, build);
    const attr = g.attributes.position;
    assert.deepEqual(
      [
        ...new Set(
          Array.from(
            { length: attr.count },
            (_, i) => Number(attr.getY(i).toFixed(2)) || 0,
          ),
        ),
      ].sort(),
      expected,
    );
    for (let i = 0; i < attr.count; i++) {
      const z = attr.getZ(i),
        x = attr.getX(i);
      if (-4 <= x && x <= 7.5 && z > 58.221 && z < 62.059)
        assert.fail("solid across a flight");
    }
    g.dispose();
    const flat = kGeometry(p, 0, build);
    flat.computeBoundingBox();
    assert.ok(Math.abs(flat.boundingBox.min.y) < 1e-7);
    flat.dispose();
  };
  check(entry, [-1.8]);
  check("v-86-floor1-area-37", [-1.8, 0]);
  check(history, [0]);
  const walls = kWallView(f, 3.6);
  for (const i of [21, 42]) assert.equal(walls.doors[i].baseY, -1.8);
  assert.equal(walls.doors[40].baseY, undefined);
  assert.equal(walls.doors[28].baseY, undefined);
  assert.equal(f.doors[21].baseY, undefined);
  near([kHeight([1.75, 60.14])], [-0.25]);
});
