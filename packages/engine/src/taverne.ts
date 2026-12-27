// La taverne à rebâtir : Pyrus l'a brûlée. Douze travaux, puis des étages sans fin. Chacun donne un tout petit bonus, pour toujours. Le reste, c'est pour la gloire, et pour les amis du salon.
import type { Mods } from './data';
export interface Travail { nom: string; blague: string; or: number }
const T = (nom: string, or: number, blague: string): Travail => ({ nom, or, blague });
export const TRAVAUX: Travail[] = [
  T('Balayer les cendres', 80, 'Il y en a partout. Pyrus aide. Il y en a plus.'),
  T('Remonter les murs', 150, 'Quatre murs. Le maçon en propose cinq.'),
  T('Poser un toit', 250, 'Il ne pleut plus dans la soupe.'),
  T('Une porte et une enseigne', 350, 'À la Poule en Retard. Ouvert dès qu’elle arrive.'),
  T('Des fenêtres fleuries', 480, 'On voit enfin qui part sans payer.'),
  T('Des tables et des tonneaux', 620, 'Chaque table a quatre pieds. Presque.'),
  T('Une cheminée', 780, 'La seule flamme autorisée. Pyrus la regarde beaucoup.'),
  T('Une écurie', 950, 'Il y a un cheval. Personne ne sait depuis quand.'),
  T('Un potager', 1150, 'Le druide parle aux citrouilles. Elles prennent leur temps pour répondre.'),
  T('Une scène pour le barde', 1400, 'Construite le plus loin possible des fenêtres.'),
  T('Une statue en or', 1700, 'C’est la Poule. Elle devait venir à l’inauguration.'),
  T('Des drapeaux et des guirlandes', 2000, 'La fête est ce soir. Hier aussi. Demain sans doute.'),
];
const ETAGES: [string, string][] = [
  ['la chambre du mage', 'Murs ignifugés. Lit ignifugé. Oreiller à remplacer.'], ['le bureau des contrats', 'Le tavernier y range les vieux boulots. Et un lit.'], ['la salle des armures', 'Ça sent le métal. Et un peu les pieds.'], ['la bibliothèque', 'Prière de lire cette ligne en silence.'],
  ['le dortoir des gobelins', 'Trente lits. Douze sont encore là.'], ['la cuisine d’en haut', 'Tallina voulait la même, avec vue.'], ['la suite royale', 'Un escargot a réservé. Il est en route.'], ['le grenier à fromage', 'Aucune fenêtre. C’est voulu.'],
  ['la salle de sieste', 'Firmin fait le mort. Ou pas. On n’ose pas vérifier.'], ['l’étage des chiens', 'Un seul chien. Il a exigé un étage.'], ['l’atelier', 'Tout y est normal pour l’époque. C’est écrit sur la porte.'], ['le balcon', 'Pour saluer la foule. La foule est une poule.'],
];
/** Le travail suivant, quand `n` sont finis. Après les douze premiers : un étage de plus, un peu plus cher à chaque fois. */
export function travail(n: number): Travail {
  if (n < TRAVAUX.length) return TRAVAUX[n]; const e = n - TRAVAUX.length, [nom, blague] = ETAGES[e % ETAGES.length];
  return { nom: `Étage ${e + 1} : ${nom}`, blague: e < ETAGES.length ? blague : `${blague} Encore.`, or: 2200 + 200 * e };
}
/** Ce que la taverne est devenue, en quelques mots */
export function etat(n: number): string {
  const e = n - TRAVAUX.length; if (e > 0) return `Tour de ${e} étage${e > 1 ? 's' : ''}`;
  return n <= 0 ? 'Un tas de cendres' : n < 3 ? 'Un chantier' : n < 6 ? 'Une cabane honnête' : n < 9 ? 'Une auberge' : n < 12 ? 'Une belle auberge' : 'La plus belle taverne';
}
export const ETAGES_MAX = 99;
// ---------- le petit plus de chaque travail
export type Plus = 'pv' | 'force' | 'chance' | 'or' | 'soin' | 'exp';
export const PLUS_NOM: Record<Plus, string> = { pv: 'de vie', force: 'de dégâts', chance: 'de chances d’un bel objet', or: 'd’or gagné', soin: 'de soins', exp: 'd’expérience' };
const TOUR: Plus[] = ['pv', 'chance', 'force', 'or', 'soin', 'exp'], PAR_TRAVAIL: Record<Plus, number> = { pv: .005, chance: .003, force: .005, or: .005, soin: .005, exp: .003 }, PAR_ETAGE = .001;
/** Ce que donne le travail numéro `i` (le premier est 0) : quoi, et de combien */
export const plusDe = (i: number): [Plus, number] => { const k = TOUR[i % TOUR.length]; return [k, i < TRAVAUX.length ? PAR_TRAVAIL[k] : PAR_ETAGE]; };
/** Tout ce que donnent `n` travaux finis */
export function totalPlus(n: number): Record<Plus, number> { const o: Record<Plus, number> = { pv: 0, force: 0, chance: 0, or: 0, soin: 0, exp: 0 }; for (let i = 0; i < Math.min(n, TRAVAUX.length + ETAGES_MAX); i++) { const [k, v] = plusDe(i); o[k] = Math.round((o[k] + v) * 1e4) / 1e4; } return o; }
/** Le même, prêt pour une partie : bonus de chaque héros, et chance aux objets */
export function bonusTaverne(n: number): { mods: Partial<Mods>; chance: number } { const { chance, ...o } = totalPlus(n); return { mods: Object.fromEntries(Object.entries(o).filter(([, v]) => v)), chance }; }
