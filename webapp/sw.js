const cacheName='infiniti-caros-web-v14';const shell=['./','./index.html','./style.css?v=13','./app.js?v=13','./shell.mjs?v=13','./reference-screens.mjs?v=13','./icon-pack.mjs?v=13','./phone-core.mjs?v=13','./core.mjs?v=13','./map.mjs?v=13','./map-core.mjs?v=13','./route-core.mjs?v=13','./widgets.mjs?v=13','./terrain.mjs?v=13','./media.mjs?v=13','./extra-core.mjs?v=13','./manifest.webmanifest','./icon.svg','./icons/icon-192.png','./icons/icon-512.png'];self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'}))))));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('infiniti-caros-web-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const scope = self.registration.scope;
  if (shell.some(path => new URL(path, scope).href === request.url)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(request)).then(hit => hit || fetch(request)));
    return;
  }
  if (request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (!url.search) return;
  url.search = '';
  const canonical = ['./', './index.html'].map(path => new URL(path, scope).href);
  if (!canonical.includes(url.href)) return;
  // Preserve online URL behavior. Never store a query-bearing response.
  event.respondWith(fetch(request).catch(async error => {
    const cache = await caches.open(cacheName);
    const fallback = await cache.match(url.href);
    if (fallback) return fallback;
    throw error;
  }));
});
