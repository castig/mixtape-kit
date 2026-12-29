// Makes a small tape out of test tones, builds it, runs it on Cloudflare's local server, and checks playback requests.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { KIT, findFfmpeg } from "../tools/common.mjs";

const root = mkdtempSync(path.join(tmpdir(), "mixtape-")), port = 8799;
const env = { ...process.env, MIXTAPE_ROOT: root, PORT: String(port) };
const run = s => { const r = spawnSync(process.execPath, [`tools/${s}.mjs`], { cwd: KIT, env, encoding: "utf8" }); assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout; };
let server, base, tapeUrl, tape;

before(async () => {
  mkdirSync(path.join(root, "Songs"));
  ["One", "Two & </script>", "Three", "Four"].forEach((title, i) => {
    const r = spawnSync(findFfmpeg(), ["-nostdin", "-v", "error", "-f", "lavfi", "-i", `anoisesrc=duration=${60 + i * 5}:amplitude=0.3:sample_rate=44100`, "-ac", "2", "-metadata", `title=${title}`,
      "-metadata", "artist=Test", "-metadata", "date=2001", path.join(root, "Songs", `0${i + 1} song.mp3`)], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  });
  run("songs");
  const cfg = JSON.parse(readFileSync(path.join(root, "mixtape.json"), "utf8"));
  assert.deepEqual(cfg.tracks.map(t => t.side).join(""), "AABB");
  writeFileSync(path.join(root, "mixtape.json"), JSON.stringify({ ...cfg, to: "Mum & Dad", from: "$& \"Me\" `x`" }));
  run("build");
  tape = readFileSync(path.join(root, "build", "work", "tape.m4a"));
  const info = JSON.parse(readFileSync(path.join(root, "build", "tape.json"), "utf8"));
  assert.ok(tape.length > info.piece * 2, "the test tape should span several pieces");
  base = `http://localhost:${port}/${cfg.secret}/`; tapeUrl = `http://localhost:${port}${info.path}`;
  server = spawn(process.execPath, ["tools/preview.mjs"], { cwd: KIT, env, stdio: "ignore", detached: process.platform !== "win32" });
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(base)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error("the preview server didn't start");
});
after(() => {
  if (server) process.platform === "win32" ? spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"]) : process.kill(-server.pid);
  try { rmSync(root, { recursive: true, force: true }); } catch {}
});

const get = (range, method = "GET") => fetch(tapeUrl, { method, headers: range ? { Range: range } : {} });
const bytes = async r => Buffer.from(await r.arrayBuffer());

test("the page has the names and songs, safely escaped", async () => {
  const t = await (await fetch(base)).text();
  assert.match(t, /<title>For Mum &#38; Dad<\/title>/);
  assert.ok(t.includes("Two & \\u003c/script>"));
  assert.ok(!/\/\*[A-Z_]+\*\/|\{\{/.test(t), "a placeholder was left behind");
});
test("the whole tape", async () => {
  const r = await get();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("accept-ranges"), "bytes");
  assert.ok((await bytes(r)).equals(tape));
});
test("parts of the tape, as an iPhone asks for them", async () => {
  const n = tape.length, p = 2 * 1048576;
  for (const [h, s, e] of [["bytes=0-1", 0, 1], ["bytes=0-", 0, n - 1], [`bytes=${p - 5}-${p + 5}`, p - 5, p + 5], [`bytes=${p}-${2 * p - 1}`, p, 2 * p - 1],
    [`bytes=100-${2 * p + 9}`, 100, 2 * p + 9], [`bytes=${n - 10}-`, n - 10, n - 1], ["bytes=-500", n - 500, n - 1], [`bytes=5-${n + 99}`, 5, n - 1]]) {
    const r = await get(h);
    assert.equal(r.status, 206, h);
    assert.equal(r.headers.get("content-range"), `bytes ${s}-${e}/${n}`);
    assert.ok((await bytes(r)).equals(tape.subarray(s, e + 1)), h);
  }
  assert.equal((await get(`bytes=${n}-`)).status, 416);
  assert.equal((await get("bytes=0-1", "HEAD")).headers.get("content-range"), `bytes 0-1/${n}`);
});
test("the bare address gives nothing away", async () => {
  const r = await fetch(`http://localhost:${port}/`);
  assert.match(await r.text(), /Nothing here/);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  assert.equal((await fetch(`http://localhost:${port}/nope`)).status, 404);
});
