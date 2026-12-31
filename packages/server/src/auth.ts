// Comptes : pseudo et mot de passe, session en cookie. Un lien à usage unique permet de choisir (ou refaire) son mot de passe.
import { hash, verify } from '@node-rs/argon2';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { confirme, oubli, type Langue } from './courrier';
import { jusqua } from './moderation';
import { nameKey, sha, token, type UserRow } from './db';
export const COOKIE = 'pw_session';
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 }, DAYS = 60;
const OFF = ['connard', 'connasse', 'salope', 'encule', 'pute', 'putain', 'batard', 'nique', 'pd', 'tapette', 'nazi', 'hitler', 'fuck', 'bitch', 'cunt', 'nigger', 'nigga', 'whore', 'slut'];
export function badName(n: string): string | null {
  if (n.length < 3 || n.length > 20) return 'Le pseudo doit faire de 3 à 20 caractères.';
  if (!/^\p{L}[\p{L}\p{N}_.-]*$/u.test(n)) return 'Le pseudo commence par une lettre, puis lettres, chiffres, _ - ou .';
  const k = nameKey(n), f = k.replace(/[^a-z]/g, ''); if (['admin', 'administrateur', 'moderateur', 'support', 'partywipe', 'systeme', 'root'].includes(k)) return 'Ce pseudo est réservé.';
  // « nique » au milieu d'un mot est innocent : Véronique, Dominique, Panique
  return OFF.some((w) => w.length <= 4 ? f === w : w === 'nique' ? f.startsWith(w) : f.includes(w)) ? 'Ce pseudo n’est pas accepté.' : null;
}
const badPass = (p: string) => p.length < 8 ? 'Le mot de passe doit faire au moins 8 caractères.' : p.length > 200 ? 'Le mot de passe est trop long.' : null;
export function authRoutes(app: FastifyInstance): void {
  const { store, conf } = app, db = store.db, LIMIT = { config: { rateLimit: { max: conf.tries, timeWindow: '1 minute' } } }, Cred = z.object({ name: z.string().trim().max(60), pass: z.string().max(300) }), Adresse = z.string().trim().toLowerCase().max(200).pipe(z.email()), langue = (q: FastifyRequest): Langue => { const l = (q.body as { langue?: unknown })?.langue; return l === 'en' || l === 'de' ? l : 'fr'; }; let dummy: Promise<string> | null = null;
  const open = (r: FastifyReply, user: number) => { const t = token(), exp = Date.now() + DAYS * 864e5; db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), user, exp); r.setCookie(COOKIE, t, { path: '/', httpOnly: true, sameSite: 'lax', secure: conf.secure, expires: new Date(exp) }); return { me: store.profile(user) }; };
  // ---------- adresse e-mail, facultative : elle ne sert qu'à refaire son mot de passe
  const MAUVAISE = 'Cette adresse e-mail n’a pas l’air complète.', BIENTOT = 'Le pigeon est déjà parti plusieurs fois. Réessaie dans une heure.';
  const demande = async (u: UserRow, adresse: string, l: Langue): Promise<boolean> => { if (!app.courrier.peut(adresse, 'adresse')) return false; const t = token(); db.prepare('DELETE FROM mails WHERE user=?').run(u.id); db.prepare('INSERT INTO mails VALUES(?,?,?,?)').run(sha(t), u.id, adresse, Date.now() + 3 * 864e5); return app.courrier.envoie(confirme(adresse, u.name, `${conf.url}/mail/${t}`, l), 'adresse'); };
  /** Changer ou retirer son adresse demande le mot de passe : une session oubliée ouverte ne suffit pas à prendre un compte */
  app.post('/api/mail', LIMIT, async (q, r) => {
    const u = q.uid ? store.user(q.uid) : undefined; if (!u) return r.code(401).send({ error: 'Connecte-toi d’abord.' }); const b = q.body as { mail?: unknown; pass?: unknown } | null, brut = String(b?.mail ?? '').trim(), a = brut ? Adresse.safeParse(brut) : null; if (a && !a.success) return r.code(400).send({ error: MAUVAISE });
    if (!u.pass || !await verify(u.pass, String(b?.pass ?? '').slice(0, 300)).catch(() => false)) return r.code(403).send({ error: 'Mot de passe incorrect.' });
    if (!a) { db.prepare('UPDATE users SET mail=NULL, mail_ok=0, mail_neuf=NULL WHERE id=?').run(u.id); db.prepare('DELETE FROM mails WHERE user=?').run(u.id); return { me: store.profile(u.id) }; }
    if (a.data === u.mail && u.mail_ok) { db.prepare('UPDATE users SET mail_neuf=NULL WHERE id=?').run(u.id); return { me: store.profile(u.id) }; }
    // une adresse confirmée reste en service tant que la nouvelle ne l'est pas
    if (u.mail_ok) db.prepare('UPDATE users SET mail_neuf=? WHERE id=?').run(a.data, u.id); else db.prepare('UPDATE users SET mail=? WHERE id=?').run(a.data, u.id);
    return await demande(u, a.data, langue(q)) ? { me: store.profile(u.id) } : r.code(429).send({ error: BIENTOT });
  });
  app.post('/api/mail/renvoyer', LIMIT, async (q, r) => { const u = q.uid ? store.user(q.uid) : undefined; if (!u) return r.code(401).send({ error: 'Connecte-toi d’abord.' }); const a = u.mail_neuf ?? (u.mail_ok ? null : u.mail); if (!a) return r.code(400).send({ error: 'Aucune adresse n’attend de confirmation.' }); return await demande(u, a, langue(q)) ? { me: store.profile(u.id) } : r.code(429).send({ error: BIENTOT }); });
  /** La page du lien envoie cette requête : un antivirus qui ouvre les liens des e-mails ne confirme rien */
  app.post('/api/mail/confirmer', LIMIT, async (q, r) => {
    const h = sha(String((q.body as { t?: unknown })?.t ?? '')), m = db.prepare('SELECT user, adresse FROM mails WHERE hash=? AND expires>?').get(h, Date.now()) as { user: number; adresse: string } | undefined; if (!m) return r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' });
    const n = db.transaction(() => { db.prepare('DELETE FROM mails WHERE hash=?').run(h); return db.prepare('UPDATE users SET mail=@a, mail_ok=1, mail_neuf=NULL WHERE id=@u AND (mail=@a OR mail_neuf=@a)').run({ a: m.adresse, u: m.user }).changes; })(); return n ? { ok: true } : r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' });
  });
  /** Même réponse et même durée, que le compte existe ou non : personne ne peut deviner qui joue ici */
  app.post('/api/oubli', { config: { rateLimit: { max: Math.ceil(conf.tries / 2), timeWindow: '1 minute' } } }, async (q) => {
    const qui = String((q.body as { qui?: unknown })?.qui ?? '').trim().slice(0, 200), l = langue(q), par = new Map<string, UserRow[]>();
    for (const u of qui.includes('@') ? db.prepare('SELECT * FROM users WHERE mail=? ORDER BY seen DESC LIMIT 5').all(qui.toLowerCase()) as UserRow[] : [store.byName(qui)]) if (u?.mail) par.set(u.mail, [...par.get(u.mail) ?? [], u]);
    setImmediate(() => { for (const [a, us] of par) if (app.courrier.peut(a, 'oubli')) void app.courrier.envoie(oubli(a, us.map((u) => [u.name, `${conf.url}/lien/${makeLink(db, u.id, 1)}`]), l), 'oubli'); }); return { ok: true };
  });

  // ---------- comptes
  app.post('/api/register', LIMIT, async (q, r) => {
    const b = Cred.safeParse(q.body); if (!b.success) return r.code(400).send({ error: 'Pseudo et mot de passe requis.' }); const bad = badName(b.data.name) ?? badPass(b.data.pass); if (bad) return r.code(400).send({ error: bad });
    const brut = String((q.body as { mail?: unknown }).mail ?? '').trim(), a = brut ? Adresse.safeParse(brut) : null; if (a && !a.success) return r.code(400).send({ error: MAUVAISE });
    const pass = await hash(b.data.pass, OPTS); if (store.byName(b.data.name)) return r.code(409).send({ error: 'Ce pseudo est déjà pris.' }); const u = store.create(b.data.name, pass); if (a) { db.prepare('UPDATE users SET mail=? WHERE id=?').run(a.data, u.id); void demande(u, a.data, langue(q)); } return open(r, u.id);
  });
  app.post('/api/login', LIMIT, async (q, r) => {
    const b = Cred.safeParse(q.body); if (!b.success) return r.code(400).send({ error: 'Pseudo et mot de passe requis.' }); const u = store.byName(b.data.name);
    // compte inconnu : même temps de réponse qu'un vrai
    const ok = await verify(u?.pass ?? await (dummy ??= hash('escargot-factice', OPTS)), b.data.pass).catch(() => false); if (!u?.pass || !ok) return r.code(401).send({ error: 'Pseudo ou mot de passe incorrect.' }); if (u.suspendu > Date.now()) return r.code(403).send({ error: `Ce compte est suspendu ${jusqua(u.suspendu)}.` }); return open(r, u.id);
  });
  app.post('/api/logout', async (q, r) => { const t = q.cookies[COOKIE]; if (t) db.prepare('DELETE FROM sessions WHERE hash=?').run(sha(t)); r.clearCookie(COOKIE, { path: '/' }); return { ok: true }; });
  const link = (t: string) => db.prepare('SELECT l.user, u.name FROM links l JOIN users u ON u.id=l.user WHERE l.hash=? AND l.expires>?').get(sha(t), Date.now()) as { user: number; name: string } | undefined;
  app.get('/api/link/:t', LIMIT, async (q, r) => { const l = link((q.params as { t: string }).t); return l ? { name: l.name } : r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' }); });
  app.post('/api/link/:t', LIMIT, async (q, r) => {
    const t = (q.params as { t: string }).t, pass = String((q.body as { pass?: unknown })?.pass ?? ''), bad = badPass(pass); if (bad) return r.code(400).send({ error: bad }); const h = await hash(pass, OPTS), l = link(t); if (!l) return r.code(404).send({ error: 'Ce lien a déjà servi ou a expiré.' }); const s = store.user(l.user)!.suspendu; if (s > Date.now()) return r.code(403).send({ error: `Ce compte est suspendu ${jusqua(s)}.` });
    db.transaction(() => { db.prepare('UPDATE users SET pass=? WHERE id=?').run(h, l.user); db.prepare('DELETE FROM links WHERE user=?').run(l.user); db.prepare('DELETE FROM sessions WHERE user=?').run(l.user); })(); return open(r, l.user);
  });
}
export function makeLink(db: import('./db').Db, user: number, hours = 24 * 7): string { const t = token(); db.prepare('DELETE FROM links WHERE user=?').run(user); db.prepare('INSERT INTO links VALUES(?,?,?)').run(sha(t), user, Date.now() + hours * 36e5); return t; }
export function userOf(db: import('./db').Db, t: string | undefined): number | null { if (!t) return null; const r = db.prepare('SELECT user FROM sessions WHERE hash=? AND expires>?').get(sha(t), Date.now()) as { user: number } | undefined; return r?.user ?? null; }
