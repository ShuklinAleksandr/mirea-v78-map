import {
  dFirstLink,
  dLobby,
  rect,
  toPlan,
  flightBounds,
} from "../data/standard-stairs.js";

// ПМ 8.1–8.4. The two crossed rectangles are separate shafts between
// the flights. Their front openings are shown as closed panels only.
// Never register a lift, an accessible alternative or a doorway here.
const shafts = [
  rect(0.229, 0.244, 0.496, 0.632),
  rect(0.504, 0.244, 0.771, 0.632),
];
function cores(floor, withPier, depth) {
  const base = withPier ? dLobby.rise : 0;
  const low = withPier
    ? base
    : floor === 3
      ? -1
      : floor === 1
        ? dLobby.turnHeight - 1
        : -0.5;
  const blocks = [];
  function panel(
    u,
    v,
    U,
    V,
    bottom,
    top,
    finish = "enclosure",
    stackLow,
    stackHigh,
  ) {
    const mid = (v + V) / 2;
    blocks.push({
      from: [u, mid],
      to: [U, mid],
      bottomFraction: bottom,
      topFraction: top,
      stackBottomFraction: floor === 3 ? bottom : stackLow,
      stackTopFraction: floor === 3 ? top : stackHigh,
      thickness: (V - v) * depth,
      finish,
    });
  }
  for (const [[u, v], , [U, V]] of shafts) {
    const x = (u + U) / 2;
    panel(u, v, U, V, low, base + 0.66, "enclosure", base, 0.995);
    panel(
      u + 0.01,
      v + 0.01,
      U - 0.01,
      V - 0.01,
      base + 0.66,
      base + 0.665,
      "nosing",
      0.995,
      1,
    );
    panel(x - 0.084, V, x + 0.084, V + 0.006, base, base + 0.577, "nosing");
    for (const k of [-1, 1]) {
      const s = x + k * 0.0355;
      panel(
        s - 0.034,
        V + 0.006,
        s + 0.034,
        V + 0.009,
        base + 0.003,
        base + 0.539,
        "structure",
      );
    }
    panel(
      u + 0.006,
      V,
      U - 0.006,
      V + 0.005,
      base + 0.59,
      base + 0.603,
      "structure",
    );
  }
  if (withPier) panel(...dLobby.pier, 0, 0.643, "enclosure", 0, 1);
  return blocks;
}

// The marks at y=799..812 on ПМ 8.1 span the full width before the
// narrow runs. The native node lies at their *next* landing. A portal
// at the foot keeps a flat journey between the two lobby doors possible.
function withLobby(result, shaft, link, base) {
  const { frame } = shaft;
  const { lower, inner, upper } = flightBounds(shaft, link);
  const [left, back, right, front] = dLobby.step;
  const [u] = dLobby.foot,
    mid = (left + right) / 2;
  const first = {
    from: [mid, front],
    to: [mid, back],
    widthFraction: right - left,
    routeFrom: [u, front],
    routeTo: [u, back],
    approach: dLobby.foot,
    baseFraction: base,
    topFraction: base + dLobby.rise,
    sourceTransitionId: link.id,
    treadCount: 5,
    treadCountStatus: "plan-line-estimate-not-field-count",
  };
  const [up, down] = result.flights;
  const { approach, ...run } = up;
  const raised = base + dLobby.rise;
  const half = base + dLobby.turnHeight;
  const [rear, ...pads] = result.landings;
  const platform = {
    elevationFraction: raised,
    points: [
      [0.02, lower],
      [inner, lower],
      [inner, 0.63],
      [1 - inner, 0.63],
      [1 - inner, upper],
      [0.98, upper],
      [right, back],
      [left, back],
    ],
  };
  return {
    ...result,
    dEntry: true,
    flights: [
      first,
      { ...run, baseFraction: raised, topFraction: half },
      { ...down, baseFraction: half },
    ],
    // Keep the original bottom portal on the upper surface of the apron.
    routeJunctions: [[approach], result.routeLanding],
    landings: [
      platform,
      { ...rear, elevationFraction: half },
      ...pads.filter((p) => p.elevationFraction === base + 1),
    ],
    ...(base === 0
      ? {
          pairedLayoutId: shaft.cells[1].id,
          planFootprints: [
            ...result.planFootprints,
            rect(left, back, right, front),
          ],
          geometryCenter: toPlan(frame, [0.55, 0.855]),
          center: toPlan(frame, [0.29, 1.325]),
          footprint: [
            [0.02, 0.02],
            [0.98, 0.02],
            [0.98, upper],
            [right, back],
            [right, front],
            [left, front],
            [left, back],
            [0.02, lower],
          ],
          focusDirectionLocal: [-0.26, 1.48, 1.25],
          shapeReviewStatus: "bti-plan",
          geometryStatus: "bti-plan-approximate-height",
          geometrySource: "d-entrance-pm-8",
          dimensionsStatus: "proportions-from-plan",
          placementStatus: "paired-plan-aligned",
          ascentDirectionStatus: "plan-and-retained-portals",
          shape: "entry-steps-then-return",
          shapeStatus: "plan-observed",
          evidence: { type: "bti-plan", description: result.note },
        }
      : {
          pairedLayoutId: shaft.cells[0].id,
          sourceLowerLayoutId: shaft.cells[0].id,
          evidence: "pm-8-1-and-8-2-and-native-20717",
        }),
  };
}

// The lower drawing includes the approach beyond the upper enclosure.
// Expand its drawing bounds, retaining the shared frame for registration.
// Transform local fractions only. Doorways and routing positions are metric.
function inLobbyFrame(l) {
  const sx = dLobby.step[2] + 0.01,
    sy = dLobby.foot[1] + 0.01;
  const uv = ([u, v]) => [u / sx, v / sy];
  const path = (r) => r.map(uv);
  const span = (item) => ({ ...item, from: uv(item.from), to: uv(item.to) });
  const [w, h] = l.frame.size;
  return {
    ...l,
    registrationFrame: l.frame,
    frame: {
      ...l.frame,
      size: [w * sx, h * sy],
      status: "ground-approach-and-registered-runs",
    },
    footprint: path(l.footprint),
    planFootprints: l.planFootprints.map(path),
    planPiers: l.planPiers.map(path),
    enclosureWalls: l.enclosureWalls.map(span),
    centralWell: path(l.centralWell),
    routeLanding: path(l.routeLanding),
    routeJunctions: l.routeJunctions.map(path),
    flights: l.flights.map((f) => ({
      ...span(f),
      widthFraction: f.widthFraction / sx,
      ...(f.routeFrom
        ? { routeFrom: uv(f.routeFrom), routeTo: uv(f.routeTo) }
        : {}),
      ...(f.approach ? { approach: uv(f.approach) } : {}),
      ...(f.exit ? { exit: uv(f.exit) } : {}),
    })),
    landings: l.landings.map((a) => ({ ...a, points: path(a.points) })),
  };
}

export function dCentral(result, shaft, link, base) {
  const level = link.level - base;
  const ground = level === 0;
  const note = ground
    ? "Между боковыми дверями холла пройдите к широким ступеням. Дальше поднимайтесь по левому маршу и развернитесь направо за двумя шахтами. Высота и число ступеней приблизительные."
    : "Два боковых марша огибают шахты в середине клетки. Левый марш ведёт вверх, правый вниз, если смотреть из коридора. Высота и число ступеней приблизительные.";
  const flags = {
    ...result,
    dCore: true,
    note:
      level === 3
        ? "Со стороны коридора спуск справа от двух шахт. Продолжение на технический этаж на карте не показано."
        : note,
    // Keep the previous scan provenance of the three upper floors.
    // The closed blocks and the broad entrance are from the plan.
    planEvidence: "building-6-pm-8",
    geometryEvidence: ground ? "building-6-pm-8" : result.geometryEvidence,
    planPiers: ground ? [...shafts, rect(...dLobby.pier)] : shafts,
    enclosureWalls: cores(level, ground, shaft.frame.size[1]),
    // A proper closed centre replaces the rail across the faces of the shafts.
    rimGuards: result.rimGuards.filter((r) => r.points.length === 2),
    landings: result.landings.map((l, i) =>
      i === 0 ? { ...l, railEdges: [] } : l,
    ),
  };
  if (link.id !== dFirstLink) return flags;
  const entry = withLobby(flags, shaft, link, base);
  return ground ? inLobbyFrame(entry) : entry;
}
