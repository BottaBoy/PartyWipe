// Assemblage du serveur : API, temps réel, fichiers du jeu.
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import serve from '@fastify/static';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import { VERSION } from '@pw/engine';
import { apiRoutes } from './api';
import { battement } from './battement';
import { COOKIE, authRoutes, userOf } from './auth';
import type { Config } from './config';
import { Courrier } from './courrier';
import { Store, openDb } from './db';
import { Moderation, moderationRoutes } from './moderation';
import { Hub } from './rooms';
declare module 'fastify' { interface FastifyInstance { mod: Moderation; store: Store; conf: Config; hub: Hub; courrier: Courrier } interface FastifyRequest { uid: number | null } }
export async function buildApp(conf: Config, log = false): Promise<FastifyInstance> {
  const app = Fastify({ logger: log ? { level: 'warn' } : false, trustProxy: '127.0.0.1', bodyLimit: 64 * 1024 }), db = openDb(conf.data);
  app.decorate('store', new Store(db)); app.store.unlockAdmins(); app.store.decoreTous(); app.decorate('conf', conf); app.decorate('courrier', new Courrier(db, conf.mail, (m) => app.log.warn(m))); app.decorate('mod', new Moderation(app.store)); app.decorate('hub', new Hub(app.store, (m) => app.log.warn(m), conf.data === ':memory:' ? null : path.join(conf.data, 'salons.json'), conf.calcul === 'joueurs', app.mod)); app.decorateRequest('uid', null);
  await app.register(cookie); await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute', allowList: (q) => !q.url.startsWith('/api/') }); await app.register(websocket, { options: { maxPayload: 2e6 /* la partie entière, envoyée par celui qui l'héberge ; les autres messages sont bornés dans rooms.ts */, perMessageDeflate: { threshold: 700, concurrencyLimit: 100 /* dix d'origine : avec du monde, le serveur n'en relançait que dix par tour, et tout s'empilait */, zlibDeflateOptions: { level: 3 } } } });
  // toute écriture exige un en-tête que seul notre page envoie : un autre site ne peut pas agir à la place du joueur
  app.addHook('onRequest', async (q, r) => { if (q.method !== 'GET' && q.method !== 'HEAD' && q.headers['x-party-wipe'] !== '1') return r.code(403).send({ error: 'Requête refusée.' }); });
  app.addHook('preHandler', async (q) => { q.uid = userOf(db, q.cookies[COOKIE]); });
  app.setErrorHandler((e: FastifyError, q, r) => { const c = e.statusCode && e.statusCode < 500 ? e.statusCode : 500; if (c === 500) q.log.error(e); r.code(c).send({ error: c === 429 ? 'Trop d’essais. Attends une minute, avec une tisane.' : c < 500 ? 'Requête invalide.' : 'Le serveur a trébuché. Réessaie.' }); });
  app.get('/api/health', async () => ({ ok: true, version: VERSION, ...app.hub.stats() }));
  authRoutes(app); apiRoutes(app); moderationRoutes(app);
  app.get('/ws', { websocket: true }, (ws, q) => { const o = q.headers.origin; if (o && new URL(o).host !== q.headers.host && o !== conf.url) { ws.close(4003); return; } const id = userOf(db, q.cookies[COOKIE]); if (!id) { ws.close(4000); return; } app.store.visite(id); battement(ws); app.hub.open(id, ws); });
  if (conf.web && fs.existsSync(conf.web)) { const web = conf.web; await app.register(serve, { root: web, setHeaders: (r, f) => { r.header('Cache-Control', f.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : f.endsWith('.mp3') ? 'public, max-age=604800' : 'no-cache'); } }); app.setNotFoundHandler((q, r) => q.method === 'GET' && !q.url.startsWith('/api/') && !q.url.startsWith('/assets/') ? r.header('Cache-Control', 'no-cache').type('text/html').send(fs.readFileSync(path.join(web, 'index.html'))) : r.code(404).send({ error: 'Rien ici.' })); }
  const day = setInterval(() => { const n = Date.now(); db.prepare('DELETE FROM sessions WHERE expires<?').run(n); db.prepare('DELETE FROM links WHERE expires<?').run(n); db.prepare('DELETE FROM mails WHERE expires<?').run(n); db.prepare('DELETE FROM signalements WHERE clos<?').run(n - 180 * 864e5); app.courrier.menage(); }, 36e5); day.unref();
  app.addHook('onClose', async () => { clearInterval(day); app.hub.save(); app.hub.stop(); db.close(); });
  return app;
}
