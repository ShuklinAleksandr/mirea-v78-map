import {
  iitEdge,
  iitSource,
  iitLower,
  iitUpper,
  iitProfile as p,
  matchesIitPoint as at,
} from "../data/iit-stair.js";

const lowerId = "v-78-floor3-photo-stair-small-straight";
const upperId = "v78-source-floor4-schematic-20756";

export function iitHallMatches(floor, upper) {
  if (
    floor.campusId !== "v-78" ||
    floor.units !== "meters" ||
    floor.buildingLevels?.А !== (upper ? 4 : 3)
  )
    return false;
  const hall = floor.polygons.find(
    (a) => a.id === (upper ? "v-78-floor4-area-39" : "v-78-floor3-area-5"),
  );
  const corners = upper
    ? [
        [42.477, -11.5716],
        [42.637, -7.2166],
        [52.471, -6.9576],
        [52.809, -12.4496],
      ]
    : [
        [45.824, -11.9366],
        [46.12, -6.0126],
        [51.271, -5.6986],
        [51.257, -12.7056],
      ];
  if (
    !hall ||
    hall.holes?.length ||
    !corners.every((c) => hall.points.some((point) => at(point, c)))
  )
    return false;
  return [floor.markers, floor.transitions].every((list) => {
    const matches = list?.filter((m) => m.id === iitEdge);
    const m = matches?.[0];
    return (
      matches?.length === 1 &&
      m.sourceId === iitSource &&
      m.kind === "stairs" &&
      m.targetFloorId === (upper ? "v-78-floor3" : "v-78-floor4") &&
      at(m.position, upper ? iitUpper : iitLower) &&
      at(m.targetPosition, upper ? iitLower : iitUpper)
    );
  });
}

// The upper view is the SAME space, translated by one floor rise. The
// lateral branches under the display lie entirely on the third-floor plan.
export function iitStairLayout(layout, floor) {
  const upper = layout.id === upperId;
  if ((!upper && layout.id !== lowerId) || !iitHallMatches(floor, upper))
    return layout;
  const frame = {
    origin: [46.2, -11.5],
    axisU: [1, 0],
    axisV: [0, 1],
    size: [5, 5.45],
  };
  const uv = (point) =>
    point.map((n, i) => (n - frame.origin[i]) / frame.size[i]);
  const ring = (x, z, X, Z) => [
    [x, z],
    [X, z],
    [X, Z],
    [x, Z],
  ];
  const rect = (...args) => ring(...args).map(uv);
  const base = upper ? -1 : 0,
    turn = base + p.fraction;
  const flight = (from, to, width, baseFraction, topFraction, treadCount) => ({
    from: uv(from),
    to: uv(to),
    width,
    baseFraction,
    topFraction,
    treadCount,
    treadCountStatus: "visual-estimate-not-measured",
  });
  const primary = [
    flight(p.foot, p.shoulder, 2.3, base, turn, 10),
    flight([p.top[0], p.shoulder[1]], p.top, 2.3, turn, base + 1, 12),
  ];
  const sides = upper
    ? []
    : [
        flight([p.entry341[0], p.aisle[1]], p.west, 1, base, turn, 7),
        flight([p.entry340[0], p.aisle[1]], p.east, 1, base, turn, 7),
      ].map((f) => ({ ...f, branch: "side", rails: false, finish: "stone" }));
  const footprint = rect(46.3, -11.45, 51.15, upper ? -7.21 : -6.13);
  const landings = [
    { points: rect(46.35, -11.42, 48.72, -10.77), elevationFraction: base },
    { points: rect(46.35, -11.42, 51.12, -10.77), elevationFraction: base + 1 },
    {
      points: rect(46.35, p.shoulder[1], 51.12, -7.22),
      elevationFraction: turn,
      railEdges: [1, 3],
    },
  ];
  if (!upper)
    landings.push({
      points: rect(p.west[0], -7.22, p.east[0], -6.15),
      elevationFraction: turn,
      finish: "stone",
    });
  const note =
    "Два встречных марша и площадка под экраном ИИТ. К А-340 и А-341 ведут боковые ступени. Форма по панораме и плану. Высоты, размеры и число ступеней приблизительные.";
  return {
    id: layout.id,
    campusId: layout.campusId,
    floorId: layout.floorId,
    building: "А",
    physicalFloor: upper ? 4 : 3,
    center: layout.center,
    fitAreaId: layout.fitAreaId,
    sourcePolygonIds: layout.sourcePolygonIds,
    containerAreaId: layout.containerAreaId,
    sourceMarkerIds: [iitEdge],
    strictSourceMarkerMatch: true,
    sourcePhotoIds: ["photo-3230"],
    sourcePhotos: ["/data/photos/IMG_3230.jpg"],
    shape: "return-with-side-branches",
    shapeReviewStatus: "vr-plan-observed",
    geometrySource: "iit-glass-stair",
    geometryStatus: "vr-plan-approximate-height",
    geometryEvidence: ["mirea-260", "mirea-273", "mirea-276", "photo-3230"],
    existenceStatus: "vr-plan-observed",
    note,
    geometryCenter: [48.69, -9.04],
    placementStatus: "fitted-to-source-portals",
    verticalStatus: "approximate",
    dimensionsStatus: "model-assumptions-not-measured",
    ascentDirectionStatus: "vr-and-plan",
    levelRole: upper ? "upper-arrival" : "lower-departure",
    levelRoleSource: "source-graph-and-vr",
    pairedLayoutId: upper ? lowerId : upperId,
    label: "Стеклянная лестница ИИТ",
    displayCutout: upper,
    displayOnlyArrival: upper,
    ...(upper
      ? { displayCutoutPoints: ring(46.28, -10.77, 51.16, -7.19) }
      : {}),
    frame,
    footprint,
    planFootprints: [footprint],
    flights: [...primary, ...sides],
    landings,
    routeLanding: [uv(p.lowerTurn), uv(p.centre), uv(p.upperTurn)],
    routeStart: uv(iitLower),
    routeEnd: uv(iitUpper),
    focusDirectionLocal: [-0.3, 1.3, -1],
    glass: true,
    colors: {
      structure: "#97d3d0",
      landing: "#b4e1dc",
      nosing: "#f9ffff",
      railing: "#a1acb9",
      stone: "#d6c8b9",
    },
    finishes: {
      structure: { roughness: 0.3 },
      landing: { roughness: 0.23 },
      nosing: { emissive: "#cefff7", emissiveIntensity: 0.7 },
      railing: { roughness: 0.28, metalness: 0.45 },
    },
    handrailJoints: [
      [
        [
          48.65,
          p.shoulder[1] - (0.65 * (p.shoulder[1] - p.foot[1])) / 10,
          turn,
        ],
        [
          48.84,
          p.shoulder[1] - (0.35 * (p.shoulder[1] - p.top[1])) / 12,
          turn + (1 - p.fraction) / 12,
        ],
      ],
      [
        [48.84, p.top[1] + (0.65 * (p.shoulder[1] - p.top[1])) / 12, base + 1],
        [48.72, -10.77, base + 1],
      ],
    ].map((joint) =>
      joint.map(([x, z, fraction]) => ({ point: uv([x, z]), fraction })),
    ),
    railSegments: [
      [[46.35, -10.77], [48.72, -10.77], base + 1],
      [[46.35, -7.22], [p.west[0], -7.22], turn],
      [[p.east[0], -7.22], [51.12, -7.22], turn],
    ].map(([a, b, h]) => ({ a: uv(a), b: uv(b), elevationFraction: h })),
  };
}
