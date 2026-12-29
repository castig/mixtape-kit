// Track list helpers with no side effects, so they can be tested.
import path from "node:path";

// "03 - Artist - Song.mp3" → {order: 3, artist: "Artist", title: "Song"}
export function titleFromFile(file) {
  let s = path.posix.basename(file, path.posix.extname(file)).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  let order = null;
  // A leading number is a track number only when it's 1–2 digits followed by a separator, or zero-padded ("99 Luftballons" keeps its 99).
  const m = s.match(/^(\d{1,2})\s*[-.)]\s*(?=\S)/) || s.match(/^(0\d)\s+(?=\S)/);
  if (m) { order = Number(m[1]); s = s.slice(m[0].length); }
  const parts = s.split(" - ");
  return parts.length > 1 ? { order, artist: parts[0].trim(), title: parts.slice(1).join(" - ").trim() } : { order, artist: "", title: s };
}

// Split songs, in order, into two sides of similar length. A tape of three songs or fewer has just one side.
export function splitSides(seconds) {
  if (seconds.length < 4) return seconds.map(() => "A");
  const total = seconds.reduce((a, b) => a + b, 0);
  let best = 1, gap = Infinity, run = 0;
  for (let i = 1; i < seconds.length; i++) {
    run += seconds[i - 1];
    const g = Math.abs(total - 2 * run);
    if (g < gap) { gap = g; best = i; }
  }
  return seconds.map((_, i) => (i < best ? "A" : "B"));
}

export const noteKey = s => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// notes.txt: "## Song title" sections. "Sticker: file.png" picks a sticker. "###" and "# " headings end a section.
export function parseNotes(text) {
  const notes = new Map(), stickers = new Map();
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("## ")) { cur = noteKey(line.slice(3)); notes.set(cur, []); }
    else if (/^#{1,6}\s/.test(line)) cur = null;
    else if (cur !== null && /^\s*sticker:/i.test(line)) stickers.set(cur, line.slice(line.indexOf(":") + 1).trim());
    else if (cur !== null) notes.get(cur).push(line);
  }
  return { note: t => (notes.get(noteKey(t)) || []).join("\n").trim(), sticker: t => stickers.get(noteKey(t)) || "", titles: [...notes.keys()] };
}

// Cloudflare takes files up to 25 MiB, so the tape is uploaded in pieces and the Worker joins them back up.
// 2 MiB pieces keep skipping quick. Very long tapes use bigger pieces so one play never needs more than 45 of them.
export function pieceSize(bytes) {
  const MiB = 1048576;
  let size = 2 * MiB;
  while (bytes / size > 45 && size < 24 * MiB) size += MiB;
  return size;
}
