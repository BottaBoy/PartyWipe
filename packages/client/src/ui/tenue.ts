// La penderie du Maître ou de la Maîtresse du Donjon : l'allure, la barbe ou la coiffure, les yeux, la robe, et le paravent. Pour quand on tient l'encrier.
import { ORDRE_TENUE, TENUE, TENUE_BASE, feminine, tenueSure } from '@pw/engine';
import * as A from '../art/art';
import { tr } from '../i18n/tr';
import { art, ecrit, h } from './dom';
export function penderie(actuelle: string | undefined, garde: (t: string) => void): void {
  const T = [...tenueSure(actuelle)].map(Number), vue = h('div.tnv', { 'aria-hidden': 'true' }), code = () => T.join(''), dessine = () => vue.replaceChildren(art(A.maitreFull(code()), 'tnd')), lignes = ORDRE_TENUE.map((i) => {
    // l'allure change le nom et les choix d'une ligne : la barbe devient une coiffure
    const l = () => { const x = TENUE[i]; return x.femme && feminine(code()) ? x.femme : x; }, n = h('span'), v = h('b', { 'aria-live': 'polite' }), fl = (d: number, s: string) => h('button.btn.sm', { onclick: () => { T[i] = (T[i] + d + TENUE[i].choix.length) % TENUE[i].choix.length; lignes.forEach((q) => q.dit()); dessine(); } }, s), A1 = fl(-1, '‹'), A2 = fl(1, '›');
    const dit = () => { ecrit(n, l().nom); ecrit(v, l().choix[T[i]]); A1.setAttribute('aria-label', tr(`${l().nom}, choix d’avant`)); A2.setAttribute('aria-label', tr(`${l().nom}, choix d’après`)); };
    return { dit, el: h('div.tnl', null, n, A1, v, A2) };
  }), met = (t: string) => { [...t].forEach((c, i) => { T[i] = Number(c); }); lignes.forEach((l) => l.dit()); dessine(); }, ferme = () => d.remove(); lignes.forEach((l) => l.dit()); dessine();
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'La tenue de ton Maître', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.tn', null, h('div.shead', null, h('h2', null, 'La tenue de ton Maître'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.tng', null, vue, h('div.tnc', null, ...lignes.map((l) => l.el))),
    h('div.row', null, h('button.btn', { onclick: () => met(TENUE.map((l) => Math.floor(Math.random() * l.choix.length)).join('')) }, 'Au hasard'), h('button.btn', { onclick: () => met(TENUE_BASE) }, 'Tenue de base')), h('button.btn.go', { onclick: () => { garde(code()); ferme(); } }, 'Garder cette tenue')));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
