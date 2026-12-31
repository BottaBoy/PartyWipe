// Les succès : une liste courte, qui se débloque toute seule à partir de ce que le compte a déjà fait. Les codes en majuscules sont aussi ceux de Steam : on ne les change plus jamais.
import type { Faits } from './acces';
import { HERO_IDS, HEROES } from './data';
import { FICHES } from './bestiaire';
import { REGION_IDS } from './regions';
import { TRAVAUX } from './taverne';
import { MAX_CRAN } from './maitre';
/** Tout ce qu'on sait d'un compte, en quelques nombres */
export interface Carriere { parties: number; /** Partie la plus longue, en secondes */ record: number; ennemis: number; boss: number; maitres: number; cran: number; taverne: number; faits: Faits; /** Espèces déjà vaincues */ especes: number; heros: number; /** Niveau du héros le plus expérimenté */ niveau: number; epiques: number; legendes: number; zones: number; amis: number; batailles: number; /** La première leçon est finie */ lecon: boolean }
export interface Succes { nom: string; quoi: string; /** On ne dit pas comment avant de l'avoir */ cache?: true; fait: (c: Carriere) => boolean }
/** Les héros qui se gagnent en jouant */
const A_GAGNER = HERO_IDS.filter((h) => !HEROES[h].offert).length, f = (c: Carriere, k: string): number => c.faits[k] ?? 0;
export const SUCCES = {
  LECON: { nom: 'Diplômé de justesse', quoi: 'Finir la première leçon.', fait: (c) => c.lecon },
  PREMIERE_PARTIE: { nom: 'Party wipe', quoi: 'Finir une partie. En général, elle finit mal.', fait: (c) => c.parties >= 1 },
  CINQUANTE_PARTIES: { nom: 'Encore une et j’arrête', quoi: 'Finir 50 parties.', fait: (c) => c.parties >= 50 },
  DIX_MINUTES: { nom: 'Le thé a eu le temps d’infuser', quoi: 'Tenir 10 minutes dans une partie.', fait: (c) => c.record >= 600 },
  VINGT_MINUTES: { nom: 'Le thé est froid', quoi: 'Tenir 20 minutes dans une partie.', fait: (c) => c.record >= 1200 },
  PREMIER_BOSS: { nom: 'C’est lui qui a commencé', quoi: 'Battre un boss.', fait: (c) => c.boss >= 1 },
  CENT_BOSS: { nom: 'Le bureau des réclamations', quoi: 'Battre 100 boss.', fait: (c) => c.boss >= 100 },
  DIX_MILLE_ENNEMIS: { nom: 'Rien de personnel', quoi: 'Vaincre 10 000 ennemis.', fait: (c) => c.ennemis >= 10000 },
  MAITRE: { nom: 'On ne discute pas les règles', quoi: 'Battre le Maître du Donjon.', fait: (c) => c.maitres >= 1 },
  CRAN_CINQ: { nom: 'Même pas mal', quoi: 'Ouvrir le cran 5.', fait: (c) => c.cran >= 5 },
  CRAN_DIX: { nom: 'Si, un peu quand même', quoi: `Ouvrir le cran ${MAX_CRAN}.`, fait: (c) => c.cran >= MAX_CRAN },
  LICHEN: { nom: 'Extinction du chauffage', quoi: 'Battre Arthrose, le Roi Lichen.', fait: (c) => f(c, 'lichen') >= 1 },
  GAROU: { nom: 'Affaire classée', quoi: 'Battre Jean-Loup Garou à Sainte-Méfiance.', fait: (c) => f(c, 'garou') >= 1 },
  PEAGE: { nom: 'On n’avait pas la monnaie', quoi: 'Battre Dame Barrière au bout du Grand Déménagement.', fait: (c) => f(c, 'barriere') >= 1 },
  AUTEUR: { nom: 'Point final', quoi: 'Battre l’Auteur dans les Archives sans fin.', fait: (c) => f(c, 'auteur') >= 1 },
  LUNE: { nom: 'Qui a rallumé ?', quoi: 'Battre l’Éteignoir dans le Bois Éteint.', fait: (c) => f(c, 'eteignoir') >= 1 },
  DRAGON: { nom: 'Rendors-toi, Papy', quoi: 'Battre Papy Romane, tout en haut de la montagne du Dragon.', fait: (c) => f(c, 'papy') >= 1 },
  TOUTES_LES_CARTES: { nom: 'Carte de fidélité', quoi: 'Ouvrir toutes les cartes.', fait: (c) => c.zones >= REGION_IDS.length },
  DIX_HEROS: { nom: 'Il va falloir des chaises', quoi: 'Avoir 10 héros à la taverne.', fait: (c) => c.heros >= 10 },
  TRENTE_HEROS: { nom: 'Il va falloir une autre taverne', quoi: 'Avoir 30 héros à la taverne.', fait: (c) => c.heros >= 30 },
  TOUS_LES_HEROS: { nom: 'Le registre du personnel', quoi: 'Embaucher tous les héros qui se gagnent en jouant.', fait: (c) => c.heros >= A_GAGNER },
  NIVEAU_DIX: { nom: 'Employé du mois', quoi: 'Amener un héros au niveau 10.', fait: (c) => c.niveau >= 10 },
  EPIQUE: { nom: 'Tenue correcte exigée', quoi: 'Gagner la tenue épique d’un héros.', fait: (c) => c.epiques >= 1 },
  LEGENDE: { nom: 'Ça ne rentre pas dans le sac', quoi: 'Trouver un objet légendaire.', fait: (c) => c.legendes >= 1 },
  TAVERNE: { nom: 'Le toit ne fuit plus', quoi: 'Finir tous les travaux de la taverne.', fait: (c) => c.taverne >= TRAVAUX.length },
  TRENTE_ESPECES: { nom: 'Naturaliste amateur', quoi: 'Vaincre 30 espèces du bestiaire.', fait: (c) => c.especes >= 30 },
  BESTIAIRE: { nom: 'Le moine pleure de joie', quoi: 'Vaincre toutes les espèces du bestiaire.', fait: (c) => c.especes >= Object.keys(FICHES).length },
  ENSEMBLE: { nom: 'Pas tout seul', quoi: 'Jouer une partie à plusieurs.', fait: (c) => f(c, 'multi') >= 1 },
  BATAILLE: { nom: 'Querelle de voisinage', quoi: 'Finir une « Bataille de château ».', fait: (c) => c.batailles >= 1 },
  CONTRE_LE_MAITRE: { nom: 'Tu triches, je le savais', quoi: 'Gagner une partie « Contre le Maître » avec tes héros.', fait: (c) => f(c, 'mjh') >= 1 },
  DERRIERE_LE_PARAVENT: { nom: 'C’est moi qui raconte', quoi: 'Gagner une partie en jouant le Maître du Donjon.', fait: (c) => f(c, 'mjm') >= 1 },
  MANCHOT: { nom: 'Il n’avait rien demandé', quoi: 'Vaincre un manchot.', cache: true, fait: (c) => f(c, 'manchot') >= 1 },
} as const satisfies Record<string, Succes>;
export type SuccesId = keyof typeof SUCCES;
export const SUCCES_IDS = Object.keys(SUCCES) as SuccesId[];
export const estSucces = (k: string): k is SuccesId => Object.hasOwn(SUCCES, k);
export const merites = (c: Carriere): SuccesId[] => SUCCES_IDS.filter((k) => SUCCES[k].fait(c));
