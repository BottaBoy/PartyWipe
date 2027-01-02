import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DELAI, DT, MAX_PASSIVE_LVL, MAX_SKILL_LVL, MOBS, PRIX, PRIX_IDS, RELANCE, addMob, choose, givesLevels, graineDe, healHero, hurtHero, newGame, prixPossibles, prixRelance, rejoint, reprise, reroll, snapshot, step, type Card, type Game, type HeroId, type PlayerSetup, type PrixId } from '../src';

const setup = (id: string, heroes: HeroId[] = ['chevalier', 'mage', 'pretre']): PlayerSetup => ({ id, name: id, owned: BASE_HEROES, pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const jeu = (n = 1, l?: HeroId[], carte: Parameters<typeof graineDe>[0] = 'plaine', k = 3): Game => newGame(graineDe(carte, k), Array.from({ length: n }, (_, i) => setup('abcdef'[i], l)));
/** Le temps passe sans danger : ni monstres, ni boss, ni missions */
const passe = (g: Game, s: number) => { for (let i = 0; i < s / DT && !g.over; i++) { g.spawn = g.wave = 1e9; g.semi = 1e9; g.evt = { k: '', next: 1e9 } as never; g.porte = { next: 1e9 } as never; for (const p of g.players) for (const h of p.heroes) if (h.dead <= 0) h.hp = h.max; step(g); } };
const donne = (g: Game, c: Card, qui = 0) => { const p = g.players[qui]; p.pend = 1; p.cards = [c]; choose(g, p.id, 0); };
const force = (px: PrixId, h: HeroId | null = 'mage'): Card => ({ h, k: 'p', id: h ? 'biceps' : 'bottes', lvl: 2, n: 2, m: 'cupide', px });

describe('les trois marchés', () => {
  it('pas de marché pour les deux premiers choix, puis toujours les mêmes places : sûr, plus tard, cupide', () => {
    for (let k = 1; k < 60; k++) {
      const g = jeu(1, undefined, 'plaine', k), p = g.players[0]; p.gold = 200; g.t = 200; givesLevels(g, p, 14);
      for (let i = 0; i < 14; i++) {
        const c = p.cards!; expect(c).toHaveLength(3); expect(new Set(c.map((x) => x.h)).size).toBeGreaterThan(1); expect(new Set(c.map((x) => `${x.h}${x.id}`)).size).toBe(3);
        if (i < 2) expect(c.every((x) => !x.m && !x.n)).toBe(true); else { expect(c[0].m).toBeUndefined(); expect(c[1].m).toBe('tard'); expect(c[1].n).toBe(2); expect(c[1].px).toBeUndefined(); expect(c[2].m).toBe('cupide'); expect(c[2].n).toBe(2); expect(PRIX_IDS).toContain(c[2].px); }
        for (const x of c) expect(x.lvl).toBeLessThanOrEqual(x.k === 's' ? MAX_SKILL_LVL : MAX_PASSIVE_LVL); choose(g, 'a', 0);
      }
    }
  });
  it('la carte sûre donne un niveau, la cupide deux, tout de suite', () => {
    const g = jeu(), p = g.players[0], mage = p.heroes[1]; donne(g, { h: 'mage', k: 'p', id: 'biceps', lvl: 1 }); expect(mage.pa.biceps).toBe(1); const f = mage.m.force; donne(g, { ...force('or'), lvl: 3 }); expect(mage.pa.biceps).toBe(3); expect(mage.m.force).toBeGreaterThan(f);
    donne(g, { h: null, k: 'p', id: 'bottes', lvl: 2, n: 2, m: 'cupide', px: 'or' }); expect(p.team.bottes).toBe(2);
    donne(g, { h: 'mage', k: 's', id: 'foudre', lvl: 2, n: 2, m: 'cupide', px: 'or' }); expect(mage.sk.find((s) => s.id === 'foudre')?.lvl).toBe(2);
  });
  it('deux niveaux d’un coup peuvent mener à la forme ultime', () => { const g = jeu(), h = g.players[0].heroes[1]; h.sk[0].lvl = 3; donne(g, { h: 'mage', k: 's', id: h.sk[0].id, lvl: 5, n: 2, m: 'cupide', px: 'or' }); expect(h.sk[0].lvl).toBe(5); expect(h.ult).toBe(true); });
  it('une carte « plus tard » arrive au bout de son délai, pas avant, et prévient celui qui l’a prise', () => {
    const g = jeu(2), h = g.players[0].heroes[1], c: Card = { h: 'mage', k: 'p', id: 'biceps', lvl: 2, n: 2, m: 'tard' }; donne(g, c); expect(h.pa.biceps).toBeUndefined(); expect(snapshot(g, 'a', []).me.h[1].at).toBe(DELAI); expect(snapshot(g, 'b', []).me.h[1].at).toBeUndefined();
    passe(g, DELAI - 2); expect(h.pa.biceps).toBeUndefined(); g.ev = []; passe(g, 3); expect(h.pa.biceps).toBe(2); expect(g.players[0].att).toBeUndefined(); const e = g.ev.filter((x) => x.e === 'gain'); expect(e).toHaveLength(1); expect(snapshot(g, 'a', e).ev).toHaveLength(1); expect(snapshot(g, 'b', e).ev).toHaveLength(0);
  });
  it('une carte en route n’est pas proposée une deuxième fois, et un héros ne dépasse jamais trois attaques', () => {
    for (let k = 1; k < 80; k++) { const g = jeu(1, ['mage'], 'plaine', k), p = g.players[0]; g.t = 120; p.nc = 5; givesLevels(g, p, 16); for (let i = 0; i < 16 && p.cards; i++) { for (const c of p.cards) expect((p.att ?? []).some((q) => q.c.h === c.h && q.c.id === c.id)).toBe(false); choose(g, 'a', Math.min(1, p.cards.length - 1)); } g.t += DELAI + 1; g.spawn = g.wave = g.semi = 1e9; for (let i = 0; i < 40; i++) step(g); expect(p.heroes[0].sk.length).toBeLessThanOrEqual(3); for (const s of p.heroes[0].sk) expect(s.lvl).toBeLessThanOrEqual(5); for (const l of Object.values(p.heroes[0].pa)) expect(l).toBeLessThanOrEqual(5); }
  });
});

describe('le prix d’une carte cupide', () => {
  it('trois costauds arrivent quelques secondes après', () => { const g = jeu(); g.t = 130; donne(g, force('costauds')); passe(g, 1); const n = () => g.mobs.filter((m) => MOBS[m.k].semi).length; expect(n()).toBe(0); passe(g, 5); expect(n()).toBe(PRIX.costauds.v); });
  it('les monstres s’en prennent à ce héros, puis l’oublient', () => {
    const g = jeu(); passe(g, .2); const p = g.players[0], [a, b] = p.heroes; a.x = p.x - 60; b.x = p.x + 90; a.y = b.y = p.y; const m = addMob(g, 'gobelin', p.x, p.y); m.born = 0; m.hp = m.max = 1e9; const vers = (): number => { m.x = p.x; m.y = p.y; m.kx = m.ky = 0; a.x = p.x - 60; b.x = p.x + 90; a.y = b.y = p.y; const x = m.x; step(g); return m.x - x; };
    expect(vers()).toBeLessThan(0); donne(g, force('vise')); expect(b.vis).toBe(60); expect(vers()).toBeGreaterThan(0); expect(snapshot(g, 'a', []).me.h[1].vi).toBeGreaterThan(50); g.mobs = []; passe(g, 61); expect(b.vis).toBeUndefined();
  });
  it('la moitié de l’or, le boss plus tôt, moins de soins, moins de vie', () => {
    const g = jeu(), p = g.players[0], h = p.heroes[1]; p.gold = 101; donne(g, force('or')); expect(p.gold).toBe(50); const b = g.bossT; donne(g, { ...force('boss'), lvl: 4 }); expect(g.bossT).toBe(b - PRIX.boss.v);
    h.hp = 10; healHero(g, h, 20); expect(h.hp).toBeCloseTo(30); donne(g, { ...force('soin'), id: 'cafe' }); h.hp = 10; healHero(g, h, 20); expect(h.hp).toBeCloseTo(25); expect(snapshot(g, 'a', []).me.h[1].ms).toBe(25);
    const v = h.max; donne(g, { ...force('vie'), id: 'cafe', lvl: 4 }); expect(h.max).toBe(Math.round(v * .9)); expect(p.heroes[0].mpv).toBeUndefined();
  });
  it('ne tombe que sur celui qui choisit : à plusieurs, jamais le boss', () => { for (let k = 1; k < 120; k++) { const g = jeu(2, undefined, 'plaine', k), p = g.players[0]; g.t = 300; p.nc = 9; p.gold = 500; givesLevels(g, p, 1); expect(p.cards![2].px).not.toBe('boss'); const q = JSON.stringify([g.players[1].gold, g.players[1].heroes.map((h) => [h.max, h.vis, h.mso])]); choose(g, 'a', 2); expect(JSON.stringify([g.players[1].gold, g.players[1].heroes.map((h) => [h.max, h.vis, h.mso])])).toBe(q); } });
  it('un prix n’est proposé que s’il a un sens', () => {
    const g = jeu(), p = g.players[0], de = (c: Card) => prixPossibles(g, p, c), T: Card = { h: null, k: 'p', id: 'bottes', lvl: 2 }, C: Card = { h: 'chevalier', k: 'p', id: 'os', lvl: 2 }, M: Card = { ...C, h: 'mage' }; g.t = 0; p.gold = 0;
    expect(de(M)).not.toContain('or'); expect(de(M)).not.toContain('costauds'); expect(de(C)).not.toContain('vise'); expect(de(M)).toContain('vise'); expect(de(M)).toContain('soin'); expect(de(T)).toEqual(['boss']); p.gold = 200; g.t = 200; expect(de(T)).toEqual(['costauds', 'or', 'boss']); g.bossT = 20; expect(de(T)).not.toContain('boss');
    const s = jeu(1, ['mage']); expect(prixPossibles(s, s.players[0], M)).not.toContain('vise'); expect(prixPossibles(s, s.players[0], M)).not.toContain('soin'); const v = jeu(1, undefined, 'village'); expect(prixPossibles(v, v.players[0], M)).not.toContain('boss');
  });
});

describe('les relances', () => {
  it('une gratuite par niveau, puis un prix qui double à chaque fois, jusqu’à la fin de la partie', () => {
    const g = jeu(), p = g.players[0], vu = () => snapshot(g, 'a', []).me; p.gold = 110; p.nc = 4; givesLevels(g, p, 2); expect([vu().re, vu().rp]).toEqual([1, RELANCE]); reroll(g, 'a'); expect(p.gold).toBe(110); expect(vu().re).toBe(0);
    const c = JSON.stringify(p.cards); reroll(g, 'a'); expect(p.gold).toBe(95); expect(JSON.stringify(p.cards)).not.toBe(c); expect(vu().rp).toBe(30); reroll(g, 'a'); expect(p.gold).toBe(65); reroll(g, 'a'); expect(p.gold).toBe(5); const d = JSON.stringify(p.cards); reroll(g, 'a'); expect(p.gold).toBe(5); expect(JSON.stringify(p.cards)).toBe(d);
    choose(g, 'a', 0); expect([vu().re, vu().rp]).toEqual([1, 120]); expect([0, 1, 2, 3, 4, 5].map(prixRelance)).toEqual([15, 30, 60, 120, 240, 480]);
  });
  it('au cran 8, on n’en achète pas ; sans carte à choisir, on ne paie rien', () => { const g = jeu(), p = g.players[0]; p.gold = 500; reroll(g, 'a'); expect(p.gold).toBe(500); g.cran = 8; givesLevels(g, p, 1); const c = JSON.stringify(p.cards); reroll(g, 'a'); reroll(g, 'a'); expect(p.gold).toBe(500); expect(JSON.stringify(p.cards)).toBe(c); expect(snapshot(g, 'a', []).me.rp).toBeUndefined(); });
});

describe('les marchés et le reste du jeu', () => {
  it('celui qui rejoint la partie a ses choix d’office sans prix ni attente', () => { for (let k = 1; k < 30; k++) { const g = jeu(1, undefined, 'plaine', k); g.players[0].lvl = 15; g.t = 300; const ga = g.players[0].gold; expect(rejoint(g, setup('z'))).toBe(true); const z = g.players[1]; expect(z.att).toBeUndefined(); expect(z.cost).toBeUndefined(); expect(z.pend).toBe(4); expect(z.cards!.every((c) => !c.m)).toBe(true); expect(z.heroes.every((h) => !h.mpv && !h.mso && !h.vis)).toBe(true); expect(g.players[0].gold).toBe(ga); } });
  it('une partie commencée avant les marchés continue', () => { const g = jeu(), p = g.players[0]; givesLevels(g, p, 9); for (let i = 0; i < 8; i++) choose(g, 'a', 0); delete p.nc; const v = reprise(JSON.parse(JSON.stringify(g)) as Game), q = v.players[0]; choose(v, 'a', 0); givesLevels(v, q, 1); expect(q.cards![1].m).toBe('tard'); passe(v, 1); expect(v.over).toBeNull(); });
  it('une partie enregistrée garde les cartes en route et les prix', () => { const g = jeu(); donne(g, { h: 'mage', k: 'p', id: 'biceps', lvl: 2, n: 2, m: 'tard' }); donne(g, force('vie')); const v = reprise(JSON.parse(JSON.stringify(g)) as Game); passe(v, DELAI + 1); expect(v.players[0].heroes[1].pa.biceps).toBe(4); expect(v.players[0].heroes[1].mpv).toBeCloseTo(.1); });
  it('un héros au tapis reçoit quand même sa carte', () => { const g = jeu(), h = g.players[0].heroes[1]; donne(g, { h: 'mage', k: 'p', id: 'os', lvl: 2, n: 2, m: 'tard' }); passe(g, 88); hurtHero(g, 0, h, 1e9, 'gobelin'); expect(h.dead).toBeGreaterThan(0); passe(g, 3); expect(h.pa.os).toBe(2); });
});
