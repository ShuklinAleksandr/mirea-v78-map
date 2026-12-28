import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { inventory } from "../scripts/vr-audit/passages.mjs";

test("All campus passages use the verified doors in both directions and respect closures", () => {
  const rows = inventory();
  const saved = fs
    .readFileSync(
      new URL("../docs/vr-audit/passages.jsonl", import.meta.url),
      "utf8",
    )
    .trim()
    .split("\n")
    .map((v) => JSON.parse(v));
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), saved);
  const links = rows.filter((v) => ["outside", "indoor"].includes(v.kind));
  assert.equal(links.length, 21);
  const variants = links.flatMap((v) => v.checks);
  assert.equal(variants.length, 23);
  assert.equal(
    variants.flatMap((v) => [...v.forward.closed, ...v.reverse.closed]).length,
    110,
  );
  assert.equal(
    links.filter(
      (v) => v.difference.moved.length || v.difference.newlyTraversable.length,
    ).length,
    7,
  );
  assert.equal(rows.find((r) => r.id === "K-N").attempts.length, 4);
  assert.equal(rows.filter((r) => r.kind === "internal").length, 3);
  assert.equal(rows.find((r) => r.kind === "no-plan").checks, undefined);
});
