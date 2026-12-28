import * as THREE from "three";

// Large campus meshes are batched by material. Three's bounding sphere can
// only cull the whole batch. Keep contiguous runs with tight local bounds
// and stream only the visible runs into the same draw call. A stable view
// reuses the GPU buffers verbatim, including while smoke or snow animates.
const prepared = new WeakMap();
const indexedRooms = new WeakSet();
const position = new THREE.Vector3();
const extent = new THREE.Vector3();
const lower = new THREE.Vector3();
const upper = new THREE.Vector3();

function outputBuffer(attribute, capacity, instanced) {
  const size = attribute.itemSize;
  // Preserve the complete view for camera fitting or a tap before frame one.
  // Selections always copy from the immutable, unabridged source.
  const array = attribute.array.slice(0, capacity * size);
  const Buffer = instanced
    ? THREE.InstancedBufferAttribute
    : THREE.BufferAttribute;
  const target = new Buffer(array, size, attribute.normalized).setUsage(
    THREE.DynamicDrawUsage,
  );
  return { source: attribute.array, target, size };
}

function writer(buffers) {
  let first = Infinity,
    last = 0;
  return {
    add(start, count, box) {
      // All of these views share their original allocation. No copies or
      // subarray creation in the frame callback.
      const views = buffers.map(({ source, size }) =>
        source.subarray(start * size, (start + count) * size),
      );
      return { box, count, views, at: start };
    },
    place(part, offset) {
      if (part.at === offset) return offset + part.count;
      for (let i = 0; i < buffers.length; i++) {
        const { target, size } = buffers[i];
        target.array.set(part.views[i], offset * size);
      }
      part.at = offset;
      first = Math.min(first, offset);
      last = Math.max(last, offset + part.count);
      return offset + part.count;
    },
    upload() {
      if (last === 0) return;
      for (const { target, size } of buffers) {
        // Three clears the ranges after rendering. Off-screen or hidden
        // meshes can still have a pending range from a previous update.
        const old = target.updateRanges[0];
        const lo = first * size,
          hi = last * size;
        if (old) {
          const end = Math.max(hi, old.start + old.count);
          old.start = Math.min(lo, old.start);
          old.count = end - old.start;
        } else target.addUpdateRange(lo, hi - lo);
        target.needsUpdate = true;
      }
      first = Infinity;
      last = 0;
    },
  };
}

function runs(write, count, grow, span) {
  const parts = [];
  let start = 0;
  const box = new THREE.Box3();
  for (let i = 0; i < count; i++) {
    grow(i);
    if (
      i > start &&
      (i - start >= 160 ||
        upper.x - box.min.x > span ||
        upper.z - box.min.z > span ||
        box.max.x - lower.x > span ||
        box.max.z - lower.z > span)
    ) {
      parts.push(write.add(start, i - start, box.clone()));
      box.makeEmpty();
      start = i;
    }
    box.expandByPoint(lower).expandByPoint(upper);
  }
  if (start < count) parts.push(write.add(start, count - start, box));
  return parts;
}

// Half extents of the transformed primitive, including rotations, nonuniform
// scales and tall items at cell boundaries. Never cull just by centre point.
function instanceBounds(geometry, source) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  geometry.boundingBox.getCenter(position);
  geometry.boundingBox.getSize(extent).multiplyScalar(0.5);
  const centre = position.clone(),
    radius = extent.clone();
  const matrix = new THREE.Matrix4();
  return (index) => {
    matrix.fromArray(source, index * 16);
    position.copy(centre).applyMatrix4(matrix);
    const m = matrix.elements;
    for (let i = 0; i < 3; i++)
      extent.setComponent(
        i,
        Math.abs(m[i]) * radius.x +
          Math.abs(m[i + 4]) * radius.y +
          Math.abs(m[i + 8]) * radius.z,
      );
    upper.addVectors(position, extent);
    lower.subVectors(position, extent);
  };
}

// A corridor or wing can be rejected as a unit. Only reset old offsets
// on the first frame it leaves the view. Most of the map stays offscreen.
function selector(parts, write) {
  const blocks = [];
  for (let i = 0; i < parts.length; i += 16) {
    const box = new THREE.Box3();
    const end = Math.min(parts.length, i + 16);
    for (let j = i; j < end; j++) box.union(parts[j].box);
    blocks.push({ box, start: i, end, hidden: false });
  }
  return (frustum) => {
    let offset = 0;
    for (let b = 0; b < blocks.length; b++) {
      const block = blocks[b];
      if (frustum && !frustum.intersectsBox(block.box)) {
        if (!block.hidden) {
          for (let j = block.start; j < block.end; j++) parts[j].at = -1;
          block.hidden = true;
        }
        continue;
      }
      block.hidden = false;
      for (let j = block.start; j < block.end; j++) {
        const part = parts[j];
        if (!frustum || frustum.intersectsBox(part.box))
          offset = write.place(part, offset);
        else part.at = -1;
      }
    }
    return offset;
  };
}

export function instanceBatch(
  mesh,
  { fixed = mesh.count, capacity = 0, rooms = [] } = {},
) {
  if (prepared.has(mesh)) return prepared.get(mesh);
  const matrix = outputBuffer(mesh.instanceMatrix, fixed + capacity, true);
  const buffers = [matrix];
  if (mesh.instanceColor)
    buffers.push(outputBuffer(mesh.instanceColor, fixed + capacity, true));
  const bounds = instanceBounds(mesh.geometry, matrix.source);
  const write = writer(buffers);
  const parts = runs(write, fixed, bounds, 9);
  for (const room of rooms) {
    const box = new THREE.Box3();
    const start = fixed + room.start;
    for (let i = start; i < start + room.count; i++) {
      bounds(i);
      box.expandByPoint(lower).expandByPoint(upper);
    }
    room.batch = write.add(start, room.count, box);
  }
  // The fit, camera limits and cached floor outlines always refer to the
  // full mesh. Do this before reducing count for the first time.
  const box = (mesh.boundingBox = new THREE.Box3());
  for (const part of parts) box.union(part.box);
  for (const room of rooms) box.union(room.batch.box);
  if (!mesh.boundingSphere) mesh.computeBoundingSphere();
  for (const part of parts) part.box.expandByScalar(0.35);
  for (const room of rooms) room.batch.box.expandByScalar(0.35);
  mesh.count = fixed;
  mesh.instanceMatrix = matrix.target;
  if (mesh.instanceColor) mesh.instanceColor = buffers[1].target;

  const selectFixed = selector(parts, write);
  let lastX = Infinity,
    lastZ = Infinity;
  function select(target, frustum, modest = false) {
    let end = selectFixed(frustum);
    if (rooms.length) {
      const { x, z } = target;
      if ((x - lastX) ** 2 + (z - lastZ) ** 2 >= 25) {
        lastX = x;
        lastZ = z;
        for (const room of rooms)
          room.distance = (room.x - x) ** 2 + (room.z - z) ** 2;
        rooms.sort((a, b) => a.distance - b.distance);
      }
      // Draw supports and chairs as complete rooms. Never evict a desk
      // top, board or navigational landmark to make space for chair legs.
      // In a shared buffer every culled fixed instance leaves exactly one
      // reusable slot. At close zoom a crowded overview must not suppress
      // every nearby chair. The buffer length and triangle limit stay put.
      let left = Math.min(capacity + (fixed - end), modest ? 2100 : 3800);
      for (const room of rooms) {
        const p = room.batch;
        if (left < p.count || (frustum && !frustum.intersectsBox(p.box))) {
          p.at = -1;
          continue;
        }
        end = write.place(p, end);
        left -= p.count;
      }
    }
    mesh.count = end;
    write.upload();
  }
  prepared.set(mesh, select);
  return select;
}

// Non-instanced static surfaces need only a compact index, not copies of
// their vertices, normals, texture coordinates or face-to-room catalog.
function triangleBatch(mesh) {
  const geo = mesh.geometry,
    pos = geo.attributes.position;
  const stride = mesh.isLineSegments ? 2 : 3;
  if (!geo.index) {
    const Index = pos.count >= 65535 ? Uint32Array : Uint16Array;
    const source = new Index(pos.count);
    for (let i = 0; i < source.length; i++) source[i] = i;
    geo.setIndex(new THREE.BufferAttribute(source, 1));
    if (mesh.userData.faceRooms) indexedRooms.add(mesh);
  }
  const input = geo.index;
  const output = outputBuffer(input, input.count, false);
  const write = writer([output]);
  const parts = [];
  let start = 0;
  let box = new THREE.Box3();
  for (let i = 0; i < input.count; i += stride) {
    lower.fromBufferAttribute(pos, input.array[i]);
    if (
      i > start &&
      (i - start >= 1152 ||
        lower.x - box.min.x > 22 ||
        lower.z - box.min.z > 22 ||
        box.max.x - lower.x > 22 ||
        box.max.z - lower.z > 22)
    ) {
      parts.push(write.add(start, i - start, box));
      box = new THREE.Box3();
      start = i;
    }
    box.expandByPoint(lower);
    box.expandByPoint(lower.fromBufferAttribute(pos, input.array[i + 1]));
    if (stride === 3)
      box.expandByPoint(lower.fromBufferAttribute(pos, input.array[i + 2]));
  }
  if (start < input.count)
    parts.push(write.add(start, input.count - start, box));
  for (const p of parts) p.box.expandByScalar(0.4);
  geo.setIndex(output.target);
  const select = selector(parts, write);
  return (_target, frustum) => {
    const end = select(frustum);
    geo.setDrawRange(0, end);
    write.upload();
  };
}

export function roomAtFace(hit) {
  // When indexing a triangle soup, the original face is the first vertex
  // divided by three. hit.faceIndex alone is relative to the compact list.
  const id = indexedRooms.has(hit.object)
    ? Math.floor(hit.face.a / 3)
    : hit.faceIndex;
  return hit.object.userData.faceRooms[id];
}

export function visibleBatches(...groups) {
  const list = [],
    surfaces = new Map();
  const visit = (mesh) => {
    if (!mesh.isMesh && !mesh.isLineSegments) return;
    const geo = mesh.geometry;
    if (mesh.isInstancedMesh) {
      if (prepared.has(mesh)) list.push({ mesh, select: prepared.get(mesh) });
      else if (
        mesh.count >= 72 &&
        mesh.instanceMatrix.usage === THREE.StaticDrawUsage
      )
        list.push({ mesh, select: instanceBatch(mesh) });
    } else if (
      geo.drawRange.count === Infinity &&
      !geo.groups.length &&
      (geo.userData.batchByView ||
        mesh.userData.batchByView ||
        (mesh.userData.faceRooms && !geo.index)) &&
      (geo.index?.count || geo.attributes.position.count) > 1500
    ) {
      // Geometry reused by two different transforms cannot share a draw range.
      surfaces.set(geo, surfaces.has(geo) ? null : mesh);
    }
  };
  for (const g of groups) g?.traverse(visit);
  for (const mesh of surfaces.values())
    if (mesh) list.push({ mesh, select: triangleBatch(mesh) });
  if (!list.length) return null;
  const clip = new THREE.Matrix4(),
    local = new THREE.Matrix4(),
    frustum = new THREE.Frustum();
  const lastClip = new THREE.Matrix4().makeScale(0, 0, 0);
  let previousDetail = null,
    prevX,
    prevZ;
  return function update(camera, target, modest) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (
      previousDetail === modest &&
      prevX === target.x &&
      prevZ === target.z &&
      lastClip.equals(clip)
    )
      return;
    previousDetail = modest;
    prevX = target.x;
    prevZ = target.z;
    lastClip.copy(clip);
    for (const entry of list) {
      const { mesh, select } = entry;
      mesh.updateWorldMatrix(true, false);
      frustum.setFromProjectionMatrix(
        local.multiplyMatrices(clip, mesh.matrixWorld),
      );
      select(target, frustum, modest);
    }
  };
}
