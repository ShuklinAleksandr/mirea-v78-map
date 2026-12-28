import test from "node:test";
import assert from "node:assert/strict";
import {
  measuredDesktopPadding,
  widePlanPadding,
  measuredLandscapePadding,
  measuredPortraitPadding,
  portraitMapPadding,
  shouldFocusRouteInput,
} from "../src/ui/map-viewport.js";

import { toolPlacement } from "../src/ui/map-tools.js";

const rect = (left, top, width, height) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});

test("the route editor keeps origin shortcuts in reach after tapping on a wide screen", () => {
  const tablet = {
    matchMedia: (query) => ({ matches: query === "(pointer: coarse)" }),
  };
  for (const pointerType of ["touch", "pen", "mouse", undefined])
    assert.equal(
      shouldFocusRouteInput({ pointerType, detail: 1 }, tablet),
      false,
    );
  assert.equal(shouldFocusRouteInput({ detail: 0 }, tablet), true);
  const laptop = { innerWidth: 1280, innerHeight: 800 };
  assert.equal(
    shouldFocusRouteInput({ pointerType: "mouse", detail: 1 }, laptop),
    true,
  );
  assert.equal(shouldFocusRouteInput({ detail: 1 }, laptop), true);
  assert.equal(
    shouldFocusRouteInput({ pointerType: "touch", detail: 1 }, laptop),
    false,
  );
  for (const [innerWidth, innerHeight] of [
    [420, 912],
    [912, 420],
  ])
    assert.equal(
      shouldFocusRouteInput({ detail: 1 }, { innerWidth, innerHeight }),
      false,
    );
});

test("a collapsed landscape search frees map width and the vertical floor rail does not consume map height", () => {
  assert.deepEqual(
    measuredLandscapePadding(844, 390, {
      sidebar: rect(8, 60, 44, 44),
      top: rect(60, 8, 140, 44),
      floors: rect(732, 60, 52, 230),
      tools: rect(792, 60, 44, 200),
    }),
    { left: 64, top: 64, right: 124, bottom: 16 },
  );
});

test("landscape camera reserves the visible route card when search is fully hidden", () => {
  assert.deepEqual(
    measuredLandscapePadding(844, 390, {
      sidebar: null,
      dock: rect(8, 60, 262, 260),
      top: rect(0, 0, 0, 0),
      floorPicker: rect(570, 8, 210, 44),
      tools: rect(792, 60, 44, 200),
    }),
    { left: 282, top: 64, right: 64, bottom: 16 },
  );
});

test("opening the search panel or location confirmation reserves its actual edges", () => {
  assert.deepEqual(
    measuredLandscapePadding(844, 390, {
      sidebar: rect(8, 60, 262, 322),
      dock: null,
      top: rect(60, 8, 140, 44),
      location: rect(282, 318, 430, 64),
    }),
    { left: 282, top: 64, right: 16, bottom: 84 },
  );
});

test("portrait uses one compact top row and reserves the floor button only at the right edge", () => {
  assert.deepEqual(
    measuredPortraitPadding(380, 844, {
      settings: rect(328, 8, 44, 44),
      top: rect(8, 8, 94, 44),
      floorPicker: rect(308, 60, 64, 44),
      tools: rect(328, 295, 44, 194),
      sidebar: rect(8, 788, 364, 48),
    }),
    { left: 16, top: 64, right: 84, bottom: 68 },
  );
});

test("portrait preserves measured safe top and bottom while a longer picker cannot waste half the map width", () => {
  assert.deepEqual(
    measuredPortraitPadding(380, 844, {
      settings: rect(328, 52, 44, 44),
      top: rect(8, 52, 94, 44),
      floorPicker: rect(120, 104, 252, 44),
      tools: rect(328, 295, 44, 194),
      sidebar: rect(8, 754, 364, 48),
    }),
    { left: 16, top: 108, right: 84, bottom: 102 },
  );
});

test("portrait route framing clears the second toolbar row across phone sizes", () => {
  for (const [width, height] of [
    [320, 480],
    [390, 844],
  ]) {
    const padding = measuredPortraitPadding(width, height, {
      top: rect(8, 8, 94, 44),
      tools: rect(8, 60, 194, 44),
      floorPicker: rect(width - 72, 60, 64, 44),
      dock: rect(8, height - 208, width - 16, 200),
    });
    assert.deepEqual(padding, { left: 16, top: 116, right: 16, bottom: 220 });
  }
});

test("a 512×300 route uses the free space between controls when the dock meets the toolbar row", () => {
  const padding = measuredPortraitPadding(512, 300, {
    top: rect(8, 8, 94, 44),
    settings: rect(460, 8, 44, 44),
    tools: rect(8, 60, 194, 44),
    floorPicker: rect(440, 60, 64, 44),
    dock: rect(8, 124, 496, 168),
  });
  assert.deepEqual(padding, { left: 214, right: 84, top: 16, bottom: 188 });
});

test("a Flip cover frames a route to the left of the horizontal controls", () => {
  const padding = measuredPortraitPadding(322, 308, {
    top: rect(8, 8, 94, 44),
    settings: rect(268, 8, 44, 44),
    tools: rect(124, 80, 188, 44),
    floorPicker: rect(110, 8, 78, 44),
    dock: rect(8, 130, 306, 170),
  });
  assert.deepEqual(padding, { left: 16, right: 210, top: 64, bottom: 190 });
});

test("the horizontal toolbar leaves space beside a tall campus selector on a cover screen", () => {
  const padding = measuredPortraitPadding(320, 278, {
    top: rect(8, 8, 204, 44),
    settings: rect(268, 8, 44, 44),
    tools: rect(122, 102, 188, 44),
    sidebar: rect(8, 152, 248, 118),
  });
  assert.deepEqual(padding, { left: 16, right: 210, top: 64, bottom: 138 });
});

test("portrait camera fits above the actual open card, route dock or point confirmation", () => {
  assert.deepEqual(
    measuredPortraitPadding(380, 844, {
      top: rect(8, 8, 94, 44),
      sidebar: rect(8, 500, 364, 336),
      dock: rect(8, 560, 364, 276),
      location: rect(12, 690, 356, 80),
    }),
    { left: 16, top: 64, right: 16, bottom: 356 },
  );
});

test("zero-sized and offscreen portrait controls do not reserve obsolete space", () => {
  assert.deepEqual(
    measuredPortraitPadding(380, 844, {
      top: rect(60, 0, 0, 0),
      floorPicker: rect(380, 60, 64, 44),
      tools: rect(328, -200, 44, 194),
      sidebar: rect(8, 844, 364, 48),
    }),
    { left: 16, top: 64, right: 16, bottom: 16 },
  );
});

test("portrait DOM measurement excludes CSS-hidden and hidden-attribute panels", () => {
  const names = ["document", "getComputedStyle", "innerWidth", "innerHeight"];
  const saved = new Map(
    names.map((name) => [
      name,
      Object.getOwnPropertyDescriptor(globalThis, name),
    ]),
  );
  const element = (box, style = {}, hidden = false) => ({
    hidden,
    style,
    getBoundingClientRect: () => box,
  });
  const elements = new Map([
    [".map-top", element(rect(8, 52, 94, 44))],
    ["#settings-open", element(rect(328, 52, 44, 44))],
    ["#next-floor-open", element(rect(308, 104, 64, 44))],
    [".sidebar", element(rect(8, 700, 364, 136), { visibility: "hidden" })],
    [
      "#route-guidance-dock",
      element(rect(8, 550, 364, 286), { display: "none" }),
    ],
    ["#location-pick-banner", element(rect(8, 600, 364, 100), {}, true)],
  ]);
  try {
    globalThis.document = {
      querySelector: (selector) => elements.get(selector),
    };
    globalThis.getComputedStyle = (item) => item.style;
    globalThis.innerWidth = 380;
    globalThis.innerHeight = 844;
    assert.deepEqual(portraitMapPadding(), {
      left: 16,
      top: 108,
      right: 84,
      bottom: 16,
    });
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
});

test("the thumb toolbar stays centred on large phones, above cards and inside the safe area", () => {
  for (const height of [681, 763, 852, 874, 915, 932, 956, 997]) {
    const top = 60 + 59;
    const bottom = height - 34 - 116;
    const { layout, y } = toolPlacement({ height, top, bottom });
    assert.equal(layout, "column");
    assert.equal(y + 96, Math.floor(height / 2));
    assert.ok(y >= top && y + 192 <= bottom);
  }
  assert.deepEqual(toolPlacement({ height: 763, top: 60, bottom: 412 }), {
    layout: "column",
    y: 220,
  });
});
test("a completion notice leaves room for zoom and fit on folding phone covers", () => {
  for (const [height, noticeTop, expected] of [
    [298, 182, "square"],
    [308, 192, "square"],
    [422, 306, "column"],
    [448, 332, "column"],
    [298, 148, "row"],
  ]) {
    const options = { height, top: 60, bottom: height - 62 };
    const { layout, y } = toolPlacement({ ...options, noticeTop });
    assert.equal(layout, expected);
    const size = { row: 44, square: 94, column: 192 }[layout];
    assert.ok(y >= options.top && y + size + 6 <= noticeTop);
    if (height === 298) assert.equal(toolPlacement(options).y, 102);
  }
});
test("short landscape and tall sheets change the group only when four full touch targets won't fit", () => {
  for (const [space, expected, size] of [
    [192, "column", 192],
    [191, "square", 94],
    [94, "square", 94],
    [93, "row", 44],
    [44, "row", 44],
  ]) {
    const { layout, y } = toolPlacement({
      height: 390,
      top: 72,
      bottom: 72 + space,
    });
    assert.equal(layout, expected);
    assert.ok(y >= 72 && y + size <= 72 + space);
  }
  assert.deepEqual(
    toolPlacement({ height: 390, top: 72, bottom: 122, single: true }),
    { layout: "column", y: 78 },
  );
});

test("right corner buttons leave a wider map on tablets and a taller map on widescreen", () => {
  const frame = (width, height) =>
    measuredDesktopPadding(width, height, {
      sidebar: rect(20, 80, 300, 330),
      top: rect(340, 24, width - 420, 44),
      tools: rect(width - 64, (height - 192) / 2, 44, 192),
      entrance: rect(width - 171, 82, 151, 44),
      route: rect(width - 156, height - 68, 136, 48),
    });
  assert.deepEqual(frame(820, 1024), {
    left: 332,
    right: 76,
    top: 138,
    bottom: 80,
  });
  assert.deepEqual(frame(1600, 800), {
    left: 332,
    right: 183,
    top: 80,
    bottom: 16,
  });
});

test("a wide plan can use the space beneath a compact landscape card and respects the display cutout", () => {
  const sidebar = rect(67, 60, 320, 98);
  const pad = { left: 399, right: 123, top: 64, bottom: 16 };
  assert.deepEqual(widePlanPadding(932, 430, pad, { sidebar }), {
    left: 67,
    right: 123,
    top: 170,
    bottom: 16,
  });
  for (const obstacles of [
    { sidebar: rect(67, 60, 320, 354) },
    { sidebar, dock: rect(67, 188, 270, 220) },
    { sidebar, location: rect(90, 60, 230, 127) },
  ])
    assert.equal(widePlanPadding(932, 430, pad, obstacles), pad);
});
