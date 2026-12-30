// « Bataille de château » au salon, avec de vraies connexions : chacun choisit son camp, les robots remplissent, la bataille tourne sur le serveur
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import type { FastifyInstance } from 'fastify';
import { PATIENCE, abattuB, type Bataille } from '@pw/engine';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { Hub } from '../src/rooms';
import os from 'node:os';
import path from 'node:path';
import { ajoute, change, equipesB, habille, monde, neufB, range, remplit, videB } from '../src/batailles';
let app: FastifyInstance, port = 0; const H = { 'x-party-wipe': '1' };
class Bot { cookie = ''; ws!: WebSocket; msgs: any[] = []; id = 0; constructor(public name: string) {}
  async call(method: 'GET' | 'POST', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; }
  async relie() { await new Promise<void>((ok, ko) => { this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { cookie: this.cookie } }); this.ws.on('open', () => ok()); this.ws.on('error', ko); this.ws.on('message', (d) => this.msgs.push(JSON.parse(String(d)))); }); }
  async entre() { const r = await this.call('POST', '/api/register', { name: this.name, pass: 'escargot12' }); this.id = r.me.id; await this.relie(); await this.wait('salon'); return this; }
  send(m: object) { this.ws.send(JSON.stringify(m)); }
  async wait(t: string, f: (m: any) => boolean = () => true, ms = 5000) { const end = Date.now() + ms; for (;;) { const i = this.msgs.findIndex((m) => m.t === t && f(m)); if (i >= 0) return this.msgs.splice(0, i + 1).at(-1); if (Date.now() > end) throw new Error(`${this.name} attend « ${t} »`); await new Promise((r) => setTimeout(r, 10)); } }
  salle = () => [...app.hub.rooms.values()].find((r) => r.seats.some((s) => s.uid === this.id))!;
}
const tous = (l: string[]) => Promise.all(l.map((n) => new Bot(n).entre()));
/** À la même table, en bataille, tous prêts */
const table = async (l: string[], n = 2) => { const T = await tous(l), a = T[0], code = a.salle().code; for (const b of T.slice(1)) { b.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.some((s: any) => s.id === b.id)); } a.send({ t: 'bat', v: true, n }); await a.wait('salon', (m) => m.room.bat?.n === n); for (const b of T.slice(1)) b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats.every((s: any) => s.host || s.ready)); return T; };
const finit = (b: Bataille, gagne: number) => { for (const [c, l] of b.tr.entries()) if (c !== gagne) for (const m of l) if (m.hp > 0) { m.hp = 0; abattuB(b.g[gagne], m, 0); } for (const m of b.ch) if (m.b!.c !== gagne) { m.hp = 0; abattuB(b.g[gagne], m, 0); } };
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 })); await app.listen({ port: 0, host: '127.0.0.1' }); port = (app.server.address() as { port: number }).port; });
afterAll(() => app.close());
afterEach(() => { for (const x of [...app.hub.socks.values()]) x.close(); app.hub.rooms.clear(); });

describe('les places', () => {
  it('les nouveaux vont où il y a le moins de monde, et chacun change comme il veut', () => { const B = neufB(); range(B, [1, 2, 3]); expect(monde(B, 0) + monde(B, 1)).toBe(3); expect(Math.abs(monde(B, 0) - monde(B, 1))).toBe(1); for (const u of [1, 2, 3]) expect(change(B, u, 1)).toBeNull(); expect(monde(B, 1)).toBe(3); expect(videB(B)).toBe(0); expect(change(B, 1, 2)).toBeTruthy(); });
  it('les robots remplissent les places libres, et rendent la leur à un humain', () => { const B = neufB(); range(B, [1, 2, 3]); for (const u of [1, 2, 3]) change(B, u, 0); remplit(B); expect(monde(B, 1)).toBe(3); while (!ajoute(B, 1)); expect(monde(B, 1)).toBe(4); expect(change(B, 1, 1)).toBeNull(); expect(monde(B, 1)).toBe(4); expect(B.bots).toHaveLength(3); });
  it('à trois châteaux, deux joueurs par camp au plus', () => { const B = neufB(); B.n = 3; range(B, [1, 2, 3, 4, 5, 6]); expect([0, 1, 2].map((c) => monde(B, c))).toEqual([2, 2, 2]); expect(change(B, 1, B.camps[1] ? 0 : 1)).toBeTruthy(); });
  it('l’hôte habille les robots, sauf avec un héros secret qu’il n’a pas', () => { const B = neufB(); range(B, [1]); remplit(B); const q = B.bots[0]; expect(q.team).toHaveLength(3); habille(B, q.id, ['mage', 'pretre'], []); expect(q.team).toEqual(['mage', 'pretre']); habille(B, q.id, ['vampire'], []); expect(q.team).toEqual(['mage', 'pretre']); habille(B, q.id, ['vampire'], ['vampire']); expect(q.team).toEqual(['vampire']); });
  it('trois héros quand on est seul de son camp, deux sinon', () => { const B = neufB(); range(B, [1, 2]); change(B, 1, 0); change(B, 2, 1); const s = (n: number) => ({ id: 'x', name: 'x', owned: [], pity: 0, heroes: (['chevalier', 'mage', 'pretre'] as const).slice(0, n).map((id) => ({ id, up: { pv: 4, force: 4, cadence: 4 }, items: [] })) }); expect(equipesB(B, [1, 2].map((uid) => ({ uid, setup: s }))).map((l) => l[0].heroes.length)).toEqual([3, 3]); ajoute(B, 0); const e = equipesB(B, [1, 2].map((uid) => ({ uid, setup: s }))); expect(e[0].map((q) => q.heroes.length)).toEqual([2, 2]); expect(e[0][1].heroes[0].up.pv).toBe(4); });
});
describe('au salon', () => {
  it('tout le monde peut jouer : l’hôte ouvre la bataille, chacun choisit son camp', async () => {
    const [a, b] = await tous(['Abella', 'Bertin']); b.send({ t: 'join', code: a.salle().code }); await a.wait('salon', (m) => m.room.seats.length === 2); b.send({ t: 'bat', v: true }); a.send({ t: 'bat', v: true }); const s = await b.wait('salon', (m) => m.room.bat); expect(Object.keys(s.room.bat.camps)).toHaveLength(2); const mien = s.room.bat.camps[b.id];
    b.send({ t: 'camp', c: 1 - mien }); await a.wait('salon', (m) => m.room.bat.camps[b.id] === 1 - mien); b.send({ t: 'botb' }); a.send({ t: 'botb' }); const z = await b.wait('salon', (m) => m.room.bat.bots.length === 2); expect(z.room.bat.bots.every((q: any) => q.c === mien || q.c === 1 - mien)).toBe(true);
    a.send({ t: 'boteq', id: z.room.bat.bots[0].id, team: ['mage'] }); await b.wait('salon', (m) => m.room.bat.bots[0].team.join() === 'mage'); a.send({ t: 'botx', id: z.room.bat.bots[0].id }); await b.wait('salon', (m) => m.room.bat.bots.length === 1); a.send({ t: 'bat', v: false }); await b.wait('salon', (m) => !m.room.bat);
  });
  it('seul, la bataille part sur l’appareil, et l’or gagné est borné', async () => {
    const [a] = await tous(['Solène']); a.send({ t: 'bat', v: true, niv: 0 }); const s = await a.wait('salon', (m) => m.room.bat); expect(s.room.bat.bots).toHaveLength(1); a.send({ t: 'start' }); const m = await a.wait('bat'); expect(m.equipes).toHaveLength(2); expect(m.equipes[m.c][0].id).toBe(String(a.id)); expect(m.niv).toBe(0);
    app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - 600e3, m.run); const or = a.salle() && app.store.user(a.id)!.gold, r = await a.call('POST', '/api/run', { run: m.run, r: { t: 600, lvl: 9, gold: 99999, kills: 50, bosses: 9, chests: 9, pity: 0, fresh: [], items: [], team: ['chevalier'], best: null, cause: '', killer: 'bravo', hero: null, betes: { slime: 40 } } }); expect(r.code).toBe(200); const u = app.store.user(a.id)!; expect(u.gold - or).toBeGreaterThan(600); expect(u.gold - or).toBeLessThan(2200); expect(u.best).toBe(0); expect(u.bosses).toBe(0);
  });
  it('trois châteaux refusent un septième joueur, et un château vide empêche de partir', async () => { const [a] = await table(['Alizée', 'Basile']); const B = a.salle().bat!; B.bots = []; B.camps = { [a.id]: 0, [Object.keys(B.camps).map(Number).find((k) => k !== a.id)!]: 0 }; a.send({ t: 'start' }); expect((await a.wait('err')).m).toContain('robot'); });
});
describe('la bataille sur le serveur', () => {
  it('deux joueurs face à face : chacun voit son camp en premier, et la fin paie les deux', async () => {
    const [a, b] = await table(['Ernest', 'Félicie']); const B = a.salle().bat!; expect(B.camps[a.id]).not.toBe(B.camps[b.id]); a.send({ t: 'start' }); const p = await a.wait('partie'); expect(p.bat).toBe(1); await b.wait('partie'); const s = (await a.wait('s')).s, z = (await b.wait('s')).s; expect(s.pl[0].id).toBe(String(a.id)); expect(z.pl[0].id).toBe(String(b.id)); expect(s.pl[1].en).toBe(1); expect(s.bat.c).toBe(B.camps[a.id]); expect(s.bat.l.length).toBe(7);
    a.send({ t: 'in', x: 1, y: 0 }); await a.wait('s', (m) => m.s.pl[0].x !== s.pl[0].x); a.send({ t: 'vis' }); await a.wait('s', (m) => m.s.bat.vi === 1); const or = [a, b].map((q) => app.store.user(q.id)!.gold), bt = a.salle().bt!; bt.t = PATIENCE / 2; finit(bt, B.camps[a.id]);
    const f = await a.wait('fin'), g = await b.wait('fin'); expect(f.r[0].killer).toBe('bravo'); expect(g.r[0].killer).toBe('chateau'); expect(f.bat.g).toBe(B.camps[a.id]); expect(f.bat.camps).toHaveLength(2); const plus = [a, b].map((q, i) => app.store.user(q.id)!.gold - or[i]); expect(plus[0]).toBe(f.r[0].gold); expect(plus[0]).toBeGreaterThan(plus[1]); expect(plus[1]).toBeGreaterThan(0); expect(a.salle().game).toBeNull(); expect(a.salle().bat).toBeTruthy();
  });
  it('un joueur perd la liaison : les autres l’apprennent, un robot garde sa place, il la retrouve', async () => {
    const [a, b] = await table(['Gaston', 'Hélène']); a.send({ t: 'start' }); await a.wait('s'); await b.wait('s'); b.ws.close(); const s = await a.wait('s', (m) => m.s.ev.some((e: any) => e.e === 'bk')); expect(s.s.ev.find((e: any) => e.e === 'bk')).toMatchObject({ k: 'part', n: 'Hélène' }); expect(s.s.pl.find((p: any) => p.id === String(b.id)).on).toBe(0);
    const bt = a.salle().bt!, p = bt.g.flatMap((g) => g.players).find((q) => q.id === String(b.id))!, x = p.x, y = p.y; bt.t += 60; await a.wait('s', () => Math.hypot(p.x - x, p.y - y) > 60, 9000); b.msgs = []; await b.relie(); expect((await b.wait('partie')).bat).toBe(1); await a.wait('s', (m) => m.s.ev.some((e: any) => e.e === 'bk' && e.k === 'revient')); expect(p.on).toBe(true); await b.wait('s');
  }, 15000);
  it('celui qui abandonne peut revenir ; quand plus personne ne joue, la bataille s’arrête', async () => { const [a, b] = await table(['Irène', 'Jules']); a.send({ t: 'start' }); await a.wait('s'); await b.wait('s'); b.send({ t: 'quit' }); await b.wait('salon', (m) => m.room.play && m.room.inside); b.send({ t: 'back' }); await b.wait('partie'); b.send({ t: 'quit' }); await b.wait('salon'); a.send({ t: 'quit' }); await b.wait('salon', (m) => !m.room.play); expect(a.salle().bt).toBeNull(); });
  it('à trois châteaux, avec un robot et un spectateur', async () => {
    const [a, b, c] = await tous(['Kléber', 'Louise', 'Marcel']); for (const q of [b, c]) { q.send({ t: 'join', code: a.salle().code }); await a.wait('salon', (m) => m.room.seats.some((s: any) => s.id === q.id)); } c.send({ t: 'spec', v: true }); await a.wait('salon', (m) => m.room.seats.some((s: any) => s.spec)); a.send({ t: 'bat', v: true, n: 3 }); const s = await a.wait('salon', (m) => m.room.bat?.n === 3); expect(s.room.bat.bots).toHaveLength(1); expect(s.room.bat.camps[c.id]).toBeUndefined();
    b.send({ t: 'ready', v: true }); await a.wait('salon', (m) => m.room.seats.find((q: any) => q.id === b.id).ready); a.send({ t: 'start' }); const v = (await a.wait('s')).s; expect(v.pl.map((p: any) => p.en ?? 0)).toEqual([0, 1, 2]); expect((await c.wait('partie')).spec).toBe(1); expect((await c.wait('s')).s.pl).toHaveLength(3);
  });
  it('revenir à l’aventure rend à l’équipe sa taille, et un nouveau venu a toujours un héros', async () => {
    const [a] = await tous(['Prune']), places = app.store.user(a.id)!.slots; expect(a.salle().seats[0].team.length).toBeGreaterThan(0); expect(places).toBeLessThan(3);
    a.send({ t: 'bat', v: true, n: 2 }); await a.wait('salon', (m) => !!m.room.bat); a.send({ t: 'team', team: ['chevalier', 'archere', 'mage'] }); await a.wait('salon', (m) => m.room.seats[0].team.length === 3); a.send({ t: 'bat', v: false }); await a.wait('salon', (m) => !m.room.bat); expect(a.salle().seats[0].team).toHaveLength(places);
  });
  it('un redémarrage du serveur garde la bataille', async () => {
    const [a] = await table(['Nestor', 'Odile']); a.send({ t: 'start' }); await a.wait('s'); const f = path.join(os.tmpdir(), `pw-${process.pid}-${Date.now()}.json`), hub = app.hub as unknown as { file: string | null }; hub.file = f; app.hub.save(); hub.file = null; const t = a.salle().bt!.t, h2 = new Hub(app.store, (m) => { throw new Error(m); }, f), r = [...h2.rooms.values()][0];
    try { expect(r.bt!.g).toHaveLength(2); expect(r.game).toBe(r.bt!.g[0]); await new Promise((ok) => setTimeout(ok, 400)); expect(r.bt!.t).toBeGreaterThan(t + .2); expect(r.bt!.sb).toHaveLength(2); } finally { h2.stop(); }
  });
});
