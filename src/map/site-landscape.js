import * as THREE from "three";
import massing from "../data/campus-massing.json" with { type: "json" };
import { firGeometry } from "./winter-fir.js";

export function addTrees(group, trees) {
  if (!trees.length) return;
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = 0xb3d2e0;
  const firs = new THREE.InstancedMesh(
    firGeometry(false, false),
    material,
    trees.length,
  );
  const pose = new THREE.Object3D();
  trees.forEach(([x, z, h], i) => {
    pose.position.set(x, -0.1, z);
    pose.scale.set(h / 9, h / 7.2, h / 9);
    pose.rotation.y = i * 1.41;
    pose.updateMatrix();
    firs.setMatrixAt(i, pose.matrix);
  });
  firs.computeBoundingSphere();
  firs.name = "Ели у входа и в сквере";
  group.add(firs);
  // One extra draw for the whole grove in winter. Reuse the same whorls
  // and transforms so deposits follow the slope of individual branches.
  const caps = new THREE.InstancedMesh(
    firGeometry(false, true, true),
    material,
    trees.length,
  );
  caps.instanceMatrix.copy(firs.instanceMatrix);
  caps.computeBoundingSphere();
  caps.name = "Снег на ветвях елей";
  caps.userData.groundsSeason = "winter";
  caps.visible = false;
  group.add(caps);
}

// The directional light is fixed relative to its target at (-150,240,130).
// Keep the full sweep of each wall. Projecting the top face alone detaches
// shadows from narrow wings and loses the part inside a courtyard.
const sunX = 150 / 240,
  sunZ = -130 / 240;
function project([x, z], height) {
  return [x + sunX * height, z + sunZ * height];
}
export function shadowProjection(rings, base, top) {
  const roof = rings.map((ring) => ring.map((p) => project(p, top)));
  const walls = [];
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i],
      floor = ring.map((p) => project(p, base));
    for (let j = 0; j < ring.length; j++) {
      const next = (j + 1) % ring.length;
      const a = floor[j],
        b = floor[next],
        c = roof[i][next],
        d = roof[i][j];
      const area =
        (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      // All side quads use the same winding for a nonzero union, including
      // those around holes. The roof itself retains even-odd courtyard cuts.
      if (Math.abs(area) > 0.0001)
        walls.push(area > 0 ? [a, b, c, d] : [b, a, d, c]);
    }
  }
  return { roof, walls };
}

export function streetTreeProfile(i, s) {
  return {
    height: (5.6 + ((i * 13) % 23) * 0.095) * s,
    fir: s > 0.6 && i >= 28 && i % 9 === 0,
  };
}

// One static mask, with a small bilinear penumbra in world units. The
// temporary canvas is released before upload; no GPU shadow pass or
// browser-specific Canvas filter is required.
function soften(ctx, scale) {
  const image = ctx.canvas;
  const copy = document.createElement("canvas");
  const width = Math.max(
    1,
    Math.round(image.width / Math.max(1.7, scale * 1.35)),
  );
  copy.width = copy.height = width;
  const down = copy.getContext("2d");
  if (!down) return;
  down.imageSmoothingQuality = "high";
  down.drawImage(image, 0, 0, width, width);
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 0.56;
  ctx.fillRect(0, 0, image.width, image.height);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.44;
  ctx.drawImage(copy, 0, 0, image.width, image.height);
  ctx.restore();
  copy.width = copy.height = 1;
}

export function siteShade(
  campusId,
  trees,
  detail,
  { shells = [], plantings = [] } = {},
) {
  const sizeWorld = campusId === "v-78" ? 640 : campusId === "v-86" ? 288 : 204;
  const half = sizeWorld / 2;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const size = detail ? 1024 : 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const scale = size / sizeWorld;
  ctx.scale(scale, scale);
  ctx.translate(half, half);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  ctx.lineJoin = ctx.lineCap = "round";
  function path(rings) {
    ctx.beginPath();
    for (const ring of rings) {
      ring.forEach(([x, z], i) => {
        if (i) ctx.lineTo(x, z);
        else ctx.moveTo(x, z);
      });
      ctx.closePath();
    }
  }
  function feather(width, opacity) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const levels =
    massing[campusId]?.levels ??
    shells.map(({ base = 0, height, points, holes = [] }) => ({
      base,
      top: base + height,
      walls: [[points, ...holes]],
    }));
  for (const { top, base = 0, walls } of levels) {
    for (const rings of walls) {
      if (base < 0.05) {
        path(rings);
        feather(4.6, 0.13);
        feather(2.4, 0.26);
        feather(0.85, 0.45);
      }
      const projected = shadowProjection(rings, base, top);
      ctx.globalAlpha = 1;
      path(projected.roof);
      ctx.fill("evenodd");
      path(projected.walls);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.9;
  if (campusId === "v-86") {
    ctx.fillRect(-6, 101.4, 16, 6.1);
    ctx.fillRect(-6.5, 43, 20.6, 28.6);
  } else if (campusId === "v-78") {
    ctx.fillRect(41, 95.5, 19, 9);
  } else if (campusId === "s-20") {
    ctx.fillRect(-51, 21.5, 5, 2);
  }
  soften(ctx, scale);
  function castTree(x, z, h, fir) {
    ctx.beginPath();
    ctx.moveTo(x, z);
    ctx.lineTo(...project([x, z], h * 0.62));
    feather(Math.max(0.23, h * 0.043), 0.43);
    const [cx, cz] = project([x, z], h * (fir ? 0.35 : 0.65));
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cz,
      h * (fir ? 0.21 : 0.27),
      h * (fir ? 0.47 : 0.32),
      0.86,
      0,
      2 * Math.PI,
    );
    ctx.globalAlpha = fir ? 0.41 : 0.21;
    ctx.fill();
    feather(1.35, 0.105);
  }
  for (const [x, z, h] of trees) castTree(x, z, h, true);
  plantings.forEach(([x, z, s], i) => {
    const { height, fir } = streetTreeProfile(i, s);
    castTree(x, z, height, fir);
  });
  const material = new THREE.MeshBasicMaterial({
    color: 0x1d3853,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 0.365,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.darkColor = 0x060f20;
  material.userData.winterLight = 0x355985;
  material.userData.winterDark = 0x0d1e39;
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(sizeWorld, sizeWorld),
    material,
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.008;
  shade.renderOrder = 1;
  shade.name = "Тени зданий и елей";
  return shade;
}
