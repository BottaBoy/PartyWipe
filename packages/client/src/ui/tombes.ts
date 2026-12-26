// Les tombes, hors combat : la bonne nouvelle quand un ami nous a vengé, et le rappel sur l'écran de fin.
import { HEROES, parQui, type HeroId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { PIECE } from './contrats';
import { art, clock, h, nb } from './dom';
export interface Vengeance { id: number; qui: string; t: number; par: string; team: HeroId[]; or: number }
export function finTombes(r: Result): HTMLElement | null {
  const l = r.vengeNoms ?? []; if (!l.length) return null; const qui = l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0];
  return h('div.wmal.wve', null, art(signe('venge'), 'mi'), h('span', null, h('small', null, l.length > 1 ? 'Amis vengés' : 'Ami vengé'), h('b', null, qui), h('span', null, `La bonne nouvelle part tout de suite, avec ${l.length > 1 ? 'leur' : 'sa'} part de l’or.`)));
}
export function montreVengeances(l: Vengeance[], fini: () => void): void {
  const tot = l.reduce((a, v) => a + v.or, 0), ferme = () => { d.remove(); fini(); }, d = h('div.modal.vgm', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'On t’a vengé' }, h('div.sheet.prime', null, h('h2', null, 'On t’a vengé !'), art(signe('venge'), 'vgi'),
    ...l.slice(-4).map((v) => h('p', null, h('b', null, v.qui), ` ${v.qui.includes(' et ') ? 'ont' : 'a'} retrouvé ta tombe, à ${clock(v.t)}. Les fantômes de ton équipe sont en paix. `, h('em', null, `Vaincue par ${parQui(v.par)}, on n’en parlera plus.`))), h('div.vgh', { html: (l[l.length - 1].team.filter((k) => k in HEROES)).map((k) => A.portrait(k)).join('') }), h('div.list', null, h('div.li', null, art(PIECE, 'gl'), h('span', null, h('b', null, `${nb(tot)} pièces d’or`), h('em', null, 'Déjà dans ta bourse.')))), h('button.btn.go', { onclick: ferme }, 'Merci, l’ami')));
  document.body.append(d); d.querySelector('button')!.focus();
}
