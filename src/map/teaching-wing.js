import { panels, seal } from "./facade-panels.js";

// The long side and the signed end meet at the existing plan corner.
// Offsets in this file are measured along these two edges, not along X/Z.
// The slight kink in the end wall is retained in both panes and cladding.
const corner = [239.445, 60.7674];
const elbow = [242.09, 52.8754];
const end = [244.254, 46.2334];
const bearing = Math.atan2(corner[1] - end[1], end[0] - corner[0]);
const width = Math.hypot(end[1] - corner[1], end[0] - corner[0]);
const c = Math.cos(bearing),
  s = Math.sin(bearing);

export function wingPoint(u, v) {
  return [corner[0] + c * u + s * v, corner[1] - s * u + c * v];
}

// Project a complete four-storey ribbon across the individual collinear
// room edges. A narrow, solid infill divides each pair on the end wall.
export function isWingReturn(x, z, nx, nz) {
  const u = c * (x - corner[0]) - s * (z - corner[1]);
  const v = s * (x - corner[0]) + c * (z - corner[1]);
  return nx < -0.22 && nz > 0.88 && Math.abs(u) < 1.15 && v > -56.45 && v < 0;
}
export function isWingEnd(x, z, nx, nz) {
  return (
    nx > 0.89 &&
    nz > 0.23 &&
    nz < 0.47 &&
    Math.abs(s * (x - corner[0]) + c * (z - corner[1])) < 0.08 &&
    z > 46.23 &&
    z < 60.77
  );
}

export function endWindows(glass, frame, axes, detail) {
  const firstLength = Math.hypot(elbow[0] - corner[0], elbow[1] - corner[1]);
  for (const [a, b, start] of [
    [corner, elbow, 0],
    [elbow, end, firstLength],
  ]) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / length,
      dz = (b[1] - a[1]) / length;
    const pane = (batch, left, right, y, h, color, d) => {
      const lo = Math.max(0, left - start),
        hi = Math.min(length, right - start);
      if (hi - lo < 0.002) return;
      // Reverse winding to match the outward normals of the ribbon batches.
      batch.pane(
        a[0] + hi * dx - dz * d,
        a[1] + hi * dz + dx * d,
        (lo - hi) * dx,
        (lo - hi) * dz,
        y,
        h,
        color,
      );
    };
    for (const [i, y] of axes.entries()) {
      const x = width * 0.55;
      pane(frame, x - 2.36, x + 2.36, y + 0.03, 1.22, 0x354655, 0.041);
      pane(frame, x - 2.31, x + 2.31, y - 0.018, 1.1, 0xe5e8e4, 0.059);
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const mid = x + sign * (1.015 + j * 0.82);
          pane(
            (i + j + sign) % 3 ? glass : frame,
            mid - 0.38,
            mid + 0.38,
            y - 0.01,
            0.986,
            (i + j + sign) % 3 ? 0xe4f3fc : 0x5683a6,
            0.079,
          );
        }
      }
      if (detail) {
        pane(frame, x - 2.38, x + 2.38, y - 0.57, 0.1, 0xe4e4dc, 0.13);
        pane(frame, x - 2.33, x + 2.33, y + 0.481, 0.08, 0x42566c, 0.085);
      }
    }
  }
}

function loadingBay(kit) {
  // The door in the photo is recessed in the first full module around the
  // corner. It is a visual landmark only, with no access or wayfinding flag.
  const a = [229.682, 57.5154],
    b = [235.502, 59.4254];
  const angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
  const dx = Math.cos(angle),
    dz = -Math.sin(angle);
  const local = (u, y, v) => [
    a[0] + u * dx - v * dz,
    y,
    a[1] + u * dz + v * dx,
  ];
  const part = (u, y, v, w, h, d, color) =>
    kit.box(...local(u, y, v), w, h, d, color, angle);
  const door = 4.23;
  part(door, 1.64, 0.035, 2.77, 2.76, 0.09, 0x546875);
  for (const sign of [-1, 1]) {
    part(
      door + sign * 0.641,
      1.65,
      0.103,
      1.26,
      2.58,
      0.095,
      sign > 0 ? 0x94a4b0 : 0xb9c4cc,
    );
    part(door + sign * 0.115, 1.52, 0.185, 0.043, 0.24, 0.08, 0x4c5a60);
  }
  part(door, 3.036, 0.28, 2.97, 0.13, 0.71, 0x9ca5ae);
  part(door, 0.189, 0.5, 2.93, 0.41, 1.05, 0xb7b9b8);
  // A sloping slab, its high end level with the threshold.
  const q = (x, y, v) => local(door + x, y, v);

  const rampFaces = panels(q);
  const { face } = rampFaces;
  const w = 1.485;
  face(
    [-w, 0.398, 1.02],
    [w, 0.398, 1.02],
    [w, -0.066, 5.25],
    [-w, -0.066, 5.25],
    0xc3c6c1,
    0xe0ded2,
  );
  for (const sign of [-1, 1]) {
    const x = sign * w;
    face(
      [x, -0.24, 1.02],
      [x, -0.24, 5.25],
      [x, -0.066, 5.25],
      [x, 0.398, 1.02],
      0x8e9293,
      0xb1b5b4,
    );
    kit.beam(q(x, 0.442, 1.02), q(x, -0.021, 5.25), 0.108, 0xadb4b5);
  }
  // Condensers and short service conduits are attached to the wall.
  for (const [u, y] of [
    [0.38, 3.36],
    [1.5, 3.36],
    [2.67, 3.91],
    [5.53, 3.55],
  ]) {
    part(u, y, 0.246, 0.87, 0.635, 0.43, 0xc0c7ca);
    const [x, h, z] = local(u - 0.092, y, 0.475);
    kit.dot(x, h, z, 0.242, 0x646e79, angle);
    for (let i = -1; i <= 1; i++)
      part(u - 0.092, y + 0.11 * i, 0.494, 0.43, 0.031, 0.024, 0xbcc4c5);
    part(u - 0.04, y - 0.348, 0.263, 0.99, 0.053, 0.47, 0x76828b);
    part(u + 0.512, (y + 2.73) / 2, 0.092, 0.052, y - 2.7, 0.071, 0x687889);
  }
  part(2.42, 2.746, 0.094, 5.111, 0.052, 0.09, 0x747c86);
  return rampFaces.mesh(
    { id: "teaching-wing" },
    "В-78 · пандус у торца",
    "service-ramp",
  );
}

export function finishTeachingWing(kit, detail) {
  const mark = (u, y, v) => {
    const [x, z] = wingPoint(u, v);
    return [x, y, z];
  };
  const trim = (u, y, v, w, h, d, color) =>
    kit.box(...mark(u, y, v), w, h, d, color, bearing);
  const coat = panels((u, y, v) =>
    mark(2.09 + u * 1.14, 16.046 + y * 1.14, 0.15 + v),
  );
  seal(coat, 0, 0);
  kit.sign(...mark(8.92, 16.145, 0.17), 10.99, 2.22, ["РТУ МИРЭА"], {
    angle: bearing,
    color: "#153790",
    nightInk: 0x94c9ff,
  });
  trim(width / 2, 0.14, 0.042, width, 0.772, 0.177, 0x666d76);
  trim(width / 2, 0.536, 0.069, width, 0.055, 0.18, 0xb2b5b4);
  trim(2.13, 3.04, 0.109, 1.82, 0.395, 0.081, 0x163872);
  trim(2.13, 3.04, 0.155, 1.035, 0.034, 0.016, 0xb4c9e8);
  trim(width * 0.797, 18.386, 0.007, width * 0.41, 0.405, 0.18, 0xdedbcf);
  trim(width * 0.797, 18.61, 0.041, width * 0.412, 0.061, 0.28, 0x46525b);
  trim(width * 0.296, 18.275, 0.041, width * 0.594, 0.061, 0.28, 0x46525b);
  const mesh = coat.mesh(
    { id: "teaching-wing" },
    "В-78 · герб на торце",
    "end-emblem",
  );
  if (detail) mesh.add(loadingBay(kit));
  return mesh;
}
