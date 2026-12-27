import {
  ExtrudeGeometry,
  Mesh,
  MeshStandardMaterial,
  Plane,
  Shape,
  Vector2,
  Vector3,
} from "three";
import polygonClipping from "polygon-clipping";
import { kApproaches, kStep, approachHeight } from "../data/k-approaches.js";
import { rect } from "../data/standard-stairs.js";

const { foot, head, half, fraction, count } = kStep;

// The original rectangular boxes left the two rear corners of the elevated
// landings below their main surface. Clip the notch for each run out of its
// actual native cell. Use the same height as the route and the last tread.
export function kPlatforms(floor) {
  if (!floor.kApproaches) return null;
  const outlines = [];
  for (const a of floor.kApproaches) {
    if (!floor.polygons.some((p) => p.id === a.id)) continue;
    const notch = rect(25.3, a.z - half, head, a.z + half);
    for (const [outline] of polygonClipping.difference([a.points], [notch])) {
      outlines.push(
        new Shape(outline.slice(0, -1).map(([x, z]) => new Vector2(x, -z))),
      );
    }
  }
  if (!outlines.length) return null;
  const geometry = new ExtrudeGeometry(outlines, {
    bevelEnabled: false,
    depth: (floor.floorRise || 3.6) * fraction,
  }).rotateX(-Math.PI / 2);
  const material = new MeshStandardMaterial({
    color: 0xf5ebd6,
    roughness: 0.89,
  });
  material.userData.darkColor = 0x8e9ba8;
  const raised = new Mesh(geometry, material);
  raised.name = "К-7 и К-8 · площадки";
  return raised;
}

export function approachPlan(f) {
  const rows = [];
  const line = (x, z, X, Z) => rows.push(x, 0.241, z, X, 0.241, Z);
  for (const a of f.kApproaches || []) {
    if (!f.polygons.some((p) => p.id === a.id)) continue;
    const z = a.z;
    for (let i = 0; i <= count; i++) {
      const x = foot + ((head - foot) * i) / count;
      for (const side of [-1, 1])
        line(x, z + side * 0.285, x, z + side * 1.022);
    }
    line(foot, z, head - 0.054, z);
    for (const sign of [-1, 1]) {
      line(head - 0.41, z + sign * 0.214, head - 0.054, z);
      line(foot, z + sign * 1.022, head, z + sign * 1.022);
    }
  }
  return rows;
}

// The elevated plateau obscures part of the level below it in an oblique
// view. Test it first, then the inclined plane of the short run.
export function approachHit(floor, ray, rise, atFloor) {
  if (!floor?.kApproaches || !atFloor || !rise) return undefined;
  const height = rise * fraction;
  const slope = height / (head - foot);
  for (const [normal, offset] of [
    [[0, 1, 0], -0.16 - height],
    [[-slope, 1, 0], -0.16 + slope * foot],
  ]) {
    const p = ray.intersectPlane(
      new Plane(new Vector3(...normal), offset),
      new Vector3(),
    );
    if (!p || p.y < 0.16 - 1e-6 || p.y > 0.16 + height + 1e-6) continue;
    const f = approachHeight([p.x, p.z], floor);
    if (f > 0 && Math.abs(0.16 + f * rise - p.y) < 1e-5) return p;
  }
  return approachHeight([atFloor.x, atFloor.z], floor) ? null : undefined;
}

export function riseAtMarker(floor, point, floorRise) {
  if (!floor?.kApproaches) return 0;
  return kApproaches.some(
    (a) => Math.hypot(point[0] - a.portal[0], point[1] - a.portal[1]) < 0.0001,
  )
    ? approachHeight(point, floor) * floorRise
    : 0;
}
