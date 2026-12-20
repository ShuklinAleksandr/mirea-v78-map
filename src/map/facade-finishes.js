import * as THREE from "three";

// Small, neutral albedo tiles. Keep the CPU pixels shared, the GPU resource
// local to a mesh. That lets the map evict each campus independently.
const size = 128;
const pixels = new Map();
function tile(key, paint) {
  if (!pixels.has(key)) {
    const data = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const v = paint(x, y);
        data.set([v, v, v, 255], 4 * (x + y * size));
      }
    pixels.set(key, new Uint8Array(data.buffer));
  }
  const map = new THREE.DataTexture(pixels.get(key), size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 2;
  map.needsUpdate = true;
  return map;
}

export function cladStone(mesh) {
  const { position, normal } = mesh.geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  const tint = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i);
    // Project along the tangent of each wall to keep panel spacing constant
    // along diagonal wings. Darken the contact with the grass and pavement.
    uv[2 * i] =
      (position.getX(i) * normal.getZ(i) - position.getZ(i) * normal.getX(i)) /
      4.8;
    uv[2 * i + 1] = h / 3.6;
    const shade = 0.78 + 0.22 * Math.min(1, Math.max(0, h / 3.6));
    tint.set([shade, shade, 0.035 + 0.965 * shade], i * 3);
  }
  mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  mesh.geometry.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  mesh.material.vertexColors = true;
  mesh.material.map = tile("stone", (x, y) => {
    const col = x >> 5,
      row = y >> 5;
    const vein =
      (Math.sin(0.36 * x + 0.09 * y) + Math.sin(0.54 * y + 0.19 * x)) * 1.6;
    if (x % 32 === 0 || y % 32 === 0) return 199;
    if (x % 32 === 1 || y % 32 === 1) return 255;
    return (
      243 + ((row * 7 + col * 13) % 11) + vein + ((x * 43 + y * 17) % 7) - 3
    );
  });
}

// Give the glass a bright sky at the top, shadow at the foot and faint
// reflections. Use the same values in night mode under warm interior lights.
export function finishGlass(mesh, span = 1) {
  const geo = mesh.geometry;
  if (!geo.attributes.uv) {
    const pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    // Hall panes consist of two non-indexed triangles per segment.
    for (let i = 0; i < pos.count; i += 6) {
      const w =
        Math.hypot(
          pos.getX(i + 1) - pos.getX(i),
          pos.getZ(i + 1) - pos.getZ(i),
        ) / span;
      uv.set([0, 0, w, 0, w, 1, 0, 0, w, 1, 0, 1], 2 * i);
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  mesh.material.map = tile("glass", (x, y) => {
    const u = x / size,
      v = y / size;
    const streak = Math.max(0, 1 - Math.abs(((u + 0.42 * v) % 1) - 0.53) * 6);
    const ceiling = y >= 110 && y <= 112 && x >= 22 && x <= 106;
    if (ceiling) return 255;
    return (
      134 +
      84 * v +
      24 * streak +
      (v > 0.64 ? 12 : 0) -
      (v < 0.14 ? 25 : 0) +
      10 * Math.cos(8 * Math.PI * u)
    );
  });
  mesh.material.roughness = 0.29;
}

export function finishEntryGlass(group) {
  for (const child of group.children)
    if (["box-glazing", "box-reflection"].includes(child.name))
      finishGlass(child);
}
