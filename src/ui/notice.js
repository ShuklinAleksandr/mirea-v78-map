import { $ } from "./dom.js";
import { icon } from "./icons.js";
import { viewportLayout } from "./map-viewport.js";
import "./notice.css";

// Keep the same live region as the search panel opens or a step replaces the
// contents of the dock. Never hide the destination or progress controls.
export function bindNotice() {
  const box = $("#map-notice"),
    message = $("#toast"),
    close = $("#notice-close");
  const home = box.parentElement;
  const sidebar = $(".sidebar"),
    dock = $("#route-guidance-dock");
  let timer, start;
  const visible = (el) =>
    !el.hidden &&
    el.getClientRects().length &&
    getComputedStyle(el).visibility !== "hidden";
  function place() {
    if (box.hidden) return;
    const editing = sidebar.dataset.inputEditing === "true";
    const expanded =
      sidebar.classList.contains("expanded") && viewportLayout() === "portrait";
    const target =
      (editing || expanded) && visible(sidebar)
        ? sidebar
        : visible(dock)
          ? dock
          : home;
    if (box.parentElement !== target) {
      if (target === dock)
        dock.querySelector(".route-dock-controls")?.before(box);
      else target.append(box);
    }
  }
  const changes = new MutationObserver(place);
  function dismiss() {
    clearTimeout(timer);
    changes.disconnect();
    window.removeEventListener("resize", place);
    box.hidden = message.hidden = true;
    start = null;
    if (box.parentElement !== home) home.append(box);
  }
  close.onclick = dismiss;
  // Do not blur the editor beneath a touch on the close button.
  box.addEventListener("mousedown", (e) => e.preventDefault());
  box.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || close.contains(e.target)) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    box.setPointerCapture?.(e.pointerId);
  });
  box.addEventListener("pointerup", (e) => {
    if (e.pointerId !== start?.id) return;
    const x = Math.abs(e.clientX - start.x),
      y = Math.abs(e.clientY - start.y);
    start = null;
    if (x >= 32 && x > 1.5 * y) dismiss();
  });
  box.addEventListener("pointercancel", () => {
    start = null;
  });
  function show(text, { error = false, success = false } = {}) {
    clearTimeout(timer);
    box.dataset.kind = error ? "error" : success ? "success" : "info";
    $("#notice-symbol").innerHTML = icon(success ? "check" : "info", 16);
    message.setAttribute("role", error ? "alert" : "status");
    message.textContent = text;
    box.hidden = message.hidden = false;
    place();
    changes.observe(sidebar, {
      attributes: true,
      attributeFilter: ["class", "data-input-editing", "data-sheet-state"],
    });
    changes.observe(dock, {
      childList: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
    window.addEventListener("resize", place);
    if (!error) timer = setTimeout(dismiss, success ? 2000 : 4000);
  }
  show.dismiss = dismiss;
  show.dismissSuccess = () => {
    if (!box.hidden && box.dataset.kind === "success") dismiss();
  };
  return show;
}
