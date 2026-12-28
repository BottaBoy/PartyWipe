// Les badges d'un compte : ce qu'il a fait de plus beau, ou de plus souvent. Ils ne donnent rien, ils se portent.
import type { Faits } from './acces';
import { CRANS } from './maitre';
export type BadgeId = 'dragon' | 'cran' | 'multi' | 'maitre';
/** Parties à jouer pour chaque palier */
export const PALIERS = [1, 5, 20, 50, 100];
export interface Badge { nom: string; /** Ce qu'il faut faire */ quoi: string; /** Compteur à atteindre pour chaque niveau */ but: number[]; /** Un titre par niveau */ titres: string[]; /** Ce qu'on en dit, le jour où on le gagne */ mots: string[] }
export const BADGES: Record<BadgeId, Badge> = {
  dragon: { nom: 'Le Dragon', quoi: 'Battre Papy Romane, tout en haut de la montagne du Dragon.', but: [1], titres: ['Tombeur de Papy'], mots: ['Papy Romane est battu. Il demande une revanche, et ses pantoufles.'] },
  cran: { nom: 'La difficulté', quoi: 'Battre le Maître du Donjon ouvre le cran suivant. Le badge montre le plus haut.', but: CRANS.map((_, i) => i + 1), titres: CRANS.map((_, i) => `Cran ${i + 1}`), mots: CRANS.map((c) => `Tu peux maintenant jouer au cran « ${c.nom} ». Rien ne t’y oblige.`) },
  multi: { nom: 'La compagnie', quoi: 'Jouer des parties à plusieurs, d’au moins une minute.', but: PALIERS, titres: ['Pas tout seul', 'Bonne compagnie', 'Bande organisée', 'Syndicat d’aventuriers', 'Famille nombreuse'], mots: ['Ta première partie à plusieurs. On partage tout, surtout les ennuis.', 'Cinq parties à plusieurs. On te garde une place.', 'Vingt parties à plusieurs. Le tavernier te fait une ardoise.', 'Cinquante parties à plusieurs. Vous avez le droit de grève.', 'Cent parties à plusieurs. Vous avez les mêmes tics de langage.'] },
  maitre: { nom: 'Le paravent', quoi: 'Jouer des parties « Contre le Maître », d’un côté du paravent ou de l’autre.', but: PALIERS, titres: ['Autour de la table', 'Habitué du paravent', 'Pilier de table', 'Usé comme un dé', 'Fait partie des meubles'], mots: ['Ta première partie contre le Maître, ou à sa place. Il a tout noté.', 'Cinq parties autour du paravent. Il commence à te reconnaître.', 'Vingt parties autour du paravent. Tu as ta chaise.', 'Cinquante parties autour du paravent. Tes dés n’ont plus d’angles.', 'Cent parties autour du paravent. On te dépoussière le dimanche.'] },
};
export const BADGE_IDS = Object.keys(BADGES) as BadgeId[];
export const estBadge = (k: string): k is BadgeId => Object.hasOwn(BADGES, k);
/** Durée en dessous de laquelle une partie ne compte pas pour un badge, en secondes */
export const PARTIE_MIN = 60;
/** Où en est chaque compteur */
export const compteurs = (faits: Faits, cran: number): Record<BadgeId, number> => ({ dragon: faits.papy ?? 0, cran, multi: faits.multi ?? 0, maitre: faits.mjp ?? 0 });
/** Niveau atteint : 0 sans badge, 1 pour le premier palier */
export const niveau = (k: BadgeId, n: number): number => BADGES[k].but.filter((b) => n >= b).length;
/** Le métal de sa monture : 0 bois, 1 bronze, 2 argent, 3 or, 4 légende */
export const metal = (k: BadgeId, niv: number): number => k === 'dragon' ? 4 : k === 'cran' ? Math.min(4, Math.ceil(niv / 2) - 1) : niv - 1;
