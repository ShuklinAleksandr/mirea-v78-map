import assert from "node:assert/strict";

// Only the foremost dialog accepts input. Within it (or the map) compare
// visible portions: scroll clipping is intentional, overlapping buttons are not.
export async function checkControlLayout(page, stage) {
  // Let ResizeObserver and the following render update projected map labels.
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const issues = await page.evaluate(() => {
    const scope =
      [...document.querySelectorAll("dialog[open]")].at(-1) || document;
    const candidates = [];
    const errors = [];
    for (const element of scope.querySelectorAll(
      "button, input:not([type=checkbox]), select, summary, a[href]",
    )) {
      if (
        element.closest("[inert]") ||
        !element.getClientRects().length ||
        getComputedStyle(element).visibility !== "visible"
      )
        continue;
      const closedGroup = element.closest("details:not([open])");
      if (
        closedGroup &&
        !closedGroup.querySelector(":scope > summary")?.contains(element)
      )
        continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue;
      let left = Math.max(rect.left, 0),
        top = Math.max(rect.top, 0);
      let right = Math.min(rect.right, innerWidth),
        bottom = Math.min(rect.bottom, innerHeight);
      for (
        let p = element.parentElement;
        p && p !== document.body;
        p = p.parentElement
      ) {
        const style = getComputedStyle(p);
        const bounds = p.getBoundingClientRect();
        if (style.overflowX !== "visible") {
          left = Math.max(left, bounds.left + p.clientLeft);
          right = Math.min(right, bounds.left + p.clientLeft + p.clientWidth);
        }
        if (style.overflowY !== "visible") {
          top = Math.max(top, bounds.top + p.clientTop);
          bottom = Math.min(bottom, bounds.top + p.clientTop + p.clientHeight);
        }
      }
      if (right - left <= 2 || bottom - top <= 2) continue;
      const name =
        element.id ||
        element.getAttribute("aria-label") ||
        element.textContent.trim().slice(0, 36);
      for (const previous of candidates) {
        const w =
          Math.min(right, previous.right) - Math.max(left, previous.left);
        const h =
          Math.min(bottom, previous.bottom) - Math.max(top, previous.top);
        if (w > 2 && h > 2 && !previous.element.contains(element))
          errors.push(
            previous.name +
              " ↔ " +
              name +
              " (" +
              w.toFixed(1) +
              " × " +
              h.toFixed(1) +
              " px)",
          );
      }
      candidates.push({ element, name, left, top, right, bottom });
    }
    return errors;
  });
  assert.deepEqual(
    issues,
    [],
    stage + " — пересечение элементов управления: " + issues.join(", "),
  );
}
