import { DynamicDrawUsage, InstancedBufferAttribute } from "three";

// Keep desktops and boards on every zoom. The small supports and chairs
// share the existing stone box batch. Crowded floors only upload nearby
// rooms' details, in whole groups. No per-desk scene nodes or frame loop.
const refresh = new WeakMap();
export function updateClassroomDetails(group, target) {
  if (!group?.visible || !target) return;
  for (const child of group.children) refresh.get(child)?.(target);
}

export function classroomDetails(kit) {
  const rooms = [];
  let total = 0;
  function inRoom({ x, z }) {
    const items = [];
    rooms.push({ x, z, items, start: total });
    return {
      // The fixed desk footprint already shades this seating position.
      shade() {},
      box(...args) {
        items.push(args);
        total++;
      },
    };
  }
  function finish() {
    for (const room of rooms) {
      room.count = room.items.length;
      for (const args of room.items) kit.box(...args);
      room.items = null;
    }
    return attachDetails(kit.finish(), rooms, total);
  }
  return { inRoom, finish };
}

// Keep only the typed instance data alive after constructing a floor.
// The camera callback must not retain the builder's per-object arrays.
function attachDetails(group, rooms, total) {
  const boxes = group.getObjectByName("box-stone");
  if (!total || !boxes) return group;
  const fixed = boxes.count - total;
  let triangles = 0;
  group.traverse((mesh) => {
    if (mesh.isInstancedMesh)
      triangles +=
        (mesh.count *
          (mesh.geometry.index?.count ??
            mesh.geometry.attributes.position.count)) /
        3;
  });
  const capacity = Math.max(
    0,
    Math.min(3800, total + Math.floor((116000 - triangles) / 12)),
  );
  if (total <= capacity) return group;
  function reserve(name) {
    const { array, itemSize } = boxes[name];
    const data = array.slice(fixed * itemSize);
    const attribute = new InstancedBufferAttribute(
      array.slice(0, (fixed + capacity) * itemSize),
      itemSize,
    );
    boxes[name] = attribute.setUsage(DynamicDrawUsage);
    return {
      copy(start, count, index) {
        attribute.array.set(
          data.subarray(start * itemSize, (start + count) * itemSize),
          index * itemSize,
        );
      },
      upload(end) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(fixed * itemSize, (end - fixed) * itemSize);
        attribute.needsUpdate = true;
      },
    };
  }
  const matrices = reserve("instanceMatrix"),
    colors = reserve("instanceColor");
  let lastX = Infinity,
    lastZ = Infinity;
  function select({ x, z }) {
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 < 25) return;
    lastX = x;
    lastZ = z;
    for (const room of rooms)
      room.distance = (room.x - x) ** 2 + (room.z - z) ** 2;
    rooms.sort((a, b) => a.distance - b.distance);
    let end = fixed;
    for (const { start, count } of rooms) {
      if (end + count > fixed + capacity) break;
      matrices.copy(start, count, end);
      colors.copy(start, count, end);
      end += count;
    }
    boxes.count = end;
    matrices.upload(end);
    colors.upload(end);
  }
  select(boxes.boundingSphere.center);
  refresh.set(group, select);
  return group;
}
