// Le bestiaire du moine : le livre dans la taverne, une fiche par monstre vaincu, et ce que le moine paie.
import { FICHES, MOBS, OR_SCEAU, PAGES, duMoine, estBete, sceaux, sceauxDe, type BeteId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { PIECE } from './contrats';
import { art, h, nb } from './dom';
export type Livre = Partial<Record<BeteId, [number, number]>>;
const TOUTES = Object.keys(FICHES) as BeteId[], n = (l: Livre | undefined, k: BeteId) => l?.[k]?.[0] ?? 0;
/** Ce que le moine doit : tous les sceaux gagnés et pas encore payés */
export const dette = (l: Livre | undefined): number => TOUTES.reduce((a, k) => a + duMoine(k, n(l, k), l?.[k]?.[1] ?? 0), 0);
const connues = (l: Livre | undefined): number => TOUTES.filter((k) => n(l, k) > 0).length;
const cires = (k: BeteId, v: number) => h('span.cires', { 'aria-label': `${sceaux(k, v)} sceau${sceaux(k, v) > 1 ? 'x' : ''} sur 3` }, ...[0, 1, 2].map((i) => h(`i${sceaux(k, v) > i ? '.on' : ''}`)));
const paie = (or: number, f: () => void) => h('button.btn.go', { onclick: f }, 'Il te doit ', art(PIECE, 'coin'), nb(or));
/** Dans la taverne : où en est le livre, et la porte pour l'ouvrir */
export function carteLivre(l: Livre | undefined, o: { ouvre: () => void; touche: () => void }): HTMLElement {
  const c = connues(l), or = dette(l); return h('section.sheet.lvr', null, h('div.ctn', null, h('span.lvm', { html: A.mobFull('moine') }), h('div', null, h('h2', null, 'Bestiaire du moine'), h('p', null, c ? `${c} fiche${c > 1 ? 's' : ''} sur ${TOUTES.length}. Il les écrit pendant que vous vous battez.` : 'Vaincs un monstre, et Dom Robusta écrit sa fiche. Il paie aussi.'))), h('div.row', null, h('button.btn', { onclick: o.ouvre }, 'Ouvrir le livre'), or ? paie(or, o.touche) : null));
}
/** Les pages du livre */
export function pagesLivre(l: Livre | undefined, touche: () => void): HTMLElement[] {
  const or = dette(l), s = TOUTES.reduce((a, k) => a + sceaux(k, n(l, k)), 0);
  return [h('section.sheet.lvr.lint', null, h('div.ctn', null, h('span.lvm', { html: A.mobFull('moine') }), h('div', null, h('b', null, `${connues(l)} fiches sur ${TOUTES.length}, ${s} sceaux sur ${TOUTES.length * 3}`), h('p', null, 'Trois sceaux par monstre : le premier donne sa fiche, le deuxième une note dans la marge, le troisième ce que le moine avait raturé.'))), or ? h('div.row', null, paie(or, touche)) : h('p.hint', null, `Un sceau se paie ${OR_SCEAU[0]}, ${OR_SCEAU[1]}, puis ${OR_SCEAU[2]} pièces d’or.`)),
    ...PAGES.map((p) => h('section.sheet.lpg', null, h('h2', null, p.titre), h('p', null, h('em', null, p.intro)), h('div.betes', null, ...p.l.map((k) => { const v = n(l, k), nom = v ? MOBS[k].nom : '???'; return h(`button.bete${v ? '' : '.no'}`, { onclick: () => fiche(k, v), 'aria-label': v ? `${nom}, ${nb(v)} vaincus` : 'Monstre inconnu' }, h('span.bim', { html: A.mobFull(k) }), h('b', null, nom), cires(k, v), duMoine(k, v, l?.[k]?.[1] ?? 0) ? h('i.due', { 'aria-hidden': 'true' }, '!') : null); }))))];
}
/** Une fiche, en grand */
export function fiche(k: BeteId, v: number): void {
  const [a, b, c] = FICHES[k], [, s2, s3] = sceauxDe(k), but = sceauxDe(k).find((x) => v < x), ferme = () => d.remove(), clos = (t: string) => h('p.clos', null, t);
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': v ? MOBS[k].nom : 'Monstre inconnu', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.bfi', null, h('div.shead', null, h('h2', null, v ? MOBS[k].nom : 'Page blanche'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h(`div.bgr${v ? '' : '.no'}`, { html: A.mobFull(k) }), h('div.bst', null, h('b', null, v ? `Vaincu ${nb(v)} fois` : 'Jamais vaincu'), cires(k, v)),
    v ? h('p.btx', null, a) : clos('Le moine attend que vous le battiez. Il a taillé sa plume.'), v >= s2 ? h('p.bma', null, h('small', null, 'Dans la marge'), b) : v ? clos(`Une note dans la marge à ${s2} vaincus.`) : null, v >= s3 ? h('p.bra', null, h('small', null, 'Raturé, mais lisible'), c) : v ? clos(`Une phrase raturée, illisible jusqu’à ${s3} vaincus.`) : null,
    v && but ? h('div.jauge', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': but, 'aria-valuenow': v }, h('i', { style: `width:${Math.min(100, v / but * 100).toFixed(1)}%` }), h('span', null, `${nb(v)} sur ${nb(but)}`)) : null));
  document.body.append(d); d.querySelector<HTMLButtonElement>('.x')!.focus();
}
/** Écran de fin : fiches et sceaux gagnés dans la partie. `avant` : le livre au départ. */
export function finLivre(r: Result, avant: Livre | undefined): HTMLElement | null {
  const l = Object.entries(r.betes ?? {}).filter((e): e is [BeteId, number] => estBete(e[0])).map(([k, v]) => ({ k, neuf: !n(avant, k), de: sceaux(k, n(avant, k)), a: sceaux(k, n(avant, k) + v), or: duMoine(k, n(avant, k) + v, sceaux(k, n(avant, k))) })).filter((x) => x.a > x.de); if (!l.length) return null;
  const f = l.filter((x) => x.neuf).length, s = l.length - f, or = l.reduce((a, x) => a + x.or, 0);
  return h('section.wcard.wli', null, h('h2', null, 'Bestiaire du moine'), h('div.wbe', null, ...l.sort((a, b) => b.or - a.or).slice(0, 10).map((x) => h(`span.bim${x.neuf ? '.neuf' : ''}`, { title: MOBS[x.k].nom, html: A.mobFull(x.k) }))), h('p.wsmall', null, `${[f ? `${f} nouvelle${f > 1 ? 's' : ''} fiche${f > 1 ? 's' : ''}` : '', s ? `${s} fiche${s > 1 ? 's' : ''} complétée${s > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')}. Le moine te doit ${nb(or)} pièces d’or, à la taverne.`));
}
