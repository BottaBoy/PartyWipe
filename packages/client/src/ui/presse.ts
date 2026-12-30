// Les zones qui s'ouvrent en jouant, et ce qui arrive à une équipe trop pressée.
import { CLES, MALUS, MJ_REGIONS, REGIONS, TENIR, presseEffet, presseTexte, type RegionId, type Result } from '@pw/engine';
import * as A from '../art/art';
import { signe } from '../art/signes';
import { art, clock, h } from './dom';
export const CADENAS = '<svg viewBox="0 0 24 24"><path d="M7,11V8a5,5 0 0 1 10,0V11" fill="none" stroke="#3A2010" stroke-width="3"/><rect x="4" y="11" width="16" height="11" rx="2.500" fill="#F2C54B" stroke="#3A2010" stroke-width="2.500"/></svg>';
export interface Zones { /** Zones qu'un hôte peut choisir, et celles que ce joueur a ouvertes */ zones: RegionId[]; miennes: RegionId[]; /** « Contre le Maître » : pas de zone à scénario */ contre?: boolean; record: number }
/** Une carte ouverte dit ce qu'on y trouve ; une carte fermée, comment l'ouvrir */
export function acces(k: RegionId, o: Zones): { ouverte: boolean; dit: string } {
  const ouverte = o.zones.includes(k), c = CLES[k]; return { ouverte, dit: ouverte ? REGIONS[k].effet : o.contre && !MJ_REGIONS.includes(k) ? 'Pas contre le Maître : ici, l’histoire est déjà écrite.' : o.miennes.includes(k) ? 'Tu l’as ouverte, mais pas l’hôte. Seul un hôte peut y emmener le salon.' : c ? `${c.texte}${k === 'montagne' && o.record && o.record < TENIR ? ` Ton record : ${clock(o.record)}.` : ''}` : REGIONS[k].effet };
}
/** Toutes les cartes, en petit. Toucher une carte la montre en grand ; si elle est ouverte et que je suis l'hôte, on y va. */
export function vignettes(l: readonly RegionId[], o: Zones & { la: RegionId; vue: RegionId; va: (k: RegionId) => void }): HTMLElement {
  return h('div.regs', { role: 'group', 'aria-label': 'Choisir la région' }, ...l.map((k) => { const on = k === o.la, { ouverte, dit } = acces(k, o);
    return h(`button.reg${on ? '.on' : ''}${ouverte ? '' : '.close'}${k === o.vue ? '.vue' : ''}`, { 'aria-pressed': String(on), title: dit, onclick: () => o.va(k) }, h('span.rpay', { html: A.paysage(k) }), ouverte ? null : h('span.rcad', { 'aria-hidden': 'true', html: CADENAS }), h('b', { 'aria-hidden': 'true' }, REGIONS[k].nom.replace(/(Déména)(gement)/, '$1\u00AD$2')), h('span.sr', null, REGIONS[k].nom), h('span.sr', null, dit)); }));
}
/** Au salon : qui n'a pas ouvert la zone, et ce que ça coûte */
export const avis = (noms: string[]): HTMLElement | null => noms.length ? h('div.presse', { role: 'status' }, art(signe('presse'), 'pri'), h('span', null, h('b', null, presseTexte(noms)), h('span', null, presseEffet))) : null;
export const pressePuce = `−${MALUS * 100} %`;
export const presseAnnonce = (noms: string[]) => ({ k: 'presse', sur: `Équipe pressée, ${pressePuce}`, titre: 'Bien pressés !', texte: presseTexte(noms), gain: presseEffet, ms: 7000, mal: true });
export const presseFiche = (noms: string[], ferme: () => void): HTMLElement => h('div.sheet', null, h('div.shead', null, h('h2', null, 'Équipe pressée'), h('button.x', { 'aria-label': 'Fermer', onclick: ferme }, '✕')), h('div.malg', null, art(signe('presse'), 'mi')), h('p', null, presseTexte(noms)), h('p', null, h('b', null, presseEffet)), h('p.hint', null, 'Le malus dure toute la partie. Il part dès que tout le monde a ouvert la zone.'));
/** Écran de fin : une zone vient de s'ouvrir, ou l'équipe était pressée */
export function finZones(r: Result): (HTMLElement | null)[] {
  return [...(r.zones ?? []).map((k) => h('div.wmal.wzo', null, h('span.wpay', { html: A.paysage(k) }), h('span', null, h('small', null, 'Nouvelle zone ouverte'), h('b', null, REGIONS[k].nom), h('span', null, 'Choisis-la au salon, sous « Où partir ? ».')))), r.presse?.length ? h('div.wmal', null, art(signe('presse'), 'mi'), h('span', null, h('small', null, 'Équipe pressée'), h('b', null, pressePuce), h('span', null, `${presseTexte(r.presse)} ${presseEffet}`))) : null];
}
