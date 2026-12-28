// « Rassemblement ! » : toute l'équipe sur un point, le temps d'esquiver.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DT, HERO_IDS, RASS, REPOS_R, SERRES, addMob, effet, newGame, rassemble, snapshot, step, zone, type Game, type HeroId, type PlayerSetup } from '../src/index';
const setup = (id: string, heroes: HeroId[]): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 9, force: 0, cadence: 0 }, items: [] })) });
const calme = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, last: '', l: [] }; for (const p of g.players) { p.cards = null; p.pend = 0; } };
const pas = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < Math.round(s / DT) && !g.over; i++) { calme(g); f?.(); step(g); } };
const loin = (g: Game, i = 0) => Math.max(...g.players[i].heroes.filter((h) => h.dead <= 0).map((h) => Math.hypot(h.x - g.players[i].x, h.y - g.players[i].y)));
const scene = (heroes: HeroId[], autre?: HeroId[]) => { const g = newGame(5, [setup('a', heroes), ...(autre ? [setup('b', autre)] : [])]); calme(g); g.players.forEach((p, i) => { p.x = 1900 + i * 300; p.y = 2600; for (const h of p.heroes) { h.x = p.x; h.y = p.y; } }); pas(g, 1.5); return g; };
const SIX: HeroId[] = ['chevalier', 'archere', 'mage', 'pretre', 'necro', 'berserk'];

describe('« Rassemblement ! »', () => {
  it('six héros se serrent en moins d’une demi-seconde, y restent, puis reprennent leur place', () => {
    const g = scene(SIX); expect(loin(g)).toBeGreaterThan(60); expect(rassemble(g, 'a')).toBe(true); pas(g, .45); expect(loin(g)).toBeLessThan(SERRES + 14); pas(g, .9); expect(loin(g)).toBeLessThan(SERRES + 14); pas(g, 1.4); expect(loin(g)).toBeGreaterThan(60);
  });
  it('ils restent serrés en marchant : on traverse un passage étroit ensemble', () => { const g = scene(SIX); g.players[0].ix = 1; rassemble(g, 'a'); pas(g, .5, () => { g.players[0].ix = 1; }); const x = g.players[0].x; pas(g, .8, () => { g.players[0].ix = 1; expect(loin(g)).toBeLessThan(SERRES + 22); }); expect(g.players[0].x).toBeGreaterThan(x + 80); });
  it('un bagarreur parti au contact revient aussi', () => { const g = scene(['chevalier', 'berserk', 'mage']); const m = addMob(g, 'troll', g.players[0].x + 130, g.players[0].y); m.born = 0; m.fixe = true; m.hp = m.max = 1e9; m.dmg = 0; m.vuln = 0; pas(g, 1.2); expect(loin(g)).toBeGreaterThan(60); rassemble(g, 'a'); pas(g, .5); expect(loin(g)).toBeLessThan(SERRES + 18); });
  it('celui qu’un geste emporte finit d’abord, puis rejoint les autres', () => {
    const g = scene(['cavalier', 'chevalier', 'mage']), c = g.players[0].heroes[0]; addMob(g, 'escargot', g.players[0].x + 60, g.players[0].y).fixe = true; effet(g, 0, 0, { id: 'piste', lvl: 1 }, false); expect(c.ac).toBeTruthy(); rassemble(g, 'a'); pas(g, .5); expect(c.ac).toBeTruthy(); expect(Math.hypot(c.x - g.players[0].x, c.y - g.players[0].y)).toBeGreaterThan(40); const l = g.players[0].heroes.slice(1); expect(Math.max(...l.map((h) => Math.hypot(h.x - g.players[0].x, h.y - g.players[0].y)))).toBeLessThan(SERRES + 14);
    let n = 0; while (c.ac && n++ < 600) pas(g, DT); expect(c.ac).toBeUndefined(); pas(g, .7); expect(Math.hypot(c.x - g.players[0].x, c.y - g.players[0].y)).toBeLessThan(SERRES + 14); pas(g, 2); expect(c.ras! > 0).toBe(false);
  });
  it('le cavalier au simple galop, lui, vient tout de suite', () => { const g = scene(['cavalier', 'chevalier', 'mage']); expect(loin(g)).toBeGreaterThan(60); rassemble(g, 'a'); pas(g, .6); expect(loin(g)).toBeLessThan(SERRES + 14); });
  it('aucun héros ne se perd en route', () => { for (const id of HERO_IDS) { const g = scene([id, 'chevalier', 'mage']); rassemble(g, 'a'); pas(g, 1); expect(loin(g), id).toBeLessThan(SERRES + 30); } });
  it('une attaque de zone évitée : la même, sans se rassembler, en touche un', () => {
    const touche = (r: boolean) => { const g = scene(SIX), p = g.players[0]; for (const h of p.heroes) { h.hp = h.max; h.sh = 0; } const t = Math.max(...p.heroes.map((h) => h.x)); zone(g, { k: 'alerte', x: t + 75, y: p.y, r: 85, dur: .9, dmg: 30, foe: true, mob: -1, w: 1 }); zone(g, { k: 'alerte', x: p.x * 2 - t - 75, y: p.y, r: 85, dur: .9, dmg: 30, foe: true, mob: -1, w: 1 }); if (r) rassemble(g, 'a'); pas(g, 1.1); return p.heroes.filter((h) => h.hp < h.max - 5).length; };
    expect(touche(false)).toBeGreaterThan(0); expect(touche(true)).toBe(0);
  });
  it('seulement son équipe ; il faut souffler deux secondes avant de recommencer ; seul ou à terre, rien', () => {
    const g = scene(SIX, ['chevalier', 'mage']); g.ev = []; rassemble(g, 'a'); expect(g.players[1].heroes.every((h) => !h.ras)).toBe(true); expect(snapshot(g, 'a', []).me.ra).toBeCloseTo(RASS + REPOS_R, 1); expect(snapshot(g, 'b', []).me.ra).toBeUndefined();
    pas(g, .3); expect(rassemble(g, 'a')).toBe(false); pas(g, RASS); expect(g.players[0].ras! > 0).toBe(false); expect(rassemble(g, 'a')).toBe(false); expect(rassemble(g, 'b')).toBe(true); pas(g, REPOS_R - .4); expect(rassemble(g, 'a')).toBe(false); pas(g, .2); expect(snapshot(g, 'a', []).me.ra).toBeUndefined(); expect(rassemble(g, 'a')).toBe(true); expect(g.ev.filter((e) => e.e === 'x' && e.k === 'rassemble' && e.p === 0)).toHaveLength(2);
    const s = scene(['chevalier']); expect(rassemble(s, 'a')).toBe(false); expect(rassemble(s, 'inconnu')).toBe(false); for (const h of g.players[1].heroes) h.dead = 5; expect(rassemble(g, 'b')).toBe(false);
  });
});
