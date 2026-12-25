// Textes drôles : causes de décès selon le tueur, conseils du moine copiste.
import type { HeroId, MobId } from './data';
import { HEROES } from './data';
type Killer = MobId | 'zone' | 'abandon';
// {h} = le dernier héros tombé
const CAUSES: Record<Killer, string[]> = {
  escargot: ['un escargot. Un seul.', 'rattrapés par un escargot. En ligne droite.', '{h} a défié un escargot à la course. Et a perdu.', 'l’escargot avait pris de l’élan depuis mardi.', '{h} a dit « ce n’est qu’un escargot ».'],
  gelee: ['{h} a voulu goûter la gelée. La gelée aussi.', 'une gelée au citron, servie sans prévenir.', '{h} a cherché la cuillère trop longtemps.', 'digestion en cours, prière de patienter.'],
  lapin: ['{h} a insulté un lapin.', 'un lapin. Avec une épée. Personne n’avait lu la marge.', '{h} a demandé « où est ta carotte ? ».', 'les lapins étaient plus nombreux au deuxième refrain.', '{h} a voulu caresser les oreilles.'],
  poule: ['une poule était en retard. {h} était sur le chemin.', '{h} a traversé devant une poule.', 'renversés par une poule. Elle n’a pas laissé de mot.', '{h} a demandé l’heure à la poule. C’était maladroit.'],
  belier: ['{h} portait du rouge devant un bélier.', 'le bélier a frappé avant d’entrer.', '{h} a compté le mouton. Le mouton comptait aussi.', 'c’était un bélier de siège. {h} était assis dessus.'],
  gargouille: ['{h} a regardé une gargouille dans la bouche.', 'la gargouille n’avait pas dormi depuis 1163.', '{h} a cru que c’était un vitrail.', 'la gargouille crache d’habitude de l’eau. D’habitude.'],
  geleeroyale: ['{h} a confondu gelée royale et petit déjeuner.', 'la gelée royale est très bonne pour la santé. La sienne.', '{h} a demandé des tartines à la gelée royale.'],
  troll: ['{h} n’avait pas la monnaie pour le troll.', 'le troll de péage ne prend plus les cartes au trésor.', '{h} a voulu passer par la file réservée aux dragons.', 'le troll a rendu la monnaie. Avec le gourdin.'],
  noir: ['le chevalier noir a dit que ce n’était qu’une égratignure. Pas {h}.', '{h} a demandé au chevalier noir s’il venait en paix. Non.', 'le chevalier noir ne recule jamais. {h} aurait dû.'],
  squelette: ['{h} a pris un os. Puis tous les autres.', 'un désaccord de fond avec un squelette. Il n’avait que la forme.', '{h} est tombé sur un os.', 'le squelette n’avait rien dans le ventre, mais beaucoup dans les mains.'],
  gobelin: ['un gobelin a vendu l’équipe au poids.', '{h} a prêté son épée à un gobelin. Il l’a rendue très vite.', 'le gobelin voulait juste vos chaussures. Et le reste.', '{h} a négocié avec un gobelin.'],
  coffre: ['{h} a ouvert le coffre. Il avait des jambes.', 'le coffre était plein. De dents.', '{h} n’a pas frappé avant d’entrer dans le coffre.', 'c’était marqué « ne pas ouvrir ». {h} ne sait pas lire.'],
  roiescargot: ['écrasés avec majesté, à deux lieues par semaine.', '{h} n’a pas fait la révérence au Roi Escargot.', 'le Roi Escargot est passé. Lentement. Sur tout le monde.'],
  roilapin: ['{h} a proposé une carotte au rabais à Sa Majesté.', 'Sa Majesté Lapin a sauté le repas. Et l’équipe.', 'le trône était un piège, et le piège avait des oreilles.'],
  dragon: ['{h} a voulu caresser le dragon.', '{h} a demandé au dragon s’il avait du feu.', 'cuisson à point, service parfait, compliments au dragon.', '{h} a crié « je m’occupe du dragon ».'],
  pouledor: ['une poule en or massif. Au moins, c’était cher.'],
  geolier: ['{h} voulait ouvrir la cage. Il y a de la place.', 'le geôlier a perdu la clé. Et la patience.', '{h} a demandé les horaires de visite.'],
  tombeau: ['{h} est tombé sur une tombe. Dans le bon sens.'],
  pelerin: ['{h} a doublé dans une procession d’escargots.', 'les pèlerins pardonnent tout. Sauf {h}.', '{h} a marché sur un pèlerin. En pleine prière.'],
  tresorier: ['le trésorier tient ses comptes. {h} est passé en pertes.', '{h} a voulu vérifier la caisse de l’escargot.'],
  dragonne: ['{h} a expliqué à une mère comment tenir son œuf.', 'la mère du dragon est venue chercher son petit. Elle a croisé {h}.', '{h} pensait que c’était l’heure de l’omelette.'],
  feufollet: ['un mini feu follet. Le plus petit des trois. Vraiment.', '{h} a voulu souffler dessus.'],
  demonmoyen: ['un démon moyen. {h} n’avait pas la moyenne.', 'le démon moyen a eu 12 sur 20. {h}, zéro.', '{h} a dit « moyen, sans plus » un peu trop fort.'],
  belze: ['Belzé Ki Buth porte bien son nom.', '{h} a demandé « Belzé qui ? ».', '{h} a été écrasé comme une mouche. Avec la tapette.'],
  zone: ['{h} est resté dans le rond rouge pour voir.', 'le rond rouge n’était pas une décoration.', '{h} trouvait le sol très joli à cet endroit.'],
  abandon: ['l’équipe est rentrée boire un coup.', 'personne n’est mort, mais l’honneur, si.', 'retraite stratégique, en courant et en criant.'],
};
export function cause(killer: Killer, hero: HeroId | null, r: number): string {
  const list = CAUSES[killer] ?? CAUSES.escargot;
  const t = list[Math.floor(r * list.length) % list.length];
  return t.replaceAll('{h}', hero ? HEROES[hero].nom : 'Quelqu’un');
}
export const CONSEILS = [
  'Les escargots gagnent toujours, à la fin. Demandez aux marges.',
  'Un coffre qui respire n’est pas un coffre.',
  'Le chevalier se met devant. Restez derrière le chevalier.',
  'Appuyez quand le cercle touche le héros : le coup sera parfait.',
  'La camomille ne ressuscite personne. Frère Tisane essaie encore.',
  'Les ronds rouges annoncent une mauvaise nouvelle.',
  'Un boss sort du château toutes les trois minutes et demie. Il est ponctuel, c’est tout ce qu’on peut lui reconnaître.',
  'Les sources soignent toute l’équipe. Ne pas demander qui s’y est lavé.',
  'L’or mis dans un héros se reprend en entier à la taverne. Le héros fait semblant de ne pas être vexé.',
  'Un lapin seul est mignon. Il n’est jamais seul.',
  'Un bélier prévient avant de charger. C’est la seule politesse qu’on lui connaît.',
  'Assommer un bélier arrête sa charge. Assommer une gargouille arrête sa journée.',
  'Fuir tout droit, c’est courir vers les suivants.',
  'Un bagarreur trop blessé se replie derrière les autres. Il appelle ça une stratégie.',
  'Le troll de péage accepte l’or, les bijoux et les genoux.',
  'Mortimer range ses squelettes par taille. Ne touchez à rien.',
  'Une poule aux œufs d’or ne s’attrape pas. Elle se tape.',
  'Rester à côté d’un autel maudit invoque un démon. Personne n’a jamais demandé pourquoi l’autel reste seul.',
  'Dans une procession d’escargots, seul le dernier porte un trésor. Les autres portent plainte.',
  'La mère d’un dragon ne se bat pas, elle se fuit. On peut aussi l’assommer, mais elle s’en souviendra.',
  'Le bord de la page est le bord du monde. Le moine n’avait plus de parchemin.',
];
export const ANNONCES: Partial<Record<MobId, string>> = { lapin: 'Les lapins attaquent !', escargot: 'Charge d’escargots ! Prenez votre temps.', squelette: 'Le cimetière se vide !', gobelin: 'Des gobelins font les poches !', gelee: 'Dessert surprise !', poule: 'Des poules très en retard !', geleeroyale: 'Une gelée royale ! Pas pour les tartines.', troll: 'Un troll réclame le péage !', noir: 'Le chevalier noir vous barre la route !' };
