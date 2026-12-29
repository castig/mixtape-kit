// npm run songs: reads the files in Songs/ and writes the track list into mixtape.json.
//
// First run: makes mixtape.json, orders the songs by file name or track number, and splits them into two sides of
// similar length. Later runs keep every edit already in mixtape.json, add new files, and drop songs whose file is gone.
//   npm run songs -- --fresh   forget the current order and sides and start the track list over
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { parseFile } from "music-metadata";
import { CONFIG, NOTES, SONGS, clock, readConfig, saveConfig, songFiles, stop } from "./common.mjs";
import { splitSides, titleFromFile } from "./tracklist.mjs";

const fresh = process.argv.includes("--fresh");
const files = songFiles();
if (!files.length) stop("No songs found. Put MP3s (or M4A, WAV, FLAC) in the Songs folder and run this again.");

const found = [];
for (const file of files) {
  const guess = titleFromFile(file);
  let c = {}, seconds = 0, bad = "";
  try {
    const m = await parseFile(path.join(SONGS, file), { duration: true, skipCovers: true });
    c = m.common; seconds = m.format.duration || 0;
  } catch (e) { bad = e.message; }
  const year = c.originalyear || c.year || Number(String(c.originaldate || c.date || "").slice(0, 4)) || null;
  found.push({
    file, seconds, bad,
    order: guess.order != null ? 0 : (c.disk?.no || 1) * 1000 + (c.track?.no || 999),
    title: (c.title || guess.title).trim(), artist: (c.artist || guess.artist || "").trim(), year,
    album: (c.album || "").trim(),
  });
}

const cfg = existsSync(CONFIG) ? readConfig() : {
  title: "", label: "", to: "", from: "", year: new Date().getFullYear(), secret: "", site: "", tracks: [],
};
cfg.secret ||= randomBytes(11).toString("hex");           // the private part of the link
cfg.site ||= "mixtape-" + randomBytes(3).toString("hex"); // the site's name on Cloudflare
const old = new Map((fresh ? [] : cfg.tracks || []).map(t => [t.file, t]));

const entry = f => ({ side: "A", title: f.title, artist: f.artist, year: f.year, file: f.file, sticker: "" });
const added = found.filter(f => !old.has(f.file)), gone = [...old.values()].filter(t => t.file && !files.includes(t.file));

if (!old.size) {
  // Numbered file names win ("01 Song.mp3"). Otherwise a single album goes in album order, and a mix stays alphabetical.
  const oneAlbum = found.every(f => f.album && f.album === found[0].album) && found.every(f => f.order % 1000 !== 999);
  if (oneAlbum) found.sort((a, b) => a.order - b.order);
  const sides = splitSides(found.map(f => f.seconds));
  cfg.tracks = found.map((f, i) => ({ ...entry(f), side: sides[i] }));
} else {
  const keep = cfg.tracks.filter(t => !gone.includes(t));
  cfg.tracks = [...keep, ...added.map(f => ({ ...entry(f), side: keep.at(-1)?.side || "A" }))];
}
saveConfig(cfg);

if (!existsSync(NOTES)) writeFileSync(NOTES,
`Notes for the mixtape. Write each song's note under its "## Song title" heading. Line breaks are kept.
Leave a section empty and that song shows no note. "## The end" shows when the whole tape finishes.

${cfg.tracks.map(t => `## ${t.title}\n`).join("\n")}
## The end
`);

const info = new Map(found.map(f => [f.file, f]));
for (const side of ["A", "B"]) {
  const list = cfg.tracks.filter(t => (t.side === "B" ? "B" : "A") === side);
  if (!list.length) continue;
  console.log(`\nSide ${side}  ${clock(list.reduce((s, t) => s + (info.get(t.file)?.seconds || 0), 0))}`);
  list.forEach((t, i) => console.log(`  ${String(i + 1).padStart(2)}. ${t.title} · ${t.artist || "(no artist)"} · ${t.year || "(no year)"}  [${clock(info.get(t.file)?.seconds || 0)}]  ${t.file}`));
}
console.log("");
if (old.size && added.length) console.log("Added at the end:", added.map(f => f.title).join(", "));
if (gone.length) console.log("Removed (file is gone):", gone.map(t => t.title).join(", "));
const ask = [];
for (const k of ["to", "from"]) if (!cfg[k]) ask.push(`"${k}" is empty: who is the tape ${k === "to" ? "for" : "from"}?`);
for (const t of cfg.tracks) {
  const miss = ["artist", "year"].filter(k => !t[k]);
  if (miss.length) ask.push(`"${t.title}" has no ${miss.join(" or ")} in its file.`);
}
for (const f of found) if (f.bad) ask.push(`Couldn't read ${f.file}: ${f.bad}`);
const dupes = cfg.tracks.map(t => t.title.toLowerCase()).filter((t, i, a) => a.indexOf(t) !== i);
if (dupes.length) ask.push(`These titles appear twice, so they would share one note: ${[...new Set(dupes)].join(", ")}`);
if (ask.length) console.log("Still to fill in (mixtape.json):\n  - " + ask.join("\n  - "));
