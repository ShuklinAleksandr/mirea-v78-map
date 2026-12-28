import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  furnishIitRoom,
  iitPlan,
  iitDetail,
  isIitWindow,
} from "../src/map/iit-interior.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";

const level = load("v-78").floors.find((f) => f.level === 4);
const drawn = indoorOpenings(level.walls, level.doors, level.id);
for (const [label, door, tops, strokes, extra] of [
  ["А-422", 19, 27, 179, "shelf"],
  ["А-423", 28, 26, 188, "lectern"],
]) {
  const room = level.polygons.find((p) => p.label === label);
  const floor = { ...level, polygons: [room] };
  const doorway = level.doors.find((d) => d.id === "v-78-floor4-door-" + door);
  test(
    label +
      " · mirea-271…276. Расстановка совпадает на плане и в 3D с расширенными косяками",
    () => {
      const boxes = [],
        signs = [];
      const kit = {
        shade() {},
        box(...args) {
          boxes.push(args);
        },
        sign(...args) {
          signs.push(args);
        },
      };
      const model = { ...floor, ...drawn, sourceDoors: floor.doors };
      assert.notDeepEqual(
        drawn.doors.find((d) => d.id === doorway.id).a,
        doorway.a,
      );
      assert.equal(furnishIitRoom(kit, room, model), true);
      assert.deepEqual(signs[0][5], ["VK", "место", "встречи"]);
      const outlines = iitPlan(floor),
        detail = iitDetail(floor);
      assert.equal(outlines.length, tops * 24);
      assert.equal(detail.length, strokes * 6);
      for (const lines of [outlines, detail]) {
        for (let i = 0; i < lines.length; i += 3)
          assert.ok(inside([lines[i], lines[i + 2]], room));
      }
      const surfaces = boxes.filter(([, y]) =>
        [0.732, 0.733, 0.999].includes(y),
      );
      assert.equal(surfaces.length, tops);
      surfaces.forEach(([x, , z], i) => {
        const j = i * 24;
        assert.ok(
          Math.hypot(
            (outlines[j] + outlines[j + 12]) / 2 - x,
            (outlines[j + 2] + outlines[j + 14]) / 2 - z,
          ) < 1e-6,
        );
      });
      assert.equal(
        boxes.filter(([, y, , , h]) => y === 1.004 && h === 0.247).length,
        20,
      );
      assert.equal(
        boxes.some(([, y]) => y === 1.003),
        extra === "shelf",
      );
      assert.equal(
        boxes.some(([, y]) => y === 0.999),
        extra === "lectern",
      );
      assert.equal(
        boxes.filter(([, y, , w]) => y === 0.732 && w > 1.3).length,
        extra === "shelf" ? 2 : 0,
      );

      // Check both jambs and the full width for the first metre into the room.
      const { a, b } = doorway;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dx = (b[0] - a[0]) / length,
        dz = (b[1] - a[1]) / length;
      for (const [x, , z, w, , d, , turn] of boxes) {
        const c = Math.cos(turn),
          s = Math.sin(turn);
        for (const u of [-w / 2, w / 2])
          for (const v of [-d / 2, d / 2])
            assert.ok(
              inside([x + u * c + v * s, z - u * s + v * c], room),
              [x, z].join(", "),
            );
        for (let i = 0; i <= 20; i++)
          for (let j = 0; j <= 20; j++) {
            const X = a[0] + (dx * length * i + dz * j) / 20 - x;
            const Z = a[1] + (dz * length * i - dx * j) / 20 - z;
            assert.ok(
              Math.abs(X * c - Z * s) > w / 2 ||
                Math.abs(X * s + Z * c) > d / 2,
            );
          }
      }
    },
  );

  test(
    label +
      " · при смене геометрии, номера или входа прежнее оснащение не переносится",
    () => {
      const moved = structuredClone(room);
      moved.points[1][1] += 0.12;
      const movedDoor = structuredClone(doorway);
      movedDoor.b[1] += 0.3;
      for (const bad of [
        { ...floor, id: "v-78-floor3" },
        { ...floor, polygons: [moved] },
        { ...floor, polygons: [{ ...room, label: "А-400" }] },
        { ...floor, doors: [movedDoor] },
        { ...floor, doors: [] },
      ]) {
        assert.equal(iitPlan(bad), null);
        assert.deepEqual(iitDetail(bad), []);
        assert.equal(furnishIitRoom({}, bad.polygons[0], bad), false);
      }
    },
  );
}
test("ИИТ. Два стеклянных участка на плане остались стенами", () => {
  assert.equal(level.walls.filter(isIitWindow).length, 2);
  assert.equal(level.doors.filter(isIitWindow).length, 0);
});
