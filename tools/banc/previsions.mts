// Avant de lancer une grande série : combien de temps, et jusqu'où on y verra clair.
import type { Fiche } from './partie.mts'; import type { Demande } from './plan.mts'; import { SUITE_B } from './champions.mts'; import { verdict, type Heros } from './statistiques.mts';
import type { RegionId } from '../../packages/engine/src/index.ts';
/** Secondes de calcul d'une partie, mesurées le 01/01/2027. Une équipe seule ; à huit, il en faut un peu plus de deux fois plus. */
const COUT: Record<RegionId, number> = { plaine: 4.9, montagne: 3.8, trone: 4.7, village: 1.3, convoi: 2.6, archives: 1.4, bois: .8, sommet: 2.9 }, COUT_B = 17;
export const cout = (f: Fiche): number => f.suite === SUITE_B ? COUT_B : COUT[f.carte] * (1 + .42 * Math.log2(f.equipes.length));
/** Durée sur GitHub, en secondes : quatre parties à la fois par machine, des cœurs moitié plus lents qu'ici, et une minute et demie pour s'installer et réunir les résultats */
export const surGitHub = (calcul: number, machines: number): number => 90 + calcul * 1.45 / (machines * 4);
/** La part d'une machine sur `n` : chaque partie va à celle qui a le moins de travail, pour qu'elles finissent ensemble. Même liste, même partage. */
export const part = (l: Fiche[], k: number, n: number): Fiche[] => { const s = new Array<number>(n).fill(0); return l.filter((f) => { const m = s.indexOf(Math.min(...s)); s[m] += cout(f); return m === k - 1; }); };
export interface Prevision { cout: (f: Fiche) => number; /** Secondes de calcul, sur un seul cœur */ calcul: number; precision: string[] }
/** Largeur d'une fourchette à 95 %, en points, mesurée sur des résultats inventés (banc-equilibre.test.ts) : en général, sur une carte, à la Bataille, et pour un simple taux de victoire */
export const FLOU = { heros: 104, carte: 98, bataille: 62, taux: 98 } as const;
export function prevision(d: Demande, reste: Fiche[]): Prevision {
  const pres = (k: number, n: number): string => `à ${Math.max(1, Math.round(Math.min(50, k / Math.sqrt(n))))} points près`, L: string[] = [], m = (x: string) => d.modes.includes(x as never);
  if (m('cartes') || m('crans') || m('maledictions') || m('maitre')) L.push(`Chaque combinaison d’une carte sera connue ${pres(FLOU.taux, d.par)}.`);
  if (m('heros')) L.push(`Chaque héros sera connu ${pres(FLOU.heros, d.par * d.cartes.length)} ${d.cartes.length > 1 ? `en général, et ${pres(FLOU.carte, d.par)} sur une seule carte` : 'sur cette carte'}.`);
  if (m('bataille')) L.push(`À la Bataille de château, chaque héros sera connu ${pres(FLOU.bataille, d.par * d.formats.length / 3)}.`);
  return { cout, calcul: reste.reduce((a, f) => a + cout(f), 0), precision: L };
}
/** Combien de parties pour trancher, quand il reste des héros « pas sûrs » ? La fourchette rétrécit comme la racine du nombre de parties. */
export function conseil(H: Heros, tol: number): string {
  const vus = H.lignes.map((h) => h.n); if (Math.max(...vus) > Math.min(...vus) * 3) return ''; // quelques héros testés à part : les autres n'ont servi que de voisins
  const par = H.lignes.length ? Math.round(H.lignes.reduce((a, h) => a + h.n, 0) / H.lignes.length / H.cartes.length) : 0, faut = Math.ceil(par * (H.flou / (tol * .6)) ** 2 / 10) * 10; return faut > par * 1.1 && H.lignes.some((h) => verdict(h.role_, tol) === 'pas sûr') ? `Pour conclure sur presque tous : ${faut} parties par héros et par carte, contre ${par} ici.` : '';
}
