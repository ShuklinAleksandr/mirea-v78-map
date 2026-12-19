import * as THREE from "three";

// A tile of wind-packed snow. All levels wrap, including the samples taken
// across the last texel. Generate it once, without network or canvas access.
const size = 256;
let pixels;
function random(i) {
  let n = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 16), 0xc2b2ae35);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

function field(x, y, nx, ny) {
  const u = Math.floor(x),
    v = Math.floor(y);
  const a = x - u,
    b = y - v;
  const blend = (p, q, t) => p + (q - p) * t * t * (3 - 2 * t);
  const sample = (i, j) => random((i % nx) + 323 * (j % ny) + 41 * nx);
  return blend(
    blend(sample(u, v), sample(u + 1, v), a),
    blend(sample(u, v + 1), sample(u + 1, v + 1), a),
    b,
  );
}

function snowTile() {
  if (pixels) return pixels;
  pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        z = j / size;
      const wind = field(x * 5, z * 5, 5, 5);
      const ripples = field(8 * x, 29 * z + wind * 3, 8, 29);
      const crystals = field(53 * x, 82 * z, 53, 82);
      const n = j * size + i;
      const dip =
        0.42 * wind + 0.28 * ripples + 0.16 * crystals + 0.14 * random(n);
      const shade = Math.max(0, dip - 0.18);
      // Warm peaks, cool blue shadow in the wind furrows.
      pixels[4 * n] = 255 - 90 * shade;
      pixels[4 * n + 1] = 255 - 63 * shade;
      pixels[4 * n + 2] = 255 - 25 * shade;
      pixels[4 * n + 3] = 255;
    }
  return pixels;
}

// A roof may already have its own membrane texture and UVs. Keep both
// until the thaw. Evicting a view in winter must release both maps.
const coveredSurfaces = new WeakMap();
export function setSnowCover(mesh, active) {
  const { material, geometry } = mesh;
  if (!material || !geometry || Array.isArray(material)) return;
  if (!active) {
    if (material.map?.userData.snowCover) {
      material.map.dispose();
      const original = coveredSurfaces.get(material);
      material.map = original?.map ?? null;
      if (original?.uv) geometry.setAttribute("uv", original.uv);
      if (original?.release)
        material.removeEventListener("dispose", original.release);
      coveredSurfaces.delete(material);
      material.needsUpdate = true;
    }
    return;
  }
  if (material.map?.userData.snowCover) return;
  if (material.map && mesh.userData.exteriorRole !== "roof") return;
  const original = { map: material.map, uv: geometry.getAttribute("uv") };
  if (original.map) {
    original.release = () => {
      original.map.dispose();
      material.removeEventListener("dispose", original.release);
      coveredSurfaces.delete(material);
    };
    material.addEventListener("dispose", original.release);
  }
  coveredSurfaces.set(material, original);
  const pos = geometry.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    uv[i * 2] = (x * 0.91 - z * 0.41) / 17;
    uv[i * 2 + 1] = (z * 0.91 + x * 0.41) / 17;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const map = new THREE.DataTexture(snowTile(), size, size);
  map.userData.snowCover = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  material.map = map;
  material.needsUpdate = true;
}

// The input ellipses are clearance envelopes along the *outside* of mapped
// paths. Taper both axes within them, keeping the pavement and doors clear.
export function createSnowbanks(sites, detail = true) {
  const positions = [],
    colors = [],
    indices = [];
  const rows = detail ? 9 : 5,
    columns = detail ? 7 : 4;
  for (const [
    index,
    [cx, cz, length, width, height, angle],
  ] of sites.entries()) {
    const start = positions.length / 3,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    const seed = 1 + index * 71;
    const lean = (random(seed) - 0.5) * 0.51;
    const phase = 2 * Math.PI * random(seed + 1);
    for (let i = 0; i < rows; i++) {
      const u = (i / (rows - 1)) * 1.98 - 0.99;
      const taper = Math.sqrt(1 - u * u);
      const ridge = lean + 0.09 * Math.sin(5 * u + phase);
      const lumps =
        0.86 +
        0.11 * Math.sin(7 * u + phase) +
        0.085 * Math.sin(13 * u + 2 * phase);
      for (let j = 0; j < columns; j++) {
        const v = (2 * j) / (columns - 1) - 1;
        const t = v + ridge * (1 - v * v);
        const along = length * u;
        const across =
          t * width * taper * (0.88 + 0.09 * Math.sin(6 * u + phase + v));
        const grit = random(seed + 2 + i * columns + j);
        const hump = taper ** 1.25 * (1 - v * v);
        const y =
          -0.255 + hump * (0.066 + height * lumps * (0.89 + 0.21 * grit));
        positions.push(
          cx + cos * along + sin * across,
          y,
          cz - sin * along + cos * across,
        );
        const shadow = 0.23 * (1 - hump) + 0.07 * (1 - grit) + 0.055 * t;
        colors.push(1 - shadow, 1 - shadow * 0.68, 1 - shadow * 0.34);
        if (i && j) {
          const k = start + i * columns + j;
          indices.push(
            k - columns - 1,
            k - columns,
            k,
            k - columns - 1,
            k,
            k - 1,
          );
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xf7fbff,
    roughness: 0.98,
  });
  material.userData.darkColor = 0x9fbad6;
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "Снег вдоль расчищенных дорожек";
  mesh.userData.groundsSeason = "winter";
  mesh.userData.snowSurface = true;
  mesh.visible = false;
  mesh.receiveShadow = true;
  return mesh;
}
