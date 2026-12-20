import { chair, localFrame, iron } from "./interior-furniture.js";

const mahogany = 0x542e26,
  trim = 0x834c38,
  brass = 0xd7a552;

// Turned trestles, leather pockets and green baize. The two tables in
// the ИИТ gallery differ in length, foot count and the surrounding floor.
function billiards({ box, round, shade }, small) {
  const a = small ? 1.41 : 1.91,
    b = small ? 0.773 : 1.009;
  shade(0, 0, 2 * a + 0.32, 2 * b + 0.28);
  box(0, 0.675, 0, 2 * a - 0.162, 0.207, 2 * b - 0.15, mahogany);
  box(0, 0.785, 0, 2 * a - 0.104, 0.049, 2 * b - 0.103, 0x088879);
  for (const side of [-1, 1]) {
    const z = side * (b - 0.058);
    for (const fraction of small ? [-1, 0, 1] : [-1, -1 / 3, 1 / 3, 1]) {
      const px = (a - 0.231) * fraction,
        pz = (b - 0.212) * side;
      round(px, 0.038, pz, 0.089, 0.06, brass);
      round(px, 0.296, pz, 0.086, 0.485, mahogany);
      round(px, 0.318, pz, 0.108, 0.218, trim);
      for (const y of [0.137, 0.453]) round(px, y, pz, 0.114, 0.044, mahogany);
      box(px, 0.549, pz, 0.218, 0.127, 0.218, mahogany);
    }
    box((a - 0.052) * side, 0.777, 0, 0.11, 0.14, 2 * b - 0.175, trim);
    box((a - 0.115) * side, 0.822, 0, 0.035, 0.046, 2 * b - 0.267, 0x066658);
    for (const half of [-1, 1]) {
      const x = half * (a / 2 - 0.012);
      box(x, 0.777, z, a - 0.136, 0.14, 0.115, trim);
      box(x, 0.822, z - side * 0.065, a - 0.171, 0.046, 0.035, 0x066658);
      for (const f of [-0.25, 0, 0.25])
        box(x + f * a, 0.849, z, 0.027, 0.006, 0.027, brass, Math.PI / 4);
    }
    for (const x of [0, a - 0.082, 0.082 - a]) {
      round(x, 0.813, z, 0.083, 0.064, brass);
      round(x, 0.85, z, 0.061, 0.014, 0x271a1c);
      round(x, 0.704, z, 0.061, 0.157, mahogany);
    }
  }
}

function catalogue({ box, shade }) {
  shade(0, 0, 4.69, 0.55);
  box(0, 0.521, 0, 4.54, 1.04, 0.406, 0x794b32);
  box(0, 1.058, 0, 4.594, 0.05, 0.444, 0xb27b51);
  for (let i = 0; i < 14; i++) {
    const u = (i - 6.5) * 0.321;
    for (let j = 0; j < 5; j++) {
      const y = 0.188 + j * 0.184;
      box(
        u,
        y,
        -0.211,
        0.305,
        0.169,
        0.04,
        (i + j) % 3 === 1 ? 0xb77746 : 0xa96a3d,
      );
      box(u, y + 0.016, -0.239, 0.121, 0.046, 0.023, 0xf5ddb7);
      box(u, y - 0.033, -0.253, 0.109, 0.016, 0.046, mahogany);
    }
  }
}

export function billiardsHall(kit, upper) {
  // A local frame follows the 17 degree offset of the gallery and the
  // main stairs. Leave space for the mapped approach to the stair portal.
  const hall = localFrame(kit, -51.637, 53.93543, 0.303);
  if (!upper) {
    billiards(localFrame(hall, -4.7, -6.68), false);
    // The map cuts walls at waist height. Carry the screen on the
    // marble wall panel visible behind the two machines.
    hall.box(8.078, 1.42, -4.56, 0.177, 2.84, 2.21, 0xc0ad95);
    hall.box(7.941, 2.38, -4.56, 0.102, 0.55, 0.985, iron);
    hall.box(7.892, 2.38, -4.56, 0.011, 0.484, 0.915, 0x67b0c2);
    return;
  }
  billiards(localFrame(hall, 5.38, 11.77, Math.PI / 2), true);
  catalogue(localFrame(hall, 5.31, 13.89));
  for (const side of [-1, 1])
    chair(hall, 5.38 + side * 2.186, 11.32, (side * Math.PI) / 2, 0x3f6180);
}
