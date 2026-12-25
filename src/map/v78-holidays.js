import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";
import { sampleEntranceWalk } from "./entrance-walk.js";

// The rounded inflatable and the blue gift sack on the eastern lawn.
// Local +Z faces someone approaching along the alley from the checkpoint.
export function winterHost() {
  const k = landmarkKit("Дед Мороз с синим мешком");
  const { oval, beam, round } = k;
  const red = 0xd42e36,
    wool = 0xfff6e2,
    gold = 0xf5bd56,
    blush = 0xfaab87,
    face = 0xffcea4,
    blue = 0x284f9b;
  // Hem, puffy coat, belt, white placket and stand-up collar.
  oval(0, 1.304, 0, 1.06, 1.294, 0.945, red);
  oval(0, 0.873, 0, 1.115, 0.798, 0.99, red);
  oval(0, 0.275, 0, 1.193, 0.302, 1.048, wool);
  oval(0, 1.191, 0, 1.124, 0.126, 1.014, 0xa21f31);
  oval(0, 1.274, 0.879, 0.142, 1.032, 0.107, wool);
  oval(0, 1.186, 1.021, 0.174, 0.123, 0.064, gold);
  oval(0, 1.188, 1.068, 0.119, 0.078, 0.043, red);
  for (const a of [-1, 1]) {
    oval(a * 0.144, 0.974, 1.003, 0.097, 0.192, 0.075, red, 0, -a * 0.45);
    oval(a * 0.683, 2.38, 0.014, 0.286, 0.594, 0.353, red, 0, -a * 0.809);
    oval(a * 0.767, 2.47, 0.029, 0.185, 0.572, 0.356, wool, 0, -a * 0.809);
    oval(a * 0.992, 1.849, 0, 0.313, 0.647, 0.334, red, 0, a * 0.857);
    oval(a * 1.369, 1.512, 0.021, 0.247, 0.184, 0.302, wool, 0, a * 0.883);
    oval(a * 1.555, 1.396, 0.053, 0.192, 0.209, 0.198, red);
    oval(a * 1.442, 1.437, 0.189, 0.096, 0.117, 0.106, 0xc52936);
  }
  // Face, moustache, beard and cap.
  oval(0, 2.915, 0.016, 0.681, 0.748, 0.599, face);
  oval(0, 3.456, -0.033, 0.569, 0.456, 0.542, red);
  oval(0.168, 3.773, 0.019, 0.296, 0.194, 0.28, red, 0, -0.394);
  oval(0.449, 3.748, 0.043, 0.163, 0.167, 0.167, wool);
  oval(0, 3.42, 0.006, 0.693, 0.209, 0.641, wool);
  oval(0, 2.324, 0.212, 0.789, 0.444, 0.683, wool);
  for (const a of [-1, 1]) {
    oval(a * 0.576, 2.628, 0.209, 0.159, 0.372, 0.33, wool, 0, a * 0.52);
    oval(a * 0.389, 2.807, 0.456, 0.119, 0.068, 0.035, blush);
    oval(a * 0.228, 3.133, 0.533, 0.137, 0.051, 0.056, wool, 0, -a * 0.246);
    oval(a * 0.228, 2.967, 0.571, 0.093, 0.109, 0.039, 0xffffff);
    oval(a * 0.224, 2.966, 0.604, 0.06, 0.073, 0.023, 0x20324d);
    oval(a * 0.22 - 0.018, 2.99, 0.625, 0.019, 0.02, 0.012, 0xffffff);
    oval(a * 0.222, 2.551, 0.791, 0.331, 0.156, 0.172, wool, 0, -a * 0.264);
  }
  oval(0, 2.486, 0.87, 0.146, 0.069, 0.056, 0xae4241);
  oval(0, 2.746, 0.633, 0.124, 0.119, 0.141, 0xffb899);

  oval(1.746, 0.524, 0.105, 0.529, 0.556, 0.535, blue);
  oval(1.74, 0.884, 0.091, 0.337, 0.544, 0.357, blue);
  oval(1.887, 1.562, 0.116, 0.176, 0.198, 0.155, blue, 0, -0.494);
  round(1.777, 1.36, 0.137, 0.159, 0.103, gold);
  for (const side of [-1, 1])
    beam(
      [1.778, 1.367, 0.249],
      [1.84 + side * 0.103, 1.055, 0.416],
      0.034,
      gold,
    );

  // The simplified white embroidery follows the coat instead of a decal.
  const stitch = landmarkKit("Вышивка на шубе");
  for (const a of [-1, 1]) {
    for (const [x, y, z, r] of [
      [0.552, 0.825, 0.858, 0.174],
      [0.501, 1.694, 0.781, 0.125],
    ]) {
      const theta = 0.59 * a;
      const at = (u, v) => [
        x * a + u * Math.cos(theta),
        y + v,
        z - u * Math.sin(theta),
      ];
      for (let j = 0; j < 6; j++) {
        const d = (j * Math.PI) / 3,
          p = (h, t = 0) =>
            at(
              r * (h * Math.sin(d) + t * Math.cos(d)),
              r * (h * Math.cos(d) - t * Math.sin(d)),
            );
        stitch.beam(p(0), p(1), 0.018, wool);
        for (const v of [-1, 1])
          stitch.beam(p(0.58), p(0.81, v * 0.213), 0.014, wool);
      }
    }
  }
  const group = k.finish();
  const inflated = group.getObjectByName("sphere-stone");
  inflated.geometry.dispose();
  inflated.geometry = new THREE.SphereGeometry(1, 12, 8);
  const close = new THREE.LOD();
  close.addLevel(stitch.finish(), 0);
  close.addLevel(new THREE.Group(), 37, 0.15);
  group.add(close);
  group.position.set(60.52, -0.15, 54.55);
  group.rotation.y = -0.91;
  group.userData.approximate = true;
  return group;
}

// Warm festoon bulbs follow the existing lamp posts. The winter booths
// sit in the gaps between benches, off the shovellers' walking lines.
export function festiveAlley() {
  const k = landmarkKit("Гирлянды и зимние домики");
  const wire = 0x594e43;
  for (let i = 0; i < 5; i++) {
    const d = 8.15 + i * 10.85;
    const point = (t) => {
      const p = sampleEntranceWalk(d, (2 * t - 1) * 6.87);
      return [p.x, 3.719 - 1.42 * t * (1 - t), p.z];
    };
    for (let n = 0; n < 16; n++) {
      const a = point(n / 16),
        b = point((n + 1) / 16);
      k.beam(a, b, 0.021, wire);
      const [x, y, z] = point((n + 0.5) / 16);
      k.box(x, y - 0.064, z, 0.027, 0.123, 0.027, wire);
      k.sphere(x, y - 0.159, z, 0.062, n % 3 ? 0xffdda3 : 0xfff0cc, "light");
    }
  }
  for (const [d, side] of [
    [18.55, -1],
    [32.01, -1],
    [32.01, 1],
    [45.42, 1],
  ]) {
    const p = sampleEntranceWalk(d, 5.48 * side),
      yaw = p.heading - (side * Math.PI) / 2;
    const part = (x, h, v, w, H, D, color, style = "stone", roll = 0) => {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      k.box(
        p.x + x * c + v * s,
        h,
        p.z - x * s + v * c,
        w,
        H,
        D,
        color,
        yaw,
        style,
        roll,
      );
    };
    part(0, 1.012, 0, 2.284, 2.06, 1.407, 0xe3dccb);
    part(0, 1.416, 0.712, 1.766, 0.938, 0.102, 0x684d40);
    part(0, 0.944, 0.777, 2.012, 0.079, 0.289, 0x966142);
    for (const a of [-1, 1]) {
      part(
        0.611 * a,
        2.16,
        0,
        1.306,
        0.128,
        1.616,
        0x405e4e,
        "stone",
        -a * 0.223,
      );
      part(
        0.611 * a,
        2.211,
        0,
        1.312,
        0.075,
        1.64,
        0xf2f5f6,
        "stone",
        -a * 0.223,
      );
      part(a * 0.917, 1.444, 0.738, 0.128, 1.017, 0.148, 0x216344);
      part(a * 0.916, 1.842, 0.843, 0.186, 0.166, 0.122, 0xb62937);
    }
    for (let j = 0; j < 7; j++) {
      part((j - 3) * 0.286, 1.885, 0.784, 0.294, 0.13, 0.12, 0x226140);
      part(
        (j - 3) * 0.286,
        1.828,
        0.862,
        0.065,
        0.067,
        0.073,
        0xffda82,
        "light",
      );
      part(
        (j - 3) * 0.286,
        1.057,
        0.742,
        0.143,
        0.152,
        0.108,
        j % 2 ? 0xb34437 : 0xf0bc7f,
      );
    }
    for (let j = 0; j < 12; j++)
      part((j - 5.5) * 0.177, 0.525, 0.693, 0.028, 0.863, 0.078, 0xfcf1db);
  }
  const group = k.finish();
  const bulbs = group.getObjectByName("sphere-light");
  bulbs.geometry.dispose();
  bulbs.geometry = new THREE.IcosahedronGeometry(1, 0);
  return group;
}
