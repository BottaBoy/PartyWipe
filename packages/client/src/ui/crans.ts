// Crans de difficulté : la ligne du salon, la fenêtre pour choisir, et le rappel sur l'écran de fin.
import { CRANS, MAX_CRAN, gainCran, type Result } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { art, h } from './dom';
const COCHE = '<svg viewBox="0 0 24 24"><path d="M3,13L10,20L22,4" fill="none" stroke="#2F6B1E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', CADENAS = '<svg viewBox="0 0 24 24"><path d="M7,11V8a5,5 0 0 1 10,0V11" fill="none" stroke="#3A2010" stroke-width="3"/><rect x="4" y="11" width="16" height="11" rx="2.500" fill="#F2C54B" stroke="#3A2010" stroke-width="2.500"/></svg>';
export const nomCran = (c: number): string => c ? `Cran ${c} : ${CRANS[c - 1].nom}` : 'Sans cran';
/** Dans « Où partir ? » : le cran du moment, et de quoi en changer */
export function ligneCran(c: number, max: number, choix: boolean, envoie: (c: number) => void): HTMLElement {
  return h('div.cran', null, h('button.crb', { onclick: () => fenetre(c, max, choix, envoie), 'aria-haspopup': 'dialog' }, art(c ? signe('cran') : signe('paravent'), 'cri'), h('span', null, h('small', null, 'Difficulté'), h('b', null, nomCran(c)), h(`span${c ? '.gain' : ''}`, null, c ? gainCran(c) : max ? `${max} cran${max > 1 ? 's' : ''} ouvert${max > 1 ? 's' : ''}` : 'Bats le Maître du Donjon pour ouvrir le cran 1.')), h('i.crv', { 'aria-hidden': 'true' }, choix ? 'Changer' : 'Voir')));
}
function fenetre(c: number, max: number, choix: boolean, envoie: (c: number) => void): void {
  const ferme = () => d.remove(), ligne = (n: number) => { const ouvert = n <= max, on = n === c, x = CRANS[n - 1]; return h(`button.crl${on ? '.on' : ''}${ouvert ? '' : '.clos'}`, { role: 'radio', 'aria-checked': String(on), disabled: !ouvert || !choix, onclick: () => { envoie(n); ferme(); } }, h('span.crn', null, String(n)), h('span', null, h('b', null, x ? x.nom : 'Sans cran'), h('span', null, x ? x.regle : 'Le jeu comme il est.'), x && ouvert ? h('em', null, x.blague) : null), h('span.cre', { 'aria-hidden': 'true', html: on ? COCHE : ouvert ? '' : CADENAS })); };
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crans de difficulté', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.crans', null, h('div.shead', null, h('h2', null, 'Difficulté'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.crm', null, art(A.mobFull('maitre'), 'crmi'), h('p', null, `Le Maître du Donjon arrive vers 12 minutes. Le battre ouvre le cran suivant. Chaque cran garde les règles d’avant, et paie mieux.${choix ? '' : ' L’hôte choisit.'}`)), h('div.crg', { role: 'radiogroup', 'aria-label': 'Cran' }, ...Array.from({ length: MAX_CRAN + 1 }, (_, n) => ligne(n)))));
  document.body.append(d); d.querySelector<HTMLElement>('.crl.on')?.scrollIntoView({ block: 'center' }); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
/** Écran de fin : le cran joué, et le Maître s'il a été battu */
export function finCran(r: Result): HTMLElement | null {
  const c = r.cran ?? 0, n = r.maitre ?? 0; if (!c && !n) return null;
  return h('div.wmal.wcr', null, art(n ? signe('battu') : signe('cran'), 'mi'), h('span', null, h('small', null, n ? 'Maître du Donjon' : 'Difficulté'), h('b', null, n ? n > 1 ? `Battu ${n} fois !` : 'Battu !' : nomCran(c)), h('span', null, [n ? c < MAX_CRAN ? `D’après lui, ce jet ne comptait pas. Le cran ${c + 1} est ouvert.` : 'D’après lui, ce jet ne comptait pas. Il n’a plus de cran à ouvrir.' : '', c ? `${n ? `${nomCran(c)}. ` : ''}${gainCran(c)}.` : ''].filter(Boolean).join(' '))));
}
