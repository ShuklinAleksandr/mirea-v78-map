import { standardFoyers } from "./standard-landings.js";
import { iitInterior } from "./iit-interior.js";
import {
  hallEntrance,
  rightStairDetails,
  seatingHall,
  wardrobe,
} from "./v78-foyer.js";
import {
  cafeId,
  cafeteriaFront,
  cafeteriaIsland,
  stairBuffets,
} from "./v78-cafeteria.js";
import { cashMachines } from "./v78-atms.js";
import {
  buffetCounter,
  diningTable,
  roundCafeTable,
} from "./dining-furniture.js";
import { cyberVending } from "../data/vending.js";
import {
  corridorFixtures,
  counterA,
  counterI,
  tablesA,
} from "../data/v78-hall-layout.js";
import { vendingMachine } from "./vending-machine.js";
import { billiardsHall } from "./billiards-hall.js";
import { random } from "./surface-noise.js";
import {
  iron,
  ink,
  porcelain,
  cornflower,
  localFrame,
  chair,
  table,
  workstation,
} from "./interior-furniture.js";

function sofa(kit, x, z, angle, tint) {
  kit.shade(x, z, 2.4, 0.99, angle);
  const { box } = localFrame(kit, x, z, angle);
  box(0, 0.172, 0, 2.218, 0.329, 0.811, ink);
  box(0, 0.606, 0.35, 2.251, 0.683, 0.201, tint);
  for (let i = -1; i <= 1; i++)
    box(i * 0.661, 0.401, -0.057, 0.636, 0.205, 0.664, tint);
  for (const side of [-1, 1])
    box(side * 1.066, 0.422, 0, 0.158, 0.542, 0.842, tint);
}

// Two graphite bases and three seat slats, pooled with the other fixtures.
function corridorBench(kit, { x, z, turn, width }) {
  const seat = localFrame(kit, x, z, turn);
  seat.shade(0, 0, width, 0.48);
  for (const side of [-1, 1])
    seat.box(side * (width / 2 - 0.27), 0.191, 0, 0.094, 0.382, 0.384, ink);
  for (let i = -1; i <= 1; i++)
    seat.box(0, 0.424, i * 0.153, width, 0.086, 0.138, i ? 0xb47c50 : 0xc28b5b);
}

// Fixed glass side sections of a doorway, with a waist rail and kick plate.
// Both faces are visible from the corridor. No leaf, lintel or threshold.
function sidelight(kit, { x, z, turn, width, depth }) {
  const { box, beam } = localFrame(kit, x, z, turn);
  const height = 1.48,
    jamb = 0.062,
    pane = width - 2 * jamb;
  const frame = 0x455b6b,
    silver = 0xa2b4c1;
  for (const side of [-1, 1]) {
    box((side * (width - jamb)) / 2, height / 2, 0, jamb, height, depth, frame);
    box(0, 0.081, side * 0.043, pane, 0.105, 0.013, silver);
    box(0, 0.638, side * 0.05, pane, 0.014, 0.01, silver);
    for (const [u, h] of [
      [-0.18, 0.21],
      [-0.08, 0.16],
    ])
      beam(
        [u, 0.945, side * 0.027],
        [u + h, 0.945 + h, side * 0.027],
        0.011,
        0xd8f3fa,
      );
  }
  box(0, 0.079, 0, pane, 0.158, 0.081, frame);
  box(0, 0.62, 0, pane, 0.072, depth, frame);
  box(0, height - 0.036, 0, pane, 0.072, depth, frame);
  box(0, height + 0.005, 0, width, 0.012, depth, silver);
  box(0, 0.783, 0, pane, 1.25, 0.032, 0x92d6ec, 0, "glass");
}

function sakura({ round, blossom, shade, beam }) {
  shade(0, 0, 1.6, 1.6);
  const bark = 0x75445e;
  round(0, 0.223, 0, 0.691, 0.438, ink);
  round(0, 0.448, 0, 0.589, 0.053, 0x523439);
  round(0, 0.913, 0, 0.149, 1.091, bark);
  // A spreading, uneven crown with lighter blossoms catching the lateral
  // lighting. Keep all sprays together in a single instanced draw.
  const pinks = [0xbf3976, 0xe94e94, 0xff7bb6, 0xffacd0, 0xffcfe3];
  let seed = 1200;
  const next = () => random(++seed);
  function spray([x, y, z], radius) {
    blossom(x, y, z, radius * 0.94, pinks[1], next() * 6, next());
    for (let j = 0; j < 11; j++) {
      const t = j * 2.4 + next() * 0.34;
      const r = (0.32 + Math.sqrt(j / 11) * 0.7) * radius;
      const dy = (0.53 - j / 10) * radius + (next() - 0.5) * 0.26;
      const shadeIndex = Math.max(
        0,
        Math.min(4, Math.floor(1.48 + 1.6 * next() + dy * 4)),
      );
      blossom(
        x + Math.cos(t) * r,
        y + dy,
        z + Math.sin(t) * r,
        radius * (0.37 + next() * 0.32),
        pinks[shadeIndex],
        t,
        dy * 3,
      );
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39996;
    const point = (angle, d, y) => [
      Math.cos(angle) * d,
      y,
      Math.sin(angle) * d,
    ];
    const base = [0, 1.08 + next() * 0.35, 0];
    const fork = point(a, 0.57 + next() * 0.19, 2 + next() * 0.35);
    const bend = point(a + 0.12, 1.05 + next() * 0.25, 2.38 + next() * 0.28);
    beam(base, fork, 0.122, bark);
    beam(fork, bend, 0.074, 0x904967);
    spray(bend, 0.38);
    spray(point(a, 0.528, 2.64 + next() * 0.23), 0.411);
    for (const side of [-1, 1]) {
      const tip = point(
        a + side * 0.159,
        1.43 + next() * 0.36,
        2.02 + next() * 0.56,
      );
      beam(bend, tip, 0.05, bark);
      spray(tip, 0.286 + next() * 0.124);
    }
  }
  spray([0, 2.88, 0], 0.37);
}

// Purple arena lighting, a flowering tree and a lounge in the computing wing.
// Its external walls and the only mapped access remain the source geometry.
function cyberZone(kit) {
  const room = localFrame(kit, -27, 58, 0.303);
  const { box } = room;
  const lilac = 0x9664ff,
    cyan = 0x4bebfa;
  for (let i = 0; i < 8; i++) {
    const color = i % 2 ? cyan : lilac;
    const x = -16.95 + i * 4.86;
    box(x, 0.622, -8.055, 4.76, 1.226, 0.233, ink);
    box(x, 1.244, -8.048, 4.731, 0.054, 0.253, color, 0, "light");
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      box(
        x + 0.584 * Math.sin(a),
        0.602 - 0.472 * Math.cos(a),
        -7.919,
        0.64,
        0.043,
        0.066,
        color,
        0,
        "light",
        a,
      );
    }
  }
  for (const x of [-14.45, -7.11, 4.63, 12.16]) {
    for (const v of [-4.26, 0.16, 5.08]) {
      const station = localFrame(room, x, v);
      for (const z of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          workstation(
            station,
            i * 1.238,
            z * 0.38,
            z === 1 ? lilac : cornflower,
            z === 1 ? 0 : Math.PI,
          );
      }
      box(x, 0.017, v, 4.08, 0.025, 2.566, 0x424761);
      box(x, 0.035, v, 3.719, 0.022, 0.102, cyan, 0, "light");
    }
  }
  const lounge = localFrame(room, -0.985, -1.319, Math.PI / 2);
  sakura(lounge);
  for (const side of [-1, 1]) {
    sofa(lounge, 0, 2.054 * side, side === 1 ? 0 : Math.PI, 0x2d233f);
    sofa(lounge, 2.489 * side, 0, (side * Math.PI) / 2, ink);
    box(side * 1.318, 0.223, 0, 0.661, 0.414, 1.094, ink);
    box(side * 1.318, 0.445, 0, 0.716, 0.036, 1.148, 0x80619a);
  }
  for (let i = 0; i < 3; i++) {
    const p = localFrame(room, 0.743 + i * 5.439, 10.16);
    table(p, 0, 0, 2.558, 1.538, iron);
    for (let j = -1; j <= 1; j++) {
      chair(p, j * 0.846, 0.965, 0, 0x74af45);
      chair(p, j * 0.846, -0.965, Math.PI, 0xc03c65);
    }
  }
}

function tennis({ box, shade }, x, z) {
  shade(x, z, 2.95, 1.65);
  const blue = 0x255fbd;
  box(x, 0.75, z, 2.74, 0.073, 1.525, blue);
  for (const side of [-1, 1]) {
    box(x + side * 1.34, 0.791, z, 0.038, 0.011, 1.495, porcelain);
    box(x, 0.791, z + side * 0.74, 2.728, 0.011, 0.036, porcelain);
    box(x + side * 1.012, 0.695, z, 0.058, 0.068, 1.413, iron);
    for (const v of [-0.61, 0.61])
      box(x + side * 1.012, 0.377, z + v, 0.065, 0.745, 0.065, iron);
  }
  box(x, 0.788, z, 2.73, 0.014, 0.017, porcelain);
  box(x, 0.875, z, 0.024, 0.165, 1.753, ink);
  box(x, 0.96, z, 0.032, 0.024, 1.764, porcelain);
}

function gallery(kit) {
  // The window edge of this gallery slants by ~17 degrees in the source.
  for (const x of [
    23.49, 18.37, 13.13, 8.05, 2.96, -2.16, -7.4, -12.86, -21.724, -29.08,
  ]) {
    const seat = localFrame(kit, x, 25.89 - 0.313 * x, 0.303);
    sofa(seat, 0, 0, Math.PI, 0xec9227);
    seat.box(0, 0.512, -0.508, 2.71, 1.046, 0.151, 0xe7b657);
    seat.box(0, 1.076, -0.508, 2.759, 0.089, 0.222, porcelain);
    seat.box(1.76, 0.017, 1.852, 0.073, 0.018, 4.08, porcelain);
  }
}

export function vernadsky78Interior(kit, areas, floor, tile) {
  iitInterior(kit, areas, floor, tile);
  if (floor.id === "v-78-floor1") {
    if (areas.has("v-78--floor-1--66f")) {
      // The entrance is at the far end of this long room. Reserve the
      // diagonal from the door to the public waypoint inside.
      const room = localFrame(kit, 135.86, 7.03, -0.32175);
      buffetCounter(room, -7.795, 0, Math.PI / 2, 4.59);
      for (let i = 0; i < 6; i++)
        diningTable(room, -5.375 + i * 2.554, -1.441, {
          width: 1.425,
          white: i,
        });
      for (let i = 0; i < 4; i++)
        diningTable(room, -5.254 + i * 2.465, 1.996, {
          turn: Math.PI / 2,
          white: i,
        });
    }
    if (areas.has("v-78--floor-1--6ap")) {
      // From the corner at the passage to the side wall. Keep the rear door clear.
      if (areas.has("v-78-floor1-area-181")) {
        buffetCounter(
          kit,
          counterA.x,
          counterA.z,
          counterA.turn,
          counterA.width,
        );
        // Parallel to the wall, clear of the diagonal path across the hall.
        for (const [x, z] of tablesA) roundCafeTable(kit, x, z, -0.1);
      } else {
        // A standalone room cutaway must not extend past its missing hall.
        const room = localFrame(kit, 60.17, -6.72, -0.303);
        buffetCounter(room, 0.36, -0.46, -Math.PI / 2, 3.13);
      }
    }
    if (areas.has(cyberVending.approach.area)) {
      tile([cyberVending.approach.area], { tint: 0xe7dcca, repeat: 3.64 });
      // Keep a staff aisle along the stair wall, entered from the stair end.
      const hall = localFrame(kit, -51.637, 53.93543, 0.303);
      buffetCounter(kit, counterI.x, counterI.z, counterI.turn, counterI.width);
      // Panel and screen behind the vending machines.
      hall.box(8.078, 1.42, -4.56, 0.177, 2.84, 2.21, 0xc0ad95);
      hall.box(7.941, 2.38, -4.56, 0.102, 0.55, 0.985, iron);
      hall.box(7.892, 2.38, -4.56, 0.011, 0.484, 0.915, 0x67b0c2);
      vendingMachine(kit, cyberVending, { snack: 0x8c939b, coffee: 0x413b3f });
    }
    if (areas.has("v-78--floor-1--6h2")) {
      tile(["v-78--floor-1--6h2"], {
        tint: 0x5b536f,
        dark: 0x403358,
        repeat: 4,
      });
      cyberZone(kit);
    }
    if (areas.has("v-78--floor-1--6je")) {
      const lab = localFrame(kit, 63.09, 2.633, -0.23);
      for (const x of [-1.38, 0, 1.38]) workstation(lab, x, 0, 0xe38a48);
    }
    tile(
      [440, 475, 480].map((i) => "v-78-floor1-area-" + i),
      { tint: 0xeee7d8 },
    );
    if (areas.has("v-78-floor1-area-475"))
      for (const x of [44.51, 49.57, 54.39]) tennis(kit, x, 14.583);
    if (areas.has("v-78-floor1-area-440")) gallery(kit);
  }
  if (floor.id !== "v-78-floor2") return;
  standardFoyers(kit, areas, floor, tile);
  for (const item of corridorFixtures(floor)) {
    if (!areas.has(item.areaId)) continue;
    if (item.kind === "bench") corridorBench(kit, item);
    else sidelight(kit, item);
  }
  if (floor.stairBuffets) stairBuffets(kit, floor.stairBuffets);
  if (areas.has("v-78--floor-2--a0j")) {
    const room = localFrame(kit, 183.51, 10.44743, -0.35);
    buffetCounter(room, 3.54, -1.587, -Math.PI / 2, 3.74);
    for (let i = 0; i < 4; i++)
      diningTable(room, -5.518 + i * 2.507, 2.658, { width: 1.425, white: i });
    for (const x of [-0.863, 1.292]) diningTable(room, x, -2.644);
  }
  if (areas.has("v-78-floor2-area-6")) {
    tile(["v-78-floor2-area-6"], { tint: 0xf7ecdc, repeat: 3.64 });
    if (floor.entranceLayout)
      tile(["v-78--floor-2--9yb"], { tint: 0xebe4d4, repeat: 3.64 });
    seatingHall(kit);
    hallEntrance(kit, floor.entranceLayout);
    cafeteriaFront(kit);
    if (floor.stairWindow) rightStairDetails(kit);
    if (floor.userConfirmedDisplayAdjacency?.applied) cashMachines(kit);
  }
  if (areas.has(cafeId)) cafeteriaIsland(kit);
  if (areas.has("v-78-floor2-area-328")) {
    tile(["v-78-floor2-area-328"], {
      tint: 0xe9bb83,
      dark: 0x9c745a,
      repeat: 1.18,
      parquet: true,
    });
    billiardsHall(kit);
  }
  if (areas.has("v-78--floor-2--9yc")) wardrobe(kit);
}
