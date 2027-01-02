// Quelles parties jouer. Chaque suite répond à une question.
import { DONJON_IDS, EVTS, HERO_IDS, MAL_IDS, MAX_CRAN, MJ_REGIONS, ORDRE, type HeroId, type MobId, type RegionId } from '../../packages/engine/src/index.ts';
import type { Fiche } from './partie.mts'; import { SUITE_B, tiragesB } from './champions.mts';
export type Taille = 'rapide' | 'normal' | 'complet';
/** Trop longues pour partir avec les autres : il faut les nommer */
export const A_PART: string[] = [SUITE_B];
export const SUITES: Record<string, string> = {
  cartes: 'Chaque carte peut-elle être gagnée, par qui, et en combien de temps ?', heros: 'Un héros gagne-t-il trop, ou jamais assez ?', crans: 'Chaque cran est-il plus dur que le précédent, et le dernier reste-t-il possible ?', maledictions: 'Chaque malédiction laisse-t-elle une chance ?',
  donjons: 'Chaque donjon et chaque événement va-t-il jusqu’au bout, à 1, 3 et 8 joueurs ?', maitre: '« Contre le Maître » : chaque camp peut-il gagner ?', attaques: 'Les 50 héros, toutes leurs attaques au maximum et leur objet légendaire : rien ne casse ?', chaos: 'Des ordres absurdes, des joueurs qui coupent : la partie tient-elle ?',
  bataille: '« Bataille de château » : la partie finit-elle, et les châteaux se valent-ils ?', [SUITE_B]: '« Bataille de château » : un héros fait-il trop gagner son camp, ou jamais assez ?', or: 'À quelle vitesse gagne-t-on de l’or, sur quelle carte, et d’où vient-il ?',
};
const BASE: HeroId[] = ['chevalier', 'archere', 'mage', 'pretre'], CINQ: HeroId[] = ['chevalier', 'berserk', 'archere', 'mage', 'pretre'], HUIT: HeroId[] = [...CINQ, 'necro', 'voleuse', 'roi'];
/** Au-delà, une partie ne finira plus */
export const LONG: Record<RegionId, number> = { plaine: 1200, montagne: 1200, trone: 1500, village: 1200, convoi: 1500, archives: 1200, bois: 1200, sommet: 1500 };
/** Trois équipes de référence, de plus en plus fortes. Les noms servent au rapport. */
export const PROFILS = [
  { nom: 'débutants', equipes: [['chevalier', 'archere', 'pretre']] as HeroId[][], or: 1, objets: -1, adresse: .4 }, { nom: 'habitués', equipes: [BASE], or: 5, objets: 1, adresse: .6 }, { nom: 'équipés', equipes: [CINQ], or: 10, objets: 2, adresse: .75 }, { nom: 'trois joueurs', equipes: [['chevalier', 'mage'], ['archere', 'pretre'], ['berserk', 'necro']] as HeroId[][], or: 5, objets: 1, adresse: .6 },
];
const melange = <T,>(l: readonly T[], n: number): T[] => { const r = [...l]; let s = n * 7919 + 13; for (let i = r.length - 1; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const j = s % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/** Entraînement des héros, carte par carte, pour gagner à peu près une fois sur deux : une carte toujours gagnée ou toujours perdue ne départage personne */
const DOSE: Record<RegionId, number> = { plaine: 6, montagne: 8, trone: 16, village: 2, convoi: 5, archives: 6, bois: 3, sommet: 10 };
/** Équipes de quatre tirées au sort : chaque tour fait jouer chacun des 50 héros le même nombre de fois, sur toutes les cartes */
export function tirages(tours: number): Fiche[] {
  const out: Fiche[] = [], D = Number(process.env.GRAINE ?? 0) * 1000; for (let t = 0; t < tours; t++) { // GRAINE=1 : d'autres équipes, d'autres cartes
    const file = [...melange(HERO_IDS, D + t * 2 + 1), ...melange(HERO_IDS, D + t * 2 + 2)]; let k = 0; while (file.length) {
      const e: HeroId[] = []; for (let i = 0; i < file.length && e.length < 4;) if (e.includes(file[i])) i++; else e.push(...file.splice(i, 1)); const carte = ORDRE[(k + t * 3) % ORDRE.length];
      out.push({ suite: 'heros', nom: e.join(', '), carte, graine: 40_000 + Number(process.env.GRAINE ?? 0) * 100_000 + t * 1000 + k++, equipes: [e], or: DOSE[carte], objets: DOSE[carte] < 4 ? -1 : DOSE[carte] < 9 ? 1 : 2, adresse: .65, jusqua: LONG[carte] });
    }
  } return out;
}
export function fiches(quoi: string[], T: Taille): Fiche[] {
  const n = (r: number, m: number, c: number): number => T === 'rapide' ? r : T === 'normal' ? m : c, out: Fiche[] = [], veut = (s: string) => quoi.length ? quoi.includes(s) : !A_PART.includes(s), de = <X,>(k: number, f: (i: number) => X): X[] => Array.from({ length: k }, (_, i) => f(i));
  if (veut('cartes')) for (const carte of ORDRE) for (const P of PROFILS) for (const i of de(n(1, 6, 24), (x) => x)) out.push({ suite: 'cartes', ...P, carte, graine: 1000 + i * 77, jusqua: LONG[carte] });
  if (veut('heros')) out.push(...tirages(n(1, 12, 48)));
  if (veut('crans')) for (const cran of T === 'rapide' ? [3, MAX_CRAN] : de(MAX_CRAN + 1, (i) => i)) for (const i of de(n(1, 5, 20), (x) => x)) out.push({ suite: 'crans', nom: `cran ${cran}`, carte: 'plaine', graine: 2000 + i * 77, equipes: [BASE], or: 6, objets: 1, adresse: .65, cran, jusqua: 1200 });
  if (veut('maledictions')) for (const mal of MAL_IDS) for (const i of de(n(1, 5, 20), (x) => x)) out.push({ suite: 'maledictions', nom: mal, carte: 'plaine', graine: 3000 + i * 77, equipes: [CINQ], or: 10, objets: 2, adresse: .75, mal, jusqua: 1200 });
  if (veut('donjons')) {
    const groupes: HeroId[][][] = [[BASE], [['chevalier', 'mage'], ['archere', 'pretre'], ['berserk', 'necro']], HUIT.map((h) => [h])], base = { suite: 'donjons', carte: 'plaine' as const, or: 5, objets: 1, adresse: .6, depuis: 240, jusqua: 420 };
    for (const e of groupes) { const nb = `${e.length} joueur${e.length > 1 ? 's' : ''}`; for (const i of de(n(1, 3, 12), (x) => x)) { for (const donjon of DONJON_IDS) out.push({ ...base, nom: `${donjon}, ${nb}`, graine: 4000 + i * 77, equipes: e, donjon }); if (e.length === 3 && T === 'rapide') continue; for (const evt of EVTS) if (evt !== 'autel') out.push({ ...base, nom: `${evt}, ${nb}`, graine: 4000 + i * 77, equipes: e, evt }); for (const demon of ['feufollet', 'demonmoyen', 'belze'] as MobId[]) out.push({ ...base, nom: `${demon}, ${nb}`, graine: 4000 + i * 77, equipes: e, demon }); } }
  }
  if (veut('maitre')) for (const carte of MJ_REGIONS as RegionId[]) for (const e of [[BASE], [['chevalier', 'archere'], ['mage', 'pretre']], [['chevalier'], ['archere'], ['mage'], ['pretre'], ['berserk']]] as HeroId[][][]) for (const i of de(n(1, 6, 20), (x) => x)) out.push({ suite: 'maitre', nom: `${e.length} équipe${e.length > 1 ? 's' : ''}`, carte, graine: 5000 + i * 77, equipes: e, or: 3, objets: -1, adresse: .55, contre: true, jusqua: 1200 });
  if (veut('attaques')) for (const i of de(n(1, 2, 8), (x) => x)) { const l = melange(HERO_IDS, 500 + i); for (let k = 0; k < l.length; k += 5) { const e = l.slice(k, k + 5), carte = ORDRE[(k / 5 + i) % ORDRE.length]; out.push({ suite: 'attaques', nom: e.join(', '), carte, graine: 6000 + i * 100 + k, equipes: [e], or: 10, objets: 2, adresse: .9, complet: true, depuis: 300, jusqua: n(90, 240, 420) }); } }
  if (veut('chaos')) for (const [k, carte] of ORDRE.entries()) for (const i of de(n(1, 3, 12), (x) => x)) out.push({ suite: 'chaos', nom: k % 2 ? 'contre le Maître' : '3 joueurs', carte: k % 2 && !(MJ_REGIONS as string[]).includes(carte) ? 'plaine' : carte, graine: 7000 + k * 100 + i, equipes: [['chevalier', 'mage'], ['archere', 'pretre'], ['berserk', 'necro']], or: 8, objets: 1, adresse: .5, chaos: true, contre: k % 2 === 1, jusqua: n(240, 600, 900) });
  if (veut('or')) for (const carte of ORDRE) for (const P of PROFILS.slice(0, 3)) for (const i of de(n(1, 4, 16), (x) => x)) out.push({ suite: 'or', ...P, carte, graine: 9000 + i * 77, jusqua: 1200 });
  if (veut('bataille')) for (const par of [1, 2, 3, 4]) for (const i of de(n(2, 10, 40), (x) => x)) {
    // les deux mêmes équipes se rencontrent deux fois, en changeant de côté : seul le terrain peut alors faire pencher la balance
    const l = melange(HERO_IDS, 800 + par * 100 + (i >> 1)), h = par === 1 ? 3 : 2, camp = (c: number) => de(par, (j) => l.slice((c * par + j) * h, (c * par + j + 1) * h)), a = camp(0), b = camp(1); out.push({ suite: 'bataille', nom: `${par} contre ${par}`, carte: 'plaine', graine: 8000 + par * 100 + (i >> 1), equipes: [], or: 3, objets: -1, adresse: 1, jusqua: 2100, camps: { equipes: i % 2 ? [b, a] : [a, b], niv: [1, 1] } });
  }
  if (veut('bataille')) for (const par of [1, 2]) for (const i of de(n(3, 9, 36), (x) => x)) {
    // trois châteaux : les mêmes équipes tournent d'un château à l'autre
    const l = melange(HERO_IDS, 1400 + par * 100 + Math.floor(i / 3)), h = par === 1 ? 3 : 2, camp = (c: number) => de(par, (j) => l.slice((c * par + j) * h, (c * par + j + 1) * h)); out.push({ suite: 'bataille', nom: `${par} contre ${par} contre ${par}`, carte: 'plaine', graine: 8500 + par * 100 + Math.floor(i / 3), equipes: [], or: 3, objets: -1, adresse: 1, jusqua: 2100, camps: { equipes: de(3, (c) => camp((c + i) % 3)), niv: [1, 1, 1] } });
  }
  if (veut(SUITE_B)) out.push(...tiragesB(n(90, 390, 1560), Number(process.env.GRAINE ?? 0)));
  return out;
}
