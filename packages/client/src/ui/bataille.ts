// « Bataille de château » au salon : combien de châteaux, qui va dans lequel, les robots et leurs héros. Et le bilan, après.
import { EQUIPES_B, HEROES, HERO_IDS, PLANS, SECRETS, herosB, rangB, type FinB, type HeroId, type NiveauB, type Result } from '@pw/engine';
import * as A from '../art/art';
import { CADRE_BAT, CADRE_S, SEIGNEURS, chateauB, ruineB } from '../art/chateaux';
import { play } from '../game/audio';
import { pf } from './compo';
import { art, clock, h, nb, brut, version } from './dom';
import type { Me, Room, Seat } from './net';
import { tr } from '../i18n/tr';

/** Le réglage du salon, tenu par le serveur. `camps` : le château de chaque joueur, par numéro de compte. */
export interface SalonB { n: 2 | 3; niv: NiveauB; bots: { id: number; n: string; c: number; team: HeroId[] }[]; camps: Record<string, number> }
type Envoie = (m: unknown) => void;
const ROBOTS = ['Faciles', 'Normaux', 'Costauds'] as const, QUI = ['moi', 'eux', 'tiers'] as const, CAMP: A.Camp[] = ['allie', 'ennemi', 'tiers'];
const assis = (r: Room): Seat[] => r.seats.filter((s) => !s.spec), tous = (B: SalonB) => PLANS[B.n].chateaux.map((_, c) => c);
const dans = (r: Room, B: SalonB, c: number) => assis(r).filter((s) => (B.camps[s.id] ?? 0) === c);
const monde = (r: Room, B: SalonB, c: number): number => dans(r, B, c).length + B.bots.filter((q) => q.c === c).length;
/** Combien de héros ce joueur amène : trois s'il est seul dans son château, deux sinon */
export const placesB = (r: Room, B: SalonB, id: number): number => herosB(monde(r, B, B.camps[id] ?? 0));
/** Un château sans personne : la bataille ne peut pas partir */
export const videB = (r: Room, B: SalonB): string | null => { const c = tous(B).find((q) => !monde(r, B, q)); return c === undefined ? null : PLANS[B.n].chateaux[c].nom; };
/** Qui est contre qui, en une ligne : « 2 vs 2 ». Le même dans toutes les langues. */
export const resumeB = (r: Room, B: SalonB): string => tous(B).map((c) => monde(r, B, c)).join(' vs ');
/** Le réglage de la bataille : l'hôte règle, et chacun choisit son château */
export function salonB(r: Room, me: Me, hote: boolean, envoie: Envoie): HTMLElement[] {
  const B = r.bat!, P = PLANS[B.n], moi = assis(r).find((s) => s.id === me.id), mien = B.camps[me.id] ?? 0, regle = hote && !r.play, dit = (m: unknown) => { play('clic'); envoie(m); };
  const groupe = <T,>(nom: string, l: [T, string][], v: T, met: (v: T) => void) => h('div.bseg', { role: 'group', 'aria-label': nom }, h('b', null, nom), h('div.row', null, ...l.map(([k, t]) => h(`button.btn.sm${k === v ? '.on' : ''}`, { 'aria-pressed': String(k === v), disabled: !regle, onclick: () => { if (k !== v) { play('clic'); met(k); } } }, t))));
  const camp = (c: number): HTMLElement => {
    const Q = P.chateaux[c], l = dans(r, B, c), bots = B.bots.filter((q) => q.c === c), n = l.length + bots.length, moiLa = !!moi && mien === c, H = herosB(Math.max(1, n)), libre = l.length < P.max, cl = moi ? rangB(mien, c) : c as 0 | 1 | 2;
    return h(`section.bcp.${QUI[cl]}`, { 'aria-label': Q.nom }, h('div.bcpt', null, h('span.bcpi', { 'aria-hidden': 'true', html: A.svgWrap(A.border(chateauB(Q.id), CAMP[cl], .6), CADRE_BAT.chateau.join(' ')) }), h('div', null, h('b', null, Q.nom), h('small', null, `${n} sur ${P.max}`)),
      h('div.bcpa', null, moi && !moiLa && !r.play ? h('button.btn.sm.go', { disabled: !libre, onclick: () => dit({ t: 'camp', c }) }, libre ? 'Aller ici' : 'Complet') : null, regle && n < P.max ? h('button.btn.sm', { onclick: () => dit({ t: 'botb', c }) }, '+ Robot') : null)),
      h('ul.bcpl', null, ...l.map((s) => h(`li${s.id === me.id ? '.me' : ''}`, null, h('b', null, brut(s.name)), s.id === me.id ? h('span.tag', null, 'Toi') : h('span.st', null, !s.on ? 'absent' : s.ready ? 'prêt' : s.host ? '' : 'pas prêt'), h('span.sf', null, ...s.team.slice(0, H).map((id) => pf(id, s.epi?.includes(id)))))),
        ...bots.map((q) => h('li.bot', null, h('b', null, brut(q.n)), h('span.tag', null, 'Robot'), h('span.sf', null, ...q.team.slice(0, H).map((id) => pf(id))), regle ? h('span.bcpb', null, h('button.btn.sm', { 'aria-label': `Choisir les héros de ${q.n}`, onclick: () => fenetreRobot(q, H, Object.keys(me.heroes) as HeroId[], (team) => dit({ t: 'boteq', id: q.id, team })) }, 'Ses héros'), h('button.btn.sm.red', { 'aria-label': `Retirer ${q.n}`, title: `Retirer ${q.n}`, onclick: () => dit({ t: 'botx', id: q.id }) }, '✕')) : null))));
  }, m = tous(B).map((c) => monde(r, B, c)), inegal = Math.max(...m) !== Math.min(...m);
  return [h('p', null, B.n === 3 ? 'Trois châteaux, trois routes, et le dernier debout gagne. Casse les tours d’une route, puis le château au bout.' : 'Deux châteaux, deux routes, trois tours par route. Casse les tours, puis le château.'),
    groupe<2 | 3>('Le terrain', [[2, 'Deux châteaux'], [3, 'Trois châteaux']], B.n, (n) => envoie({ t: 'bat', n })), h(`div.bcps.n${B.n}`, null, ...tous(B).map(camp)),
    regle && inegal ? h('button.btn', { onclick: () => dit({ t: 'botb' }) }, 'Remplir avec des robots') : null, B.bots.length ? groupe<NiveauB>('Les robots', ROBOTS.map((t, i): [NiveauB, string] => [i as NiveauB, t]), B.niv, (niv) => envoie({ t: 'bat', niv })) : null,
    h('p.hint', null, regle ? 'Chacun choisit son château, et toi, les héros des robots.' : 'Chacun choisit son château. L’hôte règle le reste.', ' ', 'Seul dans ton château, tu amènes trois héros. À plusieurs, deux chacun.')].filter((x): x is HTMLElement => !!x);
}
/** Les héros d'un robot : tous ceux qu'on connaît déjà, sauf les secrets pas encore trouvés */
function fenetreRobot(q: SalonB['bots'][number], n: number, miens: HeroId[], met: (team: HeroId[]) => void): void {
  let la = q.team.slice(0, n); const L = HERO_IDS.filter((id) => !SECRETS.includes(id) || miens.includes(id)), ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } }, corps = h('div.sheet.brob');
  const dessine = (): void => { const y = corps.scrollTop; corps.replaceChildren(h('div.shead', null, h('h2', null, `Les héros de ${q.n}`), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('p.hint', null, `${la.length} sur ${n}. Touche un autre héros : il prend la place du premier.`),
    h('div.picks', { role: 'group', 'aria-label': 'Choisir ses héros' }, ...L.map((id) => { const on = la.includes(id); return h('div.pk', null, h(`button.pick${on ? '.on' : ''}`, { 'aria-pressed': String(on), 'aria-label': HEROES[id].nom, onclick: () => { play('clic'); la = on ? la.length > 1 ? la.filter((x) => x !== id) : la : [...la, id].slice(-n); dessine(); } }, h('span', { html: A.portrait(id) })), h('span', null, HEROES[id].classe)); })),
    h('div.row.brok', null, h('button.btn', { onclick: () => { play('clic'); const l = EQUIPES_B.filter((x) => x.slice(0, n).join() !== la.join()); la = [...l[Math.floor(Math.random() * l.length)]].slice(0, n); dessine(); } }, 'Une autre équipe'), h('button.btn.go', { onclick: () => { met(la); ferme(); } }, 'C’est bon'))); corps.scrollTop = y; };
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Les héros de ${q.n}`, onclick: (e: Event) => { if (e.target === d) ferme(); } }, corps); dessine(); document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
const court = (n: number) => n < 1e4 ? nb(n) : `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.', ',')}\u00a0k`;
/** Le bilan : le Maître qui gagne, les scores de chaque château, puis chaque héros. `l` : mon château, moi d'abord. */
export function pageB(l: Result[], f: FinB, o: { spec?: boolean; plus: string; encore: () => void; salon: () => void }): HTMLElement {
  const P = PLANS[f.n], c = Math.max(0, f.camps.findIndex((q) => q.some((x) => x.id === l[0]?.id))), arret = f.g < 0, gagne = f.g === c, ordre = [c, ...tousF(f).filter((q) => q !== c)], vq = P.chateaux[arret ? c : f.g], pd = P.chateaux[arret || gagne ? ordre[1] : c], or = l[0]?.gold ?? 0;
  const [, t1, t2] = /^(\S+) (.+)$/.exec(tr(arret ? 'Bataille arrêtée' : o.spec ? 'Bataille finie' : gagne ? 'Château pris !' : 'Château perdu !')) ?? ['', '', ''], cam = (q: number) => f.camps[q].flatMap((x) => (x.bilan ?? []).map((b, i) => h(`tr.${['bbl', 'brg', 'bvi'][rangB(c, q)]}`, null, h('th', { scope: 'row' }, h('span.pf', { html: A.portrait(x.team[i]) }), h('span', null, HEROES[x.team[i]].nom, h('small', null, brut(x.name)))), h('td', null, court(b.d)), h('td', null, court(b.s)), h('td', null, court(b.k ?? 0)), h('td', null, court(b.p)))));
  const st = (n: string, v: (q: number) => number | string) => h('tr', null, h('th', { scope: 'row' }, n), ...ordre.map((q) => h(`td.${QUI[rangB(c, q)]}`, null, String(v(q)))));
  return h('main.wipe.bfin', null, h('div.vignes', { 'aria-hidden': 'true' }), h('div.wbody', null, h('h1.wtitle', null, h('span', null, brut(t1)), ' ', h('span.r', null, brut(t2.replace(' !', '\u00a0!')))),
    h('div.wscene.bsce', { 'aria-hidden': 'true' }, art(A.svgWrap(A.border(chateauB(vq.id), 'neutre', .6), CADRE_BAT.chateau.join(' '))), art(A.svgWrap(A.border(arret ? chateauB(pd.id) : ruineB(pd.id), 'neutre', .6), (arret ? CADRE_BAT.chateau : CADRE_BAT.ruine).join(' '))), art(A.svgWrap(A.border(SEIGNEURS[vq.id].leve(), 'neutre', .6), CADRE_S.leve.join(' ')), 'bmai')),
    h('p.wcause', null, arret ? 'La bataille s’est arrêtée avant la fin.' : `${vq.maitre} a gagné.`, ' ', arret ? null : o.spec || (gagne && f.n === 3) ? 'Les autres châteaux sont en morceaux.' : gagne ? 'Le château d’en face est en morceaux.' : 'Ton château est en morceaux.'), or && !o.spec ? h('p.wcause.bor', null, `+${nb(or)} pièces d’or`) : null,
    h('section.wcard.bil.bduo', null, h('h2', null, `Durée : ${clock(f.t)}`), h('table', null, h('thead', null, h('tr', null, h('th'), ...ordre.map((q) => h(`th.${QUI[rangB(c, q)]}`, { scope: 'col' }, P.chateaux[q].nom)))), h('tbody', null, st('Vie du château', (q) => `${f.vie[q]} %`), st('Tours prises', (q) => f.sc[q].t), st('Héros mis à terre', (q) => f.sc[q].k), st('Sbires vaincus', (q) => f.sc[q].s), st('Camps signés', (q) => f.sc[q].l), st('Niveau atteint', (q) => Math.max(0, ...f.camps[q].map((r) => r.lvl)))))),
    h('section.wcard.bil', null, h('h2', null, 'Bilan des héros'), h('table', null, h('thead', null, h('tr', null, h('th'), ...['Dégâts', 'Soins', 'Vaincus', 'Parfaits'].map((n) => h('th', { scope: 'col' }, n)))), h('tbody', null, ...ordre.flatMap(cam)))),
    h('div.row', null, h('button.btn', { onclick: o.salon }, 'Retour au salon'), h('button.btn.go', { onclick: o.encore }, o.plus)), version()));
}
const tousF = (f: FinB): number[] => f.camps.map((_, c) => c);
