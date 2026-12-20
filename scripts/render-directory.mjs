import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright-core";

// Generate tiny, local, static views from the original entrance models.
const shots = {
  "sg-22": [-5, 5, 30, 4.45],
  "sh-23": [1.4, 3.25, 18.5, 2.99],
  "u-7": [-14, 4.5, 32, 5.45],
  stavropol: [-6, 3.8, 22, 3.02],
  fryazino: [-11, 4.5, 27, 4.45],
};
const target = new URL("../src/ui/directory/", import.meta.url);
const server = await createServer({
  configFile: false,
  publicDir: false,
  cacheDir: "node_modules/.vite-directory",
  server: { host: "127.0.0.1", port: 0, open: false, hmr: false },
  optimizeDeps: { include: ["three"] },
});
await server.listen();
let browser;
try {
  await mkdir(target, { recursive: true });
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  await page.route("**/__render", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<!doctype html><body></body>",
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "__render");
  const images = await page.evaluate(async (angles) => {
    const { directoryFacade, T } = await import(
      "/scripts/lib/directory-facades.mjs"
    );
    const width = 960,
      height = 344;
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setSize(width * 2, height * 2);
    renderer.toneMapping = T.NeutralToneMapping;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const result = {};
    for (const [id, [x, y, z, at]] of Object.entries(angles)) {
      const scene = new T.Scene();
      scene.background = new T.Color(0xc0d9eb);
      const sun = new T.DirectionalLight(0xffeed8, 2.38);
      sun.position.set(-16, 21, 15);
      sun.castShadow = true;
      Object.assign(sun.shadow.camera, {
        left: -22,
        right: 22,
        top: 19,
        bottom: -19,
        near: 1,
        far: 75,
      });
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.00015;
      sun.shadow.normalBias = 0.018;
      scene.add(new T.HemisphereLight(0xe4f0ff, 0xded0c3, 1.89), sun);
      const model = directoryFacade(id);
      model.traverse((o) => {
        if (o.isInstancedMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      scene.add(model);
      const camera = new T.PerspectiveCamera(22, width / height, 0.1, 95);
      camera.position.set(x, y, z);
      camera.lookAt(0, at, 0);
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0, width, height);
      result[id] = canvas.toDataURL("image/webp", 0.91).split(",")[1];
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      sun.dispose();
    }
    renderer.dispose();
    return result;
  }, shots);
  for (const [id, data] of Object.entries(images)) {
    const bytes = Buffer.from(data, "base64");
    if (bytes.toString("ascii", 8, 12) !== "WEBP" || bytes.length < 3000)
      throw new Error("Empty facade: " + id);
    await writeFile(new URL(id + ".webp", target), bytes);
    console.log(id, bytes.length);
  }
} finally {
  await browser?.close();
  await server.close();
}
