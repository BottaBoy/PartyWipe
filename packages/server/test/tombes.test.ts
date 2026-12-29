// Tombes des amis, bestiaire et taverne : ce que le serveur garde, paie et refuse.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { OR_SCEAU, TRAVAUX, newGame, orTombe, plafondSolo, travail, type Result } from '@pw/engine';
let app: FastifyInstance; const H = { 'x-party-wipe': '1' };
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 })); await app.ready(); });
afterAll(() => app.close());
class Joueur { cookie = ''; id = 0; constructor(public name: string) {}
  async call(method: 'GET' | 'POST', url: string, payload?: object) { const r = await app.inject({ method, url, headers: { ...H, cookie: this.cookie }, payload }), c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) this.cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() as any }; }
  async signup() { this.id = (await this.call('POST', '/api/register', { name: this.name, pass: 'escargot12' })).me.id; return this; }
  me = async () => (await this.call('GET', '/api/me')).me;
  /** Une partie solo de `t` secondes, commencée il y a assez longtemps */
  async joue(o: Partial<Result> = {}, region = 'plaine') { const run = app.store.startRun(this.id, true, 0, region); app.store.db.prepare('UPDATE runs SET start=? WHERE id=?').run(Date.now() - 900e3, run); return this.call('POST', '/api/run', { run, r: { t: 200, lvl: 3, gold: 10, kills: 20, bosses: 0, chests: 0, pity: 0, fresh: [], items: [], team: ['chevalier', 'mage'], best: null, cause: 'x', killer: 'poule', hero: null, ou: [1500, 2500], ...o } }); }
}
const amis = async (a: Joueur, b: Joueur) => { await a.call('POST', '/api/friends', { name: b.name }); await b.call('POST', '/api/friends', { name: a.name }); };

describe('tombes des amis', () => {
  it('une défaite laisse une tombe que seuls les amis voient, dans la même région', async () => {
    const a = await new Joueur('Tina').signup(), b = await new Joueur('Tobie').signup(), c = await new Joueur('Tom').signup(); await amis(a, b); await a.joue();
    const l = app.store.tombes([b.id], 'plaine'); expect(l).toEqual([{ id: l[0].id, nom: 'Tina', t: 200, x: 1500, y: 2500, par: 'poule', team: ['chevalier', 'mage'] }]);
    expect(app.store.tombes([c.id], 'plaine')).toEqual([]); expect(app.store.tombes([a.id], 'plaine')).toEqual([]); expect(app.store.tombes([a.id, b.id], 'plaine')).toEqual([]); expect(app.store.tombes([b.id], 'montagne')).toEqual([]);
    expect(newGame(1, [app.store.setup(b.id, ['mage'])], 0, null, 0, l).tombes).toHaveLength(1);
  });
  it('trop court, abandon ou tueur inventé : pas de tombe, ou une tombe propre', async () => {
    const a = await new Joueur('Ugo').signup(), b = await new Joueur('Ursule').signup(); await amis(a, b); await a.joue({ t: 40 }); await a.joue({ killer: 'abandon' }); await a.joue({ ou: undefined }); await a.joue({ killer: 'bravo' }); expect(app.store.tombes([b.id], 'plaine')).toEqual([]);
    await a.joue({ killer: '<b>moi</b>', ou: [-900, 1e9] }); expect(app.store.tombes([b.id], 'plaine')[0]).toMatchObject({ par: 'escargot', x: 0, y: 4200 });
  });
  it('vengée : l’ami est payé une fois, et l’apprend une fois', async () => {
    const a = await new Joueur('Vera').signup(), b = await new Joueur('Vlad').signup(), c = await new Joueur('Vic').signup(); await amis(a, b); await a.joue({ t: 240 }); const [q] = app.store.tombes([b.id], 'plaine'), or = (await a.me()).gold;
    await c.joue({ venges: [q.id] }); expect((await a.me()).gold).toBe(or); // pas un ami
    await b.joue({ t: 100, venges: [q.id] }); expect((await a.me()).gold).toBe(or); // partie trop courte pour l'avoir vue
    const g = (await b.me()).gold; await b.joue({ t: 300, gold: 5000, venges: [q.id] }); expect((await b.me()).gold - g).toBe(plafondSolo(300).or + orTombe(240)); const m = await a.me(); expect(m.gold).toBe(or + orTombe(240)); expect(m.vengeances).toEqual([{ id: q.id, qui: 'Vlad', t: 240, par: 'poule', team: ['chevalier', 'mage'], or: orTombe(240) }]);
    await b.joue({ t: 300, venges: [q.id] }); expect((await a.me()).gold).toBe(or + orTombe(240)); expect((await a.call('POST', '/api/vengeances/vues')).me.vengeances).toEqual([]); expect(app.store.tombes([b.id], 'plaine')).toEqual([]);
  });
  it('trois tombes au plus, une par ami, d’abord celles à portée ; cinq gardées par joueur', async () => {
    const b = await new Joueur('Wanda').signup(), l: Joueur[] = []; for (const n of ['Wa', 'Wb', 'Wc', 'Wd']) { const j = await new Joueur(`${n}x`).signup(); await amis(j, b); l.push(j); } await b.joue({ t: 100 });
    for (const [i, j] of l.entries()) for (let k = 0; k < (i ? 1 : 7); k++) await j.joue({ t: [90, 120, 700, 130][i] }); const r = app.store.tombes([b.id], 'plaine'); expect(r.map((q) => q.nom).sort()).toEqual(['Wax', 'Wbx', 'Wdx']);
    expect(app.store.db.prepare('SELECT count(*) n FROM tombes WHERE user=?').get(l[0].id)).toEqual({ n: 5 }); app.store.db.prepare('UPDATE tombes SET at=?').run(Date.now() - 8 * 864e5); expect(app.store.tombes([b.id], 'plaine')).toEqual([]);
  });
  it('à plusieurs : une seule tombe par partie, et tous ses joueurs sont payés', async () => {
    const [a, b, c] = [await new Joueur('Xavi').signup(), await new Joueur('Xena').signup(), await new Joueur('Xiao').signup()]; await amis(a, c); await amis(b, c); const r = { ou: [800, 800], t: 180, team: ['mage'], killer: 'troll' } as unknown as Result; app.store.enterre(a.id, 'P1', 'plaine', r); app.store.enterre(b.id, 'P1', 'plaine', r);
    const l = app.store.tombes([c.id], 'plaine'); expect(l).toHaveLength(1); expect(app.store.venge([l[0].id], [c.id], 'Xiao', 200).map((v) => v.user).sort()).toEqual([a.id, b.id].sort()); expect((await a.me()).gold).toBe(orTombe(180)); expect((await b.me()).gold).toBe(orTombe(180));
  });
});
describe('bestiaire du moine', () => {
  it('les parties s’additionnent, sans dépasser les ennemis vaincus, et le moine paie une fois', async () => {
    const a = await new Joueur('Yann').signup(); expect((await a.call('POST', '/api/bestiaire/encaisser')).code).toBe(400); await a.joue({ kills: 60, betes: { poule: 40, escargot: 5, dragonne: 9, constructor: 3 } as never }); await a.joue({ kills: 12, betes: { poule: 10, escargot: 999 } });
    const m = await a.me(); expect(m.betes).toEqual({ poule: [50, 0], escargot: [7, 0] }); const r = await a.call('POST', '/api/bestiaire/encaisser'); expect(r.or).toBe(2 * OR_SCEAU[0] + OR_SCEAU[1]); expect(r.me.gold).toBe(m.gold + r.or); expect(r.me.betes.poule).toEqual([50, 2]); expect((await a.call('POST', '/api/bestiaire/encaisser')).code).toBe(400);
  });
});
describe('taverne à rebâtir', () => {
  it('chaque travail se paie, dans l’ordre, et reste', async () => {
    const a = await new Joueur('Zoe').signup(), b = await new Joueur('Zed').signup(); expect((await a.call('POST', '/api/taverne/batir')).code).toBe(400); app.store.earn(a.id, travail(0).or + travail(1).or + 5); const r = await a.call('POST', '/api/taverne/batir'); expect(r.me.taverne).toBe(1); expect(r.me.gold).toBe(travail(1).or + 5); await a.call('POST', '/api/taverne/batir'); expect((await a.me()).taverne).toBe(2); expect((await a.call('POST', '/api/taverne/batir')).code).toBe(400);
    await amis(a, b); expect((await b.call('GET', '/api/friends')).friends[0].taverne).toBe(2); app.store.db.prepare('UPDATE users SET taverne=?, gold=1e7 WHERE id=?').run(TRAVAUX.length + 99, a.id); expect((await a.call('POST', '/api/taverne/batir')).code).toBe(400);
  });
});
