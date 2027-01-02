// Les parties hébergées par un joueur : le serveur présente les joueurs, passe les images, garde de quoi reprendre ailleurs, et relit le bilan.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import type { FastifyInstance } from 'fastify';
import { EN_JEU, Moteur, VERSION, archive, demarre, relit, solde, type EnJeu, type Siege } from '@pw/engine';
import { Decodeur, Encodeur, desserre, sain, serre } from '../../client/src/heberge/codec';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { soldeSur } from '../src/bilan';
let app: FastifyInstance, port = 0; const H = { 'x-party-wipe': '1' }, dors = (ms: number) => new Promise((r) => setTimeout(r, ms));
class Bot { cookie = ''; ws!: WebSocket; msgs: any[] = []; bin: Buffer[] = []; id = 0; /** Le salon, tel que reçu en dernier */ room: any; constructor(public name: string) {}
  async call(method: 'GET' | 'POST', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; }
  /** `v` vide : l'appareil ne dit pas encore ce qu'il sait faire */
  async entre(pc = true, v = VERSION) { if (!this.id) { const r = await this.call('POST', '/api/register', { name: this.name, pass: 'escargot12' }); this.id = r.me.id; } await new Promise<void>((ok, ko) => { this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { cookie: this.cookie } }); this.ws.on('open', () => ok()); this.ws.on('error', ko); this.ws.on('message', (d, b) => { if (b) this.bin.push(d as Buffer); else { const m = JSON.parse(String(d)); if (m.t === 'salon') this.room = m.room; this.msgs.push(m); } }); }); if (v) this.send({ t: 'machine', v, pc, c: 8 }); return this; }
  send(m: object) { this.ws.send(JSON.stringify(m)); }
  octets(k: number, n: number, b: Uint8Array) { const t = Buffer.alloc(5); t[0] = k; t.writeUInt32LE(n, 1); this.ws.send(Buffer.concat([t, b])); }
  async wait(t: string, f: (m: any) => boolean = () => true, ms = 4000) { const end = Date.now() + ms; for (;;) { const i = this.msgs.findIndex((m) => m.t === t && f(m)); if (i >= 0) return this.msgs.splice(0, i + 1).at(-1); if (Date.now() > end) throw new Error(`${this.name} attend « ${t} »`); await dors(10); } }
  salle = () => [...app.hub.rooms.values()].find((r) => r.seats.some((s) => s.uid === this.id))!;
}
beforeAll(async () => { app = await buildApp({ ...loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 }), calcul: 'joueurs' }); await app.listen({ port: 0, host: '127.0.0.1' }); port = (app.server.address() as { port: number }).port; });
afterAll(() => app.close());
/** Un salon de ces joueurs, tous prêts. `tel` : ceux qui sont au téléphone. */
const table = async (noms: string[], tel: string[] = []) => { const l: Bot[] = []; for (const n of noms) l.push(await new Bot(n).entre(!tel.includes(n))); const a = l[0]; await a.wait('salon'); const code = a.salle().code; for (const b of l.slice(1)) { b.send({ t: 'join', code }); await a.wait('salon', (m) => m.room.seats.some((s: any) => s.id === b.id)); b.send({ t: 'ready', v: true }); } if (l.length > 1) await a.wait('salon', (m) => m.room.seats.every((s: any) => s.host || s.ready)); return l; };
/** Ce que fait l'appareil d'un hôte : il part du départ, avance, et envoie une image à chacun */
const joue = (d: any, S: Siege[], secondes: number): { e: EnJeu; vues: Map<string, any> } => { const vues = new Map<string, any>(), M = new Moteur({ envoie: (id, s) => { vues.set(id, s); }, plein: () => false, charge: () => 0 }), e = d.k ? demarre(d) : d; for (let i = 0; i < secondes * 30; i++) { M.avance(e, S, 1 / 30); for (const p of e.game?.players ?? []) for (const h of p.heroes) { h.dead = 0; h.hp = h.max; } } return { e, vues }; }; // personne ne pilote : sans ce coup de pouce, une équipe sur dix ne finirait pas la minute

describe('une partie hébergée par un joueur', () => {
  it('l’ordinateur passe avant le téléphone, un hôte peut en décider autrement, et une autre version n’héberge pas', async () => {
    const [a, b] = await table(['Telma', 'Ordan'], ['Telma']); expect(a.room).toMatchObject({ chez: b.id }); expect(a.salle().seats.map((s) => s.uid)).toEqual([a.id, b.id]);
    b.send({ t: 'chez', id: b.id }); a.send({ t: 'chez', id: a.id }); expect((await a.wait('salon', (m) => m.room.voulu)).room).toMatchObject({ chez: a.id, voulu: a.id }); a.send({ t: 'chez', id: 0 }); expect((await a.wait('salon', (m) => !m.room.voulu)).room.chez).toBe(b.id);
    b.send({ t: 'machine', v: '0.1.0', pc: true, c: 8 }); expect((await a.wait('salon', (m) => m.room.chez === a.id)).room.seats.find((s: any) => s.id === b.id).machine).toBeUndefined(); for (const q of [a, b]) q.ws.close();
  });
  it('le serveur passe les images et les ordres sans rien calculer, et le bilan est relu', async () => {
    const [a, b] = await table(['Hotesse', 'Convive']); a.send({ t: 'start' }); const h = await a.wait('heberge'); expect(h).toMatchObject({ n: 1 }); expect(h.depart.setups).toHaveLength(2); const pa = await a.wait('partie'), pb = await b.wait('partie'); expect(pa).toMatchObject({ p: h.p, n: 1, hote: a.id }); expect(pb).toMatchObject({ p: h.p, n: 1, hote: a.id, direct: 1 }); expect(pa.direct).toBeUndefined(); expect(a.salle().game).toBeNull();
    expect((await app.inject('/api/health')).json()).toMatchObject({ games: 1, chez: 1 });
    // les images : une entière, puis de petites différences
    const { e, vues } = joue(h.depart, h.l, 2), c = new Encodeur(), d = new Decodeur(), i1 = c.code(vues.get(String(b.id))), M = new Moteur({ envoie: (id, s) => { vues.set(id, s); }, plein: () => false, charge: () => 0 }); a.octets(1, b.id, i1); for (let i = 0; i < 4; i++) M.avance(e, h.l, 1 / 30); const i2 = c.code(vues.get(String(b.id))); a.octets(1, b.id, i2); await expect.poll(() => b.bin.length).toBe(2); expect(b.bin[0][0]).toBe(1); expect((d.lit(b.bin[0].subarray(1)) as any).pl).toHaveLength(2); expect((d.lit(b.bin[1].subarray(1)) as any).t).toBeGreaterThan(1.9); expect(i2.length).toBeLessThan(i1.length / 2); expect(a.bin).toHaveLength(0);
    // un ordre passe par le serveur quand la liaison directe manque ; un invité ne parle pas à la place de l'hôte
    b.send({ t: 'in', x: 1, y: 0 }); expect(await a.wait('h-de')).toMatchObject({ p: h.p, de: String(b.id), m: { t: 'in', x: 1, y: 0 } }); b.send({ t: 'h-fin', p: h.p, n: 1, solde: {} }); b.octets(2, 9999, serre('{}')); b.octets(1, a.id, i1); b.send({ t: 'rtc', p: h.p, a: a.id, d: { o: 'x' } }); expect(await a.wait('rtc')).toMatchObject({ de: b.id, d: { o: 'x' } }); expect(a.salle().loin!.etat).toBeUndefined(); expect(a.bin).toHaveLength(0);
    b.send({ t: 'neuf', p: h.p }); expect(await a.wait('h-neuf')).toMatchObject({ de: b.id });
    // le bilan : borné par l'horloge, et chacun reçoit le sien
    e.game!.over = { killer: 'gelee', hero: null, cause: 'x', t: 60 }; const s = solde(e); s.all[0].gold = 9e6; s.all[1].gold = 12; s.all[1].t = 9000; a.send({ t: 'h-fin', p: h.p, n: 1, solde: s }); expect(await a.wait('h-recu')).toMatchObject({ p: h.p }); const fa = await a.wait('fin'), fb = await b.wait('fin'); expect(fa.r).toHaveLength(2); expect(fa.r[0].gold).toBeLessThan(5000); expect(fb.r[1]).toMatchObject({ gold: 12 }); expect(fb.r[1].t).toBeLessThan(60); expect((await b.call('GET', '/api/me')).me).toMatchObject({ gold: 12, runs: 1 }); expect(a.salle().loin).toBeFalsy(); for (const q of [a, b]) q.ws.close();
  });
  it('les essais de l’admin passent par le serveur, qui vérifie que c’est lui ; un invité ne les donne pas à l’hôte', async () => {
    const [a, b] = await table(['Accueil', 'Veilleur']); app.store.db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(b.id); a.send({ t: 'chez', id: a.id }); await a.wait('salon', (m) => m.room.voulu); a.send({ t: 'start' }); const h = await a.wait('heberge'); await b.wait('partie');
    a.send({ t: 'essai', k: 'golem' }); b.send({ t: 'essai', k: 'pose:lion' }); expect(await a.wait('h-essai')).toEqual({ t: 'h-essai', p: h.p, de: String(b.id), k: 'pose:lion' }); expect(a.msgs.some((m) => m.t === 'h-essai')).toBe(false); b.send({ t: 'essai', k: 'z'.repeat(900) }); expect((await a.wait('h-essai')).k).toHaveLength(40); expect(EN_JEU.has('essai')).toBe(false);
    // la même chose quand c'est le serveur qui calcule
    a.send({ t: 'h-non', p: h.p, n: 1 }); await b.wait('heberge', (m) => m.n === 2); a.send({ t: 'machine', v: '0.0.1', pc: true, c: 8 }); await a.wait('salon', (m) => !m.room.seats.find((s: any) => s.id === a.id).machine); b.send({ t: 'h-non', p: h.p, n: 2 }); await b.wait('partie', (m) => !m.p); const g = b.salle().game!; b.send({ t: 'essai', k: 'pose:lion' }); await expect.poll(() => g.mobs.filter((m) => m.k === 'lion').length).toBeGreaterThan(1); const n = g.mobs.filter((m) => m.k === 'dragonneau').length; a.send({ t: 'essai', k: 'pose:dragonneau' }); await dors(120); expect(g.mobs.filter((m) => m.k === 'dragonneau').length).toBe(n); for (const q of [a, b]) q.ws.close();
  });
  it('l’hôte s’en va : la partie reprend chez un autre là où elle en était, puis sur le serveur s’il ne reste aucun appareil', async () => {
    const [a, b, c] = await table(['Partante', 'Suivant', 'Vieille']); c.send({ t: 'machine', v: '0.0.1', pc: true, c: 8 }); a.send({ t: 'chez', id: a.id }); await a.wait('salon', (m) => m.room.voulu); a.send({ t: 'start' }); const h = await a.wait('heberge'), { e } = joue(h.depart, h.l, 3); a.octets(2, Math.round(e.game!.t * 10), serre(archive(e))); await expect.poll(() => a.salle().loin?.etat).toBeTruthy(); await b.wait('partie');
    a.send({ t: 'quit' }); const k = await b.wait('heberge'); expect(k).toMatchObject({ p: h.p, n: 2, suite: 1 }); expect(k.depart).toBeUndefined(); await expect.poll(() => b.bin.length).toBe(1); expect(b.bin[0][0]).toBe(2); expect(relit(desserre(b.bin[0].subarray(1)))!.game!.t).toBeCloseTo(e.game!.t, 5); expect(await a.wait('h-stop')).toMatchObject({ p: h.p }); expect(await c.wait('partie', (m) => m.n === 2)).toMatchObject({ hote: b.id });
    a.octets(2, 1, serre('{"v":1}')); a.send({ t: 'h-fin', p: h.p, n: 1, solde: solde(e) }); await a.wait('h-recu'); expect(a.salle().loin!.hote).toBe(b.id); // l'ancien hôte n'a plus la parole
    b.send({ t: 'h-non', p: h.p, n: 2 }); // il n'y arrive pas non plus, et la seule autre machine a une vieille version : elle revient chez la première seulement si elle joue encore
    const s = await c.wait('partie', (m) => !m.p); expect(s.seed).toBe(h.depart.seed); const g = a.salle().game!; expect(g.t).toBeGreaterThanOrEqual(3 - .2); await expect.poll(() => g.t).toBeGreaterThan(e.game!.t + .3); expect((await c.wait('s')).s.pl).toHaveLength(3); for (const q of [a, b, c]) q.ws.close();
  });
  it('une coupure : l’hôte qui revient garde sa partie ; s’il a rechargé sa page, on la lui rend ; s’il tarde, un autre la prend', async () => {
    const [a, b] = await table(['Coupure', 'Patiente']); a.send({ t: 'chez', id: a.id }); await a.wait('salon', (m) => m.room.voulu); a.send({ t: 'start' }); const h = await a.wait('heberge'), { e } = joue(h.depart, h.l, 2); a.octets(2, 20, serre(archive(e))); await expect.poll(() => a.salle().loin?.etat).toBeTruthy(); await b.wait('partie');
    a.ws.close(); await expect.poll(() => a.salle().loin!.muet).toBeTruthy(); a.msgs = []; await a.entre(); expect(await a.wait('h-la')).toEqual({ t: 'h-la', p: h.p, n: 1 }); a.send({ t: 'h-oui', p: h.p, n: 1 }); await expect.poll(() => a.salle().loin!.muet).toBeUndefined(); expect(a.salle().loin!.n).toBe(1);
    a.ws.close(); await expect.poll(() => a.salle().loin!.muet).toBeTruthy(); a.msgs = []; a.bin = []; await a.entre(); await a.wait('h-la'); a.send({ t: 'chez', id: a.id }); a.send({ t: 'h-non', p: h.p, n: 1, vide: true }); await expect.poll(() => a.salle().loin!.n).toBe(2); const hote = a.salle().loin!.hote === a.id ? a : b, autre = hote === a ? b : a; expect(await hote.wait('heberge')).toMatchObject({ n: 2, suite: 1 });
    // il ne répond plus : l'autre s'en plaint, et la partie change de maison
    autre.send({ t: 'h-perdu' }); expect(await hote.wait('h-ping')).toMatchObject({ p: h.p }); hote.send({ t: 'h-pong', p: h.p }); await expect.poll(() => a.salle().loin!.appel).toBeUndefined(); autre.send({ t: 'h-perdu' }); await hote.wait('h-ping'); expect(await autre.wait('heberge', undefined, 6000)).toMatchObject({ n: 3, suite: 1 }); for (const q of [a, b]) q.ws.close();
  }, 15000);
  it('jamais de liaison directe dans un salon ouvert à tous, ni avec un joueur qui la refuse', async () => {
    const [a, b] = await table(['Ouverte', 'Discret']); a.send({ t: 'porte', v: 'ouvert' }); await a.wait('salon', (m) => m.room.porte === 'ouvert'); a.send({ t: 'start' }); const p = await b.wait('partie'); expect(p.direct).toBeUndefined(); const h = p.hote === a.id ? a : b, i = h === a ? b : a; i.send({ t: 'rtc', p: p.p, a: h.id, d: { o: 'x' } }); i.send({ t: 'in', x: 0, y: 1 }); await h.wait('h-de'); expect(h.msgs.some((m) => m.t === 'rtc')).toBe(false); for (const q of [a, b]) q.ws.close();
    const [c, d] = await table(['Amicale', 'Prudent']); expect((await d.call('POST', '/api/settings', { direct: false })).code).toBe(200); c.send({ t: 'start' }); expect((await d.wait('partie')).direct).toBeUndefined(); for (const q of [c, d]) q.ws.close();
  });
});
it('tout le monde est parti : la partie attend, puis repart chez le premier revenu, même s’il tarde à se présenter', async () => {
  const [a, b] = await table(['Revenante', 'Lasse']); a.send({ t: 'start' }); await expect.poll(() => a.salle().loin).toBeTruthy(); const h = a.salle().loin!.hote === a.id ? a : b, o = h === a ? b : a, d = await h.wait('heberge'), { e } = joue(d.depart, d.l, 3); h.octets(2, 30, serre(archive(e))); await expect.poll(() => h.salle().loin?.etat).toBeTruthy();
  o.send({ t: 'quit' }); await expect.poll(() => h.salle().seats.find((s) => s.uid === o.id)?.where).toBe('salon'); h.send({ t: 'h-passe', p: d.p, n: d.n }); h.ws.close(); await expect.poll(() => o.salle().loin?.hote === 0 || !!o.salle().loin?.muet).toBe(true); o.salle().loin!.hote = 0;
  await h.entre(true, ''); await dors(1400); /* le serveur est passé voir au moins une fois */ expect(h.salle().loin).toMatchObject({ hote: 0 }); expect(h.salle().game).toBeFalsy(); h.send({ t: 'machine', v: VERSION, pc: true, c: 8 }); expect(await h.wait('heberge')).toMatchObject({ p: d.p, suite: 1 }); expect(h.salle().loin!.hote).toBe(h.id);
  for (const q of [a, b]) q.ws.close();
}, 15000);
describe('plus personne dans la partie', () => {
  const menage = () => (app.hub as unknown as { clean(): void }).clean(), loin = (q: Bot, s: number) => { q.salle().seats.find((x) => x.uid === q.id)!.left -= s * 1000; };
  /** Une partie lancée, et sauvée une fois chez le serveur */
  const lancee = async (noms: string[]) => { const l = await table(noms), a = l[0]; a.send({ t: 'start' }); await expect.poll(() => a.salle().loin).toBeTruthy(); const h = l.find((q) => q.id === a.salle().loin!.hote)!, d = await h.wait('heberge'), { e } = joue(d.depart, d.l, 3); e.game!.players.forEach((p) => { p.gold = 20; }); h.octets(2, 30, serre(archive(e))); await expect.poll(() => a.salle().loin?.etat).toBeTruthy(); return l; };
  it('l’un a coupé, l’autre est revenu au salon : la partie se ferme, et il peut en lancer une autre', async () => {
    const [a, b] = await lancee(['Parti', 'Restante']), r = a.salle(); a.ws.close(); await expect.poll(() => r.seats[0].on).toBe(false); b.send({ t: 'quit' }); await b.wait('salon', (m) => m.room.play && m.room.seats[1].where === 'salon');
    menage(); expect(r.loin).toBeTruthy(); /* une coupure de quelques secondes ne coûte pas la partie */ loin(a, 16); menage(); expect(r.loin).toBeFalsy();
    expect((await b.wait('info')).m).toContain('Plus personne'); const s = (await b.wait('salon', (m) => !m.room.play && m.room.seats.length === 1)).room; expect(s.seats[0]).toMatchObject({ id: b.id, host: true }); expect((await b.call('GET', '/api/me')).me).toMatchObject({ gold: 20, runs: 1 }); b.send({ t: 'start' }); await b.wait('solo');
    await a.entre(); expect((await a.wait('fin')).r).toHaveLength(2); expect(a.room).toMatchObject({ play: false }); expect(a.room.seats).toHaveLength(1); expect((await a.call('GET', '/api/me')).me).toMatchObject({ gold: 20, runs: 1 }); for (const q of [a, b]) q.ws.close();
  });
  it('les autres sont loin depuis longtemps : le dernier qui sort ferme la partie tout de suite', async () => {
    const [a, b, c] = await lancee(['Loin', 'Dernier', 'Ailleurs']), r = a.salle(); for (const q of [a, c]) { q.ws.close(); await expect.poll(() => r.seats.find((s) => s.uid === q.id)!.on).toBe(false); loin(q, 20); } menage(); expect(r.loin).toBeTruthy(); b.msgs = []; // il joue encore
    b.send({ t: 'quit' }); const s = (await b.wait('salon', (m) => !m.room.play && m.room.seats.length === 1)).room; expect(s.seats[0]).toMatchObject({ id: b.id, host: true }); expect(r.loin).toBeFalsy(); b.ws.close();
  });
  it('tout le monde a coupé : une minute pour revenir, puis la partie et le salon s’effacent', async () => {
    const [a, b] = await lancee(['Coupe', 'Coupee']), r = a.salle(), code = r.code; for (const q of [a, b]) { q.ws.close(); await expect.poll(() => r.seats.find((s) => s.uid === q.id)!.on).toBe(false); loin(q, 50); } menage(); expect(r.loin).toBeTruthy(); for (const q of [a, b]) loin(q, 15); menage(); expect(r.loin).toBeFalsy(); expect(app.hub.rooms.has(code)).toBe(false);
    b.msgs = []; await b.entre(); expect((await b.wait('fin')).r).toHaveLength(2); expect(b.room).toMatchObject({ play: false }); expect(b.room.seats).toHaveLength(1); b.ws.close();
  });
  it('un joueur est encore dans la partie : elle continue, même si les autres attendent au salon', async () => {
    const [a, b] = await lancee(['Attend', 'Joue']), r = a.salle(); a.send({ t: 'quit' }); await a.wait('salon', (m) => m.room.seats[0].where === 'salon'); menage(); expect(r.loin).toBeTruthy(); a.send({ t: 'back' }); await a.wait('partie'); for (const q of [a, b]) q.ws.close();
  });
});
describe('rejoindre une partie en cours', () => {
  it('un ami arrive au milieu : il a son équipe, à l’abri, et sa partie compte', async () => {
    const [a, b] = await table(['Debut', 'Milieu']); a.send({ t: 'start' }); await expect.poll(() => a.salle().loin).toBeTruthy(); const hote = a.salle().loin!.hote === a.id ? a : b, h = await hote.wait('heberge'), { e } = joue(h.depart, h.l, 90); hote.octets(2, 900, serre(archive(e))); const c = await new Bot('Retard').entre(); await c.wait('salon'); c.send({ t: 'join', code: a.salle().code }); expect((await c.wait('salon', (m) => m.room.seats.length === 3)).room).toMatchObject({ play: true, inside: false, place: true });
    c.send({ t: 'back', jouer: true }); const n = await hote.wait('h-entre'); expect(n.setup).toMatchObject({ id: String(c.id), name: 'Retard' }); expect(await c.wait('partie')).toMatchObject({ p: h.p, hote: hote.id }); expect((await c.wait('salon', (m) => m.room.inside)).room.place).toBe(false); const M = new Moteur({ envoie: () => {}, plein: () => false, charge: () => 0 }), t0 = e.game!.t; expect(M.rejoint(e, n.setup, n.c)).toBe(true); expect(M.rejoint(e, n.setup, n.c)).toBe(false); expect(e.game!.players).toHaveLength(3); expect(e.game!.players[2].t0).toBeCloseTo(t0, 5);
    e.game!.over = { killer: 'gelee', hero: null, cause: 'x', t: t0 }; const s = solde(e); expect(s.all[2].t0).toBeCloseTo(t0, 0); hote.send({ t: 'h-fin', p: h.p, n: 1, solde: s }); expect((await c.wait('fin')).r).toHaveLength(3); expect((await c.call('GET', '/api/me')).me.runs).toBe(1); for (const q of [a, b, c]) q.ws.close();
  });
  it('sur le serveur aussi, quand aucun appareil ne peut héberger', async () => {
    const [a, b] = await table(['Ancienne', 'Ancien']); for (const q of [a, b]) q.send({ t: 'machine', v: '0', pc: true, c: 1 }); await a.wait('salon', (m) => m.room.chez === 0); a.send({ t: 'start' }); expect((await a.wait('partie')).p).toBeUndefined(); const c = await new Bot('Tardif').entre(true, '0'); await c.wait('salon'); c.send({ t: 'join', code: a.salle().code }); await c.wait('salon', (m) => m.room.place); c.send({ t: 'back', jouer: true }); expect((await c.wait('partie')).spec).toBeUndefined(); expect(a.salle().game!.players).toHaveLength(3); expect((await c.wait('s')).s.me.h.length).toBeGreaterThan(0); for (const q of [a, b, c]) q.ws.close();
  });
  it('avec l’administrateur, personne ne paie d’être pressé', async () => {
    const [a, b] = await table(['Patron', 'Testeur']); app.store.db.prepare("UPDATE users SET role='admin' WHERE id=?").run(a.id); a.send({ t: 'region', r: 'montagne' }); const r = (await a.wait('salon', (m) => m.room.region === 'montagne')).room; expect(r.presse).toEqual([]); a.send({ t: 'start' }); await expect.poll(() => a.salle().loin).toBeTruthy(); const h = await (a.salle().loin!.hote === a.id ? a : b).wait('heberge'); expect(h.depart.setups.every((s: any) => s.guide)).toBe(true); expect(demarre(h.depart).game!.players.some((q) => q.presse)).toBe(false); for (const q of [a, b]) q.ws.close();
  });
});
describe('ce qui vient de l’appareil d’un autre joueur', () => {
  it('une image ratée s’arrête là, et la suivante entière se lit ; aucun texte ne peut devenir une balise', () => {
    const c = new Encodeur(), d = new Decodeur(), i = [1, 2, 3, 4].map((t) => c.code({ t, pl: [], long: 'x'.repeat(50) })); expect(d.lit(i[0])).toMatchObject({ t: 1 }); expect(d.lit(i[2])).toBeNull(); expect(d.lit(i[3])).toBeNull(); c.neuf(); expect(d.lit(c.code({ t: 5 }))).toMatchObject({ t: 5 }); expect(d.lit(c.code({ t: 6 }))).toMatchObject({ t: 6 }); expect(d.lit(new Uint8Array([0, 1, 9, 9, 9]))).toBeNull(); expect(d.lit(new Uint8Array(0))).toBeNull();
    expect(JSON.stringify(sain(JSON.stringify({ a: '<img src=x onerror=alert(1)>', b: ['" onclick="x'], c: 'Une phrase, l’air de rien.' })))).not.toMatch(/[<>]|\\"/); expect(sain('{"a":"\\u003cb\\u003e"}')).toEqual({ a: 'b' }); expect(sain('{"a":"L’épée"}')).toEqual({ a: 'L’épée' });
  });
  it('un bilan trafiqué : illisible, ou coupé à ce qui est possible', () => {
    const L = { la: { 5: 2 } as Record<string, number> }, run = (id: string) => id === '5' ? { start: Date.now() - 60_000, cran: 0, region: 'plaine' } : undefined; expect(soldeSur(null, L, run)).toBeNull(); expect(soldeSur({ all: [], t: 3, venges: [] }, L, run)).toBeNull();
    const x = { id: '5', name: 'Moi', t: 90000 / 3, lvl: 3, gold: 1e9, kills: 5, bosses: 0, chests: 0, pity: 0, fresh: [], items: [], team: ['mage'], best: 'mage', cause: 'x', killer: 'gelee', hero: null }; const s = soldeSur({ all: [x, { ...x, id: '6' }], t: 90000 / 3, venges: [], mj: { id: '9', or: 5000 } }, L, run)!; expect(s.all).toHaveLength(1); expect(s.all[0].t).toBeLessThanOrEqual(91); expect(s.all[0].gold).toBeLessThan(5000); expect(s.t).toBeLessThanOrEqual(91); expect(s.mj).toBeUndefined();
  });
});
