// Composer son équipe : le rôle de chaque héros, le filtre au-dessus de la grille, et la bande qui montre ce que toute l'équipe apporte.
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
/** Le filtre : tous les héros, ou ceux d'un rôle. Le compte est celui des héros que ce joueur possède. */
export function filtre(la: Poste | null, miens: HeroId[], va: (p: Poste | null) => void): HTMLElement {
  const b = (p: Poste | null, nom: string, n: number) => h(`button.fil${la === p ? '.on' : ''}`, { 'aria-pressed': String(la === p), onclick: () => va(la === p ? null : p) }, p ? pastille(p) : null, h('b', null, nom), h('small', null, String(n)));
  return h('div.fils', { role: 'group', 'aria-label': 'Montrer un rôle' }, b(null, 'Tous', miens.length), ...POSTE_IDS.map((p) => b(p, POSTES[p].nom, miens.filter((h) => tient(h, p)).length)));
}
/** La grille, réduite à un rôle : ceux dont c'est le rôle principal d'abord, sans changer l'ordre du reste */
export const trie = (l: HeroId[], p: Poste | null): HeroId[] => p ? l.filter((x) => tient(x, p)) : l;
/** Toute l'équipe du salon, rangée par rôle. Un héros à deux rôles compte dans les deux. `epi` : ceux qui portent leur tenue épique. */
export function bande(l: HeroId[], epi: HeroId[] = []): HTMLElement {
  const M = manquent(l), dit = l.length < 3 ? 'Un héros à deux rôles compte dans les deux.' : M.length ? POSTES[(['tank', 'soin', 'dps', 'soutien'] as const).find((p) => M.includes(p))!].manque : 'Tous les rôles sont tenus. C’est presque louche.';
  return h('div.compo', { role: 'group', 'aria-label': 'Composition de l’équipe' }, h('div.cbs', null, ...POSTE_IDS.map((p) => { const q = duPoste(p).filter((x) => l.includes(x)); return h(`div.cb${q.length ? '' : '.vide'}`, { title: POSTES[p].quoi }, h('div.cbt', null, pastille(p), h('b', null, POSTES[p].un)), h('div.cbh', null, ...(q.length ? q.map((x) => h(`span.cbp${postes(x)[0] === p ? '' : '.sec'}`, { title: HEROES[x].nom, html: A.portrait(x, epi.includes(x) ? ['epi'] : []) })) : [h('small', null, 'Personne')]))); })), h('p.hint', null, dit));
}
export const pf = (id: HeroId, epi = false): HTMLElement => h('span.pfr', { title: `${HEROES[id].nom} : ${nomPostes(id).toLowerCase()}` }, h('span.pf', { html: A.portrait(id, epi ? ['epi'] : []) }), pastille(postes(id)[0]));
