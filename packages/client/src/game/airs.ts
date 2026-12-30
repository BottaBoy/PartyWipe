// Quelle musique, et quand. Chaque donjon a la sienne et celle de son boss ; le trône givré, la montagne du Dragon et Sainte-Méfiance aussi. Partout ailleurs, le luth fabriqué par le jeu.
import { DONJONS, DONJON_IDS, regionDe, type DonjonId, type RegionId, type Snap } from '@pw/engine';
/** Morceaux enregistrés */
export type Morceau = 'menu' | 'boss' | 'grand' | DonjonId | `${Exclude<DonjonId, 'arachnides'>}-boss` | 'trone' | 'dragon' | 'village' | 'village-nuit' | 'village-boss';
export type Air = 'combat' | Morceau;
const M = '/musique/', ici = <K extends Morceau>(l: readonly K[]) => Object.fromEntries(l.map((k) => [k, `${M}${k}.mp3`])) as Record<K, string>;
export const FICHIERS: Record<Morceau, string> = { menu: `${M}thatched-villagers.mp3`, boss: `${M}crunk-knight.mp3`, grand: `${M}unholy-knight.mp3`, ...ici(['biblio', 'biblio-boss', 'volcan', 'volcan-boss', 'arachnides', 'mine', 'mine-boss', 'trone', 'dragon', 'village', 'village-nuit', 'village-boss'] as const) };
export const estMorceau = (m: string | null): m is Morceau => !!m && Object.hasOwn(FICHIERS, m);
/** Un air de boss repart du début ; les autres reprennent où on les avait laissés */
export const deBoss = (m: Morceau): boolean => m === 'boss' || m === 'grand' || m.endsWith('-boss');
/** L'air du boss de chaque donjon. Mamie Huit-Pattes garde celui des grands boss : choix de l'auteur du jeu, comme pour Papy Romane et le Roi Lichen. */
const FIN: Record<DonjonId, Morceau> = { biblio: 'biblio-boss', volcan: 'volcan-boss', arachnides: 'grand', mine: 'mine-boss' };
/** Les boss qui ont leur propre morceau */
const SIEN: Record<string, Morceau> = { ...Object.fromEntries(DONJON_IDS.map((d) => [DONJONS[d].boss, FIN[d]])), garou: 'village-boss' };
/** Les grands boss sans morceau à eux. Papy Romane et le Roi Lichen restent ici : choix de l'auteur du jeu. */
const GRANDS = ['papy', 'belze', 'maitre', 'lichen', 'barriere', 'auteur', 'eteignoir'];
const CARTES: Partial<Record<RegionId, Morceau>> = { trone: 'trone', sommet: 'dragon', village: 'village' }, GRANDE_FIN: RegionId[] = ['trone', 'convoi', 'archives', 'bois', 'sommet'];
/** La musique d'une carte quand rien ne presse */
export const airCarte = (seed: number): Air => CARTES[regionDe(seed)] ?? 'combat';
/** boss : les boss éveillés, par nom. En « Bataille de château », rien ne change : la graine n'y désigne pas une carte. */
export function airDe(s: Snap, seed: number, boss: readonly string[]): Air {
  if (boss.length) { const sien = s.bat ? undefined : boss.find((k) => k in SIEN); return sien ? SIEN[sien] : boss.some((k) => k in SIEN || GRANDS.includes(k)) ? 'grand' : 'boss'; }
  if (s.bat) return 'combat'; if (s.lieu?.[0] === 'donjon') return s.lieu[2] as DonjonId; return s.vil?.[0] === 1 ? 'village-nuit' : airCarte(seed);
}
/** Ce qu'on risque d'entendre bientôt : à charger d'avance */
export function airsProches(s: Snap, seed: number): Morceau[] {
  const l: Morceau[] = [], autel = s.c.some((c) => c[1] === 'autelm'); if (autel || (s.bt < 25 && s.om === undefined)) l.push('boss'); if (s.bat) return l;
  if (autel || s.ma !== undefined || (s.t > 20 && GRANDE_FIN.includes(regionDe(seed)))) l.push('grand');
  if (s.lieu?.[0] === 'donjon') l.push(FIN[s.lieu[2] as DonjonId]); else if (s.porte) { const d = DONJON_IDS.find((k) => DONJONS[k].nom === s.porte![0]); if (d) l.push(d); }
  if (s.vil) { if (s.vil[0] === 0 && s.vil[1] < 25) l.push('village-nuit'); if (s.vil[0] === 1) l.push('village-boss'); } return l;
}
