import * as THREE from "three";

export const iron = 0x465564,
  maple = 0xc99768,
  walnut = 0x895439,
  porcelain = 0xf5f2e8,
  ink = 0x213143,
  cornflower = 0x3e72a6;

// Work in a room's own coordinates even when the wing is rotated on the plan.
export function localFrame(kit, x, z, angle = 0, base = 0) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const local = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  return {
    shade(u, v, w, d, turn = 0) {
      const [a, b] = local(u, v);
      kit.shade(a, b, w, d, angle + turn);
    },
    box(u, y, v, w, h, d, color, turn = 0, style = "stone", roll = 0) {
      const [a, b] = local(u, v);
      kit.box(a, y + base, b, w, h, d, color, angle + turn, style, roll);
    },
    round(u, y, v, r, h, color, style = "stone") {
      const [a, b] = local(u, v);
      kit.round(a, y + base, b, r, h, color, style);
    },
    taper(u, y, v, w, h, d, color, turn = 0) {
      const [a, b] = local(u, v);
      kit.taper(a, y + base, b, w, h, d, color, angle + turn);
    },
    roller(u, y, v, r, length, color, turn = 0) {
      const [a, b] = local(u, v);
      kit.roller(a, y + base, b, r, length, color, angle + turn);
    },
    dot(u, y, v, r, color, turn = 0, depth = 0.022) {
      const [a, b] = local(u, v);
      kit.dot(a, y + base, b, r, color, angle + turn, depth);
    },
    dome(u, y, v, r, color, style = "glass") {
      const [a, b] = local(u, v);
      kit.dome(a, y + base, b, r, color, style);
    },
    sphere(u, y, v, r, color, style = "stone") {
      const [a, b] = local(u, v);
      kit.sphere(a, y + base, b, r, color, style);
    },
    blossom(u, y, v, r, color, turn, roll) {
      const [a, b] = local(u, v);
      kit.blossom(a, y + base, b, r, color, angle + turn, roll);
    },
    beam([u, y, v], [endU, endY, endV], size, color) {
      const [a, b] = local(u, v);
      const [endA, endB] = local(endU, endV);
      kit.beam([a, y + base, b], [endA, endY + base, endB], size, color);
    },
  };
}

export function chair(kit, x, z, angle = 0, color = cornflower, base = 0) {
  if (!base) kit.shade(x, z, 0.5, 0.5, angle);
  const { box } = localFrame(kit, x, z, angle, base);
  box(0, 0.438, 0, 0.445, 0.07, 0.45, color);
  box(0, 0.67, 0.193, 0.44, 0.406, 0.054, color);
  for (const u of [-0.172, 0.172]) box(u, 0.22, 0, 0.041, 0.421, 0.34, iron);
}

export function table(
  { box, shade },
  x,
  z,
  w = 1.44,
  d = 0.72,
  color = maple,
  base = 0,
  support = box,
) {
  if (!base) shade(x, z, w, d);
  box(x, base + 0.732, z, w, 0.071, d, color);
  for (const side of [-1, 1]) {
    const u = x + side * (w / 2 - 0.117);
    support(u, base + 0.365, z, 0.062, 0.71, 0.084, iron);
    support(u, base + 0.043, z, 0.078, 0.069, d - 0.1, iron);
  }
}

export function workstation(kit, x, z, accent = cornflower, direction = 0) {
  const station = localFrame(kit, x, z, direction);
  const { box } = station;
  table(station, 0, 0, 1.19, 0.695, porcelain);
  chair(station, 0, 0.486, 0, accent);
  box(0, 0.856, -0.112, 0.076, 0.23, 0.076, iron);
  box(0, 1.08, -0.13, 0.554, 0.332, 0.05, ink);
  box(0, 1.08, -0.096, 0.515, 0.29, 0.012, 0x598cca);
  box(-0.04, 0.788, 0.155, 0.396, 0.036, 0.153, ink);
  box(0.263, 0.797, 0.158, 0.065, 0.044, 0.091, iron);
}

// Map the finish to the actual polygon, with the original holes and cutouts.
// A small deterministic tile is shared by the floor's rooms. It uses no images.
// Seamless 4:1 parquet. A pair of perpendicular boards repeats every
// eight widths. The fine grain follows the longer edge on each board.
function parquetValue(x, z) {
  const i = x >> 4,
    j = z >> 4;
  const horizontal = ((i - j) & 7) < 4;
  const u = horizontal ? x : z,
    v = horizontal ? z : x;
  const end = horizontal ? i === j : j === (i + 1) % 8;
  if (v % 16 === 0 || (end && u % 16 === 0)) return 191;
  const board = ((v >> 4) * 7 + (horizontal ? 9 : 0)) % 19;
  return (
    226 +
    board +
    Math.round(
      3 * Math.sin(v * 1.95 + 0.5 * Math.sin(u * 0.17)) +
        2 * Math.sin(u * 1.2 + v * 1.7),
    )
  );
}

// Narrow straight boards in the administrative gallery. Offsetting the
// joins avoids a square grid across the long walk. No image assets.
function plankValue(x, z) {
  const row = z >> 3;
  const u = (x + 17 * row) % 64;
  if (u === 0 || !(z % 8)) return 193;
  return (
    226 +
    ((row * 7 + (u < x ? 3 : 0)) % 14) +
    Math.round(4 * Math.sin(z * 1.94 + Math.sin(x * 0.248) * 0.4))
  );
}

export function tileFinish(
  shapes,
  flatGeometry,
  {
    tint = 0xf4eee1,
    dark = 0x8996a9,
    repeat = 2.4,
    parquet = false,
    planks = false,
    rotation = 0,
    terrazzo = false,
  } = {},
) {
  if (!shapes.length || !flatGeometry) return null;
  const group = new THREE.Group();
  group.name = parquet ? "Паркет" : planks ? "Ламинат" : "Напольная плитка";
  const n = 128;
  const texels = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      z = Math.floor(i / n);
    const grout = x % 32 === 0 || z % 32 === 0;
    const fleck = ((x * 39 + z * 79 + x * z * 37) % 29) - 14;
    const sample = planks
      ? plankValue(x, z)
      : terrazzo
        ? 230 + Math.floor(fleck * 1.6)
        : parquet
          ? parquetValue(x, z)
          : grout
            ? 195
            : 237 +
              Math.floor(fleck * 0.58) +
              ((Math.floor(z / 32) * 7 + Math.floor(x / 32) * 3) % 9);
    texels.set([sample, sample, sample, 255], i * 4);
  }
  const map = new THREE.DataTexture(texels, n, n, THREE.RGBAFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / repeat, 1 / repeat);
  map.rotation = parquet ? Math.PI / 4 + 0.303 : rotation;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    map,
    color: tint,
    roughness: 0.83,
  });
  material.userData.darkColor = dark;
  for (const p of shapes) {
    const g = flatGeometry(p, 0.136);
    if (g) group.add(new THREE.Mesh(g, material));
  }
  if (!group.children.length) {
    map.dispose();
    material.dispose();
    return null;
  }
  return group;
}

// A soft footprint grounds the small models in the cutaway without enabling
// a costly shadow map or rendering the floor twice. One draw call per floor.
export function withContactShadows(kit) {
  const footprints = [];
  return {
    ...kit,
    shade(x, z, w, d, angle = 0, y = 0) {
      footprints.push({ x, z, w, d, angle, y });
    },
    finish() {
      const group = kit.finish();
      if (!footprints.length) return group;
      const size = 32,
        data = new Uint8Array(size * size * 4);
      for (let i = 0; i < size * size; i++) {
        const x = Math.abs((((i % size) + 0.5) * 2) / size - 1);
        const z = Math.abs(((Math.floor(i / size) + 0.5) * 2) / size - 1);
        const radius = Math.pow(x ** 4 + z ** 4, 0.25);
        const alpha = 1 - THREE.MathUtils.smoothstep(radius, 0.33, 1);
        data.set([255, 255, 255, Math.round(255 * alpha)], i * 4);
      }
      const map = new THREE.DataTexture(data, size, size);
      map.magFilter = map.minFilter = THREE.LinearFilter;
      map.needsUpdate = true;
      const material = new THREE.MeshBasicMaterial({
        map,
        color: 0x212b39,
        opacity: 0.168,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      });
      material.userData.darkColor = 0x060916;
      const instanced = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        material,
        footprints.length,
      );
      instanced.name = "Тени у пола";
      const pose = new THREE.Object3D();
      footprints.forEach(({ x, z, w, d, angle, y }, index) => {
        pose.position.set(x + 0.047, 0.004 + y, z + 0.041);
        pose.scale.set(w + 0.64, 1, d + 0.64);
        pose.rotation.y = angle;
        pose.updateMatrix();
        instanced.setMatrixAt(index, pose.matrix);
      });
      instanced.computeBoundingSphere();
      group.add(instanced);
      return group;
    },
  };
}

export function assemblyHall(kit, x, z, rows, columns, aisle = 0) {
  const { box } = kit;
  box(x, 0.155, z, 10.714, 0.31, 2.52, walnut);
  box(x, 0.322, z, 10.8, 0.046, 2.54, maple);
  box(x, 1.183, z + 1.08, 6.85, 1.673, 0.129, porcelain);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      box(
        x + side * (3.52 + i * 0.218),
        1.134,
        z + 0.95 + (i % 2) * 0.076,
        0.23,
        1.76,
        0.141,
        i % 2 ? 0xa63744 : 0x852136,
      );
    for (let row = 0; row < rows; row++) {
      for (let j = 0; j < columns; j++)
        chair(
          kit,
          x + side * (1.027 + j * 0.62),
          z - 2.75 - row * 1.04 - (aisle && row >= aisle ? 1.69 : 0),
          Math.PI,
          0x943748,
        );
    }
  }
}
