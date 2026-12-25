// Base de données : un seul fichier SQLite, sauvegardé chaque nuit. Migrations numérotées, jamais modifiées après coup.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BASE_HEROES, HERO_IDS, SLOT_COST, type HeroId, type Item, type PlayerSetup, type Result, type Track } from '@pw/engine';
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
`];
export type Db = Database.Database;
export function openDb(dir: string): Db {
  if (dir !== ':memory:') fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new Database(dir === ':memory:' ? dir : path.join(dir, 'party-wipe.db')); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON'); db.pragma('synchronous = NORMAL');
  const v = db.pragma('user_version', { simple: true }) as number;
  for (let i = v; i < MIGRATIONS.length; i++) db.transaction(() => { db.exec(MIGRATIONS[i]); db.pragma(`user_version = ${i + 1}`); })();
  return db;
}
export interface UserRow { id: number; name: string; key: string; pass: string | null; role: string; gold: number; slots: number; pity: number; settings: string; best: number; runs: number; kills: number; bosses: number; created: number; seen: number }
export interface HeroRow { hero: HeroId; pv: number; force: number; cadence: number; spent: number }
export interface ItemRow { id: number; user: number; tpl: string; r: number; hero: HeroId | null }
export const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
export const token = () => crypto.randomBytes(32).toString('base64url');
export const nameKey = (n: string) => n.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export class Store {
  constructor(public db: Db) {}
  user = (id: number) => this.db.prepare('SELECT * FROM users WHERE id=?').get(id) as UserRow | undefined;
  byName = (n: string) => this.db.prepare('SELECT * FROM users WHERE key=?').get(nameKey(n)) as UserRow | undefined;
  heroes = (id: number) => this.db.prepare('SELECT hero,pv,force,cadence,spent FROM heroes WHERE user=?').all(id) as HeroRow[];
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
    return { id: u.id, name: u.name, admin: u.role === 'admin', gold: u.gold, slots: u.slots, nextSlot: u.slots < 6 ? SLOT_COST[u.slots] : null, settings, best: u.best, runs: u.runs, kills: u.kills, bosses: u.bosses, heroes: Object.fromEntries(this.heroes(id).map((h) => [h.hero, { pv: h.pv, force: h.force, cadence: h.cadence, spent: h.spent }])), items: this.items(id).map(({ id: i, tpl, r, hero }) => ({ id: i, tpl, r, hero })), trades: (this.db.prepare("SELECT count(*) n FROM trades WHERE b=? AND state='attente'").get(id) as { n: number }).n + (this.db.prepare('SELECT count(*) n FROM friends WHERE b=? AND ok=0').get(id) as { n: number }).n };
  }
  /** Équipe prête à jouer : améliorations de la taverne et objets portés */
  setup(id: number, team: HeroId[]): PlayerSetup {
    const u = this.user(id)!, own = new Map(this.heroes(id).map((h) => [h.hero, h])), items = this.items(id);
    return { id: String(id), name: u.name, owned: [...own.keys()], pity: u.pity, heroes: team.filter((h) => own.has(h)).map((h) => { const r = own.get(h)!; return { id: h, up: { pv: r.pv, force: r.force, cadence: r.cadence } as Record<Track, number>, items: items.filter((i) => i.hero === h).map((i) => ({ tpl: i.tpl, r: i.r })) }; }) };
  }
  /** Paie l'or, ou refuse. L'administrateur a de l'or sans limite. */
  pay(id: number, n: number): boolean { const u = this.user(id)!; if (u.role === 'admin') return true; return this.db.prepare('UPDATE users SET gold=gold-? WHERE id=? AND gold>=?').run(n, id, n).changes > 0; }
  earn = (id: number, n: number) => this.db.prepare('UPDATE users SET gold=gold+? WHERE id=?').run(n, id);
  startRun(id: number, solo: boolean): string { const run = token().slice(0, 22); this.db.prepare('INSERT INTO runs(id,user,start,solo) VALUES(?,?,?,?)').run(run, id, Date.now(), solo ? 1 : 0); return run; }
  /** Fin de partie : or, héros trouvés, objets, records. Une partie ne se compte qu'une fois. */
  endRun(run: string, id: number, r: Result): Result | null {
    return this.db.transaction(() => {
      const row = this.db.prepare('SELECT * FROM runs WHERE id=? AND user=? AND done IS NULL').get(run, id) as { start: number } | undefined; if (!row) return null;
      this.db.prepare('UPDATE runs SET done=?,t=?,lvl=?,gold=?,kills=?,cause=?,team=? WHERE id=?').run(Date.now(), r.t, r.lvl, r.gold, r.kills, r.cause.slice(0, 200), r.team.join(','), run);
      this.db.prepare('UPDATE users SET gold=gold+?, pity=?, best=max(best,?), runs=runs+1, kills=kills+?, bosses=bosses+?, seen=? WHERE id=?').run(r.gold, r.pity, r.t, r.kills, r.bosses, Date.now(), id);
      const fresh = r.fresh.filter((h) => this.unlock(id, h)); for (const it of r.items) this.give(id, it); return { ...r, fresh };
    })();
  }
}

