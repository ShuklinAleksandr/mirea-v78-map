import { Vector3, Plane } from "three";
import { approachHit, approachPlan } from "./k-approaches.js";
import { kRails, kGalleryFixtures } from "../data/k-gallery.js";
import { kHeight } from "../data/k-vestibule.js";
import polygonClipping from "polygon-clipping";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rect } from "../data/standard-stairs.js";
import { kProfile as k } from "../data/k-vestibule.js";

// Slice the entrance appendage from the slab in 3D only. Keep the
// source 2D polygons for room selection, navigation and matching floors.
// The central opening is bounded by the two original gallery corners.
const vestibule = [rect(-4.01, k.top, 7.53, 68.37)];
const deck = [rect(-4.01, k.apron, 7.53, 68.37)];
const inMouth = ([x, z]) => x > -4.01 && x < 7.53 && z >= k.top && z < 68.37;
export function kGeometry(p, rise, build) {
  if (!rise || !p?.points?.some(inMouth)) return build(p);
  const mid = -k.fraction * rise;
  if (p.points.every(inMouth)) return build(p)?.translate(0, mid, 0);
  const source = [p.points, ...(p.holes || [])];
  const parts = [];
  for (const [regions, y] of [
    [polygonClipping.difference(source, vestibule), 0],
    [polygonClipping.intersection(source, deck), mid],
  ]) {
    for (const [shell, ...voids] of regions) {
      const shape = {
        ...p,
        points: shell.slice(0, -1),
        holes: voids.map((h) => h.slice(0, -1)),
      };
      const g = build(shape);
      if (g) parts.push(g.translate(0, y, 0));
    }
  }
  if (parts.length <= 1) return parts[0] || null;
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

// The short lines between the three flights bound the recess in the
// projected gallery. Railings on the stair geometry already mark them.
// The long gallery front is open above the lower hall.
export function kWallView(drawn, rise) {
  const inner = (p) =>
    p[0] >= -4.01 && p[0] <= 7.53 && p[1] >= 59.18 && p[1] < 68.37;
  const low = (w) => inner(w.a) && inner(w.b);
  const y = -k.fraction * rise;
  const height = (d) => (low(d) ? { ...d, baseY: y } : d);
  return {
    walls: drawn.walls.flatMap((w) => {
      if (!w.a || !w.b) return [w];
      const [a, b] = [w.a, w.b],
        max = Math.max(a[1], b[1]),
        min = Math.min(a[1], b[1]);
      if (min > 58.04 && max < 59.37 && (inMouth(a) || inMouth(b))) return [];
      if (
        min > 58.04 &&
        max < 58.26 &&
        Math.min(Math.abs(a[0]), Math.abs(b[0])) < 4.2
      )
        return [];
      if (!low(w)) return [w];
      if (min < k.apron && max > k.apron) {
        const f = (k.apron - a[1]) / (b[1] - a[1]);
        const p = [a[0] + f * (b[0] - a[0]), k.apron];
        return [{ ...w, baseY: y, ...(a[1] > k.apron ? { b: p } : { a: p }) }];
      }
      const turnstiles =
        min > 65.07 && max < 65.1 && a[0] >= -1.12 && b[0] <= 4.6;
      const glazing =
        min > 68.19 && max < 68.22 && a[0] >= -1.12 && b[0] <= 4.6;
      return [{ ...height(w), kSill: turnstiles || glazing }];
    }),
    doors: drawn.doors.map((d) => (d.a && d.b ? height(d) : d)),
  };
}

// Ascending arrows on the treads. A break at the centre avoids
// confusing the gallery direction with the flanking descents.
export function kPlan(floor) {
  if (!floor.kVestibule) return;
  const rows = approachPlan(floor);
  const line = (x, a, X, b) => rows.push(x, 0.241, a, X, 0.241, b);
  for (const x of [k.left, k.right, ...(floor.level ? [k.center] : [])]) {
    const main = x === k.center;
    const head = main ? k.top + 0.23 : k.apron - 0.23;
    const dir = main ? -1 : 1;
    const base = main ? k.apron - 0.22 : floor.level ? 59.62 : k.bottom + 0.27;
    line(x, base, x, head);
    for (const sign of [-1, 1])
      line(x + sign * 0.285, head - dir * 0.51, x, head);
  }
  if (floor.level) {
    if (floor.kGallery)
      for (const { role, points, areaId } of kGalleryFixtures) {
        if (role === "rail" || !floor.polygons.some((p) => p.id === areaId))
          continue;
        points.forEach(([x, z], i) =>
          line(x, z, ...points[(i + 1) % points.length]),
        );
      }
    for (const [a, b] of kRails) {
      line(a, 57.82, b, 57.82);
      for (let x = a + 0.47; x < b; x += 1.17) line(x, 57.73, x, 57.91);
    }
    for (let i = 0; i < 16; i++) {
      const point = (j) => [
        1.67 + 0.78 * Math.cos((Math.PI * j) / 16),
        53.54 + 0.82 * Math.sin((Math.PI * j) / 16),
      ];
      line(...point(i), ...point(i + 1));
    }
  }
  return rows;
}

// Inverse of the projected pin in the cutaway. Intersect the actual
// intermediate landing and the slope of the central run, rather than a
// plane at the gallery's height. Rails and flanking stairs are then
// excluded by the normal location guard.
export function kRayHit(ray, atFloor, rise, floor) {
  const landing = approachHit(floor, ray, rise, atFloor);
  if (landing !== undefined) return landing;
  if (
    !atFloor ||
    !rise ||
    atFloor.z <= k.top ||
    Math.abs(atFloor.x - k.center) > 13 ||
    atFloor.z > 78
  )
    return atFloor;
  const half = k.fraction * rise;
  const gradient = half / (k.apron - k.top);
  for (const [normal, offset, accept] of [
    [
      [0, 1, gradient],
      -0.16 - gradient * k.top,
      (z) => z <= k.apron + 1e-6 && z >= k.top - 1e-6,
    ],
    [[0, 1, 0], half - 0.16, (z) => z >= k.apron - 1e-6],
  ]) {
    const p = ray.intersectPlane(
      new Plane(new Vector3(...normal), offset),
      new Vector3(),
    );
    if (p && inMouth([p.x, p.z]) && accept(p.z)) return p;
  }
  return kHeight([atFloor.x, atFloor.z]) ? null : atFloor;
}
export function kOffset(scene, p) {
  return !scene.plan &&
    scene.locationFloor?.kVestibule &&
    scene.locationFloor.level === 1
    ? kHeight(p, scene.locationFloor) * (scene.floorHeight || 3.6)
    : 0;
}
