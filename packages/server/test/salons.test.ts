// « Trouver un salon » et les badges, avec de vraies connexions
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { Store, openDb } from '../src/db';
import type { Salon } from '../src/rooms';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
let app: FastifyInstance, port = 0; const H = { 'x-party-wipe': '1' };
class Bot { cookie = ''; ws!: WebSocket; msgs: any[] = []; id = 0; vu = 0; constructor(public name: string) {}
  async call(method: 'GET' | 'POST', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; }
  async entre() { const r = await this.call('POST', '/api/register', { name: this.name, pass: 'escargot12' }); this.id = r.me.id; await new Promise<void>((ok, ko) => { this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { cookie: this.cookie } }); this.ws.on('open', () => ok()); this.ws.on('error', ko); this.ws.on('message', (d) => this.msgs.push(JSON.parse(String(d)))); }); await this.wait('salon'); return this; }
  send(m: object) { this.ws.send(JSON.stringify(m)); }
  async wait(t: string, f: (m: any) => boolean = () => true, ms = 4000) { const end = Date.now() + ms; for (;;) { const i = this.msgs.findIndex((m) => m.t === t && f(m)); if (i >= 0) return this.msgs.splice(0, i + 1).at(-1); if (Date.now() > end) throw new Error(`${this.name} attend « ${t} »`); await new Promise((r) => setTimeout(r, 10)); } }
  /** La liste, sans se faire freiner */
  liste = (): Salon[] => app.hub.liste(this.id);
  salle = () => [...app.hub.rooms.values()].find((r) => r.seats.some((s) => s.uid === this.id))!;
}
const tous = (l: string[]) => Promise.all(l.map((n) => new Bot(n).entre()));
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 })); await app.listen({ port: 0, host: '127.0.0.1' }); port = (app.server.address() as { port: number }).port; });
afterAll(() => app.close());
/** Chaque essai part sans salon ouvert : ceux d'avant ferment en partant */
afterEach(() => { for (const x of [...app.hub.socks.values()]) x.close(); app.hub.rooms.clear(); });

describe('la place du Maître', () => {
  it('le dernier adversaire part regarder : le Maître rend l’encrier au lieu de rester seul derrière son paravent', async () => {
    const [a, b] = await tous(['Encrier', 'Lassée']); app.store.db.prepare('UPDATE users SET maitres=1 WHERE id=?').run(a.id); b.send({ t: 'join', code: a.salle().code }); await a.wait('salon', (m) => m.room.seats.length === 2); a.send({ t: 'role', v: true }); await b.wait('salon', (m) => m.room.seats[0].mj);
    b.send({ t: 'spec', v: true }); const r = (await a.wait('salon', (m) => m.room.seats[1].spec)).room; expect(r.seats[0].mj).toBeUndefined(); expect(r.seats[0].team.length).toBeGreaterThan(0); a.send({ t: 'start' }); expect(await a.wait('partie')).toBeTruthy(); for (const x of [a, b]) x.ws.close();
  });
});
describe('trouver un salon', () => {
  it('fermé au départ ; ouvert, il est dans la liste des autres, sans son code, et on y entre', async () => {
    const [a, b] = await tous(['Ouvreuse', 'Passant']); expect(b.liste()).toEqual([]); a.send({ t: 'porte', v: 'ouvert' }); expect((await a.wait('salon')).room).toMatchObject({ porte: 'ouvert', tous: false });
    const l = b.liste(), s = l[0]; expect(l).toHaveLength(1); expect(s).toMatchObject({ hote: 'Ouvreuse', region: 'plaine', n: 1, cle: false, t: null }); expect(s.non).toBeUndefined(); expect(s.team.length).toBeGreaterThan(0); expect(JSON.stringify(l)).not.toContain(a.salle().code); expect(a.liste()).toEqual([]);
    b.send({ t: 'liste' }); expect((await b.wait('liste')).l).toHaveLength(1); b.send({ t: 'entre', no: s.no }); await b.wait('entre'); expect(a.salle().seats.map((q) => q.name)).toEqual(['Ouvreuse', 'Passant']);
    // seul un hôte règle la porte ; refermée, elle sort de la liste, et personne n'est mis dehors
    const c = await new Bot('Curieux').entre(); b.send({ t: 'porte', v: 'amis' }); await new Promise((r) => setTimeout(r, 60)); expect(c.liste()).toHaveLength(1); a.send({ t: 'porte', v: 'amis' }); await expect.poll(() => c.liste()).toEqual([]); expect(a.salle().seats).toHaveLength(2); c.send({ t: 'entre', no: s.no }); expect((await c.wait('refus')).m).toContain('fermé sa porte'); for (const x of [a, b, c]) x.ws.close();
  });
  it('mot de passe : il en faut un, seul l’hôte le voit, et le portier se lasse au bout de cinq essais', async () => {
    const [a, b, c] = await tous(['Secrète', 'Tâtonneur', 'Invitée']); a.send({ t: 'porte', v: 'mdp', mdp: '   ' }); expect((await a.wait('err')).m).toContain('mot de passe'); expect(a.salle().porte).toBeUndefined();
    a.send({ t: 'porte', v: 'mdp', mdp: ' patate ' }); expect((await a.wait('salon', (m) => m.room.porte === 'mdp')).room.mdp).toBe('patate'); const s = b.liste()[0]; expect(s.cle).toBe(true); expect(JSON.stringify(s)).not.toContain('patate');
    c.send({ t: 'entre', no: s.no, mdp: 'patate' }); expect((await c.wait('salon', (m) => m.room.seats.length === 2)).room.mdp).toBe(''); await c.wait('entre');
    for (let i = 0; i < 5; i++) { b.send({ t: 'entre', no: s.no, mdp: 'navet' }); expect((await b.wait('refus')).m).toContain('pas le mot de passe'); } b.send({ t: 'entre', no: s.no, mdp: 'patate' }); expect((await b.wait('refus')).m).toContain('Trop d’essais');
    // avec le code, un ami n'a pas besoin du mot de passe
    b.send({ t: 'join', code: a.salle().code }); await expect.poll(() => a.salle().seats.length).toBe(3); for (const x of [a, b, c]) x.ws.close();
  });
  it('carte pas débloquée : refusé, sauf si l’hôte accepte', async () => {
    const [a, b] = await tous(['Alpiniste', 'Débutant']); app.store.db.prepare('UPDATE users SET best=9999 WHERE id=?').run(a.id); a.send({ t: 'region', r: 'montagne' }); await a.wait('salon', (m) => m.room.region === 'montagne'); a.send({ t: 'porte', v: 'ouvert' }); await a.wait('salon', (m) => m.room.porte === 'ouvert');
    const s = b.liste()[0]; expect(s.non).toBe('zone'); b.send({ t: 'entre', no: s.no }); expect((await b.wait('refus')).m).toContain('Les cimes frisquettes'); a.send({ t: 'porte', v: 'ouvert', tous: true }); await a.wait('salon', (m) => m.room.tous); expect(b.liste()[0].non).toBeUndefined(); b.send({ t: 'entre', no: s.no }); expect((await a.wait('salon', (m) => m.room.seats.length === 2)).room.presse).toEqual(['Débutant']); for (const x of [a, b]) x.ws.close();
  });
  it('un exclu ne rentre pas ; un hôte absent ou parti jouer seul ne se montre pas', async () => {
    const [a, b, c] = await tous(['Portière', 'Pénible', 'Témoin']); a.send({ t: 'porte', v: 'ouvert' }); await a.wait('salon'); const { no } = b.liste()[0]; b.send({ t: 'entre', no }); await b.wait('entre'); a.send({ t: 'kick', id: b.id }); await b.wait('exclu'); expect(b.liste()[0].non).toBe('exclu'); b.send({ t: 'entre', no }); expect((await b.wait('refus')).m).toContain('exclu'); expect(c.liste()[0].non).toBeUndefined();
    a.send({ t: 'seul', v: true }); await expect.poll(() => c.liste()).toEqual([]); a.send({ t: 'seul', v: false }); await expect.poll(() => c.liste().length).toBe(1); a.ws.close(); await expect.poll(() => c.liste()).toEqual([]); for (const x of [b, c]) x.ws.close();
  });
  it('une partie en cours se montre après les salons qui attendent, et on y entre pour regarder', async () => {
    const [a, b, c, d] = await tous(['Partante', 'Suiveuse', 'Attente', 'Badaud']); a.send({ t: 'porte', v: 'ouvert' }); await a.wait('salon', (m) => m.room.porte === 'ouvert'); b.send({ t: 'entre', no: b.liste()[0].no }); await b.wait('entre'); b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1]?.ready); a.send({ t: 'start' }); await b.wait('partie');
    c.send({ t: 'porte', v: 'ouvert' }); await c.wait('salon', (m) => m.room.porte === 'ouvert'); const l = d.liste(); expect(l.map((s) => s.hote)).toEqual(['Attente', 'Partante']); expect(l[1].t).toBeGreaterThanOrEqual(0); b.send({ t: 'entre', no: l[0].no }); expect((await b.wait('refus')).m).toContain('Finis d’abord');
    d.send({ t: 'entre', no: l[1].no }); await d.wait('entre'); d.send({ t: 'back' }); expect((await d.wait('partie')).spec).toBe(1); for (const x of [a, b, c, d]) x.ws.close();
  });
});

describe('les badges', () => {
  it('une partie à plusieurs d’une minute en donne un, annoncé une seule fois, et le salon le voit', async () => {
    const [a, b] = await tous(['Médaillée', 'Compagnon']); b.send({ t: 'join', code: a.salle().code }); await a.wait('salon', (m) => m.room.seats.length === 2); const joue = async (t: number) => { b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats[1].ready); a.send({ t: 'start' }); await b.wait('partie'); const g = a.salle().game!; g.t = t; g.over = { killer: 'gelee', hero: null, cause: 'x', t }; await b.wait('fin'); await a.wait('fin'); };
    await joue(40); expect((await a.call('GET', '/api/me')).me.badges).toEqual([]); await joue(75); const me = (await a.call('GET', '/api/me')).me; expect(me.badges).toEqual([['multi', 1]]); expect(me.badgesNeufs).toEqual([['multi', 1]]); expect(me.faits.multi).toBe(1);
    expect((await a.call('POST', '/api/badges/vus')).me.badgesNeufs).toEqual([]); for (let i = 0; i < 4; i++) await joue(70); expect((await a.call('GET', '/api/me')).me).toMatchObject({ badges: [['multi', 2]], badgesNeufs: [['multi', 2]] }); expect((await b.wait('salon', (m) => m.room.seats[0].badges.length > 0)).room.seats[0].badges).toEqual([['multi', 2]]); for (const x of [a, b]) x.ws.close();
  });
  it('le dragon, le cran le plus haut et le paravent', async () => {
    const s = new Store(openDb(':memory:')), a = s.create('Anna', null).id; s.decore(a); expect(s.badges(a)).toEqual([]); s.db.prepare("INSERT INTO faits(user,k,n) VALUES(?,'papy',1),(?,'mjp',21)").run(a, a); s.db.prepare('UPDATE users SET cran=3 WHERE id=?').run(a); s.decore(a); expect(s.badges(a)).toEqual([['dragon', 1], ['cran', 3], ['maitre', 3]]); s.db.prepare('UPDATE users SET cran=0 WHERE id=?').run(a); s.decore(a); expect(s.badges(a)).toContainEqual(['cran', 3]); // un badge ne se reprend pas
    const chef = s.create('Chef', null, 'admin').id; s.decore(chef); expect(s.badges(chef)).toEqual([]); // ses crans sont ouverts d'office : pas de badge pour ça
  });
  it('migration 16 : les anciennes parties comptent', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mig16-')); let db = openDb(d, 15); db.prepare("INSERT INTO users(name,key,created,seen,cran) VALUES('Ancien','ancien',1,1,2),('Neuf','neuf',1,1,0)").run(); const r = db.prepare('INSERT INTO runs(id,user,start,solo,done,t) VALUES(?,1,1,?,?,?)'); for (let i = 0; i < 4; i++) r.run(`m${i}`, 0, 5, 200); r.run('courte', 0, 5, 20); r.run('seule', 1, 5, 900); r.run('ouverte', 0, null, null); db.prepare("INSERT INTO faits(user,k,n) VALUES(1,'mjh',1),(1,'mjm',2),(1,'mjd',1)").run(); db.close();
    db = openDb(d); const s = new Store(db); expect(s.faits(1)).toMatchObject({ multi: 7, mjp: 4 }); expect(s.faits(2)).toEqual({}); s.decoreTous(); expect(s.badges(1)).toEqual([['cran', 2], ['multi', 2], ['maitre', 1]]); expect(s.badgesNeufs(1)).toHaveLength(3); expect(s.badges(2)).toEqual([]); db.close(); fs.rmSync(d, { recursive: true, force: true });
  });
});
