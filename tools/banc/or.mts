// La vitesse de l'or : combien par minute, sur quelle carte, avec quelle équipe, à quelle heure de la partie, et ce que cela permet d'acheter.
import fs from 'node:fs'; import path from 'node:path';
import { HERO_IDS, MAX_TRACK, ORDRE, REGIONS, SLOT_COST, VERSION, prixDe, trackCost, type RegionId } from '../../packages/engine/src/index.ts';
import type { Bilan } from './partie.mts'; import { PROFILS } from './suites.mts';
type Cle = (b: Bilan) => boolean;
const med = (l: number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
/** Or, or des coffres et valeur des objets, par minute de jeu */
export interface Rythme { n: number; or: number; coffres: number; objets: number }
const rythme = (l: Bilan[], quoi: Cle = () => true): Rythme => { const q = l.filter(quoi), m = q.reduce((a, b) => a + b.t, 0) / 60 || 1, s = (f: (b: Bilan) => number) => q.reduce((a, b) => a + f(b), 0) / m; return { n: q.length, or: s((b) => b.gains!.coffres + b.gains!.pieces), coffres: s((b) => b.gains!.coffres), objets: s((b) => b.gains!.objets) }; };
export const TRANCHES = [0, 5, 10, 15] as const;
/** Or par minute pendant une tranche de cinq minutes, sur les parties qui l'ont jouée en entier */
const tranche = (l: Bilan[], de: number): number | null => { const v = l.flatMap((b) => { const m = b.gains!.minutes; return m.length >= de + 5 ? [(m[de + 4] - (de ? m[de - 1] : 0)) / 5] : []; }); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
export interface Or { version: string; n: number; tout: Rythme; cartes: { carte: RegionId; tout: Rythme; par: Record<string, Rythme> }[]; profils: { nom: string; r: Rythme; tranches: (number | null)[] }[] }
export function mesureOr(tout: Bilan[]): Or | null {
  const l = tout.filter((b) => b.fiche.suite === 'or' && b.gains && b.t > 60); if (!l.length) return null; const P = PROFILS.map((p) => p.nom).filter((p) => l.some((b) => b.fiche.nom === p));
  return { version: VERSION, n: l.length, tout: rythme(l), cartes: ORDRE.filter((c) => l.some((b) => b.fiche.carte === c)).map((carte) => ({ carte, tout: rythme(l, (b) => b.fiche.carte === carte), par: Object.fromEntries(P.map((p) => [p, rythme(l, (b) => b.fiche.carte === carte && b.fiche.nom === p)])) })), profils: P.map((nom) => { const q = l.filter((b) => b.fiche.nom === nom); return { nom, r: rythme(q), tranches: TRANCHES.map((t) => tranche(q, t)) }; }) };
}
/** Ce que l'on veut s'acheter, et son prix */
export const ACHATS: [string, number][] = [['la troisième place', SLOT_COST[2]], ['la quatrième place', SLOT_COST[3]], ['la cinquième place', SLOT_COST[4]], ['un nouveau héros', med(HERO_IDS.slice(3).map(prixDe))], ['un héros entraîné à moitié', Array.from({ length: MAX_TRACK / 2 }, (_, i) => trackCost(i) * 3).reduce((a, x) => a + x, 0)], ['un héros au maximum', Array.from({ length: MAX_TRACK }, (_, i) => trackCost(i) * 3).reduce((a, x) => a + x, 0)]];
/** Minutes de jeu pour réunir une somme, objets revendus compris */
export const minutes = (or: number, r: Rythme): number => or / Math.max(.1, r.or + r.objets);
const nb = (v: number, d = 0): string => v.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const duree = (m: number): string => m < 90 ? `${nb(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
/** Une carte, une tranche ou une version ne se juge pas sur trois parties */
const ASSEZ = 8, ASSEZ_V = 72;
/** Ce qui paraît déréglé, et seulement les gros écarts. `avant` : la même mesure sur une ancienne version. */
export function alertesOr(o: Or | null, avant?: Or): string[] {
  if (!o) return []; const A: string[] = [], m = med(o.cartes.map((c) => c.tout.or)), d = o.profils.find((p) => p.nom === 'débutants'), e = o.profils.find((p) => p.nom === 'équipés');
  if (o.cartes.length > 4) for (const c of o.cartes) { const k = c.tout.or / Math.max(1, m); if (c.tout.n >= ASSEZ && (k > 1.9 || k < .5)) A.push(`Or, ${REGIONS[c.carte].nom} : ${nb(c.tout.or)} par minute, ${k > 1 ? `${nb(k, 1)} fois plus` : `${nb(1 / k, 1)} fois moins`} qu’une carte moyenne`); }
  for (const p of o.profils) if (p.r.n >= ASSEZ * 3) for (let i = 1; i < p.tranches.length; i++) { const a = p.tranches[i - 1], b = p.tranches[i]; if (a !== null && b !== null && b < a * .5) A.push(`Or, ${p.nom} : le gain tombe de ${nb(a)} à ${nb(b)} par minute après ${TRANCHES[i]} minutes de jeu`); }
  if (d && minutes(ACHATS[0][1], d.r) > 20) A.push(`Or, débutants : ${duree(minutes(ACHATS[0][1], d.r))} de jeu pour le tout premier achat (${ACHATS[0][0]})`);
  if (d && e && e.r.or > d.r.or * 5) A.push(`Or : une équipe équipée gagne ${nb(e.r.or / Math.max(1, d.r.or), 1)} fois plus vite que des débutants`);
  if (avant && Math.min(o.n, avant.n) >= ASSEZ_V) { const k = o.tout.or / Math.max(1, avant.tout.or); if (k > 1.3 || k < .75) A.push(`Or : ${k > 1 ? '+' : '−'}${nb(Math.abs(k - 1) * 100)} % par minute depuis la ${avant.version} (${nb(avant.tout.or)} → ${nb(o.tout.or)})`); }
  return A;
}
/** Une mesure par version, pour voir l'or grimper ou fondre d'une mise à jour à l'autre. Rend celle de la version d'avant. */
export function garde(dir: string, o: Or): Or | undefined { const f = path.join(dir, 'or.json'), l = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) as Or[] : [], autres = l.filter((x) => x.version !== o.version); fs.writeFileSync(f, JSON.stringify([...autres, o], null, 1)); return autres.at(-1); }
export function texteOr(o: Or): string {
  const P = o.profils.map((p) => p.nom), c = (t: string, n: number) => t.padStart(n), l: string[] = [`\nOr par minute de jeu (${o.n} parties) : ${nb(o.tout.or)}, dont ${nb(o.tout.coffres)} dans les coffres. Objets revendus : ${nb(o.tout.objets)} de plus.`, `   ${''.padEnd(28)}${P.map((p) => c(p, 12)).join('')}${c('toutes', 10)}${c('coffres', 10)}${c('objets', 10)}`];
  for (const x of o.cartes) l.push(`   ${REGIONS[x.carte].nom.padEnd(28)}${P.map((p) => c(nb(x.par[p].or), 12)).join('')}${c(nb(x.tout.or), 10)}${c(nb(x.tout.coffres), 10)}${c(nb(x.tout.objets), 10)}`);
  l.push(`\n   ${'Or par minute, pendant'.padEnd(28)}${P.map((p) => c(p, 12)).join('')}`); TRANCHES.forEach((t, i) => l.push(`   ${`de ${t} à ${t + 5} minutes`.padEnd(28)}${o.profils.map((p) => c(p.tranches[i] === null ? '–' : nb(p.tranches[i]!), 12)).join('')}`));
  l.push(`\n   ${'Temps de jeu pour s’offrir'.padEnd(38)}${P.map((p) => c(p, 14)).join('')}`); for (const [n, or] of ACHATS) l.push(`   ${`${n} (${nb(or)})`.padEnd(38)}${o.profils.map((p) => c(duree(minutes(or, p.r)), 14)).join('')}`); return l.join('\n');
}
/** La même chose dans le rapport */
export function pageOr(o: Or, table: (tete: string[], l: string[][]) => string): string {
  const P = o.profils.map((p) => p.nom), maj = (t: string) => t[0].toUpperCase() + t.slice(1); return `<h2>La vitesse de l’or</h2><p class="s">Or gagné par minute de jeu, avec les trois équipes de référence. En moyenne ${nb(o.tout.or)} par minute, dont ${nb(o.tout.coffres)} dans les coffres ; les objets trouvés, revendus à la taverne, en rapportent ${nb(o.tout.objets)} de plus.</p>${table(['', ...P.map(maj), 'Toutes', 'Dont coffres', 'Objets revendus', 'Parties'], o.cartes.map((c) => [REGIONS[c.carte].nom, ...P.map((p) => nb(c.par[p].or)), `<b>${nb(c.tout.or)}</b>`, nb(c.tout.coffres), nb(c.tout.objets), String(c.tout.n)]))}
<p class="s">Selon l’heure de la partie, sur les parties qui durent assez longtemps.</p>${table(['', ...P.map(maj)], TRANCHES.map((t, i) => [`De ${t} à ${t + 5} minutes`, ...o.profils.map((p) => p.tranches[i] === null ? '–' : nb(p.tranches[i]!))]))}<p class="s">Temps de jeu pour s’offrir quelque chose, objets revendus compris.</p>${table(['', 'Prix', ...P.map(maj)], ACHATS.map(([n, or]) => [maj(n), nb(or), ...o.profils.map((p) => duree(minutes(or, p.r)))]))}`;
}
