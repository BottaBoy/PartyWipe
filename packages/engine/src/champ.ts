// « Bataille de château » : les deux terrains. À deux châteaux, deux longues routes ovales et coudées ; à trois, un triangle aux coins coupés, une route entre chaque paire de voisins.
// Un seul morceau est dessiné, celui de la Basse-Cour, puis tourné d'un château à l'autre : personne n'a le meilleur terrain.
import type { Rock, RockKind, World } from './map';
import { between, rand, type Seeded } from './rng';

/** Graines réservées : aucune vraie partie ne les tire */
export const CHAMP = -777, CHAMP3 = -778;
export type ChateauId = 'ferme' | 'cour' | 'minuit';
export interface Chateau { id: ChateauId; nom: string; maitre: string; x: number; y: number }
export interface Voie { p: { x: number; y: number }[]; l: number; /** Les camps des deux bouts */ a: number; b: number }
/** Ce qu'on se dispute à côté des routes */
export type LieuK = 'interim' | 'fanfare' | 'contrat';
export interface LieuB { k: LieuK; x: number; y: number }
export interface PlanB {
  n: 2 | 3; graine: number; /** Le milieu de la carte */ x: number; y: number; chateaux: readonly Chateau[]; routes: readonly Voie[]; lieux: readonly LieuB[];
  /** Distance des tours à leur château, en suivant la route : la dernière, celle du milieu, la première attaquée */ tours: readonly number[]; /** Joueurs par château, au plus */ max: number;
}
/** On se soigne et on se relève à cette distance de son château */
export const FOYER = 330;
/** Un point tous les tant, le long de la route */
const PAS = 30, COUDE = 190;
type P2 = readonly [number, number];
const NOMS: Record<ChateauId, [string, string]> = { ferme: ['La Basse-Cour', 'Abel Récolte'], cour: ['La Cour du roi', 'Richard Cœur-de-Litière'], minuit: ['Le Manoir de Minuit', 'Ella Trépassé'] };

/** Une ligne brisée : coins arrondis, points à distance régulière */
function trace(c: P2[], a: number, b: number): Voie {
  const fin: P2[] = [c[0]];
  for (let i = 1; i < c.length - 1; i++) {
    const [ax, ay] = c[i - 1], [bx, by] = c[i], [dx, dy] = c[i + 1], l1 = Math.hypot(ax - bx, ay - by), l2 = Math.hypot(dx - bx, dy - by), p = [bx + (ax - bx) / l1 * COUDE, by + (ay - by) / l1 * COUDE], q = [bx + (dx - bx) / l2 * COUDE, by + (dy - by) / l2 * COUDE];
    for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; fin.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]); }
  }
  fin.push(c[c.length - 1]); const p = [{ x: fin[0][0], y: fin[0][1] }]; let reste = PAS, l = 0;
  for (let i = 1; i < fin.length; i++) { const [ax, ay] = fin[i - 1], [bx, by] = fin[i], d = Math.hypot(bx - ax, by - ay); let s = reste; for (; s <= d; s += PAS) p.push({ x: ax + (bx - ax) * s / d, y: ay + (by - ay) * s / d }); reste = s - d; l += d; }
  p.push({ x: fin[fin.length - 1][0], y: fin[fin.length - 1][1] }); return { p, l, a, b };
}
/** `demi` : la route de la Basse-Cour jusqu'au milieu, côté gauche, vue du centre. `ordre` : les châteaux en tournant, `gauche` et `droite` : les lieux d'un côté. */
function plan(n: 2 | 3, graine: number, x: number, y: number, demi: P2[], tours: number[], cote: { k: LieuK; p: P2; /** Au milieu d'une route : un seul pour les deux châteaux */ mil?: boolean }[], max: number): PlanB {
  const ids: ChateauId[] = ['ferme', 'cour', 'minuit'].slice(0, n) as ChateauId[], /** Le Manoir est à gauche, la Cour du roi à droite */ angle = n === 2 ? [0, Math.PI] : [0, Math.PI * 4 / 3, Math.PI * 2 / 3];
  const tourne = (c: number, [u, v]: P2, m = 1): P2 => { const co = Math.cos(angle[c]), si = Math.sin(angle[c]); return [x + u * m * co - v * si, y + u * m * si + v * co]; };
  const chateaux = ids.map((id, c) => { const [cx, cy] = tourne(c, demi[0]); return { id, nom: NOMS[id][0], maitre: NOMS[id][1], x: Math.round(cx), y: Math.round(cy) }; });
  /** Du château `a`, par sa gauche (1) ou sa droite (−1), jusqu'au château `b` */
  const relie = (a: number, b: number, m: 1 | -1) => trace([...demi.map((q) => tourne(a, q, m)), ...demi.slice(0, -1).reverse().map((q) => tourne(b, q, -m))], a, b);
  const routes = n === 2 ? [relie(0, 1, 1), relie(0, 1, -1)] : [relie(0, 2, 1), relie(0, 1, -1), relie(2, 1, 1)];
  const lieux: LieuB[] = []; for (const q of cote) for (let c = 0; c < n; c++) for (const m of q.mil ? [1] : [1, -1]) { const [u, v] = tourne(c, q.p, m); lieux.push({ k: q.k, x: Math.round(u), y: Math.round(v) }); } lieux.push({ k: 'contrat', x, y });
  return { n, graine, x, y, chateaux, routes, lieux, tours, max };
}
// Entre les deux routes, il y a 15 % de moins à marcher que dans l'essai brut : on passe plus vite de l'une à l'autre.
export const DUEL = plan(2, CHAMP, 2100, 2100, [[0, 1700], [-680, 1500], [-1045, 900], [-1045, 0]], [600, 1175, 1755], [{ k: 'interim', p: [-560, 830] }, { k: 'fanfare', p: [-722, 0], mil: true }], 4);
export const TRIPLE = plan(3, CHAMP3, 2100, 1750, [[0, 1950], [-530, 1461], [-1030, 595]], [500, 920, 1330], [{ k: 'interim', p: [-330, 940] }, { k: 'fanfare', p: [-710, 410], mil: true }], 2);
export const PLANS: Record<2 | 3, PlanB> = { 2: DUEL, 3: TRIPLE };
/** Le terrain d'une graine réservée */
export const planB = (graine: number): PlanB => graine === CHAMP3 ? TRIPLE : DUEL;
export const estChamp = (graine: number): boolean => graine === CHAMP || graine === CHAMP3;
/** Les routes qui partent de ce château, et le camp qu'on trouve au bout */
export const voies = (P: PlanB, c: number): number[] => P.routes.flatMap((r, v) => r.a === c || r.b === c ? [v] : []);
export const enFace = (P: PlanB, c: number, v: number): number => P.routes[v].a === c ? P.routes[v].b : P.routes[v].a;

/** Le point de la route `v` à la distance `s` du château du camp `c` */
export function surVoie(P: PlanB, c: number, v: number, s: number): { x: number; y: number } {
  const V = P.routes[v], q = Math.max(0, Math.min(V.l, c === V.a ? s : V.l - s)) / PAS, i = Math.min(V.p.length - 2, Math.floor(q)), k = Math.min(1, q - i), a = V.p[i], b = V.p[i + 1]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
/** Où en est-on sur la route `v`, vu du camp `c` : la distance parcourue, et l'écart à la route */
export function enRoute(P: PlanB, c: number, v: number, o: { x: number; y: number }): { s: number; d: number } {
  const V = P.routes[v]; let b = 0, bd = 1e18; for (let i = 0; i < V.p.length; i++) { const q = (V.p[i].x - o.x) ** 2 + (V.p[i].y - o.y) ** 2; if (q < bd) { bd = q; b = i; } } const s = Math.min(V.l, b * PAS); return { s: c === V.a ? s : V.l - s, d: Math.sqrt(bd) };
}
/** La tour `r` (0 près du château) de la route `v` : au bord, du côté du milieu de la carte */
export function placeTour(P: PlanB, c: number, v: number, r: number): { x: number; y: number } { const a = surVoie(P, c, v, P.tours[r]), l = Math.hypot(P.x - a.x, P.y - a.y) || 1; return { x: a.x + (P.x - a.x) / l * 96, y: a.y + (P.y - a.y) / l * 96 }; }
/** De quel château ce coin de carte est le plus proche : pour la couleur du sol */
export const chez = (P: PlanB, x: number, y: number): number => { let b = 0, bd = 1e18; P.chateaux.forEach((q, i) => { const l = (q.x - x) ** 2 + (q.y - y) ** 2; if (l < bd) { bd = l; b = i; } }); return b; };

/** Vu du camp `moi` : 0 le mien, 1 le premier adversaire, 2 le second. C'est ce qui décide des couleurs. */
export const rangB = (moi: number, c: number): 0 | 1 | 2 => (c === moi ? 0 : c < moi ? c + 1 : c) as 0 | 1 | 2;

export function terrain(s: Seeded, P: PlanB): World {
  const rocks: Rock[] = [], routes = P.routes.flatMap((r) => r.p), tours = P.chateaux.flatMap((_, c) => voies(P, c).flatMap((v) => P.tours.map((_, r) => placeTour(P, c, v, r)))), loin = (l: readonly { x: number; y: number }[], x: number, y: number, d: number) => l.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > d * d);
  // une part tirée au sort, les autres à l'identique, en tournant : personne n'a le meilleur terrain
  const T = Array.from({ length: P.n }, (_, i) => [Math.cos(i * 2 * Math.PI / P.n), Math.sin(i * 2 * Math.PI / P.n)] as const), put = (k: RockKind, n: number, r: number, gap: number) => {
    for (let i = 0, t = 0; i < n && t < n * 40; t++) {
      const x = between(s, 90, 4110), y = between(s, 90, 4110), z = between(s, .85, 1.2), v = Math.floor(rand(s) * 4), S = Math.round(z * 100) / 100; if (chez(P, x, y)) continue;
      const l = T.map(([co, si]) => ({ x: Math.round(P.x + (x - P.x) * co - (y - P.y) * si), y: Math.round(P.y + (x - P.x) * si + (y - P.y) * co) }));
      if (l.some((q, j) => q.x < 70 || q.y < 90 || q.x > 4130 || q.y > 4130 || !loin(routes, q.x, q.y, 165 + r) || !loin(P.chateaux, q.x, q.y, 430) || !loin(tours, q.x, q.y, 130) || P.lieux.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < (o.k === 'contrat' ? 300 : 215)) || !loin(rocks, q.x, q.y, gap) || !loin(l.slice(0, j), q.x, q.y, gap))) continue;
      for (const q of l) rocks.push({ k, ...q, s: S, r: r * z, v }); i++;
    }
  };
  const K = 2 / P.n; put('colline', Math.round(15 * K), 34, 230); put('rocher', Math.round(14 * K), 17, 170); put('arbre', Math.round(78 * K), 11, 88);
  // le deuxième lieu sert de butoir dans tout le moteur : il attend loin de la carte
  return { places: [{ id: 0, k: 'camp', x: -9e3, y: -9e3 }, { id: 1, k: 'chateau', x: -9e3, y: -9e3 }], rocks, blobs: [], paths: P.routes.map((v) => v.p.flatMap((q) => [Math.round(q.x), Math.round(q.y)])), champ: true };
}
