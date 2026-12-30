import { describe, expect, it } from 'vitest';
import { DT, HEROES, HERO_IDS, PASSIVES, SOUS, TIR, addMob, deLoin, effetPour, newGame, snapshot, step, tireur, type Game, type HeroId, type PassiveId } from '../src';
const setup = (ids: HeroId[]) => ({ id: 'a', name: 'a', owned: [], pity: 0, heroes: ids.map((id) => ({ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
/** Une partie sans rien d'autre que les héros et ce qu'on y pose */
const vide = (ids: HeroId[]): Game => { const g = newGame(4242, [setup(ids)]); g.mobs = []; return g; };
const calme = (g: Game) => { g.spawn = g.wave = g.bossT = g.semi = 1e9; if (g.evt) g.evt.next = 1e9; if (g.porte) g.porte.next = 1e9; g.picks = []; for (const h of g.players[0].heroes) { h.atk = 9; for (const s of h.sk) s.cd = 9; } };
const cible = (g: Game, dx: number, dy = 0) => { const h = g.players[0].heroes[0], m = addMob(g, 'gelee', h.x + dx, h.y + dy); m.hp = m.max = 1e7; m.born = 0; m.fixe = true; return m; };
const joue = (g: Game, s: number, l: { m: ReturnType<typeof addMob>; x: number; y: number }[]) => { for (let i = 0; i < s / DT; i++) { calme(g); step(g); for (const q of l) { q.m.x = q.x; q.m.y = q.y; } } };

describe('héros à distance : leur zone part sur la cible', () => {
  it('au sol ou en tournant, le bonus blesse l’ennemi visé, loin du héros', () => {
    for (const [id, pa] of [['mage', 'braises'], ['mage', 'flammeches'], ['necro', 'brume'], ['druide', 'ronces'], ['fee', 'oreillers'], ['porteur', 'clous']] as [HeroId, PassiveId][]) {
      const g = vide([id]), h = g.players[0].heroes[0], m = cible(g, 160); joue(g, 1, [{ m, x: m.x, y: m.y }]); expect(m.hp, `${id} sans bonus`).toBe(1e7);
      h.pa[pa] = 1; joue(g, 4, [{ m, x: m.x, y: m.y }]); const un = 1e7 - m.hp; expect(un, `${id} ${pa}`).toBeGreaterThan(5); h.pa[pa] = 5; joue(g, 4, [{ m, x: m.x, y: m.y }]); expect(1e7 - m.hp - un).toBeGreaterThan(un * 2);
      expect(Math.hypot(h.ox! - m.x, h.oy! - m.y)).toBeLessThan(6);
    }
  });
  it('un ennemi collé au héros mais loin de la cible n’est pas touché, ses voisins le sont', () => {
    const g = vide(['mage']), h = g.players[0].heroes[0], m = cible(g, 60), voisin = cible(g, 60 + SOUS * .7), loin = cible(g, -150); h.pa.braises = 3; joue(g, 4, [m, voisin, loin].map((q) => ({ m: q, x: q.x, y: q.y })));
    expect(m.hp).toBeLessThan(1e7); expect(voisin.hp).toBeLessThan(1e7); expect(loin.hp).toBe(1e7);
  });
  it('sans ennemi, la zone revient au héros ; elle voyage dans l’instantané', () => {
    const g = vide(['mage']), h = g.players[0].heroes[0], m = cible(g, 170); h.pa.braises = 1; expect(snapshot(g, 'a', []).pl[0].o).toBeUndefined(); joue(g, 1.5, [{ m, x: m.x, y: m.y }]);
    const o = snapshot(g, 'a', []).pl[0].o!; expect(o[0][0]).toBe(0); expect(Math.hypot(o[0][1] - m.x, o[0][2] - m.y)).toBeLessThan(6); m.hp = 0; g.mobs = []; joue(g, 1.5, []); expect(h.ox).toBeUndefined(); expect(snapshot(g, 'a', []).pl[0].o).toBeUndefined();
  });
  it('un bagarreur garde sa zone autour de lui', () => { const g = vide(['berserk']), h = g.players[0].heroes[0], m = cible(g, 50); h.pa.braises = 2; joue(g, 3, [{ m, x: m.x, y: m.y }]); expect(m.hp).toBeLessThan(1e7); expect(h.ox).toBeUndefined(); });
  it('le druide en ours redevient un bagarreur', () => { const g = vide(['druide']), h = g.players[0].heroes[0]; expect(tireur(h)).toBe(true); h.ours = 5; h.oursL = 1; expect(tireur(h)).toBe(false); });
  it('aucun héros à distance ne lit « autour » pour un bonus qui blesse', () => {
    for (const id of HERO_IDS) for (const p of HEROES[id].visibles) { const e = effetPour(p, id); if (HEROES[id].portee >= TIR) { expect(deLoin(id)).toBe(true); expect(e, `${id} ${p}`).not.toMatch(/(tout autour|en tournant)$/); if (/autour/.test(e)) expect(e).toMatch(/Soigne|cible/); } else expect(e).toBe(PASSIVES[p].effet); }
  });
});
