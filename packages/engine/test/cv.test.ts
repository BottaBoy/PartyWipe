import { describe, expect, it } from 'vitest';
import { BASE_HEROES, EMBAUCHE, HEROS_COFFRES, HERO_IDS, addMob, hurtMob, newGame, openChest, prixDe, retient, step, worldOf, type Ev, type Game, type MobId, type PlayerSetup } from '../src';
const setup = (id: string): PlayerSetup => ({ id, name: id, owned: BASE_HEROES, pity: 0, heroes: [{ id: 'chevalier', up: { pv: 9, force: 9, cadence: 9 }, items: [] }] });
const trois = (): Game => newGame(7, [setup('a'), setup('b'), setup('c')]), coffres = (g: Game) => g.players.map((p) => p.chests), pour = (g: Game) => [...new Set(g.ev.filter((e): e is Extract<Ev, { e: 'coffre' }> => e.e === 'coffre').map((e) => e.to))];
const tue = (g: Game, k: MobId, pi: number) => { const p = g.players[pi], m = addMob(g, k, p.x + 30, p.y); m.born = 0; m.hp = 1; hurtMob(g, m, 9999, pi, { h: 0 }); };

describe('un coffre ne profite qu’à celui qui l’ouvre', () => {
  it('sur la carte : un seul joueur reçoit quelque chose', () => {
    const g = trois(), c = worldOf(g.seed).places.find((q) => q.k === 'coffre')!; g.mobs = []; for (const p of g.players) for (const h of p.heroes) h.hp = h.max;
    const b = g.players[1]; b.x = c.x + 20; b.y = c.y; for (const h of b.heroes) { h.x = b.x; h.y = b.y; } g.ev = []; step(g); expect(coffres(g)).toEqual([0, 1, 0]); expect(pour(g)).toEqual(['b']);
  });
  it('coffre à jambes et trésorier : pour celui qui les a vaincus', () => { const g = trois(); g.ev = []; tue(g, 'coffre', 2); expect(coffres(g)).toEqual([0, 0, 1]); tue(g, 'tresorier', 0); expect(coffres(g)).toEqual([1, 0, 1]); });
  it('la récompense d’un boss reste pour tous, mais sans CV', () => { const g = trois(); for (let i = 0; i < 60; i++) openChest(g); expect(coffres(g)).toEqual([60, 60, 60]); expect(g.players.every((p) => !p.fresh.length && !p.pity)).toBe(true); });
  it('un CV reçu ne revient pas : ni dans la partie, ni dans la suivante', () => { const g = trois(); for (let i = 0; i < 300; i++) openChest(g, 0); const p = g.players[0]; expect([...p.fresh].sort()).toEqual([...HEROS_COFFRES].filter((h) => !BASE_HEROES.includes(h)).sort()); expect(new Set(p.fresh).size).toBe(p.fresh.length); expect(g.players[1].fresh).toEqual([]); });
});
describe('compteurs personnels', () => {
  it('les monstres comptent pour celui qui les a vaincus', () => { const g = trois(); for (let i = 0; i < 3; i++) tue(g, 'escargot', 0); tue(g, 'escargot', 1); tue(g, 'noir', 2); expect(g.players.map((p) => p.fa?.escargot ?? 0)).toEqual([3, 1, 0]); expect(g.players.map((p) => p.fa?.noir ?? 0)).toEqual([0, 0, 1]); });
  it('boss et gardien de donjon se battent ensemble : ils comptent pour tous', () => { const g = trois(); tue(g, 'gardien', 1); tue(g, 'roiescargot', 0); expect(g.players.map((p) => [p.fa?.gardien, p.fa?.roiescargot])).toEqual([[1, 1], [1, 1], [1, 1]]); });
  it('une tempête ou un donjon aussi, faute de joueur désigné', () => { const g = trois(); retient(g, 'tempetes'); retient(g, 'oeuf', 1, 1); expect(g.players.map((p) => [p.fa?.tempetes ?? 0, p.fa?.oeuf ?? 0])).toEqual([[1, 0], [1, 1], [1, 0]]); });
});
describe('prix d’embauche', () => { it('fixe pour chaque héros, un peu plus cher pour certains', () => { const l = HERO_IDS.filter((h) => !BASE_HEROES.includes(h)).map(prixDe); expect(Math.min(...l)).toBe(EMBAUCHE); expect(Math.max(...l)).toBeLessThanOrEqual(EMBAUCHE * 2); expect(new Set(l).size).toBeGreaterThan(2); expect(prixDe('berserk')).toBe(prixDe('berserk')); }); });
