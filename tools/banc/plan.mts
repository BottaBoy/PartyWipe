// Le plan d'une grande série d'équilibrage : quelles combinaisons (carte × équipe, héros × carte, héros × format de Bataille…), et combien de parties pour chacune.
// Tout est calculé à partir de la demande, sans hasard caché : demander 50 parties après en avoir joué 20 ne rejoue que les 30 qui manquent, et deux machines peuvent se partager la même liste.
import { createHash } from 'node:crypto';
import { HEROES, HEROS_COFFRES, HERO_IDS, MALEDICTIONS, MAL_IDS, MAX_CRAN, MAX_HEROES, MJ_REGIONS, ORDRE, REGIONS, herosMax, postes, type HeroId, type MalId, type Poste, type RegionId } from '../../packages/engine/src/index.ts';
import { FORMATS, SUITE_B, melange, nomFormat, type Format } from './champions.mts'; import type { Fiche } from './partie.mts'; import { LONG } from './suites.mts';

export const SUITE_C = 'eq-cartes', SUITE_H = 'eq-heros', SUITE_M = 'eq-maitre';
export type Mode = 'cartes' | 'heros' | 'crans' | 'maledictions' | 'maitre' | 'bataille';
export const MODES: Record<Mode, { dit: string; combi: string }> = {
  cartes: { dit: 'Chaque carte est-elle trop dure ou trop facile, selon la force de l’équipe et le nombre de joueurs ?', combi: 'carte × force de l’équipe × nombre de joueurs' },
  heros: { dit: 'Un héros gagne-t-il trop, ou pas assez, en général et sur chaque carte ?', combi: 'héros × carte' },
  crans: { dit: 'Chaque cran de difficulté est-il plus dur que le précédent, sur chaque carte ?', combi: 'carte × cran' },
  maledictions: { dit: 'Chaque malédiction laisse-t-elle une chance, sur chaque carte ?', combi: 'carte × malédiction' },
  maitre: { dit: '« Contre le Maître » : chaque camp peut-il gagner ?', combi: 'carte × nombre de joueurs' },
  bataille: { dit: '« Bataille de château » : un héros ou un château fait-il trop gagner ?', combi: 'héros × format' },
};
export const MODE_IDS = Object.keys(MODES) as Mode[];

/** Quatre équipes de plus en plus fortes. `places` : héros au plus par joueur, dans la limite de ce que le jeu permet. */
export interface Puissance { id: string; nom: string; dit: string; places: number; or: number; objets: number; niv: number; adresse: number }
export const FORCES: Puissance[] = [
  { id: 'debutants', nom: 'Débutants', dit: 'trois héros des premiers coffres au plus, entraînement 1, sans objet', places: 3, or: 1, objets: -1, niv: 1, adresse: .4 },
  { id: 'habitues', nom: 'Habitués', dit: 'quatre héros au plus, entraînement 5, expérience 4, objets rares', places: 4, or: 5, objets: 1, niv: 4, adresse: .6 },
  { id: 'equipes', nom: 'Équipés', dit: 'cinq héros au plus, entraînement 8, expérience 7, objets épiques', places: 5, or: 8, objets: 2, niv: 7, adresse: .7 },
  { id: 'maximum', nom: 'Au maximum', dit: 'cinq héros au plus, entraînement 10, expérience 10, objets épiques et légendaires', places: 5, or: 10, objets: 3, niv: 10, adresse: .8 },
];
/** Force des équipes de quatre pour juger les héros : on vise une victoire sur deux, carte par carte. Une carte toujours gagnée ou toujours perdue ne départage personne. Le rapport prévient quand une carte s'en éloigne. */
export const REGLAGE: Record<RegionId, { or: number; objets: number; niv: number }> = {
  plaine: { or: 5, objets: 1, niv: 1 }, montagne: { or: 8, objets: 1, niv: 1 }, trone: { or: 10, objets: 2, niv: 10 }, village: { or: 1, objets: -1, niv: 1 }, convoi: { or: 4, objets: 1, niv: 1 }, archives: { or: 5, objets: 1, niv: 1 }, bois: { or: 2, objets: -1, niv: 1 }, sommet: { or: 10, objets: 2, niv: 5 },
};
export const ADRESSE_H = .65;

export interface Demande {
  modes: Mode[]; /** Parties par combinaison */ par: number; cartes: RegionId[]; heros: HeroId[]; formats: Format[];
  /** Vide : chaque question prend les siennes, voir DEFAUT */ forces: string[]; joueurs: number[]; crans: number[]; mals: (MalId | null)[];
  /** Écart de victoires, en points, à partir duquel un déséquilibre compte */ tolerance: number; /** S'arrêter au bout de tant de minutes */ minutes: number;
  /** Seulement dire combien de parties et de temps */ estime: boolean; /** Seulement refaire le rapport, avec ces dossiers en plus */ rapport: string[] | null;
}
const DEFAUT: Record<'cartes' | 'crans' | 'maledictions' | 'maitre', { forces: string[]; joueurs: number[]; crans: number[]; mals: (MalId | null)[] }> = {
  cartes: { forces: FORCES.map((f) => f.id), joueurs: [1, 2, 4, 8], crans: [0], mals: [null] },
  crans: { forces: ['equipes'], joueurs: [1], crans: Array.from({ length: MAX_CRAN + 1 }, (_, i) => i), mals: [null] },
  maledictions: { forces: ['equipes'], joueurs: [1], crans: [0], mals: [null, ...MAL_IDS] },
  maitre: { forces: ['habitues'], joueurs: [1, 2, 3, 5], crans: [0], mals: [null] },
};

// ---------- lire la demande
const net = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Un nom tapé à la main : l'identifiant, le nom entier, ou un morceau du nom qui n'en désigne qu'un seul. Accents et majuscules sans importance. */
function trouve<T extends string>(mot: string, ids: readonly T[], nom: (id: T) => string, quoi: string): T {
  const m = net(mot), l = ids.filter((i) => net(i) === m || net(nom(i)) === m); if (l.length === 1) return l[0]; const p = m ? ids.filter((i) => net(nom(i)).includes(m)) : [];
  if (p.length === 1) return p[0]; throw new Error(p.length ? `« ${mot} » désigne plusieurs choix parmi ${quoi} : ${p.map((i) => `${i} (${nom(i)})`).join(', ')}` : `« ${mot} » : inconnu. Possibles pour ${quoi} : ${ids.map((i) => `${i} (${nom(i)})`).join(', ')}`);
}
const entiers = (v: string, min: number, max: number, quoi: string): number[] => [...new Set(v.split(',').flatMap((x) => { const m = /^(\d+)(?:-(\d+))?$/.exec(x.trim()); if (!m) throw new Error(`${quoi} : « ${x} » n’est pas un nombre`); const a = Number(m[1]), b = Number(m[2] ?? m[1]); if (a < min || b > max || b < a) throw new Error(`${quoi} : de ${min} à ${max}`); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }))].sort((a, b) => a - b);
/** « cartes heros 40 cartes=plaine,trone heros=fee joueurs=1-3 » */
export function lis(args: string[]): Demande {
  const d: Demande = { modes: [], par: 0, cartes: [...ORDRE], heros: [...HERO_IDS], formats: [...FORMATS], forces: [], joueurs: [], crans: [], mals: [], tolerance: 10, minutes: 0, estime: false, rapport: null };
  for (const a of args) {
    const [cle, v] = a.includes('=') ? [net(a.slice(0, a.indexOf('='))), a.slice(a.indexOf('=') + 1)] : ['', ''], liste = v.split(',').filter((x) => x.trim());
    if (cle) {
      if (!liste.length) throw new Error(`${a} : il manque une valeur`);
      if (cle === 'cartes' || cle === 'carte') d.cartes = ORDRE.filter((c) => new Set(liste.map((x) => trouve(x, ORDRE, (i) => REGIONS[i].nom, 'les cartes'))).has(c));
      else if (cle === 'heros') d.heros = HERO_IDS.filter((h) => new Set(liste.map((x) => trouve(x, HERO_IDS, (i) => HEROES[i].nom, 'les héros'))).has(h));
      else if (cle === 'forces' || cle === 'force') d.forces = FORCES.map((f) => f.id).filter((f) => new Set(liste.map((x) => trouve(x, FORCES.map((q) => q.id), (i) => FORCES.find((q) => q.id === i)!.nom, 'les forces'))).has(f));
      else if (cle === 'formats' || cle === 'format') { const n = (F: Format) => F.camps === 3 ? 'trois' : `${F.par}c${F.par}`, l = FORMATS.map(n); d.formats = FORMATS.filter((F) => new Set(liste.map((x) => trouve(x, l, (i) => nomFormat(FORMATS[l.indexOf(i)]), 'les formats'))).has(n(F))); }
      else if (cle === 'maledictions' || cle === 'malediction') d.mals = [...new Set(liste.map((x) => net(x) === 'aucune' ? null : trouve(x, MAL_IDS, (i) => MALEDICTIONS[i].nom, 'les malédictions')))];
      else if (cle === 'joueurs') d.joueurs = entiers(v, 1, 8, 'joueurs'); else if (cle === 'crans' || cle === 'cran') d.crans = entiers(v, 0, MAX_CRAN, 'crans'); else if (cle === 'parties') d.par = entiers(v, 1, 5000, 'parties')[0]; else if (cle === 'tolerance') d.tolerance = entiers(v, 1, 50, 'tolérance')[0]; else if (cle === 'minutes') d.minutes = entiers(v, 1, 10_000, 'minutes')[0];
      else throw new Error(`« ${cle}= » : option inconnue. Possibles : cartes, heros, forces, joueurs, crans, maledictions, formats, parties, tolerance, minutes`);
    } else if (d.rapport && !/^\d+$/.test(a)) d.rapport.push(a); else if (/^\d+$/.test(a)) d.par = entiers(a, 1, 5000, 'parties par combinaison')[0]; else if (net(a) === 'estime') d.estime = true; else if (net(a) === 'rapport') d.rapport = []; else if (net(a) === 'tout') d.modes = [...MODE_IDS];
    else for (const m of a.split(',')) { const q = MODE_IDS.find((x) => x === net(m)); if (!q) throw new Error(`« ${m} » : inconnu. Possibles : tout, ${MODE_IDS.join(', ')}`); if (!d.modes.includes(q)) d.modes.push(q); }
  }
  return d;
}

// ---------- les équipes
/** Une équipe qui tient debout : un tank et un soigneur pour trois ou quatre héros, comme le salon le conseille */
const PATRON: Poste[] = ['tank', 'soin', 'dps', 'dps', 'soutien', 'tank', 'soin', 'dps'];
/** Les héros de chaque joueur. La partie numéro `i` a toujours les mêmes, sur toutes les cartes et à tous les crans : on compare les cartes, pas les tirages. */
export function composition(f: Puissance, joueurs: number, i: number): HeroId[][] {
  const chacun = Math.min(f.places, herosMax(joueurs)), total = Math.min(MAX_HEROES, chacun * joueurs), choix = f.id === 'debutants' ? HEROS_COFFRES : HERO_IDS, out: HeroId[][] = Array.from({ length: joueurs }, () => []), pris = new Set<HeroId>();
  for (let k = 0; k < total; k++) { const r = PATRON[k], l = choix.filter((h) => postes(h)[0] === r), bons = l.length ? l : choix, sac = melange(bons, 500_000 + Math.floor(i / bons.length) * 17 + PATRON.indexOf(r)), h = Array.from({ length: bons.length }, (_, q) => sac[(i + k * 3 + q) % bons.length]).find((x) => !pris.has(x)) ?? choix.find((x) => !pris.has(x))!; pris.add(h); out[k % joueurs].push(h); }
  return out;
}
/** À partir de dix héros, faire jouer tout le monde coûte moins cher que de les tester un par un : chaque partie en juge quatre */
export const PEU = 10;
interface Tirage { f: Fiche; /** Ordre de passage : toutes les combinaisons avancent ensemble, une série arrêtée en route reste équilibrée */ rang: number }
const ficheH = (carte: RegionId, graine: number, e: HeroId[], rang: number): Tirage => ({ rang, f: { suite: SUITE_H, nom: e.join(', '), carte, graine, equipes: [e], ...REGLAGE[carte], adresse: ADRESSE_H, jusqua: LONG[carte], leger: true } });
/** Deux paquets de cinquante héros mélangés font vingt-cinq équipes de quatre : chaque héros joue exactement deux fois par tour, sur cette carte */
function tour(carte: RegionId, t: number): HeroId[][] {
  for (let essai = 0; ; essai++) { const s = 1_000_000 + ORDRE.indexOf(carte) * 100_000 + t * 40 + essai * 2, file = [...melange(HERO_IDS, s), ...melange(HERO_IDS, s + 1)], out: HeroId[][] = []; while (file.length) { const e: HeroId[] = []; for (let i = 0; i < file.length && e.length < 4;) if (e.includes(file[i])) i++; else e.push(...file.splice(i, 1)); out.push(e); } if (out.every((e) => e.length === 4)) return out; }
}
function planHeros(d: Demande): Tirage[] {
  const out: Tirage[] = [], k = d.heros.length; for (const [ci, carte] of ORDRE.entries()) if (d.cartes.includes(carte)) {
    if (k >= PEU) { for (let t = 0; t < Math.ceil(d.par / 2); t++) tour(carte, t).forEach((e, q) => out.push(ficheH(carte, 200_000 + t * 100 + q, e, t * 2 + q / 12.5))); continue; }
    // quelques héros seulement : chacun prend la même place, avec les mêmes trois voisins, sur la même carte. Des équipes témoins disent ce que vaut cette place sans eux.
    const autres = HERO_IDS.filter((h) => !d.heros.includes(h)), T = Math.max(1, Math.round(Math.sqrt(k))); for (let i = 0; i < d.par; i++) { const m = melange(autres, 3_000_000 + ci * 100_000 + i), e = (h: HeroId) => { const l = m.slice(0, 3); l.splice(i % 4, 0, h); return l; }; for (const h of [...d.heros, ...m.slice(3, 3 + T)]) out.push(ficheH(carte, 300_000 + i * 100, e(h), i)); }
  } return out;
}
function planCartes(d: Demande, mode: keyof typeof DEFAUT): Tirage[] {
  const D = DEFAUT[mode], ou = <T,>(l: T[], q: T[]): T[] => l.length ? l : q, out: Tirage[] = [], contre = mode === 'maitre', cartes = contre ? d.cartes.filter((c) => MJ_REGIONS.includes(c)) : d.cartes;
  for (const carte of cartes) for (const id of ou(d.forces, D.forces)) for (const n of ou(d.joueurs, D.joueurs)) for (const cran of contre ? [0] : ou(mode === 'cartes' || mode === 'crans' ? d.crans : [], D.crans)) for (const mal of contre ? [null] : ou(mode === 'cartes' || mode === 'maledictions' ? d.mals : [], D.mals)) for (let i = 0; i < d.par; i++) {
    const F = FORCES.find((f) => f.id === id)!; out.push({ rang: i, f: { suite: contre ? SUITE_M : SUITE_C, nom: id, carte, graine: 100_000 + i * 77, equipes: composition(F, n, i), or: F.or, objets: F.objets, niv: F.niv, adresse: F.adresse, ...(cran ? { cran } : {}), ...(mal ? { mal } : {}), ...(contre ? { contre } : {}), jusqua: contre ? 1200 : LONG[carte], leger: true } });
  } return out;
}
function planBataille(d: Demande): Tirage[] {
  const out: Tirage[] = [], peu = d.heros.length < PEU, autres = HERO_IDS.filter((h) => !d.heros.includes(h)); for (const [fi, F] of FORMATS.entries()) if (d.formats.includes(F)) {
    const n = F.camps * F.par * F.heros, met = (l: HeroId[], i: number, rang: number, g: number): void => { const equipes = Array.from({ length: F.camps }, (_, c) => Array.from({ length: F.par }, (_, j) => l.slice((c * F.par + j) * F.heros, (c * F.par + j + 1) * F.heros))); out.push({ rang, f: { suite: SUITE_B, nom: nomFormat(F), carte: 'plaine', graine: g + fi * 1_000_000 + i, equipes: [], or: 3, objets: -1, adresse: 1, jusqua: 2100, camps: { equipes, niv: equipes.map(() => 2) } } }); };
    if (peu) { d.heros.forEach((h, k) => { for (let i = 0; i < d.par; i++) { const l = melange(autres, 7_000_000 + fi * 100_000 + i).slice(0, n - 1); l.splice(i % n, 0, h); met(l, i * 100 + k, i, 80_000_000); } }); continue; }
    const file: HeroId[] = []; let t = 0; for (let i = 0; i < Math.ceil(d.par * HERO_IDS.length / n); i++) { const l: HeroId[] = []; if (file.length < n * 2) file.push(...melange(HERO_IDS, 5_000_000 + fi * 100_000 + ++t)); for (let k = 0; l.length < n;) if (l.includes(file[k])) k++; else l.push(...file.splice(k, 1)); met(melange(l, 6_000_000 + fi * 100_000 + i), i, i * n / HERO_IDS.length, 70_000_000); }
  } return out;
}
/** Toutes les parties demandées, sans doublon, dans l'ordre où les jouer */
export function plan(d: Demande): Fiche[] {
  const l = d.modes.flatMap((m) => m === 'heros' ? planHeros(d) : m === 'bataille' ? planBataille(d) : planCartes(d, m)), vu = new Set<string>();
  return l.map((t, i) => ({ ...t, i })).sort((a, b) => a.rang - b.rang || a.i - b.i).flatMap(({ f }) => { const c = cle(f); if (vu.has(c)) return []; vu.add(c); return [f]; });
}
/** Ce qui identifie une partie : la même fiche donne exactement la même partie */
export const cle = (f: Fiche): string => createHash('sha1').update(JSON.stringify(f)).digest('hex').slice(0, 14);
