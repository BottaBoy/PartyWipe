// Base de données : un seul fichier SQLite, sauvegardé chaque nuit. Migrations numérotées, jamais modifiées après coup.
import type { Commencee } from './bilan';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LECONS, SUCCES_IDS, estSucces, merites, type Carriere, type SuccesId, BADGE_IDS, compteurs, estBadge, niveau, type BadgeId, VERSION, gainExp, niveauDe, ETAGES_MAX, HEROES, SIZE, TOMBE_MIN, TRAVAUX, duMoine, estBete, orTombe, parQui, prixDe, sceaux, travail, type BeteId, type Tombe, BASE_HEROES, FAITS, horsZone, REGION_IDS, ouvertes, type Faits, type RegionId, MAX_CRAN, MAX_SOLO, DECHIRER, HERO_IDS, ITEM, ITEMS, SLOT_COST, contrat, nouveau, type EtatContrat, type HeroId, type Item, type PlayerSetup, type Result, type Track, equipeDe } from '@pw/engine';
const MIGRATIONS = [`
CREATE TABLE users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, pass TEXT, role TEXT NOT NULL DEFAULT 'joueur', gold INTEGER NOT NULL DEFAULT 0, slots INTEGER NOT NULL DEFAULT 2, pity INTEGER NOT NULL DEFAULT 0, settings TEXT NOT NULL DEFAULT '{}', best INTEGER NOT NULL DEFAULT 0, runs INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0, bosses INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE sessions(hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE links(hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE heroes(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, hero TEXT NOT NULL, pv INTEGER NOT NULL DEFAULT 0, force INTEGER NOT NULL DEFAULT 0, cadence INTEGER NOT NULL DEFAULT 0, spent INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user, hero));
CREATE TABLE items(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, tpl TEXT NOT NULL, r INTEGER NOT NULL, hero TEXT, at INTEGER NOT NULL);
CREATE INDEX items_user ON items(user);
CREATE TABLE runs(id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, start INTEGER NOT NULL, done INTEGER, solo INTEGER NOT NULL, t INTEGER, lvl INTEGER, gold INTEGER, kills INTEGER, cause TEXT, team TEXT);
CREATE TABLE friends(a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, ok INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(a, b));
CREATE TABLE trades(id INTEGER PRIMARY KEY, a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, give TEXT NOT NULL, want TEXT NOT NULL, giveGold INTEGER NOT NULL, wantGold INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'attente', at INTEGER NOT NULL);
`, `
ALTER TABLE heroes ADD COLUMN epi INTEGER NOT NULL DEFAULT 0;
ALTER TABLE heroes ADD COLUMN tenue INTEGER NOT NULL DEFAULT 1;
CREATE TABLE contrats(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, place INTEGER NOT NULL, id TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, prec TEXT NOT NULL DEFAULT '', PRIMARY KEY(user, place));
`, `
ALTER TABLE users ADD COLUMN cran INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN maitres INTEGER NOT NULL DEFAULT 0;
ALTER TABLE runs ADD COLUMN cran INTEGER NOT NULL DEFAULT 0;
`, `
CREATE TABLE faits(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user, k));
INSERT INTO faits(user,k,n) SELECT user,'balourd',1 FROM heroes WHERE hero='automate';
CREATE TABLE visites(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, jour TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(user, jour));
INSERT OR IGNORE INTO visites(user,jour) SELECT user, date(start/1000,'unixepoch','localtime') FROM runs;
INSERT OR IGNORE INTO visites(user,jour) SELECT id, date(created/1000,'unixepoch','localtime') FROM users;
INSERT OR IGNORE INTO visites(user,jour) SELECT id, date(seen/1000,'unixepoch','localtime') FROM users;
`, `
ALTER TABLE users ADD COLUMN taverne INTEGER NOT NULL DEFAULT 0;
ALTER TABLE runs ADD COLUMN region TEXT NOT NULL DEFAULT 'plaine';
CREATE TABLE betes(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, mob TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, pris INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user, mob)) WITHOUT ROWID;
CREATE TABLE tombes(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, partie TEXT NOT NULL, region TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, t INTEGER NOT NULL, par TEXT NOT NULL, team TEXT NOT NULL, at INTEGER NOT NULL, vengeur TEXT, le INTEGER, vu INTEGER NOT NULL DEFAULT 0);
CREATE INDEX tombes_user ON tombes(user, vengeur);
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user, CASE hero WHEN 'bibliothecaire' THEN 'biblio' WHEN 'cuisiniere' THEN 'volcan' ELSE 'arachnides' END, 1 FROM heroes WHERE hero IN ('bibliothecaire','cuisiniere','mime');
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob IN ('noir','gardien','loup');
`, `
CREATE TABLE cadeaux(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, de TEXT NOT NULL, hero TEXT, tpl TEXT, r INTEGER, at INTEGER NOT NULL, vu INTEGER NOT NULL DEFAULT 0);
CREATE INDEX cadeaux_user ON cadeaux(user, vu);
CREATE TABLE codes(id INTEGER PRIMARY KEY, cle TEXT NOT NULL UNIQUE, texte TEXT NOT NULL, hero TEXT, tpl TEXT, r INTEGER, max INTEGER, n INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
CREATE TABLE codes_pris(code INTEGER NOT NULL REFERENCES codes ON DELETE CASCADE, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, at INTEGER NOT NULL, PRIMARY KEY(code, user)) WITHOUT ROWID;
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob IN ('escargot','coffre');
INSERT OR IGNORE INTO heroes(user,hero) SELECT id,'arcaniste' FROM users WHERE maitres > 0;
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob IN ('roiescargot','roilapin','dragon');
`, `
ALTER TABLE users ADD COLUMN mail TEXT;
ALTER TABLE users ADD COLUMN mail_ok INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN mail_neuf TEXT;
CREATE INDEX users_mail ON users(mail) WHERE mail IS NOT NULL;
CREATE TABLE mails(hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, adresse TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE envois(cle TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX envois_at ON envois(at);
ALTER TABLE runs ADD COLUMN killer TEXT;
ALTER TABLE runs ADD COLUMN bosses INTEGER;
ALTER TABLE runs ADD COLUMN maitre INTEGER;
ALTER TABLE runs ADD COLUMN mal TEXT;
ALTER TABLE runs ADD COLUMN bilan TEXT;
ALTER TABLE runs ADD COLUMN version TEXT;
CREATE INDEX runs_done ON runs(done);
CREATE TABLE mesures(id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, at INTEGER NOT NULL, version TEXT NOT NULL, appareil TEXT NOT NULL, ecran TEXT NOT NULL, ips REAL NOT NULL, lent REAL NOT NULL, duree INTEGER NOT NULL);
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob='moine';
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,'moine',1 FROM heroes WHERE hero='bibliothecaire';
`, `
CREATE TABLE cv(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, hero TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(user, hero)) WITHOUT ROWID;
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob='ombre';
`, `
ALTER TABLE heroes ADD COLUMN num INTEGER;
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob IN ('pigeon','gargouille','tombeau','manchot');
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,'visites',count(*) FROM visites GROUP BY user;
`, `
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,mob,n FROM betes WHERE mob IN ('lichen','garou','barriere','auteur','eteignoir','maitre');
`, `
CREATE TABLE badges(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, k TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, vu INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user, k, n)) WITHOUT ROWID;
INSERT OR IGNORE INTO faits(user,k,n) SELECT user,'mjp',sum(n) FROM faits WHERE k IN ('mjh','mjm','mjd') GROUP BY user;
INSERT INTO faits(user,k,n) SELECT user,'multi',count(*) FROM runs WHERE solo=0 AND done IS NOT NULL AND t>=60 GROUP BY user;
INSERT INTO faits(user,k,n) SELECT user,'multi',sum(n) FROM faits WHERE k IN ('mjm','mjd') GROUP BY user ON CONFLICT(user,k) DO UPDATE SET n=n+excluded.n;
`, `
ALTER TABLE heroes ADD COLUMN xp INTEGER NOT NULL DEFAULT 0;
UPDATE heroes SET xp=coalesce((SELECT sum(CAST(r.t/6.0 AS INTEGER)+coalesce(r.bosses,0)*20) FROM runs r WHERE r.user=heroes.user AND r.done IS NOT NULL AND r.t>=30 AND ','||r.team||',' LIKE '%,'||heroes.hero||',%'),0);
`, `
ALTER TABLE users ADD COLUMN muet INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN suspendu INTEGER NOT NULL DEFAULT 0;
CREATE TABLE blocages(qui INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, de INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, at INTEGER NOT NULL, PRIMARY KEY(qui, de)) WITHOUT ROWID;
CREATE INDEX blocages_de ON blocages(de);
CREATE TABLE signalements(id INTEGER PRIMARY KEY, qui INTEGER REFERENCES users ON DELETE SET NULL, de INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, raison TEXT NOT NULL, texte TEXT, causette TEXT, at INTEGER NOT NULL, clos INTEGER);
CREATE INDEX signalements_de ON signalements(de);
CREATE TABLE plantages(cle TEXT PRIMARY KEY, texte TEXT NOT NULL, pile TEXT NOT NULL, ou TEXT NOT NULL, appareil TEXT NOT NULL, nav TEXT NOT NULL, version TEXT NOT NULL, n INTEGER NOT NULL, premier INTEGER NOT NULL, dernier INTEGER NOT NULL, clos INTEGER) WITHOUT ROWID;
CREATE TABLE succes(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, k TEXT NOT NULL, at INTEGER NOT NULL, vu INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user, k)) WITHOUT ROWID;
ALTER TABLE runs ADD COLUMN hors INTEGER NOT NULL DEFAULT 0;
`];
export type Db = Database.Database;
/** La sixième place n'existe plus : qui l'avait achetée retrouve son or. Une fois rendue, il n'y a plus rien à rendre. */
export const SIXIEME = 2800;
/** `jusqua` : s'arrêter à une ancienne version de la base, pour les essais de mise à jour */
export function openDb(dir: string, jusqua = MIGRATIONS.length): Db {
  if (dir !== ':memory:') fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new Database(dir === ':memory:' ? dir : path.join(dir, 'party-wipe.db')); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON'); db.pragma('synchronous = NORMAL');
  const v = db.pragma('user_version', { simple: true }) as number;
  for (let i = v; i < jusqua; i++) db.transaction(() => { db.exec(MIGRATIONS[i]); db.pragma(`user_version = ${i + 1}`); })();
  if (jusqua) db.prepare("UPDATE users SET slots=?, gold=gold+CASE role WHEN 'admin' THEN 0 ELSE ? END WHERE slots>?").run(MAX_SOLO, SIXIEME, MAX_SOLO);
  return db;
}
export interface UserRow { id: number; name: string; key: string; pass: string | null; role: string; gold: number; slots: number; pity: number; settings: string; best: number; runs: number; kills: number; bosses: number; created: number; seen: number; /** Cran de difficulté le plus haut ouvert, et combien de fois le Maître a été battu */ cran: number; maitres: number; /** Travaux finis à la taverne */ taverne: number; /** Discussion coupée, compte suspendu : jusqu'à quand, 0 sinon */ muet: number; suspendu: number; /** Adresse e-mail facultative, confirmée ou non, et celle qui attend de la remplacer */ mail: string | null; mail_ok: number; mail_neuf: string | null }
export interface HeroRow { hero: HeroId; pv: number; force: number; cadence: number; spent: number; /** Héros épique, et sa tenue si elle est portée */ epi: number; tenue: number; /** Points d'expérience */ xp: number; /** Sire Bêta : le numéro de ce testeur */ num: number | null }
export interface ContratRow { place: 0 | 1 | 2; id: string; n: number; prec: string }
export interface TombeRow { id: number; user: number; partie: string; region: string; x: number; y: number; t: number; par: string; team: string; at: number; vengeur: string | null; nom: string }
/** Une tombe reste une semaine ; chacun n'en garde que quelques-unes */
const TOMBE_DUREE = 7 * 864e5, TOMBES_GARDEES = 5;
/** Ce qu'offre un cadeau ou un code secret : un héros, ou un objet et sa rareté */
export type Lot = { hero: HeroId } | { tpl: string; r: Item['r'] };
interface LotRow { hero: HeroId | null; tpl: string | null; r: number | null }
const lotDe = (l: LotRow): Lot => l.hero ? { hero: l.hero } : { tpl: l.tpl!, r: l.r as Item['r'] }, colonnes = (l: Lot): [string | null, string | null, number | null] => 'hero' in l ? [l.hero, null, null] : [null, l.tpl, l.r];
/** max : nombre d'utilisations, null pour illimité */
export interface CodeRow extends LotRow { id: number; cle: string; texte: string; max: number | null; n: number; at: number }
/** « Tartine-7K4 mq » et « TARTINE7K4MQ » sont le même code */
export const cleCode = (t: string) => nameKey(t).replace(/[^a-z0-9]/g, '');
export interface ItemRow { id: number; user: number; tpl: string; r: number; hero: HeroId | null }
export const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
export const token = () => crypto.randomBytes(32).toString('base64url');
/** Le jour à Paris, « 2026-12-26 », avec un décalage en jours */
export const jourParis = (decale = 0): string => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() + decale * 864e5);
export const nameKey = (n: string) => n.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export class Store {
  constructor(public db: Db) {}
  user = (id: number) => this.db.prepare('SELECT * FROM users WHERE id=?').get(id) as UserRow | undefined;
  byName = (n: string) => this.db.prepare('SELECT * FROM users WHERE key=?').get(nameKey(n)) as UserRow | undefined;
  heroes = (id: number) => this.db.prepare('SELECT hero,pv,force,cadence,spent,epi,tenue,num,xp FROM heroes WHERE user=?').all(id) as HeroRow[];
  items = (id: number) => this.db.prepare('SELECT id,user,tpl,r,hero FROM items WHERE user=? ORDER BY r DESC, id DESC').all(id) as ItemRow[];
  create(name: string, pass: string | null, role = 'joueur'): UserRow {
    const now = Date.now(); return this.db.transaction(() => { const id = Number(this.db.prepare('INSERT INTO users(name,key,pass,role,created,seen) VALUES(?,?,?,?,?,?)').run(name, nameKey(name), pass, role, now, now).lastInsertRowid); for (const h of role === 'admin' ? HERO_IDS : BASE_HEROES) this.unlock(id, h); if (role === 'admin') this.db.prepare('UPDATE users SET slots=? WHERE id=?').run(MAX_SOLO, id); return this.user(id)!; })();
  }
  /** Ce héros entre dans la taverne pour de bon. S'il avait laissé un CV, on n'en a plus besoin. */
  unlock = (id: number, h: HeroId): boolean => { this.db.prepare('DELETE FROM cv WHERE user=? AND hero=?').run(id, h); const neuf = this.db.prepare('INSERT OR IGNORE INTO heroes(user,hero) VALUES(?,?)').run(id, h).changes > 0; if (neuf && HEROES[h].offert) this.db.prepare("UPDATE heroes SET num=(SELECT coalesce(max(num),0)+1 FROM heroes WHERE hero=?) WHERE user=? AND hero=? AND (SELECT role FROM users WHERE id=user)!='admin'").run(h, id, h); return neuf; };
  // ---------- les CV : trouvés en jeu, embauchés à la taverne
  cv = (id: number): HeroId[] => (this.db.prepare('SELECT hero FROM cv WHERE user=? ORDER BY at, hero').all(id) as { hero: HeroId }[]).map((c) => c.hero).filter((h) => h in HEROES);
  /** Un CV de plus sur la pile. Faux : ce héros est déjà là, ou a déjà postulé. */
  postule = (id: number, h: HeroId): boolean => !this.db.prepare('SELECT 1 FROM heroes WHERE user=? AND hero=?').get(id, h) && this.db.prepare('INSERT OR IGNORE INTO cv(user,hero,at) VALUES(?,?,?)').run(id, h, Date.now()).changes > 0;
  /** Paie ce que le héros demande, puis l'installe à la taverne. Rend la raison du refus, ou rien. */
  embauche = (id: number, h: HeroId): string | null => this.db.transaction((): string | null => { if (!this.cv(id).includes(h)) return 'Ce CV n’est pas sur la pile.'; if (!this.pay(id, prixDe(h))) return 'Pas assez d’or.'; this.unlock(id, h); return null; })();
  /** Un administrateur a tous les héros. Appelé à chaque démarrage : ceux d'une nouvelle version arrivent donc tout seuls. */
  unlockAdmins = () => this.db.transaction(() => { for (const { id } of this.db.prepare("SELECT id FROM users WHERE role='admin'").all() as { id: number }[]) for (const h of HERO_IDS) this.unlock(id, h); })();
  give = (id: number, it: Item) => Number(this.db.prepare('INSERT INTO items(user,tpl,r,at) VALUES(?,?,?,?)').run(id, it.tpl, it.r, Date.now()).lastInsertRowid);
  // ---------- cadeaux et codes secrets
  /** Un héros ou un objet, donné pour de bon. Faux : ce héros est déjà là. */
  recoit = (id: number, l: Lot): boolean => 'hero' in l ? this.unlock(id, l.hero) : this.give(id, l) > 0;
  /** Le cadeau arrive tout de suite ; la fenêtre qui l'annonce attend le retour au salon */
  offre = (id: number, de: string, l: Lot): boolean => this.db.transaction(() => { if (!this.recoit(id, l)) return false; this.db.prepare('INSERT INTO cadeaux(user,de,hero,tpl,r,at) VALUES(?,?,?,?,?,?)').run(id, de, ...colonnes(l), Date.now()); return true; })();
  cadeaux = (id: number) => (this.db.prepare('SELECT id,de,hero,tpl,r FROM cadeaux WHERE user=? AND vu=0 ORDER BY id LIMIT 20').all(id) as ({ id: number; de: string } & LotRow)[]).map((c) => ({ id: c.id, de: c.de, lot: lotDe(c) }));
  codes = () => (this.db.prepare('SELECT * FROM codes ORDER BY id DESC').all() as CodeRow[]).map((c) => ({ id: c.id, texte: c.texte, lot: lotDe(c), max: c.max, n: c.n, at: c.at, qui: (this.db.prepare('SELECT u.name FROM codes_pris p JOIN users u ON u.id=p.user WHERE p.code=? ORDER BY p.at DESC LIMIT 12').all(c.id) as { name: string }[]).map((u) => u.name) }));
  /** Faux : ce code existe déjà */
  creeCode = (texte: string, l: Lot, max: number | null): boolean => this.db.prepare('INSERT OR IGNORE INTO codes(cle,texte,hero,tpl,r,max,at) VALUES(?,?,?,?,?,?,?)').run(cleCode(texte), texte, ...colonnes(l), max, Date.now()).changes > 0;
  /** Une fois par compte. Un code qui n'apporterait rien n'est pas consommé. Rend le lot, ou la raison du refus. */
  utilise = (id: number, texte: string): Lot | string => this.db.transaction((): Lot | string => {
    const c = this.db.prepare('SELECT * FROM codes WHERE cle=?').get(cleCode(texte)) as CodeRow | undefined; if (!c) return 'Ce code n’ouvre rien. Relis-le, une lettre à la fois.';
    if (this.db.prepare('SELECT 1 FROM codes_pris WHERE code=? AND user=?').get(c.id, id)) return 'Tu as déjà utilisé ce code.'; if (c.max !== null && c.n >= c.max) return 'Ce code a déjà servi. Quelqu’un a couru plus vite.';
    const l = lotDe(c); if (!this.recoit(id, l)) return `${HEROES[c.hero!].nom} est déjà dans ta taverne. Le code n’est pas perdu : donne-le à quelqu’un.`;
    this.db.prepare('UPDATE codes SET n=n+1 WHERE id=?').run(c.id); this.db.prepare('INSERT INTO codes_pris(code,user,at) VALUES(?,?,?)').run(c.id, id, Date.now()); return l;
  })();
  profile(id: number) {
    const u = this.user(id)!; let settings: Record<string, unknown> = {}; try { settings = JSON.parse(u.settings); } catch { /* réglages illisibles : valeurs de départ */ }
    return { id: u.id, name: u.name, admin: u.role === 'admin', mail: u.mail, mailOk: !!u.mail_ok, mailNeuf: u.mail_neuf, gold: u.gold, slots: u.slots, nextSlot: u.slots < MAX_SOLO ? SLOT_COST[u.slots] : null, settings, best: u.best, pity: u.pity, runs: u.runs, kills: u.kills, bosses: u.bosses, cran: this.cran(u), maitres: u.maitres, taverne: u.taverne, betes: Object.fromEntries(this.betes(id).map((b) => [b.mob, [b.n, b.pris]])) as Partial<Record<BeteId, [number, number]>>, vengeances: this.vengeances(id), cadeaux: this.cadeaux(id), zones: this.zones(id), faits: this.faits(id), cv: this.cv(id), heroes: Object.fromEntries(this.heroes(id).map((h) => [h.hero, { pv: h.pv, force: h.force, cadence: h.cadence, spent: h.spent, xp: h.xp, epi: !!h.epi, tenue: !!h.tenue, ...(h.num ? { num: h.num } : {}) }])), succes: this.succes(id), succesNeufs: this.succesNeufs(id), aLire: u.role === 'admin' ? (this.db.prepare('SELECT count(*) n FROM signalements WHERE clos IS NULL').get() as { n: number }).n : undefined, badges: this.badges(id), badgesNeufs: this.badgesNeufs(id), contrats: this.contrats(id).map((c) => ({ id: c.id, n: c.n })), items: this.items(id).map(({ id: i, tpl, r, hero }) => ({ id: i, tpl, r, hero })), trades: (this.db.prepare("SELECT count(*) n FROM trades WHERE b=? AND state='attente'").get(id) as { n: number }).n + (this.db.prepare('SELECT count(*) n FROM friends WHERE b=? AND ok=0').get(id) as { n: number }).n };
  }
  /** Compteurs gardés d'une partie à l'autre */
  faits = (id: number): Faits => Object.fromEntries((this.db.prepare('SELECT k,n FROM faits WHERE user=?').all(id) as { k: string; n: number }[]).map((x) => [x.k, x.n]));
  /** Régions où ce joueur peut partir. L'administrateur va partout. */
  zones = (id: number): RegionId[] => { const u = this.user(id); return !u ? ['plaine'] : u.role === 'admin' ? [...REGION_IDS] : ouvertes(u.best, this.faits(id)); };
  // ---------- badges
  /** Donne les badges que ce compte vient de mériter. Un niveau gagné n'est jamais repris. */
  decore(id: number): void { const u = this.user(id); if (!u) return; const c = compteurs(this.faits(id), Math.min(MAX_CRAN, u.cran)), a = this.db.prepare('INSERT OR IGNORE INTO badges(user,k,n,at) VALUES(?,?,?,?)'); for (const k of BADGE_IDS) for (let n = niveau(k, c[k]); n > 0; n--) a.run(id, k, n, Date.now()); }
  /** Au démarrage : les badges mérités avant qu'ils n'existent */
  decoreTous = () => this.db.transaction(() => { for (const { id } of this.db.prepare('SELECT id FROM users').all() as { id: number }[]) this.decore(id); })();
  /** Le plus haut niveau de chaque badge */
  badges = (id: number): [BadgeId, number][] => (this.db.prepare('SELECT k, max(n) n FROM badges WHERE user=? GROUP BY k').all(id) as { k: string; n: number }[]).filter((b): b is { k: BadgeId; n: number } => estBadge(b.k)).sort((a, b) => BADGE_IDS.indexOf(a.k) - BADGE_IDS.indexOf(b.k)).map((b) => [b.k, b.n]);
  /** Ceux qu'il n'a pas encore vus : un par sorte, le plus haut */
  badgesNeufs = (id: number): [BadgeId, number][] => (this.db.prepare('SELECT k, max(n) n FROM badges WHERE user=? AND vu=0 GROUP BY k').all(id) as { k: string; n: number }[]).filter((b): b is { k: BadgeId; n: number } => estBadge(b.k)).map((b) => [b.k, b.n]);
  // ---------- succès
  /** Ce compte en quelques nombres. L'administrateur a tout reçu d'un coup : ses héros et ses places ne disent rien de lui. */
  carriere(id: number): Carriere {
    const u = this.user(id)!, h = this.heroes(id), n = (q: string) => (this.db.prepare(q).get(id) as { n: number }).n; let lecon = false; try { lecon = (JSON.parse(u.settings) as { tuto?: number }).tuto! >= LECONS.length; } catch { /* réglages illisibles */ }
    return { parties: u.runs, record: u.best, ennemis: u.kills, boss: u.bosses, maitres: u.maitres, cran: u.cran, taverne: u.taverne, faits: this.faits(id), especes: this.betes(id).filter((b) => b.n > 0).length, heros: h.filter((x) => !HEROES[x.hero]?.offert).length, niveau: Math.max(1, ...h.map((x) => niveauDe(x.xp))), epiques: h.filter((x) => x.epi).length, legendes: n("SELECT count(*) n FROM items WHERE user=? AND r=3"), zones: this.zones(id).length, amis: 0, batailles: n("SELECT count(*) n FROM runs WHERE user=? AND region='bataille' AND done IS NOT NULL AND t>=60"), lecon };
  }
  /** Donne les succès mérités depuis la dernière fois, et rend ceux du compte */
  succes(id: number): SuccesId[] {
    const la = (this.db.prepare('SELECT k FROM succes WHERE user=? ORDER BY at, k').all(id) as { k: string }[]).map((x) => x.k).filter(estSucces); if (la.length === SUCCES_IDS.length || this.user(id)!.role === 'admin') return la; const neufs = merites(this.carriere(id)).filter((k) => !la.includes(k)), a = this.db.prepare('INSERT OR IGNORE INTO succes(user,k,at) VALUES(?,?,?)'); for (const k of neufs) a.run(id, k, Date.now()); return [...la, ...neufs];
  }
  succesNeufs = (id: number): SuccesId[] => (this.db.prepare('SELECT k FROM succes WHERE user=? AND vu=0 ORDER BY at, k').all(id) as { k: string }[]).map((x) => x.k).filter(estSucces);
  /** Une visite de plus aujourd'hui */
  visite = (id: number) => { this.db.prepare('UPDATE users SET seen=? WHERE id=?').run(Date.now(), id); this.db.prepare('INSERT INTO visites(user,jour) VALUES(?,?) ON CONFLICT(user,jour) DO UPDATE SET n=n+1').run(id, jourParis()); this.db.prepare("INSERT INTO faits(user,k,n) SELECT ?,'visites',count(*) FROM visites WHERE user=? ON CONFLICT(user,k) DO UPDATE SET n=max(n,excluded.n)").run(id, id); };
  /** Tous les comptes, pour l'administrateur : qui est venu, quand, et combien de temps */
  comptes = () => this.db.prepare(`SELECT u.id, u.name, u.role, u.muet, u.suspendu, u.best, u.runs, u.seen, u.created, u.gold, u.pass IS NOT NULL ouvert, (SELECT count(*) FROM visites v WHERE v.user=u.id) jours, (SELECT coalesce(sum(t),0) FROM runs r WHERE r.user=u.id AND r.done IS NOT NULL) temps, (SELECT count(*) FROM runs r WHERE r.user=u.id AND r.solo=0) multi, (SELECT count(*) FROM heroes h WHERE h.user=u.id) heros FROM users u ORDER BY u.seen DESC LIMIT 2000`).all() as { id: number; name: string; role: string; muet: number; suspendu: number; best: number; runs: number; seen: number; created: number; gold: number; ouvert: number; jours: number; temps: number; multi: number; heros: number }[];
  /** Joueurs différents venus depuis tant de jours (0 : aujourd'hui) */
  venus = (jours: number) => (this.db.prepare('SELECT count(DISTINCT user) n FROM visites WHERE jour>=?').get(jourParis(-jours)) as { n: number }).n;
  /** Cran le plus haut que ce joueur peut choisir */
  cran = (u: UserRow | undefined): number => !u ? 0 : u.role === 'admin' ? MAX_CRAN : Math.min(MAX_CRAN, u.cran);
  /** Équipe prête à jouer : améliorations de la taverne et objets portés */
  setup(id: number, team: HeroId[]): PlayerSetup {
    const u = this.user(id)!, own = new Map(this.heroes(id).map((h) => [h.hero, h])), items = this.items(id);
    return equipeDe({ id, name: u.name, heroes: Object.fromEntries([...own].map(([h, r]) => [h, { ...r, epi: !!r.epi, tenue: !!r.tenue }])), items, cv: this.cv(id), pity: u.pity, taverne: u.taverne, zones: this.zones(id), faits: this.faits(id), contrats: this.contrats(id) }, team);
  }
  /** Les trois contrats du tavernier : un facile, un moyen, un dur. Ceux qui manquent, ou qu'une version a retirés, sont écrits ici. */
  contrats(id: number): ContratRow[] {
    const zones = this.zones(id), lire = () => this.db.prepare('SELECT place,id,n,prec FROM contrats WHERE user=? ORDER BY place').all(id) as ContratRow[]; const l = lire().filter((c) => contrat(c.id) && !horsZone(c.id, zones)); if (l.length === 3) return l;
    for (const p of [0, 1, 2] as const) if (!l.some((c) => c.place === p)) this.ecris(id, p); return lire();
  }
  private ecris(id: number, place: 0 | 1 | 2, prec = ''): void {
    const u = this.user(id)!, h = this.heroes(id), vus = (this.db.prepare('SELECT id FROM contrats WHERE user=?').all(id) as { id: string }[]).map((c) => c.id);
    const code = nouveau(place, { heros: h.map((x) => x.hero), epiques: h.filter((x) => x.epi).map((x) => x.hero), record: u.best, sauf: [...vus, prec], zones: this.zones(id) });
    this.db.prepare('INSERT INTO contrats(user,place,id,n,prec) VALUES(?,?,?,0,?) ON CONFLICT(user,place) DO UPDATE SET id=excluded.id, n=0, prec=excluded.prec').run(id, place, code, prec);
  }
  /** Touche la prime d'un contrat rempli, puis en écrit un autre */
  prime(id: number, place: number): { or: number; objet: Item | null; hero: HeroId | null } | null {
    return this.db.transaction(() => {
      const row = this.contrats(id).find((c) => c.place === place), c = row && contrat(row.id); if (!row || !c || row.n < c.but) return null;
      const objet: Item | null = c.objet !== undefined ? { tpl: ITEMS[Math.floor(Math.random() * ITEMS.length)].id, r: c.objet } : null; this.earn(id, c.or); if (objet) this.give(id, objet);
      if (c.hero) this.db.prepare('UPDATE heroes SET epi=1, tenue=1 WHERE user=? AND hero=?').run(id, c.hero);
      this.ecris(id, row.place, row.id); return { or: c.or, objet, hero: c.hero ?? null };
    })();
  }
  /** Déchire un contrat contre un peu d'or */
  dechire(id: number, place: number): string | null {
    return this.db.transaction(() => { const row = this.contrats(id).find((c) => c.place === place), c = row && contrat(row.id); if (!row || !c) return 'Ce contrat n’existe plus.'; if (row.n >= c.but) return 'Ce contrat est rempli. Touche ta prime !'; if (!this.pay(id, DECHIRER[row.place])) return 'Pas assez d’or.'; this.ecris(id, row.place, row.id); return null; })();
  }
  // ---------- bestiaire du moine
  betes = (id: number) => (this.db.prepare('SELECT mob,n,pris FROM betes WHERE user=?').all(id) as { mob: string; n: number; pris: number }[]).filter((b) => estBete(b.mob));
  /** Le moine paie tous les sceaux gagnés */
  encaisse(id: number): number {
    return this.db.transaction(() => { let or = 0; const paye = this.db.prepare('UPDATE betes SET pris=? WHERE user=? AND mob=?'); for (const b of this.betes(id)) { const k = b.mob as BeteId, d = duMoine(k, b.n, b.pris); if (d) { or += d; paye.run(sceaux(k, b.n), id, b.mob); } } if (or) this.earn(id, or); return or; })();
  }
  // ---------- taverne à rebâtir
  batir(id: number): string | null {
    return this.db.transaction(() => { const n = this.user(id)!.taverne; if (n >= TRAVAUX.length + ETAGES_MAX) return 'La tour touche les nuages. Le maçon a le vertige.'; if (!this.pay(id, travail(n).or)) return 'Pas assez d’or.'; this.db.prepare('UPDATE users SET taverne=taverne+1 WHERE id=?').run(id); return null; })();
  }
  // ---------- tombes des amis
  /** Une défaite laisse une tombe, que les amis pourront venger. Pas une victoire. */
  enterre(id: number, partie: string, region: string, r: Result): void {
    if (r.killer === 'bravo' || !r.ou || r.t < TOMBE_MIN || !r.team.length) return; const n = (v: number) => Math.max(0, Math.min(SIZE, Math.round(v)));
    this.db.prepare('INSERT INTO tombes(user,partie,region,x,y,t,par,team,at) VALUES(?,?,?,?,?,?,?,?,?)').run(id, partie, region, n(r.ou[0]), n(r.ou[1]), r.t, r.killer === 'froid' ? 'bonhomme' : parQui(r.killer) === 'quelque chose' ? 'escargot' : r.killer, r.team.join(','), Date.now());
    this.db.prepare('DELETE FROM tombes WHERE user=? AND vengeur IS NULL AND id NOT IN (SELECT id FROM tombes WHERE user=? AND vengeur IS NULL ORDER BY id DESC LIMIT ?)').run(id, id, TOMBES_GARDEES); this.db.prepare('DELETE FROM tombes WHERE at<? AND (vengeur IS NULL OR vu=1)').run(Date.now() - TOMBE_DUREE);
  }
  /** Trois tombes au plus pour ces joueurs : des amis absents, dans cette région, une seule par ami et par partie. D'abord celles qu'ils ont une chance d'atteindre. */
  tombes(ids: number[], region: string): Tombe[] {
    if (!ids.length) return []; const q = ids.map(() => '?').join(','), best = Math.max(...ids.map((i) => this.user(i)?.best ?? 0)) + 45;
    const l = this.db.prepare(`SELECT t.*, u.name nom FROM tombes t JOIN users u ON u.id=t.user WHERE t.vengeur IS NULL AND t.region=? AND t.at>? AND t.user NOT IN (${q}) AND EXISTS (SELECT 1 FROM friends f WHERE f.ok=1 AND ((f.a=t.user AND f.b IN (${q})) OR (f.b=t.user AND f.a IN (${q})))) ORDER BY (t.t>?), t.id DESC`).all(region, Date.now() - TOMBE_DUREE, ...ids, ...ids, ...ids, best) as TombeRow[];
    const vus = new Set<string>(), out: Tombe[] = []; for (const t of l) { if (out.length >= 3) break; if (vus.has(`u${t.user}`) || vus.has(t.partie)) continue; vus.add(`u${t.user}`).add(t.partie); out.push({ id: t.id, nom: t.nom, t: t.t, x: t.x, y: t.y, par: t.par, team: t.team.split(',').filter((h): h is HeroId => h in HEROES) }); } return out;
  }
  /** Fantômes vaincus : l'ami est payé, ses compagnons de la même partie aussi. Renvoie qui prévenir. `t` : durée de la partie qui venge. */
  venge(ids: number[], par: number[], noms: string, t: number): { user: number; or: number }[] {
    return this.db.transaction(() => {
      const out: { user: number; or: number }[] = []; for (const i of [...new Set(ids)].slice(0, 3)) {
        const q = this.db.prepare('SELECT * FROM tombes WHERE id=? AND vengeur IS NULL').get(i) as TombeRow | undefined; if (!q || par.includes(q.user) || q.t > t + 1 || !par.some((p) => this.db.prepare('SELECT 1 FROM friends WHERE ok=1 AND ((a=? AND b=?) OR (a=? AND b=?))').get(p, q.user, q.user, p))) continue;
        for (const o of this.db.prepare('SELECT * FROM tombes WHERE partie=? AND vengeur IS NULL').all(q.partie) as TombeRow[]) { if (par.includes(o.user)) continue; const or = orTombe(o.t); this.db.prepare('UPDATE tombes SET vengeur=?, le=? WHERE id=?').run(noms.slice(0, 80), Date.now(), o.id); this.earn(o.user, or); out.push({ user: o.user, or }); }
      } return out;
    })();
  }
  /** Vengeances que ce joueur n'a pas encore vues */
  vengeances = (id: number) => (this.db.prepare('SELECT id,vengeur,t,par,team FROM tombes WHERE user=? AND vengeur IS NOT NULL AND vu=0 ORDER BY le').all(id) as TombeRow[]).map((q) => ({ id: q.id, qui: q.vengeur!, t: q.t, par: q.par, team: q.team.split(',') as HeroId[], or: orTombe(q.t) }));
  /** Paie l'or, ou refuse. L'administrateur a de l'or sans limite. */
  pay(id: number, n: number): boolean { const u = this.user(id)!; if (u.role === 'admin') return true; return this.db.prepare('UPDATE users SET gold=gold-? WHERE id=? AND gold>=?').run(n, id, n).changes > 0; }
  earn = (id: number, n: number) => this.db.prepare('UPDATE users SET gold=gold+? WHERE id=?').run(n, id);
  run = (run: string) => this.db.prepare('SELECT start,cran,region FROM runs WHERE id=?').get(run) as { start: number; cran: number; region: string } | undefined;
  /** Une partie jouée sans réseau, écrite après coup. Son début : quand l'appareil le dit, mais jamais avant la fin de la précédente ni avant le compte. */
  startHors(id: number, run: string, il: number, cran: number, region: string): Commencee {
    const now = Date.now(), f = (this.db.prepare('SELECT max(start+coalesce(t,0)*1000) f FROM runs WHERE user=? AND hors=1').get(id) as { f: number | null }).f ?? 0, start = Math.min(now, Math.max(now - il, f, this.user(id)!.created, now - 60 * 864e5));
    this.db.prepare('INSERT INTO runs(id,user,start,solo,cran,region,hors) VALUES(?,?,?,1,?,?,1)').run(run, id, start, cran, region); return { start, cran, region };
  }
  startRun(id: number, solo: boolean, cran = 0, region = 'plaine'): string { const run = token().slice(0, 22); this.db.prepare('INSERT INTO runs(id,user,start,solo,cran,region) VALUES(?,?,?,?,?,?)').run(run, id, Date.now(), solo ? 1 : 0, cran, region); return run; }
  /** « Contre le Maître » : une victoire de plus (mjh avec ses héros, mjm derrière le paravent), une défaite du Maître (mjd), et l'or de celui qui tenait l'encrier */
  compte(id: number, k: 'mjh' | 'mjm' | 'mjd' | 'mjp' | 'multi'): void { this.db.prepare('INSERT INTO faits(user,k,n) VALUES(?,?,1) ON CONFLICT(user,k) DO UPDATE SET n=n+1').run(id, k); }
  pourboire(id: number, or: number): void { this.db.prepare('UPDATE users SET gold=gold+?, seen=? WHERE id=?').run(Math.max(0, Math.round(or)), Date.now(), id); }
  /** Fin de partie : or, héros trouvés, objets, records. Une partie ne se compte qu'une fois. */
  endRun(run: string, id: number, r: Result): Result | null {
    return this.db.transaction(() => {
      const row = this.db.prepare('SELECT * FROM runs WHERE id=? AND user=? AND done IS NULL').get(run, id) as { start: number; cran: number } | undefined; if (!row) return null;
      this.db.prepare('UPDATE runs SET done=?,t=?,lvl=?,gold=?,kills=?,cause=?,team=?,killer=?,bosses=?,maitre=?,mal=?,bilan=?,version=? WHERE id=?').run(Date.now(), r.t, r.lvl, r.gold, r.kills, r.cause.slice(0, 200), r.team.join(','), r.killer, r.bosses, r.maitre ?? 0, r.mal ?? null, r.bilan?.length ? JSON.stringify(r.bilan.map((b) => [b.d, b.s, b.p])) : null, VERSION, run);
      this.db.prepare('UPDATE users SET gold=gold+?, pity=?, best=max(best,?), runs=runs+1, kills=kills+?, bosses=bosses+?, seen=? WHERE id=?').run(r.gold, r.pity, r.mj || r.bat ? 0 : r.t, r.kills, r.bosses, Date.now(), id);
      if (r.maitre) this.db.prepare('UPDATE users SET cran=max(cran,?), maitres=maitres+? WHERE id=?').run(Math.min(MAX_CRAN, row.cran + 1), r.maitre, id); // le Maître battu ouvre le cran suivant
      const apprend = this.db.prepare('UPDATE heroes SET xp=xp+? WHERE user=? AND hero=?'), exp = gainExp(r.t, r.bosses); if (exp) for (const h of new Set(r.team)) apprend.run(exp, id, h); // chaque héros emmené apprend
      const garde = this.db.prepare('INSERT INTO faits(user,k,n) VALUES(?,?,?) ON CONFLICT(user,k) DO UPDATE SET n=max(n,excluded.n)'); for (const [k, n] of Object.entries(r.faits ?? {})) if (FAITS.includes(k)) garde.run(id, k, Math.floor(n)); this.visite(id);
      const fresh = r.fresh.filter((h) => this.postule(id, h)); for (const it of r.items) this.give(id, it);
      const av = this.db.prepare('UPDATE contrats SET n=max(n,?) WHERE user=? AND id=?'); for (const e of r.contrats ?? []) { const c = contrat(e.id); if (c) av.run(Math.min(c.but, Math.floor(e.n)), id, e.id); } this.decore(id); const bete = this.db.prepare('INSERT INTO betes(user,mob,n) VALUES(?,?,?) ON CONFLICT(user,mob) DO UPDATE SET n=n+excluded.n'); for (const [k, n] of Object.entries(r.betes ?? {})) if (estBete(k) && n! > 0) bete.run(id, k, Math.floor(n!)); return { ...r, fresh };
    })();
  }
}

