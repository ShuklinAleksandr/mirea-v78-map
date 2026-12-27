import assert from "node:assert/strict";

// Only the Capacitor boundary is simulated. The production shell registers
// the listeners and the same map, search and routing code handles each link.
function installBridge(launch) {
  const callbacks = new Map();
  window.androidBridge = {};
  window.Capacitor = {
    PluginHeaders: [
      {
        name: "App",
        methods: [
          { name: "getLaunchUrl", rtype: "promise" },
          { name: "addListener", rtype: "callback" },
        ],
      },
    ],
    nativeCallback(plugin, method, options, callback) {
      if (plugin === "App" && method === "addListener")
        callbacks.set(options.eventName, callback);
      return String(callbacks.size);
    },
    async nativePromise(plugin, method) {
      if (plugin === "App" && method === "getLaunchUrl") {
        if (launch) {
          if (launch.hold)
            await new Promise((resolve) => (window.finishLaunch = resolve));
          else await new Promise((resolve) => setTimeout(resolve, 500));
          return { url: "mireamap://map#" + launch.query };
        }
        return { url: "mireamap://map#campus=s-20&projection=building" };
      }
    },
  };
  window.deliverLink = (query) => {
    callbacks.get("appStateChange")({ isActive: false });
    callbacks.get("appUrlOpen")({ url: "mireamap://map#" + query });
    callbacks.get("appStateChange")({ isActive: true });
  };
}

// Exercise the real bootstrap sequence, including the default map's own
// replaceState calls. The shell-only unit tests cannot catch a wrong plan.
async function checkColdLaunch(browser, url, webgl) {
  const page = await browser.newPage({
    serviceWorkers: "block",
    reducedMotion: "reduce",
    viewport: { width: 430, height: 900 },
  });
  try {
    await page.addInitScript(installBridge, {
      query: "campus=mp-1&floor=mp-1-floor4&projection=2d&view=floor",
      hold: webgl,
    });
    await page.route("**/mobile-package.json", (route) =>
      route.fulfill({ json: { bytes: 75035708 } }),
    );
    await page.goto(url);
    if (webgl) {
      await page.waitForFunction(
        () => window.__atlas?.state.floor?.id === "v-78-floor2",
      );
      await page.evaluate(() => window.finishLaunch());
      await page.waitForFunction(
        () => window.__atlas?.state.floor?.id === "mp-1-floor4",
      );
    } else {
      await page.waitForFunction(
        () => document.querySelector("#fallback-plan")?.naturalWidth > 0,
      );
      assert.equal(await page.inputValue("#fallback-floor"), "mp-1-floor4");
      assert.match(
        await page.locator("#fallback-plan").getAttribute("src"),
        /\/mp-1\/mp-1-floor4\.svg$/,
      );
    }
    console.log(
      "PASS",
      browser.browserType().name(),
      "Android delayed launch",
      webgl ? "WebGL" : "fallback",
    );
  } finally {
    await page.close();
  }
}

export function checkNativeFallbackLink(browser, url) {
  return checkColdLaunch(browser, url, false);
}

export async function checkNativeLinks(browser, url) {
  const engine = browser.browserType().name();
  if (engine === "chromium") await checkColdLaunch(browser, url, true);
  const page = await browser.newPage({
    viewport: { width: 430, height: 932 },
    hasTouch: true,
    reducedMotion: "reduce",
    serviceWorkers: "block",
    ...(engine === "firefox" ? {} : { isMobile: true }),
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const open = (query) => page.evaluate((q) => window.deliverLink(q), query);
  const waitForRoute = (id) =>
    page.waitForFunction(
      (target) => window.__atlas?.routes.getRoute()?.end?.roomId === target,
      id,
    );
  const route = (to) =>
    "campus=v-86&projection=3d&view=floor&floor=v-86-floor1&from=v-86--floor-3--2ni&to=" +
    to;
  try {
    await page.addInitScript(installBridge);
    await page.route("**/mobile-package.json", (route) =>
      route.fulfill({ json: { bytes: 75035708 } }),
    );
    await page.goto(url);
    await page.waitForFunction(
      () => window.__atlas?.state.campus.id === "s-20",
    );
    const origin = await page.evaluate(() => performance.timeOrigin);
    assert.equal(
      await page.locator("html").getAttribute("data-platform"),
      "android",
    );
    await page.locator("#sheet-toggle").click();
    await page.locator("#search").fill("101");
    await page.locator("#results").waitFor();
    await open(route("v-86-vending-k"));
    await waitForRoute("v-86-vending-k");
    assert.equal(await page.inputValue("#search"), "");
    assert.ok(await page.locator("#results").isHidden());
    await open(route("v-86-vending-l"));
    await waitForRoute("v-86-vending-l");

    // Hold one floor until the next two intents have actually arrived.
    const floor = "**/campuses/mp-1/mp-1-floor4.json*";
    const proceed = Promise.withResolvers();
    await page.route(
      floor,
      async (request) => {
        await proceed.promise;
        await request.continue();
      },
      { times: 1 },
    );
    try {
      await Promise.all([
        page.waitForRequest(floor, { timeout: 10000 }),
        open("campus=mp-1&projection=2d&view=floor&floor=mp-1-floor4"),
      ]);
      const revision = await page.evaluate(() => {
        const before = window.__atlas.state.loading;
        window.deliverLink("campus=s-20&view=overview");
        window.deliverLink(
          "campus=v-78&view=floor&projection=2d&floor=v-78-floor1&room=v-78-vending-i",
        );
        return before;
      });
      await page.waitForFunction(
        (before) => window.__atlas.state.loading > before,
        revision,
      );
    } finally {
      proceed.resolve();
    }
    await page.waitForFunction(
      () => window.__atlas.state.selected?.id === "v-78-vending-i",
    );
    assert.ok(await page.evaluate(() => window.__atlas.scene.plan));
    assert.equal(
      await page.evaluate(() => window.__atlas.routes.getRoute()),
      null,
    );
    assert.ok(await page.locator("#route-panel").isHidden());
    await page.locator("#settings-open").click();
    await page.locator("#settings-dialog[open]").waitFor();
    await open("campus=s-20&view=overview&projection=building");
    await page.waitForFunction(() => window.__atlas.state.campus.id === "s-20");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.ok(await page.locator("#room-card").isHidden());
    assert.equal(await page.evaluate(() => window.__atlas.scene.plan), false);
    assert.equal(await page.evaluate(() => performance.timeOrigin), origin);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "native links during search, routing, campus load and settings",
    );
  } finally {
    await page.close();
  }
}
