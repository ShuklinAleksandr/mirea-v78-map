import { createMapTapGuard } from "./gestures.js";

// Labels and the canvas share one pointer stream. A drag which starts on a
// label must manipulate the map, never become a room selection on release.
export function bindMapTapActions(
  surface,
  onTap,
  { quickZoomEnabled, canZoomAt, startQuickZoom } = {},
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
        Math.hypot(
          event.clientX - first.event.clientX,
          event.clientY - first.event.clientY,
        ) <= 32
      ) {
        if (!quickZoomEnabled?.()) repeatedPointer = event.pointerId;
        else if (
          first.free &&
          !currentLabel &&
          canZoomAt(event) &&
          startQuickZoom(event)
        )
          repeatedPointer = event.pointerId;
        // A label reached by the second tap has priority over the first,
        // empty tap. It must not be zoomed or swallowed.
      } else onTap(first.event, first.label);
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
    const touch = event.pointerType === "touch";
    const enabled = touch && quickZoomEnabled?.();
    const free =
      enabled &&
      !target &&
      event.timeStamp - started <= 300 &&
      canZoomAt(event);
    if (!touch || (enabled && !free)) {
      onTap(event, target);
      return;
    }
    const timer = setTimeout(() => {
      pending = null;
      onTap(event, target);
    }, 320);
    pending = { event, label: target, timer, free };
  };
  const cancel = (event) => {
    guard.cancel(event);
    if (event.pointerId === repeatedPointer) repeatedPointer = null;
    label = null;
  };
  const click = (event) => {
    // Mobile Safari can report the second tap as a click pair without a
    // second pointerdown. Cancel the first touch's pending room focus too.
    // Chromium can count a fresh tap as click #3 (or #4) long after the
    // previous pair was handled. Never discard an armed, empty-space tap:
    // it has no room focus to cancel and may start the next zoom gesture.
    if (event.detail > 1 && pending && !pending.free) cancelPending();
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
