// Des bilans aux constats : ce qui est cassé, ce qui est déséquilibré, et à quel point on peut s'y fier.
import { HERO_IDS, HEROES, ORDRE, REGIONS, postes, type HeroId, type RegionId } from '../../packages/engine/src/index.ts'; import { sansTraduction } from './langues.mts';
import type { Bilan, Faute, Fiche } from './partie.mts'; import { alertesOr, mesureOr, type Or } from './or.mts';
export const med = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0, moy = (l: number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), taux = (l: Bilan[]): number => l.filter((b) => b.fin === 'gagné').length / Math.max(1, l.length);
/** Fourchette à 95 % d'une part mesurée sur n parties (Wilson) : la vraie valeur est dedans 19 fois sur 20 */
export const marge = (k: number, n: number): [number, number] => { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - e), Math.min(1, c + e)]; };
export interface LigneHeros { id: HeroId; nom: string; role: string; n: number; victoires: number; bas: number; haut: number; /** Écart avec ce qu'on attendait sur les mêmes cartes, en points, et sa solidité : au-delà de 2, sans doute vrai ; au-delà de 3, presque sûr */ ecart: number; z: number; deg: number; soin: number; debout: number; chutes: number }
/** Chaque héros comparé à la moyenne des parties jouées sur les mêmes cartes : une carte difficile ne pénalise personne */
export function parHeros(tout: Bilan[]): LigneHeros[] {
  const l = tout.filter((b) => b.fiche.suite === 'heros' && b.fin !== 'planté'), T = new Map(ORDRE.map((c) => [c, taux(l.filter((b) => b.fiche.carte === c))])); if (!l.length) return [];
  return HERO_IDS.map((id): LigneHeros => {
    const a = l.filter((b) => b.heros.some((h) => h.id === id)), k = a.filter((b) => b.fin === 'gagné').length, att = a.map((b) => T.get(b.fiche.carte)!), v = att.reduce((s, p) => s + p * (1 - p), 0), moi = a.map((b) => ({ h: b.heros.find((h) => h.id === id)!, b })), [bas, haut] = marge(k, a.length);
    return { id, nom: HEROES[id].nom, role: postes(id)[0], n: a.length, victoires: k / Math.max(1, a.length), bas, haut, ecart: (k - att.reduce((s, p) => s + p, 0)) / Math.max(1, a.length), z: v ? (k - att.reduce((s, p) => s + p, 0)) / Math.sqrt(v) : 0, deg: med(moi.map(({ h, b }) => h.deg / Math.max(1, b.heros.reduce((s, o) => s + o.deg, 0)))), soin: med(moi.map(({ h, b }) => h.soin / Math.max(1, b.t) * 60)), debout: moy(moi.map(({ h }) => h.debout)), chutes: moy(moi.map(({ h, b }) => h.chutes / Math.max(1, b.t) * 600)) };
  }).sort((a, b) => b.ecart - a.ecart);
}
export interface Groupe { suite: string; nom: string; n: number; victoires: number; bas: number; haut: number; t: number; tombe: number; long: number; niveau: number; tueurs: [string, number][] }
export function groupes(tout: Bilan[], suite: string, cle: (f: Fiche) => string): Groupe[] {
  const m = new Map<string, Bilan[]>(); for (const b of tout) if (b.fiche.suite === suite) m.set(cle(b.fiche), [...(m.get(cle(b.fiche)) ?? []), b]);
  return [...m].map(([nom, l]) => { const k = l.filter((b) => b.fin === 'gagné').length, [bas, haut] = marge(k, l.length), t: Record<string, number> = {}; for (const b of l) if (b.tueur && b.fin === 'tombé') t[b.tueur] = (t[b.tueur] ?? 0) + 1; return { suite, nom, n: l.length, victoires: k / l.length, bas, haut, t: med(l.map((b) => b.t)), tombe: l.filter((b) => b.fin === 'tombé').length, long: l.filter((b) => b.fin === 'trop long').length, niveau: med(l.map((b) => b.niveau)), tueurs: Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 3) }; });
}
export interface Panne { regle: string; n: number; exemples: { fiche: Fiche; f: Faute; pile?: string }[] }
export function pannes(tout: Bilan[]): Panne[] { const m = new Map<string, Panne>(); for (const b of tout) for (const f of b.fautes) { const p = m.get(f.regle) ?? { regle: f.regle, n: 0, exemples: [] }; p.n++; if (p.exemples.length < 3) p.exemples.push({ fiche: b.fiche, f, ...(b.pile ? { pile: b.pile } : {}) }); m.set(f.regle, p); } return [...m.values()].sort((a, b) => b.n - a.n); }
export interface Alerte { grave: boolean; quoi: string }
const pc = (v: number) => `${Math.round(v * 100)} %`;
/** Ce qui mérite qu'on s'y arrête. Rien n'est affirmé sur trop peu de parties : c'est la fourchette qui décide, pas la moyenne. */
export function alertes(tout: Bilan[], orAvant?: Or): Alerte[] {
  const A: Alerte[] = [], C = groupes(tout, 'cartes', (f) => `${f.carte}|${f.nom}`), v = (c: string, p: string) => C.find((x) => x.nom === `${c}|${p}`);
  for (const m of sansTraduction(tout)) A.push({ grave: true, quoi: `Texte sans ${m.langue} : « ${m.texte} » (${m.carte})` });
  for (const p of pannes(tout)) A.push({ grave: true, quoi: `${p.regle} (${p.n} partie${p.n > 1 ? 's' : ''}) : ${p.exemples[0].f.detail}` });
  for (const c of ORDRE) { const l = C.filter((x) => x.nom.startsWith(`${c}|`)), e = v(c, 'équipés'), d = v(c, 'débutants'), n = l.reduce((a, x) => a + x.n, 0); if (!n) continue; if (l.every((x) => !x.victoires)) A.push({ grave: n >= 8, quoi: `${REGIONS[c].nom} : jamais gagnée en ${n} parties` }); else if (e && e.haut < .5) A.push({ grave: false, quoi: `${REGIONS[c].nom} : même une équipe équipée gagne moins d’une fois sur deux (${pc(e.victoires)} sur ${e.n})` }); if (c !== 'plaine' && d && d.bas > .6) A.push({ grave: false, quoi: `${REGIONS[c].nom} : des débutants la gagnent ${pc(d.victoires)} du temps` }); const long = l.reduce((a, x) => a + x.long, 0); if (long / n > .1) A.push({ grave: false, quoi: `${REGIONS[c].nom} : ${long} parties sur ${n} ne finissent ni en victoire ni en défaite` }); }
  for (const h of parHeros(tout)) if (Math.abs(h.z) >= 3) A.push({ grave: false, quoi: `${h.nom} : ${h.ecart > 0 ? 'trop fort' : 'trop faible'}, ${h.ecart > 0 ? '+' : '−'}${Math.abs(Math.round(h.ecart * 100))} points de victoires (${h.n} parties)` });
  const K = groupes(tout, 'crans', (f) => f.nom); for (let i = 1; i < K.length; i++) if (K[i].bas > K[i - 1].haut) A.push({ grave: false, quoi: `${K[i].nom} : plus facile que ${K[i - 1].nom}` });
  const O = rente(tout), mo = med(O.map((o) => o.or)); if (O.length > 4) for (const o of O) if (o.n >= 12 && o.or > mo * 2) A.push({ grave: false, quoi: `${REGIONS[o.carte].nom} : rapporte ${(o.or / mo).toFixed(1).replace('.', ',')} fois l’or par minute d’une carte moyenne` });
  const cr = tout.filter((b) => b.fiche.suite === 'crans'), bas = cr.filter((b) => (b.fiche.cran ?? 0) < 3), haut = cr.filter((b) => (b.fiche.cran ?? 0) > 7); if (bas.length > 9 && haut.length > 9 && taux(haut) >= taux(bas)) A.push({ grave: false, quoi: `Crans de difficulté : les derniers se gagnent aussi souvent que les premiers (${pc(taux(haut))} contre ${pc(taux(bas))})` });
  for (const m of groupes(tout, 'bataille', () => 'tout')) if (m.bas > .5 || m.haut < .5) A.push({ grave: false, quoi: `Bataille de château : le camp ${m.bas > .5 ? 'du bas' : 'du haut'} gagne trop souvent (${pc(m.victoires)} pour le bas, ${m.n} parties)` });
  for (const m of groupes(tout, 'maitre', (f) => `${f.carte}, ${f.nom}`)) { if (m.haut < .3) A.push({ grave: false, quoi: `Contre le Maître, ${m.nom} : les héros ne gagnent presque jamais (${pc(m.victoires)} sur ${m.n})` }); if (m.bas > .7) A.push({ grave: false, quoi: `Contre le Maître, ${m.nom} : le Maître ne gagne presque jamais (${pc(1 - m.victoires)} sur ${m.n})` }); }
  for (const quoi of alertesOr(mesureOr(tout), orAvant)) A.push({ grave: false, quoi });
  return A.sort((a, b) => Number(b.grave) - Number(a.grave));
}
/** Or gagné par minute de jeu, carte par carte : une carte qui rapporte bien plus que les autres devient la seule qu'on joue. Les cartes se comparent dans une même suite. */
export function rente(tout: Bilan[], suite = 'cartes'): { carte: RegionId; or: number; n: number }[] { return ORDRE.flatMap((carte) => { const l = tout.filter((b) => b.fiche.suite === suite && b.fiche.carte === carte && b.t > 60); return l.length ? [{ carte, or: l.reduce((a, b) => a + b.or, 0) / (l.reduce((a, b) => a + b.t, 0) / 60), n: l.length }] : []; }); }
