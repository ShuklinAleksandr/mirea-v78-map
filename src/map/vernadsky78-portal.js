import { panels, seal } from "./facade-panels.js";
import { ENTRANCE_STEP } from "./entrance-walk.js";
import * as THREE from "three";

// Sizes are visual estimates from the frontal and side views. The local frame
// follows the original, slightly oblique entrance edge, including its midpoint.
// Neither the step nor the five paired doors introduces a routing endpoint.
function portalFrame({ a, b }, base) {
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / width,
    dz = (b[1] - a[1]) / width;
  function point(x, y, z) {
    return [
      (a[0] + b[0]) / 2 + x * dx - z * dz,
      base + y,
      (a[1] + b[1]) / 2 + x * dz + z * dx,
    ];
  }
  return { point, width };
}

function doubleDoor({ panel, disc }, center, w, detail) {
  panel(center, 0.07, 0.186, w, 2.38, 0x263336, 0x141d29);
  panel(center, 2.365, 0.23, w, 0.077, 0xbab9ad, 0xe6e4d7);
  for (const s of [-1, 1]) {
    const x = center + s * w * 0.25;
    panel(x, 0.17, 0.199, w / 2 - 0.085, 2.19, 0x4c6066, 0x19282b);
    panel(x, 0.12, 0.226, w / 2 - 0.035, 0.17, 0x8c8a83, 0xc0c1b6);
    panel(center + s * (w / 2 - 0.03), 0.12, 0.23, 0.055, 2.24, 0x878580);
    panel(center + s * 0.027, 0.12, 0.23, 0.043, 2.24, 0xb9c0bb, 0x8f9b9f);
    disc(x, 1.56, 0.218, 0.087, 0xffcf53);
    if (!detail) continue;
    panel(x, 0.335, 0.208, w / 2 - 0.089, 0.03, 0x76868e);
    panel(x, 1.86, 0.208, w / 2 - 0.088, 0.45, 0x213337, 0x1d2c37);
    panel(center + s * 0.103, 0.84, 0.241, 0.065, 0.448, 0x2d393c);
    panel(center + s * 0.092, 0.86, 0.271, 0.034, 0.42, 0xc0bbb5, 0xf1dfb8);
    for (const y of [0.85, 1.27])
      panel(center + s * 0.092, y, 0.262, 0.052, 0.031, 0x8b9086);
  }
}

// Alternate between drawn blinds near the doorway and the reflective
// end panes. Fit the fins into the angle of each individual glazing bay.
function sideGlazing(batch, hall, detail) {
  const edge = hall.entranceFrontSegment;
  for (const { a, b } of hall.frontGlazingSegments) {
    if (a[0] >= edge.a[0] - 0.01 && b[0] <= edge.b[0] + 0.01) continue;
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const w = Math.hypot(dx, dz);
    const dist = Math.min(
      Math.abs(a[0] - edge.b[0]),
      Math.abs(b[0] - edge.a[0]),
    );
    if (w < 0.25 || dist > 7.5) continue;
    const samples = Math.round(w / (detail ? 0.192 : 0.41));
    const at = (u, y, v) => [
      a[0] + dx * u - (dz * v) / w,
      y,
      a[1] + dz * u + (dx * v) / w,
    ];
    for (let i = 0; i < samples; i++) {
      const left = (i + 0.03) / samples;
      const right = (i + 0.915) / samples;
      const pale = i % 7 === 0 || i % 5 === 3;
      batch.worldFace(
        at(left, 0.383, 0.109),
        at(right, 0.383, 0.093),
        at(right, 2.326, 0.093),
        at(left, 2.326, 0.109),
        pale ? 0x9cafac : 0x849ca0,
        pale ? 0x5e8082 : 0x526d74,
      );
    }
    batch.worldFace(
      at(0, 2.39, 0.106),
      at(1, 2.39, 0.106),
      at(1, 3.211, 0.106),
      at(0, 3.211, 0.106),
      0x535f5b,
      0x243b41,
    );
  }
}

export function addPortal(hall, group, wallBox, stone, frames, detail, soffit) {
  const { base = 0, entranceFrontSegment: edge } = hall;
  const { point, width } = portalFrame(edge, base);
  const batch = panels(point);
  const { face, panel, disc } = batch;
  const pitch = width / 5;
  const depth = hall.canopy?.overhang || 1.25;
  const height = soffit - base;
  const box = (x, y, z, w, h, d) =>
    wallBox(point(x - w / 2, 0, z), point(x + w / 2, 0, z), y + base, h, d);
  stone.push(
    box(
      0,
      (height + 2.42) / 2,
      depth / 2,
      width + 1.55,
      height - 2.42,
      depth - 0.12,
    ),
  );
  for (let i = 0; i < 6; i++) {
    const x = pitch * (i - 2.5),
      end = i === 0 || i === 5;
    const w = end ? 1.69 : 0.646;
    const post = end ? x + (Math.sign(x) * (w - 0.646)) / 2 : x;
    stone.push(
      box(post, height / 2, depth / 2, w, height + 0.024, depth - 0.05),
    );
    panel(post, 0.064, depth - 0.014, w, 0.267, 0x746f6a, 0x9c9b95);
    panel(post, 0.331, depth - 0.014, w, 0.026, 0xc5c1b7);
    for (const s of [-1, 1]) {
      const px = post + s * (w / 2 + 0.003);
      face(
        [px, 0.065, 0.135],
        [px, 0.065, depth - 0.016],
        [px, height - 0.032, depth - 0.016],
        [px, height - 0.032, 0.135],
        0xbdb9ad,
        0x777368,
      );
    }
    if (end) {
      panel(post, 1.756, depth, 0.664, 0.805, 0x614d29);
      panel(post, 1.791, depth + 0.012, 0.605, 0.74, 0xc09946, 0xffdc86);
      disc(post, 2.302, depth + 0.032, 0.126, 0x916522);
      for (let j = 0; j < 4; j++)
        panel(
          post,
          1.89 + 0.056 * j,
          depth + 0.032,
          j === 0 ? 0.31 : 0.438,
          0.022,
          0x9c7127,
        );
    } else if (detail) {
      panel(
        post,
        1.56,
        depth - 0.01,
        0.263,
        0.119,
        i === 1 ? 0x753a37 : 0x688190,
      );
      panel(post, 1.608, depth, 0.185, 0.019, 0xddd8bc);
    }
    if (i === 5) continue;
    const center = x + pitch / 2;
    const gap = pitch - 0.646;
    doubleDoor(batch, center, gap, detail);
    face(
      [center - gap / 2, 2.411, 0.175],
      [center + gap / 2, 2.411, 0.175],
      [center + gap / 2, 2.411, depth - 0.06],
      [center - gap / 2, 2.411, depth - 0.06],
      0x504d47,
      0x948e83,
    );
    panel(center, 2.405, depth - 0.05, gap, 0.086, 0x8e8d85, 0xbdbaaa);
  }
  frames.push(box(0, 0.003, 1.83, width + 2.81, 0.145, 3.54));
  const { top, depth: lip, margin } = ENTRANCE_STEP;
  const half = width / 2 + margin;
  face(
    [-half, top, lip],
    [half, top, lip],
    [half, top, 0.11],
    [-half, top, 0.11],
    0xadadb0,
    0x696b69,
  );
  panel(0, -0.063, 3.623, 2 * half, 0.146, 0x706f6b, 0x8e8f91);
  if (detail) {
    for (let i = -9; i <= 9; i++) {
      const x = (i * half) / 10;
      face(
        [x, 0.086, 3.626],
        [x + 0.013, 0.086, 3.626],
        [x + 0.013, 0.086, 0.29],
        [x, 0.086, 0.29],
        0x797875,
      );
    }
    for (let j = 0; j < 4; j++) {
      const z = 1.173 + j * 0.581;
      face(
        [-half, 0.086, z],
        [half, 0.086, z],
        [half, 0.086, z - 0.014],
        [-half, 0.086, z - 0.014],
        0x807e79,
      );
    }
  }
  if (hall.frontGlazingSegments) sideGlazing(batch, hall, detail);
  const bottom = (hall.roof?.height ?? hall.height) - base;
  batch.panel(0, bottom - 0.07, depth - 0.18, 0.074, 1.17, 0x746246);
  seal(batch, depth - 0.18, bottom + 0.97);
  const portal = batch.mesh(
    hall,
    "Главный вход · пять порталов и герб",
    "entrance-portal",
  );
  group.add(portal);
}

// The two groups repeat the same order as viewed from the alley. A single
// sheet of three prints follows the folds, without a second decal surface.
const flagColors = [[0xa8002c], [0xffffff, 0x0039a6, 0xd52b1e], [0x50baf2]];

export function addPortalFlags(hall, group, roof, onTextureReady) {
  const { point } = portalFrame(hall.entranceFrontSegment, roof);
  const batch = panels(point);
  const cloth = [];
  for (const side of [-1, 1]) {
    for (let flag = 0; flag < 3; flag++) {
      const i = side < 0 ? 2 - flag : flag;
      // Shift the poles half a cloth width to balance the two groups as
      // seen from the alley. Leave daylight between neighbouring flags.
      const x = 0.42 + side * (2.43 + 1.2 * i);
      const z = 0.16 - i * 0.07;
      const h = flag === 1 ? 2.45 : 2.29;
      const lean = side * (i - 0.8) * 0.21;
      batch.face(
        [x - 0.025, 0, z],
        [x + 0.025, 0, z],
        [x + lean + 0.025, h, z + 0.25],
        [x + lean - 0.025, h, z + 0.25],
        0x848786,
        0xebebe0,
      );
      batch.disc(x + lean, h + 0.014, z + 0.25, 0.048, 0xdec283, 8);
      const phase = i * 0.95;
      const pos = (u, v) => {
        const ripple = Math.sin(6.7 * u + phase) * u;
        const down = v * 0.76;
        return [
          x + lean * (1 - down / h) - u * 1.045,
          h - 0.061 - down - u * 0.16 + ripple * 0.058,
          z + 0.25 * (1 - down / h) + u * 0.245 + ripple * 0.09,
        ];
      };
      // Keep plain colours, including the tricolour, until the local print
      // is decoded or if the device cannot decode WebP.
      const stripes = flagColors[flag];
      const shade = (t) => 0.88 + 0.12 * Math.cos(6.7 * t + phase);
      for (let j = 0; j < stripes.length; j++) {
        const top = j / stripes.length,
          bottom = (j + 1) / stripes.length;
        for (let l = 0; l < 9; l++) {
          const u = l / 9,
            v = (l + 1) / 9;
          cloth.push({
            first: batch.vertexCount,
            flag,
            u,
            v,
            top,
            bottom,
            leftShade: shade(u),
            rightShade: shade(v),
          });
          const tint = new THREE.Color(stripes[j]).multiplyScalar(
            shade((u + v) / 2),
          );
          batch.face(
            pos(u, top),
            pos(v, top),
            pos(v, bottom),
            pos(u, bottom),
            tint.getHex(),
          );
        }
      }
    }
  }
  const mesh = batch.mesh(
    hall,
    "Главный вход · группы флагов",
    "entrance-flags",
    false,
  );
  group.add(mesh);
  const geo = mesh.geometry;
  const uv = new THREE.BufferAttribute(
    new Float32Array(batch.vertexCount * 2),
    2,
  );
  // Poles and finials sample the white stripe. Each 288 × 208 cell has
  // a 264 × 176 print with bleed on all four sides for mip filtering.
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.82);
  for (const { first, flag, u, v, top, bottom } of cloth) {
    // The Moscow rider faces away from the pole. Keep the university
    // lettering readable from the street on both sides of the entrance.
    const tx = (t) => (288 * flag + 12 + 264 * (flag === 0 ? t : 1 - t)) / 864;
    const ty = (t) => 1 - (16 + 176 * t) / 208;
    const left = tx(u),
      right = tx(v),
      a = ty(top),
      b = ty(bottom);
    uv.array.set(
      [left, a, right, a, right, b, left, a, right, b, left, b],
      first * 2,
    );
  }
  geo.setAttribute("uv", uv);
  if (!globalThis.Image) return;
  const url = new URL("./v78-flags.webp", import.meta.url);
  let disposed = false;
  const discard = () => {
    disposed = true;
  };
  mesh.material.addEventListener("dispose", discard);
  new THREE.TextureLoader().load(url.href, (map) => {
    mesh.material.removeEventListener("dispose", discard);
    if (disposed) {
      map.dispose();
      return;
    }
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    const color = geo.getAttribute("color");
    for (const { first, leftShade, rightShade } of cloth) {
      for (let i = 0; i < 6; i++) {
        const s = i === 0 || i === 3 || i === 5 ? leftShade : rightShade;
        color.setXYZ(first + i, s, s, s);
      }
    }
    color.needsUpdate = true;
    mesh.material.map = map;
    mesh.material.needsUpdate = true;
    onTextureReady?.();
  });
}
