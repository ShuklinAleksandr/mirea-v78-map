import {
  printerId,
  printerDoor,
  printerGap,
  printRoom,
  withPrinterFloor,
} from "./stromynka-printers.js";
import { createRouteTrackingSurfaceGuard } from "./route-tracking-surface.js";

// Both destinations are existing aisle nodes in the registered layout.
// Keep the doorway on the room side, before the edge to vestibule 54.
// See docs/vr-audit/stromynka-185.md, views 082, 085–086 and 089.
export function printerBreak(g, target, leaving, options) {
  if (!g.printerLab || !printerGap(g, target, leaving)) return;
  const room = g.rooms[printerId];
  const floor = withPrinterFloor(
    options.walkingFloors?.find((f) => f.id === room.floorId),
  );
  if (
    !floor?.printerLab ||
    !floor.polygons?.some((p) => p.id === printerId && p.printerLab) ||
    !floor.doors?.some((d) => d.id === printerDoor.id && d.printerLab) ||
    (options.blockedEdgeIds &&
      new Set(options.blockedEdgeIds).has(printerDoor.edge)) ||
    !g.edges.some(
      (e) =>
        e.id === printerDoor.edge &&
        e.eligible &&
        e.bidirectional &&
        e.kind === "door" &&
        e.from === printerDoor.ends[0][0] &&
        e.to === printerDoor.ends[1][0],
    )
  )
    return;

  // Local aliases are private to the route request. They never enter
  // the place catalogue, the user's position or the shared graph.
  const rooms = { ...g.rooms };
  function endpoint(suffix, label, expected, kind = "waypoint") {
    const nodeId = printRoom.walk.prefix + suffix;
    const node = g.nodes.find((n) => n.id === nodeId);
    if (
      node?.areaId !== printerId ||
      node.floorId !== room.floorId ||
      node.kind !== kind ||
      node.walkingAdjustment !== "stromynka-printers" ||
      !node.position?.every(Number.isFinite) ||
      Math.hypot(
        node.position[0] - expected[0],
        node.position[1] - expected[1],
      ) > 0.002
    )
      return;
    const id = "indoor:" + nodeId;
    if (rooms[id]) return;
    rooms[id] = {
      ...room,
      nodeId,
      originAreaId: printerId,
      endpointKind: "indoor-landmark",
      label,
    };
    return { id, nodeId, label };
  }
  const point = endpoint(
    "door:y9",
    "Тёмная дверь 185",
    printRoom.point([3.217, 24.65]),
    "door",
  );
  if (!point) return;
  const pieces = [];
  for (const [id, suffix, local, name, start, end] of [
    [
      "classroom",
      "n5",
      [10.356, 22.136],
      "Компьютерный класс",
      "Из класса",
      "в класс",
    ],
    [
      "workbench",
      "aisle:93",
      [1.511, 1.477],
      "Синий верстак",
      "От верстака",
      "к верстаку",
    ],
  ]) {
    const inner = endpoint(suffix, name, printRoom.point(local));
    if (!inner) continue;
    pieces.push({
      id,
      point,
      inner,
      atStart: !leaving,
      label: leaving ? start + " к двери 185" : "От двери 185 " + end,
      location: "у тёмной двери внутри 185",
      walk:
        id === "classroom"
          ? leaving
            ? "Из класса обогните край экрана. В зале поднимитесь на две ступени к тёмной двери."
            : "От тёмной двери 185 спуститесь на две ступени. Вход в класс у края экрана. Подход к 185 не подтверждён."
          : leaving
            ? "От синего верстака идите вдоль принтеров к тёмной двери. Перед ней две ступени вверх."
            : "От тёмной двери 185 спуститесь на две ступени. Идите вдоль принтеров к дивану. Подход к 185 не подтверждён.",
    });
  }
  const clear = createRouteTrackingSurfaceGuard(floor);
  return {
    graph: { ...g, rooms },
    pieces,
    gap: leaving
      ? "К тёмной двери ведут две ступени вверх. Путь за дверью не подтверждён."
      : "Подход к двери 185 не подтверждён. От двери две ступени вниз в зал.",
    valid(route, { inner, atStart }) {
      return (
        route.graphNodes.at(atStart ? -1 : 0)?.id === inner.nodeId &&
        route.graphNodes.every((n) => n.areaId === printerId) &&
        route.edges.every((e) => e.kind === "corridor") &&
        route.segments.length === 1 &&
        route.segments[0].floorId === room.floorId &&
        route.segments[0].points.every((p, i, points) =>
          clear(p, points[i - 1] || p, printerId),
        )
      );
    },
  };
}
