import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";

import { streetHeading as angle } from "./v78-street.js";

// Two separate platforms on Koshtoyantsa. Street and bearings use the
// existing OSM centreline (ways 1160202586–88). Site registration is
// approximate. See docs/V78_PHOTOS.md for the two panorama references.
// Local +X is the vehicle heading and +Z is the passenger-door side.
export const busStops = [
  {
    platform: 1682383198,
    stop: 10758731665,
    x: 142.48,
    z: 115.4,
    yaw: angle + Math.PI,
    route: "667",
    terminus: "Олимпийская деревня",
  },
  {
    platform: 1682383200,
    stop: 10758731664,
    x: 81.46,
    z: 119.76,
    yaw: angle,
    route: "м27",
    terminus: "Проезд Карамзина",
  },
];
const glass = 0x203448,
  rim = 0x101c2a,
  blue = 0x2884e5,
  silver = 0xacbbc7,
  white = 0xeaf0f6;
const road = -0.16,
  lane = 1.575,
  pavement = 0.117,
  shelter = 7.21;

// Smooth corners on the main bands without separate draw calls for each
// window or side panel. Both stops share the same shell and wave geometry.
function shell() {
  const vertices = [],
    colors = [],
    normals = [],
    indices = [],
    color = new THREE.Color();
  // Rounded rectangles with continuous corner normals.
  for (const [floor, height, x, z, r, tint] of [
    [0.192, 0.102, 5.91, 1.22, 0.246, 0x243b52],
    [0.28, 0.821, 5.996, 1.253, 0.29, blue],
    [1.09, 1.802, 5.977, 1.239, 0.283, rim],
    [2.884, 0.123, 5.91, 1.218, 0.277, 0x499be8],
    [3, 0.241, 4.71, 1.094, 0.313, 0x519fed],
  ]) {
    const base = vertices.length / 3,
      steps = 4,
      loop = (steps + 1) * 4;
    color.setHex(tint);
    for (let i = 0; i < loop; i++) {
      const corner = Math.floor(i / (steps + 1)),
        a = ((corner + (i % (steps + 1)) / steps) * Math.PI) / 2;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const u = (corner === 0 || corner === 3 ? 1 : -1) * (x - r) + dx * r;
      const v = (corner <= 1 ? 1 : -1) * (z - r) + dz * r;
      for (let j = 0; j < 3; j++) {
        vertices.push(u, floor + (j ? height : 0), v);
        normals.push(...(j === 2 ? [0, 1, 0] : [dx, 0, dz]));
        colors.push(color.r, color.g, color.b);
      }
      const m = base + i * 3,
        n = base + ((i + 1) % loop) * 3;
      indices.push(m, m + 1, n, n, m + 1, n + 1);
      if (i > 0 && i < loop - 1) indices.push(base + 2, n + 2, m + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [key, data] of [
    ["position", vertices],
    ["color", colors],
    ["normal", normals],
  ])
    geo.setAttribute(key, new THREE.Float32BufferAttribute(data, 3));
  geo.setIndex(indices);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
  });
  material.userData.darkColor = 0xd4e7ff;
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "Голубой городской автобус";
  return mesh;
}

function trim() {
  const k = landmarkKit("Окна, двери, колёса и крыша автобуса");
  const { box, dot, beam } = k;
  for (const side of [-1, 1]) {
    for (const x of [-3.29, 3.37]) {
      dot(x, 0.49, side * 1.235, 0.529, rim, 0, 0.079);
      dot(x, 0.49, side * 1.245, 0.48, 0x25313c, 0, 0.195);
      dot(x, 0.49, side * 1.346, 0.318, 0x69798a);
      dot(x, 0.49, side * 1.361, 0.237, silver);
      dot(x, 0.49, side * 1.374, 0.107, iron);
    }
    for (let i = 0; i < 8; i++) {
      const x = -4.969 + 1.414 * i;
      box(x, 1.781, side * 1.241, 1.362, 1.236, 0.015, glass);
      box(x, 2.139, side * 1.254, 1.364, 0.426, 0.013, 0x314d64);
      box(x, 2.41, side * 1.255, 1.36, 0.026, 0.015, iron);
    }
    box(0, 0.307, side * 1.261, 11.285, 0.058, 0.02, 0x1d63bb);
    box(0, 2.849, side * 1.232, 11.32, 0.031, 0.023, blue);
    box(5.65, 1.923, side * 1.26, 0.134, 1.933, 0.061, blue);
    // Fold-out mirrors and the hook-shaped running lights.
    beam([5.67, 2.518, side * 1.189], [6.17, 2.587, side * 1.493], 0.074, rim);
    box(6.152, 2.363, side * 1.472, 0.139, 0.435, 0.18, rim);
    box(5.992, 0.607, side * 0.858, 0.033, 0.357, 0.256, rim);
    box(6.015, 0.718, side * 0.86, 0.019, 0.066, 0.235, white, 0, "light");
    box(6.015, 0.546, side * 0.952, 0.018, 0.295, 0.052, 0xeafaff, 0, "light");
    box(-5.989, 0.786, side * 0.926, 0.04, 0.86, 0.187, rim);
    for (const y of [0.548, 0.746, 1.025])
      dot(
        -6.017,
        y,
        0.925 * side,
        0.062,
        y === 0.746 ? white : 0xed4848,
        Math.PI / 2,
      );
    for (const x of [-5.574, -1.762, 2.759, 5.46])
      box(x, 0.59, side * 1.269, 0.142, 0.043, 0.018, 0xffbc53, 0, "light");
  }
  for (const x of [-4.864, 0.406, 4.754]) {
    box(x, 1.393, 1.275, 1.382, 2.292, 0.04, rim);
    for (const dir of [-1, 1]) {
      box(x + dir * 0.326, 1.388, 1.302, 0.569, 1.933, 0.021, 0x243848);
      box(x + dir * 0.326, 1.915, 1.316, 0.56, 0.854, 0.017, 0x39536a);
      box(x + dir * 0.32, 1.022, 1.313, 0.539, 0.041, 0.018, 0x607382);
    }
    box(x, 0.274, 1.306, 1.319, 0.043, 0.027, silver);
  }
  // The wide dark windscreen and the smaller rear display.
  box(5.958, 1.649, 0, 0.105, 1.611, 1.984, rim);
  box(6.013, 1.674, 0, 0.016, 1.387, 1.843, 0x233d51);
  box(6.025, 2.021, 0, 0.015, 0.644, 1.831, 0x365370);
  box(-5.981, 2.056, 0, 0.03, 1.022, 1.81, glass);
  box(-5.99, 1.103, 0, 0.057, 1.173, 1.565, blue);
  for (const x of [-6.033, 6.025])
    box(x, 0.38, 0, 0.019, 0.137, 0.489, 0xffd870);
  for (const side of [-1, 1])
    beam(
      [6.035, 0.989, side * 0.313],
      [6.035, 1.322, side * 0.851],
      0.022,
      rim,
    );
  box(-0.12, 3.249, 0, 4.771, 0.061, 1.46, 0x7592a9);
  for (const x of [-1.471, -0.089, 1.299]) {
    k.round(x, 3.294, 0, 0.556, 0.055, iron);
    k.round(x, 3.335, 0, 0.159, 0.033, silver);
    for (let j = -2; j <= 2; j++)
      box(x + j * 0.148, 3.326, 0, 0.027, 0.014, 0.85, 0x778698);
  }
  return k.finish();
}
const iron = 0x47535d;

// Thin paired ribbons with a white wave on each side under the roofline.
function wave() {
  const positions = [],
    indices = [];
  for (const side of [-1, 1])
    for (const layer of [-0.025, 0.025]) {
      const n = 20 * 10;
      for (let i = 0; i <= n; i++) {
        const x = 11.11 * (i / n - 0.5),
          y = 2.631 + layer + 0.084 * Math.sin((i * Math.PI) / 5);
        const v = positions.length / 3;
        positions.push(x, y - 0.014, side * 1.258, x, y + 0.014, side * 1.258);
        if (i < n) indices.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    color: white,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = 0xb3cde4;
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "Волна над окнами";
  return mesh;
}

function platform() {
  const k = landmarkKit("Павильон у кампуса");
  const { box } = k,
    v = shelter;
  // Open from the carriageway, information cabinet on the short side.
  box(0, 2.51, v, 5.71, 0.122, 2.272, 0x7f888e);
  box(0, 2.556, v, 5.778, 0.073, 2.303, 0xb7bdc1);
  box(0, 2.45, v - 1.11, 5.717, 0.074, 0.061, 0xba9e7d);
  box(-1.847, 1.245, v, 0.32, 2.363, 1.403, 0xd1d4d7);
  for (const s of [-1, 1]) {
    box(s * 1.864, 1.238, v + 0.72, 0.128, 2.489, 0.229, iron);
    box(s * 1.464, 0.347, v + 0.432, 0.124, 0.658, 0.396, iron);
    box(s * 1.468, 0.494, v + 0.412, 0.087, 0.067, 0.516, 0x272f39);
    box(-1.847 + s * 0.176, 1.315, v, 0.025, 1.882, 1.121, 0x416898);
    for (const j of [0, 1, 2, 3])
      box(-1.847 + s * 0.196, 1.913 - 0.134 * j, v, 0.015, 0.045, 0.821, white);
  }
  for (const z of [-0.1, 0.033, 0.166])
    box(0, 0.503, v + 0.316 + z, 3.21, 0.085, 0.12, 0x83543a);
  box(0, 0.848, v + 0.614, 3.262, 0.159, 0.063, 0x94684c);
  for (let i = 0; i < 3; i++)
    box(-1.25 + i * 1.25, 1.328, v + 0.722, 0.037, 2.187, 0.063, silver);
  box(0, 1.244, v + 0.717, 3.718, 0.043, 0.064, silver);
  for (const s of [-1, 1]) {
    box(s * 2.559, 0.328, v, 0.322, 0.647, 0.319, 0x7c888e);
    box(s * 2.559, 0.652, v, 0.288, 0.038, 0.286, iron);
  }
  box(5.58, 1.562, 3.528, 0.075, 3.139, 0.075, silver);
  box(5.58, 2.932, 3.528, 0.057, 0.857, 0.703, 0x1675d4);
  for (const s of [-1, 1]) {
    box(5.58 + s * 0.038, 2.972, 3.528, 0.024, 0.467, 0.574, white);
    box(5.58 + s * 0.055, 2.968, 3.528, 0.013, 0.232, 0.429, rim);
    box(5.58 + s * 0.063, 3.004, 3.528, 0.012, 0.097, 0.379, white);
    for (const delta of [-0.146, 0.146])
      box(5.58 + s * 0.058, 2.826, 3.528 + delta, 0.024, 0.083, 0.061, rim);
  }
  // One sheet of tinted glass. Never writes into the depth of the roofs.
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.564, 2.15),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: 0x5c8799,
    }),
  );
  sheet.material.userData.darkColor = 0x99aebe;
  sheet.material.forceSinglePass = true;
  sheet.position.set(0, 1.351, v + 0.732);
  const group = k.finish();
  group.add(sheet);
  return group;
}

function street(batches, stop) {
  const c = Math.cos(stop.yaw),
    s = Math.sin(stop.yaw);
  const part = (x, y, z, w, h, d, tint, angle = 0, shape = "box") => {
    const v = z + lane;
    batches.add(
      shape,
      tint,
      stop.x + c * x + s * v,
      road + y,
      stop.z - s * x + c * v,
      w,
      h,
      d,
      stop.yaw + angle,
    );
  };
  part(0, 0.003, 0, 13.073, 1, 4.132, 0xffffff, 0, "shadow");
  part(0, 0.119, shelter, 6.714, 1, 3.449, 0xffffff, 0, "shadow");
  part(0, 0.049, 5.344, 19.1, 0.13, 7.598, 0xb6b8b8);
  part(0, 0.096, 1.631, 19.09, 0.075, 0.165, 0xe2dfd8);
  // Connected yellow zigzag and end bars, as seen at the two kerbs.
  const mark = (x, z, X, Z) => {
    const l = Math.hypot(X - x, Z - z);
    part(
      (x + X) / 2,
      0.023,
      (z + Z) / 2,
      l + 0.025,
      0.011,
      0.092,
      0xf5c853,
      -Math.atan2(Z - z, X - x),
    );
  };
  const n = stop.platform === 1682383200 ? 6 : 5;
  const half = n * 1.86;
  for (let j = 0; j < n; j++) {
    const x = -half + j * 3.72;
    mark(x, 1.492, x + 1.14, 0.067);
    mark(x + 1.14, 0.067, x + 3.72, 1.492);
  }
  for (const x of [-half, half]) mark(x, 0.067, x, 1.492);
}

// Clear the pavement before meshing. Preserve the seed of every other bank.
export function snowOnFrontage(x, z, halfLength, halfWidth, yaw) {
  if (z < 95 || z > 137 || x < 14 || x > 165) return false;
  const along =
    Math.abs(Math.cos(yaw - angle)) * halfLength +
    Math.abs(Math.sin(yaw - angle)) * halfWidth;
  const across =
    Math.abs(Math.sin(yaw - angle)) * halfLength +
    Math.abs(Math.cos(yaw - angle)) * halfWidth;
  const dx = x - 61.575,
    dz = z - 121.169;
  const u = Math.cos(angle) * dx - Math.sin(angle) * dz,
    v = Math.sin(angle) * dx + Math.cos(angle) * dz;
  if (
    u >= -2.32 - along &&
    u <= 11 + along &&
    v >= 3 - across &&
    v <= 9 + across
  )
    return true;
  if (Math.abs(u) < 5 + along && v >= -13.7 - across && v <= 9 + across)
    return true;
  if (u >= -42 - along && u <= 37 + along && v < 0 && v >= -5.7 - across)
    return true;
  return busStops.some((stop) => {
    const a = stop.yaw,
      sx = x - stop.x,
      sz = z - stop.z;
    const du = Math.cos(a) * sx - Math.sin(a) * sz,
      dv = Math.sin(a) * sx + Math.cos(a) * sz;
    return (
      Math.abs(du) < 9.55 + along && dv >= 3.09 - across && dv <= 10.73 + across
    );
  });
}

export function createBusStops(batches) {
  const group = new THREE.Group();
  group.name = "В-78 · остановки на улице Коштоянца";
  const body = shell(),
    parts = trim(),
    ribbon = wave(),
    booth = platform();
  for (const [index, stop] of busStops.entries()) {
    street(batches, stop);
    const local = new THREE.Group();
    local.name = "РТУ МИРЭА и Академия при Президенте РФ · " + stop.route;
    local.position.set(
      stop.x + lane * Math.sin(stop.yaw),
      road,
      stop.z + lane * Math.cos(stop.yaw),
    );
    local.rotation.y = stop.yaw;
    local.userData = {
      approximate: true,
      platform: stop.platform,
      stop: stop.stop,
      routingStatus: "display-only",
    };
    const sign = landmarkKit("Маршрут на табло");
    sign.sign(
      5.995,
      2.625,
      0,
      1.898,
      0.271,
      [stop.route + "  " + stop.terminus],
      {
        angle: Math.PI / 2,
        color: "#ebec74",
        background: "#142326",
        resolution: 256,
      },
    );
    sign.sign(-6.01, 2.708, 0, 0.687, 0.238, [stop.route], {
      angle: -Math.PI / 2,
      color: "#ebec74",
      background: "#142326",
      resolution: 256,
    });
    const close = new THREE.LOD();
    const details = sign.finish();
    details.add(index ? ribbon.clone() : ribbon);
    close.addLevel(details, 0);
    // The automatic portrait view of a stop is ~72 m from the bus. Keep
    // both the destination and the white wave there, even on zoom-in.
    close.addLevel(new THREE.Group(), 92, 0.13);
    const shelterModel = index ? booth.clone() : booth;
    shelterModel.position.y = pavement;
    local.add(
      index ? body.clone() : body,
      index ? parts.clone() : parts,
      shelterModel,
      close,
    );
    group.add(local);
  }
  return group;
}
