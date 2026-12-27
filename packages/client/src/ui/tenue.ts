// La penderie du Maître du Donjon : sa barbe, ses yeux, sa robe, et son paravent. Pour quand on tient l'encrier.
import { TENUE, TENUE_BASE, tenueSure } from '@pw/engine';
import * as A from '../art/art';
import { art, ecrit, h } from './dom';
export function penderie(actuelle: string | undefined, garde: (t: string) => void): void {
  const T = [...tenueSure(actuelle)].map(Number), vue = h('div.tnv', { 'aria-hidden': 'true' }), code = () => T.join(''), dessine = () => vue.replaceChildren(art(A.maitreFull(code()), 'tnd')), lignes = TENUE.map((l, i) => {
    const v = h('b', { 'aria-live': 'polite' }), dit = () => ecrit(v, l.choix[T[i]]), va = (d: number) => { T[i] = (T[i] + d + l.choix.length) % l.choix.length; dit(); dessine(); }; dit();
    return { dit, el: h('div.tnl', null, h('span', null, l.nom), h('button.btn.sm', { 'aria-label': `${l.nom}, choix d’avant`, onclick: () => va(-1) }, '‹'), v, h('button.btn.sm', { 'aria-label': `${l.nom}, choix d’après`, onclick: () => va(1) }, '›')) };
  }), met = (t: string) => { [...t].forEach((c, i) => { T[i] = Number(c); }); lignes.forEach((l) => l.dit()); dessine(); }, ferme = () => d.remove(); dessine();
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'La tenue de ton Maître', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.tn', null, h('div.shead', null, h('h2', null, 'La tenue de ton Maître'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.tng', null, vue, h('div.tnc', null, ...lignes.map((l) => l.el))),
    h('div.row', null, h('button.btn', { onclick: () => met(TENUE.map((l) => Math.floor(Math.random() * l.choix.length)).join('')) }, 'Au hasard'), h('button.btn', { onclick: () => met(TENUE_BASE) }, 'Tenue de base')), h('button.btn.go', { onclick: () => { garde(code()); ferme(); } }, 'Garder cette tenue')));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
