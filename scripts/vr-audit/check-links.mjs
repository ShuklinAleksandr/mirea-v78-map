// Run from the repository root. Actual player scripts in an isolated browser,
// intercepted requests served exclusively from the research cache.
import { reviewedRefs } from "./room-views.mjs";
import { campusDirectory } from "../../src/data/campus-directory.js";
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { once, EventEmitter } from "node:events";

const root = path.resolve(".native-build/vr-audit");
const docs = "docs/vr-audit";
const { tours } = JSON.parse(fs.readFileSync(docs + "/tours.json", "utf8"));
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const report = [];
const mapUpdate = process.argv.includes("--map-update");
try {
  for (const { key, url, player } of tours) {
    const rows = fs
      .readFileSync(docs + "/scenes/" + key + ".jsonl", "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    const selected =
      rows.find((row) => row.access === "detached" && row.type !== "unknown") ||
      rows.at(-1);
    const context = await browser.newContext({
      viewport: { width: 776, height: 490 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    const seen = new EventEmitter();
    let target = null;
    const images = [];
    await context.route("**/*", async (route) => {
      const current = new URL(route.request().url());
      const file = path.resolve(
        root,
        "." + decodeURIComponent(current.pathname),
      );
      if (
        current.origin !== new URL(url).origin ||
        !file.startsWith(path.resolve(root, key) + path.sep) ||
        !/\.(?:html|js|json|jpg|jpeg|png)$/i.test(file) ||
        !fs.existsSync(file)
      ) {
        return route.abort("blockedbyclient");
      }
      if (/\/(?:lq|state_[\w-]+)\.jpg$/.test(current.pathname))
        images.push(current.pathname);
      await route.fulfill({ path: file });
      if (target === current.pathname) seen.emit("selected");
    });
    const load = async (href, row) => {
      target = new URL(row.imageUrl).pathname;
      images.length = 0;
      const loaded = once(seen, "selected", {
        signal: AbortSignal.timeout(14000),
      }).then(
        () => true,
        () => false,
      );
      await page.goto(href, { waitUntil: "domcontentloaded" });
      await page
        .locator("#cancelAudioButton")
        .click({ timeout: 900 })
        .catch(() => {});
      const found = await loaded;
      const result = {
        key,
        ref: row.ref,
        versioned: page.url().split("#")[0] === player,
        imageRequested: found,
        firstImageMatches: images[0] === target,
      };
      if (!found || !result.versioned || !result.firstImageMatches) {
        process.exitCode = 1;
        console.error("Expected", target, "received", images.slice(0, 3));
      }
      console.log(result);
      report.push(result);
    };
    await load(url, rows[0]);
    await page.goto("about:blank");
    await load(selected.link, selected);
    const offered = campusDirectory.flatMap((entry) => entry.tours || []);
    if (mapUpdate && key === "mirea") {
      for (const ref of reviewedRefs) {
        const row = rows.find((p) => p.ref === ref);
        if (!row) throw Error("Missing scene " + ref);
        if (!offered.some(([link]) => link === row.link))
          offered.push([row.link]);
      }
    }
    for (const [href] of offered) {
      if (!href.startsWith(player + "#") || href === selected.link) continue;
      const row = rows.find((p) => p.link === href);
      if (!row) throw Error("Stale scene link " + href);
      await page.goto("about:blank");
      await load(href, row);
    }
    await context.close();
  }
  if (mapUpdate) {
    for (const ref of reviewedRefs) {
      if (
        !report.some(
          (row) =>
            row.ref === ref &&
            row.firstImageMatches &&
            row.imageRequested &&
            row.versioned,
        )
      )
        throw Error("First scene did not match " + ref);
    }
    console.log(
      "Checked",
      reviewedRefs.size,
      "map views in",
      report.length,
      "player links",
    );
  }
} finally {
  await browser.close();
  fs.writeFileSync(
    path.join(
      root,
      mapUpdate ? "player-check-2026-12-29.json" : "player-check.json",
    ),
    JSON.stringify(report, null, 2) + "\n",
  );
}
