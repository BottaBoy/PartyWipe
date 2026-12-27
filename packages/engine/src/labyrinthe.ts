// Le labyrinthe des Archives : une grille de cases, et des étagères sur leurs bords. Ni impasse, ni endroit fermé, même quand les étagères glissent.
import { SIZE, type Place, type PlaceKind, type Rock, type RockKind, type World } from './map';
import { between, pick, rand, shuffle, type Seeded } from './rng';

/** Cases par côté, taille d'une case, marge au bord de la carte */
export const CASES = 17, PAS_A = 240, MARGE = 60;
/** Demi-épaisseur d'une étagère : de face vers le haut et vers le bas, et de côté. `BOUT` : ce qui dépasse aux deux bouts. */
export const EP = { n: 22, s: 17, c: 17 } as const, BOUT = 16;
/** Les étagères : bord nord de chaque case (`h`), bord ouest de chaque case (`v`). Une étagère a un numéro : sa place dans `h`, ou 1000 de plus que sa place dans `v`. */
export interface Murs { h: Uint8Array; v: Uint8Array }
/** Une étagère à fouiller : son numéro, son milieu, son rayon, l'objet posé dessus, et ce qu'on y trouve */
export interface Etagere { id: number; x: number; y: number; r: number; o: number; q: Livre }
export type Livre = 'c0' | 'c1' | 'c2' | 'c3' | 'horreur' | 'fleuve' | 'cuisine' | 'emploi' | 'or' | 'savoir' | 'conte';
/** `ray` : quel rayon occupe chacun des six quartiers. `et` : les étagères à fouiller. `cab` : le cabinet de l'Auteur. */
export interface Archives { ray: number[]; et: Etagere[]; cab: Piece }
const N = CASES, C = PAS_A, M = MARGE, MI = (N - 1) / 2;
/** Les rayons : quatre dangereux, chacun à sa façon, et deux tranquilles */
export const RAYONS = ['Horreur', 'Voyages', 'Cuisine', 'Bricolage', 'Contes', 'Histoire'] as const;
export const DESSUS = ['un chat dort', 'une araignée a fait sa toile', 'une plante verte pousse', 'trois bougies brûlent', 'un crâne sourit', 'un ours en peluche attend'] as const;
const FONDS: Livre[][] = [['horreur', 'horreur', 'horreur', 'or', 'savoir'], ['fleuve', 'fleuve', 'fleuve', 'or', 'savoir'], ['cuisine', 'cuisine', 'cuisine', 'or', 'conte'], ['emploi', 'emploi', 'emploi', 'or', 'savoir'], ['conte', 'conte', 'conte', 'or', 'savoir'], ['savoir', 'savoir', 'or', 'or', 'conte']];

const H = (i: number, j: number) => j * N + i, V = (i: number, j: number) => j * (N + 1) + i;
export const caseDe = (v: number): number => Math.max(0, Math.min(N - 1, Math.floor((v - M) / C)));
export const centreDe = (i: number): number => M + (i + .5) * C;
/** Le centre de la case où se trouve ce point */
export const auCentre = (o: { x: number; y: number }): { x: number; y: number } => ({ x: centreDe(caseDe(o.x)), y: centreDe(caseDe(o.y)) });
/** Où est cette étagère : son début, et si elle est de face (d'ouest en est) */
export const murA = (id: number): { x: number; y: number; face: boolean } => id < 1000 ? { x: M + id % N * C, y: M + Math.floor(id / N) * C, face: true } : { x: M + (id - 1000) % (N + 1) * C, y: M + Math.floor((id - 1000) / (N + 1)) * C, face: false };
const la = (m: Murs, id: number): number => id < 1000 ? m.h[id] : m.v[id - 1000], met = (m: Murs, id: number, v: number): void => { if (id < 1000) m.h[id] = v; else m.v[id - 1000] = v; };
/** Le quartier d'une case, de 0 à 5 */
export const quartier = (i: number, j: number): number => Math.floor(i * 3 / N) + (j > MI ? 3 : 0);
/** Ouvert vers le nord, l'est, le sud, l'ouest ? */
const COTES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const bord = (i: number, j: number, d: number): number => d === 0 ? H(i, j) : d === 2 ? H(i, j + 1) : 1000 + (d === 3 ? V(i, j) : V(i + 1, j));
const issues = (m: Murs, i: number, j: number): number => { let n = 0; for (let d = 0; d < 4; d++) if (!la(m, bord(i, j, d))) n++; return n; };
/** Les deux cases de part et d'autre */
const autour = (id: number): [number, number][] => { if (id < 1000) { const i = id % N, j = Math.floor(id / N); return [[i, j - 1], [i, j]]; } const k = id - 1000, i = k % (N + 1), j = Math.floor(k / (N + 1)); return [[i - 1, j], [i, j]]; };
const dedans = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < N && j < N;
/** Étagère du pourtour : elle ne bouge jamais */
export const pourtour = (id: number): boolean => autour(id).some(([i, j]) => !dedans(i, j));

// ---------- marcher
const champs = new WeakMap<Murs, Map<number, Uint8Array>>();
/** Nombre de cases à traverser pour rejoindre la case (i, j), depuis partout */
export function champ(m: Murs, i: number, j: number): Uint8Array {
  let l = champs.get(m); if (!l) champs.set(m, l = new Map()); const k = j * N + i, old = l.get(k); if (old) return old;
  const d = new Uint8Array(N * N).fill(255), q = [k]; d[k] = 0;
  for (let n = 0; n < q.length; n++) { const a = q[n] % N, b = (q[n] - a) / N; for (let e = 0; e < 4; e++) { const x = a + COTES[e][0], y = b + COTES[e][1]; if (!dedans(x, y) || la(m, bord(a, b, e)) || d[y * N + x] !== 255) continue; d[y * N + x] = d[q[n]] + 1; q.push(y * N + x); } }
  l.set(k, d); return d;
}
/** Cases à traverser de l'un à l'autre */
export const trajetM = (m: Murs, a: { x: number; y: number }, b: { x: number; y: number }): number => champ(m, caseDe(b.x), caseDe(b.y))[caseDe(a.y) * N + caseDe(a.x)];
/** Aucune étagère entre ces deux points ? `large` : on compte aussi celles qu'on frôlerait */
export function vue(m: Murs, a: { x: number; y: number }, b: { x: number; y: number }, large = 26): boolean {
  const ax = (a.x - M) / C, ay = (a.y - M) / C, bx = (b.x - M) / C, by = (b.y - M) / C, e = large / C, rang = (v: number) => Math.max(0, Math.min(N - 1, v));
  for (let k = Math.floor(Math.min(ax, bx)) + 1; k <= Math.max(ax, bx); k++) { if (k < 0 || k > N) continue; const y = ay + (by - ay) * (k - ax) / (bx - ax), j = Math.floor(y); if (m.v[V(k, rang(j))] || (y - j < e && m.v[V(k, rang(j - 1))]) || (y - j > 1 - e && m.v[V(k, rang(j + 1))])) return false; }
  for (let k = Math.floor(Math.min(ay, by)) + 1; k <= Math.max(ay, by); k++) { if (k < 0 || k > N) continue; const x = ax + (bx - ax) * (k - ay) / (by - ay), i = Math.floor(x); if (m.h[H(rang(i), k)] || (x - i < e && m.h[H(rang(i - 1), k)]) || (x - i > 1 - e && m.h[H(rang(i + 1), k)])) return false; }
  return true;
}
/** Par où passer pour aller de `a` à `b` : tout droit si rien ne gêne, sinon la case suivante du chemin le plus court */
export function chemin(m: Murs, a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
  if (vue(m, a, b)) return b; const i = caseDe(a.x), j = caseDe(a.y), d = champ(m, caseDe(b.x), caseDe(b.y)), ici = d[j * N + i]; if (!ici) return b;
  for (let e = 0; e < 4; e++) { const x = i + COTES[e][0], y = j + COTES[e][1]; if (!dedans(x, y) || la(m, bord(i, j, e)) || d[y * N + x] >= ici) continue; const cx = centreDe(x), cy = centreDe(y), k = (v: number, c: number) => Math.max(c - 56, Math.min(c + 56, v)); return e % 2 ? { x: cx, y: k(a.y, cy) } : { x: k(a.x, cx), y: cy }; }
  return b;
}
/** Repousse hors des étagères ce qui les touche */
export function pousse(o: { x: number; y: number }, m: Murs, r: number): void {
  const i = Math.floor((o.x - M) / C), j = Math.floor((o.y - M) / C), hors = (x0: number, y0: number, x1: number, y1: number) => {
    const px = Math.max(x0, Math.min(x1, o.x)), py = Math.max(y0, Math.min(y1, o.y)), dx = o.x - px, dy = o.y - py, l = Math.hypot(dx, dy); if (l >= r) return;
    if (l > .001) { o.x = px + dx / l * r; o.y = py + dy / l * r; return; } // dedans : par le côté le plus proche
    const g = o.x - x0, d = x1 - o.x, h = o.y - y0, b = y1 - o.y, n = Math.min(g, d, h, b); if (n === g) o.x = x0 - r; else if (n === d) o.x = x1 + r; else if (n === h) o.y = y0 - r; else o.y = y1 + r;
  };
  for (let b = j; b <= j + 1; b++) if (b >= 0 && b <= N) for (let a = Math.max(0, i - 1); a <= Math.min(N - 1, i + 1); a++) if (m.h[H(a, b)]) hors(M + a * C - BOUT, M + b * C - EP.n, M + (a + 1) * C + BOUT, M + b * C + EP.s);
  for (let a = i; a <= i + 1; a++) if (a >= 0 && a <= N) for (let b = Math.max(0, j - 1); b <= Math.min(N - 1, j + 1); b++) if (m.v[V(a, b)]) hors(M + a * C - EP.c, M + b * C - EP.n, M + a * C + EP.c, M + (b + 1) * C + EP.s);
}

// ---------- la carte
/** Une pièce sans étagère : première case, largeur et hauteur en cases */
export interface Piece { i: number; j: number; l: number; h: number }
export const ROTONDE: Piece = { i: MI - 1, j: MI - 1, l: 3, h: 3 };
const interieur = (id: number, p: Piece): boolean => autour(id).every(([i, j]) => i >= p.i && j >= p.j && i < p.i + p.l && j < p.j + p.h), touche = (id: number, p: Piece): boolean => autour(id).some(([i, j]) => i >= p.i && j >= p.j && i < p.i + p.l && j < p.j + p.h);
/** Où aboutit la partie : le cabinet de l'Auteur, contre un bord */
export const cabinet = (s: Seeded): Piece => { const k = Math.floor(rand(s) * 4), a = 2 + Math.floor(rand(s) * (N - 7)); return k === 0 ? { i: a, j: 0, l: 3, h: 2 } : k === 1 ? { i: a, j: N - 2, l: 3, h: 2 } : k === 2 ? { i: 0, j: a, l: 3, h: 2 } : { i: N - 3, j: a, l: 3, h: 2 }; };
/** Étagères gardées, une fois les impasses ouvertes */
const GARDEES = 158;
export function batir(s: Seeded, cab: Piece): Murs {
  const m: Murs = { h: new Uint8Array(N * (N + 1)).fill(1), v: new Uint8Array((N + 1) * N).fill(1) }, vu = new Uint8Array(N * N), pile: [number, number, number][] = [[MI, MI, 0]]; vu[MI * N + MI] = 1;
  // creuser des allées : tout droit le plus souvent, comme dans une vraie bibliothèque
  while (pile.length) { const [i, j, d0] = pile[pile.length - 1], l = [0, 1, 2, 3].filter((d) => { const x = i + COTES[d][0], y = j + COTES[d][1]; return dedans(x, y) && !vu[y * N + x]; }); if (!l.length) { pile.pop(); continue; } const d = l.includes(d0) && rand(s) < .62 ? d0 : pick(s, l), x = i + COTES[d][0], y = j + COTES[d][1]; met(m, bord(i, j, d), 0); vu[y * N + x] = 1; pile.push([x, y, d]); }
  const tous = [...Array.from({ length: m.h.length }, (_, k) => k), ...Array.from({ length: m.v.length }, (_, k) => 1000 + k)].filter((id) => !pourtour(id));
  for (const id of tous) if (interieur(id, ROTONDE) || interieur(id, cab)) met(m, id, 0);
  for (const d of [0, 1, 2, 3]) met(m, bord(MI + COTES[d][0], MI + COTES[d][1], d), 0); // la rotonde s'ouvre des quatre côtés
  // plus d'impasse : on ouvre en face, de préférence
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) while (issues(m, i, j) < 2) { const f = [0, 1, 2, 3].filter((d) => la(m, bord(i, j, d)) && !pourtour(bord(i, j, d))), o = [0, 1, 2, 3].find((d) => !la(m, bord(i, j, d))), e = o === undefined ? undefined : f.find((d) => d === (o + 2) % 4); met(m, bord(i, j, e !== undefined && rand(s) < .7 ? e : pick(s, f)), 0); }
  const reste = shuffle(s, tous.filter((id) => la(m, id))); while (reste.length > GARDEES) met(m, reste.pop()!, 0);
  // une étagère toute seule au milieu de rien ne sert à personne, mais elle rend la salle plus jolie : on les laisse
  return m;
}
/** Cinq étagères à fouiller par rayon, toutes de face, pas trop près les unes des autres, et jamais deux fois le même objet dans un rayon */
export function ranger(s: Seeded, m: Murs, cab: Piece): Archives {
  const ray = shuffle(s, [0, 1, 2, 3, 4, 5]), et: Etagere[] = [], libres = shuffle(s, Array.from({ length: m.h.length }, (_, k) => k).filter((id) => !pourtour(id) && !touche(id, ROTONDE) && !interieur(id, cab)));
  for (let q = 0; q < 6; q++) {
    const ici = libres.filter((id) => quartier(id % N, Math.floor(id / N)) === q && Math.hypot(id % N - MI, Math.floor(id / N) - .5 - MI) > 3).sort((a, b) => Number(touche(a, cab)) - Number(touche(b, cab))), o = shuffle(s, [0, 1, 2, 3, 4, 5]), pris: number[] = [], loin = (id: number, e: number) => pris.every((p) => Math.abs(p % N - id % N) + Math.abs(Math.floor(p / N) - Math.floor(id / N)) >= e);
    for (const e of [3, 2, 1]) for (const deja of [1, 0]) for (const id of ici) if (pris.length < 5 && !pris.includes(id) && la(m, id) === deja && loin(id, e) && (deja || tient(m, id))) { met(m, id, 1); pris.push(id); }
    // un quartier tout en longueur : on ouvre à côté pour faire de la place
    for (const id of ici) { if (pris.length > 4) break; if (pris.includes(id) || !loin(id, 2) || la(m, id)) continue; const h = m.h.slice(), v = m.v.slice(); met(m, id, 1); for (const [i, j] of autour(id)) { const f = shuffle(s, [1, 3].map((d) => bord(i, j, d)).filter((b) => la(m, b) && !pourtour(b))); while (issues(m, i, j) < 2 && f.length) met(m, f.pop()!, 0); } if (autour(id).every(([i, j]) => issues(m, i, j) > 1) && relie(m)) pris.push(id); else { m.h.set(h); m.v.set(v); } }
    const l = shuffle(s, FONDS[ray[q]]); pris.forEach((id, k) => { const a = murA(id); et.push({ id, x: a.x + C / 2, y: a.y, r: ray[q], o: o[k], q: l[k] }); });
  }
  // quatre chapitres, dans quatre rayons, plutôt loin du centre
  const c = SIZE / 2; shuffle(s, [0, 1, 2, 3, 4, 5]).slice(0, 4).forEach((r, k) => { const l = et.filter((e) => e.r === r).sort((a, b) => Math.hypot(b.x - c, b.y - c) - Math.hypot(a.x - c, a.y - c)).slice(0, 3), e = pick(s, l), b = et.filter((x) => x.r === r && x !== e && x.q !== 'or'); if (e.q === 'or' && b.length) pick(s, b).q = 'or'; e.q = `c${k}` as Livre; });
  return { ray, et, cab };
}
/** Avec cette étagère en plus, pas d'impasse, et tout reste relié ? */
function tient(m: Murs, id: number): boolean { if (la(m, id)) return false; met(m, id, 1); const ok = autour(id).every(([i, j]) => issues(m, i, j) > 1) && relie(m); met(m, id, 0); return ok; }
export const relie = (m: Murs): boolean => { champs.delete(m); const ok = champ(m, MI, MI).every((d) => d < 255); champs.delete(m); return ok; };
export const impasses = (m: Murs): number => { let n = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (issues(m, i, j) < 2) n++; return n; };

// ---------- les étagères qui glissent
/** Combien d'étagères se déplacent à chaque fois */
export const GLISSENT = 34;
/** Un tour : d'où part chaque étagère, et où elle arrive */
export interface Tour { m: Murs; l: [number, number][] }
const suites = new WeakMap<Murs, Tour[]>();
/** L'état des étagères après `n` tours. Même carte, même suite : le serveur et l'appareil n'ont pas besoin de se le dire. */
export function tourDe(base: Murs, seed: number, A: Archives, n: number): Tour {
  let S = suites.get(base); if (!S) suites.set(base, S = [{ m: base, l: [] }]);
  while (S.length <= n) {
    const s: Seeded = { rs: (seed ^ Math.imul(S.length, 0x9e3779b1)) | 0 }, a = S[S.length - 1].m, m: Murs = { h: a.h.slice(), v: a.v.slice() }, l: [number, number][] = [], bouge = new Set<number>(), libre = (id: number) => !pourtour(id) && !A.et.some((e) => e.id === id) && !touche(id, ROTONDE) && !touche(id, A.cab);
    const ids = shuffle(s, [...Array.from(m.h, (v, k) => v ? k : -1), ...Array.from(m.v, (v, k) => v ? 1000 + k : -1)].filter((id) => id >= 0 && libre(id)));
    for (const id of ids) {
      if (l.length >= GLISSENT) break; if (bouge.has(id)) continue; const face = id < 1000, sens = rand(s) < .5 ? 1 : -1;
      for (const k of [sens, -sens]) { const to = id + (face ? k : k * (N + 1)); if (to < (face ? 0 : 1000) || to - (face ? 0 : 1000) >= m.h.length || (face && Math.floor(to / N) !== Math.floor(id / N)) || bouge.has(to) || la(m, to) || !libre(to)) continue; met(m, id, 0); if (!tient(m, to)) { met(m, id, 1); continue; } met(m, to, 1); bouge.add(id); bouge.add(to); l.push([id, to]); break; }
    }
    S.push({ m, l });
  }
  return S[n];
}
const sans = new WeakMap<Murs, Map<string, Murs>>();
/** Sans ces étagères-là : tombées, ou écartées */
export function moins(m: Murs, ids: number[]): Murs { if (!ids.length) return m; let l = sans.get(m); if (!l) sans.set(m, l = new Map()); const k = ids.join(), old = l.get(k); if (old) return old; const q: Murs = { h: m.h.slice(), v: m.v.slice() }; for (const id of ids) met(q, id, 0); if (l.size > 40) l.clear(); l.set(k, q); return q; }
/** Les étagères qui touchent ce cercle : elles s'écartent quand une arène se ferme */
export function dansCercle(m: Murs, c: { x: number; y: number; r: number }): number[] {
  const l: number[] = [], voit = (id: number) => { if (!la(m, id) || pourtour(id)) return; const a = murA(id), x1 = a.face ? a.x + C : a.x, y1 = a.face ? a.y : a.y + C, px = Math.max(a.x, Math.min(x1, c.x)), py = Math.max(a.y, Math.min(y1, c.y)); if (Math.hypot(px - c.x, py - c.y) < c.r + 24) l.push(id); };
  m.h.forEach((_, k) => voit(k)); m.v.forEach((_, k) => voit(1000 + k)); return l;
}
/** Toutes les étagères debout */
export const debout = (m: Murs): number[] => [...Array.from(m.h, (v, k) => v ? k : -1), ...Array.from(m.v, (v, k) => v ? 1000 + k : -1)].filter((id) => id >= 0);
/** D'où arrive un monstre : une case assez loin pour qu'on le voie venir, assez près à pied, et plutôt dans cette direction */
export function approche(m: Murs, p: { x: number; y: number }, a: number, r: number): { x: number; y: number } {
  const d = champ(m, caseDe(p.x), caseDe(p.y)); let b = auCentre(p), bs = 1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = d[j * N + i]; if (!k || k > 7) continue; const x = centreDe(i), y = centreDe(j), l = Math.hypot(x - p.x, y - p.y), e = Math.atan2(y - p.y, x - p.x) - a, s = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) * 1.3 + Math.abs(l - r) / 150 + k * .16 + (l < 330 ? 6 : 0); if (s < bs) { bs = s; b = { x, y }; } }
  return b;
}

// ---------- la carte du jeu
/** Les Archives : le labyrinthe, ses lieux au milieu des cases, et du désordre dans les coins */
export function bibliotheque(s: Seeded): World {
  const cab = cabinet(s), murs = batir(s, cab), arch = ranger(s, murs, cab), c = SIZE / 2, places: Place[] = [], rocks: Rock[] = [], add = (k: PlaceKind, x: number, y: number) => { places.push({ id: places.length, k, x: Math.round(x), y: Math.round(y) }); };
  add('camp', c, c); add('chateau', M + (cab.i + cab.l / 2) * C, M + (cab.j + cab.h / 2) * C);
  // rien devant une étagère à fouiller, ni dans la rotonde, ni chez l'Auteur
  const pris = new Set<number>(), dans = (i: number, j: number, p: Piece) => i >= p.i && j >= p.j && i < p.i + p.l && j < p.j + p.h; for (const e of arch.et) for (const [i, j] of autour(e.id)) pris.add(j * N + i);
  const l = shuffle(s, Array.from({ length: N * N }, (_, k) => k)).filter((k) => !dans(k % N, Math.floor(k / N), ROTONDE) && !dans(k % N, Math.floor(k / N), cab)), d = champ(murs, MI, MI), loin = (x: number, y: number, e: number) => places.every((p) => Math.hypot(p.x - x, p.y - y) > e);
  const met1 = (k: PlaceKind, n: number, gap: number, ok: (k: number) => boolean) => { for (const e of [gap, gap * .72, gap * .5]) for (const q of l) { if (n <= 0) return; const x = centreDe(q % N), y = centreDe(Math.floor(q / N)); if (pris.has(q) || !ok(q) || !loin(x, y, e)) continue; pris.add(q); add(k, x, y); n--; } };
  met1('coffre', 1, 300, (q) => d[q] >= 2 && d[q] <= 4); met1('source', 4, 700, (q) => d[q] > 2); met1('autel', 4, 520, (q) => d[q] > 2); met1('coffre', 7, 420, (q) => d[q] > 3); met1('mimique', 4, 380, (q) => d[q] > 2);
  // du désordre : des piles de livres, des lampes, des tables de lecture
  const COINS = [[-58, -44], [58, -44], [-58, 52], [58, 52]], pose = (k: RockKind, r: number, n: number, large: boolean) => { for (const q of shuffle(s, [...l])) { if (n <= 0) return; if (large && pris.has(q)) continue; const i = q % N, j = Math.floor(q / N), o = pick(s, COINS), x = centreDe(i) + o[0], y = centreDe(j) + o[1]; if (Math.hypot(x - c, y - c) < 450 || !loin(x, y, 62) || rocks.some((z) => Math.hypot(z.x - x, z.y - y) < 80)) continue; const z = between(s, .9, 1.12); rocks.push({ k, x, y, s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); n--; } };
  pose('colline', 25, 34, true); pose('arbre', 11, 46, false); pose('rocher', 15, 52, false);
  return { places, rocks, blobs: [], paths: [], murs, arch };
}
