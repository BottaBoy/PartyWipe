// Les rôles, pour composer une équipe équilibrée : tank, dégâts, soutien, soigneur. Certains héros en tiennent deux, le premier est leur principal.
// Attribués d'après leurs attaques et d'après la mesure de dégâts et de soins de chacun (quatre minutes, même équipe, même robot).
import { HERO_IDS, type HeroId } from './data';
export type Poste = 'tank' | 'dps' | 'soutien' | 'soin';
export const POSTES: Record<Poste, { nom: string; un: string; quoi: string; manque: string }> = {
  tank: { nom: 'Tanks', un: 'Tank', quoi: 'Prend les coups à la place des autres', manque: 'Personne pour prendre les coups. Quelqu’un va les prendre quand même.' },
  dps: { nom: 'Dégâts', un: 'Dégâts', quoi: 'Frappe fort', manque: 'Personne pour frapper fort. On peut toujours les ennuyer à mort.' },
  soutien: { nom: 'Soutiens', un: 'Soutien', quoi: 'Aide l’équipe ou gêne les ennemis', manque: 'Pas de soutien. Le moral est à la charge de chacun.' },
  soin: { nom: 'Soigneurs', un: 'Soigneur', quoi: 'Rend de la vie aux autres', manque: 'Pas de soigneur. Restez près des sources de tisane.' },
};
export const POSTE_IDS = Object.keys(POSTES) as Poste[];
const QUI: Record<HeroId, Poste[]> = {
  chevalier: ['tank'], armoire: ['tank'], mime: ['tank'], ogre: ['tank'], gouteur: ['tank'], pirate: ['tank', 'soutien'], ecchymose: ['tank', 'dps'], prince: ['tank', 'dps'], paladine: ['tank', 'soin'], cuisiniere: ['tank', 'soin'], pierre: ['tank', 'soin'],
  archere: ['dps'], mage: ['dps'], berserk: ['dps'], voleuse: ['dps'], artificier: ['dps'], demoniste: ['dps'], canin: ['dps'], automate: ['dps'], duelliste: ['dps'], mouton: ['dps'], aventurier: ['dps'], faucheuse: ['dps'], cavalier: ['dps'], roi: ['dps'], arcaniste: ['dps'], tatane: ['dps'], elfe: ['dps'], chatpitre: ['dps'], maillard: ['dps'],
  barbare: ['dps', 'tank'], vampire: ['dps', 'soin'], necro: ['dps', 'soutien'], touriste: ['dps', 'soutien'], soleil: ['dps', 'soutien'], porteur: ['dps', 'soutien'], beta: ['dps', 'soutien'], anna: ['dps', 'soutien'],
  barde: ['soutien'], bibliothecaire: ['soutien'], marionnette: ['soutien'], ombeline: ['soutien', 'dps'], voyante: ['soutien', 'soin'],
  pretre: ['soin', 'soutien'], fee: ['soin'], momie: ['soin'], lune: ['soin', 'dps'], paysan: ['soin', 'dps'], sirene: ['soin', 'soutien'], druide: ['soin', 'tank'],
};
/** Le ou les rôles de ce héros, le principal d'abord */
export const postes = (id: HeroId): Poste[] => QUI[id];
export const tient = (id: HeroId, p: Poste): boolean => QUI[id].includes(p);
/** Tous les héros d'un rôle, ceux dont c'est le rôle principal d'abord */
export const duPoste = (p: Poste): HeroId[] => HERO_IDS.filter((h) => tient(h, p)).sort((a, b) => QUI[a].indexOf(p) - QUI[b].indexOf(p));
/** Les rôles que personne ne tient dans cette équipe */
export const manquent = (l: HeroId[]): Poste[] => POSTE_IDS.filter((p) => !l.some((h) => tient(h, p)));
