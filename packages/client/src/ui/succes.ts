// Les succès du compte : la liste à voir dans les réglages, et l'annonce au retour dans les menus. Ceux de Steam portent les mêmes codes : la version Steam n'aura qu'à fournir « partyWipeSteam ».
import { SUCCES, SUCCES_IDS, type SuccesId } from '@pw/engine';
import { fenetre, h, toast } from './dom';
declare global { interface Window { /** Posé par l'enveloppe Steam du jeu, s'il y en a une */ partyWipeSteam?: { succes?: (codes: string[]) => void } } }
/** Tout redire est sans danger : Steam ignore ce qu'il sait déjà */
export const verseSteam = (l: SuccesId[] | undefined): void => { if (l?.length) try { window.partyWipeSteam?.succes?.(l); } catch { /* Steam est fermé */ } };
const K = '#3A2010', COUPE = 'M-13,-18H13C13,-2 9,7 0,7C-9,7 -13,-2 -13,-18Z M-4,7H4V14H9V19H-9V14H-4Z';
/** Une coupe : dorée quand elle est gagnée */
export const coupe = (ok: boolean): string => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="${ok ? '#F2C54B' : '#D9C9A3'}" stroke="${K}" stroke-width="3"/><path d="M-13,-13C-24,-14 -21,1 -10,0M13,-13C24,-14 21,1 10,0" fill="none" stroke="${K}" stroke-width="3.5"/><path d="${COUPE}" fill="${ok ? '#FFFBEF' : '#B9A677'}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/></svg>`;
const jauge = (n: number) => h('div.bgj', { role: 'img', 'aria-label': `${n} sur ${SUCCES_IDS.length}` }, h('i', { style: `width:${Math.round(n / SUCCES_IDS.length * 100)}%` }), h('small', null, `${n} sur ${SUCCES_IDS.length}`));
export function fenetreSucces(l: SuccesId[]): void {
  const a = new Set(l), tri = [...SUCCES_IDS.filter((k) => a.has(k)), ...SUCCES_IDS.filter((k) => !a.has(k))];
  fenetre('Tes succès', '.bgf', () => [jauge(l.length), h('ul.bgl.scl', null, ...tri.map((k) => { const d = SUCCES[k], ok = a.has(k), cache = !ok && 'cache' in d; return h(`li${ok ? '' : '.non'}`, null, h('i', { html: coupe(ok) }), h('div', null, h('b', null, cache ? 'Succès caché' : d.nom), h('span', null, cache ? 'On ne dira rien. C’était un accident.' : d.quoi))); }))]);
}
/** Dans les réglages : où on en est, et le bouton pour tout voir */
export const sectionSucces = (l: SuccesId[]): HTMLElement => h('section.sheet.bgf', { id: 'succes' }, h('h2', null, 'Tes succès'), jauge(l.length), h('button.btn', { onclick: () => fenetreSucces(l) }, 'Voir les succès'));
/** Un petit mot par succès ; s'il y en a trop d'un coup, un seul pour tous */
export function annonceSucces(l: SuccesId[]): void { if (l.length > 2) toast(`${l.length} succès gagnés ! La liste est dans les réglages.`); else for (const k of l) toast(`Succès : ${SUCCES[k].nom}`); }
