import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  laserRoom,
  withLaserFloor,
  withLaserAccess,
} from "../src/data/v316.js";
import { laserInterior, laserPlan } from "../src/map/v316.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";

const { graph, source, floors, rawFloors } = load("v-78");
const floor = floors[2],
  raw = rawFloors[2];
const { id, fixtures } = laserRoom;
const polygon = (f) => f.polygons.find((a) => a.id === id);
const room = polygon(floor),
  door = "v-78-floor2-door-185",
  edge = "v-78:edge:15454";
const from = "v-78--floor-2--a26";

test("В-316 · restore both rows of equipment without moving the glass door, remapping В-317 or cutting through the panels", () => {
  assert.ok(graph.v316 && floor.v316 && !raw.v316 && !source.v316);
  assert.equal(getObservedFloorView(floor), floor);
  assert.equal(withCampusAccess(graph), graph);
  assert.deepEqual(room.points, polygon(raw).points);
  assert.deepEqual(
    floor.doors.find((d) => d.id === door),
    raw.doors.find((d) => d.id === door),
  );
  assert.deepEqual(
    floor.walls
      .filter((w) => w.laserSide)
      .map((w) => w.laserSide)
      .sort(),
    ["panels", "windows"],
  );
  assert.equal(
    floor.walls.filter((w) => w.wingWindow?.kind.startsWith("v316")).length,
    2,
  );
  assert.equal(classroomKind(room, floor), null);
  assert.equal(floor.polygons.find((p) => p.id === from).v316, undefined);
  assert.deepEqual(
    floor.fixedObstacles.filter((a) => a.areaId === id),
    fixtures,
  );
  assert.equal(laserPlan(raw), null);
  assert.equal(laserPlan(floor).length, fixtures.length * 24);
  for (const [a, b] of [
    [id, from],
    [from, id],
  ]) {
    const route = (blockedEdgeIds) =>
      findNavigationRoute(graph, a, b, {
        floors,
        walkingFloors: floors,
        blockedEdgeIds,
      });
    const result = route([]);
    assert.ok(result.ok && !result.partial);
    assert.ok(result.edges.some((e) => e.id === edge));
    assert.equal(route([edge]).code, "no-path");
  }
});

test("В-316 · every aisle connects to the single entrance without crossing a workbench, chair, whiteboard or stand", () => {
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === id).map((n) => [n.id, n]),
  );
  const links = graph.edges.filter(
    (e) => e.eligible && nodes.has(e.from) && nodes.has(e.to),
  );
  const doors = [...nodes.values()].filter((n) => n.kind === "door");
  assert.equal(doors.length, 1);
  const seen = new Set([doors[0].id]);
  for (let i = 0; i < nodes.size; i++)
    for (const e of links)
      if (seen.has(e.from) || seen.has(e.to)) seen.add(e.from).add(e.to);
  assert.deepEqual(seen, new Set(nodes.keys()));
  for (const k of ["n0", "n1", "n2", "n3", "anchor"])
    assert.ok(seen.has(laserRoom.walk.prefix + k));
  for (const n of nodes.values()) assert.ok(inside(n.position, room));
  for (const e of links) {
    const a = nodes.get(e.from).position,
      b = nodes.get(e.to).position;
    assert.equal(e.kind, "corridor");
    assert.ok(
      Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) < 0.001,
    );
    for (const f of fixtures)
      assert.ok(!crosses(a, b, f.points), e.id + " " + f.type);
  }
  for (const a of fixtures) {
    for (const p of a.points) assert.ok(inside(p, room));
    for (const b of fixtures)
      if (a !== b)
        assert.ok(a.x >= b.u || a.u <= b.x || a.z >= b.v || a.v <= b.z);
  }
});

test("В-316 · solid equipment in 3D stays on the same protected footprints as the 2D plan", () => {
  const kit = {
    shade() {},
    box(x, y, z, w, h, d, colour, angle = 0) {
      assert.ok(Math.min(w, h, d) > 0);
      for (const dx of [-w / 2, w / 2])
        for (const dz of [-d / 2, d / 2]) {
          const p = [
            x + dx * Math.cos(angle) + dz * Math.sin(angle),
            z - dx * Math.sin(angle) + dz * Math.cos(angle),
          ];
          assert.ok(
            inside(p, room) && fixtures.some((a) => inside(p, a)),
            [x, y, z, w, h, d].join(" "),
          );
        }
    },
  };
  assert.deepEqual(
    laserInterior(kit, { ...floor, stacked: true }, () => {}),
    [id],
  );
  assert.equal(fixtures.filter((f) => f.type === "laser").length, 4);
  const model = createCampusInterior(floor);
  assert.ok(model.userData.observedRoomIds.includes(id));
  assert.ok(!model.userData.roomIds.includes(id));
});

test("В-316 · reject a different plan, doorway, corridor side, or original aisle", () => {
  for (const mutate of [
    (f) => (f.source.svgSha256 = "different"),
    (f) => (polygon(f).points[1][0] += 0.18),
    (f) => (f.doors.find((d) => d.id === door).b[0] += 0.18),
    (f) =>
      (f.walls.find(
        (w) =>
          String(w.a) === String(polygon(f).points[2]) &&
          String(w.b) === String(polygon(f).points[3]),
      ).source = "unknown"),
  ]) {
    const f = structuredClone(raw);
    mutate(f);
    assert.equal(withLaserFloor(f), f);
  }
  for (const mutate of [
    (g) => (g.edges.find((e) => e.id === edge).eligible = false),
    (g) =>
      (g.nodes.find((n) => n.id === "v-78:floor-2:a3i:door:9so").position[0] +=
        0.18),
    (g) =>
      (g.nodes.find((n) => n.id === laserRoom.walk.prefix + "n2").position[0] +=
        0.18),
  ]) {
    const g = structuredClone(source);
    mutate(g);
    assert.equal(withLaserAccess(g), g);
  }
});
