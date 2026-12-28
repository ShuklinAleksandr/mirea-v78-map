import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { resolveRoutePassageContext } from "../src/data/floor-context.js";
import { towerTransition } from "../src/data/itht-towers.js";
import { getFloorMarkers, resolveRoom } from "../src/data/utils.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { findPlaces, towerStairQuery } from "../src/data/place-search.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { createRouteGuidance } from "../src/map/route-guidance.js";
import {
  getMapStairMarkers,
  resolveStairTarget,
  createStaircase,
} from "../src/map/stairs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const { graph, floors, rawFloors, places } = load("v-86");
const towers = {
  О: [5802, 5805, 5808, 5811, 5813, 5814],
  С: [5801, 5804, 5807, 5810, 5812],
  Т: [5800, 5803, 5806, 5809],
};
const markers = floors
  .flatMap(getMapStairMarkersForFloor)
  .filter((m) => m.towerLanding);
function getMapStairMarkersForFloor(f) {
  return getMapStairMarkers(f);
}
const place = (id) =>
  typeof id === "string" ? places.find((p) => p.id.endsWith("--" + id)) : id;
const run = (a, b) =>
  withCheckpointCues(
    findNavigationRoute(graph, place(a), place(b), {
      floors: rawFloors,
      walkingFloors: rawFloors,
    }),
    graph,
    rawFloors,
  );
const edgeId = (n) => "v-86:edge:" + n;

test("Т, С and О retain separate departure and arrival points on shared landings in the saved plan", () => {
  assert.equal(markers.length, 30);
  assert.equal(new Set(markers.map((m) => m.shaftId)).size, 3);
  assert.equal(new Set(markers.map((m) => m.towerLanding)).size, 18);
  for (const m of markers) {
    const f = floors[m.level],
      p = f.polygons.find((a) => a.id === m.towerLanding);
    assert.ok(p && inside(m.center, p));
    assert.equal(m.targets.length, 1);
    const target = m.targets[0];
    assert.equal(target.floorId, "v-86-floor" + (m.level + m.stairDirection));
    const saved = resolveRoom(rawFloors[m.level], m.id);
    assert.equal(saved.towerLanding, m.towerLanding);
    assert.deepEqual(saved.targets, m.targets);
    const other = floors[m.level + m.stairDirection];
    const resolved = resolveStairTarget(m, f, other, target);
    assert.equal(resolved.shaftId, m.shaftId);
    assert.equal(resolved.stairDirection, -m.stairDirection);
    assert.deepEqual(resolved.center, target.center);
    assert.equal(
      resolveStairTarget(m, f, other, { ...target, sourceId: "changed" }),
      null,
    );
    assert.equal(
      resolveStairTarget(resolved, other, f, resolved.targets[0]).id,
      m.id,
    );
  }
});
test("A changed outline, moved end, wrong floor or changed portal cannot borrow the tower identity", () => {
  const m = markers.find(
    (m) => m.level === 2 && m.building === "О" && m.stairDirection === 1,
  );
  for (const change of [
    (f) =>
      (f.polygons.find((p) => p.id === m.towerLanding).points[1][1] += 0.01),
    (f, t) => (t.targetPosition[1] -= 0.01),
    (f, t) => (t.position[1] += 0.01),
    (f, t) => (t.sourceId = "other"),
    (f) => (f.buildingLevels.О = 1),
  ]) {
    const f = structuredClone(rawFloors[2]);
    change(
      f,
      f.transitions.find((t) => t.id === m.sourceIds[0]),
    );
    assert.ok(
      !getFloorMarkers(f).find((q) => q.sourceIds.includes(m.sourceIds[0]))
        .towerLanding,
    );
  }
  const edge = graph.edges.find((e) => e.id === m.sourceIds[0]),
    nodes = [edge.from, edge.to].map((id) =>
      graph.nodes.find((n) => n.id === id),
    );
  assert.equal(towerTransition(graph, edge, ...nodes).tower, "О");
  assert.equal(
    towerTransition(graph, { ...edge, sourceId: "other" }, ...nodes),
    null,
  );
  assert.equal(
    towerTransition(graph, edge, { ...nodes[0], areaId: "other" }, nodes[1]),
    null,
  );
  assert.equal(
    towerTransition({ ...graph, source: null }, edge, ...nodes),
    null,
  );
});
test("Only a stair icon fits inside the surveyed plan cell without a verified flight profile", () => {
  for (const m of markers) {
    const f = floors[m.level],
      p = f.polygons.find((a) => a.id === m.towerLanding);
    const icon = createStaircase(m, f);
    assert.equal(icon.userData.geometryStatus, "source-marker-only");
    assert.equal(icon.userData.stairDirection, m.stairDirection);
    assert.equal(icon.children.length, 2);
    icon.updateMatrixWorld(true);
    for (const mesh of icon.children) {
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const point = mesh.position
          .clone()
          .fromBufferAttribute(attr, i)
          .applyMatrix4(mesh.matrixWorld);
        assert.ok(inside([point.x, point.z], p), m.id);
        assert.ok(point.y < 0.24);
      }
    }
  }
});

test("Stair search keeps the original marker set and distinguishes towers, including the two unverified exits", () => {
  const index = stairSearchRecords(places, rawFloors, "v-86");
  assert.equal(index.length, 62);
  for (const [b, edges] of Object.entries(towers))
    for (const query of [
      "лестница " + b,
      "где лестница корпуса " + b,
      b + " лестницы",
      "лестницы " + { О: "O", С: "C", Т: "T" }[b],
    ]) {
      assert.equal(towerStairQuery(query), b);
      const found = findPlaces(index, { query });
      assert.equal(found.length, 2 * edges.length);
      assert.ok(
        found.every(
          (m) =>
            m.building === b &&
            m.label.includes(m.stairDirection > 0 ? "подъём" : "спуск"),
        ),
      );
      assert.equal(
        found.filter((m) => m.searchSummary.includes("выход")).length,
        b === "С" ? 0 : 4,
      );
    }
  assert.equal(towerStairQuery("стеклянная лестница"), undefined);
  assert.equal(towerStairQuery("лестница Ольги"), undefined);
});
test("All 15 links in both directions resolve by edge identity, including routes ending on the stairs themselves", () => {
  for (const a of markers) {
    const b = markers.find((m) => m !== a && a.sourceId === m.sourceId);
    const route = run(a, b);
    assert.ok(route.ok);
    assert.equal(route.transitions.length, 1);
    const t = route.transitions[0];
    assert.equal(t.sourceEdgeId, a.sourceIds[0]);
    assert.equal(t.stairDirection, a.stairDirection);
    assert.equal(t.tower, a.building);
    assert.equal(
      t.label.startsWith(a.stairDirection > 0 ? "Поднимитесь" : "Спуститесь"),
      true,
    );
    assert.ok(t.label.endsWith("на " + b.level + " этаж"));
    assert.equal(t.nextLanding, b.towerLanding);
    assert.equal(route.steps.at(-1).kind, "arrive");
    assert.ok(
      route.steps
        .at(-1)
        .text.startsWith(
          "Площадка корпуса " + b.building + " на " + b.level + " этаже",
        ),
    );
  }
});
test("Full climbs and descents keep one confirmation per level and a distinct exit, with no turn into a closed corridor", () => {
  for (const [b, room, links] of [
    ["О", "70k", towers.О],
    ["С", "6vb", towers.С],
    ["Т", "5xq", towers.Т.slice(0, 3)],
  ]) {
    for (const up of [true, false]) {
      const r = up ? run("2ni", room) : run(room, "2ni");
      const dir = up ? links : links.slice().reverse();
      assert.deepEqual(
        r.transitions.map((t) => t.sourceEdgeId),
        dir.map(edgeId),
      );
      const guide = createRouteGuidance(r);
      assert.equal(guide.sections.length, dir.length + 1);
      assert.equal(guide.anchors.length, r.steps.length);
      assert.ok(
        r.steps.some((s) =>
          s.text.includes(
            "Оставайтесь на лестнице до " +
              (up ? dir.length + 1 : 1) +
              " этажа",
          ),
        ),
      );
      assert.equal(
        r.steps.filter((s) => s.text.includes("по той же лестнице")).length,
        dir.length - 1,
      );
      assert.ok(
        r.steps.some((s) =>
          s.text.includes(
            "Выйдите с лестницы в сторону корпуса " + (up ? b : "К"),
          ),
        ),
      );
      for (const [i, t] of r.transitions.entries()) {
        const n = r.segments[i + 1].nodes[0];
        assert.equal(n.physicalLevel, n.sourceLevel);
        assert.equal(n.building, b);
        const handoff = guide.anchors.filter(
          (a) =>
            a.sectionIndex === i &&
            r.steps[a.stepIndex].targetFloorId === t.toFloorId,
        );
        assert.equal(handoff.length, 1);
        assert.equal(handoff[0].distance, guide.sections[i].length);
      }
    }
  }
  assert.ok(
    graph.nodes
      .filter((n) => markers.some((m) => m.towerLanding === n.areaId))
      .every((n) => !n.building),
  );
});

test("The six two-door passages work both ways without claiming a stair change", () => {
  const k2 = getFloorMarkers(rawFloors[2]).find((m) =>
    m.sourceIds.includes(edgeId(5792)),
  );
  for (const [a, b, wing, n] of [
    ["2ni", "2sz", "О", 1],
    ["2ni", "2ru", "С", 1],
    ["2ni", "2on", "Т", 1],
    [k2, "4fb", "О", 2],
    ["4dx", "4il", "С", 2],
    ["4g1", "4h9", "Т", 2],
  ]) {
    for (const [x, y, towards] of [
      [a, b, wing],
      [b, a, "К"],
    ]) {
      const r = run(x, y);
      assert.ok(r.ok);
      assert.equal(r.transitions.length, 0);
      const cues = r.steps.filter((s) => s.towerCrossing);
      assert.equal(cues.length, 1);
      assert.ok(
        cues[0].text.includes(
          "корпуса " + towards + ". Оставайтесь на " + n + " этаже",
        ),
      );
    }
  }
  const transfer = run("4il", "4h9");
  assert.deepEqual(
    transfer.transitions.map((t) => t.tower),
    ["С", "Т"],
  );
  assert.ok(transfer.steps.some((s) => s.text.includes("в сторону корпуса К")));
  assert.ok(
    transfer.steps.every(
      (s) => !s.towerCrossing && !s.text.includes("по той же лестнице"),
    ),
  );
});
test("A missing floor exit has a specific bidirectional message and leaves paths inside the floor usable", () => {
  for (const [id, b, n] of [
    ["6uo", "О", 6],
    ["5c0", "Т", 3],
  ]) {
    for (const [a, c, end] of [
      ["2ni", id, "to"],
      [id, "2ni", "from"],
    ]) {
      const r = run(a, c);
      assert.equal(r.ok, false);
      assert.deepEqual(r.unavailableEndpoints, [end]);
      assert.ok(r.message.includes(n + " этажа корпуса " + b));
      assert.match(r.message, /не отмечен выход с лестницы/);
    }
  }
  assert.ok(run("6uo", "6uf").ok);
  const k206 = run("2ni", "4e8");
  assert.ok(k206.ok && k206.partial);
  assert.equal(k206.end.endpointKind, "corridor");
  assert.doesNotMatch(k206.lastLeg.message, /выход с лестницы/);
});

test("Repeated visits use the actual landing or doorway under the cursor. A nearby unnamed point cannot inherit it", () => {
  for (const [a, b, x, y] of [
    ["4il", "4h9", "С", "Т"],
    ["4h9", "4il", "Т", "С"],
    ["4fb", "4il", "О", "С"],
  ]) {
    const r = run(a, b);
    assert.deepEqual(
      r.segments.map((s) => s.towerVisit),
      [x + "·2", x + "·1 → К·1 → " + y + "·1", y + "·2"],
    );
    for (const [i, s] of r.segments.entries()) {
      const f = rawFloors.find((p) => p.id === s.floorId),
        point = s.points[0];
      assert.deepEqual(resolveRoutePassageContext(f, point, s.nodes), {
        building: i === 2 ? y : x,
        physicalLevel: i === 1 ? 1 : 2,
      });
      assert.equal(
        resolveRoutePassageContext(f, [point[0] + 0.1, point[1]], s.nodes),
        null,
      );
      assert.equal(
        resolveRoutePassageContext(rawFloors[4], point, s.nodes),
        null,
      );
    }
  }
  assert.deepEqual(
    run("70k", "6vb").segments.map((s) => s.towerVisit),
    [
      "О·7",
      "О·6",
      "О·5",
      "О·4",
      "О·3",
      "О·2",
      "О·1 → К·1 → С·1",
      "С·2",
      "С·3",
      "С·4",
      "С·5",
      "С·6",
    ],
  );
});
