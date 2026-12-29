// Serves the tape. Every other file is a plain static asset, which Cloudflare serves without running this.
//
// iPhones only play and skip through audio when the server can send part of a file (an HTTP range request), and
// Cloudflare's static files can't do that. So the build cuts the tape into pieces, and this sends back exactly the
// bytes that were asked for, reading only the pieces it needs.
import tape from "./tape.json"; // { path, dir, size, piece, etag }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== tape.path) return env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });

    const headers = new Headers({
      "Content-Type": "audio/mp4", "Accept-Ranges": "bytes", ETag: tape.etag,
      "Cache-Control": "private, max-age=31536000, immutable, no-transform", // the file name changes whenever the songs do
      "X-Robots-Tag": "noindex, nofollow, noarchive", "Referrer-Policy": "no-referrer",
    });
    let start = 0, end = tape.size - 1, status = 200;
    const ifRange = request.headers.get("If-Range");
    const range = !ifRange || ifRange === tape.etag ? parseRange(request.headers.get("Range"), tape.size) : null;
    if (range === "bad") {
      headers.set("Content-Range", `bytes */${tape.size}`);
      return new Response(null, { status: 416, headers });
    }
    if (range) {
      [start, end] = range; status = 206;
      headers.set("Content-Range", `bytes ${start}-${end}/${tape.size}`);
    } else if (request.headers.get("If-None-Match") === tape.etag) return new Response(null, { status: 304, headers });

    const length = end - start + 1;
    if (request.method === "HEAD") {
      headers.set("Content-Length", String(length));
      return new Response(null, { status, headers });
    }

    const piece = async i => {
      const r = await env.ASSETS.fetch(new Request(new URL(`${tape.dir}${String(i).padStart(3, "0")}.bin`, url)));
      if (r.status !== 200) throw new Error(`tape piece ${i}: ${r.status}`);
      return r;
    };
    const first = Math.floor(start / tape.piece), last = Math.floor(end / tape.piece);
    const opening = await piece(first); // fetched before replying, so a missing piece is an error and not half a song
    const { readable, writable } = new FixedLengthStream(length);
    (async () => {
      for (let i = first; i <= last; i++) {
        const r = i === first ? opening : await piece(i);
        const from = i === first ? start - i * tape.piece : 0;
        const to = i === last ? end - i * tape.piece + 1 : tape.piece;
        const whole = from === 0 && to === Math.min(tape.piece, tape.size - i * tape.piece);
        if (whole) await r.body.pipeTo(writable, { preventClose: true, preventAbort: true });
        else {
          const w = writable.getWriter();
          await w.write(new Uint8Array(await r.arrayBuffer()).subarray(from, to));
          w.releaseLock();
        }
      }
      await writable.close();
    })().catch(e => writable.abort(e).catch(() => {})); // usually just the phone hanging up to ask for another part
    return new Response(readable, { status, headers });
  },
};

// One range is all audio players ask for. Anything unusual gets the whole file, as the HTTP spec allows.
export function parseRange(h, size) {
  const m = h && h.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  let s, e;
  if (!m[1]) { const n = Number(m[2]); if (!n) return "bad"; s = Math.max(0, size - n); e = size - 1; }
  else { s = Number(m[1]); e = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; if (m[2] && Number(m[2]) < s) return null; }
  return s >= size ? "bad" : [s, e];
}
