// Jouer ensemble : soins et bonus partagés, retour d'une équipe tombée, spectateurs, taverne.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, BOUCLIER, DT, ECART_RETOUR, HEROES, PORTEE_AIDE, SIZE, TRAVAUX, addMob, bonusTaverne, effet, hurtHero, newGame, plusDe, refresh, regarde, snapshot, speedOf, step, totalPlus, type Game, type HeroId, type PlayerSetup } from '../src/index';
const setup = (id: string, heroes: HeroId[], o: Partial<PlayerSetup> = {}): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })), ...o });
const calme = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, last: '', l: [] }; for (const p of g.players) { p.cards = null; p.pend = 0; } };
const pas = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT && !g.over; i++) { calme(g); f?.(); step(g); } };
const pose = (g: Game, i: number, x: number, y: number) => { const p = g.players[i]; p.x = x; p.y = y; for (const h of p.heroes) { h.x = x; h.y = y; } };
const tombe = (g: Game, i: number) => { for (const h of g.players[i].heroes) { h.sh = 0; h.inv = 0; hurtHero(g, i, h, 1e9, 'gelee'); h.dead = 2; } };

describe('soins et bonus entre équipes', () => {
  it('la tisane d’un moine soigne les héros proches des autres joueurs, pas les lointains, et le montre', () => {
    const g = newGame(5, [setup('a', ['pretre']), setup('b', ['chevalier']), setup('c', ['chevalier'])]); calme(g); pose(g, 0, 2000, 2600); pose(g, 1, 2000 + PORTEE_AIDE - 40, 2600); pose(g, 2, 2000 + PORTEE_AIDE + 60, 2600); for (const p of g.players) p.heroes[0].hp = 40;
    const s = g.players[0].heroes[0].sk[0]; expect(s.id).toBe('the'); s.cd = 0; let vu = false; for (let i = 0; i < 90; i++) { calme(g); pose(g, 0, 2000, 2600); pose(g, 1, 2000 + PORTEE_AIDE - 40, 2600); pose(g, 2, 2000 + PORTEE_AIDE + 60, 2600); step(g); for (const e of g.ev) if (e.e === 'aide' && e.k === 0) { vu = true; expect(e.de).toEqual([0, 0]); expect(e.a).toEqual([[1, 0]]); expect(e.r).toBe(PORTEE_AIDE); } g.ev.length = 0; }
    expect(vu).toBe(true); expect(g.players[1].heroes[0].hp).toBeGreaterThan(60); expect(g.players[2].heroes[0].hp).toBeLessThan(50);
  });
  it('la garde du chevalier protège aussi le voisin', () => { const g = newGame(5, [setup('a', ['chevalier']), setup('b', ['mage'])]); calme(g); pose(g, 0, 2000, 2600); pose(g, 1, 2150, 2600); effet(g, 0, 0, { id: 'garde', lvl: 1 }, false); expect(g.players[1].heroes[0].sh).toBeGreaterThan(10); });
  it('un bonus « toute l’équipe » vaut pour le voisin, tant qu’il reste près', () => {
    const g = newGame(5, [setup('a', ['chevalier']), setup('b', ['mage'])]); calme(g); g.players[0].team.bottes = 3; refresh(g.players[0]); pose(g, 0, 2000, 2600); pose(g, 1, 2150, 2600); const v = speedOf(g.players[1]); let dit = 0; pas(g, 1, () => { dit += g.ev.filter((e) => e.e === 'aide' && e.k === 1).length; g.ev.length = 0; }); expect(speedOf(g.players[1])).toBeGreaterThan(v * 1.15); expect(dit).toBe(1); expect(snapshot(g, 'b', []).me.rc).toEqual([['bottes', 3, 'a']]); expect(snapshot(g, 'a', []).me.rc).toBeUndefined();
    pose(g, 1, 3000, 2600); pas(g, 1); expect(speedOf(g.players[1])).toBeCloseTo(v, 5); expect(g.players[1].recu).toBeUndefined();
  });
});

describe('le retour d’une équipe tombée', () => {
  it('elle revient près de ce que regarde son joueur, loin des monstres, avec 5 s de bouclier', () => {
    const g = newGame(5, [setup('a', ['chevalier', 'mage']), setup('b', ['chevalier'])]); calme(g); pose(g, 0, 2000, 2600); pose(g, 1, 2100, 2600); tombe(g, 0); regarde(g, 'a', 2900, 3000); for (let i = 0; i < 12; i++) { const m = addMob(g, 'escargot', 2900 + i * 10, 3000); m.fixe = m.dort = true; m.hp = m.max = 1e6; }
    pas(g, 2.2, () => { g.players[1].heroes[0].hp = 1e4; }); const p = g.players[0], h = p.heroes[0]; expect(h.dead).toBe(0); expect(Math.hypot(p.x - 2900, p.y - 3000)).toBeLessThan(520); for (const m of g.mobs) expect(Math.hypot(m.x - p.x, m.y - p.y)).toBeGreaterThan(ECART_RETOUR - 60);
    expect(h.inv).toBeGreaterThan(BOUCLIER - .5); expect(snapshot(g, 'b', []).pl[0].b).toBeGreaterThan(4); const pv = h.hp; hurtHero(g, 0, h, 500, 'gelee'); expect(h.hp).toBe(pv); expect(p.oeil).toBeUndefined(); pas(g, 5.2); expect(h.inv).toBeUndefined(); hurtHero(g, 0, h, 20, 'gelee'); expect(h.hp).toBeLessThan(h.max);
  });
  it('un héros seul à terre revient comme avant, sans bouclier', () => { const g = newGame(5, [setup('a', ['chevalier', 'mage'])]); calme(g); const h = g.players[0].heroes[1]; h.hp = 0; h.dead = 1; pas(g, 1.2); expect(h.dead).toBe(0); expect(h.inv).toBeUndefined(); });
  it('on ne promène son regard que quand on ne joue plus', () => { const g = newGame(5, [setup('a', ['chevalier']), setup('b', ['mage'])]); regarde(g, 'a', 100, 100); expect(g.players[0].oeil).toBeUndefined(); expect(g.yeux).toBeUndefined(); tombe(g, 0); regarde(g, 'a', -50, 99999); expect(g.players[0].oeil).toEqual({ x: 0, y: SIZE }); regarde(g, 'a', NaN, 3); expect(g.players[0].oeil).toEqual({ x: 0, y: SIZE }); });
});

it('un spectateur voit autour de ce qu’il regarde, sans rien pouvoir voter', () => {
  const g = newGame(5, [setup('a', ['chevalier'])]); calme(g); pose(g, 0, 500, 500); g.loot.push({ id: 1, it: { tpl: 'x', r: 0 }, t: 9, votes: {} }); const m = addMob(g, 'escargot', 3500, 3500); expect(snapshot(g, 'z', []).m.length).toBe(0); regarde(g, 'z', 3400, 3400); const s = snapshot(g, 'z', []); expect(s.m[0][0]).toBe(m.id); expect(s.me.h).toEqual([]); expect(s.loot).toEqual([]); expect(s.pl.length).toBe(1);
});

describe('la taverne donne un tout petit bonus', () => {
  it('chaque travail compte, et le total reste léger', () => {
    expect(bonusTaverne(0)).toEqual({ mods: {}, chance: 0 }); expect(plusDe(0)).toEqual(['pv', .005]); expect(plusDe(1)).toEqual(['chance', .003]); const t = totalPlus(TRAVAUX.length); expect(t.pv).toBeCloseTo(.01, 5); expect(t.chance).toBeCloseTo(.006, 5); for (const v of Object.values(totalPlus(999))) expect(v).toBeLessThan(.03);
    const a = newGame(5, [setup('a', ['chevalier'])]), b = newGame(5, [setup('a', ['chevalier'], { taverne: 60 })]); expect(b.players[0].heroes[0].max).toBeGreaterThan(a.players[0].heroes[0].max); expect(b.players[0].heroes[0].max).toBeLessThan(HEROES.chevalier.pv * 1.03); expect(b.players[0].chance).toBeGreaterThan(0); expect(a.players[0].chance).toBeUndefined();
  });
});
it('à plusieurs, l’expérience ramassée compte 15 % de moins', () => { const xp = (n: number) => { const g = newGame(5, Array.from({ length: n }, (_, i) => setup('ab'[i], ['chevalier']))); calme(g); g.picks.push({ id: 1, k: 'xp', x: g.players[0].x, y: g.players[0].y, v: 2, to: 0 }); step(g); return g.players[0].xp; }; expect(xp(2) / xp(1)).toBeCloseTo(.85 / 1.4, 3); });
