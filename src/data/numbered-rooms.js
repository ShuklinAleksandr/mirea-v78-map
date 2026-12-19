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
