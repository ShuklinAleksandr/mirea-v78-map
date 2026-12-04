import test from "node:test";
import assert from "node:assert/strict";
import { campusMenuPlacement } from "../src/ui/campus-directory.js";

test("the campus menu opens against the trigger and fits its safe viewport", () => {
  const cases = [
    {
      name: "desktop sidebar near the top",
      side: "below",
      anchor: { left: 20, top: 80, bottom: 132, width: 300 },
      bounds: { left: 8, top: 8, right: 1272, bottom: 792 },
      contentHeight: 9 * 52,
    },
    {
      name: "portrait sheet above the home indicator",
      side: "above",
      anchor: { left: 8, top: 530, bottom: 585, width: 264 },
      bounds: { left: 8, top: 32, right: 272, bottom: 627 },
      contentHeight: 9 * 52,
    },
    {
      name: "long list in a short landscape viewport",
      side: "below",
      anchor: { left: 350, top: 40, bottom: 94, width: 201 },
      bounds: { left: 40, top: 8, right: 528, bottom: 270 },
      contentHeight: 9 * 80,
    },
  ];
  for (const { name, anchor, bounds, contentHeight, side } of cases) {
    const p = campusMenuPlacement(anchor, bounds, contentHeight);
    const visibleHeight = Math.min(contentHeight, p.maxHeight);
    assert.equal(p.side, side, name);
    assert.ok(p.width > 0 && visibleHeight > 0, name);
    assert.ok(p.left >= bounds.left && p.left + p.width <= bounds.right, name);
    assert.ok(
      p.top >= bounds.top && p.top + visibleHeight <= bounds.bottom,
      name,
    );
    const gap =
      side === "below"
        ? p.top - anchor.bottom
        : anchor.top - (p.top + visibleHeight);
    assert.ok(gap >= 0 && gap <= 6, name + ": attached to the trigger");
  }
});
