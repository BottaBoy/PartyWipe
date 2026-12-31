// Ce qui protège les joueurs les uns des autres : bloquer, signaler, couper une discussion, suspendre un compte. Et ce qui protège le jeu de lui-même : les rapports de plantage.
import crypto from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { verify } from '@node-rs/argon2';
import { z } from 'zod';
import { VERSION } from '@pw/engine';
import type { Store } from './db';
import { COOKIE } from './auth';
import { APPAREILS } from './stats';

// ---------- les gros mots de la discussion
/** Insultes et haine seulement : « merde » et « zut » ont leur place dans un donjon */
const VILAINS = ['connard', 'connasse', 'salope', 'encule', 'enculer', 'pute', 'putes', 'batard', 'pd', 'pede', 'tapette', 'tarlouze', 'gouine', 'negre', 'negro', 'bougnoule', 'youpin', 'nazi', 'hitler', 'fdp', 'ntm', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'fag', 'whore', 'slut', 'retard', 'kys', 'hure', 'hurensohn', 'fotze', 'schlampe', 'wichser', 'schwuchtel', 'missgeburt', 'kanake'];
const cle = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/(.)\1{2,}/g, '$1');
/** Le même message, sans les insultes. Un mot entier seulement : « député » reste entier. */
export const poli = (t: string): string => t.replace(/[\p{L}\p{N}@$!|]+/gu, (m) => { const k = cle(m).replace(/i+$/, (q) => /[!|]$/.test(m) ? '' : q); return VILAINS.includes(k) || VILAINS.includes(k.replace(/(.)\1/g, '$1')) ? '★'.repeat(Math.min(6, m.length)) : m; });

// ---------- blocages
const J = 864e5;
/** « Pour toujours » : une date que personne ne verra */
export const TOUJOURS = 8.64e15;
export class Moderation {
  /** Qui bloque qui, en mémoire : la discussion et la liste des salons le demandent à chaque message */
  private bloques = new Map<number, Set<number>>();
  constructor(private store: Store) { for (const { qui, de } of store.db.prepare('SELECT qui,de FROM blocages').all() as { qui: number; de: number }[]) this.note(qui, de); }
  private note(qui: number, de: number): void { let s = this.bloques.get(qui); if (!s) this.bloques.set(qui, s = new Set()); s.add(de); }
  /** `qui` ne veut plus rien savoir de `de` */
  bloque = (qui: number, de: number): boolean => this.bloques.get(qui)?.has(de) ?? false;
  /** L'un des deux a bloqué l'autre */
  fache = (a: number, b: number): boolean => this.bloque(a, b) || this.bloque(b, a);
  ajoute(qui: number, de: number): void { const db = this.store.db; db.transaction(() => { db.prepare('INSERT OR IGNORE INTO blocages(qui,de,at) VALUES(?,?,?)').run(qui, de, Date.now()); db.prepare('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)').run(qui, de, de, qui); db.prepare("UPDATE trades SET state='annulé', at=? WHERE state='attente' AND ((a=? AND b=?) OR (a=? AND b=?))").run(Date.now(), qui, de, de, qui); })(); this.note(qui, de); }
  retire(qui: number, de: number): void { this.store.db.prepare('DELETE FROM blocages WHERE qui=? AND de=?').run(qui, de); this.bloques.get(qui)?.delete(de); }
  oublie(id: number): void { this.bloques.delete(id); for (const s of this.bloques.values()) s.delete(id); }
  liste = (qui: number) => this.store.db.prepare('SELECT u.id, u.name FROM blocages b JOIN users u ON u.id=b.de WHERE b.qui=? ORDER BY b.at DESC').all(qui) as { id: number; name: string }[];
  /** Sa discussion est coupée jusqu'à cette date, ou 0 */
  muet = (id: number): number => { const m = this.store.user(id)?.muet ?? 0; return m > Date.now() ? m : 0; };
}
/** « jusqu'au 14/03/2027 », ou « pour toujours » */
export const jusqua = (t: number): string => t >= TOUJOURS / 2 ? 'pour toujours' : `jusqu’au ${new Date(t).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}`;

// ---------- routes
export const RAISONS = ['propos', 'pseudo', 'triche', 'autre'] as const;
const Signal = z.object({ id: z.number().int().positive(), raison: z.enum(RAISONS), texte: z.string().trim().max(500).optional() });
const Plantage = z.object({ texte: z.string().max(400), pile: z.string().max(3000), ou: z.string().max(60), appareil: z.enum(APPAREILS), nav: z.string().max(30), version: z.string().max(20) });
/** Rapports différents gardés au plus : les plus anciens s'effacent */
const PLANTAGES = 400;
export function moderationRoutes(app: FastifyInstance): void {
  const { store, hub, mod } = app, db = store.db, no = (r: FastifyReply, error: string, c = 400) => r.code(c).send({ error }), B = (q: FastifyRequest) => (q.body ?? {}) as Record<string, unknown>, N = (q: FastifyRequest, k: string) => Number((q.params as Record<string, string>)[k]);
  const on = (m: 'GET' | 'POST' | 'DELETE', url: string, f: (id: number, q: FastifyRequest, r: FastifyReply) => unknown, admin = false) => app.route({ method: m, url, handler: async (q, r) => { if (!q.uid) return no(r, 'Connecte-toi d’abord.', 401); if (admin && store.user(q.uid)?.role !== 'admin') return no(r, 'Réservé à l’administrateur.', 403); return f(q.uid, q, r); } });
  on('GET', '/api/bloques', (id) => ({ bloques: mod.liste(id) }));
  on('POST', '/api/bloques', (id, q, r) => { const u = store.user(Number(B(q).id)); if (!u || u.id === id) return no(r, 'Joueur inconnu.', 404); if (mod.liste(id).length >= 200) return no(r, 'Ta liste est pleine.'); mod.ajoute(id, u.id); hub.refresh(id); hub.tell(u.id, { t: 'amis' }); return { bloques: mod.liste(id) }; });
  on('DELETE', '/api/bloques/:u', (id, q) => { mod.retire(id, N(q, 'u')); hub.refresh(id); return { bloques: mod.liste(id) }; });
  on('POST', '/api/signaler', (id, q, r) => {
    const s = Signal.safeParse(q.body), u = s.success ? store.user(s.data.id) : undefined; if (!s.success || !u || u.id === id) return no(r, 'Joueur inconnu.', 404); const n = (w: string, ...a: unknown[]) => (db.prepare(`SELECT count(*) n FROM signalements WHERE ${w}`).get(...a) as { n: number }).n;
    if (n('qui=? AND at>?', id, Date.now() - J) >= 10) return no(r, 'Dix signalements aujourd’hui. Bloque ces joueurs, on lit le reste demain.', 429); if (n('qui=? AND de=? AND clos IS NULL', id, u.id) >= 3) return { ok: true }; // déjà dit : inutile de le répéter
    db.prepare('INSERT INTO signalements(qui,de,raison,texte,causette,at) VALUES(?,?,?,?,?,?)').run(id, u.id, s.data.raison, s.data.texte || null, hub.causette(id, u.id), Date.now()); return { ok: true };
  });
  // ---------- supprimer son compte : tout part, tout de suite
  app.post('/api/compte/supprimer', { config: { rateLimit: { max: app.conf.tries, timeWindow: '1 minute' } } }, async (q, r) => {
    const u = q.uid ? store.user(q.uid) : undefined; if (!u) return no(r, 'Connecte-toi d’abord.', 401); if (u.role === 'admin') return no(r, 'Le compte de l’administrateur ne se supprime pas d’ici.'); if (!u.pass || !await verify(u.pass, String(B(q).pass ?? '').slice(0, 300)).catch(() => false)) return no(r, 'Mot de passe incorrect.', 403);
    hub.chasse(u.id); mod.oublie(u.id); db.prepare('DELETE FROM users WHERE id=?').run(u.id); r.clearCookie(COOKIE, { path: '/' }); return { ok: true };
  });

  // ---------- rapports de plantage : ce qui a cassé et où, jamais chez qui
  app.post('/api/plantage', { config: { rateLimit: { max: 12, timeWindow: '1 minute' } } }, async (q, r) => {
    const p = Plantage.safeParse(q.body); if (!p.success) return no(r, 'Rapport illisible.'); const d = p.data, net = (t: string) => t.replace(/https?:\/\/[^\s)]*?\/(assets\/)?/g, '').replace(/[?#][^\s):]*/g, '').replace(/(salon|lien|mail)\/[^\s):]*/g, '$1'), pile = net(d.pile), k = crypto.createHash('sha256').update(`${d.version}|${d.texte.replace(/\d+/g, '0')}|${pile.split('\n').slice(0, 4).join('|')}`).digest('hex').slice(0, 16), now = Date.now();
    db.prepare('INSERT INTO plantages(cle,texte,pile,ou,appareil,nav,version,n,premier,dernier) VALUES(?,?,?,?,?,?,?,1,?,?) ON CONFLICT(cle) DO UPDATE SET n=n+1, dernier=excluded.dernier, clos=NULL, ou=excluded.ou, appareil=excluded.appareil, nav=excluded.nav').run(k, net(d.texte), pile, d.ou, d.appareil, d.nav, d.version, now, now);
    db.prepare('DELETE FROM plantages WHERE cle NOT IN (SELECT cle FROM plantages ORDER BY dernier DESC LIMIT ?)').run(PLANTAGES); return { ok: true };
  });

  // ---------- administrateur
  const etat = () => ({ version: VERSION, signalements: db.prepare('SELECT s.id, s.raison, s.texte, s.causette, s.at, d.id de, d.name nom, d.muet, d.suspendu, q.name par, (SELECT count(*) FROM signalements x WHERE x.de=s.de) total FROM signalements s JOIN users d ON d.id=s.de LEFT JOIN users q ON q.id=s.qui WHERE s.clos IS NULL ORDER BY s.at DESC, s.id DESC LIMIT 100').all(), punis: db.prepare('SELECT id, name nom, muet, suspendu FROM users WHERE muet>? OR suspendu>? ORDER BY name').all(Date.now(), Date.now()), plantages: db.prepare('SELECT * FROM plantages WHERE clos IS NULL ORDER BY dernier DESC LIMIT 100').all() });
  on('GET', '/api/admin/moderation', etat, true);
  on('POST', '/api/admin/signalement/:i/clore', (_id, q) => { db.prepare('UPDATE signalements SET clos=? WHERE id=?').run(Date.now(), N(q, 'i')); return etat(); }, true);
  on('POST', '/api/admin/plantage/:c/clore', (_id, q) => { db.prepare('UPDATE plantages SET clos=? WHERE cle=?').run(Date.now(), (q.params as { c: string }).c); return etat(); }, true);
  /** `jours` : 0 pour lever la peine, -1 pour toujours */
  on('POST', '/api/admin/peine/:u', (_id, q, r) => {
    const u = store.user(N(q, 'u')), b = z.object({ quoi: z.enum(['muet', 'suspendu']), jours: z.number().int().min(-1).max(3650) }).safeParse(q.body); if (!u || !b.success) return no(r, 'Joueur inconnu.', 404); if (u.role === 'admin') return no(r, 'Pas l’administrateur, quand même.');
    const fin = b.data.jours === 0 ? 0 : b.data.jours < 0 ? TOUJOURS : Date.now() + b.data.jours * J; db.prepare(`UPDATE users SET ${b.data.quoi}=? WHERE id=?`).run(fin, u.id); db.prepare('UPDATE signalements SET clos=? WHERE de=? AND clos IS NULL').run(Date.now(), u.id);
    if (b.data.quoi === 'suspendu' && fin) { db.prepare('DELETE FROM sessions WHERE user=?').run(u.id); hub.chasse(u.id); } else if (fin) hub.tell(u.id, { t: 'info', m: `Ta discussion est coupée ${jusqua(fin)}. Le reste du jeu t’attend.` }); return etat();
  }, true);
}
