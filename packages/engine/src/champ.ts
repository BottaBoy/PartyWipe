// « Bataille de château », essai brut : le terrain. Deux longues routes ovales et coudées entre deux châteaux ; en bas la Basse-Cour, en haut la Cour du roi.
import type { Rock, RockKind, World } from './map';
import { between, rand, type Seeded } from './rng';

/** Graine réservée : aucune vraie partie ne la tire */
export const CHAMP = -777;
export type ChateauId = 'ferme' | 'cour';
export const CHATEAUX: readonly { id: ChateauId; nom: string; maitre: string; x: number; y: number }[] = [
  { id: 'ferme', nom: 'La Basse-Cour', maitre: 'Abel Récolte', x: 2100, y: 3800 }, { id: 'cour', nom: 'La Cour du roi', maitre: 'Richard Cœur-de-Litière', x: 2100, y: 400 },
];
/** Distance des tours à leur château, en suivant la route : la dernière, celle du milieu, la première attaquée */
export const PAS_TOUR = [640, 1250, 1870] as const;
/** On se soigne et on se relève à cette distance de son château */
export const FOYER = 330;
/** Un point tous les tant, le long de la route */
const PAS = 30, COUDE = 190, C = 2100, DEMI = [[0, 1700], [-800, 1500], [-1230, 900], [-1230, 0]] as const;
export interface Voie { p: { x: number; y: number }[]; l: number }
/** La route, du château du bas à celui du haut, coins arrondis, points à distance régulière */
function trace(cote: 1 | -1): Voie {
  const c = [...DEMI.map(([x, y]) => [x * cote, y]), ...DEMI.slice(0, 3).reverse().map(([x, y]) => [x * cote, -y])], fin: [number, number][] = [[c[0][0], c[0][1]]];
  for (let i = 1; i < c.length - 1; i++) {
    const [ax, ay] = c[i - 1], [bx, by] = c[i], [dx, dy] = c[i + 1], l1 = Math.hypot(ax - bx, ay - by), l2 = Math.hypot(dx - bx, dy - by), p = [bx + (ax - bx) / l1 * COUDE, by + (ay - by) / l1 * COUDE], q = [bx + (dx - bx) / l2 * COUDE, by + (dy - by) / l2 * COUDE];
    for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; fin.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]); }
  }
  fin.push([c[c.length - 1][0], c[c.length - 1][1]]); const p: { x: number; y: number }[] = [{ x: fin[0][0] + C, y: fin[0][1] + C }]; let reste = PAS, l = 0;
  for (let i = 1; i < fin.length; i++) { const [ax, ay] = fin[i - 1], [bx, by] = fin[i], d = Math.hypot(bx - ax, by - ay); let s = reste; for (; s <= d; s += PAS) p.push({ x: ax + (bx - ax) * s / d + C, y: ay + (by - ay) * s / d + C }); reste = s - d; l += d; }
  p.push({ x: fin[fin.length - 1][0] + C, y: fin[fin.length - 1][1] + C }); return { p, l };
}
/** La route de gauche, puis celle de droite */
export const ROUTES: readonly [Voie, Voie] = [trace(1), trace(-1)];
/** Le point de la route `v` à la distance `s` du château du camp `c` */
export function surVoie(c: number, v: number, s: number): { x: number; y: number } {
  const V = ROUTES[v], q = Math.max(0, Math.min(V.l, c ? V.l - s : s)) / PAS, i = Math.min(V.p.length - 2, Math.floor(q)), k = Math.min(1, q - i), a = V.p[i], b = V.p[i + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
/** Où en est-on sur la route `v`, vu du camp `c` : la distance parcourue, et l'écart à la route */
export function enRoute(c: number, v: number, o: { x: number; y: number }): { s: number; d: number } {
  const V = ROUTES[v]; let b = 0, bd = 1e18; for (let i = 0; i < V.p.length; i++) { const q = (V.p[i].x - o.x) ** 2 + (V.p[i].y - o.y) ** 2; if (q < bd) { bd = q; b = i; } } const s = Math.min(V.l, b * PAS); return { s: c ? V.l - s : s, d: Math.sqrt(bd) };
}
/** La tour `r` (0 près du château) de la route `v` : au bord, du côté du milieu de la carte */
export function placeTour(c: number, v: number, r: number): { x: number; y: number } { const a = surVoie(c, v, PAS_TOUR[r]), l = Math.hypot(C - a.x, C - a.y) || 1; return { x: a.x + (C - a.x) / l * 96, y: a.y + (C - a.y) / l * 96 }; }
export function terrain(s: Seeded): World {
  const rocks: Rock[] = [], routes = [...ROUTES[0].p, ...ROUTES[1].p], tours = [0, 1].flatMap((c) => [0, 1].flatMap((v) => [0, 1, 2].map((r) => placeTour(c, v, r)))), loin = (l: { x: number; y: number }[], x: number, y: number, d: number) => l.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > d * d);
  // une moitié tirée au sort, l'autre à l'identique : personne n'a le meilleur terrain
  const put = (k: RockKind, n: number, r: number, gap: number) => { for (let i = 0, t = 0; i < n && t < n * 30; t++) { const x = between(s, 90, 4110), y = between(s, C + 60, 4110), z = between(s, .85, 1.2); if (!loin(routes, x, y, 165 + r) || !loin([...CHATEAUX], x, y, 430) || !loin(tours, x, y, 130) || !loin(rocks, x, y, gap)) continue; const v = Math.floor(rand(s) * 4), S = Math.round(z * 100) / 100; rocks.push({ k, x: Math.round(x), y: Math.round(y), s: S, r: r * z, v }, { k, x: Math.round(2 * C - x), y: Math.round(2 * C - y), s: S, r: r * z, v }); i++; } };
  put('colline', 15, 34, 230); put('rocher', 14, 17, 170); put('arbre', 78, 11, 88);
  // le deuxième lieu sert de butoir dans tout le moteur : il attend loin de la carte
  return { places: [{ id: 0, k: 'camp', x: -9e3, y: -9e3 }, { id: 1, k: 'chateau', x: -9e3, y: -9e3 }], rocks, blobs: [], paths: ROUTES.map((v) => v.p.flatMap((q) => [Math.round(q.x), Math.round(q.y)])), champ: true };
}
