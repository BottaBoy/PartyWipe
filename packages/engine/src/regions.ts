// Régions : où l'équipe part à l'aventure. La région voyage dans la graine de la carte (la moitié haute est en montagne) : aucun message ne change.
import { MOBS, type MobId } from './data';
export type RegionId = 'plaine' | 'montagne';
const MOITIE = 2 ** 31;
export const regionDe = (seed: number): RegionId => seed >= MOITIE ? 'montagne' : 'plaine';
export const graineDe = (r: RegionId, n: number): number => Math.floor(n) % MOITIE + (r === 'montagne' ? MOITIE : 0);
export interface Region { id: RegionId; nom: string; effet: string; blague: string; /** Or en plus, en proportion */ or: number; bosses: MobId[]; semis: MobId[]; /** Poids au tirage ; sans cette liste, ceux des monstres eux-mêmes */ mobs?: Partial<Record<MobId, number>> }
export const REGIONS: Record<RegionId, Region> = {
  plaine: { id: 'plaine', nom: 'La plaine du château', effet: 'Des prés, des sources, des escargots.', blague: 'Le moine la dessine très bien. Il ne sait dessiner que ça.', or: 0, bosses: ['roiescargot', 'roilapin', 'dragon'], semis: ['geleeroyale', 'troll', 'noir'] },
  montagne: {
    id: 'montagne', nom: 'Les cimes frisquettes', effet: 'Des tempêtes, de la glace, et une mine. Or +20 %.', blague: 'Prévoir une petite laine. Et une grande.', or: .2, bosses: ['mammouth', 'roilapin', 'enrhume'], semis: ['yeti', 'troll', 'noir'],
    mobs: { bonhomme: 10, manchot: 9, loup: 9, glacon: 7, belier: 5, sapin: 7, taupe: 3, gargouille: 4, squelette: 3, gobelin: 7, pigeon: 6, dragonneau: 5, lion: 4 },
  },
};
export const REGION_IDS = Object.keys(REGIONS) as RegionId[];
/** Poids d'un monstre au tirage, dans cette région */
export const poidsDe = (r: RegionId, k: MobId): number => { const l = REGIONS[r].mobs; return l ? l[k] ?? 0 : MOBS[k].poids; };
