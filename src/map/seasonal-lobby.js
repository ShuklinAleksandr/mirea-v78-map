import { landmarkKit } from "./landmark-kit.js";

// Removable decorations observed in December. Coordinates are illustrative
// offsets from the actual walls. They must never become map destinations.
const greens = [0x104e42, 0x236148, 0x175547, 0x31795a, 0x2d6952];
const ornaments = [0xcf2e44, 0xffdb8e, 0x385582, 0xf5edf0];

function fir({ cone, box, sphere }, x, z, size) {
  box(x, 0.155 * size, z, 0.32 * size, 0.31 * size, 0.32 * size, 0x925439);
  for (let i = 0; i < 5; i++) {
    const r = (0.57 - 0.091 * i) * size;
    const h = (0.32 + 0.31 * i) * size;
    cone(x, h + 0.39 * size, z, r, 0.78 * size, greens[i], 0.41 * i);
    const count = 11 - i;
    for (let n = 0; n < count; n++) {
      const angle = (Math.PI * 2 * n) / count + 0.35 * i;
      const t = 0.14 + 0.06 * Math.sin(angle * 3);
      sphere(
        x + r * (1 - t) * Math.cos(angle),
        h + t * 0.78 * size,
        z + r * (1 - t) * Math.sin(angle),
        size * 0.047,
        ornaments[(i + n * 3) % 4],
      );
    }
  }
  sphere(x, 2.305 * size, z, 0.082 * size, 0xffcc79);
}

function garland({ box, beam, sphere }, start, end) {
  const [x, y, z] = start;
  const dx = end[0] - x,
    dy = end[1] - y,
    dz = end[2] - z;
  const count = Math.ceil(Math.hypot(dx, dy, dz) / 0.54);
  for (let i = 0; i < count; i++) {
    const a = i / count,
      b = (i + 1) / count;
    const X = x + dx * a,
      Y = y + dy * a,
      Z = z + dz * a;
    beam([X, Y, Z], [x + dx * b, y + dy * b, z + dz * b], 0.128, greens[i % 5]);
    if (i % 2 === 0) {
      // Ribbon and two folded loops against the green rail.
      const turn = dx === 0 ? Math.PI / 2 : 0;
      box(X, Y - 0.09, Z, 0.055, 0.27, 0.15, 0xb52138, turn);
      for (const side of [-1, 1])
        box(
          X + Math.cos(turn) * 0.064 * side,
          Y + 0.05,
          Z - Math.sin(turn) * 0.064 * side,
          0.121,
          0.072,
          0.15,
          0xd73042,
          turn,
          "stone",
          0.52 * side,
        );
    } else {
      box(X, Y - 0.13, Z, 0.018, 0.23, 0.018, 0xf4c987);
      sphere(X, Y - 0.27, Z, 0.053, ornaments[(i >> 1) % 4]);
    }
  }
}

export function seasonalLobby(trees, rails = []) {
  // The small ornaments are only a few pixels wide in the cutaway.
  const kit = landmarkKit("Новогоднее оформление холла", 0, {
    sphereDetail: 0,
  });
  for (const [x, z, size] of trees) fir(kit, x, z, size);
  for (const [start, end] of rails) garland(kit, start, end);
  const group = kit.finish();
  group.userData.groundsSeason = "winter";
  group.visible = false;
  return group;
}
