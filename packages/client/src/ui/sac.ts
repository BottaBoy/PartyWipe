// Le sac : objets identiques en piles, compteurs − et +, et le gobelin qui rachète tout.
import { ITEM, RARITY, itemMods, modsText } from '@pw/engine';
import * as A from '../art/art';
import { marchand } from '../art/signes';
import { art, h, nb } from './dom';
import type { OwnItem } from './net';
export interface Pile { k: string; tpl: string; r: number; ids: number[] }
const ORDRE = Object.keys(ITEM);
/** Même objet, même rareté : une seule pile. Les plus rares d'abord. */
export function piles(l: OwnItem[]): Pile[] {
  const m = new Map<string, Pile>(); for (const i of l) { const k = `${i.tpl}/${i.r}`, p = m.get(k); if (p) p.ids.push(i.id); else m.set(k, { k, tpl: i.tpl, r: i.r, ids: [i.id] }); }
  return [...m.values()].sort((a, b) => b.r - a.r || ORDRE.indexOf(a.tpl) - ORDRE.indexOf(b.tpl));
}
/** Une pile et son compteur. `n` : combien sont choisis. */
export function cartePile(p: Pile, n: number, set: (n: number) => void, o: { on?: boolean; ouvrir?: () => void; max?: number } = {}): HTMLElement {
  const N = p.ids.length, d = ITEM[p.tpl], max = Math.min(N, n + (o.max ?? N)), nom = `${d.nom} (${RARITY[p.r as 0].nom.toLowerCase()})`;
  return h(`div.pile.r${p.r}${n ? '.pris' : ''}`, null,
    h(`button.slot.r${p.r}${o.on ? '.on' : ''}`, { 'aria-label': `${nom}, ${N} dans le sac`, onclick: o.ouvrir ?? (() => set(n < max ? n + 1 : 0)) }, art(A.icon(A.itemIcon(d.icone)), 'gl'), h('b', null, d.nom), h('em', null, modsText(itemMods(p.tpl, p.r))), N > 1 ? h('span.nx', null, `×${N}`) : null),
    h('div.pas', { role: 'group', 'aria-label': `Combien de ${nom}` }, h('button', { 'aria-label': 'Un de moins', disabled: !n, onclick: () => set(n - 1) }, '−'), h('button.pn', { 'aria-label': n === N ? 'Aucun' : 'Tous', disabled: !n && !max, onclick: () => set(n < max ? max : 0) }, n ? `${n} sur ${N}` : N > 1 ? 'Tout' : '0'), h('button', { 'aria-label': 'Un de plus', disabled: n >= max, onclick: () => set(n + 1) }, '+')));
}
const ACCUEIL = ['« Tout m’intéresse. Surtout ce qui brille. Surtout si c’est à toi. »', '« Je rachète au juste prix. Juste pour moi. »', '« Une dent ? Une chaussette ? J’ai un acheteur. J’ai toujours un acheteur. »', '« Montre-moi ton sac. Doucement. Je savoure. »'];
const RAVI = ['« Affaire conclue ! J’en pleure. C’est de la joie. »', '« Quel plaisir ! Ma mère ne me croira jamais. »', '« Reviens vite ! Genre, maintenant. »', '« Oh merci, merci ! Ne recompte pas. »', '« Le plus beau jour de ma semaine. Et on est lundi. »'];
export const phrase = (ravi: boolean): string => { const l = ravi ? RAVI : ACCUEIL; return l[Math.floor(Math.random() * l.length)]; };
export function gobelin(o: { n: number; ravi: number; dit: string; communs: (() => void) | null; vider: () => void }): HTMLElement {
  return h(`section.sheet.gob${o.ravi ? '.ravi' : ''}`, null, h('div.gobi', { 'aria-hidden': 'true' }, art(marchand(o.ravi > 0), 'gart'), o.ravi ? h('span.pluie', null, ...Array.from({ length: 9 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100}%;--d:${(i % 5) * .12}s` }))) : null),
    h('div.gobt', null, h('h2', null, 'Le gobelin rachète tout'), h('p.dit', { role: 'status' }, o.ravi ? `${o.dit} +${nb(o.ravi)} or.` : o.n ? o.n > 9 ? `« ${o.n} objets ?! Attends, je m’assois. Continue. »` : o.n > 1 ? `« ${o.n} objets ? Oh oui. Encore un petit ? »` : '« Un objet. C’est un début. Et le reste ? »' : o.dit),
      h('p.hint', null, 'Choisis avec − et +, puis touche « Vendre » en bas.'), h('div.gobb', null, o.communs ? h('button.btn.sm', { onclick: o.communs }, 'Choisir tous les communs') : null, o.n ? h('button.btn.sm', { onclick: o.vider }, 'Tout garder') : null)));
}
