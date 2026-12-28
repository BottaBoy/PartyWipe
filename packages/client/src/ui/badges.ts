// Les badges du compte : la petite rangée à côté du pseudo, la fenêtre avec tout ce qu'il reste à gagner, et l'annonce au retour des parties.
import { BADGES, BADGE_IDS, compteurs, metal, type BadgeId } from '@pw/engine';
import { signe } from '../art/signes';
import { h, nb } from './dom';
import type { Me } from './net';
export type Porte = [BadgeId, number];
const K = '#3A2010';
/** Bois, bronze, argent, or, légende : le bord, puis le fond */
const METAL = [['#8A5A2E', '#D2A672'], ['#9A4E1E', '#E3A063'], ['#6F8791', '#E6F0F4'], ['#B8860F', '#F7D25A'], ['#C5341F', '#FFE38A']];
const pose = (svg: string, x: number, y: number, l: number, H: number) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${l}" height="${H}" `);
const TETE = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-11,16C-11,4 -6,1 0,1C6,1 11,4 11,16Z" fill="${c}" stroke="${K}" stroke-width="3"/><circle cy="-6" r="7" fill="#F6D9B4" stroke="${K}" stroke-width="3"/></g>`;
const CENTRE: Record<BadgeId, () => string> = {
  dragon: () => pose(signe('papy'), -25, -29, 50, 50), cran: () => pose(signe('cran'), -21, -25, 42, 42), maitre: () => pose(signe('paravent'), -23, -25, 46, 42),
  multi: () => TETE(-13, -5, .82, '#2F6FD6') + TETE(13, -5, .82, '#C5341F') + TETE(0, 0, 1, '#4FA62E'),
};
/** La médaille : son bord dit le métal, son étiquette le nombre. `ombre` : pas encore gagnée. */
export function medaille(k: BadgeId, niv: number, ombre = false): string {
  const [bord, fond] = METAL[ombre ? 0 : metal(k, niv)], but = BADGES[k].but[niv - 1] ?? 1, dents = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `${i ? 'L' : 'M'}${(Math.cos(a) * 37).toFixed(1)},${(Math.sin(a) * 37).toFixed(1)}L${(Math.cos(a + .196) * 33).toFixed(1)},${(Math.sin(a + .196) * 33).toFixed(1)}`; }).join('');
  const n = k === 'dragon' ? '' : String(but), l = 15 + n.length * 9; return `<svg viewBox="-40 -40 80 88" aria-hidden="true" class="md${ombre ? ' omb' : ''}"><path d="${dents}Z" fill="${bord}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><circle r="27.500" fill="${fond}" stroke="${K}" stroke-width="2.500"/>${CENTRE[k]()}${n ? `<rect x="${-l / 2}" y="20" width="${l}" height="22" rx="8" fill="#FFFBEF" stroke="${K}" stroke-width="3"/><text y="37" text-anchor="middle" style="font:800 18px Alegreya,serif" fill="${K}">${n}</text>` : ''}</svg>`;
}
const titre = (k: BadgeId, niv: number) => BADGES[k].titres[niv - 1];
/** Les badges portés, en petit. Rien s'il n'y en a pas. */
export const rangee = (l: Porte[] | undefined): HTMLElement | null => l?.length ? h('span.bgs', { role: 'img', 'aria-label': `Badges : ${l.map(([k, n]) => titre(k, n)).join(', ')}`, title: l.map(([k, n]) => titre(k, n)).join(', ') }, ...l.map(([k, n]) => h('i', { html: medaille(k, n) }))) : null;
/** Tous les badges, avec le chemin jusqu'au suivant */
export function tableau(me: Me): HTMLElement {
  const a = new Map(me.badges ?? []), c = compteurs(me.faits ?? {}, a.get('cran') ?? 0); return h('ul.bgl', null, ...BADGE_IDS.map((k) => {
    const d = BADGES[k], niv = Math.max(a.get(k) ?? 0, 0), but = d.but[niv], n = Math.min(c[k], but ?? c[k]), unite = k === 'multi' || k === 'maitre';
    return h(`li${niv ? '' : '.non'}`, null, h('i', { html: medaille(k, niv || 1, !niv) }), h('div', null, h('b', null, niv ? titre(k, niv) : d.nom), h('span', null, d.quoi), !unite ? null : but ? h('div.bgj', { role: 'img', 'aria-label': `${n} sur ${but}` }, h('i', { style: `width:${Math.round(n / but * 100)}%` }), h('small', null, `${n} sur ${but}`)) : h('small', null, `${nb(c[k])} parties. Il n’y a plus rien à prouver.`)));
  }));
}
export function fenetreBadges(me: Me): void {
  const ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } };
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tes badges', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.bgf', null, h('div.shead', null, h('h2', null, 'Tes badges'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('p.hint', null, 'Tes amis et les joueurs de ton salon les voient à côté de ton nom.'), tableau(me)));
  document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('.x')!.focus();
}
/** Au retour d'une partie : les badges gagnés, en grand */
export function montreBadges(l: Porte[], fini: () => void): void {
  const ferme = () => { d.remove(); fini(); }, un = l.length < 2, t = un ? 'Nouveau badge !' : `${l.length} nouveaux badges !`;
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('div.sheet.prime.bgn', null, h('h2', null, t), h(`div.bgg${un ? '' : '.pl'}`, null, ...l.map(([k, n]) => h('div', null, h('i', { html: medaille(k, n) }), h('b', null, titre(k, n)), h('p', null, BADGES[k].mots[n - 1])))), h('p.hint', null, 'Il se porte à côté de ton nom. Il ne protège de rien.'), h('button.btn.go', { onclick: ferme }, un ? 'Je le porte' : 'Je porte tout')));
  document.body.append(d); d.querySelector('button')!.focus();
}
