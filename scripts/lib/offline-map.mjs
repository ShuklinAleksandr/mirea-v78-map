import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { listFiles } from "./release-data.mjs";

export function offlineMapPlugin() {
  let config;
  return {
    name: "mirea-v78-offline-map",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle: {
      order: "post",
      sequential: true,
      async handler(_options, bundle) {
        const output = path.resolve(config.root, config.build.outDir);
        const worker = await readFile(
          path.join(config.publicDir, "sw.js"),
          "utf8",
        );
        const data = await listFiles(path.join(output, "data"));
        // Source photos are archival. The map only reads their catalogue.
        const assets = [
          ...Object.keys(bundle),
          ...data
            .filter((file) => !file.startsWith("photos/"))
            .map((file) => `data/${file}`),
        ].sort();
        const revision = createHash("sha256").update(worker);
        const integrity = {};
        for (const file of assets) {
          const bytes = await readFile(path.join(output, file));
          const hash = createHash("sha256").update(bytes).digest();
          revision.update(`${file}\0`).update(hash);
          if (file === "index.html" || file.startsWith("data/"))
            integrity[file] = "sha256-" + hash.toString("base64");
        }
        const release = {
          version: revision.digest("hex").slice(0, 24),
          assets,
          integrity,
        };
        await writeFile(
          path.join(output, "sw.js"),
          `const offlineRelease = ${JSON.stringify(release)};\n\n${worker}`,
        );
      },
    },
  };
}
