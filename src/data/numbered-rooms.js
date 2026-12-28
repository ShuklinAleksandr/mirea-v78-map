import { paradeRoomId, underParade } from "./stromynka-main.js";
import choices from "./numbered-room-hints.json" with { type: "json" };
import groups from "./numbered-room-parts.json" with { type: "json" };

// Numbered subdivisions with one verified door from the main entrance.
// Deep links, saved places and individual polygons keep their original IDs.
// Regenerate with scripts/build-numbered-room-parts.mjs on source changes.
const entries = new Map(
  groups.flatMap(([label, entry, ...parts]) =>
    parts.map((part) => [part, { label, entry }]),
  ),
);
function partInfo(room) {
  if (room?.kind !== "room") return null;
  const part = entries.get(room.roomId || room.id);
  return part && part.label === room.label ? part : null;
}
export function entryForPart(room, records) {
  const part = partInfo(room);
  if (!part) return null;
  return (
    records?.find(
      (r) =>
        r.id === part.entry &&
        r.kind === "room" &&
        r.label === part.label &&
        (!room.floorId || r.floorId === room.floorId),
    ) || null
  );
}
export function secondaryRoomIds(records) {
  const ids = new Set();
  if (!records?.length) return ids;
  const byId = new Map(records.map((r) => [r.id, r]));
  for (const room of records) {
    // The full index can be searched before floor 2 has loaded.
    // The right rear section of №6 omits the trailing source dot.
    if (
      room.id === "s-20--floor-1--209" &&
      room.kind === "room" &&
      room.label === "№6" &&
      room.floorId === "s-20-floor2"
    ) {
      const entry = byId.get("s-20--floor-1--1zt");
      if (
        entry?.label === "№6." &&
        entry.kind === "room" &&
        entry.building === room.building &&
        entry.floorId === room.floorId
      ) {
        ids.add(room.id);
        continue;
      }
    }
    const archived = paradeRoomId(room);
    // Same approach in the hall. Selecting a saved subregion still
    // addresses its own outline and never offers a shared door.
    if (
      archived &&
      archived !== underParade[0] &&
      paradeRoomId(byId.get(underParade[0]))
    ) {
      ids.add(room.id);
      continue;
    }
    const part = partInfo(room);
    if (!part) continue;
    const entry = byId.get(part.entry);
    if (
      entry?.kind === "room" &&
      entry.label === part.label &&
      entry.floorId === room.floorId &&
      entry.building === room.building
    )
      ids.add(room.id);
  }
  return ids;
}
export function numberedDestinations(records) {
  const skip = secondaryRoomIds(records);
  return skip.size ? records.filter((r) => !skip.has(r.id)) : records;
}

function choiceFor(room) {
  // Hints are generated from the source plan before verified sections merge.
  if (
    room?.kind !== "room" ||
    room.geometryStatus === "user-confirmed-single-classroom"
  )
    return null;
  const data = choices[room.roomId || room.id];
  return Array.isArray(data) && data[0] === room.label ? data : null;
}

// Preserve the ordinal order shown next to homonymous doors whenever
// search priority, floor and approach status have already tied.
export function numberedRank(room) {
  return choiceFor(room)?.[1] || 1;
}

export function hasUnmarkedDoor(room) {
  return !!paradeRoomId(room) || choiceFor(room)?.[3] === false;
}

// Separate mapped rooms can share a number. For dense clusters give the
// labels at the doors priority. Keep distant rooms, singletons, and groups
// with no mapped doors visible even when the plan is only partially loaded.
export function detailedNumberIds(records) {
  const grouped = new Map(),
    ids = new Set();
  for (const room of records) {
    const data = choiceFor(room);
    if (!room.center || !data || data[2] < 3) continue;
    const key = JSON.stringify([room.floorId, room.building, room.label]);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(room);
  }
  for (const rooms of grouped.values()) {
    if (rooms.length < 3) continue;
    const doors = rooms.filter((r) => !hasUnmarkedDoor(r));
    for (const room of rooms) {
      if (!hasUnmarkedDoor(room)) continue;
      const [x, z] = room.center;
      if (doors.some(({ center: [u, v] }) => Math.hypot(u - x, v - z) < 16))
        ids.add(room.id);
    }
  }
  return ids;
}

// These indices distinguish map choices, not physical entrance numbers.
export function numberedChoice(room) {
  if (paradeRoomId(room)) return "У главной лестницы · вход уточняется";
  const data = choiceFor(room);
  if (!data) return "";
  const [, index, total, hasDoor, near, distance] = data;
  const text = index + " из " + total + " на плане";
  if (!hasDoor) return text + " · дверь не отмечена";
  return near ? text + " · около " + distance + " м от " + near : text;
}
