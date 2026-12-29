// Ce qu'une partie seul peut rapporter au plus. Le serveur coupe ce qui dépasse, sans rien dire : le plafond doit donc rester bien au-dessus de la plus riche des parties honnêtes.
import { MALEDICTIONS, type MalId } from './maledictions';
import { OR_CRAN, objetsCran } from './maitre';
/** Relevé au banc d'essai, six héros au maximum : 23 objets en 24 minutes, 30 en 30 minutes, et jusqu'à 9 750 or en 26 minutes avec la malédiction qui le double. Les objets légendaires se comptent à part. */
export const plafondSolo = (t: number, cran = 0, mal?: MalId | null): { or: number; objets: number } => {
  const m = mal ? MALEDICTIONS[mal] : null; return { or: Math.round((300 + t * 9) * (1 + OR_CRAN * cran) * (1 + (m?.or ?? 0))), objets: 8 + Math.floor(t / 45) + objetsCran(cran) + (m?.objets ?? 0) };
};
