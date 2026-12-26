// La taverne à rebâtir : Pyrus l'a brûlée. Douze travaux, puis des étages sans fin. Rien ne rend plus fort : c'est pour la gloire, et pour les amis du salon.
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
