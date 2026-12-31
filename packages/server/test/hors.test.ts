// Les parties jouées sans réseau : la même équipe des deux côtés, et un résultat borné par l'horloge.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { equipeDe, type HeroId } from '@pw/engine';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
let app: FastifyInstance, cookie = '', id = 0; const H = { 'x-party-wipe': '1' }, J = 864e5;
const call = async (method: 'GET' | 'POST', url: string, payload?: object) => { const r = await app.inject({ method, url, headers: { ...H, cookie }, payload }); const c = r.cookies.find((x) => x.name === 'pw_session'); if (c?.value) cookie = `pw_session=${c.value}`; return { code: r.statusCode, ...r.json() } as any; };
const fin = (o = {}) => ({ t: 600, lvl: 9, gold: 120, kills: 200, bosses: 1, chests: 2, pity: 0, fresh: [], items: [], team: ['chevalier'], best: 'chevalier', cause: '', killer: 'escargot', hero: 'chevalier', ...o }), run = (n: string) => `h-${n.padStart(14, '0')}`, envoie = (n: string, o = {}, r = {}) => call('POST', '/api/run/hors', { run: run(n), region: 'plaine', cran: 0, il: 700_000, r: fin(r), ...o }), lit = (n: string) => app.store.db.prepare('SELECT * FROM runs WHERE id=?').get(run(n)) as any;
beforeAll(async () => { app = await buildApp(loadConfig({ data: ':memory:', web: null, url: 'http://x', tries: 100 })); id = (await call('POST', '/api/register', { name: 'Hermite', pass: 'escargot12' })).me.id; });
afterAll(() => app.close());
describe('jouer sans réseau', () => {
  it('l’équipe préparée sur l’appareil est celle du serveur', async () => {
    const db = app.store.db; db.prepare('UPDATE users SET gold=5000, pity=3, taverne=2 WHERE id=?').run(id); db.prepare("UPDATE heroes SET pv=3, force=2, xp=4000, epi=1, tenue=1 WHERE user=? AND hero='chevalier'").run(id); app.store.give(id, { tpl: 'cotte', r: 1 } as never); const it0 = app.store.items(id)[0]; db.prepare("UPDATE items SET hero='chevalier' WHERE id=?").run(it0.id); db.prepare("INSERT INTO faits(user,k,n) VALUES(?,'multi',4)").run(id);
    const { me } = await call('GET', '/api/me'), team: HeroId[] = ['chevalier', 'archere']; expect(equipeDe(JSON.parse(JSON.stringify(me)), team)).toEqual(app.store.setup(id, team)); expect(app.store.setup(id, team).heroes[0]).toMatchObject({ up: { pv: 3, force: 2 }, epi: true, tenue: true, items: [{ r: 1 }] }); expect(app.store.setup(id, team).heroes[0].niv).toBeGreaterThan(1);
  });
  it('un temps plus long que l’horloge est coupé, et rien ne commence avant le compte ni avant la partie d’avant', async () => {
    app.store.db.prepare('UPDATE users SET created=? WHERE id=?').run(Date.now() - 3 * J, id); const or = (await call('GET', '/api/me')).me.gold, a = await envoie('a', {}, { gold: 100 }); expect(a.code).toBe(200); expect(a.me.gold).toBeGreaterThan(or); expect(lit('a')).toMatchObject({ hors: 1, solo: 1, t: 600, cran: 0, region: 'plaine' });
    await envoie('b', { il: 60_000 }, { t: 5000 }); expect(lit('b').t).toBeLessThanOrEqual(91); await envoie('c', { il: 700_000 }); expect(lit('c').start).toBeGreaterThanOrEqual(lit('b').start + lit('b').t * 1000 - 31_000 /* la tolérance de fin de partie */); expect(lit('c').t).toBeLessThanOrEqual(60);
  });
  it('un envoi répété ne paie qu’une fois, et on ne ment ni sur la carte, ni sur le cran, ni sur le nom de la partie', async () => {
    const or = (await call('GET', '/api/me')).me.gold, a = await envoie('a', {}, { gold: 100 }); expect(a).toMatchObject({ code: 200, dup: true }); expect(a.me.gold).toBe(or); await envoie('d', { region: 'dragon', cran: 9 }); expect(lit('d')).toMatchObject({ region: 'plaine', cran: 0 });
    expect((await call('POST', '/api/run/hors', { run: 'nimporte', region: 'plaine', cran: 0, il: 1, r: fin() })).code).toBe(400); expect((await envoie('e', { cran: 99 })).code).toBe(400); const moi = cookie; cookie = ''; await call('POST', '/api/register', { name: 'Voisin', pass: 'escargot12' }); expect((await envoie('a')).code).toBe(404); cookie = moi;
  });
});
