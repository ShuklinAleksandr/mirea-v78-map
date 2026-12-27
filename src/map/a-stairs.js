import { knownWingPlan, nearPortal } from "../data/standard-stairs.js";
import { planOutlineKey } from "../data/plan-guard.js";
import {
  aShafts,
  aStairCell,
  aRun,
  aPortal,
  aBarriers,
} from "../data/a-stairs.js";
import { returnProfile } from "./return-stairs.js";

function arrival(layout, shaft, cell) {
  const lower = shaft.cells.find((c) => c.level === cell.level - 1);
  const old = layout.incomingDisplay;
  const photos = [...new Set([cell.photo, lower.photo].filter(Boolean))];
  return {
    ...layout,
    ...old,
    id: layout.id + ":incoming",
    parentLayoutId: layout.id,
    incomingDisplay: undefined,
    levelRole: "upper-arrival",
    levelRoleSource:
      old?.levelRoleSource ||
      (lower.photo
        ? "two-corridor-plans-and-retained-edge"
        : "current-plan-and-schematic-lower-cell"),
    incomingDisplayOnly: true,
    displayOnlyArrival: true,
    pairedLayoutId: lower.id,
    sourceLowerLayoutId: lower.id,
    sourceLowerFloorId: "v-78-floor" + lower.level,
    sourceEdgeIds: [cell.down.id],
    sourceMarkerIds: [cell.down.id],
    sourcePhotoIds: photos,
    sourcePhotos: photos.map(
      (photo) => "/data/photos/IMG_" + photo.split("-")[1] + ".jpg",
    ),
    sourceCurrentPhotoIds: [cell.photo].filter(Boolean),
    sourceLowerPhotoIds: [lower.photo].filter(Boolean),
    displayCutout: true,
    evidence: old?.evidence || {
      type: "local-enclosure-and-retained-graph-link",
      transitionId: cell.down.id,
      lowerAreaId: lower.area,
      currentAreaId: cell.area,
      measuredRise: false,
    },
  };
}

export function aStairLayout(layout, floor) {
  const pair = aStairCell(layout, floor);
  if (!pair) return layout;
  const { shaft, cell } = pair;
  const profile = (src, base, link) => {
    const part = returnProfile(src, {
      frame: cell.frame,
      base,
      link,
      top: cell.last,
      through: Boolean(cell.down && cell.up),
      ...aRun(shaft, cell.level + base),
      ...(link
        ? { entry: aPortal(cell, true), exit: aPortal(cell, false) }
        : {}),
      passage: cell.first && Boolean(shaft.passage),
    });
    // Earlier arrivals used a different, deliberately small rectangle.
    // The treads and half landing now determine the cut through this slab.
    delete part.displayCutoutPoints;
    delete part.displayCutoutFootprints;
    return part;
  };
  const top = cell.last;
  const result = profile(layout, top ? -1 : 0, cell.up || cell.down);
  result.aProfile = true;
  if (layout.strictSourceMarkerMatch && !layout.sourcePortals?.length) {
    // Older single-portal layouts used their centre as their source key.
    // Keep that key even if their visible landing is offset from it.
    result.sourcePortals = [
      { sourceEdgeId: (cell.up || cell.down).id, position: layout.center },
    ];
  }
  result.sourceMarkerIds = [cell.up, cell.down]
    .filter(Boolean)
    .map((l) => l.id);
  result.walkingBarriers = aBarriers(shaft, cell);
  result.registrationStatus = "matched-local-corridor-wall";
  result.ascentDirectionStatus = "plan-fit-approximate";
  result.building = "А";
  result.physicalFloor = cell.level;
  if (top) {
    // Three shafts actually stop on the third *mapped* level of A.
    // There is no A4 polygon above them and no outgoing vertical edge.
    delete result.incomingDisplay;
    result.displayCutout = true;
    result.levelRole = "upper-arrival";
    result.levelRoleSource =
      layout.levelRoleSource === "last-available-building-plan"
        ? layout.levelRoleSource
        : "last-registered-cell-of-shaft";
    if (result.shape === "conditional-representative-flight") {
      result.shape = "conditional-compact-return";
      delete result.verticalRise;
    }
    result.pairedLayoutId = shaft.cells.at(-2).id;
    result.displayOnlyArrival = true;
  } else if (cell.down && cell.up) {
    result.incomingDisplay = profile(
      arrival(layout, shaft, cell),
      -1,
      cell.down,
    );
    result.planFlights = [
      result.flights[0],
      result.incomingDisplay.flights.at(-1),
    ];
  }
  if (!shaft.links.length) {
    result.routingStatus = "display-only-no-source-transition";
    result.note =
      "Клетка на плане эвакуации. Обычный проход между этажами не подтверждён.";
  } else if (layout.shapeReviewStatus !== "user-authorized-schematic") {
    result.note = top
      ? "Здесь показан приход снизу. Продолжение выше не подтверждено. Размеры маршей приблизительные."
      : result.incomingDisplay
        ? "Ближайшие марши вверх и вниз. Площадки привязаны к входу из коридора. Форма и высота приблизительные."
        : "Два марша с разворотом на площадке. Размеры и направление внутри клетки приблизительные.";
  }
  if (cell.panel && panelWall(floor.walls, cell)) {
    const status = cell.panel.emergency
      ? "На плане у этой двери отмечен аварийный выход."
      : "Дверь напротив А‑438 показана на плане этажа.";
    result.note =
      status +
      " Обычный проход в коридор не подтверждён." +
      (!shaft.links.length
        ? " Межэтажного маршрута здесь нет."
        : top
          ? " Здесь заканчивается подъём с третьего этажа."
          : " Подъём со второго на четвёртый проходит через эту площадку.");
  }
  return result;
}

const panels = aShafts.flatMap((s) => s.cells.filter((c) => c.panel));

function panelWall(walls, cell) {
  const [a, b] = cell.panel.wall;
  const matches = walls?.filter(
    (w) =>
      w.source === "source-svg-boundary" &&
      w.a &&
      w.b &&
      nearPortal(w.a, a) &&
      nearPortal(w.b, b),
  );
  return matches?.length === 1 ? matches[0] : null;
}

// A closed panel indicates the symbol on the photographed floor plan,
// without asserting whether it is locked today. Keep a barrier across the
// entire width in location tracking, guidance, and both drawing modes.
export function aStairPanels(floor, walls) {
  if (
    !knownWingPlan(floor) ||
    floor.level < 3 ||
    !floor.polygons ||
    !walls?.length
  )
    return walls;
  const replace = new Map();
  for (const cell of panels) {
    if (
      cell.level !== floor.level ||
      planOutlineKey(floor.polygons.find((a) => a.id === cell.area)) !==
        cell.outline
    )
      continue;
    const w = panelWall(walls, cell);
    if (!w) continue;
    const [a, b] = cell.panel.limits.map((t) =>
      w.a.map((v, i) => v + (w.b[i] - v) * t),
    );
    replace.set(w, [
      { ...w, b: a },
      {
        ...w,
        a,
        b,
        source: "plan-door-no-public-link",
        width: 0.11,
        stairId: cell.id,
        photo: cell.photo,
      },
      { ...w, a: b },
    ]);
  }
  return replace.size ? walls.flatMap((w) => replace.get(w) || [w]) : walls;
}
