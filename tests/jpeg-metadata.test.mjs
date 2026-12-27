import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { stripJpegMetadata } from "../scripts/lib/jpeg-metadata.mjs";
import { createReleaseData, listFiles } from "../scripts/lib/release-data.mjs";

const segment = (marker, content) => {
  const body = Buffer.from(content);
  const header = Buffer.from([0xff, marker, 0, 0]);
  header.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([header, body]);
};
const exif = (orientation, big = false) => {
  const tiff = Buffer.alloc(26);
  tiff.write(big ? "MM" : "II");
  const word = (n, offset) =>
    big ? tiff.writeUInt16BE(n, offset) : tiff.writeUInt16LE(n, offset);
  const dword = (n, offset) =>
    big ? tiff.writeUInt32BE(n, offset) : tiff.writeUInt32LE(n, offset);
  word(42, 2);
  dword(8, 4);
  word(1, 8);
  word(0x112, 10);
  word(3, 12);
  dword(1, 14);
  word(orientation, 18);
  return segment(0xe1, Buffer.concat([Buffer.from("Exif\0\0"), tiff]));
};
const begin = Buffer.from([0xff, 0xd8]);
const end = Buffer.from([0xff, 0xd9]);
const scan = segment(0xda, [1, 1, 0, 0, 63, 0]);
const entropy = Buffer.from([7, 0xff, 0, 9, 0xff, 0xd0, 12]);
const coding = segment(0xdb, [0, 1, 2, 3]);
const jfif = segment(0xe0, "JFIF\0test");
const icc = segment(0xe2, "ICC_PROFILE\0test");
const image = (...metadata) =>
  Buffer.concat([begin, jfif, icc, ...metadata, coding, scan, entropy, end]);

test("JPEG metadata stripping preserves JFIF, ICC, coding tables, compressed bytes and source buffer", () => {
  const source = image(
    exif(1),
    segment(0xe1, "http://ns.adobe.com/xap/1.0/\0private XMP"),
    segment(0xed, "Photoshop IPTC private"),
    segment(0xfe, "private comment"),
  );
  const original = Buffer.from(source);
  const clean = stripJpegMetadata(source);
  assert.deepEqual(clean, image());
  assert.deepEqual(source, original);
  assert.equal(stripJpegMetadata(clean), clean);
  assert.deepEqual(stripJpegMetadata(image(exif(1, true))), clean);
});

test("metadata between progressive scans is removed while scan headers and restart escapes survive", () => {
  const prefix = Buffer.concat([begin, coding, scan, entropy]);
  const suffix = Buffer.concat([scan, entropy, end]);
  assert.deepEqual(
    stripJpegMetadata(
      Buffer.concat([
        prefix,
        segment(0xfe, "private"),
        segment(0xe1, "XMP"),
        suffix,
      ]),
    ),
    Buffer.concat([prefix, suffix]),
  );
});

test("unsupported orientation and malformed JPEG/EXIF fail closed", () => {
  for (const orientation of [0, 2, 3, 4, 5, 6, 7, 8])
    for (const big of [false, true])
      assert.throws(
        () => stripJpegMetadata(image(exif(orientation, big))),
        /orientation must be normalized/,
      );
  for (const bad of [
    Buffer.from("not JPEG"),
    image().subarray(0, 8),
    image().subarray(0, -2),
    Buffer.concat([image(), Buffer.from("private appended data")]),
    image(segment(0xe1, "Exif\0\0bad")),
    Buffer.concat([begin, end]),
  ])
    assert.throws(() => stripJpegMetadata(bad));
});

test("all JPEG sources are already clean before packaging, including unindexed photos", async () => {
  const publicRoot = new URL("../public/", import.meta.url);
  const files = await listFiles(fileURLToPath(publicRoot));
  const images = files.filter((name) => /\.jpe?g$/i.test(name));
  assert.ok(images.length >= 58);
  for (const filename of images) {
    const source = await readFile(new URL(filename, publicRoot));
    assert.ok(
      stripJpegMetadata(source) === source,
      filename +
        ": remove EXIF, XMP, IPTC and comment metadata before committing",
    );
  }
});

test("web retains all 58 clean photos byte-for-byte, mobile retains the same map and catalogue", async () => {
  const publicRoot = new URL("../public/", import.meta.url);
  const web = await createReleaseData(fileURLToPath(publicRoot));
  const mobile = await createReleaseData(fileURLToPath(publicRoot), {
    mobile: true,
  });
  const photos = JSON.parse(web.get("data/photo-index.json")).images;
  assert.equal(photos.length, 58);
  for (const { file } of photos) {
    const filename = file.slice(1);
    const source = await readFile(new URL(filename, publicRoot));
    assert.ok(web.get(filename).equals(source), filename);
    assert.ok(!mobile.has(filename), filename);
  }
  assert.equal(mobile.size, web.size - photos.length);
  for (const [filename, data] of mobile) {
    assert.ok(!filename.startsWith("data/photos/"), filename);
    assert.ok(data.equals(web.get(filename)), filename);
  }
});
