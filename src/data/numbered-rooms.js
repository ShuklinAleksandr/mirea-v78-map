import { suiteLandmark } from "./stromynka-suites.js";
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

// The ordinal identifies one mark on a floor. A match by number is
// independent of the shared-entrance groups above. Never substitute one
// mark for another in routing, search, favourites or shared links.
const reviewGroups = [
  [
    "v-86--floor-3--",
    "v-86-floor1",
    "Р",
    ["2vb"],
    [
      ["2ue", -39.3896, 71.1965],
      ["2vv", -37.2429, 71.205],
      ["2w3", -40.9659, 71.188],
      ["2vb", -29.8186, 70.4665, "Дверь у стенда «Вехи истории»", "у стенда"],
    ],
  ],
  [
    "s-20--floor-0--",
    "s-20-floor1",
    "Основной",
    ["10v"],
    [
      ["143", 46.605, -1.981, "Напротив комнаты 3", "напротив 3"],
      ["10v", 14.7723, -62.5475, "У 151, напротив аудитории 1", "у 151"],
    ],
  ],
  [
    "s-20--floor-0--",
    "s-20-floor1",
    "Основной",
    ["12q", "12n", "14s"],
    [
      ["11v", 57.5922, 57.8075],
      ["12j", 58.2048, 50.2465],
      ["12q", 50.9275, 53.463, null, "у бета-лестницы"],
      ["12n", 53.088, 57.911, null, "у лабораторий"],
      ["14s", 55.7758, 53.415, null, "напротив входа"],
    ],
  ],
  [
    "s-20--floor-2--",
    "s-20-floor3",
    "Основной",
    ["2tq"],
    [
      ["2sq", -58.0465, 12.917],
      ["2um", -58.0194, 16.382],
      ["2ux", -53.5091, 18.0735],
      ["2tq", -48.5986, 12.918, "Дверь примерно в 8 м от 301"],
    ],
  ],
];

const reviewedMarks = new Map();
for (const [prefix, floorId, building, targets, parts] of reviewGroups) {
  const links = targets.map((name) => prefix + name);
  for (const [suffix, x, z, hint, short] of parts) {
    reviewedMarks.set(prefix + suffix, {
      floorId,
      building,
      x,
      z,
      hint,
      short,
      links,
    });
  }
}
function reviewedMark(room) {
  const found = reviewedMarks.get(room?.id);
  if (
    !found ||
    !choiceFor(room) ||
    !room.center ||
    room.floorId !== found.floorId ||
    room.building !== found.building ||
    room.campusId !== found.floorId.split("-floor")[0] ||
    !(Math.hypot(room.center[0] - found.x, room.center[1] - found.z) < 0.001)
  )
    return;
  return found;
}
export function numberedRouteTitle(room) {
  const data = choiceFor(room);
  if (!data) return;
  const short = reviewedMark(room)?.short;
  return short
    ? room.label + " " + short
    : room.label + " (" + data[1] + " из " + data[2] + ")";
}
export function numberedCaption(room) {
  const data = choiceFor(room);
  if (!data) return "";
  const mark = reviewedMark(room);
  const hint = mark?.hint || suiteLandmark(room);
  return hint
    ? data[1] + " из " + data[2] + " · " + hint
    : numberedChoice(room);
}
export function otherNumberedPlaces(room, records) {
  const data = choiceFor(room);
  if (!data || !room.campusId || !room.floorId || !records?.length) return [];
  const found = new Map();
  for (const peer of records) {
    if (
      !peer ||
      peer.id === room.id ||
      peer.campusId !== room.campusId ||
      peer.floorId !== room.floorId ||
      peer.building !== room.building ||
      peer.label !== room.label
    )
      continue;
    const hint = choiceFor(peer);
    if (!hint || hint[2] !== data[2] || hint[1] === data[1]) continue;
    found.set(peer.id, peer);
  }
  return [...found.values()].sort(
    (a, b) =>
      Number(hasUnmarkedDoor(a)) - Number(hasUnmarkedDoor(b)) ||
      numberedRank(a) - numberedRank(b),
  );
}

// Offer a new calculation only for individually checked alternatives.
// No shared doorway or connection between same-number areas is implied.
export function routeMarkOptions(room, records) {
  const mark = reviewedMark(room);
  if (!mark || mark.links.includes(room.id)) return [];
  const other = otherNumberedPlaces(room, records);
  return mark.links.flatMap((id) => {
    const peer = other.find((p) => p.id === id);
    return peer &&
      reviewedMark(peer)?.links === mark.links &&
      !hasUnmarkedDoor(peer)
      ? [peer]
      : [];
  });
}
