// Composer son équipe : le rôle de chaque héros, et la bande qui montre ce que toute l'équipe apporte. Elle sert aussi de filtre pour la grille.
import { HEROES, POSTES, POSTE_IDS, duPoste, manquent, postes, tient, type HeroId, type Poste } from '@pw/engine';
import * as A from '../art/art';
import { h } from './dom';
const TRAIT: Record<Poste, string> = {
  tank: '<path d="M0,-17L14,-11V1C14,10 7,15 0,19C-7,15 -14,10 -14,1V-11Z"/>',
  dps: '<g transform="rotate(42)"><path d="M0,-22L4.500,-15V5H-4.500V-15Z"/><path d="M-11,6H11V11H-11Z"/><path d="M-3,11H3V20H-3Z"/></g>',
  soutien: '<path d="M0,-19L5.500,-7L18,-5.500L9,3.500L11.500,16L0,10L-11.500,16L-9,3.500L-18,-5.500L-5.500,-7Z"/>',
  soin: '<path d="M-5.500,-17H5.500V-5.500H17V5.500H5.500V17H-5.500V5.500H-17V-5.500H-5.500Z"/>',
};
/** La pastille d'un rôle : un bouclier, une épée, une étoile ou une croix */
export const pastille = (p: Poste, plus = ''): HTMLElement => h(`span.ro.r-${p}${plus}`, { title: POSTES[p].un, html: `<svg viewBox="-24 -24 48 48" aria-hidden="true">${TRAIT[p]}</svg>` });
/** Dans la grille : une ou deux pastilles sur le coin du portrait */
export const coin = (id: HeroId): HTMLElement => h('span.ros', { 'aria-hidden': 'true' }, ...postes(id).map((p, i) => pastille(p, i ? '.sec' : '')));
export const nomPostes = (id: HeroId): string => postes(id).map((p, i) => i ? POSTES[p].un.toLowerCase() : POSTES[p].un).join(' et ');
/** Dans une fiche : ses rôles, en toutes lettres */
export const lignePostes = (id: HeroId): HTMLElement => h('div.frol', null, ...postes(id).map((p, i) => h('span', null, pastille(p, i ? '.sec' : ''), h('span', null, h('b', null, POSTES[p].un), h('small', null, POSTES[p].quoi)))));
/** La grille, réduite à un rôle : ceux dont c'est le rôle principal d'abord, sans changer l'ordre du reste */
export const trie = (l: HeroId[], p: Poste | null): HeroId[] => p ? l.filter((x) => tient(x, p)) : l;
/** Le choix d'un rôle : celui qu'on montre dans la grille, et ce que toucher une case doit faire */
export interface Choix { la: Poste | null; miens: HeroId[]; va: (p: Poste | null) => void }
/** Toute l'équipe du salon, rangée par rôle. Un héros à deux rôles compte dans les deux. Toucher une case ne garde que ses héros dans la grille. `epi` : ceux qui portent leur tenue épique. */
export function bande(l: HeroId[], epi: HeroId[] = [], f?: Choix): HTMLElement {
  const M = manquent(l), dit = l.length < 3 ? 'Un héros à deux rôles compte dans les deux.' : M.length ? POSTES[(['tank', 'soin', 'dps', 'soutien'] as const).find((p) => M.includes(p))!].manque : 'Tous les rôles sont tenus. C’est presque louche.', n = f?.la ? f.miens.filter((x) => tient(x, f.la!)).length : 0;
  const cases = POSTE_IDS.map((p) => { const q = duPoste(p).filter((x) => l.includes(x)), on = f?.la === p, cls = `${q.length ? '' : '.vide'}${on ? '.on' : ''}`, dedans = [h('span.cbt', null, pastille(p), h('b', null, POSTES[p].un)), h('span.cbh', null, ...q.map((x) => h(`span.cbp${postes(x)[0] === p ? '' : '.sec'}`, { title: HEROES[x].nom, html: A.portrait(x, epi.includes(x) ? ['epi'] : []) })))]; return f ? h(`button.cb${cls}`, { 'aria-pressed': String(on), title: POSTES[p].quoi, 'aria-label': `${POSTES[p].nom} : ${q.length ? q.map((x) => HEROES[x].nom).join(', ') : 'personne'}`, onclick: () => f.va(on ? null : p) }, dedans) : h(`div.cb${cls}`, { title: POSTES[p].quoi }, dedans); });
  return h('div.compo', { role: 'group', 'aria-label': 'Composition de l’équipe' }, h('div.cbs', null, ...cases), f?.la ? h('div.cbf', null, h('b', null, `${POSTES[f.la].nom} : ${n} à toi`), h('button.link', { onclick: () => f.va(null) }, 'Montrer tous les héros')) : h('p.hint', null, dit, f ? ' Touche un rôle pour voir ses héros.' : null));
}
export const pf = (id: HeroId, epi = false): HTMLElement => h('span.pfr', { title: `${HEROES[id].nom} : ${nomPostes(id).toLowerCase()}` }, h('span.pf', { html: A.portrait(id, epi ? ['epi'] : []) }), pastille(postes(id)[0]));
