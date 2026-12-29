// Shared bits: where things live, reading mixtape.json, finding ffmpeg.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const KIT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const ROOT = process.env.MIXTAPE_ROOT ? path.resolve(process.env.MIXTAPE_ROOT) : KIT; // the tests point this elsewhere
export const CONFIG = path.join(ROOT, "mixtape.json");
export const SONGS = path.join(ROOT, "Songs");
export const STICKERS = path.join(ROOT, "Stickers");
export const NOTES = path.join(ROOT, "notes.txt");
export const BUILD = path.join(ROOT, "build");
export const AUDIO = new Set([".mp3", ".m4a", ".aac", ".wav", ".flac", ".ogg", ".opus", ".aif", ".aiff"]);

export function stop(message) {
  console.error("\n" + message + "\n");
  process.exit(1);
}

export const readText = p => readFileSync(p, "utf8").replace(/^\uFEFF/, ""); // Windows Notepad can add a BOM

export function readConfig() {
  if (!existsSync(CONFIG)) stop("There's no mixtape.json yet. Put songs in the Songs folder, then run: npm run songs");
  try { return JSON.parse(readText(CONFIG)); }
  catch (e) { stop(`mixtape.json isn't valid JSON: ${e.message}`); }
}

export function saveConfig(cfg) {
  const { tracks, ...rest } = cfg;
  const head = JSON.stringify(rest, null, 2).slice(0, -2); // one song per line, so it's easy to reorder by hand
  const rows = tracks.map(t => "    " + JSON.stringify(t)).join(",\n");
  writeFileSync(CONFIG, `${head},\n  "tracks": [\n${rows}\n  ]\n}\n`);
}

export function songFiles() {
  if (!existsSync(SONGS)) return [];
  return readdirSync(SONGS, { recursive: true }).map(f => String(f).split(path.sep).join("/"))
    .filter(f => !f.split("/").some(s => s.startsWith(".")) && AUDIO.has(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

const works = bin => spawnSync(bin, ["-version"], { stdio: "ignore" }).status === 0;

// ffmpeg comes with `npm install`. Newer npm versions skip the step that downloads it, so do that here if needed.
export function findFfmpeg() {
  if (process.env.FFMPEG_PATH && works(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  const require = createRequire(import.meta.url);
  let bundled = null;
  try { bundled = require("ffmpeg-static"); } catch { stop("Run this first: npm install"); }
  if (bundled && works(bundled)) return bundled;
  if (works("ffmpeg")) return "ffmpeg";
  if (bundled) {
    console.log("Getting ffmpeg (one time, about 80 MB)…");
    spawnSync(process.execPath, [path.join(path.dirname(require.resolve("ffmpeg-static/package.json")), "install.js")], { stdio: "inherit" });
    if (works(bundled)) return bundled;
  }
  stop("Couldn't find or download ffmpeg, which joins the songs together.\n" +
    "Install it (Mac: brew install ffmpeg, Windows: winget install ffmpeg) and run this again.");
}

export const wranglerArgs = (...args) => [path.join(KIT, "node_modules", "wrangler", "bin", "wrangler.js"), ...args];
export const wranglerConfig = path.join(BUILD, "wrangler.json");

export const clock = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
