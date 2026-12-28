import {
  iron,
  ink,
  porcelain,
  walnut,
  localFrame,
  cornflower,
  chair,
} from "./interior-furniture.js";

// The infill is a U, not a closed rectangle. Keep the centre open and
// lower only the parapet along the inner three edges, in the cutaway.
export function isGalleryRail(wall) {
  return (
    wall.source === "schematic-boundary" &&
    [wall.a, wall.b].every(
      ([x, z]) => x >= -1.84 && x <= 2.6 && z >= -38.76 && z <= -21.4,
    )
  );
}

function gallery(kit, floor) {
  const { round, beam, shade, box } = kit;
  const brass = 0xb68b52,
    rim = 0x6da4ad,
    gold = 0xe6c789;
  // Give the opening depth, without producing a selectable surface or
  // covering the actual lower floor when several storeys are visible.
  if (!floor.stacked) {
    box(0.369, -1.92, -30.11, 4.58, 0.12, 17.92, 0xb19879);
    for (const side of [-1, 1]) {
      box(0.37 + side * 2.235, -0.91, -30.11, 0.17, 1.927, 17.82, 0x927966);
      box(0.37, -0.91, -30.11 + side * 8.766, 4.44, 1.927, 0.207, 0x8d6747);
      box(0.37, -0.108, -30.11 + side * 8.616, 4.51, 0.245, 0.148, rim);
      for (let j = 0; j < 4; j++) {
        const z = -36.056 + j * 4.014;
        box(0.37 + side * 2.108, -0.138, z, 0.177, 0.388, 4.112, rim);
        box(
          0.37 + side * 2.115,
          -0.95,
          z + 1.977,
          0.24,
          1.855,
          0.251,
          0xb09d7c,
        );
        box(0.37 + side * 2.062, -0.288, z, 0.176, 0.075, 4, 0xaac6bc);
      }
    }
  }
  for (const { a, b } of floor.walls.filter(isGalleryRail)) {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (length < 0.08) continue;
    const at = (t, h) => [
      a[0] + t * (b[0] - a[0]),
      h,
      a[1] + t * (b[1] - a[1]),
    ];
    for (const [h, size, color] of [
      [0.109, 0.215, rim],
      [0.229, 0.076, brass],
      [0.78, 0.05, brass],
      [0.935, 0.09, walnut],
    ])
      beam(at(0, h), at(1, h), size, color);
    const count = Math.ceil(length / 0.358);
    for (let i = 0; i <= count; i++) {
      const [x, , z] = at(i / count, 0);
      round(x, 0.581, z, 0.022, 0.74, brass);
      if (i % 2 === 0) round(x, 0.685, z, 0.042, 0.107, gold);
    }
  }
  for (const side of [-1, 1]) {
    const x = 0.36 + side * 2.452;
    box(x + side * 0.39, 0.024, -29.89, 0.088, 0.029, 17.42, 0x956a46);
    for (let i = 0; i < 5; i++) {
      const z = -38 + i * 4.014;
      shade(x, z, 0.88, 0.88);
      round(x, 0.194, z, 0.194, 0.366, 0xd1ad75);
      round(x, 1.239, z, 0.117, 1.994, 0xedcb93);
      for (const y of [0.373, 2.208]) {
        round(x, y, z, 0.173, 0.106, brass);
        round(x, y + 0.094, z, 0.211, 0.085, gold);
      }
    }
    for (let j = 0; j < 4; j++) {
      const z = -35.993 + 4.014 * j;
      const apex = [x, 0.826, z];
      beam([x, 0.291, z - 1.923], apex, 0.046, brass);
      beam([x, 0.291, z + 1.923], apex, 0.046, brass);
    }
  }
}

export function labBench(kit, x, z, angle = 0) {
  kit.shade(x, z, 3.39, 1.27, angle);
  const { box, round } = localFrame(kit, x, z, angle);
  box(0, 0.414, 0, 3.148, 0.817, 1.016, 0xeaeae7);
  box(0, 0.856, 0, 3.233, 0.083, 1.157, ink);
  box(0, 0.911, 0, 3.189, 0.048, 1.119, porcelain);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = -1.24 + i * 0.62;
      box(a, 0.394, 0.517 * side, 0.59, 0.65, 0.028, 0xc1ced3);
      box(a, 0.642, 0.539 * side, 0.175, 0.038, 0.03, iron);
    }
    for (const v of [-0.192, 0.192])
      round(side * 1.464, 1.238, v, 0.023, 0.66, iron);
  }
  for (const v of [-0.192, 0.192]) box(0, 1.531, v, 2.97, 0.055, 0.04, iron);
  box(0, 1.268, 0, 2.962, 0.047, 0.431, iron);
  for (let i = 0; i < 4; i++) {
    const a = -1.048 + i * 0.255;
    round(a, 1.373, 0, 0.066, 0.148, i % 2 ? cornflower : 0x9b622f);
    round(a, 1.469, 0, 0.045, 0.045, porcelain);
  }
}

export function pirogovskayaInterior(kit, areas, floor, tile) {
  if (floor.id === "mp-1-floor2") {
    const fillId = floor.id + "-passage-0";
    if (areas.has(fillId) && floor.hasPirogovskayaPassages) {
      tile([fillId], { tint: 0xf3ddbf, repeat: 2.6 });
      gallery(kit, floor);
    }
  }
  if (floor.id !== "mp-1-floor1" || !areas.has("mp-1-floor1-area-169")) return;
  tile(["mp-1-floor1-area-169"], { tint: 0xe6d9c6, repeat: 3 });
  const { box, round, sphere } = kit;
  for (const side of [-1, 1]) {
    const x = 0.38 + 1.612 * side;
    box(x, 0.02, -43, 0.12, 0.02, 40.5, walnut);
    for (const z of [-60.15, -56.14, -52.14]) {
      box(x, 0.615, z, 0.38, 1.18, 0.394, porcelain);
      for (const y of [0.119, 1.18])
        box(x, y, z, 0.454, 0.157, 0.478, 0xc7b99e);
    }
    for (const z of [-58, -50.614]) {
      round(x, 0.21, z, 0.238, 0.411, 0x6d5549);
      round(x, 0.419, z, 0.254, 0.052, porcelain);
      sphere(x, 0.687, z, 0.339, 0x52886c);
    }
    for (const z of [-35.57, -29.59, -24.76]) {
      for (let i = -1; i <= 1; i++)
        chair(
          kit,
          x - 0.194 * side,
          z + i * 0.56,
          (-Math.PI / 2) * side,
          0x8c423e,
        );
    }
  }
}
