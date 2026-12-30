// Ce qu'il faut réussir sur la carte choisie : au salon sous la carte, et dans la pause.
import { MJ_DUREE, REGIONS, type RegionId } from '@pw/engine';
import { ecrit, h } from './dom';
/** Qui joue contre qui : personne ne tient l'encrier, je suis avec les héros, ou je suis le Maître */
export type Camp = '' | 'heros' | 'maitre';
const MIN = MJ_DUREE / 60, CONTRE: Record<'heros' | 'maitre', { but: string; etapes: readonly string[] }> = {
  heros: { but: `Tenez ${MIN} minutes, puis battez le Maître en personne.`, etapes: ['Le Maître pose ses monstres et ses pièges où il veut.', `À ${MIN} minutes, il vient se battre lui-même.`, 'Battez-le, et la partie est gagnée.'] },
  maitre: { but: 'Mets toutes les équipes au tapis avant qu’elles ne te battent.', etapes: ['Pose des monstres et des pièges sur la carte. Tout se paie en encre.', `À ${MIN} minutes, tu viens te battre toi-même.`, 'Si toutes les équipes tombent, tu as gagné.'] },
};
/** Au salon, sur un petit écran, les étapes se déplient. Le choix tient tant que la page est ouverte : le salon se redessine souvent. */
let ouvert = false;
/** Le but seul, pour le résumé d'un petit écran */
export const but = (la: RegionId, camp: Camp = ''): string => (camp ? CONTRE[camp] : REGIONS[la]).but;
/** Le but en une phrase, et les trois étapes. pli : elles restent repliées s'il n'y a pas la place */
export function objectif(la: RegionId, camp: Camp = '', pli = false): HTMLElement {
  const o = camp ? CONTRE[camp] : REGIONS[la], b = pli ? h('button.link', { 'aria-expanded': String(ouvert), onclick: () => { ouvert = !ouvert; e.classList.toggle('ouvert', ouvert); b!.setAttribute('aria-expanded', String(ouvert)); ecrit(b!, ouvert ? 'Replier' : 'Comment faire ?'); } }, ouvert ? 'Replier' : 'Comment faire ?') : null;
  const e = h(`section.but${pli ? `.pli${ouvert ? '.ouvert' : ''}` : ''}`, { 'aria-label': 'Le but de la partie' }, h('p', null, h('b', null, 'Le but'), ' ', o.but, b ? [' ', b] : null), h('ol.etapes', null, ...o.etapes.map((x) => h('li', null, x)))); return e;
}
