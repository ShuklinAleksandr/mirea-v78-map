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
    group.add(mesh);
  }
  return { pane, finish };
}

// The east end of the long teaching wing has a narrow stack of windows
// below the university name. Its lower and upper faces are set back by
// different distances on the registered plans.
function isSignedEnd(x, z, nx, nz) {
  return (
    nx > 0.89 &&
    nz > 0.23 &&
    nz < 0.47 &&
    x > 235 &&
    x < 245 &&
    z > 43 &&
    z < 61.5
  );
}
export function addRibbonWindows(
  group,
  bands,
  { style, detail, customFacade },
) {
  const glass = windowBatch("В-78 · ленточные окна", 0x678ca4, 0xffdba0);
  const shaded = windowBatch(
    "В-78 · простенки и отражения",
    0xffffff,
    0x6991ba,
  );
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
          if (len < 4) continue;
          const dx = (X - x) / len,
            dz = (Z - z) / len,
            nx = dz,
            nz = -dx;
          const end = isSignedEnd((x + X) / 2, (z + Z) / 2, nx, nz);
          // Several nearly collinear edges share the same end wall.
          // Keep the windows together around the middle of that wall.
          const center =
            ((base < 10.8 ? 242.09 : 239.29) - x) * dx +
            ((base < 10.8 ? 52.88 : 49.9) - z) * dz;
          const margin = end ? Math.max(0, center - 2.12) : 0.66;
          const width = end
            ? Math.min(len, center + 2.12) - margin
            : len - 2 * margin;
          if (width < 0.5) continue;
          const count = end
            ? Math.max(1, Math.round(width / 1.05))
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
          for (const y of axes) {
            if (end && y > 14.4) continue;
            const h = Math.min(
              end ? 1.08 : style.windowHeight || 1.38,
              1.96 * (y - base),
              1.96 * (top - y),
            );
            if (h < 0.2) continue;
            for (let j = 0; j < count; j++) {
              const u = margin + j * step,
                mid = u + step / 2;
              if (customFacade(x + dx * mid, z + dz * mid, y, dx, dz)) continue;
              const pattern =
                Math.abs(seed + Math.floor(j / 3) * 17 + Math.round(y * 9)) %
                13;
              const light = pattern < 6;
              const gap = Math.min(step * 0.38, style.windowGap || 0.12);
              if (detail) {
                // Dark reveal behind the mullions and a pale stone sill.
                pane(shaded, u, step, y + 0.028, h + 0.14, 0x394d5d, 0.038);
                pane(
                  shaded,
                  u,
                  step,
                  y - h / 2 - 0.022,
                  0.094,
                  0xd4dedf,
                  0.096,
                );
              }
              pane(
                light ? glass : shaded,
                u + gap / 2,
                step - gap,
                y,
                h,
                light
                  ? pattern % 2
                    ? 0xe7f5ff
                    : 0xffffff
                  : pattern % 2
                    ? 0x4c6c84
                    : 0x557992,
                0.07,
              );
              if (detail && len > 8) {
                // The pale vertical subframes break up the continuous glass.
                pane(shaded, u + 0.61 * step, 0.042, y, h, 0xc0ced1, 0.087);
              }
            }
          }
        }
      }
    }
  }
  glass.finish(group);
  shaded.finish(group);
}
