import * as THREE from "three";
import { frameReturns } from "./frame-returns.js";
import { sharedDoorFrames } from "../data/shared-openings.js";

// These are cutaway presentation dimensions, never accessibility measurements.
// Door strokes in the survey SVG are symbols as short as 0.20 m. Expand them
// only into the two walls they terminate. The source centre, piers, junctions,
// room contours, pick surfaces, stair layouts and routing data are unchanged.
const jambOpening = 0.9;
// Half the rendered wall width plus 25 mm for the door reveal.
const pier = 0.1;
const ends = ["a", "b"];
const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pointKey = (p) => Math.round(p[0] * 1000) + ":" + Math.round(p[1] * 1000);

// These two entries are the broad half-flights on the photographed K plan.
// A changed source position falls back to the regular door presentation.
export function kLanding(door) {
  const z =
    door.id === "v-86-floor1-door-20"
      ? 23.6205
      : door.id === "v-86-floor1-door-33"
        ? 37.0206
        : null;
  return z !== null &&
    Math.abs((door.a[1] + door.b[1]) / 2 - z) < 0.02 &&
    Math.abs(door.a[0] - 25.73) < 0.02 &&
    Math.abs(door.b[0] - 25.73) < 0.02
    ? z
    : null;
}

export function isFramedDoor(door) {
  return (
    door.source === "source-svg-door-opening" ||
    door.source === "registered-plan-opening"
  );
}

export function indoorOpenings(walls, doors, floorId) {
  if (!doors.length || !walls.length) return { walls, doors };
  if (floorId) {
    ({ walls, doors } = frameReturns(walls, doors, floorId));
    doors = sharedDoorFrames(walls, doors);
  }
  const joints = new Map();
  for (let i = 0; i < walls.length; i++) {
    const wall = walls[i];
    if (!wall.a || !wall.b) continue;
    for (const end of ends) {
      const key = pointKey(wall[end]);
      // Skip corners and joins with any additional segment.
      joints.set(key, joints.has(key) ? null : { i, end });
    }
  }
  const doorEnds = new Set();
  for (const door of doors)
    for (const end of ends) if (door[end]) doorEnds.add(pointKey(door[end]));
  const cuts = new Map();
  const adjusted = doors.map((door) => {
    if (
      !isFramedDoor(door) ||
      door.cornerJamb ||
      door.cosmosDoor ||
      door.rFrame ||
      door.kClass ||
      door.tPair ||
      door.sLab ||
      door.printerLab ||
      door.oComputers ||
      door.oAnalysis ||
      door.catalysis ||
      door.oLab ||
      door.sharedOpeningIds ||
      !door.a ||
      !door.b
    )
      return door;
    const length = span(door.a, door.b);
    const opening =
      floorId === "v-86-floor1" && kLanding(door) !== null ? 2.16 : jambOpening;
    if (!(length >= 0.15 && length < opening - 0.002)) return door;
    const dx = (door.b[0] - door.a[0]) / length;
    const dz = (door.b[1] - door.a[1]) / length;
    const matches = ends.map((end) => joints.get(pointKey(door[end])));
    let trim = (opening - length) * 0.5;
    for (let i = 0; i < 2; i++) {
      const target = matches[i];
      if (!target) return door;
      const wall = walls[target.i];
      if (
        wall.source !== "source-svg-boundary" ||
        wall.width ||
        wall.sourceWing !== door.sourceWing
      )
        return door;
      const start = wall[target.end],
        far = wall[target.end === "a" ? "b" : "a"];
      const available = span(start, far);
      if (!(available > pier) || span(start, door[ends[i]]) > 0.0008)
        return door;
      const alignment =
        ((far[0] - start[0]) * dx + (far[1] - start[1]) * dz) *
        (i === 0 ? -1 : 1);
      if (alignment < 0.999 * available) return door;
      // A wall shared by two openings keeps at least one full pier.
      trim = Math.min(
        trim,
        (available - pier) * (doorEnds.has(pointKey(far)) ? 0.5 : 1),
      );
    }
    if (trim < 0.001) return door;
    const adjusted = {
      ...door,
      a: [door.a[0] - trim * dx, door.a[1] - trim * dz],
      b: [door.b[0] + trim * dx, door.b[1] + trim * dz],
    };
    matches.forEach(({ i, end }, j) => {
      const cut = cuts.get(i) || { ...walls[i] };
      cut[end] = adjusted[ends[j]];
      cuts.set(i, cut);
    });
    return adjusted;
  });
  return {
    walls: cuts.size ? walls.map((w, i) => cuts.get(i) || w) : walls,
    doors: cuts.size ? adjusted : doors,
  };
}

// The SVG closes the entire entrance area with the exterior outline. Clip
// only its matched street face to let the confirmed porch meet the vestibule.
export function streetThreshold(floor, walls) {
  if (
    floor.id !== "s-20-floor1" ||
    !floor.polygons.some(
      (p) => p.id === "s-20--floor-0--11j" && p.kind === "entrance",
    )
  )
    return walls;
  return walls.flatMap((w) => {
    if (
      w.source !== "source-svg-boundary" ||
      span(w.a, [-51.197, 21.832]) > 0.01 ||
      span(w.b, [-47.016, 21.865]) > 0.01
    )
      return [w];
    const point = (distance) => [
      w.a[0] + distance,
      w.a[1] + ((w.b[1] - w.a[1]) * distance) / (w.b[0] - w.a[0]),
    ];
    return [
      { ...w, b: point(0.71) },
      { ...w, a: point(3.47) },
    ];
  });
}

export const cutawayThickness = (wall, fallback = 0.2) =>
  wall.width ||
  (wall.source === "source-svg-boundary" ? Math.min(0.15, fallback) : fallback);

// A low, fixed eye-line keeps the walking strip readable. Apply the route
// height to the group transform on every visit, even for cached floor views.
export function setWalkwayHeight(objects, routing) {
  for (const mesh of objects || []) {
    if (!mesh.userData?.cutaway) continue;
    const factor = routing ? 0.64 : 1;
    mesh.scale.y = factor;
    mesh.position.y = (mesh.userData.cutawayBase ?? 0.13) * (1 - factor);
  }
}

// Subtle ambient shading along walls and a pale cut surface. Shared unit
// geometry costs the same number of draw calls as the flat-colour boxes.
export function cutawayBox() {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const position = box.getAttribute("position");
  const normal = box.getAttribute("normal");
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const s = normal.getY(i) > 0.9 ? 1 : position.getY(i) > 0 ? 0.93 : 0.61;
    colors.push(s, s, s);
  }
  box.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return box;
}

export function wallContactShade(walls, thickness) {
  if (!walls.length) return null;
  const plane = new THREE.PlaneGeometry(1, 1, 1, 2).rotateX(-Math.PI / 2);
  const color = [];
  const xyz = plane.getAttribute("position");
  for (let i = 0; i < xyz.count; i++)
    color.push(1, 1, 1, Math.abs(xyz.getZ(i)) < 0.1 ? 0.25 : 0);
  plane.setAttribute("color", new THREE.Float32BufferAttribute(color, 4));
  const mat = new THREE.MeshBasicMaterial({
    color: 0x344962,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.userData.darkColor = 0x081223;
  const mesh = new THREE.InstancedMesh(plane, mat, walls.length);
  const dummy = new THREE.Object3D();
  walls.forEach((wall, i) => {
    const { a, b } = wall;
    dummy.position.set(
      (a[0] + b[0]) / 2,
      0.139 + (wall.baseY || 0),
      (a[1] + b[1]) / 2,
    );
    dummy.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    dummy.scale.set(span(a, b), 1, cutawayThickness(wall, thickness) + 0.54);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.name = "Мягкая тень вдоль стен";
  mesh.computeBoundingSphere();
  return mesh;
}
