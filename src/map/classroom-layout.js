import { pirogovskayaRoom } from "../data/pirogovskaya-labs.js";
import { suiteVestibule } from "../data/stromynka-suites.js";
import { pointInLocationPolygon } from "../location.js";
import { ithtSuitePart } from "../data/itht-suites.js";
import { sportsSupport } from "../data/sports-complex.js";
import { presentPlaceIdentity } from "../data/place-location.js";
import walks from "../data/room-walks.json" with { type: "json" };
import { planOutlineKey } from "../data/plan-guard.js";
import { isV78Lecture } from "../data/wayfinding-labels.js";

// These numbers identify facilities in the source plans. A room code alone
// is not sufficient if a newer observation says the room has a special use.
const reserved = new Set([
  "s-20--floor-0--11l",
  "s-20--floor-0--14q", // medical suite
  "v-86--floor-0--hz",
  "v-86--floor-3--2nu", // union office
  "v-78--floor-1--6je", // existing co-working room
  "v-78--floor-1--68n", // stair cell labelled A-146 on the drawing
  "v-78--floor-0--1xb", // connects three WC sections
]);

export function classroomKind(p, floor) {
  if (
    p?.kind !== "room" ||
    p.altairIdentity ||
    p.sharedEntranceHall ||
    (p.id?.startsWith("mp-1-floor1--") && pirogovskayaRoom(p, floor)) ||
    p.signalClass ||
    (floor?.signalGallery && p.label === "Б-504а") ||
    p.dClass ||
    p.g322 ||
    p.g302 ||
    p.v316 ||
    p.situationCentre ||
    p.geoLab ||
    p.radioLabs ||
    p.industry201 ||
    p.robotG210 ||
    p.diagnosticG424 ||
    p.assemblyB412 ||
    p.cosmos ||
    p.ithtMuseum ||
    ithtSuitePart(p) ||
    p.t310 ||
    p.kClass ||
    p.underParade ||
    suiteVestibule(p) ||
    // Strominka 029–032 survey the doors of the administration offices,
    // not teaching spaces. Leave the unseen interiors unassigned.
    (floor?.adminGallery &&
      p.id.startsWith("s-20--floor-2--") &&
      /^(?:304|305а|306|307а|309|311|312|313|314|315|317)$/u.test(p.label)) ||
    p.oLab ||
    p.tPair ||
    p.sLab ||
    p.printerLab ||
    p.vrBay ||
    p.sLabHall ||
    p.oComputers ||
    p.oAnalysis ||
    p.catalysis ||
    p.bioLab ||
    // Office and service signs in ИТХТ 80 and 83. The tour never goes
    // inside these suites, so keep the interiors of their parts unfilled.
    (floor?.rGallery &&
      p.building === "Р" &&
      /^Р-1(05|16|17)$/u.test(p.label)) ||
    !p.points?.length ||
    sportsSupport(p) ||
    reserved.has(p.roomId || p.id) ||
    !p.label
  )
    return null;
  const place = presentPlaceIdentity(p, floor);
  if (place.kind !== "room") return null;
  const label = place.label.trim();
  if (p.id?.startsWith("s-20--floor-3--") && ["401", "411"].includes(label))
    return null;
  if (floor?.id === "mp-1-floor2" && ["А-61", "А-63"].includes(label))
    return null;
  if (/^Лаборатория /iu.test(label)) return "lab";
  if (/^ЛК[ -]?\d/iu.test(label)) return null;
  if (isV78Lecture(place)) return "lecture";
  // Keep the entire code, including dotted and hyphenated subdivisions.
  // Free-form titles (museums, stores, lounges, sports halls) fail closed.
  if (
    /^(?:[А-ЯA-Z][а-яА-Я]{0,2}[- ]?)?\d[\dа-яА-Я .,/()№-]*$/u.test(label) &&
    !/\p{L}{3,}/u.test(label.replace(/^ИВЦ-/, "").replace(/, ИВЦ-/g, ""))
  )
    return "study";
  if (label === "(С-217)" || label === "В-204 - наука") return "study";
  return null;
}

// Keep nearby openings and partitions in a small grid. The centre of a
// concave polygon or a catalogue pin can be well away from its usable area.
export function classroomObstacles(floor) {
  const grid = new Map(),
    circulation = new Map(),
    cell = 12;
  function cells(x0, z0, x1, z1, visit) {
    for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++)
      for (let z = Math.floor(z0 / cell); z <= Math.floor(z1 / cell); z++)
        visit(x * 65536 + z);
  }
  for (const p of floor.polygons || []) {
    if (
      !["unclassified", "corridor", "circulation", "hall", "entrance"].includes(
        p.kind,
      ) ||
      !p.points?.length
    )
      continue;
    const xs = p.points.map((q) => q[0]),
      zs = p.points.map((q) => q[1]);
    cells(
      Math.min(...xs),
      Math.min(...zs),
      Math.max(...xs),
      Math.max(...zs),
      (key) => {
        if (!circulation.has(key)) circulation.set(key, []);
        circulation.get(key).push(p);
      },
    );
  }
  function common(point) {
    const key =
      Math.floor(point[0] / cell) * 65536 + Math.floor(point[1] / cell);
    return (
      circulation.get(key)?.some((p) => pointInLocationPolygon(point, p)) ??
      false
    );
  }
  function add(lines, clearance, door = false) {
    for (const { a, b } of lines || []) {
      if (!a || !b) continue;
      const line = { a, b, clearance, door };
      cells(
        Math.min(a[0], b[0]) - clearance,
        Math.min(a[1], b[1]) - clearance,
        Math.max(a[0], b[0]) + clearance,
        Math.max(a[1], b[1]) + clearance,
        (key) => {
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(line);
        },
      );
    }
  }
  add(floor.walls, 0.12);
  add(floor.doors, 0.88, true);
  return (points) => {
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1]),
      lines = new Set();
    cells(
      Math.min(...xs),
      Math.min(...zs),
      Math.max(...xs),
      Math.max(...zs),
      (key) => {
        for (const l of grid.get(key) || []) lines.add(l);
      },
    );
    return { lines, common };
  };
}

function axis(points) {
  let length = 0,
    angle = 0;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      [u, v] = points[(i + 1) % points.length];
    const dx = u - x,
      dz = v - z,
      size = dx * dx + dz * dz;
    if (size <= length) continue;
    length = size;
    const sign = (Math.abs(dx) > Math.abs(dz) ? dx : dz) < 0 ? -1 : 1;
    angle = Math.atan2(dx * sign, dz * sign);
  }
  return angle;
}

// Probe both sides to reject a neighbour's door and prefer the common
// corridor to an internal doorway. Use the closest side wall, left or
// right, as the front. A tie favours the right wall on entering.
function teachingAxis(shape, nearby) {
  if (!nearby) return { angle: axis(shape.points), side: 1 };
  let best = -1,
    angle,
    entry;
  function consider(a, b, door) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz);
    if (length < 0.08) return;
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    const u = (dz * 0.18) / length,
      v = (-dx * 0.18) / length;
    const one = [x + u, z + v],
      two = [x - u, z - v];
    const inside = pointInLocationPolygon(one, shape);
    if (inside === pointInLocationPolygon(two, shape)) return;
    const common = nearby.common(inside ? two : one);
    if (!door && !common) return;
    // Door symbols expand slightly in some cutaways. Keep the same choice.
    const score =
      (door ? 100 : 0) +
      (common ? 50 : 0) +
      Math.min(door ? Math.max(1, Math.round(length * 10) / 10) : length, 30);
    if (score <= best) return;
    angle = inside ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz);
    if (door) entry = [x, z];
    best = score;
  }
  for (const l of nearby.lines) if (l.door) consider(l.a, l.b, true);
  if (angle === undefined)
    shape.points.forEach((a, i) =>
      consider(a, shape.points[(i + 1) % shape.points.length], false),
    );
  if (!entry) return { angle: angle ?? axis(shape.points), side: 1 };
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const distances = shape.points.map(
    ([x, z]) => (x - entry[0]) * s + (z - entry[1]) * c,
  );
  const left = Math.max(...distances),
    right = -Math.min(...distances);
  const side = left + 0.05 < right ? -1 : 1;
  const front = side === 1 ? angle : angle + Math.PI;
  // An angled entrance need not meet the side wall at 90 degrees. Align
  // the board with the actual long segment on the chosen side (e.g. Д-221).
  const limit = -(side === 1 ? right : left) + (left + right) * 0.38;
  let span = 0,
    turn = 0;
  for (const [i, [x, z]] of shape.points.entries()) {
    const j = (i + 1) % shape.points.length;
    if (Math.max(distances[i] * side, distances[j] * side) > limit) continue;
    const [u, v] = shape.points[j],
      dx = u - x,
      dz = v - z;
    const delta = Math.atan(Math.tan(Math.atan2(-dz, dx) - front));
    const size = dx * dx + dz * dz;
    if (size > span && Math.abs(delta) < 0.42) {
      span = size;
      turn = delta;
    }
  }
  return { angle: front + turn, doorAngle: front, side };
}

// Separating axes for a line segment and an axis-aligned rectangle.
// Includes short recesses, internal partitions and stair holes, even when
// a check at the four corners alone would pass.
function overlaps(line, u, v, w, d) {
  const x = line.x - u,
    z = line.z - v;
  if (line.opening) {
    // Keep an approach perpendicular to the actual door. Expanding its
    // ends by the full approach depth erases usable corners in small offices.
    const { nx, nz, half, clearance } = line;
    return (
      Math.abs(x) <= w + line.ax &&
      Math.abs(z) <= d + line.az &&
      Math.abs(x * nx + z * nz) <= half + w * Math.abs(nx) + d * Math.abs(nz) &&
      Math.abs(x * nz - z * nx) <=
        clearance + w * Math.abs(nz) + d * Math.abs(nx)
    );
  }
  const a = w + line.clearance,
    b = d + line.clearance;
  return (
    Math.abs(x) <= a + line.ax &&
    Math.abs(z) <= b + line.az &&
    Math.abs(x * line.dz - z * line.dx) <= a * line.az + b * line.ax
  );
}

export function classroomFrame(shape, nearby, angle = axis(shape.points)) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const local = ([x, z]) => [x * c - z * s, x * s + z * c];
  const points = shape.points.map(local);
  const us = points.map((p) => p[0]),
    vs = points.map((p) => p[1]);
  const u0 = Math.min(...us),
    u1 = Math.max(...us),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs);
  const cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2;
  const x = c * cu + s * cv,
    z = c * cv - s * cu,
    width = u1 - u0,
    depth = v1 - v0;
  const world = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  const lines = [],
    doors = [];
  function line(a, b, clearance, door = false) {
    const dx = (b[0] - a[0]) * 0.5,
      dz = (b[1] - a[1]) * 0.5;
    const item = {
      x: a[0] + dx - cu,
      z: a[1] + dz - cv,
      dx,
      dz,
      ax: Math.abs(dx),
      az: Math.abs(dz),
      clearance,
    };
    if (door && (dx || dz)) {
      const length = Math.hypot(dx, dz),
        nx = dx / length,
        nz = dz / length,
        half = length + 0.16;
      Object.assign(item, {
        opening: true,
        nx,
        nz,
        half,
        ax: half * Math.abs(nx) + clearance * Math.abs(nz),
        az: half * Math.abs(nz) + clearance * Math.abs(nx),
      });
    }
    if (overlaps(item, 0, 0, width / 2, depth / 2)) {
      lines.push(item);
      if (door) doors.push(item);
    }
  }
  for (const ring of [
    points,
    ...(shape.holes || []).map((r) => r.map(local)),
  ]) {
    for (let i = 0; i < ring.length; i++)
      line(ring[i], ring[(i + 1) % ring.length], 0.105);
  }
  for (const l of nearby?.lines || [])
    line(local(l.a), local(l.b), l.clearance, l.door);
  function fits(u, v, w, d) {
    if (
      w <= 0 ||
      d <= 0 ||
      Math.abs(u) + w / 2 > width / 2 ||
      Math.abs(v) + d / 2 > depth / 2
    )
      return false;
    for (const l of lines) if (overlaps(l, u, v, w / 2, d / 2)) return false;
    return pointInLocationPolygon(world(u, v), shape);
  }
  const outline = points.map(([u, v]) => [u - cu, v - cv]);
  return {
    x,
    z,
    angle,
    width,
    depth,
    world,
    fits,
    doors,
    outline,
    through: nearby?.through,
  };
}

// Facing A2 from the corridor, +u is the door side and -v is on the
// right. Some A3 doors are at the opposite end of the room: face them
// with the teaching area without rotating or moving the actual opening.
export function lectureLayout(frame) {
  const { width: w, depth: d, fits, doors } = frame;
  const frontDoors = doors.filter(
    (l) =>
      l.x > w * 0.24 &&
      Math.abs(l.z) > d / 2 - 0.5 &&
      Math.abs(l.z) < d / 2 + 0.12,
  );
  const sign =
    w > 10 && frontDoors.length && frontDoors.every((l) => l.z > 0) ? -1 : 1;
  const canPlace = (u, v, width, depth) => fits(u, sign * v, width, depth);
  // Where a short end wall has a connecting door to a neighbouring
  // classroom, use a narrower screen so the opening stays clear.
  let screen;
  for (let inset = 0.56; !screen && inset < 1.6; inset += 0.1) {
    for (let width = Math.min(w * 0.59, 5.6); width >= 2.6; width -= 0.16) {
      const v = -d / 2 + inset;
      if (canPlace(0, v, width, 0.68)) {
        screen = { v, width };
        break;
      }
    }
  }
  if (!screen) return null;
  const desk = { v: screen.v + 1.38, width: Math.min(w * 0.406, 4.18) };
  if (!canPlace(0, desk.v, desk.width, 0.88)) return null;
  const first = desk.v + 1.43;
  const back = d / 2 - 1.58;
  const count = Math.floor((back - first) / 1.13);
  if (count < 3) return null;
  const pitch = (back - first) / count;
  // Fit a single stepped block, rather than letting an individual bench
  // jut through a pilaster. The back landing stays clear across the room.
  const end = d / 2 - 0.44;
  const middle = (first + end) / 2;
  let left = -w / 2 + 0.24,
    right = w / 2 - 0.24;
  while (left < -1.5 && !canPlace(left / 2, middle, -left, end - first))
    left += 0.08;
  while (right > 1.5 && !canPlace(right / 2, middle, right, end - first))
    right -= 0.08;
  const width = right - left;
  if (width < 4.2 || !canPlace((left + right) / 2, middle, width, end - first))
    return null;
  const aisle = Math.min(w * 0.15, 1.48);
  return {
    sign,
    screen,
    desk,
    first,
    count,
    back,
    end,
    pitch,
    left,
    right,
    aisle,
    rise: Math.min(0.113, 1.04 / count),
  };
}

// Three banks of desks face the board. The teaching strip occupies the
// front of the room and the entrance-side aisle gets the extra space.
export function studySpace(p, frame) {
  if (!frame) {
    if (!["study", "lab"].includes(classroomKind(p))) return null;
    frame = classroomFrame(p);
  }
  const { width: w, depth: d } = frame;
  if (w < 4.5 || d < 2.48) return null;
  const compact = w < 6.4;
  const span = Math.min(1.42, (w - 2.03) / 3);
  const offset = span + Math.min(0.94, (w - 3 * span - 1.02) / 2);
  return { compact, span, offset, columns: 3 };
}

function teachingArea(frame, side) {
  const { width: w, depth: d, fits } = frame;
  if (w < 1.91 || d < 2.26) return {};
  const compact = d < 4;
  // Follow actual wall segments, including recessed fronts. A side door
  // can leave room for a narrower board to its left or right.
  const walls = [];
  for (const [i, [u, v]] of frame.outline.entries()) {
    const [x, z] = frame.outline[(i + 1) % frame.outline.length];
    if (
      Math.max(v, z) > -d * 0.1 ||
      Math.abs(x - u) < 1.17 ||
      Math.abs(z - v) > Math.abs(x - u) * 0.2
    )
      continue;
    walls.push({
      start: Math.min(u, x),
      end: Math.max(u, x),
      v: Math.max(v, z),
    });
  }
  // The drawing can split a flat wall at a former partition (Г-309).
  // Centre the board across contiguous pieces, keeping actual door cuts.
  walls.sort((a, b) => a.start - b.start);
  for (let i = walls.length - 1; i > 0; i--) {
    const a = walls[i - 1],
      b = walls[i];
    if (Math.abs(a.end - b.start) > 0.001 || Math.abs(a.v - b.v) > 0.09)
      continue;
    a.end = b.end;
    a.v = Math.max(a.v, b.v);
    walls.splice(i, 1);
  }
  for (const wall of walls) {
    wall.span = wall.end - wall.start;
    wall.u = (wall.end + wall.start) / 2;
  }
  walls.sort((a, b) => a.v - b.v + (b.span - a.span) * 0.1);
  let fallback;
  for (const wall of walls) {
    for (const fraction of [0.6, 0.47, 0.36, 0.25, 0.16]) {
      const width = Math.min(
        d > 9 ? 4.65 : 3.55,
        wall.span - 0.32,
        w * fraction,
      );
      if (width < 1) break;
      const offset = (wall.span - width) / 2 - 0.14;
      for (const shift of [0, -0.5, 0.5, -1, 1]) {
        const u = wall.u + side * offset * shift,
          v = wall.v + 0.236;
        if (!fits(u, v, width, 0.188)) continue;
        const board = { u, v, width };
        fallback ??= { board };
        const t = v + (compact ? 0.8 : d >= 5.85 ? 1.115 : 0.95);
        const span = Math.min(compact ? 1.44 : 1.78, w * 0.48);
        const depth = compact ? 0.55 : 0.71;
        const chair = compact ? 0.46 : 0.545;
        for (const x of [u, u - side * 0.52, u + side * 0.52]) {
          if (fits(x, t, span, depth) && fits(x, t - chair, 0.46, 0.46))
            return { board, teacher: { u: x, v: t, span, depth, chair } };
        }
      }
    }
  }
  return fallback ?? {};
}

function deskGrid(fits, columns, rows, x, gap, width, first, spacing, short) {
  const desks = [];
  let banks = 0;
  for (let col = 0; col < columns; col++) {
    const u = x + (col - (columns - 1) / 2) * gap;
    const before = desks.length;
    for (let i = 0; i < rows; i++) {
      const v = first + i * spacing;
      if (fits(u, v, width, short ? 0.86 : 1.1))
        desks.push({ u, v, span: width, seats: width < 1.045 ? 1 : 2, short });
    }
    if (desks.length > before) banks++;
  }
  return { desks, banks };
}

function schoolDesks(frame, layout, side, teaching) {
  const { width: w, depth: d, fits } = frame;
  const columns = layout?.columns ?? (w >= 3.48 ? 2 : 1);
  const span =
    layout?.span ??
    (columns === 2 ? Math.min(1.36, (w - 1.61) / 2) : Math.min(1.24, w - 0.63));
  if (span < 0.82) return [];
  const offset = layout?.offset ?? span + 0.58;
  const centre =
    -side * Math.min(0.247, (w - span - (columns - 1) * offset - 0.34) / 2);
  // Start with full-sized desks. If one door or a skew wall costs a whole
  // bank, try shifting and narrowing the grid before leaving empty seats.
  const tight = Math.max(span + 0.46, offset - 0.18);
  const narrow = Math.min(span, Math.max(1.06, span - 0.18));
  const aisle = narrow + 0.5;
  const shift =
    side *
    Math.max(0, Math.min(0.7, (w - narrow - (columns - 1) * aisle) / 2 - 0.21));
  // In an L-shaped classroom the usable rectangle may be off centre.
  // Try both sides of the actual room, leaving the same clearance at doors.
  const slim = Math.min(1.06, span);
  const edge = Math.min(
    2.4,
    (w - slim - (columns - 1) * (slim + 0.46)) / 2 - 0.18,
  );
  let best = [],
    filled = 0,
    score = 0;
  const limit = Math.min(7, Math.max(5, Math.floor((d - 1.6) / 1.33)));
  for (const short of [false, true]) {
    const space = short ? 0.86 : 1.1;
    const start = teaching.teacher
      ? teaching.teacher.v +
        (d < 4 ? (short ? 0.455 : 0.52) : short ? 0.675 : 0.82)
      : teaching.board
        ? teaching.board.v + 0.61
        : -d / 2 + 0.25;
    const end = d / 2 - (short ? 0.16 : 0.205);
    const step = short ? 1.035 : 1.145;
    const travel = end - start - space;
    if (travel < 0) continue;
    const rows = Math.min(short ? 3 : limit, 1 + Math.floor(travel / step));
    if (short && best.length >= rows * columns) break;
    const pitch = rows <= 1 ? 0 : Math.min(1.57, travel / (rows - 1));
    for (const [x, gap, width, back] of [
      [centre, offset, span, 0],
      [0, offset, span, 0],
      [centre, tight, span, 0],
      [0, tight, span, 0],
      [0, tight, span, 0.16],
      [centre, offset, span, 0.16],
      [centre, aisle, narrow, 0.11],
      [0, aisle, narrow, 0.11],
      [-shift, aisle, narrow, 0.16],
      [shift, aisle, narrow, 0.16],
      [teaching.teacher?.u ?? 0, slim + 0.46, slim, 0.2],
      [-edge, slim + 0.46, slim, 0.2],
      [edge, slim + 0.46, slim, 0.2],
      [edge * 0.68, slim + 0.46, slim, 0.2],
      [-edge * 0.68, slim + 0.46, slim, 0.2],
      // A sloping aisle to the adjoining room can clip the end desk.
      // Keep all three banks by moving the compact grid a few cm.
      ...(frame.through && short
        ? [
            [edge * 0.88, slim + 0.46, slim, 0.26],
            [-edge * 0.88, slim + 0.46, slim, 0.26],
          ]
        : []),
    ]) {
      const spacing =
        rows > 1 ? Math.max(short ? step : 1.13, pitch - back / (rows - 1)) : 0;
      const first = Math.min(
        (start + end - (rows - 1) * pitch) / 2,
        start + space / 2 + 0.25,
      );
      const { desks, banks } = deskGrid(
        fits,
        columns,
        rows,
        x,
        gap,
        width,
        first,
        spacing,
        short,
      );
      if (desks.length === columns * rows && (!layout || rows >= 3 || short))
        return desks;
      const value = desks.length + banks * 0.7;
      if (value > score) {
        score = value;
        filled = banks;
        best = desks;
      }
      if (desks.length === columns * rows) break;
    }
  }
  if (layout && filled < 3) {
    // A recess can be wider than one desk but narrower than a standard
    // two-seat bank. Only retry incomplete grids, close to the board.
    const first = teaching.teacher
      ? teaching.teacher.v + teaching.teacher.depth / 2 + 0.75
      : (teaching.board?.v ?? -d / 2) + 1.04;
    const last = d / 2 - 0.59;
    if (first > last) return best;
    const rows = Math.min(limit, 1 + Math.floor((last - first) / 1.04));
    const pitch = rows > 1 ? Math.min(1.43, (last - first) / (rows - 1)) : 0;
    const front = teaching.board?.u ?? 0;
    for (const width of [1.06, 0.84]) {
      const gap = width + 0.46;
      const margin = (w - width) / 2 - gap - 0.155;
      if (margin < 0) continue;
      for (let i = 0; i < 21; i++) {
        const x = front + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.12;
        if (Math.abs(x) > margin) continue;
        for (const [offset, spacing] of [
          [0, pitch],
          [0, 1.04],
          [0.12, 1.04],
        ]) {
          if (first + offset + (rows - 1) * spacing > last + 1e-6) continue;
          const { desks, banks } = deskGrid(
            fits,
            columns,
            rows,
            x,
            gap,
            width,
            first + offset,
            spacing,
            true,
          );
          if (banks !== columns) continue;
          if (desks.length === rows * columns) return desks;
          if (desks.length > best.length) best = desks;
        }
      }
    }
  }
  return best;
}

function smallTable(frame, span, depth, seats) {
  const x = frame.width / 2 - span / 2 - 0.14,
    z = frame.depth / 2 - depth / 2 - 0.14;
  if (x < 0 || z < 0) return null;
  for (const dv of [-1, 1, 0, -0.5, 0.5]) {
    for (const du of [-1, 1, 0, -0.5, 0.5]) {
      const u = du * x,
        v = dv * z;
      if (frame.fits(u, v, span, depth))
        return { frame, desks: [{ u, v, span, seats }] };
    }
  }
  return null;
}

// At the entrances of nested suites, clearing the first 88 cm of each
// doorway does not keep the aisle between the doors open. Reserve 45 cm
// on each side of the graph path, only on the reviewed room outline.
// These are constraints on schematic furniture, never physical walls.
export function roomAisles(p) {
  const walk = walks[p.roomId || p.id];
  if (!walk || planOutlineKey(p) !== walk.outline) return [];
  const lines = [];
  for (let i = 0; i < walk.sides.length; i += 2)
    lines.push({
      a: walk.points[walk.sides[i]],
      b: walk.points[walk.sides[i + 1]],
      clearance: 0.45,
    });
  return lines;
}
export function classroomPlan(p, shape, obstacles, kind) {
  const paths = roomAisles(p);
  if (paths.length)
    obstacles = {
      common: () => false,
      ...obstacles,
      lines: [...(obstacles?.lines || []), ...paths],
      through: true,
    };
  const axisInfo = kind === "study" ? teachingAxis(shape, obstacles) : null;
  const frame = classroomFrame(shape, obstacles, axisInfo?.angle);
  if (kind === "lecture") {
    const hall = lectureLayout(frame);
    if (hall) return { frame, hall };
  }
  const layout = studySpace(p, frame);
  if (
    layout &&
    (kind === "lab" ||
      (p.id.startsWith("mp-1-") &&
        frame.depth >= 8.09 &&
        frame.width >= 5.74)) &&
    [-1, 1].every((side) => frame.fits(side * layout.offset, 0, 1.2, 3.28))
  ) {
    return { frame, labOffset: layout.offset };
  }
  const side = axisInfo?.side ?? 1;
  const teaching = kind === "study" ? teachingArea(frame, side) : {};
  const desks = schoolDesks(frame, layout, side, teaching);
  if (desks.length || teaching.teacher) return { frame, desks, ...teaching };
  // A single work table in a tiny office. Keep actual doorways free,
  // even where this leaves no space at all in a connecting vestibule.
  const sections = [
    frame,
    classroomFrame(shape, obstacles, frame.angle + Math.PI / 2),
  ];
  if (
    axisInfo?.doorAngle !== undefined &&
    Math.abs(axisInfo.doorAngle - frame.angle) > 0.0001
  )
    for (const turn of [0, Math.PI / 2])
      sections.push(
        classroomFrame(shape, obstacles, axisInfo.doorAngle + turn),
      );
  for (const size of [
    [1.12, 1.12, 1],
    [0.84, 1.08, 1],
    [0.86, 0.49, 0],
  ]) {
    for (const section of sections) {
      const found = smallTable(section, ...size);
      if (found) return found;
    }
  }
  return null;
}
