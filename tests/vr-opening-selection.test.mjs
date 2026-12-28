import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { auditOpenings } from "../scripts/vr-audit/selection-openings.mjs";
import { pirogovskayaRooms } from "../src/map/pirogovskaya-passages.js";
import {
  openingHighlights,
  matchOpeningFrames,
  openingFrame,
} from "../src/map/selection-openings.js";
import { selectionOpenings } from "../src/data/selection-openings.js";
import rows from "../src/data/selection-openings.json" with { type: "json" };

const totals = {
  "v-78": [895, 1113, 957, 149],
  "v-86": [447, 540, 474, 73],
  "s-20": [300, 330, 308, 21],
  "mp-1": [230, 237, 237, 7],
};
assert.equal(Object.keys(rows).length, 1872);
for (const [campus, expected] of Object.entries(totals)) {
  test(
    campus +
      " · выбор показывает только проверенные проёмы или штрихи исходной схемы",
    () => {
      const data = load(campus);
      const compiled = auditOpenings(data);
      assert.deepEqual(
        Object.fromEntries(
          Object.entries(rows).filter(([id]) => id.startsWith(campus + "-")),
        ),
        compiled,
      );
      const index = new Map(data.places.map((p) => [p.id, p]));
      let marked = 0,
        total = 0,
        multiple = 0;
      const seen = new Set();
      for (const input of data.floors) {
        const f = pirogovskayaRooms(input);
        const printed = campus === "mp-1";
        const changed = { ...f, source: { ...f.source, svgSha256: "other" } };
        let changedSample = false;
        for (const [id, p] of index) {
          if (p.floorId !== f.id) continue;
          const marks = selectionOpenings(f, p);
          assert.equal(marks.length, rows[id] ? rows[id].length - 1 : 0, id);
          if (!marks.length) continue;
          marked++;
          multiple += Number(marks.length > 1);
          assert.deepEqual(selectionOpenings(changed, p), []);
          assert.deepEqual(
            selectionOpenings(f, { ...p, floorId: "other" }),
            [],
          );
          assert.deepEqual(
            selectionOpenings(f, { ...p, campusId: "other" }),
            [],
          );
          const area = f.polygons.find((a) => a.id === id);
          assert.deepEqual(selectionOpenings(f, area), marks);
          if (!changedSample) {
            changedSample = true;
            const altered = f.polygons.map((a) =>
              a === area ? { ...a, points: area.points.slice(1) } : a,
            );
            assert.deepEqual(
              selectionOpenings({ ...f, polygons: altered }, p),
              [],
            );
            const broken = printed
              ? {
                  printedThresholds: f.printedThresholds.map((t) =>
                    t.roomId === id ? { ...t, front: [55, 66] } : t,
                  ),
                }
              : {
                  doors: f.doors.map((d) =>
                    d.id === marks[0].id ? { ...d, a: [66, 77] } : d,
                  ),
                };
            assert.deepEqual(selectionOpenings({ ...f, ...broken }, p), []);
          }
          const obj = openingHighlights(marks, () => 0);
          const vertices = obj.geometry.attributes.position;
          assert.equal(vertices.count, marks.length * 18);
          for (const [i, m] of marks.entries()) {
            seen.add(m.id);
            total++;
            assert.equal(m.printed, printed);
            assert.notEqual(m.id, "v-78-floor3-door-69");
            const [u, v] = m.direction;
            assert.ok(Math.abs(Math.hypot(u, v) - 1) < 1e-5);
            for (let j = i * 18; j < (i + 1) * 18; j++) {
              const along =
                (vertices.getX(j) - m.center[0]) * u +
                (vertices.getZ(j) - m.center[1]) * v;
              assert.ok(Math.abs(along) < m.length / 2, id);
              assert.ok(vertices.getY(j) > 0.23);
            }
            for (const plan of [true, false]) {
              const {
                bounds: [x, z, X, Z],
                options,
              } = openingFrame(m, 0, plan);
              assert.ok(
                x < m.center[0] &&
                  X > m.center[0] &&
                  z < m.center[1] &&
                  Z > m.center[1],
              );
              assert.ok(options.doorView);
              assert.ok(Math.abs((x + X) / 2 - m.center[0]) < 1e-6);
              assert.ok(Math.abs((z + Z) / 2 - m.center[1]) < 1e-6);
            }
            if (printed) {
              const sign = f.printedThresholds.find((t) => t.stroke === m.id);
              assert.equal(sign.roomId, id);
              assert.equal(sign.width, m.length);
            } else {
              const door = f.doors.find((d) => d.id === m.id);
              assert.ok(["source-plan", "vr-plan"].includes(door.confidence));
              for (const dim of [0, 1])
                assert.equal(m.center[dim], (door.a[dim] + door.b[dim]) / 2);
            }
          }
          obj.geometry.dispose();
          obj.material.dispose();
        }
      }
      assert.deepEqual([marked, total, seen.size, multiple], expected);
    },
  );
}
test("Изолированный зал столовой сохраняет свою дверь, у 223 и Н-114 проёмы не появляются", () => {
  assert.equal(rows["v-86--floor-3--2r3"][1], "v-86-floor1-door-68");
  assert.equal(rows["v-86--floor-5--58q"], undefined);
  assert.equal(rows["v-86--floor-3--2pr"], undefined);
  assert.deepEqual(selectionOpenings(null, null), []);
  assert.equal(openingHighlights([]), null);
});

test("Подсветка повторяет только соосную метку в тех же простенках", () => {
  const mark = { id: "door", center: [2, 3], direction: [0, 1], length: 0.2 };
  const frame = { id: "door", a: [2, 2.55], b: [2, 3.45] };
  const result = matchOpeningFrames([mark], [frame])[0];
  assert.ok(Math.abs(result.displayLength - 0.9) < 1e-8);
  assert.equal(result.length, 0.2);
  assert.equal(mark.displayLength, undefined);
  for (const changed of [
    { id: "other" },
    { openSeam: true },
    { a: [1, 3], b: [3, 3] },
    { a: [2, 2.45] },
    { a: [2, 2.9], b: [2, 3.1], sharedJamb: true },
  ])
    assert.equal(
      matchOpeningFrames([mark], [{ ...frame, ...changed }])[0],
      mark,
    );
  const printed = { ...mark, printed: true };
  assert.equal(matchOpeningFrames([printed], [frame])[0], printed);
});
