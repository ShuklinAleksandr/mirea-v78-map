import * as THREE from "three";

// All the coloured metalwork and the glazing in the reveals share one batch.
// Smooth gradients on the glass hint at the reflected pavement and trees
// without including a second copy of the scene or baking a photo into the map.
export function panels(point) {
  const positions = [],
    colors = [];
  const tint = new THREE.Color();
  function worldFace(a, b, c, d, lower, upper = lower) {
    for (const v of [a, b, c, a, c, d]) {
      positions.push(...v);
      tint.setHex(v === c || v === d ? upper : lower);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  function face(a, b, c, d, lower, upper) {
    worldFace(point(...a), point(...b), point(...c), point(...d), lower, upper);
  }
  function panel(x, y, z, w, h, color, top = color) {
    const l = x - w / 2,
      r = x + w / 2;
    face([l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z], color, top);
  }
  function disc(x, y, z, r, color, count = 12) {
    const edge = (i) => [
      x + r * Math.cos((i * 2 * Math.PI) / count),
      y + r * Math.sin((i * 2 * Math.PI) / count),
      z,
    ];
    for (let i = 1; i <= count - 2; i += 2)
      face(edge(0), edge(i), edge(i + 1), edge(i + 2), color);
  }
  function mesh(hall, name, exteriorRole, lit = true) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const common = { vertexColors: true, side: THREE.DoubleSide };
    if (lit) geom.computeVertexNormals();
    const mat = lit
      ? new THREE.MeshStandardMaterial({
          ...common,
          metalness: 0.11,
          roughness: 0.57,
        })
      : new THREE.MeshBasicMaterial(common);
    mat.userData.darkColor = lit ? 0xc1cfdf : 0xe9efff;
    const result = new THREE.Mesh(geom, mat);
    result.name = name;
    result.userData = {
      exteriorFeature: hall.id,
      exteriorRole,
      approximate: true,
    };
    return result;
  }
  return {
    face,
    worldFace,
    panel,
    disc,
    mesh,
    get vertexCount() {
      return positions.length / 3;
    },
  };
}

export function seal({ face, disc }, z, y) {
  // Stylised openwork crest, shared by the entrance and the teaching wing.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const v = y + 0.04 * j - 0.17;
      const x = 0.565 + Math.sin(j * 0.39) * 0.292,
        h = 0.155 * j - 0.297;
      face(
        [s * 0.21, v, z],
        [s * x, y + h, z],
        [s * (x - 0.035), y + h + 0.18, z],
        [s * 0.21, v + 0.08, z],
        0x996c22,
        0xffdf83,
      );
    }
    for (let i = 0; i < 4; i++)
      disc(
        s * (0.15 + i * 0.104),
        y - 0.44 + i * 0.045,
        z + 0.025,
        0.079,
        0xcfac5e,
        8,
      );
    disc(s * 0.23, y + 0.5, z + 0.02, 0.117, 0xe6ca8d);
  }
  disc(0, y, z + 0.03, 0.42, 0x886532, 20);
  disc(0, y, z + 0.039, 0.36, 0xe9bf60, 20);
  disc(0, y, z + 0.052, 0.29, 0x1a3e6b, 20);
  disc(0, y, z + 0.061, 0.124, 0xd3c087);
  disc(0, y + 0.71, z, 0.117, 0xf3da8b);
}
