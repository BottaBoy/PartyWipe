// Textes drôles : causes de décès selon le tueur, conseils du moine copiste.
import type { HeroId, MobId } from './data';
import { HEROES } from './data';
type Killer = MobId | 'zone' | 'abandon';
// {h} = le dernier héros tombé
const CAUSES: Record<Killer, string[]> = {
  escargot: ['un escargot. Un seul.', 'rattrapés par un escargot. En ligne droite.', '{h} a défié un escargot à la course. Et a perdu.', 'l’escargot avait pris de l’élan depuis mardi.', '{h} a dit « ce n’est qu’un escargot ».'],
  gelee: ['{h} a voulu goûter la gelée. La gelée aussi.', 'une gelée au citron, servie sans prévenir.', '{h} a cherché la cuillère trop longtemps.', 'digestion en cours, prière de patienter.'],
  lapin: ['{h} a insulté un lapin.', 'un lapin. Avec une épée. Personne n’avait lu la marge.', '{h} a demandé « où est ta carotte ? ».', 'les lapins étaient plus nombreux au deuxième refrain.', '{h} a voulu caresser les oreilles.'],
  squelette: ['{h} a pris un os. Puis tous les autres.', 'un désaccord de fond avec un squelette. Il n’avait que la forme.', '{h} est tombé sur un os.', 'le squelette n’avait rien dans le ventre, mais beaucoup dans les mains.'],
  gobelin: ['un gobelin a vendu l’équipe au poids.', '{h} a prêté son épée à un gobelin. Il l’a rendue très vite.', 'le gobelin voulait juste vos chaussures. Et le reste.', '{h} a négocié avec un gobelin.'],
  coffre: ['{h} a ouvert le coffre. Il avait des jambes.', 'le coffre était plein. De dents.', '{h} n’a pas frappé avant d’entrer dans le coffre.', 'c’était marqué « ne pas ouvrir ». {h} ne sait pas lire.'],
  roiescargot: ['écrasés avec majesté, à deux lieues par semaine.', '{h} n’a pas fait la révérence au Roi Escargot.', 'le Roi Escargot est passé. Lentement. Sur tout le monde.'],
  roilapin: ['{h} a proposé une carotte au rabais à Sa Majesté.', 'Sa Majesté Lapin a sauté le repas. Et l’équipe.', 'le trône était un piège, et le piège avait des oreilles.'],
  dragon: ['{h} a voulu caresser le dragon.', '{h} a demandé au dragon s’il avait du feu.', 'cuisson à point, service parfait, compliments au dragon.', '{h} a crié « je m’occupe du dragon ».'],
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
  'Mortimer range ses squelettes par taille. Ne touchez à rien.',
  'Le bord de la page est le bord du monde. Le moine n’avait plus de parchemin.',
];
export const ANNONCES: Partial<Record<MobId, string>> = { lapin: 'Les lapins attaquent !', escargot: 'Charge d’escargots ! Prenez votre temps.', squelette: 'Le cimetière se vide !', gobelin: 'Des gobelins font les poches !', gelee: 'Dessert surprise !' };
