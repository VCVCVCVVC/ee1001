// sw.js: the service worker. Everything the site needs is stored on the first visit, then served from the device.
// build.mjs fills in the version and the list, so a new build is a new version.
const VERSION = '5657619a90', CACHE = 'ee1001-' + VERSION, FILES = ["./","app.js","data.js","icon-180.png","icon-192.png","icon-512.png","icon-96.png","icon-maskable-192.png","icon-maskable-512.png","main.js","manifest.webmanifest","slides-civil.js","slides-elec.js","slides-intro.js","slides-mech.js","slides-mecha.js","style.css"];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (let i = 0; i < FILES.length; i += 12) await c.addAll(FILES.slice(i, i + 12).map((f) => new Request(f, { cache: 'reload' }))); // twelve at a time
  if (!self.registration.active) await self.skipWaiting(); // first visit: nothing to wait for
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ee1001-') && k !== CACHE) await caches.delete(k); // only this app's own older versions
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
