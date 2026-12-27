// La taverne à rebâtir : la carte de l'onglet Taverne, la vignette du salon, et la visite chez un ami.
import { ETAGES_MAX, PLUS_NOM, TRAVAUX, deNom, etat, plusDe, totalPlus, travail, type Plus } from '@pw/engine';
import { taverne } from '../art/taverne';
import { PIECE } from './contrats';
import { art, h, nb } from './dom';
const avancee = (n: number): string => n < TRAVAUX.length ? `${n} trava${n > 1 ? 'ux' : 'il'} sur ${TRAVAUX.length}` : 'Tous les travaux sont finis';
const dernier = (n: number): HTMLElement => n ? h('p', null, h('b', null, `${travail(n - 1).nom}. `), h('em', null, travail(n - 1).blague)) : h('p', null, h('em', null, 'Pyrus voulait juste réchauffer la soupe. Il s’est excusé. Par écrit.'));
/** +0,5 % de dégâts */
const pct = (v: number) => String(Math.round(v * 1e3) / 10).replace('.', ','), plus = ([k, v]: [Plus, number]): string => `+${pct(v)} % ${PLUS_NOM[k]}`;
/** `neuf` : un travail vient de finir, le dessin saute de joie */
export function carteTaverne(n: number, o: { or: number; admin: boolean; neuf: boolean; batit: () => void }): HTMLElement {
  const t = travail(n), fini = n >= TRAVAUX.length + ETAGES_MAX, manque = o.admin ? 0 : Math.max(0, t.or - o.or);
  return h('section.sheet.tvn', null, h(`div.tvd${o.neuf ? '.neuf' : ''}`, { role: 'img', 'aria-label': `Ta taverne : ${etat(n)}`, html: taverne(n) }), h('div.tvt', null, h('h2', null, etat(n)), dernier(n),
    fini ? h('p.hint', null, 'La tour touche les nuages. Le maçon a le vertige.') : h('div.tvs', null, h('span', null, h('small', null, n < TRAVAUX.length ? `À faire, ${avancee(n).toLowerCase()}` : 'Encore plus haut'), h('b', null, t.nom), h('span.tvb', null, `Donne ${plus(plusDe(n))}, pour toujours.`), manque ? h('span', null, `Il te manque ${nb(manque)} pièces d’or.`) : null), h('button.btn.go', { disabled: manque > 0, onclick: o.batit }, 'Construire, ', art(PIECE, 'coin'), nb(t.or))),
    n ? h('div.tvp', null, h('b', null, 'Ce qu’elle donne à toute ton équipe'), h('ul', null, ...(Object.entries(totalPlus(n)) as [Plus, number][]).filter(([, v]) => v).map((x) => h('li', null, plus(x))))) : null,
    h('p.hint', null, 'De tout petits bonus, à chaque partie. Et tes amis la voient au salon.')));
}
/** Petite image de la taverne d'un joueur : on la touche pour la visiter */
export const vignette = (nom: string, n: number): HTMLElement => h('button.vtv', { 'aria-label': `Visiter la taverne ${deNom(nom)}`, title: etat(n), onclick: () => visite(nom, n), html: taverne(n) });
export function visite(nom: string, n: number): void {
  const ferme = () => d.remove(), d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `La taverne ${deNom(nom)}`, onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.vis', null, h('div.shead', null, h('h2', null, `La taverne ${deNom(nom)}`), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.tvd', { html: taverne(n) }), h('b', null, `${etat(n)}. ${avancee(n)}.`), dernier(n)));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.x')!.focus();
}
