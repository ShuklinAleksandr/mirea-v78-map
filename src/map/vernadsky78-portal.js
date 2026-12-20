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

// All the coloured metalwork and the glazing in the reveals share one batch.
// Smooth gradients on the glass hint at the reflected pavement and trees
// without including a second copy of the scene or baking a photo into the map.
function panels(point) {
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
  return { face, worldFace, panel, disc, mesh };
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

function seal({ panel, face, disc }, overhang, bottom) {
  // A small stylised, openwork crest on a post. The enamel centre and
  // gold flanks stay readable even at the low-resolution setting.
  const z = overhang - 0.18,
    y = bottom + 0.97;
  panel(0, bottom - 0.07, z, 0.074, 1.17, 0x746246);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const v = y + 0.04 * j - 0.17;
      const x = 0.86 - j * 0.071,
        h = 0.17 * j - 0.32;
      face(
        [s * 0.21, v, z],
        [s * x, y + h, z],
        [s * (x - 0.035), y + h + 0.18, z],
        [s * 0.21, v + 0.08, z],
        0x9e742b,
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
  seal(batch, depth, (hall.roof?.height ?? hall.height) - base);
  const portal = batch.mesh(
    hall,
    "Главный вход · пять порталов и герб",
    "entrance-portal",
  );
  group.add(portal);
}

export function addPortalFlags(hall, group, roof) {
  const { point } = portalFrame(hall.entranceFrontSegment, roof);
  const batch = panels(point);
  const red = 0xbf2435,
    blue = 0x2353a7;
  const fabrics = [[red], [0xf4f5f2, blue, red], [0x2d67aa]];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (2.08 + 0.97 * i);
      const z = 0.18 - i * 0.15;
      const h = 2.31 - i * 0.095;
      const lean = s * (i - 0.8) * 0.28;
      batch.face(
        [x - 0.025, 0, z],
        [x + 0.025, 0, z],
        [x + lean + 0.025, h, z + 0.25],
        [x + lean - 0.025, h, z + 0.25],
        0x848786,
        0xebebe0,
      );
      batch.disc(x + lean, h + 0.014, z + 0.25, 0.048, 0xdec283, 8);
      const stripes = fabrics[s === -1 ? 2 - i : i];
      for (const [j, color] of stripes.entries()) {
        const pos = (u, v) => {
          const ripple = Math.sin(6.7 * u + i * 0.95) * u;
          const down = (v * 0.99) / stripes.length;
          return [
            x + lean * (1 - down / h) - u * 0.998,
            h - 0.061 - down - u * 0.32 + ripple * 0.09,
            z + 0.25 * (1 - down / h) + u * 0.61 + ripple * 0.161,
          ];
        };
        for (let l = 0; l < 9; l++) {
          const u = l / 9,
            v = (l + 1) / 9;
          const tint = new THREE.Color(color)
            .multiplyScalar(0.82 + 0.18 * Math.cos(6.7 * u + i * 0.95))
            .getHex();
          batch.face(pos(u, j), pos(v, j), pos(v, j + 1), pos(u, j + 1), tint);
        }
      }
    }
  }
  group.add(
    batch.mesh(hall, "Главный вход · группы флагов", "entrance-flags", false),
  );
}
