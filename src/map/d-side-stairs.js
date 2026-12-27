import { dSideBarriers, dSideOnPlan } from "../data/d-side-cells.js";
import { rect, toPlan } from "../data/standard-stairs.js";
import { returnProfile } from "./return-stairs.js";

// Only one run before the cut and an intermediate pad can be placed
// confidently on Д1. The source cell stops at the wall of the outer lobby.
function lowerFragment(layout, cell) {
  const {
    frame,
    profile: { nose, turn, rear },
  } = cell;
  const footprint = rect(0.034, rear, 0.48, nose);
  const center = toPlan(frame, [0.26, 0.916]);
  return {
    ...layout,
    shape: "partial-departure",
    frame,
    footprint,
    planFootprints: [footprint],
    center,
    geometryCenter: toPlan(frame, [0.26, (nose + rear) / 2]),
    flights: [
      {
        from: [0.257, nose],
        to: [0.257, turn],
        widthFraction: 0.446,
        baseFraction: 0,
        topFraction: 0.29,
        treadCount: null,
        treadCountStatus: "plan-cut-not-counted",
      },
    ],
    landings: [
      {
        points: rect(0.034, rear, 0.48, turn),
        elevationFraction: 0.29,
        railEdges: [0, 1, 3],
      },
    ],
  };
}

function sideLayout(c) {
  const west = c.side === "west",
    top = c.level === 3;
  const note =
    (c.level === 0
      ? "По плану здесь начало короткого подъёма. Дверь в эту часть корпуса и продолжение лестницы на текущей карте не подтверждены."
      : "Два боковых марша с разворотом у наружной стены. " +
        (c.level === 1 && !west
          ? "На первом этаже в проекции лестницы отмечено помещение № 5. "
          : "") +
        "Открыт ли проход между этажами, не проверено.") +
    " Высота и число ступеней приблизительные.";
  const layout = {
    id: c.id,
    campusId: "v-78",
    floorId: c.floorId,
    building: "Д",
    physicalFloor: c.level + 1,
    label: west ? "Боковая лестница Б" : "Боковая лестница В",
    fitAreaId: c.area,
    containerAreaId: c.area,
    sourcePolygonIds: [c.area],
    strictSourceMarkerMatch: true,
    sourcePortals: [],
    sourceMarkerIds: [],
    sourcePhotoIds: [],
    sourcePhotos: [],
    shapeSourcePhotoIds: [],
    shapeSourcePhotos: [],
    levelRole: top ? "upper-arrival" : "lower-departure",
    levelRoleSource: "plan-pm-8",
    shapeStatus: "plan-observed",
    shapeReviewStatus: "bti-plan",
    shape: "parallel-return",
    geometryStatus: "bti-plan-approximate-height",
    existenceStatus: "bti-plan",
    dimensionsStatus: "proportions-from-plan",
    verticalStatus: "approximate-not-measured",
    ascentDirectionStatus: "plan-schematic",
    routingStatus: "display-only-no-source-transition",
    geometrySource: "d-side-pm-8",
    geometryEvidence: "building-6-pm-8",
    evidence: { type: "bti-plan", description: note },
    displayCutout: top,
    walkingBarriers: dSideBarriers(c),
    note,
  };
  if (!c.level) return lowerFragment(layout, c);
  const profile = (src, base) =>
    returnProfile(src, {
      frame: c.frame,
      base,
      ...c.profile,
      through: !top,
      top,
    });
  const model = profile(layout, top ? -1 : 0);
  if (!top) {
    const incoming = profile(
      {
        ...layout,
        id: c.id + ":incoming",
        parentLayoutId: c.id,
        incomingDisplayOnly: true,
        displayOnlyArrival: true,
        displayCutout: true,
        levelRole: "upper-arrival",
        sourceEdgeIds: [],
        evidence: "upper-landing-pm-8",
      },
      -1,
    );
    model.incomingDisplay = incoming;
    model.planFlights = [model.flights[0], incoming.flights[1]];
  }
  return model;
}
export function dSideLayouts(floor) {
  return dSideOnPlan(floor).map(sideLayout);
}
