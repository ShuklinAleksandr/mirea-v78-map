import * as THREE from "three";
import { field, random } from "./surface-noise.js";

// Keep the CPU pixels, not a live material from an evicted campus view.
// Mipmaps blend individual seams and blades away at the overview scale.
const tiles = new Map();
function tile(kind) {
  const size = kind === "lawn" ? 256 : 128;
  if (!tiles.has(kind)) {
    const data = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const n = x + y * size,
          u = x / size,
          v = y / size;
        const grain = random(n);
        const patches = field(u * 7, v * 7, 7, 7);
        let r, g, b;
        if (kind === "lawn") {
          const leaves = field(u * 48, v * 67, 48, 67);
          const dip = 0.54 * patches + 0.2 * leaves + 0.26 * grain;
          r = 255 - 59 * dip;
          g = 255 - 45 * dip;
          b = 255 - 79 * dip;
        } else if (kind === "membrane") {
          const fold = x % 16;
          const join = (y + 37 * (x >> 4)) % 128;
          const edge = fold === 0 || join === 0 ? -25 : fold === 1 ? 14 : 0;
          r =
            g =
            b =
              224 + 15 * patches + 8 * grain + edge + 7 * random(x >> 4);
        } else if (kind === "zinc") {
          // Paired dark fold and reflection at each standing seam.
          const band = x % 32;
          const seam = band === 0 ? 62 : band === 1 ? -20 : band === 2 ? 14 : 0;
          r = g = b = 237 + 8 * grain + 7 * patches - seam;
        } else {
          r = g = b = 251 - 10 * patches - 26 * grain;
        }
        data[4 * n] = r;
        data[4 * n + 1] = g;
        data[4 * n + 2] = b;
        data[4 * n + 3] = 255;
      }
    tiles.set(kind, new Uint8Array(data.buffer));
  }
  const map = new THREE.DataTexture(tiles.get(kind), size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function finishGround(mesh, grass) {
  const { geometry, material } = mesh;
  const p = geometry.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  const period = grass ? 19 : 3.5;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    uv[2 * i] = (x * 0.8 + z * 0.6) / period;
    uv[2 * i + 1] = (z * 0.8 - x * 0.6) / period;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  material.map = tile(grass ? "lawn" : "grit");
  material.map.userData.groundFinish = true;
}

export function finishRoof({ geometry, material }) {
  const p = geometry.getAttribute("position"),
    n = geometry.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  // All pitched roofs here follow the two principal axes of the SVG.
  // Align standing seams with the fall of the roof, not triangulation edges.
  for (let i = 0; i < p.count; i += 3) {
    const fallsAlongZ = Math.abs(n.getZ(i)) >= Math.abs(n.getX(i));
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j),
        z = p.getZ(j);
      uv[2 * j] = (fallsAlongZ ? x : z) / 2.6;
      uv[2 * j + 1] = (fallsAlongZ ? z : x) / 2.6;
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  material.map = tile("zinc");
  material.roughness = 0.68;
}

// Align the rolled membrane across coplanar roof polygons. World coordinates
// keep the seams continuous even when a plan floor splits into several wings.
export function finishMembrane({ geometry, material }) {
  const p = geometry.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[2 * i] = p.getX(i) / 9.6;
    uv[2 * i + 1] = p.getZ(i) / 12;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  material.map = tile("membrane");
}
