import test from "node:test";
import assert from "node:assert/strict";
import { routeRoomNumbers } from "../src/map/route-context.js";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import drawings from "../src/data/pirogovskaya-navigation.json" with { type: "json" };
const { graph, floors, rawFloors } = load("mp-1");
const main = "mp-1-main-entrance";
const room = (label) =>
  Object.keys(graph.rooms).find((id) => graph.rooms[id].label === label);
function walk(a, b, g = graph, options = {}) {
  return withCheckpointCues(findRoute(g, a, b, options), g, floors);
}
const cues = (r) => r.steps.filter((s) => s.planCue);

test("MP-1 · the selected turns use the actual joint and printed stop on the walked corridor", () => {
  for (const f of rawFloors)
    assert.equal(drawings[f.id].svgSha256, f.source.svgSha256);
  const target = room("А-154");
  const out = walk(main, target),
    back = walk(target, main);
  assert.deepEqual(
    cues(out).map((s) => s.planCue.stroke),
    ["mp-1-floor1-area-86", "mp-1-floor1-area-63"],
  );
  assert.match(cues(out)[0].text, /налево.*слева.*А-110/);
  assert.match(cues(out)[1].text, /направо в сторону А-154/);
  assert.match(cues(back)[0].text, /справа.*А-111/);
  const stair = walk(main, room("А-61"));
  assert.match(cues(stair)[0].text, /лестнице у А-110/);
  assert.ok(
    cues(stair).some(
      (s) => s.floorId === "mp-1-floor2" && s.planCue.label === "А-210",
    ),
  );
  for (const r of [out, back, stair]) {
    assert.equal(r.distanceMeters, null);
    assert.equal(r.durationMinutes, null);
    assert.ok(!r.steps.some((s) => /\d+ м\b/u.test(s.text)));
    for (const s of cues(r)) {
      const n = r.segments[s.checkpoint.sectionIndex].nodes.find(
        (n) => n.id === s.planCue.nodeId,
      );
      assert.equal(n.floorId, s.floorId);
      assert.equal(n.roomId, null);
      assert.deepEqual(n.position, s.planCue.position);
    }
  }
});

test("MP-1 · reversal flips the Б-001 side without claiming an entrance, even for an inner address", () => {
  const inner = room("Б-004а");
  for (const [a, b, side] of [
    [main, inner, "слева"],
    [inner, main, "справа"],
  ]) {
    const r = walk(a, b);
    const step = cues(r).find(
      (s) => s.kind === "checkpoint" && s.planCue.label === "Б-001",
    );
    assert.equal(step.floorId, "mp-1-floor0");
    assert.ok(
      routeRoomNumbers(
        floors.find((f) => f.id === step.floorId),
        r,
      ).has(step.planCue.roomId),
    );
    assert.equal(step.planCue.side, side);
    assert.ok(step.text.includes(side));
    assert.ok(r.partial && r.passage && r.accessNote.includes("открыт"));
    const leg = b === inner ? r.lastLeg : r.firstLeg;
    assert.equal(leg.geometryAvailable, false);
    assert.equal(leg.viaLabel, "Б-004");
  }
  const adjacent = walk(inner, room("Б-004"));
  assert.ok(
    adjacent.sharedApproach && adjacent.partial && !cues(adjacent).length,
  );
});

test("MP-1 · stale data disable signposts without rerouting or replacing existing VR warnings", () => {
  const target = room("А-154");
  const source = walk(main, target);
  for (const field of [
    "geometrySha256",
    "thresholdsSha256",
    "approachesSha256",
  ]) {
    const stale = walk(main, target, {
      ...graph,
      source: { ...graph.source, [field]: null },
    });
    assert.deepEqual(stale.edges, source.edges);
    assert.ok(!cues(stale).length);
  }
  const id = room("А-110"),
    p = graph.rooms[id];
  const moved = {
    ...graph,
    rooms: {
      ...graph.rooms,
      [id]: {
        ...p,
        thresholds: p.thresholds.map((t) => ({ ...t, point: [0, 0] })),
      },
    },
  };
  assert.ok(
    !cues(walk(main, target, moved)).some((s) => s.planCue.roomId === id),
  );
  for (const [a, b] of [
    [room("Б-404"), room("Б-504")],
    [room("Б-504"), room("Б-404")],
  ]) {
    const r = walk(a, b);
    assert.match(r.accessNote, /заперта/);
    assert.ok(
      !cues(r).some((s) => s.planCue.label === "Б-504" && !s.planCue.stroke),
    );
    assert.deepEqual(
      r.transitions.map((t) => t.sourceEdgeId),
      ["mp-1:e467"],
    );
    assert.equal(
      walk(a, b, graph, { blockedEdgeIds: ["mp-1:e467"] }).code,
      "no-path",
    );
  }
});
