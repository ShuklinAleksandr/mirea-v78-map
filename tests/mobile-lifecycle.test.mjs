import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  migrateInterfaceStorage,
  variantStorageKey,
} from "../src/ui/variant.js";
import { resolveAssetUrl } from "../src/data/client.js";
import { createMapLinks } from "../src/ui/map-links.js";

// The production shell runs here with native APIs and DOM as boundaries.
// Real keyboard/safe-area rendering still requires a device or emulator.
function shell({
  platform = "android",
  hash = "",
  launch,
  saved,
  currentSaved,
  storageFails = false,
  getLaunchUrl,
  navigationType = "navigate",
  registerListener,
} = {}) {
  const callbacks = new Map(),
    store = new Map(),
    targets = new Map(),
    timers = new Map(),
    bars = [],
    windowThemes = [];
  let timerId = 0;
  const window = new EventTarget();
  window.requestAnimationFrame = (render) => render();
  window.performance = {
    getEntriesByType: (type) =>
      type === "navigation" ? [{ type: navigationType }] : [],
  };
  const location = {
    hash,
    search: "?interface=next",
    get href() {
      return `https://localhost/${this.search}${this.hash}`;
    },
    reloads: 0,
    reload() {
      this.reloads++;
    },
  };
  const document = {
    documentElement: { dataset: {} },
    activeElement: null,
    querySelector: (selector) => targets.get(selector) ?? null,
  };
  let minimized = 0,
    mutations;
  if (saved) store.set("mirea:last-native-view:v1", saved);
  if (currentSaved)
    store.set(variantStorageKey("mirea:last-native-view:v1"), currentSaved);
  const sandbox = {
    registerPlugin(name) {
      assert.equal(name, "MapWindowTheme");
      return { apply: async ({ dark }) => windowThemes.push(dark) };
    },
    variantStorageKey,
    resolveAssetUrl,
    Capacitor: {
      getPlatform: () => platform,
      isNativePlatform: () => platform !== "web",
    },
    App: {
      getLaunchUrl: getLaunchUrl ?? (async () => launch && { url: launch }),
      addListener: (name, fn) => {
        callbacks.set(name, fn);
        return registerListener?.(name, fn) ?? Promise.resolve();
      },
      minimizeApp: async () => minimized++,
    },
    SystemBars: {
      setStyle: async ({ style }) => bars.push(style),
    },
    SystemBarsStyle: { Light: "light", Dark: "dark" },
    localStorage: {
      getItem(key) {
        if (storageFails) throw new Error("Storage unavailable");
        return store.get(key) ?? null;
      },
      setItem(key, value) {
        if (storageFails) throw new Error("Storage unavailable");
        store.set(key, value);
      },
    },
    history: {
      replaceState(_state, _title, value) {
        location.hash = value;
      },
    },
    MutationObserver: class {
      constructor(fn) {
        mutations = fn;
      }
      observe() {}
    },
    URL,
    URLSearchParams,
    Event,
    CustomEvent,
    window,
    document,
    location,
    setTimeout(fn, delay) {
      const id = ++timerId;
      timers.set(id, { fn, delay });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };
  const source = readFileSync(
    new URL("../src/mobile.js", import.meta.url),
    "utf8",
  )
    .replace(/^import [\s\S]*?;\n/gm, "")
    .replace(/export /g, "");
  // In the real module graph variant.js migrates storage before mobile.js
  // reads VIEW_KEY. Run that same migration against this shell's storage.
  migrateInterfaceStorage(sandbox.localStorage);
  const api = vm.runInNewContext(
    `${source}\n;({initMobileShell, rememberNativeView, replaceMapView})`,
    sandbox,
  );
  return {
    ...api,
    callbacks,
    store,
    targets,
    window,
    document,
    location,
    bars,
    windowThemes,
    timers,
    expireWait() {
      for (const [id, timer] of [...timers]) {
        timers.delete(id);
        timer.fn();
      }
    },
    mutations: () => mutations(),
    minimized: () => minimized,
  };
}

test("native launch link wins over saved view; unsafe subsequent links cannot reload the app", async () => {
  const h = shell({
    saved: "#campus=old",
    launch: "mireamap://map#campus=v-78&from=first&to=last",
  });
  await h.initMobileShell();
  assert.equal(h.location.hash, "#campus=v-78&from=first&to=last");
  const open = h.callbacks.get("appUrlOpen");
  open({ url: "https://foreign.test/#campus=bad" });
  assert.equal(h.location.reloads, 0);
  open({ url: "mireamap://map#campus=v-78&from=first&to=last" });
  assert.equal(h.location.reloads, 0);
  open({ url: "mireamap://map#campus=s-20&server=https://foreign.test" });
  assert.equal(h.location.hash, "#campus=s-20");
  assert.equal(h.location.reloads, 1);
});

test("native shell restores migrated legacy views but preserves an existing canonical view", async () => {
  const legacy = "#campus=v-78&floor=v-78-floor1&room=legacy";
  const current = "#campus=v-78&floor=v-78-floor2&room=current";
  for (const currentSaved of [undefined, current]) {
    const h = shell({ saved: legacy, currentSaved });
    await h.initMobileShell();
    assert.equal(h.location.hash, currentSaved ?? legacy);
    assert.equal(h.store.get("mirea:last-native-view:v1"), legacy);
    assert.equal(
      h.store.get(variantStorageKey("mirea:last-native-view:v1")),
      currentSaved ?? legacy,
    );
    h.location.hash = "#campus=v-78&room=new";
    h.window.dispatchEvent(new Event("pagehide"));
    assert.equal(
      h.store.get(variantStorageKey("mirea:last-native-view:v1")),
      h.location.hash,
    );
    assert.equal(h.store.get("mirea:last-native-view:v1"), legacy);
  }
});

test("saving the current native map does not depend on a background callback", async () => {
  const key = variantStorageKey("mirea:last-native-view:v1");
  const view =
    "#campus=v-78&floor=v-78-floor2&from=main&to=room&routeOption=inside";
  const running = shell({ hash: view });
  running.rememberNativeView();
  assert.equal(running.store.get(key), view);

  const relaunched = shell({ currentSaved: running.store.get(key) });
  await relaunched.initMobileShell();
  assert.equal(relaunched.location.hash, view);

  const web = shell({ platform: "web", hash: view });
  web.rememberNativeView();
  assert.equal(web.store.get(key), undefined);
});

test("background saves navigation and foreground resumes map rendering and system theme", async () => {
  const h = shell({ platform: "android", saved: "#campus=v-78&room=Б-209" });
  await h.initMobileShell();
  assert.equal(
    new URLSearchParams(h.location.hash.slice(1)).get("room"),
    "Б-209",
  );
  const activity = [];
  let resizes = 0;
  h.window.addEventListener("atlas:app-state", (event) =>
    activity.push(event.detail.isActive),
  );
  h.window.addEventListener("resize", () => resizes++);
  h.location.hash = "#campus=v-86&room=other";
  h.callbacks.get("appStateChange")({ isActive: false });
  assert.equal(
    h.store.get(variantStorageKey("mirea:last-native-view:v1")),
    h.location.hash,
  );
  assert.equal(
    h.store.get("mirea:last-native-view:v1"),
    "#campus=v-78&room=Б-209",
    "background updates canonical state without modifying the retained legacy record",
  );
  assert.equal(h.document.documentElement.dataset.appActive, "false");
  h.callbacks.get("appStateChange")({ isActive: true });
  assert.deepEqual(activity, [false, true]);
  assert.equal(resizes, 1);
  h.document.documentElement.dataset.theme = "dark";
  await h.mutations();
  assert.deepEqual(h.windowThemes, [false, true]);
  assert.deepEqual(h.bars, ["light", "dark"]);
});

test("Android Back dismisses dialog, input and UI panel before minimizing", async () => {
  const h = shell();
  await h.initMobileShell();
  const back = h.callbacks.get("backButton");
  let closed = 0,
    blurred = 0;
  h.targets.set("dialog[open]", { close: () => closed++ });
  await back();
  assert.equal(closed, 1);
  assert.equal(h.minimized(), 0);
  h.targets.delete("dialog[open]");
  h.document.activeElement = { matches: () => true, blur: () => blurred++ };
  await back();
  assert.equal(blurred, 1);
  assert.equal(h.minimized(), 0);
  const cancel = (event) => event.preventDefault();
  h.window.addEventListener("atlas:back", cancel);
  h.document.body = { dataset: { inputEditing: "true" } };
  await back();
  assert.equal(
    blurred,
    1,
    "the focused editor handles Back before native blur",
  );
  assert.equal(h.minimized(), 0);
  h.document.body.dataset.inputEditing = "false";
  h.document.activeElement = null;
  await back();
  assert.equal(h.minimized(), 0);
  h.window.removeEventListener("atlas:back", cancel);
  await back();
  assert.equal(h.minimized(), 1);
});

test("web startup avoids native APIs and unavailable storage cannot disable native lifecycle", async () => {
  const web = shell({ platform: "web" });
  await web.initMobileShell();
  assert.equal(web.document.documentElement.dataset.platform, "web");
  assert.equal(web.callbacks.size, 0);
  const native = shell({ storageFails: true });
  await native.initMobileShell();
  native.callbacks.get("appStateChange")({ isActive: false });
  await native.callbacks.get("backButton")();
  assert.equal(native.minimized(), 1);
});

test("an unresponsive native bridge cannot hold offline map startup past the launch deadline", async () => {
  const h = shell({
    saved: "#campus=v-78&view=floor&floor=v-78-floor2",
    getLaunchUrl: () => new Promise(() => {}),
    registerListener: () => new Promise(() => {}),
  });
  let ready = false;
  const boot = h.initMobileShell().finally(() => {
    ready = true;
  });
  await Promise.resolve();
  assert.equal(ready, false);
  assert.equal(h.timers.size, 1);
  assert.equal([...h.timers.values()][0].delay, 1200);
  assert.equal(h.callbacks.size, 3, "lifecycle listeners start independently");
  h.expireWait();
  await boot;
  assert.equal(ready, true);
  assert.equal(h.timers.size, 0);
  assert.equal(h.location.hash, "#campus=v-78&view=floor&floor=v-78-floor2");
  assert.equal(h.location.reloads, 0);
});

test("a late safe launch link reloads once only while the original location remains unchanged", async () => {
  for (const change of ["none", "hash", "interface", "unsafe"]) {
    let resolveLaunch;
    const h = shell({
      hash: "#campus=v-78&view=overview",
      getLaunchUrl: () =>
        new Promise((resolve) => {
          resolveLaunch = resolve;
        }),
    });
    const boot = h.initMobileShell();
    h.expireWait();
    await boot;
    if (change === "hash") h.location.hash = "#campus=v-78&room=Г-209";
    if (change === "interface") h.location.search = "?interface=classic";
    const before = h.location.href;
    resolveLaunch({
      url:
        change === "unsafe"
          ? "https://foreign.test/#campus=bad"
          : "mireamap://map#campus=v-78&room=Г-103-1&server=https://foreign.test",
    });
    await new Promise(setImmediate);
    assert.equal(h.location.reloads, change === "none" ? 1 : 0, change);
    if (change === "none") {
      assert.equal(
        new URLSearchParams(h.location.hash.slice(1)).get("room"),
        "Г-103-1",
      );
      assert.equal(h.location.hash.includes("server="), false);
      h.callbacks.get("appUrlOpen")({
        url: `mireamap://map${h.location.hash}`,
      });
      assert.equal(
        h.location.reloads,
        1,
        "duplicate launch event does not reload again",
      );
    } else assert.equal(h.location.href, before, change);
  }
});

test("a late Android intent survives automatic startup URLs but never replaces a user action", async () => {
  for (const action of [
    "none",
    "pointerdown",
    "keydown",
    "input",
    "new-link",
    "external",
  ]) {
    const launch = Promise.withResolvers();
    const h = shell({ getLaunchUrl: () => launch.promise });
    const opened = [];
    const boot = h.initMobileShell({
      navigate: (hash) => opened.push(hash),
    });
    h.expireWait();
    await boot;
    h.replaceMapView("#campus=v-78&view=overview");
    if (action === "new-link")
      h.callbacks.get("appUrlOpen")({ url: "mireamap://map#campus=s-20" });
    else if (action === "external") h.location.search = "?interface=classic";
    else if (action !== "none") h.window.dispatchEvent(new Event(action));
    h.replaceMapView("#campus=v-78&floor=v-78-floor2");
    launch.resolve({ url: "mireamap://map#campus=mp-1&floor=mp-1-floor4" });
    await new Promise(setImmediate);
    assert.deepEqual(
      opened,
      action === "none"
        ? ["#campus=mp-1&floor=mp-1-floor4"]
        : action === "new-link"
          ? ["#campus=s-20"]
          : [],
      action,
    );
    assert.equal(h.location.reloads, 0);
  }
});

test("rejected and synchronously throwing native calls do not block saved view or lifecycle setup", async () => {
  for (const reject of [false, true]) {
    const failure = () => {
      if (reject) return Promise.reject(new Error("Native bridge unavailable"));
      throw new Error("Native bridge unavailable");
    };
    const h = shell({
      saved: "#campus=v-78&view=floor",
      getLaunchUrl: failure,
      registerListener: failure,
    });
    await h.initMobileShell();
    await new Promise(setImmediate);
    assert.equal(h.location.hash, "#campus=v-78&view=floor");
    assert.equal(h.callbacks.size, 3);
    assert.equal(h.timers.size, 0);
    assert.equal(h.location.reloads, 0);
  }
});

test("a new deep link received during startup wins over an older launch URL", async () => {
  let resolveLaunch;
  const h = shell({
    getLaunchUrl: () =>
      new Promise((resolve) => {
        resolveLaunch = resolve;
      }),
  });
  const boot = h.initMobileShell();
  h.callbacks.get("appUrlOpen")({ url: "mireamap://map#campus=v-78&room=new" });
  resolveLaunch({ url: "mireamap://map#campus=v-78&room=old" });
  await boot;
  assert.equal(h.location.hash, "#campus=v-78&room=new");
  assert.equal(h.location.reloads, 0, "use the new destination at first boot");
  assert.equal(h.timers.size, 0);
});

test("the launch intent delivered by both Android callbacks loads only once", async () => {
  const url = "mireamap://map#campus=v-78&view=overview&projection=building";
  const h = shell({ launch: url, currentSaved: "#campus=mp-1&room=old" });
  const frames = [];
  h.window.requestAnimationFrame = (fn) => frames.push(fn);
  const boot = h.initMobileShell({ navigate: assert.fail });
  h.callbacks.get("appUrlOpen")({ url });
  await boot;
  assert.equal(h.location.hash, new URL(url).hash);
  assert.equal(h.location.reloads, 0);
  assert.equal(frames.length, 0);
});

test("open links use the live map even while the previous campus is loading", async () => {
  const h = shell({ hash: "#campus=v-78" });
  const calls = [];
  let release;
  const links = createMapLinks(async ({ hash }) => {
    calls.push(hash);
    if (hash === "#campus=s-20")
      await new Promise((resolve) => {
        release = resolve;
      });
    h.location.hash = hash;
  }, assert.fail);
  await h.initMobileShell({
    navigate(hash, same) {
      links.open(hash, same);
      return true;
    },
  });
  await links.start(h.location.hash, false);
  const open = h.callbacks.get("appUrlOpen");
  open({ url: "mireamap://map#campus=v-78" });
  open({ url: "mireamap://map#campus=s-20" });
  open({ url: "mireamap://map#campus=v-86" });
  open({ url: "mireamap://map#campus=mp-1&floor=mp-1-floor4&server=bad" });
  open({ url: "https://example.test/#campus=v-78" });
  assert.deepEqual(calls, ["#campus=v-78", "#campus=s-20"]);
  release();
  await new Promise(setImmediate);
  assert.deepEqual(calls, [
    "#campus=v-78",
    "#campus=s-20",
    "#campus=mp-1&floor=mp-1-floor4",
  ]);
  assert.equal(h.location.hash, calls.at(-1));
  assert.equal(h.location.reloads, 0);
});

test("the last link received before the catalogue is ready replaces the saved camera", async () => {
  const requests = [];
  const links = createMapLinks((view) => requests.push(view), assert.fail);
  links.open("#campus=s-20", false);
  links.open("#campus=mp-1", false);
  assert.equal(requests.length, 0);
  await links.start("#campus=v-78", true);
  assert.deepEqual(requests, [
    { hash: "#campus=mp-1", resumeMainEntrance: false },
  ]);
});

test("a link back to the currently visible campus cancels a pending switch", async () => {
  const requests = [];
  let finish;
  const links = createMapLinks(async ({ hash }) => {
    requests.push(hash);
    if (requests.length === 1)
      await new Promise((resolve) => {
        finish = resolve;
      });
  }, assert.fail);
  const run = links.start("#campus=v-78", false);
  links.open("#campus=s-20", false);
  links.open("#campus=v-78", true);
  finish();
  await run;
  assert.deepEqual(requests, ["#campus=v-78", "#campus=v-78"]);
  await links.open("#campus=v-78", true);
  assert.equal(requests.length, 2, "reopening the idle map preserves progress");
});

test("a failed view cannot prevent the next valid link from opening", async () => {
  const errors = [];
  const links = createMapLinks(
    ({ hash }) => {
      if (hash === "#failed") throw Error("load failed");
      errors.push(hash);
    },
    (e) => errors.push(e.message),
  );
  await links.start("#failed", false);
  await links.open("#campus=v-86", false);
  assert.deepEqual(errors, ["load failed", "#campus=v-86"]);
});

test("an Android WebView reload keeps the second map link instead of replaying the Activity's launch intent", async () => {
  const view =
    "#campus=v-86&projection=3d&view=floor&floor=v-86-floor1&from=v-86--floor-3--2ni&to=v-86-vending-";
  const launch = "mireamap://map" + view + "k";
  const first = shell({ launch });
  await first.initMobileShell();
  assert.equal(first.location.hash, view + "k");
  first.callbacks.get("appUrlOpen")({ url: "mireamap://map" + view + "l" });
  assert.equal(first.location.reloads, 1);
  assert.equal(first.location.hash, view + "l");

  // App.getLaunchUrl() still refers to the first intent after location.reload().
  for (const storageFails of [false, true]) {
    const next = shell({
      hash: first.location.hash,
      navigationType: "reload",
      launch,
      storageFails,
    });
    await next.initMobileShell();
    assert.equal(next.location.hash, view + "l");
    assert.equal(next.location.reloads, 0);
    assert.equal(next.callbacks.size, 3);
    next.callbacks.get("appUrlOpen")({
      url: "mireamap://map#campus=mp-1&floor=mp-1-floor3",
    });
    assert.equal(next.location.hash, "#campus=mp-1&floor=mp-1-floor3");
    assert.equal(next.location.reloads, 1);
  }
});

test("cold launches and reloads without a map still accept the launch destination", async () => {
  for (const options of [
    { hash: "#campus=v-78" },
    { navigationType: "reload", currentSaved: "#campus=v-78" },
    { navigationType: "reload", hash: "#other=1" },
  ]) {
    const h = shell({
      ...options,
      launch: "mireamap://map#campus=mp-1&floor=mp-1-floor1",
    });
    await h.initMobileShell();
    assert.equal(h.location.hash, "#campus=mp-1&floor=mp-1-floor1");
    assert.equal(h.location.reloads, 0);
  }
});

test("an equivalent reordered link does not restart the current route or let a stale launch win", async () => {
  for (const delayed of [false, true]) {
    let finish;
    const hash = "#campus=v-86&view=floor&projection=3d&to=v-86-vending-l";
    const h = shell({
      hash,
      getLaunchUrl: () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    });
    const boot = h.initMobileShell();
    if (delayed) {
      h.expireWait();
      await boot;
    }
    const open = h.callbacks.get("appUrlOpen");
    open({
      url: "mireamap://map#campus=v-86&projection=3d&view=floor&to=v-86-vending-l",
    });
    finish({ url: "mireamap://map#campus=v-86&to=v-86-vending-k" });
    await boot;
    await new Promise(setImmediate);
    assert.equal(h.location.hash, hash);
    assert.equal(h.location.reloads, 0);
    assert.equal(h.timers.size, 0);
  }
});

test("an ignored app event cannot cancel a valid pending launch", async () => {
  const h = shell({ launch: "mireamap://map#campus=v-78&room=42" });
  const boot = h.initMobileShell();
  h.callbacks.get("appUrlOpen")({ url: "https://example.test/#campus=bad" });
  await boot;
  assert.equal(h.location.hash, "#campus=v-78&room=42");
  assert.equal(h.location.reloads, 0);
});

test("the WebView finishes resuming before reloading only the latest valid target", async () => {
  const h = shell({ hash: "#campus=v-78" });
  const frames = [];
  h.window.requestAnimationFrame = (render) => frames.push(render);
  await h.initMobileShell();
  const open = h.callbacks.get("appUrlOpen");
  open({ url: "mireamap://map#campus=v-86" });
  open({ url: "mireamap://map#campus=mp-1" });
  assert.equal(h.location.reloads, 0);
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.equal(h.location.reloads, 0);
  open({ url: "mireamap://map#campus=s-20" });
  open({ url: "https://example.test/#campus=bad" });
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.equal(h.location.hash, "#campus=s-20");
  assert.equal(h.location.reloads, 1);
  assert.equal(frames.length, 0);

  // Reopening the current map while an older target is queued cancels it.
  open({ url: "mireamap://map#campus=mp-1" });
  open({ url: "mireamap://map#campus=s-20" });
  frames.shift()();
  frames.shift()();
  assert.equal(h.location.reloads, 1);
  assert.equal(h.location.hash, "#campus=s-20");
});
