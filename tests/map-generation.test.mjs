import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

test("regenerating stair geometry preserves each graph's source checksum and line endings", () => {
  // The stair generator uses only the Python standard library. Run it in
  // isolation without touching the map served by concurrent tests.
  const result = spawnSync(
    "python3",
    [
      "-X",
      "utf8",
      "-c",
      String.raw`
import hashlib, json, shutil, subprocess, sys, tempfile
from pathlib import Path
from scripts.lib.map_output import graph_source, write_map_text

with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    for name in ("scripts/build-stair-layouts.py", "scripts/stair-layout-a.json", "scripts/lib/map_output.py"):
        (root/name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(name, root/name)
    data = root/"public/data"
    shutil.copytree("public/data/campuses/v-78", data/"campuses/v-78")
    subprocess.run([sys.executable, "-X", "utf8", "scripts/build-stair-layouts.py"],
                   cwd=root, stdout=subprocess.DEVNULL, check=True)
    (data/"routing").mkdir()
    hashes = {}
    for src in Path("public/data/routing").glob("*.json"):
        dest = data/"routing"/src.name
        raw = src.read_text(encoding="utf-8")
        ref = json.loads(raw)["source"]["file"]
        assert graph_source(src.stem, Path(ref.replace("\\", "/"))) == ref
        write_map_text(dest, raw)
        hashes["routing/"+src.name] = hashlib.sha256(dest.read_bytes()).hexdigest()
    hashes["stair-layouts.json"] = hashlib.sha256((data/"stair-layouts.json").read_bytes()).hexdigest()
    print(json.dumps(hashes))
`,
    ],
    { cwd: new URL("../", import.meta.url), encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  const hashes = JSON.parse(result.stdout);
  for (const file of [
    "stair-layouts.json",
    ...["mp-1", "v-78", "v-86", "s-20"].map((id) => `routing/${id}.json`),
  ]) {
    const bytes = readFileSync(
      new URL(`../public/data/${file}`, import.meta.url),
    );
    assert.equal(
      hashes[file],
      createHash("sha256").update(bytes).digest("hex"),
      file,
    );
  }
});
