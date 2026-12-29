/* Mixtape service worker: keeps the app on the phone, and keeps a copy of the tape for offline play.
   It never answers audio requests itself: Safari seeks get stuck on replies made by a service worker.
   The page plays the saved copy as a blob, or streams the tape straight from the network. */
const V = "mixtape-/*BUILD_ID*/";
const TAPE_CACHE = "/*TAPE_CACHE*/";
const CORE = ["./", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"/*STICKERS*/];
const TAPE = new URL("/*TAPE*/", self.registration.scope).href;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V); await c.addAll(CORE);
    // (A tape saved for an older song list is a different file, so it is not carried over.)
  })());
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== TAPE_CACHE && k.startsWith("mixtape-")).map(k => caches.delete(k)))));
});

// The page asks for the tape to be saved once it has started playing, so the download doesn't compete with the first song.
let saving = null;
self.addEventListener("message", e => {
  if (!e.data || e.data.type !== "save-tape") return;
  saving = saving || (async () => {
    try { const t = await caches.open(TAPE_CACHE); if (await t.match(TAPE)) return;
      const r = await fetch(TAPE, { cache: "no-store" }); if (r.ok && r.status === 200) await t.put(TAPE, r); } catch (err) {} finally { saving = null; }
  })();
  e.waitUntil(saving);
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.href.split("?")[0] === TAPE) return; // straight to the network
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put("./", copy)); } return r; })
      .catch(() => caches.match("./", { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
