// Au salon : qui joue, qui regarde, et comment passer de l'un à l'autre. Une fois la partie lancée, plus rien ne change.
import { MAX_PLAYERS, MAX_SPECTATEURS, herosMax, tableMax } from '@pw/engine';
import { brut, h } from './dom';
import type { Room, Seat } from './net';
export const joueurs = (r: Room | null): Seat[] => r?.seats.filter((s) => !s.spec) ?? [];
export const regardent = (r: Room | null): Seat[] => r?.seats.filter((s) => s.spec) ?? [];
const equipes = (r: Room): number => Math.max(1, joueurs(r).filter((q) => !q.mj).length);
/** Combien de héros en tout à cette table */
export const enTout = (r: Room): number => tableMax(equipes(r));
/** Combien de héros au plus par équipe à cette table */
export const chacun = (r: Room): number => herosMax(equipes(r));
/** Combien de héros ce joueur peut amener, avec ce que les autres ont déjà pris */
export const placesDe = (r: Room, moi: Seat, seules: number): number => joueurs(r).length === 1 ? seules : Math.max(1, Math.min(chacun(r), enTout(r) - joueurs(r).reduce((a, q) => a + (q === moi || q.mj || moi.mj ? 0 : q.bot ? 1 : q.team.length), 0)));
/** La liste des spectateurs, et le bouton pour changer de côté */
export function spectateurs(r: Room, moi: Seat | undefined, o: { change: (v: boolean) => void; exclure: (s: Seat) => void; gene: (s: Seat) => void }): HTMLElement | null {
  const l = regardent(r), J = joueurs(r), libre = J.length < MAX_PLAYERS; if (!moi || (r.seats.length < 2)) return null;
  const bouton = r.play ? null : moi.spec ? h('button.btn.sm.go', { disabled: !libre, onclick: () => o.change(false) }, libre ? 'Prendre une place de joueur' : 'Toutes les places sont prises') : J.filter((s) => !s.bot).length > 1 && l.length < MAX_SPECTATEURS ? h('button.link', { onclick: () => o.change(true) }, 'Regarder sans jouer') : null;
  if (!l.length) return bouton && h('div.regard', null, bouton);
  return h('div.regard.plein', null, h('b', null, `Spectateurs, ${l.length} sur ${MAX_SPECTATEURS}`), h('ul', null, ...l.map((s) => h(`li${s.id === moi.id ? '.me' : ''}`, null, h('b', null, brut(s.name)), h('span.st', null, !s.on ? 'absent' : s.where === 'partie' ? 'regarde' : ''), s.id !== moi.id ? h('button.link.sge', { 'aria-label': `Gérer ${s.name}`, onclick: () => o.gene(s) }, 'Gérer') : null, moi.host && s.id !== moi.id ? h('button.btn.sm.red', { onclick: () => o.exclure(s) }, 'Exclure') : null))), moi.spec ? h('p.hint', null, r.play ? 'Tu peux regarder la partie. Les places se choisissent avant de partir.' : 'La partie s’ouvrira toute seule. Tu verras tout, sans jouer.') : null, bouton);
}
