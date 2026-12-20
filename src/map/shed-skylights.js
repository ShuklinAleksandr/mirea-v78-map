import * as THREE from "three";

// Low, grouped sawtooth lanterns on the long spine of V-78. Their general
// form comes from the aerial view. Room centres only anchor the estimates.
export function addSkylight(features, glazing, feature, level) {
  const {
    center: [x, z],
    width,
    depth,
    rise,
    rotation,
  } = feature;
  const n = feature.bays === 3 ? 3 : 1;
  const w = width / 2,
    step = depth / n;
  // SVG polygons can start at either end of the long wall. Don't let
  // this turn neighbouring lanterns to face opposite directions.
  const yaw = Math.cos(rotation) < 0 ? rotation + Math.PI : rotation;
  const body = [],
    glass = [];
  const quad = (dest, a, b, c, d) =>
    dest.push(...a, ...b, ...c, ...a, ...c, ...d);
  const lip = 0.16,
    crest = rise + lip;
  for (let i = 0; i < n; i++) {
    const back = -depth / 2 + i * step,
      front = back + step;
    const top = back + step * 0.32;
    const base = 0.005;
    for (const side of [-w, w]) {
      body.push(side, lip, back, side, crest, top, side, lip, front);
      quad(
        body,
        [side, base, back],
        [side, lip, back],
        [side, lip, front],
        [side, base, front],
      );
    }
    quad(
      body,
      [-w, crest, top],
      [w, crest, top],
      [w, lip, back],
      [-w, lip, back],
    );
    quad(
      body,
      [-w, lip, front],
      [w, lip, front],
      [w, crest, top],
      [-w, crest, top],
    );
    if (i === 0)
      quad(
        body,
        [-w, base, back],
        [-w, lip, back],
        [w, lip, back],
        [w, base, back],
      );
    if (i === n - 1)
      quad(
        body,
        [-w, base, front],
        [w, base, front],
        [w, lip, front],
        [-w, lip, front],
      );
    // Insets reveal metal mullions without separate objects or line strokes.
    const at = (u, t) => [u, lip + rise * t, back + t * (top - back) - 0.02];
    const panels = Math.max(1, Math.min(10, Math.round(width / 1.3)));
    for (let j = 0; j < panels; j++) {
      const left = -w + (j * width) / panels + 0.052;
      const right = -w + ((j + 1) * width) / panels - 0.052;
      quad(
        glass,
        at(left, 0.07),
        at(left, 0.94),
        at(right, 0.94),
        at(right, 0.07),
      );
    }
  }
  function geometry(vertices) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    g.rotateY(yaw);
    g.translate(x, level, z);
    return g;
  }
  features.push(geometry(body));
  glazing.push(geometry(glass));
}
