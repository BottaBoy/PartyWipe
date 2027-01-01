// Régions : où l'équipe part à l'aventure. La région voyage dans la graine de la carte (deux milliards de cartes chacune) : aucun message ne change.
import { MOBS, type MobId } from './data';
export type RegionId = 'plaine' | 'montagne' | 'trone' | 'village' | 'convoi' | 'archives' | 'bois' | 'sommet';
const TAILLE = 2 ** 31;
/** Toutes les cartes, dans l'ordre de l'aventure */
export const ORDRE: RegionId[] = ['plaine', 'montagne', 'trone', 'village', 'convoi', 'archives', 'bois', 'sommet'];
export const regionDe = (seed: number): RegionId => ORDRE[Math.max(0, Math.min(ORDRE.length - 1, Math.floor(seed / TAILLE)))];
export const graineDe = (r: RegionId, n: number): number => Math.floor(n) % TAILLE + ORDRE.indexOf(r) * TAILLE;
/** Là où il neige : tempêtes, feux de camp et lacs gelés */
export const froid = (r: RegionId): boolean => r === 'montagne' || r === 'trone';
export interface Region { id: RegionId; nom: string; effet: string; blague: string; /** Ce qu'il faut réussir ici, en une phrase, puis en trois étapes : au salon, à côté du bouton de départ, et dans la pause */ but: string; etapes: readonly [string, string, string]; /** Or en plus, en proportion */ or: number; /** Expérience en plus, de même : là où il n'y a pas de donjon, on apprend plus vite dehors */ xp?: number; /** Vie et dégâts des monstres, en multiple */ vie?: number; coups?: number; /** D'où sortent ses boss */ sortie: string; bosses: MobId[]; semis: MobId[]; /** Poids au tirage ; sans cette liste, ceux des monstres eux-mêmes */ mobs?: Partial<Record<MobId, number>> }
export const REGIONS: Record<RegionId, Region> = {
  plaine: { id: 'plaine', nom: 'La plaine du château', effet: 'Des prés, des sources, des escargots.', blague: 'Le moine la dessine très bien. Il ne sait dessiner que ça.',
    but: 'Survivez, et battez les boss. Vers 12 minutes, le Maître du Donjon vient jouer lui-même.', etapes: ['Battez les monstres, montez de niveau et ouvrez les coffres.', 'Battez chaque boss qui sort du château.', 'Vers 12 minutes, battez le Maître du Donjon.'], or: 0, sortie: 'sort du château', bosses: ['roiescargot', 'roilapin', 'dragon'], semis: ['geleeroyale', 'troll', 'noir'] },
  montagne: {
    id: 'montagne', nom: 'Les cimes frisquettes', effet: 'Des tempêtes, de la glace, et une mine. Or +20 %.', blague: 'Prévoir une petite laine. Et une grande.',
    but: 'Survivez aux tempêtes, et battez les boss. Vers 12 minutes, le Maître du Donjon s’en mêle.', etapes: ['Tempête annoncée : courez près d’un feu de camp.', 'Battez chaque boss qui sort du château.', 'Vers 12 minutes, battez le Maître du Donjon.'], or: .2, sortie: 'sort du château', bosses: ['mammouth', 'roilapin', 'enrhume'], semis: ['yeti', 'troll', 'noir'],
    mobs: { bonhomme: 10, manchot: 9, loup: 9, glacon: 7, belier: 5, sapin: 7, taupe: 3, gargouille: 4, squelette: 3, gobelin: 7, pigeon: 6, dragonneau: 5, lion: 4 },
  },
  trone: {
    id: 'trone', nom: 'Le trône givré', effet: 'Des pics qui tombent, des goules, et un roi que gardent trois pylônes. Or +40 %.', blague: 'Le roi reçoit sans rendez-vous. Il a du mal à se lever.',
    but: 'Brisez les trois pylônes, réveillez le Roi Lichen, et battez-le.', etapes: ['Brisez les trois pylônes : tant qu’ils tiennent, le roi dort.', 'Restez trois secondes à côté du trône pour réveiller le roi.', 'Battez le Roi Lichen.'], or: .4, vie: 1.3, coups: 1.15, sortie: 'sort de derrière le trône', bosses: ['ossidraga', 'mammouth', 'enrhume'], semis: ['recousu', 'yeti', 'noir'],
    mobs: { goule: 12, squelette: 7, banshee: 6, glacon: 6, manchot: 4, loup: 5, gargouille: 5, taupe: 3, belier: 3, gobelin: 4, pigeon: 5, dragonneau: 5, lion: 4 },
  },
  village: {
    id: 'village', nom: 'Sainte-Méfiance', effet: 'Huit villageois, un loup-garou, et une enquête à mener. Or +60 %.', blague: 'Tout le monde se connaît. C’est bien le problème.',
    but: 'Trouvez qui est le loup-garou, accusez-le à la cloche, et battez-le.', etapes: ['Réunissez trois indices. Le jour, une trace sur trois est vraie. La nuit, l’Ombre chassée en laisse un.', 'Trois indices désignent une seule personne. Sonnez la cloche, au milieu du village.', 'Placez-vous à côté de cette personne, puis battez le loup-garou.'], or: .6, xp: .45, vie: 1.15, coups: 1.08, sortie: 'sort du moulin', bosses: [], semis: ['epouvantard', 'troll', 'noir'],
    mobs: { citrouille: 11, corbeau: 8, cane: 7, escargot: 4, poule: 5, belier: 5, squelette: 4, gobelin: 7, taupe: 4, gargouille: 3, pigeon: 6, dragonneau: 5, lion: 4 },
  },
  convoi: {
    id: 'convoi', nom: 'Le Grand Déménagement', effet: 'Un escargot géant à escorter, des salades à porter, et un péage au bout. Or +50 %.', blague: 'Elle a dit « c’est juste à côté ». C’était il y a trois siècles.',
    but: 'Accompagnez Dame Coquille jusqu’au péage, et battez Dame Barrière.', etapes: ['Cueillez des salades et portez-les à Dame Coquille. Sans manger, elle s’arrête.', 'Battez les percepteurs qui l’enchaînent, et le Jardinier qui la sale.', 'Au bout de la route, battez Dame Barrière.'], or: .5, xp: .3, vie: 1.2, coups: 1.1, sortie: 'sort de la guérite', bosses: [], semis: ['jardinier', 'troll', 'noir'],
    mobs: { carton: 12, limace: 8, douanier: 7, lapin: 5, gelee: 4, belier: 5, squelette: 4, gobelin: 7, taupe: 4, gargouille: 3, pigeon: 6, dragonneau: 5, lion: 4 },
  },
  archives: {
    id: 'archives', nom: 'Les Archives sans fin', effet: 'Un labyrinthe d’étagères, quatre livres à rapporter, et leur auteur. Or +40 %.', blague: 'Chut.',
    but: 'Allez chercher les quatre livres, rapportez-les au milieu, et battez l’Auteur.', etapes: ['Quatre flèches montrent les quatre livres. Restez deux secondes devant l’étagère pour en prendre un.', 'Rapportez-le au catalogue, au milieu de la carte. Une équipe porte un seul livre à la fois.', 'Au quatrième livre rendu, l’Auteur arrive.'], or: .4, vie: 1.12, coups: 1.02, sortie: 'sort du cabinet', bosses: ['roilapin', 'roiescargot', 'dragon'], semis: ['dico', 'troll', 'noir'],
    mobs: { rat: 12, avion: 8, livre: 7, chut: 7, encrier: 5, plume: 5, gelee: 4, squelette: 4, gobelin: 6, taupe: 3, gargouille: 3, pigeon: 5, dragonneau: 5, lion: 4 },
  },
  bois: {
    id: 'bois', nom: 'Le Bois Éteint', effet: 'Il fait noir partout. Chacun ne voit que tout près de lui, et une torche aide un moment. Or +40 %.', blague: 'Quelqu’un a rangé la lune. Il dit que c’est pour les économies.',
    but: 'Rallumez les quatre grandes lanternes, puis battez l’Éteignoir.', etapes: ['Ramassez une torche : toute l’équipe voit plus loin quelques secondes. On ne frappe que ce qu’on voit.', 'Restez trois secondes à côté d’une lanterne. La torche reste dedans : il en faut quatre.', 'L’Éteignoir descend. Rallumez les trois grandes bougies pour l’éblouir, et frappez.'], or: .4, vie: 1.08, coups: 1, sortie: 'sort du noir', bosses: ['roilapin', 'roiescargot', 'dragon'], semis: ['croquemitaine', 'troll', 'noir'],
    mobs: { papillon: 12, penombre: 10, timide: 7, hibou: 7, luciole: 4, squelette: 5, gobelin: 6, citrouille: 5, taupe: 3, gargouille: 3, pigeon: 5, dragonneau: 5, lion: 4 },
  },
  sommet: {
    id: 'sommet', nom: 'La montagne du Dragon', effet: 'Quatre terrasses à gravir, un dragon qui ronfle du feu, et beaucoup trop d’or. Or +80 %.', blague: 'Montez sans faire de bruit. Il a deux mille ans, et le sommeil léger.',
    but: 'Montez jusqu’au sommet, et battez Papy Romane. C’est la fin de l’aventure.', etapes: ['Dégagez chaque escalier pour monter. Une flèche montre le chemin.', 'Quand il inspire, vite, derrière un gros rocher ! Chaque pièce ramassée le réveille, et il sera plus fort.', 'Au sommet, battez Papy Romane. Quand il perd son dentier, ramassez-le et courez.'], or: .8, xp: .35, vie: 1.08, coups: 1, sortie: 'sort de la cabane du gardien', bosses: ['roilapin', 'mammouth', 'roiescargot'], semis: ['notaire', 'troll', 'noir'],
    mobs: { kobold: 12, piecette: 10, salamandre: 7, gargouille: 5, squelette: 4, gobelin: 6, belier: 4, taupe: 3, pigeon: 4, dragonneau: 7, lion: 3 },
  },
};
export const REGION_IDS = Object.keys(REGIONS) as RegionId[];
/** Poids d'un monstre au tirage, dans cette région */
export const poidsDe = (r: RegionId, k: MobId): number => { const l = REGIONS[r].mobs; return l ? l[k] ?? 0 : MOBS[k].poids; };
