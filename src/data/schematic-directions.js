import { galleryDirections } from "./pirogovskaya-directions.js";
import { pirogovskayaSignposts } from "./pirogovskaya-signposts.js";
import { pirogovskayaTurns } from "./pirogovskaya-turns.js";
// Distinguish opposite ends without making the room a corridor. These
// landmarks follow the actual corridor branches in the drawing.
const sideOf = new Map([
  ["1-area-64", "А-111"],
  ["1-area-66", "А-116"],
  ["2-area-27", "А-220а"],
  ["2-area-28", "А-210"],
  ["3-area-34", "А-320"],
  ["3-area-35", "Ка-311"],
  ["3-area-56", "А-360"],
  ["3-area-57", "А-350"],
  ["4-area-30", "А-460"],
  ["4-area-31", "А-451"],
  ["4-area-70", "А-447"],
  ["4-area-71", "А-421"],
  ["4-area-36", "А-454"],
  ["4-area-38", "А-413"],
]);
function entranceHint(room) {
  const key = (room.threshold?.stroke || room.viaStroke)?.replace(
    /^mp-1-floor/,
    "",
  );
  const side = sideOf.get(key);
  return side ? " со стороны " + side : "";
}

function approachSide(route, mark) {
  const end = route.graphNodes.at(-1),
    [x, z] = end.position;
  for (let i = route.graphNodes.length - 2; i >= 0; i--) {
    const n = route.graphNodes[i];
    if (n.floorId !== end.floorId) break;
    const dx = x - n.position[0],
      dz = z - n.position[1];
    if (Math.hypot(dx, dz) < 0.1) continue;
    const tx = mark.point[0] - x,
      tz = mark.point[1] - z;
    const projection = dx * tx + dz * tz,
      turn = dx * tz - dz * tx;
    if (Math.abs(turn) > Math.abs(projection) * 1.6)
      return turn > 0 ? " справа" : " слева";
    if (projection > 0 && Math.abs(turn) < projection * 0.6)
      return " прямо перед вами";
    break;
  }
  return "";
}

function corridorLabel(label) {
  return label === "Туалет у А-252" ? "туалета рядом с А-252" : label;
}

function insideNote(source, first) {
  const links = first ? [...source.innerLabels].reverse() : source.innerLabels;
  const via = links.length ? " через " + links.join(" и ") : "";
  return `Внутренний проход ${first ? "от" : "к"} ${source.label}${via} уточните на месте.`;
}

function insideMessage(source, first) {
  if (!source.innerMarks) return;
  const at = corridorLabel(source.viaLabel) + entranceHint(source);
  return `${first ? "Начните" : "Остановитесь"} в коридоре у ${at}. ${insideNote(source, first)}`;
}

// MP-1 has several distinct landings on one sheet. When the path goes
// down and back up (or up and back down), tell the visitor which floor
// bridges the two corridors. The underground A–Б passage has its own cue.
function separateWings(route) {
  const segments = route.segments || [];
  const notes = [];
  for (let i = 1; i < segments.length - 1; i++) {
    const s = segments[i],
      first = s.nodes[0],
      last = s.nodes.at(-1);
    if (
      first.building !== "А" ||
      last.building !== "А" ||
      !last.landmark ||
      first.shaftId === last.shaftId
    )
      continue;
    if (segments[i - 1].floorId !== segments[i + 1].floorId) continue;
    const floor =
      first.sourceLevel === -1 ? "в цоколе" : `на ${first.sourceLevel}-м этаже`;
    const step = route.steps.find(
      (t) =>
        t.kind === "walk" &&
        t.floorId === s.floorId &&
        t.position === s.points[0],
    );
    if (step)
      step.text = `От лестницы у ${first.landmark} пройдите к лестнице у ${last.landmark}`;
    notes.push(
      `Переход между частями корпуса А ${floor}. Смените лестницу у ${last.landmark}.`,
    );
  }
  return notes.join(" ");
}

// The schematic has useful topology but no measured door offsets, stair
// lengths or verified walking speed. Its markers must not read like GPS fixes.
export function schematicDirections(route, from, to, graph) {
  // A manual pin snapped to a junction can add zero-length connector edges.
  // They do not imply walking through a passage or leaving a landing.
  const edgeIndex = route.edges.findIndex(
    (e) => e.passage === "mp-1-ab" && e.cost > 1e-6,
  );
  const sharedApproach = route.edges.every((edge) => edge.cost <= 1e-6);
  let accessNote = "";
  if (edgeIndex !== -1) {
    accessNote = "Переход А–Б в цоколе. Уточните на месте, открыт ли он.";
    const position = route.graphNodes[edgeIndex];
    const end = route.edges.findIndex((e, i) => i > edgeIndex && !e.passage);
    const target =
      route.graphNodes[end < 0 ? route.graphNodes.length - 1 : end];
    const wing = position.position[0] > target.position[0] ? "Б" : "А";
    const passage = {
      kind: "passage",
      text: `Переход в корпус ${wing} по цоколю. Проверьте, открыт ли проход`,
      floorId: position.floorId,
      position: position.position,
    };
    const nodeOrder = new Map(route.graphNodes.map((n, i) => [n.position, i]));
    const after = route.steps.findIndex(
      (step, i) => i > 0 && nodeOrder.get(step.position) >= edgeIndex,
    );
    route.passage = {
      floorId: position.floorId,
      point:
        route.graphNodes[
          Math.floor((edgeIndex + (end < 0 ? route.edges.length : end)) / 2)
        ].position,
    };
    route.steps.splice(after < 0 ? route.steps.length - 1 : after, 0, passage);
  } else if (
    [route.start, route.end].some(
      (p) =>
        p.endpointKind === "schematic-entrance" &&
        p.roomId !== "mp-1-main-entrance",
    )
  ) {
    accessNote = "Уточните на месте, открыт ли этот вход.";
  }
  const museumStair = route.transitions.find(
    (t) => t.sourceEdgeId === "mp-1:e467",
  );
  const nearLock = [from, to].some(
    (p) => p.shaftId === "Б2" && p.floorId === "mp-1-floor5",
  );
  if (museumStair || nearLock) {
    accessNote = [
      accessNote,
      "Дверь у Б-504 на панораме заперта.",
      museumStair
        ? museumStair.toFloorId === "mp-1-floor5"
          ? "Поднимитесь у Б-412."
          : "Спуститесь у Б-511."
        : "",
    ]
      .filter(Boolean)
      .join(" ");
  }
  route.schematic = true;
  route.accessNote = [accessNote, separateWings(route)]
    .filter(Boolean)
    .join(" ");
  route.sharedApproach = sharedApproach;
  route.distanceStatus = "schematic";
  route.durationModel = "Маршрут по схеме. Расстояния и время не измерены.";

  const start = route.steps[0];
  const finish = route.steps.at(-1);
  if (from.endpointKind === "schematic-approach")
    start.text = `Начните в коридоре у ${from.label}${entranceHint(from)}`;
  if (to.endpointKind === "schematic-approach")
    finish.text = to.threshold
      ? `На схеме вход${approachSide(route, to.threshold)} · ${to.label}${entranceHint(to)}. Сверьтесь с табличкой`
      : `Ориентир в коридоре у ${to.label}. Сверьтесь с табличкой`;
  if (
    to.endpointKind === "schematic-stairs" ||
    to.endpointKind === "schematic-entrance"
  )
    finish.text = `Конец пути · ${to.label}`;

  for (const [source, point, first] of [
    [from, route.start, true],
    [to, route.end, false],
  ]) {
    if (source.endpointKind !== "schematic-landmark") continue;
    const { viaRoomId, viaLabel, label } = source;
    const message =
      (source.stairNote &&
        `${first ? "Начните" : "Остановитесь"} у ${viaLabel}. ${source.stairNote}`) ||
      insideMessage(source, first) ||
      (first
        ? `Начните у ориентира «${viaLabel}». Путь от ${label} до него не нанесён`
        : `Ориентир — «${viaLabel}». Дальше путь к ${label} уточните на месте`);
    route.partial = true;
    route[first ? "requestedOrigin" : "requestedDestination"] = {
      roomId: point.roomId,
      label,
      floorId: point.floorId,
    };
    route[first ? "firstLeg" : "lastLeg"] = {
      kind: "schematic-landmark",
      geometryAvailable: false,
      label,
      viaLabel,
      viaRoomId,
      ...(source.stairNote ? { approachNote: source.stairNote } : {}),
      ...(source.innerMarks
        ? {
            viaStroke: source.viaStroke,
            innerLabels: source.innerLabels,
            approachNote: insideNote(source, first),
          }
        : {}),
      message,
    };
    if (first) start.text = message;
    else {
      finish.kind = "manual-entry";
      finish.text = message;
    }
  }
  if (nearLock) {
    if (from.shaftId === "Б2" && from.floorId === "mp-1-floor5")
      start.text =
        "Начните в коридоре у белой остеклённой двери напротив Б-505";
    if (to.shaftId === "Б2" && to.floorId === "mp-1-floor5")
      finish.text =
        "Остановитесь в коридоре у белой остеклённой двери напротив Б-505. На панораме дверь заперта";
  }
  if (museumStair) {
    for (const step of route.steps) {
      if (
        step.floorId === "mp-1-floor5" &&
        step.kind === "walk" &&
        step.position[0] === -32.4 &&
        step.position[1] === 10.3
      )
        step.text = "На 5 этаже через остеклённую дверь выйдите в зелёный холл";
      if (
        step.kind === "turn" &&
        step.position[0] === -36.2 &&
        step.position[1] === 10.3
      ) {
        if (
          step.floorId === "mp-1-floor4" &&
          step.direction === "right" &&
          museumStair.toFloorId === "mp-1-floor5"
        )
          step.text = "Поверните направо к лестнице у Б-412";
        if (
          step.floorId === "mp-1-floor5" &&
          step.direction === "right" &&
          museumStair.toFloorId === "mp-1-floor4"
        )
          step.text = "Поверните направо к остеклённой двери у Б-511";
      }
    }
  }
  if (sharedApproach) {
    const a = from.viaLabel || from.label,
      b = to.viaLabel || to.label;
    const manual =
      from.endpointKind === "user-location" ||
      to.endpointKind === "user-location";
    route.commonLabel = manual
      ? from.endpointKind === "user-location"
        ? b
        : a
      : a === b
        ? a
        : "Общий ориентир";
    const text = manual
      ? `Отметка совпадает с ориентиром «${route.commonLabel}». Сверьтесь с табличкой на месте`
      : a === b
        ? `Ориентир для ${from.label} и ${to.label} — ${a}. Сверьтесь с табличками на месте`
        : `Ориентиры «${a}» и «${b}» находятся в одной точке схемы. Сверьтесь с табличками на месте`;
    const nested = from.innerMarks || to.innerMarks;
    const together = [route.firstLeg?.approachNote, route.lastLeg?.approachNote]
      .filter(Boolean)
      .join(" ");
    const sameRoom =
      (from.viaRoomId || route.start.roomId) ===
      (to.viaRoomId || route.end.roomId);
    if (nested && sameRoom) route.commonLabel = from.viaLabel || to.viaLabel;
    const shared =
      nested && sameRoom && !manual
        ? `Общий ориентир у ${corridorLabel(route.commonLabel)}${entranceHint(from) || entranceHint(to)}. ${together}`
        : manual && nested
          ? (route.lastLeg || route.firstLeg).message
          : text;
    const finalText =
      from.stairNote || to.stairNote
        ? [shared, from.stairNote, to.stairNote].filter(Boolean).join(" ")
        : shared;
    if (nested || from.stairNote || to.stairNote)
      route.approachNote = finalText;
    route.steps = [{ ...finish, text: finalText }];
  }
  pirogovskayaTurns(route);
  return pirogovskayaSignposts(galleryDirections(route, from, to), graph);
}
