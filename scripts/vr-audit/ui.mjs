// Compare identical cameras in the app on two checkouts. No production flags.
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { cache, root } from "./maps.mjs";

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
const cases = {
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
const argv = process.argv.slice(2);
const names = argv.filter((arg) => !arg.startsWith("--"));
const after = !argv.includes("--before");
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
  const viewport = c.mobile
    ? { width: 390, height: 844 }
    : { width: 1440, height: 940 };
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
  for (const key of ["from", "to", "room"]) if (c[key]) hash.set(key, c[key]);
  const start = performance.now();
  try {
    await page.goto(url + "#" + hash.toString());
    await page.waitForFunction(() => window.__atlas?.state.floorData.length);
    const load = Math.round(performance.now() - start);
    const stats = await page.evaluate((c) => {
      const { scene, state, routes, chooseFloor, getStats } = window.__atlas;
      const floorId = c.campus + "-floor" + c.floor;
      const route = routes.getRoute();
      if (c.from && !route?.ok)
        throw new Error("Cannot build " + c.from + " → " + c.to);
      if (!c.full) {
        if (c.from) routes.showFloor(floorId, false);
        else chooseFloor(floorId, { fit: false });
        scene.setProjection(Boolean(c.plan), { fit: false });
        scene.setCleanMap(true);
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
        route: route?.steps?.map((s) => s.text),
        selected: state.selected?.id,
      };
    }, c);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
    const result = await page.evaluate(() => window.__atlas.getStats());
    if (!result.drawCalls) throw Error("Empty frame " + name);
    const options = c.full
      ? {}
      : { clip: { x: 470, y: 140, width: 840, height: 660 } };
    await page.screenshot({
      ...options,
      path: path.join(dir, name + ".png"),
      animations: "disabled",
    });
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
  } finally {
    await page.close();
  }
}
let browser;
try {
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  for (const name of names.length ? names : Object.keys(cases)) {
    if (!cases[name]) throw new Error("Unknown view " + name);
    await render(browser, name, cases[name]);
  }
} finally {
  await browser?.close();
  await server.close();
}
