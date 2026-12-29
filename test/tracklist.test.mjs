import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNotes, pieceSize, splitSides, titleFromFile } from "../tools/tracklist.mjs";

test("titles from file names", () => {
  assert.deepEqual(titleFromFile("03 - Some Band - A Song.mp3"), { order: 3, artist: "Some Band", title: "A Song" });
  assert.deepEqual(titleFromFile("sub/01 Song_Name.flac"), { order: 1, artist: "", title: "Song Name" });
  assert.deepEqual(titleFromFile("7. Song.mp3"), { order: 7, artist: "", title: "Song" });
  assert.deepEqual(titleFromFile("99 Luftballons.mp3"), { order: null, artist: "", title: "99 Luftballons" });
  assert.deepEqual(titleFromFile("1979.mp3"), { order: null, artist: "", title: "1979" });
});
test("sides are balanced and stay in order", () => {
  assert.equal(splitSides([100, 100, 100, 100]).join(""), "AABB");
  assert.equal(splitSides([300, 60, 60, 60, 60]).join(""), "ABBBB");
  assert.equal(splitSides([1, 1, 1]).join(""), "AAA");
});
test("notes", () => {
  const n = parseNotes("intro\r\n## My Song!\r\nSticker: cat.png\r\none\r\n\r\ntwo\r\n### Parked\r\nhidden\r\n## Café\nhi");
  assert.equal(n.note("my song"), "one\n\ntwo");
  assert.equal(n.sticker("My Song"), "cat.png");
  assert.equal(n.note("CAFÉ"), "hi");
  assert.equal(n.note("Other"), "");
});
test("pieces fit Cloudflare's limits", () => {
  for (const mb of [5, 60, 120, 400]) {
    const s = pieceSize(mb * 1e6);
    assert.ok(s < 25 * 1048576 && mb * 1e6 / s <= 45);
  }
});
