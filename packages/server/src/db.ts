// Base de données : un seul fichier SQLite, sauvegardé chaque nuit. Migrations numérotées, jamais modifiées après coup.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BASE_HEROES, FAITS, REGION_IDS, ouvertes, type Faits, type RegionId, MAX_CRAN, DECHIRER, HERO_IDS, ITEM, ITEMS, SLOT_COST, contrat, nouveau, type EtatContrat, type HeroId, type Item, type PlayerSetup, type Result, type Track } from '@pw/engine';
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
`];
export type Db = Database.Database;
export function openDb(dir: string): Db {
  if (dir !== ':memory:') fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new Database(dir === ':memory:' ? dir : path.join(dir, 'party-wipe.db')); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON'); db.pragma('synchronous = NORMAL');
  const v = db.pragma('user_version', { simple: true }) as number;
  for (let i = v; i < MIGRATIONS.length; i++) db.transaction(() => { db.exec(MIGRATIONS[i]); db.pragma(`user_version = ${i + 1}`); })();
  return db;
}
export interface UserRow { id: number; name: string; key: string; pass: string | null; role: string; gold: number; slots: number; pity: number; settings: string; best: number; runs: number; kills: number; bosses: number; created: number; seen: number; /** Cran de difficulté le plus haut ouvert, et combien de fois le Maître a été battu */ cran: number; maitres: number }
export interface HeroRow { hero: HeroId; pv: number; force: number; cadence: number; spent: number; /** Héros épique, et sa tenue si elle est portée */ epi: number; tenue: number }
export interface ContratRow { place: 0 | 1 | 2; id: string; n: number; prec: string }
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
  heroes = (id: number) => this.db.prepare('SELECT hero,pv,force,cadence,spent,epi,tenue FROM heroes WHERE user=?').all(id) as HeroRow[];
  items = (id: number) => this.db.prepare('SELECT id,user,tpl,r,hero FROM items WHERE user=? ORDER BY r DESC, id DESC').all(id) as ItemRow[];
  create(name: string, pass: string | null, role = 'joueur'): UserRow {
    const now = Date.now(); return this.db.transaction(() => { const id = Number(this.db.prepare('INSERT INTO users(name,key,pass,role,created,seen) VALUES(?,?,?,?,?,?)').run(name, nameKey(name), pass, role, now, now).lastInsertRowid); for (const h of role === 'admin' ? HERO_IDS : BASE_HEROES) this.unlock(id, h); if (role === 'admin') this.db.prepare('UPDATE users SET slots=6 WHERE id=?').run(id); return this.user(id)!; })();
  }
  unlock = (id: number, h: HeroId) => this.db.prepare('INSERT OR IGNORE INTO heroes(user,hero) VALUES(?,?)').run(id, h).changes > 0;
  /** Un administrateur a tous les héros. Appelé à chaque démarrage : ceux d'une nouvelle version arrivent donc tout seuls. */
  unlockAdmins = () => this.db.transaction(() => { for (const { id } of this.db.prepare("SELECT id FROM users WHERE role='admin'").all() as { id: number }[]) for (const h of HERO_IDS) this.unlock(id, h); })();
  give = (id: number, it: Item) => Number(this.db.prepare('INSERT INTO items(user,tpl,r,at) VALUES(?,?,?,?)').run(id, it.tpl, it.r, Date.now()).lastInsertRowid);
  profile(id: number) {
    const u = this.user(id)!; let settings: Record<string, unknown> = {}; try { settings = JSON.parse(u.settings); } catch { /* réglages illisibles : valeurs de départ */ }
    return { id: u.id, name: u.name, admin: u.role === 'admin', gold: u.gold, slots: u.slots, nextSlot: u.slots < 6 ? SLOT_COST[u.slots] : null, settings, best: u.best, runs: u.runs, kills: u.kills, bosses: u.bosses, cran: this.cran(u), maitres: u.maitres, zones: this.zones(id), faits: this.faits(id), heroes: Object.fromEntries(this.heroes(id).map((h) => [h.hero, { pv: h.pv, force: h.force, cadence: h.cadence, spent: h.spent, epi: !!h.epi, tenue: !!h.tenue }])), contrats: this.contrats(id).map((c) => ({ id: c.id, n: c.n })), items: this.items(id).map(({ id: i, tpl, r, hero }) => ({ id: i, tpl, r, hero })), trades: (this.db.prepare("SELECT count(*) n FROM trades WHERE b=? AND state='attente'").get(id) as { n: number }).n + (this.db.prepare('SELECT count(*) n FROM friends WHERE b=? AND ok=0').get(id) as { n: number }).n };
  }
  /** Compteurs gardés d'une partie à l'autre */
  faits = (id: number): Faits => Object.fromEntries((this.db.prepare('SELECT k,n FROM faits WHERE user=?').all(id) as { k: string; n: number }[]).map((x) => [x.k, x.n]));
  /** Régions où ce joueur peut partir. L'administrateur va partout. */
  zones = (id: number): RegionId[] => { const u = this.user(id); return !u ? ['plaine'] : u.role === 'admin' ? [...REGION_IDS] : ouvertes(u.best, this.faits(id)); };
  /** Une visite de plus aujourd'hui */
  visite = (id: number) => { this.db.prepare('UPDATE users SET seen=? WHERE id=?').run(Date.now(), id); this.db.prepare('INSERT INTO visites(user,jour) VALUES(?,?) ON CONFLICT(user,jour) DO UPDATE SET n=n+1').run(id, jourParis()); };
  /** Tous les comptes, pour l'administrateur : qui est venu, quand, et combien de temps */
  comptes = () => this.db.prepare(`SELECT u.id, u.name, u.role, u.best, u.runs, u.seen, u.created, u.gold, u.pass IS NOT NULL ouvert, (SELECT count(*) FROM visites v WHERE v.user=u.id) jours, (SELECT coalesce(sum(t),0) FROM runs r WHERE r.user=u.id AND r.done IS NOT NULL) temps, (SELECT count(*) FROM runs r WHERE r.user=u.id AND r.solo=0) multi, (SELECT count(*) FROM heroes h WHERE h.user=u.id) heros FROM users u ORDER BY u.seen DESC LIMIT 2000`).all() as { id: number; name: string; role: string; best: number; runs: number; seen: number; created: number; gold: number; ouvert: number; jours: number; temps: number; multi: number; heros: number }[];
  /** Joueurs différents venus depuis tant de jours (0 : aujourd'hui) */
  venus = (jours: number) => (this.db.prepare('SELECT count(DISTINCT user) n FROM visites WHERE jour>=?').get(jourParis(-jours)) as { n: number }).n;
  /** Cran le plus haut que ce joueur peut choisir */
  cran = (u: UserRow | undefined): number => !u ? 0 : u.role === 'admin' ? MAX_CRAN : Math.min(MAX_CRAN, u.cran);
  /** Équipe prête à jouer : améliorations de la taverne et objets portés */
  setup(id: number, team: HeroId[]): PlayerSetup {
    const u = this.user(id)!, own = new Map(this.heroes(id).map((h) => [h.hero, h])), items = this.items(id);
    return { id: String(id), name: u.name, owned: [...own.keys()], pity: u.pity, leg: items.flatMap((i) => ITEM[i.tpl]?.pour ?? []), zones: this.zones(id), faits: this.faits(id), contrats: this.contrats(id).map((c): EtatContrat => ({ id: c.id, n: c.n })), heroes: team.filter((h) => own.has(h)).map((h) => { const r = own.get(h)!; return { id: h, up: { pv: r.pv, force: r.force, cadence: r.cadence } as Record<Track, number>, items: items.filter((i) => i.hero === h).map((i) => ({ tpl: i.tpl, r: i.r })), ...(r.epi ? { epi: true, tenue: !!r.tenue } : {}) }; }) };
  }
  /** Les trois contrats du tavernier : un facile, un moyen, un dur. Ceux qui manquent, ou qu'une version a retirés, sont écrits ici. */
  contrats(id: number): ContratRow[] {
    const lire = () => this.db.prepare('SELECT place,id,n,prec FROM contrats WHERE user=? ORDER BY place').all(id) as ContratRow[]; const l = lire().filter((c) => contrat(c.id)); if (l.length === 3) return l;
    for (const p of [0, 1, 2] as const) if (!l.some((c) => c.place === p)) this.ecris(id, p); return lire();
  }
  private ecris(id: number, place: 0 | 1 | 2, prec = ''): void {
    const u = this.user(id)!, h = this.heroes(id), vus = (this.db.prepare('SELECT id FROM contrats WHERE user=?').all(id) as { id: string }[]).map((c) => c.id);
    const code = nouveau(place, { heros: h.map((x) => x.hero), epiques: h.filter((x) => x.epi).map((x) => x.hero), record: u.best, sauf: [...vus, prec] });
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
  /** Paie l'or, ou refuse. L'administrateur a de l'or sans limite. */
  pay(id: number, n: number): boolean { const u = this.user(id)!; if (u.role === 'admin') return true; return this.db.prepare('UPDATE users SET gold=gold-? WHERE id=? AND gold>=?').run(n, id, n).changes > 0; }
  earn = (id: number, n: number) => this.db.prepare('UPDATE users SET gold=gold+? WHERE id=?').run(n, id);
  startRun(id: number, solo: boolean, cran = 0): string { const run = token().slice(0, 22); this.db.prepare('INSERT INTO runs(id,user,start,solo,cran) VALUES(?,?,?,?,?)').run(run, id, Date.now(), solo ? 1 : 0, cran); return run; }
  /** Fin de partie : or, héros trouvés, objets, records. Une partie ne se compte qu'une fois. */
  endRun(run: string, id: number, r: Result): Result | null {
    return this.db.transaction(() => {
      const row = this.db.prepare('SELECT * FROM runs WHERE id=? AND user=? AND done IS NULL').get(run, id) as { start: number; cran: number } | undefined; if (!row) return null;
      this.db.prepare('UPDATE runs SET done=?,t=?,lvl=?,gold=?,kills=?,cause=?,team=? WHERE id=?').run(Date.now(), r.t, r.lvl, r.gold, r.kills, r.cause.slice(0, 200), r.team.join(','), run);
      this.db.prepare('UPDATE users SET gold=gold+?, pity=?, best=max(best,?), runs=runs+1, kills=kills+?, bosses=bosses+?, seen=? WHERE id=?').run(r.gold, r.pity, r.t, r.kills, r.bosses, Date.now(), id);
      if (r.maitre) this.db.prepare('UPDATE users SET cran=max(cran,?), maitres=maitres+? WHERE id=?').run(Math.min(MAX_CRAN, row.cran + 1), r.maitre, id); // le Maître battu ouvre le cran suivant
      const garde = this.db.prepare('INSERT INTO faits(user,k,n) VALUES(?,?,?) ON CONFLICT(user,k) DO UPDATE SET n=max(n,excluded.n)'); for (const [k, n] of Object.entries(r.faits ?? {})) if (FAITS.includes(k)) garde.run(id, k, Math.floor(n)); this.visite(id);
      const fresh = r.fresh.filter((h) => this.unlock(id, h)); for (const it of r.items) this.give(id, it);
      const av = this.db.prepare('UPDATE contrats SET n=max(n,?) WHERE user=? AND id=?'); for (const e of r.contrats ?? []) { const c = contrat(e.id); if (c) av.run(Math.min(c.but, Math.floor(e.n)), id, e.id); } return { ...r, fresh };
    })();
  }
}

