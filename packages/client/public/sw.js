// Garde les fichiers du jeu sur l'appareil : démarrage rapide, et on peut jouer seul sans réseau.
const C = 'pw-1', LISTE = '/fichiers.json', AVANT = '/fichiers-avant.json';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
/** Tous les fichiers de la version en ligne, d'avance. Ceux d'avant la version précédente s'effacent. */
async function garde() {
  const c = await caches.open(C), r = await fetch(LISTE, { cache: 'no-store' }); if (!r.ok) return; const l = await r.clone().json(), lit = async (k) => { const x = await c.match(k); return x ? x.json() : []; }, avant = await lit(LISTE), vieux = JSON.stringify(avant) === JSON.stringify(l) ? await lit(AVANT) : avant;
  for (const u of l) if (!u.startsWith('/assets/') || !await c.match(u)) { const f = await fetch(u); if (!f.ok) return; await c.put(u, f); }
  if (vieux === avant) await c.put(AVANT, new Response(JSON.stringify(avant))); await c.put(LISTE, r); const bons = new Set([...l, ...vieux]); for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (p.startsWith('/assets/') && !bons.has(p)) await c.delete(k); }
}
self.addEventListener('message', (e) => { if (e.data === 'garde') e.waitUntil(garde().catch(() => null)); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/musique/') || u.pathname === '/ws' || u.pathname === LISTE) return;
  if (u.pathname.startsWith('/assets/')) { e.respondWith(caches.open(C).then(async (c) => (await c.match(e.request)) ?? fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; }
  const key = e.request.mode === 'navigate' ? '/' : e.request, gardee = () => caches.match(key); // serveur en panne : la page gardée vaut mieux que son message d'erreur
  e.respondWith(fetch(e.request).then(async (r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(key, k)); } else if (r.status >= 500) return (await gardee()) ?? r; return r; }).catch(async () => (await gardee()) ?? Response.error()));
});
