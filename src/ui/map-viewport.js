import { $ } from "./dom.js";

// Tab zoom can produce fractional CSS dimensions while innerWidth and
// innerHeight report rounded integers. Use the same live queries as the CSS.
export function viewportLayout(view = globalThis.window) {
  if (view.matchMedia) {
    // During WebKit's resize event an existing MediaQueryList can still
    // report the old layout until its change event. Query the current view.
    if (
      view.matchMedia(
        "(min-width: 520px) and (max-width: 1100px) and (max-height: 520px) and (orientation: landscape)",
      ).matches
    )
      return "landscape";
    return view.matchMedia("(max-width: 700px)").matches
      ? "portrait"
      : "desktop";
  }
  const { innerWidth: width, innerHeight: height } = view;
  if (width >= 520 && width <= 1100 && height <= 520 && width > height)
    return "landscape";
  return width <= 700 ? "portrait" : "desktop";
}

// A tablet can use the wide sidebar. Auto-focus there would summon the
// software keyboard and hide the quick actions for choosing a starting point.
export function shouldFocusRouteInput(event, view = globalThis.window) {
  if (viewportLayout(view) !== "desktop") return false;
  if (event?.pointerType === "touch" || event?.pointerType === "pen")
    return false;
  if (event?.detail === 0) return true;
  // WebKit can synthesize a click with pointerType "mouse" after a touch.
  return !view.matchMedia?.("(pointer: coarse)").matches;
}

export function measuredLandscapePadding(width, height, rectangles) {
  const visible = (name) => {
    const rect = rectangles[name];
    return rect?.width > 0 && rect?.height > 0 ? rect : null;
  };
  const left = ["sidebar", "dock"].map(visible).filter(Boolean);
  const top = ["top", "status", "floorPicker"].map(visible).filter(Boolean);
  const right = [];
  for (const rect of ["tools", "floors", "route"].map(visible).filter(Boolean))
    (rect.left + rect.width * 0.5 < width / 2 ? left : right).push(rect);
  const location = visible("location");
  // A picker in the left column replaces the sheet and reserves width only.
  const sidePicker =
    location && location.left < width / 4 && location.right < width / 2;
  if (sidePicker) left.push(location);
  return {
    left: Math.max(16, ...left.map((rect) => rect.right + 12)),
    top: Math.max(16, ...top.map((rect) => rect.bottom + 12)),
    right: Math.max(16, ...right.map((rect) => width - rect.left + 12)),
    bottom:
      location && !sidePicker ? Math.max(16, height - location.top + 12) : 16,
  };
}

export function measuredPortraitPadding(width, height, rectangles) {
  const visible = (name) => {
    const rect = rectangles[name];
    return rect?.width > 0 &&
      rect?.height > 0 &&
      rect.right > 0 &&
      rect.left < width &&
      rect.bottom > 0 &&
      rect.top < height
      ? rect
      : null;
  };
  const firstRow = ["top", "settings"].map(visible).filter(Boolean);
  const tools = visible("tools");
  const floorPicker = visible("floorPicker");
  // A left-hand column leaves the same vertical interval as a right-hand
  // column. A horizontal row on a very short screen is handled below.
  if (tools && tools.left < width / 2 && tools.width <= 100) {
    const pad = measuredPortraitPadding(width, height, {
      ...rectangles,
      tools: null,
    });
    return { ...pad, left: Math.max(pad.left, tools.right + 12) };
  }
  const toolsOnLeft = tools && (tools.left < width / 2 || tools.width > 120);
  // Only a very shallow gap above a sheet needs a horizontal toolbar.
  const top = toolsOnLeft ? [...firstRow, tools] : firstRow;
  const topPadding = Math.max(64, ...top.map((rect) => rect.bottom + 12));
  const right = [floorPicker, tools].filter(
    (rect) => rect && rect.bottom + 12 > topPadding,
  );
  const bottom = ["sidebar", "dock", "location", "route"]
    .map(visible)
    .filter(Boolean);
  const padding = {
    left: 16,
    top: topPadding,
    right: Math.min(
      tools?.width >= 90 && tools.width <= 100 ? 132 : 84,
      Math.max(16, ...right.map((rect) => width - rect.left + 12)),
    ),
    bottom: Math.max(16, ...bottom.map((rect) => height - rect.top + 12)),
  };
  if (toolsOnLeft && (visible("dock") || visible("sidebar"))) {
    // On a very short cover screen the right-hand controls become a row.
    // The remaining map is to their left, not below the entire row.
    if (tools.right > width * 0.75 && tools.left - 28 >= width / 4) {
      const top = Math.max(
        64,
        ...[...firstRow, floorPicker]
          .filter((r) => r && r.left < tools.left)
          .map((r) => r.bottom + 12),
      );
      if (top < padding.top && top < height - padding.bottom)
        return { ...padding, top, right: width - tools.left + 12 };
    }
    // At high zoom in a low window the dock can reach the second row. Fit
    // between the left and right controls if that leaves more visible map.
    const controls = [...top, floorPicker].filter(Boolean);
    const left = Math.max(
      16,
      ...controls
        .filter((rect) => rect.left < width / 2)
        .map((rect) => rect.right + 12),
    );
    const right = Math.max(
      16,
      ...controls
        .filter((rect) => rect.left >= width / 2)
        .map((rect) => width - rect.left + 12),
    );
    const inset = Math.max(
      16,
      Math.min(...firstRow.map((rect) => rect.top + 8), padding.top),
    );
    const gapWidth = width - left - right;
    const area = (w, top) =>
      Math.max(0, w) * Math.max(0, height - padding.bottom - top);
    if (
      gapWidth >= width / 4 &&
      area(gapWidth, inset) >
        area(width - padding.left - padding.right, padding.top)
    )
      return { ...padding, left, right, top: inset };
  }
  return padding;
}

function visibleMapRectangles(selectors) {
  return Object.fromEntries(
    Object.entries(selectors).map(([name, selector]) => {
      const element = $(selector);
      const visible =
        element &&
        !element.hidden &&
        getComputedStyle(element).visibility !== "hidden" &&
        getComputedStyle(element).display !== "none";
      return [name, visible ? element.getBoundingClientRect() : null];
    }),
  );
}

export function portraitMapPadding() {
  const rectangles = visibleMapRectangles({
    top: ".map-top",
    settings: "#settings-open",
    floorPicker: "#next-floor-open",
    tools: ".map-tools",
    sidebar: ".sidebar",
    dock: "#route-guidance-dock",
    location: "#location-pick-banner",
    route: "#route-open",
  });
  return measuredPortraitPadding(innerWidth, innerHeight, rectangles);
}

export function landscapeMapPadding(wideFloor = false) {
  const rectangles = visibleMapRectangles({
    sidebar: ".sidebar",
    dock: "#route-guidance-dock",
    top: ".map-top",
    status: ".focus-floor-status",
    floorPicker: "#next-floor-open",
    floors: "#floor-rail",
    tools: ".map-tools",
    location: "#location-pick-banner",
    route: "#route-open",
  });
  const pad = measuredLandscapePadding(innerWidth, innerHeight, rectangles);
  return wideFloor
    ? widePlanPadding(innerWidth, innerHeight, pad, rectangles)
    : pad;
}

export function widePlanPadding(
  width,
  height,
  pad,
  { sidebar, dock, location },
) {
  // On a rotated phone the compact campus card only occupies the upper
  // left corner. A long plan may fit better in the strip below the card.
  if (
    !sidebar ||
    dock ||
    location ||
    sidebar.height > 120 ||
    sidebar.width < 110
  )
    return pad;
  const under = {
    ...pad,
    left: Math.max(16, sidebar.left),
    top: Math.max(pad.top, sidebar.bottom + 12),
  };
  const open = (p) =>
    Math.max(0, width - p.left - p.right) *
    Math.max(0, height - p.top - p.bottom);
  return height - under.top - pad.bottom >= height * 0.35 &&
    open(under) > open(pad)
    ? under
    : pad;
}

// Keep the full side column free. For the two wide buttons in the right
// corners, choose the larger of the two unobstructed rectangles. This is
// particularly important with a sidebar on a portrait tablet.
export function measuredDesktopPadding(width, height, rectangles) {
  const { entrance, route, ...rest } = rectangles;
  const pad = measuredLandscapePadding(width, height, rest);
  const corners = [entrance, route].filter(
    (r) =>
      r?.height > 0 &&
      r.width > 0 &&
      r.left > width / 2 &&
      r.top < height &&
      r.bottom > 0,
  );
  const side = {
    ...pad,
    right: Math.max(pad.right, ...corners.map((r) => width - r.left + 12)),
  };
  const middle = { ...pad };
  for (const r of corners) {
    if (r.bottom < height / 2) middle.top = Math.max(middle.top, r.bottom + 12);
    else if (r.top > height / 2)
      middle.bottom = Math.max(middle.bottom, height - r.top + 12);
    else return side;
  }
  const area = (p) =>
    Math.max(0, width - p.left - p.right) *
    Math.max(0, height - p.top - p.bottom);
  return area(middle) > area(side) ? middle : side;
}

export function desktopMapPadding() {
  // Both navigation panels share the left column. They reserve width only;
  // a long route card must not squeeze the map into a narrow horizontal strip.
  const rectangles = visibleMapRectangles({
    sidebar: ".sidebar",
    dock: "#route-guidance-dock",
    top: ".map-top",
    floorPicker: "#next-floor-open",
    tools: ".map-tools",
    location: "#location-pick-banner",
    route: "#route-open",
    entrance: "#entrance-view",
  });
  return measuredDesktopPadding(innerWidth, innerHeight, rectangles);
}
