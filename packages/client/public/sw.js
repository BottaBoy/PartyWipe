// Garde les fichiers du jeu sur l'appareil : démarrage rapide, et la partie solo en cours survit à une coupure de réseau.
const C = 'pw-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/musique/') || u.pathname === '/ws') return;
  if (u.pathname.startsWith('/assets/')) { e.respondWith(caches.open(C).then(async (c) => (await c.match(e.request)) ?? fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; }
  const key = e.request.mode === 'navigate' ? '/' : e.request; e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(key, k)); } return r; }).catch(async () => (await caches.match(key)) ?? Response.error()));
});
