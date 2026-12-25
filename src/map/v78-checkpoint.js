import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";

const black = 0x172535,
  steel = 0x9caab5,
  pale = 0xe5e8e4;

export function clearGateGlass(group) {
  for (const item of group.children) {
    if (item.name !== "box-glazing" && item.name !== "box-reflection") continue;
    const m = item.material;
    m.transparent = true;
    m.opacity = item.name === "box-glazing" ? 0.22 : 0.29;
    m.depthWrite = false;
    m.userData.darkColor = 0xffe6bc;
  }
}

// Enter from local +Z, then walk towards the main building. The pass
// office occupies the right end of the pavilion, not a second building.
export function gateInterior({ cx, cz, yaw, depth, width }) {
  const kit = landmarkKit("Проходная · зал и бюро пропусков");
  const { box, beam, dot } = kit;
  const wall = width / 2,
    edge = wall - 2.46,
    center = wall - 1.23;
  const z = -depth / 2;
  const n = 14,
    start = -wall + 0.434,
    span = (edge - start - 0.23) / n;
  // Dark grates just inside both door banks, over the continuous slab.
  for (const v of [-1.03, -depth + 1.052])
    box(0, 0.15, v, width - 0.17, 0.028, 1.235, 0x59636a);
  for (const v of [-1.873, z, -depth + 1.919])
    for (let i = 0; i < 9; i++)
      box(
        width * ((i + 0.5) / 9 - 0.5),
        3.215,
        v,
        0.634,
        0.065,
        0.663,
        0xfffcf4,
        0,
        "light",
      );

  // Stainless rails and grey inspection arches form two separate rows.
  for (let i = 0; i <= n; i++) {
    const u = start + span * i;
    const v = z + 0.986;
    for (const dir of [-1, 1]) {
      box(u, 0.659, v + dir * 0.603, 0.09, 1.043, 0.116, steel);
      box(
        u,
        1.156,
        v + dir * 0.603,
        0.1,
        0.041,
        0.135,
        i % 4 === 0 ? 0xfc5557 : 0x50eac1,
        0,
        "light",
      );
    }
    box(u, 0.72, v, 0.033, 0.814, 1.161, 0xb7d6df, 0, "glazing");
    box(u, 1.193, v, 0.134, 0.061, 1.414, black);
    box(u, 0.232, v, 0.073, 0.065, 1.226, steel);
    box(u, 1.259, z - 1.027, 0.084, 2.25, 0.567, 0x97a4ad);
    box(u, 1.341, z - 0.727, 0.054, 0.107, 0.041, 0x16e9ad, 0, "light");
    if (i < n)
      box(u + span / 2, 2.282, z - 1.027, span - 0.071, 0.202, 0.568, 0xc0c9d2);
    if (i === 2 || i === 7 || i === 12)
      box(u, 1.696, z, 0.108, 3.126, 0.108, 0xe0ded8);
  }

  // The bureau has its own glazed door and a waiting bench along the wall.
  const v = -1.948;
  box(
    edge,
    1.66,
    z - 0.427,
    0.058,
    3.111,
    depth - 2.99,
    0xcfdee2,
    0,
    "glazing",
  );
  for (const u of [edge, center - 0.43, center + 0.49, wall])
    box(u, 1.655, v, 0.066, 3.125, 0.074, black);
  box(center, 2.233, v, 2.461, 0.079, 0.081, black);
  box(center, 1.191, v, 2.445, 2.079, 0.054, 0xf6ffff, 0, "glazing");
  box(center + 0.31, 1.191, v + 0.073, 0.042, 0.417, 0.044, steel);
  box(center, 2.544, v, 2.455, 0.618, 0.13, 0x2d3e51);

  box(center, 1.664, z - 1.545, 2.487, 3.104, 0.106, pale);
  box(center, 1.588, z - 1.457, 1.775, 0.927, 0.106, black);
  for (const dir of [-1, 1])
    box(center + dir * 0.43, 1.58, z - 1.399, 0.781, 0.819, 0.029, 0x6a8294);
  box(center, 1.11, z - 1.322, 1.891, 0.068, 0.36, steel);
  box(wall - 0.31, 0.504, z + 0.049, 0.514, 0.328, 2.077, 0x384554);
  box(wall - 0.105, 0.895, z + 0.049, 0.141, 0.472, 2.078, black);

  // The circuit lines refer to the white bands on the glass in the photos.
  for (const [v, side] of [
    [0.06, 1],
    [-depth - 0.06, -1],
  ]) {
    for (let j = 0; j < 8; j++) {
      const left = -wall + ((j + 0.076) * width) / 8;
      const d = j % 2 ? -0.22 : 0.22;
      const y = 1.27 - d * 0.5;
      for (const delta of [0, 0.284]) {
        const mid = left + 0.494 + (delta ? 0 : 0.248);
        beam([left, y + delta, v], [mid, y + delta, v], 0.025, 0xeaf0f0);
        beam(
          [mid, y + delta, v],
          [mid + 0.294, y + d + delta, v],
          0.027,
          0xeaf0f0,
        );
        const end = left + width / 8 - 0.309;
        beam(
          [mid + 0.294, y + d + delta, v],
          [end, y + d + delta, v],
          0.025,
          0xeaf0f0,
        );
        dot(end, y + d + delta, v + side * 0.017, 0.052, 0xeaf0f0);
      }
    }
  }
  const group = kit.finish();
  clearGateGlass(group);
  const close = new THREE.LOD();
  close.name = "В-78 · вход со стороны улицы Коштоянца";
  close.position.set(cx, 0, cz);
  close.rotation.y = yaw;
  close.addLevel(group, 0);
  close.addLevel(new THREE.Group(), 78, 0.13);
  close.userData.approximate = true;
  return close;
}
