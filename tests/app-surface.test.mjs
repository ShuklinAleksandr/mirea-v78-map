import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { layout } from "../src/ui/layout.js";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("test interface has no Wi-Fi collection, clear-history action or source footer", () => {
  assert.doesNotMatch(
    layout,
    /wifi-survey|Замеры Wi-Fi|clear-history|Очистить историю|map-sources|sidebar-footer|pulse\.mirea/iu,
  );
  const settings =
    layout.match(/<dialog[^>]*id="settings-dialog"[\s\S]*?<\/dialog>/u)?.[0] ||
    "";
  assert.match(settings, /© OpenStreetMap contributors/u);
  assert.doesNotMatch(layout.replace(settings, ""), /OpenStreetMap/iu);
  assert.match(layout, /id="search-clear"/u);
  assert.match(layout, /id="location-gps"/u);
  assert.match(layout, /id="location-map"/u);
});

test("production entry no longer binds a collector or creates an attribution overlay", async () => {
  const app = await read("src/app.js");
  assert.doesNotMatch(
    app,
    /wifiSurvey|bindWifiSurvey|surveyLocation|osm-attribution/u,
  );
  const experience = await read("src/ui/experience.js");
  assert.doesNotMatch(experience, /clear-history|История поиска очищена/u);
  assert.match(experience, /readSaved\("favorites"/u);
  assert.match(experience, /readSaved\("recent"/u);
});

test("Android keeps GPS and compass but has no production Wi-Fi scanner or scan permissions", async () => {
  const manifest = await read("android/app/src/main/AndroidManifest.xml");
  assert.doesNotMatch(
    manifest,
    /ACCESS_WIFI_STATE|CHANGE_WIFI_STATE|NEARBY_WIFI_DEVICES/u,
  );
  assert.match(manifest, /ACCESS_FINE_LOCATION/u);
  assert.match(manifest, /ACCESS_COARSE_LOCATION/u);
  const main = await read(
    "android/app/src/main/java/ru/mirea/spatialatlas/MainActivity.java",
  );
  assert.doesNotMatch(main, /WifiSurvey/u);
  assert.match(main, /registerPlugin\(HeadingPlugin\.class\)/u);
  assert.match(main, /registerPlugin\(GpsCalibrationExportPlugin\.class\)/u);
  for (const file of [
    "src/ui/wifi-survey.js",
    "src/data/wifi-survey.js",
    "android/app/src/main/java/ru/mirea/spatialatlas/WifiSurveyPlugin.java",
    "android/app/src/main/java/ru/mirea/spatialatlas/WifiSurveyPolicy.java",
  ]) {
    await assert.rejects(access(new URL(`../${file}`, import.meta.url)), {
      code: "ENOENT",
    });
  }
});

test("the single-floor projection menu and three-dimensional building button are separate controls", async () => {
  assert.doesNotMatch(layout, /nav-stack|nav-outside|nav-inside/u);
  assert.match(
    layout,
    /id="mode-toggle"[^>]*aria-haspopup="menu"[^>]*><span>2D\/3D<\/span>/u,
  );
  for (const [view, label] of [
    ["2d", "2D"],
    ["3d", "3D"],
  ])
    assert.ok(layout.includes(`data-map-view="${view}"><span>${label}</span>`));
  assert.doesNotMatch(layout, /data-map-view="building"/u);
  assert.match(
    layout,
    /id="building-view-toggle"[^>]*aria-label="Трёхмерное здание"[^>]*aria-pressed="false"><svg[^>]*aria-hidden="true"/u,
  );
  assert.match(layout, /id="floor-rail"/u);
  const app = await read("src/app.js");
  assert.match(
    app,
    /overview\(\{ building: floorContextBuilding\(\), perspective: true \}\)/u,
  );
});

test("campus return remains accessible while all interface choice controls are removed", () => {
  const header = layout.split("</header>")[0];
  assert.doesNotMatch(header, /interface-badge|Классика|Новая/u);
  assert.match(header, /id="campus-overview"[^>]*hidden/u);
  assert.match(header, /Все корпуса/u);
  assert.doesNotMatch(
    layout,
    /interface-classic|interface-next|interface-current|interface-choices|Классика|сборка для сравнения/u,
  );
  assert.match(layout, /id="mode-toggle"/u);
});
