import "./styles.css";
import { canReloadMap, openLinkedView, startApp } from "./app.js";
import { initMobileShell } from "./mobile.js";
import { prepareOfflineMap } from "./offline.js";
import "./ui/liquid-glass.css";
// Internal selections use history.replaceState. A browser hashchange comes
// from opening another shared view in this tab or navigating its history.
window.addEventListener("hashchange", () => location.reload());
initMobileShell({ navigate: openLinkedView })
  .catch(console.warn)
  .finally(startApp);
window.addEventListener("load", () => prepareOfflineMap(canReloadMap), {
  once: true,
});
