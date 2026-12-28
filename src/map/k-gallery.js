import { localFrame } from "./interior-furniture.js";
import { westScreen, eastScreen } from "../data/k-gallery.js";

const ivory = 0xefe9dc,
  white = 0xfff8ec,
  oak = 0x935935,
  brass = 0xb99c57,
  amber = 0xe6a918,
  frame = 0x4c494a;
const stripes = (kit, segments, alongZ = false) => {
  for (let i = 1; i < segments.length; i++) {
    const [x, z] = segments[i - 1],
      [u, v] = segments[i];
    for (const a of [-0.11, 0, 0.11]) {
      const dx = alongZ ? a : 0,
        dz = alongZ ? 0 : a;
      kit.beam([x + dx, 0.018, z + dz], [u + dx, 0.018, v + dz], 0.041, amber);
    }
  }
};
// The position of each jamb follows the corresponding opening. The wall
// facing the museum is white, with a dark clock over the *whole* screen.
// Keep the right half seen open in both photos clear, also from behind.
function clockPortal(kit) {
  const [x, z] = westScreen.centre,
    angle = Math.atan2(4.849, 0.087);
  const { box } = localFrame(kit, x, z, angle);
  for (const s of [-1, 1]) box(s * 0.698, 1.027, 0, 0.056, 2.053, 0.218, white);
  box(0, 2.059, 0, 1.47, 0.092, 0.218, ivory);
  box(-1.435, 1.041, 0.032, 1.421, 2.079, 0.134, ivory);
  for (const u of [-2.114, -1.453, -0.78])
    box(u, 1.041, 0.104, 0.026, 2.043, 0.036, 0xc0bbb3);
  for (const u of [-1.411, -1.496])
    box(u, 1.056, 0.136, 0.024, 0.188, 0.034, 0x8e8477);
  box(-1.419, 2.063, 0, 1.538, 0.092, 0.238, white);
  box(-0.713, 2.284, 0, 1.251, 0.413, 0.18, 0xc6beb1);
  box(-0.713, 2.285, 0.117, 0.88, 0.369, 0.084, 0x222334);

  // A static clock symbol must never be mistaken for the current time.
  for (const u of [-1.022, -0.837, -0.58, -0.395])
    box(u, 2.284, 0.168, 0.113, 0.025, 0.013, 0xff4846, 0, "light");
  for (const y of [2.235, 2.333])
    box(-0.709, y, 0.166, 0.027, 0.027, 0.014, 0xf73b35, 0, "light");
  box(-2.653, 1.016, 0, 1.001, 2.032, 0.15, ivory);
  box(1.045, 1.016, 0, 0.736, 2.032, 0.151, ivory);
  box(-2.51, 1.389, 0.099, 0.654, 0.886, 0.043, white);
  for (const y of [1.124, 1.372, 1.62])
    box(-2.51, y, 0.132, 0.52, 0.161, 0.024, 0xb89c7f);
  box(0.955, 1.334, 0.108, 0.337, 0.244, 0.056, 0xded7c7);
}
function oakPortal(kit) {
  const { box } = localFrame(
    kit,
    ...eastScreen.centre,
    -Math.atan2(5.169, 0.111),
  );
  // Four leaves in ИТХТ 2. Draw the inner pair above the cutaway opening
  // rather than obstructing it or asserting which leaf is open today.
  for (const s of [-1, 1]) {
    box(s * 1.249, 1.025, 0, 0.066, 2.05, 0.212, 0x744426);
    box(s * 0.919, 1.02, 0, 0.615, 2.032, 0.183, oak);
    box(s * 0.919, 1.393, 0, 0.406, 0.852, 0.193, frame);
    box(s * 0.919, 1.393, 0, 0.353, 0.809, 0.208, 0x7d969e);
    box(s * 0.879, 1.536, 0.116, 0.216, 0.354, 0.018, 0xa0b1b2);
    box(s * 0.919, 0.237, 0, 0.551, 0.16, 0.197, 0xb58257);
    box(s * 0.689, 0.844, 0, 0.089, 0.047, 0.241, brass);
    box(s * 0.304, 1.985, 0, 0.583, 0.161, 0.136, 0x80502e);
  }
  box(0, 2.115, 0, 2.569, 0.132, 0.212, 0x865534);
  box(0, 2.226, 0, 1.325, 0.132, 0.073, 0xc2a45e);
  for (const i of [-1.5, -0.5, 0.5, 1.5])
    box(0.607 * i, 0.008, 0, 0.596, 0.018, 0.161, brass);
}
function glassPortal(kit) {
  const { box } = localFrame(kit, 24.6169, 48.406, 0.0053);
  for (const s of [-1, 1]) {
    box(s * 0.49, 1.001, 0, 0.062, 2.003, 0.216, white);
    box(s * 0.851, 0.567, 0, 0.701, 1.134, 0.161, ivory);
    box(s * 0.851, 1.582, 0, 0.675, 0.892, 0.093, 0xabc8d0);
    box(s * 0.851, 1.13, 0, 0.681, 0.083, 0.162, white);
    box(s * 1.2, 1.604, 0, 0.058, 0.838, 0.151, white);
    box(s * 0.851, 1.639, 0.056, 0.681, 0.059, 0.046, white);
  }
  box(0, 2.043, 0, 2.483, 0.098, 0.187, white);
}
export function kGalleryInterior(kit) {
  clockPortal(kit);
  oakPortal(kit);
  glassPortal(kit);
  // Keep tactile centre lines in the walk, including at the glass door
  // beside К-119. Small bends are schematic where the newer floor markings
  // and the panorama from the older installation differ.
  const [x, z] = westScreen.centre;
  stripes(kit, [
    [-18.02, 55.55],
    [-10.493, 55.55],
    [x - 0.456, z],
    [x + 0.454, z],
    [-6.58, 55.55],
    [20.71, 55.55],
    [21.94, 55.601],
    [23.62, 55.405],
  ]);
  stripes(
    kit,
    [
      [23.62, 55.405],
      [23.62, 50.142],
      [24.617, 48.885],
      [24.617, 47.976],
      [23.62, 46.725],
      [23.62, 15.43],
    ],
    true,
  );
}
