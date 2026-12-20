// The schematic has useful topology but no measured door offsets, stair
// lengths or verified walking speed. Its markers must not read like GPS fixes.
export function schematicDirections(route, from, to) {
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
  route.schematic = true;
  route.accessNote = accessNote;
  route.sharedApproach = sharedApproach;
  route.distanceStatus = "schematic";
  route.durationModel = "Маршрут по схеме. Расстояния и время не измерены.";

  const start = route.steps[0];
  const finish = route.steps.at(-1);
  if (from.endpointKind === "schematic-approach")
    start.text = `Начните в коридоре у ${from.label}`;
  if (to.endpointKind === "schematic-approach")
    finish.text = `Ориентир в коридоре у ${to.label}. Сверьтесь с табличкой`;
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
    const message = first
      ? `Начните у ориентира «${viaLabel}». Путь от ${label} до него не нанесён`
      : `Ориентир — «${viaLabel}». Дальше путь к ${label} уточните на месте`;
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
      message,
    };
    if (first) start.text = message;
    else {
      finish.kind = "manual-entry";
      finish.text = message;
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
    route.steps = [{ ...finish, text }];
  }
  return route;
}
