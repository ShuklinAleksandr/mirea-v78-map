import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { aShafts, withAStairAccess, aStairCell } from "../src/data/a-stairs.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { nearPortal, toPlan } from "../src/data/standard-stairs.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import {
  createStaircase,
  mappedStairLayouts,
  getStairRoutePaths,
  getStairDisplayCutouts,
  getStairWalkingBarriers,
} from "../src/map/stairs.js";
import { aStairPanels } from "../src/map/a-stairs.js";
import { routeStackOffsets } from "../src/map/stack-registration.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import {
  pickLocationSurface,
  presentLocationOnMap,
} from "../src/map/location-view.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const read = (p) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p + ".json", import.meta.url)),
  );
const original = read("routing/v-78");
const floors = [0, 1, 2, 3, 4].map((i) =>
  getObservedFloorView(read("campuses/v-78/v-78-floor" + i)),
);
const graph = withCampusAccess(original);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const source = new Map(original.edges.map((e) => [e.id, e]));
const models = floors.map((f) => mappedStairLayouts(f));
const hazards = floors.map((f) => getStairWalkingBarriers(f));
const cuts = floors.map((f) => getStairDisplayCutouts(f));
const model = (c) => models[c.level].find((d) => d.layout?.id === c.id);
const projection = ([x, , z]) => [x, z];
const route = (a, b) => {
  const r = findRoute(graph, a, b, { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
};
const markers = (l) =>
  [l.level, l.level + 1].map((i) =>
    getFloorMarkers(floors[i]).find((m) => m.sourceIds.includes(l.id)),
  );

test("A · 18 retained links · checked source anchors, physical floor numbers and reversible 3D steps on each side", () => {
  assert.equal(Object.keys(graph.aStairs).length, 18);
  for (const shaft of aShafts)
    for (const link of shaft.links) {
      const [a, b] = markers(link),
        up = route(a, b),
        down = route(b, a);
      const e = source.get(link.id);
      for (const r of [up, down]) {
        assert.deepEqual(r.edges, [e]);
        const t = r.transitions[0];
        const level = link.level + (r === up ? 1 : 0);
        assert.ok(
          t.label.startsWith(
            (r === up ? "Поднимитесь" : "Спуститесь") +
              " по " +
              shaft.name +
              " на " +
              level +
              " этаж корпуса А",
          ),
          t.label,
        );
        assert.ok(
          t.arrivalLabel.startsWith(
            "С " + (r === up ? level - 1 : level + 1) + "-го этажа",
          ),
        );
      }
      const both = [floors[link.level], floors[link.level + 1]];
      const offsets = routeStackOffsets(both, up);
      assert.deepEqual(offsets, routeStackOffsets(both.toReversed(), down));
      assert.equal(offsets.size, 2);
      const paths = both.map((f, i) => {
        const node = up.graphNodes[i];
        assert.deepEqual(node.sourcePosition, i ? link.top : link.bottom);
        assert.equal(node.walkingAdjustment, "a-stair-landing");
        assert.equal(node.building, "А");
        assert.equal(node.physicalLevel, f.level);
        assert.ok(
          pickLocationSurface(f, node.position, { cutouts: hazards[f.level] }),
          node.id,
        );
        for (const stack of [false, true]) {
          const [p] = getStairRoutePaths(up, f, 3.6, { stack }),
            [q] = getStairRoutePaths(down, f, 3.6, { stack });
          assert.equal(p.sourceEdgeId, link.id);
          assert.deepEqual(p.points, q.points.toReversed());
          assert.ok(
            nearPortal(projection(p.points.at(i ? -1 : 0)), node.position),
          );
          assert.ok(p.points.every((v, k) => !k || v[1] >= p.points[k - 1][1]));
          if (stack) {
            const [a, b] = offsets.get(f.id);
            return p.points.map(([x, y, z]) => [x + a, y + 3.6 * i, z + b]);
          }
        }
      });
      assert.equal(paths[0].length, paths[1].length);
      assert.ok(paths[0].length > 28);
      assert.ok(
        paths[0].every((p, i) =>
          p.every((n, k) => Math.abs(n - paths[1][i][k]) < 1e-6),
        ),
        link.id,
      );
    }
});

test("A · 28 bounded stair views · the landing remains solid, and the last registered cell never invents a departure", () => {
  let count = 0;
  for (const shaft of aShafts)
    for (const cell of shaft.cells) {
      const f = floors[cell.level],
        { marker, layout: l } = model(cell),
        area = f.polygons.find((p) => p.id === cell.area);
      assert.ok(l.aProfile, cell.id);
      count++;
      assert.equal(l.flights.length, 2);
      assert.equal(l.sourceMarkerIds.length, marker.sourceIds.length);
      assert.deepEqual(
        new Set(marker.sourceIds),
        new Set([cell.up, cell.down].filter(Boolean).map((e) => e.id)),
      );
      const candidates = stairEndpointCandidates(graph, marker);
      assert.equal(candidates.length, marker.sourceIds.length);
      assert.ok(candidates.every((n) => n.originAreaId === cell.area));
      if (!shaft.links.length) {
        assert.equal(marker.routingStatus, "display-only-no-source-transition");
        assert.equal(marker.targets.length, 0);
      }
      const profile = l.incomingDisplay || l;
      const openings = cuts[cell.level].filter(
        (c) => c.layoutId === profile.id,
      );
      const arrival = l.levelRole === "upper-arrival";
      assert.equal(arrival, cell.last, cell.id);
      assert.equal(Boolean(l.incomingDisplay), Boolean(cell.up && cell.down));
      assert.equal(openings.length > 0, Boolean(cell.down || cell.last));
      if (arrival) {
        assert.ok(l.flights.every((t) => t.topFraction <= 0));
        assert.equal(l.flights[0].baseFraction, -1);
        assert.equal(l.flights[1].topFraction, 0);
        assert.ok(l.rimGuards.length);
      }
      for (const section of new Set([l, profile])) {
        assert.ok(
          section.footprint.every((p) => inside(toPlan(l.frame, p), area)),
        );
        for (const flight of section.flights)
          for (const p of [flight.approach, flight.exit].filter(Boolean)) {
            const q = toPlan(l.frame, p);
            assert.ok(inside(q, area));
            assert.ok(!openings.some((c) => inside(q, c)));
          }
      }
      assert.ok(
        openings.every((c) => c.points.every((p) => inside(p, area))),
        cell.id,
      );
      const blockers = [...l.walkingBarriers, ...openings.map((q) => q.points)];
      for (const e of graph.edges) {
        if (!e.eligible || e.kind === "stairs") continue;
        const a = nodes.get(e.from),
          b = nodes.get(e.to);
        if (a.areaId !== cell.area && b.areaId !== cell.area) continue;
        assert.ok(
          blockers.every(
            (h) => !segmentCrossesSurveyInterior(a.position, b.position, h),
          ),
          cell.id + " " + e.id,
        );
      }
    }
  assert.equal(count, 28);
});

test("A1 · every rear and side doorway including А-115 stays accessible beneath the high arm", () => {
  let checked = 0;
  for (const shaft of aShafts.filter((s) => s.passage)) {
    const cell = shaft.cells[0],
      { layout: l } = model(cell);
    const doors = graph.nodes.filter(
      (n) => n.kind === "door" && n.areaId === cell.area,
    );
    assert.ok(doors.length > 1);
    const local = graph.edges.filter(
      (e) =>
        e.eligible &&
        e.kind === "corridor" &&
        nodes.get(e.from).areaId === cell.area &&
        nodes.get(e.to).areaId === cell.area,
    );
    const accessible = new Set([doors[0].id]);
    for (const id of accessible)
      for (const e of local) {
        if (e.from === id) accessible.add(e.to);
        if (e.bidirectional && e.to === id) accessible.add(e.from);
      }
    assert.equal(l.planFlights.length, 1);
    assert.ok(l.landings.some((s) => s.overPassage));
    assert.ok(l.landings[0].elevationFraction * 3.6 > 2.1);
    assert.ok(doors.every((n) => accessible.has(n.id)));
    checked += doors.length - 1;
  }
  assert.equal(checked, 7);
  const a = "v-78--floor-1--68r",
    b = "v-78--floor-3--cry";
  for (const r of [route(a, b), route(b, a)]) {
    assert.ok(r.edges.some((e) => e.kind === "door" && e.sourceId === "5wo"));
    assert.deepEqual(
      new Set(r.transitions.map((t) => t.sourceEdgeId)),
      new Set(["v-78:edge:20732", "v-78:edge:20751"]),
    );
    assert.ok(!r.edges.some((e) => e.sourceId === "5yz"));
  }
});

test("A · complete shafts retain uniform registration along every leg and at user markers", () => {
  for (const shaft of aShafts.filter((s) => s.links.length)) {
    const a = model(shaft.cells[0]).marker,
      b = model(shaft.cells.at(-1)).marker;
    const visited = shaft.cells.map((c) => floors[c.level]);
    for (const r of [route(a, b), route(b, a)]) {
      assert.deepEqual(
        r.transitions.map((t) => t.sourceEdgeId),
        (r.start.floorId === a.floorId
          ? shaft.links
          : shaft.links.toReversed()
        ).map((l) => l.id),
      );
      const offsets = routeStackOffsets(visited, r);
      const stages = visited.map((f, i) => ({
        floorId: f.id,
        y: i * 3.6,
        offset: offsets.get(f.id),
      }));
      for (const c of shaft.cells) {
        const f = floors[c.level];
        const offset = offsets.get(f.id);
        assert.ok(
          nearPortal(
            c.frame.origin.map((x, i) => x + offset[i]),
            shaft.cells[0].frame.origin,
          ),
        );
        const position = {
          campusId: "v-78",
          source: "manual",
          point: c.frame.origin,
          floorId: f.id,
        };
        const state = presentLocationOnMap(position, {
          campusId: "v-78",
          floor: visited[0],
          mode: "route-overview",
          stages,
        });
        assert.deepEqual(state.stageOffset, offset);
      }
    }
  }
});

test("Unmatched cells, changed source data or contradictory anchors cannot bind unrelated floors", () => {
  const shaft = aShafts.find((s) => s.number === 9);
  const cell = shaft.cells[1],
    f = floors[2];
  const next = structuredClone(f);
  next.polygons.find((p) => p.id === cell.area).points[0][1] += 0.01;
  assert.equal(aStairCell(model(cell).layout, next), undefined);
  const changed = structuredClone(original);
  changed.edges.find((e) => e.id === cell.up.id).sourceId = "wrong";
  const updated = withAStairAccess(changed);
  assert.ok(shaft.links.every((l) => !updated.aStairs[l.id]));
  assert.ok(Object.keys(updated.aStairs).length > 0);
  const [a, b] = markers(cell.up),
    r = route(a, b);
  assert.equal(routeStackOffsets([next, floors[3]], r).size, 0);
  const [c, d] = markers(aShafts.find((s) => s.number === 8).links.at(-1));
  const other = route(d, c);
  assert.equal(
    routeStackOffsets([f, floors[3]], {
      transitions: [...r.transitions, ...other.transitions],
    }).size,
    0,
  );
  assert.equal(withAStairAccess(graph), graph);
});

test("A3 + A4 · four doors shown on the plans remain barriers without public evidence", () => {
  let count = 0,
    egress = 0;
  for (const f of floors) {
    const view = aStairPanels(f, f.walls);
    const alreadyClosed = f.walls.filter(
      (w) => w.source === "plan-door-no-public-link",
    );
    assert.ok(alreadyClosed.every((w) => view.includes(w)));
    const panels = view.filter(
      (w) =>
        w.source === "plan-door-no-public-link" && !alreadyClosed.includes(w),
    );
    assert.equal(panels.length, f.level >= 3 ? 2 : 0);
    assert.equal(view.length, f.walls.length + panels.length * 2);
    assert.equal(aStairPanels(f, view), view);
    assert.equal(aStairPanels({ ...f, source: null }, f.walls), f.walls);
    for (const panel of panels) {
      count++;
      const i = view.indexOf(panel);
      const old = f.walls.find(
        (w) => nearPortal(w.a, view[i - 1].a) && nearPortal(w.b, view[i + 1].b),
      );
      assert.ok(old);
      assert.deepEqual(view[i - 1].b, panel.a);
      assert.deepEqual(view[i + 1].a, panel.b);
      const l = models[f.level].find((d) => d.layout?.id === panel.stairId);
      assert.match(l.marker.note, /Обычный проход в коридор не подтверждён/);
      if (l.marker.note.includes("аварийный выход")) egress++;
      assert.ok(l.marker.sourcePhotoIds.includes(panel.photo));
      assert.ok(
        graph.nodes.every(
          (n) => n.areaId !== l.layout.fitAreaId || n.kind !== "door",
        ),
      );
      const stale = f.walls.map((w) =>
        w === old ? { ...w, b: [w.b[0] + 0.02, w.b[1]] } : w,
      );
      assert.ok(
        aStairPanels(f, stale).every((w) => w.stairId !== panel.stairId),
      );
    }
  }
  assert.deepEqual([count, egress], [4, 3]);
});

test("A1 · the slab above the lateral passage is see-through in the cutaway but solid in a stack", () => {
  for (const shaft of aShafts.filter((s) => s.passage)) {
    const { layout, marker } = model(shaft.cells[0]);
    const mesh = (stack) =>
      createStaircase(marker, floors[1], {}, { layout, stack });
    const single = mesh(false),
      together = mesh(true);
    assert.equal(layout.flights[1].aboveWalkway, true);
    const seeThrough = single.children.filter((m) => m.material.transparent);
    assert.equal(seeThrough.length, 1);
    assert.equal(seeThrough[0].material.depthWrite, false);
    seeThrough[0].geometry.computeBoundingBox();
    assert.ok(seeThrough[0].geometry.boundingBox.min.y > 1.92);
    assert.ok(together.children.every((m) => !m.material.transparent));
  }
});

test("V78 · no backtracking, coincident corners or paper-thin wall faces along extruded stair openings", () => {
  const all = cuts.flat();
  assert.ok(all.length >= 56);
  for (const { points, layoutId } of all) {
    assert.ok(points.length >= 3, layoutId);
    for (const [i, [x, z]] of points.entries()) {
      const [x0, z0] = points.at(i - 1),
        [x1, z1] = points[(i + 1) % points.length];
      const dx = x0 - x,
        dz = z0 - z,
        ex = x1 - x,
        ez = z1 - z;
      const length = Math.hypot(dx, dz);
      assert.ok(length > 0.0005, layoutId);
      const cosine = (dx * ex + dz * ez) / (length * Math.hypot(ex, ez));
      assert.ok(cosine < 0.99998, layoutId);
    }
  }
});
