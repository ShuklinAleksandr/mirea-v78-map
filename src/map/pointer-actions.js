import { createMapTapGuard } from "./gestures.js";

// Labels and the canvas share one pointer stream. A drag which starts on a
// label must manipulate the map, never become a room selection on release.
export function bindMapTapActions(surface, onTap) {
  let guard = createMapTapGuard();
  let label = null;
  let pending = null;
  let repeatedPointer = null;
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
      )
        repeatedPointer = event.pointerId;
      else onTap(first.event, first.label);
    }
    guard.down(event);
    const target = event.target?.closest?.(".map-label");
    label = target && surface.contains(target) ? target : null;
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
    if (event.pointerType !== "touch") {
      onTap(event, target);
      return;
    }
    const timer = setTimeout(() => {
      pending = null;
      onTap(event, target);
    }, 320);
    pending = { event, label: target, timer };
  };
  const cancel = (event) => {
    guard.cancel(event);
    if (event.pointerId === repeatedPointer) repeatedPointer = null;
    label = null;
  };
  const click = (event) => {
    // Mobile Safari can report the second tap as a click pair without a
    // second pointerdown. Cancel the first touch's pending room focus too.
    if (event.detail > 1 && pending) cancelPending();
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
