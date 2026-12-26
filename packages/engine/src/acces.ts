// Ce qui s'ouvre en jouant : les régions, ce que le jeu retient d'une partie à l'autre, et le prix à payer quand on est pressé.
import type { Game, Party } from './game';
import type { MobId } from './data';
import { REGION_IDS, regionDe, type RegionId } from './regions';

/** Compteurs gardés d'une partie à l'autre : ici, les monstres dont on se souvient */
export const SUIVIS: MobId[] = ['balourd', 'lichen'];
export const FAITS: string[] = [...SUIVIS];
export type Faits = Record<string, number>;
/** Temps à tenir, en secondes, pour que la montagne s'ouvre */
export const TENIR = 600;
/** Vie, dégâts et soins en moins, pour tout le monde, quand un joueur n'a pas ouvert la région */
export const MALUS = .2;
export interface Cle { texte: string; blague: string; ok: (record: number, f: Faits) => boolean }
/** Ce qu'il faut avoir fait pour partir dans une région */
export const CLES: Partial<Record<RegionId, Cle>> = {
  montagne: { texte: 'Tiens 10 minutes dans une partie pour l’ouvrir.', blague: 'Le guide de montagne ne prend que les gens qui reviennent.', ok: (r) => r >= TENIR },
  trone: { texte: 'Bats le Balourd, au fond de la Mine de Rien, pour l’ouvrir.', blague: 'La clé du trône est dans sa poche. Il l’a oublié.', ok: (_r, f) => (f.balourd ?? 0) >= 1 },
};
export const ouvertes = (record: number, f: Faits = {}): RegionId[] => REGION_IDS.filter((k) => CLES[k]?.ok(record, f) ?? true);

/** « Sieur Gisèle n'a pas encore débloqué cette zone. Vous êtes bien pressés. » */
export const presseTexte = (noms: string[]): string => {
  const l = noms.map((n) => `Sieur ${n}`), qui = l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0];
  return `${qui} n’${l.length > 1 ? 'ont' : 'a'} pas encore débloqué cette zone. Vous êtes bien pressés.`;
};
export const presseEffet = `Vie, dégâts et soins de tout le monde : −${MALUS * 100} %.`;

/** Au départ : qui n'a pas ouvert cette région ? */
export function presses(g: Game, setups: { name: string; zones?: RegionId[] }[]): void {
  const r = regionDe(g.seed), l = setups.filter((p) => p.zones && !p.zones.includes(r)).map((p) => p.name); if (!l.length) return;
  g.presse = l; for (const p of g.players) p.malus = 1 - MALUS;
}
function ouvre(g: Game, p: Party): void {
  if (!p.zo) return; for (const k of ouvertes(Math.floor(g.t), p.fa)) if (!p.zo.includes(k)) { p.zo.push(k); (p.zn ??= []).push(k); g.ev.push({ e: 't', t: 'Tu peux y partir dès la prochaine partie.', s: 'evt', k: `zone:${k}`, to: p.id }); }
}
/** Un fait à retenir vient d'arriver : il compte pour toutes les équipes présentes */
export function retient(g: Game, k: string, n = 1): void { if (FAITS.includes(k)) for (const p of g.players) { (p.fa ??= {})[k] = (p.fa[k] ?? 0) + n; ouvre(g, p); } }
/** Une fois par seconde : le temps tenu ouvre peut-être une région */
export function acces(g: Game): void { if (Math.floor(g.t) !== Math.floor(g.t - 1 / 30)) for (const p of g.players) ouvre(g, p); }
