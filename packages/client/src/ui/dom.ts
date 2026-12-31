// Petite fabrique d'éléments : h('button.go', { onclick }, 'Texte'). `html` sert aux dessins SVG du jeu, jamais aux textes des joueurs.
import { VERSION } from '@pw/engine';
import { cesures } from '../i18n/cesures';
import { laLangue, tr } from '../i18n/tr';
type Kid = Node | string | number | null | undefined | false | Kid[];
type Attrs = Record<string, unknown> | null;
/** Espaces insécables du français : « mot », pourquoi ?, 12 % */
const colle = (s: string) => s.replace(/« /g, '«\u00A0').replace(/ ([»?!:;%])/g, '\u00A0$1').replace('Nécromancien', 'Nécro\u00ADmancien').replace('Bibliothécaire', 'Bibliothé\u00ADcaire').replace('Marionnettiste', 'Marion\u00ADnettiste').replace('Somnambule', 'Somnam\u00ADbule');
/** Les deux longs noms de métier anglais */
const coupe = (s: string) => s.replace(/Necro(?=mancer)|Adven(?=turer)/g, '$&\u00AD');
/** Un texte prêt à afficher : le français garde ses espaces insécables, les autres langues sont traduites */
export const pret = (s: string): string => laLangue() === 'fr' ? colle(s) : laLangue() === 'de' ? cesures(tr(s)) : coupe(tr(s));
/** Un pseudo ou un message de joueur : on ne le traduit jamais */
export const brut = (s: string): Text => document.createTextNode(s);
/** Change un texte déjà en place, sans toucher à la page s'il est le même */
export const ecrit = (e: HTMLElement, s: string): void => { const t = tr(s); if (e.textContent !== t) e.textContent = t; };
const DITS = new Set(['aria-label', 'title', 'placeholder', 'alt']), dessine = (s: string): string => laLangue() === 'fr' || !s.includes('</text>') ? s : s.replace(/>([^<>]+)<\/text>/g, (_, t: string) => `>${tr(t)}</text>`);
export function h<T extends HTMLElement = HTMLElement>(sel: string, attrs?: Attrs, ...kids: Kid[]): T {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'html') e.innerHTML = dessine(String(v)); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'style') e.style.cssText = String(v); else if (k === 'class') e.className += ` ${String(v)}`; else e.setAttribute(k, v === true ? '' : DITS.has(k) ? tr(String(v)) : String(v));
  }
  const add = (c: Kid): void => { if (Array.isArray(c)) c.forEach(add); else if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : pret(String(c))); };
  kids.forEach(add); if (tag === 'button' && !e.hasAttribute('type')) e.setAttribute('type', 'button');
  return e as T;
}
export const art = (svg: string, cls = '') => h(`span${cls ? `.${cls}` : ''}`, { html: svg, 'aria-hidden': 'true' });
/** 2 500 : espace insécable entre les milliers */
export const nb = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
/** La version que ce navigateur fait tourner */
export const version = () => h('p.version', null, `Party Wipe, version ${VERSION}`);
export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
// une souris est là : l'appareil le dit, ou on l'a vue bouger
let souris = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches; const vue = (e: PointerEvent) => { if (e.pointerType === 'mouse') { souris = true; removeEventListener('pointermove', vue, true); } }; if (!souris) addEventListener('pointermove', vue, true);
/** Vrai si l'appareil a une souris : le réglage « suivre la souris » n'a de sens que là */
export const hasMouse = () => souris;
let box: HTMLElement | null = null;
export function toast(msg: string, bad = false): void {
  box ??= document.body.appendChild(h('div.toasts', { role: 'status', 'aria-live': 'polite' })); const t = h(`div.toast${bad ? '.bad' : ''}`, null, msg); box.append(t);
  setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3600);
}
/** Question avec deux réponses ; Échap et le fond valent « non » */
export function ask(title: string, text: string, yes: string, no = 'Annuler', danger = false): Promise<boolean> {
  return new Promise((ok) => {
    const done = (v: boolean) => { removeEventListener('keydown', key, true); d.remove(); ok(v); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(false); } };
    const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onclick: (e: Event) => { if (e.target === d) done(false); } }, h('div.sheet', null, h('h2', null, title), h('p', null, text), h('div.row', null, h('button.btn', { onclick: () => done(false) }, no), h(`button.btn.${danger ? 'red' : 'go'}`, { onclick: () => done(true) }, yes))));
    document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('button')!.focus();
  });
}
/** Une fenêtre avec sa croix : Échap et le fond la ferment. Rend de quoi la fermer. */
export function fenetre(titre: string, cls: string, corps: (ferme: () => void) => Kid[], fini?: () => void): () => void {
  const ferme = () => { removeEventListener('keydown', key, true); d.remove(); fini?.(); }, key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || [...document.querySelectorAll('.modal')].at(-1) !== d) return; e.preventDefault(); e.stopImmediatePropagation(); ferme(); };
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, onclick: (e: Event) => { if (e.target === d) ferme(); } }, h(`div.sheet${cls}`, null, h('div.shead', null, h('h2', null, titre), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), ...corps(() => ferme())));
  document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('.x')!.focus(); return ferme;
}
