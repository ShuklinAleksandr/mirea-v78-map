import { $ } from "./dom.js";
import { viewportLayout } from "./map-viewport.js";

// Four 44px targets, with space between the three groups. Prefer a single
// thumb-friendly column. Collapse only if an actual sheet or banner needs it.
export function toolPlacement({
  top,
  bottom,
  height,
  single = false,
  noticeTop,
}) {
  // A floating message sits above the sheet. Reserve its actual top edge
  // separately so moving the tools never changes the message's own position.
  if (Number.isFinite(noticeTop)) bottom = Math.min(bottom, noticeTop - 6);
  const available = bottom - top;
  const layout =
    single || available >= 192 ? "column" : available >= 94 ? "square" : "row";
  const size = single || layout === "row" ? 44 : layout === "square" ? 94 : 192;
  const preferred = height * 0.5 - size / 2;
  return {
    layout,
    y: Math.max(top, Math.floor(Math.min(preferred, bottom - size))),
  };
}

export function bindMapTools(onChange) {
  const tools = $(".map-tools");
  const shell = $(".map-shell");
  const settings = $("#settings-open");
  const picker = $("#next-floor-open");
  const entrance = $("#entrance-view");
  const route = $("#route-open");
  const sidebar = $(".sidebar");
  const toast = $("#map-notice");
  const panes = [
    sidebar,
    $("#route-guidance-dock"),
    $("#location-pick-banner"),
    $("#place-map-bar"),
    route,
  ];
  const visible = (el) =>
    el &&
    !el.hidden &&
    el.getClientRects().length &&
    getComputedStyle(el).visibility !== "hidden";
  let frame = 0,
    lastWidth,
    lastHeight;
  function refresh() {
    frame = 0;
    const mode = viewportLayout();
    const insets = inset.getBoundingClientRect();
    const changedInsets =
      lastWidth !== insets.width || lastHeight !== insets.height;
    lastWidth = insets.width;
    lastHeight = insets.height;
    if (!visible(tools)) return;
    const shellRect = shell.getBoundingClientRect();
    const portrait = mode === "portrait";
    const above = [settings];
    if (mode === "desktop") above.push(picker, entrance);
    const top = Math.max(
      shellRect.top + 60,
      ...above
        .filter(visible)
        .map((el) => el.getBoundingClientRect().bottom + 8),
    );
    // In landscape the side sheet and the guidance dock occupy the left
    // column. A tall search list there doesn't reduce the space on the right.
    const bottom = Math.min(
      shellRect.bottom - 8,
      ...(portrait ? panes : [route])
        .filter(visible)
        .map((el) => el.getBoundingClientRect().top - 6),
    );
    if (toast) {
      if (portrait) {
        const clearance = Math.min(
          innerHeight - top - 60,
          innerHeight - bottom + 4,
        );
        toast.style.setProperty(
          "--toast-bottom",
          Math.max(12, clearance) + "px",
        );
      } else toast.style.removeProperty("--toast-bottom");
    }
    const { layout, y } = toolPlacement({
      top,
      bottom,
      height: shellRect.height,
      single: !$("#fit").getClientRects().length,
      noticeTop:
        portrait &&
        visible(toast) &&
        !toast.closest(".sidebar,.route-guidance-dock")
          ? toast.getBoundingClientRect().top
          : undefined,
    });
    const position = y - shellRect.top + "px";
    if (
      changedInsets ||
      tools.dataset.layout !== layout ||
      tools.style.getPropertyValue("--map-tools-y") !== position
    ) {
      tools.dataset.layout = layout;
      tools.style.setProperty("--map-tools-y", position);
      onChange();
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  function flush() {
    if (frame) cancelAnimationFrame(frame);
    refresh();
  }
  // A native status bar can appear without changing the layout viewport.
  // Position changes alone don't notify a ResizeObserver on the buttons.
  const inset = document.createElement("span");
  inset.className = "map-safe-area";
  inset.setAttribute("aria-hidden", "true");
  shell.append(inset);
  const resize = new ResizeObserver(queue);
  resize.observe(inset);
  let navigating = document.body.dataset.routeNavigation === "true";
  const changes = new MutationObserver(() => {
    const next = document.body.dataset.routeNavigation === "true";
    if (next === navigating) return queue();
    navigating = next;
    // Guidance swaps four buttons for one. The scene may already have a
    // frame queued, so move the controls before it projects room labels.
    // Keep frequent progress and resize notifications batched as usual.
    flush();
  });
  for (const node of [...panes, shell, settings, picker, entrance]) {
    if (!node) continue;
    resize.observe(node);
    changes.observe(node, {
      attributes: true,
      attributeFilter: [
        "hidden",
        "class",
        "data-sheet-state",
        "data-place",
        "style",
      ],
    });
  }
  if (toast) {
    resize.observe(toast);
    changes.observe(toast, { attributes: true, attributeFilter: ["hidden"] });
  }
  changes.observe(document.body, {
    attributes: true,
    attributeFilter: [
      "data-route-navigation",
      "data-route-available",
      "data-left-controls",
      "data-origin-picking",
      "data-location-picking",
      "data-map-hud-hidden",
      "data-clean-map",
      "data-place-map",
    ],
  });
  // The card moves from bottom to left on rotation. Resolve the rail in
  // this event, before the camera reads padding for the new aspect ratio.
  window.addEventListener("resize", flush);
  window.visualViewport?.addEventListener("resize", queue);
  refresh();
}
