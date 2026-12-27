import { eStairEnds } from "../data/e-stair.js";
import {
  knownWingPlan,
  nearPortal,
  rect,
  toPlan,
} from "../data/standard-stairs.js";

// Use the verified end of each portal only. In the stacked route the
// unobserved part of the connection stays dashed.
export function eStairFragment(layout, floor) {
  const end = eStairEnds.find(({ ref }) => ref.layoutId === layout.id);
  if (!end || !knownWingPlan(floor)) return layout;
  const upper = layout.physicalFloor === 2;
  if (
    upper &&
    !floor.doors?.some(
      (d) =>
        d.id === "v-78-floor2-door-351" &&
        nearPortal(d.a, [-219.821, 24.4488]) &&
        nearPortal(d.b, [-219.0665, 24.183]),
    )
  )
    return layout;
  const { frame, outline, barriers, top } = end;
  const v = upper ? 0.84 : 0.78;
  const note =
    "Лестница между 1 и 2 этажами корпуса Е. На втором этаже одна дверь в коридор. У точек перехода форма показана условно. Направление и число маршей не проверены.";
  const cut = rect(0.096, 0.035, 0.904, v);
  return {
    ...layout,
    frame,
    sourceFrame: layout.frame,
    shape: "conditional-representative-flight",
    geometrySource: "e-stair-fragment",
    note,
    evidence: { ...layout.evidence, description: note },
    geometryCenter: toPlan(frame, [0.5, 0.5]),
    footprint: outline,
    planFootprints: [outline],
    walkingBarriers: barriers,
    verticalRise: upper ? 1.18 : 0.44,
    flights: [
      {
        ...layout.flights[0],
        from: [0.5, upper ? 0.12 : v],
        to: [0.5, upper ? v : 0.12],
        widthFraction: 0.74,
        treadCount: upper ? 7 : 4,
      },
    ],
    landings: [
      {
        points: rect(0.13, 0.04, 0.87, 0.12),
        elevationFraction: upper ? -1 : 1,
      },
      { points: rect(0.13, v, 0.87, top), elevationFraction: 0 },
    ],
    ...(upper
      ? {
          displayCutoutFootprints: [cut],
          railSegments: [
            [3, 0],
            [0, 1],
            [1, 2],
          ].map(([i, j]) => ({ a: cut[i], b: cut[j], elevationFraction: 0 })),
        }
      : {}),
  };
}
