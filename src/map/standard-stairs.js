import {
  cellMatches,
  cellBarriers,
  flightBounds,
  rect,
  toLocal,
  toPlan,
} from "../data/standard-stairs.js";

// Б1 and Д1 have a source threshold but no measured shaft boundary. A
// bounded section here and the opposite section on the floor above avoid
// inventing a return through the first-floor wall or the underpass.
function partialDeparture(layout, shaft, cell) {
  const { frame } = shaft;
  const { lower, inner } = flightBounds(shaft, cell.up);
  const back = shaft.building === "Б" ? 0.23 : 0.045;
  const runEnd = shaft.building === "Б" ? 0.324 : 0.22;
  const origin = toPlan(frame, [0.02, back]);
  const size = [(inner - 0.02) * frame.size[0], (lower - back) * frame.size[1]];
  const end = (runEnd - back) / (lower - back);
  const landing = rect(0, 0, 1, end);
  const localFrame = {
    ...frame,
    origin,
    size,
    status: "conditional-first-run-inside-source-cell",
  };
  const center = toPlan(localFrame, [0.5, 0.9]);
  return {
    ...layout,
    sourceFrame: layout.frame,
    frame: localFrame,
    center,
    geometryCenter: center,
    shape: "conditional-first-run",
    partialDeparture: true,
    footprint: rect(0, 0, 1, 1),
    planFootprints: [rect(0, 0, 1, 1)],
    flights: [
      {
        from: [0.5, 1],
        to: [0.5, end],
        approach: toLocal(localFrame, cell.up.bottom),
        sourceTransitionId: cell.up.id,
        baseFraction: 0,
        topFraction: 0.5,
        widthFraction: 0.96,
        treadCount: null,
        treadCountStatus: "model-tessellation-not-measured",
      },
    ],
    landings: [{ points: landing, elevationFraction: 0.5, railEdges: [0] }],
    walkingBarriers: cellBarriers(shaft, cell),
    note: "Показано начало подъёма на первом этаже. Его форма показана условно. Поворот, размеры и проход под дальней частью требуют проверки.",
  };
}

function profile(layout, shaft, link, base) {
  const { frame, width } = shaft;
  const { side, lower, upper, inner, turn } = flightBounds(shaft, link);
  const flight = (first) => {
    const u = first ? side : 1 - side;
    return {
      from: [u, first ? lower : turn],
      to: [u, first ? turn : upper],
      widthFraction: width,
      baseFraction: base + (first ? 0 : 0.5),
      topFraction: base + (first ? 0.5 : 1),
      // The first and last scan strips are incomplete. Keep interpolation
      // explicit and do not infer a tread count for Б from another building.
      treadCount: shaft.building === "Б" ? null : first ? 12 : 14,
      treadCountStatus:
        shaft.building === "Б"
          ? "not-reliably-readable"
          : "scan-band-estimate-not-measured",
      sourceTransitionId: link.id,
      ...(first
        ? { approach: toLocal(frame, link.bottom) }
        : { exit: toLocal(frame, link.top) }),
    };
  };
  const rear = [
    [0.02, 0.02],
    [0.98, 0.02],
    [0.98, turn],
    [1 - inner, turn],
    [inner, turn],
    [0.02, turn],
  ];
  const left = rect(0.02, lower, inner, 0.965),
    right = rect(1 - inner, upper, 0.98, 0.965);
  const well = [
    [0.02, 0.02],
    [0.98, 0.02],
    [0.98, turn],
    [1 - inner, turn],
    [1 - inner, 0.648],
    [inner, 0.648],
    [inner, turn],
    [0.02, turn],
  ];
  const landings = [
    { points: rear, elevationFraction: base + 0.5, railEdges: [3] },
    ...(base === 0
      ? [{ points: left, elevationFraction: base, railEdges: [] }]
      : []),
    { points: right, elevationFraction: base + 1, railEdges: [] },
  ];
  const rimGuards = [];
  // A separate rail just inside the rim. It bridges the small gaps between
  // the ends of the observed divider and the sides of the flights. In Д
  // this is the only protection, no divider is inferred from other wings.
  if (base === -1)
    rimGuards.push({
      points: Array.from({ length: 5 }, (_, i) => [
        inner + 0.012 + ((1 - 2 * (inner + 0.012)) * i) / 4,
        0.661,
      ]),
      elevationFraction: 0,
    });
  // Both on the last floor and over a repeated arm, keep a free entry
  // between the side handrails, with no railing across a walking line.
  if (base === -1 && !layout.incomingDisplayOnly) {
    rimGuards.push({
      points: [
        [0.02, lower + 0.015],
        [inner, lower + 0.015],
      ],
      elevationFraction: 0,
    });
  }
  return {
    ...layout,
    sourceFrame: layout.frame,
    frame,
    geometryCenter: toPlan(frame, [0.5, 0.5]),
    center: toPlan(frame, [0.5, 0.825]),
    standardProfile: true,
    joinedRails: true,
    registrationStatus: "common-native-plan-overlap-approximate",
    flights: [flight(true), flight(false)],
    landings,
    centralWell: well,
    rimGuards,
    footprint: rect(0.02, 0.02, 0.98, 0.965),
    planFootprints: [
      rect(0.02, 0.02, 0.98, turn),
      rect(0.02, turn, inner, 0.965),
      rect(1 - inner, turn, 0.98, 0.965),
    ],
    routeLanding: [
      [side, 0.126],
      [1 - side, 0.126],
    ],
    note: "Общий профиль по планам и существующим переходам. Два боковых марша, разворот на промежуточной площадке. Размеры и число ступеней приблизительные.",
  };
}

export function standardStair(layout, floor) {
  const checked = cellMatches(floor, layout);
  if (!checked) return layout;
  const { shaft, cell } = checked;
  if (!cell.up && layout.levelRole !== "upper-arrival") return layout;
  if (cell.level === 0 && ["Д", "Б"].includes(shaft.building))
    return partialDeparture(layout, shaft, cell);
  const result = profile(layout, shaft, cell.up || cell.down, cell.up ? 0 : -1);
  result.walkingBarriers = cellBarriers(shaft, cell);
  // Only mirea 132 and 073 show these stair finishes at a known level.
  if (cell.level === 2 && ["Г", "В"].includes(shaft.building))
    result.colors =
      shaft.building === "Г"
        ? {
            structure: "#908982",
            landing: "#b5aea2",
            nosing: "#72655b",
            railing: "#415754",
          }
        : {
            structure: "#a59680",
            landing: "#cec4af",
            nosing: "#776956",
            railing: "#69544c",
          };
  result.sourceMarkerIds = [cell.up, cell.down]
    .filter(Boolean)
    .map((l) => l.id);
  if (cell.up && cell.down) {
    // On Б2, IMG_3218 and 20716 support the arrival on this plan even
    // though we have no complete, photographed lower view of Б1.
    const source =
      layout.incomingDisplay ||
      (cell.id === "v78-Б-1-ЛК2"
        ? {
            ...layout,
            id: layout.id + ":incoming",
            levelRole: "upper-arrival",
            levelRoleSource: "current-photo-and-retained-transition",
            displayCutout: true,
            incomingDisplayOnly: true,
            displayOnlyArrival: true,
            parentLayoutId: layout.id,
            pairedLayoutId: shaft.cells[0].id,
            sourceEdgeIds: [cell.down.id],
            sourceMarkerIds: [cell.down.id],
            sourceLowerFloorId: "v-78-floor0",
            sourceLowerPhotoIds: [],
          }
        : null);
    if (!source) return layout;
    result.incomingDisplay = profile(source, shaft, cell.down, -1);
    if (cell.level === 1 && ["Б", "Д"].includes(shaft.building)) {
      // Only the upper half has a registered frame here. Leave the gap
      // between halves as a schematic connection in the multi-storey view.
      const arrival = result.incomingDisplay;
      const { inner, turn } = flightBounds(shaft, cell.down);
      arrival.partialArrival = true;
      arrival.flights = arrival.flights.filter((f) => f.topFraction === 0);
      arrival.landings[0] = {
        points: rect(1 - inner, 0.02, 0.98, turn),
        elevationFraction: -0.5,
        railEdges: [0],
      };
      arrival.sourceLowerLayoutId = shaft.cells[0].id;
      arrival.evidence =
        shaft.building === "Б"
          ? "photo-3218-and-native-20716"
          : "user-standard-profile-and-native-20717";
      result.note =
        "Вид со второго этажа. Нижняя часть лестницы на первом этаже показана условно.";
    }
    result.rimGuards.push(...result.incomingDisplay.rimGuards);
    // One side comes up from the floor below, the other leaves this floor.
    result.planFlights = [
      result.flights[0],
      result.incomingDisplay.flights.at(-1),
    ];
  }
  return result;
}
