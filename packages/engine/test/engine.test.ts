import { describe, expect, it } from 'vitest';
import { BASE_HEROES, HERO_IDS, SKILLS, HEROES, PASSIVES, RESPAWN, choose, newGame, reroll, results, setInput, setOnline, snapshot, step, tap, worldOf, SWEET, addMob, vote, abandon, xpNeed, type Game, type PlayerSetup, type HeroId } from '../src';

const setup = (id: string, heroes: HeroId[] = ['chevalier', 'archere']): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { f?.(); step(g); } };

describe('carte', () => {
  it('même graine, même carte ; tous les lieux sont là', () => {
    const w = worldOf(7); expect(w.places.filter((p) => p.k === 'chateau')).toHaveLength(1);
    expect(w.places.filter((p) => p.k === 'coffre').length).toBeGreaterThan(4); expect(w.rocks.length).toBeGreaterThan(120);
    for (let s = 1; s < 12; s++) { const a = worldOf(s); expect(a.places.filter((p) => p.k === 'source').length).toBe(4); }
  });
});
describe('données', () => {
  it('chaque héros a 3 attaques à lui et un passif visible par place', () => {
    for (const id of HERO_IDS) { const h = HEROES[id]; for (const s of h.skills) expect(SKILLS[s].hero).toBe(id); expect(new Set(h.visibles.map((v) => PASSIVES[v].slot))).toEqual(new Set(['tete', 'main', 'pieds', 'autour'])); }
  });
});
describe('partie', () => {
  it('même graine et mêmes commandes : même déroulé', () => {
    const f = () => { const g = newGame(42, [setup('a')]); run(g, 40, () => setInput(g, 'a', 1, .2)); return JSON.stringify(g); };
    expect(f()).toBe(f());
  });
  it('une partie enregistrée reprend à l’identique', () => {
    const g = newGame(5, [setup('a', ['chevalier', 'mage', 'archere'])]); run(g, 30); const h: Game = JSON.parse(JSON.stringify(g)); run(g, 20); run(h, 20); expect(JSON.stringify(h)).toBe(JSON.stringify(g));
  });
  it('un héros mort revient après 20 s, et la partie finit quand tous sont à terre', () => {
    const g = newGame(3, [setup('a')]); g.mobs = []; const [k, a] = g.players[0].heroes; k.hp = 1;
    const m = addMob(g, 'escargot', k.x + 10, k.y); m.born = 0; m.atk = 0; m.hp = 1e6; run(g, 2);
    expect(k.dead > 0 || a.dead > 0).toBe(true); expect(k.dead).toBeLessThanOrEqual(RESPAWN);
    for (const h of g.players[0].heroes) h.max = h.hp = Math.min(h.hp, 1); run(g, 60); expect(g.over).toBeTruthy(); expect(g.over!.cause.length).toBeGreaterThan(5);
  });
  it('appuyer au bon moment donne un coup parfait, jamais de pénalité sinon', () => {
    const g = newGame(9, [setup('a')]); const h = g.players[0].heroes[0], s = h.sk[0]; s.ring = .1; tap(g, 'a', 0, 0, (SWEET[0] + SWEET[1]) / 2);
    expect(g.ev.some((e) => e.e === 's' && e.ok === 1)).toBe(true); const full = h.sh; s.ring = .1; tap(g, 'a', 0, 0, .2); expect(h.sh).toBeLessThan(full); expect(h.sh).toBeGreaterThan(0);
  });
  it('trois cartes, au moins deux héros, une seule relance, trois attaques au plus', () => {
    const g = newGame(11, [setup('a', ['chevalier', 'mage'])]), p = g.players[0];
    for (let i = 0; i < 60; i++) {
      p.pend++; p.cards = null; g.players[0].xp = xpNeed(p.lvl); g.picks.push({ id: 1e6 + i, k: 'xp', x: p.x, y: p.y, v: 1, to: 0 }); step(g); g.mobs = [];
      expect(p.cards).toHaveLength(3); expect(new Set(p.cards!.map((c) => c.h)).size).toBeGreaterThan(1); expect(new Set(p.cards!.map((c) => c.id + c.h)).size).toBe(3);
      const c1 = JSON.stringify(p.cards); reroll(g, 'a'); const c2 = JSON.stringify(p.cards); expect(c2).not.toBe(c1); reroll(g, 'a'); expect(JSON.stringify(p.cards)).toBe(c2);
      choose(g, 'a', 0); for (const h of p.heroes) { expect(h.sk.length).toBeLessThanOrEqual(3); for (const s of h.sk) expect(s.lvl).toBeLessThanOrEqual(5); }
    }
  });
  it('à plusieurs : or partagé, butin de boss au jet, joueur absent qui suit', () => {
    const g = newGame(21, [setup('a'), setup('b')]); g.mobs = [];
    g.picks.push({ id: 9e5, k: 'or', x: g.players[0].x, y: g.players[0].y, v: 10, to: 0 }); step(g); expect(g.players[0].gold).toBe(g.players[1].gold); expect(g.players[0].gold).toBeGreaterThanOrEqual(10);
    const b = addMob(g, 'roilapin', g.players[0].x + 60, g.players[0].y); b.born = 0; b.hp = 1; run(g, 3); expect(g.loot).toHaveLength(1); vote(g, 'a', g.loot[0].id, 'p'); vote(g, 'b', g.loot[0].id, 'b'); step(g);
    expect(g.players[1].items).toHaveLength(1); expect(g.players[0].items).toHaveLength(0);
    setOnline(g, 'b', false); run(g, 12, () => { for (const p of g.players) for (const h of p.heroes) h.hp = h.max; setInput(g, 'a', 1, 0); }); expect(Math.abs(g.players[0].x - g.players[1].x)).toBeLessThan(420);
  });
  it('chaque attaque active se lance sans erreur, à tous les niveaux', () => {
    for (const id of HERO_IDS) for (const sk of HEROES[id].skills) for (let l = 1; l <= 5; l++) {
      const g = newGame(l, [setup('a', [id, id === 'mage' ? 'archere' : 'mage'])]); for (const h of g.players[0].heroes) h.hp = h.max * .5;
      for (let i = 0; i < 6; i++) { const m = addMob(g, 'gelee', g.players[0].x + 40 + i * 6, g.players[0].y + i * 5); m.born = 0; }
      g.players[0].heroes[0].sk = [{ id: sk, lvl: l, cd: 0, max: 5, ring: .1 }]; tap(g, 'a', 0, 0, .8); run(g, 4); expect(JSON.stringify(g)).not.toContain('null,"y"'); for (const m of g.mobs) expect(Number.isFinite(m.x + m.hp)).toBe(true);
    }
  });
  it('instantané léger et fini', () => { const g = newGame(2, [setup('a', ['chevalier', 'mage', 'archere', 'berserk', 'pretre', 'necro'])]); run(g, 90); const s = JSON.stringify(snapshot(g, 'a', g.ev.slice(-20))); expect(s.length).toBeLessThan(16000); expect(s).not.toContain('NaN'); });
  it('abandonner garde l’or', () => { const g = newGame(2, [setup('a')]); g.players[0].gold = 33; abandon(g); expect(results(g)[0].gold).toBe(33); });
});

