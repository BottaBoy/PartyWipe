// Comptes : pseudo et mot de passe, session en cookie. Un lien à usage unique permet de choisir (ou refaire) son mot de passe.
import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { nameKey, sha, token } from './db';
export const COOKIE = 'pw_session';
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 }, DAYS = 60;
const OFF = ['connard', 'connasse', 'salope', 'encule', 'pute', 'putain', 'batard', 'nique', 'pd', 'tapette', 'nazi', 'hitler', 'fuck', 'bitch', 'cunt', 'nigger', 'nigga', 'whore', 'slut'];
export function badName(n: string): string | null {
  if (n.length < 3 || n.length > 20) return 'Le pseudo doit faire de 3 à 20 caractères.';
  if (!/^\p{L}[\p{L}\p{N}_.-]*$/u.test(n)) return 'Le pseudo commence par une lettre, puis lettres, chiffres, _ - ou .';
  const k = nameKey(n), f = k.replace(/[^a-z]/g, ''); if (['admin', 'administrateur', 'moderateur', 'support', 'partywipe', 'systeme', 'root'].includes(k)) return 'Ce pseudo est réservé.';
  return OFF.some((w) => w.length <= 4 ? f === w : f.includes(w)) ? 'Ce pseudo n’est pas accepté.' : null;
}
const badPass = (p: string) => p.length < 8 ? 'Le mot de passe doit faire au moins 8 caractères.' : p.length > 200 ? 'Le mot de passe est trop long.' : null;
export function authRoutes(app: FastifyInstance): void {
  const { store, conf } = app, db = store.db, LIMIT = { config: { rateLimit: { max: conf.tries, timeWindow: '1 minute' } } }, Cred = z.object({ name: z.string().trim().max(60), pass: z.string().max(300) }); let dummy: Promise<string> | null = null;
  const open = (r: FastifyReply, user: number) => { const t = token(), exp = Date.now() + DAYS * 864e5; db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), user, exp); r.setCookie(COOKIE, t, { path: '/', httpOnly: true, sameSite: 'lax', secure: conf.secure, expires: new Date(exp) }); return { me: store.profile(user) }; };
  app.post('/api/register', LIMIT, async (q, r) => {
    const b = Cred.safeParse(q.body); if (!b.success) return r.code(400).send({ error: 'Pseudo et mot de passe requis.' }); const bad = badName(b.data.name) ?? badPass(b.data.pass); if (bad) return r.code(400).send({ error: bad });
    const pass = await hash(b.data.pass, OPTS); if (store.byName(b.data.name)) return r.code(409).send({ error: 'Ce pseudo est déjà pris.' }); return open(r, store.create(b.data.name, pass).id);
  });
  app.post('/api/login', LIMIT, async (q, r) => {
    const b = Cred.safeParse(q.body); if (!b.success) return r.code(400).send({ error: 'Pseudo et mot de passe requis.' }); const u = store.byName(b.data.name);
    // compte inconnu : même temps de réponse qu'un vrai
    const ok = await verify(u?.pass ?? await (dummy ??= hash('escargot-factice', OPTS)), b.data.pass).catch(() => false); if (!u?.pass || !ok) return r.code(401).send({ error: 'Pseudo ou mot de passe incorrect.' }); return open(r, u.id);
  });
  app.post('/api/logout', async (q, r) => { const t = q.cookies[COOKIE]; if (t) db.prepare('DELETE FROM sessions WHERE hash=?').run(sha(t)); r.clearCookie(COOKIE, { path: '/' }); return { ok: true }; });
  const link = (t: string) => db.prepare('SELECT l.user, u.name FROM links l JOIN users u ON u.id=l.user WHERE l.hash=? AND l.expires>?').get(sha(t), Date.now()) as { user: number; name: string } | undefined;
  app.get('/api/link/:t', LIMIT, async (q, r) => { const l = link((q.params as { t: string }).t); return l ? { name: l.name } : r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' }); });
  app.post('/api/link/:t', LIMIT, async (q, r) => {
    const t = (q.params as { t: string }).t, pass = String((q.body as { pass?: unknown })?.pass ?? ''), bad = badPass(pass); if (bad) return r.code(400).send({ error: bad }); const h = await hash(pass, OPTS), l = link(t); if (!l) return r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' });
    db.transaction(() => { db.prepare('UPDATE users SET pass=? WHERE id=?').run(h, l.user); db.prepare('DELETE FROM links WHERE user=?').run(l.user); db.prepare('DELETE FROM sessions WHERE user=?').run(l.user); })(); return open(r, l.user);
  });
}
export function makeLink(db: import('./db').Db, user: number, hours = 24 * 7): string { const t = token(); db.prepare('DELETE FROM links WHERE user=?').run(user); db.prepare('INSERT INTO links VALUES(?,?,?)').run(sha(t), user, Date.now() + hours * 36e5); return t; }
export function userOf(db: import('./db').Db, t: string | undefined): number | null { if (!t) return null; const r = db.prepare('SELECT user FROM sessions WHERE hash=? AND expires>?').get(sha(t), Date.now()) as { user: number } | undefined; return r?.user ?? null; }
