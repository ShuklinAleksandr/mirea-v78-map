// Route preview follows only one original horizontal segment at a time.
// A floor/stair boundary is a manual hand-off, never an interpolated shortcut.
const EPSILON = 1e-7;
const isPoint = (point) =>
  Array.isArray(point) &&
  point.length >= 2 &&
  point.slice(0, 2).every(Number.isFinite);
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const cameraSections = new WeakMap();
const CHECKPOINT_MAX_GAP = 32;
const DIRECT_ROUTE_MIN_LENGTH_FOR_ARROW = 18;
const CLOSE_INSTRUCTION_DISTANCE = 1;

export function pointAlongRouteSection(section, requested) {
  const value = clamp(
    Number.isFinite(requested) ? requested : 0,
    0,
    section.length,
  );
  for (let i = 1; i < section.points.length; i++) {
    const length = section.distances[i] - section.distances[i - 1];
    if (length < EPSILON || value > section.distances[i] + EPSILON) continue;
    const a = section.points[i - 1],
      b = section.points[i];
    const t = clamp((value - section.distances[i - 1]) / length, 0, 1);
    return {
      position: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      heading: [(b[0] - a[0]) / length, (b[1] - a[1]) / length],
    };
  }
  return { position: [...section.points.at(-1)], heading: [1, 0] };
}

// Camera-only anticipation on one accepted horizontal path. The marker still
// follows the exact route line; this chord never becomes a walking shortcut.
export function sampleRouteCamera(points, requested, direction = 1) {
  if (!Array.isArray(points) || !Number.isFinite(requested)) return null;
  let section = cameraSections.get(points);
  if (!section) {
    if (points.length < 2 || !points.every(isPoint)) return null;
    const distances = [0];
    for (let i = 1; i < points.length; i++)
      distances.push(distances.at(-1) + distance(points[i - 1], points[i]));
    section = { points, distances, length: distances.at(-1) };
    cameraSections.set(points, section);
  }
  if (section.length < EPSILON) return null;
  const travelled = clamp(requested, 0, section.length);
  const sign = direction < 0 ? -1 : 1;
  let behind = pointAlongRouteSection(
    section,
    travelled - sign * 0.75,
  ).position;
  let ahead = pointAlongRouteSection(section, travelled + sign * 3).position;
  if (distance(behind, ahead) < 0.05) {
    // A tight hairpin can cancel the wider look-ahead chord.
    behind = pointAlongRouteSection(section, travelled - sign * 0.05).position;
    ahead = pointAlongRouteSection(section, travelled + sign * 0.05).position;
  }
  if (distance(behind, ahead) < EPSILON) return null;
  return {
    bearing: Math.atan2(behind[0] - ahead[0], behind[1] - ahead[1]),
    direction: sign,
  };
}

function nearestAnchor(section, point, minimum = 0) {
  const start = pointAlongRouteSection(section, minimum).position;
  if (!isPoint(point)) return { distance: minimum, error: 0 };
  let best = { distance: minimum, error: distance(start, point) };
  for (let i = 1; i < section.points.length; i++) {
    const a = section.points[i - 1],
      b = section.points[i];
    const length = section.distances[i] - section.distances[i - 1];
    if (length < EPSILON || section.distances[i] < minimum) continue;
    const t = clamp(
      ((point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1])) /
        length ** 2,
      Math.max(0, (minimum - section.distances[i - 1]) / length),
      1,
    );
    const projected = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const error = distance(projected, point);
    if (error < best.error)
      best = { distance: section.distances[i - 1] + t * length, error };
  }
  return best;
}

export function createRouteGuidance(route) {
  const sections = [];
  let nextTransitionIndex = 0;
  for (const [sourceSegmentIndex, segment] of (
    route?.segments || []
  ).entries()) {
    if (
      !segment.floorId ||
      !Array.isArray(segment.points) ||
      !segment.points.length ||
      !segment.points.every(isPoint)
    )
      continue;
    const points = segment.points
      .filter((point, i, all) => !i || distance(all[i - 1], point) > EPSILON)
      .map((point) => point.slice(0, 2));
    const distances = [0];
    for (let i = 1; i < points.length; i++)
      distances.push(distances.at(-1) + distance(points[i - 1], points[i]));
    const transitionIndex = (route.transitions || []).findIndex(
      (item, index) =>
        index >= nextTransitionIndex &&
        item.fromFloorId === segment.floorId &&
        isPoint(item.point) &&
        distance(item.point, points.at(-1)) < 0.001,
    );
    if (transitionIndex >= 0) nextTransitionIndex = transitionIndex + 1;
    sections.push({
      floorId: segment.floorId,
      sourceSegmentIndex,
      points,
      distances,
      length: distances.at(-1),
      transition: route.transitions?.[transitionIndex] || null,
    });
  }
  const anchors = [];
  let cursor = 0;
  for (const [stepIndex, step] of (route?.steps || []).entries()) {
    if (step.checkpoint) {
      const { sectionIndex, distance } = step.checkpoint;
      if (sections[sectionIndex]) {
        cursor = sectionIndex;
        anchors.push({ sectionIndex, distance, stepIndex });
        continue;
      }
    }
    if (stepIndex && route.steps[stepIndex - 1].targetFloorId)
      cursor = Math.min(cursor + 1, Math.max(0, sections.length - 1));
    let best = null;
    for (let i = cursor; i < sections.length; i++) {
      if (sections[i].floorId !== step.floorId) continue;
      const section = sections[i];
      const previous = anchors.at(-1);
      const minimum = previous?.sectionIndex === i ? previous.distance : 0;
      // Instructions are ordered along the walk. If a later turn shares an
      // earlier junction's coordinates, bind it to this visit. Stair hand-offs
      // and arrival belong to the end of their section even on a closed loop.
      const endpoint =
        isPoint(step.position) &&
        (step.targetFloorId ||
          ["arrive", "manual-entry"].includes(step.kind)) &&
        distance(step.position, section.points.at(-1)) < EPSILON;
      const anchor = endpoint
        ? { distance: section.length, error: 0 }
        : nearestAnchor(section, step.position, minimum);
      if (!best || anchor.error < best.error - EPSILON)
        best = { ...anchor, sectionIndex: i, stepIndex };
    }
    if (best) {
      cursor = best.sectionIndex;
      anchors.push(best);
    }
  }
  return { sections, anchors };
}

/** One ordered set of positions for the instruction controls, GPS and map. */
export function withRouteCheckpoints(route) {
  if (route?.hasCheckpoints || !route?.steps?.length) return route;
  const { sections, anchors } = createRouteGuidance(route);
  if (anchors.length !== route.steps.length) return route;

  const bySection = sections.map(() => []);
  for (const anchor of anchors) bySection[anchor.sectionIndex].push(anchor);
  const steps = [];
  for (const [sectionIndex, section] of sections.entries()) {
    const addStep = (step, distance) => {
      steps.push({
        ...step,
        floorId: section.floorId,
        position: pointAlongRouteSection(section, distance).position,
        checkpoint: { sectionIndex, distance },
      });
    };
    const local = [];
    for (const anchor of bySection[sectionIndex]) {
      const step = route.steps[anchor.stepIndex];
      const genericWalk = step.kind === "walk" && !step.environment;
      const previous = local.at(-1);
      const gap = anchor.distance - (previous?.distance ?? -Infinity);
      const endpoint =
        step.targetFloorId || ["arrive", "manual-entry"].includes(step.kind);
      // A doorway or portal can sit less than a metre after a turn. Keep both
      // instructions in one place while leaving the turn in the route line.
      const closeTurn =
        gap < CLOSE_INSTRUCTION_DISTANCE &&
        previous?.step.kind === "turn" &&
        (endpoint || step.environment === "indoor");
      const closeDeparture =
        gap < CLOSE_INSTRUCTION_DISTANCE &&
        step.kind === "turn" &&
        (previous?.genericWalk || previous?.step.kind === "start");
      if (gap > 0.001 && !closeTurn && !closeDeparture) {
        local.push({ step, distance: anchor.distance, genericWalk });
        continue;
      }
      if (genericWalk) continue;
      const useLater =
        endpoint ||
        previous.genericWalk ||
        closeTurn ||
        (step.kind === "turn" && previous.step.kind !== "start");
      const text = [previous.step.text, step.text]
        .filter(Boolean)
        .map((t) => t.replace(/\.\s*$/, ""));
      previous.step = {
        ...previous.step,
        ...step,
        ...(useLater ? step : previous.step),
        text: previous.genericWalk ? step.text : [...new Set(text)].join(". "),
      };
      if (useLater) previous.distance = anchor.distance;
      previous.genericWalk = false;
    }
    for (const [index, { step, distance }] of local.entries()) {
      const previous = local[index - 1]?.distance ?? distance;
      const gap = distance - previous;
      // Existing turns and portals already give the walker a target. A direct
      // room-to-room route gets one direction cue once the doors are far apart.
      const directRoute =
        sections.length === 1 &&
        local.length === 2 &&
        gap >= DIRECT_ROUTE_MIN_LENGTH_FOR_ARROW &&
        section.length - gap < 0.001;
      const intervals = Math.max(
        directRoute ? 2 : 1,
        Math.ceil(gap / CHECKPOINT_MAX_GAP),
      );
      for (let i = 1; i < intervals; i++)
        addStep(
          { kind: "checkpoint", text: "Продолжайте по линии маршрута" },
          previous + (i * gap) / intervals,
        );
      addStep(step, distance);
    }
  }
  return { ...route, steps, hasCheckpoints: true };
}

export function sampleRouteGuidance(
  guide,
  sectionIndex,
  requested,
  { lookAhead = 18, lookBehind = 3 } = {},
) {
  const section = guide?.sections?.[sectionIndex];
  if (!section) return null;
  const travelled = clamp(
    Number.isFinite(requested) ? requested : 0,
    0,
    section.length,
  );
  const from = Math.max(0, travelled - Math.max(0, lookBehind));
  const to = Math.min(section.length, travelled + Math.max(1, lookAhead));
  const cameraPoints = [pointAlongRouteSection(section, from).position];
  for (let i = 1; i < section.points.length - 1; i++)
    if (section.distances[i] > from && section.distances[i] < to)
      cameraPoints.push([...section.points[i]]);
  const last = pointAlongRouteSection(section, to).position;
  if (distance(last, cameraPoints.at(-1)) > EPSILON) cameraPoints.push(last);
  const localAnchors = (guide.anchors || []).filter(
    (anchor) =>
      anchor.sectionIndex === sectionIndex &&
      anchor.distance <= travelled + 0.1,
  );
  return {
    floorId: section.floorId,
    sourceSegmentIndex: section.sourceSegmentIndex,
    sectionIndex,
    ...pointAlongRouteSection(section, travelled),
    cameraPoints,
    distance: travelled,
    length: section.length,
    progress: section.length > EPSILON ? travelled / section.length : 1,
    atEnd: travelled >= section.length - EPSILON,
    transition: section.transition,
    stepIndex:
      localAnchors.at(-1)?.stepIndex ??
      guide.anchors.find((anchor) => anchor.sectionIndex === sectionIndex)
        ?.stepIndex ??
      0,
  };
}

export function guidanceAnchorForStep(guide, stepIndex) {
  return (
    guide?.anchors?.find((anchor) => anchor.stepIndex === stepIndex) || null
  );
}
