// Malédictions : une règle de travers tirée au hasard au début de la partie, si l'hôte l'a demandée, et payée par une meilleure récompense.
export type MalId = 'nuit' | 'haricots' | 'horaires' | 'famille' | 'tisane';
export interface Malediction { id: MalId; nom: string; effet: string; blague: string; /** Or en plus, en proportion */ or: number; /** Objets de plus en fin de partie */ objets: number }
export const MALEDICTIONS: Record<MalId, Malediction> = {
  nuit: { id: 'nuit', nom: 'Nuit noire', effet: 'On n’y voit qu’à quelques pas.', blague: 'Le moine a renversé l’encrier sur le ciel.', or: .6, objets: 1 },
  haricots: { id: 'haricots', nom: 'Haricots magiques', effet: 'Des monstres explosent juste après leur mort.', blague: 'C’était jour de haricots à la cantine du château.', or: .5, objets: 1 },
  horaires: { id: 'horaires', nom: 'Boss en avance', effet: 'Un boss sort toutes les 2 minutes 20.', blague: 'Le château a changé ses horaires. Personne n’a été prévenu.', or: .5, objets: 1 },
  famille: { id: 'famille', nom: 'Grande famille', effet: 'Un tiers de monstres en plus.', blague: 'Ils sont venus avec les cousins. Et les cousins des cousins.', or: .4, objets: 1 },
  tisane: { id: 'tisane', nom: 'Tisane froide', effet: 'Tous les soins sont divisés par deux.', blague: 'Frère Tisane n’a plus de petit bois.', or: 1, objets: 1 },
};
export const MAL_IDS = Object.keys(MALEDICTIONS) as MalId[];
/** Il faut tenir ce temps pour toucher les objets de plus, en secondes */
export const MAL_TEMPS = 240;
export const gainMal = (m: Malediction): string => `Or +${Math.round(m.or * 100)} %, et ${m.objets === 1 ? 'un objet' : 'deux objets'} de plus après 4 minutes`;
