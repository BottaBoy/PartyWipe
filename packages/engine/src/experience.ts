// L'expérience des héros : on s'attache à ceux qu'on emmène. Chacun apprend en jouant, du niveau 1 au niveau 10, sans dépenser d'or.
// Les petits niveaux donnent un petit plus. Les niveaux 5 et 10 donnent un vrai cadeau, selon le rôle.
import { HEROES, PASSIVES, type HeroId, type Mod, type Mods } from './data';

/** Points d'expérience par minute de jeu et par boss battu, pour chaque héros de l'équipe. Ralenti d'un quart environ le 30/12/2026 : on baisse le gain et pas les seuils, pour que personne ne perde un niveau déjà gagné. */
export const EXP_MINUTE = 8, EXP_BOSS = 15;
/** Total de points pour atteindre chaque niveau : le 5 vient en un peu plus d'une heure, le 10 en sept ou huit */
export const EXP_NIVEAUX = [0, 80, 220, 450, 800, 1300, 2000, 2900, 4000, 5400];
export const MAX_NIVEAU = EXP_NIVEAUX.length, GRANDS_NIVEAUX: readonly number[] = [5, 10];
/** `t` en secondes. En dessous d'une demi-minute, on n'a rien appris ; et personne ne bat plus d'un boss par minute. */
export const gainExp = (t: number, bosses = 0): number => t < 30 ? 0 : Math.floor(t / 60 * EXP_MINUTE) + Math.max(0, Math.min(bosses, 2 + Math.floor(t / 60))) * EXP_BOSS;
export const niveauDe = (xp: number): number => { let n = 1; while (n < MAX_NIVEAU && xp >= EXP_NIVEAUX[n]) n++; return n; };
/** Niveau, points acquis dans ce niveau, points à réunir (0 au niveau maximum) */
export const progres = (xp: number): { niv: number; fait: number; but: number } => { const niv = niveauDe(xp), a = EXP_NIVEAUX[niv - 1]; return niv >= MAX_NIVEAU ? { niv, fait: 0, but: 0 } : { niv, fait: Math.floor(xp - a), but: EXP_NIVEAUX[niv] - a }; };

type Bonus = Partial<Mods>;
export type Metier = 'tank' | 'melee' | 'tireur' | 'soigneur' | 'meneur' | 'soutien';
const donne = (id: HeroId, m: Mod): boolean => [...HEROES[id].visibles, ...HEROES[id].stats].some((p) => (PASSIVES[p].mods?.[m] ?? 0) > 0);
/** Un soutien qui soigne, un soutien qui commande des renforts et un soutien qui fait autre chose n'ont pas besoin de la même chose */
export const metier = (id: HeroId): Metier => { const r = HEROES[id].role; return r !== 'soutien' ? r : donne(id, 'soin') ? 'soigneur' : donne(id, 'invoc') ? 'meneur' : 'soutien'; };
const PETIT: Record<Metier, Bonus> = { tank: { pv: .01, force: .01 }, melee: { pv: .01, force: .01 }, tireur: { force: .01, sorts: .01 }, soigneur: { pv: .01, soin: .01 }, meneur: { pv: .01, invoc: .01 }, soutien: { pv: .01, sorts: .01 } };
const CINQ: Record<Metier, Bonus> = { tank: { pv: .08, armure: 1 }, melee: { force: .06, crit: .05 }, tireur: { force: .05, portee: .05 }, soigneur: { soin: .1, sorts: .05 }, meneur: { invoc: .1, sorts: .05 }, soutien: { sorts: .1, pv: .05 } };
const DIX: Record<Metier, Bonus> = { tank: { pv: .1, regen: 1, reveil: .15 }, melee: { force: .08, cadence: .06 }, tireur: { force: .08, cadence: .05 }, soigneur: { soin: .12, recharge: .07 }, meneur: { invoc: .12, recharge: .07 }, soutien: { sorts: .1, recharge: .07 } };
/** Ce que donne le passage à ce niveau */
export const bonusPalier = (id: HeroId, niv: number): Bonus => niv < 2 || niv > MAX_NIVEAU ? {} : (niv === 5 ? CINQ : niv === 10 ? DIX : PETIT)[metier(id)];
/** Tout ce qu'un héros de ce niveau a gagné jusque-là */
export function bonusNiveau(id: HeroId, niv: number): Bonus { const m: Bonus = {}; for (let n = 2; n <= Math.min(niv, MAX_NIVEAU); n++) for (const [k, v] of Object.entries(bonusPalier(id, n)) as [Mod, number][]) m[k] = Math.round(((m[k] ?? 0) + v) * 1000) / 1000; return m; }
