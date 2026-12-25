import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";

// The local smoking area is on the street side, near OSM 8557852876.
// Layouts are deliberately fixed. Neither zoom nor a season change moves
// a student. Keep both main door axes (44.46 and 55.03) open.
const groups = [
  [56.94, 107.39, 0.87, 6, 0.29],
  [57.25, 110.41, 1.046, 6, -0.14],
  [52.528, 109.66, 0.958, 5, 0.44],
];
const jackets = [
  0x21364e, 0xb75933, 0x354951, 0x435685, 0x536964, 0x957660, 0x346798,
  0x88405c, 0x27463f, 0x393e50, 0x2d3e61, 0xaf8b4e,
];
const skin = [0xeabd9c, 0xd79972, 0xb47755, 0xebbc95, 0xcb9271, 0xf0c7ad];
const hair = [0x403331, 0xc28348, 0x342a26, 0x332725, 0x83533f, 0xd6ac6f];
const accents = [0xf1ad44, 0xdadddf, 0x7d9de1, 0xe87f57, 0x6cb3ac, 0xad6e8d];
const soles = 0x293547;
const sleeves = 0x1e2d38;
const y0 = -0.096;

function student(kit, trim, { x, z, yaw, height, i }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const pos = (u, h, v) => [
    x + height * (c * u + s * v),
    y0 + height * h,
    z + height * (c * v - s * u),
  ];
  const box = (k, u, h, v, w, H, d, tint, roll = 0) =>
    k.box(
      ...pos(u, h, v),
      w * height,
      H * height,
      d * height,
      tint,
      yaw,
      "stone",
      roll,
    );
  const oval = (k, u, h, v, w, H, d, tint) =>
    k.oval(...pos(u, h, v), w * height, H * height, d * height, tint, yaw);
  const rod = (k, a, b, w, col) =>
    k.beam(pos(...a), pos(...b), height * w, col);
  const jacket = jackets[i % jackets.length],
    face = skin[(i * 5) % skin.length],
    locks = hair[(i * 5 + 4) % hair.length];
  const pants = [0x293447, 0x515e7b, 0x3a4548, 0x3c465d][i % 4];
  const scarf = accents[(i * 5) % 6],
    cap = i % 3 !== 1,
    backpack = i % 3 !== 0;
  const smoking = i % 3 === 0 || i === 10,
    phone = !smoking && i % 4 === 2;
  const tall = i % 4 === 2;
  const left = i % 2 ? 1 : -1;
  for (const a of [-1, 1]) {
    const f = a * left * 0.046;
    rod(
      kit,
      [a * (0.089 + 0.034 * Math.cos(i)), 0.093, f],
      [a * 0.075, 0.852, 0],
      0.115,
      pants,
    );
    box(
      kit,
      a * (0.089 + 0.034 * Math.cos(i)),
      0.073,
      f + 0.048,
      0.146,
      0.11,
      0.249,
      i % 4 === 1 ? soles : 0x55606c,
    );
    box(
      trim,
      a * (0.089 + 0.034 * Math.cos(i)),
      0.023,
      f + 0.048,
      0.151,
      0.041,
      0.256,
      i % 3 === 1 ? 0x1e2429 : 0xe6e4de,
    );
  }
  // Same outer volumes for close and distant views.
  const hem = tall ? 0.541 : 0.758;
  box(kit, 0, (hem + 1.358) / 2, 0, 0.393, 1.358 - hem, 0.286, jacket);
  oval(kit, 0, 1.301, 0, 0.227, 0.128, 0.16, jacket);
  box(trim, 0, (hem + 1.34) / 2, 0.145, 0.013, 1.34 - hem, 0.012, 0x8292a3);
  if (backpack) {
    box(kit, 0, 1.101, -0.201, 0.324, 0.45, 0.166, sleeves);
    box(trim, 0, 1.053, -0.296, 0.265, 0.227, 0.067, 0x384d68);
    box(trim, 0, 1.157, -0.334, 0.181, 0.019, 0.01, scarf);
    for (const a of [-1, 1])
      box(
        trim,
        a * 0.141,
        1.234,
        0.143,
        0.044,
        0.34,
        0.038,
        sleeves,
        -a * 0.105,
      );
  }
  box(kit, 0, 1.431, 0, 0.147, 0.165, 0.13, face);
  oval(
    kit,
    0,
    1.401,
    0.01,
    0.217,
    0.079,
    0.185,
    i % 3 ? scarf : jackets[(i + 2) % jackets.length],
  );
  if (i % 3) box(trim, 0.09, 1.293, 0.162, 0.083, 0.194, 0.047, scarf, 0.035);
  oval(kit, 0, 1.581, 0.017, 0.127, 0.151, 0.136, face);
  const hat = cap
    ? i % 4 === 1
      ? scarf
      : jackets[(i + 3) % jackets.length]
    : locks;
  oval(kit, 0, 1.675, -0.007, 0.143, cap ? 0.121 : 0.103, 0.144, hat);
  if (cap) {
    oval(trim, 0, 1.637, -0.003, 0.149, 0.044, 0.152, hat);
    if (i % 5 === 0) oval(trim, 0, 1.795, -0.012, 0.045, 0.045, 0.045, scarf);
  } else {
    oval(kit, 0, 1.568, -0.06, 0.139, 0.183, 0.09, locks);
    if (i % 2) oval(trim, 0.067, 1.434, -0.137, 0.079, 0.176, 0.065, locks);
  }
  for (const a of [-1, 1]) {
    oval(trim, a * 0.049, 1.578, 0.143, 0.014, 0.017, 0.011, 0x2a2530);
    if (i % 5 === 1)
      box(trim, a * 0.048, 1.583, 0.147, 0.092, 0.047, 0.018, 0x425160);
  }
  box(trim, 0, 1.512, 0.139, 0.044, 0.009, 0.012, 0x915d54);

  let source;
  for (const a of [-1, 1]) {
    const raised = a === left && (smoking || phone || i % 4 === 1);
    const elbow = [a * 0.255, raised ? 1.054 : 0.998, raised ? 0.177 : -0.025];
    const hand = raised
      ? smoking
        ? [a * 0.054, 1.453, 0.197]
        : [a * 0.103, 1.167, 0.334]
      : a === 1 && i % 3 === 0
        ? [a * 0.191, 0.72, 0.041]
        : [a * 0.148, 0.832, 0.165];
    rod(kit, [a * 0.185, 1.3, 0], elbow, 0.139, jacket);
    rod(kit, elbow, hand, 0.112, jacket);
    oval(trim, ...hand, 0.053, 0.063, 0.055, face);
    if (raised && smoking) {
      source = pos(a * 0.078, 1.491, 0.265);
      trim.beam(pos(0, 1.51, 0.151), source, 0.013, 0xedece5);
      trim.sphere(...source, 0.016, 0xff8843, "light");
    } else if (raised && phone) {
      box(trim, hand[0], 1.22, 0.342, 0.085, 0.173, 0.017, 0x172a3d);
      box(trim, hand[0], 1.222, 0.331, 0.071, 0.149, 0.011, 0x60b5e5);
    }
  }
  return source;
}

export function crowdLayout() {
  const result = [];
  for (const [x, z, r, n, angle] of groups)
    for (let k = 0; k < n; k++) {
      const i = result.length,
        a = angle + (k * Math.PI * 2) / n + 0.067 * Math.sin(i * 2.7),
        d = r + 0.075 * Math.sin(i * 1.72);
      result.push({
        i,
        x: x + d * Math.cos(a),
        z: z + d * Math.sin(a),
        yaw: -Math.PI / 2 - a + 0.216 * Math.sin(i * 3.48),
        height: 0.941 + 0.096 * (Math.sin(i * 2.47) + 1) * 0.5,
      });
    }
  return result;
}

export function createStudents({ add }) {
  const layout = crowdLayout();
  const bodies = landmarkKit("Студенты у проходной");
  const trim = landmarkKit("Лица, шарфы и рюкзаки");
  const sources = [];
  for (const person of layout) {
    add(
      "shadow",
      0xffffff,
      person.x,
      y0 + 0.012,
      person.z,
      1.206,
      1,
      1.038,
      person.yaw,
    );
    const point = student(bodies, trim, person);
    if (point) sources.push(point);
  }
  const group = bodies.finish();
  group.userData.approximate = true;
  const close = new THREE.LOD();
  close.position.set(55, y0, 109);
  const details = trim.finish();
  details.position.copy(close.position).multiplyScalar(-1);
  close.addLevel(details, 0);
  close.addLevel(new THREE.Group(), 43, 0.12);
  group.add(close);
  const smoke = smokeMesh(sources);
  group.add(smoke);
  return group;
}

// Each emitter contributes two softly feathered ribbons to the same draw
// call. Only one time value changes per active frame. No particle queues,
// image downloads, timers or extra render loops.
function smokeMesh(sources) {
  const points = [],
    indices = [],
    uv = [],
    seed = [];
  const heightSegments = 16;
  for (const [index, point] of sources.entries()) {
    for (let w = 0; w < 2; w++) {
      for (let j = 0; j <= heightSegments; j++) {
        const a = points.length / 3,
          h = j / heightSegments;
        points.push(...point, ...point);
        uv.push(-1, h, 1, h);
        seed.push(index * 3.74 + w * 1.76, index * 3.74 + w * 1.76);
        if (j) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setAttribute("seed", new THREE.Float32BufferAttribute(seed, 1));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.boundingBox.expandByVector(new THREE.Vector3(0.84, 0, 0.61));
  geometry.boundingBox.max.y += 1.46;
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(
    new THREE.Sphere(),
  );
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { seconds: { value: 0 }, visibility: { value: 1 } },
    vertexShader: `
    uniform float seconds;
    attribute float seed;
    varying vec2 coord;
    varying float density;
    void main() {
      float h=uv.y;
      float time=seconds*(1.56+.21*sin(seed));
      float phase=seed+9.0*h-time;
      vec3 drift=vec3(.385*h+.131*sin(phase)+.083*cos(phase*1.73),1.226+.172*sin(seed),.18+.125*cos(phase));
      vec4 view=modelViewMatrix*vec4(position+h*drift,1.);
      float width=.021+h*(.131+.046*sin(phase));
      view.x+=uv.x*width;
      coord=uv;
      density=.52+.31*sin(seed+5.0*h-time)+.14*sin(phase*2.);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    varying vec2 coord;
    varying float density;
    uniform float visibility;
    void main(){
      float soft=1.-smoothstep(.0,1.,abs(coord.x));
      float fade=smoothstep(.0,.08,coord.y)*(1.-smoothstep(.28,1.,coord.y));
      gl_FragColor=vec4(.91,.934,.967,soft*fade*density*.56*visibility);
      #include <colorspace_fragment>
    }`,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Дым у проходной";
  mesh.userData = { emitters: sources.length, ambientSmoke: true };
  mesh.renderOrder = 3;
  return mesh;
}
