import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";

export async function checkCampusNavigation(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const ready = () =>
    page.waitForFunction(() => window.__atlas?.state.floorData.length);
  async function selectCampus(id) {
    await page.locator("#campus-directory-open").click();
    await checkControlLayout(page, "каталог кампусов");
    await page.locator('[data-open-campus="' + id + '"]').click();
    await page.waitForFunction(
      (id) =>
        window.__atlas?.state.campus?.id === id &&
        window.__atlas?.state.mode === "floor",
      id,
    );
  }
  try {
    await page.goto(url);
    await ready();
    await page.locator("#campus-directory-open").click();
    const directory = page.locator("#campus-directory-dialog");
    assert.equal(await directory.locator("[data-directory-campus]").count(), 9);
    assert.equal(await directory.locator("[data-open-campus]").count(), 4);
    await page.keyboard.press("Escape");
    assert.equal(await directory.isVisible(), false);
    const manifest = await page.evaluate(() =>
      window.__atlas.state.manifest.campuses.map(({ id, floors }) => ({
        id,
        floors: floors.map((f) => f.id),
      })),
    );
    assert.equal(
      manifest.reduce((n, c) => n + c.floors.length, 0),
      23,
    );
    // Install the offline cache before visiting the other campuses for the first time.
    const production = await page.locator('meta[name="map-release"]').count();
    if (production) {
      await page.waitForFunction(
        () => !!navigator.serviceWorker?.controller,
        null,
        { timeout: 60000 },
      );
      await page.context().setOffline(true);
    }
    const roomExamples = {
      "v-78": ["Г-209", "v-78--floor-2--9yb"],
      "v-86": ["Л-015", "v-86--floor-3--2ni"],
      "s-20": ["206", "s-20--floor-0--11j"],
      "mp-1": ["Б-410", null],
    };
    for (const { id, floors } of manifest) {
      if (id !== "v-78") await selectCampus(id);
      if (id === "mp-1")
        assert.match(
          await page.locator("#campus-directory-label").innerText(),
          /Малая Пироговская.*стр\.\s*5/iu,
        );
      await page.locator("#building-view-toggle").click();
      await page.waitForFunction(() => {
        const { state, scene } = window.__atlas;
        let roof = false;
        scene.model.traverse((object) => {
          if (
            object.userData.role === "roof" ||
            object.userData.exteriorRole === "roof"
          )
            roof = true;
        });
        return state.mode === "overview" && roof;
      });
      const [auditorium, entrance] = roomExamples[id];
      await page.locator("#desktop-search").click();
      await page.locator("#search").fill(auditorium);
      await page
        .getByRole("option")
        .filter({ has: page.getByText(auditorium, { exact: true }) })
        .first()
        .click();
      assert.equal(
        await page.locator("#room-card h2").textContent(),
        auditorium,
      );
      if (entrance) {
        await page.locator("#room-to").click();
        await page.locator("#route-use-entrance").click();
        await page.waitForFunction(
          ({ entrance, auditorium }) => {
            const route = window.__atlas.routes.getRoute();
            return (
              route?.ok &&
              !route.partial &&
              route.start.roomId === entrance &&
              route.end.label === auditorium
            );
          },
          { entrance, auditorium },
        );
        await page.locator("#route-dock-close").click();
      } else {
        assert.equal(await page.locator("#room-to").count(), 0);
        await page.locator(".card-close").click();
        await page.locator("#route-open").click();
        assert.equal(await page.locator("#route-build").isDisabled(), true);
      }
      for (const floor of floors) {
        // Open each shared link as a fresh document, including the floor that
        // was already selected by the campus directory.
        await page.goto("about:blank");
        await page.goto(
          url +
            "#" +
            new URLSearchParams({
              campus: id,
              floor,
              view: "floor",
              projection: "2d",
            }),
        );
        await page.waitForFunction(
          (floor) =>
            window.__atlas?.state.floor?.id === floor &&
            window.__atlas.scene.plan,
          floor,
        );
        await page.locator("#mode-toggle").click();
        await page.waitForFunction(
          (floor) =>
            window.__atlas?.state.floor?.id === floor &&
            !window.__atlas.scene.plan &&
            window.__atlas.scene.model.children.length > 0,
          floor,
        );
        assert.equal(await page.locator("#error").isVisible(), false);
      }
    }
    await page.reload();
    await ready();
    assert.equal(
      await page.evaluate(() => window.__atlas.state.campus.id),
      manifest.at(-1).id,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      browser.browserType().name(),
      "campus directory and 46 floor projections" +
        (production ? " offline" : ""),
    );
  } catch (error) {
    console.error(
      "Campus UI",
      page.url(),
      await page
        .evaluate(() => ({
          campus: window.__atlas?.state.campus?.id,
          floor: window.__atlas?.state.floor?.id,
          plan: window.__atlas?.scene.plan,
          meshes: window.__atlas?.scene.model.children.length,
          error: document.querySelector("#error:not([hidden])")?.textContent,
        }))
        .catch(() => "Page closed"),
    );
    throw error;
  } finally {
    await page.close();
  }
}

export async function checkClearFields(page) {
  const search = page.locator("#search");
  await search.fill("туалеты");
  await page.locator("#results .place-result").first().waitFor();
  const reset = async (id) => {
    const input = page.locator("#" + id);
    const clear = page.locator("#" + id + "-clear");
    await checkControlLayout(page, "очистка " + id);
    await clear.click();
    assert.equal(await input.inputValue(), "");
    assert.equal(await clear.isVisible(), false);
    assert.ok(await input.evaluate((e) => document.activeElement === e));
  };
  await reset("search");
  await page.locator("#route-open").click();
  const source = page.locator("#route-from"),
    destination = page.locator("#route-to");
  await source.fill("Д-203");
  await page.locator("#route-results [data-id]").first().click();
  const origin = await source.inputValue();
  await destination.fill("Г-213");
  await page.locator("#route-results [data-id]").first().click();
  await reset("route-to");
  assert.equal(await source.inputValue(), origin);
  await reset("route-from");
  await page.locator("#desktop-search").click();
  await page.locator("#search").blur();
}
