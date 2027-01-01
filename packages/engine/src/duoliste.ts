// La liste des attaques en duo : qui va avec qui. Seule, pour que tout le monde puisse la lire sans rien charger d'autre.
import type { HeroId, SkillId } from './data';

export const DUO_IDS = ['eclipse', 'flambee', 'taverne', 'chienchat', 'pasencore', 'travaux', 'poney', 'tartines', 'navet', 'vache', 'gauche', 'vertu', 'acces', 'charrette', 'chut', 'cloches', 'moutons', 'soleil', 'canards', 'spectacle', 'buffet', 'the', 'urgences', 'heuressup', 'impots'] as const;
export type DuoId = (typeof DUO_IDS)[number];
/** Ce qu'il faut pour que ça parte : du monde, un gros, ou quelqu'un à soigner */
type Envie = 'foule' | 'gros' | 'soin';
export interface Duo { id: DuoId; nom: string; /** Les deux héros, et l'attaque que chacun doit avoir */ a: [HeroId, SkillId]; b: [HeroId, SkillId]; veut: Envie; /** Durée de l'effet, en secondes */ dur: number }
const D = (id: DuoId, nom: string, a: [HeroId, SkillId], b: [HeroId, SkillId], veut: Envie, dur: number): Duo => ({ id, nom, a, b, veut, dur });
export const DUOS: Record<DuoId, Duo> = {
  eclipse: D('eclipse', 'Éclipse', ['soleil', 'midi'], ['lune', 'croissant'], 'foule', 2.8),
  flambee: D('flambee', 'Flèche flambée', ['archere', 'tir'], ['mage', 'feu'], 'foule', 1.6),
  taverne: D('taverne', 'La quatrième taverne', ['mage', 'feu'], ['artificier', 'baril'], 'foule', 3.5),
  chienchat: D('chienchat', 'Comme chien et chat', ['canin', 'correction'], ['chatpitre', 'entrechat'], 'foule', 6),
  pasencore: D('pasencore', 'Pas encore lui !', ['pierre', 'boulet'], ['aventurier', 'rocher'], 'foule', 6.2),
  travaux: D('travaux', 'Travaux publics', ['berserk', 'rage'], ['barbare', 'hachesvolee'], 'foule', 6),
  poney: D('poney', 'Poney volant', ['cavalier', 'enselle'], ['prince', 'envol'], 'foule', 3.6),
  tartines: D('tartines', 'Tartines laser', ['anna', 'grillepain'], ['automate', 'grandrayon'], 'foule', 4.8),
  navet: D('navet', 'Le gros navet', ['druide', 'racines'], ['paysan', 'semis'], 'foule', 5.4),
  vache: D('vache', 'La vache !', ['archere', 'tir'], ['touriste', 'retourvache'], 'gros', 2.5),
  gauche: D('gauche', 'Un peu plus à gauche', ['maillard', 'chaudfroid'], ['voyante', 'bouledecristal'], 'gros', 6.2),
  vertu: D('vertu', 'Vice et Vertu', ['paladine', 'jugement'], ['demoniste', 'demon'], 'gros', 2.8),
  acces: D('acces', 'Accès anticipé', ['elfe', 'pasprets'], ['beta', 'versionfinale'], 'gros', 2.6),
  charrette: D('charrette', 'Tombé de la charrette', ['voleuse', 'dos'], ['porteur', 'videgrenier'], 'gros', 2.3),
  chut: D('chut', 'CHUT !', ['barde', 'bis'], ['bibliothecaire', 'ikoa'], 'foule', 2.2),
  cloches: D('cloches', 'Deux cloches', ['chevalier', 'cloche'], ['ecchymose', 'glas'], 'foule', 2.4),
  moutons: D('moutons', 'Compter les moutons', ['mouton', 'troupeau'], ['fee', 'sieste'], 'foule', 3.6),
  soleil: D('soleil', 'Un, deux, trois, soleil', ['maillard', 'untroissoleil'], ['soleil', 'coupdesoleil'], 'foule', 5),
  canards: D('canards', 'Mare aux canards', ['sirene', 'bainmoussant'], ['arcaniste', 'poudre'], 'foule', 5.2),
  spectacle: D('spectacle', 'Grand spectacle', ['ombeline', 'chinoises'], ['marionnette', 'guignol'], 'foule', 3.4),
  buffet: D('buffet', 'Buffet à volonté', ['ogre', 'atable'], ['cuisiniere', 'marmite'], 'foule', 3.8),
  the: D('the', 'Thé-kwon-do', ['tatane', 'sandales'], ['pretre', 'the'], 'foule', 3.6),
  urgences: D('urgences', 'Les urgences', ['momie', 'bandages'], ['vampire', 'transfusion'], 'soin', 3.2),
  heuressup: D('heuressup', 'Heures supplémentaires', ['necro', 'releve'], ['faucheuse', 'moisson'], 'foule', 8),
  impots: D('impots', 'Levée d’impôts', ['roi', 'autravail'], ['paysan', 'jacquerie'], 'foule', 4.2),
};
/** La clé sous laquelle une découverte est gardée d'une partie à l'autre */
export const cleDuo = (d: DuoId): string => `d_${d}`;
