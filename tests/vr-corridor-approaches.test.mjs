import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import {
  withCorridorEndpoints,
  corridorApproach,
} from "../src/data/corridor-approaches.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import controls from "../src/data/corridor-controls.json" with { type: "json" };

const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);
function wallDistance([x, z], p) {
  return Math.min(
    ...p.points.map(([u, v], i) => {
      const [a, b] = p.points[(i + 1) % p.points.length];
      const dx = a - u,
        dz = b - v,
        t = Math.max(
          0,
          Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)),
        );
      return Math.hypot(u + dx * t - x, v + dz * t - z);
    }),
  );
}

// The app had two different fallbacks before a hallway stop was
// registered. Both the indexed sibling and the earlier numbered marker
// must remain usable in their original order when the hallway is blocked.
const indexed = new Map([
  ["v-78--floor-1--66v", ["v-78--floor-1--670", "v-78:edge:8864"]],
  ["v-78--floor-1--6ba", ["v-78--floor-1--6bk", "v-78:edge:8965"]],
  ["v-78--floor-3--ctm", ["v-78--floor-3--cuh", "v-78:edge:19723"]],
  ["v-78--floor-3--cua", ["v-78--floor-3--cto", "v-78:edge:19711"]],
]);
for (const [campus, entry, count, links, area, disconnected] of [
  ["v-78", "v-78--floor-2--9yb", 24],
  [
    "v-86",
    "v-86--floor-3--2ni",
    29,
    [836, 837, 838, 840, 841, 1736, 1850, 1914, 2838, 2839, 2925],
  ],
  [
    "s-20",
    "s-20--floor-0--11j",
    14,
    [365, 366, 745, 751, 754, 1533, 2157, 2641],
  ],
  ["s-20", "s-20--floor-0--12x", 2, [92, 700], "191", "s-20--floor-0--11j"],
  ["v-86", "v-86--floor-0--h4", 3, [421, 423], "Л0", "v-86--floor-3--2ni"],
  [
    "v-86",
    "v-86--floor-3--2py",
    5,
    [1021, 1085, 1086],
    "Н1",
    "v-86--floor-3--2ni",
  ],
  ["v-86", "v-86--floor-5--5b5", 2, [4436], "Т3", "v-86--floor-3--2ni"],
  ["v-86", "v-86--floor-8--6uq", 1, [5441], "О6", "v-86--floor-3--2ni"],
]) {
  const subject = area ? campus + " " + area : campus;
  const { graph, floors, rawFloors, blocked } = load(campus);
  const all = controls[campus].sections;
  const sections = all.filter(
    (s) => !links || links.includes(Number(s.edge.split(":").at(-1))),
  );
  const ids = sections.flatMap((s) => s.targets.map((t) => t[0]));
  const route = (a, b, blockedEdgeIds = []) =>
    findIRouteOptions(graph, a, b, {
      floors: rawFloors,
      walkingFloors: floors,
      blockedEdgeIds,
    });
  const start = routeLandmark(graph, ids[0]).corridor;
  const view = withCorridorEndpoints(graph, entry, start);
  test(
    subject +
      " · every new stop lies inside the corridor, opposite its own shared wall and outside every room",
    () => {
      assert.equal(ids.length, count);
      assert.equal(
        view.nodes.length,
        graph.nodes.length +
          all.reduce((n, s) => n + s.targets.length + (s.alignment ? 1 : 0), 0),
      );
      assert.equal(graph.corridorEndpoints, undefined);
      assert.ok(graph.edges.every((e, i) => e === view.edges[i]));
      for (const s of sections) {
        const f = floors.find((q) => q.id === s.floor),
          hall = f.polygons.find((p) => p.id === s.area);
        const parent = graph.edges.find((e) => e.id === s.edge);
        assert.ok(
          parent.eligible && parent.bidirectional && !blocked.has(s.edge),
        );
        const parts = view.edges.filter(
          (e) => e.originalSourceEdgeId === s.edge,
        );
        assert.equal(parts.length, s.targets.length + (s.alignment ? 2 : 1));
        assert.equal(parts[0].from, parent.from);
        assert.equal(parts.at(-1).to, parent.to);
        assert.ok(
          parts.every(
            (e, i) =>
              e.kind === "corridor" &&
              e.ephemeral &&
              e.cost > 0 &&
              (!i || e.from === parts[i - 1].to),
          ),
        );
        for (const prop of ["distanceMeters", "cost"])
          assert.ok(
            Math.abs(parts.reduce((v, e) => v + e[prop], 0) - parent[prop]) <
              1e-6,
          );
        for (const [id, , , , , , wall] of s.targets) {
          const room = f.polygons.find((p) => p.id === id);
          const stop = routeLandmark(graph, id);
          const p = stop.corridor.position;
          assert.ok(inside(p, hall) && !inside(p, room));
          assert.ok(
            wallDistance(wall, room) < 0.00001 &&
              wallDistance(wall, hall) < 0.00001,
          );
          assert.ok(Math.abs(wallDistance(p, room) - stop.meters) < 0.051);
          assert.ok(
            distance(p, wall) < (["Т3", "О6"].includes(area) ? 1.75 : 1.7),
          );
          if (disconnected)
            for (const [a, b] of [
              [id, disconnected],
              [disconnected, id],
            ]) {
              const missing = route(a, b);
              assert.equal(missing.code, "no-path");
              assert.ok(!missing.segments);
            }
          for (let i = 0; i < 20; i++)
            assert.ok(
              inside(
                p.map((x, j) => x + ((wall[j] - x) * i) / 20),
                hall,
              ),
            );
          assert.ok(!f.fixedObstacles?.some((o) => inside(p, o)));
          assert.ok(!findRoute(graph, entry, id).ok);
          for (const reverse of [true, false]) {
            const [a, b] = reverse ? [id, entry] : [entry, id];
            const r = route(a, b);
            assert.ok(r.ok && r.partial, id);
            const leg = reverse ? r.firstLeg : r.lastLeg,
              end = reverse ? r.start : r.end;
            assert.equal(end.roomId, stop.via);
            assert.equal(end.endpointKind, "corridor");
            assert.deepEqual(end.point, p);
            assert.equal(leg.geometryAvailable, false);
            assert.match(leg.message, /не подтверждён|место двери неизвестно/);
            assert.equal(
              (reverse ? r.requestedOrigin : r.requestedDestination).roomId,
              id,
            );
            assert.ok(!r.nodes.some((n) => n.areaId === id));
            assert.ok(r.edges.some((e) => e.originalSourceEdgeId === s.edge));
            const closed = route(a, b, [s.edge]);
            if (stop.previous) {
              const sibling = indexed.get(id);
              assert.equal(
                (reverse ? closed.start : closed.end)?.roomId,
                sibling?.[0] || stop.previous.via,
              );
              assert.ok(closed.partial);
              if (sibling) {
                const [via, edge] = sibling;
                assert.equal(
                  (reverse ? closed.firstLeg : closed.lastLeg).kind,
                  "nearby-room",
                );
                assert.ok(closed.edges.some((e) => e.id === edge));
                const both = route(a, b, [s.edge, edge]);
                if (stop.previous.via === via)
                  assert.equal(both.code, "no-path");
                else {
                  assert.ok(both.partial);
                  assert.equal(
                    (reverse ? both.start : both.end).roomId,
                    stop.previous.via,
                  );
                  assert.ok(
                    both.edges.some((e) => e.id === stop.previous.edge),
                  );
                }
              }
            } else assert.equal(closed.code, "no-path");
            assert.ok(
              !closed.edges?.some((e) => e.originalSourceEdgeId === s.edge),
            );
          }
        }
      }
    },
  );
  test(
    subject +
      " · direct doors win and every ordered stop pair without one retains two distinct unmeasured legs",
    () => {
      for (const a of ids)
        for (const b of ids) {
          if (a === b) continue;
          const direct = route(a, b);
          // М-121 and М-122 have an internal door. The only gap is
          // from this group to the public hall, not between the rooms.
          const internal =
            [a, b].sort().join(" ") === "v-86--floor-3--2ul v-86--floor-3--2vf";
          const door = "v-86:edge:2743";
          if (internal) {
            assert.ok(direct.ok && !direct.partial);
            assert.equal(direct.start.roomId, a);
            assert.equal(direct.end.roomId, b);
            assert.ok(
              direct.edges.some((e) => e.kind === "door" && e.id === door),
            );
            assert.ok(direct.distanceMeters < 0.51);
          }
          const r = internal ? route(a, b, [door]) : direct;
          if (internal) assert.ok(!r.edges.some((e) => e.id === door));
          assert.ok(
            r.ok && r.partial && r.firstLeg && r.lastLeg,
            a + " -> " + b,
          );
          assert.equal(r.start.roomId, "corridor:" + a);
          assert.equal(r.end.roomId, "corridor:" + b);
          if (routeLandmark(graph, a).edge === routeLandmark(graph, b).edge)
            assert.ok(
              Math.abs(
                r.distanceMeters - distance(r.start.point, r.end.point),
              ) < 0.001,
            );
        }
    },
  );
  test(
    subject +
      " · controls reject a substituted node, shifted source geometry, changed room or moved corridor",
    () => {
      const id = ids[0],
        s = sections[0];
      const shifted = {
        ...graph,
        nodes: graph.nodes.map((n) =>
          n.id === s.ends[0][0] ? { ...n, position: [0, 0] } : n,
        ),
      };
      assert.equal(corridorApproach(shifted, id), null);
      assert.equal(
        corridorApproach(
          { ...graph, source: { ...graph.source, geometrySha256: {} } },
          id,
        ),
        null,
      );
      assert.equal(
        corridorApproach(
          {
            ...graph,
            rooms: {
              ...graph.rooms,
              [id]: { ...graph.rooms[id], label: "another" },
            },
          },
          id,
        ),
        null,
      );
      for (const change of [
        { position: [0, 0] },
        { nodeId: graph.rooms[id].nodeId },
        { floorId: "other" },
      ]) {
        assert.equal(
          findRoute(graph, entry, { ...start, ...change }).code,
          "endpoint-unavailable",
        );
      }
    },
  );
  if (campus === "v-78")
    test("Е1 · only the approved pair of doors through Е-116 may reach corridor 584", () => {
      const q = (k) => "v-78--floor-1--" + k;
      for (const id of [q("6ko"), q("6kr")])
        for (const [a, b] of [
          [id, entry],
          [entry, id],
        ]) {
          const r = route(a, b);
          assert.ok(r.steps.some((s) => s.text.includes("Е-116")));
          for (const i of [9179, 9177]) {
            const edge = "v-78:edge:" + i;
            assert.ok(r.edges.some((e) => e.id === edge));
            const blocked = route(a, b, [edge]);
            assert.ok(!blocked.ok || blocked.edges.every((e) => e.id !== edge));
            assert.ok(
              !blocked.ok ||
                [blocked.start, blocked.end].every(
                  (e) => e.endpointKind !== "corridor",
                ),
            );
          }
        }
    });
}

test("Т1 · closing only one of two corridors retains the other preferred endpoint", () => {
  const { graph, floors, rawFloors } = load("v-86");
  const a = "v-86--floor-3--2pa",
    b = "v-86--floor-3--2p2";
  for (const [from, to] of [
    [a, b],
    [b, a],
  ]) {
    const start = routeLandmark(graph, from),
      end = routeLandmark(graph, to);
    for (const closed of [start, end]) {
      const r = findIRouteOptions(graph, from, to, {
        floors: rawFloors,
        walkingFloors: floors,
        blockedEdgeIds: [closed.edge],
      });
      assert.ok(r.ok && r.partial && r.firstLeg && r.lastLeg);
      assert.equal(
        r.start.roomId,
        (closed === start ? start.previous : start).via,
      );
      assert.equal(r.end.roomId, (closed === end ? end.previous : end).via);
      assert.ok(
        !r.edges.some((e) =>
          [e.id, e.originalSourceEdgeId].includes(closed.edge),
        ),
      );
    }
  }
});

test("Стромынка. У дверей внутри одного коридора маршрут не обходит весь этаж", () => {
  const { graph, floors, rawFloors } = load("s-20");
  for (const [sheet, src, dest, max, turn] of [
    [0, "12f", "14i", 4, 365],
    [0, "12f", "109", 13, 365],
    [1, "1z7", "1ys", 18.4, 1533],
    [1, "1z7", "200", 28.3, 1533],
    [1, "1y8", "1ys", 1.9],
    [1, "20u", "200", 1.7],
    [2, "2uy", "2s9", 1.7],
    [2, "2w6", "2sh", 4.6],
    [3, "3cm", "3dd", 2.1],
    [3, "3cm", "3cd", 8.5],
  ]) {
    const key = (v) => "s-20--floor-" + sheet + "--" + v;
    for (const [a, b] of [
      [src, dest],
      [dest, src],
    ]) {
      const route = (opts = {}) =>
        findIRouteOptions(graph, key(a), key(b), {
          floors: rawFloors,
          walkingFloors: floors,
          ...opts,
        });
      const r = route();
      assert.ok(
        r.ok && r.partial && r.distanceMeters > 0 && r.distanceMeters < max,
        [a, b, r.distanceMeters].join(" "),
      );
      assert.equal(r.transitions.length, 0);
      assert.equal(r.edges.filter((e) => e.kind === "door").length, 1);
      assert.ok(r.segments[0].straightened);
      // 218а → 239б passes the collinear stop of 239а as well.
      assert.equal(r.nodes.length, turn ? (dest === "200" ? 5 : 4) : 3);
      if (dest === "200" && turn) {
        const [p, q, t] = r.nodes
          .filter((n) => n.sourceEdgeId)
          .map((n) => n.position);
        assert.ok(
          Math.abs(distance(p, q) + distance(q, t) - distance(p, t)) < 1e-6,
        );
      }
      if (turn) {
        const id = "s-20:edge:" + turn;
        const pivot = r.nodes.find((n) => n.id === id + ":alignment");
        assert.ok(pivot);
        assert.equal(pivot.sourceEdgeId, id);
        assert.equal(pivot.kind, "waypoint");
        const gate = controls["s-20"].sections.find(
          (s) => s.edge === id,
        ).alignment;
        assert.ok(distance(pivot.position, gate[1]) < 1.3);
        assert.ok(r.graphNodes.some((n) => n.id === pivot.id));
        const other = route({ blockedEdgeIds: [id] });
        assert.ok(!other.nodes?.some((n) => n.id === pivot.id));
        assert.ok(
          !other.edges?.some(
            (e) => e.id === id || e.originalSourceEdgeId === id,
          ),
        );
      }
      const raw = route({ walkingFloors: [] });
      assert.ok(raw.distanceMeters > r.distanceMeters);
      assert.deepEqual(
        r.edges.map((e) => e.id),
        raw.edges.map((e) => e.id),
      );
    }
  }
});

test("Стромынка. При препятствии или изменении планировки сохраняется проверенная цепочка рёбер", () => {
  const { graph, floors, rawFloors } = load("s-20");
  const a = "s-20--floor-1--1y8",
    b = "s-20--floor-1--1ys";
  const run = (walkingFloors) =>
    findIRouteOptions(graph, a, b, { floors: rawFloors, walkingFloors });
  const short = run(floors);
  const mid = short.nodes[1].position.map(
    (x, i) => (x + short.end.point[i]) / 2,
  );
  const area = {
    points: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, z]) => [mid[0] + x * 0.09, mid[1] + z * 0.09]),
  };
  for (const change of [{ uncertaintyRegions: [area] }, { doors: null }]) {
    const original = run(
      floors.map((f) => (f.id === short.end.floorId ? { ...f, ...change } : f)),
    );
    assert.deepEqual(
      original.graphNodes.map((n) => n.id),
      short.graphNodes.map((n) => n.id),
    );
    assert.ok(original.distanceMeters > short.distanceMeters + 1);
  }
  const section = controls["s-20"].sections.find(
    (s) => s.edge === "s-20:edge:1533",
  );
  const stale = {
    ...graph,
    nodes: graph.nodes.map((n) =>
      n.id === section.alignment[0] ? { ...n, position: [0, 0] } : n,
    ),
  };
  const view = withCorridorEndpoints(
    stale,
    a,
    routeLandmark(stale, b).corridor,
  );
  assert.ok(!view.subdividedCorridors.has(section.edge));
  assert.ok(!view.nodes.some((n) => n.id === section.edge + ":alignment"));
});
