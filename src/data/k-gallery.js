// The two ends of the museum gallery in ИТХТ 1–2. The white frame in
// front of the reading room follows the existing December campus model.
// Locations are in plan metres, without any step or level adjustment.
import { planOutlineKey } from "./plan-guard.js";
import { nearPortal, rect } from "./standard-stairs.js";
import {
  registeredThreshold,
  registerRoomOpenings,
  registerRoomAisles,
} from "./room-registration.js";
import { fitWalkingSurface } from "./walk-surface.js";

const floor = "v-86-floor1",
  prefix = "v-86:floor-3:",
  edge = "v-86:edge:";
export const kArea = (i) => floor + "-area-" + i;
const door = (i) => floor + "-door-" + i;
const outlines = [
  [37, "9a161d20"],
  [321, "edd63b3b"],
  [31, "8b17fb8d"],
  [32, "613ba607"],
  [51, "5df07f4e"],
];
export const westScreen = registeredThreshold({
  a: [-8.8945, 58.0755],
  b: [-8.8075, 53.2265],
  u: 1 - 0.305,
  width: 0.275,
  original: [
    [-8.8591, 56.1009],
    [-8.8429, 55.2011],
  ],
  id: door(252),
  edge: edge + 2611,
  ends: [
    [prefix + "2nm:door:2mg", kArea(37), [-8.60104, 55.65548]],
    [prefix + "2vi:door:2mg", kArea(321), [-9.10096, 55.64652]],
  ],
});
export const eastScreen = registeredThreshold({
  a: [21.8765, 52.9875],
  b: [21.9875, 58.1565],
  u: 0.516,
  // Outer leaves stay visible in the cutaway. Use only its open centre
  // for the walkable stroke. The full frame spans .471 of the partition.
  width: 0.471 / 2,
  original: [
    [21.9241, 55.2035],
    [21.9327, 55.6034],
  ],
  id: door(37),
  edge: edge + 2602,
  ends: [
    [prefix + "2ng:door:2gh", kArea(31), [22.17832, 55.39812]],
    [prefix + "2nm:door:2gh", kArea(37), [21.67844, 55.40886]],
  ],
});
export const whiteDoors = registeredThreshold({
  a: [31.9945, 58.7845],
  b: [32.0255, 62.8575],
  u: (60.898 - 58.7845) / 4.073,
  width: 1.236 / 4.073,
  original: [
    [32.0091, 60.698],
    [32.0121, 61.098],
  ],
  id: door(12),
  edge: edge + 2604,
  ends: [
    [prefix + "2ng:door:2fs", kArea(31), [31.76059, 60.89988]],
    [prefix + "2o0:door:2fs", kArea(51), [32.26058, 60.89608]],
  ],
});
const thresholds = [westScreen, eastScreen, whiteDoors];
const guard = (k, role, x, z, u, v) => ({
  areaId: kArea(k),
  points: rect(x, z, u, v),
  role,
  source: "k-gallery",
});
export const kBenches = [18.1, 22.2, 26.8, 34.4, 38.2, 41.9];
export const kRails = [
  [-8.69, -0.48],
  [4.05, 21.5],
];
export const kColumns = [-7.73, -3.04, 6.42, 11.31, 16.2, 21.09];
export const kGalleryFixtures = [
  guard(31, "atm", 27.047, 58.994, 27.953, 59.964),
  guard(31, "vending", 29.435, 61.893, 31.345, 62.711),
  guard(31, "bin", 31.43, 62.21, 31.81, 62.59),
  guard(32, "vending", 22.009, 29.789, 22.828, 31.711),
  ...kBenches.map((z) =>
    guard(32, "bench", 22.015, z - 1.39, 22.565, z + 1.39),
  ),
  ...kRails.map(([x, u]) => guard(37, "rail", x, 57.748, u, 57.888)),
  ...kColumns.map((x) =>
    guard(37, "post", x - 0.177, 57.666, x + 0.177, 58.034),
  ),
];
const clearance = guard(31, "clearance", 29.304, 61.763, 31.439, 62.771);
const matchGlass = (d) =>
  d?.id === door(7) &&
  nearPortal(d.a, [24.4169, 48.4072]) &&
  nearPortal(d.b, [24.8169, 48.4051]);
export function fitGalleryFloor(f) {
  if (
    !f?.kVestibule ||
    f.kGallery ||
    f.id !== floor ||
    !f.doors?.some(matchGlass) ||
    outlines.some(
      ([i, key]) =>
        planOutlineKey(f.polygons.find((a) => a.id === kArea(i))) !== key,
    )
  )
    return f;
  const result = registerRoomOpenings(f, thresholds);
  if (!result) return f;
  const doors = result.doors.map((d) =>
    thresholds.some((t) => t.id === d.id) || matchGlass(d)
      ? { ...d, gFrame: true, kPanel: true }
      : d,
  );
  return {
    ...f,
    ...result,
    doors,
    kGallery: true,
    fixedObstacles: [...f.fixedObstacles, ...kGalleryFixtures],
    walkClearances: [...(f.walkClearances || []), clearance],
  };
}
export function fitGalleryAccess(g, vestibuleBarriers) {
  if (
    !vestibuleBarriers?.length ||
    !g?.kVestibule ||
    g.kGallery ||
    g.campusId !== "v-86" ||
    g.source?.geometrySha256?.[floor] !==
      "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3"
  )
    return g;
  const reason = "k-gallery";
  const fitted = registerRoomAisles(g, {
    reason,
    thresholds,
    fixtures: [],
    rooms: [],
    flag: "kGallery",
    allowSimplification: new Set(outlines.map(([i]) => kArea(i))),
  });
  if (!fitted) return g;
  const barriers = new Map(
    [31, 32, 37].map((i) => [
      kArea(i),
      [...kGalleryFixtures, clearance]
        .filter((f) => f.areaId === kArea(i))
        .map((f) => f.points),
    ]),
  );
  // Shifting a portal also changes long chords from that door past the bust.
  barriers.get(kArea(37)).push(...vestibuleBarriers);
  return fitWalkingSurface(fitted, { reason, barriers });
}

// Only use a sign when both sides of that opening are in the walk, in
// order. A point close to a door could still be on the other side of a wall.
function joins(ns, floorId) {
  const match = new Map();
  for (let i = 1; i < ns.length; i++) {
    const a = ns[i - 1],
      b = ns[i];
    if (a.kind !== "door" || b.kind !== "door" || a.areaId === b.areaId)
      continue;
    const key = a.id.split(":").at(-1);
    if (!b.id.endsWith(":" + key)) continue;
    const id = (n) => n.areaId?.replace(floorId + "-area-", "");
    match.set(id(a) + "/" + id(b), { i, key });
  }
  return (a, b, tag) => {
    const hit = match.get(a + "/" + b);
    return hit && hit.key === tag ? hit.i : -1;
  };
}

export function galleryDirections(graph, segment, steps) {
  if (!graph.kGallery || !steps.length) return;
  const { floorId, nodes: ns } = segment;
  const lower = floorId === "v-86-floor0";
  if (!lower && floorId !== floor) return;
  const cross = joins(ns, floorId);
  const index = (s) => ns.findIndex((n) => n.position === s.position);
  const at = (i) =>
    steps.find((s) => s.kind === "turn" && s.position === ns[i]?.position);
  const byDoor = (i) => i > 0 && (at(i - 1) || at(i));
  function describe(i, text) {
    const step = byDoor(i);
    if (step) step.text += " " + text;
  }
  function walk(i, text) {
    if (i < 0 || steps.some((s) => index(s) === i)) return;
    const j = steps.findIndex((s) => index(s) > i);
    steps.splice(j < 0 ? steps.length : j, 0, {
      kind: "walk",
      floorId,
      position: ns[i].position,
      text,
      environment: "indoor",
      kGallery: true,
    });
  }
  if (lower) {
    if (
      graph.source?.geometrySha256?.[floorId] ===
      "e66d6474e8d059a8163c1599e5ccf0e07df43df895126a53dea8dbe249c3d8d2"
    ) {
      describe(cross(39, 12, "g8"), "в коридор к Л-001");
      describe(cross(12, 39, "g8"), "в нижний холл к гардеробу");
    }
    return;
  }
  const toEast = cross(37, 31, "2gh"),
    toWest = cross(37, 321, "2mg");
  const white = cross(31, 51, "2fs"),
    glass = cross(31, 32, "2fn");
  const tag = (i, id) => ns[i]?.id?.endsWith(":" + id);
  const eastTurn = byDoor(toEast);
  if (toEast > 0) {
    if (glass > toEast)
      describe(toEast, "за деревянными дверями к стеклянным дверям у К-119");
    else if (
      white > toEast ||
      tag(toEast + 1, "2ng:n2") ||
      tag(toEast + 1, "2ng:n3")
    )
      describe(toEast, "за деревянными дверями к Л-101");
    else if (cross(31, 27, "2gn") > toEast && !eastTurn)
      walk(toEast, "За деревянными дверями идите прямо к лестнице у Л-101");
    else if (tag(toEast + 1, "2fz") && !eastTurn)
      walk(toEast, "За деревянными дверями держитесь правее, к Л-101");
    else if (["2gb", "2gl", "2ng:n1"].some((id) => tag(toEast + 1, id)))
      describe(toEast, "за деревянными дверями к К-119 и К-120");
  }
  const toGallery = cross(31, 37, "2gh");
  if (toGallery > 0) {
    describe(toGallery, "через деревянные двери в галерею к музею");
    if (!byDoor(toGallery) && tag(toGallery - 2, "2fz"))
      walk(toGallery - 1, "Пройдите через деревянные двери в галерею к музею");
  }
  describe(
    cross(164, 116, "2h0"),
    cross(116, 127, "2h8") > 0 ? "в сторону корпуса Т" : "в сторону К-113",
  );
  if (cross(164, 32, "2me") > 0)
    describe(cross(116, 164, "2h0"), "к коридору со скамейками");
  if (graph.kClasses) {
    const fromWest = cross(345, 332, "2k6"),
      toWestHall = cross(332, 345, "2k6");
    if (fromWest > 0 && cross(332, 116, "2mh") > fromWest)
      describe(fromWest, "в коридор к К-112");
    if (toWestHall > 0 && cross(345, 317, "2kg") > toWestHall)
      describe(toWestHall, "вдоль галереи к К-106");
    const a = "v-86--floor-3--2rh",
      b = "v-86--floor-3--2qh";
    for (const [from, to, start, end] of [
      [a, b, "2h1", "2h9"],
      [b, a, "2h9", "2h1"],
    ]) {
      const enter = cross(from, 116, start);
      if (enter > 0 && cross(116, to, end) > enter)
        describe(enter, "и идите прямо мимо входов на лестничную площадку");
    }
  }
  if (cross(54, 12, "2gc") > 0) describe(cross(51, 54, "2fh"), "перед Л-104");
  describe(cross(54, 51, "2fh"), "к читальному залу");
  if (cross(4, 3, "2fw") > 0) describe(cross(12, 4, "2fp"), "в сторону Л-117");
  if (cross(4, 12, "2fp") > 0)
    describe(cross(3, 4, "2fw"), "в длинный коридор к Л-104");
  describe(cross(3, 44, "2fx"), "за Л-116 к лестнице");
  describe(cross(44, 3, "2fx"), "в сторону Л-117");
  const westJunction = cross(321, 317, "2kw");
  if (toWest > 0) {
    const fromBust = at(toWest - 2);
    if (fromBust && tag(toWest - 2, "2nm:n4"))
      fromBust.text += ". Идите к проёму под часами";
    else if (!byDoor(toWest))
      walk(toWest - 1, "Пройдите под часами в сторону К-104");
  }
  describe(cross(317, 321, "2kw"), "в галерею к К-104");
  if (westJunction > 0) {
    if (cross(317, 355, "2lf") > westJunction)
      describe(westJunction, "к блоку Р, в сторону Р-118");
    if (cross(317, 345, "2kg") > westJunction)
      describe(westJunction, "вдоль галереи к К-106");
    if (cross(317, 260, "2mj") > westJunction)
      describe(westJunction, "к лестнице корпуса О");
  }
  for (const s of steps) {
    if (s.kind !== "turn") continue;
    const i = index(s);
    if (i < 0) continue;
    if (tag(i, "2ng:n2") || tag(i, "2ng:n3")) {
      if (white === i + 2) s.text += " к читальному залу через белые двери";
      if (tag(i - 1, "2fs") && tag(i + 1, "2gh")) s.text += " у Л-101";
      if (tag(i - 1, "2fs") && cross(31, 32, "2fn") > i)
        s.text += " к стеклянным дверям";
    }
    // A two-metre bearing window put this turn on the threshold of Л-101,
    // where it would point straight into the side of the vending machines.
    if (
      tag(i, "2fz") &&
      tag(i + 1, "2ng:n4") &&
      (tag(i + 2, "2fs") || tag(i + 2, "2ng:n5")) &&
      s.direction === "right"
    ) {
      s.position = ns[i + 1].position;
      s.text += white > i ? " перед автоматами к белым дверям" : " к автоматам";
    }
    if (tag(i, "2ng:n4")) {
      if (tag(i + 1, "2fz") && tag(i - 1, "2fs"))
        s.text += " за автоматами к Л-101";
      if (tag(i + 1, "2fz") && tag(i - 1, "2ng:n5")) s.text += " к Л-101";
      if (tag(i - 1, "2fz") && tag(i + 1, "2ng:n5")) s.text += " к автоматам";
    }
    if (tag(i, "2ve:n2") && tag(i + 1, "2mj"))
      s.text += " на площадку корпуса О";
    if (tag(i, "2w6:n12")) {
      if (tag(i + 1, "2l2")) s.text += " в проход к блоку М";
      if (tag(i - 1, "2l2") && tag(i + 1, "2kg")) s.text += " к К-106";
    }
    if (tag(i, "2wf:n11")) {
      if (tag(i + 1, "2l2")) s.text += " в проход к корпусу К";
      if (tag(i - 1, "2l2") && tag(i + 1, "2wf:n1"))
        s.text += " в сторону М-113";
    }
  }
}

export function galleryGap(graph, room, id, name, origin) {
  if (
    graph.campusId !== "v-86" ||
    graph.source?.geometrySha256?.[floor] !==
      "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3" ||
    room?.floorId !== floor
  )
    return null;
  if (
    id === "v-86--floor-3--2r3" &&
    room.kind === "cafeteria" &&
    room.label === "Столовая"
  )
    return (
      name +
      " — блок Н, 1 этаж. На плане есть дверь в зал, но нет непрерывного пути " +
      (origin
        ? "из коридора столовой к корпусу К. Уточните выход на месте."
        : "из корпуса К к коридору столовой. Уточните проход на месте.")
    );
  return null;
}

// University announcements used Л-101 for the reading hall. Pulse labels
// two separate doors here. Neither source confirms a connecting doorway.
export function galleryArrival(graph, id, atDoor) {
  if (!atDoor || !graph.kGallery) return;
  if (
    graph.kClasses &&
    id === "v-86--floor-3--2rh" &&
    graph.rooms[id]?.label === "К-112"
  )
    return "К-112 · дверь со стороны К-111";
  if (
    graph.kClasses &&
    id === "v-86--floor-3--2qh" &&
    graph.rooms[id]?.label === "К-113"
  )
    return "К-113 · дверь на углу рядом с мужским туалетом";
  if (id === "v-86--floor-3--2ob" && graph.rooms[id]?.label === "Л-101")
    return "Л-101 · дверь рядом с автоматами";
  if (
    id === "v-86--floor-3--2mt" &&
    graph.rooms[id]?.label === "Зал Читательный"
  )
    return "Читальный зал по плану. Если вам в Л-101, её дверь у автоматов";
}
