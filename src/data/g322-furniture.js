import { rect } from "./standard-stairs.js";

// The same groups drive collision rings, plan lines and instanced furniture.
// Extents include the stationary chairs, not a clearance for wheelchairs.
// U increases from the brown door toward В. V increases toward the courtyard.
function fixture(type, u, v, x, z, side = 0, count = 0) {
  return { type, u, v, x, z, side, count, ring: rect(u, v, x, z) };
}
const desk = (u, v, x, z, side = 0, count = 0) =>
  fixture("desk", u, v, x, z, side, count);
const pc = (u, v, x, z, n) => fixture("pc", u, v, x, z, 1, n);
const bench = (u, v, x, z, side, n) => fixture("bench", u, v, x, z, side, n);
const waiting = (u, v, x, z) => fixture("waiting", u, v, x, z);
export const gFixtures = {
  H: [
    fixture("shelf", 0.13, 2.49, 0.64, 3.809),
    waiting(1.11, 2.32, 3.42, 3.93),
    waiting(4.56, 2.31, 6.95, 3.89),
  ],
  K: [desk(9.3, 3.27, 12.11, 4.14, 1, 2), desk(13.13, 3.28, 15.56, 4.14, 1, 2)],
  A: [
    ...[-5.15, -3.84, -2.62].map((z) => pc(0.147, z, 1.239, z + 1.02, 1)),
    fixture("spare", 0.13, -1.39, 1.24, -0.372, 1, 1),
    ...[-5.14, -3.85, -2.63, -1.39].map((z) =>
      pc(2.31, z, 6.078, z + 1.018, 3),
    ),
    ...[-4.217, -3.1, -1.96].map((z) => pc(6.739, z, 8.274, z + 1.015, 1)),
    fixture("console", 6.786, -6.496, 8.318, -4.658),
    fixture("display", 1.24, -6.616, 5.36, -6.4),
    fixture("monitor", 5.71, -6.519, 6.57, -6.022),
  ],
  B: [
    ...[-4.67, -3, -1.71, -0.34].map((z, i) =>
      desk(i ? 9.72 : 10.46, z, 13.13, z + 1.075, 1, i ? 5 : 3),
    ),
    fixture("cot", 14.38, -2.73, 16.44, -1.95),
    fixture("cot", 14.49, -1.15, 16.48, -0.41),
    fixture("screen", 14.49, 0.28, 14.61, 1.77),
    bench(15.49, 0.015, 16.59, 1.63, 3, 1),
    bench(15.71, -4.61, 16.61, -2.98, 3, 1),
    fixture("monitor", 9.11, -5.18, 9.82, -3.99, 1),
  ],
  B1: [
    bench(13.79, -8.32, 15.79, -6.22, 0, 2),
    bench(8.82, -7.21, 9.56, -5.98, 2, 1),
    fixture("treadmill", 9.98, -9.27, 11.02, -7.08),
    fixture("platform", 11.14, -8.76, 12.35, -7.82),
    fixture("cabinet", 15.98, -9.16, 16.78, -8.38),
  ],
  V: [
    fixture("hood", 17.03, -4.06, 17.92, -2.32),
    fixture("hood", 17.04, -0.99, 17.93, 1.23),
    bench(17.06, -2.32, 17.74, -0.99, 2, 0),
    fixture("paired", 19.06, -3.66, 22.94, -1.24, 0, 6),
    fixture("paired", 19.06, 0.16, 22.94, 2.53, 0, 6),
    fixture("monitor", 23.11, -4.95, 24.49, -4.35),
    bench(24.28, -2.86, 24.94, 2.54, 3, 3),
    bench(18.9, 3.36, 23.18, 4.16, 1, 3),
  ],
  G: [
    bench(18.42, -8.32, 20.44, -6.34, 0, 2),
    bench(21.86, -8.54, 24.04, -6.35, 0, 2),
    bench(24.49, -9.07, 25.09, -5.91, 3, 4),
    desk(17.19, -7.06, 17.97, -5.93, 2, 1),
  ],
};
