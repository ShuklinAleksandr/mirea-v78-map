import {
  Capacitor,
  registerPlugin,
  SystemBars,
  SystemBarsStyle,
} from "@capacitor/core";
import { App } from "@capacitor/app";
import { variantStorageKey } from "./ui/variant.js";
import { resolveAssetUrl } from "./data/client.js";

const VIEW_KEY = variantStorageKey("mirea:last-native-view:v1");
const NATIVE_LAUNCH_WAIT_MS = 1200;
const LINK_KEYS = new Set([
  "campus",
  "building",
  "floor",
  "view",
  "projection",
  "floorProjection",
  "room",
  "from",
  "to",
  "routeOption",
]);

/** Accept only our custom scheme and known view parameters, never a remote page. */
export function nativeLinkHash(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "mireamap:" || url.hostname !== "map") return null;
    const input = new URLSearchParams(url.hash.slice(1) || url.search.slice(1));
    const output = new URLSearchParams();
    for (const [key, entry] of input) {
      if (LINK_KEYS.has(key) && entry.length <= 200) output.set(key, entry);
    }
    return output.size ? `#${output}` : null;
  } catch {
    return null;
  }
}

export function nativeShareLink(hash = location.hash) {
  return `mireamap://map${hash.startsWith("#") ? hash : `#${hash}`}`;
}

export function rememberNativeView() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    localStorage.setItem(VIEW_KEY, location.hash);
  } catch {
    // A full or unavailable local store must never prevent map navigation.
  }
}

// Boot may canonicalize the URL several times before a delayed getLaunchUrl
// resolves. Only these renderer writes may advance the expected startup URL.
let onMapViewWrite;
export function replaceMapView(hash, state = null) {
  const before = location.href;
  history.replaceState(state, "", hash);
  onMapViewWrite?.(before);
  // Android can suspend the WebView before a background callback runs.
  rememberNativeView();
}

// Native callbacks can stop arriving during a WebView reload. Optional shell
// services must neither hold map startup nor leave rejected promises unhandled.
function nativeAttempt(run) {
  try {
    return Promise.resolve(run()).catch(() => undefined);
  } catch {
    return Promise.resolve(undefined);
  }
}

function comparableView(hash) {
  const params = new URLSearchParams(hash.slice(1));
  params.sort();
  return params.toString();
}

function openNativeView(hash, navigate) {
  // The map rewrites the share parameters in its own order on startup.
  if (!hash) return;
  const sameView = comparableView(hash) === comparableView(location.hash);
  // Keep the WebView and its Capacitor listeners alive while switching views.
  // Even the current URL can supersede an earlier link still being processed.
  if (navigate?.(hash, sameView) || sameView) return;
  history.replaceState(null, "", hash);
  // No active 3D scene, for example when running the fallback viewer.
  location.reload();
}

/** Give launch links a bounded head start before loading the offline map. */
export async function initMobileShell({ navigate } = {}) {
  const platform = Capacitor.getPlatform();
  document.documentElement.dataset.platform = platform;
  if (!Capacitor.isNativePlatform()) return;

  // Capacitor keeps the original launch intent for the Activity's lifetime.
  // A reload after appUrlOpen already has the newer target in its URL. Check
  // before restoring storage, since a saved view must yield to a cold launch.
  const reloadingView =
    window.performance?.getEntriesByType?.("navigation")?.[0]?.type ===
      "reload" && !!nativeLinkHash(nativeShareLink());
  if (!location.hash) {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      if (saved) {
        const safeHash = nativeLinkHash(`mireamap://map${saved}`);
        if (safeHash) history.replaceState(null, "", safeHash);
      }
    } catch {
      // The app remains usable without persistence.
    }
  }

  let receivedLink = false;
  let starting = true;
  let pendingView = null;
  let stopWaiting;
  nativeAttempt(() =>
    App.addListener("appUrlOpen", ({ url }) => {
      const hash = nativeLinkHash(url);
      if (!hash) return;
      receivedLink = true;
      stopWaiting?.();
      // Android can report the same initial intent via both appUrlOpen and
      // getLaunchUrl. Set the target before boot reads it, without a reload.
      if (starting) {
        if (comparableView(hash) !== comparableView(location.hash))
          history.replaceState(null, "", hash);
        return;
      }
      // Android delivers the intent between pause and resume. Let Capacitor
      // finish resuming and coalesce links delivered during those two frames.
      const scheduled = !!pendingView;
      pendingView = hash;
      if (scheduled) return;
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          const target = pendingView;
          pendingView = null;
          openNativeView(target, navigate);
        }),
      );
    }),
  );
  nativeAttempt(() =>
    App.addListener("appStateChange", ({ isActive }) => {
      if (!isActive) rememberNativeView();
      document.documentElement.dataset.appActive = String(isActive);
      window.dispatchEvent(
        new CustomEvent("atlas:app-state", { detail: { isActive } }),
      );
      if (isActive) window.dispatchEvent(new Event("resize"));
    }),
  );
  window.addEventListener("pagehide", rememberNativeView);

  const mapWindowTheme =
    platform === "android" ? registerPlugin("MapWindowTheme") : null;
  const updateBars = async () => {
    const dark = document.documentElement.dataset.theme === "dark";
    if (mapWindowTheme)
      await nativeAttempt(() => mapWindowTheme.apply({ dark }));
    nativeAttempt(() =>
      SystemBars.setStyle({
        style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
      }),
    );
  };
  new MutationObserver(updateBars).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  updateBars();

  if (platform === "android") {
    nativeAttempt(() =>
      App.addListener("backButton", async () => {
        const dialog = document.querySelector("dialog[open]");
        if (dialog) {
          dialog.close();
          return;
        }
        const active = document.activeElement;
        if (
          active?.matches("input, textarea") &&
          document.body?.dataset.inputEditing !== "true"
        ) {
          active.blur();
          return;
        }
        // UI can preventDefault to close a route/search panel before leaving the app.
        const back = new CustomEvent("atlas:back", { cancelable: true });
        if (!window.dispatchEvent(back)) return;
        const close = document.querySelector(
          "#room-card:not([hidden]) .card-close",
        );
        if (close) {
          close.click();
          return;
        }
        rememberNativeView();
        await nativeAttempt(() => App.minimizeApp());
      }),
    );
  }

  if (reloadingView || receivedLink) {
    starting = false;
    return;
  }
  let waitingUrl = location.href;
  const locationUnchanged = () => !receivedLink && location.href === waitingUrl;
  const launch = nativeAttempt(() => App.getLaunchUrl());
  let timeout;
  let timedOut = false;
  const initial = await Promise.race([
    launch,
    new Promise((resolve) => {
      timeout = setTimeout(() => {
        timedOut = true;
        resolve(undefined);
      }, NATIVE_LAUNCH_WAIT_MS);
    }),
  ]);
  starting = false;
  clearTimeout(timeout);
  if (!locationUnchanged()) return;
  if (timedOut) {
    // Let automatic map startup finish. Any user action (including exploring
    // the camera without a URL change) or a newer intent wins permanently.
    const events = [
      "pointerdown",
      "click",
      "keydown",
      "wheel",
      "input",
      "change",
      "atlas:back",
      "pagehide",
    ];
    stopWaiting = () => {
      for (const event of events)
        window.removeEventListener(event, stopWaiting, true);
      stopWaiting = null;
      onMapViewWrite = null;
    };
    for (const event of events)
      window.addEventListener(event, stopWaiting, {
        capture: true,
        passive: true,
      });
    onMapViewWrite = (before) => {
      if (before === waitingUrl) waitingUrl = location.href;
    };
    nativeAttempt(async () => {
      const result = await launch;
      if (!stopWaiting) return;
      stopWaiting();
      if (locationUnchanged())
        openNativeView(nativeLinkHash(result?.url), navigate);
    });
  } else {
    const initialHash = nativeLinkHash(initial?.url);
    if (initialHash) history.replaceState(null, "", initialHash);
  }
}

export async function getBundledMapPackage() {
  if (!Capacitor.isNativePlatform()) return null;
  const response = await fetch(resolveAssetUrl("/mobile-package.json"));
  return response.ok ? response.json() : null;
}
