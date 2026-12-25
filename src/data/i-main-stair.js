// Existing source cells/portals for the one large staircase in building И.
// The user confirmed mirrored return branches on every existing floor, 2026-11-12.
// Dimensions and vertical heights remain model assumptions. This creates no graph edge.
export const iMainStairReferences = [
  {
    layoutId: "v78-И-1-user-main-stair",
    floorId: "v-78-floor1",
    physicalFloor: 1,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor1-area-456",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-47.8928, 51.7864],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-58.943, 56.7924],
        [-58.582, 57.9684],
        [-58.267, 58.9874],
        [-53.372, 57.5074],
        [-48.012, 55.8284],
        [-42.994, 54.2624],
        [-44.458, 49.3514],
        [-59.649, 54.2214],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.53130727172852, 54.224504885140206],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.640193917042849, 4.7567757553248935],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20736",
        sourceTransitionId: "tr-VRDRQG8SZ",
        floorId: "v-78-floor1",
        position: [-51.637, 53.9354],
        targetFloorId: "v-78-floor2",
        targetPosition: [-51.165, 53.6874],
      },
    ],
  },
  {
    layoutId: "v78-И-2-user-main-stair",
    floorId: "v-78-floor2",
    physicalFloor: 2,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor2-area-327",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-51.3873, 54.2734],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-42.902, 54.6134],
        [-43.564, 52.4914],
        [-44.554, 49.4074],
        [-59.875, 53.9334],
        [-59.096, 56.3754],
        [-58.238, 59.0984],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.56227553764734, 54.098334564740824],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.513619072962918, 5.16649214117853],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20736",
        sourceTransitionId: "tr-VRDRQG8SZ",
        floorId: "v-78-floor2",
        position: [-51.165, 53.6874],
        targetFloorId: "v-78-floor1",
        targetPosition: [-51.637, 53.9354],
      },
      {
        sourceEdgeId: "v-78:edge:20753",
        sourceTransitionId: "tr-Pbk12SHFl",
        floorId: "v-78-floor2",
        position: [-52.93, 54.1844],
        targetFloorId: "v-78-floor3",
        targetPosition: [-51.662, 54.0354],
      },
    ],
  },
  {
    layoutId: "v78-И-3-user-main-stair",
    floorId: "v-78-floor3",
    physicalFloor: 3,
    building: "И",
    label: "Главная лестница",
    sourceArea: {
      id: "v-78-floor3-area-300",
      roomId: null,
      label: null,
      kind: "unclassified",
      building: null,
      center: [-50.9622, 54.5684],
      confidence: "source-plan",
      sourceId: null,
      sourceGeometry: "native-area-polygon",
      points: [
        [-42.674, 54.7324],
        [-44.24, 49.7334],
        [-59.249, 54.4044],
        [-57.739, 59.3694],
      ],
      holes: [],
      exteriorEligible: true,
    },
    frame: {
      origin: [-59.218025847896904, 54.420008604698396],
      axisU: [0.9553180541869452, -0.29557979522367384],
      axisV: [0.29557979522367384, 0.9553180541869452],
      size: [15.662469996778507, 5.138512912200811],
    },
    portals: [
      {
        sourceEdgeId: "v-78:edge:20753",
        sourceTransitionId: "tr-Pbk12SHFl",
        floorId: "v-78-floor3",
        position: [-51.662, 54.0354],
        targetFloorId: "v-78-floor2",
        targetPosition: [-52.93, 54.1844],
      },
    ],
  },
];

// These two source doors face one another under the landing on И1. Keep
// the passage distinct from routes that go up or down the staircase.
export function iStairUnderpass({ floorId, nodes, points }) {
  if (floorId !== "v-78-floor1" || !Array.isArray(nodes)) return -1;
  const hall = "v-78:floor-1:6jc:door:64v";
  const cyber = "v-78:floor-1:6jc:door:64x";
  const start = nodes.findIndex(
    (node, i) =>
      (node?.id === hall && nodes[i + 1]?.id === cyber) ||
      (node?.id === cyber && nodes[i + 1]?.id === hall),
  );
  if (start < 0 || nodes.length === points.length) return start;
  // Rounded turns elsewhere can introduce extra vertices. Door thresholds
  // are preserved, so match their coordinates instead of a stale index.
  const at = (p, n) =>
    p && n.position && p[0] === n.position[0] && p[1] === n.position[1];
  return points.findIndex(
    (p, i) => at(p, nodes[start]) && at(points[i + 1], nodes[start + 1]),
  );
}
