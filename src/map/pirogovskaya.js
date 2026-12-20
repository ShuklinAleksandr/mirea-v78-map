import { finishEntryGlass } from "./facade-finishes.js";
import { landmarkKit } from "./landmark-kit.js";
import { siteShade } from "./site-landscape.js";
import { addStreetTrees } from "./campus-grounds.js";

const ivory = 0xefe9de,
  stone = 0xb5aba3,
  lead = 0x74757b,
  dark = 0x323944,
  bronze = 0x98694a,
  white = 0xffffff;

// One local unit of this schematic site is not a measured metre.
// Follow the two setbacks of the street-facing facade in the plan.
const bays = [
  [-71.58, -57.16, -26.22, -57],
  [-26.24, -51.48, 25.84, -51.3],
  [25.86, -57.38, 73.48, -57.22],
];

function facade({ box, round, beam, sign }, detail) {
  for (const [x, z, X, Z] of bays) {
    const yAt = (u) => z + ((Z - z) * (u - x)) / (X - x);
    const yaw = Math.atan2(z - Z, X - x);
    const middle = (x + X) / 2;
    for (const [y, h, offset] of [
      [3.48, 0.17, 0.24],
      [3.72, 0.09, 0.22],
      [13.93, 0.11, 0.26],
      [14.28, 0.09, 0.39],
    ]) {
      box(middle, y, yAt(middle) - offset / 2, X - x, h, offset, ivory, yaw);
    }
    const breakAt = (x) => x < -26.2 && x > -34.3;
    for (const u of [x + 0.35, X - 0.39]) {
      const f = yAt(u);
      if (breakAt(u)) continue;
      round(u, 7.27, f - 0.218, 0.094, 13.43, lead);
      beam([u, 0.61, f - 0.218], [u, 0.39, f - 0.48], 0.184, lead);
      for (const h of [1.35, 3.98, 7.2, 10.94, 13.5])
        round(u, h, f - 0.218, 0.137, 0.081, stone);
    }
    if (!detail) continue;
    for (let i = x + 0.32; i < X; i += 0.89) {
      if (breakAt(i)) continue;
      box(i, 14.116, yAt(i) - 0.25, 0.31, 0.205, 0.31, 0xddd4c6, yaw);
    }
    // Projecting stone lintels over the taller middle-storey windows.
    for (let i = -68.475; i < X - 1.3; i += 4.15) {
      if (i < x + 1.3 || breakAt(i)) continue;
      box(i, 10.34, yAt(i) - 0.18, 2.52, 0.14, 0.31, stone, yaw);
      box(i, 10.43, yAt(i) - 0.17, 2.72, 0.09, 0.38, ivory, yaw);
      for (const t of [-1, 1])
        box(i + t * 1.03, 10.21, yAt(i) - 0.13, 0.17, 0.24, 0.23, ivory, yaw);
    }
  }
  // Schematic centre of the entrance bay in the Student Union guide.
  // Never presented as a door on the floor plan or a route target.
  box(0, 1.8, -51.51, 6.45, 3.59, 0.32, 0x95544d);
  box(0, 1.76, -51.708, 4.27, 3.14, 0.164, dark);
  for (const s of [-1, 1]) {
    const x = 1.05 * s;
    box(x, 1.67, -51.817, 1.95, 2.58, 0.086, 0x695146);
    for (const u of [-0.46, 0.46])
      box(x + u, 1.92, -51.88, 0.8, 1.81, 0.051, white, 0, "reflection");
    box(x, 3.116, -51.827, 1.95, 0.35, 0.077, white, 0, "glazing");
    box(s * 0.19, 1.61, -51.93, 0.061, 0.5, 0.084, bronze);
    box(s * 2.35, 1.9, -51.789, 0.4, 3.2, 0.4, ivory);
    box(s * 2.35, 0.41, -51.82, 0.57, 0.49, 0.48, stone);
    box(s * 2.35, 3.41, -51.83, 0.63, 0.3, 0.52, ivory);
    if (detail) box(s * 2.94, 2.06, -51.715, 0.47, 0.66, 0.08, 0xb29769);
  }
  box(0, 3.69, -52.05, 6.16, 0.23, 1.3, ivory);
  box(0, 3.86, -52.08, 6.28, 0.11, 1.36, lead);
  for (let i = 0; i < 3; i++)
    box(0, 0.296 - 0.13 * i, -52.1 - i * 0.44, 6.02, 0.148, 0.621, stone);
  if (detail) {
    sign(0, 3.16, -51.894, 2.57, 0.37, ["РТУ МИРЭА"], {
      angle: Math.PI,
      color: "#efe0b3",
      background: "#3c4958",
    });
    sign(-69.62, 4.24, -57.31, 2.47, 0.5, ["МАЛАЯ ПИРОГОВСКАЯ"], {
      angle: Math.PI,
      color: "#fcfcfa",
      background: "#1b3d76",
    });
  }
}

function avenue({ box, round, beam }, detail) {
  box(0, -0.139, -64.54, 143, 0.086, 4.9, 0x68717d);
  box(0, -0.018, -62.05, 143, 0.148, 0.21, 0xbdb7ab);
  for (let x = -70; x < 70; x += 6.5)
    box(x, -0.079, -66.06, 2.9, 0.024, 0.139, 0xece7dd);
  for (let i = 0; i < 7; i++)
    box(-30, -0.074, -62.4 - 0.68 * i, 3.61, 0.025, 0.366, 0xf3ebdb);
  box(0, -0.055, -57.41, 6.05, 0.091, 8.69, white, 0, "paving");
  for (const x of [-47, 47])
    box(x, -0.04, -58.72, 42, 0.08, 1.76, white, 0, "lawn");
  for (const x of [-71, -24.83, 25, 71]) {
    round(x, 3.36, -61.68, 0.089, 6.94, lead);
    beam([x, 6.68, -61.68], [x, 7.08, -63.11], 0.11, lead);
    box(x, 7.03, -63.27, 0.35, 0.141, 0.89, white, 0, "light");
    if (detail) box(x, 7.12, -63.27, 0.41, 0.14, 0.96, lead);
  }
}

export function createPirogovskayaExterior({ detail = true } = {}) {
  const kit = landmarkKit("Малая Пироговская · фасад и улица");
  facade(kit, detail);
  avenue(kit, detail);
  const group = kit.finish();
  if (detail) finishEntryGlass(group);
  const trees = [
    [-67, -58.9, 1.46],
    [-58, -58.51, 1.62],
    [-48, -58.96, 1.7],
    [-40, -58.69, 1.39],
    [-35.76, -58.67, 1.23],
    [-22, -54.4, 1.21],
    [16, -55.15, 1.47],
    [23.69, -56, 1.32],
    [30, -58.59, 1.4],
    [39, -58.6, 1.38],
    [52, -58.77, 1.61],
    [62, -58.67, 1.59],
    [69, -58.84, 1.48],
    [-43, 3, 1.4],
    [-14, 21, 1.07],
    [-5, 14, 1.48],
    [9, 9, 1.35],
    [13.55, 24, 1.26],
    [29, 21, 1.33],
    [43, 5, 1.51],
  ];
  addStreetTrees(group, trees, detail);
  const shade = siteShade("mp-1", [], detail, { plantings: trees });
  if (shade) group.add(shade);
  return group;
}
