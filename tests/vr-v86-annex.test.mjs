import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import clipping from "polygon-clipping";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { getMapStairMarkers, resolveStairTarget } from "../src/map/stairs.js";
import { resolveSavedRoutePlace } from "../src/data/saved-map-place.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const { graph, floors, rawFloors, places } = load("v-86");
const entry = "v-86--floor-3--2ni";
const drawings = floors.slice(0, 3);
const annex = drawings.flatMap((f) => f.polygons.filter((p) => p.inset));
const targets = annex.filter((a) => a.roomId);
const edge = (n) => "v-86:edge:" + n;
const route = (from, to, blocked = []) =>
  withCheckpointCues(
    findNavigationRoute(graph, from, to, {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.map(edge),
    }),
    graph,
    rawFloors,
  );
const read = (file) =>
  JSON.parse(readFileSync(new URL("../source/maps/" + file, import.meta.url)));
const area = (r) =>
  Math.abs(
    r.reduce((sum, [x, z], i) => {
      const [u, v] = r[(i + 1) % r.length];
      return sum + x * v - z * u;
    }, 0),
  ) / 2;
test("Both storeys of 86с2 agree with the separate OSM way. The main footprint and the uncertain underpass remain separate", () => {
  const ref = read("campus-sites/v-86-annex.json");
  const f = read("original/pulse/campus_v-86.json").floors[1];
  const [o, h, v] = f.anchors,
    dx = h.longitude - o.longitude,
    dz = h.latitude - o.latitude,
    bx = v.longitude - o.longitude,
    bz = v.latitude - o.latitude;
  const det = dx * bz - dz * bx;
  const ring = ref.nodes.map(([, lon, lat]) => {
    const x = lon - o.longitude,
      z = lat - o.latitude;
    return [
      ((x * bz - z * bx) / det - 0.5) * f.width * f.meters_per_unit,
      ((z * dx - x * dz) / det - 0.5) * f.height * f.meters_per_unit,
    ];
  });
  assert.equal(annex.length, 64);
  for (const [i, floor] of drawings.entries()) {
    const local = floor.polygons.filter((p) => p.inset);
    assert.equal(local.length, [1, 37, 26][i]);
    const reg = floor.sourceScale.localRegistration;
    assert.equal(reg.ref, ref.url);
    assert.equal(reg.measured, false);
    assert.ok(reg.maxCornerResidual < 0.65);
    for (const p of local) {
      assert.equal(p.placementConfidence, "unverified");
      assert.ok(
        inside(p.center, p) && inside(p.center, floor.uncertaintyRegions[0]),
      );
    }
    if (i === 0) {
      assert.equal(floor.sourceScale.passageFit.area, local[0].id);
      assert.equal(floor.sourceScale.passageFit.status, "schematic");
      continue;
    }
    const matches = floor.exteriorFootprints.map((p) => {
      const overlap = clipping
        .intersection([ring], [p.points])
        .reduce((total, part) => total + area(part[0]), 0);
      return overlap / (area(ring) + area(p.points) - overlap);
    });
    assert.ok(Math.max(...matches) > 0.96);
    assert.equal(matches.filter((n) => n > 0).length, 1);
  }
});
test("All four stair links still accept both archived landing URLs after registration, even when the displayed point now coincides", () => {
  const ids = new Set();
  for (const f of drawings) {
    for (const m of getMapStairMarkers(f).filter((m) => m.sourcePosition)) {
      const id =
        m.sourceIds[0] +
        "@stairs:" +
        m.sourcePosition.map((v) => v.toFixed(4)).join(",");
      assert.equal(m.id, id);
      ids.add(id);
      const saved = resolveSavedRoutePlace(
        id,
        places,
        rawFloors,
        rawFloors.find((q) => q.id !== f.id),
      );
      assert.deepEqual(saved.center, m.center);
      assert.equal(saved.floorId, f.id);
      const other = floors.find((q) => q.id === m.targetFloorId);
      const t = resolveStairTarget(m, f, other, m.targets[0]);
      assert.ok(t && m.id !== t.id && m.sourceId === t.sourceId);
      assert.deepEqual(t.center, m.targetPosition);
      // Test registration on the two plan symbols. The photographed
      // entrance and exit on opposite sides of the well are farther apart.
      const raw = f.transitions.find((q) => q.id === m.sourceIds[0]);
      const dest = other.transitions.find((q) => q.id === raw.id);
      assert.deepEqual(raw.targetPosition, dest.position);
      assert.ok(
        Math.hypot(
          raw.position[0] - dest.position[0],
          raw.position[1] - dest.position[1],
        ) < 1.17,
      );
      assert.deepEqual(t.targetPosition, m.center);
      if ([5795, 5796].includes(m.siteId)) {
        const [low, high] = m.level === 1 ? [m, t] : [t, m];
        assert.ok(
          (low.center[0] - high.center[0]) * (m.siteId === 5795 ? 1 : -1) > 1.4,
        );
        const lip = m.siteId === 5795 ? 5.646 : 5.836;
        assert.ok(
          low.center[1] > 6.45 &&
            lip - high.center[1] > 0.15 &&
            lip - high.center[1] < 0.2,
        );
      }
      const run = route(saved, t);
      assert.deepEqual(
        run.transitions.map((v) => v.sourceEdgeId),
        m.sourceIds,
      );
    }
  }
  assert.equal(ids.size, 8);
});
test("All original and verified Altair destinations are reachable in both directions. Both stairs to the second floor work and both ends of the passage are required", () => {
  const sourceRooms = new Set(
    rawFloors.flatMap((f) =>
      f.polygons.filter((p) => p.inset && p.roomId).map((p) => p.id),
    ),
  );
  assert.equal(sourceRooms.size, 16);
  assert.equal(targets.filter((p) => sourceRooms.has(p.id)).length, 16);
  assert.equal(
    targets.filter((p) => !sourceRooms.has(p.id) && p.altairIdentity).length,
    12,
  );
  const level = (p) => graph.rooms[p.id].floorId;
  for (const a of targets) {
    for (const [x, y] of [
      [entry, a.id],
      [a.id, entry],
    ]) {
      const r = route(x, y);
      assert.ok(r.ok && !r.partial);
      const order = x === entry ? [5789, 5786] : [5786, 5789];
      assert.deepEqual(
        r.transitions
          .map((t) => t.sourceEdgeId)
          .filter((id) => order.map(edge).includes(id)),
        order.map(edge),
      );
      for (const n of order) assert.equal(route(x, y, [n]).ok, false);
      if (level(a) === floors[2].id) {
        for (const n of [5795, 5796]) {
          const alt = route(x, y, [n]);
          assert.ok(alt.ok && !alt.partial);
          assert.ok(
            alt.transitions.some(
              (t) => t.sourceEdgeId === edge(n === 5795 ? 5796 : 5795),
            ),
          );
        }
        assert.equal(route(x, y, [5795, 5796]).ok, false);
      }
    }
    for (const b of targets) {
      if (a === b) continue;
      const r = route(a.id, b.id);
      assert.ok(r.ok && !r.partial);
      assert.equal(r.transitions.length, Number(level(a) !== level(b)));
      assert.ok(r.nodes.every((n) => n.sourceLevel > 0));
    }
  }
});
