// Catalyst's service worker: keeps a copy of the "Play without signal" page (and the files it needs) on
// the phone, so a child can open a saved quiz with no signal. Nothing else is cached: every other page and
// all data still come from the server, so the online app behaves exactly as before.
const CACHE = "catalyst-offline-v1";
const OFFLINE = "/offline";

// Fetch the offline page and every script, style and font it uses, and keep them.
async function keepOfflinePage() {
  const cache = await caches.open(CACHE);
  const res = await fetch(OFFLINE, { cache: "no-store" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await cache.put(OFFLINE, res);
  const files = new Set(html.match(/\/_next\/static\/[^"'\s)\\<>]+/g) || []);
  for (const file of [...files]) {
    if (!file.endsWith(".css")) continue;
    const css = await fetch(file).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    for (const f of css.match(/\/_next\/static\/media\/[^"'\s)]+/g) || []) files.add(f);
  }
  await Promise.all(
    [...files].map(async (file) => {
      if (await cache.match(file)) return; // built files never change, so a kept copy stays good
      const r = await fetch(file).catch(() => null);
      if (r && r.ok) await cache.put(file, r);
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepOfflinePage().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The app asks for a fresh copy now and then (after a new version is deployed, the old copy would be stale).
self.addEventListener("message", (event) => {
  if (event.data === "refresh") event.waitUntil(keepOfflinePage().catch(() => {}));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Built files (scripts, styles, fonts) have unique names and never change: use the kept copy if there is one.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Opening a page: always try the server first. Only with no signal, show the saved quizzes instead.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(async () => (await caches.match(OFFLINE)) || Response.error()));
  }
});
