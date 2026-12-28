// « Rassemblement ! » : d'un geste, toute l'équipe se serre sur un point, le temps d'esquiver un piège ou une attaque de zone.
// Un héros occupé par un geste qui le déplace (galop autour de l'équipe, saut, nuée, charge…) finit d'abord, puis il rejoint les autres.
import { alive, dernier, type Game, type Hero, type Party } from './game';

/** Secondes passées serrés */
export const RASS = 1.5;
/** Puis les secondes où ils refusent de recommencer */
export const REPOS_R = 2;
/** Écart au centre, pour qu'on distingue encore chacun, et vitesse en plus pour y courir */
export const SERRES = 15, HATE = 430;
/** Le joueur appelle : tous ses héros debout se rassemblent. Tant qu'ils sont serrés, puis pendant les deux secondes d'après, appeler ne fait rien. */
export function rassemble(g: Game, id: string): boolean {
  const pi = g.players.findIndex((q) => q.id === id), p = g.players[pi]; if (!p || g.over || !alive(p) || dernier(p) || (p.rasR ?? 0) > 0) return false;
  p.ras = RASS; p.rasR = RASS + REPOS_R; for (const h of p.heroes) if (h.dead <= 0) h.ras = RASS;
  g.ev.push({ e: 'x', k: 'rassemble', x: Math.round(p.x), y: Math.round(p.y), p: pi }); return true;
}
/** Sa place dans le groupe : un tout petit cercle autour du chef d'équipe */
export function place(p: Party, h: Hero): { x: number; y: number } {
  const l = p.heroes.filter((q) => q.dead <= 0), i = l.indexOf(h), a = i / Math.max(1, l.length) * 6.283 + 1.57, r = l.length > 1 ? SERRES : 0; return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * .8 };
}
