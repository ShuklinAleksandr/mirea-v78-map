import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";
import { checkAnchoredCampusMenu } from "./audit-campus-switcher.mjs";
import {
  campusDirectory,
  campusSources,
} from "../../src/data/campus-directory.js";

export async function checkCampusNavigation(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) =>
    errors.push({
      url: page.url(),
      message: error.message,
      stack: error.stack,
    }),
  );
  const ready = () =>
    page.waitForFunction(() => window.__atlas?.state.floorData.length);
  const menu = page.locator("#campus-switcher-menu");
  const names = {
    "v-78": /Вернадского,?\s+78/iu,
    "v-86": /Вернадского,?\s+86/iu,
    "s-20": /Стромынка/iu,
    "mp-1": /Пироговская/iu,
  };
  async function selectCampus(id) {
    const view = await page.evaluate(() => ({
      mode: window.__atlas.state.mode,
      plan: window.__atlas.scene.plan,
    }));
    const exteriorArrival = view.mode === "floor" && !view.plan;
    await page.locator("#campus-directory-open").click();
    await checkAnchoredCampusMenu(page);
    await menu.getByRole("menuitemradio", { name: names[id] }).click();
    await page.waitForFunction(
      ({ id, mode, plan }) =>
        window.__atlas?.state.campus?.id === id &&
        window.__atlas.state.mode === mode &&
        window.__atlas.scene.plan === plan,
      { id, ...view, mode: exteriorArrival ? "overview" : view.mode },
    );
    if (exteriorArrival) {
      // On the schematic campus the entrance opens the vestibule.
      const schematic = id === "mp-1";
      const approach = page.locator("#entrance-view");
      assert.equal(await approach.innerText(), "Главный вход");
      await approach.click();
      assert.equal(
        await approach.innerText(),
        schematic ? "Вестибюль" : "Войти в холл",
      );
      await approach.click();
      await page.waitForFunction(
        (floorId) => window.__atlas.state.floor?.id === floorId,
        id + (id === "v-78" ? "-floor2" : "-floor1"),
      );
      assert.equal(await approach.isVisible(), false);
      assert.equal(await page.evaluate(() => window.__atlas.scene.plan), false);
    }
    assert.equal(await menu.isVisible(), false);
  }
  try {
    await page.goto(
      url + "#campus=v-78&view=floor&floor=v-78-floor2&projection=2d",
    );
    await ready();
    await page.locator("#campus-directory-open").click();
    await checkAnchoredCampusMenu(page);
    const currentView = await page.evaluate(() => ({
      url: location.href,
      campus: window.__atlas.state.campus.id,
      floor: window.__atlas.state.floor.id,
    }));
    const references = campusDirectory.filter((entry) => !entry.indoor);
    assert.equal(references.length, 5);
    for (const entry of references) {
      const item = menu.locator('[data-directory-campus="' + entry.id + '"]');
      await item.click();
      await checkAnchoredCampusMenu(page);
      assert.ok(
        (await menu.innerText()).includes(entry.address),
        entry.id + ": reference address",
      );
      const facade = menu.locator("img.campus-facade");
      assert.ok(await facade.isVisible());
      assert.ok(
        await facade.evaluate(async (photo) => {
          await photo.decode();
          const box = photo.getBoundingClientRect();
          return (
            new URL(photo.currentSrc).origin === location.origin &&
            photo.naturalWidth === 960 &&
            photo.naturalHeight === 344 &&
            box.width > 0 &&
            box.right <= innerWidth
          );
        }),
        entry.id + ": local street illustration",
      );
      const urls = await menu
        .locator("a[href]")
        .evaluateAll((links) => links.map((link) => link.href));
      const address = entry.city + ", " + entry.address;
      assert.ok(
        urls.some((link) => new URL(link).searchParams.get("text") === address),
        entry.id + ": city map address",
      );
      assert.ok(
        urls.includes(
          entry.city === "Москва"
            ? campusSources.moscow
            : campusSources.branches,
        ),
      );
      for (const source of [
        entry.plan,
        entry.source,
        campusSources.gallery + "#" + entry.gallery,
      ].filter(Boolean))
        assert.ok(
          urls.includes(new URL(source).href),
          entry.id + ": campus source",
        );
      assert.equal(await menu.locator("[data-switch-campus]").count(), 0);
      await menu.locator("#campus-menu-back").click();
      assert.ok(
        await item.evaluate((el) => el === document.activeElement),
        entry.id + ": focus restored",
      );
      assert.deepEqual(
        await page.evaluate(() => ({
          url: location.href,
          campus: window.__atlas.state.campus.id,
          floor: window.__atlas.state.floor.id,
        })),
        currentView,
      );
    }
    assert.equal(await menu.getByRole("menuitemradio").count(), 4);
    await page.keyboard.press("Escape");
    assert.equal(await menu.isVisible(), false);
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
    // Exercise each original view through the same dropdown used in normal navigation.
    await selectCampus("v-86");
    const buildingButton = page.locator("#building-view-toggle");
    const lock = buildingButton.locator(".building-lock");
    await buildingButton.click();
    await page.waitForFunction(() => window.__atlas.state.mode === "overview");
    await buildingButton.click();
    assert.ok(await lock.isVisible());
    await selectCampus("v-78");
    assert.ok(await lock.isHidden());
    await buildingButton.click();
    assert.ok(await lock.isVisible());
    await buildingButton.click();
    await page.waitForFunction(() => window.__atlas.state.mode === "floor");
    const roomExamples = {
      "v-78": ["Г-209", "v-78--floor-2--9yb"],
      "v-86": ["Л-015", "v-86--floor-3--2ni"],
      "s-20": ["206", "s-20--floor-0--11j"],
      "mp-1": ["Б-410", "mp-1-main-entrance"],
    };
    for (const { id, floors } of manifest) {
      if (id !== "v-78") await selectCampus(id);
      const source = campusDirectory.find((entry) => entry.id === id);
      await page.locator("#settings-open").click();
      const sourceBlock = page.locator("#settings-campus-links");
      assert.ok(await sourceBlock.isVisible());
      assert.ok((await sourceBlock.innerText()).includes(source.address));
      const sourceUrls = await sourceBlock
        .locator("a[href]")
        .evaluateAll((links) => links.map((link) => link.href));
      assert.ok(sourceUrls.includes(campusSources.moscow));
      assert.ok(
        sourceUrls.includes(campusSources.gallery + "#" + source.gallery),
      );
      assert.ok(
        sourceUrls.some(
          (url) =>
            new URL(url).searchParams.get("text") ===
            source.city + ", " + source.address,
        ),
      );
      assert.deepEqual(
        sourceUrls.filter((url) => new URL(url).hostname === "pulse.mirea.ru"),
        source.officialMap ? [source.officialMap] : [],
      );
      if (id === "mp-1")
        assert.match(await sourceBlock.innerText(), /маршруты по схеме/iu);
      await page.locator("#settings-close").click();
      if (id === "mp-1")
        assert.match(
          await page.locator("#campus-directory-label").innerText(),
          /Малая Пироговская.*стр\.\s*5/iu,
        );
      await buildingButton.click();
      assert.ok(await lock.isHidden());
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
      const exterior = await page.evaluate(() => {
        const { scene } = window.__atlas;
        const roles = new Set();
        scene.model.traverse((object) => {
          if (
            object.isMesh &&
            object.visible &&
            object.geometry.attributes.position?.count
          )
            roles.add(object.userData.exteriorRole || object.userData.role);
        });
        return [...roles];
      });
      if (id === "v-78") {
        // The dedicated V-78 hall must survive introduction of the other exteriors.
        assert.ok(
          exterior.includes("entrance-fascia") && exterior.includes("glazing"),
        );
        await page.waitForFunction(() => {
          const flags = window.__atlas.scene.model.getObjectByName(
            "Главный вход · группы флагов",
          );
          const image = flags?.material.map?.image;
          return image?.width === 864 && image.height === 208;
        });
        const label = page.locator(".map-label.building:visible").first();
        const chosenBuilding = await label.getAttribute("data-id");
        await label.click();
        await page.waitForFunction(
          (building) =>
            window.__atlas.state.mode === "overview" &&
            window.__atlas.state.building === building,
          chosenBuilding,
        );
      } else {
        for (const role of ["wall", "roof", "windows", "ground"])
          assert.ok(exterior.includes(role), id + ": missing 3D " + role);
        // Ray-test screen pixels inside the shell, away from labels and triangle edges.
        const handle = await page.waitForFunction(() => {
          const { scene } = window.__atlas;
          if (scene.dirty || scene.transition) return null;
          const canvas = scene.renderer.domElement;
          const bounds = canvas.getBoundingClientRect();
          for (let y = 100; y < bounds.bottom - 50; y += 13) {
            for (let x = 80; x < bounds.right - 50; x += 13) {
              if (document.elementFromPoint(x, y) !== canvas) continue;
              const building = scene.hit({ clientX: x, clientY: y })?.building;
              if (
                building &&
                [
                  [-3, 0],
                  [3, 0],
                  [0, 3],
                  [0, -3],
                ].every(
                  ([dx, dy]) =>
                    document.elementFromPoint(x + dx, y + dy) === canvas &&
                    scene.hit({ clientX: x + dx, clientY: y + dy })
                      ?.building === building,
                )
              )
                return { x, y, building };
            }
          }
          return null;
        });
        const hit = await handle.jsonValue();
        await handle.dispose();
        await page.mouse.click(hit.x, hit.y);
        await page.waitForFunction(
          (building) => window.__atlas.state.building === building,
          hit.building,
        );
      }
      await buildingButton.click();
      assert.ok(await lock.isVisible());
      await buildingButton.click();
      assert.ok(await lock.isHidden());
      await page.waitForFunction(
        (id) =>
          window.__atlas.state.mode === "floor" &&
          window.__atlas.state.campus.id === id,
        id,
      );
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
