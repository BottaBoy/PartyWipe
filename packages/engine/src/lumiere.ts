// La lumière : au Bois Éteint, chaque héros ne voit qu'un petit rond autour de lui, et tout le reste est noir. On ne vise que ce qu'on voit. Une torche agrandit le rond de toute l'équipe, quelques secondes.
import { MOBS } from './data';
import { estDonjon } from './donjon';
import { DT, d2, type Game } from './game';
import { fx } from './events';
import { regionDe } from './regions';

/** Rayon de vue d'un héros tout seul ; ce qu'ajoutent une torche, puis la fin du noir quand la lune est revenue */
export const LUEUR = 150, TORCHE = 105, AUBE = 120;
/** Ce que voient en plus les héros près d'Ombeline, et près de Claire Delune. Les deux s'ajoutent ; deux fois la même ne compte qu'une fois. */
export const VUE_OMBRE = 110, VUE_LUNE = 45, PORTEE_VUE = 320;
/** Une lanterne allumée, une grande bougie, une luciole */
export const R_LANTERNE = 330, R_BOUGIE = 205, R_LUCIOLE = 64;
/** Ce que mangent de la vue la malédiction « Nuit noire » et la bougie que souffle le Maître */
export const ENCRE_NUIT = 42;
/** Une torche baisse pendant ses dernières secondes */
const FAIBLIT = 5;
export interface Feu { x: number; y: number; r: number }
export const enBois = (g: Game): boolean => regionDe(g.seed) === 'bois';

/** Ce que gagne la vue de celui qui est là : Ombeline beaucoup, Claire Delune un peu, chacune une seule fois, de n'importe quelle équipe */
export function bonusVue(g: Game, o: { x: number; y: number }): number {
  let ombre = 0, lune = 0; for (const p of g.players) for (const h of p.heroes) if (h.dead <= 0 && (h.id === 'ombeline' ? !ombre : h.id === 'lune' && !lune) && d2(h, o) < PORTEE_VUE * PORTEE_VUE) { if (h.id === 'ombeline') ombre = VUE_OMBRE; else lune = VUE_LUNE; }
  return ombre + lune;
}
/** Les lumières qui ne bougent pas avec les héros */
export const clartes = (g: Game): Feu[] => [...(g.choses ?? []).filter((c) => (c.k === 'lanterne' || c.k === 'bougie') && c.st === 2).map((c) => ({ x: c.x, y: c.y, r: c.k === 'lanterne' ? R_LANTERNE : R_BOUGIE })), ...g.mobs.filter((m) => m.k === 'luciole' && m.hp > 0).map((m) => ({ x: m.x, y: m.y, r: R_LUCIOLE }))];
/** À chaque pas : jusqu'où voit chaque héros, et quels monstres sont dans le noir */
export function lumiere(g: Game): void {
  if (!enBois(g)) return; if (estDonjon(g.lieu)) { for (const m of g.mobs) m.noir = false; return; } // les donjons ont l'éclairage de secours, et la torche attend dehors
  const L = clartes(g), aube = (g.bois?.ph === 'fete' ? AUBE : 0) - (g.mal === 'nuit' || (g.mj?.nuit ?? 0) > 0 ? ENCRE_NUIT : 0);
  g.players.forEach((p, i) => {
    if ((p.torche ?? 0) > 0) { p.torche! -= DT; if (p.torche! <= 0) { p.torche = 0; fx(g, 'torchefin', p.x, p.y, i); } } const t = TORCHE * Math.min(1, (p.torche ?? 0) / FAIBLIT);
    for (const h of p.heroes) { const but = h.dead > 0 ? 0 : LUEUR + aube + t + bonusVue(g, h), v = h.vu ?? but; h.vu = v + (but - v) * Math.min(1, DT * 4); if (h.dead <= 0) L.push({ x: h.x, y: h.y, r: h.vu }); }
  });
  for (const m of g.mobs) { const r = MOBS[m.k].r * .6; m.noir = !L.some((f) => (f.x - m.x) ** 2 + (f.y - m.y) ** 2 < (f.r + r) ** 2); if (m.k === 'penombre' && !m.noir) m.slow = Math.max(m.slow, .15); }
}
