// Compare identical cameras in the app on two checkouts. No production flags.
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { cache, root, load } from "./maps.mjs";

const iit = {
  campus: "v-78",
  floor: 3,
  center: [48.69, 1.9, -8.7],
  eye: [-3.9, 12.4, -10.9],
};
const grand = {
  campus: "v-78",
  floor: 2,
  center: [49.5, 1.35, -18],
  eye: [-1.6, 19.5, 29.3],
};
const wide = (name, floor, options = {}) => {
  const [x, z, theta] = {
    g: [-7.35, -31.44, -19.7],
    v: [101.36, -32.19, 21.5],
    b: [171.15, -5.64, 20.2],
    d: [240.28, 10.96, 19.5],
  }[name];
  const turn = (theta * Math.PI) / 180;
  const eye = [-5, 13, 9];
  return {
    campus: "v-78",
    floor,
    center: [x, floor === 3 ? -0.7 : 0.7, z],
    eye: [
      eye[0] * Math.cos(turn) - eye[2] * Math.sin(turn),
      eye[1],
      eye[2] * Math.cos(turn) + eye[0] * Math.sin(turn),
    ],
    ...options,
  };
};
const side = (name, floor, options = {}) => {
  const [x, z] = {
    L: [-38.35, -47.04],
    R: [12.62, -65.0],
    V: [127.6, -51.1],
    B: [161.96, -38.5],
  }[name];
  return {
    campus: "v-78",
    floor,
    center: [x, floor === 3 ? -0.46 : 0.66, z],
    eye:
      name === "L"
        ? [6.1, 12.6, 6.35]
        : name === "R"
          ? [-6.3, 12, 5.75]
          : [0.2, 12.7, 6.8],
    ...options,
  };
};
const gRoom = (target, options = {}) => ({
  campus: "v-78",
  floor: 3,
  center: [-24, 0.35, -55.65],
  eye: [10.35, 29.5, 23.88],
  from: "v-78--floor-2--a3y",
  to: "v-78--floor-3--" + target,
  ...options,
});
const aStair = (floor, center, from, to, options = {}) => ({
  campus: "v-78",
  floor,
  center,
  eye: center[0] < 0 ? [1.2, 12.7, -8.6] : [3, 12.9, -8.8],
  from: from && "v-78--floor-" + from[0] + "--" + from.slice(1),
  to: to && "v-78--floor-" + to[0] + "--" + to.slice(1),
  ...options,
});
const approach = (level, right, opts = {}) => ({
  campus: "v-78",
  floor: level,
  from: "v-78--floor-2--9yb",
  to: right ? "v-78--floor-1--6je" : "v-78--floor-1--6h2",
  center:
    level === 2
      ? right
        ? [68.56, -0.52, 38.73]
        : [31.93, -0.62, 34.63]
      : right
        ? [60.64, 0.8, 20.2]
        : [38.5, 0.65, 20.31],
  eye:
    level === 2
      ? right
        ? [5, 14, -7.3]
        : [-2.2, 15, -5.4]
      : right
        ? [7.2, 14.4, -11]
        : [-9.26, 13.3, -8.7],
  ...opts,
});
const iStair = (floor, from = "16h2", to = "3cy7", options = {}) =>
  aStair(
    floor,
    [-51.36, floor === 1 ? 1.39 : floor === 2 ? 0.2 : -0.98, 54.25],
    from,
    to,
    { eye: [6.05, 19.5, 19.6], ...options },
  );
const eAccess = (options = {}) =>
  aStair(2, [-125, 0.1, 59], "29yb", "2a9q", {
    eye: [-8, 255, 139],
    plan: 446,
    ...options,
  });
const sport = (top, opt = {}) =>
  aStair(top ? 1 : 0, [267, top ? -0.7 : 1.04, -68.86], "16fv", "16kk", {
    eye: top ? [4.1, 13.2, -6.8] : [-5.5, 12, 10.6],
    upper: top,
    ...opt,
  });
const dHall = (floor, options = {}) =>
  wide("d", floor, {
    center: [239.34, 1.15, 13.07],
    eye: [-3.74, 16.3, 13.1],
    from: "v-78--floor-0--22h",
    to: "v-78--floor-1--6gi",
    ...options,
  });
const dSide = (floor, east = false, options = {}) => ({
  campus: "v-78",
  floor,
  center: east
    ? [268.28, -0.35, -9.41]
    : floor
      ? [230, -0.3, -23.07]
      : [232.47, 0.36, -22.58],
  eye: east ? [-8.23, 9.3, 1.77] : [6.1, 10.5, 6.65],
  ...options,
});
const atom = (eye, options = {}) => ({
  campus: "v-78",
  floor: 2,
  center: [221.23, 0.54, 16.54],
  eye,
  ...options,
});
const dClass = { from: "v-78--floor-2--a59", to: "v-78--floor-2--a5r" };
const radiology = (u, v, du, dy, dv, to, opt = {}) => {
  const X = 0.94373937,
    Z = -0.33069019;
  const [x, z] = [u * X - v * Z - 34.139, u * Z + v * X - 55.1926];
  return {
    campus: "v-78",
    floor: 2,
    center: [x, 0.68, z],
    eye: [du * X - dv * Z, dy, du * Z + dv * X],
    ...(to ? { from: "v-78--floor-2--9yb", to: "v-78--floor-2--" + to } : {}),
    ...opt,
  };
};
const digital = (x, z, u, y, v, opt = {}) => {
  const [c, s] = [0.95065535, 0.31024894];
  return {
    campus: "v-78",
    floor: 2,
    center: [7.929 + x * c + z * s, 0.713, -68.3426 + z * c - x * s],
    eye: [u * c + v * s, y, v * c - u * s],
    ...opt,
  };
};
const digRoute = { from: "v-78--floor-2--a3z", to: "v-78--floor-2--a3c" };
const aEnd = (location, options = {}) => {
  const [floor, center, eye, from, to] = {
    back: [1, [92.47, 1.05, -7.12], [0.65, 11.67, 6.6], "67b", "68n"],
    left: [3, [-87.22, 0.55, 23.33], [-2.8, 13.2, 6.27], "cqv", "cq5"],
    right: [3, [185.5, 0.55, 22.26], [-4.5, 13.6, 6.8], "cqp", "crw"],
  }[location];
  return {
    campus: "v-78",
    floor,
    center,
    eye,
    from: "v-78--floor-" + floor + "--" + from,
    to: "v-78--floor-" + floor + "--" + to,
    ...options,
  };
};
const shell = (center, eye) => ({
  campus: "v-78",
  floor: 2,
  exterior: true,
  center,
  eye,
});
const passage = (wing, x, z, u, h, v, opt = {}) => {
  const [a, b, c, s, to] = {
    g: [-12.269, -33.538, 0.941267, -0.337664, "a3d"],
    v: [99.153, -36.95, 0.931804, 0.362962, "a1v"],
    b: [168.94926, -10.58103, 0.9383863, 0.3455881, "a1m"],
    d: [237.807, 5.92, 0.926616, 0.376008, "a5a"],
  }[wing];
  return {
    campus: "v-78",
    floor: 2,
    center: [a + c * x - s * z, opt.y ?? 0.72, b + s * x + c * z],
    eye: [c * u - s * v, h, s * u + c * v],
    ...(opt.trip
      ? { from: "v-78--floor-2--9yb", to: "v-78--floor-2--" + to }
      : {}),
    ...opt,
  };
};
const viaList = {
  mobile: true,
  full: true,
  details: true,
  showLast: true,
  trip: true,
};
const argv = process.argv.slice(2);
const names = argv.filter((arg) => !arg.startsWith("--"));
const after = !argv.includes("--before");
const conference = {
  campus: "v-78",
  floor: 1,
  center: [95.8, 0.9, 53.6],
  eye: [-11.4, 33, 36],
};
const tech = {
  campus: "v-78",
  floor: 1,
  room: "v-78--floor-1--6je",
  full: true,
  mobile: true,
  expandPlace: true,
};
const cosmos = (x, z, eye, options = {}) => {
  const point = (x, z) => [
    x * 0.94832232 - z * 0.31730865,
    z * 0.94832232 + x * 0.31730865,
  ];
  const [a, b] = point(x, z),
    [c, d] = point(eye[0], eye[2]);
  return {
    campus: "v-78",
    floor: 3,
    center: [183.653 + a, 0.86, -41.5276 + b],
    eye: [c, eye[1], d],
    ...options,
  };
};
const bRoom = (k) => "v-78--floor-3--" + k;
const kGo = (center, eye, params = {}) => ({
  campus: "v-86",
  floor: 1,
  center,
  eye: eye || [0, 1, 1],
  ...params,
});
// Follow the same annex feature across the change in scale and origin.
const airView = (floor, [x, y, z], eye, opts = {}) => {
  const s = after ? 1 : 1 / 0.5499;
  return kGo(
    after ? [x, y, z] : [(x + 32.151) * s, y, (z - 5.003) * s],
    eye && eye.map((v) => v * s),
    { floor, ...opts, ...(opts.plan ? { plan: opts.plan * s } : {}) },
  );
};
const entrance86 = "v-86--floor-3--2ni";
const history86 = "v-86--floor-3--2n8";
const coats86 = "v-86-hall-coats";
const kMobile = (from, to, options = {}) => ({
  campus: "v-86",
  floor: from === coats86 ? 0 : 1,
  from,
  to,
  mobile: true,
  full: true,
  details: true,
  ...options,
});
const atClinic = "v-86:edge:5787@stairs:29.0205,26.8585";
const rightStair = "photo-stair:v-78-floor1-user-stair-entrance-right";
// Exercise each printed side from bottom to top and back via actual
// room-card buttons. The paired sign must remain selected after each click.
function pirogovskayaStairCases() {
  const cases = {},
    groups = new Map();
  for (const [floor, f] of load("mp-1").floors.entries())
    for (const marker of f.markers) {
      if (marker.kind !== "stairs") continue;
      const name = marker.shaftId
        ? [
            marker.shaftId,
            marker.symbolSide,
            ...(marker.restrictedExit === 5 && floor === 5 ? ["blocked"] : []),
          ].join("-")
        : marker.label.split(" ").at(-1);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push({ floor, marker });
    }
  for (const [name, entries] of groups) {
    const start = entries[0],
      hops = [...entries.slice(1), ...entries.slice(0, -1).reverse()];
    cases["mp-sign-" + name] = {
      campus: "mp-1",
      floor: start.floor,
      room: start.marker.id,
      full: true,
      mobile: true,
      signs: hops.map((q) => q.marker.id),
    };
  }
  return cases;
}

const cases = {
  "door-altair-phone": {
    campus: "v-86", floor: 2, from: "v-86-floor2-area-225", to: "v-86-floor2-area-215",
    full: true, mobile: true, adjacent: true, choice: "Через перегородку",
  },
  "door-b413-dialog": {
    campus: "v-78", floor: 3, from: "v-78--floor-3--csi", to: "v-78--floor-3--csl",
    full: true, mobile: true, adjacent: true, dialog: true, doorWarning: true,
  },
  "door-b413-hall": {
    campus: "v-78", floor: 3, from: "v-78--floor-3--csi", to: "v-78--floor-3--csl",
    full: true, mobile: true, adjacent: true, choice: "Через коридор", doorWarning: true,
  },
  "door-b414-link": {
    campus: "v-78", floor: 3, from: "v-78--floor-3--csl", to: "v-78--floor-3--csi",
    full: true, mobile: true, adjacent: true, choice: "Через общую дверь", doorWarning: true,
  },
  "door-g105-link": {
    campus: "v-78", floor: 0, from: "v-78--floor-0--213", to: "v-78--floor-0--1zp",
    full: true, adjacent: true, choice: "Через коридор",
  },
  "door-o203-link": {
    campus: "v-86", floor: 2, from: "v-86--floor-4--4fb", to: "v-86--floor-4--4fg",
    full: true, adjacent: true, choice: "Через общую дверь",
  },
  "door-o204-hall": {
    campus: "v-86", floor: 2, from: "v-86--floor-4--4fg", to: "v-86--floor-4--4fb",
    full: true, mobile: true, adjacent: true, choice: "Через коридор",
  },
  "door-altair-hall": {
    campus: "v-86", floor: 2, from: "v-86-floor2-area-225", to: "v-86-floor2-area-215",
    full: true, mobile: true, adjacent: true, choice: "Через холл",
  },
  "door-altair-link": {
    campus: "v-86", floor: 2, from: "v-86-floor2-area-215", to: "v-86-floor2-area-225",
    full: true, adjacent: true, choice: "Через перегородку",
  },
  "door-s225-hall": {
    campus: "s-20", floor: 2, from: "s-20--floor-1--1xi", to: "s-20--floor-1--1zn",
    full: true, mobile: true, adjacent: true, choice: "Через коридор",
  },
  "door-s225-link": {
    campus: "s-20", floor: 2, from: "s-20--floor-1--1zn", to: "s-20--floor-1--1xi",
    full: true, adjacent: true, choice: "Через общую дверь",
  },
  ...Object.fromEntries(
    ["sh-23", "sg-22", "u-7", "stavropol", "fryazino"].map(
      (directory, i) => ["guide-" + directory, {
        campus: "s-20", floor: 1, full: true, directory,
        checkDirectoryGuide: true,
        mobile: i !== 3,
        viewport: (i === 0 || i === 4) ? { width: 320, height: 640 } : undefined,
      }],
    ),
  ),
  ...Object.fromEntries(
    ["sg-22", "sh-23", "u-7", "v-78", "v-86", "s-20", "mp-1"].map(
      (directory, i) => [
        "urls-" + directory,
        {
          campus: i < 3 ? "s-20" : directory,
          floor: 1,
          full: true,
          directory,
          mobile: i !== 4,
          viewport: i === 1 ? { width: 320, height: 640 } : undefined,
        },
      ],
    ),
  ),
  "air-208-mobile": kMobile("v-86-floor1-area-399", "v-86-floor2-area-236", {
    showLast: true,
  }),
  "air-208-back": kMobile("v-86-floor2-area-236", "v-86--floor-4--4jx", {
    floor: 2,
    showLast: true,
  }),
  "air-207-search": kMobile(entrance86, "v-86--floor-4--4jx", {
    query: "технопарк 207",
    details: false,
  }),
  "air-208path": airView(2, [-87.75, 0.066, 0.358], null, {
    plan: 25.85,
    from: "v-86-floor1-area-399",
    to: "v-86-floor2-area-236",
  }),
  "air-glass-path": airView(2, [-91.198, 0.61, -3.362], [1.68, 16.79, 11.02], {
    from: "v-86--floor-4--4jx",
    to: "v-86-floor2-area-236",
  }),
  "air-207": airView(2, [-92.28, 0.6, -0.032], [4.8, 11.43, 5.51]),
  "air-lecture": airView(2, [-90.74, 1.112, 8.74], [6.62, 4.52, 1.647]),
  "air-207g": airView(2, [-94.123, 0.9, -5.24], [4.018, 5.28, 4.669]),
  "air-fold": airView(2, [-87.91, 0.73, -1.89], [1.637, 5.714, 6.144]),
  "air-208": airView(2, [-95.61, 1.176, -7.285], [0.88, 2.77, 3.265]),
  "air-200": airView(2, [-79.87, 0.52, -4.02], [4.615, 19.577, 14.692]),
  "air-stage": airView(2, [-79.87, 1.37, -7.43], [0.925, 5.137, 11.435]),
  "air-glass": airView(2, [-72.066, 1.077, -4.01], [-0.64, 5.214, 7.835]),
  "air-school": airView(2, [-66.943, 0.812, -1.997], [-5.66, 9.834, 7.392]),
  "air-code": airView(2, [-71.873, 0.58, -16.622], [-5.714, 9.867, 6.775]),
  "air-201": airView(2, [-85.83, 0.545, -19.638], [-3.72, 10.971, 7.275]),
  "air-202": airView(2, [-82.794, 0.62, -19.24], [5.065, 8.548, 5.866]),
  "air-203": airView(2, [-72.738, 0.789, -19.189], [5.21, 7.414, 6.235]),
  "air-204": airView(2, [-65.784, 0.763, -16.725], [-5.218, 9.747, 6.331]),
  "air-f2": airView(2, [-79.95, 0.072, -5.422], null, { plan: 48.6 }),
  "air-top-hall": airView(2, [-79.288, 0.314, 5.687], [2.65, 15.46, 10.171]),
  "air-main200": airView(2, [-80.94, 0.04, 0.74], null, {
    plan: 22.95,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-4--4jx",
  }),
  "air-search": kMobile(entrance86, "v-86--floor-4--4jx", {
    query: "Альтаир 109",
    details: false,
  }),
  "air-bio-card": kMobile("v-86-floor1-area-399", "v-86-floor1-area-402", {
    showLast: true,
  }),
  "air-main-101": kMobile(entrance86, "v-86-floor1-area-374", {
    showLast: true,
  }),
  "air-back-101": kMobile("v-86-floor1-area-374", "v-86--floor-3--2xk", {
    showLast: true,
  }),
  "air-way": airView(1, [-80, 0.13, 7.14], null, {
    plan: 21,
    from: "v-86-floor1-area-399",
    to: "v-86-floor1-area-374",
  }),
  "air-overview": airView(1, [-79.95, 0.28, -5.34], [1.3, 25.7, 14.4]),
  "air-doors": airView(1, [-71.131, 0.21, -2.16], null, {
    plan: 29.3,
    from: "v-86--floor-3--2xe",
    to: "v-86-floor1-area-374",
  }),
  "air-101": airView(1, [-80.69, 1.08, 1.84], [2.12, 6.11, 7.02]),
  "air-101-top": airView(1, [-80.01, 0.26, -4.58], [1.84, 16.3, 9.3]),
  "air-vr-lab": airView(1, [-79.77, 0.66, -2.16], [-5.97, 6.55, 9.27]),
  "air-bio": airView(1, [-67.36, 1.1, -13.75], [0.7, 10.43, 7.62]),
  "air-stations": airView(1, [-92.261, 0.64, -0.46], [7.2, 15.3, 1.44]),
  "air-103": airView(1, [-94.263, 0.72, 8.5], [3.6, 6.6, 5.235]),
  "air-104": airView(1, [-92.85, 0.89, -0.257], [4.32, 6.19, -3.18]),
  "air-105": airView(1, [-93.65, 0.685, -5.284], [4.05, 6.23, 3.669]),
  "air-coding": airView(1, [-87.284, 0.714, -17.07], [5.5, 10.43, 8.4]),
  "air-coding-seats": airView(
    1,
    [-88.888, 0.851, -15.91],
    [2.12, 3.595, 4.031],
  ),
  "air-plate": airView(1, [-89.056, 1.001, -1.364], [4.5, 3.62, 2.1]),
  "air-west-plan": airView(1, [-89.572, 0.12, -4.669], null, { plan: 37.03 }),
  "air-102": airView(1, [-89.49, 0.6, 6.723], [3.3, 6.25, 4.69]),
  "air-108": airView(1, [-68.7, 0.58, -1.69], [-6.7, 10.4, 9.3]),
  "air-chem": airView(1, [-67.59, 0.99, -19.54], [2.78, 8.52, 5.51]),
  "air-107": airView(1, [-67.52, 0.62, 9.02], [2.03, 8.72, -6.66]),
  "air-f1": airView(1, [-79.63, 0.32, -3.94], null, { plan: 47.2 }),
  "air-117": airView(1, [-72.93, 1.05, 1.01], [-0.27, 5.32, 8.54]),
  "air-newlobby": airView(1, [-80.53, 1.03, 5.32], [0.36, 6.57, 9.5]),
  "air-side": airView(1, [-88.67, 1.1, 0.94], [1.4, 5.14, 8.55]),
  "air-source": airView(1, [-75.27, 1.3, 4.35], [-5.21, 6.43, 8.48]),
  "air-pair": airView(1, [-79.95, 1.28, 5.67], [0.2, 12.76, 14.01]),
  "air-reading": airView(2, [-76.74, 0, 6.04], [2.43, 7.86, 8.7]),
  "air-terminal": airView(1, [-80.42, 0.84, 10.43], [0.6, 4.35, -5.43]),
  "air-wide": airView(1, [-75.26, 1.53, 4.14], [0.5, 4.92, 7.23]),
  "air-low": airView(1, [-76, 0.62, 5.48], [-2.81, 2.77, 3.8]),
  "air-right": airView(1, [-75.28, 0.97, 4.78], [1.05, 5.3, 5.1]),
  "air-left": airView(1, [-84.4, 1.12, 4.25], [0.52, 4.1, 5.15]),
  "air-above": airView(2, [-75.34, -0.67, 4.22], [-2.17, 5.57, 5.12]),
  "air-last": airView(2, [-84.53, -0.42, 4.53], [1.3, 5.89, 5.23]),
  "air-vestibule": airView(1, [-79.95, 1.1, 6.1], [1.1, 8.52, 12.7]),
  "air-zenith": airView(2, [-79.9, 0.05, 4.1], null, {
    plan: 17.2,
    from: "v-86--floor-3--2xe",
    to: "v-86--floor-4--4jx",
  }),
  "air-route": airView(1, [-75.3, 0.75, 5.15], [-3.4, 6.84, 5.12], {
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-4--4jx",
  }),
  "air-from104": airView(1, [-84.26, 1, 4.92], [-3, 5.4, 5.38], {
    from: "v-86--floor-3--2xk",
    to: "v-86--floor-4--4jx",
  }),
  "air-court": airView(1, [-79.92, 0.74, 9.33], [1, 4.32, -5.7]),
  "air-game": airView(2, [-79.5, 0.75, 7.67], [0.2, 8.19, 10.03]),
  "mp-153-dial": kGo([33.194, 1.241, -13.21], [0.384, 2.104, 6.369], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-printer-close": kGo([-34.125, 0.965, 4.087], [3.576, 1.659, 1.983], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-154-table": kGo([32.86, 0.992, -28.503], [-2.141, 4.817, 12.407], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-153-over": kGo([32.24, 1.142, -14.655], [-5.008, 10.591, 11.616], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-test-pair": kGo([12.78, 0.6, -46], [2.25, 10, 9.3], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-dynamics": kGo([14.84, 1.05, -46.93], [0.47, 2.38, 4.915], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-tensile": kGo([32.21, 0.863, -14.635], [-9.666, 9.33, -5.924], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-tensile-eye": kGo([34.24, 1.126, -14.33], [-6.95, 2.692, -1.23], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-rollers": kGo([32.23, 1.03, -29.52], [-9.54, 16.33, 19.5], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-presses": kGo([30.28, 1.062, -29.648], [7.41, 3.456, 1.047], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-mill": kGo([33.42, 1.16, -21.95], [-1.765, 1.622, -5.321], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-adhesive": kGo([14.75, 0.78, -13.21], [4.616, 6.815, -7.967], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-extruder": kGo([-29.11, 0.85, 51.016], [-4.917, 9.334, -10.913], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-printer": kGo([-33.542, 0.769, 3.784], [-3.423, 6.116, 7.777], {
    campus: "mp-1",
    floor: 1,
  }),
  ...Object.fromEntries(["b","v","g","d"].map(k=>["passage-a-"+k+"-card",{
    campus:"v-78", floor:2, room:"v-78-passage-a-"+k, full:true, mobile:true,
  }])),
  "passage-features": {
    campus:"v-78",floor:2,full:true,mobile:true,query:"переходы",emptyBefore:true,
  },
  "passage-iri-search": {
    campus:"v-78",floor:2,full:true,mobile:true,query:"ИРИ",emptyBefore:true,
  },
  "passage-a-v-route": {
    campus:"v-78",floor:2, from:"v-78--floor-2--9yb",to:"v-78-passage-a-v", full:true,mobile:true,details:true, showLast:true, wingLevels:"А·2 → В·3",
  },
  "passage-a-d-reverse": {
    campus:"v-78",floor:2, from:"v-78-passage-a-d",to:"v-78--floor-2--9yb", full:true,mobile:true,details:true,wingLevels:"Д·3 → А·2",
  },
  "passage-a-b-g": {
    campus:"v-78", floor:2, from:"v-78-passage-a-b", to:"v-78-passage-a-g", full:true,mobile:true,details:true,wingLevels:"Б·3 → А·2 → Г·3",
  },
  "b-radio-guide": {
    campus:"v-78", floor:1, query:"Музей радио", mobile:true, full:true, emptyBefore:true,
    checkGuide:"холла ИРИ", survey:"Спираль",
  },
  "b-radio-hall": {
    campus:"v-78", floor:1, query:"Выставка истории радио", mobile:true, full:true, emptyBefore:true,
    checkGuide:"белая стеклянная", followGuide:"v-78-floor2",
  },
  "i2-museum-guide": {
    campus:"v-78", floor:1, query:"Музей РТУ МИРЭА", mobile:true, full:true, emptyBefore:true,
    checkGuide:"бордовой двери", survey:"Знамёна",
  },
  "i2-museum-show": {
    campus:"v-78", floor:1, query:"Музей", mobile:true, full:true, emptyBefore:true,
    checkGuide:"Номер двери", followGuide:"v-78-floor2",
  },
  "i-centre-street": {
    campus: "v-78", floor: 2, from: "v-78--floor-2--9yb", to:"v-78--floor-1--6hc",
    mobile: true, full: true, details: true, backChoice: "По улице", showLast: true,
  },
  "i-centre-library": {
    campus: "v-78", floor: 2, from: "v-78--floor-2--9yb", to:"v-78--floor-1--6hc",
    mobile: true, full: true, details: true, backChoice: "Через библиотеку", showLast: true,
  },
  "i-centre-search": {
    campus:"v-78", floor:1, query:"Ситуационный центр", mobile:true, full:true,emptyBefore:true,
  },
  "i-centre-card": {
    campus:"v-78", floor:1, room:"v-78--floor-1--6hc", mobile:true, full:true,
  },
  "st-322-pair": {
    campus: "s-20", floor: 3, query: "322.1", mobile: true, full: true, emptyBefore: true,
    checkGuide: "двумя дверями", survey:"Ряды",
  },
  "st-sun-rooms": {
    campus: "s-20", floor: 4, query: "Sun", mobile: true, full: true, emptyBefore: true,
    checkGuide: "границе с 457", survey:"Общий",
  },
  "mp-printer-spools": kGo([-34.49, 1.11, 3.456], [2.4, 1.29, -1.32], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-extruder-control": kGo([-31.46, 1.299, 51.181], [1.681, 1.606, 3.064], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-print-plan": kGo([-33.575, 0, 3.745], null, {
    campus: "mp-1",
    floor: 1,
    plan: 9.5,
  }),
  "mp-testing-plan": kGo([32.228, 0, -14.692], null, {
    campus: "mp-1",
    floor: 1,
    plan: 16,
  }),
  "mp-rubber-plan": kGo([32.228, 0, -29.312], null, {
    campus: "mp-1",
    floor: 1,
    plan: 27,
  }),
  "mp-153-plan": kGo([31.26, 0, -18.201], null, {
    campus: "mp-1",
    floor: 1,
    plan: 21,
    labels: true,
  }),
  "mp-154-phone": kMobile(
    "mp-1-floor1--room--5de407f74b904bde",
    "mp-1-floor1--room--ef57f8334b2946c7",
    { campus: "mp-1", floor: 1, showLast: true },
  ),
  "mp-154-search": kGo([31.26, 0, -18.201], null, {
    campus: "mp-1",
    floor: 1,
    full: true,
    mobile: true,
    query: "Вулканизация",
  }),
  "mp-lecture-all": kGo([17.266, 2, -29.65], [8.65, 22.7, 22.9], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-stage-all": kGo([17.266, 2.2, -34.2], [1, 3.54, 16.9], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-deck": kGo([17.266, 2.2, -27.1], [-1.2, 0.048, -15.1], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-drop": kGo([10.29, 1.005, -27.6], [0.51, 0.977, -5.24], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-amphi-plan": kGo([17.26, 0.15, -29.62], null, {
    campus: "mp-1",
    floor: 2,
    plan: 25,
    labels: true,
  }),
  "mp-white-all": kGo([-16.97, 2.45, -34], [-2.2, 3.62, 17.4], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-amphi-phone": kMobile(
    "mp-1-floor2--room--518fb2e63c4f9e26",
    "mp-1-floor2--room--f4ee31029414545a",
    { campus: "mp-1", floor: 2, showLast: true },
  ),
  "mp-154-turn": kMobile(
    "mp-1-main-entrance",
    "mp-1-floor1--room--ef57f8334b2946c7",
    { campus: "mp-1", floor: 1, focusCue: "слева — А-110", visibleNumber:"А-110" },
  ),
  "mp-004-return": kMobile(
    "mp-1-floor0--room--bbed74e69e46b9a9",
    "mp-1-main-entrance",
    { campus: "mp-1", floor: 0, focusCue: "справа — Б-001", visibleNumber:"Б-001" },
  ),
  "mp-61-approach": kMobile(
    "mp-1-main-entrance",
    "mp-1-floor2--room--518fb2e63c4f9e26",
    { campus: "mp-1", floor: 2, showLast: true },
  ),
  "mp-lecture": kGo([17.266, 2, -30], [6.5, 15, 16], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-stage": kGo([17.266, 2.4, -35.6], [2.5, 2.6, 14], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-desks": kGo([17.266, 2.3, -25.5], [0, -0.25, -12.5], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-hall-plan": kGo([17.26, 0.15, -29], null, {
    campus: "mp-1",
    floor: 2,
    plan: 21,
    labels: true,
  }),
  "mp-white": kGo([-16.97, 2.45, -36], [-2.2, 2.62, 14.4], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-crossing": kGo([17.266, 1.26, -30.31], [-7.36, 0.98, -0.31], {
    campus: "mp-1",
    floor: 2,
  }),
  "mp-passage-ab": kMobile(
    "mp-1-main-entrance",
    "mp-1-floor4--room--9437c6ef5daab74a",
    { campus: "mp-1", floor: 1, focusCue: "в корпус Б по цоколю" },
  ),
  "mp-passage-ba": kMobile(
    "mp-1-floor4--room--9437c6ef5daab74a",
    "mp-1-main-entrance",
    { campus: "mp-1", floor: 4, focusCue: "в корпус А по цоколю" },
  ),
  "mp-gallery-walk": kMobile(
    "mp-1-floor2--room--d3042358c88a2408",
    "mp-1-floor2--room--3cc62f07e92acb63",
    { campus: "mp-1", floor: 2, showLast: true },
  ),
  "mp-gallery-open": kGo([-0.33, 0.24, -30.1], [12.15, 32.76, 19.86], {
    campus: "mp-1",
    floor: 2,
    from: "mp-1-floor2--room--d3042358c88a2408",
    to: "mp-1-floor2--room--3cc62f07e92acb63",
  }),
  "mp-passage-first": kMobile(
    "mp-1-main-entrance",
    "mp-1-floor4--room--9437c6ef5daab74a",
    { campus: "mp-1", floor: 1, details: false },
  ),
  "mp-steps-3": kGo([-17, 0.23, -39.81], null, {
    campus: "mp-1",
    floor: 3,
    plan: 25,
    from: "mp-1-floor3--room--39e0600975d981f8",
    to: "mp-1-floor3--room--c901c6fc8b6f8679",
    labels: true,
  }),
  ...pirogovskayaStairCases(),
  "mp-private-green": kMobile(
    "mp-1-floor4--room--dc62acf8ef70cd6a",
    "mp-1-floor4--room--9c1a715178c3094b",
    { campus: "mp-1", floor: 4, showLast: true },
  ),
  "mp-private-small": kMobile(
    "mp-1-floor4--room--f47a20e4d3543075",
    "mp-1-floor4--room--63a5d70a4ae3e06c",
    { campus: "mp-1", floor: 4, details: false },
  ),
  "mp-private-pocket": kMobile(
    "mp-1-floor3--room--7126bae14f2b0b6c",
    "mp-1-floor3--room--c901c6fc8b6f8679",
    { campus: "mp-1", floor: 3, showLast: true },
  ),
  "mp-private-stair": kMobile(
    "mp-1-floor3--room--5515a3622581a939",
    "mp-1-floor3--room--c901c6fc8b6f8679",
    { campus: "mp-1", floor: 3, details: false },
  ),
  "mp-private-notice": kMobile(
    "mp-1-floor3--room--39e0600975d981f8",
    "mp-1-floor3--room--c901c6fc8b6f8679",
    { campus: "mp-1", floor: 3, details: false, full: true },
  ),
  "mp-walk-only": kMobile(
    "mp-1-floor2--room--d3042358c88a2408",
    "mp-1-floor2--room--3cc62f07e92acb63",
    { campus: "mp-1", floor: 2, details: false, full: true },
  ),
  "mp-5-5": kMobile(
    "mp-1-floor5--room--59e0d098645debb7",
    "mp-1-floor5--room--eb8ac4c0e134f125",
    { campus: "mp-1", floor: 5, showLast: true },
  ),
  "mp-stay-2d": kGo([-2, 0.01, -27], null, {
    campus: "mp-1",
    floor: 2,
    plan: 58,
    from: "mp-1-floor2--room--d3042358c88a2408",
    to: "mp-1-floor2--room--3cc62f07e92acb63",
    labels: true,
  }),
  "mp-a006-turn": kGo([1.745, 0.741, 1.044], [4.27, 5.04, -0.94], {
    campus: "mp-1",
    floor: 0,
  }),
  "mp-b012-end": kGo([-34.82, 0.81, 7.3], [1.84, 5.69, 6.65], {
    campus: "mp-1",
    floor: 0,
  }),
  "mp-two-a": kMobile(
    "mp-1-floor4--room--fa32e40c1935048a",
    "mp-1-floor4--room--4627d735c69ef87e",
    { campus: "mp-1", floor: 4, showLast: true },
  ),
  "mp-two-b": kMobile(
    "mp-1-floor4--room--dc62acf8ef70cd6a",
    "mp-1-floor4--room--4627d735c69ef87e",
    { campus: "mp-1", floor: 4, showLast: true },
  ),
  "mp-a456-marks": kGo([27.723, 0.851, -18.561], [-2.2, 5.47, 5.68], {
    campus: "mp-1",
    floor: 4,
    from: "mp-1-floor4--room--fa32e40c1935048a",
    to: "mp-1-floor4--room--4627d735c69ef87e",
  }),
  "mp-a113-plan": kGo([27, 0, -43.1], null, {
    campus: "mp-1",
    floor: 1,
    plan: 9,
    labels: true,
    from: "mp-1-floor1--room--3609336d746e62e4",
    to: "mp-1-floor1--room--3f7b8b09b7880040",
  }),
  "mp-a110-marks": kGo([12.55, 0.737, -40.63], [2.107, 5.43, 5.471], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-a006": kGo([-5, 1, 6], [7, 20.56, 13.16], { campus: "mp-1", floor: 0 }),
  "mp-b004a": kGo([-37.5, 0.8, 50.4], [6, 16.56, 10.43], {
    campus: "mp-1",
    floor: 0,
  }),
  "mp-a456": kGo([31.1, 0.71, -31.12], [13.2, 29.52, 10.83], {
    campus: "mp-1",
    floor: 4,
  }),
  "mp-a510": kGo([54, 0.95, -45], [16, 38.44, 26.67], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-a521": kGo([-31.55, 0, -52.55], null, {
    campus: "mp-1",
    floor: 5,
    plan: 16.5,
    labels: true,
  }),
  "mp-a456-plan": kGo([31.34, 0, -30.6], null, {
    campus: "mp-1",
    floor: 4,
    plan: 23,
    labels: true,
  }),
  "mp-a505": kGo([31.23, 0.7, -30.11], [14.5, 29.72, 10.53], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-a166": kGo([-29.5, 0.5, -30.17], [8, 27, 19], {
    campus: "mp-1",
    floor: 1,
  }),
  "mp-a035": kGo([59.6, 0.57, -41.24], [4.5, 18.3, 9], {
    campus: "mp-1",
    floor: 0,
  }),
  "mp-path": kGo([-15.72, 0.38, 4.4], null, {
    campus: "mp-1",
    floor: 0,
    plan: 33,
    labels: true,
    from: "mp-1-floor0--room--cbf77ce804ecdf4a",
    to: "mp-1-floor0--room--951f6acb4cbab4fa",
  }),
  "mp-path-ab": kMobile(
    "mp-1-floor0--room--cbf77ce804ecdf4a",
    "mp-1-floor0--room--951f6acb4cbab4fa",
    { campus: "mp-1", floor: 0, showLast: true },
  ),
  "mp-path-ba": kMobile(
    "mp-1-floor0--room--951f6acb4cbab4fa",
    "mp-1-floor0--room--cbf77ce804ecdf4a",
    { campus: "mp-1", floor: 0, showLast: true },
  ),
  "mp-end": kGo([-36.103, 1.22, 7.99], [0.052, 1.97, 4.657], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-end-504": kGo([-36.24, 1.31, 46.09], [-0.61, 2.218, -4.859], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-502": kGo([-29.93, 0.84, 29.24], [11.3, 25.17, 13], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-502-board": kGo([-29.83, 1.19, 21.98], [-3.13, 7.61, 10.153], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-502-windows": kGo([-33.39, 1.32, 27.7], [12.245, 9.663, -5.052], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-signs": kGo([-36, 0.15, 26.8], null, {
    campus: "mp-1",
    floor: 5,
    plan: 21,
    labels: true,
  }),
  "mp-museum-low-plan": kGo([-36.2, 0.1, 41], null, {
    campus: "mp-1",
    floor: 5,
    plan: 16,
    labels: true,
  }),
  "mp-museum-up-plan": kGo([-36.2, 0.1, 12.7], null, {
    campus: "mp-1",
    floor: 5,
    plan: 17,
    labels: true,
  }),
  "mp-museum-case": kGo([-35.52, 0.98, 28.42], [-12.6, 14.4, 8.48], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-museum-signs": kGo([-36.2, 0.93, 26.5], [11.884, 13.2, -4.58], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-museum-navigation": kMobile(
    "mp-1-floor5--room--c2b34a2617a614e5",
    "mp-1-floor5--room--86bd0fed3ac5843c",
    { campus: "mp-1", floor: 5, showLast: true },
  ),
  "mp-museum-509": kMobile(
    "mp-1-floor5--room--62d334de00bf76e8",
    "mp-1-floor5--room--70c4c3b941ec5400",
    { campus: "mp-1", floor: 5 },
  ),
  "mp-503-pair": kMobile(
    "mp-1-floor5-sign-b503",
    "mp-1-floor5--room--31acdda771f4ae6a",
    { campus: "mp-1", floor: 5, details: false },
  ),
  "mp-512-pair": kMobile(
    "mp-1-floor5--room--c2b34a2617a614e5",
    "mp-1-floor5-sign-b512",
    { campus: "mp-1", floor: 5, details: false },
  ),
  "mp-512-route": kMobile("mp-1-main-entrance", "mp-1-floor5-sign-b512", {
    campus: "mp-1",
    floor: 1,
    showLast: true,
  }),
  "mp-museum-search": {
    campus: "mp-1",
    floor: 5,
    query: "музей войск связи",
    emptyBefore: true,
    full: true,
    mobile: true,
  },
  "mp-512-search": {
    campus: "mp-1",
    floor: 5,
    query: "Б-512",
    emptyBefore: true,
    full: true,
    mobile: true,
  },
  "mp-locked": kMobile(
    "mp-1-floor4--room--8c7ead5f99cdbe90",
    "mp-1-floor5--room--c7759e640be75ffc",
    { campus: "mp-1", floor: 4, showLast: true },
  ),
  "mp-locked-back": kMobile(
    "mp-1-floor5--room--86bd0fed3ac5843c",
    "mp-1-floor4--room--8c7ead5f99cdbe90",
    { campus: "mp-1", floor: 5 },
  ),
  "mp-museum-up": kGo([-35.716, 0.89, 10.674], [-6.775, 9.43, 6.385], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-museum-low": kGo([-35.6, 0.89, 43.674], [-7.239, 9.54, -6.387], {
    campus: "mp-1",
    floor: 5,
  }),
  "mp-locked-plan": kGo([-36, 0.15, 36.16], null, {
    campus: "mp-1",
    floor: 5,
    plan: 23,
    from: "mp-1-floor5--room--86bd0fed3ac5843c",
    to: "mp-1-floor4--room--8c7ead5f99cdbe90",
  }),
  "s20-418-turn": kGo([-28.478, 0.1, -55.928], null, {
    campus: "s-20",
    floor: 4,
    plan: 9,
    from: "s-20--floor-3--3ct",
    to: "s-20--floor-3--3bu",
  }),
  "s20-242": kGo([46.732, 0.83, -45.22], [-7.45, 12.327, 5.934], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-244": kGo([46.847, 0.88, -39.283], [-5.112, 12.824, -5.42], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-266a": kGo([51.933, 0.74, 67.1], [4.121, 11.971, 6.53], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-358": kGo([46.58, 0.87, 38.67], [6.895, 12.055, 3.98], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-418": kGo([-31.058, 0.89, -51.267], [3.315, 9.752, 5.882], {
    campus: "s-20",
    floor: 4,
  }),
  "s20-242-plan": kGo([48.461, 0.1, -42.802], null, {
    campus: "s-20",
    floor: 2,
    plan: 20,
    from: "s-20--floor-1--1xt",
    to: "s-20--floor-1--1y3",
  }),
  "s20-418-mobile": kMobile("s-20--floor-0--11j", "s-20--floor-3--3bu", {
    campus: "s-20",
    floor: 4,
    showLast: true,
  }),
  "s20-112": kGo([-45.712, 0.83, -27.45], [6.1, 10.6, 4.85], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-114": kGo([-45.62, 0.89, -32.57], [6.1, 10.3, -4.25], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-112-plan": kGo([-47.36, 0.1, -29.94], null, {
    campus: "s-20",
    floor: 1,
    plan: 18,
    from: "s-20--floor-0--14r",
    to: "s-20--floor-0--14p",
  }),
  "s20-114-mobile": kMobile("s-20--floor-0--11j", "s-20--floor-0--14p", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-111-mobile": kMobile("s-20--floor-0--11j", "s-20--floor-0--13y", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-333a-go": kMobile("s-20--floor-0--11j", "s-20--floor-2--2vs", {
    campus: "s-20",
    floor: 3,
    showLast: true,
  }),
  "s20-333a-back": kMobile("s-20--floor-2--2vs", "s-20--floor-0--11j", {
    campus: "s-20",
    floor: 3,
  }),
  "s20-329": kGo([-40.35, 0.72, -62.51], [-4.16, 9.79, -10.03], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-331": kGo([-32.61, 0.71, -62.57], [6.39, 10.36, 8.65], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-333": kGo([-24.78, 0.65, -62.62], [-8.26, 9.66, -6.69], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-333-side": kGo([-22.28, 1.08, -62.303], [-6.5, 2.1, 1.52], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-329-row": kGo([-32.466, 0.65, -60.8], null, {
    campus: "s-20",
    floor: 3,
    plan: 26.4,
    from: "s-20--floor-2--2v8",
    to: "s-20--floor-2--2tb",
  }),
  "s20-329-route": kMobile("s-20--floor-2--2v8", "s-20--floor-2--2tb", {
    campus: "s-20",
    floor: 3,
    showLast: true,
  }),
  "s20-399": kGo([24.565, 0.91, 67.02], [2.5, 8, 7.9], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-399-aisle": kGo([24.551, 0.674, 66.753], [-3.14, 8, -7.55], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-399-door": kGo([24.586, 0.4, 63.84], null, {
    campus: "s-20",
    floor: 3,
    plan: 9,
    from: "s-20--floor-2--2w5",
    to: "s-20--floor-2--2wh",
  }),
  "s20-399-route": kMobile("s-20--floor-2--2w5", "s-20--floor-2--2wh", {
    campus: "s-20",
    floor: 3,
    showLast: true,
  }),
  "st-platforms-detail": kGo([47.25, 1.1, -15.197], [4, 3.8, 3], {
    campus: "s-20",
    floor: 2,
  }),
  "st-platforms-close": kGo([47.2, 0, -15.2], null, {
    campus: "s-20",
    floor: 2,
    plan: 12.3,
  }),
  "st-classes-close": kGo([24, 0, 66.96], null, {
    campus: "s-20",
    floor: 2,
    plan: 18.7,
  }),
  "st-instruments-close": kGo([-45.676, 0, -29.66], null, {
    campus: "s-20",
    floor: 1,
    plan: 15.1,
  }),
  "st-labs-close": kGo([49.5, 0, 66.27], null, {
    campus: "s-20",
    floor: 1,
    plan: 19.1,
  }),
  "st-electronics-close": kGo([-32.6432, 0, -62.59], null, {
    campus: "s-20",
    floor: 3,
    plan: 19.3,
  }),
  "st-forensic-close": kGo([24.58, 0, 68.39], null, {
    campus: "s-20",
    floor: 3,
    plan: 10.6,
  }),
  "st-materials-close": kGo([46.8, 0, -42.25], null, {
    campus: "s-20",
    floor: 2,
    plan: 15.2,
  }),
  "st-materials-top": kGo([-31.04, 0, -51.38], null, {
    campus: "s-20",
    floor: 4,
    plan: 10.2,
  }),
  "altair-101-yellow": kGo([-85.666, 1.235, -5.121], [3.869, 1.234, -1.677], {
    floor: 1,
  }),
  "altair-101-rings": kGo([-77.61, 1.024, -4.981], [2.942, 1.603, -2.536], {
    floor: 1,
  }),
  "altair-101-dual": kGo([-79.86, 0.817, -5.018], [5.439, 15.383, 5.493], {
    floor: 1,
  }),
  "altair-101-harness": kGo([-85.54, 1.016, -2.712], [4.859, 1.203, -2.245], {
    floor: 1,
  }),
  "altair-101-fence": kGo([-74.25, 0.841, -5.22], [-4.196, 1.683, 2.013], {
    floor: 1,
  }),
  "altair-101-close": kGo([-79.86, 0, -5.018], null, {
    floor: 1,
    plan: 15.7,
  }),
  "altair-109-scope": kGo([-67.54, 0, -15.8], null, {
    floor: 1,
    plan: 10.7,
  }),
  "altair-programming-close": kGo([-87.07, 0, -17.07], null, {
    floor: 1,
    plan: 11.5,
  }),
  "altair-electronics-close": kGo([-92.9, 0, -1.719], null, {
    floor: 1,
    plan: 10.53,
  }),
  "altair-200-seats": kGo([-79.87, 0, -4], null, {
    floor: 2,
    plan: 16.2,
  }),
  "altair-207-lecture": kGo([-91.79, 0, 6.45], null, {
    floor: 2,
    plan: 11.2,
  }),
  "altair-206-islands": kGo([-66.966, 0, -2.47], null, {
    floor: 2,
    plan: 9.5,
  }),
  "o-101-islands": kGo([-42.98, 0, 52.07], null, {
    floor: 1,
    plan: 11.34,
  }),
  "o-203-scales": kGo([-49.148, 0, 52.81], null, {
    floor: 2,
    plan: 6.9,
  }),
  "o-204-benches": kGo([-56.665, 0, 52.88], null, {
    floor: 2,
    plan: 13.56,
  }),
  "o-225-monitors": kGo([-62.8, 0, 43.92], null, {
    floor: 2,
    plan: 12.56,
  }),
  "o-511-pc": kGo([-44.96, 0, 44.01], null, {
    floor: 5,
    plan: 6.96,
  }),
  "o-512-pc": kGo([-39.92, 0, 44.09], null, {
    floor: 5,
    plan: 6.96,
  }),
  "o-604-desks": kGo([-49.44, 0, 53.06], null, {
    floor: 6,
    plan: 7.66,
  }),
  "o-607-sinks": kGo([-48.13, 0, 44.06], null, {
    floor: 6,
    plan: 11.55,
  }),
  "k-112-close": kGo([-8.23, 0, 4.16], null, {
    floor: 1,
    plan: 8.87,
  }),
  "k-113-close": kGo([12.78, 0, 4.19], null, {
    floor: 1,
    plan: 8.87,
  }),
  "t-119-scope": kGo([73.64, 0, 12.827], null, {
    floor: 1,
    plan: 13.97,
  }),
  "t-216-sink": kGo([97.788, 0, 5.147], null, {
    floor: 2,
    plan: 6.5,
  }),
  "t-228-sink": kGo([97.791, 0, 13.417], null, {
    floor: 2,
    plan: 6.5,
  }),
  "t-310-close": kGo([88.131, 0, 4.96], null, {
    floor: 3,
    plan: 5.98,
  }),
  "c-227a-close": kGo([-14.513, 0, -11.89], null, {
    floor: 2,
    plan: 12.2,
  }),
  "v78-313-desks": kGo([222.72, 0, 17.41], null, {
    floor: 2,
    plan: 13.9,
    campus: "v-78",
  }),
  "v78-302-pc": kGo([9.92, 0, -74.7], null, {
    floor: 2,
    plan: 12.39,
    campus: "v-78",
  }),
  "v78-322a-pc": kGo([-31.21, 0, -59.61], null, {
    floor: 2,
    plan: 10.6,
    campus: "v-78",
  }),
  "v78-322b-lab": kGo([-23.44, 0, -66.1], null, {
    floor: 2,
    plan: 11.34,
    campus: "v-78",
  }),
  "v78-322v-desks": kGo([-14.28, 0, -65.91], null, {
    floor: 2,
    plan: 14.22,
    campus: "v-78",
  }),
  "v78-316-laser": kGo([89.96, 0, -25.29], null, {
    floor: 2,
    plan: 10.22,
    campus: "v-78",
  }),
  "vk-422-top": kGo([39.8, 0, -8.22], null, {
    floor: 4,
    plan: 10.1,
    campus: "v-78",
  }),
  "vk-422-room": kGo([39.77, 0.67, -8.15], [-1.44, 8.3, -4.18], {
    floor: 4,
    campus: "v-78",
  }),
  "vk-423-top": kGo([55.96, 0, -8.44], null, {
    floor: 4,
    plan: 10.5,
    campus: "v-78",
  }),
  "vk-423-room": kGo([55.96, 0.68, -8.44], [1.23, 8.85, 4.42], {
    floor: 4,
    campus: "v-78",
  }),
  "mp-oak-centre": kGo([17.26, 1.52, -36.3], [0.711, 1.77, -2.16], {
    floor: 2,
    campus: "mp-1",
  }),
  "mp-oak-console": kGo([17.26, 1.52, -36.3], [-2.15, 3.98, 7.67], {
    floor: 2,
    campus: "mp-1",
  }),
  "mp-oak-close": kGo([17.26, 0.1, -29.62], null, {
    floor: 2,
    plan: 22.7,
    campus: "mp-1",
  }),
  "mp-white-close": kGo([-16.97, 0.1, -29.62], null, {
    floor: 2,
    plan: 22.7,
    campus: "mp-1",
  }),
  "mp-red-rail": kGo([34.41, 1.103, -21.75], [0.56, 0.65, -2.61], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-frame": kGo([31.47, 1.102, -21.77], [1.35, 0.72, -2.53], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-press-dial": kGo([28.93, 1.13, -27.65], [1.946, 0.58, -0.695], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-press-screen": kGo([28.99, 1.092, -24.48], [2.14, 0.83, -1.45], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-island": kGo([32.21, 1.107, -29.211], [2.91, 1.47, 1.73], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-tools-plan": kGo([32.2, 0, -28.43], null, {
    floor: 1,
    plan: 19.5,
    campus: "mp-1",
  }),
  "mp-blue-panel": kGo([28.52, 1.14, -35.61], [3.32, 1.168, 0.614], {
    floor: 1,
    campus: "mp-1",
  }),
  "mp-furnace": kGo([28.56, 1.123, -30.23], [2.65, 0.855, -1.512], {
    floor: 1,
    campus: "mp-1",
  }),
  "i-centre-plan": kGo([-51.284, 0, 73.828], null, {
    floor: 1,
    plan: 14.8,
    campus: "v-78",
  }),
  "i-centre-whole": kGo([-51.284, 1, 73.828], [5.104, 14.2, 15.2], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-gallery": kGo([-55.49, 0.984, 77.941], [-1.661, 2.453, -4.58], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-table": kGo([-51.563, 0.983, 72.072], [1.874, 2.884, 5.206], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-entry": kGo([-55.08, 1.016, 70.54], [-1.04, 3.98, 5.255], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-wall": kGo([-46.049, 0.811, 71.989], [-4.681, 2.581, 1.93], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-wide": kGo([-51.284, 1, 73.828], [7, 20.2, 21.5], {
    floor: 1,
    campus: "v-78",
  }),
  "i-centre-top": kGo([-51.284, 0, 73.828], null, {
    floor: 1,
    plan: 20.8,
    campus: "v-78",
  }),
  "geo-217": kGo([179.637, 0.76, -42.994], [-11.039, 16, -4.811], {
    floor: 1,
    campus: "v-78",
  }),
  "geo-217-plan": kGo([179.002, 0.45, -42.682], null, {
    floor: 1,
    plan: 23,
    campus: "v-78",
  }),
  "geo-217-entrance": kGo([171.636, 1.1, -40.899], [4.427, 2.21, 0.027], {
    floor: 1,
    campus: "v-78",
  }),
  "geo-217-seats": kGo([176.024, 1.1, -42.063], [-3.97, 1.66, 0.646], {
    floor: 1,
    campus: "v-78",
  }),
  "geo-217-net": kGo([182.058, 0.87, -35.611], [-0.682, 4.7, -4.704], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-202-plan": kGo([192.222, 0.51, -7.968], null, {
    floor: 1,
    plan: 12.5,
    campus: "v-78",
  }),
  "radio-202": kGo([193.031, 0.77, -8.326], [-3.642, 5.94, 3.364], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-202-detail": kGo([191.355, 1.016, -7.968], [-1.445, 1.29, 2.469], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-210-plan": kGo([152.613, 0.57, -0.504], null, {
    floor: 1,
    plan: 15.2,
    campus: "v-78",
  }),
  "radio-210": kGo([152.977, 0.69, -0.394], [4.13, 10, -6.084], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-210-detail": kGo([155.522, 1.05, 1.249], [-0.695, 1.586, -3.074], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-215-plan": kGo([159.7, 0.61, -30.743], null, {
    floor: 1,
    plan: 13.4,
    campus: "v-78",
  }),
  "radio-215": kGo([159.711, 0.64, -30.993], [6.944, 7.61, -0.521], {
    floor: 1,
    campus: "v-78",
  }),
  "radio-215-detail": kGo([158.187, 1.1, -30.39], [2.007, 1.835, 2.906], {
    floor: 1,
    campus: "v-78",
  }),
  "assembly-412": kGo([165.84, 0.93, 4.087], [2.43, 6.52, -6.95], {
    floor: 3,
    campus: "v-78",
  }),
  "assembly-412-row": kGo([166.32, 1.271, 3.456], [1.465, 0.41, -2.681], {
    floor: 3,
    campus: "v-78",
  }),
  "assembly-412-benches": kGo([165.08, 1.15, 5.975], [0.44, 1.534, -3.15], {
    floor: 3,
    campus: "v-78",
  }),
  "assembly-412-plan": kGo([165.834, 0.181, 4.027], null, {
    floor: 3,
    plan: 12.31,
    campus: "v-78",
  }),
  "g210-full": kGo([4.804, 0.874, -25.265], [5.06, 10.1, 11.624], {
    floor: 1,
    campus: "v-78",
  }),
  "g210-field": kGo([4.68, 1.15, -24.647], [3.77, 0.688, -1.37], {
    floor: 1,
    campus: "v-78",
  }),
  "g210-plan": kGo([4.806, 0.11, -25.267], null, {
    floor: 1,
    plan: 15.45,
    campus: "v-78",
  }),
  "g424-full": kGo([-31.55, 1.016, -59.712], [5.416, 10.34, 11.147], {
    floor: 3,
    campus: "v-78",
  }),
  "g424-aisle": kGo([-32.995, 1.08, -59.68], [-1.59, 0.608, -4.21], {
    floor: 3,
    campus: "v-78",
  }),
  "g424-lab-plan": kGo([-31.55, 0.14, -59.718], null, {
    floor: 3,
    plan: 15.7,
    campus: "v-78",
  }),
  "g201-center": kGo([-7.969, 0.847, -66.931], [12.707, 26.28, 25.685], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-plan": kGo([-7.969, 0.139, -66.931], null, {
    floor: 1,
    plan: 32.8,
    campus: "v-78",
  }),
  "g201-gallery": kGo([-1.824, 0.913, -64.717], [5.07, 1.128, -1.152], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-line": kGo([-17.27, 1.093, -63.85], [5.247, 2.38, -1.466], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-delta": kGo([-7.961, 1.235, -60.909], [-3.393, 1.042, -2.738], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-control": kGo([-9.245, 1.061, -69.435], [3.432, 4.71, 4.554], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-sensors": kGo([-1.204, 1.044, -71.687], [4.73, 6.983, 5.934], {
    floor: 1,
    campus: "v-78",
  }),
  "g201-origin": kGo([-0.984, 0.223, -64.681], null, {
    floor: 1,
    plan: 16.65,
    campus: "v-78",
    from: "v-78--floor-1--6eh",
    to: "v-78--floor-1--6ef",
  }),
  "g201-to-control": kGo([-0.984, 0.223, -64.681], null, {
    floor: 1,
    plan: 14.418,
    campus: "v-78",
    from: "v-78--floor-1--6dt",
    to: "v-78--floor-1--6eo",
  }),
  "s20-vr-plan": kGo([51, 0.526, -14.327], null, {
    campus: "s-20",
    floor: 2,
    plan: 19,
    from: "s-20--floor-1--1x5",
    to: "s-20--floor-1--204",
  }),
  "s20-vr-glass": kGo([47.25, 1.123, -15.197], [9.827, 10.031, 1.15], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-vr-hall": kGo([49.942, 0.91, -15.278], [10.749, 8.558, 3.911], {
    campus: "s-20",
    floor: 2,
    from: "s-20--floor-1--1x7",
    to: "s-20--floor-1--204",
  }),
  "s20-vr-tower": kGo([47.21, 1.127, -15.197], [6.71, 7.355, -5.911], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-vr-door": kGo([47.432, 1.099, -15.472], [-7.414, 8.541, -5.34], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-vr-nav": kMobile("s-20--floor-0--11j", "s-20--floor-1--204", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-vr-250": kMobile("s-20--floor-0--11j", "s-20--floor-1--1zv", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-6-hall": kGo([29.203, 0.853, 62.552], [-6.58, 7.17, 0.23], {
    campus: "s-20",
    floor: 2,
    from: "s-20--floor-1--1xu",
    to: "s-20--floor-1--1zt",
  }),
  "s20-9-window": kGo([19.132, 0.985, 66.883], [-4.164, 7.146, -5.192], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-6-door": kGo([29.64, 0.886, 66.945], [1.22, 7.51, -7.76], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-6-back": kGo([29.64, 0.969, 66.993], [-1.28, 7.74, 7.986], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-9-rig": kGo([19.122, 1.108, 67.087], [5.49, 6.422, 4.412], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-9-front": kGo([19.137, 1.142, 66.977], [0.95, 6.01, -8.637], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-13-rack": kGo([29.281, 0.922, 58.734], [1.11, 6.441, 7.023], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-13-side": kGo([29.202, 0.962, 58.551], [-1.132, 7.043, -7.431], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-6-plan": kGo([29.11, 0.85, 62.502], null, {
    campus: "s-20",
    floor: 2,
    plan: 20,
    from: "s-20--floor-1--1xu",
    to: "s-20--floor-1--1zt",
  }),
  "s20-6-old": kMobile("s-20--floor-0--11j", "s-20--floor-1--209", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-13-mobile": kMobile("s-20--floor-1--20j", "s-20--floor-1--1xu", {
    campus: "s-20",
    floor: 2,
    showLast: true,
  }),
  "st-185-filament": kGo([45.72, 1.169, -31.831], [1.052, 1.627, 4.084], {
    campus:"s-20", floor:1,
  }),
  "st-185-presses": kGo([45.576, 1.36, -40.399], [1.172, 2.26, 4.704], {
    campus:"s-20", floor:1,
  }),
  "st-185-cutter": kGo([47.379, 1.063, -43.151], [-1.714, 2.803, 3.071], {
    campus:"s-20", floor:1,
  }),
  "st-185-machines": kGo([45.88, 0, -33.913], null, {
    campus:"s-20", floor:1, plan:17.2,
  }),
  "s20-185-glass": kGo([48.506, 1.323, -37.863], [-5.58, 2.44, -1.31], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-distal": kGo([45.652, 1.096, -40.572], [1.658, 5.579, 8.739], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-long": kGo([46.849, 0.829, -31.856], [4.041, 32.031, 26.759], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-pc": kGo([54.566, 0.855, -23.085], [-8.964, 7.521, 2.278], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-door": kGo([49.587, 1.15, -22.466], [-6.674, 4.87, 1.539], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-case": kGo([48.317, 0.544, -31.863], null, {
    campus: "s-20",
    floor: 1,
    plan: 41.5,
  }),
  "s20-185-class": kMobile("s-20--floor-0--11j", "s-20--floor-0--12a", {
    campus:"s-20", details:false, gap:"Подход к 185", printerSection:"classroom",
  }),
  "s20-185-return": kMobile("s-20--floor-0--12a", "s-20--floor-0--11j", {
    campus:"s-20", details:false, gap:"Из зала 185", printerSection:"workbench",
    viewport:{width:320,height:568},
  }),
  "s20-185-walk": kMobile("s-20--floor-0--11j", "s-20--floor-0--12a", {
    campus:"s-20", details:false, gap:"Подход к 185", printerSection:"workbench", mobile:false,
  }),
  "s20-185-mobile": kMobile("s-20--floor-0--11j", "s-20--floor-0--12a", {
    campus: "s-20",
    floor: 1,
    ...(after ? { gap: "Подход к 185", details: false } : { showLast: true }),
  }),
  "s20-vr-query": {
    campus: "s-20",
    floor: 2,
    mobile: true,
    full: true,
    query: "Зал VR",
    emptyBefore: true,
  },
  "s20-13-search": {
    campus: "s-20",
    floor: 2,
    mobile: true,
    full: true,
    query: "Безопасность вычислительных сетей",
    emptyBefore: true,
  },
  "s20-2-search": {
    campus: "s-20",
    floor: 1,
    mobile: true,
    full: true,
    query: "№2",
  },
  "s20-185-search": {
    campus: "s-20",
    floor: 1,
    mobile: true,
    full: true,
    query: "Аддитивные технологии",
    emptyBefore: true,
  },
  "s20-185-room": kGo([45.783, 0.92, -31.28], [2.12, 23.2, 21.03], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-step": kGo([46.14, 1.173, -20.765], [-1.85, 3.8, -6.84], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-section": kGo([48.513, 0.647, -22.81], [0.22, 10.73, -7.88], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-work": kGo([45.72, 1.04, -34.54], [0.62, 8.7, 10.36], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-screen": kGo([53.628, 0.87, -23.042], [6.02, 6.53, 1.49], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-185-plan": kGo([49.213, 0.86, -32.175], null, {
    campus: "s-20",
    floor: 1,
    plan: 15,
  }),
  "s20-lab-steps": kGo([51.957, 1.428, 69.071], [-3.022, 6.734, -10.392], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-lab-middle": kGo([50.776, 0.61, 65.35], [1.317, 16.524, -11.317], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-lab-west": kGo([44.822, 0.452, 65.849], [2.12, 19.04, 13.54], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-lab-east": kGo([56.581, 0.493, 65.252], [2.42, 16.821, -12.452], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-lab-plan": kGo([50.81, 0.1, 64.63], null, {
    campus: "s-20",
    floor: 1,
    plan: 25.65,
  }),
  "s20-lab-entry": kGo([50.384, 0.511, 59.493], [1.8, 11.31, -4.087], {
    ...(!after ? { gap: true, details: false } : {}),
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-0--12v",
  }),
  "s20-lab-mobile": kMobile("s-20--floor-0--11j", "s-20--floor-0--12v", {
    campus: "s-20",
    floor: 1,
    showLast: true,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "s20-188-nav": kMobile("s-20--floor-0--11j", "s-20--floor-0--108", {
    ...(!after ? { gap: true, details: false } : {}),
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-188-hall": kGo([50.56, 0.1, 55.815], null, {
    ...(!after ? { gap: true, details: false } : {}),
    campus: "s-20",
    floor: 1,
    plan: 13.9,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-0--12v",
  }),
  "s20-188-side": kGo([50.4, 0.616, 56.421], [-6.72, 11.57, -7.41], {
    ...(!after ? { gap: true, details: false } : {}),
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-0--10p",
  }),
  "s20-183-side": kGo([50.857, 0.519, -49.035], [5.415, 9.82, 5.96], {
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-0--12y",
  }),
  "s20-200-inner": kGo([-53.488, 0.53, 12.12], [3.507, 7.823, -3.93], {
    campus: "s-20",
    floor: 2,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-1--20p",
  }),
  "s20-231-nav": kMobile("s-20--floor-0--11j", "s-20--floor-1--206", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-432": kMobile("s-20--floor-0--11j", "s-20--floor-3--3dh", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-rector-search": {
    campus: "s-20",
    floor: 3,
    query: "Ректорат",
    emptyBefore: true,
    full: true,
    mobile: true,
  },
  "s20-arch": kGo([-53.196, 1.732, -30.214], [-0.06, 0.141, 5.48], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-rector": kGo([-51.36, 1.659, -39.157], [-4.775, 0.396, 1.339], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-portraits": kGo([-51.25, 1.754, -33.108], [-8.305, 1.325, -0.424], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-gallery": kGo([-53.19, 1.448, -34.378], [7.514, 8.514, -5.17], {
    campus: "s-20",
    floor: 3,
  }),
  "s20-gallery-plan": kGo([-53.31, 0.1, -38.019], null, {
    campus: "s-20",
    floor: 3,
    plan: 16.1,
    from: "s-20--floor-2--2u9",
    to: "s-20--floor-2--2wd",
  }),
  "s20-gallery-walk": kGo([-53.33, 1.15, -36.92], [6.061, 8.82, -4.2], {
    campus: "s-20",
    floor: 3,
    from: "s-20--floor-2--2u9",
    to: "s-20--floor-2--2wd",
  }),
  "s20-312": kMobile("s-20--floor-0--11j", "s-20--floor-2--2wd", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-311": kMobile("s-20--floor-0--11j", "s-20--floor-2--2u9", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-beta-search": {
    campus: "s-20",
    floor: 3,
    query: "бета-лестница",
    emptyBefore: true,
    full: true,
    mobile: true,
  },
  "s20-411": kMobile("s-20--floor-0--11j", "s-20--floor-3--3bp", {
    campus: "s-20",
    floor: 1,
  }),
  "s20-338": kMobile("s-20--floor-0--11j", "s-20--floor-2--2ud", {
    campus: "s-20",
    floor: 1,
  }),
  "s20-311-338": kMobile("s-20--floor-2--2u9", "s-20--floor-2--2ud", {
    campus: "s-20",
    floor: 3,
  }),
  "s20-towers": kGo([-50, 6.5, 10], [21, 13, 16], {
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-3--3bp",
    stack: true,
  }),
  "s20-cross": kGo([-51.4, 1, 6.1], null, {
    campus: "s-20",
    floor: 2,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-2--2u9",
    plan: 10,
  }),
  "s20-beta": kGo([48.72, 0.2, 51.57], null, {
    campus: "s-20",
    floor: 3,
    from: "s-20--floor-2--2sg",
    to: "s-20--floor-3--3cs",
    plan: 16,
  }),
  "s20-327": kGo([-50.56, 0.2, -54.49], null, {
    campus: "s-20",
    floor: 3,
    from: "s-20--floor-2--2u9",
    to: "s-20--floor-2--2ud",
    plan: 14,
  }),
  "s20-wings": kMobile("s-20--floor-3--3cs", "s-20--floor-3--3bp", {
    campus: "s-20",
    floor: 4,
  }),
  "s20-parade-search": {
    campus: "s-20",
    floor: 1,
    query: "парадная лестница",
    emptyBefore: true,
    full: true,
    mobile: true,
  },
  "s20-aisle": kGo([-46.945, 1.235, 10.014], [-7.602, 1.623, -0.012], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-stack": kGo([-53.725, 2.671, 9.33], [8.713, 19.756, 4.36], {
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-1--1zi",
    stack: true,
  }),
  "s20-side": kGo([-49.944, 1.037, 8.925], [5.01, 4.102, 4.232], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-turn": kGo([-49.574, 1.432, 11.734], [8.95, 6.18, -6.216], {
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-1--1zi",
  }),
  "s20-main": kGo([-53.56, 3.126, 10.122], [13.17, 10.01, 3.98], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-upper": kGo([-57.773, -0.54, 6.53], [10.5, 10.97, -4.42], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-landing": kGo([-57.196, -0.442, 6.489], [-8.597, 5.51, -3.245], {
    campus: "s-20",
    floor: 2,
  }),
  "s20-front": kGo([-55.6, 2.51, 10.122], [10.968, 1.816, 0.012], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-entry": kGo([-47.505, 0.521, 12.284], [1.505, 19.559, 8.441], {
    campus: "s-20",
    floor: 1,
  }),
  "s20-202": kGo([-50.027, 0.1, 10.931], null, {
    campus: "s-20",
    floor: 1,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-1--1zi",
    plan: 22.3,
  }),
  "s20-200": kGo([-54.806, 0.1, 6.178], null, {
    campus: "s-20",
    floor: 2,
    from: "s-20--floor-0--11j",
    to: "s-20--floor-1--1yu",
    plan: 19.15,
  }),
  "s20-99": kMobile("s-20--floor-0--11j", "s-20--floor-0--10m", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-up": kMobile("s-20--floor-0--11j", "s-20--floor-1--1zi", {
    campus: "s-20",
    floor: 1,
    showLast: true,
  }),
  "s20-down": kMobile("s-20--floor-1--1yu", "s-20--floor-0--11j", {
    campus: "s-20",
    floor: 2,
    showLast: true,
  }),
  "corner-posts": kGo([-35.58, 0.44, 43.32], [2.608, 3.669, -0.98], {
    floor: 3,
  }),
  "corner-three": kGo([-35.58, 0.22, 43.32], null, { floor: 3, plan: 5.54 }),
  "corner-t217": kGo([42.48, 0.18, 14.231], null, { floor: 2, plan: 3.98 }),
  "analysis-door": kGo([-62.09, 0.77, 44.18], [-3.57, 9.12, -6.99], {
    floor: 2,
    from: "v-86--floor-4--4fb",
    to: "v-86--floor-4--4eo",
  }),
  "analysis-inside": kGo([-59.08, 0.743, 43.89], [4.9, 8.17, 4.27], {
    floor: 2,
  }),
  "analysis-approach": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4eo", {
    showLast: true,
    floor: 1,
  }),
  "analysis-from": kMobile("v-86--floor-4--4eo", "v-86--floor-3--2ni", {
    showLast: false,
    floor: 2,
  }),
  "analysis-plan": kGo([-63.5, 0.23, 44.74], null, {
    floor: 2,
    plan: 17.1,
    from: "v-86--floor-4--4fb",
    to: "v-86--floor-4--4eo",
  }),
  "analysis-hall": kGo([-64.39, 0.6, 44.025], [-1.74, 12.62, -8.13], {
    floor: 2,
  }),
  "analysis-small": kGo([-59.08, 0.646, 44.07], [-2.11, 9.21, -4.51], {
    floor: 2,
  }),
  "analysis-open": kGo([-62.41, 0.63, 44.357], [2.48, 11.74, 7.74], {
    floor: 2,
    from: "v-86--floor-4--4fb",
    to: "v-86--floor-4--4eo",
  }),
  "o511-view": kGo([-45, 0.7, 44], [1.096, 10.798, -6.68], { floor: 5 }),
  "o512-view": kGo([-39.91, 0.7, 44], [-1.75, 11.118, -6.6], { floor: 5 }),
  "pc-plan": kGo([-42.51, 0.22, 45], null, {
    floor: 5,
    plan: 16.5,
    from: "v-86--floor-7--6gv",
    to: "v-86--floor-7--6gf",
  }),
  "pc-route": kMobile("v-86--floor-3--2ni", "v-86--floor-7--6gf", {
    showLast: true,
    floor: 1,
  }),
  "o511-back": kGo([-44.9, 0.61, 44], [-1.99, 8.86, 7.04], { floor: 5 }),
  "o512-back": kGo([-39.91, 0.62, 44], [2.26, 9.18, 7.74], { floor: 5 }),
  "cat-aisles": kGo([-14.48, 0.67, -11.87], [-6.04, 15.92, 3.2], { floor: 2 }),
  "cat-flight": kGo([-14.53, 1.61, -15.32], [1.73, 7.07, 4.69], { floor: 2 }),
  "cat-steps": kGo([-14.25, 1.646, -15.27], [-0.17, 4.88, 6.72], { floor: 2 }),
  "cat-plan": kGo([-15.04, 0.22, -11.83], null, {
    floor: 2,
    plan: 17.2,
    from: "v-86--floor-4--4j4",
    to: "v-86--floor-4--4j7",
  }),
  "cat-route": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4j7", {
    showLast: true,
    floor: 1,
  }),
  "a211-near": {
    campus: "v-78",
    floor: 2,
    center: [128.43, 0.56, 16.18],
    eye: [-1.54, 10.05, -5.64],
  },
  "a2-details": {
    campus: "v-78",
    floor: 2,
    center: [18.733, 0.56, -2.81],
    eye: [-2.85, 13.71, -8.6],
  },
  "a2-cabinet": {
    campus: "v-78",
    floor: 2,
    center: [9.42, 0.84, 0.83],
    eye: [-1.673, 11.413, -6.53],
  },
  "a2-zoom": {
    campus: "v-78",
    floor: 2,
    center: [52, 0.604, -20],
    eye: [-14.9, 325.7, -69.84],
  },
  "a2-study": {
    campus: "v-78",
    floor: 2,
    full: true,
    query: "самостоятельной работы",
    emptyBefore: true,
  },
  "a2-meeting": {
    campus: "v-78",
    floor: 2,
    full: true,
    query: "Переговорная 2",
    emptyBefore: true,
  },
  "t216-overview": kGo([97.79, 0.786, 5.373], [0.823, 10.229, -5.43], {
    floor: 2,
  }),
  "t228-overview": kGo([97.783, 0.76, 13.114], [-1.262, 10.246, 5.825], {
    floor: 2,
  }),
  "t216-window": kGo([97.79, 0.746, 5.264], [-2.116, 7.231, 5.366], {
    floor: 2,
  }),
  "t228-window": kGo([97.753, 0.76, 13.249], [2.233, 7.473, -5.98], {
    floor: 2,
  }),
  "t216-sink": kGo([97.765, 0.793, 5.817], [4.219, 5.671, 3.713], { floor: 2 }),
  "t228-table": kGo([97.857, 0.768, 12.891], [4.853, 6.566, -3.429], {
    floor: 2,
  }),
  "t216-lab": kGo([97.777, 0.78, 5.398], [2.12, 6.42, -5.62], { floor: 2 }),
  "t228-lab": kGo([97.814, 0.78, 13.114], [-1.36, 6.93, 5.93], { floor: 2 }),
  "t216-door": kGo([97.924, 0.892, 6.27], [-1.13, 3.54, -4.59], { floor: 2 }),
  "t228-door": kGo([97.983, 0.88, 11.774], [-0.91, 3.74, 4.81], { floor: 2 }),
  "t-pair-plan": kGo([97.85, 0.133, 9.233], null, {
    floor: 2,
    plan: 21.93,
    from: "v-86--floor-4--4i6",
    to: "v-86--floor-4--4hx",
  }),
  "t216-mobile": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4i6", {
    showLast: true,
    floor: 1,
  }),
  "t228-mobile": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4hx", {
    showLast: true,
    floor: 1,
  }),
  "t-pair-mobile": kMobile("v-86--floor-4--4hx", "v-86--floor-4--4i6", {
    showLast: true,
    floor: 2,
  }),
  "t119-right": kGo([77.405, 0.923, 12.952], [-4.8, 8.52, -6.89], { floor: 1 }),
  "t119-left": kGo([69.684, 0.91, 12.939], [4.12, 8.73, -7.41], { floor: 1 }),
  "t119-back": kMobile("v-86--floor-3--2oq", "v-86--floor-3--2ni", {
    gap: !after,
    floor: 1,
    details: false,
  }),
  "t119-view": kGo([73.56, 0.978, 12.875], [1.14, 20.18, 12.97], { floor: 1 }),
  "t119-plan": kGo([73.68, 0.22, 12.81], null, { floor: 1, plan: 21.75 }),
  "t119-mobile": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2oq", {
    showLast: true,
    floor: 1,
    ...(!after ? { details: false, gap: true } : {}),
  }),
  "physical-pair": kGo([-42.86, 0.169, 48.64], null, {
    floor: 1,
    plan: 24.36,
    from: "v-86--floor-3--2tg",
    to: "v-86--floor-3--2tf",
  }),
  "physical-doors": kGo([-42.78, 0.514, 48.604], [3.35, 18.73, 8.702], {
    floor: 1,
    from: "v-86--floor-3--2tf",
    to: "v-86--floor-3--2tg",
  }),
  "o101-banks": kGo([-42.912, 0.492, 53.174], [1.344, 14.56, 10.407], {
    floor: 1,
  }),
  "o137-banks": kGo([-42.774, 0.503, 44.259], [-1.801, 14.68, -10.327], {
    floor: 1,
  }),
  "o101-hood": kGo([-39.168, 0.784, 51.754], [-0.562, 6.563, 4.944], {
    floor: 1,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2tg",
  }),
  "o137-hood": kGo([-46.66, 0.794, 45.618], [1.062, 6.68, -4.985], {
    floor: 1,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2tf",
  }),
  "o101-ui": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2tg", {
    showLast: true,
    floor: 1,
  }),
  "o137-ui": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2tf", {
    showLast: true,
    floor: 1,
  }),
  "physical-room": kMobile("v-86--floor-3--2tf", "v-86--floor-3--2tg", {
    showLast: true,
    floor: 1,
  }),
  "o137-aisles": kGo([-42.57, 0.685, 44.196], [8.06, 9.356, -1.89], {
    floor: 1,
  }),
  "o101-aisles": kGo([-42.96, 0.68, 53.173], [-7.806, 9.382, 2.284], {
    floor: 1,
  }),
  "m127-plan": kGo([-39.463, 0.176, -3.275], null, {
    floor: 1,
    plan: 39.71,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2uc",
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "m126-pair": kMobile("v-86--floor-3--2vd", "v-86--floor-3--2w8", {
    showLast: true,
    floor: 1,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "m127-reverse": kMobile("v-86--floor-3--2uc", "v-86--floor-3--2ni", {
    showLast: true,
    floor: 1,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "t405-route": kMobile("v-86--floor-3--2ni", "v-86--floor-6--5xn", {
    showLast: true,
    floor: 1,
  }),
  "t405-plan": kGo([64.565, 0.175, 6.927], null, {
    floor: 4,
    plan: 10.2,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-6--5xn",
  }),
  "l101a-route": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2nk", {
    showLast: true,
    floor: 1,
  }),
  "m127-route": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2uc", {
    showLast: true,
    floor: 1,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "m126-route": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2wi", {
    showLast: true,
    floor: 1,
  }),
  "o135-route": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2u2", {
    showLast: true,
    floor: 1,
  }),
  "o112-route": kMobile("v-86--floor-3--2ni", "v-86--floor-3--2t7", {
    showLast: true,
    floor: 1,
  }),
  "l101a-plan": kGo([31.267, 0.236, 70.977], null, {
    floor: 1,
    plan: 35.028,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2nk",
  }),
  "o112-plan": kGo([-87.75, 0.194, 51.61], null, {
    floor: 1,
    plan: 11.92,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2tw",
  }),
  "m126-plan": kGo([-32.78, 0.174, 7.953], null, {
    floor: 1,
    plan: 13.9,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-3--2wi",
  }),
  "s607-pair": kMobile("v-86--floor-8--6v1", "v-86--floor-8--6vd", {
    showLast: true,
    floor: 6,
  }),
  "s607-route": kMobile("v-86--floor-3--2ni", "v-86--floor-8--6vd", {
    showLast: true,
    floor: 1,
  }),
  "s505-route": kMobile("v-86--floor-3--2ni", "v-86--floor-7--6hb", {
    showLast: true,
    floor: 1,
  }),
  "s505-plan": kGo([-21.286, 0.159, -24.565], null, {
    floor: 5,
    plan: 9.632,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-7--6hb",
  }),
  "s418-plan": kGo([-15.04, 0.189, -17.593], null, {
    floor: 4,
    plan: 9.427,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-6--5wq",
  }),
  "s418-route": kMobile("v-86--floor-3--2ni", "v-86--floor-6--5wq", {
    showLast: true,
    floor: 1,
  }),
  "o308-room": kMobile("v-86--floor-3--2ni", "v-86--floor-5--58v", {
    showLast: true,
    floor: 1,
  }),
  "o308-pair": kMobile("v-86--floor-5--591", "v-86--floor-5--58v", {
    showLast: true,
    floor: 3,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "o309-plan": kGo([-84.35, 0.17, 51.57], null, {
    floor: 3,
    plan: 9.173,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-5--58y",
  }),
  "o6-overview": kGo([-48.164, 0.636, 43.941], [1.003, 17.386, 14.61], {
    floor: 6,
  }),
  "o6-class": kGo([-49.42, 0.552, 52.359], [-8.26, 9.662, 2.29], { floor: 6 }),
  "o6-windows": kGo([-49.392, 0.714, 52.205], [2.42, 8.981, 6.693], {
    floor: 6,
  }),
  "o6-reverse": kMobile("v-86--floor-8--6uf", "v-86--floor-8--6ur", {
    ...(!after ? { gap: true, details: false } : {}),
    showLast: true,
    floor: 6,
  }),
  "o6-closed": kMobile("v-86--floor-3--2ni", "v-86--floor-8--6uf", {
    showLast: true,
    floor: 1,
    details: false,
    gap: "О-608",
  }),
  "o6-pair": kGo([-42.715, 0.437, 44.696], [2.5, 6.52, -5.549], {
    floor: 6,
    from: "v-86--floor-8--6uo",
    to: "v-86--floor-8--6uf",
  }),
  "o6-route": kGo([-47.54, 0.135, 48.416], null, {
    floor: 6,
    plan: 10.63,
    from: "v-86--floor-8--6ur",
    to: "v-86--floor-8--6uo",
  }),
  "o6-side": kGo([-42.718, 0.114, 44.716], null, {
    floor: 6,
    plan: 7.298,
    from: "v-86--floor-8--6uo",
    to: "v-86--floor-8--6uf",
  }),
  "o6-tables": kGo([-48.167, 0.811, 43.848], [1.87, 14.61, 11.727], {
    floor: 6,
  }),
  "o6-hood": kGo([-48.914, 0.718, 45.2], [1.906, 8.118, -6.79], { floor: 6 }),
  "o6-screen": kGo([-49.337, 0.691, 52.07], [-5.58, 6.221, 0.927], {
    floor: 6,
  }),
  "o6-desk": kGo([-49.373, 0.492, 52.33], [2.042, 7.387, 4.594], { floor: 6 }),
  "o6-ui": kMobile("v-86--floor-8--6ur", "v-86--floor-8--6uo", {
    showLast: true,
    floor: 6,
  }),
  "o6-traverse": kMobile("v-86--floor-8--6uo", "v-86--floor-8--6uf", {
    showLast: true,
    floor: 6,
  }),
  "o6-missing": kMobile("v-86--floor-8--6ur", "v-86--floor-8--6uf", {
    showLast: true,
    floor: 6,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "o-room": kGo([-56.55, 0.615, 52.724], [-2.8, 16.9, -14.53], { floor: 2 }),
  "o-entry": kGo([-56.319, 0.68, 51.25], [5.16, 11.63, 10.64], { floor: 2 }),
  "o-213-plan": kGo([-99.18, 0.15, 51.57], null, {
    floor: 2,
    plan: 9.55,
    from: "v-86--floor-4--4ek",
    to: "v-86--floor-4--4es",
  }),
  "o-213-ui": kMobile("v-86--floor-4--4ek", "v-86--floor-4--4es", {
    showLast: true,
    floor: 2,
  }),
  "o-213-rooms": kGo([-99.495, 0.68, 51.735], [1.97, 7.53, -6.46], {
    floor: 2,
    from: "v-86--floor-4--4ek",
    to: "v-86--floor-4--4es",
  }),
  "s-216-plan": kGo([-16.11, 0.15, -68.58], null, {
    floor: 2,
    plan: 11.77,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-4--4j9",
  }),
  "s-216-ui": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4j9", {
    showLast: true,
    floor: 1,
  }),
  "t-206-plan": kGo([61.78, 0.11, 6.525], null, {
    floor: 2,
    plan: 10.22,
    from: "v-86--floor-4--4hz",
    to: "v-86--floor-4--4i2",
  }),
  "o-scale-plan": kGo([-49.82, 0.12, 52.46], null, {
    floor: 2,
    plan: 7.74,
    from: "v-86--floor-4--4fg",
    to: "v-86--floor-4--4fb",
  }),
  "o-lab-plan": kGo([-56.46, 0.12, 52.46], null, {
    floor: 2,
    plan: 11.05,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-4--4fg",
  }),
  "o-pair": kGo([-50.64, 0.85, 51.935], [2.98, 7.36, 3.54], {
    floor: 2,
    from: "v-86--floor-4--4fb",
    to: "v-86--floor-4--4fg",
  }),
  "o-204": kGo([-56.44, 0.478, 52.62], [-2.8, 12.05, -10.98], { floor: 2 }),
  "o-204-hood": kGo([-53.78, 0.74, 51.93], [2.61, 7.54, 6.732], { floor: 2 }),
  "o-204-bench": kGo([-54.936, 0.96, 53.188], [3.55, 5.47, -5.51], {
    floor: 2,
  }),
  "o-203": kGo([-49.14, 0.718, 53.18], [-2.29, 6.46, 4.52], { floor: 2 }),
  "o-203-lab": kGo([-49.1, 0.813, 52.79], [2.03, 6.11, -5.27], { floor: 2 }),
  "o-scale-ui": kMobile("v-86--floor-4--4fg", "v-86--floor-4--4fb", {
    showLast: true,
    floor: 2,
  }),
  "o-lab-ui": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4fg", {
    showLast: true,
    floor: 1,
  }),
  "o-201-main": kGo([-43.88, 0.17, 52.37], null, {
    floor: 2,
    plan: 11.55,
    from: "v-86--floor-3--2ni",
    to: "v-86--floor-4--4f8",
  }),
  "o-201-pair": kGo([-45.35, 0.86, 52.17], [-1.22, 7.143, 5.6], {
    floor: 2,
    from: "v-86--floor-4--4f8",
    to: "v-86--floor-4--4fi",
  }),
  "o-201-ui": kMobile("v-86--floor-3--2ni", "v-86--floor-4--4f8", {
    showLast: true,
    floor: 1,
  }),
  "clinic-gap": {
    campus: "v-86",
    floor: 0,
    from: atClinic,
    to: "v-86--floor-0--hz",
    gap: "Л-036 справа",
    mobile: true,
    full: true,
  },
  "clinic-gap-reverse": {
    campus: "v-86",
    floor: 0,
    from: "v-86--floor-0--hz",
    to: atClinic,
    gap: "От медпункта Л-036",
    mobile: true,
    full: true,
  },
  "conference-gap": {
    campus: "v-78",
    floor: 1,
    from: rightStair,
    to: "v-78--floor-1--6kc",
    gap: "до зала «Черепаха»",
    mobile: true,
    full: true,
  },
  "conference-gap-reverse": {
    campus: "v-78",
    floor: 1,
    from: "v-78--floor-1--6kc",
    to: rightStair,
    gap: "От зала «Черепаха»",
    mobile: true,
    full: true,
  },
  "k112-plan": kGo([-8.21, 0.12, 4.51], null, {
    plan: 9.64,
    from: entrance86,
    to: "v-86--floor-3--2rh",
  }),
  "k113-plan": kGo([12.8, 0.12, 4.56], null, {
    plan: 9.67,
    from: entrance86,
    to: "v-86--floor-3--2qh",
  }),
  "k112-rear": kGo([-8.0, 1.025, 4.12], [-9.57, 7.36, 2.175]),
  "k113-rear": kGo([13.19, 1.025, 4.12], [-9.57, 7.36, 2.175]),
  "k112-front": kGo([-8.92, 0.64, 4.3], [8.04, 9.58, -2.61], {
    from: entrance86,
    to: "v-86--floor-3--2rh",
  }),
  "k113-front": kGo([12.28, 0.64, 4.22], [8.04, 9.58, -2.61], {
    from: entrance86,
    to: "v-86--floor-3--2qh",
  }),
  "k113-entry": kGo([15.38, 0.98, 6.795], [-0.454, 2.854, 5.205], {
    from: entrance86,
    to: "v-86--floor-3--2qh",
  }),
  "k112-113": kMobile("v-86--floor-3--2rh", "v-86--floor-3--2qh", {
    showLast: true,
  }),
  "kj-west": kGo([-8.194, 1.08, 55.55], [8.02, 3.8, 1.75], {
    from: entrance86,
    to: "v-86--floor-3--2v0",
  }),
  "kj-east": kGo([21.31, 0.923, 55.4], [-8.23, 4.78, -2.14], {
    from: entrance86,
    to: "v-86--floor-4--4gp",
  }),
  "kj-glass": kGo([24.11, 0.82, 48.91], [-1.88, 5.87, 6.426], {
    from: entrance86,
    to: "v-86--floor-3--2qh",
  }),
  "kj-lplan": kGo([30.02, 0.16, 61.42], null, {
    plan: 6.84,
    from: "v-86--floor-3--2ob",
    to: "v-86--floor-3--2mt",
  }),
  "kj-lpass": kGo([30.02, 0.17, 61.69], [-2.23, 6.93, -6.59], {
    from: "v-86--floor-3--2ob",
    to: "v-86--floor-3--2mt",
  }),
  "kj-ml": kMobile(entrance86, "v-86--floor-3--2v9", { showLast: true }),
  "kj-r": kMobile(entrance86, "v-86--floor-3--2v0", { showLast: true }),
  "kj-l1": kMobile(entrance86, "v-86--floor-3--2nu", { showLast: true }),
  "kj-lback": kMobile("v-86--floor-3--2nu", entrance86, { showLast: true }),
  "kj-k1": kMobile(entrance86, "v-86--floor-3--2qh", { showLast: true }),
  "kj-z2": kMobile(entrance86, "v-86--floor-4--4gp", { showLast: true }),
  "kj-la": kMobile("v-86--floor-3--2ob", "v-86--floor-3--2mt", {
    showLast: true,
  }),
  "kj-lb": kMobile("v-86--floor-3--2mt", "v-86--floor-3--2ob", {
    showLast: true,
  }),
  "kj-read": {
    campus: "v-86",
    floor: 1,
    full: true,
    mobile: true,
    query: "Читальный зал",
    emptyBefore: true,
  },
  "kj-n": {
    campus: "v-86",
    floor: 1,
    from: entrance86,
    to: "v-86--floor-3--2r3",
    gap: "Столовая",
    mobile: true,
    full: true,
  },
  "r-entry": kGo([-27.36, 1.07, 76.55], [-2.27, 8.19, -4.94]),
  "r-open": kGo([-28.5, 0.18, 75.61], null, {
    plan: 9.33,
    from: entrance86,
    to: "v-86--floor-3--2vb",
  }),
  "r-gallery": kGo([-34.64, 1.17, 76.74], [-1.278, 6.88, -9.32]),
  "r-portraits": kGo([-34.68, 1.25, 73.47], [1.32, 7.91, 10.77]),
  "r-inside": kGo([-35.7, 1.19, 75.26], [6.26, 0.89, 0.02]),
  "r-board": kGo([-29.32, 1.147, 74.23], [-2.29, 2.74, 5.36]),
  "r-red": kGo([-38.01, 1.18, 74.34], [4.7, 1.28, 1.82]),
  "r-105": kMobile(entrance86, "v-86--floor-3--2v0", { showLast: true }),
  "r-107": kMobile(entrance86, "v-86--floor-3--2v4", { showLast: true }),
  "r-back": kMobile("v-86--floor-3--2vb", entrance86, { showLast: true }),
  "r-103": kMobile(entrance86, "v-86--floor-3--2wu", { showLast: true }),
  "clinic-full": kMobile(entrance86, "v-86--floor-0--hz", { showLast: true }),
  "clinic-back": kMobile("v-86--floor-0--hz", entrance86, { floor: 0 }),
  "k-east": kMobile("v-86--floor-4--4g6", "v-86--floor-0--i8", { floor: 2 }),
  "k-east-plan": kGo([27.53, 0, 55.7], null, { plan: 12.5 }),
  "an-stairs": {
    campus: "v-86",
    floor: 1,
    full: true,
    mobile: true,
    query: "нижний переход",
  },
  "an-lobby": {
    campus: "v-86",
    floor: 1,
    full: true,
    mobile: true,
    query: "Строение 2",
  },
  "an-shell": kGo([-73, 0, -14.1], [-20.72, 179.1, 64.4], { exterior: true }),
  "an-grade": kGo([-76.3, 0, -14.8], null, { plan: 141 }),
  "an-passage": kGo([-63.2, 0, 3.8], null, {
    plan: 45,
    floor: 0,
    from: entrance86,
    to: "v-86--floor-4--4jx",
  }),
  "an-hall": kGo(
    after ? [-79.7, 0, 5.25] : [-86.8, 0, 1.66],
    after ? [-4.5, 15, 8.8] : [-8, 27, 15.8],
    { from: entrance86, to: "v-86--floor-4--4jx" },
  ),
  "an-plan": kGo(after ? [-79.7, 0, 5.25] : [-86.8, 0, 1.66], null, {
    plan: after ? 23 : 42,
    from: entrance86,
    to: "v-86--floor-4--4jx",
  }),
  "an-200": kMobile(entrance86, "v-86--floor-4--4jx", { showLast: true }),
  "an-200-rev": kMobile("v-86--floor-4--4jx", entrance86, { floor: 2 }),
  "an-upper": kGo(after ? [-79.7, 0, 3] : [-86.8, 0, -2.16], null, {
    plan: after ? 22 : 40,
    floor: 2,
    from: entrance86,
    to: "v-86--floor-4--4jx",
  }),
  "k8-stairs": {
    campus: "v-86",
    floor: 2,
    mobile: true,
    full: true,
    query: "лестница К-8",
  },
  "k8-select": {
    campus: "v-86",
    floor: 2,
    mobile: true,
    full: true,
    room: "v-86:edge:5797@stairs:28.8605,29.5055",
  },
  "k8-flight": kGo([27.203, 0.602, 35.86], [-6.467, 7.838, 3.669], {
    from: entrance86,
    to: "v-86--floor-4--4gt",
  }),
  "k8-plan": kGo([26.457, 0, 35.31], null, {
    plan: 10.4,
    from: entrance86,
    to: "v-86--floor-4--4gt",
  }),
  "k7-flight": kGo([27.35, 0.603, 23.41], [-6.257, 7.41, -4.06], {
    from: "v-86--floor-3--2qh",
    to: "v-86--floor-4--4gw",
  }),
  "k8-down": kMobile("v-86--floor-4--4gt", entrance86, {
    floor: 2,
    showLast: true,
  }),
  "k7-down": kMobile("v-86--floor-4--4gw", "v-86--floor-3--2qh", { floor: 2 }),
  "k8-route": kMobile(entrance86, "v-86--floor-4--4gt", { showLast: true }),
  "k3-route": kMobile(entrance86, "v-86--floor-4--4dz", { showLast: true }),
  "k5-route": kMobile("v-86--floor-3--2qh", "v-86--floor-4--4fv", {
    showLast: true,
  }),
  "k5-plan": kGo([2.115, 0.1, 3.73], null, {
    plan: 19.2,
    from: "v-86--floor-3--2qh",
    to: "v-86--floor-4--4fv",
  }),
  "k7-pair": kGo([26.746, 0.1, 29.52], null, { floor: 2, plan: 10.5 }),
  "t310-room": kGo([88.16, 0.91, 5.31], [3.19, 10.83, 6.78], { floor: 3 }),
  "t310-north": kGo([88.19, 0.83, 4.81], [-2.49, 4.41, 5.86], { floor: 3 }),
  "t310-door": kGo([88.27, 0.81, 5.95], [-1.53, 5.81, -6.43], { floor: 3 }),
  "t310-plan": kGo([88.18, 0, 5.88], null, { floor: 3, plan: 8.4 }),
  "t310-route": kGo([88.18, 0, 6.38], null, {
    floor: 3,
    plan: 10.2,
    from: "v-86--floor-5--5b5",
    to: "v-86--floor-5--5bi",
    ...(!after ? { gap: true } : {}),
  }),
  "t310-search": {
    campus: "v-86",
    floor: 3,
    full: true,
    mobile: true,
    query: "микрофлюидные",
  },
  "t3-hall": kGo([68.4, 0, 9.52], [18.54, 16.3, 1.52], { floor: 3 }),
  "t3-316": kGo([74.34, 0, 11.86], null, { floor: 3, plan: 13.9 }),
  "t3-up": kGo([74.14, 0.44, 6.03], [1.84, 8.94, 4.87], { floor: 3 }),
  "t3-pair": kGo([74.42, 0, 6.19], null, { floor: 3, plan: 9 }),
  "t3-search": {
    campus: "v-86",
    floor: 3,
    query: "Т-316",
    full: true,
    mobile: true,
  },
  "t3-corridor": kGo([66.7, 0, 9.52], null, {
    floor: 3,
    plan: 17.2,
    from: "v-86--floor-5--5bi",
    to: "v-86--floor-5--5b5",
    ...(!after ? { gap: true } : {}),
  }),
  "t3-route": kMobile("v-86--floor-5--5bi", "v-86--floor-5--5b5", {
    floor: 3,
    showLast: true,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "t3-door": kMobile("v-86--floor-5--5bi", "v-86--floor-5--5c4", {
    floor: 3,
    showLast: true,
    ...(!after ? { gap: true, details: false } : {}),
  }),
  "tower-through": kMobile(entrance86, "v-86--floor-3--2sz", {
    showLast: true,
  }),
  "tower-transfer": kMobile("v-86--floor-4--4il", "v-86--floor-4--4h9", {
    floor: 2,
  }),
  "tower-o2": kGo([-31.15, 0, 48.95], null, { floor: 2, plan: 7.6 }),
  "tower-o3": kGo([-31.15, 0.27, 48.95], [1.75, 9.52, 6.91], { floor: 3 }),
  "tower-section": {
    campus: "v-86",
    floor: 2,
    room: "v-86:edge:5805@stairs:-29.5715,48.8025",
    full: true,
    mobile: true,
  },
  "tower-search": {
    campus: "v-86",
    floor: 2,
    query: "лестница О",
    full: true,
    mobile: true,
  },
  "tower-gap": kMobile(entrance86, "v-86--floor-8--6uo", {
    details: false,
    gap: "выход с лестницы",
  }),
  "tower-route": kMobile(entrance86, "v-86--floor-9--70k", { showLast: true }),
  "tower-back": kMobile("v-86--floor-8--6vb", entrance86, { floor: 6 }),
  "k-history": kGo([-0.8, 0.94, 50.85], [2.17, 7.72, 5.65]),
  "k-cabinets": kGo([-0.81, 1.17, 49.88], [-0.74, 1.64, 4.12]),
  "k-chairs": kGo([4.2, 0.81, 50.9], [-2.13, 7.76, 5.86]),
  "k-seminar": kGo([4.14, 1.34, 49.54], [0.42, 0.96, 3.48]),
  "k-museums": kGo([1.61, 0.63, 51.8], [0.03, 13.42, 8.82], {
    from: history86,
    to: "v-86--floor-3--2nd",
  }),
  "k-pair": kGo([1.58, 0, 52.13], null, {
    plan: 14.45,
    from: history86,
    to: "v-86--floor-3--2nd",
  }),
  "k-hall": kGo([1.76, 0.12, 59.8], [5.3, 9.7, 12.7]),
  "k-bust": kGo([1.67, 0.85, 53.73], [-0.17, 2.77, 6.43]),
  "k-coats": kGo([1.72, -0.44, 60.3], [-1.42, 12.71, 12.89], {
    from: entrance86,
    to: coats86,
  }),
  "k-left": kGo([0.5, -0.4, 59], [-9.42, 11.31, 16.56], {
    from: history86,
    to: "v-86-hall-buffet",
  }),
  "k-up-plan": kGo([1.65, 0, 59.1], null, {
    plan: 16.5,
    from: entrance86,
    to: history86,
  }),
  "k-below": kGo([1.73, 0.86, 58.4], [2.65, 10.81, -12.24], {
    floor: 0,
    from: coats86,
    to: entrance86,
  }),
  "k-right-plan": kGo([1.75, 0, 61.1], null, {
    plan: 14.5,
    from: entrance86,
    to: coats86,
  }),
  "k-full": kGo([1.75, 0, 59.4], [-5.37, 16.53, 17.26], {
    from: history86,
    to: coats86,
    stack: true,
  }),
  "k-entry": kMobile(entrance86, history86),
  "k-transition": kMobile(entrance86, coats86),
  "k-return": kMobile(coats86, history86, { showLast: true }),
  "cos-lab-420": cosmos(-8.52,-4.19,[2.1, 5.67, 4.4]),
  "cos-plan-420": cosmos(-8.52,-4.19,[0,1,1],{plan:11.7}),
  "cos-lab-425": cosmos(-8.4,4.86,[-2.9, 6.51, -4.6]),
  "cos-plan-425": cosmos(-8.4,4.86,[0,1,1],{plan:12.2}),
  "cos-lab-422": cosmos(8.6,-3.84,[-2.15, 5.4, 3.8]),
  "cos-plan-422": cosmos(8.6,-3.84,[0,1,1],{plan:10.7}),
  "cos-lab-423": cosmos(8.4,4.98,[-1.88, 6.1, -4.45]),
  "cos-plan-423": cosmos(8.4,4.98,[0,1,1],{plan:12.5}),
  "cos-lab-424": cosmos(-0.16,6.15,[-1.4, 6.38, 4.8]),
  "cos-plan-424": cosmos(-0.16,6.15,[0,1,1],{plan:10.9}),
  "cos-lab-chairs": cosmos(-0.86,1.3,[2.6, 6.2, -4.3]),
  "cos-plan-chairs": cosmos(-0.86,1.3,[0,1,1],{plan:10.8}),
  "cos-lab-dome": cosmos(6.34,-5.95,[1.09, 0.61, 1.34]),
  "cos-lab-phone": cosmos(11.67,3.36,[-1.65, 0.83, -0.52]),
  "cos-lab-rack": cosmos(3.44,4.75,[-2.45, 0.89, 1.34]),
  "cosmos-all": cosmos(0, 0.35, [2, 29.5, 23]),
  "cosmos-rings": cosmos(0.21, -1.37, [-3.72, 4.52, 7.61]),
  "cosmos-braces": cosmos(0, 0.12, [-13.73, 6.11, 1.08]),
  "cosmos-column": cosmos(-11.74, 0.03, [-5.37, 7.08, 4.47]),
  "cosmos-clients": cosmos(5, 0.25, [6, 19, 17], {
    from: bRoom("csx"),
    to: bRoom("cse"),
    plan: 24,
  }),
  "cosmos-hall": cosmos(0, 0, [4.1, 7.85, -8.77]),
  "cosmos-wave": cosmos(-7.3, -1, [-4.5, 4.35, 5.3]),
  "cosmos-entry": cosmos(-9.45, 0.14, [-6.3, 4.6, -4.1]),
  "cosmos-door": cosmos(9.3, 0.57, [7.34, 6.37, -5.56], {
    from: bRoom("csx"),
    to: bRoom("cse"),
  }),
  "cosmos-phone": {
    campus: "v-78",
    floor: 3,
    from: bRoom("csx"),
    to: bRoom("cse"),
    mobile: true,
    full: true,
    details: true,
    showLast: true,
  },
  "tech-tables": { ...tech, techView: "Столики" },
  "tech-mini": {
    ...tech,
    techView: "Кресла",
    viewport: { width: 320, height: 568 },
  },
  "tech-land": {
    ...tech,
    techView: "Наука",
    viewport: { width: 740, height: 360 },
  },
  "tech-rows": { ...tech, techView: "Кресла" },
  "tech-crest": { ...tech, techView: "Герб" },
  "tech-lecture": { ...tech, techView:"Лекторий", techCue:"два больших экрана", viewport:{width:320,height:568} },
  "tech-projects": { ...tech, techView:"Проекты", techCue:"четыре экрана" },
  "tech-printing": { ...tech, techView:"Печать", techCue:"3D-принтеры", mobile:false },
  "tech-print-mini": { ...tech, techView:"Печать", techCue:"3D-принтеры", viewport:{width:320,height:568} },
  "tech-projects-land": { ...tech, techView:"Проекты", techCue:"четыре экрана", viewport:{width:740,height:360} },
  "tech-science": { ...tech, techView: "Наука", mobile: false },
  conference,
  "conference-view": {
    ...conference,
    center: [96.8, 1.3, 50.48],
    eye: [-3.85, 5.6, 13],
  },
  "conference-stage": { ...conference, eye: [8, 13, -26] },
  "conference-plan": { ...conference, plan: 39 },
  "conference-guide": {
    ...conference,
    mobile: true,
    full: true,
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-1--6kc",
  },
  "conference-steps": {
    ...conference,
    mobile: true,
    full: true,
    details: true,
    showLast: true,
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-1--6kc",
  },
  "b326-frame": {
    campus: "v-78",
    floor: 2,
    center: [179.48, 0.65, -38.55],
    eye: [-1.6, 4.7, 3.54],
  },
  "d401-frame": {
    campus: "v-78",
    floor: 3,
    center: [261.02, 0.52, -0.96],
    eye: [4.75, 4.4, 1.43],
  },
  "d294-frame": {
    campus: "v-78",
    floor: 2,
    center: [254.21, 0.56, 17.74],
    eye: [-4.45, 4.75, -1.62],
  },
  "k-frames": {
    campus: "v-86",
    floor: 2,
    center: [-18.92, 0.59, 0.9],
    eye: [0.43, 5.1, -3.6],
  },
  "b-foyer": passage("b", 3.42, 13.4, 6, 13, 9.3),
  "b-board": passage("b", 3.61, 11.02, -4.1, 5.9, 8.2),
  "b-orbit": passage("b", 5.04, 17.74, -3.3, 3.8, -5.7),
  "b-approach": passage("b", 3.36, 13.45, -4.58, 9.17, -10.24, { trip: true }),
  "b-passage": passage("b", 3.32, 16.3, -1.7, 7, -9.6),
  "b-transfer": passage("b", 3.58, 13, 1, 1, 1, {
    trip: true,
    plan: 23,
    to: "v-78--floor-1--6ce",
  }),
  "i-vestibule-choice": {
    campus: "v-78",
    floor: 2,
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-1--6h3",
    full: true,
    mobile: true,
    details: true,
    backChoice: "По улице",
    focusCue: after ? "за второй дверью" : null,
    showLast: true,
  },
  "i-back-choice": {
    campus: "v-78",
    floor: 2,
    from: "v-78--floor-2--a7o",
    to: "v-78--floor-2--9yb",
    full: true,
    mobile: true,
    dialog: true,
  },
  "i-back-street": {
    campus: "v-78",
    floor: 2,
    from: "v-78--floor-2--a7o",
    to: "v-78--floor-2--9yb",
    full: true,
    mobile: true,
    details: true,
    backChoice: "По улице",
  },
  "i-back-library": {
    campus: "v-78",
    floor: 2,
    from: "v-78--floor-2--a7o",
    to: "v-78--floor-2--9yb",
    full: true,
    mobile: true,
    details: true,
    backChoice: "Через библиотеку",
  },
  "ab-list": passage("b", 0, 0, 1, 1, 1, viaList),
  "av-windows": passage("v", 2.4, 22, 10.5, 12, 4),
  "av-threshold": passage("v", 2.4, 18.75, -1.17, 6.74, -8.93),
  "ag-windows": passage("g", 1.5, 22, 10.5, 12, 4),
  "ag-threshold": passage("g", 1.5, 17.96, -1.07, 6.23, -8.87),
  "ab-windows": passage("b", 1.8, 23, 10.5, 12, 4),
  "ad-windows": passage("d", 8.04, 31.4, 10.5, 12, 4),
  "av-glass": passage("v", 1.24, 14.4, 9.3, 5, -0.35, { trip: true }),
  "av-lobby": passage("v", 3.1, 17.65, 7.29, 9.81, -12.1),
  "ag-plant": passage("g", 4.81, 16.373, -6.47, 4.76, -4.821),
  "ag-return": passage("g", 3.11, 17.65, -4.3, 6.37, -10.72),
  "ab-clock": passage("b", 3.34, 18.3, -4.1, 6.05, -10.82),
  "ab-threshold": passage("b", 1.81, 19, -1.34, 5.02, -8.22, { trip: true }),
  "av-path": passage("v", 2.4, 22, 10.5, 12, 4, { trip: true, plan: 17 }),
  "av-list": passage("v", 0, 0, 1, 1, 1, viaList),
  "ag-ab": passage("g", 0, 0, 1, 1, 1, {
    ...viaList,
    from: "v-78--floor-2--a3d",
    to: "v-78--floor-2--a1m",
  }),

  "av-street": shell([92.54, 4.4, -14.72], [-15, 2.4, -5.7]),
  "av-side": shell([92.54, 4.4, -14.72], [13, 1.4, 4.88]),
  "av-high": shell([92.54, 5.23, -14.72], [18, 19.5, 6.6]),
  "av-old": shell([105.8, 5.88, 7.39], [14, 20.8, -7.0]),
  "a146-turn": aEnd("back"),
  "a3-long": aEnd("right", {
    from: "v-78--floor-3--cr6",
    mobile: true,
    full: true,
    details: true,
  }),
  "a3-long-end": aEnd("right", {
    from: "v-78--floor-3--cr6",
    mobile: true,
    full: true,
    details: true,
    showLast: true,
  }),
  "a146-step": aEnd("back", { mobile: true, full: true, details: true }),
  "a324-step": aEnd("left", { mobile: true, full: true, details: true }),
  "a313-step": aEnd("right", { mobile: true, full: true, details: true }),
  "a313-focus": aEnd("right", {
    mobile: true,
    full: true,
    details: true,
    focusCue: "есть ступени",
  }),
  "a146-foot": aEnd("back", { plan: 15 }),
  "a324-at": aEnd("left"),
  "a324-plan": aEnd("left", { plan: 18 }),
  "a313-at": aEnd("right"),
  "a313-plan": aEnd("right", { plan: 18 }),
  "digital-room": digital(2.764, -5.51, 13.4, 12.72, -0.83),
  "digital-angle": digital(2.74, -5.49, 10.57, 10.06, -6.12),
  "digital-stair": digital(0.83, 1.08, -0.17, 11.06, 5.86, {
    from: "v-78--floor-1--6ey",
    to: digRoute.to,
  }),
  "digital-step": digital(1, -2, 3, 13, 7, {
    mobile: true,
    full: true,
    details: true,
    showLast: true,
    from: "v-78--floor-1--6ey",
    to: digRoute.to,
  }),
  "digital-card": digital(1, -2, 3, 13, 7, {
    mobile: true,
    full: true,
    room: digRoute.to,
    expandPlace: true,
  }),
  "digital-entry": digital(2.04, -0.82, 1.1, 2.1, -5.24),
  "digital-front": digital(2.93, -5.5, 0.4, 10.96, -8.44),
  "digital-blue": digital(2.79, -6.91, -8.32, 4.52, 4.7),
  "digital-side": digital(2.71, -5.63, 9.26, 9.22, -0.84),
  "digital-flags": digital(1.543, -8.54, 4.25, 2.42, 3.456),
  "digital-route": digital(1.168, 0.4, 0.7, 7.63, 4.5, digRoute),
  "digital-plan": digital(1.47, -3.714, 3, 11, 7, { ...digRoute, plan: 20 }),
  "digital-hall": digital(2.04, -5.2, 0.09, 7.84, 8.52),
  "digital-query": digital(1, -2, 3, 13, 7, {
    full: true,
    query: "Диджитал центр",
  }),
  "g322-door": radiology(1.37, 1.65, 7.88, 3.8, 0.51, null, {
    center: [-32.37, 1.32, -54.14],
  }),
  "g322-poster": radiology(3.49, -0.23, -1.23, 2.81, 7.26, null, {
    center: [-30.86, 1.276, -56.52],
  }),
  "g322-search": radiology(13, -2, 3, 10, 7, null, {
    mobile: true,
    full: true,
    query: "дозиметрия",
  }),
  "g322-card": {
    campus: "v-78",
    floor: 2,
    room: "v-78--floor-2--a4d",
    full: true,
    mobile: true,
    expandPlace: true,
  },
  "g322-directions": radiology(13, -2, 3, 10, 7, "a4d", {
    mobile: true,
    full: true,
    details: true,
    showLast: true,
  }),
  "g322-inner": radiology(13, -2, 3, 10, 7, "a4d", {
    mobile: true,
    full: true,
    details: true,
    focusCue: "вдоль вытяжных",
  }),
  "g322-areas": radiology(12.5, -2.1, 2.4, 29, 18),
  "g322-side": radiology(12.5, -2.1, -3, 26, -18),
  "g322-left": radiology(3.1, -2.72, -1.72, 10.48, 8.48),
  "g322-right": radiology(13, -3.36, 2, 11, 7.96),
  "g322-end": radiology(20.74, -2.34, 2, 11.23, 9.1),
  "g322-corridor": radiology(8.61, 1.95, -12, 8, 2, "a50"),
  "g322-front": radiology(10.03, 1.52, 9.3, 6.51, 3.8, "a4x"),
  "g322-a": radiology(4.05, 1.13, 3, 13, 9.3, "a46"),
  "g322-b": radiology(8.1, -0.67, 4, 9, 13, "a4x", { plan: 24 }),
  "g322-v": radiology(8.56, -0.63, 3, 15, 2, "a50", { plan: 26 }),
  "g322-g": radiology(12.5, -2.83, 6, 9, 7, "a4d", { plan: 34 }),
  "g322-b1": radiology(10, -2.13, 6, 12, 8, "a4a", { plan: 26 }),
  "g322-a1": radiology(4.22, -1.17, 6, 13, 8, "a3f", { plan: 20 }),
  "g322-info": radiology(13, -2, 3, 10, 7, "a4d", {
    mobile: true,
    full: true,
    details: true,
  }),
  "g322-list": radiology(13, -2, 3, 10, 7, null, {
    mobile: true,
    full: true,
    query: "Г-322",
  }),
  "g322-step": radiology(12.57, -1, 3, 13, 7, "a4a", {
    mobile: true,
    full: true,
    details: true,
  }),
  "g322-trip": radiology(13, -1, 2, 9, 5, "a4a", {
    plan: 26,
    from: "v-78--floor-2--a4d",
  }),
  "d313-front": atom([-6.5, 12, 10.36]),
  "d313-glass": atom([3.18, 5.55, 7.86], { center: [218.62, 0.76, 15.46] }),
  "d313-stage": atom([-10.41, 6.83, -2.14], { center: [223.11, 0.75, 17.4] }),
  "d313-back": atom([10.35, 7.81, 5.16]),
  "d313-door": atom([-6.1, 7.45, -8.51], {
    center: [223.33, 0.68, 13.19],
    ...dClass,
  }),
  "d313-point": atom([1, 1, 1], { plan: 19, ...dClass }),
  "d313-arc": atom([1, 1, 1], { plan: 17.2 }),
  "d313-reverse": atom([5, 12, 3], {
    from: dClass.to,
    to: dClass.from,
    plan: 22,
  }),
  "d313-cross": atom([5, 9, 7], {
    from: dClass.to,
    to: "v-78--floor-2--a5z",
    plan: 16.5,
  }),
  "d-side-card": dSide(1, true, {
    room: "photo-stair:v78-d-east-2",
    mobile: true,
    full: true,
  }),
  "d-side-list": dSide(2, false, {
    full: true,
    mobile: true,
    query: "боковая лестница Д",
  }),
  "d-core-list": dSide(1, false, {
    full: true,
    mobile: true,
    query: "лестница Д",
  }),
  "d-west1": dSide(0),
  "d-west2": dSide(1),
  "d-west3": dSide(2, false, { plan: 15 }),
  "d-west4": dSide(3),
  "d-east1": dSide(0, true),
  "d-east2": dSide(1, true),
  "d-east3": dSide(2, true, { plan: 15 }),
  "d-east4": dSide(3, true),
  "d-floor": dSide(2, false, { plan: 76, center: [249.54, 0.06, -18.31] }),
  "d-foot": dHall(0),
  "d-core": dHall(1, { center: [240, 0.2, 11.38], eye: [-2.27, 8.46, 12.41] }),
  "d-core2": dHall(2, {
    from: null,
    center: [240, 0.3, 11.43],
    eye: [-8.67, 10, 8.9],
  }),
  "d-front": dHall(0, { center: [238.7, 0.67, 15.1], eye: [-5, 4.2, 11.3] }),
  "d-hall": dHall(0, { center: [238.4, 0.51, 16.4], eye: [-6, 21.5, 15] }),
  "d-plan": dHall(0, { plan: 20 }),
  "d-plan2": dHall(1, { plan: 17, center: [240.3, 0.44, 11.54] }),
  "d-pair": dHall(0, {
    center: [239.7, 2.4, 13.6],
    eye: [-10.5, 10, 12.4],
    stack: true,
  }),
  "d-cross": dHall(0, {
    from: "v-78--floor-0--226",
    to: "v-78--floor-0--225",
    plan: 23,
    center: [238.2, 0.51, 16.35],
  }),
  "d-caption": dHall(0, { full: true, mobile: true, details: true }),
  "locker-list": {
    campus: "v-78",
    floor: 0,
    query: "раздевалки спорткомплекса",
    full: true,
    mobile: true,
  },
  "locker-near": {
    campus: "v-78",
    floor: 0,
    room: "v-78--floor-0--23l",
    full: true,
    mobile: true,
    expandPlace: true,
  },
  "locker-far": {
    campus: "v-78",
    floor: 0,
    room: "v-78--floor-0--22p",
    full: true,
    mobile: true,
    expandPlace: true,
  },
  "locker-uncertain": {
    campus: "v-78",
    floor: 0,
    room: "v-78--floor-0--23v",
    full: true,
    mobile: true,
    expandPlace: true,
  },
  "sport-rise": sport(false),
  "sport-through": sport(false, { to: "v-78--floor-0--231" }),
  "sport-rise-plan": sport(false, { plan: 20 }),
  "sport-above": sport(true, {
    eye: [6.05, 17.1, -9.6],
    center: [267.1, -0.45, -69.15],
  }),
  "sport-above-plan": sport(true, { plan: 20 }),
  "sport-other": sport(true, {
    center: [239.99, -0.65, -79.64],
    eye: [6.8, 18, -10.9],
  }),
  "sport-other-base": sport(false, { center: [239.99, 0.87, -79.64] }),
  "sport-both": sport(true, {
    center: [253.3, 1, -78.5],
    eye: [-20.4, 43.8, 51.6],
  }),
  "sport-room": sport(true, {
    center: [262.52, 0.95, -95],
    eye: [-34.6, 86.9, 88.12],
  }),
  "court-high": sport(true, {
    center: [283.25, 1.42, -101.35],
    eye: [-4.9, 8.5, 17.6],
  }),
  "court-bars": sport(true, {
    center: [231.41, 1.31, -105.53],
    eye: [18.5, 8.1, 11.3],
  }),
  "court-in": sport(true, {
    center: [268.61, 1.36, -75.1],
    eye: [11, 10.3, -17.7],
  }),
  "court-front": sport(true, {
    center: [260.1, 1.56, -91.7],
    eye: [-19.5, 17.8, 48.5],
  }),
  "sport-window": sport(false, {
    center: [268.74, 2, -44.3],
    eye: [-34.4, 32.8, 3.8],
  }),
  "sport-door": sport(false, {
    center: [266.88, 1.3, -67.23],
    eye: [-5.22, 5.08, 11.44],
    to: "v-78--floor-0--231",
  }),
  "sport-mobile": sport(false, { full: true, mobile: true, details: true }),
  "e1-stair": aStair(1, [-218.348, 0.6, 26.52], "16l8", "2a8g", {
    eye: [3.7, 12, 9.5],
  }),
  "e1-plan": aStair(1, [-218.348, 0.6, 26.52], "16l8", "2a8g", { plan: 17 }),
  "e2-stair": aStair(2, [-220.34, -0.22, 21.05], "16l8", "2a8g", {
    eye: [-4.6, 12.5, -6.5],
  }),
  "e2-plan": aStair(2, [-220.34, -0.22, 21.05], "16l8", "2a8g", { plan: 17 }),
  "e2-mobile": aStair(2, [-220.34, -0.22, 21.05], "2a8g", "16l8", {
    full: true,
    mobile: true,
    details: true,
  }),
  "e-gate-cut": eAccess({
    center: [47.9, 0.4, 97],
    plan: null,
    eye: [-8, 24.9, 24],
  }),
  "e-gate-closed": eAccess({ center: [-295, 0, 20], plan: 24 }),
  "e-suites": aStair(1, [-216.2, 0.35, 15.1], "16ln", "16lt", { plan: 45 }),
  "e-suites-3d": aStair(1, [-210.5, 0.4, 14.4], "16ln", "16lt", {
    eye: [14.5, 35, 26],
  }),
  "e-111": aStair(1, [-200.9, 0.45, 18.3], "16li", "16ly", {
    eye: [5.55, 14.8, 11.38],
  }),
  "e-118": aStair(1, [-224.2, 0.56, 10.03], "16le", "16ly", {
    eye: [-2.6, 20.1, -19.2],
  }),
  "e-steps": aStair(1, [-216, 0.1, 15], "16ln", "16lt", {
    full: true,
    mobile: true,
    details: true,
  }),
  "g-316-aisle": aStair(2, [-34.968, 0.541, -39.49], "29yb", "2a47", {
    eye: [3.8, 9.4, 6],
  }),
  "a101-aisle": aStair(1, [212, 0.62, 35.6], "165y", "16aw", {
    eye: [-8.5, 26, 17.4],
  }),
  "e-outdoor": eAccess(),
  "e-bend": eAccess({
    center: [-123, 0.3, 69],
    plan: null,
    eye: [-56, 92, 55],
  }),
  "e-gate": eAccess({ center: [40, 0, 94.5], plan: 51 }),
  "e-wing": eAccess({ center: [-163, 0, 40], plan: 75 }),
  "e-full": eAccess({ full: true }),
  "e-mobile": eAccess({ full: true, mobile: true, details: true }),
  "e-return": eAccess({
    full: true,
    mobile: true,
    details: true,
    from: "v-78--floor-1--6lb",
    to: "v-78--floor-2--9yb",
  }),
  "i1-entry": iStair(1, null, null, {
    center: [-48.406, 0.8, 58.4],
    eye: [7.4, 8.85, -3.3],
  }),
  "i1-vestibule": iStair(1, "16hv", "16h2", {
    center: [-49.66, 0.81, 57.85],
    eye: [1.6, 10.7, 7.6],
  }),
  "i1-door": iStair(1, "16hv", "16h2", {
    center: [-49.66, 0.26, 57.85],
    plan: 11.2,
  }),
  "i1-expanded": iStair(1, null, null, {
    room: "v-78--floor-1--6h2",
    full: true,
    expandPlace: true,
  }),
  "i1-room": iStair(1, null, null, {
    center: [-26.4, 0.42, 58.74],
    eye: [-2.461, 34.4, 43.74],
  }),
  "i1-card": iStair(1, null, null, {
    room: "v-78--floor-1--6h2",
    full: true,
    mobile: true,
  }),
  "i1-hall": iStair(1, "29yb", "16h2", {
    center: [-51.2, 0.78, 48.2],
    eye: [-16.4, 9.3, 1.3],
  }),
  "i1-street": iStair(1, "29yb", "16h2", {
    choice: "По улице",
    full: true,
    mobile: true,
    details: true,
  }),
  "i2-glass": iStair(2, null, null, {
    center: [-49.3, 1.0, 56.75],
    eye: [-1.6, 7.5, 17.1],
  }),
  "i1-under": iStair(1, "29yb", "16h2", { eye: [-5.8, 13.2, -18.5] }),
  "i1-right": iStair(1, "16h2", "2a6y"),
  "i1-211": iStair(1, "16h2", "2a6r"),
  "i2-211": iStair(2, "16h2", "2a6r"),
  "i3-338": iStair(3, "3cyf", "16h2"),
  "i-stack-211": iStair(2, "16h2", "2a6r", {
    stack: true,
    center: [-51.8, 2, 54.05],
    eye: [-2.7, 14, 24.3],
  }),
  "i1-plan": iStair(1, "29yb", "16h2", { plan: 21.5 }),
  "i2-arrival": iStair(2, "16h2", "2a6x"),
  "i2-through": iStair(2),
  "i2-plan": iStair(2, "16h2", "3cy7", { plan: 20.8 }),
  "i3-top": iStair(3, "3cxv", "16h2"),
  "i3-plan": iStair(3, "3cy7", "16h2", { plan: 19.2 }),
  "i-stacked": iStair(2, "16h2", "3cy7", {
    stack: true,
    center: [-51.8, 3.8, 54.05],
    eye: [-1.6, 13.9, 24.3],
  }),
  "i-library": iStair(2, "29yb", "3cxv", {
    stack: true,
    choice: "Через библиотеку",
    center: [-51.36, 3.6, 54.25],
    eye: [9.6, 17.4, 21.2],
  }),
  "i-phone": iStair(2, "16h2", "3cy7", {
    full: true,
    mobile: true,
    details: true,
  }),
  "entrance-left": approach(2, false),
  "entrance-left-plan": approach(2, false, { plan: 16.5 }),
  "entrance-right": approach(2, true),
  "entrance-317": approach(2, true, {
    from: null,
    to: null,
    center: [68.9, 0.55, 38.94],
    eye: [4, 3.8, -11.4],
  }),
  "stack-to-i": approach(1, false, {
    stack: true,
    to: "v-78--floor-2--a7o",
    choice: "Через библиотеку",
    center: [38.53, 2.4, 23.12],
    eye: [12.85, 23.5, -13.1],
  }),
  "stack-from-i": approach(2, false, {
    stack: true,
    from: "v-78--floor-3--cxr",
    to: "v-78--floor-2--9yb",
    choice: after ? "Через библиотеку" : null,
    center: [39, 2, 21.5],
    eye: [-9.05, 14.6, -8.45],
  }),
  "entrance-right-wide": approach(2, true, {
    center: [69, 0.25, 35],
    eye: [-2.9, 17.4, -21],
  }),
  "entrance-right-plan": approach(2, true, { plan: 19.2 }),
  "lower-left": approach(1, false),
  "lower-left-plan": approach(1, false, { plan: 15.9 }),
  "lower-right": approach(1, true),
  "lower-right-plan": approach(1, true, { plan: 16.5 }),
  "stack-left": approach(1, false, {
    stack: true,
    center: [39, 2, 21.5],
    eye: [-9.05, 14.6, -8.45],
  }),
  "stack-right": approach(1, true, {
    stack: true,
    center: [60, 2, 21.5],
    eye: [10.5, 15.4, -7.65],
  }),
  "entrance-128-phone": approach(2, true, { mobile: true, full: true }),
  "entrance-128-details": approach(2, true, {
    mobile: true,
    full: true,
    details: true,
  }),
  "entrance-library-full": approach(2, false, { full: true }),
  "a4-exit2": aStair(4, [-140.64, 0.52, 48.69], null, null, {
    eye: [-2.7, 5.9, -8.6],
  }),
  "a4-exit2-plan": aStair(4, [-139.8, 0, 50.02], null, null, { plan: 12.4 }),
  "a3-exit3": aStair(3, [-96.71, 0.56, 31.69], null, null, {
    eye: [-3.1, 6.35, -8.45],
  }),
  "a3-exit10": aStair(3, [238.34, 0.53, 44.55], null, null, {
    eye: [3.1, 5.9, -8.45],
  }),
  "a4-exit10": aStair(4, [237.35, 0.55, 49.52], null, null, {
    eye: [3.1, 5.9, -8.45],
  }),
  "a1-lk8": aStair(1, [147, 0.56, 18.3], "168r", "3cry"),
  "a1-lk8-plan": aStair(1, [147, 0.4, 18.3], "168r", "3cry", { plan: 15 }),
  "a2-lk8": aStair(2, [147, 0.58, 23.1], "168r", "3cry"),
  "a3-lk8": aStair(3, [144.6, -0.65, 18.8], "168r", "3cry"),
  "a2-lk4": aStair(2, [-46, 0.52, 19.1], "29zu", "3cru"),
  "a4-lk4": aStair(4, [-50, -0.45, 20.2], "3crx", "4dgk"),
  "a2-lk5": aStair(2, [-3, 0.47, 4.1], "166d", "2a0d"),
  "a3-lk7": aStair(3, [103, -0.42, 5], "3cr9", "29yu"),
  "a3-lk3": aStair(3, [-95.7, 0.58, 35.6], "16b0", "4dge"),
  "a4-lk3": aStair(4, [-97.2, -0.44, 37.5], "16b0", "4dge"),
  "a1-lk2": aStair(1, [-137.6, 0.64, 50.4], "16as", "29zj"),
  "a4-lk2": aStair(4, [-139.3, -0.48, 52.3]),
  "a4-lk10": aStair(4, [236, -0.5, 53]),
  "a3-lk9": aStair(3, [193.74, 0.61, 34.4], "16aw", "4dga"),
  "a4-lk9": aStair(4, [193.74, -0.45, 38.3], "16aw", "4dga"),
  "a-stack9": aStair(2, [195.8, 5.6, 35.2], "16aw", "4dga", {
    stack: true,
    eye: [-13.5, 11, -18.5],
  }),
  "a-stack8": aStair(2, [147, 3.8, 19], "168r", "3cry", {
    stack: true,
    eye: [-13.55, 9.1, -13.93],
  }),
  "a-stack3": aStair(3, [-95.5, 5.45, 34], "16b0", "4dge", {
    stack: true,
    eye: [-15.5, 11.8, -19],
  }),
  "g424-suite": gRoom("cvf"),
  "g424-plan": gRoom("cvf", { plan: 30 }),
  "g424-mobile": gRoom("cv0", { mobile: true, full: true }),
  "g424-start": gRoom("cux", {
    from: "v-78--floor-3--cvx",
    center: [-33, 0.5, -52.7],
    eye: [5.22, 17, 11],
  }),
  "g424-neighbor": gRoom("cv1", {
    from: "v-78--floor-3--cux",
    center: [-24, 0.4, -56.6],
    eye: [5.82, 19.2, 16.4],
  }),
  "g423-3d": gRoom("cut", { center: [-36, 0.3, -52], eye: [4.15, 15, 12] }),
  "g418-3d": gRoom("cv2", {
    from: "v-78--floor-3--cul",
    center: [-25, 0.46, -22.3],
    eye: [9, 11.9, 5.7],
  }),
  "g1-lk3": side("L", 0, {
    from: "v-78--floor-0--20p",
    to: "v-78--floor-1--6e5",
  }),
  "g2-lk3": side("L", 1, {
    from: "v-78--floor-0--20p",
    to: "v-78--floor-1--6e5",
  }),
  "g2-side": side("L", 1, {
    from: "v-78--floor-2--a3y",
    to: "v-78--floor-1--6e5",
  }),
  "g3-lk3": side("L", 2),
  "g4-lk3": side("L", 3),
  "g2-lk1": side("R", 1, {
    from: "v-78--floor-1--6ey",
    to: "v-78--floor-2--a3z",
  }),
  "g3-lk1": side("R", 2, {
    from: "v-78--floor-2--a4k",
    to: "v-78--floor-3--cw1",
  }),
  "g4-lk1": side("R", 3, {
    from: "v-78--floor-2--a4k",
    to: "v-78--floor-3--cw1",
  }),
  "g3-side-plan": side("L", 2, {
    from: "v-78--floor-2--a3y",
    to: "v-78--floor-1--6e5",
    plan: 11,
  }),
  "v1-lk1": side("V", 0),
  "b4-lk3": side("B", 3),
  g1: wide("g", 0),
  g2: wide("g", 1),
  g3: wide("g", 2),
  g4: wide("g", 3),
  "g3-plan": wide("g", 2, { plan: 14 }),
  "g3-hall": wide("g", 2, {
    center: [-5.62, 0.92, -25.5],
    eye: [3.7, 6.2, 11.76],
  }),
  "v3-hall": wide("v", 2, {
    center: [99.0, 0.92, -27.5],
    eye: [-4.1, 6.2, 11.65],
  }),
  "g3-hall-plan": wide("g", 2, { center: [-5.62, 0.92, -25.5], plan: 17 }),
  "v3-hall-plan": wide("v", 2, { center: [99, 0.92, -27.5], plan: 17 }),
  "g3-walk": wide("g", 2, {
    center: [-5.62, 0.85, -27.9],
    eye: [-0.1, 16.3, 13.3],
    from: "v-78--floor-1--6ds",
    to: "v-78--floor-2--a4l",
  }),
  "g2-route": wide("g", 1, {
    from: "v-78--floor-0--200",
    to: "v-78--floor-1--6dn",
  }),
  "g3-toilet": wide("g", 2, {
    from: "v-78--floor-1--6ds",
    to: "v-78--floor-2--a4l",
  }),
  "g3-dest": wide("g", 2, {
    from: "v-78--floor-1--6ds",
    to: "v-78--floor-3--cv3",
  }),
  "g4-dest": wide("g", 3, {
    from: "v-78--floor-1--6ds",
    to: "v-78--floor-3--cv3",
  }),
  v1: wide("v", 0),
  v2: wide("v", 1),
  v3: wide("v", 2),
  v4: wide("v", 3),
  b1: wide("b", 0),
  b2: wide("b", 1),
  b3: wide("b", 2),
  b4: wide("b", 3),
  d1: wide("d", 0),
  d2: wide("d", 1),
  d3: wide("d", 2),
  d4: wide("d", 3),
  "grand-lower": grand,
  "grand-a1": {
    ...grand,
    floor: 1,
    center: [49.5, 0.25, -17],
    eye: [-2, 20, 19],
  },
  "grand-ivc": {
    ...grand,
    floor: 1,
    center: [48.5, 0.25, -18],
    eye: [-3, 23, 11],
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-1--6az",
  },
  "grand-deck": {
    ...grand,
    center: [49.5, 0.25, -17.5],
    eye: [-3, 18, 14],
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-4--dfg",
  },
  "grand-upper": {
    ...grand,
    floor: 3,
    center: [49.5, -1.1, -17.5],
    eye: [0.6, 33, 12],
  },
  "grand-plan": { ...grand, plan: 30 },
  "grand-route": {
    ...grand,
    floor: 3,
    center: [49.5, 0.9, -14],
    eye: [-1.7, 30, 9],
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-4--dfg",
  },
  "iit-3d": iit,
  "iit-rooms": {
    ...iit,
    floor: 4,
    center: [47.55, 0.14, -8.7],
    eye: [-2.9, 30, -15],
  },
  "iit-422": { ...iit, floor: 4, center: [39.6, 0.68, -8.55], eye: [-6, 9, 7] },
  "laser-316": {
    campus: "v-78", floor: 2, center: [89.96,0.67,-25.29], eye: [7.6,10.4,4.2],
  },
  "laser-316-plan": {
    campus: "v-78", floor: 2, center: [89.96,0.67,-25.29], eye: [0,1,1], plan: 8,
  },
  ...Object.fromEntries(["prompt","to","from"].map(side=>{
    const ref="s-20--floor-0--126";
    const gate="s-20--floor-0--11j";
    return ["canteen-toilet-"+side, {
      campus:"s-20", floor:1, mobile:true, full:true, gap:"нет непрерывного пути",
      checkMarks:1, from:side==="from"?ref:gate, to:side==="from"?gate:ref,
      chooseMark: side==="prompt"?undefined:[side,"s-20--floor-0--14n"],
    }];
  })),
  "marks-188-route": {
    campus:"s-20", floor:1, mobile:true, full:true,
    from:"s-20--floor-0--11j", to:"s-20--floor-0--11v", gap:"нет непрерывного пути", checkMarks:3,
  },
  "marks-r116-route": {
    campus:"v-86", floor:1, mobile:true, full:true,
    from:"v-86--floor-3--2ni", to:"v-86--floor-3--2ue", gap:"нет непрерывного пути", checkMarks:1,
  },
  "marks-300-return": {
    campus:"s-20", floor:3, mobile:true, full:true,
    to:"s-20--floor-0--11j", from:"s-20--floor-2--2ux", gap:"нет непрерывного пути", checkMarks:1,
    chooseMark:["from","s-20--floor-2--2tq"],
  },
  "marks-two-click": {
    campus:"s-20", floor:1, mobile:true, full:true,
    from:"s-20--floor-0--11j", to:"s-20--floor-0--143", gap:"нет непрерывного пути", checkMarks:1,
    chooseMark:["to","s-20--floor-0--10v"],
  },
  "marks-401-last": {
    campus:"s-20", floor:4, room:"s-20--floor-3--3bd", mobile:true, full:true, cardMarks:6,
    viewport:{width:320,height:640}, selectPeer:"s-20--floor-3--3cn",
  },
  "marks-401-card": {
    campus:"s-20", floor:4, room:"s-20--floor-3--3bd", mobile:true, full:true, cardMarks:6,
  },
  "marks-188-card": {
    campus:"s-20", floor:1, room:"s-20--floor-0--12j", full:true, cardMarks:4,
  },
  "marks-r116-card": {
    campus:"v-86", floor:1, room:"v-86--floor-3--2ue", mobile:true, full:true, cardMarks:3,
  },
  ...Object.fromEntries([
    ["m127-gap","v-86--floor-3--2w1", "М-127/9",false, false],
    ["m127","v-86--floor-3--2w1", "М-127/9"],
    ["m127-back","v-86--floor-3--2ux", "М-127/6",true],
    ["k205","v-86--floor-4--4ee","площадки у К-205"],
    ["l036","v-86--floor-0--ii","площадки у Л-021"],
    ["s22","s-20--floor-0--112","коридора у 2.3"],
    ["06a-back","s-20--floor-3--3di","двери 401 в торце холла",true],
    ["k115","v-86--floor-3--2qq","двери К-116"],
    ["z08","v-86--floor-4--4gk","двери актового зала"],
    ["z09-back","v-86--floor-4--4gz","двери актового зала",true],
  ].map(([name,target,checkReference,reverse=false,selectReference=true])=>{
    const campus=target.slice(0,4);
    const gate=campus==="v-86"?entrance86:"s-20--floor-0--11j";
    return ["ref-"+name,{
      campus, floor: 1, checkReference, selectReference, full:true, mobile:true,
      from: reverse?target:gate, to: reverse?gate:target,
      viewport: name.startsWith("m127")?{width:320,height:640}:undefined,
    }];
  })),
  ...Object.fromEntries([
    ["landings", "v-86--floor-8--6uq", "v-86--floor-5--5bi", "Площадка О", false],
    ["landings-back", "v-86--floor-5--5bi", "v-86--floor-8--6uq", "Площадка Т"],
    ["m127", "v-86--floor-3--2uu", "v-86--floor-3--2vj", "М-127/10"],
    ["two-floors", "s-20--floor-0--112", "s-20--floor-3--3di", "Дверь 401"],
    ["l-t", "v-86--floor-0--h4", "v-86--floor-5--5bm", "Л-021"],
  ].map(([name, from, to, checkReference, selectReference = true]) => [
    "between-"+name, {
      from, to, checkReference, selectReference, between:true,
      campus: from.slice(0,4), floor:1, full:true, mobile: name!=="m127",
      viewport: name.startsWith("landings")? {width:320,height:640}:undefined,
    },
  ])),
  "sensors-111-card": {
    campus:"s-20", floor:1, room:"s-20--floor-0--13y",
    full:true,mobile:true,expandPlace:true,
  },
  "composites-2-card": {
    campus:"s-20", floor:1, room:"s-20--floor-0--10v",
    full:true,mobile:true,expandPlace:true,
  },
  "diagnostics-203-card": {
    campus: "v-78", floor: 1, room: "v-78--floor-1--6cw",
    full: true, mobile: true, expandPlace: true,
  },
  "inventory-radios": {
    campus:"v-78", floor:1, query:"Радиоволновые технологии", expectInventory:["v-78--floor-1--6ce","v-78--floor-1--6bw"],
    full:true, mobile:true,
  },
  "inventory-v86": {
    campus:"v-86", floor:1, query:"Масс спектрометрия", expectInventory:["v-86--floor-4--4fl"],
    subject:"Масс-спектрометрия", full:true, mobile:true, viewport:{width:320,height:640},
  },
  "inventory-s20": {
    campus:"s-20", floor:1, query:"Безопасность сетей ЭВМ", expectInventory:["s-20--floor-1--1zs"],
    subject:"Управление информационной безопасностью", full:true, mobile:true, viewport:{width:280,height:653},
  },
  "inventory-mp1": {
    campus:"mp-1", floor:1, query:"Термокатализ углеводородов А-502", expectInventory:["mp-1-floor5--room--c2ef4529b8ca18af"],
    subject:"Термокатализ углеводородов", full:true,
  },
  "inventory-route": {
    campus:"v-78", floor:2, full:true, mobile:true, inventoryRoute:true,
  },
  ...Object.fromEntries([
    ["g424","v-78",3,"v-78--floor-3--cux","v-78--floor-3--cvi"],
    ["g201","v-78",1,"v-78--floor-1--6eh","v-78--floor-1--6eo"],
    ["k112","v-86",1,"v-86--floor-3--2rh","v-86--floor-3--2ni"],
    ["s244","s-20",2,"s-20--floor-1--1y3","s-20--floor-0--11j"],
    ["altair","v-86",2,"v-86-floor2-area-225","v-86--floor-4--4jx"],
  ].map(([name,campus,floor,room,toFromAisle])=>["aisle-"+name,{
    campus, floor, room, toFromAisle, full:true, mobile:true,
  }])),
  ...Object.fromEntries([
    ["n105",1,"3--2pn","3--2qg"],
    ["n114",1,"3--2pr","3--2r2"],
    ["n111",1,"3--2qb","3--2r0"],
    ["z08",2,"4--4gk","4--4gb"],
    ["3-22",2,"4--4e9","4--4gb"],
    ["o605",6,"8--6um","8--6ur"],
    ["storage",6,"8--6u9","8--6u8"],
    ["l103",1,"3--2o9","3--2nk"],
  ].map(([name,floor,id,next])=>["near-"+name,{
    campus:"v-86", floor, room:"v-86--floor-"+id, nearRoom:"v-86--floor-"+next,
    full:true, mobile:true, viewport:{width:320,height:645},
  }])),
  ...Object.fromEntries([
    ["gallery","v-78",1,"v-78--floor-1--6eh",4,1,false,390],
    ["lab","v-78",1,"v-78--floor-1--6bx",1,0,false,320],
    ["plan","v-78",1,"v-78--floor-1--6dt",1,0,true,360],
    ["multi","v-78",1,"v-78--floor-1--6ak",13,12,false,320],
    ["dining","v-86",1,"v-86--floor-3--2r3",1,0,false,337],
    ["north","v-86",1,"v-86--floor-3--2py",1,0,true,320],
    ["three","s-20",1,"s-20--floor-0--10b",1,0,false,280],
    ["s191","s-20",1,"s-20--floor-0--12x",1,0,true,320],
    ["sign","mp-1",1,"mp-1-floor1--room--3f7b8b09b7880040",2,1,false,390],
    ["sign-plan","mp-1",1,"mp-1-floor1--room--3f7b8b09b7880040",2,0,true,390],
  ].map(([name,campus,floor,room,count,index,flat,width])=>["opening-"+name,{
    campus,floor,room,opening:{count,index,flat},full:true,mobile:true,viewport:{width,height:width<360?650:830},
  }])),
  "thin-223": {
    campus:"v-86", floor:3, room:"v-86--floor-5--58q",
    full:true, mobile:true, viewport:{width:320,height:645},
  },
  "g201-card": {
    campus: "v-78",
    floor: 1,
    room: "v-78--floor-1--6dt",
    full: true,
    mobile: true,
    expandPlace: true,
  },
  "g201-route-mobile": {
    campus: "v-78",
    floor: 1,
    from: "v-78--floor-1--6eh",
    to: "v-78--floor-1--6ef",
    full: true,
    mobile: true,
  },
  "g210-card": {
    campus:"v-78", floor:1, room:"v-78--floor-1--6e0",
    full:true, mobile:true,expandPlace:true,
  },
  "g424-card": {
    campus:"v-78", floor:3, room:"v-78--floor-3--cux",
    full:true, mobile:true,expandPlace:true,
  },
  "assembly-412-card": {
    campus:"v-78", floor:3, room:"v-78--floor-3--ct2",
    full:true, mobile:true,expandPlace:true,
  },
  "radio-202-card": {
    campus:"v-78", floor:1, room:"v-78--floor-1--6bx",
    full:true, mobile:true,expandPlace:true,
  },
  "radio-210-card": {
    campus:"v-78", floor:1, room:"v-78--floor-1--6bm",
    full:true, mobile:true,expandPlace:true,
  },
  "radio-215-card": {
    campus:"v-78", floor:1, room:"v-78--floor-1--6be",
    full:true, mobile:true,expandPlace:true,
  },
  "geo-217-narrow": {
    campus: "v-78", floor: 1, room: "v-78--floor-1--6bt",
    full: true, mobile: true, expandPlace: true, viewport: {width:280,height:653},
  },
  "geo-217-card": {
    campus: "v-78", floor: 1, room: "v-78--floor-1--6bt",
    full: true, mobile: true, expandPlace: true,
  },
  "laser-316-card": {
    campus: "v-78", floor: 2, room: "v-78--floor-2--a1v",
    full: true, mobile: true, expandPlace: true,
  },
  "iit-423": { ...iit, floor: 4, center: [56, 0.68, -8.52], eye: [3.8, 11, 7] },
  "iit-head": { ...iit, center: [48.69, 2.4, -9.6], eye: [1.2, 6.1, 10.6] },
  "iit-upper": {
    ...iit,
    floor: 4,
    center: [48.69, -1, -9],
    eye: [1.9, 14, -4.7],
  },
  "iit-plan": { ...iit, plan: 13 },
  "iit-full": {
    ...iit,
    full: true,
    room: "photo-stair:v-78-floor3-photo-stair-small-straight",
  },
  "iit-route": {
    ...iit,
    from: "v-78--floor-3--cqy",
    to: "v-78--floor-4--dfg",
    eye: [-4.3, 14, -9],
  },
  "iit-side": {
    ...iit,
    from: "v-78--floor-3--cqy",
    to: "v-78--floor-3--crj",
    eye: [-4.3, 14, -9],
  },
};
const version = after ? "after" : "before";
const repo = after ? root : path.join(cache, "base");
const dir = path.join(cache, "shots", version);
await fs.mkdir(dir, { recursive: true });
const server = await createServer({
  root: repo,
  cacheDir: path.join(cache, "vite-" + version),
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
});
await server.listen();
const url = server.resolvedUrls.local[0];

async function render(browser, name, c) {
  const viewport =
    c.viewport ||
    (c.mobile ? { width: 390, height: 844 } : { width: 1440, height: 940 });
  const page = await browser.newPage({
    viewport,
    locale: "ru-RU",
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
    serviceWorkers: "block",
  });
  const failures = [];
  page.on("pageerror", (error) => failures.push(String(error)));
  page.on("console", (msg) => {
    if (msg.type() === "error") failures.push(msg.text());
  });
  const hash = new URLSearchParams({
    campus: c.campus,
    floor: c.campus + "-floor" + c.floor,
  });
  if (c.exterior) hash.set("projection", "building");
  for (const key of ["from", "to", "room"]) if (c[key]) hash.set(key, c[key]);
  const start = performance.now();
  try {
    await page.goto(url + "#" + hash.toString());
    const showPicker = c.dialog && after;
    if (c.adjacent && after) {
      const dialog=page.locator("#route-choice-dialog[open]");
      await dialog.waitFor({ timeout: 15000 });
      const heading=await dialog.locator("#route-choice-title").innerText();
      if (heading!=="Как пройти между помещениями?" ||
        await dialog.locator(".route-choice").count()!==2 ||
        await dialog.evaluate(el=>el.scrollWidth>el.clientWidth+1) ||
        (c.doorWarning && !(await dialog.innerText()).includes("Проход не подтверждён")))
        throw Error("Unexpected doorway choices");
      if (await page.evaluate(()=>window.__atlas?.routes.getRoute()?.ok)) throw Error("Unrequested choice");
    }
    if (showPicker) {
      const picker = page.locator("#route-choice-dialog[open]");
      await picker.waitFor({ timeout: 8000 });
      await page.evaluate(() => document.fonts.ready);
      if (!c.adjacent && !/из корпуса И/.test(await picker.innerText()))
        throw Error("Reverse title");
      await page.screenshot({
        path: path.join(dir, name + ".png"),
        animations: "disabled",
      });
      await picker.locator("#route-choice-close").click();
    }
    const choice =
      (after && c.backChoice) ||
      c.choice ||
      (after && c.to === "v-78--floor-1--6h2" && c.from === "v-78--floor-2--9yb"
        ? "Через библиотеку"
        : null);
    if (choice)
      await page
        .locator("#route-choice-dialog button")
        .filter({ hasText: choice })
        .click();
    await page.waitForFunction(() => window.__atlas?.state.floorData.length);
    if (after && c.adjacent && c.dialog) {
      await page.waitForFunction(()=>document.querySelector("#route-status")?.textContent?.includes("Выберите вариант"));
      if (await page.evaluate(()=>window.__atlas?.routes.getRoute()?.ok)) throw Error("Cancel picked a door");
    }
    if (after && (c.backChoice || (c.adjacent && c.choice))) {
      const option = c.adjacent ? (/коридор|холл/.test(c.choice)?"corridor":"shared-door") :
        c.backChoice === "По улице" ? "street" : "library";
      await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
      const chosen = await page.evaluate(
        () => window.__atlas.routes.getRoute().routeOptionId,
      );
      if (option !== chosen) throw Error("Wrong reverse route");
      const saved = new URL(page.url()).hash;
      if (new URLSearchParams(saved.slice(1)).get("routeOption") !== chosen)
        throw Error("Missing reverse option in hash: " + saved);
      await page.reload();
      await page.waitForFunction(
        (option) => window.__atlas?.routes.getRoute()?.routeOptionId === option,
        chosen,
        { timeout: 10000 },
      );
      if (await page.locator("#route-choice-dialog[open]").count())
        throw Error("Choice repeated");
      if (c.adjacent) {
        const route = await page.evaluate(()=>window.__atlas.routes.getRoute());
        if (!route.adjacentDoor || route.start.roomId!==c.from || route.end.roomId!==c.to ||
          route.edges.filter(e=>e.kind==="door").length!==(option==="corridor"?2:1) ||
          (c.doorWarning && option==="shared-door" && !route.steps[0].text.includes("Проход не подтверждён")))
          throw Error("Door choice changed after reload");
      }
    }
    const load = Math.round(performance.now() - start);
    const stats = await page.evaluate((c) => {
      const { scene, state, routes, chooseFloor, getStats } = window.__atlas;
      const floorId = c.campus + "-floor" + c.floor;
      const route = routes.getRoute();

      if (c.from && !route?.ok && !c.dialog && !c.gap && !c.checkReference)
        throw new Error("Cannot build " + c.from + " → " + c.to);
      if (!c.full) {
        if (c.exterior) {
          if (state.mode !== "overview") throw Error("Exterior unavailable");
        } else if (c.from)
          routes.showFloor(floorId, false, { sportsUpper: c.upper });
        else
          chooseFloor(floorId, {
            fit: false,
            sportsFocus: c.lower,
            sportsUpper: c.upper,
          });
        scene.setProjection(Boolean(c.plan), { fit: false });
        scene.setCleanMap(!c.labels);
        if (c.stack) scene.setRouteOverview(true, { focusFloorId: floorId });
        scene.transition = null;
        const { camera, controls } = scene;
        const target = controls.target.clone().set(...c.center);
        const eye = target.clone().set(...c.eye);
        const aspect = scene.perspectiveCamera.aspect;
        if (c.plan) {
          camera.up.set(0, 0, -1);
          eye.set(0, (camera.near + camera.far) / 2, 0);
          camera.top = c.plan / 2;
          camera.bottom = -camera.top;
          camera.left = -camera.top * aspect;
          camera.right = -camera.left;
          camera.zoom = 1;
        } else camera.up.set(0, 1, 0);
        const host = scene.host.getBoundingClientRect();
        const right = camera.up.clone().cross(eye).normalize();
        const half = c.plan
          ? c.plan / 2
          : eye.length() * scene.cameraHalfFovTangent();
        const offset = ((host.left + host.width / 2 - 890) * 2) / host.height;
        target.addScaledVector(right, offset * half);
        camera.position.copy(target).add(eye);
        controls.target.copy(target);
        camera.lookAt(target);
        camera.updateProjectionMatrix();
        controls.update();
        scene.invalidate();
      }
      return {
        id: state.floor?.id,
        plan: scene.plan,
        stats: getStats(),
        furniture: (() => {
          let data = [];
          scene.hallDetails?.traverse((group) => {
            if (!group.userData?.observedRoomIds) return;
            group.traverse((m) => {
              if (m.isInstancedMesh)
                data.push([
                  m.name,
                  m.count,
                  m.instanceMatrix.count,
                  (m.geometry.index?.count ||
                    m.geometry.attributes.position.count) / 3,
                ]);
            });
          });
          return data;
        })(),
        route: route?.steps?.map((s) => s.text),
        selected: state.selected?.id,
        stages: scene.routeStages?.map((s) => [
          s.floorId,
          s.group.position.toArray(),
        ]),
        highlightedStairBatches: scene.routeStages?.map((s) => {
          const batches = [];
          s.group.traverse((o) => {
            if (o.userData.routeStair)
              batches.push([
                o.renderOrder,
                o.material.opacity,
                o.material.depthWrite,
              ]);
          });
          return batches;
        }),
        connections: scene.routeLayers?.filter((l) =>
          l.group.children.some(
            (o) => o.userData.status === "source-stair-placement-approximate",
          ),
        ).length,
      };
    }, c);
    if (c.gap && after) {
      await page.waitForFunction(
        (gap) =>
          document.querySelector("#route-status")?.textContent?.includes(gap),
        c.gap,
        { timeout: 5000 },
      );
    }
    if (c.directory) {
      const external = ["sh-23", "sg-22", "u-7", "stavropol", "fryazino"].includes(c.directory);
      const group = page.locator(
        external ? "#campus-switcher-menu" : "#settings-campus-materials",
      );
      const links = group.locator(
        "a[href^='https://virtual-excursions.mirea.ru/']",
      );
      if (external) {
        await page.locator("#campus-directory-open").click({ timeout: 5000 });
        await group
          .locator('[data-directory-campus="' + c.directory + '"]')
          .click({ timeout: 5000 });
        await page.keyboard.press("End");
        if (
          !(await group
            .locator("a:last-child")
            .evaluate((el) => el === document.activeElement))
        )
          throw Error("Keyboard end");
        await page.keyboard.press("Home");
      } else {
        await page.locator("#settings-open").click({ timeout: 5000 });
        await group.scrollIntoViewIfNeeded();
      }
      if (after) {
        const { campusDirectory } = await import(
          "../../src/data/campus-directory.js"
        );
        const expected = campusDirectory.find(
          (d) => d.id === c.directory,
        ).tours || [];
        const actual = await links.evaluateAll((items) =>
          items.map((a) => [a.href, a.innerText]),
        );
        if (
          actual.length !== expected.length ||
          expected.some(
            ([url, label], i) =>
              url !== actual[i][0] || !actual[i][1].includes(label),
          )
        )
          throw Error("Materials mismatch " + JSON.stringify(actual));
        if (await group.evaluate((e) => e.scrollWidth > e.clientWidth + 1))
          throw Error("Clipped links");
        if (c.checkDirectoryGuide) {
          const guide = group.locator(".directory-guide");
          await guide.evaluate((el) => {
            el.scrollIntoView({block: "center", behavior: "instant"});
            if (el.scrollWidth > el.clientWidth + 1)
              throw Error("Guide clipped");
            for (const svg of el.querySelectorAll("svg")) {
              const {width, height} = svg.viewBox.baseVal;
              for (const label of svg.querySelectorAll("text")) {
                const b = label.getBoundingClientRect();
                const r = svg.getBoundingClientRect();
                if (b.left < r.left-1 || b.right > r.right+1 || b.top < r.top-1 || b.bottom > r.bottom+1 ||
                    b.height < 9 || !width || !height)
                  throw Error("Clipped guide text " + label.textContent);
              }
            }
          });
        }
      }
    }
    if (c.query) {
      await page.keyboard.press("/");
      await page.locator("#search").fill(c.query, { timeout: 5000 });
      await page
        .locator(
          !after && c.emptyBefore
            ? "#results .search-empty"
            : "#results button.place-result",
        )
        .first()
        .waitFor({ state: "visible", timeout: 6000 });
    }
    if (after && c.expectInventory) {
      for (const id of c.expectInventory) {
        const button=page.locator(`#results button[data-id="${id}"]`);
        await button.waitFor({state:"visible",timeout:6000});
        if (!(await button.innerText()).includes(c.subject || c.query)) throw Error("Missing subject in results");
        if (c.subject) {
          await button.click();
          await page.waitForFunction(id=>window.__atlas.state.selected?.id===id,id,{timeout:8000});
          const card=page.locator("#room-card");
          if ((await card.locator(".eyebrow").innerText()).toLowerCase() !== c.subject.toLowerCase() ||
            !(await card.locator(".source-status").innerText()).includes("перечню"))
            throw Error("Missing inventory source in card");
        }
      }
    }
    if (after && c.inventoryRoute) {
      await page.locator("#route-open").click();
      for (const [field,q,id,label] of [
        ["from","Д-203",null,"Д-203"],
        ["to","Робототехника","v-78--floor-1--6e0","Г-210"]
      ]) {
        const input = page.locator("#route-"+field);
        await input.fill(q);
        const item = page.locator(id ? `#route-results [data-id="${id}"]` : "#route-results [data-id]").first();
        if (id && !(await item.innerText()).includes("Мобильная робототехника"))
          throw Error("Missing subject in route search");
        await item.click();
        if (await input.inputValue() !== label) throw Error("Wrong inventory destination");
      }
      await page.locator("#route-build").click();
      await page.waitForFunction(()=>window.__atlas.routes.getRoute()?.ok,undefined,{timeout:10000});
      if (new URLSearchParams(new URL(page.url()).hash.slice(1)).get("to")!=="v-78--floor-1--6e0")
        throw Error("Route chose a different room");
    }
    if (c.checkGuide && after) {
      const shown = await page.locator("#results .search-empty").innerText();
      if (!shown.includes(c.checkGuide) ||
        (await page.locator("#results button.guide-area").count()) !== 1 ||
        (await page.locator("#results button[data-id]").count()) !== 0)
        throw Error("Unverified room used as a pin or guide missing: " + shown);
      if (c.survey) {
        const panel = page.locator("#results figure.area-survey");
        await panel.scrollIntoViewIfNeeded();
        const valid = await panel.evaluate((node, caption) => {
          const svg = node.querySelector("svg[role=img][aria-label]");
          if (!svg || !svg.textContent.includes(caption) ||
            !node.querySelector("figcaption")?.textContent.includes("без масштаба")) return false;
          const frame = svg.getBoundingClientRect();
          const labels = Array.from(svg.querySelectorAll("text"), t => t.getBoundingClientRect());
          return frame.width > 200 && labels.every((t,i) => t.left >= frame.left && t.top >= frame.top &&
            t.right <= frame.right && t.bottom <= frame.bottom &&
            labels.slice(i+1).every(u=> t.right <= u.left || t.left >= u.right ||
              t.bottom <= u.top || t.top >= u.bottom));
        }, c.survey);
        if (!valid) throw Error("Clipped or missing interior diagram " + c.survey);
      }
      if (c.followGuide) {
        await page.locator("#results button.guide-area").click({timeout:5000});
        await page.waitForFunction(floor => window.__atlas?.state?.floor?.id === floor &&
          !window.__atlas.state.selected && !window.__atlas.routes.getRoute(), c.followGuide, {timeout:8000});
        await page.waitForTimeout(800);
      }
    }
    if (after && c.printerSection) {
      const first=page.locator("#route-section-first");
      const second=page.locator("#route-section-second");
      await second.waitFor({state:"visible",timeout:6000});
      if (!(await first.innerText()).includes("класс") ||
          !(await second.innerText()).includes("верстак") ||
          await page.evaluate(()=>!!window.__atlas.routes.getRoute()))
        throw Error("Unexpected route before selecting a part of 185");
      const verify=async ()=>{
        await page.waitForFunction(({from,to,printerSection})=>{
          const route=window.__atlas?.routes.getRoute();
          const p=new URLSearchParams(location.hash.slice(1));
          return route?.partial && route.routeSection?.id===printerSection &&
            route.nodes.every(n=>n.areaId==="s-20--floor-0--12a") &&
            p.get("routeOption")===printerSection && p.get("from")===from && p.get("to")===to;
        },c,{timeout:8500});
        if (await page.locator("#route-panel").getAttribute("data-guiding")==="true")
          throw Error("Auto-start inside 185");
      };
      await (c.printerSection==="classroom"?first:second).click({timeout:5000});
      await verify();
      await page.reload();
      await verify();
      if (!c.mobile) {
        await page.locator("#route-dock-next").click({timeout:5000});
        await page.locator("#route-steps").waitFor({state:"visible",timeout:4500});
        if (!(await page.locator("#route-steps").innerText()).includes("вдоль принтеров"))
          throw Error("Indoor cue missing after reload");
      }
    }
    if (after && c.checkReference) {
      const button = page.locator("#route-section-first");
      await button.waitFor({state:"visible",timeout:6000});
      if (!(await button.innerText()).includes(c.checkReference) ||
          await page.evaluate(() => !!window.__atlas.routes.getRoute()) ||
          await page.locator("#route-section-second").isVisible())
        throw Error("Incorrect initial landmark or unsolicited route");
      if (c.selectReference) {
        const verify = async () => {
          await page.waitForFunction(({from,to,between})=>{
            const route=window.__atlas?.routes.getRoute();
            const p=new URLSearchParams(location.hash.slice(1));
            const id = between ? "between" : "reference";
            if (between && (route?.firstLeg?.geometryAvailable!==false ||
                route?.lastLeg?.geometryAvailable!==false ||
                route?.steps?.at(-1)?.kind!=="manual-entry")) return false;
            return route?.partial && route.routeSection?.id===id &&
              p.get("routeOption")===id && p.get("from")===from && p.get("to")===to;
          },c,{timeout:8500});
          if (await page.locator("#route-panel").getAttribute("data-guiding")==="true")
            throw Error("Auto-start after landmark selection");
        };
        await button.click({timeout:5000});
        await verify();
        await page.reload();
        await verify();
      }
    }
    if (c.cardMarks && after) {
      const group = page.locator("#room-card .numbered-places");
      await group.locator("summary").click({timeout:5000});
      if (await group.locator("button").count() !== c.cardMarks ||
          await group.evaluate(e => e.scrollWidth > e.clientWidth+1))
        throw Error("Wrong room comparison");
      if(c.selectPeer){
        await group.locator("button").last().click({timeout:5000});
        await page.waitForFunction(id=>new URLSearchParams(location.hash.slice(1)).get("room")===id,c.selectPeer,{timeout:5000});
      }
    }
    if (c.checkMarks && after) {
      const buttons = page.locator("#route-other-marks button");
      await buttons.first().waitFor({state:"visible",timeout:5000});
      if(await buttons.count() !== c.checkMarks || await page.evaluate(() => !!window.__atlas.routes.getRoute()))
        throw Error("Wrong alternative count or unrequested substitution");
      if (c.chooseMark) {
        await buttons.first().click();
        await page.waitForFunction(([side,id])=>{
          const routes=window.__atlas.routes;
          return routes.getRoute()?.ok && routes.getEndpoints()[side]?.id === id &&
            new URLSearchParams(location.hash.slice(1)).get(side)===id;
        },c.chooseMark,{timeout:7500});
        if (await page.locator("#route-panel").getAttribute("data-guiding")==="true")
          throw Error("Auto-start after switching rooms");
      }
    }
    if (after && c.opening) {
      const area=page.locator("#room-card .room-openings");
      await area.waitFor({state:"visible",timeout:6000});
      const {count,index,flat}=c.opening;
      const controls=area.locator("button");
      if (await controls.count()!==count+1 || !(await area.innerText()).includes(c.campus==="mp-1"?"на схеме":"на плане"))
        throw Error("Opening label or count");
      if(flat) await page.evaluate(()=>window.__atlas.scene.setProjection(true,{fit:false}));
      await area.locator("summary").click();
      if(await area.evaluate(a=>a.scrollWidth>a.clientWidth+1)) throw Error("Opening panel clipped");
      for(const i of [index,count,index]) {
        await controls.nth(i).click({timeout:5000});
        await page.waitForFunction(()=>!window.__atlas.scene.transition,null,{timeout:5000});
        // In reduced motion the camera changes immediately, the renderer and
        // mobile sheet finish updating on the next frames.
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const problem=await page.evaluate(({i,room,count,flat})=>{
          const {scene,routes,state}=window.__atlas;
          if(state.selected?.id!==room || scene.selectedOpenings?.length!==count || scene.plan!==flat ||
            routes.getRoute()?.ok || !scene.selection.getObjectByName("selection-openings"))return "Lost opening or selected a route";
          const active=document.querySelector("#room-card [data-opening][aria-pressed=true]");
          if(i===count)return active ? "Opening still selected after reset" : "";
          if (active?.dataset.opening!==scene.selectedOpenings[i].id) return "Wrong active opening";
          const [x,z]=scene.selectedOpenings[i].center;
          const mesh=scene.selection.getObjectByName("selection-openings");
          const y=mesh.geometry.attributes.position.getY(i*18+15);
          scene.camera.updateMatrixWorld();
          const p=scene.controls.target.clone().set(x,y,z).project(scene.camera);
          const rect=scene.renderer.domElement.getBoundingClientRect();
          const left=rect.x+rect.width*(1+p.x)/2,top=rect.y+rect.height*(1-p.y)/2;
          const card=document.querySelector("#room-card").getBoundingClientRect();
          if(left<rect.left || left>=rect.right || top<rect.top || top>=rect.bottom ||
            (left>=card.left && left<card.right && top>=card.top && top<card.bottom))
            return JSON.stringify({i,left,top,card,x,y,z,target:scene.controls.target,padding:scene.lastFitPadding});
        },{i,room:c.room,count,flat});
        if(problem){
          await page.screenshot({path:path.join(dir,name+"-check.png")});
          throw Error(problem);
        }
      }
    }
    if (after && c.nearRoom) {
      const area=page.locator("#room-card .entrance-hint");
      await area.waitFor({state:"visible",timeout:6000});
      if (!(await area.innerText()).includes("Ориентир на плане")||
          await area.evaluate(a=>a.scrollWidth>a.clientWidth+1))
        throw Error("Missing or clipped neighbour hint");
      await area.locator("button").click();
      await page.waitForFunction(id=>window.__atlas.state.selected?.id===id,c.nearRoom,{timeout:6000});
      if(await page.evaluate(()=>!!window.__atlas.routes.getRoute()))throw Error("Unrequested route to adjacent area");
      await page.goto(url + "#" + hash.toString());
      await page.waitForFunction(id=>window.__atlas?.state?.selected?.id===id,c.room,{timeout:10000});
    }
    if (after && c.toFromAisle) {
      await page.locator("#room-from").click();
      await page.evaluate(async ({room,toFromAisle})=>{
        const {routes,state}=window.__atlas;
        const loc=state.userLocation;
        if(!loc?.roomAisle || loc.placeId!==room || routes.getEndpoints().from?.id!==room)
          throw Error("Lost named origin "+JSON.stringify(loc));
        const destination=state.search.find(p=>p.id===toFromAisle);
        if(!destination || !routes.useCurrentLocation({open:false,quiet:true}))
          throw Error("Invalid aisle point or destination");
        routes.setEndpoint("to",destination,{open:true,focus:false});
        await routes.build({allowAutoStart:false});
      },c);
      await page.waitForFunction(({toFromAisle})=>{
        const {routes,state}=window.__atlas;
        const r=routes.getRoute(),p=state.userLocation?.point;
        return r?.ok && r.start.endpointKind==="user-location" &&
          r.end.roomId===toFromAisle && r.start.point.every((v,i)=>Math.abs(v-p[i])<.00001);
      },c,{timeout:8500});
    }
    if ((c.expandPlace || c.subject) && after) {
      const card = page.locator("#room-card");
      if (c.expandPlace) await card.locator(".place-details summary").click();
      const clipped = await card.evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el.querySelector(".eyebrow"));
        const close = el.querySelector(".card-close").getBoundingClientRect();
        return [...range.getClientRects()].some(r =>
          r.right > close.left && r.top < close.bottom && r.bottom > close.top);
      });
      if (clipped) throw Error("Place type overlaps the close button");
    }
    if (after && ["sensors-111-card","composites-2-card","diagnostics-203-card"].includes(name)) {
      const survey = page.locator("#room-card .room-survey");
      const caption = survey.locator("figcaption");
      await caption.waitFor({state:"visible"});
      await page.waitForFunction(() => {
        const f=document.querySelector("#room-card .room-survey");
        const card=document.querySelector("#room-card").getBoundingClientRect();
        const text=f.querySelector("figcaption").getBoundingClientRect();
        const svg=f.querySelector("svg").getBoundingClientRect();
        return text.top>=card.top && text.bottom<=Math.min(card.bottom,innerHeight) &&
          svg.top>=text.bottom && svg.bottom<=Math.min(card.bottom,innerHeight)+1 &&
          f.scrollWidth<=f.clientWidth+1;
      },null,{timeout:4000});
    }
    if (c.techView && after) {
      const section = page.locator("#room-card .tech-stairs");
      const button = section.getByRole("button", {
        name: c.techView,
        exact: true,
      });
      await button.click({ timeout: 4000 });
      if ((await button.getAttribute("aria-pressed")) !== "true")
        throw Error("Wrong A128 panel");
      if (c.techCue && !((await section.locator("[aria-live]").innerText()).includes(c.techCue)))
        throw Error("Wrong A128 landmark");
      if ((await section.locator('button[aria-pressed="true"]').count()) !== 1 || (await section.locator("svg").count()) !== 1)
        throw Error("A128 selection");
      if (
        await section.evaluate((s) =>
          [s, ...s.querySelectorAll("button")].some(
            (el) => el.scrollWidth > el.clientWidth + 1,
          ),
        )
      )
        throw Error("A128 overflow");
      await page.waitForTimeout(380);
      const visibility = await section.evaluate(s=>{
        const area=s.closest(".sidebar-scroll").getBoundingClientRect();
        const text=s.querySelector("[aria-live]").getBoundingClientRect();
        const drawing=s.querySelector("svg").getBoundingClientRect();
        return [drawing.top - Math.max(0,area.top),Math.min(area.bottom,innerHeight)-text.bottom];
      });
      if (Math.min(...visibility)<-1) throw Error("A128 clipped diagram "+name+" "+visibility);
    }
    if (c.details) {
      await page.locator("#route-dock-next").click();
      await page.locator("#route-dock-details").click();
      await page.locator("#route-steps").waitFor({ state: "visible" });
      if(c.wingLevels) {
        const tabs=page.locator("#route-floor-chips button");
        if(await tabs.count()!==1 || (await tabs.innerText())!==c.wingLevels ||
           await tabs.evaluate(b=>b.scrollWidth>b.clientWidth+1))
          throw Error("Lost physical floors on a passage "+c.wingLevels);
      }
      if (c.showLast)
        await page
          .locator("#route-steps button")
          .last()
          .scrollIntoViewIfNeeded();
      if (c.focusCue) {
        await page
          .locator("#route-steps button")
          .filter({ hasText: c.focusCue })
          .first()
          .click({ timeout: 5000 });
        await page.waitForTimeout(800);
        if(c.visibleNumber && after)
          await page.locator(".map-label.room-number:visible")
            .filter({hasText:new RegExp("^"+c.visibleNumber+"$")})
            .first().waitFor({state:"visible",timeout:3500});
      }
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
    const result = await page.evaluate(() => window.__atlas.getStats());
    if (!result.drawCalls) throw Error("Empty frame " + name);
    if (after && c.adjacent && !c.dialog) {
      await page.evaluate(() => {
        const {scene,routes}=window.__atlas;
        const route=routes.getRoute();
        const rect=scene.host.getBoundingClientRect();
        const pins=scene.routeLayer.markers.filter(m=>["start","end"].includes(m.userData.routeMarker)).map(m=>{
          const p=m.getWorldPosition(m.position.clone()).project(scene.camera);
          return [rect.left+(1+p.x)*rect.width/2,rect.top+(1-p.y)*rect.height/2];
        });
        if (pins.length!==2 || Math.hypot(pins[0][0]-pins[1][0],pins[0][1]-pins[1][1])<22)
          throw Error("Pins overlap "+JSON.stringify(pins));
        const badges=scene.roomLabels.filter(l=>l.kind==="route" && l.el.offsetWidth>0);
        if (badges.length!==2) throw Error("Door captions: "+badges.length);
        for (const {el} of badges) {
          const box=el.getBoundingClientRect();
          if (pins.some(([x,y])=>x>box.left-10 && x<box.right+10 && y>box.top-10 && y<box.bottom+10))
            throw Error("Door caption overlaps pin "+el.innerText);
        }
        const note=document.querySelector("#route-dock-note");
        const summary=document.querySelector("#route-summary");
        if (!(note?.innerText.includes(route.adjacentNote) || summary?.innerText.includes(route.adjacentNote))) throw Error("Missing door note");
      });
    }
    const options = c.full
      ? {}
      : { clip: { x: 470, y: 140, width: 840, height: 660 } };
    if (!showPicker)
      await page.screenshot({
        ...options,
        path: path.join(dir, name + ".png"),
        animations: "disabled",
      });
    if (
      after &&
      name === "i-vestibule-choice" &&
      !(
        await page.locator("#next-floor-open").getAttribute("aria-label")
      ).includes("И · 1")
    )
      throw Error("Wrong entrance wing");
    if (after && c.signs) {
      const read = () =>
        page.evaluate(() => {
          const { floor, selected } = window.__atlas.state;
          return {
            id: selected?.id,
            side: selected?.symbolSide,
            level: floor.id,
            options: selected?.targets?.map((q) => q.sourceId) || [],
          };
        });
      const buttons = page.locator("#room-card [data-target]");
      let entry = await read();
      if (
        entry.id !== c.room ||
        (await buttons.count()) !== entry.options.length
      )
        throw Error("Wrong first card " + JSON.stringify(entry));
      for (const wanted of c.signs) {
        const index = entry.options.indexOf(wanted);
        if (index < 0)
          throw Error("Missing " + wanted + " from " + JSON.stringify(entry));
        await buttons.nth(index).click({ timeout: 4000 });
        const next = await read();
        if (
          next.id !== wanted ||
          entry.level === next.level ||
          next.side !== entry.side ||
          !next.options.includes(entry.id) ||
          (await buttons.count()) !== next.options.length
        )
          throw Error(
            "Wrong sign on adjacent sheet " +
              JSON.stringify({ entry, next, wanted }),
          );
        entry = next;
      }
      if (entry.id !== c.room) throw Error("Lost landing after round trip");
      console.log("MP-1 stair card", name, c.signs.length, "actions");
    }
    if (after && name === "tower-section") {
      const readLanding = async () =>
        page.evaluate(() => {
          const { selected, floor } = window.__atlas.state;
          return [
            floor.level,
            selected?.building,
            selected?.stairDirection,
            selected?.towerLanding,
            selected?.sourceIds?.[0],
          ];
        });
      const links = [5802, 5805, 5808, 5811, 5813, 5814];
      for (const level of [3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 2]) {
        const [start, b, direction, cell] = await readLanding();
        const dir = level - start;
        if (Math.abs(dir) !== 1 || b !== "О")
          throw Error("Lost tower at " + start);
        if (direction !== dir) {
          await page
            .locator("#room-card [data-stair-variant]")
            .click({ timeout: 3000 });
          const alternate = await readLanding();
          if (alternate[2] !== dir || alternate[3] !== cell)
            throw Error("Wrong branch " + alternate);
        }
        await page.locator("#room-card [data-target]").click({ timeout: 3000 });
        const [arrived, wing, back, , edge] = await readLanding();
        if (
          arrived !== level ||
          wing !== "О" ||
          back !== -dir ||
          edge !== "v-86:edge:" + links[Math.min(start, level) - 1]
        )
          throw Error("Wrong handoff " + [arrived, wing, back, edge]);
        if (level === 6) {
          await page
            .locator("#room-card details summary")
            .click({ timeout: 3000 });
          if (
            !/Уточните выход/.test(
              await page.locator("#room-card details").innerText(),
            )
          )
            throw Error("Exit warning lost");
        }
      }
    }
    if (
      after &&
      ["i-back-library", "i-back-street", "tower-transfer"].includes(name)
    ) {
      const transfer = name === "tower-transfer";
      const chips = page.locator("#route-floor-chips button");
      const labels = await chips.allTextContents();
      const expected = transfer
        ? ["С·2", "С·1 → К·1 → Т·1", "Т·2"]
        : [
            "И·2",
            name.endsWith("street") ? "И → двор → А" : "Библиотека",
            "А·2",
          ];
      if (labels.join("|") !== expected.join("|"))
        throw Error("Merged visits " + JSON.stringify(labels));
      const selected = () =>
        page
          .locator(
            '#route-steps button[aria-current="step"],#route-steps .active',
          )
          .first()
          .getAttribute("data-step", { timeout: 3000 });
      const start = await selected();
      let visits = [];
      for (const index of [2, 1, 0]) {
        if (!(await chips.first().isVisible()))
          await page.locator("#route-dock-details").click();
        await chips.nth(index).click({ timeout: 5000 });
        await page.waitForTimeout(740);
        if (name === "i-back-library" || transfer)
          await page.screenshot({
            path: path.join(dir, name + "-visit" + index + ".png"),
            animations: "disabled",
          });
        const info = await page.evaluate((index) => {
          const { scene, state, routes } = window.__atlas;
          const pts = routes
            .getRoute()
            .segments[index].points.map(([x, z]) =>
              scene.controls.target.clone().set(x, 0, z).project(scene.camera),
            )
            .map((v) => [
              ((v.x + 1) * innerWidth) / 2,
              ((1 - v.y) * innerHeight) / 2,
            ]);
          const xx = pts.map((p) => p[0]),
            yy = pts.map((p) => p[1]);
          return {
            points: [
              Math.min(...xx),
              Math.max(...xx),
              Math.min(...yy),
              Math.max(...yy),
            ],
            floor: state.floor.id,
            header: document
              .querySelector("#next-floor-open")
              .getAttribute("aria-label"),
            active: Array.from(
              document.querySelectorAll("#route-floor-chips .active"),
              (e) => e.textContent,
            ),
            center: [scene.controls.target.x, scene.controls.target.z],
          };
        }, index);
        visits.push(info);
        const [left, right, top, bottom] = info.points;
        if (
          ![left, right, top, bottom].every(Number.isFinite) ||
          left < 0 ||
          right > viewport.width ||
          top < 60 ||
          bottom > 650
        )
          throw Error("Visit under controls " + JSON.stringify(info));
        if (
          (await selected()) !== start ||
          info.active.join() !== labels[index]
        )
          throw Error(
            "Moved guidance step or wrong active visit " + JSON.stringify(info),
          );
      }
      if (
        !visits[0].header.includes(transfer ? "Т · 2" : "А · 2") ||
        !visits[2].header.includes(transfer ? "С · 2" : "И · 2") ||
        Math.hypot(...visits[0].center.map((x, i) => x - visits[2].center[i])) <
          35
      )
        throw Error("Repeated floor not refocused " + JSON.stringify(visits));
      stats.visits = visits;
      if (name === "i-back-street") {
        const step = await page.evaluate(() => {
          const route = window.__atlas.routes.getRoute();
          const nodes = route.segments[1].nodes.filter(
            (n) => n.areaId === "v-78-floor1-area-604" && n.kind === "waypoint",
          );
          return route.steps.findIndex((s) =>
            nodes.some(
              (n) =>
                Math.hypot(
                  n.position[0] - s.position[0],
                  n.position[1] - s.position[1],
                ) < 0.001,
            ),
          );
        });
        if (step < 0) throw Error("No outdoor step");
        await page.locator("#route-dock-details").click();
        await page
          .locator('#route-steps button[data-step="' + step + '"]')
          .click({ timeout: 4500 });
        await page.waitForTimeout(650);
        if (
          !(
            await page.locator("#next-floor-open").getAttribute("aria-label")
          ).includes("Двор")
        )
          throw Error("Outdoor step assigned to a building");
        await page.screenshot({
          path: path.join(dir, name + "-yard.png"),
          animations: "disabled",
        });
      }
    }
    console.log(
      name,
      stats.id,
      stats.plan ? "2D" : "3D",
      load + "ms",
      JSON.stringify(result).slice(0, 200),
    );
    await fs.writeFile(
      path.join(dir, name + ".json"),
      JSON.stringify({ ...stats, load, result, failures }, null, 2) + "\n",
    );
    if (failures.length) throw Error(failures.join("\n"));
  } catch (error) {
    if (failures.length) console.error(name, failures);
    console.error(
      name,
      page.url(),
      await page
        .locator("body")
        .innerText({ timeout: 1500 })
        .then((t) => t.slice(0, 660))
        .catch(() => "<no view>"),
    );
    throw error;
  } finally {
    await page.close();
  }
}
let browser;
try {
  browser = await chromium.launch({
    args: process.platform === "darwin" && process.env.UI_TEST_METAL==="1"
      ? ["--enable-gpu", "--use-angle=metal"] : ["--enable-unsafe-swiftshader"]
  });
  for (const name of names.length ? names : Object.keys(cases)) {
    if (!cases[name]) throw new Error("Unknown view " + name);
    await render(browser, name, cases[name]);
  }
} finally {
  await browser?.close();
  await server.close();
}
