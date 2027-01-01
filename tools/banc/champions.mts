// L'équilibre des héros dans la « Bataille de château » : qui fait gagner son camp, une fois mis de côté ses coéquipiers, ses adversaires et son château de départ.
// Un simple taux de victoire mentirait : un héros moyen tombé deux fois sur de bons voisins aurait l'air trop fort. Ici, toutes les parties répondent ensemble.
import { HERO_IDS, HEROES, PLANS, postes, type HeroId, type NiveauB } from '../../packages/engine/src/index.ts';
import { marge, med, moy } from './nombres.mts'; import type { Bilan, Fiche } from './partie.mts';
export const SUITE_B = 'bataille-heros';
/** Les formats joués, à tour de rôle : le duel à trois héros, deux contre deux, et les trois châteaux */
export interface Format { camps: number; par: number; heros: number }
export const FORMATS: Format[] = [{ camps: 2, par: 1, heros: 3 }, { camps: 2, par: 2, heros: 2 }, { camps: 3, par: 1, heros: 3 }];
export const melange = <T,>(l: readonly T[], n: number): T[] => { const r = [...l]; let s = (n * 7919 + 13) & 0x7fffffff; for (let i = r.length - 1; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const j = (s >> 8) % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
export const nomFormat = (F: Format): string => F.camps === 3 ? 'trois châteaux' : `${F.par} contre ${F.par}`;
/** Des équipes tirées au sort, sans doublon dans une partie. Tous les héros jouent le même nombre de fois, à une partie près. */
export function tiragesB(parties: number, serie = 0, niv: NiveauB = 2): Fiche[] {
  const out: Fiche[] = [], file: HeroId[] = []; let tour = 0;
  for (let i = 0; i < parties; i++) {
    const F = FORMATS[i % FORMATS.length], n = F.camps * F.par * F.heros, l: HeroId[] = []; if (file.length < n * 2) file.push(...melange(HERO_IDS, serie * 1000 + ++tour)); for (let k = 0; l.length < n;) if (l.includes(file[k])) k++; else l.push(...file.splice(k, 1));
    // chaque camp prend un héros à son tour : le début de la file n'est pas toujours du même côté
    const m = melange(l, serie * 77_777 + i), equipes = Array.from({ length: F.camps }, (_, c) => Array.from({ length: F.par }, (_, j) => m.slice((c * F.par + j) * F.heros, (c * F.par + j + 1) * F.heros)));
    out.push({ suite: SUITE_B, nom: nomFormat(F), carte: 'plaine', graine: 60_000 + serie * 100_000 + i, equipes: [], or: 3, objets: -1, adresse: 1, jusqua: 2100, camps: { equipes, niv: equipes.map(() => niv) } });
  } return out;
}
export interface Force { id: HeroId; nom: string; role: string; n: number; victoires: number; bas: number; haut: number; /** Ce que gagne un camp moyen en le prenant à la place d'un héros moyen, en points de victoire dans un duel */ points: number; /** Fourchette à 95 % de ces points */ min: number; max: number; /** Solidité : au-delà de 3, presque sûr */ z: number; /** Part des dégâts de son camp */ deg: number; soin: number; vaincus: number; debout: number }
/** Matrice symétrique inversée, par Gauss-Jordan */
export function inverse(A: number[][]): number[][] {
  const n = A.length, M = A.map((l, i) => [...l, ...l.map((_, j) => i === j ? 1 : 0)]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i]; for (let j = 0; j < 2 * n; j++) M[i][j] /= d; for (let k = 0; k < n; k++) if (k !== i && M[k][i]) { const q = M[k][i]; for (let j = i; j < 2 * n; j++) M[k][j] -= q * M[i][j]; } } return M.map((l) => l.slice(n));
}
/** Chaque camp vaut la somme de ses héros, plus son château ; la chance de gagner suit (logit). `RAPPEL` ramène vers la moyenne ceux qu'on a peu vus. */
const RAPPEL = 1;
export function forces(tout: Bilan[]): Force[] {
  const l = tout.filter((b) => b.fiche.suite === SUITE_B && b.fiche.camps && b.camp !== undefined && b.camp >= 0); if (!l.length) return [];
  // les héros d'abord, puis la place de départ : à deux châteaux, celui du haut ; à trois, les deux autres
  const H = HERO_IDS.length, N = H + 3, rang = new Map(HERO_IDS.map((h, i) => [h, i])), parties = l.map((b) => ({ g: b.camp!, X: b.fiche.camps!.equipes.map((eq, c) => { const hs = eq.flat(), x = new Map<number, number>(); for (const h of hs) x.set(rang.get(h)!, 1 / hs.length * 3); if (c) x.set(H + (b.fiche.camps!.equipes.length === 2 ? 0 : c), 1); return x; }) }));
  let t = new Array<number>(N).fill(0), V: number[][] = [];
  for (let tour = 0; tour < 25; tour++) {
    const G = t.map((q) => -RAPPEL * q), S = t.map((_, i) => t.map((_, j) => i === j ? RAPPEL : 0));
    for (const { g, X } of parties) {
      const s = X.map((x) => [...x].reduce((a, [i, v]) => a + v * t[i], 0)), m = Math.max(...s), e = s.map((q) => Math.exp(q - m)), T = e.reduce((a, b) => a + b, 0), p = e.map((q) => q / T), M = new Map<number, number>(); X.forEach((x, c) => { for (const [i, v] of x) M.set(i, (M.get(i) ?? 0) + p[c] * v); });
      for (const [i, v] of X[g]) G[i] += v; for (const [i, v] of M) G[i] -= v; X.forEach((x, c) => { for (const [i, v] of x) for (const [j, w] of x) S[i][j] += p[c] * v * w; }); for (const [i, v] of M) for (const [j, w] of M) S[i][j] -= v * w;
    }
    V = inverse(S); const d = V.map((q) => q.reduce((a, v, i) => a + v * G[i], 0)), pas = Math.max(...d.map(Math.abs)); t = t.map((q, i) => q + d[i] * Math.min(1, 1 / pas || 1)); if (pas < 1e-6) break;
  }
  // on compare chaque héros à la moyenne des autres : le niveau commun, que rien ne mesure, ne doit pas gonfler l'incertitude
  const mt = moy(t.slice(0, H)), col = V.slice(0, H).map((q) => moy(q.slice(0, H))), fond = moy(col), sur = (x: number): number => 1 / (1 + Math.exp(-x)) - .5; return HERO_IDS.map((id, i): Force => {
    const a = l.flatMap((b) => { const c = b.fiche.camps!.equipes.findIndex((e) => e.flat().includes(id)); return c < 0 ? [] : [{ b, c, h: b.heros.find((h) => h.id === id && h.c === c) }]; }), k = a.filter(({ b, c }) => b.camp === c).length, [bas, haut] = marge(k, a.length), vus = a.flatMap(({ b, c, h }) => h ? [{ h, t: b.t, camp: b.heros.filter((o) => o.c === c).reduce((s, o) => s + o.deg, 0) }] : []), s = Math.sqrt(V[i][i] - 2 * col[i] + fond);
    return { id, nom: HEROES[id].nom, role: postes(id)[0], n: a.length, victoires: k / Math.max(1, a.length), bas, haut, points: sur(t[i] - mt), min: sur(t[i] - mt - 1.96 * s), max: sur(t[i] - mt + 1.96 * s), z: (t[i] - mt) / s, deg: moy(vus.map((q) => q.h.deg / Math.max(1, q.camp))), soin: moy(vus.map((q) => q.h.soin / Math.max(1, q.t) * 60)), vaincus: moy(vus.map((q) => q.h.vaincus / Math.max(1, q.t) * 600)), debout: moy(vus.map((q) => q.h.debout)) };
  }).sort((a, b) => b.points - a.points);
}
export interface Place { nom: string; camps: number; chateau: string; n: number; victoires: number; bas: number; haut: number; t: number; sans: number }
/** Chaque château, format par format : on attend la même part pour tous. Les héros étant tirés au sort ou échangés, seul le terrain peut faire la différence. */
export function places(tout: Bilan[], cle: (f: Fiche) => string): Place[] {
  const m = new Map<string, Bilan[]>(); for (const b of tout) if (b.fiche.camps && b.camp !== undefined && b.fin !== 'planté') m.set(cle(b.fiche), [...(m.get(cle(b.fiche)) ?? []), b]);
  return [...m].flatMap(([nom, l]) => { const n = l[0].fiche.camps!.equipes.length as 2 | 3, f = l.filter((b) => b.camp! >= 0); return PLANS[n].chateaux.map((c, i): Place => { const k = f.filter((b) => b.camp === i).length, [bas, haut] = marge(k, f.length); return { nom, camps: n, chateau: c.nom, n: f.length, victoires: k / Math.max(1, f.length), bas, haut, t: med(l.map((b) => b.t)), sans: l.length - f.length }; }); });
}
/** Ce qu'il faudrait regarder, en une phrase par héros. Sur cinquante héros, un écart de 2 arrive par hasard : on attend 3. `tol` : sur une très grande série, un petit écart devient sûr sans devenir grave. */
export const alertesB = (tout: Bilan[], tol = 0): string[] => [...places(tout, (f) => `${f.camps!.equipes.length} châteaux`).filter((p) => p.n >= 12 && (p.bas > 1 / p.camps || p.haut < 1 / p.camps)).map((p) => `Bataille à ${p.nom}, ${p.chateau} : gagne ${p.bas > 1 / p.camps ? 'trop' : 'trop peu'} souvent (${Math.round(p.victoires * 100)} % pour ${Math.round(100 / p.camps)} attendus, ${p.n} parties)`), ...forces(tout).filter((f) => Math.abs(f.z) >= 3 && f.n >= 12 && Math.abs(f.points) >= tol).map((f) => `Bataille de château, ${f.nom} : ${f.points > 0 ? 'trop fort' : 'trop faible'}, ${f.points > 0 ? '+' : '−'}${Math.abs(Math.round(f.points * 100))} points de victoires pour son camp (${f.n} parties)`)];
