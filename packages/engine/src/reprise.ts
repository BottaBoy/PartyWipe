// Une partie commencée avant une mise à jour, et reprise après : ce qui n'existe plus change de métier, ou s'en va.
import { MOBS, type MobId } from './data';
import type { Game, Item, Mob } from './game';

/** Qui a pris la place de qui */
const RELEVE: Record<string, MobId> = { demenageur: 'jardinier' };
const connus = (l: Mob[]): Mob[] => l.filter((m) => { const k = RELEVE[m.k]; if (k) { m.k = k; m.st = ''; m.stT = 1.5; } return Object.hasOwn(MOBS, m.k); });
/** À passer sur toute partie relue d'un fichier, avant d'y toucher */
export function reprise(g: Game): Game {
  g.mobs = connus(g.mobs); if (g.dehors) g.dehors.mobs = connus(g.dehors.mobs); if (g.neutres) g.neutres = connus(g.neutres);
  const V = g as Game & { loot?: { it: Item }[] }; for (const l of V.loot ?? []) for (const p of g.players) p.items.push({ ...l.it }); delete V.loot; // on ne tire plus les objets au sort entre joueurs : celui qui attendait est pour tout le monde
  if (g.arch) { for (const c of g.arch.ch) if (!(c.st as number)) c.st = 1; const C = g.choses?.find((c) => c.k === 'catalogue'); if (C && !C.st) { C.st = 1; C.pr = 0; } } // le catalogue ne donne plus de fiches : on sait tout de suite où sont les livres
  const s = g.mj?.suite as Record<string, string | undefined> | undefined; if (s) for (const k of Object.keys(s)) if (s[k] && RELEVE[s[k]!]) s[k] = RELEVE[s[k]!]; return g;
}
