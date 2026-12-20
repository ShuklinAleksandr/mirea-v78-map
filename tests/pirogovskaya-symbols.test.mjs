import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3 } from "three";
import { getMapStairMarkers } from "../src/map/stairs.js";
import {
  schematicStairIcon,
  otherStairIcons,
} from "../src/map/pirogovskaya-symbols.js";
const read = (n) =>
  JSON.parse(
    readFileSync(
      new URL(
        "../public/data/campuses/mp-1/mp-1-floor" + n + ".json",
        import.meta.url,
      ),
    ),
  );
test("MP-1 preserves all source icon centres and orientations without inventing vertical geometry or destinations", () => {
  let known = 0,
    unlinked = 0,
    landscape = 0,
    portrait = 0;
  for (let n = 0; n < 6; n++) {
    const floor = read(n);
    const markers = getMapStairMarkers(floor);
    const neutral = otherStairIcons(floor);
    assert.equal(neutral.length, n === 4 ? 2 : 0);
    unlinked += neutral.length;
    for (const icon of neutral) assert.equal(icon.userData.room, null);
    for (const marker of markers) {
      const icon = schematicStairIcon(floor, marker);
      assert.ok(icon, marker.id);
      known++;
      assert.equal(icon.userData.room, marker);
      assert.equal(icon.userData.geometryStatus, "source-marker-only");
      const { min, max } = new Box3().setFromObject(icon);
      assert.ok(Math.abs((min.x + max.x) / 2 - marker.center[0]) < 0.001);
      assert.ok(Math.abs((min.z + max.z) / 2 - marker.center[1]) < 0.001);
      assert.ok(max.y - min.y < 0.03);
      assert.ok(Math.min(max.z - min.z, max.x - min.x) > 1.8);
      if (max.z - min.z > max.x - min.x) portrait++;
      else landscape++;
    }
  }
  assert.equal(known, 70);
  assert.equal(unlinked, 2);
  assert.ok(landscape > 20 && portrait > 40);
});
test("A changed SVG or a moved anchor cannot borrow the old stair symbol", () => {
  const floor = read(4);
  const marker = getMapStairMarkers(floor)[0];
  assert.equal(schematicStairIcon(floor, { ...marker, center: [0, 0] }), null);
  floor.source.svgSha256 = "changed";
  assert.equal(schematicStairIcon(floor, marker), null);
  assert.deepEqual(otherStairIcons(floor), []);
});
