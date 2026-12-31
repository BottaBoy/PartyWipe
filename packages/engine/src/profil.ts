// L'équipe d'un compte, prête à partir : améliorations de la taverne, objets portés, expérience. Le serveur et l'appareil d'un joueur sans réseau passent par ici tous les deux.
import type { EtatContrat } from './contrats';
import type { Faits } from './acces';
import type { PlayerSetup } from './game';
import { ITEM, type HeroId, type Track } from './data';
import type { RegionId } from './regions';
import { niveauDe } from './experience';
export interface Fiche { id: number; name: string; heroes: Partial<Record<HeroId, { pv: number; force: number; cadence: number; xp?: number; epi?: boolean; tenue?: boolean }>>; items: { tpl: string; r: number; hero?: HeroId | null }[]; cv?: HeroId[]; pity?: number; taverne?: number; zones?: RegionId[]; faits?: Faits; contrats?: EtatContrat[] }
export function equipeDe(f: Fiche, team: HeroId[]): PlayerSetup {
  return { id: String(f.id), name: f.name, owned: [...Object.keys(f.heroes) as HeroId[], ...f.cv ?? []], pity: f.pity ?? 0, ...(f.taverne ? { taverne: f.taverne } : {}), leg: f.items.flatMap((i) => ITEM[i.tpl]?.pour ?? []), zones: f.zones ?? ['plaine'], faits: f.faits ?? {}, contrats: (f.contrats ?? []).map(({ id, n }) => ({ id, n })),
    heroes: team.filter((h) => f.heroes[h]).map((h) => { const r = f.heroes[h]!; return { id: h, up: { pv: r.pv, force: r.force, cadence: r.cadence } as Record<Track, number>, items: f.items.filter((i) => i.hero === h).map((i) => ({ tpl: i.tpl, r: i.r })), ...(r.epi ? { epi: true, tenue: !!r.tenue } : {}), niv: niveauDe(r.xp ?? 0) }; }) } as PlayerSetup;
}
