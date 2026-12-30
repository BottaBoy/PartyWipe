import { describe, expect, it } from 'vitest';
import { EXP_NIVEAUX, HERO_IDS, HEROES, MAX_NIVEAU, bonusNiveau, bonusPalier, gainExp, metier, modsText, newGame, niveauDe, progres, type HeroId } from '../src';
const setup = (id: HeroId, niv?: number) => ({ id: 'a', name: 'a', owned: [], pity: 0, heroes: [{ id, up: { pv: 0, force: 0, cadence: 0 }, items: [], ...(niv ? { niv } : {}) }] });

describe('expérience des héros', () => {
  it('dix niveaux, de plus en plus longs, et la barre suit', () => {
    expect(MAX_NIVEAU).toBe(10); for (let n = 2; n < MAX_NIVEAU; n++) expect(EXP_NIVEAUX[n] - EXP_NIVEAUX[n - 1]).toBeGreaterThan(EXP_NIVEAUX[n - 1] - EXP_NIVEAUX[n - 2]);
    EXP_NIVEAUX.forEach((x, i) => { expect(niveauDe(x)).toBe(i + 1); if (i) expect(niveauDe(x - 1)).toBe(i); }); expect(progres(100)).toEqual({ niv: 2, fait: 20, but: 140 }); expect(progres(1e6)).toEqual({ niv: 10, fait: 0, but: 0 }); expect(progres(0)).toEqual({ niv: 1, fait: 0, but: 80 });
  });
  it('le temps joué et les boss rapportent ; une partie de quelques secondes, rien ; des boss inventés non plus', () => { expect(gainExp(20, 0)).toBe(0); expect(gainExp(600, 0)).toBe(100); expect(gainExp(600, 3)).toBe(160); expect(gainExp(60, 500)).toBe(10 + 3 * 20); });
  it('chaque niveau donne quelque chose, les 5 et 10 bien plus, et rien ne se perd', () => {
    const poids = (m: object) => Object.entries(m).reduce((a, [k, v]) => a + (k === 'armure' || k === 'regen' ? .03 : 1) * (v as number), 0);
    for (const id of HERO_IDS) { for (let n = 2; n <= 10; n++) { expect(modsText(bonusPalier(id, n)), `${id} ${n}`).not.toBe(''); expect(poids(bonusNiveau(id, n))).toBeGreaterThan(poids(bonusNiveau(id, n - 1))); } for (const n of [5, 10]) expect(poids(bonusPalier(id, n))).toBeGreaterThan(poids(bonusPalier(id, 4)) * 4); expect(bonusNiveau(id, 1)).toEqual({}); }
  });
  it('un soigneur gagne des soins, un meneur de renforts de meilleurs renforts, un tank de la vie', () => { expect(metier('pretre')).toBe('soigneur'); expect(metier('necro')).toBe('meneur'); expect(metier('chevalier')).toBe('tank'); expect(bonusNiveau('pretre', 5).soin).toBeGreaterThan(.1); expect(bonusNiveau('necro', 10).invoc).toBeGreaterThan(.2); expect(bonusNiveau('chevalier', 10).armure).toBe(1); });
  it('le bonus entre bien dans la partie, et reste raisonnable', () => {
    for (const id of HERO_IDS) { const a = newGame(3, [setup(id)]).players[0].heroes[0], b = newGame(3, [setup(id, 10)]).players[0].heroes[0], c = newGame(3, [setup(id, 1)]).players[0].heroes[0]; expect(c.max).toBe(a.max); expect(b.max).toBeGreaterThanOrEqual(a.max); expect(b.max).toBeLessThan(a.max * 1.3); expect(b.m.force).toBeLessThan(.25); expect(JSON.stringify(b.m)).not.toBe(JSON.stringify(a.m)); }
  });
  it('les tireurs ne gagnent pas de vie : ils restent fragiles', () => { for (const id of HERO_IDS) if (HEROES[id].role === 'tireur') expect(bonusNiveau(id, 10).pv ?? 0).toBe(0); });
});
