import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { finishRoof } from "./site-finish.js";
import { cladStone } from "./facade-finishes.js";
import * as THREE from "three";
import massing from "../data/campus-massing.json" with { type: "json" };
import { campusExteriorProfiles } from "../data/campus-exteriors.js";

function wallEdges(rings) {
  return rings.flatMap((ring) =>
    ring.flatMap(([x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length];
      const length = Math.hypot(X - x, Z - z);
      if (length < 0.01) return [];
      const tx = (X - x) / length,
        tz = (Z - z) / length;
      return [{ x, z, tx, tz, nx: tz, nz: -tx, length }];
    }),
  );
}

function vertex(e, along, height, depth = 0) {
  return [
    e.x + e.tx * along + e.nx * depth,
    height,
    e.z + e.tz * along + e.nz * depth,
  ];
}

function quad(batch, a, b, c, d) {
  batch.push(...a, ...b, ...c, ...a, ...c, ...d);
}

function face(batch, e, left, right, bottom, top, depth = 0) {
  quad(
    batch,
    vertex(e, left, bottom, depth),
    vertex(e, left, top, depth),
    vertex(e, right, top, depth),
    vertex(e, right, bottom, depth),
  );
}

// The returns give string courses and sills a visible profile at grazing angles.
function molding(batch, e, left, right, bottom, top, depth) {
  face(batch, e, left, right, bottom, top, depth);
  quad(
    batch,
    vertex(e, left, top),
    vertex(e, right, top),
    vertex(e, right, top, depth),
    vertex(e, left, top, depth),
  );
}

function cap(batch, rings, base, downward = false) {
  const contours = rings.map((ring) =>
    ring.map(([x, z]) => new THREE.Vector2(x, z)),
  );
  const points = rings.flat();
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(
    contours[0],
    contours.slice(1),
  )) {
    for (const i of downward ? [a, b, c] : [c, b, a]) {
      const [x, z, rise = 0] = points[i];
      batch.push(x, base + rise, z);
    }
  }
}

function nearBlindHall(e, entrance) {
  if (!entrance) return false;
  const [a, b] = entrance.front;
  const x = e.x + (e.tx * e.length) / 2,
    z = e.z + (e.tz * e.length) / 2;
  return (
    x >= a[0] - 0.7 &&
    x <= b[0] + 0.7 &&
    z > a[1] - entrance.outerDepth &&
    z < b[1] + 0.8
  );
}

function windowBay(
  batch,
  edge,
  center,
  width,
  bottom,
  top,
  profile,
  detail,
  lit = false,
) {
  const a = center - width / 2,
    b = center + width / 2;
  const frame = detail ? 0.1 : 0.14;
  face(
    batch.frames,
    edge,
    a - frame,
    b + frame,
    bottom - frame,
    top + frame,
    0.035,
  );
  face(lit ? batch.litWindows : batch.windows, edge, a, b, bottom, top, 0.055);
  const count = detail ? profile.mullions : 1;
  for (let i = 1; i <= count; i++) {
    const x = a + (width * i) / (count + 1);
    face(batch.frames, edge, x - 0.044, x + 0.044, bottom, top, 0.077);
  }
  if (detail && profile.transom) {
    const y = bottom + (top - bottom) * 0.67;
    face(batch.frames, edge, a, b, y - 0.045, y + 0.045, 0.078);
    molding(
      batch.cornice,
      edge,
      a - 0.16,
      b + 0.16,
      bottom - 0.19,
      bottom - 0.085,
      0.19,
    );
  }
}

function makeWindows(batch, e, level, profile, detail, lobby) {
  const { window: win } = profile;
  // Project onto a fixed axis instead of restarting the rhythm at each storey.
  const sign =
    Math.abs(e.tx) > Math.abs(e.tz) ? Math.sign(e.tx) : Math.sign(e.tz);
  const pitch = lobby ? 2.05 : win.pitch;
  const width = pitch * (lobby ? 0.91 : win.widthRatio);
  const margin = width / 2 + 0.22;
  const origin = e.x * e.tx + e.z * e.tz;
  const phase = (sign * pitch) / 2;
  const first =
    Math.ceil((origin + margin - phase) / pitch) * pitch + phase - origin;
  const h = level.top - level.base;
  const bottom = level.base + h * (lobby ? 0.1 : 0.2);
  const top = bottom + h * (lobby ? 0.78 : win.heightRatio);
  for (let x = first; x <= e.length - margin; x += pitch) {
    const [wx, , wz] = vertex(e, x, 0);
    const stromynka = profile === campusExteriorProfiles["s-20"];
    const pirogovka = profile === campusExteriorProfiles["mp-1"];
    const front = pirogovka && Math.abs(e.tx) > 0.98 && wz < -50;
    if (
      level.base === 0 &&
      ((stromynka &&
        Math.abs(wz - 21.75) < 0.3 &&
        Math.abs(wx + 49.1) < 3.35) ||
        (front && Math.abs(wx) < 4.05))
    )
      continue;
    const lit =
      (stromynka || pirogovka) &&
      Math.sin(
        Math.round(wx / 4) * 24.1 +
          Math.round(wz / 5) * 17.3 +
          level.base * 6.17,
      ) > 0.44;
    windowBay(batch, e, x, width, bottom, top, win, detail, lit);
    if (!detail) continue;
    if (front && level.base === 0) {
      // Narrow iron bars on the street-facing windows of the red plinth.
      for (let j = -3; j <= 3; j++) {
        const center = x + (j * width) / 8;
        face(
          batch.ground,
          e,
          center - 0.017,
          center + 0.017,
          bottom,
          top,
          0.108,
        );
      }
      for (const y of [bottom + 0.51, top - 0.54])
        face(
          batch.ground,
          e,
          x - width / 2,
          x + width / 2,
          y - 0.02,
          y + 0.02,
          0.11,
        );
    }
    if (stromynka && level.base === 0 && e.length > 9) {
      face(batch.vents, e, x - 0.55, x + 0.55, 0.21, 0.65, 0.134);
      for (let j = -2; j <= 2; j++)
        face(
          batch.ground,
          e,
          x + j * 0.2 - 0.018,
          x + j * 0.2 + 0.018,
          0.21,
          0.65,
          0.14,
        );
    }
    // Shaded top reveal and a narrow band under the sill.
    if (stromynka || front) {
      face(
        batch.vents,
        e,
        x - width / 2,
        x + width / 2,
        top - 0.09,
        top,
        0.069,
      );
      face(
        batch.ground,
        e,
        x - width / 2 - 0.13,
        x + width / 2 + 0.13,
        bottom - 0.245,
        bottom - 0.19,
        0.025,
      );
    }
  }
}

function post(batch, x, z, radius, base, top) {
  const ring = [
    [x - radius, z - radius],
    [x + radius, z - radius],
    [x + radius, z + radius],
    [x - radius, z + radius],
  ];
  for (const e of wallEdges([ring])) face(batch, e, 0, e.length, base, top);
}

function entranceGallery(batch, profile, level) {
  const [a, b] = profile.front;
  // Column axes follow the upper blind volume. The source lobby remains set back.
  for (const t of [0.1, 0.5, 0.9]) {
    const x = THREE.MathUtils.lerp(a[0], b[0], t),
      z = THREE.MathUtils.lerp(a[1], b[1], t);
    post(
      batch.plinth,
      x - profile.normal[0],
      z - profile.normal[1],
      0.22,
      0.02,
      level.top,
    );
  }
}

function distanceAlong(e, point) {
  return THREE.MathUtils.clamp(
    (point[0] - e.x) * e.tx + (point[1] - e.z) * e.tz,
    0,
    e.length,
  );
}

function streetPavilion(batch, level, point, detail) {
  const candidates = level.walls.flatMap(wallEdges).filter((e) => e.length > 8);
  const closest = candidates
    .map((e) => {
      const along = distanceAlong(e, point),
        p = vertex(e, along, 0);
      return {
        e,
        along,
        distance: Math.hypot(p[0] - point[0], p[2] - point[1]),
      };
    })
    .sort((a, b) => a.distance - b.distance)[0];
  if (!closest || closest.distance > 2) return;
  const { e } = closest,
    middle = THREE.MathUtils.clamp(closest.along, 4, e.length - 4);
  const a = middle - 3.65,
    b = middle + 3.65,
    depth = 0.62;
  face(batch.wall, e, a, b, 3.6, 16.05, depth);
  for (const x of [a, b])
    quad(
      batch.wall,
      vertex(e, x, 3.6),
      vertex(e, x, 16.05),
      vertex(e, x, 16.05, depth),
      vertex(e, x, 3.6, depth),
    );
  molding(batch.cornice, e, a - 0.16, b + 0.16, 14.12, 14.43, 0.82);
  molding(batch.cornice, e, a - 0.23, b + 0.23, 15.91, 16.18, 0.91);
  // The raised centre is attached to the roof. Close its top and sides.
  const rear = -4,
    cornice = 16.18;
  for (const x of [a, b])
    quad(
      batch.wall,
      vertex(e, x, 14.39, rear),
      vertex(e, x, cornice, rear),
      vertex(e, x, cornice, depth),
      vertex(e, x, 14.39, depth),
    );
  face(batch.wall, e, a, b, 14.38, cornice, rear);
  quad(
    batch.roof,
    vertex(e, a, cornice, rear),
    vertex(e, b, cornice, rear),
    vertex(e, b, cornice, depth),
    vertex(e, a, cornice, depth),
  );
  // Paired projecting jambs carry the semicircular fanlight.
  for (const x of [middle - 2.05, middle + 2.05])
    molding(batch.cornice, e, x - 0.18, x + 0.18, 3.61, 11.78, 0.86);
  const r = 1.62,
    centerY = 11.72;
  for (let i = 0; i < 16; i++) {
    const one = (Math.PI * i) / 16,
      two = (Math.PI * (i + 1)) / 16;
    const p = (theta, radius, offset) =>
      vertex(
        e,
        middle + Math.cos(theta) * radius,
        centerY + Math.sin(theta) * radius,
        offset,
      );
    batch.windows.push(
      ...vertex(e, middle, centerY, 0.67),
      ...p(one, r, 0.67),
      ...p(two, r, 0.67),
    );
    quad(
      batch.cornice,
      p(one, r, 0.75),
      p(two, r, 0.75),
      p(two, r + 0.23, 0.75),
      p(one, r + 0.23, 0.75),
    );
  }
  for (const dx of [-0.83, 0, 0.83]) {
    const height = Math.sqrt(r * r - dx * dx);
    face(
      batch.frames,
      e,
      middle + dx - 0.035,
      middle + dx + 0.035,
      centerY,
      centerY + height,
      0.72,
    );
  }
  for (const floor of [1, 2, 4]) {
    const base = floor === 4 ? 14.4 : floor * 3.6;
    const height = floor === 4 ? 1.1 : 2.36;
    const panel = { ...e, x: e.x + e.nx * depth, z: e.z + e.nz * depth };
    windowBay(
      batch,
      panel,
      middle,
      floor === 4 ? 1.18 : 2.5,
      base + 0.45,
      base + 0.45 + height,
      { mullions: 1, transom: true },
      detail,
    );
  }
}

function streetDormers(batch, level, accent) {
  // The Pirogovskaya street photograph shows dormers on the metal roof
  // beside the arched pavilion. On Stromynka the aerial shows dormers
  // along the longer sides of the four-storey wing.
  const edges = level.walls
    .flatMap(wallEdges)
    .filter((e) =>
      accent
        ? e.length > 23 && e.nz < -0.96 && e.z < -49
        : e.length > 46 && (Math.abs(e.nx) > 0.97 || e.nz < -0.97),
    );
  for (const e of edges) {
    const count = Math.floor(e.length / (accent ? 13 : 18));
    for (let i = 1; i <= count; i++) {
      const x = (e.length * i) / (count + 1);
      const front = vertex(e, x, 0);
      if (accent && Math.hypot(front[0] - accent[0], front[2] - accent[1]) < 6)
        continue;
      const a = x - 1.28,
        b = x + 1.28,
        y = level.top;
      const near = -2.5,
        far = -5.8,
        eave = y + 2.52,
        ridge = y + 3.18;
      face(batch.wall, e, a, b, y + 0.56, eave, near);
      batch.wall.push(
        ...vertex(e, a, eave, near),
        ...vertex(e, x, ridge, near),
        ...vertex(e, b, eave, near),
      );
      for (const end of [a, b]) {
        quad(
          batch.wall,
          vertex(e, end, y + 0.56, near),
          vertex(e, end, eave, near),
          vertex(e, end, eave, far),
          vertex(e, end, y + 0.56, far),
        );
        quad(
          batch.roof,
          vertex(e, end, eave, near + 0.13),
          vertex(e, x, ridge, near + 0.13),
          vertex(e, x, ridge, far),
          vertex(e, end, eave, far),
        );
      }
      const frontEdge = { ...e, x: e.x + e.nx * near, z: e.z + e.nz * near };
      windowBay(
        batch,
        frontEdge,
        x,
        1.08,
        y + 1.28,
        eave - 0.16,
        { mullions: 1, transom: false },
        true,
      );
    }
  }
}

function roofLights(batch, polygon, y) {
  const [outer, ...holes] = polygon;
  const edges = wallEdges(polygon);
  const xs = outer.map((p) => p[0]),
    zs = outer.map((p) => p[1]);
  if (
    Math.max(...xs) - Math.min(...xs) < 13 ||
    Math.max(...zs) - Math.min(...zs) < 13
  )
    return;
  const contains = (ring, x, z) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j];
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
        inside = !inside;
    }
    return inside;
  };
  for (
    let x = Math.ceil(Math.min(...xs) / 14) * 14;
    x < Math.max(...xs);
    x += 14
  )
    for (
      let z = Math.ceil(Math.min(...zs) / 14) * 14;
      z < Math.max(...zs);
      z += 14
    ) {
      if (x > -32 && x < 36 && z > -2 && z < 79) continue;
      if (!contains(outer, x, z) || holes.some((h) => contains(h, x, z)))
        continue;
      if (
        edges.some((e) => {
          const nearest = vertex(e, distanceAlong(e, [x, z]), 0);
          return Math.hypot(x - nearest[0], z - nearest[2]) < 3.8;
        })
      )
        continue;
      // Shallow opaque raised skylights on the broad low roofs of the institute.
      const capRing = [
        [x - 1.35, z - 0.85],
        [x + 1.35, z - 0.85],
        [x + 1.35, z + 0.85],
        [x - 1.35, z + 0.85],
      ];
      for (const e of wallEdges([capRing]))
        face(batch.frames, e, 0, e.length, y, y + 0.29);
      cap(batch.frames, [capRing], y + 0.29);
      const inset = capRing.map(([X, Z]) => [
        x + (X - x) * 0.9,
        z + (Z - z) * 0.83,
      ]);
      cap(batch.skylights, [inset], y + 0.31);
    }
}

// Snow sits on horizontal architectural surfaces and follows the roof pitch.
// Coordinate-based drift keeps adjoining roof triangles joined at their seams.
function snowDepth(x, z) {
  return (
    0.12 + 0.033 * Math.sin(x * 0.14 + z * 0.07) + 0.017 * Math.cos(z * 0.22)
  );
}

function coatRoofs(batch, levels) {
  for (let i = 0; i < batch.roof.length; i += 3) {
    const x = batch.roof[i],
      y = batch.roof[i + 1],
      z = batch.roof[i + 2];
    batch.snow.push(x, y + snowDepth(x, z), z);
  }
  for (const { roof, top } of levels)
    for (const polygon of roof)
      for (const ring of polygon) {
        for (let i = 0; i < ring.length; i++) {
          const [x, z, rise = 0] = ring[i],
            [X, Z, otherRise = 0] = ring[(i + 1) % ring.length];
          if (rise > 0.015 || otherRise > 0.015) continue;
          quad(
            batch.snow,
            [x, top + 0.02, z],
            [x, top + snowDepth(x, z), z],
            [X, top + snowDepth(X, Z), Z],
            [X, top + 0.02, Z],
          );
        }
      }
  // Only the upper returns of projected sills and cornices hold snow.
  for (let i = 0; i < batch.cornice.length; i += 9) {
    const y = batch.cornice[i + 1];
    if (
      Math.abs(batch.cornice[i + 4] - y) > 0.001 ||
      Math.abs(batch.cornice[i + 7] - y) > 0.001
    )
      continue;
    for (let j = i; j < i + 9; j += 3)
      batch.snow.push(batch.cornice[j], y + 0.045, batch.cornice[j + 2]);
  }
}

// One opaque draw per material role, irrespective of the number of windows.
export function createCampusExterior(
  campusId,
  { facades = true, detail = true } = {},
) {
  const model = massing[campusId],
    profile = campusExteriorProfiles[campusId];
  if (!model || !profile) return null;
  const { colors } = profile;
  const paint = {
    wall: colors.wall,
    roof: colors.roof,
    windows: colors.glass,
    litWindows: "#678797",
    vents: "#433f41",
    frames: colors.frame,
    plinth: colors.base,
    cornice: colors.trim,
    ground: "#8c8c82",
    skylights: "#9bafba",
    snow: "#e0eaf2",
  };
  const batch = Object.fromEntries(
    Object.keys(paint).map((role) => [role, []]),
  );
  for (const level of model.levels) {
    for (const polygon of level.walls)
      for (const e of wallEdges(polygon)) {
        const groundFloor = level.base === 0;
        const body =
          campusId === "mp-1" && groundFloor ? batch.plinth : batch.wall;
        face(body, e, 0, e.length, level.base, level.top);
        if (groundFloor) {
          molding(batch.ground, e, 0, e.length, 0.02, 0.19, 0.23);
          molding(
            batch.plinth,
            e,
            0,
            e.length,
            0.19,
            campusId === "s-20" ? 0.83 : 0.44,
            0.12,
          );
        }
        if (!facades) continue;
        const blind = nearBlindHall(e, profile.entrance);
        const lobby = blind && groundFloor;
        if (!(blind && !groundFloor))
          makeWindows(batch, e, level, profile, detail, lobby);
        if (profile.facade.bands && !(blind && !groundFloor)) {
          const upper = level.top;
          if (campusId === "mp-1" && groundFloor && detail)
            for (const y of [0.7, 1.35, 2, 2.65, 3.3])
              face(batch.ground, e, 0, e.length, y, y + 0.055, 0.021);
          if (campusId !== "s-20" || level.base === 3.6 || level.base === 10.8)
            molding(
              batch.cornice,
              e,
              0,
              e.length,
              upper - 0.17,
              upper - 0.035,
              0.14,
            );
          if (profile.facade.cornice && detail && level.base === 10.8)
            molding(
              batch.cornice,
              e,
              0,
              e.length,
              upper - 0.39,
              upper - 0.25,
              0.19,
            );
        }
      }
    for (const p of level.roof) {
      cap(batch.roof, p, level.top);
      if (detail && facades && campusId === "v-86" && level.base <= 3.6)
        roofLights(batch, p, level.top);
    }
  }
  for (const p of model.soffits) cap(batch.wall, p, model.levels[0].top, true);
  if (profile.entrance && !facades)
    entranceGallery(batch, profile.entrance, model.levels[0]);
  if (facades && profile.frontPoint)
    streetPavilion(batch, model.levels[0], profile.frontPoint, detail);
  if (facades && detail && (profile.frontPoint || campusId === "s-20"))
    streetDormers(batch, model.levels[3], profile.frontPoint);
  coatRoofs(batch, model.levels);
  const group = new THREE.Group(),
    pickables = [];
  group.userData = {
    campusId,
    planDerivedExterior: true,
    // Fit the silhouettes of the actual wings; bounding-box corners can lie
    // far outside a U-shaped campus and shrink the building on a phone.
    fitPoints: model.levels.flatMap(({ base, top, walls }) =>
      walls.flatMap(([outer]) =>
        outer.flatMap(([x, z]) => [
          [x, base, z],
          [x, top + 2, z],
        ]),
      ),
    ),
  };
  // Group lit bays into one draw. Keep the pattern fixed across quality
  // presets and theme switches, including the continuous glass lobby.
  if (campusId === "v-86" && facades) {
    const unlit = [];
    batch.litWindows = [];
    for (let i = 0; i < batch.windows.length; i += 18) {
      const [x, y, z] = batch.windows.slice(i, i + 3);
      const bright =
        Math.abs(
          Math.sin(
            Math.floor(x / 5) * 17 +
              Math.floor(z / 6) * 3 +
              Math.floor(y / 3.6) * 11,
          ),
        ) > 0.91;
      const foyer = y < 3.6 && z > 59 && Math.abs(x) < 20;
      (bright || foyer ? batch.litWindows : unlit).push(
        ...batch.windows.slice(i, i + 18),
      );
    }
    batch.windows = unlit;
  }
  for (const [role, positions] of Object.entries(batch)) {
    if (!positions.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    const pitched =
      profile.roof.type === "pitched" && (role === "roof" || role === "snow");
    // The survey outlines form long triangles in the hips. Smooth only
    // adjacent facets of a single pitch, keeping ridges and eaves sharp.
    if (pitched) toCreasedNormals(geometry, Math.PI / 9);
    else geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const color = new THREE.Color(paint[role]);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: role === "windows" ? 0.43 : 0.88,
      side: THREE.DoubleSide,
    });
    material.userData.darkColor = color
      .clone()
      .multiplyScalar(0.29)
      .lerp(new THREE.Color("#414d62"), 0.2)
      .getHex();
    if (role === "litWindows") material.userData.darkColor = 0xffd185;
    if (role === "windows" || role === "litWindows") {
      const tint = new Float32Array(positions.length);
      for (let i = 0; i < positions.length; i += 3) {
        const height = ((positions[i + 1] % 3.6) + 3.6) % 3.6;
        const value = 0.55 + 0.91 * (height / 3.6);
        tint[i] = value * 0.94;
        tint[i + 1] = value;
        tint[i + 2] = value * 1.045;
      }
      geometry.setAttribute("color", new THREE.BufferAttribute(tint, 3));
      material.vertexColors = true;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.exteriorRole = role;
    if (role === "wall" && campusId === "v-86" && detail && facades)
      cladStone(mesh);
    if (role === "roof") {
      mesh.userData.separateSnow = true;
      if (pitched && facades && detail) finishRoof(mesh);
    }
    if (role === "snow") {
      mesh.userData.groundsSeason = "winter";
      material.userData.winterLight = 0xe0eaf2;
      material.userData.winterDark = 0x9fadc5;
      mesh.visible = false;
    }
    mesh.receiveShadow = true;
    mesh.castShadow = ["wall", "roof", "plinth"].includes(role);
    if (mesh.castShadow) pickables.push(mesh);
    group.add(mesh);
  }
  return { group, pickables };
}
