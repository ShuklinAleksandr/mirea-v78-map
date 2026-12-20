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

// Project the surveyed outlines onto a single static alpha map. No extra
// shadow pass on the phone and no moving shadows when the camera recentres.
export function siteShade(campusId, trees, detail, shells = []) {
  const sizeWorld = campusId === "v-78" ? 640 : campusId === "v-86" ? 264 : 204;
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
  ctx.lineJoin = "round";
  // A single, precomputed mask: soft contact edges and a cast shadow that
  // follows the directional light (-150,240,130). Keep each courtyard hole.
  // Feather the edges in world units instead of using a canvas blur on each
  // polygon. Mobile Safari and low detail use the same metre-wide falloff.
  const path = (rings, dx, dz) => {
    ctx.beginPath();
    for (const ring of rings) {
      ring.forEach(([x, z], i) => {
        if (i) ctx.lineTo(x + dx, z + dz);
        else ctx.moveTo(x + dx, z + dz);
      });
      ctx.closePath();
    }
  };
  function feather(width, opacity) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const levels =
    massing[campusId]?.levels ??
    shells.map(({ base = 0, height, points, holes = [] }) => ({
      top: base + height,
      walls: [[points, ...holes]],
    }));
  const firstTop = levels[0]?.top;
  for (const { top, walls } of levels) {
    for (const rings of walls) {
      // Only the lowest outline meets the ground. An elevated passage
      // casts a shadow but must not leave a dark line across the pavement.
      if (top === firstTop && !shells.length) {
        path(rings, 0, 0);
        feather(4.6, 0.16);
        feather(2.4, 0.28);
        feather(0.85, 0.46);
      }
      path(rings, top * 0.625, -top * (130 / 240));
      ctx.globalAlpha = 0.78;
      ctx.fill("evenodd");
      feather(1.7, 0.18);
      feather(0.78, 0.28);
    }
  }
  for (const { points, holes = [], base = 0 } of shells) {
    if (base > 0.05) continue;
    path([points, ...holes], 0, 0);
    feather(3.2, 0.23);
    feather(1.18, 0.44);
  }
  ctx.globalAlpha = 0.84;
  if (campusId === "v-86") {
    ctx.fillRect(-6, 101.4, 16, 6.1);
    ctx.fillRect(-6.5, 43, 20.6, 28.6);
  } else if (campusId === "v-78") {
    ctx.fillRect(41, 95.5, 19, 9);
  } else if (campusId === "s-20") {
    ctx.fillRect(-51, 21.5, 5, 2);
  }
  ctx.globalAlpha = 0.47;
  for (const [x, z, h] of trees) {
    ctx.beginPath();
    ctx.ellipse(
      x + 0.29 * h,
      z - 0.26 * h,
      h * 0.25,
      h * 0.46,
      0.86,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    feather(1.4, 0.17);
    ctx.globalAlpha = 0.47;
  }
  const material = new THREE.MeshBasicMaterial({
    color: 0x142c4d,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 0.345,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.darkColor = 0x060f20;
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
