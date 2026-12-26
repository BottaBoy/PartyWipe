// Fin de partie longue : l'objet légendaire et la forme ultime d'un héros, sur sa fiche et dans la partie.
import { CRAN_LEGENDE, HEROES, ITEM, LEGENDES, ULTIMES, itemMods, modsText, type HeroId } from '@pw/engine';
import * as A from '../art/art';
import { art, h } from './dom';
/** Bonus chiffrés d'un objet, avec ce qu'il change quand il est légendaire */
export const detail = (tpl: string, r: number): string => [ITEM[tpl].effet, modsText(itemMods(tpl, r))].filter(Boolean).join(' ');
/** Cri de la forme ultime ; le mime, lui, ne dit rien */
export const cri = (id: HeroId): string => ULTIMES[id].cri.startsWith('(') ? ULTIMES[id].cri : `« ${ULTIMES[id].cri} »`;
const bloc = (dessin: string, k: string, sur: string, titre: string, texte: string, blague: string) => h(`div.lgd.${k}`, null, art(dessin, 'lgi'), h('span', null, h('small', null, sur), h('b', null, titre), h('span', null, texte), h('em', null, blague)));
const objet = (id: HeroId, sur: string) => { const l = LEGENDES[id]; return bloc(A.icon(A.itemIcon(l.icone)), 'r3', sur, l.nom, detail(`l-${id}`, 3), l.blague); };
/** Fiche du héros à la taverne. `a` : 0 pas encore gagné, 1 dans le sac, 2 porté */
export const finDeJeu = (id: HeroId, a: 0 | 1 | 2): HTMLElement => h('section.sheet', null, h('h2', null, 'Les longues parties'),
  bloc(A.heroFull(id, ['ult']), 'ulti', 'Forme ultime', ULTIMES[id].nom, ULTIMES[id].effet, cri(id)), h('p.hint', null, 'Elle arrive quand une de ses attaques atteint le niveau 5, et reste jusqu’à la fin de la partie.'),
  objet(id, a === 2 ? 'Objet légendaire, porté' : a ? 'Objet légendaire, dans le sac' : 'Objet légendaire'), a ? null : h('p.hint', null, `Le Maître du Donjon le laisse parfois tomber, à partir du cran ${CRAN_LEGENDE}.`));
/** Fiche du héros pendant la partie */
export const finEnJeu = (id: HeroId, ult: boolean, leg: boolean): HTMLElement[] => [
  ult ? bloc(A.heroFull(id, ['ult'], 'moi'), 'ulti', 'Forme ultime, jusqu’à la fin de la partie', ULTIMES[id].nom, `${ULTIMES[id].effet} Vie +25 %, dégâts +20 %.`, cri(id)) : h('p.hint', null, `Forme ultime : monte une attaque de ${HEROES[id].nom} au niveau 5.`), ...(leg ? [objet(id, 'Objet légendaire')] : [])];
