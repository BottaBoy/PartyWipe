import { describe, expect, it } from 'vitest';
import { AGONIE, DT, ETALE, RAMASSE, addMob, entre, hurtMob, newGame, reprise, step, type Game, type HeroId, type MobId, type PlayerSetup } from '../src/index';

const joueur = (id: string): PlayerSetup => ({ id, name: id, owned: [], pity: 0, heroes: (['chevalier', 'mage'] as HeroId[]).map((h) => ({ id: h, up: {}, items: [] })) });
const calme = (g: Game) => { g.mobs = g.mobs.filter((m) => m.k === 'roilapin'); g.bossT = g.wave = 1e9; for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.cd = 9; } };
const passe = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) { calme(g); step(g); } };
/** Une équipe (ou plusieurs), et un boss à l'instant où il tombe, à 60 pas */
const tombe = (n = 1, k: MobId = 'roilapin', graine = 7): Game => { const g = newGame(graine, ['a', 'b', 'c'].slice(0, n).map(joueur)); calme(g); g.mobs = []; const b = addMob(g, k, g.players[0].x + 60, g.players[0].y); b.born = 0; g.ev = []; hurtMob(g, b, 1e9, 0, { h: 0 }); return g; };
const objets = (g: Game) => g.ev.filter((e) => e.e === 'coffre').length, jaillit = (g: Game) => g.ev.filter((e) => e.e === 'x' && e.k === 'jaillit').length;

describe('la fin d’un boss', () => {
  it('il s’écroule d’abord : ni or, ni expérience, ni objet montré ; mais l’objet est déjà à vous', () => {
    const g = tombe(2), x = g.players[0].x + 60; expect(g.picks).toHaveLength(0); expect(objets(g)).toBe(0); expect(g.players.map((p) => p.items.length)).toEqual([1, 1]); passe(g, AGONIE - .2); expect(g.picks).toHaveLength(0); expect(objets(g) + jaillit(g)).toBe(0);
    passe(g, .3); expect(jaillit(g)).toBe(1); expect(objets(g)).toBe(2); expect(g.picks.length).toBeGreaterThan(5); for (const e of g.ev) if (e.e === 'coffre') { expect(e.quoi).toBe('butin'); expect(Math.abs(e.x! - x)).toBeLessThan(3); }
  });
  it('tout reste par terre le temps d’être vu, même sous les pieds, puis ça se ramasse', () => {
    const g = tombe(), p = g.players[0], xp = p.xp, lvl = p.lvl; passe(g, AGONIE + .1); const n = g.picks.length; passe(g, ETALE - .3); expect(g.picks).toHaveLength(n); expect([p.xp, p.lvl]).toEqual([xp, lvl]); passe(g, 1.6); expect(g.picks.length).toBeLessThan(n); expect(p.lvl > lvl || p.xp > xp).toBe(true);
  });
  it('la partie enregistrée pendant qu’il tombe reprend sans rien perdre', () => {
    const a = tombe(2), b = reprise(JSON.parse(JSON.stringify(a)) as Game); for (const g of [a, b]) passe(g, AGONIE + ETALE + RAMASSE + 1); expect(b.players.map((p) => [p.lvl, p.items.length, p.gold])).toEqual(a.players.map((p) => [p.lvl, p.items.length, p.gold])); expect(b.trep?.length ?? 0).toBe(0);
  });
  it('deux boss tombent ensemble : chacun son butin, à sa place', () => {
    const g = tombe(), b = addMob(g, 'roilapin', g.players[0].x - 200, g.players[0].y); b.born = 0; hurtMob(g, b, 1e9, 0, { h: 0 }); expect(g.trep).toHaveLength(2); passe(g, AGONIE + .1); expect(jaillit(g)).toBe(2); expect(new Set(g.ev.flatMap((e) => e.e === 'coffre' ? [e.x] : [])).size).toBe(2);
  });
  it('on entre dans un donjon pendant ce temps : tout est donné avant', () => { const g = tombe(); entre(g, 'biblio'); expect(g.trep?.length ?? 0).toBe(0); expect(g.players[0].items).toHaveLength(1); expect(objets(g)).toBe(1); });
  it('un petit monstre, lui, donne tout de suite', () => { const g = newGame(3, [joueur('a')]); calme(g); g.mobs = []; const m = addMob(g, 'gelee', g.players[0].x + 300, g.players[0].y); m.born = 0; hurtMob(g, m, 1e9, 0, { h: 0 }); expect(g.trep?.length ?? 0).toBe(0); expect(g.picks.length).toBeGreaterThan(0); });
});
