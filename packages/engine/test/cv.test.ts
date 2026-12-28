import { describe, expect, it } from 'vitest';
import { BASE_HEROES, EMBAUCHE, HEROS_COFFRES, HERO_IDS, addMob, hurtMob, newGame, openChest, ouvreCoffre, OUVRE, DT, snapshot, abandon, prixDe, retient, step, worldOf, type Ev, type Game, type MobId, type PlayerSetup } from '../src';
const setup = (id: string): PlayerSetup => ({ id, name: id, owned: BASE_HEROES, pity: 0, heroes: [{ id: 'chevalier', up: { pv: 9, force: 9, cadence: 9 }, items: [] }] });
const trois = (): Game => newGame(7, [setup('a'), setup('b'), setup('c')]), coffres = (g: Game) => g.players.map((p) => p.chests), pour = (g: Game) => [...new Set(g.ev.filter((e): e is Extract<Ev, { e: 'coffre' }> => e.e === 'coffre').map((e) => e.to))];
const tue = (g: Game, k: MobId, pi: number) => { const p = g.players[pi], m = addMob(g, k, p.x + 30, p.y); m.born = 0; m.hp = 1; hurtMob(g, m, 9999, pi, { h: 0 }); };

const ouvre = (g: Game) => { for (let i = 0; i < OUVRE / DT + 2; i++) { g.mobs = []; step(g); } };
describe('un coffre ne profite qu’à celui qui l’ouvre', () => {
  it('sur la carte : un seul joueur reçoit quelque chose', () => {
    const g = trois(), c = worldOf(g.seed).places.find((q) => q.k === 'coffre')!; g.mobs = []; for (const p of g.players) for (const h of p.heroes) h.hp = h.max;
    const b = g.players[1]; b.x = c.x + 20; b.y = c.y; for (const h of b.heroes) { h.x = b.x; h.y = b.y; } g.ev = []; step(g); expect(coffres(g)).toEqual([0, 0, 0]); ouvre(g); expect(coffres(g)).toEqual([0, 1, 0]); expect(pour(g)).toEqual(['b']);
  });
  it('coffre à jambes et trésorier : pour celui qui les a vaincus', () => { const g = trois(); g.ev = []; tue(g, 'coffre', 2); ouvre(g); expect(coffres(g)).toEqual([0, 0, 1]); tue(g, 'tresorier', 0); ouvre(g); expect(coffres(g)).toEqual([1, 0, 1]); });
  it('le coffre saute d’abord, puis montre ce qu’il contient, là où il est', () => { const g = trois(); g.players[1].owned = [...HERO_IDS]; ouvreCoffre(g, 700, 800, 1); expect(g.ev.some((e) => e.e === 'x' && e.k === 'coffre' && e.p === 1)).toBe(true); expect(pour(g)).toEqual([]); ouvre(g); const e = g.ev.find((q): q is Extract<Ev, { e: 'coffre' }> => q.e === 'coffre')!; expect([e.to, e.x, e.y]).toEqual(['b', 700, 800]); expect(snapshot(g, 'a', g.ev).ev.some((q) => q.e === 'coffre')).toBe(false); });
  it('le grimoire se lit après l’explosion, et la fin de partie ne vole rien', () => {
    let vu = 0; for (let s = 1; s < 60 && vu < 3; s++) { const g = newGame(s, [setup('a')]); g.players[0].owned = [...HERO_IDS]; g.mobs = []; g.spawn = g.wave = 1e9; ouvreCoffre(g, 700, 800, 0); let n = 0; while (n++ < OUVRE / DT + 2) { g.mobs = []; step(g); } if (!g.ev.some((e) => e.e === 'coffre' && e.quoi === 'exp')) continue; vu++; expect(g.players[0].lvl).toBe(1); for (let i = 0; i < 40; i++) { g.mobs = []; step(g); } expect(g.players[0].lvl).toBe(2); } expect(vu).toBe(3);
    const g = trois(); ouvreCoffre(g, 700, 800, 1); ouvreCoffre(g, 700, 800); abandon(g); expect(coffres(g)).toEqual([1, 2, 1]);
  });
  it('la récompense d’un boss reste pour tous, mais sans CV', () => { const g = trois(); for (let i = 0; i < 60; i++) openChest(g); expect(coffres(g)).toEqual([60, 60, 60]); expect(g.players.every((p) => !p.fresh.length && !p.pity)).toBe(true); });
  it('un CV reçu ne revient pas : ni dans la partie, ni dans la suivante', () => { const g = trois(); for (let i = 0; i < 300; i++) openChest(g, 0); const p = g.players[0]; expect([...p.fresh].sort()).toEqual([...HEROS_COFFRES].filter((h) => !BASE_HEROES.includes(h)).sort()); expect(new Set(p.fresh).size).toBe(p.fresh.length); expect(g.players[1].fresh).toEqual([]); });
});
describe('compteurs personnels', () => {
  it('les monstres comptent pour celui qui les a vaincus', () => { const g = trois(); for (let i = 0; i < 3; i++) tue(g, 'escargot', 0); tue(g, 'escargot', 1); tue(g, 'noir', 2); expect(g.players.map((p) => p.fa?.escargot ?? 0)).toEqual([3, 1, 0]); expect(g.players.map((p) => p.fa?.noir ?? 0)).toEqual([0, 0, 1]); });
  it('boss et gardien de donjon se battent ensemble : ils comptent pour tous', () => { const g = trois(); tue(g, 'gardien', 1); tue(g, 'roiescargot', 0); expect(g.players.map((p) => [p.fa?.gardien, p.fa?.roiescargot])).toEqual([[1, 1], [1, 1], [1, 1]]); });
  it('une tempête ou un donjon aussi, faute de joueur désigné', () => { const g = trois(); retient(g, 'tempetes'); retient(g, 'oeuf', 1, 1); expect(g.players.map((p) => [p.fa?.tempetes ?? 0, p.fa?.oeuf ?? 0])).toEqual([[1, 0], [1, 1], [1, 0]]); });
});
describe('prix d’embauche', () => { it('fixe pour chaque héros, un peu plus cher pour certains', () => { const l = HERO_IDS.filter((h) => !BASE_HEROES.includes(h)).map(prixDe); expect(Math.min(...l)).toBe(EMBAUCHE); expect(Math.max(...l)).toBeLessThanOrEqual(EMBAUCHE * 2); expect(new Set(l).size).toBeGreaterThan(2); expect(prixDe('berserk')).toBe(prixDe('berserk')); }); });
