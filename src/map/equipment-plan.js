import { fixturePose } from "./lab-furniture.js";

export function planFixture(lines, room, item, turn = 0) {
  const { x, z, w, d, a } = fixturePose(item, room.point, room.angle, turn);
  return { ...planFrame(lines, x, z, a), w, d };
}

// Fine strokes are a separate batch. At building scale each workstation
// keeps its original outline. Switch on the extra strokes only once a
// 0.1-unit gap is at least two CSS pixels, independent of pixel ratio.
// This callback belongs to the mesh and survives a cached floor switch.
export function limitPlanDetail(renderer, scene, camera, geometry) {
  const scale = camera.isOrthographicCamera
    ? (renderer.domElement.clientHeight * camera.zoom) /
      (camera.top - camera.bottom)
    : 0;
  geometry.setDrawRange(
    0,
    scale >= 20 ? geometry.attributes.position.count : 0,
  );
}

// Same local X/Z frame as the corresponding instanced geometry. These
// marks don't change equipment footprints, room selection or routing.
export function planFrame(lines, x, z, angle = 0) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const at = (u, v) => lines.push(x + u * c + v * s, 0.146, z - u * s + v * c);
  const line = (u, v, a, b) => {
    at(u, v);
    at(a, b);
  };
  const rect = (u, v, w, d) => {
    const left = u - w / 2,
      right = u + w / 2,
      back = v - d / 2,
      front = v + d / 2;
    line(left, back, right, back);
    line(right, back, right, front);
    line(right, front, left, front);
    line(left, front, left, back);
  };
  // Twelfths of a turn also let a seat stop at the edge of its table.
  const circle = (u, v, r, begin = 0, endStep = 12) => {
    for (let j = begin; j < endStep; j++) {
      const t = (Math.PI * j) / 6,
        end = (Math.PI * (j + 1)) / 6;
      line(
        u + r * Math.cos(t),
        v + r * Math.sin(t),
        u + r * Math.cos(end),
        v + r * Math.sin(end),
      );
    }
  };
  const monitor = (u, v, width, offset, keys, depth) => {
    line(u - width / 2, v, u + width / 2, v);
    rect(u, v + offset, keys, depth);
  };
  const subframe = (u, v, turn) =>
    planFrame(lines, x + u * c + v * s, z - u * s + v * c, angle + turn);
  return { line, rect, circle, monitor, subframe };
}
