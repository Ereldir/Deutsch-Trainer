// Keeps the whole trainer on the device so it works offline.
// Raise the version when a file other than index.html changes.
const CACHE = "deutsch-trainer-v1";
const FILES = [
  "./", "manifest.webmanifest",
  "fonts/bricolage-grotesque.woff2", "fonts/atkinson-400-normal.woff2", "fonts/atkinson-700-normal.woff2", "fonts/atkinson-400-italic.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("deutsch-trainer-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// The page itself: newest version when online, saved copy when offline or after 3 seconds of waiting.
async function page(e) {
  const cache = await caches.open(CACHE), saved = await cache.match("./");
  const fresh = fetch(e.request).then(async r => { if (r.ok) await cache.put("./", r.clone()); return r; });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  const slow = new Promise(done => setTimeout(done, 3000, saved));
  return Promise.race([fresh.then(r => r.ok ? r : saved).catch(() => saved), slow]);
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === "navigate") e.respondWith(page(e));
  else e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
