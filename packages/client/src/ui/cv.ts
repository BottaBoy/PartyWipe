// Les CV : la pile à la taverne, la feuille d'un candidat, l'embauche, et le récapitulatif de fin de partie.
import { HEROES, prixDe, type HeroId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { PIECE } from './contrats';
import { art, h, nb } from './dom';
const ligne = (quoi: string, dit: string): HTMLElement => h('div', null, h('dt', null, quoi), h('dd', null, /[.!?)]$/.test(dit) ? dit : `${dit}.`));
interface Bourse { or: number; admin: boolean; embauche: (h: HeroId) => void }
/** Il y a de quoi embaucher quelqu'un ? */
export const abordable = (cv: HeroId[] | undefined, or: number, admin: boolean): boolean => !!cv?.some((k) => admin || prixDe(k) <= or);
/** La feuille d'un candidat, avec sa photo agrafée et ce qu'il demande */
export function feuille(k: HeroId, o: Bourse): HTMLElement {
  const d = HEROES[k], p = prixDe(k), manque = o.admin ? 0 : Math.max(0, p - o.or);
  return h('article.cv', { 'aria-label': `CV de ${d.nom}` }, h('header', null, h('span.cvp', { html: A.portrait(k), 'aria-hidden': 'true' }), h('div', null, h('small', null, 'Curriculum vitæ'), h('h3', null, d.nom), h('b', null, d.classe))),
    h('dl', null, ligne('Expérience', d.histoire), ligne('Points forts', d.roleNom), ligne('Devise', d.mot)),
    h('button.btn.go', { disabled: manque > 0, onclick: () => o.embauche(k), 'aria-label': `Embaucher ${d.nom} pour ${p} pièces d’or` }, 'Embaucher, ', art(PIECE, 'coin'), nb(p)), manque ? h('p.hint', null, `Il te manque ${nb(manque)} pièces d’or.`) : null);
}
/** À la taverne : tous les CV reçus, du plus ancien au plus récent */
export function pile(cv: HeroId[] | undefined, o: Bourse): HTMLElement {
  return h('section.sheet.pcv', null, h('h2', null, cv?.length ? `CV reçus : ${cv.length}` : 'CV reçus'), h('p', null, cv?.length ? 'Ils veulent rejoindre la taverne. Le tavernier a lu les CV. Il a surtout regardé les prix.' : 'La pile est vide. Ouvre des coffres : certains héros y glissent leur CV.'), cv?.length ? h('div.cvs', null, ...cv.map((k) => feuille(k, o))) : null);
}
/** Le nouveau venu, en grand */
export function montreEmbauche(k: HeroId): void {
  const d = HEROES[k], ferme = () => m.remove(), m = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `${d.nom} est embauché` }, h('div.sheet.prime', null, h('h2', null, 'Contrat signé !'), h('div.epa', { html: A.heroFull(k, [], 'moi') }), h('p', null, h('b', null, `${d.nom}, ${d.classe.toLowerCase()}. `), 'Période d’essai : jusqu’au premier escargot.'), h('button.btn.go', { onclick: ferme }, 'Bienvenue !')));
  document.body.append(m); m.querySelector('button')!.focus();
}
/** Fin de partie : les CV reçus par ce joueur, et ce que chacun demande */
export function finCV(r: Result): HTMLElement | null {
  const l = r.fresh; if (!l.length) return null; const n = l.length > 1;
  return h('section.wcard.fcv', { role: 'status' }, h('h2', null, n ? `Tu as reçu ${l.length} CV` : 'Tu as reçu un CV'), h('div.list', null, ...l.map((k) => h('div.li.neuf', null, h('span.gl', { html: A.portrait(k), 'aria-hidden': 'true' }), h('span', null, h('b', null, HEROES[k].nom), h('em', null, `${HEROES[k].classe}. ${HEROES[k].mot}`)), h('b.nv.cvx', null, art(PIECE, 'coin'), nb(prixDe(k)))))), h('p.wsmall', null, n ? 'Embauche-les à la taverne, quand tu as l’or.' : 'À embaucher à la taverne, quand tu as l’or.'));
}
