import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { findPlaces, towerStairQuery } from "../src/data/place-search.js";
import { getMapStairMarkers, resolveStairTarget } from "../src/map/stairs.js";
import { resolveRoom } from "../src/data/utils.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
import { kRayHit } from "../src/map/k-vestibule.js";
import {
  approachHeight,
  approachFloor,
  approachGraph,
  kApproaches,
  kStep,
} from "../src/data/k-approaches.js";
import {
  kPlatforms,
  approachPlan,
  riseAtMarker,
} from "../src/map/k-approaches.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";

const { graph, source, floors, rawFloors, places } = load("v-86");
const lower = floors[1];
const id = (n) => "v-86:edge:" + n;
const links = [5790, 5791, 5793, 5794, 5797, 5799].map(id);
const markers = floors
  .flatMap((f) => getMapStairMarkers(f))
  .filter((m) => links.includes(m.sourceIds[0]));
const room = (x) =>
  typeof x === "string" ? places.find((p) => p.id.endsWith("--" + x)) : x;
const route = (from, to, blocked = []) =>
  withCheckpointCues(
    findNavigationRoute(graph, room(from), room(to), {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.map(id),
    }),
    graph,
    rawFloors,
  );
const near = (x, y) =>
  assert.ok(Math.abs(x - y) < 1e-5, JSON.stringify([x, y]));

test("Six lecture stairs have twelve unique endpoints, including two with identical x and z. A return link never selects the neighbouring stair", () => {
  assert.equal(markers.length, 12);
  assert.equal(new Set(markers.map((m) => m.id)).size, 12);
  assert.equal(new Set(markers.map((m) => m.shaftId)).size, 6);
  assert.equal(new Set(markers.map((m) => m.localLanding)).size, 9);
  for (const m of markers) {
    const here = floors[m.level],
      there = floors[3 - m.level];
    assert.equal(m.building, "К");
    assert.ok(
      inside(
        m.center,
        here.polygons.find((a) => a.id === m.localLanding),
      ),
    );
    assert.equal(resolveRoom(rawFloors[m.level], m.id).sourceId, m.sourceId);
    const b = resolveStairTarget(m, here, there, m.targets[0]);
    assert.equal(b.shaftId, m.shaftId);
    assert.equal(b.stairDirection, -m.stairDirection);
    assert.equal(resolveStairTarget(b, there, here, b.targets[0]).id, m.id);
    const r = route(m, b);
    assert.ok(r.ok);
    assert.equal(r.transitions.length, 1);
    assert.equal(r.transitions[0].sourceEdgeId, m.sourceIds[0]);
    assert.equal(r.transitions[0].stairDirection, m.stairDirection);
    assert.equal(r.end.label, r.steps.at(-1).text);
    assert.ok(r.end.label.includes("Площадка на " + b.level + " этаже"));
    assert.doesNotMatch(r.steps.at(-1).text, /спуск|подъём/);
  }
});
test("Queries retain the letter К and distinguish the paired door numbers from К-112 and К-113", () => {
  const stairs = stairSearchRecords(places, rawFloors, "v-86");
  for (const query of ["Лестница К", "лестницы корпуса K", "К лестница"]) {
    assert.equal(towerStairQuery(query), "К");
    const items = findPlaces(stairs, { query });
    assert.ok(items.length >= 12 && items.every((m) => m.building === "К"));
  }
  for (const [n, pair] of [
    [2, [5790, 5791]],
    [3, [5790, 5791]],
    [4, [5793]],
    [5, [5793, 5794]],
    [6, [5794]],
    [7, [5797, 5799]],
    [8, [5797, 5799]],
  ]) {
    for (const query of [
      "лестница К-" + n,
      "лестница К " + n,
      "покажи лестницу к К‑" + n,
      "лестницы K" + n,
    ]) {
      const found = findPlaces(stairs, { query });
      assert.equal(found.length, 2 * pair.length, query);
      assert.deepEqual(
        new Set(found.map((m) => m.sourceIds[0])),
        new Set(pair.map(id)),
      );
    }
  }
});
test("Different doors onto the shared landing and separate landings off the same lobby work in both directions. No shortcut through К-5", () => {
  for (const [from, to, choice, alternate, cue, turn] of [
    ["2ni", "4gt", 5797, 5799, 33, "right"],
    ["2qh", "4gw", 5799, 5797, 20, "left"],
    ["2ni", "4dz", 5791, 5790, 5791, "left"],
    ["2rh", "4dz", 5790, 5791, 5790, "right"],
    ["2ni", "4e2", 5791, 5790, 5791, "left"],
    ["2ni", "4fw", 5793, null, 5793, "left"],
    ["2qh", "4fv", 5794, 5793, 5794, "right"],
    ["2rh", "4fv", 5793, 5794, 5793, "left"],
    ["2ni", "4fr", 5794, null, 5794, "right"],
  ]) {
    for (const up of [true, false]) {
      const run = (blocked) =>
        route(...(up ? [from, to] : [to, from]), blocked);
      const first = run();
      assert.ok(first.ok && !first.partial);
      assert.deepEqual(
        first.transitions.map((t) => t.localStep),
        [choice],
      );
      assert.equal(first.transitions[0].stairDirection, up ? 1 : -1);
      assert.equal(first.steps.filter((s) => s.targetFloorId).length, 1);
      if (up) {
        const s = first.steps.find((s) => s.kApproach === cue);
        assert.equal(s.direction, turn);
        if (choice === 5793 || choice === 5794)
          assert.ok(
            s.text.includes(
              (choice === 5793 ? "левую" : "правую") + " лестницу",
            ),
          );
      }
      if (alternate)
        assert.deepEqual(
          run([choice]).transitions.map((t) => t.localStep),
          [alternate],
        );
      assert.equal(run([choice, alternate].filter(Boolean)).ok, false);
    }
  }
});
test("The two opposite turns before and after the short stair have their own arrows. Closing the threshold also reroutes the ascent", () => {
  for (const [from, to, door, blocked, other, out] of [
    ["2ni", "4gt", 33, 2583, 5799, "left"],
    ["2qh", "4gw", 20, 2590, 5797, "right"],
  ]) {
    const down = route(to, from),
      up = route(from, to);
    const first = down.steps.find((s) => s.kApproach === door);
    const last = down.steps.find((s) => s.kGalleryTurn === door);
    assert.match(first.text, /спуститесь по коротким|Спуститесь по коротким/);
    assert.equal(last.direction, out);
    assert.ok(last.checkpoint.distance > first.checkpoint.distance + 1.9);
    if (door === 33) {
      assert.equal(first.direction, "right");
      assert.equal(
        up.steps.find((s) => s.kLandingTurn === door).direction,
        "left",
      );
    }
    for (const [a, b] of [
      [from, to],
      [to, from],
    ])
      assert.equal(route(a, b, [blocked]).transitions[0].localStep, other);
  }
});

test("The short runs require the matching apertures and plans. No closed source walk is quietly reopened", () => {
  assert.equal(graph.kApproaches, true);
  assert.equal(approachGraph(graph), graph);
  assert.equal(approachFloor(lower), lower);
  for (const a of kApproaches) {
    for (const change of [
      (f) => (f.polygons.find((p) => p.id === a.areaId).points[0][0] += 0.01),
      (f) =>
        (f.doors.find((d) => d.id === lower.id + "-door-" + a.door).a[0] +=
          0.05),
      (f) =>
        (f.transitions.find((t) => t.id === id(a.step)).targetPosition[1] -=
          0.01),
    ]) {
      const f = structuredClone(rawFloors[1]);
      change(f);
      assert.equal(approachFloor(f), f);
    }
    for (const edge of [a.entry, a.step, a.walk]) {
      const copy = {
        ...source,
        edges: source.edges.map((e) =>
          e.id === id(edge) ? { ...e, eligible: false } : e,
        ),
      };
      assert.equal(approachGraph(copy), copy);
    }
    assert.equal(graph.edges.find((e) => e.id === id(a.walk)).eligible, false);
    assert.ok(
      graph.edges.some(
        (e) => e.originalSourceEdgeId === id(a.walk) && e.eligible,
      ),
    );
  }
});
test("Twelve physical obstacles clear every path. Projection onto a tread preserves the height and starts with a climb or descent", () => {
  const ns = new Map(graph.nodes.map((n) => [n.id, n]));
  const pieces = lower.fixedObstacles.filter((o) => o.source === "k-short-run");
  assert.equal(pieces.length, 12);
  const active = new Set();
  for (const e of graph.edges) {
    if (!e.eligible || e.kind === "stairs") continue;
    const a = ns.get(e.from),
      b = ns.get(e.to);
    if (a.floorId !== lower.id) continue;
    active.add(e.from);
    active.add(e.to);
    for (const o of pieces)
      assert.ok(
        !crosses(a.position, b.position, o.points),
        e.id + " / " + o.role,
      );
  }
  for (const a of kApproaches) {
    for (const n of ns.values())
      if (n.areaId === a.areaId) assert.ok(active.has(n.id), n.id);
    for (const x of [kStep.foot + 0.28, 26.8, 27.23]) {
      const point = [x, a.z + 0.19];
      const snap = (p) =>
        makeCurrentRouteEndpoint(
          {
            source: "manual",
            campusId: "v-86",
            floorId: lower.id,
            floorEvidence: "manual",
            point: p,
            timestamp: 1000,
          },
          { now: 1000 },
        ).endpoint;
      const pin = snap(point);
      for (const target of ["2ni", "4gt"]) {
        const r = route(pin, target);
        assert.ok(r.ok);
        near(r.nodes[0].stairFraction, approachHeight(point, lower));
        assert.match(
          r.steps[0].text,
          target === "2ni"
            ? /Спуститесь по коротким/
            : /Поднимитесь по коротким/,
        );
        assert.doesNotMatch(r.steps[0].text, /Поверните/);
      }
      assert.equal(
        route(snap([x, a.z + 1.038]), "2ni").code,
        "location-connector-unavailable",
      );
    }
  }
});

test("Both plan arrows, 3D notches, treads, path and markers use one height profile. No raised route on a flat plan", () => {
  const rows = approachPlan(lower);
  assert.equal(rows.length, 2 * 21 * 6);
  assert.ok(rows.every(Number.isFinite));
  assert.equal(approachPlan(floors[2]).length, 0);
  const deck = kPlatforms(lower);
  deck.updateMatrixWorld(true);
  const rise = 3.6,
    height = rise * kStep.fraction;
  for (const a of kApproaches) {
    const down = (x, z) =>
      new THREE.Raycaster(
        new THREE.Vector3(x, 4, z),
        new THREE.Vector3(0, -1, 0),
      ).intersectObject(deck);
    assert.equal(down(26.63, a.z).length, 0);
    near(down(...a.portal)[0].point.y, height);
    near(down(26.6, a.z - 1.42)[0].point.y, height);
    near(riseAtMarker(lower, a.portal, rise), height);
    near(riseAtMarker(lower, a.target, rise), 0);
    for (const p of [
      a.portal,
      [26.24, a.z],
      [26.8, a.z + 0.13],
      [27.49, a.z],
      [27.9, a.z - 0.15],
      [26.85, a.z - 1.73],
    ]) {
      const top = new THREE.Vector3(
        p[0],
        0.16 + rise * approachHeight(p, lower),
        p[1],
      );
      for (const dx of [-0.5, 0, 0.5])
        for (const dz of [-0.44, 0, 0.44]) {
          const dir = new THREE.Vector3(dx, 1, dz).normalize();
          const ray = new THREE.Ray(
            top.clone().addScaledVector(dir, 8),
            dir.clone().negate(),
          );
          const base = ray.intersectPlane(
            new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16),
            new THREE.Vector3(),
          );
          near(kRayHit(ray, base, rise, lower).distanceTo(top), 0);
        }
    }
    const r = route(a.door === 33 ? "2ni" : "2qh", "4gt");
    for (const floorRise of [rise, 0]) {
      const layer = createRouteLayer(r, lower.id, { floorRise, floor: lower });
      const offset = floorRise ? height + 0.1 : 0;
      const m = layer.markers.find(
        (m) => m.userData.routeMarker === "transition",
      );
      near(m.userData.routeOffset, offset);
      const stroke = layer.group.getObjectByName("Route path");
      const ends = stroke.geometry.getAttribute("instanceEnd");
      near(ends.getY(ends.count - 1), 0.31 + offset);
      disposeRouteLayer(layer);
    }
  }
  deck.geometry.dispose();
  deck.material.dispose();
});
