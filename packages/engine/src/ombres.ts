// Les cartes qui racontent déjà une histoire. À Sainte-Méfiance et au Grand Déménagement, on a bien assez à lire : ni donjon, ni boss de passage, ni quête en plus. À la place des boss, une bande de petites ombres.
import { addMob, butinBoss, chaque, givesLevels, spawnPos, type Game, type Mob } from './game';
import { fx, say, up, type EvtId } from './events';
import { laisse } from './trepas';
import { regionDe } from './regions';
import { disent } from './repliques';
import { rand } from './rng';

/** Ici, seulement des vagues, des tombes et des processions */
export const simple = (g: { seed: number }): boolean => ['village', 'convoi'].includes(regionDe(g.seed));
/** Ici, aucune porte de donjon ne s'ouvre toute seule : la montagne du Dragon non plus n'a pas besoin de caves */
export const sansDonjon = (g: { seed: number }): boolean => simple(g) || histoireSeule(g) || regionDe(g.seed) === 'sommet';
/** Ici, rien ne détourne de l'histoire : ni porte de donjon, ni événement, ni tombe d'une autre équipe */
export const histoireSeule = (g: { seed: number }): boolean => regionDe(g.seed) === 'archives';
/** Les seuls événements qui restent sur une carte simple */
export const SIMPLES: EvtId[] = ['tombes', 'procession'];
/** Le loup-garou est battu, ou le péage est passé : la suite n'est plus que de la survie */
export const histoireFinie = (g: Game): boolean => g.vil?.ph === 'fete' || g.conv?.ph === 'fete';
/** L'histoire occupe déjà tout le monde : la nuit au village, un carrefour ou une coquille fermée sur la route. Rien d'autre ne commence. */
export const chapitre = (g: Game): boolean => simple(g) && (g.vil?.ph === 'nuit' || g.conv?.ph === 'coquille' || g.conv?.ph === 'choix');

/** Bandes autour d'une équipe seule, au début puis au plus ; ombres par bande, de même */
export const BANDES = [3, 5] as const, PAR_BANDE = [4, 7] as const;
export const resteOmbres = (g: Game): number => g.mobs.filter((m) => m.k === 'petiteombre' && m.hp > 0).length;
/** À l'heure où un boss serait sorti du château */
export function ombresStep(g: Game): void {
  if (g.bossT > 0) return; const act = up(g); if (!act.length || chapitre(g)) { g.bossT = 0; return; }
  const n = Math.max(1, Math.round(Math.min(BANDES[1], BANDES[0] + Math.floor(g.bossN / 2)) / Math.sqrt(act.length))), k = Math.min(PAR_BANDE[1], PAR_BANDE[0] + g.bossN);
  for (const p of act) { const a0 = rand(g) * 6.283; for (let i = 0; i < n; i++) { const c = spawnPos(g, p, a0 + i / n * 6.283, 430); fx(g, 'pouf', c.x, c.y); for (let j = 0; j < k; j++) { const a = j / k * 6.283; addMob(g, 'petiteombre', c.x + Math.cos(a) * 36, c.y + Math.sin(a) * 28); } } }
  g.bossN++; g.bossT = chaque(g.mal, g.cran); say(g, 'Des petites ombres ! Chassez-les toutes : la dernière laisse un coffre.', 'boss'); disent(g, 'boss');
}
/** Une de moins. À la dernière, le même butin qu'un boss. */
export function ombreChassee(g: Game, m: Mob): void { if (g.mobs.some((q) => q !== m && q.k === 'petiteombre' && q.hp > 0)) return; laisse(g, m, () => { for (const p of g.players) givesLevels(g, p, 1); butinBoss(g, m.x, m.y, 'Toutes les petites ombres sont chassées !'); }, .3); }
