import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { makeLink } from '../src/auth';
import { Store, openDb } from '../src/db';
import { Hub } from '../src/rooms';
import { prixDe, HERO_IDS, regionDe } from '@pw/engine';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
let app: FastifyInstance, port = 0; const H = { 'x-party-wipe': '1' };
class Bot { cookie = ''; ws!: WebSocket; msgs: any[] = []; id = 0; constructor(public name: string) {}
  async call(method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; }
  async signup() { const r = await this.call('POST', '/api/register', { name: this.name, pass: 'escargot12' }); this.id = r.me.id; return this; }
  open() { return new Promise<void>((ok, ko) => { this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { cookie: this.cookie } }); this.ws.on('open', () => ok()); this.ws.on('error', ko); this.ws.on('message', (d) => this.msgs.push(JSON.parse(String(d)))); }); }
  send(m: object) { this.ws.send(JSON.stringify(m)); }
  async wait(t: string, f: (m: any) => boolean = () => true, ms = 4000) { const end = Date.now() + ms; for (;;) { const i = this.msgs.findIndex((m) => m.t === t && f(m)); if (i >= 0) return this.msgs.splice(0, i + 1).at(-1); if (Date.now() > end) throw new Error(`${this.name} attend « ${t} »`); await new Promise((r) => setTimeout(r, 10)); } }
}
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 })); await app.listen({ port: 0, host: '127.0.0.1' }); port = (app.server.address() as { port: number }).port; });
afterAll(() => app.close());

describe('la première leçon', () => {
  it('l’or du coffre n’est donné qu’une fois, à la fin, et l’étape ne recule pas', async () => {
    const p = await new Bot('Novice').signup(), or = async (e: unknown) => { const r = await p.call('POST', '/api/tuto', { e }); return [r.code, r.or, r.me?.gold, r.me?.settings.tuto]; };
    expect(await or(3)).toEqual([200, 0, 0, 3]); expect(await or(1)).toEqual([200, 0, 0, 3]); expect(await or(8)).toEqual([200, 40, 40, 8]); expect(await or(8)).toEqual([200, 0, 40, 8]); expect(await or(0)).toEqual([200, 0, 40, 8]); expect((await or(9))[0]).toBe(400); expect((await or('8'))[0]).toBe(400);
    // les réglages ne permettent pas de la recommencer pour l'or
    const r = await p.call('POST', '/api/settings', { tuto: 0, calm: true }); expect(r.me.settings).toMatchObject({ tuto: 8, calm: true, seen: true }); expect((await or(8))[1]).toBe(0);
  });
});
describe('comptes', () => {
  it('inscription sans e-mail, connexion, mauvais mot de passe, requête d’un autre site', async () => {
    const a = await new Bot('Alix').signup(); expect(a.cookie).toContain('pw_session'); const me = (await a.call('GET', '/api/me')).me; expect(Object.keys(me.heroes).sort()).toEqual(['archere', 'chevalier', 'mage']); expect(me.slots).toBe(2); expect(JSON.stringify(me)).not.toContain('argon');
    expect((await new Bot('x').call('POST', '/api/register', { name: 'ALIX', pass: 'escargot12' })).code).toBe(409); expect((await new Bot('x').call('POST', '/api/login', { name: 'alix', pass: 'faux-mot-de-passe' })).code).toBe(401); expect((await new Bot('x').call('POST', '/api/login', { name: 'alix', pass: 'escargot12' })).code).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/logout' })).statusCode).toBe(403); expect((await new Bot('x').call('GET', '/api/me')).code).toBe(401);
  });
  it('compte administrateur : lien à usage unique, or sans limite, réservé', async () => {
    const u = app.store.create('Patronne', null, 'admin'), t = makeLink(app.store.db, u.id), b = new Bot('Patronne'); expect((await b.call('POST', '/api/login', { name: 'Patronne', pass: 'nimportequoi' })).code).toBe(401);
    expect((await b.call('POST', `/api/link/${t}`, { pass: 'court' })).code).toBe(400); const r = await b.call('POST', `/api/link/${t}`, { pass: 'motdepasse-a-elle' }); expect(r.me.admin).toBe(true); expect(Object.keys(r.me.heroes)).toHaveLength(HERO_IDS.length); expect((await b.call('POST', `/api/link/${t}`, { pass: 'motdepasse-a-elle' })).code).toBe(404);
    for (let i = 0; i < 10; i++) expect((await b.call('POST', '/api/hero/mage/up', { track: 'force' })).code).toBe(200); expect((await b.call('GET', '/api/me')).me.gold).toBe(0); const n = await new Bot('Norbert').signup(); expect((await n.call('POST', '/api/admin/unlock')).code).toBe(403); expect((await n.call('GET', '/api/admin/users')).code).toBe(403);
  });
});
describe('héros de l’administrateur', () => {
  it('au démarrage, il reçoit les héros qui lui manquent, sans perdre ses améliorations ; les joueurs ne changent pas', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-')), s = new Store(openDb(dir)), a = s.create('Patronne', null, 'admin').id, j = s.create('Norbert', null).id;
    s.db.prepare("DELETE FROM heroes WHERE user=? AND hero IN ('druide','barde','demoniste')").run(a); s.db.prepare("UPDATE heroes SET force=4 WHERE user=? AND hero='mage'").run(a); expect(s.heroes(a)).toHaveLength(HERO_IDS.length - 3); s.db.close();
    const b = await buildApp(loadConfig({ data: dir, web: null, url: 'http://x' }));
    try { expect(b.store.heroes(a).map((h) => h.hero).sort()).toEqual([...HERO_IDS].sort()); expect(b.store.heroes(a).find((h) => h.hero === 'mage')!.force).toBe(4); expect(b.store.heroes(j)).toHaveLength(3); } finally { await b.close(); fs.rmSync(dir, { recursive: true }); }
  });
});
describe('taverne et objets', () => {
  it('acheter, récupérer tout l’or, équiper 3 objets, vendre', async () => {
    const a = await new Bot('Brune').signup(); expect((await a.call('POST', '/api/slot')).code).toBe(400); app.store.earn(a.id, 1000); let r = await a.call('POST', '/api/slot'); expect(r.me.slots).toBe(3); expect(r.me.gold).toBe(880);
    for (let i = 0; i < 4; i++) r = await a.call('POST', '/api/hero/mage/up', { track: 'force' }); expect(r.me.gold).toBeLessThan(880); r = await a.call('POST', '/api/hero/mage/reset'); expect(r.me.gold).toBe(880); expect((await a.call('POST', '/api/hero/necro/up', { track: 'force' })).code).toBe(400);
    const ids = [0, 1, 2, 3].map(() => app.store.give(a.id, { tpl: 'fromage', r: 1 })); for (const i of ids.slice(0, 3)) expect((await a.call('POST', `/api/item/${i}/equip`, { hero: 'mage' })).code).toBe(200); expect((await a.call('POST', `/api/item/${ids[3]}/equip`, { hero: 'mage' })).code).toBe(400);
    expect((await a.call('POST', `/api/item/${ids[0]}/sell`)).code).toBe(400); r = await a.call('POST', `/api/item/${ids[3]}/sell`); expect(r.me.gold).toBe(970); const b = await new Bot('Voleur').signup(); expect((await b.call('POST', `/api/item/${ids[0]}/sell`)).code).toBe(400);
    expect(app.store.setup(a.id, ['mage']).heroes[0].items).toHaveLength(3);
  });
  it('échange entre deux joueurs, puis objet disparu', async () => {
    const a = await new Bot('Clovis').signup(), b = await new Bot('Dorine').signup(); app.store.earn(b.id, 100); const i = app.store.give(a.id, { tpl: 'carotte', r: 2 }), j = app.store.give(b.id, { tpl: 'fromage', r: 0 });
    expect((await a.call('GET', '/api/player/dorine')).items).toHaveLength(1); expect((await a.call('POST', '/api/trades', { to: 'Dorine', give: [i], want: [j], giveGold: 0, wantGold: 60 })).code).toBe(200); const t = (await b.call('GET', '/api/trades')).trades[0]; expect(t.who).toBe('Clovis'); expect((await a.call('POST', `/api/trades/${t.id}/accepter`)).code).toBe(400);
    const r = await b.call('POST', `/api/trades/${t.id}/accepter`); expect(r.me.gold).toBe(40); expect(r.me.items.map((x: any) => x.tpl)).toEqual(['carotte']); const m = (await a.call('GET', '/api/me')).me; expect(m.gold).toBe(60); expect(m.items[0].tpl).toBe('fromage'); expect((await b.call('POST', `/api/trades/${t.id}/accepter`)).code).toBe(404);
    await a.call('POST', '/api/trades', { to: 'Dorine', give: [j], want: [], giveGold: 0, wantGold: 0 }); await a.call('POST', `/api/item/${j}/sell`); const t2 = (await b.call('GET', '/api/trades')).trades[0]; expect((await b.call('POST', `/api/trades/${t2.id}/accepter`)).code).toBe(400);
  });
});
describe('contrats du tavernier', () => {
  const fin = { t: 90, lvl: 3, gold: 5, kills: 40, bosses: 0, chests: 0, pity: 0, fresh: [], items: [], team: ['mage'], best: 'mage', cause: 'x', killer: 'escargot', hero: 'mage' };
  it('trois contrats dès le départ, avancés par une partie, prime touchée une seule fois, puis un nouveau', async () => {
    const a = await new Bot('Lucette').signup(), me = (await a.call('GET', '/api/me')).me; expect(me.contrats).toHaveLength(3); expect(me.contrats[2].id).toMatch(/^epique:/); await a.open(); await a.wait('salon');
    app.store.db.prepare("UPDATE contrats SET id='menage', n=290 WHERE user=? AND place=0").run(a.id); a.send({ t: 'start' }); const s = await a.wait('solo'); expect(s.setup.contrats[0]).toEqual({ id: 'menage', n: 290 }); expect((await a.call('POST', '/api/contrat/0/prime')).code).toBe(400);
    const r = await a.call('POST', '/api/run', { run: s.run, r: { ...fin, contrats: [{ id: 'menage', n: 9999 }, { id: 'inconnu', n: 5 }] } }); expect(r.me.contrats[0]).toEqual({ id: 'menage', n: 300 });
    const p = await a.call('POST', '/api/contrat/0/prime'); expect(p.prime.or).toBe(70); expect(p.me.gold).toBe(r.me.gold + 70); expect(p.me.contrats[0].id).not.toBe('menage'); expect(p.me.contrats[0].n).toBe(0); expect((await a.call('POST', '/api/contrat/0/prime')).code).toBe(400); expect((await a.call('POST', '/api/contrat/7/prime')).code).toBe(400); a.ws.close();
  });
  it('le grand contrat donne un héros épique : bonus, tenue à mettre ou retirer', async () => {
    const a = await new Bot('Huguette').signup(); await a.call('GET', '/api/me'); app.store.db.prepare("UPDATE contrats SET id='epique:mage', n=1800 WHERE user=? AND place=2").run(a.id); expect((await a.call('POST', '/api/hero/mage/tenue')).code).toBe(400);
    const p = await a.call('POST', '/api/contrat/2/prime'); expect(p.prime.hero).toBe('mage'); expect(p.me.heroes.mage).toMatchObject({ epi: true, tenue: true }); expect(p.me.contrats[2].id).not.toBe('epique:mage'); expect(app.store.setup(a.id, ['mage']).heroes[0]).toMatchObject({ epi: true, tenue: true });
    expect((await a.call('POST', '/api/hero/mage/tenue')).me.heroes.mage).toMatchObject({ epi: true, tenue: false });
  });
  it('déchirer coûte de l’or, et un contrat retiré du jeu est remplacé tout seul', async () => {
    const a = await new Bot('Paulette').signup(), v = (await a.call('GET', '/api/me')).me.contrats[1].id; expect((await a.call('POST', '/api/contrat/1/dechirer')).code).toBe(400); app.store.earn(a.id, 50); const r = await a.call('POST', '/api/contrat/1/dechirer'); expect(r.me.gold).toBe(10); expect(r.me.contrats[1].id).not.toBe(v);
    app.store.db.prepare("UPDATE contrats SET id='vieux:truc' WHERE user=? AND place=1").run(a.id); const m = (await a.call('GET', '/api/me')).me.contrats; expect(m).toHaveLength(3); expect(m[1].id).not.toBe('vieux:truc');
  });
  it('les bêtes d’avant la 1.18 comptent pour les nouveaux héros, et qui avait battu le Maître reçoit le sien', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mig8-')); let db = openDb(d, 7); db.prepare("INSERT INTO users(name,key,created,seen,maitres) VALUES('Ancien','ancien',1,1,2),('Neuf','neuf',1,1,0)").run(); db.prepare("INSERT INTO betes(user,mob,n) VALUES(1,'escargot',612),(1,'coffre',3),(1,'gobelin',90)").run(); db.close();
    db = openDb(d); const s = new Store(db); expect(s.faits(1)).toEqual({ escargot: 612, coffre: 3 }); expect(s.heroes(1).map((h) => h.hero)).toEqual(['arcaniste']); expect(s.heroes(2)).toHaveLength(0); db.close(); fs.rmSync(d, { recursive: true, force: true });
  });
  it('mise à jour 9 : les boss déjà battus comptent pour ouvrir le village et le Grand Déménagement', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mig9-')); let db = openDb(d, 8); db.prepare("INSERT INTO users(name,key,created,seen) VALUES('Ancien','ancien',1,1),('Neuf','neuf',1,1)").run(); db.prepare("INSERT INTO betes(user,mob,n) VALUES(1,'roiescargot',4),(1,'roilapin',1),(1,'dragon',2),(2,'dragon',1)").run(); db.close();
    db = openDb(d); const s = new Store(db); expect(s.faits(1)).toEqual({ roiescargot: 4, roilapin: 1, dragon: 2 }); expect(s.zones(1)).toEqual(['plaine', 'village', 'convoi']); expect(s.zones(2)).toEqual(['plaine']); db.close(); fs.rmSync(d, { recursive: true, force: true });
  });
  it('mise à jour 11 : Dom Robusta déjà battu ouvre les Archives, même battu avant le bestiaire', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mig11-')); let db = openDb(d, 10); db.prepare("INSERT INTO users(name,key,created,seen) VALUES('Ancien','ancien',1,1),('Doyen','doyen',1,1),('Neuf','neuf',1,1)").run(); db.prepare("INSERT INTO betes(user,mob,n) VALUES(1,'moine',2),(3,'livre',40)").run(); db.prepare("INSERT INTO heroes(user,hero) VALUES(1,'bibliothecaire'),(2,'bibliothecaire')").run(); db.close();
    db = openDb(d); const s = new Store(db); expect(s.faits(1)).toEqual({ moine: 2 }); expect(s.faits(2)).toEqual({ moine: 1 }); expect(s.zones(1)).toEqual(['plaine', 'archives']); expect(s.zones(3)).toEqual(['plaine']); db.close(); fs.rmSync(d, { recursive: true, force: true });
  });
  it('une base d’avant les contrats se met à jour sans rien perdre', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mig-')); let db = openDb(d, 1); db.prepare("INSERT INTO users(name,key,created,seen,gold) VALUES('Vieux','vieux',1,1,42)").run(); db.prepare("INSERT INTO heroes(user,hero,pv) VALUES(1,'mage',4),(1,'mime',0)").run(); db.prepare("INSERT INTO runs(id,user,start,solo,t,done) VALUES('r1',1,1000,1,700,1)").run(); db.close();
    db = openDb(d); const s = new Store(db); expect(s.profile(1)).toMatchObject({ gold: 42, cran: 0, maitres: 0, heroes: { mage: { pv: 4, epi: false } } }); expect(s.comptes()[0]).toMatchObject({ name: 'Vieux', jours: 1 }); expect(s.contrats(1)).toHaveLength(3); expect(s.faits(1)).toEqual({ arachnides: 1 }); db.close(); fs.rmSync(d, { recursive: true, force: true });
  });
});
describe('crans de difficulté', () => {
  const fin = (t: number, maitre: number) => ({ t, lvl: 9, gold: 1e6, kills: 9, bosses: 1, chests: 0, pity: 0, fresh: [], items: [], team: ['chevalier'], best: null, cause: 'x', killer: 'maitre', hero: null, maitre });
  it('battre le Maître ouvre le cran suivant, une seule marche à la fois, et pas en deux minutes', async () => {
    const a = await new Bot('Rolande').signup(), cran = async () => (await a.call('GET', '/api/me')).me.cran as number, joue = async (c: number, il: number, t: number, m: number) => { const run = app.store.startRun(a.id, true, c); app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - il * 1000, run); return a.call('POST', '/api/run', { run, r: fin(t, m) }); };
    expect(await cran()).toBe(0); await joue(0, 100, 800, 1); expect(await cran()).toBe(0); await joue(0, 800, 800, 0); expect(await cran()).toBe(0); const or = (await a.call('GET', '/api/me')).me.gold; await joue(0, 800, 800, 1); expect(await cran()).toBe(1); const g0 = (await a.call('GET', '/api/me')).me.gold - or;
    await joue(1, 800, 800, 20); expect(await cran()).toBe(2); const me = (await a.call('GET', '/api/me')).me; expect(me.gold - or - g0).toBe(Math.round(g0 * 1.12)); expect(me.maitres).toBe(2); await joue(0, 800, 800, 1); expect(await cran()).toBe(2);
  });
});
describe('vente en gros', () => {
  it('tout part d’un coup, au bon prix, jamais un objet porté ni celui d’un autre', async () => {
    const a = await new Bot('Basile').signup(), b = await new Bot('Clotilde').signup(); const g = (u: number, r: 0 | 1 | 2) => app.store.give(u, { tpl: 'dent', r }); const l = [g(a.id, 0), g(a.id, 0), g(a.id, 1), g(a.id, 2)], x = g(b.id, 2), p = g(a.id, 0); await a.call('POST', `/api/item/${p}/equip`, { hero: 'mage' });
    expect((await a.call('POST', '/api/items/sell', { ids: [...l, p] })).code).toBe(400); expect((await a.call('POST', '/api/items/sell', { ids: [l[0], x] })).code).toBe(400); expect((await a.call('POST', '/api/items/sell', { ids: [] })).code).toBe(400); expect((await a.call('GET', '/api/me')).me.items).toHaveLength(5);
    const r = await a.call('POST', '/api/items/sell', { ids: [...l, l[0]] }); expect(r).toMatchObject({ or: 30 + 30 + 90 + 260, n: 4 }); expect(r.me.gold).toBe(410); expect(r.me.items).toHaveLength(1); expect((await a.call('POST', '/api/items/sell', { ids: l })).code).toBe(400);
  });
});
describe('salon et parties', () => {
  it('solo : la partie se joue sur l’appareil, le résultat ne compte qu’une fois et reste borné', async () => {
    const a = await new Bot('Edgar').signup(); await a.open(); await a.wait('salon'); a.send({ t: 'start' }); const s = await a.wait('solo'); expect(s.setup.heroes).toHaveLength(2);
    const res = { t: 5000, lvl: 9, gold: 999999, kills: 10, bosses: 0, chests: 1, pity: 0, fresh: ['berserk'], items: [{ tpl: 'dent', r: 2 }], team: ['mage'], best: 'mage', cause: 'un escargot. Un seul.', killer: 'escargot', hero: 'mage' };
    const r = await a.call('POST', '/api/run', { run: s.run, r: res }); expect(r.me.gold).toBeLessThan(600); expect(r.me.heroes.berserk).toBeUndefined(); expect(r.me.cv).toEqual(['berserk']); expect(r.me.items).toHaveLength(1); const d = await a.call('POST', '/api/run', { run: s.run, r: res }); expect(d.dup).toBe(true); expect(d.me.gold).toBe(r.me.gold); a.ws.close();
  });
  it('CV : reçu en fin de partie, embauché contre de l’or, une seule fois', async () => {
    const a = await new Bot('Berthilde').signup(), or = (n: number) => app.store.db.prepare('UPDATE users SET gold=? WHERE id=?').run(n, a.id), joue = (fresh: string[]) => { const run = app.store.startRun(a.id, true); app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - 9e5, run); return a.call('POST', '/api/run', { run, r: { t: 90, lvl: 3, gold: 0, kills: 4, bosses: 0, chests: 2, pity: 0, fresh, items: [], team: ['mage'], best: 'mage', cause: 'x', killer: 'escargot', hero: 'mage' } }); };
    expect((await joue(['roi', 'pretre', 'mage'])).me.cv.sort()).toEqual(['pretre', 'roi']); expect((await joue(['pretre'])).me.cv).toHaveLength(2); expect(app.store.setup(a.id, ['mage']).owned).toEqual(expect.arrayContaining(['pretre', 'roi']));
    or(prixDe('pretre') - 1); expect((await a.call('POST', '/api/cv/pretre/embaucher')).error).toBe('Pas assez d’or.'); or(prixDe('pretre') + 7); const r = await a.call('POST', '/api/cv/pretre/embaucher'); expect(r.me.gold).toBe(7); expect(r.me.heroes.pretre).toBeTruthy(); expect(r.me.cv).toEqual(['roi']);
    or(9999); expect((await a.call('POST', '/api/cv/pretre/embaucher')).error).toBe('Ce CV n’est pas sur la pile.'); expect((await a.call('POST', '/api/cv/necro/embaucher')).error).toBeTruthy(); expect((await a.call('POST', '/api/cv/personne/embaucher')).error).toBe('Héros inconnu.'); expect((await a.call('GET', '/api/me')).me.gold).toBe(9999);
    expect(app.store.unlock(a.id, 'roi')).toBe(true); expect(app.store.cv(a.id)).toEqual([]); // offert par l'administrateur : le CV ne sert plus
  });
  it('malédiction : seulement si l’hôte coche la case, et son choix est gardé', async () => {
    const a = await new Bot('Mauricette').signup(); await a.open(); const r0 = (await a.wait('salon')).room; expect(r0.maudit).toBe(false); a.send({ t: 'start', mal: 'nuit' }); const s = await a.wait('solo'); expect(s.mal).toBeNull();
    await a.call('POST', '/api/run', { run: s.run, r: { t: 20, lvl: 1, gold: 5, kills: 1, bosses: 0, chests: 0, pity: 0, fresh: [], items: [], team: ['mage'], best: 'mage', cause: 'x', killer: 'escargot', hero: 'mage' } }); a.send({ t: 'maudit', v: true }); await a.wait('salon', (m) => m.room.maudit); a.send({ t: 'start' }); const n = await a.wait('solo'); expect(['nuit', 'haricots', 'horaires', 'famille', 'tisane']).toContain(n.mal);
    const b = await new Bot('Anatole').signup(); await b.open(); await b.wait('salon'); b.send({ t: 'join', code: r0.code }); await b.wait('salon', (m) => m.room.seats.length === 2 && m.room.maudit); b.send({ t: 'maudit', v: false }); b.send({ t: 'chat', m: 'fini' }); expect((await a.wait('salon', (m) => m.room.chat.length === 1)).room.maudit).toBe(true); // un invité ne décide pas
    a.send({ t: 'maudit', v: false }); await b.wait('salon', (m) => !m.room.maudit); expect((await a.call('GET', '/api/me')).me.settings.maudit).toBe(false); a.ws.close(); b.ws.close();
  });
  it('région : choisie par l’hôte seulement, gardée pour la fois suivante, et la graine suit', async () => {
    const a = await new Bot('Odilon').signup(), b = await new Bot('Pulcherie').signup(); app.store.db.prepare('UPDATE users SET best=700 WHERE id IN (?,?)').run(a.id, b.id); await a.open(); const r0 = (await a.wait('salon')).room; expect(r0.region).toBe('plaine'); await b.open(); await b.wait('salon'); b.send({ t: 'join', code: r0.code }); await a.wait('salon', (m) => m.room.seats.length === 2);
    b.send({ t: 'region', r: 'montagne' }); a.send({ t: 'region', r: 'lune' }); b.send({ t: 'chat', m: 'fini' }); expect((await a.wait('salon', (m) => m.room.chat.length === 1)).room.region).toBe('plaine');
    a.send({ t: 'region', r: 'montagne' }); await b.wait('salon', (m) => m.room.region === 'montagne'); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1].ready); a.send({ t: 'start' }); expect(regionDe((await b.wait('partie')).seed)).toBe('montagne'); a.send({ t: 'quit' }); b.send({ t: 'quit' }); await b.wait('profil');
    a.send({ t: 'leave' }); expect((await a.wait('salon', (m) => m.room.seats.length === 1)).room.region).toBe('montagne'); a.send({ t: 'start' }); expect(regionDe((await a.wait('solo')).seed)).toBe('montagne'); expect((await a.call('GET', '/api/me')).me.settings.region).toBe('montagne'); a.ws.close(); b.ws.close();
  });
  it('zones : il faut les ouvrir ; un hôte qui les a ouvertes emmène les autres, avec un malus pour tous', async () => {
    const a = await new Bot('Hildegarde').signup(), b = await new Bot('Toussaint').signup(); app.store.db.prepare('UPDATE users SET best=600 WHERE id=?').run(a.id); await a.open(); await b.open(); const code = (await a.wait('salon')).room.code, r0 = (await b.wait('salon')).room; expect(r0.zones).toEqual(['plaine']);
    b.send({ t: 'region', r: 'montagne' }); expect((await b.wait('err')).m).toContain('10 minutes'); b.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.length === 2); a.send({ t: 'region', r: 'montagne' });
    const r = (await b.wait('salon', (m) => m.room.region === 'montagne')).room; expect(r.presse).toEqual(['Toussaint']); expect(r.zones).toContain('montagne'); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1].ready); a.send({ t: 'start' }); expect((await b.wait('s')).s.pr).toEqual(['Toussaint']); a.send({ t: 'quit' }); b.send({ t: 'quit' }); await b.wait('profil');
    a.send({ t: 'host', id: b.id }); await b.wait('salon', (m) => m.room.seats[1].host); a.send({ t: 'leave' }); expect((await b.wait('salon', (m) => m.room.seats.length === 1)).room).toMatchObject({ region: 'plaine', presse: [], zones: ['plaine'] }); a.ws.close(); b.ws.close();
  });
  it('une partie de 10 minutes ouvre la montagne, et les compteurs ne baissent jamais', async () => {
    const a = await new Bot('Ferdinand').signup(); expect((await a.call('GET', '/api/me')).me.zones).toEqual(['plaine']); const fin = (t: number, faits: object) => { const run = app.store.startRun(a.id, true); app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - 9e5, run); return a.call('POST', '/api/run', { run, r: { t, lvl: 9, gold: 5, kills: 5, bosses: 1, chests: 0, pity: 0, fresh: [], items: [], team: ['mage'], best: 'mage', cause: 'x', killer: 'noir', hero: 'mage', faits } }); };
    expect((await fin(610, { balourd: 2, triche: 9 })).me).toMatchObject({ zones: expect.arrayContaining(['montagne']), faits: { balourd: 2 } }); expect((await fin(60, { balourd: 1 })).me.faits).toEqual({ balourd: 2 });
  });
  it('l’administrateur voit tous les comptes, qui est venu et quand ; les autres non', async () => {
    const u = app.store.create('Intendante', null, 'admin'), p = new Bot('Intendante'); await p.call('POST', `/api/link/${makeLink(app.store.db, u.id)}`, { pass: 'motdepasse-a-elle' }); const n = await new Bot('Visiteur').signup(); await n.open(); await n.wait('salon');
    const r = await p.call('GET', '/api/admin/users'), v = r.users.find((x: any) => x.name === 'Visiteur'); expect(v).toMatchObject({ on: true, play: false, jours: 1, runs: 0, ouvert: true, heros: 3 }); expect(Date.now() - v.seen).toBeLessThan(5000); expect(r.users.length).toBe(app.store.comptes().length); expect(r.jour).toBeGreaterThan(0); expect(r.semaine).toBeGreaterThanOrEqual(r.jour); expect(JSON.stringify(r)).not.toContain('argon'); expect((await n.call('GET', '/api/admin/users')).code).toBe(403); n.ws.close();
  });
  it('à deux : 3 héros chacun, prêt, partie, reconnexion, fin et or pour tous', async () => {
    const a = await new Bot('Firmin').signup(), b = await new Bot('Gisele').signup(); await a.open(); const code = (await a.wait('salon')).room.code; await b.open(); await b.wait('salon'); b.send({ t: 'join', code }); const room = (await a.wait('salon', (m) => m.room.seats.length === 2)).room; expect(room.seats.reduce((n: number, s: any) => n + s.team.length, 0)).toBeLessThanOrEqual(6); expect(room.seats[1].team.length).toBe(3); expect(room.seats[0].host).toBe(true);
    b.send({ t: 'start' }); expect((await b.wait('err')).m).toContain('hôte'); a.send({ t: 'start' }); expect((await a.wait('err')).m).toContain('Gisele'); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1].ready); a.send({ t: 'start' }); await b.wait('partie'); const s0 = (await b.wait('s')).s; expect(s0.pl).toHaveLength(2); expect(s0.me.h).toHaveLength(3);
    const x0 = s0.pl[1].x; b.send({ t: 'in', x: 1, y: 0 }); const s1 = (await b.wait('s', (m) => m.s.pl[1].x > x0 + 30)).s; expect(s1.t).toBeGreaterThan(s0.t);
    b.ws.close(); await a.wait('salon', (m) => !m.room.seats[1].on); b.msgs = []; await b.open(); await b.wait('partie'); await b.wait('s');
    const g = app.hub.rooms.get(code)!.game!; g.players[0].gold = 50; g.players[1].gold = 70; for (const p of g.players) for (const h of p.heroes) { h.hp = .1; h.max = 1; h.m.regen = -1; } a.send({ t: 'in', x: 0, y: 0 }); a.send({ t: 'quit' }); await a.wait('salon', (m) => m.room.seats[0].where === 'salon'); b.send({ t: 'quit' }); await b.wait('profil'); expect((await b.call('GET', '/api/me')).me.gold).toBeGreaterThanOrEqual(70); expect((await a.call('GET', '/api/me')).me.runs).toBe(1); a.ws.close(); b.ws.close();
  });
  it('robots d’essai : l’administrateur seul les assoit, ils jouent des deux côtés, et rien ne reste sans humain', async () => {
    const a = await new Bot('Robotique').signup(), b = await new Bot('Curieuse').signup(); await a.open(); const code = (await a.wait('salon')).room.code, sal = () => app.hub.rooms.get(code)!; a.send({ t: 'bot' }); await b.open(); await b.wait('salon'); a.send({ t: 'role', v: true }); expect((await a.wait('err')).m).toContain('Bats d’abord'); expect(sal().seats).toHaveLength(1);
    // l'administrateur a l'encrier sans avoir battu personne ; les robots se partagent les places
    app.store.db.prepare("UPDATE users SET role='admin' WHERE id=?").run(a.id); a.send({ t: 'role', v: true }); expect((await a.wait('err')).m).toContain('un ami'); a.send({ t: 'bot' }); a.send({ t: 'bot' }); const r = (await a.wait('salon', (m) => m.room.seats.length === 3)).room; expect(r.seats.slice(1)).toMatchObject([{ bot: true, on: true, ready: true, host: false }, { bot: true, ready: true }]); expect(r.presse).toEqual([]); expect(r.seats.reduce((n: number, s: any) => n + s.team.length, 0)).toBe(6);
    a.send({ t: 'start' }); expect((await a.wait('err')).m).toContain('Contre le Maître'); a.send({ t: 'host', id: -1 }); a.send({ t: 'role', v: true }); expect((await a.wait('salon', (m) => m.room.seats[0].mj)).room.seats.map((s: any) => s.team.length).slice(1)).toEqual([3, 3]); a.send({ t: 'start' }); expect(await a.wait('partie')).toMatchObject({ mj: 1 }); const s0 = (await a.wait('s')).s; expect(s0.pl.map((p: any) => p.n)).toEqual(['Boulon', 'Cliquet']);
    const g = sal().game!, x0 = g.players.map((p) => ({ x: p.x, y: p.y })), loin = g.players.map(() => 0); await expect.poll(() => { g.players.forEach((p, i) => { loin[i] = Math.max(loin[i], Math.hypot(p.x - x0[i].x, p.y - x0[i].y)); }); return Math.min(...loin); }, { timeout: 15000 }).toBeGreaterThan(20); const lot = { id: 999, tpl: 'x', r: 'c', t: 30, votes: {} as Record<string, string> }; g.loot.push(lot as never); await expect.poll(() => lot.votes, { timeout: 9000 }).toEqual({ '-1': 'p', '-2': 'p' }); g.loot = []; g.players[0].gold = 100; g.players[1].gold = 100; g.mj!.gagne = 'heros'; g.over = { killer: 'victoire', hero: null, cause: 'aucune', t: 500 }; expect((await a.wait('fin')).r).toHaveLength(2);
    let me = (await a.call('GET', '/api/me')).me; expect(me.gold).toBe(75); expect(me.faits.mjd).toBeUndefined(); expect(sal().seats.every((s) => !s.bot || s.ready)).toBe(true);
    // un robot tient l'encrier : on prend place en face, et une amie peut venir
    a.send({ t: 'role', v: false }); a.send({ t: 'kick', id: -1 }); a.send({ t: 'kick', id: -2 }); await a.wait('salon', (m) => m.room.seats.length === 1); a.send({ t: 'bot', mj: true }); a.send({ t: 'bot', mj: true }); expect((await a.wait('err')).m).toContain('Automaître tient déjà'); b.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.length === 3); b.send({ t: 'bot' }); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[2].ready); expect(sal().seats).toHaveLength(3); a.send({ t: 'start' }); await b.wait('partie'); const h = sal().game!; expect(h.players).toHaveLength(2); expect(h.mj).toMatchObject({ name: 'Automaître', on: false }); h.mj!.encre = 90; h.mj!.idee = 0; await b.wait('s', (m) => m.s.mj); await expect.poll(() => h.mj!.n, { timeout: 15000 }).toBeGreaterThan(0); // il réfléchit parfois une ou deux idées avant la bonne
    a.send({ t: 'quit' }); await a.wait('salon', (m) => m.room.play && m.room.seats[0].where === 'salon'); a.send({ t: 'leave' }); await b.wait('salon', (m) => m.room.seats.length === 2); expect(sal().seats.map((s) => [s.name, s.host])).toEqual([['Automaître', false], ['Curieuse', true]]); expect(sal().game).toBeTruthy(); b.send({ t: 'leave' }); await b.wait('salon', (m) => m.room.seats.length === 1); expect(app.hub.rooms.has(code)).toBe(false); me = (await b.call('GET', '/api/me')).me; expect(me.runs).toBe(1); a.ws.close(); b.ws.close();
  });
  it('robots d’essai : une partie reprend après un redémarrage, et s’arrête quand l’humain ne revient pas', async () => {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pw-robots-')), 'salons.json'), p = await new Bot('Reprise').signup(), vus: any[] = [], ws = { readyState: 1, bufferedAmount: 0, send: (d: string) => vus.push(JSON.parse(d)), on() {}, close() {} } as unknown as WebSocket; app.store.db.prepare("UPDATE users SET role='admin' WHERE id=?").run(p.id);
    type H = Hub & { on(uid: number, m: object): void; clean(): void }; const un = new Hub(app.store, () => {}, f) as unknown as H; un.open(p.id, ws); for (const m of [{ t: 'bot' }, { t: 'role', v: true }, { t: 'start' }]) un.on(p.id, m); const code = [...un.rooms.keys()][0]; expect(un.rooms.get(code)!.game).toBeTruthy(); un.save(); un.stop();
    const deux = new Hub(app.store, () => {}, f) as unknown as H, r = deux.rooms.get(code)!; expect(r.seats.map((s) => s.on)).toEqual([false, true]); vus.length = 0; deux.open(p.id, ws); expect(vus.some((m) => m.t === 'partie' && m.mj === 1)).toBe(true); const g = r.game!, p0 = { x: g.players[0].x, y: g.players[0].y }; await expect.poll(() => Math.hypot(g.players[0].x - p0.x, g.players[0].y - p0.y), { timeout: 15000 }).toBeGreaterThan(5);
    const moi = r.seats[0]; moi.on = false; moi.left = Date.now() - 50_000; deux.clean(); expect(r.game).toBeTruthy(); moi.left -= 20_000; deux.clean(); expect(r.game).toBeNull(); moi.left = Date.now() - 130_000; deux.clean(); expect(deux.rooms.has(code)).toBe(false); deux.stop(); fs.rmSync(path.dirname(f), { recursive: true, force: true });
  });
  it('contre le Maître : fermé sans victoire, un seul encrier, rôle gardé à la reconnexion, or et victoires comptés', async () => {
    const a = await new Bot('Melchior').signup(), b = await new Bot('Balthazar').signup(); await a.open(); const code = (await a.wait('salon')).room.code; a.send({ t: 'role', v: true }); expect((await a.wait('err')).m).toContain('Bats d’abord'); app.store.db.prepare('UPDATE users SET maitres=1 WHERE id IN (?,?)').run(a.id, b.id); a.send({ t: 'role', v: true }); expect((await a.wait('err')).m).toContain('un ami'); await b.open(); await b.wait('salon'); b.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.length === 2);
    a.send({ t: 'maudit', v: true }); a.send({ t: 'role', v: true }); const r = (await b.wait('salon', (m) => m.room.seats[0].mj)).room; expect(r).toMatchObject({ maudit: false, cran: 0 }); b.send({ t: 'role', v: true }); expect((await b.wait('err')).m).toContain('Melchior tient déjà'); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1].ready); a.send({ t: 'start' }); expect(await a.wait('partie')).toMatchObject({ mj: 1 }); expect((await b.wait('partie')).mj).toBeUndefined();
    const s = (await a.wait('s')).s; expect(s.pl).toHaveLength(1); expect(s.mm.e).toBeGreaterThan(20); expect((await b.wait('s')).s.mm).toBeUndefined(); const g = app.hub.rooms.get(code)!.game!; b.send({ t: 'carte', k: 'piege', x: 9, y: 9 }); a.send({ t: 'mcam', x: 900, y: 800 }); a.send({ t: 'carte', k: 'piege', x: 900, y: 800 }); await a.wait('s', (m) => m.s.mm.n === 1); expect([g.mj!.x, g.mj!.y]).toEqual([900, 800]);
    a.ws.close(); await b.wait('salon', (m) => !m.room.seats[0].on); expect(g.mj!.on).toBe(false); a.msgs = []; await a.open(); expect(await a.wait('partie')).toMatchObject({ mj: 1 }); expect(g.mj!.on).toBe(true); g.players[0].gold = 100; g.mj!.gagne = 'heros'; g.over = { killer: 'victoire', hero: null, cause: 'aucune', t: 500 }; const f = await a.wait('fin'); expect(f.r).toHaveLength(1); expect(f.r[0].mj).toMatchObject({ nom: 'Melchior', gagne: 'heros' });
    const A = (await a.call('GET', '/api/me')).me, B = (await b.call('GET', '/api/me')).me; expect(A.gold).toBe(75); expect(A.runs).toBe(0); expect(B.gold).toBe(100); expect(B.best).toBe(0); expect(B.faits.mjh).toBe(1); expect(A.faits).toMatchObject({ mjd: 1 }); expect(A.faits.mjh).toBeUndefined(); a.ws.close(); b.ws.close();
  });
  it('hôtes : nommer, exclure ; l’exclu ne revient que sur invitation ; 6 joueurs au plus', async () => {
    const l = await Promise.all(['Hector', 'Irma', 'Jules', 'Katia', 'Leon', 'Marius', 'Nadege'].map((n) => new Bot(n).signup())); const [a, b, c] = l; for (const x of l) await x.open(); const code = (await a.wait('salon')).room.code; for (const x of l.slice(1)) { x.send({ t: 'join', code }); await new Promise((r) => setTimeout(r, 25)); }
    expect((await l[6].wait('err')).m).toContain('complet'); const full = (await a.wait('salon', (m) => m.room.seats.length === 6)).room; expect(full.seats.every((s: any) => s.team.length === 1)).toBe(true);
    b.send({ t: 'kick', id: c.id }); a.send({ t: 'host', id: b.id }); await b.wait('salon', (m) => m.room.seats[1]?.host); b.send({ t: 'kick', id: c.id }); expect((await c.wait('exclu')).by).toBe('Irma'); c.send({ t: 'join', code }); expect((await c.wait('err')).m).toContain('exclu');
    await a.call('POST', '/api/friends', { name: 'jules' }); await c.call('POST', '/api/friends', { name: 'hector' }); expect((await a.call('GET', '/api/friends')).friends[0].ok).toBe(true); a.send({ t: 'invite', id: c.id }); expect((await c.wait('invitation')).code).toBe(code); c.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.some((s: any) => s.name === 'Jules')); a.ws.close(); await b.wait('salon', (m) => m.room.seats.some((s: any) => !s.on)); for (const x of l) x.ws.close();
  });
});
describe('objets légendaires', () => {
  it('un seul héros peut le porter, et la partie suivante le sait', async () => {
    const a = await new Bot('Gerarde').signup(), i = app.store.give(a.id, { tpl: 'l-mage', r: 3 }); const non = await a.call('POST', `/api/item/${i}/equip`, { hero: 'chevalier' }); expect(non.code).toBe(400); expect(non.error).toMatch(/Pyrus/); expect((await a.call('POST', `/api/item/${i}/equip`, { hero: 'mage' })).code).toBe(200);
    const s = app.store.setup(a.id, ['mage']); expect(s.leg).toEqual(['mage']); expect(s.heroes[0].items).toEqual([{ tpl: 'l-mage', r: 3 }]); expect((await a.call('POST', '/api/admin/legendes')).code).toBe(403);
  });
  it('en solo : seulement au cran 3 ou plus, un par Maître battu, et jamais un objet ordinaire maquillé', async () => {
    const a = await new Bot('Firmine').signup(), joue = async (cran: number, maitre: number, items: object[]) => { const run = app.store.startRun(a.id, true, cran); app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - 800e3, run); return a.call('POST', '/api/run', { run, r: { t: 800, lvl: 9, gold: 5, kills: 9, bosses: 1, chests: 0, pity: 0, fresh: [], items, team: ['chevalier'], best: null, cause: 'x', killer: 'maitre', hero: null, maitre } }); }, n = () => app.store.items(a.id).filter((x) => x.r === 3).length, L = (h: string) => ({ tpl: `l-${h}`, r: 3 });
    await joue(2, 1, [L('mage')]); expect(n()).toBe(0); await joue(3, 0, [L('mage')]); expect(n()).toBe(0); await joue(3, 1, [L('mage'), L('archere')]); expect(n()).toBe(1); expect((await joue(3, 1, [{ tpl: 'dent', r: 3 }])).code).toBe(400); expect((await joue(3, 1, [{ tpl: 'l-mage', r: 1 }])).code).toBe(400); expect((await joue(3, 1, [{ tpl: 'constructor', r: 0 }])).code).toBe(400); expect(n()).toBe(1);
  });
});
describe('cadeaux et codes secrets', () => {
  const chef = async (n: string) => { const u = app.store.create(n, null, 'admin'), p = new Bot(n); await p.call('POST', `/api/link/${makeLink(app.store.db, u.id)}`, { pass: 'motdepasse-a-elle' }); p.id = u.id; return p; };
  it('l’administrateur offre un héros ou un objet : le joueur l’a tout de suite, et ne le voit annoncé qu’une fois', async () => {
    const p = await chef('Marraine'), a = await new Bot('Filleul').signup(); await a.open(); await a.wait('salon'); expect((await p.call('GET', `/api/admin/joueur/${a.id}`)).heros.sort()).toEqual(['archere', 'chevalier', 'mage']);
    expect((await p.call('POST', `/api/admin/cadeau/${a.id}`, { hero: 'cuisiniere' })).code).toBe(200); await a.wait('profil'); let me = (await a.call('GET', '/api/me')).me; expect(me.heroes.cuisiniere).toBeDefined(); expect(me.cadeaux).toMatchObject([{ de: 'Marraine', lot: { hero: 'cuisiniere' } }]);
    const r = await p.call('POST', `/api/admin/cadeau/${a.id}`, { hero: 'cuisiniere' }); expect(r.code).toBe(400); expect(r.error).toContain('déjà'); await p.call('POST', `/api/admin/cadeau/${a.id}`, { tpl: 'fromage', r: 2 }); await p.call('POST', `/api/admin/cadeau/${a.id}`, { tpl: 'l-mage', r: 3 });
    me = (await a.call('GET', '/api/me')).me; expect(me.cadeaux.map((c: any) => c.lot)).toEqual([{ hero: 'cuisiniere' }, { tpl: 'fromage', r: 2 }, { tpl: 'l-mage', r: 3 }]); expect(me.items.map((i: any) => i.tpl).sort()).toEqual(['fromage', 'l-mage']);
    // celui qui arrive pendant qu'on lit les premiers n'est pas perdu
    expect((await a.call('POST', '/api/cadeaux/vus', { jusqua: me.cadeaux[1].id })).me.cadeaux).toHaveLength(1); expect((await a.call('POST', '/api/cadeaux/vus', { jusqua: me.cadeaux[2].id })).me.cadeaux).toEqual([]); a.ws.close();
  });
  it('un cadeau impossible est refusé, et un joueur ne peut rien offrir', async () => {
    const p = await chef('Parrain'), a = await new Bot('Curieux').signup(); for (const l of [{}, { hero: 'personne' }, { tpl: 'fromage', r: 3 }, { tpl: 'l-mage', r: 1 }, { tpl: 'constructor', r: 0 }, { hero: 'mime', tpl: 'fromage', r: 0 }]) expect((await p.call('POST', `/api/admin/cadeau/${a.id}`, l)).code).toBe(400);
    expect((await p.call('POST', '/api/admin/cadeau/99999', { hero: 'mime' })).code).toBe(404); for (const [m, u] of [['POST', `/api/admin/cadeau/${a.id}`], ['GET', `/api/admin/joueur/${a.id}`], ['GET', '/api/admin/codes'], ['POST', '/api/admin/codes'], ['DELETE', '/api/admin/codes/1']] as const) expect((await a.call(m, u, m === 'POST' ? { hero: 'mime' } : undefined)).code, u).toBe(403); expect(app.store.items(a.id)).toHaveLength(0);
  });
  it('un code : sans souci de majuscules, une fois par compte, et pas plus de fois que prévu', async () => {
    const p = await chef('Souffleuse'), [a, b, c] = await Promise.all(['Oreille', 'Tympan', 'Lobe'].map((n) => new Bot(n).signup())); expect((await p.call('POST', '/api/admin/codes', { code: 'Tartine-7k4é', lot: { hero: 'mime' }, max: 2 })).codes[0]).toMatchObject({ texte: 'TARTINE-7K4É', lot: { hero: 'mime' }, max: 2, n: 0, qui: [] });
    const r = await a.call('POST', '/api/code', { code: ' tartine 7K4e ' }); expect(r).toMatchObject({ code: 200, lot: { hero: 'mime' } }); expect(r.me.heroes.mime).toBeDefined(); expect(r.me.cadeaux).toEqual([]); expect((await a.call('POST', '/api/code', { code: 'TARTINE-7K4E' })).error).toContain('déjà utilisé');
    app.store.unlock(b.id, 'mime'); expect((await b.call('POST', '/api/code', { code: 'tartine7k4e' })).error).toContain('n’est pas perdu'); expect(app.store.codes()[0].n).toBe(1); expect((await c.call('POST', '/api/code', { code: 'tartine7k4e' })).code).toBe(200); const d = await new Bot('Retard').signup(); expect((await d.call('POST', '/api/code', { code: 'tartine7k4e' })).error).toContain('a déjà servi');
    const l = (await p.call('GET', '/api/admin/codes')).codes; expect(l[0]).toMatchObject({ n: 2 }); expect(l[0].qui.sort()).toEqual(['Lobe', 'Oreille']); expect((await d.call('POST', '/api/code', { code: '' })).code).toBe(400); expect((await d.call('POST', '/api/code', {})).code).toBe(400);
  });
  it('un code d’objet sans limite ; doublon, trop court et suppression', async () => {
    const p = await chef('Chuchoteuse'), a = await new Bot('Paille').signup(); await p.call('POST', '/api/admin/codes', { code: 'CHAUSSETTE-99', lot: { tpl: 'chaussette', r: 2 }, max: null }); expect((await a.call('POST', '/api/code', { code: 'chaussette99' })).me.items).toMatchObject([{ tpl: 'chaussette', r: 2 }]);
    expect((await p.call('POST', '/api/admin/codes', { code: 'chaussette 99', lot: { hero: 'mime' }, max: 1 })).code).toBe(409); expect((await p.call('POST', '/api/admin/codes', { code: 'A-1', lot: { hero: 'mime' }, max: 1 })).code).toBe(400); expect((await p.call('POST', '/api/admin/codes', { code: 'BONNEIDEE', lot: { hero: 'mime' }, max: 0 })).code).toBe(400); expect((await p.call('POST', '/api/admin/codes', { code: 'BONNEIDEE', lot: { hero: 'mime' } })).code).toBe(400);
    const id = app.store.codes()[0].id; expect((await p.call('DELETE', `/api/admin/codes/${id}`)).codes.some((c: any) => c.id === id)).toBe(false); const b = await new Bot('Fetu').signup(); expect((await b.call('POST', '/api/code', { code: 'chaussette99' })).error).toContain('n’ouvre rien'); expect(app.store.items(a.id)).toHaveLength(1);
  });
  it('essayer des codes au hasard est vite freiné', async () => { const lent = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 3 })); const r0 = await lent.inject({ method: 'POST', url: '/api/register', headers: H, payload: { name: 'Devin', pass: 'escargot12' } }), cookie = `pw_session=${r0.cookies.find((c) => c.name === 'pw_session')!.value}`; const l: number[] = []; for (let i = 0; i < 5; i++) l.push((await lent.inject({ method: 'POST', url: '/api/code', headers: { ...H, cookie }, payload: { code: `essai${i}` } })).statusCode); await lent.close(); expect(l).toEqual([400, 400, 400, 429, 429]); });
});
