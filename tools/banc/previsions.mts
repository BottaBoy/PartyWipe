// Avant de lancer une grande série : combien de temps, et jusqu'où on y verra clair.
import type { Fiche } from './partie.mts'; import { PEU, type Demande } from './plan.mts'; import { SUITE_B } from './champions.mts';
import type { RegionId } from '../../packages/engine/src/index.ts';
/** Secondes de calcul d'une partie, mesurées le 01/01/2027. Une équipe seule ; à huit, il en faut un peu plus de deux fois plus. */
const COUT: Record<RegionId, number> = { plaine: 4.9, montagne: 3.8, trone: 4.7, village: 1.3, convoi: 2.6, archives: 1.4, bois: .8, sommet: 2.9 }, COUT_B = 17;
export const cout = (f: Fiche): number => f.suite === SUITE_B ? COUT_B : COUT[f.carte] * (1 + .42 * Math.log2(f.equipes.length));
export interface Prevision { cout: (f: Fiche) => number; /** Secondes de calcul, sur un seul cœur */ calcul: number; precision: string[] }
export const prevision = (_tout: Fiche[], _d: Demande, reste: Fiche[]): Prevision => ({ cout, calcul: reste.reduce((a, f) => a + cout(f), 0), precision: [] }); void PEU;
