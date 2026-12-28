import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { towerBreak } from "../src/data/tower-breaks.js";
import { withRouteSections } from "../src/data/route-sections.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { getMapStairMarkers } from "../src/map/stairs.js";
import { partialRouteInfo, routePreviewInfo } from "../src/ui/next-route.js";

const { graph, rawFloors, floors, blocked } = load("v-86");
const entry = "v-86--floor-3--2ni";
const options = { floors: rawFloors, walkingFloors: floors };
const direct = (a, b) => findIRouteOptions(graph, a, b, options);
const choose = (a, b, id) =>
  withRouteSections(graph, a, b, options, direct(a, b), id);
const ids = (r) => r.sectionChoices.map((s) => s.id);
const upstairs = [
  ["О", 6, 5813, 5651, 10, ["6um"]],
  ["Т", 3, 5803, 4535, 19, []],
];

for (const [building, level, stair, door, count, unmapped] of upstairs) {
  const targets = Object.keys(graph.rooms).filter(
    (k) =>
      graph.rooms[k].building === building &&
      graph.rooms[k].physicalLevel === level,
  );
  const { landing, hall } = towerBreak(graph, graph.rooms[targets[0]]);
  test(
    building +
      level +
      " · show the two independent paths only after an explicit choice, no straight line across the missing exit",
    () => {
      assert.equal(targets.length, count + unmapped.length);
      const floor = floors.find((f) => f.id === hall.floorId);
      const stairMarker = getMapStairMarkers(floor).find(
        (m) => m.id === landing.id,
      );
      assert.deepEqual(stairMarker.center, landing.position);
      assert.equal(stairMarker.unverifiedExitLevel, level);
      assert.equal(direct(landing, hall).ok, false);
      for (const id of targets)
        for (const reverse of [false, true]) {
          const [a, b] = reverse ? [id, entry] : [entry, id];
          const available = choose(a, b);
          const onlyStair = unmapped.includes(id.split("--").at(-1));
          assert.ok(
            !available.ok &&
              !available.segments &&
              available.code === "no-path",
          );
          assert.deepEqual(
            ids(available),
            onlyStair
              ? ["landing"]
              : reverse
                ? ["hall", "landing"]
                : ["landing", "hall"],
          );
          if (onlyStair) assert.equal(choose(a, b, "hall").ok, false);
          for (const section of ids(available)) {
            const atStart = reverse === (section === "landing");
            const r = withCheckpointCues(choose(a, b, section), graph, floors);
            const point = section === "landing" ? landing : hall;
            assert.ok(r.ok && r.partial && r.routeSection.id === section);
            assert.equal((atStart ? r.start : r.end).roomId, point.id);
            assert.deepEqual((atStart ? r.start : r.end).point, point.position);
            assert.equal(
              (atStart ? r.firstLeg : r.lastLeg).geometryAvailable,
              false,
            );
            assert.equal(
              (atStart ? r.requestedOrigin : r.requestedDestination).roomId,
              atStart ? a : b,
            );
            const nearWall =
              section === "hall" &&
              ["6ut", "5bw", "5c3"].includes(id.split("--").at(-1));
            const other = atStart ? b : a;
            assert.equal(
              (atStart ? r.end : r.start).roomId,
              nearWall ? "corridor:" + other : other,
            );
            if (nearWall) {
              assert.equal(
                (atStart ? r.requestedDestination : r.requestedOrigin).roomId,
                id,
              );
              assert.ok(
                r.firstLeg &&
                  r.lastLeg &&
                  r.steps.every((s) => s.kind !== "arrive"),
              );
            }
            assert.match(
              (atStart ? r.steps[0] : r.steps.at(-1)).text,
              /не подтверждён/,
            );
            assert.match(routePreviewInfo(r).note, /не подтверждён/);
            if (!atStart) {
              assert.match(partialRouteInfo(r).completion, /не подтверждён/);
              assert.equal(r.steps.at(-1).kind, "manual-entry");
              assert.ok(!r.steps.some((s) => s.kind === "arrive"));
            }
            const source = direct(atStart ? point : a, atStart ? b : point);
            assert.deepEqual(
              r.graphNodes.map((n) => n.id),
              source.graphNodes.map((n) => n.id),
            );
            assert.deepEqual(
              r.edges.map((e) => e.id),
              source.edges.map((e) => e.id),
            );
            assert.equal(r.distanceMeters, source.distanceMeters);
            assert.equal(r.durationMinutes, source.durationMinutes);
            assert.ok(!r.edges.some((e) => blocked.has(e.id)));
            if (section === "hall") {
              assert.equal(r.segments.length, 1);
              assert.ok(
                r.nodes.every(
                  (n) => n.floorId === floor.id && n.kind !== "stairs",
                ),
              );
            } else {
              assert.ok(r.edges.some((e) => e.id === "v-86:edge:" + stair));
              assert.ok(
                r.graphNodes.every(
                  (n) => n.areaId !== hall.originAreaId && n.areaId !== id,
                ),
              );
            }
          }
        }
    },
  );

  test(
    building +
      level +
      " · validate source geometry and both sides of the break, respect closures",
    () => {
      const k = targets[0],
        room = graph.rooms[k];
      for (const edge of [stair, door])
        assert.equal(
          towerBreak(
            {
              ...graph,
              edges: graph.edges.filter((e) => e.id !== "v-86:edge:" + edge),
            },
            room,
          ),
          undefined,
        );
      for (const node of [hall.nodeId, landing.nodeId])
        assert.equal(
          towerBreak(
            {
              ...graph,
              nodes: graph.nodes.map((n) =>
                n.id === node ? { ...n, position: [0, 0] } : n,
              ),
            },
            room,
          ),
          undefined,
        );
      assert.equal(
        towerBreak(
          { ...graph, source: { ...graph.source, geometrySha256: {} } },
          room,
        ),
        undefined,
      );
      for (const change of [
        { position: [0, 0] },
        { nodeId: room.nodeId },
        { floorId: "other" },
      ])
        assert.equal(
          direct({ ...hall, ...change }, k).code,
          "endpoint-unavailable",
        );
      const denied = withRouteSections(
        graph,
        entry,
        k,
        { ...options, blockedEdgeIds: ["v-86:edge:" + stair] },
        direct(entry, k),
        "landing",
      );
      assert.ok(
        !denied.ok && !denied.sectionChoices?.some((c) => c.id === "landing"),
      );
      for (const flags of [{ withoutStairs: true }, { accessible: true }]) {
        const unable = withRouteSections(
          graph,
          entry,
          k,
          { ...options, ...flags },
          direct(entry, k),
          "hall",
        );
        assert.ok(!unable.ok && !unable.sectionChoices);
      }
      assert.ok(!choose(entry, k, "unknown").ok);
      const linked = choose(hall, k, "landing");
      assert.ok(linked.ok && !linked.routeSection && !linked.sectionChoices);
    },
  );
}

test("no section for two disconnected endpoints or a different building", () => {
  for (const [a, b] of [
    ["v-86--floor-8--6uq", "v-86--floor-5--5bi"],
    [entry, "v-86--floor-3--2r3"],
  ]) {
    const r = choose(a, b, "landing");
    assert.ok(!r.ok && !r.sectionChoices && !r.routeSection);
  }
});
