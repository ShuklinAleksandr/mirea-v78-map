import { finishEntryGlass } from "./facade-finishes.js";
import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";

// The registered outline includes vertices at the door bays. Use the actual
// street-facing span and local coordinates so the pavilion follows the path.
function pavilion(kit, gate, detail) {
  const ring = gate.points;
  const half =
    (Math.min(...ring.map((p) => p[1])) + Math.max(...ring.map((p) => p[1]))) /
    2;
  const front = ring.filter((p) => p[1] > half).sort((a, b) => a[0] - b[0]);
  if (front.length < 2) return;
  const [x, z] = front[0],
    [X, Z] = front.at(-1);
  const length = Math.hypot(X - x, Z - z);
  const yaw = Math.atan2(z - Z, X - x),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const cx = (x + X) / 2,
    cz = (z + Z) / 2;
  const depth = Math.max(...ring.map((p) => (cx - p[0]) * s + (cz - p[1]) * c));
  if (length < 3 || depth < 1) return;
  const at = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
  const part = (u, y, v, w, h, d, color, style = "stone") => {
    const [x, z] = at(u, v);
    kit.box(x, y, z, w, h, d, color, yaw, style);
  };
  const steel = 0x253345,
    white = 0xf5f2e8;
  part(0, 0.01, -depth / 2, length + 0.4, 0.25, depth + 0.42, 0xa9b4bd);
  part(0, 3.98, -depth / 2, length + 0.14, 1.46, depth + 0.14, white);
  for (const side of [-1, 1]) {
    part(
      side * (length / 2 - 0.65),
      1.67,
      -depth / 2,
      1.3,
      3.18,
      depth + 0.04,
      0xedede8,
    );
    part(
      side * (length / 2 - 1.11),
      3.24,
      -depth / 2,
      0.12,
      0.19,
      depth + 0.14,
      0x8999a5,
    );
  }
  const w = length - 2.6;
  const cols = detail ? 16 : 8;
  for (const [v, side] of [
    [0, 1],
    [-depth, -1],
  ]) {
    // Deep dark mullions, paired leaves, handles and bright overhead transoms.
    for (let i = 0; i < cols; i++) {
      const u = w * ((i + 0.5) / cols - 0.5),
        span = w / cols;
      const door = detail ? i % 4 === 1 || i % 4 === 2 : true;
      part(
        u,
        1.23,
        v - side * 0.12,
        span - 0.04,
        2.2,
        0.11,
        door ? 0xafc5d2 : 0xcad4d7,
        i % 3 ? "glazing" : "reflection",
      );
      part(
        u,
        2.8,
        v - side * 0.115,
        span - 0.035,
        0.86,
        0.1,
        0xf5fafa,
        (i >> 1) % 2 ? "glazing" : "reflection",
      );
      part(
        u - span / 2,
        1.68,
        v,
        i % 4 === 0 ? 0.105 : 0.055,
        3.14,
        0.11,
        steel,
      );
      if (detail) {
        part(u, 0.9, v, 0.98 * span, 0.042, 0.08, steel);
        if (door) {
          const dir = i % 4 === 1 ? 1 : -1;
          part(
            u + dir * (span / 2 - 0.12),
            1.07,
            v + 0.088 * side,
            0.027,
            0.41,
            0.035,
            0xf3dbb7,
          );
          part(u, 0.18, v, span, 0.13, 0.08, steel);
          const [a, b] = at(u, v + 0.012 * side);
          kit.dot(a, 1.57, b, 0.085, 0xffd938, yaw);
        }
      }
    }
    part(w / 2, 1.68, v, 0.1, 3.14, 0.11, steel);
    part(0, 2.33, v, w, 0.095, 0.15, steel);
    part(0, 3.22, v, w, 0.09, 0.16, steel);
    const [a, b] = at(0, v + side * 0.123);
    kit.sign(
      a,
      4.01,
      b,
      length * 0.83,
      0.61,
      ["МИРЭА — РОССИЙСКИЙ ТЕХНОЛОГИЧЕСКИЙ УНИВЕРСИТЕТ"],
      { angle: yaw + (side === 1 ? 0 : Math.PI), color: "#a37623" },
    );
    if (detail) {
      for (let j = 1; j < 18; j++)
        part(
          length * (j / 18 - 0.5),
          3.975,
          v + side * 0.071,
          0.018,
          1.44,
          0.012,
          0xc0c6c7,
        );
      for (const y of [3.58, 4.42])
        part(0, y, v + side * 0.074, length, 0.017, 0.012, 0xc7c8c0);
      for (let i = 0; i < 7; i++)
        part(
          w * ((i + 0.5) / 7 - 0.5),
          3.07,
          v - side * 0.046,
          0.55,
          0.047,
          0.018,
          0xffffff,
          "light",
        );
    }
  }
  const [a, b] = at(0, -depth / 2);
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.36, 0.15, depth + 0.39),
    new THREE.MeshStandardMaterial({ color: 0xafbdca, roughness: 0.8 }),
  );
  cap.position.set(a, 4.77, b);
  cap.rotation.y = yaw;
  cap.name = "В-78 · кровля проходной";
  cap.userData.exteriorRole = "roof";
  return cap;
}

// Keep the sign on the recessed top storey. Its location is inferred from
// the round hall, the four-storey courtyard wing and the connecting bridge.
export function createV78Landmarks(gate, { detail = true } = {}) {
  const kit = landmarkKit("В-78 · проходная и торец учебного корпуса");
  const cap = pavilion(kit, gate, detail);
  const angle = Math.atan2(0.948, 0.319);
  kit.sign(239.26, 16.05, 50.5, 10.95, 2.18, ["РТУ МИРЭА"], {
    angle,
    color: "#153790",
  });
  const group = kit.finish();
  if (detail) finishEntryGlass(group);
  if (cap) group.add(cap);
  return group;
}
