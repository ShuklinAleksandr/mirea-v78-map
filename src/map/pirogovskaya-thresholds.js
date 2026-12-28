import { landmarkKit } from "./landmark-kit.js";
import { localFrame } from "./interior-furniture.js";

// Archive entrance symbols. The two short strokes point into the public
// corridor. In cutaway mode the same width and normal locate the inlay on
// the outer wall face. These are neither holes nor surveyed door leaves.
function visible(floor) {
  if (!floor?.printedThresholds) return [];
  const rooms = new Set(floor.polygons.map((p) => p.roomId || p.id));
  return floor.printedThresholds.filter((t) => rooms.has(t.roomId));
}

export function thresholdPlan(floor) {
  const path = [];
  for (const {
    front: [x, z],
    normal: [dx, dz],
    width,
  } of visible(floor)) {
    const point = (side, offset) => [
      x + dx * offset + (dz * side * width) / 2,
      0.165,
      z + dz * offset - (dx * side * width) / 2,
    ];
    path.push(
      ...point(-1, 0.055),
      ...point(-1, 0.235),
      ...point(-1, 0.235),
      ...point(1, 0.235),
      ...point(1, 0.235),
      ...point(1, 0.055),
    );
  }
  return path.length ? path : null;
}

export function printedApproaches(floor) {
  if (!floor?.printedThresholds) return null;
  const kit = landmarkKit("Условные входы по схеме");
  for (const {
    front: [x, z],
    normal: [dx, dz],
    width: w,
  } of visible(floor)) {
    const { box } = localFrame(kit, x, z, Math.atan2(dx, dz));
    const reveal = Math.min(0.047, w * 0.084);
    box(0, 0.558, 0.073, w, 1.116, 0.061, 0x446974);
    box(0, 0.528, 0.108, w - 2 * reveal, 1.041, 0.024, 0x738a89);
    box(0, 1.105, 0.111, w, 0.058, 0.045, 0xede0c7);
    for (const side of [-1, 1])
      box(
        (side * (w - reveal)) / 2,
        0.543,
        0.115,
        reveal,
        1.085,
        0.044,
        0xf5ebd7,
      );
    box(0, 0.821, 0.127, Math.min(w * 0.51, 0.275), 0.091, 0.018, 0xf9eed7);
    box(0, 0.997, 0.126, w - reveal * 3, 0.036, 0.014, 0x1d626b);
    if (w > 1) box(0, 0.491, 0.126, 0.024, 0.963, 0.014, 0x385966);
  }
  const mesh = kit.finish().children[0];
  if (!mesh) return null;
  mesh.name = "printed-approaches";
  // This group already lives at floor height inside campus-interior.
  mesh.userData.cutaway = true;
  mesh.userData.cutawayBase = 0;
  return mesh;
}
