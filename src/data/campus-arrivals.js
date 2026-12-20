// Display framing only. These rectangles are in the local coordinates of
// each model. They never supply endpoints or connections to the route graph.
export const campusArrivals = {
  "v-78": {
    outside: [29, 35, 70, 42],
    height: 11,
    direction: [0.17, 0.16, 1],
    floorId: "v-78-floor2",
    inside: [30, 0, 70, 40],
  },
  "v-86": {
    outside: [-11.4, 67, 14.9, 79],
    height: 12,
    direction: [0.17, 0.16, 1],
    floorId: "v-86-floor1",
    inside: [-6.25, 45, 9.5, 68.5],
  },
  "s-20": {
    outside: [-57, 20, -41, 25],
    height: 8,
    direction: [0.21, 0.16, 1],
    floorId: "s-20-floor1",
    inside: [-56, -10, -42, 22],
  },
  "mp-1": {
    // The schematised plan has no surveyed entrance or route graph.
    outside: [-14, -57, 14, -51],
    height: 16.4,
    direction: [-0.24, 0.16, -1],
    floorId: "mp-1-floor1",
    inside: [-12, -55, 12, -19],
    streetLabel: "С улицы",
    insideLabel: "Первый этаж",
  },
};
