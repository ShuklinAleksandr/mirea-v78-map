import assert from "node:assert/strict";

export async function checkLandmarkPreviews(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const main = "v-78--floor-2--9yb";
  const g125 = "v-78--floor-0--203";
  const i211 = "v-78--floor-2--a7f";
  try {
    for (const [from, to] of [
      [main, g125],
      [g125, main],
      [g125, i211],
    ]) {
      await page.goto(url + "#campus=v-78&from=" + from + "&to=" + to);
      if (to === i211) {
        const choices = page.locator(".route-choice");
        await choices.first().waitFor();
        assert.equal(await choices.count(), 2);
        for (const text of await choices.allTextContents()) {
          assert.match(text, /Старт у ориентира/);
          assert.match(text, /Финиш у ориентира/);
        }
        await choices.first().click();
      }
      await page.waitForFunction(
        ([from, to]) => {
          const route = window.__atlas?.routes.getRoute();
          return (
            route?.ok &&
            (route.requestedOrigin?.roomId || route.start.roomId) === from &&
            (route.requestedDestination?.roomId || route.end.roomId) === to
          );
        },
        [from, to],
      );
      const ends = await page.evaluate(() => {
        const r = window.__atlas.routes.getRoute();
        return {
          first: r.firstLeg,
          last: r.lastLeg,
          start: r.start.label,
          end: r.end.label,
          hash: location.hash,
        };
      });
      const heading = await page.locator("#route-dock-instruction").innerText();
      const note = await page.locator("#route-dock-note").innerText();
      if (from !== main) {
        assert.equal(ends.first.kind, "area-landmark");
        assert.ok(
          heading.includes(ends.start) && note.includes(ends.first.label),
        );
      }
      if (to !== main) {
        assert.equal(ends.last.kind, "area-landmark");
        assert.ok(heading.includes(ends.end));
        if (to === i211) {
          // Two areas carry the same printed number. The accessible door
          // belongs to the first, the requested section remains uncharted.
          assert.equal(ends.end, "И-211");
          assert.equal(ends.last.label, "И-211");
          assert.equal(ends.last.viaRoomId, "v-78--floor-2--a6r");
          assert.notEqual(ends.last.viaRoomId, to);
          assert.equal(ends.last.geometryAvailable, false);
          assert.match(
            note,
            /проход к выбранной части помещения на плане не показан/,
          );
          assert.match(note, /Уточните его на месте/);
        } else {
          assert.ok(note.includes(ends.last.label));
          assert.ok(note.includes("не подтверждён"));
        }
      }
      assert.ok(
        ends.hash.includes("from=" + from) && ends.hash.includes("to=" + to),
      );
    }
    console.log(
      "PASS",
      browser.browserType().name(),
      "confirmed landmark start, finish, both endpoints and two route previews",
    );
  } finally {
    await page.close();
  }
}
