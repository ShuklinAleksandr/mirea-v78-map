// Display framing only. These rectangles are in the local coordinates of
// each model. They never supply endpoints or connections to the route graph.
export const campusArrivals = {
  "v-78": {
    outside: [29, 35, 70, 42],
    height: 11,
    direction: [0.17, 0.16, 1],
    floorId: "v-78-floor2",
    inside: [26, -4, 76, 40],
  },
  "v-86": {
    outside: [-11.4, 67, 14.9, 79],
    height: 12,
    direction: [0.17, 0.16, 1],
    floorId: "v-86-floor1",
    inside: [-11.5, 50, 14.5, 69],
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
    outside: [-35, -58, 7, -51],
    height: 16.4,
    direction: [-0.24, 0.16, -1],
    floorId: "mp-1-floor1",
    inside: [-21, -52, 19, -18],
    streetLabel: "С улицы",
    insideLabel: "Первый этаж",
  },
};
