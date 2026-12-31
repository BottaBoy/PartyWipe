// Quelle musique, et quand. Chaque donjon a la sienne et celle de son boss ; le trône givré, la montagne du Dragon et Sainte-Méfiance aussi. Partout ailleurs, le luth fabriqué par le jeu.
import { DONJONS, DONJON_IDS, F, MOBS, regionDe, type DonjonId, type MobId, type RegionId, type Snap } from '@pw/engine';
/** Morceaux enregistrés */
export type Morceau = 'menu' | 'boss' | 'grand' | DonjonId | `${Exclude<DonjonId, 'arachnides'>}-boss` | 'trone' | 'dragon' | 'village' | 'village-nuit' | 'village-boss';
export type Air = 'combat' | Morceau;
/** Les lieux : trois couches de même longueur, qui tournent ensemble. Le calme est toujours là ; le combat, puis le débordement, s'ajoutent par-dessus. */
export type Lieu = DonjonId | 'trone' | 'dragon' | 'village' | 'village-nuit';
/** Où la boucle se referme dans les fichiers (chacun commence par `AVANT` secondes de sa propre fin), et le temps musical où une couche peut entrer, en secondes */
export const COUCHES: Record<Lieu, { fin: number; pas: number }> = { trone: { fin: 68.72143, pas: 120 / 84 }, biblio: { fin: 68.72143, pas: 120 / 112 }, volcan: { fin: 50.29925, pas: 120 / 134 }, arachnides: { fin: 62.55, pas: 120 / 100 }, mine: { fin: 85.53463, pas: 120 / 104 }, dragon: { fin: 56.99211, pas: 90 / 114 }, village: { fin: 60.15, pas: 180 / 144 }, 'village-nuit': { fin: 70.58478, pas: 180 / 92 } };
export const AVANT = .15;
/** Les airs de boss : leur tempo, leur premier temps, combien de demi-temps par mesure, et la note des tambours qu'on y ajoute */
export const BOSS: Record<Exclude<Morceau, Lieu | 'menu'>, { bpm: number; off: number; mes: 6 | 8; grave: number }> = { boss: { bpm: 156, off: 0, mes: 8, grave: 73.4 }, grand: { bpm: 140, off: .032, mes: 8, grave: 82.4 }, 'biblio-boss': { bpm: 152, off: 0, mes: 8, grave: 73.4 }, 'volcan-boss': { bpm: 160, off: 0, mes: 8, grave: 82.4 }, 'mine-boss': { bpm: 126, off: 0, mes: 8, grave: 73.4 }, 'village-boss': { bpm: 192, off: 0, mes: 6, grave: 82.4 } };
const M = '/musique/', boss = <K extends Morceau>(l: readonly K[]) => Object.fromEntries(l.map((k) => [k, `${M}${k}.mp3`])) as Record<K, string>;
export const estLieu = (m: string | null): m is Lieu => !!m && Object.hasOwn(COUCHES, m);
/** Les couches d'un lieu, de la plus calme à la plus pressée */
export const couches = (l: Lieu): [string, string, string] => [`${M}${l}-calme.mp3`, `${M}${l}-combat.mp3`, `${M}${l}-deborde.mp3`];
export const FICHIERS: Record<Morceau, string> = { menu: `${M}thatched-villagers.mp3`, boss: `${M}crunk-knight.mp3`, grand: `${M}unholy-knight.mp3`, ...boss(['biblio-boss', 'volcan-boss', 'mine-boss', 'village-boss'] as const), ...Object.fromEntries((Object.keys(COUCHES) as Lieu[]).map((l) => [l, couches(l)[0]])) as Record<Lieu, string> };
export const estMorceau = (m: string | null): m is Morceau => !!m && Object.hasOwn(FICHIERS, m);
/** Un air de boss repart du début ; les autres reprennent où on les avait laissés */
export const deBoss = (m: string | null): m is keyof typeof BOSS => !!m && Object.hasOwn(BOSS, m);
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

// ---------- à quel point ça chauffe
/** On ne compte que ce qu'on a près de soi */
const PRES = 620;
/** Combien de monstres autour, et l'intensité que ça donne. Relevé sur des parties de robots : 8 à 15 les deux premières minutes, 14 à 25 ensuite, 30 à 40 quand ça déborde. */
const FOULE: readonly [number, number][] = [[0, .04], [8, .2], [15, .42], [25, .66], [40, .9], [55, 1]];
const courbe = (n: number): number => { for (let i = 1; i < FOULE.length; i++) if (n <= FOULE[i][0]) { const [a, u] = FOULE[i - 1], [b, v] = FOULE[i]; return u + (v - u) * (n - a) / (b - a); } return 1; };
/** De 0 (personne) à 1 (l'équipe est débordée), autour de ce point : la foule, les héros d'en face, et la vie qui descend. À plusieurs, on partage la foule. */
export function tension(s: Snap, x: number, y: number): number {
  const pres = (a: number, b: number) => Math.abs(a - x) < PRES && Math.abs(b - y) < PRES; let n = 0, amis = 0;
  for (const m of s.m) { const d = MOBS[m[1] as MobId]; if (!d || d.boss || m[5] & (F.ami | F.dort | F.calme | F.born) || !pres(m[2], m[3])) continue; n += d.solide ? 4 : d.semi || m[5] & F.elite ? 3 : 1; }
  for (const p of s.pl) { if (!pres(p.x, p.y)) continue; const la = p.h.filter((h) => h[3] <= 0).length; if (p.en) n += la * 4; else if (la) amis++; }
  if (s.bat) n *= 1.4; /* on s'y bat à quelques-uns */ const l = s.me?.h ?? [], max = l.reduce((a, h) => a + h.max, 0), vie = max ? l.reduce((a, h) => a + Math.max(0, h.hp), 0) / max : 1; return Math.min(1, courbe(n / (1 + .35 * Math.max(0, amis - 1))) + (n > 3 ? Math.max(0, .6 - vie) / .6 * .3 : 0));
}
/** Plus qu'un seul héros debout, toutes équipes confondues. En « Bataille de château » on se relève sans cesse : ça ne compte pas. */
export const dernierDebout = (s: Snap): boolean => { if (s.bat) return false; const l = s.pl.flatMap((p) => p.h); return l.length > 1 && l.filter((h) => h[3] <= 0).length === 1; };
