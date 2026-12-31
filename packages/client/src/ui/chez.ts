// Chez qui la partie se calcule : l'appareil d'un joueur fait tourner la partie de tout le salon. L'hôte peut choisir lequel.
import { brut, h } from './dom';
import type { Room } from './net';
/** Un ordinateur : il garde sa partie en marche quand la page est derrière une autre, et sa liaison tient mieux */
export const ordinateur = (): boolean => !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
export function chezQui(r: Room, moi: number, hote: boolean, choisit: (id: number) => void): HTMLElement | null {
  if (r.chez === undefined || r.seats.filter((s) => !s.bot).length < 2) return null; const s = r.seats.find((x) => x.id === r.chez), l = r.seats.filter((x) => x.machine), nom = (x: { id: number; name: string }) => x.id === moi ? h('span', null, 'toi') : brut(x.name);
  return h('div.chez', null, h('label', hote && !r.play && l.length > 1 ? { for: 'chez' } : null, 'La partie tourne chez'), ' ', hote && !r.play && l.length > 1 ? h('select', { id: 'chez', onchange: (e: Event) => choisit(Number((e.target as HTMLSelectElement).value)) }, ...l.map((x) => h('option', { value: x.id, selected: x.id === r.chez }, brut(x.name)))) : h('b', null, s ? nom(s) : 'le serveur'),
    s?.id === moi ? h('p.hint', null, s.machine === 1 ? 'Ton téléphone fait tourner la partie pour tout le monde. Garde le jeu à l’écran, et reste en Wi-Fi si tu peux.' : 'Ton ordinateur fait tourner la partie pour tout le monde. Garde le jeu ouvert.') : null);
}
