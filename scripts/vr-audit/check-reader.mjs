import { chromium, webkit, firefox } from "playwright-core";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { cache, root } from "./maps.mjs";

const url = pathToFileURL(join(root, "docs/vr-audit/review.html")).href;
const snapshots = join(cache, "review-2026-12-29");
await mkdir(snapshots, { recursive: true });
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const page = await b.newPage({
      viewport: { width: 1360, height: 1000 },
      locale: "ru-RU",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.setDefaultTimeout(7500);
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await page.context().setOffline(true);
    await page.goto(url);
    const check = async (name, snapshot = false) => {
      await page.evaluate(async () => {
        await Promise.all([...document.images].map((img) => img.decode()));
      });
      const result = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        innerWidth,
        document.querySelector("#scope").textContent,
      ]);
      assert.ok(result[0] <= result[1] + 1, name + " " + result);
      assert.ok(result[2], name);
      assert.deepEqual(errors, []);
      if (snapshot && engine === chromium)
        await page.screenshot({ path: join(snapshots, name + ".png") });
    };
    const nav = page.locator("#sections button");
    await check("desktop", true);
    assert.equal(await nav.count(), 4);
    for (const name of ["iit-3d", "k-hall", "s20-main", "mp-lecture-all"]) {
      assert.ok(
        (await page.locator("figure img").first().getAttribute("src")).endsWith(
          name + "-before.png",
        ),
      );
      await check(name);
      await page.locator("#next").click();
    }
    await page.locator("#prev").click();
    await page.locator("#split").click();
    await page.locator("input[type=range]").press("ArrowLeft");
    await check("split", true);
    await page.reload();
    await check("restored");
    assert.ok(
      page.url().includes("mp-lecture-all") &&
        (await page.locator(".cut").count()) === 1,
    );
    for (const width of [390, 320, 280, 760, 1400]) {
      await page.setViewportSize({ width, height: 844 });
      await page.locator("#reset").click();
      for (let i = 0; i < 4; i++) {
        await nav.nth(i).click();
        await check("view-" + i + "-" + width, width === 390 || width === 1400);
      }
      await nav.first().click();
    }
    await page.locator("#pair").click();
    await page.locator("#campus").selectOption("s-20");
    await check("stromynka");
    assert.equal(await page.locator("#position").textContent(), "1 / 74");
    await page.locator("#reset").click();
    await nav.nth(1).click();
    for (const [key, n] of Object.entries({
      mirea: 327,
      itht: 214,
      strominka: 94,
      college: 69,
      military: 82,
      altair: 72,
      museum: 11,
      "museum-itht": 12,
      detached: 19,
    })) {
      await page.locator("#extra").selectOption(key);
      assert.equal(
        await page.locator("#scope").textContent(),
        "Найдено " + n + " из 881",
      );
      if (key !== "detached")
        assert.ok(
          (
            await page.locator(".card a").first().getAttribute("href")
          ).startsWith("https://virtual-excursions.mirea.ru/" + key + "/"),
        );
    }
    await page.locator("#reset").click();
    await page.locator("#campus").selectOption("mp-1");
    await page.locator("#extra").selectOption("military");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 14 из 881",
    );
    await page.locator("#reset").click();
    await nav.nth(2).click();
    const choose = page.locator("#edition");
    assert.equal(await choose.inputValue(), "29");
    for (const [k, n] of Object.entries({
      exact: 2097,
      partial: 507,
      "no-path": 119,
      "endpoint-unavailable": 9,
      updated: 79,
      added: 17,
      moved: 62,
      parts: 75,
      switch: 9,
      mapNote: 39,
      marks: 1872,
      lab: 11,
    })) {
      await page.locator("#extra").selectOption(k);
      assert.equal(
        await page.locator("#scope").textContent(),
        "Найдено " + n + " из 2732",
        k,
      );
    }
    await page.locator("#reset").click();
    const wing = page.locator("#wing");
    assert.equal(await wing.locator("option").count(), 25);
    for (const [code, n] of [
      ["v-78|Спорткомплекс", 65],
      ["mp-1|А", 382],
      ["v-78|А", 278],
      ["v-86|Строение 2", 29],
      ["v-86|Н", 36],
    ]) {
      await wing.selectOption(code);
      assert.equal(
        await page.locator("#scope").textContent(),
        "Найдено " + n + " из 2732",
      );
    }
    await page.locator("#extra").selectOption("parts");
    await page.reload();
    assert.equal(await wing.inputValue(), "v-86|Н");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 9 из 2732",
    );
    await page.locator("#campus").selectOption("s-20");
    assert.equal(await wing.inputValue(), "");
    await page.locator("#reset").click();
    await page.locator("#extra").selectOption("switch");
    await page.locator("#query").fill("s-20--floor-1--1y4");
    await page.locator(".card .revision button").first().click();
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 1 из 2732",
    );
    assert.equal(
      await page.locator("#query").inputValue(),
      "s-20--floor-1--20r",
    );
    await page.locator("#reset").click();
    await page.locator("#extra").selectOption("parts");
    await page.locator("#campus").selectOption("s-20");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 14 из 2732",
    );
    await page.locator("#query").fill("s-20--floor-0--12a");
    await page.setViewportSize({ width: 320, height: 680 });
    await check("opening-sections", true);
    assert.match(await page.locator(".card").first().innerText(), /верстаку/);
    await choose.selectOption("28");
    await page.reload();
    assert.equal(await choose.inputValue(), "28");
    assert.equal(
      await page.locator("#query").inputValue(),
      "s-20--floor-0--12a",
    );
    assert.equal(await page.locator(".card .revision").count(), 0);
    await page.locator("#reset").click();
    await page.setViewportSize({ width: 1360, height: 1000 });
    for (const [key, n] of Object.entries({
      fixed: 126,
      exact: 2097,
      partial: 490,
      "no-path": 136,
      "endpoint-unavailable": 9,
    })) {
      await page.locator("#extra").selectOption(key);
      assert.equal(
        await page.locator("#scope").textContent(),
        "Найдено " + n + " из 2732",
      );
    }
    await page.locator("#reset").click();
    await page.locator("#query").fill("s-20--floor-0--12a");
    assert.match(await page.locator(".card").first().innerText(), /185/);
    await nav.nth(3).click();
    await page.locator("#extra").selectOption("C");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 120 из 134",
    );
    await check("cases");
    await page.locator("#extra").selectOption("lab");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 11 из 134",
    );
    await page.locator("#query").fill("Б-217");
    await page.getByRole("button", { name: "Показать подход к Б-217" }).click();
    assert.equal(await choose.inputValue(), "29");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 1 из 2732",
    );
    await check("opening-lab", true);
    await page.getByRole("button", { name: "Все виды помещения" }).click();
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 3 из 881",
    );
    await page.locator("#reset").click();
    await page.locator("#extra").selectOption("lab");
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено 43 из 881",
    );
    await check("new-scenes");
    await nav.nth(3).click();
    await page.locator("#reset").click();
    const jump = page.getByRole("button", { name: /^Все виды/ }).first();
    const count = Number((await jump.textContent()).split(" · ")[1]);
    await jump.click();
    assert.equal(
      await page.locator("#scope").textContent(),
      "Найдено " + count + " из 881",
    );
    if (engine === chromium) {
      const checked = await page.evaluate(async () => {
        let count = 0;
        for (const row of window.vrReview.gallery) {
          const imgs = ["before", "after"].map((s) => {
            const img = new Image();
            img.src = "screens/" + row.key + "-" + s + ".png";
            return img;
          });
          await Promise.all(imgs.map((img) => img.decode()));
          if (
            imgs[0].naturalWidth !== imgs[1].naturalWidth ||
            imgs[0].naturalHeight !== imgs[1].naturalHeight
          )
            throw Error("different image sizes " + row.key);
          count++;
        }
        return count;
      });
      assert.equal(checked, 426);
      console.log("PASS decoded", checked, "pairs");
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine.name(),
      b.version(),
      "offline, filters, full reader, no external requests",
    );
  } finally {
    await b.close();
  }
}
