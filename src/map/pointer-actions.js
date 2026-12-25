import { createMapTapGuard } from "./gestures.js";

const DOUBLE_TAP_MS = 305;
const DOUBLE_TAP_RADIUS = 32;

// Labels and the canvas share one pointer stream. A drag which starts on a
// label must manipulate the map, never become a room selection on release.
export function bindMapTapActions(
  surface,
  onTap,
  { dragZoomEnabled, canZoomAt = () => true, startQuickZoom, zoomTap } = {},
) {
  let guard = createMapTapGuard();
  let label = null;
  let pending = null;
  let repeatedPointer = null;
  let started;
  const cancelPending = () => {
    clearTimeout(pending?.timer);
    pending = null;
  };
  const reset = () => {
    cancelPending();
    repeatedPointer = null;
    guard = createMapTapGuard();
    label = null;
  };
  const down = (event) => {
    const target = event.target?.closest?.(".map-label");
    const currentLabel = target && surface.contains(target) ? target : null;
    // Opening a place can move the camera. Wait to distinguish one touch
    // from a double tap before committing either selection or navigation.
    if (pending) {
      const first = pending;
      cancelPending();
      if (
        event.pointerType === "touch" &&
        event.isPrimary !== false &&
        event.timeStamp - first.event.timeStamp <= DOUBLE_TAP_MS &&
        canZoomAt(event, currentLabel) &&
        Math.hypot(
          event.clientX - first.event.clientX,
          event.clientY - first.event.clientY,
        ) <= DOUBLE_TAP_RADIUS
      ) {
        // The second contact owns the gesture, even if it crosses a label
        // boundary. A zoom limit must not turn it into a room selection.
        repeatedPointer = event.pointerId;
        startQuickZoom?.(event, !!dragZoomEnabled?.());
      }
      // Starting a different gesture also supersedes the queued tap. Opening
      // a card under a new pointer could pan or refocus the map mid-drag.
    }
    guard.down(event);
    started = event.timeStamp;
    label = currentLabel;
  };
  const move = (event) => guard.move(event);
  const up = (event) => {
    const target = label;
    label = null;
    const tapped = guard.up(event);
    if (event.pointerId === repeatedPointer) {
      repeatedPointer = null;
      return;
    }
    if (!tapped) return;
    if (
      event.pointerType !== "touch" ||
      event.timeStamp - started > DOUBLE_TAP_MS ||
      !canZoomAt(event, target)
    ) {
      onTap(event, target);
      return;
    }
    const timer = setTimeout(() => {
      pending = null;
      onTap(event, target);
    }, DOUBLE_TAP_MS);
    pending = { event, timer };
  };
  const cancel = (event) => {
    guard.cancel(event);
    if (event.pointerId === repeatedPointer) repeatedPointer = null;
    label = null;
  };
  const click = (event) => {
    // Mobile Safari can report the second tap as a click pair without a
    // second pointerdown. Cancel the first touch's pending room focus too.
    // Chromium can count a fresh tap as click #3 or #4. Only a genuine
    // double click without a matching second pointer may cancel a tap.
    if (pending && event.type === "dblclick" && event.detail === 2) {
      const first = pending.event;
      cancelPending();
      if (
        Math.hypot(
          event.clientX - first.clientX,
          event.clientY - first.clientY,
        ) <= DOUBLE_TAP_RADIUS
      ) {
        event.preventDefault();
        zoomTap?.(first);
      }
    }
    // Pointer taps are delivered once by onTap, even after pointer capture
    // retargets the release to the map. Keep keyboard/assistive clicks intact.
    if (event.detail > 0 && event.target?.closest?.(".map-label")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  const events = [
    ["pointerdown", down],
    ["pointermove", move],
    ["pointerup", up],
    ["pointercancel", cancel],
    ["lostpointercapture", cancel],
    ["click", click],
    ["dblclick", click],
  ];
  for (const [name, listener] of events)
    surface.addEventListener(name, listener, true);
  const window = surface.ownerDocument?.defaultView;
  window?.addEventListener("blur", reset);
  return {
    reset,
    dispose() {
      for (const [name, listener] of events)
        surface.removeEventListener(name, listener, true);
      window?.removeEventListener("blur", reset);
      reset();
    },
  };
}
