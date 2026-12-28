import * as THREE from "three";

// On some sheets the source stroke is just 20 cm long. The renderer
// already widens those symbols to fit the visible jambs. Tint the existing
// stripe, never a computed passage width. Ignore a shifted or angled copy.
export function matchOpeningFrames(spans, frames) {
  if (!frames?.length) return spans;
  return spans.map((mark) => {
    if (mark.printed || mark.length >= 0.9) return mark;
    const d = frames.find((d) => d.id === mark.id && !d.openSeam);
    if (!d?.a || !d.b) return mark;
    const [x, z] = d.a,
      [u, v] = d.b;
    const length = Math.hypot(u - x, v - z) - (d.sharedJamb ? 0.09 : 0);
    if (
      !(length > mark.length) ||
      Math.hypot((x + u) / 2 - mark.center[0], (z + v) / 2 - mark.center[1]) >
        0.001 ||
      Math.abs((x - u) * mark.direction[1] - (z - v) * mark.direction[0]) >
        0.001
    )
      return mark;
    return { ...mark, displayLength: Math.min(length, 0.9) };
  });
}

// One inexpensive overlay for the selected outlines only. Never enlarge
// an opening along its wall, cut out the wall, or add an interactive target.
export function openingHighlights(spans, heightAt) {
  if (!spans?.length) return null;
  const vertices = [],
    colors = [];
  for (const {
    center,
    direction: [dx, dz],
    length: sourceLength,
    displayLength,
    printed,
  } of spans) {
    const length = displayLength || sourceLength;
    const [x, z] = center;
    const elevation = heightAt(center);
    const depth = printed ? 0.26 : Math.min(0.52, length * 0.7);
    function rectangle(w, h, y, tint) {
      const color = new THREE.Color(tint);
      for (const [a, b] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        vertices.push(
          x + (w * a * dx - h * b * dz) / 2,
          elevation + y,
          z + (w * a * dz + h * b * dx) / 2,
        );
        colors.push(color.r, color.g, color.b);
      }
    }
    const w = length * 0.94;
    rectangle(w, depth, 0.247, 0xffffff);
    rectangle(w * 0.91, depth * 0.76, 0.251, 0x823611);
    rectangle(w * 0.81, depth * 0.53, 0.255, 0xff9a27);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      // The selected symbol is drawn at the plan coordinate even when a
      // tall jamb, display case or the schematic wall obscures the floor.
      toneMapped: false,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      forceSinglePass: true,
    }),
  );
  mesh.name = "selection-openings";
  mesh.renderOrder = 12;
  return mesh;
}

export function openingFrame(mark, height, plan) {
  const [x, z] = mark.center;
  const radius = Math.max(
    mark.printed ? 1.65 : mark.length < 0.6 ? 1.75 : 2.4,
    mark.length * 1.25,
  );
  return {
    bounds: [x - radius, z - radius, x + radius, z + radius],
    options: {
      doorView: true,
      targetY: height + 0.25,
      verticalBounds: [height, height + (plan ? 0.3 : 1.1)],
    },
  };
}
