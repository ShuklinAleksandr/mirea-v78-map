import { endWindows, isWingEnd, isWingReturn } from "./teaching-wing.js";
import * as THREE from "three";

// A facade band is a horizontal slice of the UNION of the envelopes. A
// neighbouring 5 m hall or 8 m roof splits that union halfway through a
// storey. Only the slice containing the window axis owns the row.
export function windowAxes(base, top, storey = 3.6) {
  const axes = [];
  if (!(storey > 0) || !Number.isFinite(top - base)) return axes;
  for (let i = Math.max(0, Math.floor(base / storey)); i * storey < top; i++) {
    const y = (i + 0.56) * storey;
    if (y >= base && y < top) axes.push(y);
  }
  return axes;
}

// Two indexed buffers for the entire site, including the thin recess and
// sill strips. Avoid allocating and merging thousands of PlaneGeometries.
function windowBatch(name, day, night) {
  const positions = [],
    colors = [],
    indices = [];
  const tint = new THREE.Color();
  function pane(x, z, dx, dz, y, h, swatch) {
    const n = positions.length / 3,
      low = y - h / 2,
      high = y + h / 2;
    positions.push(
      x,
      low,
      z,
      x,
      high,
      z,
      x + dx,
      high,
      z + dz,
      x + dx,
      low,
      z + dz,
    );
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    tint.setHex(swatch);
    for (const scale of [0.78, 1.25, 1.25, 0.78])
      colors.push(tint.r * scale, tint.g * scale, tint.b * scale);
  }
  function finish(group) {
    if (!indices.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      color: day,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.48,
      metalness: 0.08,
    });
    material.userData.darkColor = night;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.userData.approximate = true;
    mesh.userData.batchByView = true;
    group.add(mesh);
  }
  return { pane, finish };
}

export function addRibbonWindows(
  group,
  bands,
  { style, detail, customFacade },
) {
  const glass = windowBatch("В-78 · ленточные окна", 0x88afc6, 0xffdba0);
  const shaded = windowBatch(
    "В-78 · простенки и отражения",
    0xffffff,
    0x819dc3,
  );
  const sun = [0xe6f4ff, 0xd7e9f4, 0xfcfbf4, 0xf7fbf9, 0xc0d5e0];
  const sky = [0x5d829f, 0x709aac, 0x49708d, 0x829eaa, 0x6a8ba1];
  let showEnd = false;
  for (const band of bands || []) {
    const { base, top } = band;
    const axes = windowAxes(base, top);
    if (!axes.length) continue;
    for (const polygon of band.rings) {
      for (const [ringIndex, ring] of [
        polygon.points,
        ...(polygon.holes || []),
      ].entries()) {
        const area = ring.reduce((sum, [x, z], i) => {
          const b = ring[(i + 1) % ring.length];
          return sum + x * b[1] - b[0] * z;
        }, 0);
        const reverse = Boolean(area > 0) === Boolean(ringIndex > 0);
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i],
            b = ring[(i + 1) % ring.length];
          const [x, z] = reverse ? b : a,
            [X, Z] = reverse ? a : b;
          const len = Math.hypot(X - x, Z - z);
          if (len < 1.65) continue;
          const dx = (X - x) / len,
            dz = (Z - z) / len,
            nx = dz,
            nz = -dx;
          const centerX = (x + X) / 2,
            centerZ = (z + Z) / 2;
          if (isWingEnd(centerX, centerZ, nx, nz)) {
            showEnd = true;
            continue;
          }
          const side = isWingReturn(centerX, centerZ, nx, nz);
          if (len < 4 && !side) continue;
          const margin = side ? 0 : 0.66;
          const width = len - 2 * margin;
          if (width < 0.5) continue;
          const count = side
            ? Math.max(1, Math.round(len / 1.49))
            : Math.floor(width / (style.windowPitch || 1.55));
          if (!count) continue;
          const step = width / count;
          const pane = (batch, from, span, y, h, c, offset) =>
            batch.pane(
              x + from * dx + nx * offset,
              z + from * dz + nz * offset,
              dx * span,
              dz * span,
              y,
              h,
              c,
            );
          const seed = Math.round(x * 13 + z * 37);
          if (side && base === 0) {
            pane(shaded, 0, len, 0.14, 0.766, 0x646e77, 0.059);
            pane(shaded, 0, len, 0.54, 0.055, 0xb5b7b6, 0.074);
          }
          for (const y of axes) {
            if (side && (y > 14.4 || centerX > 235.5)) continue;
            // Keep the parapet free at the last, shorter return.
            if (
              y > 14.4 &&
              centerX > 178 &&
              centerX < 186.2 &&
              centerZ > 38 &&
              nz > 0.88
            )
              continue;
            const h = Math.min(
              side ? 1.46 : style.windowHeight || 1.38,
              1.96 * (y - base),
              1.96 * (top - y),
            );
            if (h < 0.2) continue;
            for (let j = 0; j < count; j++) {
              const u = margin + j * step,
                mid = u + step / 2;
              if (customFacade(x + dx * mid, z + dz * mid, y, dx, dz)) continue;
              // Leave the door and its reveal free. Keep the end of the
              // first storey closed directly under the plant boxes.
              if (
                side &&
                y < 3.6 &&
                detail &&
                centerX > 229.68 &&
                mid < len - 1.42
              )
                continue;
              const pattern =
                Math.abs(seed + Math.floor(j / 2) * 17 + Math.round(y * 9)) %
                13;
              const light = pattern < 6;
              const gap = Math.min(
                step * 0.38,
                side ? 0.079 : style.windowGap || 0.12,
              );
              if (detail) {
                pane(shaded, u, step, y + 0.026, h + 0.152, 0x3c535f, 0.033);
                pane(
                  shaded,
                  u,
                  step,
                  y - h / 2 - 0.037,
                  0.094,
                  0xe3e6e1,
                  0.106,
                );
                pane(shaded, u, step, y, h + 0.039, 0xbcc9cf, 0.056);
              }
              const tint = Math.abs(seed + Math.round(y * 4) + 13 * j) % 5;
              pane(
                light ? glass : shaded,
                u + gap / 2,
                step - gap,
                y,
                h,
                light ? sun[tint] : sky[tint],
                0.078,
              );
              // Stagger the blind heights instead of painting a single
              // dark stripe across a whole floor.
              if (
                detail &&
                (pattern === 6 || pattern === 2 || pattern === 10)
              ) {
                const lowered = h * (0.24 + tint * 0.135);
                pane(
                  shaded,
                  u + gap / 2,
                  step - gap,
                  y + h / 2 - lowered / 2,
                  lowered,
                  pattern === 2 ? 0xc0c8c8 : 0xb3bfc1,
                  0.085,
                );
              }
              if (detail && (side || len > 8)) {
                // The pale vertical subframes break up the continuous glass.
                pane(shaded, u + 0.61 * step, 0.048, y, h, 0xd3dbda, 0.101);
              }
            }
          }
        }
      }
    }
  }
  if (showEnd) endWindows(glass, shaded, windowAxes(0, 14.4), detail);
  glass.finish(group);
  shaded.finish(group);
}
