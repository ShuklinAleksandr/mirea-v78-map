function corners(left, right, back, front, top) {
  return [left, right].flatMap((x) =>
    [back, front].flatMap((z) => [0, top].map((y) => [x, y, z])),
  );
}

// Display framing only. These rectangles are in the local coordinates of
// each model. They never supply endpoints or connections to the route graph.
export const campusArrivals = {
  "v-78": {
    outside: [29, 35, 70, 42],
    height: 11,
    direction: [0.06, 0.205, 1],
    // Keep the five bays on the central axis of the alley. The mosaic
    // rises one roof depth behind them and has a different projected height.
    approach: {
      alignWithWalk: true,
      campusView: {
        wide: [0.063, 0.145, 1],
        square: [0.067, 0.216, 1],
        tall: [0.064, 0.263, 1],
      },
      fitPoints: [
        ...corners(36.57, 62.55, 39.9, 41.92, 5.22),
        ...corners(41.8, 57.16, 38.3, 42.8, 7.54),
        [49.5, 18, -4],
      ],
    },
    floorId: "v-78-floor2",
    inside: [30, 0, 70, 40],
  },
  "v-86": {
    outside: [-11.4, 67, 14.9, 109.3],
    height: 12,
    direction: [0.17, 0.29, 1],
    // Fit the lower, nearer gate separately from the taller cantilever.
    // Fitting a single tall box would waste the foreground on phones.
    approach: {
      campusView: {
        wide: [0.18, 0.27, 1],
        square: [0.16, 0.33, 1],
        tall: [0.08, 0.43, 1],
      },
      fitPoints: [
        ...corners(-8.6, 12.2, 67, 75.6, 11.8),
        ...corners(-5.65, 9.16, 102.9, 109.3, 4.4),
      ],
    },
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
    // The street entrance is located using the indoor reference, without a field survey.
    outside: [-14, -57, 14, -51],
    height: 16.4,
    direction: [-0.24, 0.16, -1],
    floorId: "mp-1-floor1",
    inside: [-12, -55, 12, -19],
    streetLabel: "Главный вход",
    insideLabel: "Вестибюль",
  },
};

// Zooming into a bus or the separate gatehouse should not replace the street
// with a cutaway of the main hall. Keep the existing zoom behaviour when
// looking at the entrance itself, academic wings or the sports complex.
export function isOutdoorApproach(campusId, { x, z }) {
  return (
    campusId === "v-78" &&
    ((z > 45 && x >= 23 && x <= 77) || (z > 94 && x > -114 && x < 243))
  );
}
