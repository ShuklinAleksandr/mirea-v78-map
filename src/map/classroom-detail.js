import { InstancedBufferAttribute, InstancedMesh } from "three";
import { instanceBatch } from "./view-batches.js";

// Keep desktops and boards on every zoom. On crowded floors, keep nearby chairs
// and small supports in one independent batch. Moving a row of fixed desks
// in or out of view then doesn't force a re-upload of every visible chair.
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
    rooms.push({ x, z, items });
    return {
      // The fixed desk footprint already shades this seating position.
      shade() {},
      box(...args) {
        items.push(args);
        total++;
      },
    };
  }
  // Detailed rooms can have more small parts than a whole sheet of
  // schematic classrooms. Keep their tops and cabinets, but draw small
  // fittings with the same proximity pass as ordinary chair legs. Only
  // furniture builders use this kit. Glass, signs, lights and beams retain
  // their own batches and remain untouched.
  function fittings() {
    const cells = new Map();
    const cell = 4;
    return {
      ...kit,
      box(...args) {
        const [x, , z, w, h, d, , , style = "stone"] = args;
        const span = Math.max(w, h, d);
        if (
          style !== "stone" ||
          span > 1.55 ||
          (span > 0.585 && w * h * d > 0.0026)
        )
          return kit.box(...args);
        const cx = Math.floor(x / cell),
          cz = Math.floor(z / cell);
        const key = cx + ":" + cz;
        let part = cells.get(key);
        if (!part) {
          part = inRoom({ x: (cx + 0.5) * cell, z: (cz + 0.5) * cell });
          cells.set(key, part);
        }
        part.box(...args);
      },
    };
  }
  function finish(companion) {
    // Props in one cell can be emitted in several passes. Calculate the
    // ranges in final append order, once the last builder has finished.
    let start = 0;
    for (const room of rooms) {
      room.start = start;
      start += room.items.length;
      room.count = room.items.length;
      for (const args of room.items) kit.box(...args);
      room.items = null;
    }
    return attachDetails(kit.finish(), rooms, total, companion);
  }
  return { inRoom, fittings, finish };
}

// Keep only the typed instance data alive after constructing a floor.
// The camera callback must not retain the builder's per-object arrays.
function attachDetails(group, rooms, total, companion) {
  const boxes = group.getObjectByName("box-stone");
  if (!total || !boxes) return group;
  const fixed = boxes.count - total;
  let triangles = 0,
    batches = 0;
  // Include all seasonal and courtyard instances in the floor budget.
  // Count each companion once, before it is attached by the caller.
  const count = (mesh) => {
    if (mesh.isInstancedMesh) {
      batches++;
      triangles +=
        (mesh.count *
          (mesh.geometry.index?.count ??
            mesh.geometry.attributes.position.count)) /
        3;
    }
  };
  group.traverse(count);
  companion?.traverse(count);
  const capacity = Math.max(
    0,
    Math.min(3800, total + Math.floor((116000 - triangles) / 12)),
  );
  if (total <= capacity) return group;
  // A separate buffer avoids touching desk transforms when selecting
  // chairs. On the busiest sheets keep them together so culled fixed
  // objects also free up slots for the classroom being inspected.
  const split = batches < 12 && capacity >= 2100 && fixed > 0;
  const detail = split ? separateSeats(group, boxes, fixed, total) : boxes;
  const select = instanceBatch(detail, {
    fixed: split ? 0 : fixed,
    capacity,
    rooms,
  });
  select(boxes.boundingSphere.center);
  refresh.set(group, select);
  return group;
}

function separateSeats(group, boxes, fixed, total) {
  // Kit appends the extras last. Split the two typed arrays into views
  // on the same storage and keep the original sphere for the draw order.
  const extras = new InstancedMesh(boxes.geometry, boxes.material, 0);
  boxes.count = fixed;
  extras.name = "classroom-seats";
  extras.count = total;
  extras.boundingSphere = boxes.boundingSphere.clone();
  for (const key of ["instanceMatrix", "instanceColor"]) {
    const { array, itemSize } = boxes[key];
    const end = fixed * itemSize;
    extras[key] = new InstancedBufferAttribute(array.subarray(end), itemSize);
    boxes[key] = new InstancedBufferAttribute(array.subarray(0, end), itemSize);
  }
  group.add(extras);
  return extras;
}
