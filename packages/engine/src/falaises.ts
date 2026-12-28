// La montagne du Dragon : quatre terrasses posées l'une sur l'autre, et un sommet où quelqu'un ronfle. On monte par des escaliers, et on se cache derrière les gros rochers.
import { SIZE, type Blob, type Place, type PlaceKind, type Rock, type RockKind, type World } from './map';
import { between, rand, type Seeded } from './rng';

/** Rayon de chaque paroi, de la plus basse à la plus haute, et demi-largeur d'un escalier. Le milieu de la carte est le sommet. */
export const PAROIS = [1560, 1130, 740, 400] as const, ESCALIER = 82, MILIEU = 2100;
/** L'ombre d'un rocher : demi-largeur, et jusqu'où elle s'étend derrière lui */
export const OMBRE_L = 66, OMBRE_P = 160;
export interface Abri { x: number; y: number; v: number }
/** esc : angle de chaque escalier. sens : dans quel sens on monte. abris : les gros rochers. tas : l'or posé par terre. bras : les trois braseros de la deuxième terrasse. */
export interface Falaises { esc: number[]; sens: 1 | -1; abris: Abri[]; tas: { x: number; y: number }[]; bras: { x: number; y: number }[] }
const ecart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const surCercle = (a: number, r: number): { x: number; y: number } => ({ x: Math.round(MILIEU + Math.cos(a) * r), y: Math.round(MILIEU + Math.sin(a) * r) });
/** Sur quelle terrasse est ce point ? 0 tout en bas, 4 au sommet */
export const etageDe = (p: { x: number; y: number }): number => { const q = Math.hypot(p.x - MILIEU, p.y - MILIEU); return PAROIS.filter((r) => q < r).length; };
/** Rayon du milieu d'une terrasse */
export const mitan = (e: number): number => e > 3 ? 0 : e ? (PAROIS[e - 1] + PAROIS[e]) / 2 : 1800;
/** Devant l'escalier `i`, là où son éboulement attend */
export const pied = (F: Falaises, i: number): { x: number; y: number } => surCercle(F.esc[i], PAROIS[i] + 86);
/** L'escalier `i` est-il devant ce point ? */
const devant = (F: Falaises, i: number, a: number, plus = 0) => Math.abs(ecart(a, F.esc[i])) * PAROIS[i] < ESCALIER + plus;
/** Les parois arrêtent les équipes, sauf dans un escalier ouvert. `et` : la terrasse où l'on est ; `n` : escaliers ouverts. Renvoie la terrasse où l'on se trouve ensuite. */
export function paroi(o: { x: number; y: number }, F: Falaises, et: number, n: number, r: number, large = 0): number {
  const dx = o.x - MILIEU, dy = o.y - MILIEU, q = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), va = (R: number) => { o.x = MILIEU + dx / q * R; o.y = MILIEU + dy / q * R; };
  if (et < 4 && q < PAROIS[et] + r) { if (n > et && devant(F, et, a, large)) return q < PAROIS[et] ? et + 1 : et; va(PAROIS[et] + r); }
  else if (et > 0 && q > PAROIS[et - 1] - r) { if (devant(F, et - 1, a, large)) return q > PAROIS[et - 1] ? et - 1 : et; va(PAROIS[et - 1] - r); }
  return et;
}
/** Loin du bord d'une paroi : `m` pixels de chaque côté */
export const surPlat = (p: { x: number; y: number }, m: number): boolean => { const q = Math.hypot(p.x - MILIEU, p.y - MILIEU); return PAROIS.every((r) => Math.abs(q - r) > m); };
/** Le même endroit, redescendu sur la plus haute terrasse où l'on peut aller */
export const accessible = (F: Falaises, p: { x: number; y: number }, n: number): { x: number; y: number } => etageDe(p) <= Math.min(n, 3) ? p : surCercle(Math.atan2(p.y - MILIEU, p.x - MILIEU) || F.esc[0], mitan(Math.min(n, 3)));
/** Le rocher qui protège ce point du sommet, s'il y en a un */
export const derriere = (F: Falaises, p: { x: number; y: number }): Abri | undefined => F.abris.find((q) => { const l = Math.hypot(q.x - MILIEU, q.y - MILIEU) || 1, ux = (q.x - MILIEU) / l, uy = (q.y - MILIEU) / l, dx = p.x - q.x, dy = p.y - q.y, u = dx * ux + dy * uy; return u > -14 && u < OMBRE_P && Math.abs(dy * ux - dx * uy) < OMBRE_L; });
/** Où se mettre pour être à l'abri le plus près : juste derrière un rocher de la même terrasse */
export function cachette(F: Falaises, p: { x: number; y: number }): { x: number; y: number; d: number } {
  let b = { x: p.x, y: p.y, d: 1e9 }; const e = etageDe(p); for (const q of F.abris) { if (etageDe(q) !== e) continue; const l = Math.hypot(q.x - MILIEU, q.y - MILIEU) || 1, x = q.x + (q.x - MILIEU) / l * 74, y = q.y + (q.y - MILIEU) / l * 74, d = Math.hypot(x - p.x, y - p.y); if (d < b.d) b = { x, y, d }; } return b;
}
/** Vers où marcher pour aller de `p` à `c` sans traverser la montagne : on suit la terrasse, puis on prend l'escalier */
export function boussole(F: Falaises, p: { x: number; y: number }, c: { x: number; y: number }): { x: number; y: number } {
  const e = etageDe(p), f = etageDe(c), i = f > e ? e : e - 1, but = f === e ? c : surCercle(F.esc[i], PAROIS[i] + (f > e ? -60 : 60)), a = Math.atan2(p.y - MILIEU, p.x - MILIEU), da = ecart(Math.atan2(but.y - MILIEU, but.x - MILIEU), a);
  if (e > 3 || Math.abs(da) < .24 || (f === e && Math.hypot(c.x - p.x, c.y - p.y) < 260)) return but; return surCercle(a + Math.sign(da) * .24, mitan(e));
}

/** Le même chemin, jusqu'au bout : par où partir, et combien de pixels il reste */
export function sentier(F: Falaises, p: { x: number; y: number }, c: { x: number; y: number }): { x: number; y: number; d: number } {
  const w = boussole(F, p, c); let q = p, d = 0; for (let i = 0; i < 90; i++) { const n = boussole(F, q, c); d += Math.hypot(n.x - q.x, n.y - q.y); q = n; if (n.x === c.x && n.y === c.y) break; } return { ...w, d };
}

/** La carte : un camp en bas, quatre escaliers qui montent en tournant, des rochers pour se cacher, et de l'or partout */
export function ascension(s: Seeded): World {
  const places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], abris: Abri[] = [], tas: { x: number; y: number }[] = [], add = (k: PlaceKind, p: { x: number; y: number }) => { places.push({ id: places.length, k, ...p }); };
  const a0 = rand(s) * 6.283, sens = rand(s) < .5 ? 1 : -1, esc: number[] = []; let a = a0; for (let i = 0; i < 4; i++) { a += sens * between(s, 2.25, 2.7); esc.push(Math.atan2(Math.sin(a), Math.cos(a))); }
  const loin = (l: { x: number; y: number }[], p: { x: number; y: number }, d: number) => l.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > d), libre = (p: { x: number; y: number }) => PAROIS.every((R, i) => Math.abs(ecart(Math.atan2(p.y - MILIEU, p.x - MILIEU), esc[i])) * R > ESCALIER + 60 || Math.abs(Math.hypot(p.x - MILIEU, p.y - MILIEU) - R) > 215), dedans = (p: { x: number; y: number }) => p.x > 60 && p.y > 80 && p.x < SIZE - 60 && p.y < SIZE - 50;
  add('camp', surCercle(a0, 1800)); add('chateau', surCercle(a0 - sens * .62, 1830));
  const bord = (e: number): [number, number] => [PAROIS[e] + 44, e ? PAROIS[e - 1] - 44 : 1980];
  // les rochers : jamais plus de 400 pixels de l'un à l'autre, et de la place derrière
  for (let e = 0; e < 4; e++) { const [r0, r1] = bord(e), n = [28, 21, 14, 9][e], d = rand(s) * 6.283; for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) { const p = surCercle(d + (i + between(s, -.16, .16)) / n * 6.283, between(s, r0 + 30, r1 - 170)); if (!libre(p) || !loin(places, p, 170)) continue; abris.push({ ...p, v: Math.floor(rand(s) * 3) }); break; } }
  for (const q of abris) rocks.push({ k: 'abri', x: q.x, y: q.y, s: 1, r: 36, v: q.v });
  const pose = (k: PlaceKind, e: number, n: number) => { const [r0, r1] = bord(e); for (let i = 0, t = 0; i < n && t < 160; t++) { const p = surCercle(rand(s) * 6.283, between(s, r0 + 40, r1 - 40)); if (!dedans(p) || !libre(p) || !loin(places, p, 330) || !loin(abris, p, 110)) continue; add(k, p); i++; } };
  for (let e = 0; e < 4; e++) { pose('source', e, e ? 1 : 2); pose('autel', e, 1); pose('coffre', e, [3, 2, 2, 1][e]); if (e < 3) pose('mimique', e, 1); }
  // trois braseros sur la deuxième terrasse, sur le chemin de l'escalier
  const bras = [.95, 1.75, 2.45].map((u, i) => surCercle(esc[0] + sens * Math.abs(ecart(esc[1], esc[0])) * u / 2.75, 1345 + (i % 2 ? 90 : -80)));
  for (let e = 0; e < 4; e++) { const [r0, r1] = bord(e), n = [12, 11, 10, 18][e]; for (let i = 0, t = 0; i < n && t < 500; t++) { const p = surCercle(rand(s) * 6.283, between(s, r0, r1)); if (!dedans(p) || !loin(places, p, 120) || !loin(abris, p, 66) || !loin(tas, p, e === 3 ? 92 : 190) || !loin(bras, p, 110) || !loin(esc.map((_, k) => surCercle(esc[k], PAROIS[k] + 86)), p, 130)) continue; tas.push(p); i++; } }
  // le chemin : il suit chaque terrasse, puis monte
  const ligne: number[] = []; let c = a0; for (let e = 0; e < 4; e++) { const d = sens * ((sens * (esc[e] - c)) % 6.283 + 6.283) % 6.283, n = Math.ceil(Math.abs(d) * mitan(e) / 90); for (let i = 0; i <= n; i++) { const u = i / n, r = mitan(e) + (PAROIS[e] - mitan(e)) * Math.max(0, (u - .9) * 10) + (e ? (PAROIS[e - 1] - mitan(e)) * Math.max(0, 1 - u * 10) : 0) + Math.sin(i * .8) * 9; const p = surCercle(c + d * u, r); ligne.push(p.x, p.y); } c = esc[e]; } ligne.push(...Object.values(surCercle(c, 330)));
  const paths = [ligne], sur = (x: number, y: number, d: number) => { for (let i = 0; i < ligne.length; i += 2) if ((ligne[i] - x) ** 2 + (ligne[i + 1] - y) ** 2 < d * d) return true; return false; };
  for (let i = 0, t = 0; i < 16 && t < 300; t++) { const p = surCercle(rand(s) * 6.283, between(s, 480, 2250)), r = between(s, 70, 150); if (PAROIS.some((R) => Math.abs(Math.hypot(p.x - MILIEU, p.y - MILIEU) - R) < r + 20) || !blobs.every((b) => Math.hypot(b.x - p.x, b.y - p.y) > b.r + r + 60)) continue; const pts: number[] = []; for (let j = 0; j < 12; j++) { const b = j / 12 * 6.2832, q = r * between(s, .72, 1.1); pts.push(Math.round(p.x + Math.cos(b) * q), Math.round(p.y + Math.sin(b) * q * .82)); } blobs.push({ ...p, r, pts }); i++; }
  const put = (k: RockKind, n: number, r: number, gap: number) => { for (let i = 0, t = 0; i < n && t < n * 16; t++) { const x = between(s, 60, SIZE - 60), y = between(s, 80, SIZE - 50), z = between(s, .85, 1.25), p = { x: Math.round(x), y: Math.round(y) }, q = Math.hypot(x - MILIEU, y - MILIEU); if (q < 470 || PAROIS.some((R) => Math.abs(q - R) < 46) || !libre(p) || !loin(places, p, 120) || !loin(abris, p, 135) || !loin(tas, p, 60) || !loin(bras, p, 110) || sur(x, y, 70) || !loin(rocks, p, gap)) continue; rocks.push({ k, ...p, s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); i++; } };
  put('colline', 26, 30, 170); put('rocher', 44, 17, 110); put('arbre', 110, 11, 84);
  return { places, rocks, blobs, paths, fal: { esc, sens, abris, tas, bras } };
}
