import { beforeAll, describe, expect, it, vi } from 'vitest'; import fs from 'node:fs'; import path from 'node:path';
import { DELAI, HEROES, HERO_IDS, PASSIVES, PRIX, PRIX_IDS, type Card, type PassiveId } from '@pw/engine';
import { signeMod, signeStat } from '../src/art/stats';
let C: typeof import('../src/game/cartes');
beforeAll(async () => { vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('addEventListener', () => {}); C = await import('../src/game/cartes'); });
const p = (id: string, n?: number): Card => ({ h: 'mage', k: 'p', id: id as PassiveId, lvl: n ?? 1, ...(n ? { n } : {}) }), s = (lvl: number): Card => ({ h: 'mage', k: 's', id: 'feu', lvl });
describe('lire une amélioration d’un coup d’œil', () => {
  it('une couleur par famille : attaque, autour du héros, statistique, forme ultime', () => {
    expect([s(1), s(4), s(5)].map((c) => C.famille(c))).toEqual(['att', 'att', 'ult']); expect(C.famille(s(5), true)).toBe('att'); expect(['ronces', 'vapeur', 'ecus', 'cranes', 'epee', 'biceps', 'chaussons', 'bottes', 'os'].map((k) => C.famille(p(k)))).toEqual(['aut', 'aut', 'aut', 'aut', 'sta', 'sta', 'sta', 'sta', 'sta']); expect(new Set(Object.values(C.TEINTES)).size).toBe(4);
  });
  it('chaque statistique a son signe, et le plus gros gain passe d’abord', () => {
    const v = (id: string, n?: number) => C.gains(p(id, n)).map((q) => `${q.s} ${q.v}`); expect(v('epee')).toEqual(['portee +25 %', 'force +15 %']); expect(v('epee', 2)).toEqual(['portee +50 %', 'force +30 %']); expect(v('aureole')).toEqual(['soin +25 %']); expect(v('cotte', 2)).toEqual(['armure +4']); expect(v('fleches')).toEqual([]);
    for (const h of HERO_IDS) for (const id of [...HEROES[h].visibles, ...HEROES[h].stats]) for (const m of Object.keys(PASSIVES[id].mods ?? {})) { const g = signeMod(m as never); expect(g, `${id} ${m}`).toBeTruthy(); expect(signeStat(g!)).toContain('<svg'); }
  });
  it('une carte de deux niveaux annonce ce qu’elle donne vraiment', () => {
    const m = (t: string) => C.multiplie(t, 2); expect(C.multiplie('Dégâts +14 %', 1)).toBe('Dégâts +14 %'); expect(m('Portée +25 %, dégâts +15 %')).toBe('Portée +50 %, dégâts +30 %'); expect(m('Attaque 12\u00a0% plus vite')).toBe('Attaque 24\u00a0% plus vite'); expect(m('Armure +2')).toBe('Armure +4'); expect(m('Attacks 7% sooner')).toBe('Attacks 14% sooner'); expect(m('Ours : 0,4 s de plus et dégâts +12 %')).toBe('Ours : 0,8 s de plus et dégâts +24 %'); expect(m('Ses flèches rebondissent sur 1 ennemi de plus')).toBe('Ses flèches rebondissent sur 1 ennemi de plus'); expect(m('Cognent en tournant')).toBe('Cognent en tournant');
  });
  it('les prix écrits sont ceux du moteur', () => { const dit = (px: (typeof PRIX_IDS)[number]) => C.marcheDit({ ...p('os', 2), m: 'cupide', px }); expect(C.marcheDit({ ...p('os', 2), m: 'tard' })).toBe(`Dans ${DELAI} s`); expect(C.marcheDit(p('os'))).toBe(''); for (const k of PRIX_IDS) { const v = PRIX[k].v; expect(dit(k)).toContain(k === 'or' ? 'moitié' : String(v < 1 ? v * 100 : v)); } expect(PRIX.or.v).toBe(.5); });
  it('aucune animation de carte ne porte un nom déjà pris : la deuxième effacerait la première', () => { const css = fs.readFileSync(path.join(import.meta.dirname, '../src/style.css'), 'utf8'); for (const k of ['envoi', 'parait', 'prise', 'laissee', 'gagne', 'recoit']) { expect(css.split(`@keyframes ${k}{`).length - 1, k).toBe(1); expect(css, k).toMatch(new RegExp(`animation:${k} `)); } });
});
