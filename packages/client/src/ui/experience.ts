// L'expérience des héros, à l'écran : l'écusson de niveau, la barre, la page du héros et l'écran de fin.
import { GRANDS_NIVEAUX, HEROES, MAX_NIVEAU, bonusNiveau, bonusPalier, gainExp, modsText, niveauDe, progres, type HeroId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { h, nb } from './dom';

export type Exps = Partial<Record<HeroId, number>>;
export const expDe = (heroes: Partial<Record<HeroId, { xp?: number }>>): Exps => Object.fromEntries(Object.entries(heroes).map(([k, v]) => [k, v?.xp ?? 0]));
/** L'écusson : bronze, argent au niveau 5, or au niveau 10 */
export const ecusson = (niv: number): HTMLElement => h(`span.niv${niv >= 10 ? '.or' : niv >= 5 ? '.ar' : ''}`, { 'aria-label': `Expérience : niveau ${niv}`, title: `Expérience : niveau ${niv}` }, String(niv));
const barre = (fait: number, but: number, avant = 0): HTMLElement => h('span.xpb', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(but || 1), 'aria-valuenow': String(but ? fait : 1) }, h('i', { style: `width:${but ? Math.min(100, fait / but * 100) : 100}%` }), avant && but ? h('u', { style: `width:${Math.min(100, avant / but * 100)}%` }) : null);
/** La page du héros */
export function sectionExp(id: HeroId, xp: number): HTMLElement {
  const { niv, fait, but } = progres(xp), grand = (n: number) => h(`div.li${niv >= n ? '' : '.futur'}`, null, ecusson(n), h('span', null, h('b', null, niv >= n ? `Niveau ${n}, gagné` : `Au niveau ${n}`), h('em', null, modsText(bonusPalier(id, n)))));
  return h('section.sheet.xps', null, h('h2', null, 'Expérience'), h('div.xph', null, ecusson(niv), h('div', null, h('b', null, `Niveau ${niv} sur ${MAX_NIVEAU}`), barre(fait, but), h('span', null, but ? `Encore ${nb(but - fait)} points avant le niveau ${niv + 1}.` : 'Niveau maximum. Vous vous connaissez par cœur.'))),
    h('p', null, niv > 1 ? `Déjà gagné : ${modsText(bonusNiveau(id, niv))}.` : 'Aucun bonus pour l’instant.'), h('div.list', null, ...GRANDS_NIVEAUX.map(grand)), h('p.hint', null, 'Emmène ce héros : chaque minute de jeu et chaque boss battu lui apprennent quelque chose. Cela ne coûte pas d’or, et ne se perd jamais.'));
}
/** L'écran de fin : ce que chacun vient d'apprendre. `avant` : ses points avant la partie */
export function finExp(r: Result, avant?: Exps): HTMLElement | null {
  const g = gainExp(r.t, r.bosses), l = [...new Set(r.team)].filter((id) => avant?.[id] !== undefined); if (!g || !l.length) return null;
  return h('section.wcard.xpf', null, h('h2', null, 'Expérience'), h('div.list', null, ...l.map((id) => {
    const a = avant![id]!, n0 = niveauDe(a), { niv, fait, but } = progres(a + g), monte = niv > n0, grand = GRANDS_NIVEAUX.find((n) => n > n0 && n <= niv), dit = grand ? modsText(bonusPalier(id, grand)) : modsText(bonusPalier(id, niv));
    return h(`div.li${monte ? '.monte' : ''}`, null, h('span.pf', { html: A.portrait(id, r.epi?.includes(id) ? ['epi'] : []) }), h('span', null, h('b', null, HEROES[id].nom), monte ? h('em', null, `Niveau ${niv} ! ${dit}`) : null, barre(fait, but, monte ? 0 : progres(a).fait)), ecusson(niv));
  })), h('p.wsmall', null, `+${nb(g)} points pour chacun.`));
}
