import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRouteGuidance } from "./route-guidance.js";
import { roundWalkingRoute } from "./route-rounding.js";
import { lowerHallUnderpass } from "../data/grand-stair.js";
import { iStairUnderpass } from "../data/i-main-stair.js";

const isPoint = (p) =>
  Array.isArray(p) && p.length >= 2 && p.slice(0, 2).every(Number.isFinite);

// Keep each source segment separate: merging by floor would draw a false
// shortcut when a route visits the same floor more than once.
export function visibleRouteSegments(route, floorId, exclude = null) {
  return (route?.segments || [])
    .map((segment, sourceSegmentIndex) => ({ ...segment, sourceSegmentIndex }))
    .filter(
      (segment) =>
        segment.floorId === floorId &&
        Array.isArray(segment.points) &&
        segment.points.every(isPoint) &&
        !exclude?.(segment.points[0]),
    )
    .map((segment) => {
      const keep = segment.points.map(
        (p, i, points) =>
          !i ||
          Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-6,
      );
      return {
        ...segment,
        points: segment.points.filter((_, i) => keep[i]),
        ...(segment.nodes?.length === segment.points.length
          ? { nodes: segment.nodes.filter((_, i) => keep[i]) }
          : {}),
      };
    })
    .filter((segment) => segment.points.length > 0);
}

const routeLineDistances = new WeakMap();

function lineDistances(points) {
  let distances = routeLineDistances.get(points);
  if (distances) return distances;
  distances = [0];
  for (let i = 1; i < points.length; i++)
    distances.push(
      distances[i - 1] +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    );
  routeLineDistances.set(points, distances);
  return distances;
}

export function nearestRouteLinePosition(points, point, expectedDistance) {
  const distances = lineDistances(points);
  let best = null;
  // Rounded corners may shift the visible line by at most 0.75 map units.
  let bestScore = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [nextX, nextZ] = points[i];
    const dx = nextX - x;
    const dz = nextZ - z;
    const squaredLength = dx * dx + dz * dz;
    if (!squaredLength) continue;
    const t = Math.max(
      0,
      Math.min(1, ((point[0] - x) * dx + (point[1] - z) * dz) / squaredLength),
    );
    const candidate = [x + t * dx, z + t * dz];
    const squaredError =
      (candidate[0] - point[0]) ** 2 + (candidate[1] - point[1]) ** 2;
    if (squaredError >= 0.75 ** 2) continue;
    const distance = THREE.MathUtils.lerp(distances[i - 1], distances[i], t);
    // Prefer the right visit where a route crosses its own geometry.
    const score =
      squaredError +
      (Number.isFinite(expectedDistance)
        ? Math.min(20, Math.abs(distance - expectedDistance)) * 0.01
        : 0);
    if (score < bestScore) {
      best = { point: candidate, distance };
      bestScore = score;
    }
  }
  return best;
}

export function routeLinePointAtDistance(points, distance) {
  const distances = lineDistances(points);
  let left = 0,
    right = points.length - 1;
  while (right - left > 1) {
    const middle = Math.floor((left + right) / 2);
    if (distances[middle] < distance) left = middle;
    else right = middle;
  }
  const length = distances[right] - distances[left];
  const t = length
    ? THREE.MathUtils.clamp((distance - distances[left]) / length, 0, 1)
    : 0;
  return [
    THREE.MathUtils.lerp(points[left][0], points[right][0], t),
    THREE.MathUtils.lerp(points[left][1], points[right][1], t),
  ];
}

export function routeBounds(route, floorId, margin = 3, exclude = null) {
  const points = visibleRouteSegments(route, floorId, exclude).flatMap(
    (s) => s.points,
  );
  if (!points.length) return null;
  return [
    Math.min(...points.map((p) => p[0])) - margin,
    Math.min(...points.map((p) => p[1])) - margin,
    Math.max(...points.map((p) => p[0])) + margin,
    Math.max(...points.map((p) => p[1])) + margin,
  ];
}

export function routeArrowAnchors(points, spacing = 3) {
  const distances = lineDistances(points);
  const length = distances.at(-1);
  if (length < 1e-6 || !Number.isFinite(spacing) || spacing <= 0) return [];
  const count = Math.max(1, Math.round(length / spacing));
  let segmentEnd = 1;
  return Array.from({ length: count }, (_, index) => {
    const distance = ((index + 0.5) * length) / count;
    while (distances[segmentEnd] <= distance) segmentEnd++;
    const [x, z] = points[segmentEnd - 1];
    const [endX, endZ] = points[segmentEnd];
    const dx = endX - x;
    const dz = endZ - z;
    const t =
      (distance - distances[segmentEnd - 1]) /
      (distances[segmentEnd] - distances[segmentEnd - 1]);
    return {
      point: [x + t * dx, z + t * dz],
      angle: -Math.atan2(dz, dx),
      distance,
    };
  });
}

const ROUTE_ARROW_SIZE = 16;
const ROUTE_ACTIVE_ARROW_SIZE = 22;
const ROUTE_ARROW_SPACING = 44;
const ROUTE_CHECKPOINT_SPACING = 26;
const ROUTE_WAYPOINT_SPACING = 23;
const ROUTE_ARROW_HEIGHT = 0.37;
export const ROUTE_WAYPOINT_HEIGHT = 0.38;
const ROUTE_CUE_FLOOR_CLEARANCE = 0.18;

function createRouteArrows(count, visibility, dark, highlight = false) {
  const chevron = new THREE.Shape()
    .moveTo(-0.2, -0.19)
    .lineTo(-0.05, -0.19)
    .lineTo(0.2, 0)
    .lineTo(-0.05, 0.19)
    .lineTo(-0.2, 0.19)
    .lineTo(0.05, 0)
    .closePath();
  const shapes = [
    [new THREE.RingGeometry(0.39, 0.5, 24), 0xffffff],
    [
      new THREE.CircleGeometry(0.39, 24),
      highlight ? 0xa34b08 : dark ? 0x234c94 : 0x174998,
    ],
    [new THREE.ShapeGeometry(chevron).translate(0, 0, 0.01), 0xffffff],
  ];
  for (const [geometry, hex] of shapes) {
    const color = new THREE.Color(hex);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  const geometry = mergeGeometries(shapes.map(([shape]) => shape));
  for (const [shape] of shapes) shape.dispose();
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    ...visibility,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = highlight ? "Selected route step" : "Route direction markers";
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = highlight ? 15 : 10;
  return mesh;
}

export function createRouteLayer(
  route,
  floorId,
  {
    dark = false,
    stairPaths = [],
    overlay = false,
    overlayEndpoints = false,
    showUnderpass = false,
    floorRise = 0,
    floor = null,
    protectedAreaIds = [],
    protectedRegions = [],
    exclude = null,
  } = {},
) {
  const group = new THREE.Group();
  group.name = "Verified route · active level";
  const materials = [],
    markers = [],
    arrows = [],
    labels = [];
  const segments = visibleRouteSegments(route, floorId, exclude);
  // Guidance and tracking use straightened points directly. Applying a
  // second fillet here would move the displayed route away from both.
  const paths = segments.map((segment) =>
    segment.straightened || segment.nodes?.some((n) => n.stairFraction != null)
      ? { ...segment, roundedCorners: 0 }
      : roundWalkingRoute(
          segment,
          route,
          floor,
          protectedAreaIds,
          protectedRegions,
        ),
  );
  group.userData.roundedRouteCorners = paths.reduce(
    (total, segment) => total + segment.roundedCorners,
    0,
  );
  const blue = dark ? 0x75a8ff : 0x246bfd;
  // A pale gray fill disappears into the floor and leaves only two dark edges.
  // Keep the passed path visibly filled in both map themes.
  const traveled = 0x4b5563;
  const nextColor = dark ? 0xffca72 : 0xb0600e;
  const legs = new Map(),
    checkpoints = [];
  // In the stacked cutaway, transparent slabs are drawn after opaque objects.
  // Put the entire route in their queue with a later render order so the path
  // remains legible through upper floors without moving its real geometry.
  const visibility = {
    transparent: overlay,
    depthTest: !overlay,
    depthWrite: false,
  };

  // A local run of steps can belong to a single plan. Keep progress in
  // planar distances but lift the line, its moving split and its arrows.
  const slopes = [];
  if (floorRise)
    for (const { nodes, points } of paths) {
      if (nodes?.length !== points.length) continue;
      for (let i = 1; i < points.length; i++) {
        const a = nodes[i - 1],
          b = nodes[i];
        if (!a.stairFraction && !b.stairFraction) continue;
        const [x, z] = points[i - 1],
          dx = points[i][0] - x,
          dz = points[i][1] - z;
        const length2 = dx * dx + dz * dz;
        if (length2 < 1e-10) continue;
        slopes.push({
          x,
          z,
          dx,
          dz,
          length2,
          from: a.stairFraction || 0,
          to: b.stairFraction || 0,
        });
      }
    }
  function offsetAt([x, z]) {
    for (const s of slopes) {
      const t = ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.length2;
      if (
        t < -0.00001 ||
        t > 1.00001 ||
        Math.hypot(s.x + t * s.dx - x, s.z + t * s.dz - z) > 0.0001
      )
        continue;
      return THREE.MathUtils.lerp(s.from, s.to, t) * floorRise + 0.1;
    }
    return 0;
  }
  function lineGeometry(points, elevation) {
    return new LineGeometry().setPositions(
      points.flatMap((point) => [
        point[0],
        elevation + offsetAt(point),
        point[1],
      ]),
    );
  }
  function line(points, color, linewidth, elevation, order, covered = false) {
    const geometry = lineGeometry(points, elevation);
    const material = new LineMaterial({
      color,
      linewidth,
      worldUnits: false,
      alphaToCoverage: true,
      ...visibility,
      ...(covered && {
        depthFunc: THREE.GreaterDepth,
        dashed: true,
        dashSize: 0.45,
        gapSize: 0.26,
      }),
      toneMapped: false,
    });
    const object = new Line2(geometry, material);
    object.computeLineDistances();
    object.renderOrder = order;
    object.frustumCulled = false;
    materials.push(material);
    group.add(object);
    return object;
  }
  for (const segment of paths) {
    if (segment.points.length < 2) continue;
    line(segment.points, dark ? 0x182a49 : 0xffffff, 12, 0.29, 8);
    const stroke = line(segment.points, blue, 7, 0.31, 9);
    stroke.name = "Route path";
    const leg = {
      points: segment.points,
      distances: lineDistances(segment.points),
      rounded: segment.roundedCorners > 0,
      stroke,
      arrows: route?.hasCheckpoints ? [] : routeArrowAnchors(segment.points),
      traveledDistance: 0,
    };
    // Only the pixels hidden by the landing need a dotted continuation.
    // The usual depth test still hides routes behind all other walls.
    const i =
      showUnderpass && !overlay
        ? Math.max(iStairUnderpass(segment), lowerHallUnderpass(segment))
        : -1;
    if (i >= 0) {
      const points = segment.points.slice(i, i + 2);
      line(points, dark ? 0x182a49 : 0xffffff, 8, 0.31, 8, true);
      const through = line(points, blue, 5, 0.31, 9, true);
      through.name = "Under landing";
      leg.underpass = {
        start: leg.distances[i],
        points,
        distances: lineDistances(points),
        stroke: through,
        arrows: [],
        traveledDistance: 0,
      };
    }
    legs.set(segment.sourceSegmentIndex, leg);
  }
  for (const path of stairPaths) {
    if (exclude?.(path.sourcePoint)) continue;
    // Д's rear landing is hidden behind two solid shafts from the
    // corridor. Keep the obscured part legible without painting a solid
    // line straight across the two closed fronts.
    const behind = overlay && path.behindCore;
    const strokes = [
      [dark ? 0x182a49 : 0xffffff, 11, 11],
      [blue, 6, 12],
    ];
    if (behind) strokes.push([blue, 4, 12, true]);
    for (const [color, linewidth, order, occluded] of strokes) {
      const geometry = new LineGeometry();
      geometry.setPositions(path.points.flat());
      const material = new LineMaterial({
        color,
        linewidth,
        worldUnits: false,
        alphaToCoverage: true,
        ...visibility,
        ...(behind && { depthTest: true }),
        ...(occluded && {
          depthFunc: THREE.GreaterDepth,
          dashed: true,
          dashSize: 0.31,
          gapSize: 0.23,
        }),
        toneMapped: false,
      });
      const object = new Line2(geometry, material);
      object.computeLineDistances();
      object.renderOrder = order;
      object.userData.stairPath = path.status;
      object.userData.sourceEdgeId = path.sourceEdgeId;
      group.add(object);
      materials.push(material);
    }
    // Source graph anchors and photo meshes have independent approximate
    // placement. Show that small connection explicitly as schematic.
    const anchor = [path.sourcePoint[0], 0.32, path.sourcePoint[1]];
    const end = path.anchorAtEnd ? path.points.at(-1) : path.points[0];
    if (Math.hypot(anchor[0] - end[0], anchor[2] - end[2]) > 0.1) {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...anchor),
        new THREE.Vector3(...end),
      ]);
      const dashed = new THREE.Line(
        geometry,
        new THREE.LineDashedMaterial({
          color: blue,
          dashSize: 0.3,
          gapSize: 0.2,
          toneMapped: false,
          ...visibility,
        }),
      );
      dashed.computeLineDistances();
      dashed.renderOrder = 12;
      dashed.userData.status = "source-to-photo-placement-approximate";
      group.add(dashed);
    }
  }
  function marker(point, type, label, checkpoint) {
    if (!isPoint(point) || exclude?.(point)) return;
    const object = new THREE.Group();
    object.position.set(point[0], ROUTE_WAYPOINT_HEIGHT, point[1]);
    const turn = type === "turn";
    // Endpoints are screen-facing pins. A wall at the door should not
    // slice them in half. Keep the actual walking line depth-tested.
    const pinVisibility =
      overlayEndpoints && (type === "start" || type === "end")
        ? { transparent: true, depthTest: false, depthWrite: false }
        : visibility;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(turn ? 0.35 : 0.7, turn ? 0.6 : 1, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        toneMapped: false,
        ...pinVisibility,
      }),
    );
    ring.renderOrder = 13;
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(turn ? 0.36 : 0.71, 24),
      new THREE.MeshBasicMaterial({
        color: type === "start" ? 0x172b4d : blue,
        side: THREE.DoubleSide,
        toneMapped: false,
        ...pinVisibility,
      }),
    );
    dot.renderOrder = 14;
    dot.position.z = 0.005;
    object.add(ring, dot);
    object.userData.routeMarker = type;
    object.userData.routePoint = point;
    object.userData.routeOffset = offsetAt(point);
    group.add(object);
    markers.push(object);
    if (label) labels.push({ point, text: label, type });
    if (checkpoint) {
      checkpoints.push({ ...checkpoint, object, ring, dot });
      object.userData.routeCheckpoint = checkpoint.stepIndex;
    }
  }
  const guide = createRouteGuidance(route);
  const transitionCheckpoints = new Map();
  const arrivalCheckpoints = new Map();
  let startCheckpoint, endCheckpoint;
  for (const anchor of guide.anchors) {
    const step = route.steps[anchor.stepIndex];
    const section = guide.sections[anchor.sectionIndex];
    if (section.floorId !== floorId || exclude?.(step.position)) continue;
    const leg = legs.get(section.sourceSegmentIndex);
    const estimatedDistance = leg
      ? (anchor.distance / section.length) * leg.distances.at(-1)
      : 0;
    const projection =
      leg && (leg.rounded || !route.hasCheckpoints)
        ? nearestRouteLinePosition(leg.points, step.position, estimatedDistance)
        : null;
    const checkpoint = {
      sourceSegmentIndex: section.sourceSegmentIndex,
      stepIndex: anchor.stepIndex,
      distance: projection?.distance ?? estimatedDistance,
    };
    if (step.kind === "arrive" || step.kind === "manual-entry")
      endCheckpoint = checkpoint;
    else if (step.targetFloorId && section.transition)
      transitionCheckpoints.set(section.transition, checkpoint);
    else if (route.hasCheckpoints && step.kind === "start")
      startCheckpoint = checkpoint;
    else if (route.hasCheckpoints) {
      const incoming = guide.sections[anchor.sectionIndex - 1]?.transition;
      if (anchor.distance < 0.001 && incoming?.toFloorId === floorId) {
        arrivalCheckpoints.set(incoming, checkpoint);
      } else if (leg) {
        const point =
          projection?.point ||
          routeLinePointAtDistance(leg.points, checkpoint.distance);
        const length = leg.distances.at(-1);
        const before = routeLinePointAtDistance(
          leg.points,
          Math.min(checkpoint.distance, Math.max(0, length - 0.15)),
        );
        const after = routeLinePointAtDistance(
          leg.points,
          checkpoint.distance + 0.15,
        );
        const angle = -Math.atan2(after[1] - before[1], after[0] - before[0]);
        leg.arrows.push({ ...checkpoint, point, angle });
      }
    } else if (step.kind === "turn" && projection && !overlay)
      marker(projection.point, "turn", null, checkpoint);
  }
  const sameEndpoints =
    guide.sections.length === 1 &&
    guide.sections[0].length < 0.001 &&
    route?.start?.floorId === route?.end?.floorId &&
    isPoint(route?.start?.point) &&
    isPoint(route?.end?.point) &&
    Math.hypot(
      route.start.point[0] - route.end.point[0],
      route.start.point[1] - route.end.point[1],
    ) < 0.001;
  // On a through stair the arrival, start and next ascent can occupy the
  // very same landing. Keep each checkpoint, but only label the next action.
  const samePoint = (a, b) =>
    isPoint(a) && isPoint(b) && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.001;
  const departsHere = (p) =>
    (route?.schematic || route?.start?.endpointKind === "stairs") &&
    route.transitions.some(
      (t) => t.fromFloorId === floorId && samePoint(t.point, p),
    );
  if (route?.start?.floorId === floorId && !(sameEndpoints && endCheckpoint))
    marker(
      route.start.point,
      "start",
      departsHere(route.start.point)
        ? null
        : route.schematic && route.firstLeg
          ? `Старт · ${route.firstLeg.viaLabel}`
          : "Старт",
      startCheckpoint,
    );
  if (route?.end?.floorId === floorId)
    marker(
      route.end.point,
      "end",
      route.commonLabel ||
        (route.lastLeg?.kind === "schematic-landmark"
          ? `Ориентир · ${route.lastLeg.viaLabel}`
          : route.end.label || "Назначение"),
      endCheckpoint,
    );
  for (const transition of route?.transitions || []) {
    if (transition.fromFloorId === floorId)
      marker(
        transition.point,
        "transition",
        transition.mapLabel || transition.label || "Переход на другой этаж",
        transitionCheckpoints.get(transition),
      );
    if (transition.toFloorId === floorId)
      marker(
        transition.targetPoint,
        "arrival",
        departsHere(transition.targetPoint) ||
          ((route.schematic || route.end?.endpointKind === "stairs") &&
            route.end?.floorId === floorId &&
            samePoint(transition.targetPoint, route.end.point))
          ? null
          : transition.arrivalLabel || "Продолжение маршрута",
        arrivalCheckpoints.get(transition),
      );
  }
  for (const step of route?.steps || []) {
    const link = step.wingPassage;
    if (link && step.floorId === floorId && !exclude?.(link.point))
      labels.push({ point: link.point, text: link.label, type: "passage" });
  }
  if (
    route?.passage?.floorId === floorId &&
    route?.passage &&
    !exclude?.(route.passage.point)
  )
    labels.push({
      point: route.passage.point,
      text: "Переход А–Б",
      type: "passage",
    });
  for (const leg of legs.values()) arrows.push(...leg.arrows);
  if (slopes.length)
    for (const arrow of arrows) arrow.offsetY = offsetAt(arrow.point);
  const candidates = [
    ...checkpoints,
    ...arrows.filter((arrow) => arrow.stepIndex != null),
  ].sort((a, b) => a.stepIndex - b.stepIndex);
  const arrowMesh = arrows.length
    ? createRouteArrows(arrows.length, visibility, dark)
    : null;
  const activeArrowMesh =
    arrows.length && route?.hasCheckpoints
      ? createRouteArrows(1, visibility, dark, true)
      : null;
  if (arrowMesh) group.add(arrowMesh);
  if (activeArrowMesh) group.add(activeArrowMesh);

  function paintLeg(leg, distance) {
    if (leg.traveledDistance === distance) return false;
    leg.traveledDistance = distance;
    if (leg.underpass) {
      const covered = leg.underpass;
      paintLeg(
        covered,
        THREE.MathUtils.clamp(
          distance - covered.start,
          0,
          covered.distances.at(-1),
        ),
      );
    }
    const { dashed, linewidth } = leg.stroke.material;
    const length = leg.distances.at(-1);
    const full = distance >= length;
    leg.stroke.material.color.setHex(full ? traveled : blue);
    let remaining = leg.points;
    if (distance > 0 && !full) {
      const end = leg.distances.findIndex((item) => item >= distance);
      const split = routeLinePointAtDistance(leg.points, distance);
      const prefix = [...leg.points.slice(0, end), split];
      // The gray and blue strokes share one outline, but never cover the same
      // route section. Keeping both fills at the same height also prevents a
      // sideways blue fringe when the camera is close to the floor.
      remaining = [
        split,
        ...leg.points.slice(leg.distances[end] === distance ? end + 1 : end),
      ];
      if (!leg.traveledStroke) {
        leg.traveledStroke = line(prefix, traveled, linewidth, 0.31, 9, dashed);
        leg.traveledStroke.name = dashed
          ? "Traveled under landing"
          : "Traveled route";
      } else {
        leg.traveledStroke.geometry.dispose();
        leg.traveledStroke.geometry = lineGeometry(prefix, 0.31);
        if (dashed) leg.traveledStroke.computeLineDistances();
      }
    }
    leg.stroke.geometry.dispose();
    leg.stroke.geometry = lineGeometry(remaining, 0.31);
    if (dashed) {
      leg.stroke.computeLineDistances();
      leg.stroke.material.dashOffset = full ? 0 : distance;
    }
    if (leg.traveledStroke) leg.traveledStroke.visible = distance > 0 && !full;
    for (const arrow of leg.arrows) arrow.passed = arrow.distance <= distance;
    return true;
  }

  function setProgress(sample, selection) {
    const sourceIndex = sample?.sourceSegmentIndex;
    const currentLeg = legs.get(sourceIndex);
    const projection =
      currentLeg && isPoint(sample?.position)
        ? nearestRouteLinePosition(
            currentLeg.points,
            sample.position,
            (sample.distance / sample.length) * currentLeg.distances.at(-1),
          )
        : null;
    const currentDistance =
      projection?.distance ?? currentLeg?.traveledDistance ?? 0;
    let changed = false;
    for (const [index, leg] of legs) {
      const distance =
        index < sourceIndex
          ? leg.distances.at(-1)
          : index === sourceIndex
            ? currentDistance
            : 0;
      changed = paintLeg(leg, distance) || changed;
    }
    const selectedSource = selection?.sourceSegmentIndex ?? sourceIndex;
    const selectedStep = selection?.nextStepIndex ?? sample?.nextStepIndex;
    const next =
      candidates.find(
        (point) =>
          point.sourceSegmentIndex === selectedSource &&
          point.stepIndex === selectedStep,
      ) ||
      candidates.find(
        (point) =>
          point.sourceSegmentIndex === sourceIndex &&
          point.distance > currentDistance + 0.1,
      );
    for (const checkpoint of candidates) {
      const { object, ring, dot } = checkpoint;
      const status =
        checkpoint === next
          ? "next"
          : checkpoint.sourceSegmentIndex < sourceIndex ||
              (checkpoint.sourceSegmentIndex === sourceIndex &&
                checkpoint.distance <= currentDistance)
            ? "passed"
            : "remaining";
      if (!object) {
        if (checkpoint.progress !== status) changed = true;
        checkpoint.progress = status;
        continue;
      }
      if (object.userData.routeProgress === status) continue;
      object.userData.routeProgress = status;
      dot.material.color.setHex(
        status === "next" ? nextColor : status === "passed" ? traveled : blue,
      );
      ring.scale.setScalar(status === "next" ? 1.2 : 1);
      changed = true;
    }
    return changed;
  }
  return {
    group,
    materials,
    markers,
    arrows,
    arrowMesh,
    activeArrowMesh,
    labels,
    paths,
    setProgress,
  };
}

export function updateRouteCues(layers, camera, width, height) {
  if (!width || !height || !layers.length) return;
  const cameraRotation = camera.getWorldQuaternion(new THREE.Quaternion());
  const cameraPosition = camera.getWorldPosition(new THREE.Vector3());
  const forward = camera.getWorldDirection(new THREE.Vector3());
  const cameraPlaneVertical = camera.isOrthographicCamera
    ? 0
    : Math.hypot(
        camera.matrixWorld.elements[1],
        camera.matrixWorld.elements[5],
      );
  const relative = new THREE.Vector3();
  const unitsPerPixel = (point) =>
    camera.isOrthographicCamera
      ? (camera.top - camera.bottom) / (camera.zoom * height)
      : (2 *
          Math.max(0.1, relative.copy(point).sub(cameraPosition).dot(forward)) *
          Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) /
        (camera.zoom * height);
  const worldPosition = new THREE.Vector3();
  const position = new THREE.Vector3();
  const floorClearScale = (units, radius, toLocal) => {
    const extentBelowCenter = units * radius * cameraPlaneVertical;
    const lift = ROUTE_CUE_FLOOR_CLEARANCE + extentBelowCenter - position.y;
    if (lift <= 0 || cameraPosition.y <= worldPosition.y) return units;
    // Move the billboard along its sightline and shrink it proportionally.
    // Its bottom clears the floor while its projected center stays on the path.
    const fraction = Math.min(
      0.025,
      lift / (cameraPosition.y - worldPosition.y + extentBelowCenter),
    );
    position
      .copy(worldPosition)
      .lerp(cameraPosition, fraction)
      .applyMatrix4(toLocal);
    return units * (1 - fraction);
  };
  const projected = new THREE.Vector3();
  const screen = new THREE.Vector2();
  const project = (point) => {
    projected.copy(point).project(camera);
    screen.set(
      ((projected.x + 1) * width) / 2,
      ((projected.y + 1) * height) / 2,
    );
  };
  const inViewport = (margin) =>
    Math.abs(projected.z) < 1 &&
    screen.x >= margin &&
    screen.y >= margin &&
    screen.x <= width - margin &&
    screen.y <= height - margin;
  const near = (placed, spacing) =>
    placed.some((point) => point.distanceToSquared(screen) < spacing ** 2);

  const placements = layers.map((layer) => {
    const facingCamera = layer.group
      .getWorldQuaternion(new THREE.Quaternion())
      .invert()
      .multiply(cameraRotation);
    return {
      layer,
      facingCamera,
      toLocal: new THREE.Matrix4().copy(layer.group.matrixWorld).invert(),
    };
  });
  const waypoints = [];
  const turns = [];
  for (const { layer, facingCamera, toLocal } of placements) {
    for (const material of layer.materials)
      material.resolution.set(width, height);
    for (const marker of layer.markers) {
      const [x, z] = marker.userData.routePoint;
      const turn = marker.userData.routeMarker === "turn";
      const next = marker.userData.routeProgress === "next";
      position.set(
        x,
        ROUTE_WAYPOINT_HEIGHT + (marker.userData.routeOffset || 0),
        z,
      );
      worldPosition.copy(position).applyMatrix4(layer.group.matrixWorld);
      const radius = (turn ? 6 : 10) * (next ? 1.2 : 1);
      marker.quaternion.copy(facingCamera);
      marker.scale.setScalar(
        floorClearScale(unitsPerPixel(worldPosition), radius, toLocal) * 10,
      );
      marker.position.copy(position);
      project(worldPosition);
      const ordinaryTurn = turn && !next;
      const onScreen = inViewport(0);
      marker.visible = !ordinaryTurn;
      if (!onScreen) continue;
      if (ordinaryTurn) turns.push({ marker, point: screen.clone() });
      else waypoints.push(screen.clone());
    }
  }
  for (const { marker, point } of turns) {
    screen.copy(point);
    if (near(waypoints, ROUTE_WAYPOINT_SPACING)) continue;
    marker.visible = true;
    waypoints.push(point);
  }

  const placed = [];
  const direction = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 0, 1);
  const rotation = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  function placeArrows({ layer, facingCamera, toLocal }, active) {
    const { arrowMesh, activeArrowMesh, arrows, group } = layer;
    const mesh = active ? activeArrowMesh : arrowMesh;
    if (!mesh) return;
    const size = active ? ROUTE_ACTIVE_ARROW_SIZE : ROUTE_ARROW_SIZE;
    const spacing = activeArrowMesh
      ? ROUTE_CHECKPOINT_SPACING
      : ROUTE_ARROW_SPACING;
    let count = 0;
    for (const arrow of arrows) {
      if ((arrow.progress === "next") !== active || (!active && arrow.passed))
        continue;
      position.set(
        arrow.point[0],
        ROUTE_ARROW_HEIGHT + (arrow.offsetY || 0),
        arrow.point[1],
      );
      worldPosition.copy(position).applyMatrix4(group.matrixWorld);
      project(worldPosition);
      if (!inViewport(active ? 0 : size / 2)) continue;
      if (
        !active &&
        (near(waypoints, ROUTE_WAYPOINT_SPACING) || near(placed, spacing))
      )
        continue;
      const units = unitsPerPixel(worldPosition);
      direction
        .set(Math.cos(arrow.angle), 0, -Math.sin(arrow.angle))
        .transformDirection(group.matrixWorld)
        .multiplyScalar(units * 8)
        .add(worldPosition)
        .project(camera);
      const dx = (direction.x - projected.x) * width;
      const dy = (direction.y - projected.y) * height;
      if (!active && Math.hypot(dx, dy) < 1) continue;
      rotation
        .setFromAxisAngle(axis, Math.atan2(dy, dx))
        .premultiply(facingCamera);
      scale.setScalar(floorClearScale(units, size / 2, toLocal) * size);
      mesh.setMatrixAt(count++, matrix.compose(position, rotation, scale));
      placed.push(screen.clone());
    }
    mesh.count = count;
    if (count) mesh.instanceMatrix.needsUpdate = true;
  }
  for (const placement of placements) placeArrows(placement, true);
  for (const placement of placements) placeArrows(placement, false);
}

export function disposeRouteLayer(layer) {
  if (!layer) return;
  layer.arrowMesh?.dispose();
  layer.activeArrowMesh?.dispose();
  layer.group.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [].concat(object.material || [])) material.dispose();
  });
  layer.group.removeFromParent();
  layer.group.clear();
}

export function createSchematicConnection(points, dark = false) {
  const group = new THREE.Group();
  const geometry = new LineGeometry();
  geometry.setPositions(points.flat());
  const material = new LineMaterial({
    color: dark ? 0x9dc0ff : 0x246bfd,
    linewidth: 3,
    worldUnits: false,
    dashed: true,
    dashSize: 0.65,
    gapSize: 0.4,
    transparent: true,
    opacity: 0.72,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const line = new Line2(geometry, material);
  line.computeLineDistances();
  line.renderOrder = 12;
  line.userData.status = "source-stair-placement-approximate";
  group.add(line);
  return { group, materials: [material], arrows: [], markers: [], labels: [] };
}
