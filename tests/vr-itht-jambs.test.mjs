import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { withIthtJambs } from "../src/data/itht-jambs.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";

const { graph, floors, rawFloors, blocked } = load("v-86");
const point = (p, a, b) => {
  const x = b[0] - a[0],
    z = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z)),
  );
  return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - z * t);
};
const side = (p, { a, b }) =>
  p.points.some((q, i) => {
    const r = p.points[(i + 1) % p.points.length];
    return point(a, q, r) < 0.00015 && point(b, q, r) < 0.00015;
  });
const cases = [
  [2, 100, 3912],
  [3, 8, 4487],
  [3, 57, 4462],
  [3, 38, 4456],
  [4, 25, 4921],
  [4, 3, 4945],
  [4, 67, 4983],
  [5, 24, 5387],
];
const door = (f, n) => f.doors.find((d) => d.id === f.id + "-door-" + n);
for (const level of [2, 3, 4, 5])
  test(
    "ИТХТ · same common side, graph crossing and jamb on level " + level,
    () => {
      const f = floors.find((q) => q.level === level);
      const raw = rawFloors.find((q) => q.level === level);
      const drawing = indoorOpenings(f.walls, f.doors, f.id);
      assert.equal(withIthtJambs(f), f);
      assert.equal(f.ithtJambs, true);
      for (const [, n, k] of cases.filter(([l]) => l === level)) {
        const d = door(f, n);
        assert.deepEqual(
          drawing.doors.find((p) => p.id === d.id),
          d,
        );
        const edge = graph.edges.find((e) => e.id === "v-86:edge:" + k);
        assert.ok(edge.eligible && edge.bidirectional && !blocked.has(edge.id));
        const [u, v] = [edge.from, edge.to].map((id) =>
          graph.nodes.find((q) => q.id === id),
        );
        for (const node of [u, v])
          assert.ok(
            side(
              f.polygons.find((p) => p.id === node.areaId),
              d,
            ),
          );
        const mid = u.position.map((x, i) => (x + v.position[i]) / 2);
        assert.ok(point(mid, d.a, d.b) < 0.0002);
        assert.ok(
          [d.a, d.b].every(
            (p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) > 0.28,
          ),
        );
        assert.ok(!drawing.walls.some((w) => point(mid, w.a, w.b) < 0.28));
        if (n === 38) continue;
        assert.equal(d.cornerJamb, true);
        const stale = structuredClone(raw);
        door(stale, n).b[0] += 0.6;
        assert.equal(withIthtJambs(stale), stale);
        const removed = {
          ...raw,
          polygons: raw.polygons.filter((p) => p.id !== u.areaId),
        };
        assert.equal(withIthtJambs(removed), removed);
        assert.ok(!door(raw, n).cornerJamb);
      }
      const stale = { ...raw, source: { svgSha256: "other" } };
      assert.equal(withIthtJambs(stale), stale);
    },
  );
test("ИТХТ · three third-floor doors retain separate thresholds, a single post and a short return", () => {
  const f = floors.find((q) => q.level === 3);
  const [p, q, r] = [38, 8, 57].map((n) => door(f, n));
  assert.deepEqual(q.a, r.b);
  assert.equal(q.sharedJamb, "a");
  assert.equal(r.sharedJamb, "b");
  assert.equal(q.slimJamb, "b");
  const wall = f.walls.find((w) => w.source === "registered-plan-return");
  assert.deepEqual(wall.a, p.a);
  assert.deepEqual(wall.b, q.b);
  assert.ok(Math.hypot(p.a[0] - q.b[0], p.a[1] - q.b[1]) > (0.065 + 0.04) / 2);
});
