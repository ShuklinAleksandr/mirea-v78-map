// A contact sheet of the unmodified screenshots, using the same paired
// camera views as the reader. No panorama assets or requests to the tours.
import { chromium } from "playwright-core";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./maps.mjs";

const target = join(root, "docs/vr-audit");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1480, height: 840 },
  });
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(join(target, "review.html")).href);
  await page.addStyleTag({
    content: `
body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 32px;padding:24px 28px 30px;background:#f4f7fc}
section{min-width:0}section h2{font-size:26px;margin:0 0 11px;font-weight:650;letter-spacing:-.03em}
section .pair{gap:6px;border-radius:15px;overflow:hidden}section .pair figure{position:relative;margin:0;border:0;border-radius:0}
section .pair figure img{width:100%;height:auto;max-height:none;display:block}
section .pair figure b{position:absolute;bottom:10px;left:10px;background:#1a293fe8;color:white;border:1px solid #ffffff66;padding:4px 13px;font-size:19px;border-radius:8px;font-weight:600}
section .pair figure:nth-child(2) b{background:#075e50ed}
`,
  });
  await page.evaluate(async () => {
    const labels = [
      "Вернадского, 78 · Лестница ИИТ",
      "Вернадского, 86 · Вход в корпус К",
      "Стромынка, 20 · Лестница к зеркалу",
      "Малая Пироговская · Амфитеатр А-61",
    ];
    const tag = (t, text) => {
      const a = document.createElement(t);
      if (text) a.textContent = text;
      return a;
    };
    document.body.replaceChildren();
    for (const [i, title] of labels.entries()) {
      const item = window.vrReview.gallery[i];
      const block = tag("section"),
        pair = tag("div");
      pair.className = "pair";
      block.append(tag("h2", title), pair);
      for (const which of ["before", "after"]) {
        const fig = tag("figure"),
          img = tag("img");
        img.src = "screens/" + item.key + "-" + which + ".png";
        img.alt = item[which];
        fig.append(img, tag("b", which === "before" ? "До" : "После"));
        pair.append(fig);
      }
      document.body.append(block);
    }
    await Promise.all([...document.images].map((img) => img.decode()));
    await document.fonts.ready;
  });
  await page
    .locator("body")
    .screenshot({ path: join(target, "comparison.png") });
} finally {
  await browser.close();
}
