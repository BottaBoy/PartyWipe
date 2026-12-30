// « Trouver un salon » : la liste des salons ouverts, le mot de passe à l'entrée, et le réglage de l'hôte.
import { CRANS, HEROES, MAX_PLAYERS, deNom, REGIONS, REGION_IDS, type HeroId, type RegionId } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { pf } from './compo';
import { art, brut, clock, h } from './dom';
import { laLangue } from '../i18n/tr';
import type { Room } from './net';
/** Une ligne de la liste. `non` : ce qui empêche ce joueur d'entrer. */
export interface Salon { no: string; hote: string; region: RegionId; cran: number; maudit: boolean; contre: boolean; n: number; spec: number; team: HeroId[]; /** Durée de la partie en cours */ t: number | null; /** Fermé par un mot de passe */ cle: boolean; non?: 'zone' | 'plein' | 'exclu' }
export interface Tri { attente: boolean; libre: boolean; carte: RegionId | '' }
const CLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7,11V8a5,5 0 0 1 10,0V11" fill="none" stroke="#3A2010" stroke-width="3"/><rect x="4" y="11" width="16" height="11" rx="2.500" fill="#F2C54B" stroke="#3A2010" stroke-width="2.500"/></svg>', COCHE = '<svg viewBox="0 0 24 24"><path d="M3,13L10,20L22,4" fill="none" stroke="#2F6B1E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NON = { zone: 'Tu n’as pas encore ouvert cette carte', plein: 'Complet', exclu: 'Tu en as été exclu' };
const garde = (l: Salon[], t: Tri): Salon[] => l.filter((s) => (!t.attente || s.t === null) && (!t.libre || !s.cle) && (!t.carte || s.region === t.carte));
const ligne = (s: Salon, entre: (s: Salon) => void): HTMLElement => {
  const plein = s.n >= MAX_PLAYERS, joue = s.t !== null; return h(`li${s.non ? '.non' : ''}${joue ? '.joue' : ''}`, null, h('span.sap', { html: A.paysage(s.region), 'aria-hidden': 'true' }),
    h('div.sat', null, h('b.san', null, ...(laLangue() === 'fr' ? ['Salon ', brut(deNom(s.hote))] : [brut(s.hote)])), h('span', null, REGIONS[s.region].nom), h('div.sag', null, s.cle ? h('span.tag', null, art(CLE, 'cl'), 'Mot de passe') : null, joue ? h('span.tag.vif', null, `En partie, ${clock(s.t!)}`) : null, s.contre ? h('span.tag', null, 'Contre le Maître') : null, s.cran ? h('span.tag', null, `Cran ${s.cran} : ${CRANS[s.cran - 1].nom}`) : null, s.maudit ? h('span.tag', null, 'Maudite') : null)),
    h('div.sah', { role: 'img', 'aria-label': `Héros choisis : ${s.team.map((x) => HEROES[x].nom).join(', ')}` }, ...s.team.map((x) => pf(x))),
    h('div.sae', null, h('span', null, h('b', null, `${s.n} sur ${MAX_PLAYERS}`), s.spec ? h('small', null, `${s.spec} spectateur${s.spec > 1 ? 's' : ''}`) : null), s.non ? h('p.hint', null, NON[s.non]) : h(`button.btn.sm${joue || plein ? '' : '.go'}`, { onclick: () => entre(s) }, joue || plein ? 'Regarder' : 'Entrer')));
};
/** La page. `ouvert` : mon propre salon est déjà dans la liste des autres. */
export function pageSalons(l: Salon[] | null, t: Tri, o: { ouvert: boolean; hote: boolean; seul: boolean; trie: (t: Tri) => void; entre: (s: Salon) => void; ouvre: () => void; regle: () => void }): HTMLElement[] {
  const v = l ? garde(l, t) : [], puce = (on: boolean, nom: string, n: Tri) => h(`button.fil${on ? '.on' : ''}`, { 'aria-pressed': String(on), onclick: () => o.trie(n) }, h('b', null, nom)), la = new Set((l ?? []).map((s) => s.region));
  return [h('section.sheet.sal', null, h('div.shead', null, h('h2', null, l?.length ? `${l.length} salon${l.length > 1 ? 's' : ''} ouvert${l.length > 1 ? 's' : ''}` : 'Salons ouverts')),
    h('div.fils', { role: 'group', 'aria-label': 'Trier les salons' }, puce(t.attente, 'Qui attendent du monde', { ...t, attente: !t.attente }), puce(t.libre, 'Sans mot de passe', { ...t, libre: !t.libre }), h('select', { id: 'sc', 'aria-label': 'Carte', onchange: (e: Event) => o.trie({ ...t, carte: (e.target as HTMLSelectElement).value as RegionId | '' }) }, h('option', { value: '' }, 'Toutes les cartes'), ...REGION_IDS.filter((k) => la.has(k) || k === t.carte).map((k) => h('option', { value: k, selected: t.carte === k }, REGIONS[k].nom)))),
    !l ? h('p', null, 'Le portier fait le tour des tables…') : v.length ? h('ul.sals', null, ...v.map((s) => ligne(s, o.entre))) : h('div.savide', null, art(signe('paravent'), 'savi'), h('p', null, l.length ? 'Aucun salon ne correspond. Enlève un filtre.' : 'Aucun salon ouvert pour l’instant. Ouvre le tien : les prochains te trouveront ici.'))),
  h('section.sheet', null, h('h2', null, 'Ton salon'), h('p', null, o.ouvert ? 'Il est dans la liste des autres joueurs. Toi, tu ne l’y vois pas.' : o.seul ? 'Il est fermé : on n’y entre qu’avec ton lien. Ouvre-le, et n’importe qui pourra te rejoindre.' : 'Il est fermé : on n’y entre qu’avec le lien ou une invitation.'), o.ouvert || !o.hote ? h('button.btn', { onclick: o.regle }, 'Aller au salon') : h('div.row', null, h('button.btn.go', { onclick: o.ouvre }, 'Ouvrir mon salon à tous'), h('button.btn', { onclick: o.regle }, 'Régler l’entrée')))];
}
/** Le mot de passe demandé à l'entrée. La fenêtre reste ouverte tant que ce n'est pas le bon. */
export function demandeMdp(s: Salon, envoie: (mdp: string) => void): { refus: (m: string) => void; ferme: () => void } {
  const ferme = () => { removeEventListener('keydown', key, true); d.remove(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ferme(); } }, err = h('p.err', { role: 'alert' }), i = h<HTMLInputElement>('input', { id: 'smdp', 'aria-label': 'Mot de passe du salon', maxlength: 20, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const d = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mot de passe du salon', onclick: (e: Event) => { if (e.target === d) ferme(); } }, h('form.sheet', { onsubmit: (e: Event) => { e.preventDefault(); err.textContent = ''; if (i.value.trim()) envoie(i.value); } }, h('h2', null, 'Le mot de passe ?'), h('p', null, 'L’hôte l’a donné à qui il voulait. Le portier, lui, ne sait pas lire sur les lèvres.'), i, err, h('div.row', null, h('button.btn', { onclick: ferme }, 'Annuler'), h('button.btn.go', { type: 'submit' }, 'Entrer'))));
  document.body.append(d); addEventListener('keydown', key, true); i.focus(); return { refus: (m) => { err.replaceChildren(h('span', null, m)); i.select(); }, ferme };
}
export type Entree = 'amis' | 'ouvert' | 'mdp';
/** « Qui peut entrer ? » : l'hôte choisit, les autres voient. `essai` : il a touché « mot de passe » sans en avoir encore écrit un. */
export function entree(r: Room, choix: boolean, essai: boolean, o: { envoie: (v: Entree, mdp: string, tous: boolean) => void; essaie: (v: boolean) => void }): HTMLElement {
  const la: Entree = r.porte ?? 'amis', vu: Entree = essai ? 'mdp' : la, tous = !!r.tous, mdp = r.mdp ?? '', b = (k: Entree, n: string) => h(`button.btn.sm${vu === k ? '.on' : ''}`, { role: 'radio', 'aria-checked': String(vu === k), disabled: !choix, onclick: () => { if (k === 'mdp') { if (la !== 'mdp') o.essaie(true); } else { o.essaie(false); o.envoie(k, '', tous); } } }, n);
  const dit = { amis: 'Avec ton lien, ton code ou une invitation. Le salon n’est dans aucune liste.', ouvert: 'Le salon est dans « Trouver un salon ». N’importe quel joueur peut entrer.', mdp: la === 'mdp' ? 'Le salon est dans « Trouver un salon ». Il faut le mot de passe pour entrer.' : 'Écris un mot de passe, et le salon entre dans la liste.' }[vu];
  const champ = h<HTMLInputElement>('input', { id: 'pmdp', 'aria-label': 'Mot de passe du salon', placeholder: 'Mot de passe du salon', maxlength: 20, required: true, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: mdp });
  return h('div.entree', null, h('h3', null, 'Qui peut entrer ?'), h('div.seg', { role: 'radiogroup', 'aria-label': 'Qui peut entrer ?' }, b('amis', 'Mes invités'), b('ouvert', 'Tout le monde'), b('mdp', 'Avec mot de passe')), h('p.hint', null, choix ? dit : `${dit} L’hôte choisit.`),
    choix && vu === 'mdp' ? h('form.row', { onsubmit: (e: Event) => { e.preventDefault(); if (champ.value.trim()) { o.essaie(false); o.envoie('mdp', champ.value, tous); } } }, champ, h('button.btn', { type: 'submit' }, la === 'mdp' ? 'Changer' : 'Valider')) : null,
    vu !== 'amis' ? h(`button.coche.ctous${tous ? '.on' : ''}`, { role: 'checkbox', 'aria-checked': String(tous), disabled: !choix || la === 'amis', onclick: () => o.envoie(la, mdp, !tous) }, h('span.case', { 'aria-hidden': 'true', html: tous ? COCHE : '' }), h('span', null, h('b', null, 'Accepter ceux qui n’ont pas débloqué la carte'), h('small', null, tous ? 'Ils entrent, mais toute l’équipe perd 20 % de ses forces sur cette carte.' : 'Seuls ceux qui ont ouvert cette carte peuvent entrer depuis la liste.'))) : null);
}
