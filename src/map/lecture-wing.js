import {
  lectureEnds,
  lectureBarriers,
  lectureEndOnPlan,
  lectureUv,
} from "../data/lecture-wing.js";
import { rect, toPlan, nearPortal } from "../data/standard-stairs.js";

const [first, west, east] = lectureEnds;
function common(c) {
  return {
    lectureWing: true,
    strictSourceMarkerMatch: true,
    sourcePortals: [],
    sourceMarkerIds: [],
    routingStatus: "display-only-no-source-transition",
    destinationStatus: "unknown",
    walkingBarriers: lectureBarriers(c),
    ascentDirectionStatus: "not-inferred-from-evacuation-arrows",
  };
}

function backTurn(layout) {
  // 3221. Enter immediately to the right of the centre rail. The
  // shared half-landing returns beside the window, not above the door.
  const footprint = rect(0.03, 0.284, 0.97, 0.972);
  return {
    ...layout,
    ...common(first),
    note: first.note,
    geometrySource: "a146-door-and-plan",
    footprint: rect(0.03, 0.035, 0.97, 0.972),
    planFootprints: [footprint],
    flights: layout.flights.map((flight, i) => ({
      ...flight,
      from: i ? [0.26, 0.777] : [0.73, 0.284],
      to: i ? [0.26, 0.284] : [0.73, 0.777],
      widthFraction: 0.43,
    })),
    landings: [
      {
        points: rect(0.03, 0.777, 0.97, 0.972),
        elevationFraction: 0.5,
        railEdges: [1, 2, 3],
      },
      { points: rect(0.502, 0.035, 0.97, 0.284), elevationFraction: 0 },
      {
        points: rect(0.03, 0.035, 0.488, 0.284),
        elevationFraction: 1,
        railEdges: [0, 1, 3],
      },
    ],
  };
}

// The evacuation plans agree about the two bands of steps. A single
// elevation symbol would imply which way to climb and where to arrive.
// Use low relief, with a central division, on the mapped walking plane.
function bands(c, src) {
  const { frame, lane } = c,
    far = lane + 2.1;
  const uv = (x, z) => lectureUv(c, x, z);
  const band = (z) =>
    rect(1.94, z - 0.865, 5.39, z + 0.865).map((q) => uv(...q));
  const ids = c === west ? [3236, 3237] : [3226];
  const footprint = rect(1.94, lane - 0.865, 5.39, far + 0.865).map((q) =>
    uv(...q),
  );
  return {
    ...src,
    ...common(c),
    id: c.layoutId,
    campusId: "v-78",
    floorId: "v-78-floor3",
    physicalFloor: 3,
    building: "А",
    fitAreaId: c.polygonId,
    label: src?.label || "Ступени у " + c.room,
    center: toPlan(frame, uv(3.66, lane + 1.05)),
    sourcePolygonIds: [c.polygonId],
    sourcePhotoIds: ids.map((x) => "photo-" + x),
    sourcePhotos: ids.map((x) => "/data/photos/IMG_" + x + ".jpg"),
    frame,
    footprint,
    planFootprints: [band(lane), band(far)],
    shape: "parallel-step-bands",
    shapeStatus: "photo-plan-observed",
    geometrySource: "a3-lecture-wing-fire-plans",
    verticalStatus: "unknown-low-relief",
    verticalRise: 0,
    lectureRelief: true,
    placementStatus: "plan-fitted-corridor-and-doors",
    note:
      "У " +
      c.room +
      " на схеме два соседних участка ступеней. Проход вдоль коридора показан на третьем этаже. Перепад высоты и продолжение второго марша не подтверждены.",
    notes: [],
    flights: [lane, far].map((z) => ({
      from: uv(1.94, z),
      to: uv(5.39, z),
      width: 1.73,
      baseFraction: 0,
      topFraction: 0,
      rails: false,
      treadCount: null,
      treadCountStatus: "not-reliably-readable",
    })),
    railSegments: [
      {
        a: uv(1.94, lane + 1.05),
        b: uv(5.39, lane + 1.05),
        elevationFraction: 0,
      },
    ],
    landings: [],
  };
}

export function lectureStepLayout(layout, floor) {
  if (layout.lectureWing) return layout;
  const c =
    layout.id === west.layoutId
      ? west
      : layout.id === first.layoutId
        ? first
        : null;
  if (
    !c ||
    !lectureEndOnPlan(c, floor) ||
    layout.fitAreaId !== c.polygonId ||
    layout.physicalFloor !== c.level ||
    layout.building !== "А" ||
    layout.flights?.length !== 2 ||
    !layout.sourcePhotoIds?.includes("photo-" + c.photo) ||
    !["origin", "axisU", "axisV", "size"].every((k) =>
      nearPortal(layout.frame?.[k], c.frame[k]),
    )
  )
    return layout;
  return c === first ? backTurn(layout) : bands(c, layout);
}
export function lectureAddition(floor) {
  return lectureEndOnPlan(east, floor) ? [bands(east)] : [];
}
