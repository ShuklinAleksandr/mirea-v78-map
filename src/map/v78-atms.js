import { localFrame } from "./interior-furniture.js";
import { hallAtms } from "../data/hall-stops.js";

const metal = 0xa7b0b9,
  dark = 0x20344c,
  green = 0x008468;

// Face both machines into the same public walking area. The stop is in
// front of the machines; their footprint never becomes a navigation target.
export function cashMachines(kit) {
  const {
    machine: [x, z],
    machineAngle: angle,
  } = hallAtms;
  glazedBays(kit);
  const bay = localFrame(kit, x, z, angle);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  bay.box(0, 0.942, -0.419, 4.603, 1.869, 0.107, 0xe6e5e1);
  bay.box(-0.21, 0.04, -0.354, 4.18, 0.076, 0.061, metal);
  bay.shade(2.237, 0, 0.8, 0.821);
  bay.box(2.237, 0.962, 0.034, 0.654, 1.925, 0.834, 0xdacebc);
  for (const side of [-1, 1]) {
    const u = side * 0.862,
      body = side < 0 ? 0x194783 : 0xd9e1df,
      trim = side < 0 ? 0x5cbdff : 0x0fb690;
    const { box, shade } = localFrame(bay, u, 0);
    shade(0, 0, 0.94, 0.87);
    box(0, 0.076, 0, 0.784, 0.142, 0.668, dark);
    box(0, 0.579, 0, 0.84, 0.918, 0.744, body);
    box(0, 1.336, -0.108, 0.84, 0.793, 0.522, body);
    box(0, 1.292, 0.17, 0.77, 0.598, 0.062, dark);
    box(
      0,
      1.333,
      0.21,
      0.647,
      0.398,
      0.037,
      side < 0 ? 0x2361db : 0x83dbc7,
      0,
      "light",
    );
    box(-0.109, 1.428, 0.236, 0.311, 0.042, 0.018, 0xf4f8ff, 0, "light");
    for (const n of [-1, 0, 1])
      box(n * 0.189, 1.26, 0.235, 0.158, 0.083, 0.011, 0xd1e7f2, 0, "light");
    box(0, 1.03, 0.312, 0.786, 0.063, 0.345, metal);
    box(-0.084, 1.065, 0.339, 0.226, 0.029, 0.21, dark);
    box(0.237, 1.104, 0.238, 0.116, 0.044, 0.089, trim, 0, "light");
    box(0, 0.897, 0.376, 0.602, 0.09, 0.066, dark);
    box(0, 0.914, 0.412, 0.481, 0.016, 0.023, trim, 0, "light");
    box(0, 1.666, 0.159, 0.735, 0.134, 0.032, side < 0 ? 0x153198 : green);
    box(0, 1.749, -0.094, 0.84, 0.038, 0.55, side < 0 ? 0x2669d6 : 0x00a667);
    kit.sign(
      x + u * c + 0.19 * s,
      1.664,
      z - u * s + 0.19 * c,
      0.52,
      0.149,
      [side < 0 ? "ВТБ" : "СБЕР"],
      { angle, color: "#ffffff" },
    );
    if (side < 0) {
      for (let j = 0; j < 3; j++)
        box(-0.024 * j, 0.511 - 0.09 * j, 0.382, 0.347, 0.055, 0.022, 0xd9eeff);
    } else {
      box(0, 0.486, 0.384, 0.305, 0.059, 0.026, green, 0, "stone", 0.727);
      box(-0.165, 0.413, 0.386, 0.151, 0.059, 0.026, green, 0, "stone", -0.727);
    }
  }
  bay.round(0, 0.33, 0, 0.161, 0.653, metal);
  bay.round(0, 0.666, 0, 0.157, 0.02, dark);
}

// The glass line faces the wardrobe. Follow each surveyed bay separately,
// leaving the four original door openings clear.
function glazedBays(kit) {
  for (const [x, z, X, Z] of [
    [28.425, 6.7994, 29.2229, 6.6509],
    [30.0094, 6.5045, 32.2743, 6.0829],
    [33.0608, 5.9365, 35.4428, 5.478],
    [36.2275, 5.3224, 39.5902, 4.7798],
    [40.3821, 4.666, 41.723, 4.4734],
  ]) {
    const w = Math.hypot(X - x, Z - z) - 0.165;
    const { box } = localFrame(
      kit,
      (x + X) / 2,
      (z + Z) / 2,
      Math.atan2(z - Z, X - x),
    );
    box(0, 0.739, 0.142, w, 1.452, 0.061, 0x80969e);
    for (const y of [0.307, 0.901]) box(0, y, 0.189, w, 0.468, 0.045, 0xc0caca);
    const n = Math.ceil(w / 1.26);
    for (let i = 0; i <= n; i++)
      box((i / n - 0.5) * w, 0.759, 0.188, 0.05, 1.523, 0.124, 0xbac7cd);
    box(0, 1.488, 0.165, w, 0.068, 0.148, metal);
    if (x === 40.3821) {
      box(0, 0.729, 0.219, w - 0.065, 0.908, 0.012, green);
      box(-0.029, 0.727, 0.23, 0.729, 0.099, 0.008, 0xffffff);
      for (const side of [-1, 1])
        box(
          0.214,
          0.725 + side * 0.122,
          0.231,
          0.422,
          0.101,
          0.008,
          0xffffff,
          0,
          "stone",
          -side * 0.728,
        );
    }
  }
}
