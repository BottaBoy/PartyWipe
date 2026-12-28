// Les CV : un héros trouvé en jeu laisse le sien, et on l'embauche à la taverne. Chacun a son prix, toujours le même.
import type { HeroId } from './data';

/** Ce que demandent la plupart des héros */
export const EMBAUCHE = 400;
/** Ceux qui se vendent un peu plus cher */
const CHERS: Partial<Record<HeroId, number>> = {
  necro: 500, paladine: 500, druide: 500, duelliste: 500,
  cuisiniere: 500, automate: 500, bibliothecaire: 500, vampire: 500, aventurier: 500, barbare: 500, ecchymose: 500, lune: 500, cavalier: 500, porteur: 500, ombeline: 500,
  demoniste: 600, faucheuse: 600, prince: 600, soleil: 600, arcaniste: 600,
  roi: 700,
};
export const prixDe = (h: HeroId): number => CHERS[h] ?? EMBAUCHE;
