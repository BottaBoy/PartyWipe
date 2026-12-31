// Taverne, objets, amis, échanges, fin de partie solo, outils d'administration.
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { tenueSure, LECONS, OR_TUTO, MAL_IDS, VERSION, type MalId, FICHES, estBete, sceauxDe, type BeteId, CRAN_LEGENDE, LEGENDAIRES, MAITRE_RETOUR, arriveeMaitre, plafondSolo, plafondB, HEROES, HERO_IDS, ITEM, ITEMS, ITEM_SLOTS, MAX_TRACK, MAX_SOLO, RARITY, SLOT_COST, TRACKS, contrat, trackCost, type HeroId, type Item, type Result, type Track } from '@pw/engine';
import { makeLink } from './auth';
import { APPAREILS, stats } from './stats';
import { cleCode, type HeroRow, type ItemRow, type Lot } from './db';
const Hero = z.enum(HERO_IDS as [HeroId, ...HeroId[]]), Id = z.coerce.number().int().positive();
/** Ce qu'offre un cadeau ou un code : un héros, ou un objet. Un objet légendaire n'existe qu'en légendaire. */
const Offert: z.ZodType<Lot> = z.union([z.object({ hero: Hero }).strict(), z.object({ tpl: z.string().refine((t) => Object.hasOwn(ITEM, t)), r: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) }).strict().refine((i) => (i.r === 3) === !!ITEM[i.tpl]?.pour)]);
const Settings = z.object({ side: z.enum(['droite', 'gauche']), mode: z.enum(['pause', 'dynamique']), move: z.enum(['clavier', 'souris']), music: z.boolean(), sfx: z.boolean(), volume: z.number().min(0).max(1), calm: z.boolean(), bulles: z.boolean(), vue: z.number().min(.6).max(1.3), team: z.array(Hero).max(6), seen: z.boolean(), maitre: z.string().refine((t) => /^\d{7,8}$/.test(t) && tenueSure(t).startsWith(t)) }).partial();
const Offer = z.object({ to: z.string().max(40), give: z.array(Id).max(8), want: z.array(Id).max(8), giveGold: z.number().int().min(0).max(1e6), wantGold: z.number().int().min(0).max(1e6) });
const Mesure = z.object({ appareil: z.enum(APPAREILS), ecran: z.string().regex(/^\d{2,5}x\d{2,5}(@\d(\.\d{1,3})?)?$/), ips: z.number().min(0).max(400), lent: z.number().min(0).max(1), duree: z.number().int().min(1).max(36000) });
/** Un refus fait perdre toute la partie : ces plafonds laissent passer la plus riche des parties honnêtes, et ce qui dépasse est coupé plus bas */
const Run = z.object({ run: z.string().max(40), r: z.object({ t: z.number().min(0).max(36000), lvl: z.number().int().min(1).max(500), gold: z.number().int().min(0), kills: z.number().int().min(0).max(1e6), bosses: z.number().int().min(0).max(500), chests: z.number().int().min(0).max(500), pity: z.number().int().min(0).max(50), fresh: z.array(Hero).max(HERO_IDS.length), items: z.array(z.object({ tpl: z.string().refine((t) => Object.hasOwn(ITEM, t)), r: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) }).refine((i) => (i.r === 3) === !!ITEM[i.tpl]?.pour)).max(300), team: z.array(Hero).max(6), best: Hero.nullable(), cause: z.string().max(200), killer: z.string().max(30), mal: z.enum(MAL_IDS as [MalId, ...MalId[]]).optional().catch(undefined), bilan: z.array(z.object({ d: z.number().min(0).max(1e9), s: z.number().min(0).max(1e9), p: z.number().int().min(0).max(1e6) })).max(6).optional().catch(undefined), hero: Hero.nullable(), contrats: z.array(z.object({ id: z.string().max(40), n: z.number().min(0).max(1e6) })).max(3).optional(), maitre: z.number().int().min(0).max(20).optional(), betes: z.record(z.string().max(20), z.number().int().min(0).max(1e6)).optional(), venges: z.array(z.number().int().positive()).max(3).optional().catch(undefined), ou: z.tuple([z.number(), z.number()]).optional(), faits: z.record(z.string().max(20), z.number().int().min(0).max(1e6)).optional() }) });

export function apiRoutes(app: FastifyInstance): void {
  const { store, hub } = app, db = store.db, no = (r: FastifyReply, error: string, c = 400) => r.code(c).send({ error }), out = (id: number) => ({ me: store.profile(id) });
  const on = (m: 'GET' | 'POST' | 'DELETE', url: string, f: (id: number, q: FastifyRequest, r: FastifyReply) => unknown, admin = false, config: object = {}) => app.route({ method: m, url, config, handler: async (q, r) => { if (!q.uid) return no(r, 'Connecte-toi d’abord.', 401); if (admin && store.user(q.uid)?.role !== 'admin') return no(r, 'Réservé à l’administrateur.', 403); return f(q.uid, q, r); } });
  const P = (q: FastifyRequest) => q.params as Record<string, string>, B = (q: FastifyRequest) => (q.body ?? {}) as Record<string, unknown>;
  on('GET', '/api/me', (id) => out(id));
  on('POST', '/api/settings', (id, q, r) => { const s = Settings.safeParse(q.body); if (!s.success) return no(r, 'Réglage inconnu.'); db.prepare('UPDATE users SET settings=? WHERE id=?').run(JSON.stringify({ ...store.profile(id).settings, ...s.data }), id); return out(id); });

  // ---------- cadeaux et codes secrets
  on('POST', '/api/code', (id, q, r) => { const l = store.utilise(id, String(B(q).code ?? '').slice(0, 60)); if (typeof l === 'string') return no(r, l); hub.refresh(id); return { ...out(id), lot: l }; }, false, { rateLimit: { max: app.conf.tries, timeWindow: '1 minute' } });
  on('POST', '/api/cadeaux/vus', (id, q) => { db.prepare('UPDATE cadeaux SET vu=1 WHERE user=? AND id<=?').run(id, Number(B(q).jusqua) || 0); return out(id); });

  on('POST', '/api/badges/vus', (id) => { db.prepare('UPDATE badges SET vu=1 WHERE user=?').run(id); return out(id); });

  // ---------- taverne
  /** La première leçon : jusqu'où il est allé. L'or du coffre n'est donné qu'une fois, à la fin. */
  on('POST', '/api/tuto', (id, q, r) => {
    const e = z.object({ e: z.number().int().min(0).max(LECONS.length) }).safeParse(q.body); if (!e.success) return no(r, 'Leçon inconnue.'); const st = store.profile(id).settings as { tuto?: number }, avant = st.tuto ?? -1, or = e.data.e === LECONS.length && avant < LECONS.length ? OR_TUTO : 0;
    db.prepare('UPDATE users SET settings=?, gold=gold+? WHERE id=?').run(JSON.stringify({ ...st, seen: true, tuto: Math.max(avant, e.data.e) }), or, id); return { ...out(id), or };
  });
  on('POST', '/api/slot', (id, _q, r) => { const u = store.user(id)!; if (u.slots >= MAX_SOLO) return no(r, 'Toutes les places sont déjà ouvertes.'); if (!store.pay(id, SLOT_COST[u.slots])) return no(r, 'Pas assez d’or.'); db.prepare('UPDATE users SET slots=slots+1 WHERE id=?').run(id); hub.refresh(id); return out(id); });
  on('POST', '/api/hero/:h/up', (id, q, r) => {
    const h = Hero.safeParse(P(q).h), t = B(q).track as Track; if (!h.success || !(t in TRACKS)) return no(r, 'Héros inconnu.'); const row = store.heroes(id).find((x) => x.hero === h.data) as HeroRow | undefined; if (!row) return no(r, 'Ce héros n’est pas encore dans ta taverne.'); if (row[t] >= MAX_TRACK) return no(r, 'Déjà au maximum.');
    const cost = trackCost(row[t]); if (!store.pay(id, cost)) return no(r, 'Pas assez d’or.'); db.prepare(`UPDATE heroes SET ${t}=${t}+1, spent=spent+? WHERE user=? AND hero=?`).run(store.user(id)!.role === 'admin' ? 0 : cost, id, h.data); return out(id);
  });
  on('POST', '/api/hero/:h/reset', (id, q, r) => { const h = Hero.safeParse(P(q).h), row = h.success && store.heroes(id).find((x) => x.hero === h.data); if (!row) return no(r, 'Héros inconnu.'); db.transaction(() => { store.earn(id, row.spent); db.prepare('UPDATE heroes SET pv=0, force=0, cadence=0, spent=0 WHERE user=? AND hero=?').run(id, row.hero); })(); return out(id); });

  // ---------- les CV reçus en jeu
  on('POST', '/api/cv/:h/embaucher', (id, q, r) => { const h = Hero.safeParse(P(q).h), e = h.success ? store.embauche(id, h.data) : 'Héros inconnu.'; if (e) return no(r, e); hub.refresh(id); return out(id); });

  // ---------- taverne à rebâtir, bestiaire du moine, tombes vengées
  on('POST', '/api/taverne/batir', (id, _q, r) => { const e = store.batir(id); if (e) return no(r, e); hub.refresh(id); return out(id); });
  on('POST', '/api/bestiaire/encaisser', (id, _q, r) => { const or = store.encaisse(id); return or ? { ...out(id), or } : no(r, 'Le moine ne te doit rien. Il a vérifié deux fois.'); });
  on('POST', '/api/vengeances/vues', (id) => { db.prepare('UPDATE tombes SET vu=1 WHERE user=? AND vengeur IS NOT NULL').run(id); return out(id); });

  // ---------- contrats du tavernier
  on('POST', '/api/contrat/:p/prime', (id, q, r) => { const g = store.prime(id, Number(P(q).p)); if (!g) return no(r, 'Ce contrat n’est pas encore rempli.'); hub.refresh(id); return { ...out(id), prime: g }; });
  on('POST', '/api/contrat/:p/dechirer', (id, q, r) => { const e = store.dechire(id, Number(P(q).p)); return e ? no(r, e) : out(id); });
  on('POST', '/api/hero/:h/tenue', (id, q, r) => { const h = Hero.safeParse(P(q).h); if (!h.success || !db.prepare('UPDATE heroes SET tenue=1-tenue WHERE user=? AND hero=? AND epi=1').run(id, h.data).changes) return no(r, 'Ce héros n’a pas de tenue épique.'); hub.refresh(id); return out(id); });

  // ---------- objets
  const mine = (id: number, i: unknown) => { const k = Id.safeParse(i); return k.success ? store.items(id).find((x) => x.id === k.data) : undefined; };
  on('POST', '/api/item/:i/equip', (id, q, r) => { const it = mine(id, P(q).i), h = B(q).hero === null ? null : Hero.safeParse(B(q).hero).data; if (!it || h === undefined) return no(r, 'Objet introuvable.'); const pour = ITEM[it.tpl]?.pour; if (h && pour && pour !== h) return no(r, `Cet objet n’obéit qu’à ${HEROES[pour].nom}.`); if (h) { if (!store.heroes(id).some((x) => x.hero === h)) return no(r, 'Ce héros n’est pas encore dans ta taverne.'); if (store.items(id).filter((x) => x.hero === h && x.id !== it.id).length >= ITEM_SLOTS) return no(r, `${HEROES[h].nom} porte déjà ${ITEM_SLOTS} objets.`); } db.prepare('UPDATE items SET hero=? WHERE id=?').run(h, it.id); return out(id); });
  on('POST', '/api/item/:i/sell', (id, q, r) => { const it = mine(id, P(q).i); if (!it) return no(r, 'Objet introuvable.'); if (it.hero) return no(r, 'Retire d’abord cet objet.'); db.transaction(() => { db.prepare('DELETE FROM items WHERE id=?').run(it.id); store.earn(id, RARITY[it.r as 0].vente); })(); return out(id); });
  /** Vente en gros : tout part, ou rien */
  on('POST', '/api/items/sell', (id, q, r) => {
    const l = z.array(Id).min(1).max(500).safeParse(B(q).ids); if (!l.success) return no(r, 'Rien à vendre.'); const ids = new Set(l.data), its = store.items(id).filter((x) => ids.has(x.id)); if (its.length !== ids.size) return no(r, 'Un de ces objets n’est plus à toi.'); if (its.some((x) => x.hero)) return no(r, 'Retire d’abord les objets portés.');
    const or = its.reduce((a, x) => a + RARITY[x.r as 0].vente, 0); db.transaction(() => { const d = db.prepare('DELETE FROM items WHERE id=? AND user=?'); for (const x of its) d.run(x.id, id); store.earn(id, or); })(); return { ...out(id), or, n: its.length };
  });

  // ---------- fin d'une partie solo : calculée sur l'appareil, bornée ici
  on('POST', '/api/run', (id, q, r) => {
    const b = Run.safeParse(q.body); if (!b.success) return no(r, 'Résultat illisible.'); const row = db.prepare('SELECT start, done, cran, region FROM runs WHERE id=? AND user=? AND solo=1').get(b.data.run, id) as { start: number; done: number | null; cran: number; region: string } | undefined; if (!row) return no(r, 'Partie inconnue.', 404); if (row.done) return { ...out(id), dup: true };
    if (row.region === 'bataille') { const x = b.data.r, t = Math.round(Math.min(x.t, (Date.now() - row.start) / 1000 + 30)); store.endRun(b.data.run, id, { ...x, id: String(id), name: '', t, gold: Math.min(x.gold, plafondB(t)), bosses: 0, chests: 0, fresh: [], items: [], betes: undefined, maitre: undefined, contrats: undefined, faits: undefined, bat: 1 } as Result); return out(id); } // ni record, ni objets, ni bestiaire
    const x = b.data.r, real = (Date.now() - row.start) / 1000 + 30, t = Math.round(Math.min(x.t, real)), venges = store.venge(x.venges ?? [], [id], store.user(id)!.name, t); for (const v of venges) hub.tell(v.user, { t: 'profil' });
    // le bestiaire ne compte pas plus de monstres que la partie
    const max = plafondSolo(t, row.cran, x.mal); let reste = x.kills; const betes = Object.fromEntries(Object.entries(x.betes ?? {}).filter(([k]) => estBete(k)).map(([k, n]) => { const v = Math.min(n, reste); reste -= v; return [k, v]; })); const res: Result = { ...x, id: String(id), name: '', t, gold: Math.min(x.gold, max.or + venges.reduce((a, v) => a + v.or, 0)), items: [], betes, maitre: Math.min(x.maitre ?? 0, t < arriveeMaitre(row) ? 0 : 1 + Math.floor((t - arriveeMaitre(row)) / MAITRE_RETOUR)) };
    // un objet légendaire au plus par Maître battu, et seulement dans les crans élevés
    res.items = [...x.items.filter((i) => i.r === 3).slice(0, row.cran >= CRAN_LEGENDE ? res.maitre : 0), ...x.items.filter((i) => i.r < 3).slice(0, max.objets)] as Item[];
    store.endRun(b.data.run, id, res); if (x.killer !== 'abandon') store.enterre(id, b.data.run, row.region, res); return out(id);
  });

  // ---------- fluidité mesurée sur l'appareil, sans rien d'autre que sa famille et la taille de son écran
  on('POST', '/api/mesure', (id, q, r) => { const m = Mesure.safeParse(q.body); if (!m.success) return no(r, 'Mesure illisible.'); const d = m.data; db.prepare('INSERT INTO mesures(user,at,version,appareil,ecran,ips,lent,duree) VALUES(?,?,?,?,?,?,?,?)').run(id, Date.now(), VERSION, d.appareil, d.ecran, d.ips, d.lent, d.duree); return { ok: true }; });

  // ---------- amis
  on('GET', '/api/friends', (id) => ({ friends: (db.prepare('SELECT u.id, u.name, u.best, u.taverne, f.ok, f.a FROM friends f JOIN users u ON u.id = CASE WHEN f.a=? THEN f.b ELSE f.a END WHERE f.a=? OR f.b=? ORDER BY f.ok, u.name').all(id, id, id) as { id: number; name: string; best: number; taverne: number; ok: number; a: number }[]).map((f) => ({ id: f.id, name: f.name, best: f.best, taverne: f.ok ? f.taverne : 0, badges: f.ok ? store.badges(f.id) : [], ok: !!f.ok, asked: f.a === id, on: hub.online(f.id), room: f.ok ? hub.where(f.id) : null })) }));
  on('POST', '/api/friends', (id, q, r) => { const u = store.byName(String(B(q).name ?? '')); if (!u) return no(r, 'Aucun joueur avec ce pseudo.', 404); if (u.id === id) return no(r, 'C’est toi. Mais bien essayé.'); const inv = db.prepare('UPDATE friends SET ok=1 WHERE a=? AND b=?').run(u.id, id).changes; if (!inv && !db.prepare('SELECT 1 FROM friends WHERE a=? AND b=?').get(id, u.id)) db.prepare('INSERT INTO friends(a,b) VALUES(?,?)').run(id, u.id); hub.tell(u.id, { t: 'amis' }); return { ok: true }; });
  on('DELETE', '/api/friends/:f', (id, q) => { const f = Number(P(q).f); db.prepare('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)').run(id, f, f, id); hub.tell(f, { t: 'amis' }); return { ok: true }; });

  // ---------- échanges
  const list = (ids: number[]) => ids.map((i) => db.prepare('SELECT id,user,tpl,r,hero FROM items WHERE id=?').get(i) as ItemRow | undefined);
  on('GET', '/api/player/:n', (id, q, r) => { const u = store.byName(P(q).n); if (!u || u.id === id) return no(r, 'Aucun joueur avec ce pseudo.', 404); return { name: u.name, items: store.items(u.id).filter((i) => !i.hero).map(({ id: i, tpl, r: k }) => ({ id: i, tpl, r: k })) }; });
  on('GET', '/api/trades', (id) => ({ trades: (db.prepare("SELECT t.*, x.name an, y.name bn FROM trades t JOIN users x ON x.id=t.a JOIN users y ON y.id=t.b WHERE (t.a=? OR t.b=?) AND (t.state='attente' OR t.at>?) ORDER BY t.id DESC LIMIT 30").all(id, id, Date.now() - 3 * 864e5) as { id: number; a: number; an: string; bn: string; give: string; want: string; giveGold: number; wantGold: number; state: string }[]).map((t) => ({ id: t.id, mine: t.a === id, who: t.a === id ? t.bn : t.an, state: t.state, giveGold: t.giveGold, wantGold: t.wantGold, give: JSON.parse(t.give), want: JSON.parse(t.want) })) }));
  on('POST', '/api/trades', (id, q, r) => {
    const o = Offer.safeParse(q.body); if (!o.success) return no(r, 'Échange incomplet.'); const d = o.data, u = store.byName(d.to); if (!u || u.id === id) return no(r, 'Aucun joueur avec ce pseudo.', 404); if (!d.give.length && !d.want.length) return no(r, 'Choisis au moins un objet.');
    const g = list(d.give), w = list(d.want); if (g.some((i) => !i || i.user !== id || i.hero) || w.some((i) => !i || i.user !== u.id || i.hero)) return no(r, 'Un des objets n’est plus disponible.'); const me = store.user(id)!; if (me.role !== 'admin' && me.gold < d.giveGold) return no(r, 'Pas assez d’or.');
    if ((db.prepare("SELECT count(*) n FROM trades WHERE a=? AND state='attente'").get(id) as { n: number }).n >= 10) return no(r, 'Dix propositions en attente, c’est déjà un marché.'); const s = (l: (ItemRow | undefined)[]) => JSON.stringify(l.map((i) => ({ id: i!.id, tpl: i!.tpl, r: i!.r })));
    db.prepare('INSERT INTO trades(a,b,give,want,giveGold,wantGold,at) VALUES(?,?,?,?,?,?,?)').run(id, u.id, s(g), s(w), d.giveGold, d.wantGold, Date.now()); hub.tell(u.id, { t: 'echange', from: me.name }); return { ok: true };
  });
  on('POST', '/api/trades/:i/:act', (id, q, r) => {
    const t = db.prepare("SELECT * FROM trades WHERE id=? AND state='attente'").get(Number(P(q).i)) as { id: number; a: number; b: number; give: string; want: string; giveGold: number; wantGold: number } | undefined, act = P(q).act; if (!t || (t.a !== id && t.b !== id)) return no(r, 'Cet échange n’existe plus.', 404); const state = (s: string) => db.prepare('UPDATE trades SET state=?, at=? WHERE id=?').run(s, Date.now(), t.id), other = t.a === id ? t.b : t.a;
    if (act === 'refuser' && t.b === id) { state('refusé'); hub.tell(other, { t: 'amis' }); return out(id); } if (act === 'annuler' && t.a === id) { state('annulé'); hub.tell(other, { t: 'amis' }); return out(id); } if (act !== 'accepter' || t.b !== id) return no(r, 'Action impossible.');
    const G = JSON.parse(t.give) as { id: number }[], W = JSON.parse(t.want) as { id: number }[];
    const err = db.transaction((): string | null => { if (list(G.map((x) => x.id)).some((i) => !i || i.user !== t.a || i.hero) || list(W.map((x) => x.id)).some((i) => !i || i.user !== t.b || i.hero)) { state('caduc'); return 'Un des objets n’est plus disponible.'; } const net = t.giveGold - t.wantGold; if (net > 0 && !store.pay(t.a, net)) return 'L’autre joueur n’a plus assez d’or.'; if (net < 0 && !store.pay(t.b, -net)) return 'Pas assez d’or.'; if (net > 0) store.earn(t.b, net); if (net < 0) store.earn(t.a, -net); const mv = db.prepare('UPDATE items SET user=?, hero=NULL WHERE id=?'); for (const x of G) mv.run(t.b, x.id); for (const x of W) mv.run(t.a, x.id); state('accepté'); return null; })();
    if (err) return no(r, err); hub.tell(other, { t: 'profil', note: `${store.user(id)!.name} a accepté ton échange.` }); return out(id);
  });

  // ---------- administrateur
  on('POST', '/api/admin/unlock', (id) => { for (const h of HERO_IDS) store.unlock(id, h); db.prepare('UPDATE users SET slots=? WHERE id=?').run(MAX_SOLO, id); hub.refresh(id); return out(id); }, true);
  on('POST', '/api/admin/items', (id) => { for (let i = 0; i < 6; i++) store.give(id, { tpl: ITEMS[Math.floor(Math.random() * ITEMS.length)].id, r: (i % 3) as 0 }); return out(id); }, true);
  on('POST', '/api/admin/legendes', (id) => { const a = new Set(store.items(id).map((i) => i.tpl)); for (const l of LEGENDAIRES) if (!a.has(l.id)) store.give(id, { tpl: l.id, r: 3 }); return out(id); }, true);
  on('POST', '/api/admin/contrats', (id) => { for (const c of store.contrats(id)) db.prepare('UPDATE contrats SET n=? WHERE user=? AND place=?').run(contrat(c.id)!.but, id, c.place); return out(id); }, true);
  on('POST', '/api/admin/bestiaire', (id) => { for (const k of Object.keys(FICHES) as BeteId[]) db.prepare('INSERT INTO betes(user,mob,n) VALUES(?,?,?) ON CONFLICT(user,mob) DO UPDATE SET n=max(n,excluded.n)').run(id, k, sceauxDe(k)[Math.floor(Math.random() * 3)]); return out(id); }, true);
  on('GET', '/api/admin/users', () => ({ users: store.comptes().map((u) => { const w = hub.where(u.id); return { ...u, ouvert: !!u.ouvert, on: hub.online(u.id), play: hub.online(u.id) && !!w?.play, avec: w && w.n > 1 ? w.n - 1 : 0 }; }), jour: store.venus(0), semaine: store.venus(6), mois: store.venus(29), ...hub.stats() }), true);
  on('GET', '/api/admin/stats', (_id, q) => { const { jours, moi } = q.query as { jours?: string; moi?: string }; return stats(db, Math.max(0, Math.min(3650, Number(jours) || 0)), moi === '1'); }, true);
  on('GET', '/api/admin/joueur/:u', (_id, q, r) => { const u = store.user(Number(P(q).u)); return u ? { heros: store.heroes(u.id).map((h) => h.hero) } : no(r, 'Joueur inconnu.', 404); }, true);
  on('POST', '/api/admin/cadeau/:u', (id, q, r) => { const u = store.user(Number(P(q).u)), l = Offert.safeParse(q.body); if (!u) return no(r, 'Joueur inconnu.', 404); if (!l.success) return no(r, 'Ce cadeau n’existe pas.'); if (!store.offre(u.id, store.user(id)!.name, l.data)) return no(r, `${u.name} a déjà ce héros.`); hub.refresh(u.id); hub.tell(u.id, { t: 'profil' }); return { ok: true }; }, true);
  on('GET', '/api/admin/codes', () => ({ codes: store.codes() }), true);
  on('POST', '/api/admin/codes', (_id, q, r) => {
    const b = B(q), l = Offert.safeParse(b.lot), t = String(b.code ?? '').trim().replace(/\s+/g, ' ').toUpperCase(), k = cleCode(t), max = b.max === null ? null : z.number().int().min(1).max(10000).safeParse(b.max).data; if (!l.success) return no(r, 'Choisis un héros ou un objet.'); if (k.length < 5 || t.length > 30) return no(r, 'Un code fait au moins 5 lettres ou chiffres, et 30 caractères au plus.'); if (max === undefined) return no(r, 'Nombre d’utilisations inconnu.');
    return store.creeCode(t, l.data, max) ? { codes: store.codes() } : no(r, 'Ce code existe déjà.', 409);
  }, true);
  on('DELETE', '/api/admin/codes/:c', (_id, q) => { db.prepare('DELETE FROM codes WHERE id=?').run(Number(P(q).c)); return { codes: store.codes() }; }, true);
  on('POST', '/api/admin/link/:u', (_id, q, r) => { const u = store.user(Number(P(q).u)); if (!u) return no(r, 'Joueur inconnu.', 404); return { link: `${app.conf.url}/lien/${makeLink(db, u.id, 48)}` }; }, true);
}
