// Les succès du compte : la liste à voir dans les réglages, et l'annonce au retour dans les menus. Ceux de Steam portent les mêmes codes : la version Steam n'aura qu'à fournir « partyWipeSteam ».
import { SUCCES, SUCCES_IDS, type SuccesId } from '@pw/engine';
import { coupe } from '../art/coupe';
import { fenetre, h, toast } from './dom';
declare global { interface Window { /** Posé par l'enveloppe Steam du jeu, s'il y en a une */ partyWipeSteam?: { succes?: (codes: string[]) => void } } }
/** Tout redire est sans danger : Steam ignore ce qu'il sait déjà */
export const verseSteam = (l: SuccesId[] | undefined): void => { if (l?.length) try { window.partyWipeSteam?.succes?.(l); } catch { /* Steam est fermé */ } };
const jauge = (n: number) => h('div.bgj', { role: 'img', 'aria-label': `${n} sur ${SUCCES_IDS.length}` }, h('i', { style: `width:${Math.round(n / SUCCES_IDS.length * 100)}%` }), h('small', null, `${n} sur ${SUCCES_IDS.length}`));
export function fenetreSucces(l: SuccesId[]): void {
  const a = new Set(l), tri = [...SUCCES_IDS.filter((k) => a.has(k)), ...SUCCES_IDS.filter((k) => !a.has(k))];
  fenetre('Tes succès', '.bgf', () => [jauge(l.length), h('ul.bgl.scl', null, ...tri.map((k) => { const d = SUCCES[k], ok = a.has(k), cache = !ok && 'cache' in d; return h(`li${ok ? '' : '.non'}`, null, h('i', { html: coupe(ok) }), h('div', null, h('b', null, cache ? 'Succès caché' : d.nom), h('span', null, cache ? 'On ne dira rien. C’était un accident.' : d.quoi))); }))]);
}
/** Dans les réglages : où on en est, et le bouton pour tout voir */
export const sectionSucces = (l: SuccesId[]): HTMLElement => h('section.sheet.bgf', { id: 'succes' }, h('h2', null, 'Tes succès'), jauge(l.length), h('button.btn', { onclick: () => fenetreSucces(l) }, 'Voir les succès'));
/** Un petit mot par succès ; s'il y en a trop d'un coup, un seul pour tous */
export function annonceSucces(l: SuccesId[]): void { if (l.length > 2) toast(`${l.length} succès gagnés ! La liste est dans les réglages.`); else for (const k of l) toast(`Succès : ${SUCCES[k].nom}`); }
