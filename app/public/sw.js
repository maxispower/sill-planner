/* Sill service worker. scripts/build-sw.mjs fills PRECACHE and VERSION after each build. */
const VERSION = "dev";
const PRECACHE = [];
const CACHE = `sill-${VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sill-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  // Pages: network first so updates show, cache when offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(async () => {
          const c = await caches.open(CACHE);
          const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
          return (await c.match(path)) || (await c.match(path + "index.html")) || (await c.match("/")) || Response.error();
        })
    );
    return;
  }

  // Everything else (scripts, styles, fonts, icons, RSC payloads): cache first.
  e.respondWith(
    caches.match(req, { ignoreSearch: url.pathname.endsWith(".txt") }).then(
      (hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
    )
  );
});
