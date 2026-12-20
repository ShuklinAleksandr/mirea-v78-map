import { finishGlass } from "./facade-finishes.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  getConfirmedHallDisplay,
  getIndoorDisplayGeometry,
} from "./indoor-overrides.js";
import { subtractWallSpans, wallSpans } from "./wall-spans.js";
import { createExteriorMosaic } from "./exterior-mosaic.js";

const wallMaterial = (color, options = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    ...options,
  });

function shape(polygon) {
  const result = new THREE.Shape(
    polygon.points.map(([x, z]) => new THREE.Vector2(x, -z)),
  );
  for (const hole of polygon.holes || []) {
    result.holes.push(
      new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))),
    );
  }
  return result;
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i],
      b = ring[j];
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}

function distanceToSegment(point, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz),
    ),
  );
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz);
}

function normalAwayFromPolygon(a, b, polygon) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz);
  if (!length) return [0, 1];
  let nx = -dz / length,
    nz = dx / length;
  const center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (
    pointInRing([center[0] + nx * 0.12, center[1] + nz * 0.12], polygon.points)
  ) {
    nx *= -1;
    nz *= -1;
  }
  return [nx, nz];
}

function quad(a, b, base, top, normal, offset = 0) {
  const ax = a[0] + normal[0] * offset,
    az = a[1] + normal[1] * offset;
  const bx = b[0] + normal[0] * offset,
    bz = b[1] + normal[1] * offset;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        ax,
        base,
        az,
        bx,
        base,
        bz,
        bx,
        top,
        bz,
        ax,
        base,
        az,
        bx,
        top,
        bz,
        ax,
        top,
        az,
      ],
      3,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function boxOnSegment(a, b, y, height, depth, normal, offset = 0, width) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const geometry = new THREE.BoxGeometry(
    width ?? length,
    height,
    depth,
  ).toNonIndexed();
  geometry.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  geometry.translate(
    (a[0] + b[0]) / 2 + normal[0] * offset,
    y,
    (a[1] + b[1]) / 2 + normal[1] * offset,
  );
  return geometry;
}

function addBatch(
  group,
  geometries,
  mat,
  name,
  hall,
  { castShadow = true, receiveShadow = true } = {},
) {
  if (!geometries.length) {
    mat.dispose();
    return null;
  }
  // Only position and normal are required by these untextured materials.
  for (const geometry of geometries) {
    for (const key of Object.keys(geometry.attributes)) {
      if (!["position", "normal"].includes(key)) geometry.deleteAttribute(key);
    }
  }
  const geometry = mergeGeometries(geometries);
  geometries.forEach((item) => item.dispose());
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.userData = {
    exteriorFeature: hall.id,
    approximate: true,
    geometryStatus: hall.status || "photo-informed-approximation",
    sourcePolygonIds: hall.sourcePolygonIds || [],
  };
  group.add(mesh);
  return mesh;
}

// The official campus photographs show a pale stone band, relief lettering
// and small roof flags. The dimensions here follow the existing render scale.
function entranceFasciaTexture(detail) {
  const canvas = globalThis.document?.createElement("canvas");
  if (!canvas) return null;
  canvas.width = detail ? 1536 : 768;
  canvas.height = detail ? 96 : 48;
  const context = canvas.getContext("2d");
  if (!context) return null;
  if (!detail) context.scale(0.5, 0.5);
  const stone = ["#9299a0", "#999fa5", "#949ca4", "#9ba3aa"];
  context.fillStyle = "#748089";
  context.fillRect(0, 0, 1536, 96);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 32; col++) {
      context.fillStyle =
        stone[(col * 7 + row * 3 + (col >> 2)) % stone.length];
      context.fillRect(col * 48, row * 32, 47, 31);
    }
  context.font = "700 49px Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  const title = "МИРЭА – РОССИЙСКИЙ ТЕХНОЛОГИЧЕСКИЙ УНИВЕРСИТЕТ";
  context.fillStyle = "#535757";
  context.fillText(title, 771, 55, 1160);
  context.fillStyle = "#f8df9b";
  context.fillText(title, 768, 50, 1160);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function addEntranceFascia(group, hall, frontage, top, canopyBase, detail) {
  const overhang = hall.canopy?.overhang || 0;
  const normals = frontage.map(({ normal }) => normal);
  const offset = (point, before, after) => {
    const nx = before[0] + after[0],
      nz = before[1] + after[1];
    const distance = (overhang + 0.04) / (nx * before[0] + nz * before[1]);
    return [point[0] + nx * distance, point[1] + nz * distance];
  };
  const total = frontage.reduce((sum, { length }) => sum + length, 0);
  const strips = [];
  let distance = 0;
  for (const [i, { a, b, length, normal }] of frontage.entries()) {
    const left = offset(a, normals[i - 1] || normal, normal);
    const right = offset(b, normal, normals[i + 1] || normal);
    const geometry = quad(left, right, canopyBase - 0.26, top + 0.17, normal);
    const u0 = distance / total;
    distance += length;
    const u1 = distance / total;
    geometry.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        [u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1],
        2,
      ),
    );
    strips.push(geometry);
  }
  const map = entranceFasciaTexture(detail);
  const material = wallMaterial(map ? 0xffffff : 0x979fa6, {
    map,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = map ? 0xe0e3e8 : 0x747e8b;
  const geometry = mergeGeometries(strips);
  strips.forEach((strip) => strip.dispose());
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Главный вход · каменная фасция и золотая вывеска";
  mesh.userData = {
    exteriorFeature: hall.id,
    exteriorRole: "entrance-fascia",
    approximate: true,
  };
  group.add(mesh);
}

function addEntranceFlags(group, hall, frontage, roofHeight, frames) {
  const total = frontage.reduce((sum, { length }) => sum + length, 0);
  const palette = [[0xbe2c36], [0xf4f3eb, 0x2255a1, 0xb72535], [0x245e9c]];
  const positions = [],
    colors = [];
  for (const [fraction, flags] of [
    [0.34, [0, 1, 2]],
    [0.62, [0, 2]],
  ]) {
    for (const [i, flag] of flags.entries()) {
      let distance = total * fraction + i * 0.9;
      const segment = frontage.find(({ length }) => {
        if (distance <= length) return true;
        distance -= length;
        return false;
      });
      if (!segment) continue;
      const { a, b, normal, length } = segment;
      const dx = (b[0] - a[0]) / length,
        dz = (b[1] - a[1]) / length;
      const x = a[0] + dx * distance - normal[0] * 0.46,
        z = a[1] + dz * distance - normal[1] * 0.46;
      const poleTop = roofHeight + 2.05 + i * 0.13;
      const pole = new THREE.BoxGeometry(0.07, poleTop - roofHeight, 0.07)
        .toNonIndexed()
        .translate(x, (roofHeight + poleTop) / 2, z);
      frames.push(pole);
      for (const [stripe, color] of palette[flag].entries()) {
        const stripes = palette[flag].length;
        const tint = new THREE.Color(color);
        const point = (u, v) => {
          const wave = Math.sin(u * Math.PI * 2) * u * 0.3;
          return [
            x + dx * u * 1.26 + normal[0] * wave,
            poleTop - 0.08 - (v * 0.85) / stripes - u * 0.2,
            z + dz * u * 1.26 + normal[1] * wave,
          ];
        };
        for (let j = 0; j < 4; j++) {
          const left = j / 4,
            right = (j + 1) / 4;
          const a = point(left, stripe),
            b = point(right, stripe),
            c = point(right, stripe + 1),
            d = point(left, stripe + 1);
          positions.push(...a, ...b, ...c, ...a, ...c, ...d);
          for (let vertex = 0; vertex < 6; vertex++)
            colors.push(tint.r, tint.g, tint.b);
        }
      }
    }
  }
  if (!positions.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = 0xe5e9f0;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Главный вход · группы флагов";
  mesh.userData = {
    exteriorFeature: hall.id,
    exteriorRole: "entrance-flags",
    approximate: true,
  };
  group.add(mesh);
}

// The reference taken from the avenue shows jointed roofing, short vent pipes
// and one hood on the low roof. Keep their approximate placements inside its outline.
function addRoofFittings(hall, metal, caps) {
  const surface = hall.roofPolygons || [hall.lowPolygon];
  const elevation = hall.roof?.height ?? hall.height;
  const onRoof = (point) =>
    surface.some(
      (p) =>
        pointInRing(point, p.points) &&
        !p.holes?.some((ring) => pointInRing(point, ring)),
    );
  const vents = [
    [30, 24],
    [38, 16],
    [44, 26],
    [53, 19],
    [56, 32],
    [67, 21],
    [74, 28],
  ];
  for (const [x, z] of vents) {
    if (!onRoof([x, z])) continue;
    metal.push(
      new THREE.CylinderGeometry(0.095, 0.14, 0.52, 6)
        .toNonIndexed()
        .translate(x, elevation + 0.26, z),
    );
    caps.push(
      new THREE.CylinderGeometry(0.19, 0.22, 0.095, 6)
        .toNonIndexed()
        .translate(x, elevation + 0.54, z),
    );
  }
  const hood = [61, 31];
  if (onRoof(hood)) {
    caps.push(
      new THREE.BoxGeometry(1.05, 0.66, 0.94)
        .toNonIndexed()
        .translate(hood[0], elevation + 0.33, hood[1]),
    );
    metal.push(
      new THREE.CylinderGeometry(0.37, 0.95, 0.43, 4)
        .toNonIndexed()
        .rotateY(Math.PI / 4)
        .translate(hood[0], elevation + 0.86, hood[1]),
    );
  }
}

function finishRoofSurface(mesh) {
  const positions = mesh.geometry.getAttribute("position");
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    uv[i * 2] = positions.getX(i) / 5;
    uv[i * 2 + 1] = positions.getZ(i) / 6;
  }
  mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  // A small repeat texture keeps the membrane seams legible up close.
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const shade =
        x % 16 === 0 || (y + (x >> 4) * 21) % 64 === 0
          ? 224
          : 246 + (((x * 13) ^ (y * 17)) % 9);
      pixels.set([shade, shade, shade, 255], (y * size + x) * 4);
    }
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  mesh.material.map = map;
}

/**
 * The wide entrance pavilion is separate from the source interiors.
 * Remove hall.replaceShellOverrideIds from the generic exterior first.
 * Dimensions and decorative subdivisions are schematic; the source contour is retained.
 */
export function createEntranceHall(
  hall,
  { photoDetail = true, landmarks = photoDetail } = {},
) {
  const group = new THREE.Group();
  group.name = "Главный вход — объём по плану, оформление по фото";
  if (!hall?.lowPolygon?.points?.length) return { group, pickables: [] };
  group.userData = {
    exteriorFeature: hall.id,
    approximate: true,
    geometryStatus: hall.status,
  };

  const base = hall.base || 0,
    top = hall.height || 5;
  const walls = [],
    roofs = [],
    glazing = [],
    frames = [],
    darkBands = [],
    highWall = [];
  const bodyPolygons = hall.volumePolygons?.length
    ? hall.volumePolygons
    : [hall.lowPolygon];
  const canopy = hall.canopy;
  const canopyBase = canopy?.base ?? top - 0.55;
  const canopyHeight = canopy?.height ?? 0.4;
  const canopyWalls =
    canopy?.points?.length > 2
      ? wallSpans([canopy], canopyBase, canopyBase + canopyHeight)
      : [];
  // The roof and canopy own their faces where they meet the hall walls.
  for (const polygon of bodyPolygons) {
    for (const ring of [polygon.points, ...(polygon.holes || [])]) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i],
          b = ring[(i + 1) % ring.length];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01) continue;
        const normal = normalAwayFromPolygon(a, b, polygon);
        for (const span of subtractWallSpans(a, b, base, top, canopyWalls))
          walls.push(quad(span.a, span.b, span.base, span.top, normal));
      }
    }
  }
  for (const polygon of hall.roofPolygons || [hall.lowPolygon]) {
    const geometry = new THREE.ShapeGeometry(shape(polygon)).toNonIndexed();
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, hall.roof?.height ?? top, 0);
    roofs.push(geometry);
  }

  for (const segment of hall.frontGlazingSegments || []) {
    const { a, b } = segment;
    const normal = normalAwayFromPolygon(a, b, hall.lowPolygon);
    const low = segment.base ?? base + 0.25,
      high = segment.top ?? top - 0.85;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    glazing.push(quad(a, b, low, high, normal, 0.08));
    // Mullion count is a display subdivision, not a claim about the actual glazing.
    const divisions = Math.max(1, Math.round(length / 2.2));
    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions,
        point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      frames.push(
        boxOnSegment(
          point,
          [point[0] + b[0] - a[0], point[1] + b[1] - a[1]],
          (low + high) / 2,
          high - low,
          0.08,
          normal,
          0.13,
          0.06,
        ).translate(-(b[0] - a[0]) / 2, 0, -(b[1] - a[1]) / 2),
      );
    }
    frames.push(boxOnSegment(a, b, low + 0.06, 0.12, 0.1, normal, 0.12));
    frames.push(boxOnSegment(a, b, high - 0.04, 0.08, 0.1, normal, 0.12));
    darkBands.push(
      quad(a, b, high, top + (hall.roof?.parapetHeight || 0.25), normal, 0.09),
    );
  }

  // Doors follow the known entrance edge. Their division is deliberately schematic.
  if (hall.entranceFrontSegment) {
    const { a, b } = hall.entranceFrontSegment;
    const normal = normalAwayFromPolygon(a, b, hall.lowPolygon);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const doorCount = Math.max(2, Math.round(length / 2.4));
    for (let i = 0; i < doorCount; i++) {
      const left = (i + 0.12) / doorCount,
        right = (i + 0.88) / doorCount;
      const da = [a[0] + (b[0] - a[0]) * left, a[1] + (b[1] - a[1]) * left];
      const db = [a[0] + (b[0] - a[0]) * right, a[1] + (b[1] - a[1]) * right];
      if (photoDetail) {
        const mid = [(da[0] + db[0]) / 2, (da[1] + db[1]) / 2];
        glazing.push(quad(da, db, base + 0.14, base + 2.78, normal, 0.173));
        frames.push(
          boxOnSegment(da, db, base + 0.15, 0.15, 0.07, normal, 0.226),
          boxOnSegment(da, db, base + 1.04, 0.056, 0.055, normal, 0.22),
          boxOnSegment(da, db, base + 1.45, 2.66, 0.08, normal, 0.219, 0.069),
        );
        for (const [p, q] of [
          [da, mid],
          [mid, db],
        ]) {
          const handle = boxOnSegment(
            p,
            q,
            base + 1.29,
            0.49,
            0.063,
            normal,
            0.27,
            0.055,
          );
          handle.translate(
            (mid[0] - (p[0] + q[0]) / 2) * 0.73,
            0,
            (mid[1] - (p[1] + q[1]) / 2) * 0.73,
          );
          frames.push(handle);
        }
      } else
        darkBands.push(quad(da, db, base + 0.06, base + 2.8, normal, 0.15));
      frames.push(boxOnSegment(da, db, base + 2.8, 0.09, 0.08, normal, 0.2));
    }
  }

  if (landmarks && hall.entranceFrontSegment && hall.frontage?.length > 1) {
    const frontage = hall.frontage.slice(1).flatMap((b, i) => {
      const a = hall.frontage[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return length > 0.01
        ? [
            {
              a,
              b,
              length,
              normal: normalAwayFromPolygon(a, b, hall.lowPolygon),
            },
          ]
        : [];
    });
    if (frontage.length) {
      if (photoDetail) addRoofFittings(hall, frames, darkBands);
      addEntranceFascia(group, hall, frontage, top, canopyBase, photoDetail);
      addEntranceFlags(group, hall, frontage, hall.roof?.height ?? top, frames);
    }
    const { a, b } = hall.entranceFrontSegment;
    const normal = normalAwayFromPolygon(a, b, hall.lowPolygon);
    const divisions = Math.max(
      2,
      Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4),
    );
    const supportTop = canopyBase - 0.24;
    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      const pier = new THREE.BoxGeometry(0.5, supportTop - base, 0.44)
        .toNonIndexed()
        .rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]))
        .translate(
          x + normal[0] * 0.25,
          (supportTop + base) / 2,
          z + normal[1] * 0.25,
        );
      walls.push(pier);
    }
  }

  if (canopyWalls.length) {
    const geometry = new THREE.ExtrudeGeometry(shape(canopy), {
      depth: canopyHeight,
      bevelEnabled: false,
      curveSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, canopyBase, 0);
    darkBands.push(geometry);
  }
  // The rear boundary of the low pavilion can lie inside the upper A envelope.
  // Prefer its actual visible facade edges, derived from exterior height bands.
  for (const segment of hall.visibleTopWallSegments ||
    hall.topWallSegments ||
    []) {
    let normal = segment.outwardNormal?.slice();
    if (!normal) {
      normal = normalAwayFromPolygon(segment.a, segment.b, hall.lowPolygon);
      normal[0] *= -1;
      normal[1] *= -1;
    }
    highWall.push(
      quad(
        segment.a,
        segment.b,
        segment.base ?? top,
        segment.top ?? 18,
        normal,
        0.08,
      ),
    );
  }

  const surfaces = [
    addBatch(
      group,
      walls,
      wallMaterial(0xe2e1d5, { side: THREE.DoubleSide }),
      "Вестибюль · стены",
      hall,
    ),
    addBatch(
      group,
      roofs,
      wallMaterial(0x899797),
      "Вестибюль · единая плоская кровля",
      hall,
    ),
    addBatch(
      group,
      glazing,
      wallMaterial(0x607b7b, {
        metalness: 0.13,
        roughness: 0.37,
        side: THREE.DoubleSide,
      }),
      "Вестибюль · витраж",
      hall,
      { castShadow: false },
    ),
    addBatch(
      group,
      frames,
      wallMaterial(0xd6d7c8),
      "Вестибюль · стойки",
      hall,
      { castShadow: false },
    ),
    addBatch(
      group,
      darkBands,
      wallMaterial(0x4e5b5e, { side: THREE.DoubleSide }),
      "Вестибюль · фасция и козырёк",
      hall,
    ),
    addBatch(
      group,
      highWall,
      wallMaterial(0xdcded3, { side: THREE.DoubleSide }),
      "А · глухой фасад за входом",
      hall,
      // The underlying source envelope is almost parallel to this facing.
      // Avoid shadow-map acne on the blank wall without changing other surfaces.
      { receiveShadow: false },
    ),
  ];
  if (surfaces[1]) {
    surfaces[1].userData.exteriorRole = "roof";
    if (photoDetail) finishRoofSurface(surfaces[1]);
  }
  if (landmarks && surfaces[2]) {
    surfaces[2].material.color.setHex(0x82a8bb);
    surfaces[2].material.userData.darkColor = 0xffdb9c;
    if (photoDetail) finishGlass(surfaces[2], 2.2);
  }
  if (landmarks && surfaces[3])
    surfaces[3].material.userData.darkColor = 0x9caab5;
  const mosaic = landmarks ? createExteriorMosaic(hall) : null;
  if (mosaic) group.add(mosaic);
  return { group, pickables: surfaces.filter(Boolean) };
}

/** Decorative, explicitly approximate furniture inside the confirmed open areas.
 * These objects do not create room contours, obstacles or routing connections.
 */
export function createIndoorHallDetails(
  floor,
  display = getIndoorDisplayGeometry(floor),
) {
  const group = new THREE.Group();
  group.name = "Главный холл · открытые проходы и буфеты";
  group.userData = {
    approximate: true,
    evidence: { type: "user-confirmed", date: "2026-10-25" },
    furnitureStatus: "schematic-arrangement-not-surveyed",
    buffets: [],
  };
  const buffets = getConfirmedHallDisplay(floor).buffets;
  const tableTops = [],
    counterTops = [],
    supports = [];
  for (const buffet of buffets) {
    const polygon = floor.polygons.find((p) => p.id === buffet.polygonId);
    const center = polygon.center;
    const longest = buffet.points
      .map((a, i) => ({ a, b: buffet.points[(i + 1) % buffet.points.length] }))
      .sort(
        (a, b) =>
          Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) -
          Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]),
      )[0];
    const length = Math.hypot(
      longest.b[0] - longest.a[0],
      longest.b[1] - longest.a[1],
    );
    const originalAlong = [
      (longest.b[0] - longest.a[0]) / length,
      (longest.b[1] - longest.a[1]) / length,
    ];
    const originalInside = normalAwayFromPolygon(
      longest.a,
      longest.b,
      polygon,
    ).map((value) => -value);
    const radians = (buffet.furnitureRotation * Math.PI) / 180;
    // Clockwise/counterclockwise refer to the top-down source x/z plan.
    const rotate = ([x, z]) => [
      x * Math.cos(radians) - z * Math.sin(radians),
      x * Math.sin(radians) + z * Math.cos(radians),
    ];
    const along = rotate(originalAlong),
      inside = rotate(originalInside);
    // Rotate the former layout around its own source centre, leaving the
    // source buffet region, classrooms and circulation contours stationary.
    const counterOffset = rotate(
      longest.a.map(
        (value, i) =>
          (value + longest.b[i]) / 2 + originalInside[i] * 1.15 - center[i],
      ),
    );
    const counterCenter = center.map((value, i) => value + counterOffset[i]);
    const counterLength = Math.min(4.8, length * 0.55);
    const counterA = counterCenter.map(
      (value, i) => value - (along[i] * counterLength) / 2,
    );
    const counterB = counterCenter.map(
      (value, i) => value + (along[i] * counterLength) / 2,
    );
    supports.push(boxOnSegment(counterA, counterB, 0.52, 0.78, 0.75, [0, 0]));
    counterTops.push(boxOnSegment(counterA, counterB, 0.95, 0.12, 0.9, [0, 0]));
    const tableRadius = 0.55,
      tableCenters = [];
    // Six schematic tables, with their whole tops inside the source buffet.
    // A strip beside the open circulation boundary and a gap at the counter
    // remain free in this drawing. These clearances are not surveyed widths.
    for (const [step, across] of [-1.8, 0, 1.8].flatMap((step) =>
      [-0.3, 2].map((across) => [step, across]),
    )) {
      const point = center.map(
        (value, i) => value + along[i] * step + inside[i] * across,
      );
      const counterDelta = point.map((value, i) => value - counterCenter[i]);
      const counterDistance = Math.hypot(
        Math.max(
          0,
          Math.abs(counterDelta[0] * along[0] + counterDelta[1] * along[1]) -
            counterLength / 2,
        ),
        Math.max(
          0,
          Math.abs(counterDelta[0] * inside[0] + counterDelta[1] * inside[1]) -
            0.45,
        ),
      );
      if (
        !pointInRing(point, polygon.points) ||
        !polygon.points.every(
          (a, i) =>
            distanceToSegment(
              point,
              a,
              polygon.points[(i + 1) % polygon.points.length],
            ) >=
            tableRadius + 0.75,
        ) ||
        counterDistance < tableRadius + 0.9 ||
        tableCenters.some(
          (other) => Math.hypot(other[0] - point[0], other[1] - point[1]) < 1.7,
        )
      )
        continue;
      tableCenters.push(point);
      const top = new THREE.CylinderGeometry(
        tableRadius,
        tableRadius,
        0.1,
        12,
      ).toNonIndexed();
      top.translate(point[0], 0.88, point[1]);
      tableTops.push(top);
      const leg = new THREE.CylinderGeometry(0.1, 0.15, 0.7, 8).toNonIndexed();
      leg.translate(point[0], 0.48, point[1]);
      supports.push(leg);
    }
    group.userData.buffets.push({
      polygonId: buffet.polygonId,
      rotationDegrees: buffet.furnitureRotation,
      counter: { a: counterA, b: counterB, depth: 0.9 },
      tableCenters,
      tableRadius,
    });
  }
  // The user requests empty passages across the full shared boundary: no
  // frames, leaves, lintels or threshold meshes are drawn for this door bank.
  group.userData.openPassage = display.doorGroup || null;
  const definitions = [
    [tableTops, 0xb6a084, "Буфеты · условные столы"],
    [counterTops, 0x9c8770, "Буфеты · условные стойки"],
    [supports, 0x737c80, "Буфеты · основания"],
  ];
  for (const [geometries, color, name] of definitions) {
    if (!geometries.length) continue;
    for (const geometry of geometries)
      for (const key of Object.keys(geometry.attributes))
        if (!["position", "normal"].includes(key))
          geometry.deleteAttribute(key);
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    const mesh = new THREE.Mesh(geometry, wallMaterial(color));
    mesh.name = name;
    mesh.userData = { ...group.userData };
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
