import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { routePreviewInfo } from "../src/ui/next-route.js";
const { graph, floors, places } = load("mp-1");
const id = (name) => places.find((p) => p.label === name).id;
const run = (a, b, blockedEdgeIds = []) =>
  withCheckpointCues(
    findRoute(graph, id(a), id(b), { floors, blockedEdgeIds }),
    graph,
    floors,
  );
const levels = (r) => r.segments.map((s) => s.nodes[0].sourceLevel);
test("The MP-1 gallery wins over an unnecessary down-up journey through the ground-floor lobby", () => {
  for (const [a, b] of [
    ["А-245", "А-233"],
    ["А-233", "А-245"],
  ]) {
    const r = run(a, b);
    assert.deepEqual(levels(r), [2]);
    assert.equal(r.transitions.length, 0);
    assert.doesNotMatch(routePreviewInfo(r).note, /Смените лестницу/);
    const bridge = r.graphNodes.filter(
      (p) => Math.abs(p.position[1] + 19.91) < 0.2,
    );
    assert.ok(
      bridge.some((p) => p.position[0] < -5) &&
        bridge.some((p) => p.position[0] > 5),
    );
    assert.equal(r.distanceMeters, null);
  }
});
test("A necessary change of stairs is explained before and during the trip, including reverse and repeated floors", () => {
  for (const [a, b, want] of [
    ["А-324", "А-321", [3, 2, 3]],
    ["А-543", "А-504", [5, 4, 3, 2, 3, 4, 5]],
    ["А-442", "А-435", [4, 3, 2, 3, 4]],
    ["Главный вход", "А-145", [1, 2, 1]],
    ["А-040", "Б-004", [-1, 1, 2, 1, -1]],
  ]) {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const r = run(from, to);
      assert.deepEqual(levels(r), want);
      const section = r.segments[want.indexOf(2)];
      const one = section.nodes[0],
        two = section.nodes.at(-1);
      const preview = routePreviewInfo(r);
      assert.ok(
        preview.note.includes("на 2-м этаже") &&
          preview.note.includes(two.landmark),
      );
      assert.ok(
        r.steps.some(
          (p) =>
            p.floorId === section.floorId &&
            p.text.includes("От лестницы у " + one.landmark) &&
            p.text.includes("к лестнице у " + two.landmark),
        ),
      );
      if (a === "А-040") assert.match(r.accessNote, /А–Б в цоколе/);
    }
  }
});
