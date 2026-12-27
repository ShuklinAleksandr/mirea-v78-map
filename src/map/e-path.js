import fit from "../data/e-path.json" with { type: "json" };
import { E_PATH } from "../data/e-path.js";
import { landmarkKit } from "./landmark-kit.js";
import { pavilionFrame } from "./vernadsky78.js";

// A plan symbol at a boundary between two exterior polygons is not a
// green indoor threshold. Never hide a door at a different location.
export function isOutsideJoin(floor, door) {
  return Boolean(
    floor.ePath &&
      floor.id === fit.floorId &&
      fit.thresholds.some(
        (ref) =>
          ref.id === door.id &&
          ["a", "b"].every(
            (k) =>
              door[k]?.length === 2 && ref[k].every((n, i) => n === door[k][i]),
          ),
      ),
  );
}

export function eApproach(floor) {
  if (floor?.id !== fit.floorId || !floor.ePath) return null;
  return floor.polygons.find((p) => p.id === E_PATH && p.kind === "outdoor");
}

// Section at the same registration as the full pavilion in the outside
// view. Keep the inner apron of the checkpoint clear: the floor plan
// includes part of this apron in its broad sidewalk. No new pick surface.
export function createCheckpointMarks(floor, plan) {
  if (!eApproach(floor)) return null;
  const joined = floor.doors.filter((d) => isOutsideJoin(floor, d));
  if (joined.length !== 2) return null;
  const { length, depth, at, yaw } = pavilionFrame(fit.gate);
  const kit = landmarkKit("В-78 · подход к Е от КПП № 2");
  const part = (u, v, w, d, h, color, y = 0) => {
    const [x, z] = at(u, v);
    kit.box(
      x,
      plan ? 0.035 + y * 0.04 : y + h / 2,
      z,
      w,
      plan ? 0.018 : h,
      d,
      color,
      yaw,
    );
  };
  const stone = 0x9caebd,
    glass = 0x8db6cd,
    frame = 0x455b70;
  const mid = -depth / 2;
  const width = length - 2.6;
  const high = plan ? 0.08 : 2.33;
  const [x, z] = at(0, mid);
  kit.box(x, -0.166, z, length, 0.16, depth, 0xc3cdd5, yaw);
  for (const side of [-1, 1])
    part(
      side * (length / 2 - 0.65),
      mid + 0.86,
      1.3,
      depth - 1.72,
      high,
      stone,
    );
  if (plan) {
    part(0, -0.17, width, 0.34, 0.08, frame);
    part(width / 2 - 1.23, mid + 0.34, 2.4, depth - 2, 0.08, frame);
  } else {
    for (let i = 0; i < 16; i++) {
      const span = width / 16,
        u = span * (i - 7.5);
      part(
        u,
        -0.13,
        span - 0.045,
        0.11,
        high,
        i % 4 === 0 || i % 4 === 3 ? glass : 0xbeced7,
      );
      part(u - span / 2, -0.13, 0.052, 0.17, high, frame);
    }
    part(0, -0.13, width, 0.23, 0.12, frame, high);
    part(width / 2 - 1.23, mid + 0.34, 2.42, depth - 2, 0.9, stone);
    part(width / 2 - 1.23, mid + 0.34, 2.38, depth - 2, 1.18, glass, 0.91);
  }
  // Existing gate model has 14 lanes and the pass office on its right.
  for (let i = 0; i <= 14; i++) {
    const u = -width / 2 + 0.434 + ((width - 3.124) * i) / 14;
    part(u, mid + 0.986, 0.135, 1.41, 1.18, frame);
    if (!plan) part(u, mid + 0.986, 0.106, 1.32, 0.08, 0xb4ccd6, 1.18);
  }
  const door = joined.find((q) => q.id === fit.thresholds[1].id);
  if (!door) return null;
  const [mx, mz] = door.a.map((v, i) => (v + door.b[i]) / 2);
  // A closure symbol, never evidence for a new physical wall.
  kit.round(mx, 0.197, mz, 1.28, 0.064, 0xfafaf8);
  kit.round(mx, 0.236, mz, 1.14, 0.026, 0xb54138);
  kit.box(mx, 0.261, mz, 1.48, 0.038, 0.327, 0xfffcfa);
  return { group: kit.finish(), gate: [x, z], closed: [mx, mz] };
}
