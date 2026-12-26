// Contrats du tavernier : la carte de la taverne, la ligne courte de la pause et de la fin de partie, et la prime.
import { DECHIRER, EPIQUE, EPIQUES, HEROES, ITEM, RARITY, TAILLES, avance, contrat, itemMods, modsText, type Contrat, type EtatContrat, type HeroId, type Item } from '@pw/engine';
import * as A from '../art/art';
import { art, h, nb } from './dom';
export const PIECE = '<svg viewBox="-14 -14 28 28"><circle r="11" fill="#F2C54B" stroke="#3A2010" stroke-width="3"/><path d="M0,-5V5" stroke="#3A2010" stroke-width="3" stroke-linecap="round"/></svg>';
export interface Prime { or: number; objet: Item | null; hero: HeroId | null }
export const rempli = (e: EtatContrat): boolean => { const c = contrat(e.id); return !!c && e.n >= c.but; };
const jauge = (c: Contrat, n: number, court = false) => h('div.jauge', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': c.but, 'aria-valuenow': Math.min(n, c.but), 'aria-label': avance(c, n) }, h('i', { style: `width:${Math.min(100, n / c.but * 100).toFixed(1)}%` }), h('span', null, n >= c.but ? 'Rempli !' : `${c.une && n && !court ? 'Au mieux ' : ''}${avance(c, n)}`));
/** Ligne courte : nom, but, avancement */
export const ligne = (e: EtatContrat): HTMLElement | null => { const c = contrat(e.id); return c && h(`div.ctl${e.n >= c.but ? '.ok' : ''}`, null, h('span', null, h('b', null, c.nom), h('em', null, c.texte)), jauge(c, e.n, true)); };
export function carte(e: EtatContrat, o: { admin: boolean; or: number; prime: () => void; dechire: () => void }): HTMLElement | null {
  const c = contrat(e.id); if (!c) return null; const ok = e.n >= c.but, prix = DECHIRER[c.taille];
  return h(`div.ct.t${c.taille}${ok ? '.ok' : ''}`, null, h('div.ctt', null, TAILLES[c.taille]), h('h3', null, c.nom), h('p', null, c.texte), h('em', null, c.blague), jauge(c, e.n),
    h('div.ctf', null, h('div.ctp', null, h('span', null, art(PIECE, 'coin'), nb(c.or)), c.objet !== undefined ? h(`span.r${c.objet}`, null, art(A.svgWrap(A.decor.coffre(), '-40 -58 80 66', 'ic'), 'ci'), c.objet === 2 ? 'Objet épique' : c.objet ? 'Objet rare' : 'Objet') : null, c.hero ? h('span', null, h('i.pf', { html: A.portrait(c.hero, ['epi']) }), `${HEROES[c.hero].classe} épique`) : null),
    ok ? h('button.btn.go', { onclick: o.prime }, 'Toucher la prime') : h('button.btn.sm', { disabled: !o.admin && o.or < prix, onclick: o.dechire, 'aria-label': `Déchirer ce contrat pour ${prix} pièces d’or` }, 'Déchirer, ', art(PIECE, 'coin'), nb(prix))));
}
export function montrePrime(p: Prime): void {
  const ferme = () => d.remove(), d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Prime touchée' }, h('div.sheet.prime', null, h('h2', null, p.hero ? EPIQUES[p.hero][0] : 'Le tavernier paie !'), p.hero ? h('div.epa', { html: A.heroFull(p.hero, ['epi'], 'moi') }) : art(A.tavernierFull(), 'tav'), p.hero ? h('p', null, h('b', null, `${HEROES[p.hero].nom} devient un héros épique. `), `Vie et dégâts +${Math.round(EPIQUE * 100)} %, et une nouvelle tenue. ${EPIQUES[p.hero][1]}`) : h('p', null, 'Il compte deux fois, soupire, et pousse les pièces vers toi.'),
    h('div.list', null, h('div.li', null, art(PIECE, 'gl'), h('span', null, h('b', null, `${nb(p.or)} pièces d’or`))), p.objet ? h(`div.li.r${p.objet.r}`, null, art(A.icon(A.itemIcon(ITEM[p.objet.tpl].icone)), 'gl'), h('span', null, h('b', null, ITEM[p.objet.tpl].nom), h('em', null, modsText(itemMods(p.objet.tpl, p.objet.r)))), h('b.nv', null, RARITY[p.objet.r].nom)) : null), h('button.btn.go', { onclick: ferme }, 'Merci, patron')));
  document.body.append(d); d.querySelector('button')!.focus();
}
