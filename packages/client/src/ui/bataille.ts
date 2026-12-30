// « Bataille de château », essai brut réservé à l'admin : le réglage avant, le bilan après. Rien n'est gardé, rien n'est gagné.
import { CHATEAUX, EQUIPES_B, HEROES, NOMS_B, type HeroId, type NiveauB, type PlayerSetup, type Result, type Track } from '@pw/engine';
import type { FinB, ReglagesB } from '../game/bataille';
import * as A from '../art/art';
import { CADRE_BAT, CADRE_S, SEIGNEURS, chateauB, ruineB } from '../art/chateaux';
import { play } from '../game/audio';
import { art, clock, h, nb, brut, version } from './dom';
import type { Me } from './net';
import { tr } from '../i18n/tr';

interface Choix { n: 1 | 2 | 3; c: 0 | 1; niv: NiveauB }
let choix: Choix = { n: 1, c: 0, niv: 1 };
/** Trois héros en duel, deux à plusieurs */
const places = (n: number): number => n === 1 ? 3 : 2;
const setup = (me: Me, team: HeroId[]): PlayerSetup => ({ id: String(me.id), name: me.name, owned: Object.keys(me.heroes) as HeroId[], pity: 0, heroes: team.map((id) => { const o = me.heroes[id]!; return { id, up: { pv: o.pv, force: o.force, cadence: o.cadence } as Record<Track, number>, items: me.items.filter((i) => i.hero === id).map((i) => ({ tpl: i.tpl, r: i.r })), ...(o.epi ? { epi: true, tenue: !!o.tenue } : {}) }; }) });
/** Les robots ont autant de héros que moi, et des améliorations moyennes comme les miennes */
export function reglagesB(me: Me, team: HeroId[], o: Choix, graine: number): ReglagesB {
  const mienne = team.slice(0, places(o.n)), m = Math.round(mienne.reduce((a, id) => { const q = me.heroes[id]!; return a + (q.pv + q.force + q.cadence) / 3; }, 0) / Math.max(1, mienne.length)), libres = EQUIPES_B.map((l) => l.filter((id) => !mienne.includes(id))).filter((l) => l.length >= mienne.length);
  const robot = (i: number): PlayerSetup => { const l = libres[(graine + i * 5) % libres.length].slice(0, mienne.length); return { id: `robot${i}`, name: NOMS_B[(graine + i) % NOMS_B.length], owned: l, pity: 0, heroes: l.map((id) => ({ id, up: { pv: m, force: m, cadence: m }, items: [] })) }; }, moi = [setup(me, mienne), ...Array.from({ length: o.n - 1 }, (_, i) => robot(i))], eux = Array.from({ length: o.n }, (_, i) => robot(o.n - 1 + i));
  return { c: o.c, niv: o.niv, graine, equipes: o.c ? [eux, moi] : [moi, eux] };
}
const FORMATS = ['1 vs 1', '2 vs 2', '3 vs 3'], ROBOTS_B = ['Faciles', 'Normaux', 'Costauds'];
/** Ce qui est réglé, en une ligne */
export const resumeB = (): string => `${FORMATS[choix.n - 1]}, ${CHATEAUX[choix.c].nom}, robots ${ROBOTS_B[choix.niv].toLowerCase()}`;
/** Une bataille avec les réglages du moment */
export const lanceB = (me: Me, team: HeroId[]): ReglagesB => reglagesB(me, team, choix, Math.floor(Math.random() * 1e6));
/** Le réglage, dans la colonne « Où partir ? » de l'admin */
export function salonB(team: HeroId[], refait: () => void): HTMLElement[] {
  const groupe = <T,>(nom: string, l: [T, string | Node][], v: T, met: (v: T) => void) => h('div.bseg', { role: 'group', 'aria-label': nom }, h('b', null, nom), h('div.row', null, ...l.map(([k, t]) => h(`button.btn${k === v ? '.on' : ''}`, { 'aria-pressed': String(k === v), onclick: () => { play('clic'); met(k); refait(); } }, t)))), eq = team.slice(0, places(choix.n)), cadre = (i: 0 | 1) => art(A.svgWrap(A.border(chateauB(CHATEAUX[i].id), i === choix.c ? 'moi' : 'ennemi', .6), CADRE_BAT.chateau.join(' ')));
  return [h('div.bcha', { 'aria-hidden': 'true' }, cadre(choix.c), h('b', null, brut('vs')), cadre(choix.c ? 0 : 1)), h('p', null, 'Deux châteaux, deux routes, trois tours par route. Casse les tours, puis le château. Toi seul vois cet essai : rien n’est gagné, rien n’est gardé.'),
    groupe<Choix['n']>('Format', FORMATS.map((t, i): [Choix['n'], Node] => [i + 1 as Choix['n'], brut(t)]), choix.n, (n) => { choix = { ...choix, n }; }), groupe('Ton château', CHATEAUX.map((q, i): [0 | 1, string] => [i as 0 | 1, q.nom]), choix.c, (c) => { choix = { ...choix, c }; }), groupe<NiveauB>('Les robots', ROBOTS_B.map((t, i): [NiveauB, string] => [i as NiveauB, t]), choix.niv, (niv) => { choix = { ...choix, niv }; }),
    h('p.hint', null, eq.length ? `Ton équipe : ${eq.map((id) => HEROES[id].nom).join(', ')}. ${choix.n === 1 ? 'En duel, trois héros au plus' : 'À plusieurs, deux héros par joueur'} : les premiers choisis.` : 'Choisis d’abord au moins un héros.')];
}
const court = (n: number) => n < 1e4 ? nb(n) : `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.', ',')}\u00a0k`;
/** Le bilan : les deux Maîtres, les deux camps, puis chaque héros */
export function pageB(l: Result[], f: FinB, o: { encore: () => void; salon: () => void }): HTMLElement {
  const [, t1, t2] = /^(\S+) (.+)$/.exec(tr(f.arret ? 'Bataille arrêtée' : f.gagne ? 'Château pris !' : 'Château perdu !')) ?? ['', '', ''], M = CHATEAUX[f.c], E = CHATEAUX[1 - f.c], [vq, pd] = f.gagne ? [M, E] : [E, M], cam = (r: Result[], cl: string) => r.flatMap((x) => (x.bilan ?? []).map((b, i) => h(`tr.${cl}`, null, h('th', { scope: 'row' }, h('span.pf', { html: A.portrait(x.team[i]) }), h('span', null, HEROES[x.team[i]].nom, h('small', null, brut(x.name)))), h('td', null, court(b.d)), h('td', null, court(b.s)), h('td', null, court(b.k ?? 0)), h('td', null, court(b.p)))));
  const st = (n: string, a: number | string, z: number | string) => h('tr', null, h('td', null, String(a)), h('th', { scope: 'row' }, n), h('td', null, String(z))), S = f.sc, c = f.c;
  return h('main.wipe.bfin', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, h('h1.wtitle', null, h('span', null, brut(t1)), ' ', h('span.r', null, brut(t2.replace(' !', '\u00a0!')))),
    h('div.wscene.bsce', { 'aria-hidden': 'true' }, art(A.svgWrap(A.border(chateauB(vq.id), 'neutre', .6), CADRE_BAT.chateau.join(' '))), art(A.svgWrap(A.border(f.arret ? chateauB(pd.id) : ruineB(pd.id), 'neutre', .6), (f.arret ? CADRE_BAT.chateau : CADRE_BAT.ruine).join(' '))), art(A.svgWrap(A.border(SEIGNEURS[vq.id].leve(), 'neutre', .6), CADRE_S.leve.join(' ')), 'bmai')),
    h('p.wcause', null, f.arret ? 'L’essai s’est arrêté avant la fin.' : f.gagne ? `${vq.maitre} a gagné. Le château d’en face est en morceaux.` : `${vq.maitre} a gagné. Ton château est en morceaux.`),
    h('section.wcard.bil.bduo', null, h('h2', null, `Durée : ${clock(f.t)}`), h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Ton camp'), h('th'), h('th', { scope: 'col' }, 'En face'))), h('tbody', null, st('Vie du château', `${f.vie[c]} %`, `${f.vie[1 - c]} %`), st('Tours prises', S[c].t, S[1 - c].t), st('Héros mis à terre', S[c].k, S[1 - c].k), st('Sbires vaincus', S[c].s, S[1 - c].s), st('Niveau atteint', Math.max(...l.map((r) => r.lvl)), Math.max(...f.eux.map((r) => r.lvl)))))),
    h('section.wcard.bil', null, h('h2', null, 'Bilan des héros'), h('table', null, h('thead', null, h('tr', null, h('th'), ...['Dégâts', 'Soins', 'Vaincus', 'Parfaits'].map((n) => h('th', { scope: 'col' }, n)))), h('tbody', null, ...cam(l, 'bbl'), ...cam(f.eux, 'brg')))),
    h('div.row', null, h('button.btn', { onclick: o.salon }, 'Retour au salon'), h('button.btn.go', { onclick: o.encore }, 'Encore une bataille')), version()));
}
