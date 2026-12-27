import { planOutlineKey } from "./plan-guard.js";

// In the archived Pulse plan the number Т-316 is attached both to the
// classroom and to the entire third-floor corridor outside its door.
// Preserve the latter ID as the original point in front of the room.
export const tHall = "v-86--floor-5--5c5";
const t305 = "v-86--floor-5--5bq",
  t306 = "v-86--floor-5--5c4";
const floorId = "v-86-floor3",
  room316 = "v-86--floor-5--5c0";
const title = "Коридор у Т-316",
  sourceLabel = "Т-316";
const planHash =
  "a06a5f9cc5c52b9824164c2fe07206f7ff4ce86a47f778ddb8472761f006e89a";
const anchor = [74.1835, 10.4825];
const same = (a, b) => a?.[0] === b[0] && a[1] === b[1];
const plans = new WeakMap(),
  graphs = new WeakMap();

export function withTCorridorFloor(f) {
  if (f?.id !== floorId || f.campusId !== "v-86" || f.tHall) return f;
  if (plans.has(f)) return plans.get(f);
  const hall = f.polygons?.find((p) => p.id === tHall);
  const room = f.polygons?.find((p) => p.id === room316);
  const door = f.doors?.find((d) => d.id === floorId + "-door-25");
  if (
    f.level !== 3 ||
    f.buildingLevels?.Т !== 3 ||
    [hall, room].some(
      (p) =>
        p?.kind !== "room" ||
        p.building !== "Т" ||
        p.label !== sourceLabel ||
        p.roomId !== p.id,
    ) ||
    !same(hall.center, anchor) ||
    planOutlineKey(hall) !== "ee9f7806" ||
    planOutlineKey(room) !== "c60810d1" ||
    !same(door?.a, [74.092, 12.9416]) ||
    !same(door?.b, [74.4919, 12.9461])
  )
    return f;
  const result = {
    ...f,
    tHall: true,
    polygons: f.polygons.map((p) =>
      p !== hall
        ? p
        : {
            ...p,
            kind: "corridor",
            label: title,
            roomId: null,
            sourceLabel,
            corridorAnchor: true,
          },
    ),
  };
  plans.set(f, result);
  return result;
}

export function tHallListing(p, f) {
  if (
    (p?.roomId || p?.id) !== tHall ||
    (p.campusId && p.campusId !== "v-86") ||
    (p.floorId || f?.id) !== floorId ||
    p.building !== "Т" ||
    !same(p.center, anchor) ||
    !(
      (p.kind === "room" && p.label === sourceLabel) ||
      (p.kind === "corridor" && p.label === title)
    ) ||
    (f?.polygons && !withTCorridorFloor(f)?.tHall)
  )
    return p;
  return {
    ...p,
    label: title,
    sourceLabel,
    kind: "corridor",
    placeType: "Коридор",
    floorId,
    corridorAnchor: true,
    searchAliases: ["коридор Т 3", "коридор у Т-316"],
  };
}

// The exact twenty bidirectional door links, in source order. No new door
// to the stair lobby (119) or to a private room is made here.
const thresholdKeys = [
  "4532/58g/5az",
  "4533/589/5b0",
  "4534/58l/5b2",
  "4535/587/5b5",
  "4536/58c/5b8",
  "4537/58j/5bc",
  "4538/58m/5bd",
  "4539/58e/5be",
  "4540/58n/5bf",
  "4541/58d/5bh",
  "4542/58o/5bi",
  "4543/586/5bm",
  "4545/58a/5bq",
  "4546/588/5bs",
  "4547/58i/5bv",
  "4548/58f/5bx",
  "4549/58k/5by",
  "4550/58p/5bz",
  "4551/585/5c0",
  "4552/58h/5c2",
];
function checkedHall(g) {
  const info = g.rooms?.[tHall];
  if (
    g.source?.geometrySha256?.[floorId] !== planHash ||
    [info, g.rooms?.[room316]].some(
      (r) =>
        r?.kind !== "room" ||
        r.label !== sourceLabel ||
        r.floorId !== floorId ||
        r.building !== "Т" ||
        r.physicalLevel !== 3,
    )
  )
    return false;
  const ns = new Map(g.nodes.map((n) => [n.id, n]));
  if (!same(ns.get(info.nodeId)?.position, anchor)) return false;
  const keys = new Set(thresholdKeys);
  for (const e of g.edges) {
    let a = ns.get(e.from),
      b = ns.get(e.to);
    if (a?.areaId !== tHall) [a, b] = [b, a];
    if (a?.areaId !== tHall || b?.areaId === tHall) continue;
    if (
      e.kind !== "door" ||
      !e.eligible ||
      !e.bidirectional ||
      a.floorId !== floorId ||
      b?.floorId !== floorId ||
      a.kind !== "door" ||
      b.kind !== "door"
    )
      return false;
    const door = a.id.split(":").at(-1),
      other = b.id.split(":")[2];
    if (
      a.id !== "v-86:floor-5:5c5:door:" + door ||
      b.id !== "v-86:floor-5:" + other + ":door:" + door ||
      !keys.delete([e.id.replace("v-86:edge:", ""), door, other].join("/"))
    )
      return false;
  }
  return keys.size === 0;
}

export function withTCorridorAccess(g) {
  if (g?.campusId !== "v-86" || g.tHall) return g;
  if (graphs.has(g)) return graphs.get(g);
  if (!checkedHall(g)) return g;
  const doors = g.edges.filter(
    (e) =>
      e.eligible &&
      e.kind === "door" &&
      [e.from, e.to].some(
        (id) =>
          id.startsWith("v-86:floor-5:5c4:") ||
          id.startsWith("v-86:floor-5:5bq:"),
      ),
  );
  const inner = doors.find((e) => e.id === "v-86:edge:4544");
  const suite =
    doors.length === 2 &&
    inner?.bidirectional &&
    inner.from === "v-86:floor-5:5bq:door:58b" &&
    inner.to === "v-86:floor-5:5c4:door:58b" &&
    g.rooms[t305]?.label === "Т-305" &&
    g.rooms[t306]?.label === "Т-306";
  const out = {
    ...g,
    tHall: true,
    rooms: {
      ...g.rooms,
      [tHall]: {
        ...g.rooms[tHall],
        label: title,
        kind: "corridor",
        corridorAnchor: true,
      },
      ...(suite
        ? {
            [t306]: {
              ...g.rooms[t306],
              entranceVia: t305,
              entranceEdge: inner.id,
            },
          }
        : {}),
    },
  };
  graphs.set(g, out);
  return out;
}

// In this convex strip, a straight shortcut between the door nodes can
// follow the wall for 43 m, crossing the mouths of ten other doors.
// Move long walks to the central band of the same hall. Never displace a
// door, a pin, a closure or an unverified connector. Check each chord with
// the same wall, opening, surface and obstacle guard as the route tracker.
export function tHallAisle(segment, pairs, clear) {
  const ns = segment.nodes;
  const start = ns.findIndex((n) => n.areaId === tHall),
    end = ns.findLastIndex((n) => n.areaId === tHall);
  if (start < 0 || end <= start) return null;
  const a = ns[start],
    b = ns[end];
  if (
    ![a, b].every(
      (n) => n.kind === "door" || n.id === "v-86:floor-5:5c5:anchor",
    )
  )
    return null;
  const span = b.position[0] - a.position[0];
  if (Math.abs(span) < 3) return null;
  for (let i = start + 1; i <= end; i++) {
    if (ns[i].areaId !== tHall || !pairs.has(ns[i - 1].id + "\0" + ns[i].id))
      return null;
  }
  const pivot = (n, direction) => {
    const [x, z] = n.position;
    const shift = Math.min(
      0.93,
      Math.abs(z - 9.48) * 0.6,
      Math.abs(span) * 0.22,
    );
    return {
      id: n.id + ":aisle",
      position: [x + direction * shift, 9.48],
      kind: "waypoint",
      areaId: tHall,
      floorId,
      sourceLevel: 3,
      building: "Т",
      physicalLevel: 3,
      tAisle: true,
    };
  };
  const pivots = [pivot(a, Math.sign(span)), pivot(b, -Math.sign(span))];
  const path = [a, ...pivots, b];
  if (
    !path.slice(1).every((n, i) => clear(path[i].position, n.position, tHall))
  )
    return null;
  const nodes = [...ns.slice(0, start + 1), ...pivots, ...ns.slice(end)];
  return {
    ...segment,
    nodes,
    points: nodes.map((n) => n.position),
    tAisle: true,
  };
}

export function tSuiteDirections(graph, segment, steps, fromId, toId) {
  if (
    !graph.tHall ||
    segment.floorId !== floorId ||
    graph.rooms[t306]?.entranceVia !== t305
  )
    return;
  const enters = toId === t306;
  if (!enters && fromId !== t306) return;
  const ns = segment.nodes;
  const outer = ns.find((n) => n.id === "v-86:floor-5:5c5:door:58a");
  const inner = ns.find((n) => n.id === "v-86:floor-5:5bq:door:58b");
  if (!outer || !inner) return;
  const index = (step) => ns.findIndex((n) => same(n.position, step.position));
  const before = steps.filter((s) => ns[index(s)]?.areaId !== t305);
  before.push({
    kind: "walk",
    floorId,
    environment: "indoor",
    position: enters ? outer.position : inner.position,
    text: enters
      ? "Уточните доступ в Т-305. Внутри справа дверь в Т-306"
      : "Выйдите в Т-305 и поверните налево к коридору",
  });
  steps.splice(0, steps.length, ...before.sort((a, b) => index(a) - index(b)));
}
