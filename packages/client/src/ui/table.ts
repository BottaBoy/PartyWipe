// Le salon, « la table de départ » : le mode de jeu en haut, puis où l'on va, avec quels héros et avec qui, et de quoi partir en bas.
// Une seule page pour tous les écrans : trois colonnes quand il y a la place. Sinon, trois cartes résument tout, et chacune ouvre sa colonne en panneau.
import { HEROES, INDICES, MAX_PLAYERS, MAX_SOLO, MJ_REGIONS, REGIONS, REGION_IDS, TENUE_BASE, deNom, postes, type HeroId, type RegionId } from '@pw/engine';
import * as A from '../art/art';
import { CADRE_BAT, chateauB } from '../art/chateaux';
import { laLangue } from '../i18n/tr';
import { rangee } from './badges';
import { nomPostes, pastille, pf } from './compo';
import { art, brut, h } from './dom';
import type { Me, Room, Seat } from './net';
import { but, objectif, type Camp } from './objectif';
import { CADENAS, acces, vignettes, type Zones } from './presse';
import type { Salon } from './salons';
import { vignette } from './taverne';
export type Mode = 'aventure' | 'contre' | 'bataille';
export type Panneau = '' | 'carte' | 'equipe' | 'salon';
type Kid = Parameters<typeof h>[2];
/** En dessous, les trois colonnes ne tiennent pas côte à côte */
export const LARGE = matchMedia('(min-width:1280px)');
/** Les modes de jeu, toujours sous les yeux */
export function modes(la: Mode, tenue: string, va: (m: Mode) => void): HTMLElement {
  const L: [Mode, string, string, string][] = [['aventure', 'Aventure', `Seul, ou jusqu’à ${MAX_PLAYERS}. Survivez, et battez les boss.`, A.heroFull('chevalier')], ['contre', 'Contre le Maître', 'L’un pose les pièges, les autres essaient de survivre.', A.maitreFull(tenue)],
    ['bataille', 'Bataille de château', 'Deux ou trois châteaux, et chacun veut celui des autres.', A.svgWrap(A.border(chateauB('cour'), 'neutre', .6), CADRE_BAT.chateau.join(' '))]];
  return h(`div.modes.n${L.length}`, { role: 'group', 'aria-label': 'Mode de jeu' }, ...L.map(([k, nom, dit, img]) => h(`button.mode${k === la ? '.on' : ''}`, { 'aria-pressed': String(k === la), onclick: () => va(k) }, h('span.mdi', { 'aria-hidden': 'true', html: img }), h('span.mdt', null, h('b', null, nom), h('span', null, dit)))));
}
/** Une colonne, ou un panneau sur un petit écran : le titre, ce qui défile, et ce qui reste en bas */
export function colonne(k: Exclude<Panneau, ''>, ouvert: boolean, tete: Kid[], corps: Kid[], ferme: () => void, bas: Kid = null): HTMLElement {
  return h(`section.sheet.col3.c-${k}`, ouvert ? { role: 'dialog', 'aria-modal': 'true' } : null, h('div.shead', null, ...tete, h('button.x.pfe', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.cdef', { 'data-defile': k }, ...corps), bas, h('button.btn.go.pok', { onclick: ferme }, 'C’est bon'));
}
/** `la` : la destination du salon. `vue` : la carte qu'on regarde, peut-être fermée */
export interface Lieu extends Zones { la: RegionId; vue: RegionId; choix: boolean; camp: Camp; va: (k: RegionId) => void }
/** « Où partir ? » : la carte en grand, ce qu'il faut y faire ou comment l'ouvrir, et toutes les autres en petit */
export function lieu(o: Lieu): Kid[] {
  const r = REGIONS[o.vue], { ouverte, dit } = acces(o.vue, o);
  /* le dessin se voit en entier : rien n'est écrit dessus */
  return [h('div.lgr', null, h(`div.lvue${ouverte ? '' : '.clos'}`, null, h('span', { html: A.paysage(o.vue) }), ouverte ? null : h('i.lcad', { 'aria-hidden': 'true', html: CADENAS })), h('div.ltx', null, h('b', null, r.nom), h('p.leff', null, r.effet, ' ', h('em', null, r.blague)), o.vue === o.la ? null : h('p.hint.lret', null, `Le salon part vers « ${REGIONS[o.la].nom} ».`, ' ', h('button.link', { onclick: () => o.va(o.la) }, 'Y revenir')))),
    vignettes(o.contre ? MJ_REGIONS : REGION_IDS, o),
    ouverte ? objectif(o.vue, o.camp, true) : h('section.but.cle', null, h('p', null, h('b', null, 'Pour l’ouvrir'), ' ', dit)),
    o.contre ? h('p.hint', null, 'Le Maître ne joue que sur ces deux cartes. Ailleurs, l’histoire est déjà écrite.') : null,
    o.choix ? null : h('p.hint', null, 'L’hôte choisit la destination.')];
}
interface Mienne { team: HeroId[]; max: number; seul: boolean; tenue: (id: HeroId) => string[] }
const cases = (o: Mienne): number => o.seul ? Math.max(MAX_SOLO, o.max) : Math.max(o.max, o.team.length);
/** Les places de mon équipe : les héros choisis, les places libres, et seul, celles que la taverne vend encore */
export function places(o: Mienne & { retire: ((id: HeroId) => void) | null; taverne: () => void }): HTMLElement {
  return h(`div.plc.n${cases(o)}`, { role: 'group', 'aria-label': 'Tes héros' }, ...Array.from({ length: cases(o) }, (_, i) => {
    const id = o.team[i]; if (id) return h('button.plx', { 'aria-label': `Retirer ${HEROES[id].nom}`, title: `Retirer ${HEROES[id].nom}`, disabled: !o.retire, onclick: () => o.retire?.(id) }, h('span.plh', { html: A.heroFull(id, o.tenue(id)) }), pastille(postes(id)[0]), h('b', null, HEROES[id].classe));
    return i < o.max ? h('div.plx.vide', { title: 'Place libre' }, h('i', { 'aria-hidden': 'true' }, '+'), h('span', null, 'Libre')) : h('button.plx.bloq', { 'aria-label': 'La taverne vend cette place', title: 'La taverne vend cette place', onclick: o.taverne }, h('i', { html: CADENAS, 'aria-hidden': 'true' }), h('span', null, 'Taverne'));
  }));
}
/** Les héros qui manquent encore, avec ce qu'on en raconte : la classe, jamais le nom */
export function fenetreIndices(l: HeroId[], indice: (id: HeroId) => string): void {
  const ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } };
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Héros à trouver', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('div.sheet.ind', null, h('div.shead', null, h('h2', null, l.length > 1 ? `${l.length} héros à trouver` : 'Un héros à trouver'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('p.hint', null, 'Leur CV se cache dans un coffre, ou au bout d’un exploit. Ensuite, la taverne les embauche.'),
    h('ul.indl', null, ...l.map((id) => h('li', null, h('span.indp', { 'aria-hidden': 'true', html: A.portrait(id) }), h('span', null, h('b', null, HEROES[id].classe), h('small', null, nomPostes(id)), h('span', null, INDICES[id] ? indice(id) : 'Son CV se cache dans un coffre.')))))));
  document.body.append(d); addEventListener('keydown', key, true); d.querySelector<HTMLButtonElement>('.x')!.focus({ preventScroll: true });
}
/** Ceux qui sont à la table. L'hôte ouvre « Gérer » pour nommer un autre hôte ou exclure quelqu'un. */
export function sieges(r: Room, me: Me, hote: boolean, o: { gere: number; ouvre: (id: number) => void; range: (s: Seat) => void; nomme: (s: Seat) => void; exclut: (s: Seat) => void; /** Il gêne : le faire taire, le bloquer, le signaler */ gene: (s: Seat) => void }): HTMLElement {
  const etat = (x: Seat) => !x.on ? 'absent' : x.abs ? 'joue seul' : x.where === 'partie' ? 'en partie' : x.ready ? 'prêt' : x.host ? '' : 'pas prêt';
  return h('ul.seats', null, ...r.seats.filter((s) => !s.spec).map((x) => { const autre = hote && x.id !== me.id && !x.bot, on = o.gere === x.id;
    return h(`li${x.id === me.id ? '.me' : ''}${x.ready ? '.pret' : ''}`, null, h('div.sn', null, h('b', null, brut(x.name)), rangee(x.badges), x.host ? h('span.tag', null, 'Hôte') : null, x.bot ? h('span.tag', null, 'Robot') : null, x.mj ? h('span.tag.tmj', null, 'Maître du Donjon') : null, h('span.st', null, etat(x))),
      h('div.sf', null, ...(x.mj ? [h('span.pf.pmj', { html: A.maitreFull(x.tenue ?? TENUE_BASE) })] : x.team.map((id) => pf(id, x.epi?.includes(id))))), x.bot ? null : h('div.sdr', null, vignette(x.name, x.taverne ?? 0), autre ? h('button.link.sge', { 'aria-expanded': String(on), 'aria-label': `Gérer ${x.name}`, onclick: () => o.ouvre(on ? 0 : x.id) }, on ? 'Replier' : 'Gérer') : x.id !== me.id ? h('button.link.sge', { 'aria-label': `Gérer ${x.name}`, onclick: () => o.gene(x) }, 'Gérer') : null),
      hote && x.bot && !r.play ? h('div.sa', null, h('button.btn.sm.red', { onclick: () => o.range(x) }, 'Ranger le robot')) : autre && on ? h('div.sa', null, h('button.btn.sm', { onclick: () => o.nomme(x) }, x.host ? 'Retirer hôte' : 'Nommer hôte'), h('button.btn.sm', { onclick: () => o.gene(x) }, 'Un souci ?'), h('button.btn.sm.red', { onclick: () => o.exclut(x) }, 'Exclure')) : null); }));
}
/** Les salons où l'on peut entrer tout de suite */
export const libres = (l: Salon[] | null): Salon[] => (l ?? []).filter((s) => s.t === null && !s.non).slice(0, 3);
export function salonsLibres(l: Salon[], o: { entre: (s: Salon) => void; tout: () => void }): HTMLElement {
  return h('div.souv', null, h('div.shead', null, h('h3', null, 'Salons ouverts'), h('button.btn.sm.trv', { onclick: o.tout }, 'Trouver un salon')),
    l.length ? h('ul', null, ...l.map((s) => h('li', null, h(`span.sap${s.bat ? '.sab' : ''}`, { 'aria-hidden': 'true', html: s.bat ? A.svgWrap(A.border(chateauB('cour'), 'neutre', .6), CADRE_BAT.chateau.join(' ')) : A.paysage(s.region) }), h('span.sod', null, h('b', null, ...(laLangue() === 'fr' ? ['Salon ', brut(deNom(s.hote))] : [brut(s.hote)])), h('span', null, s.bat ? 'Bataille de château' : s.contre ? 'Contre le Maître' : REGIONS[s.region].nom), h('small', null, `${s.n} sur ${s.bat ?? MAX_PLAYERS}`)), h('button.btn.sm', { onclick: () => o.entre(s) }, 'Entrer')))) : h('p.hint', null, 'Personne n’attend en ce moment. Ouvre le tien : quelqu’un finira bien par venir.'));
}
/** Sur un petit écran : ce qui est choisi, et de quoi en changer. Chaque carte ouvre sa colonne. */
export function resumes(o: Mienne & { mode: Mode; la: RegionId; camp: Camp; choix: boolean; /** Qui est contre qui, à la bataille */ bataille: Kid; /** D'autres joueurs sont là */ amis: boolean; maitre: Seat | undefined; /** Les cartes de ce mode, ce qui les ouvre, et ce qui se passe quand on en touche une */ cartes: readonly RegionId[]; zones: Zones; va: (k: RegionId) => void; /** Difficulté et malédiction */ reglages: Kid; joue: boolean; room: Room | null; moi: number; ouvre: (p: Panneau) => void }): HTMLElement {
  const bat = o.mode === 'bataille', dit = o.room?.chat.at(-1), carte = (k: Exclude<Panneau, ''>, cls: string, ...kids: Kid[]) => h(`button.sheet.rsc.${cls}`, { 'aria-haspopup': 'dialog', onclick: () => o.ouvre(k) }, ...kids), titre = (lien: string, ...t: Kid[]) => [h('b', null, ...t), h('i.rch', null, lien)];
  return h('div.rsm', null,
    /* les autres cartes se voient tout de suite, sous l'image : sans elles, personne ne devinait qu'il y en a d'autres */
    h(`div.sheet.rcw${bat ? '' : `.n${o.cartes.length}`}`, null, carte('carte', 'rca', h('span.rcv', { 'aria-hidden': 'true', html: A.paysage(o.la) }), h('span.rct', null, ...titre(bat && o.choix ? 'Changer' : 'Voir', bat ? 'Bataille de château' : REGIONS[o.la].nom), bat ? h('span', null, o.bataille) : null)),
      bat ? null : vignettes(o.cartes, { ...o.zones, la: o.la, vue: o.la, va: o.va }), bat ? null : h('p.rbut', null, h('em', null, 'Le but'), ' ', but(o.la, o.camp))),
    o.mode === 'contre' ? carte('carte', 'rma', art(A.maitreFull(o.maitre?.tenue ?? TENUE_BASE), 'rmi'), h('span.rct', null, ...titre(o.maitre ? 'Voir' : 'Choisir', 'Le Maître'), h('span', null, o.maitre ? brut(o.maitre.name) : 'Personne ne tient l’encrier.'))) : bat ? null : o.reglages,
    carte('equipe', 'req', h('span.rct', null, ...titre(o.joue ? 'Changer' : 'Voir', o.joue ? 'Ton équipe' : 'Les héros')), o.joue ? h('span.rpl', null, ...Array.from({ length: cases(o) }, (_, i) => { const id = o.team[i]; return id ? h('span.rpp', { title: HEROES[id].nom }, h('span', { html: A.portrait(id, o.tenue(id)) }), pastille(postes(id)[0])) : i < o.max ? h('span.rpp.vide', null, '+') : h('span.rpp.bloq', { html: CADENAS }); })) : null),
    carte('salon', 'rsa', h('span.rct', null, ...titre(!o.amis ? 'Ouvrir' : 'Voir', ...(!o.amis || !o.room ? ['Avec des amis'] : ['Salon ', h('span.cod', null, brut(o.room.code))])), !o.amis || !o.room ? h('span', null, 'Inviter, ou entrer un code.') : h('span.rsj', null, ...o.room.seats.filter((s) => !s.spec).map((s) => h(`i${s.id === o.moi ? '.moi' : ''}${s.on && (s.ready || s.host) ? '.pret' : ''}`, null, brut(s.name))))), o.amis && dit ? h('span.rdi', null, h('b', null, brut(`${dit.n} : `)), brut(dit.m)) : null));
}
