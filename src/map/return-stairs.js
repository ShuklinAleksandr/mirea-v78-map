import { rect, toPlan } from "../data/standard-stairs.js";
import {
  sideCell,
  sideBarriers,
  sidePortal,
  sideRun,
} from "../data/side-stairs.js";

// A return stair with two parallel runs. Both the line and mesh use
// the same local coordinates. The level landing in front of the noses
// is a walking surface, including when viewing this stair from above.
export function returnProfile(
  layout,
  {
    frame,
    base,
    link,
    rear,
    turn,
    turnRise = 0.5,
    nose,
    arrivalNose = nose,
    side = 0.25,
    width = 0.42,
    front = 0.968,
    entry,
    exit,
    passage = false,
    through = Boolean(layout.incomingDisplay),
    top = false,
  },
) {
  const edge = side - width / 2,
    divider = side + width / 2;
  const u = [side, 1 - side];
  const flights = u.map((x, i) => ({
    from: [x, i ? turn : nose],
    to: [x, i ? arrivalNose : turn],
    widthFraction: width,
    ...(passage && i ? { aboveWalkway: true } : {}),
    baseFraction: base + (i ? turnRise : 0),
    topFraction: base + (i ? 1 : turnRise),
    treadCount: null,
    treadCountStatus: "not-reliably-readable",
    ...(link ? { sourceTransitionId: link.id } : {}),
    ...(i ? (exit ? { exit } : {}) : entry ? { approach: entry } : {}),
  }));
  const landing = [
    [edge, rear],
    [1 - edge, rear],
    [1 - edge, turn],
    [1 - divider, turn],
    [divider, turn],
    [edge, turn],
  ];
  const landings = [
    {
      points: landing,
      ...(passage ? { aboveWalkway: true } : {}),
      elevationFraction: base + turnRise,
      railEdges: [0, 1, 3, 5],
    },
    ...(base === 0
      ? [
          {
            // The through-floor landing is continuous up to the arrival
            // strip on the other side of the central well.
            points: rect(edge, nose, through ? 1 - divider : divider, front),
            elevationFraction: 0,
            railEdges: [],
          },
        ]
      : []),
    {
      points: rect(1 - divider, arrivalNose, 1 - edge, front),
      elevationFraction: base + 1,
      railEdges: [],
      overPassage: passage,
    },
  ];
  const rimGuards = top
    ? [
        {
          points: [
            [edge, nose + 0.008],
            [side, nose + 0.008],
            [1 - divider, nose + 0.008],
          ],
          elevationFraction: 0,
        },
      ]
    : [];
  const mid = (rear + turn) / 2;
  const footprint = rect(edge, rear, 1 - edge, front);
  return {
    ...layout,
    sourceFrame: layout.frame,
    frame,
    geometryCenter: toPlan(frame, [0.5, (rear + front) / 2]),
    center: toPlan(frame, [0.5, (nose + front) / 2]),
    profileCutout: true,
    // At the last landing the narrow strip between the two stair
    // stringers is not a floor slab or a footpath into the opening.
    ...(top ? { centralWell: rect(divider, turn, 1 - divider, nose) } : {}),
    joinedRails: true,
    flights,
    landings,
    rimGuards,
    footprint,
    // At ground level leave the route under the high arm visible.
    planFootprints: passage ? [rect(edge, turn, divider, front)] : [footprint],
    planFlights: passage ? [flights[0]] : flights,
    routeLanding: [
      [side, mid],
      [1 - side, mid],
    ],
  };
}

export function sideStair(layout, floor) {
  const item = sideCell(layout, floor);
  if (!item) return layout;
  const { shaft, cell } = item;
  const top = cell.level === 3;
  if (
    (layout.levelRole === "upper-arrival") !== top ||
    Boolean(layout.incomingDisplay) !== Boolean(cell.up && cell.down)
  )
    return layout;
  const profile = (src, base, link) =>
    returnProfile(src, {
      frame: shaft.frame,
      base,
      link,
      top,
      ...sideRun(shaft, cell.level + base),
      ...(link ? { entry: sidePortal(true), exit: sidePortal(false) } : {}),
      passage: cell.level === 0,
    });
  const result = profile(layout, top ? -1 : 0, cell.up || cell.down);
  result.sideProfile = true;
  result.walkingBarriers = sideBarriers(shaft, cell);
  result.sourceMarkerIds = [cell.up, cell.down]
    .filter(Boolean)
    .map((l) => l.id);
  result.ascentDirectionStatus = "plan-fit-approximate";
  result.registrationStatus = "common-side-cell-plan-overlap-approximate";
  result.note = shaft.links.length
    ? "Два марша с разворотом на площадке. Положение ступеней и высоты приблизительны."
    : "Клетка на плане эвакуации. Направление маршей условно. Межэтажный проход для посетителей не подтверждён.";
  if (layout.incomingDisplay) {
    result.incomingDisplay = profile(layout.incomingDisplay, -1, cell.down);
    result.planFlights = [
      result.flights[0],
      result.incomingDisplay.flights.at(-1),
    ];
  }
  return result;
}
