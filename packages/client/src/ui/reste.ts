// Ce qu'il reste à faire à ce joueur, une fois l'aventure finie.
import { HERO_IDS, MAX_CRAN, ORDRE, type MobId, type RegionId, type Result } from '@pw/engine';
import { laLangue, tr } from '../i18n/tr';
import type { Livre } from './bestiaire';
/** Celui qu'il faut avoir battu pour dire qu'une carte est finie */
export const CHEFS: Record<RegionId, MobId> = { plaine: 'maitre', montagne: 'enrhume', trone: 'lichen', village: 'garou', convoi: 'barriere', archives: 'auteur', bois: 'eteignoir', sommet: 'papy' };
/** Cartes finies, avec ce que cette partie vient d'ajouter */
export const finies = (livre: Livre | undefined, r: Result): Set<RegionId> => new Set(ORDRE.filter((z) => z === 'sommet' || ((livre?.[CHEFS[z] as never] as number[] | undefined)?.[0] ?? 0) + (r.betes?.[CHEFS[z] as never] ?? 0) > 0));
export interface Reste { heros: number; cartes: number; crans: number }
export const reste = (heros: number, crans: number, f: Set<RegionId>): Reste => ({ heros: Math.max(0, HERO_IDS.length - heros), cartes: ORDRE.filter((z) => !f.has(z)).length, crans: Math.max(0, MAX_CRAN - crans) });
/** « Il te reste 14 héros à trouver, 3 cartes à finir et 6 crans à ouvrir. » */
export function phraseReste(q: Reste, langue = laLangue()): string {
  const l = [q.heros ? `${q.heros} héros à trouver` : '', q.cartes > 1 ? `${q.cartes} cartes à finir` : q.cartes ? 'une carte à finir' : '', q.crans > 1 ? `${q.crans} crans à ouvrir` : q.crans ? 'un cran à ouvrir' : ''].filter(Boolean).map((t) => tr(t)); if (!l.length) return tr('Il ne te reste rien à trouver. À nous, si.');
  return `${tr('Il te reste')} ${l.length > 1 ? `${l.slice(0, -1).join(', ')} ${langue === 'en' ? 'and' : 'et'} ${l[l.length - 1]}` : l[0]}.`;
}
