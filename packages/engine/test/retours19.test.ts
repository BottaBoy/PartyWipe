import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DT, HEROES, HERO_IDS, OBJETS_FIN, abandon, addMob, dernier, healHero, newGame, results, setInput, step, tap, type Game, type HeroId } from '../src';
const jeu = (team: HeroId[], at = 0): Game => newGame(91, [{ id: 'a', name: 'A', owned: BASE_HEROES, pity: 0, heroes: team.map((id) => ({ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) }], at);
const calme = (g: Game) => { g.spawn = g.wave = g.bossT = 1e9; g.semi = 1e9; g.evt = { k: '', next: 1e9 } as never; g.porte = { next: 1e9 } as never; };
const joue = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT; i++) { f?.(); step(g); g.ev.length = 0; } };

describe('le dernier héros debout se dirige directement', () => {
  it('chaque héros de près, seul en vie, marche au centre et y reste avec des monstres autour', () => {
    for (const id of HERO_IDS.filter((h) => ['tank', 'melee'].includes(HEROES[h].role))) {
      const g = jeu([id, 'archere']), p = g.players[0], h = p.heroes[0]; calme(g); h.max = h.hp = 1e6; joue(g, 2); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeGreaterThan(35); expect(dernier(p)).toBeNull();
      p.heroes[1].hp = 0; p.heroes[1].dead = 60; expect(dernier(p)).toBe(h); for (let i = 0; i < 6; i++) { const m = addMob(g, 'escargot', p.x + Math.cos(i) * 130, p.y + Math.sin(i) * 130); m.born = 0; m.hp = m.max = 1e6; }
      joue(g, .6); let pire = 0; h.sk = []; joue(g, 3, () => { pire = Math.max(pire, Math.hypot(h.x - p.x, h.y - p.y)); }); expect(pire).toBeLessThan(16);
      const x = h.x; setInput(g, 'a', 1, 0); joue(g, 1, () => { pire = Math.max(pire, Math.hypot(h.x - p.x, h.y - p.y)); }); expect(pire).toBeLessThan(16); expect(h.x - x).toBeGreaterThan(95); setInput(g, 'a', 0, 0); joue(g, .3); const y = h.x; joue(g, .5); expect(Math.abs(h.x - y)).toBeLessThan(14);
    }
  });
  it('une charge emmène l’équipe avec lui, sans retour en arrière', () => { const g = jeu(['chevalier']), p = g.players[0], h = p.heroes[0]; calme(g); joue(g, .5); const m = addMob(g, 'taupe', p.x + 120, p.y); m.born = 0; m.hp = m.max = 1e6; h.sk = [{ id: 'charge', lvl: 1, cd: 0, max: 9, ring: 1.4 }]; const x = h.x; tap(g, 'a', 0, 0); expect(h.x - x).toBeGreaterThan(120); joue(g, .8); expect(h.x - x).toBeGreaterThan(100); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(12); });
  it('quand un autre se relève, il reprend sa place devant', () => { const g = jeu(['chevalier', 'mage']), p = g.players[0], h = p.heroes[0]; calme(g); p.heroes[1].hp = 0; p.heroes[1].dead = 1; joue(g, .8); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(12); joue(g, 2.5); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeGreaterThan(35); });
});
describe('bilan de fin de partie', () => {
  it('dégâts, soins et attaques parfaites comptés par héros', () => {
    const g = jeu(['chevalier', 'pretre', 'necro']), p = g.players[0], [c, t] = p.heroes; calme(g); const m = addMob(g, 'escargot', p.x + 40, p.y); m.born = 0; m.hp = m.max = 60; joue(g, 4); expect((p.heroes.reduce((a, h) => a + (h.deg ?? 0), 0))).toBeCloseTo(60, 3); // jamais plus que la vie du monstre
    c.hp = 50; c.sk = []; t.sk = [{ id: 'the', lvl: 1, cd: 0, max: 9, ring: 1.4 }]; const s0 = t.soi ?? 0; tap(g, 'a', 1, 0); expect((t.soi ?? 0) - s0).toBeGreaterThan(20); expect(t.parf).toBe(1); expect(c.soi ?? 0).toBe(0);
    t.sk = [{ id: 'the', lvl: 1, cd: 0, max: 9, ring: .3 }]; tap(g, 'a', 1, 0); expect(t.parf).toBe(1); const v = t.soi!; healHero(g, c, 10); expect(t.soi).toBe(v); // une dinde n'est à personne
    abandon(g); const r = results(g)[0]; expect(r.bilan).toHaveLength(3); expect(r.bilan![1]).toEqual({ d: Math.round(t.deg ?? 0), s: Math.round(t.soi!), p: 1, k: t.kills });
  });
  it('un à trois objets en fin de partie, selon le temps tenu, et rien pour les boss', () => {
    const n = (t: number, boss = 0) => { const g = jeu(['mage']); g.t = t; g.players[0].bosses = boss; abandon(g); return results(g)[0].items.length; }; expect(OBJETS_FIN).toHaveLength(3); expect([n(100), n(181), n(600), n(730), n(1300), n(1300, 9)]).toEqual([0, 1, 1, 2, 3, 3]);
  });
});
