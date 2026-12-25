import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  withFirstFloorPassages,
  corridorDoors,
  areaId,
  midway,
} from "../src/data/v78-first-floor.js";
import { withFirstFloorAccess } from "../src/data/v78-first-floor-routing.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { cyberCafe } from "../src/data/hall-stops.js";
import { vernadsky78Interior } from "../src/map/vernadsky78-interior.js";
import { onOpening } from "../src/data/wall-openings.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
import { GreaterDepth } from "three";

const read = (path) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + path + ".json", import.meta.url)),
  );
const original = read("routing/v-78");
const plans = [0, 1, 2, 3, 4].map((n) => read("campuses/v-78/v-78-floor" + n));
const floors = plans.map(withFirstFloorPassages);
const floor = floors[1];
const graph = withFirstFloorAccess(original);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const polygons = new Map(floor.polygons.map((p) => [p.id, p]));
const named = corridorDoors.filter((d) => typeof d.room === "string");
const entry = "v-78--floor-2--9yb";
const pointDistance = (p, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = Math.min(
    1,
    Math.max(
      0,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};
const distanceToWall = (p) =>
  Math.min(...floor.walls.map((w) => pointDistance(p, w.a, w.b)));

test("И-107 to the cyber zone shows only the occluded part under the landing in 3D", () => {
  for (const [from, to] of [
    ["6hv", "6h2"],
    ["6h2", "6hv"],
    ["6hv", "6ha"],
  ]) {
    const route = findNavigationRoute(
      original,
      areaId(from),
      areaId(to),
      floors,
    );
    assert.ok(route.ok && !route.partial);
    for (const options of [
      {},
      { showUnderpass: true, overlay: true },
      { showUnderpass: true },
    ]) {
      const layer = createRouteLayer(route, floor.id, { floor, ...options });
      try {
        const dashes = layer.group.children.filter((o) => o.material?.dashed);
        const crossing =
          to !== "6ha" && options.showUnderpass && !options.overlay;
        assert.equal(dashes.length, crossing ? 2 : 0);
        if (!crossing) continue;
        const line = layer.group.getObjectByName("Under landing");
        for (const mesh of dashes) {
          assert.equal(mesh.material.depthFunc, GreaterDepth);
          assert.equal(mesh.geometry.getAttribute("instanceStart").count, 1);
        }
        const sample = (position) =>
          layer.setProgress({
            sourceSegmentIndex: 0,
            position,
            distance: 0,
            length: route.distanceMeters,
          });
        sample([-51.2, 54.1]);
        const passed = layer.group.getObjectByName("Traveled under landing");
        assert.ok(passed.visible && passed.material.dashed);
        assert.ok(line.material.dashOffset > 0);
        sample(layer.paths[0].points.at(-1));
        assert.equal(line.material.color.getHex(), 0x4b5563);
        assert.equal(passed.visible, false);
        layer.setProgress(null);
        assert.equal(line.material.color.getHex(), 0x246bfd);
        assert.equal(line.material.dashOffset, 0);
      } finally {
        disposeRouteLayer(layer);
      }
    }
  }
});

test("First-floor changes apply once, only to the matching plan and graph", () => {
  assert.notEqual(floor, plans[1]);
  assert.equal(withFirstFloorPassages(floor), floor);
  assert.equal(withFirstFloorPassages(plans[1]), floor);
  assert.equal(withFirstFloorAccess(original), graph);
  assert.equal(withFirstFloorAccess(graph), graph);
  assert.notEqual(graph, original);
  assert.equal(original.rooms[areaId("6ap")].label, "Столовая");
  for (const n of [0, 2, 3, 4]) assert.equal(plans[n], floors[n]);
  const moved = {
    ...plans[1],
    polygons: plans[1].polygons.map((p) =>
      p.id === areaId("6h9") ? { ...p, points: [] } : p,
    ),
  };
  assert.equal(withFirstFloorPassages(moved), moved);
  const revised = { ...original, source: {} };
  assert.equal(withFirstFloorAccess(revised), revised);
  const incomplete = {
    ...original,
    nodes: original.nodes.filter((n) => n.id !== "v-78:floor-1:6jm:n4"),
  };
  assert.equal(withFirstFloorAccess(incomplete), incomplete);
});

test("The И hall, left turn and spur open across the full corridor. Only doors are cut along the sides", () => {
  for (const [a, b] of [
    [466, 463],
    [463, 446],
    [446, 418],
  ]) {
    const center = midway(a, b);
    assert.ok(distanceToWall(center) > 1, "full passage " + a);
    assert.ok(!floor.doors.some((d) => pointDistance(center, d.a, d.b) < 0.3));
  }
  assert.equal(corridorDoors.length, 30);
  assert.equal(named.length, 26);
  assert.equal(
    new Set(corridorDoors.map((d) => d.room)).size,
    corridorDoors.length,
  );
  for (const { door, center, edge, hall, room } of corridorDoors) {
    assert.equal(polygons.get(areaId(hall)).kind, "corridor");
    assert.ok(floor.doors.includes(door));
    assert.ok(onOpening(door, edge));
    assert.ok(distanceToWall(center) > 0.39, "clear opening " + room);
    assert.equal(
      floor.walls.filter((w) => onOpening(w, edge)).length,
      2,
      "both jambs " + room,
    );
  }
  assert.equal(polygons.get(areaId("6ap")).points.length, 5);
  assert.ok(distanceToWall([59.256, -8.1776]) > 1.5);
  const rear = plans[1].doors.find((d) => d.id === "v-78-floor1-door-126");
  assert.ok(rear && floor.doors.includes(rear));
  assert.ok(onOpening(rear, { a: [61.319, -4.7356], b: [62.579, -8.7656] }));
});

test("Every new link stays in its own polygons and never cuts across a corner", () => {
  const edges = graph.edges.slice(original.edges.length);
  assert.ok(edges.length);
  for (const e of edges) {
    assert.ok(e.eligible && e.bidirectional && e.cost > 0);
    const from = nodes.get(e.from),
      to = nodes.get(e.to);
    assert.equal(from.floorId, floor.id);
    assert.equal(to.floorId, floor.id);
    for (let i = 1; i < 50; i++) {
      const p = from.position.map(
        (x, j) => x + ((to.position[j] - x) * i) / 50,
      );
      assert.ok(
        inside(p, polygons.get(from.areaId)) ||
          inside(p, polygons.get(to.areaId)),
        e.id,
      );
    }
  }
});

test("All 26 named adjoining sections and the A-127 counter route to their own thresholds in both directions", () => {
  const keys = new Set(named.map((d) => d.room));
  assert.equal(
    [...keys].filter((k) => graph.rooms[areaId(k)].label === "И-107").length,
    3,
  );
  for (const { room, door, center } of [
    ...named,
    { room: "6ap", door: { id: "unifood-a-front" }, center: [59.256, -8.1776] },
  ]) {
    const target = areaId(room);
    for (const [a, b] of [
      [entry, target],
      [target, entry],
    ]) {
      const r = findNavigationRoute(original, a, b, floors);
      assert.ok(r.ok && !r.partial, room);
      assert.ok(
        r.edges.some((e) => e.sourceId === door.id),
        room,
      );
      const endpoint = a === entry ? r.end : r.start;
      assert.equal(endpoint.roomId, target);
      assert.deepEqual(endpoint.point, center);
      assert.equal(
        endpoint.label,
        presentPlaceIdentity(polygons.get(target), floor).label,
      );
    }
  }
  for (const id of ["6hv", "6ha", "6gp"]) {
    const target = areaId(id);
    const r = findNavigationRoute(original, cyberCafe.id, target, floors);
    assert.ok(r.ok);
    assert.equal(r.end.roomId, target);
    assert.equal(r.originStatus, "landmark-only");
    assert.ok(r.graphNodes.every((n) => !n.roomId || n.roomId === target));
  }
});

test("Two open counters face their halls. Each round table has four seats outside the walking paths", () => {
  const tables = [],
    chairs = [],
    bars = [];
  const noop = () => {};
  const kit = {
    round: (x, y, z, r) => {
      if (r === 0.465) tables.push([x, z]);
    },
    box: (x, y, z, w, h, d, c, turn) => {
      if (y === 0.428 && w > 3) bars.push({ x, z, turn, width: w + 0.073 });
      if (y === 0.449 && w === 0.435) chairs.push([x, z]);
    },
    beam: noop,
    shade: noop,
    sphere: noop,
  };
  const halls = [areaId(181), areaId(466)];
  vernadsky78Interior(kit, new Set([...halls, areaId("6ap")]), floor, noop);
  assert.equal(bars.length, 2);
  const aBar = bars.find((bar) => bar.x > 0);
  const iBar = bars.find((bar) => bar.x < 0);
  assert.ok(Math.sin(aBar.turn) < -0.94 && aBar.width > 5.7);
  assert.ok(Math.cos(iBar.turn) < -0.94 && iBar.width > 5.8);
  // The A counter spans from the passage corner to the side wall.
  const atBar = ({ x, z, turn }, u, v) => [
    x + Math.cos(turn) * u + Math.sin(turn) * v,
    z - Math.sin(turn) * u + Math.cos(turn) * v,
  ];
  assert.ok(distanceToWall(atBar(aBar, aBar.width / 2, 0)) < 0.15);
  const corner = [63.056, -10.3626];
  const end = atBar(aBar, -aBar.width / 2, 0);
  assert.ok(
    Math.abs(
      (end[0] - corner[0]) * Math.cos(aBar.turn) -
        (end[1] - corner[1]) * Math.sin(aBar.turn),
    ) < 0.18,
  );
  // The stair wall in И is slightly skewed. Check the entire working
  // aisle behind the countertop and the open end where staff enter it.
  for (const u of [-1, -0.5, 0, 0.5, 1]) {
    const back = atBar(iBar, (u * iBar.width) / 2, -0.791 / 2);
    assert.ok(inside(back, polygons.get(areaId(466))));
    const gap = pointDistance(back, [-59.649, 54.2214], [-52.1655, 51.8223]);
    assert.ok(gap > 0.85 && gap < 1, "staff clearance " + gap);
  }
  for (const v of [-0.84, -0.4, 0, 0.4, 0.84]) {
    const entry = atBar(iBar, -iBar.width / 2 - 0.8, v);
    assert.ok(inside(entry, polygons.get(areaId(466))));
    assert.ok(distanceToWall(entry) > 0.4);
  }
  // The searchable point is in front, on the customer side.
  assert.ok(
    Math.hypot(
      ...atBar(iBar, 0, 1.65).map((value, i) => value - cyberCafe.center[i]),
    ) < 0.01,
  );
  assert.equal(tables.length, 2);
  assert.equal(chairs.length, 8);
  for (const [x, z] of tables)
    assert.equal(
      chairs.filter(([u, v]) => Math.hypot(u - x, v - z) < 0.8).length,
      4,
    );
  const prepared = withCampusAccess(original);
  const corrected = new Map(prepared.nodes.map((n) => [n.id, n]));
  assert.deepEqual(
    corrected.get(cyberCafe.approach.node).position,
    cyberCafe.center,
  );
  const walks = prepared.edges
    .filter((e) => e.eligible)
    .map((e) => [corrected.get(e.from), corrected.get(e.to)])
    .filter((ends) => ends.some((n) => halls.includes(n.areaId)));
  for (const bar of bars) {
    for (let i = 0; i <= 40; i++) {
      const p = atBar(bar, bar.width * (i / 40 - 0.5), 0);
      for (const [a, b] of walks)
        assert.ok(
          pointDistance(p, a.position, b.position) > 0.9,
          a.id + " to " + b.id,
        );
    }
  }
  for (const p of [...tables, ...chairs]) {
    assert.ok(
      inside(p, polygons.get(areaId(181))) ||
        inside(p, polygons.get(areaId("6ap"))),
    );
    assert.ok(distanceToWall(p) > 0.6);
    for (const [a, b] of walks)
      assert.ok(
        pointDistance(p, a.position, b.position) > 0.89,
        p + " next to " + a.id,
      );
  }
});
