// Reprendre son souffle : une équipe que personne n'a touchée depuis quelques secondes, et que rien ne menace, se soigne vite.
import { MOBS } from './data';
import { DT, alive, d2, healHero, type Game, type Party } from './game';
import { say } from './events';

/** Secondes sans prendre un coup avant de se soigner, et part de la vie rendue à chaque seconde */
export const CALME = 4, SOUFFLE = .1;
/** Contre le Maître, tout le monde souffle moins bien : il regarde */
export const CALME_MJ = 7, SOUFFLE_MJ = .05;
/** Un monstre plus près que ça, et le combat continue. Un boss inquiète de plus loin. */
export const PRES_DANGER = 150, PRES_BOSS = 620;
/** Quelque chose de méchant et de réveillé est tout près de cette équipe, ou un piège vient de se poser à côté */
export const menacee = (g: Game, p: Party): boolean => g.zones.some((z) => z.foe && (z.k === 'alerte' || z.k === 'flammes' || z.k === 'confiture') && d2(z, p) < (z.r + 60) ** 2) || g.mobs.some((m) => m.hp > 0 && !m.dort && m.born <= 1.2 && MOBS[m.k].degats > 0 && !(m.k === 'tresorier' && m.fixe) && d2(m, p) < (MOBS[m.k].boss ? PRES_BOSS : PRES_DANGER) ** 2);
export function reposStep(g: Game): void {
  const attente = g.mj ? CALME_MJ : CALME, part = g.mj ? SOUFFLE_MJ : SOUFFLE;
  for (const p of g.players) {
    if (!alive(p) || p.vent || menacee(g, p)) { p.calme = 0; continue; } p.calme = (p.calme ?? 0) + DT; if (p.calme < attente) { p.souT = 0; continue; }
    p.souT = (p.souT ?? 0) - DT; if (p.souT > 0) continue; p.souT = 1; if (!p.heroes.some((h) => h.dead <= 0 && h.hp < h.max)) continue;
    for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * part);
    if (!p.souN) { p.souN = true; say(g, 'Plus personne aux trousses : l’équipe reprend son souffle, et se soigne vite.', 'bien', p.id); }
  }
}
