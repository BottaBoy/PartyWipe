import { describe, expect, it } from 'vitest';
import { AGONIE, DT, addMob, hurtMob, newGame, reprise, step, type Game, type HeroId, type Item, type PlayerSetup } from '../src/index';

const joueur = (id: string): PlayerSetup => ({ id, name: id, owned: [], pity: 0, heroes: (['chevalier', 'mage'] as HeroId[]).map((h) => ({ id: h, up: {}, items: [] })) });
const boss = (graine: number, n: number): Game => { const g = newGame(graine, ['a', 'b', 'c'].slice(0, n).map(joueur)); g.mobs = []; const b = addMob(g, 'roilapin', g.players[0].x + 60, g.players[0].y); b.born = 0; hurtMob(g, b, 1e9, 0, { h: 0 }); return g; };
describe('1.45.0 : chacun ses objets', () => {
  it('un boss donne un objet à chaque joueur, sans rien à choisir, et le montre quand il a fini de tomber', () => { for (const n of [1, 2, 3]) { const g = boss(7, n); expect(g.players.map((p) => p.items.length)).toEqual(Array(n).fill(1)); expect(g.ev.some((e) => e.e === 'coffre')).toBe(false); for (let i = 0; i < AGONIE / DT + 2; i++) step(g); expect(g.ev.filter((e) => e.e === 'coffre').length).toBe(n); } });
  it('les tirages sont indépendants : rarement le même objet, et toutes les raretés pour chacun', () => {
    let pareil = 0; const r = [new Set<number>(), new Set<number>()]; for (let i = 0; i < 300; i++) { const [a, b] = boss(100 + i * 13, 2).players.map((p) => p.items[0]); if (a.tpl === b.tpl && a.r === b.r) pareil++; r[0].add(a.r); r[1].add(b.r); }
    expect(pareil).toBeLessThan(60); expect(r[0].size).toBeGreaterThan(1); expect([...r[1]].sort()).toEqual([...r[0]].sort());
  });
  it('une partie d’avant, avec un objet encore à partager : tout le monde l’a', () => {
    const g = boss(9, 2), it: Item = { tpl: g.players[0].items[0].tpl, r: 2 }; (g as Game & { loot?: unknown }).loot = [{ id: 1, it, t: 9, votes: { a: 'p' } }]; const h = reprise(JSON.parse(JSON.stringify(g)) as Game);
    for (const p of h.players) expect(p.items.at(-1)).toEqual(it); expect('loot' in h).toBe(false); step(h);
  });
});
