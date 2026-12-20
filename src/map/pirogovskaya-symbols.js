import * as THREE from "three";
import layers from "../data/pirogovskaya-symbols.json" with { type: "json" };

// These are the bounds of printed pictograms, not dimensions of stairwells.
// Route transitions come from reviewed shaft associations independently.
function symbolLayer(floor) {
  if (
    floor?.campusId !== "mp-1" ||
    floor.source?.geometryStatus !== "schematic"
  )
    return;
  const layer = layers[floor.id];
  if (layer && layer.svgSha256 === floor.source.svgSha256) return layer;
}

export function schematicStairIcon(floor, marker, { relief = false } = {}) {
  const bounds = symbolLayer(floor)?.icons[marker.id];
  if (
    !bounds ||
    !marker.center ||
    Math.hypot(bounds[0] - marker.center[0], bounds[1] - marker.center[1]) >
      0.002
  )
    return null;
  return drawIcon(bounds, marker, relief);
}
export function otherStairIcons(floor, placed = []) {
  // Floor 4 repeats two symbols on the same SVG coordinates. Preserve the
  // raw archive, but avoid placing a neutral face over an interactive one.
  return (symbolLayer(floor)?.unlinked || [])
    .filter(
      ([x, z]) =>
        !placed.some(
          ({ center }) => Math.hypot(center[0] - x, center[1] - z) < 0.002,
        ),
    )
    .map((bounds) => drawIcon(bounds, null));
}

function drawIcon([cx, cz, w, d], marker, relief = false) {
  const group = new THREE.Group();
  group.name = "Условный знак лестницы на схеме МП-1";
  const anchor = marker?.center || [cx, cz];
  group.position.set(anchor[0], 0, anchor[1]);
  group.userData = {
    room: marker,
    geometryStatus: "source-marker-only",
    sourceAnchor: anchor,
    geometryCenter: anchor,
    approximate: true,
    svgIcon: true,
  };
  const x = w / 2,
    y = d / 2,
    r = 0.35;
  const frame = new THREE.Shape();
  frame.moveTo(-x + r, -y);
  frame.lineTo(x - r, -y);
  frame.quadraticCurveTo(x, -y, x, -y + r);
  frame.lineTo(x, y - r);
  frame.quadraticCurveTo(x, y, x - r, y);
  frame.lineTo(-x + r, y);
  frame.quadraticCurveTo(-x, y, -x, y - r);
  frame.lineTo(-x, -y + r);
  frame.quadraticCurveTo(-x, -y, -x + r, -y);
  function paint(shape, color, level, thickness) {
    // A low embossed badge keeps the icon visible at an oblique angle,
    // without suggesting a flight direction or the height of a floor.
    const geo = relief
      ? new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          curveSegments: 4,
          bevelEnabled: false,
        })
      : new THREE.ShapeGeometry(shape, 4);
    geo.rotateX(-Math.PI / 2);
    const material = relief
      ? new THREE.MeshStandardMaterial({ color, roughness: 0.81 })
      : new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.y = level;
    mesh.userData = { room: marker, geometryStatus: "source-marker-only" };
    group.add(mesh);
  }
  paint(frame, marker ? 0xadc4db : 0xc2ccd6, 0.16, 0.096);
  // One staircase pictogram centred in the actual SVG icon.
  const steps = new THREE.Shape();
  steps.moveTo(-0.62, -0.51);
  steps.lineTo(-0.24, -0.51);
  steps.lineTo(-0.24, -0.13);
  steps.lineTo(0.14, -0.13);
  steps.lineTo(0.14, 0.25);
  steps.lineTo(0.52, 0.25);
  steps.lineTo(0.52, 0.42);
  steps.lineTo(-0.03, 0.42);
  steps.lineTo(-0.03, 0.04);
  steps.lineTo(-0.41, 0.04);
  steps.lineTo(-0.41, -0.34);
  steps.lineTo(-0.62, -0.34);
  steps.closePath();
  paint(steps, marker ? 0x264664 : 0x50687d, relief ? 0.257 : 0.18, 0.065);
  return group;
}
