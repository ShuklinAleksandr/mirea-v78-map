import * as THREE from "three";

const TAU = Math.PI * 2;
const height = 7.2;
const skirt = 2.65;
const firstBough = 0.76;
const crownRadius = (y) => (skirt * (height - y)) / (height - firstBough);
const polar = (angle, radius, y) =>
  new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

export function firGeometry(detail, snowCaps = true, capsOnly = false) {
  const positions = [];
  const colors = [];
  const tint = new THREE.Color();
  function face(a, b, c, color, isSnow = false) {
    if (capsOnly && !isSnow) return;
    tint.setHex(color);
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const rings = detail ? 9 : 6;
  const branches = detail ? 14 : 10;
  const rise = (height - firstBough) / rings;
  // Each bough has a ridge, two drooping tips and a shaded underside.
  // Offset consecutive whorls so that their tips never line up vertically.
  for (let k = 0; k < rings; k++) {
    const y = firstBough + k * rise;
    const radius = crownRadius(y);
    const apex = new THREE.Vector3(0, Math.min(height, y + 2 * rise), 0);
    const underside = new THREE.Vector3(0, y + 0.2, 0);
    for (let i = 0; i < branches; i++) {
      const step = TAU / branches;
      const angle = i * step + k * 0.41;
      const left = polar(angle - step / 2, radius * 0.85, y + 0.21);
      const right = polar(angle + step / 2, radius * 0.85, y + 0.21);
      const tip = polar(angle, radius, y);
      const ridge = tip.clone().lerp(apex, 0.43);
      ridge.y += 0.09;
      const shades = [0x175648, 0x216958, 0x29725b, 0x1f604a];
      const green = shades[(i + k * 2) % shades.length];
      face(apex, right, ridge, green);
      face(apex, ridge, left, green);
      face(ridge, right, tip, green);
      face(ridge, tip, left, 0x28624d);
      face(tip, right, underside, 0x164438);
      face(left, tip, underside, 0x164438);
      if (snowCaps && (k + i) % 3 !== 0) {
        const snow = ridge.clone().lerp(tip, 0.65);
        snow.y += 0.05;
        const cap = ridge.clone();
        cap.y += 0.05;
        const edge = ridge.clone().lerp(right, 0.65);
        edge.y += 0.06;
        face(cap, edge, snow, 0xe0f0f3, true);
        if (capsOnly && (i + k) % 2 === 0) {
          const leftEdge = ridge.clone().lerp(left, 0.52);
          leftEdge.y += 0.04;
          face(cap, snow, leftEdge, 0xc0d5e7, true);
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const b = ((i + 1) * TAU) / 8;
    const low = polar(a, 0.25, 0);
    const high = polar(a, 0.21, 1.42);
    const next = polar(b, 0.25, 0);
    face(low, high, next, 0x655046);
    face(high, polar(b, 0.21, 1.42), next, 0x685347);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function starGeometry() {
  const points = [];
  const ring = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * TAU) / 10 + Math.PI / 2;
    const radius = i % 2 ? 0.21 : 0.49;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  });
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length];
    points.push(0, 0, 0.2, ...a, ...b, 0, 0, -0.2, ...b, ...a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

class LightStrand extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    const angle = t * TAU * 4.5;
    const y = firstBough + 0.16 + t * (height - firstBough - 0.61);
    const radius = crownRadius(y) + 0.035;
    return target.set(
      radius * Math.cos(angle),
      y - 0.18 * Math.sin(angle * 2) ** 2,
      radius * Math.sin(angle),
    );
  }
}

export function createCourtyardFir(detail) {
  const tree = new THREE.Group();
  tree.name = "Новогодняя ёлка";
  // Open lawn beside the main entrance alley in exterior-context.grounds.
  // The seasonal prop stands on the lawn surface (0.15 m below the walk).
  tree.position.set(65, -0.15, 52);
  const needles = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
  });
  needles.userData.darkColor = 0xc2d7d1;
  tree.add(new THREE.Mesh(firGeometry(detail), needles));

  const strand = new LightStrand();
  const wireMaterial = new THREE.MeshBasicMaterial({ color: 0x395748 });
  wireMaterial.userData.darkColor = 0x486052;
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(strand, detail ? 180 : 90, 0.025, 3, false),
    wireMaterial,
  );
  tree.add(wire);

  // Self-lit bulbs share a draw call. The strand stays lit even with motion off.
  const count = detail ? 88 : 48;
  const lamp = new THREE.MeshBasicMaterial({ toneMapped: false });
  lamp.userData.darkColor = 0xffffff;
  const bulbs = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, detail ? 1 : 0),
    lamp,
    count,
  );
  const pose = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0xffdd9a, 0xffa74d, 0xfff2bc, 0xff9069, 0xa3ebe5];
  for (let i = 0; i < count; i++) {
    strand.getPointAt(i / (count - 1), pose.position);
    pose.position.y -= 0.08;
    pose.scale.set(0.104, 0.145, 0.104);
    pose.updateMatrix();
    bulbs.setMatrixAt(i, pose.matrix);
    bulbs.setColorAt(i, color.setHex(palette[i % palette.length]));
  }
  bulbs.name = "Гирлянда на ёлке";
  tree.add(bulbs);
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffdb7d,
    emissive: 0xffb33e,
    emissiveIntensity: 0.8,
    roughness: 0.4,
  });
  gold.userData.darkColor = 0xffdc81;
  const star = new THREE.Mesh(starGeometry(), gold);
  star.position.y = height + 0.27;
  star.rotation.y = 0.31;
  tree.add(star);
  return tree;
}
