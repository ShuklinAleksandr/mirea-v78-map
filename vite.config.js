import { cp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig } from "vite";
import { offlineMapPlugin } from "./scripts/lib/offline-map.mjs";
import { releaseDataPlugin } from "./scripts/lib/release-data.mjs";
import { WEB_VERSION } from "./src/version.js";

export function normalizeBuildBase(value = "/") {
  const base = String(value).trim();
  if (
    !/^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]*\/?$/.test(base) ||
    base.includes("//") ||
    base.split("/").some((part) => part === "." || part === "..")
  )
    throw new Error(
      "BUILD_BASE must be an absolute site path such as /mirea-v78-map/.",
    );
  return base.endsWith("/") ? base : `${base}/`;
}

function projectPagePlugin() {
  let base;
  return {
    name: "project-page",
    apply: (config, { command }) => command === "build" && config.base !== "/",
    configResolved(config) {
      base = config.base;
    },
    async writeBundle({ dir }) {
      await cp(new URL("./project/", import.meta.url), join(dir, "project"), {
        recursive: true,
      });
      const sourceCommit = process.env.GITHUB_SHA;
      if (sourceCommit) {
        const info = {
          version: WEB_VERSION,
          sourceCommit,
          base,
        };
        await writeFile(
          join(dir, "build-info.json"),
          JSON.stringify(info, null, 2) + "\n",
        );
      }
    },
  };
}

export default defineConfig({
  base: normalizeBuildBase(process.env.BUILD_BASE),
  plugins: [releaseDataPlugin(), offlineMapPlugin(), projectPagePlugin()],
  server: { host: "127.0.0.1", port: 5173, strictPort: false },
  preview: { host: "127.0.0.1", port: 4173, strictPort: false },
  build: {
    // Separate relatively stable geometry, WebGL and survey data from UI
    // releases. The offline plugin includes every chunk in the same revision.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three";
          if (id.endsWith(".json")) return "map-data";
          if (id.endsWith("/src/map/scene.js")) return "scene";
        },
      },
    },
  },
});
