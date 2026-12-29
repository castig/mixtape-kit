// npm run build: turns mixtape.json, notes.txt, Songs/ and Stickers/ into the finished site in build/.
// The tape is only stitched again when the songs or their order change, so other edits build in a second or two.
import { createHash } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BUILD, KIT, NOTES, ROOT, SONGS, STICKERS, clock, findFfmpeg, readConfig, readText, stop } from "./common.mjs";
import { noteKey, parseNotes, pieceSize } from "./tracklist.mjs";

const cfg = readConfig();
const APP = path.join(KIT, "app"), WORK = path.join(BUILD, "work"), SITE = path.join(BUILD, "site");
const md5 = x => createHash("md5").update(x).digest("hex").slice(0, 8);

// ---------- Checks ----------
if (!/^[a-z0-9]{16,}$/i.test(cfg.secret || "")) stop('"secret" in mixtape.json is missing or too short. Run: npm run songs');
if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(cfg.site || "")) stop('"site" in mixtape.json can only use lowercase letters, numbers and dashes.');
const list = cfg.tracks || [];
if (!list.length) stop("The track list is empty. Put songs in the Songs folder, then run: npm run songs");
for (const t of list) {
  if (!t.title) stop(`A song in mixtape.json has no title (${t.file}).`);
  if (!t.file || !existsSync(path.join(SONGS, t.file))) stop(`"${t.title}" points to Songs/${t.file || "?"}, which isn't there. Fix the file name, or run: npm run songs`);
}
const isB = t => String(t.side).toUpperCase() === "B";
const tape = [...list.filter(t => !isB(t)), ...list.filter(isB)]; // every Side A song, then every Side B song
const sideA = tape.filter(t => !isB(t)).length || tape.length;
const ffmpeg = findFfmpeg();
mkdirSync(WORK, { recursive: true });

// ---------- 1. The tape: one continuous file, so it keeps playing with the phone locked ----------
const RATE = 44100, BYTES = RATE * 4; // 16-bit stereo
const TAPE = path.join(WORK, "tape.m4a"), STATE = path.join(WORK, "tape.json");
const recipe = md5(JSON.stringify([1, tape.map(t => { const s = statSync(path.join(SONGS, t.file)); return [t.file, s.size, s.mtimeMs]; })]));
let state = existsSync(STATE) && existsSync(TAPE) ? JSON.parse(readFileSync(STATE, "utf8")) : null;
if (state?.recipe !== recipe) {
  const hiss = spawnSync(ffmpeg, ["-nostdin", "-v", "error", "-f", "lavfi", "-i", // 1.6 s of soft tape hiss between songs
    `anoisesrc=color=pink:amplitude=0.006:sample_rate=${RATE}:duration=1.6,highpass=f=1500,afade=t=in:d=0.25,afade=t=out:st=1.3:d=0.3`,
    "-ac", "2", "-f", "s16le", "-"], { maxBuffer: 1 << 26 }).stdout;
  const tmp = path.join(WORK, "tape.new.m4a");
  const enc = spawn(ffmpeg, ["-v", "error", "-y", "-f", "s16le", "-ar", String(RATE), "-ac", "2", "-i", "pipe:0",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] });
  const encoded = once(enc, "close");
  enc.stdin.on("error", () => {}); // reported by the exit code below
  const put = async b => { if (!enc.stdin.write(b)) await Promise.race([once(enc.stdin, "drain"), encoded]); };
  const durs = [];
  for (const [i, t] of tape.entries()) {
    console.log(`Recording ${i + 1} of ${tape.length}: ${t.title}`);
    const dec = spawn(ffmpeg, ["-nostdin", "-v", "error", "-i", path.join(SONGS, t.file), "-map", "0:a:0", "-ac", "2", "-ar", String(RATE), "-f", "s16le", "-"],
      { stdio: ["ignore", "pipe", "pipe"] });
    const closed = once(dec, "close");
    let err = "", bytes = 0;
    dec.stderr.on("data", d => { err += d; });
    for await (const b of dec.stdout) { bytes += b.length; await put(b); }
    const [code] = await closed;
    if (code || bytes < BYTES) { enc.kill(); stop(`Couldn't read Songs/${t.file}. It may be damaged or copy-protected.\n${err.trim().split("\n").slice(-2).join("\n")}`); }
    await put(hiss);
    durs.push(Math.round((bytes + hiss.length) / BYTES * 1000) / 1000);
  }
  enc.stdin.end();
  if ((await encoded)[0]) stop("Joining the songs failed. See the message above.");
  renameSync(tmp, TAPE);
  state = { recipe, durs };
  writeFileSync(STATE, JSON.stringify(state));
}

// ---------- 2. Notes and stickers ----------
const notes = parseNotes(existsSync(NOTES) ? readText(NOTES) : "");
const pictures = existsSync(STICKERS) ? readdirSync(STICKERS).filter(f => /\.(png|jpe?g|webp|gif)$/i.test(f)) : [];
const warn = [];
const DIR = path.join(SITE, cfg.secret);
rmSync(SITE, { recursive: true, force: true });
mkdirSync(path.join(DIR, "icons"), { recursive: true });
mkdirSync(path.join(DIR, "stickers"));

const tracks = tape.map((t, i) => {
  // A sticker is picked by a "Sticker:" line in the notes, then by mixtape.json, then by a picture named after the song.
  const want = notes.sticker(t.title) || t.sticker || "";
  const pick = want ? pictures.find(f => f.toLowerCase() === want.toLowerCase()) : pictures.find(f => noteKey(path.parse(f).name) === noteKey(t.title));
  let sticker = "";
  if (want && !pick) warn.push(`Sticker "${want}" for "${t.title}" isn't in the Stickers folder.`);
  if (pick) {
    const png = readFileSync(path.join(STICKERS, pick));
    const name = `s${String(i + 1).padStart(2, "0")}-${md5(png)}.webp`; // new picture, new name, so phones never show an old one
    const r = spawnSync(ffmpeg, ["-nostdin", "-v", "error", "-y", "-i", path.join(STICKERS, pick), "-frames:v", "1",
      "-vf", "scale='if(gt(iw,ih),420,-2)':'if(gt(iw,ih),-2,420)'", "-c:v", "libwebp", "-quality", "82", path.join(DIR, "stickers", name)], { encoding: "utf8" });
    if (r.status) warn.push(`Couldn't use the sticker ${pick}: ${r.stderr.trim().split("\n").at(-1)}`);
    else sticker = "stickers/" + name;
  }
  return { side: i < sideA ? "A" : "B", title: t.title, artist: t.artist || "", year: t.year || "", dur: state.durs[i], sticker, note: notes.note(t.title) };
});
const titles = new Set([...tape.map(t => noteKey(t.title)), noteKey("The end")]);
for (const k of notes.titles) if (!titles.has(k)) warn.push(`notes.txt has a section "${k}" that doesn't match any song title, so it isn't shown.`);

// ---------- 3. Cut the tape into pieces Cloudflare accepts (see app/worker.js) ----------
const audio = readFileSync(TAPE), hash = md5(audio), piece = pieceSize(audio.length);
const tapeName = `tape-${hash}.m4a`;
mkdirSync(path.join(DIR, `tape-${hash}`));
for (let i = 0; i * piece < audio.length; i++)
  writeFileSync(path.join(DIR, `tape-${hash}`, `${String(i).padStart(3, "0")}.bin`), audio.subarray(i * piece, (i + 1) * piece));

// ---------- 4. The page ----------
const meta = {
  title: cfg.title || (cfg.to ? `For ${cfg.to}` : "Mixtape"), label: cfg.label || (cfg.to ? `for ${cfg.to}` : "mixtape"),
  to: cfg.to || "", from: cfg.from || "", year: cfg.year || "",
};
const src = f => readFileSync(path.join(APP, f), "utf8").replace(/\r\n/g, "\n");
const js = x => JSON.stringify(x).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
const html = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Everything is filled in with one pass, so nothing in a title or note can be mistaken for a placeholder.
const fill = (text, map) => text.replace(/\/\*([A-Z_]+)\*\/|\{\{([A-Z_]+)\}\}/g, (m, a, b) => ((a || b) in map ? map[a || b] : m));
const vars = { TITLE: html(meta.title), META: js(meta), TRACKS: js(tracks), END_NOTE: js(notes.note("The end")), TAPE: tapeName, TAPE_CACHE: `mixtape-tape-${hash}`,
  STYLE_CSS: src("style.css"), CASSETTE_JS: src("cassette.js"), STICKERS: [...new Set(tracks.map(t => t.sticker).filter(Boolean))].map(s => `, ${js(s)}`).join("") };
const page = fill(src("template.html"), vars);
writeFileSync(path.join(DIR, "index.html"), page);
writeFileSync(path.join(DIR, "sw.js"), fill(src("sw.js"), { ...vars, BUILD_ID: md5(page) }));
for (const n of [180, 192, 512]) copyFileSync(path.join(APP, "icons", `icon-${n}.png`), path.join(DIR, "icons", `icon-${n}.png`));
writeFileSync(path.join(DIR, "manifest.webmanifest"), JSON.stringify({
  name: meta.title, short_name: meta.title, description: meta.from ? `A mixtape from ${meta.from}.` : "A mixtape.",
  start_url: "./", scope: "./", display: "standalone", orientation: "portrait", background_color: "#0e1f6b", theme_color: "#132a8a",
  icons: [...[192, 512].map(n => ({ src: `icons/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })), { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
}, null, 2));
// The bare address gives nothing away, and search engines are told to stay out.
writeFileSync(path.join(SITE, "index.html"), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Nothing here</title><p>Nothing here.</p>');
writeFileSync(path.join(SITE, "robots.txt"), "User-agent: *\nDisallow: /\n");
writeFileSync(path.join(SITE, "_headers"), `/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n`);

// ---------- 5. Cloudflare settings ----------
copyFileSync(path.join(APP, "worker.js"), path.join(BUILD, "worker.js"));
writeFileSync(path.join(BUILD, "tape.json"), JSON.stringify({ path: `/${cfg.secret}/${tapeName}`, dir: `/${cfg.secret}/tape-${hash}/`, size: audio.length, piece, etag: `"${hash}"` }));
writeFileSync(path.join(BUILD, "wrangler.json"), JSON.stringify({
  name: cfg.site, main: "worker.js", compatibility_date: "2026-12-01", workers_dev: true, preview_urls: false, send_metrics: false,
  ...(cfg.cloudflare_account_id ? { account_id: cfg.cloudflare_account_id } : {}),
  assets: { directory: "site", binding: "ASSETS" },
}, null, 2));

const len = sd => tracks.filter(t => t.side === sd).reduce((s, t) => s + t.dur, 0);
console.log(`\nBuilt "${meta.title}": ${tracks.length} songs. Side A ${clock(len("A"))}${len("B") ? `, Side B ${clock(len("B"))}` : ""}. ` +
  `${tracks.filter(t => t.note).length} notes, ${tracks.filter(t => t.sticker).length} stickers, ${(audio.length / 1e6).toFixed(0)} MB.`);
for (const w of warn) console.log("  ! " + w);
console.log(`Next: npm run preview${ROOT === KIT ? "" : ` (in ${ROOT})`}`);
