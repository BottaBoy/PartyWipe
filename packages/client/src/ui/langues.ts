// Le choix de la langue : un drapeau en haut à droite de chaque page des menus, et la même liste dans les réglages.
import { choisit, laLangue, type Langue } from '../i18n/tr';
import { brut, h } from './dom';
const LANGUES: [Langue, string][] = [['fr', 'Français'], ['en', 'English'], ['de', 'Deutsch']];
const bandes = (sens: 'v' | 'h', ...c: string[]) => c.map((f, i) => sens === 'v' ? `<rect x="${i * 20}" width="20" height="40" fill="${f}"/>` : `<rect y="${(i * 40 / 3).toFixed(2)}" width="60" height="13.500" fill="${f}"/>`).join('');
const DESSINS: Record<Langue, string> = {
  fr: bandes('v', '#26459C', '#FFFBEF', '#D3352B'), de: bandes('h', '#2A2320', '#D3352B', '#F2C230'),
  en: '<rect width="60" height="40" fill="#26459C"/><path d="M0,0L60,40M60,0L0,40" stroke="#FFFBEF" stroke-width="8"/><path d="M0,0L60,40M60,0L0,40" stroke="#D3352B" stroke-width="3"/><path d="M30,0V40M0,20H60" stroke="#FFFBEF" stroke-width="13"/><path d="M30,0V40M0,20H60" stroke="#D3352B" stroke-width="7.500"/>',
};
const drapeau = (l: Langue): HTMLElement => h('i.drp', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 60 40">${DESSINS[l]}</svg>` });
/** La page se recharge dans la langue choisie */
export const parle = (l: Langue): void => { if (l === laLangue()) return; choisit(l); location.reload(); };
/** La liste reste ouverte quand la page se redessine toute seule, par exemple quand un ami arrive */
let ouvert = false;
/** Le bouton au drapeau, et sa liste */
export function choixLangue(): HTMLElement {
  const box = h('div.lgs'), bouton = h('button.lgb', { 'aria-haspopup': 'true', 'aria-label': 'Langue', title: 'Langue' }, drapeau(laLangue()));
  const dehors = (e: Event) => { if (!box.isConnected || !box.contains(e.target as Node)) ferme(); }, touche = (e: KeyboardEvent) => { if (e.key === 'Escape') { ferme(); if (box.isConnected) bouton.focus(); } };
  const ferme = () => { ouvert = false; box.querySelector('.lgl')?.remove(); bouton.setAttribute('aria-expanded', 'false'); removeEventListener('pointerdown', dehors, true); removeEventListener('keydown', touche, true); };
  const ouvre = () => { ouvert = true; bouton.setAttribute('aria-expanded', 'true'); box.append(h('div.lgl', { role: 'group', 'aria-label': 'Langue' }, ...LANGUES.map(([l, n]) => h(`button.lgc${laLangue() === l ? '.on' : ''}`, { lang: l, 'aria-pressed': String(laLangue() === l), onclick: () => { ferme(); parle(l); } }, drapeau(l), h('span', null, brut(n)))))); addEventListener('pointerdown', dehors, true); addEventListener('keydown', touche, true); };
  bouton.addEventListener('click', () => { if (ouvert) ferme(); else ouvre(); }); bouton.setAttribute('aria-expanded', 'false'); box.append(bouton); if (ouvert) ouvre(); return box;
}
/** Dans les réglages : les trois langues côte à côte */
export const langues = (): HTMLElement => h('fieldset', null, h('legend', null, 'Langue'), h('div.seg', null, ...LANGUES.map(([l, n]) => h(`button.btn${laLangue() === l ? '.on' : ''}`, { lang: l, 'aria-pressed': String(laLangue() === l), onclick: () => parle(l) }, drapeau(l), brut(n)))), h('p.hint', null, 'Vaut pour cet appareil. Les messages des joueurs ne sont pas traduits.'));
