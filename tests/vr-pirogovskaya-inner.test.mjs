import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { routePreviewInfo } from "../src/ui/next-route.js";
const { graph, floors, places, rawFloors } = load("mp-1");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const id = (name) => places.find((p) => p.label === name).id;
const run = (a, b, blockedEdgeIds = []) =>
  findRoute(graph, a, b, { floors, blockedEdgeIds });
const suites = Object.entries(graph.rooms).filter(([, p]) => p.suiteOptions);
test("The interior layer is evidence for approach choices, never an edge through a classroom", () => {
  const file = readFileSync(
    new URL("../scripts/mp1-inner.tsv", import.meta.url),
  );
  assert.equal(
    createHash("sha256").update(file).digest("hex"),
    graph.source.innerMarksSha256,
  );
  assert.equal(suites.length, 92);
  const pairs = new Set();
  for (const [key, r] of suites) {
    assert.equal(r.endpointKind, "schematic-landmark");
    assert.equal(r.thresholds, undefined);
    const plan = rawFloors.find((f) => f.id === r.floorId);
    for (const a of r.suiteOptions) {
      const outer = graph.rooms[a.viaRoomId];
      const mark = outer.thresholds.find((t) => t.stroke === a.viaStroke);
      assert.equal(outer.building, r.building);
      assert.equal(outer.floorId, r.floorId);
      assert.equal(mark.nodeId, a.nodeId);
      assert.equal(nodes.get(a.nodeId).floorId, r.floorId);
      assert.equal(a.innerLabels.length + 1, a.innerMarks.length);
      for (const n of a.innerMarks) {
        const stroke = plan.id + "-area-" + n;
        const source = plan.polygons.find((p) => p.id === stroke);
        assert.equal(source.kind, "circulation", stroke);
        assert.equal(source.points.length, 4);
        assert.ok(!graph.edges.some((e) => e.sourceId === stroke), stroke);
      }
      pairs.add(key + "|" + a.viaRoomId);
      for (const [from, to] of [
        [key, a.viaRoomId],
        [a.viaRoomId, key],
      ]) {
        const r = run(from, to);
        assert.ok(r.ok && r.partial && r.sharedApproach);
        assert.equal(r.steps.length, 1);
        assert.equal(r.edges.length, 0);
        assert.equal((r.lastLeg || r.firstLeg).geometryAvailable, false);
        assert.match(r.steps[0].text, /уточните на месте/);
        assert.ok(!/у Туалет у/.test(r.steps[0].text));
      }
    }
  }
  assert.equal(pairs.size, 97);
});
test("Detached third-floor pockets require a manual final step even from the corridor immediately opposite", () => {
  const dest = id("А-321"),
    nearby = id("А-324"),
    outer = id("А-320");
  const r = run(nearby, dest),
    back = run(dest, nearby);
  assert.deepEqual(r.lastLeg.innerLabels, ["тамбур"]);
  assert.equal(r.lastLeg.viaRoomId, outer);
  assert.equal(back.firstLeg.viaRoomId, outer);
  assert.deepEqual(r.end.point, back.start.point);
  assert.match(r.steps.at(-1).text, /тамбур/);
  assert.match(back.steps[0].text, /тамбур/);
  assert.match(routePreviewInfo(run(outer, dest)).note, /тамбур/);
  const chain = run(id("А-322"), id("А-328в"));
  assert.deepEqual(chain.lastLeg.innerLabels, ["тамбур", "А-328", "А-328б"]);
  assert.match(chain.steps.at(-1).text, /А-328.*А-328б/);
});
test("One closure can change the outer room, without accepting a shortcut or dropping the destination", () => {
  const child = id("А-245б"),
    start = id("А-244");
  const direct = run(start, child);
  assert.equal(direct.lastLeg.viaLabel, "А-245");
  const closed = [direct.edges.at(-1).id];
  const other = run(start, child, closed),
    backward = run(child, start, closed);
  assert.equal(other.lastLeg.viaLabel, "А-245а");
  assert.equal(backward.firstLeg.viaLabel, "А-245а");
  assert.equal(other.requestedDestination.roomId, child);
  assert.equal(backward.requestedOrigin.roomId, child);
  assert.deepEqual(other.end.point, backward.start.point);
  assert.equal(
    run(start, child, [...closed, other.edges.at(-1).id]).code,
    "no-path",
  );
  for (const [outside, inside, door] of [
    ["А-413", "А-456а", "А-456"],
    ["А-454", "А-456а", "А-456"],
    ["А-442", "А-443б", "А-443"],
    ["А-446", "А-445а", "А-445"],
    ["А-132б", "А-132а", "А-132"],
    ["А-146б", "А-146в", "А-146"],
    ["А-414а", "А-414б", "А-414"],
  ]) {
    const r = run(id(outside), id(inside)),
      back = run(id(inside), id(outside));
    assert.equal(r.lastLeg.viaLabel, door);
    assert.equal(back.firstLeg.viaLabel, door);
    if (inside === "А-456а")
      assert.ok(r.steps.at(-1).text.includes("со стороны " + outside));
  }
});
