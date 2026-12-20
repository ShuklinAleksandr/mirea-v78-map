import { localFrame } from "./interior-furniture.js";

const steel = 0x51677b,
  slate = 0x26374a;

// The walking point can sit several metres from the machines. Frame both,
// looking at the same local +v face that carries the shelves and screen.
export function vendingFocus({
  machine: [x, z],
  machineAngle,
  center: [u, v],
}) {
  const c = Math.cos(machineAngle),
    s = Math.sin(machineAngle);
  return {
    bounds: [
      Math.min(x - 2.6, u - 0.9),
      Math.min(z - 2.6, v - 0.9),
      Math.max(x + 2.6, u + 0.9),
      Math.max(z + 2.6, v + 0.9),
    ],
    direction: [s - 0.26 * c, 0.93, c + 0.26 * s],
    verticalBounds: [0, 2.65],
    targetY: 0.83,
  };
}

// Only the public approach is selectable. Each bank shares the floor's
// instanced batches.
export function vendingMachine(
  kit,
  { machine: [x, z], machineAngle },
  { snack, coffee, trim = steel, coffeeLeft = false },
) {
  const { box, shade } = localFrame(kit, x, z, machineAngle);
  shade(0, 0, 1.98, 0.83);
  const panel = (u, y, v, w, h, d, tint, material = "stone") =>
    box(coffeeLeft ? -u : u, y, v, w, h, d, tint, 0, material);
  for (const u of [-0.48, 0.48]) {
    const finish = u < 0 ? snack : coffee;
    panel(u, 0.09, 0, 0.84, 0.16, 0.59, 0x151f2c);
    panel(u, 1.02, 0, 0.935, 1.79, 0.68, finish);
    panel(u, 1.04, 0.35, 0.916, 1.73, 0.035, finish);
    panel(u, 1.782, 0.38, 0.918, 0.194, 0.046, u < 0 ? snack : trim);
    panel(u, 1.786, 0.406, 0.58, 0.048, 0.009, 0xc3eeff, "light");
    panel(u, 0.17, 0.375, 0.882, 0.075, 0.03, slate);
    panel(u + 0.356, 1.14, 0.39, 0.128, 0.26, 0.068, slate);
    panel(u + 0.356, 1.19, 0.433, 0.098, 0.074, 0.019, 0x6ce1de, "light");
    panel(u + 0.356, 1.083, 0.429, 0.067, 0.018, 0.014, steel);
  }
  panel(-0.56, 0.41, 0.38, 0.61, 0.2, 0.046, 0x0d1523);
  panel(-0.56, 0.53, 0.415, 0.62, 0.037, 0.075, steel);
  panel(-0.56, 1.15, 0.379, 0.691, 1.018, 0.034, 0x244864);
  for (const u of [-0.894, -0.226])
    panel(u, 1.15, 0.408, 0.022, 1.018, 0.038, 0xdaeeff, "light");
  const packs = [0xffab5a, 0x99cadf, 0xe36f61, 0x83c889, 0xf5df9a];
  for (let i = 0; i < 5; i++) {
    panel(
      -0.56,
      0.661 + i * 0.199,
      0.404,
      0.69,
      0.027,
      0.036,
      0xc1ddfa,
      "light",
    );
    for (let j = 0; j < 5; j++) {
      panel(
        -0.812 + j * 0.126,
        0.747 + i * 0.199,
        0.405,
        0.094,
        i === 0 ? 0.147 : 0.124,
        0.04,
        packs[(i * 2 + j) % 5],
      );
    }
  }
  panel(0.39, 1.36, 0.388, 0.48, 0.376, 0.042, slate);
  panel(0.39, 1.38, 0.414, 0.4, 0.245, 0.015, 0x7dc7ea, "light");
  for (const u of [0.27, 0.39, 0.51])
    panel(u, 1.33, 0.425, 0.085, 0.054, 0.009, 0xfdf2db, "light");
  panel(0.39, 0.877, 0.38, 0.36, 0.32, 0.026, 0x12131a);
  panel(0.39, 1.01, 0.406, 0.083, 0.088, 0.05, steel);
  panel(0.39, 0.7, 0.42, 0.374, 0.044, 0.107, steel);
  for (const y of [0.348, 0.392, 0.436, 0.48])
    panel(0.39, y, 0.378, 0.48, 0.018, 0.024, slate);
}
