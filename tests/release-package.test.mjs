import test from "node:test";
import assert from "node:assert/strict";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import {
  assertReleaseOutput,
  createReleaseData,
  listFiles,
  releaseDataPlugin,
  writeReleaseData,
} from "../scripts/lib/release-data.mjs";
import {
  checkMobilePackage,
  checkNativeBundles,
  writeMobilePackage,
} from "../scripts/lib/mobile-package.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const json = (data) => JSON.stringify(data);
const sourcePhoto = await readFile(
  path.join(project, "public/data/photos/IMG_3150.jpg"),
);
const differentPhoto = await readFile(
  path.join(project, "public/data/photos/IMG_3151.jpg"),
);
const readJSON = async (filename) =>
  JSON.parse(await readFile(filename, "utf8"));

async function put(root, filename, content) {
  const target = path.join(root, filename);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}

async function fixture(t) {
  const temporary = await mkdtemp(
    path.join(await realpath(os.tmpdir()), "mirea-release-"),
  );
  t.after(async () => {
    assert.equal(path.dirname(temporary), await realpath(os.tmpdir()));
    assert.ok(path.basename(temporary).startsWith("mirea-release-"));
    await rm(temporary, { recursive: true, force: true });
  });
  const root = path.join(temporary, "project");
  const selected = { campusId: "v-78", floorId: "v-78-floor0" };
  const other = { campusId: "unpublished", floorId: "unpublished-floor0" };
  const sources = {
    "manifest.json": {
      schemaVersion: 1,
      campuses: ["v-78", "unpublished"].map((id) => ({
        id,
        title: id,
        floors: [
          {
            id: `${id}-floor0`,
            url: `/data/campuses/${id}/${id}-floor0.json`,
            sourcePlanUrl: `/data/plans/${id}/${id}-floor0.svg`,
          },
        ],
      })),
    },
    "search-index.json": [
      { ...selected, id: "selected" },
      { ...other, id: "other" },
    ],
    "assumptions.json": { floorHeight: 3.6 },
    "exterior-context.json": { campusId: "v-78", buildings: [] },
    "exterior-hall.json": { ...selected },
    "exterior-overrides.json": { overrides: [selected, other] },
    "exterior-shells.json": {
      campuses: { "v-78": { shells: [] }, unpublished: { shells: [] } },
    },
    "exterior-special.json": { campusId: "v-78", features: [] },
    "facade-style.json": { campusId: "v-78" },
    "lidar/report.json": { registration: { appliedToCampus: false } },
    "stair-assumptions.json": { layoutsUrl: "/data/stair-layouts.json" },
    "stair-layouts.json": {
      layouts: [selected, other],
      unresolved: [{ floorId: selected.floorId }, { floorId: other.floorId }],
    },
    "photo-index.json": {
      address: "Москва, проспект Вернадского, 78",
      sourceCount: 2,
      images: [
        {
          id: "v78-photo",
          campusId: "v-78",
          file: "/data/photos/selected.jpg",
        },
        {
          id: "other-photo",
          campusId: "unpublished",
          file: "/data/photos/other.jpg",
        },
      ],
    },
    "routing/v-78.json": { campusId: "v-78", nodes: [] },
    "routing/unpublished.json": { campusId: "unpublished", nodes: [] },
    "campuses/v-78/v-78-floor0.json": {
      id: selected.floorId,
      campusId: "v-78",
    },
    "campuses/unpublished/unpublished-floor0.json": {
      id: other.floorId,
      campusId: "unpublished",
    },
  };
  for (const [filename, content] of Object.entries(sources))
    await put(root, `public/data/${filename}`, json(content));
  for (const id of ["v-78", "unpublished"])
    await put(
      root,
      `public/data/plans/${id}/${id}-floor0.svg`,
      `<svg id="${id}"/>`,
    );
  await put(root, "public/data/photos/selected.jpg", sourcePhoto);
  await put(root, "public/data/photos/other.jpg", differentPhoto);
  await put(root, "public/data/unreviewed-campus.json", json(other));
  await put(
    root,
    "index.html",
    "<!doctype html><html><body>Release fixture</body></html>",
  );
  return { root, output: path.join(root, "dist"), selected, other };
}

test("all supported campus floors, source plans and routing graphs ship in the release", async () => {
  const publicRoot = path.join(project, "public");
  const sourceManifest = await readJSON(
    path.join(publicRoot, "data/manifest.json"),
  );
  assert.equal(sourceManifest.campuses.length, 4);
  const files = await createReleaseData(publicRoot);
  const manifest = JSON.parse(files.get("data/manifest.json"));
  assert.deepEqual(
    manifest.campuses.map(({ id }) => id),
    ["v-78", "v-86", "s-20", "mp-1"],
  );
  assert.equal(manifest.campuses[0].floors.length, 5);
  for (const campus of manifest.campuses)
    assert.ok(files.has(`data/routing/${campus.id}.json`));
  const sourceSearch = await readJSON(
    path.join(publicRoot, "data/search-index.json"),
  );
  assert.deepEqual(
    JSON.parse(files.get("data/search-index.json")),
    sourceSearch,
  );
  assert.deepEqual(
    Object.keys(JSON.parse(files.get("data/exterior-shells.json")).campuses),
    Object.keys(
      (await readJSON(path.join(publicRoot, "data/exterior-shells.json")))
        .campuses,
    ),
  );
  assert.equal(
    JSON.parse(files.get("data/photo-index.json")).images.length,
    58,
  );
  for (const floor of manifest.campuses.flatMap((campus) => campus.floors))
    for (const url of [floor.url, floor.sourcePlanUrl])
      assert.deepEqual(
        files.get(url.slice(1)),
        await readFile(path.join(publicRoot, url.slice(1))),
      );
  assert.deepEqual(
    await readJSON(path.join(publicRoot, "data/manifest.json")),
    sourceManifest,
  );
});

test("release projection scopes optional layers and excludes unused photos and unreviewed files", async (t) => {
  const f = await fixture(t);
  const files = await createReleaseData(path.join(f.root, "public"));
  for (const filename of [
    "data/photos/other.jpg",
    "data/unreviewed-campus.json",
    "data/routing/unpublished.json",
  ])
    assert.equal(files.has(filename), false, filename);
  const stairs = JSON.parse(files.get("data/stair-layouts.json"));
  assert.deepEqual(stairs.layouts, [f.selected]);
  assert.deepEqual(stairs.unresolved, [{ floorId: "v-78-floor0" }]);
  assert.deepEqual(
    JSON.parse(files.get("data/exterior-overrides.json")).overrides,
    [f.selected],
  );
  const photos = JSON.parse(files.get("data/photo-index.json"));
  assert.equal(photos.sourceCount, 1);
  assert.deepEqual(
    photos.images.map(({ id }) => id),
    ["v78-photo"],
  );
});

test("release replacement removes stale copied data and refuses source directories", async (t) => {
  const f = await fixture(t);
  await mkdir(f.output, { recursive: true });
  await cp(path.join(f.root, "public/data"), path.join(f.output, "data"), {
    recursive: true,
  });
  await writeReleaseData(f.root, f.output);
  const filenames = await listFiles(path.join(f.output, "data"));
  assert.ok(filenames.length);
  assert.ok(
    filenames.every(
      (name) => !name.includes("unpublished") && name !== "photos/other.jpg",
    ),
  );
  assert.throws(
    () => assertReleaseOutput(f.root, path.join(f.root, "public")),
    /source data/,
  );
  assert.throws(
    () => assertReleaseOutput(f.root, f.root),
    /contain project sources/,
  );
  assert.equal(
    (await readJSON(path.join(f.root, "public/data/manifest.json"))).campuses
      .length,
    2,
  );
});

test("unsafe or missing selected assets fail before replacing an existing output", async (t) => {
  const f = await fixture(t);
  await put(f.output, "data/previous.txt", "previous successful build");
  const manifest = await readJSON(
    path.join(f.root, "public/data/manifest.json"),
  );
  manifest.campuses[0].floors[0].url = "/data/campuses/v-78/../../escape.json";
  await put(f.root, "public/data/manifest.json", json(manifest));
  await assert.rejects(
    writeReleaseData(f.root, f.output),
    /Unsafe release asset URL/,
  );
  assert.equal(
    await readFile(path.join(f.output, "data/previous.txt"), "utf8"),
    "previous successful build",
  );
});

test("mobile packaging refuses a web build and leaves its photo archive intact", async (t) => {
  const f = await fixture(t);
  await writeReleaseData(f.root, f.output);
  await assert.rejects(
    writeMobilePackage(f.root, f.output),
    /Web photo archive.*mobile:sync/,
  );
  assert.deepEqual(
    await readFile(path.join(f.output, "data/photos/selected.jpg")),
    sourcePhoto,
  );
});

test("mobile descriptor verifies projected source changes, missing files, and changed descriptor bytes", async (t) => {
  const f = await fixture(t);
  await writeReleaseData(f.root, f.output, { mobile: true });
  const descriptor = await writeMobilePackage(f.root, f.output);
  assert.deepEqual(descriptor.campuses, [
    { id: "v-78", title: "v-78", floors: 1 },
  ]);
  assert.deepEqual(await checkMobilePackage(f.root, f.output), descriptor);
  // Rebuilding an excluded campus must not invalidate the app package.
  await put(
    f.root,
    "public/data/routing/unpublished.json",
    "changed foreign routing",
  );
  const sourceSearch = await readJSON(
    path.join(f.root, "public/data/search-index.json"),
  );
  sourceSearch.push({ ...f.other, id: "another-excluded-room" });
  await put(f.root, "public/data/search-index.json", json(sourceSearch));
  assert.deepEqual(await checkMobilePackage(f.root, f.output), descriptor);
  await put(f.root, "public/data/photos/selected.jpg", differentPhoto);
  assert.deepEqual(await checkMobilePackage(f.root, f.output), descriptor);
  await put(
    f.root,
    "public/data/routing/v-78.json",
    json({ campusId: "v-78", nodes: [{ id: "new" }] }),
  );
  await assert.rejects(
    checkMobilePackage(f.root, f.output),
    /stale or out of scope/,
  );
  await writeReleaseData(f.root, f.output, { mobile: true });
  await writeMobilePackage(f.root, f.output);
  const changed = await readJSON(path.join(f.output, "mobile-package.json"));
  changed.bytes += 1;
  await put(f.output, "mobile-package.json", json(changed));
  await assert.rejects(
    checkMobilePackage(f.root, f.output),
    /descriptor differs/,
  );
  await writeMobilePackage(f.root, f.output);
  await put(f.output, "data/photos/selected.jpg", sourcePhoto);
  await assert.rejects(
    checkMobilePackage(f.root, f.output),
    /Web photo archive/,
  );
  await rm(path.join(f.output, "data/photos/selected.jpg"));
  await rm(path.join(f.output, "data/photo-index.json"));
  await assert.rejects(
    checkMobilePackage(f.root, f.output),
    /inventory differs/,
  );
});

test("native integrity rejects old campus files even when every expected asset matches", async (t) => {
  const f = await fixture(t);
  await writeReleaseData(f.root, f.output, { mobile: true });
  await writeMobilePackage(f.root, f.output);
  await put(f.output, "index.html", "release app");
  const native = path.join(f.root, "android-copy");
  await cp(f.output, native, { recursive: true });
  await put(native, "cordova.js", "native-only bridge");
  await checkNativeBundles(f.output, [native]);
  await put(native, "data/photos/selected.jpg", sourcePhoto);
  await assert.rejects(
    checkNativeBundles(f.output, [native]),
    /stale or extra map data/,
  );
  await rm(path.join(native, "data/photos/selected.jpg"));
  const stale = "data/campuses/unpublished/old-floor.json";
  await put(native, stale, "old campus");
  await assert.rejects(
    checkNativeBundles(f.output, [native]),
    /stale or extra map data/,
  );
  await rm(path.join(native, stale));
  await put(native, "index.html", "outdated app");
  await assert.rejects(
    checkNativeBundles(f.output, [native]),
    /stale index.html/,
  );
});

test(
  "a fresh Vite rebuild always re-applies the supported campus scope after public data is regenerated",
  { timeout: 30000 },
  async (t) => {
    const f = await fixture(t);
    const options = {
      configFile: false,
      root: f.root,
      logLevel: "silent",
      plugins: [releaseDataPlugin()],
      build: { outDir: "dist", emptyOutDir: true },
    };
    await build(options);
    const webData = await listFiles(path.join(f.output, "data"));
    assert.ok(webData.includes("photos/selected.jpg"));
    await build({ ...options, mode: "mobile" });
    assert.deepEqual(
      await listFiles(path.join(f.output, "data")),
      webData.filter((name) => !name.startsWith("photos/")),
    );
    await writeMobilePackage(f.root, f.output);
    await checkMobilePackage(f.root, f.output);
    const sourceSearch = [
      { ...f.selected, id: "new-v78-room" },
      { ...f.other, id: "regenerated-other-campus" },
    ];
    await put(f.root, "public/data/search-index.json", json(sourceSearch));
    await put(
      f.root,
      "public/data/campuses/unpublished/new-floor.json",
      "regenerated foreign data",
    );
    await build({ ...options, mode: "mobile" });
    await writeMobilePackage(f.root, f.output);
    await checkMobilePackage(f.root, f.output);
    assert.deepEqual(
      await readJSON(path.join(f.output, "data/search-index.json")),
      [sourceSearch[0]],
    );
    assert.ok(
      (await listFiles(path.join(f.output, "data"))).every(
        (name) => !name.includes("unpublished"),
      ),
    );
    assert.equal(
      (await readJSON(path.join(f.root, "public/data/manifest.json"))).campuses
        .length,
      2,
    );
  },
);
