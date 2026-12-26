// Effets des huit héros arrivés en 1.16 : poche de sang, soucoupe, troupeau, fouet, haches, feu noir et violet, faux, souffle du prince. Même partage que troupe.ts.
import type { Graphics } from 'pixi.js';
import { HF, ESPECES_MAX, NOTES_MAX, TAILLE_MAX, rand, type HeroId, type Seeded, type Snap } from '@pw/engine';
import type { Outils } from './talents';
import { chute } from './ultimes';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, SANG = 0xb5202a, LEAF = 0x9ccb5a, ACIER = 0xeaf0f8, JADE = 0x2f9c8c, MENTHE = 0x8cf0c8, NUIT = 0x2a1440, VIOLET = 0x7b35c8, LILAS = 0xd6a8ff, POUSSIERE = 0xc9b48c, BLE = 0xe3c566, NOIR = 0x2a2230;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];
type Z = Snap['z'][number];
/** Une flamme ronde en bas, avec une petite langue sur le côté : dehors, milieu, cœur. `pen` : de combien la pointe danse */
function flamme(g: Graphics, x: number, y: number, h: number, [c, m, k]: number[], al = 1, pen = 0): void {
  const q = h / 36, goutte = (z: number, dx: number, dy: number, p: number) => { const X = (v: number) => x + dx + v * q * z, Y = (v: number) => y + dy + (v - 11) * q * z; g.moveTo(X(0) + p, Y(-25)).bezierCurveTo(X(9), Y(-13), X(15), Y(-5), X(11.5), Y(5)).bezierCurveTo(X(8), Y(13), X(-8), Y(13), X(-11.5), Y(5)).bezierCurveTo(X(-14), Y(-1), X(-10), Y(-7), X(-10.5) - p * .4, Y(-15)).bezierCurveTo(X(-6), Y(-13), X(-3), Y(-9), X(-3), Y(-8)).bezierCurveTo(X(-1), Y(-13), X(-1.5), Y(-19), X(0) + p, Y(-25)).closePath(); };
  goutte(1, 0, 0, pen); g.fill({ color: c, alpha: al }).stroke({ color: INK, width: 1.8, alpha: al }); goutte(.62, q, 0, pen * .5); g.fill({ color: m, alpha: al }); g.ellipse(x + q, y - 6 * q, 3.6 * q, 5 * q).fill({ color: k, alpha: al });
}
const NOIRE = [NUIT, VIOLET, LILAS], DRAGON = [0xe0531f, 0xffa63d, 0xfff3b0];
/** Une chauve-souris qui bat des ailes */
function chauve(g: Graphics, x: number, y: number, s: number, t: number): void { const b = Math.sin(t * 26) * 7 * s; g.moveTo(x, y).quadraticCurveTo(x - 9 * s, y - 9 * s - b, x - 20 * s, y - 3 * s - b).quadraticCurveTo(x - 13 * s, y - s, x - 11 * s, y + 4 * s).quadraticCurveTo(x - 5 * s, y + s, x, y + 6 * s).quadraticCurveTo(x + 5 * s, y + s, x + 11 * s, y + 4 * s).quadraticCurveTo(x + 13 * s, y - s, x + 20 * s, y - 3 * s - b).quadraticCurveTo(x + 9 * s, y - 9 * s - b, x, y).closePath().fill(NOIR).stroke({ color: CREAM, width: 1.6 * s }); g.circle(x - 2 * s, y + s, 1.4 * s).circle(x + 2 * s, y + s, 1.4 * s).fill(GOLD); }
/** Lame de faux : un croissant tourné vers a */
function lame(g: Graphics, x: number, y: number, r: number, a: number, al = 1, c = ACIER): void { const P = (d: number, q: number): [number, number] => [x + Math.cos(a + q) * d, y + Math.sin(a + q) * d]; g.moveTo(...P(r, -.95)).quadraticCurveTo(...P(r * 1.42, 0), ...P(r, .95)).quadraticCurveTo(...P(r * .92, 0), ...P(r, -.95)).closePath().fill({ color: c, alpha: al }).stroke({ color: INK, width: 3, alpha: al }); }

/** Zones de ces héros. Rend faux si la sorte n'est pas d'ici. */
export function zoneR(g: Graphics, haut: Graphics, z: Z, t: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z, s: Seeded = { rs: id * 7919 }, fin = Math.max(0, Math.min(1, u * 12, (1 - u) / .12)), C = Math.cos(a), S = Math.sin(a), T = calme ? 0 : t;
  if (k === 'soucoupe') {
    if (u < 0) return true; const ry = r * .72, leve = u < .743, al = leve ? Math.min(1, u * 9) : Math.max(0, (1 - u) / .257), h = 178; g.ellipse(x, y, r, ry).fill({ color: MENTHE, alpha: .3 * al }).stroke({ color: JADE, width: 3.5, alpha: .9 * al });
    if (!leve) return true; for (let i = 0; i < 3; i++) { const f = 1 - (T * .9 + i / 3) % 1; g.ellipse(x, y, r * f, ry * f).stroke({ color: CREAM, width: 2.6, alpha: .7 * al * (1 - f) + .1 }); }
    haut.moveTo(x - 30, y - h).lineTo(x - r, y).quadraticCurveTo(x, y + ry * 1.15, x + r, y).lineTo(x + 30, y - h).closePath().fill({ color: MENTHE, alpha: .3 * al }); haut.moveTo(x - 18, y - h).lineTo(x - r * .5, y + ry * .5).lineTo(x + r * .5, y + ry * .5).lineTo(x + 18, y - h).closePath().fill({ color: CREAM, alpha: .24 * al });
  } else if (k === 'crop') { // un rond dans les blés : des épis couchés, des cercles bien trop réguliers
    const ry = r * .8, q = T * .05; g.ellipse(x, y, r, ry).fill({ color: BLE, alpha: .42 * fin }).stroke({ color: INK, width: 6, alpha: .5 * fin }).ellipse(x, y, r, ry).stroke({ color: GOLD, width: 3.2, alpha: fin }); for (const e of [.8, .4]) g.ellipse(x, y, r * e, ry * e).stroke({ color: 0x8a6a1e, width: 7, alpha: .5 * fin });
    for (let i = 0; i < 6; i++) { const e = q + i * 1.0472, px = x + Math.cos(e) * r * .6, py = y + Math.sin(e) * ry * .6; g.ellipse(px, py, r * .15, ry * .15).fill({ color: 0x8a6a1e, alpha: .5 * fin }).stroke({ color: GOLD, width: 2.4, alpha: fin }); g.moveTo(x + Math.cos(e) * r * .16, y + Math.sin(e) * ry * .16).lineTo(x + Math.cos(e) * r * .38, y + Math.sin(e) * ry * .38).stroke({ color: 0x8a6a1e, width: 6, alpha: .5 * fin }); }
    g.star(x, y, 6, r * .15, r * .07, q).fill({ color: GOLD, alpha: fin }).stroke({ color: INK, width: 2, alpha: fin }); for (let i = 0; i < 22; i++) { const e = i / 22 * 6.283, px = x + Math.cos(e) * r, py = y + Math.sin(e) * ry; g.moveTo(px, py + 3).lineTo(px + 3, py - 9).stroke({ color: 0x8a6a1e, width: 2.4, alpha: fin, cap: 'round' }); }
    if (w) for (let i = 0; i < 6; i++) { const f = (T * .7 + rand(s)) % 1, q2 = rand(s) * 6.283, d = Math.sqrt(rand(s)) * r * .85; haut.star(x + Math.cos(q2) * d, y + Math.sin(q2) * d * .8 - f * 40, 4, 6, 2, 0).fill({ color: CREAM, alpha: (1 - f) * fin }).stroke({ color: GOLD, width: 1.4, alpha: (1 - f) * fin }); }
  } else if (k === 'troupeau' || k === 'rocher') { // les moutons et la boule sont des dessins à part : ici, la piste et la poussière
    if (u <= 0) return true; const l = u * r, b = Math.max(0, l - 190), P = (d: number, q: number) => [x + C * d - S * q, y + S * d + C * q], al = Math.min(1, (1 - u) / .15); g.poly([...P(b, -w * .55), ...P(l, -w), ...P(l, w), ...P(b, w * .55)]).fill({ color: k === 'rocher' ? 0x8a7a5a : POUSSIERE, alpha: .3 * al });
    for (let i = 0; i < 9; i++) { const f = (T * 1.8 + rand(s)) % 1, d = l - 12 - f * 120, e = (rand(s) - .5) * 1.7 * w; if (d < 0) continue; const [px, py] = P(d, e); g.circle(px, py - f * 16, 5 + f * 10).fill({ color: 0xefe3c2, alpha: .8 * (1 - f) * al }).stroke({ color: 0xa8926a, width: 1.4, alpha: .7 * (1 - f) * al }); }
  } else if (k === 'musee') {
    const ry = r * .8; g.ellipse(x, y, r, ry).fill({ color: GOLD, alpha: .13 * fin }).stroke({ color: 0xc8922a, width: 3, alpha: .8 * fin }); for (let i = 0; i < 3; i++) { const f = 1 - (T * .6 + i / 3) % 1; g.ellipse(x, y, r * f, ry * f).stroke({ color: GOLD, width: 2.6, alpha: .7 * (1 - f) * fin }); } g.ellipse(x, y + 3, 26, 10).fill({ color: INK, alpha: .3 * fin });
  } else if (k === 'hache') {
    if (!w) g.ellipse(x, y + 2, 20, 8).fill({ color: INK, alpha: .28 }).ellipse(x, y + 2, 26 + Math.sin(T * 6) * 2, 10).stroke({ color: CREAM, width: 2, alpha: .7 }); else g.ellipse(x, y + 6, 18, 7).fill({ color: INK, alpha: .22 });
  } else if (k === 'feunoir' || k === 'feuami') {
    const c = k === 'feunoir' ? NOIRE : DRAGON, al = Math.max(0, Math.min(1, u * 9, (1 - u) / .25)); g.ellipse(x, y + 2, r * .95, r * .56).fill({ color: k === 'feunoir' ? NUIT : JADE, alpha: .36 * al }); for (let i = 0; i < 3; i++) { const e = i * 2.1 + a, px = x + Math.cos(e) * r * .46, py = y + Math.sin(e) * r * .24 + 4, h = (24 + rand(s) * 13 + Math.sin(T * 10 + i * 2 + a) * 5) * (.35 + .65 * al); flamme(g, px, py, h, c, al, Math.sin(T * 7 + i + a) * 4); }
    const f = (T * .8 + rand(s)) % 1; haut.circle(x + (rand(s) - .5) * r, y - 20 - f * 40, 3.4 * (1 - f)).fill({ color: c[2], alpha: al * (1 - f) });
  } else if (k === 'moisson') {
    g.ellipse(x, y, r, r * .82).stroke({ color: INK, width: 5, alpha: .3 * fin }).ellipse(x, y, r, r * .82).stroke({ color: SANG, width: 2.6, alpha: .8 * fin });
    for (let i = 0; i < 3; i++) for (let q = 1; q < 6; q++) { const b = a + i * 2.0944 - q * .15; g.circle(x + Math.cos(b) * r, y + Math.sin(b) * r * .82 - 6, 19 - q * 2.6).fill({ color: SANG, alpha: .34 * fin * (1 - q / 6) }); }
  } else if (k === 'souffle') {
    const al = Math.max(0, Math.min(1, u * 14, (1 - u) / .1)); g.moveTo(x, y).arc(x, y, r, a - w, a + w).closePath().fill({ color: 0xffb14a, alpha: .24 * al });
    for (let i = 0; i < 30; i++) { const f = (T * 1.7 + i / 30 + rand(s) * .06) % 1, e = a + (rand(s) - .5) * 2 * w * (.35 + .65 * f), d = 20 + f * (r - 30), px = x + Math.cos(e) * d, py = y - 26 * (1 - f) + Math.sin(e) * d, q = 6 + f * 15, c = f < .22 ? 0xfff3b0 : f < .5 ? 0xffc64d : f < .78 ? 0xff8f35 : 0xd4481f; if (i % 3 === 0 && f > .3) flamme(haut, px, py + q, q * 2.3, DRAGON, al * (1.25 - f), C * 12); else haut.circle(px, py, q).fill({ color: c, alpha: .8 * al * (1 - f * .6) }); }
    for (let i = 0; i < 5; i++) { const e = a - w * .8 + i * w * .4, d = r * (.84 + Math.sin(T * 13 + i * 2) * .07); flamme(haut, x + Math.cos(e) * d, y + Math.sin(e) * d + 6, 26, DRAGON, .9 * al, C * 9); }
  } else return false;
  return true;
}
/** Zones dont la position se lit entre deux instantanés, pour glisser sans à-coups */
export const LISSE = new Set(['soucoupe', 'troupeau', 'rocher', 'hache', 'moisson', 'souffle']);

export interface Pose { k: string; x: number; y: number; dy: number; rot: number; al: number; z: number; face?: number }
/** Les dessins à poser pour une zone : soucoupe, moutons, boule, relique, haches */
export function posesR(z: Z, t: number, calme: boolean): Pose[] {
  const [id, k, x, y, r, a, w, u] = z, C = Math.cos(a), S = Math.sin(a), T = calme ? 0 : t;
  if (k === 'soucoupe') { if (u < 0) return []; const e = Math.min(1, u / .16), p = u > .76 ? (u - .76) / .24 : 0; return [{ k, x: x + (1 - e) ** 2 * 260 + p * p * -340, y: y + 60, dy: -238 - (1 - e) ** 2 * 170 - p * p * 260 + Math.sin(T * 5) * 4, rot: (1 - e) * -.3 + p * -.35 + Math.sin(T * 4) * .04, al: p > .8 ? (1 - p) * 5 : 1, z: .82 }]; }
  if (k === 'troupeau') { if (u <= 0) return []; const al = Math.min(1, u * 9, (1 - u) / .1); return [-.82, -.4, 0, .42, .84].map((q, i) => { const d = u * r - [34, 4, 24, 0, 40][i], e = q * w, b = Math.abs(Math.sin(T * 13 + i * 1.9 + id)); return { k: 'moutonrue', x: x + C * d - S * e, y: y + S * d + C * e, dy: -14 - b * 15, rot: Math.sin(T * 13 + i * 1.9 + id) * .12, al: d < -30 ? 0 : al, z: .62, face: C >= 0 ? 1 : -1 }; }); }
  if (k === 'rocher') { if (u <= 0) return []; const d = u * r; return [{ k: 'boule', x: x + C * d, y: y + S * d, dy: -42 - Math.abs(Math.sin(u * 22)) * 9, rot: d / 46 * (C >= 0 ? 1 : -1), al: Math.min(1, u * 14, (1 - u) / .08), z: w / 46 }]; }
  if (k === 'moisson') return [0, 1, 2].map((i) => { const e = a + i * 2.0944; return { k: 'fauxvole', x: x + Math.cos(e) * r, y: y + Math.sin(e) * r * .82, dy: -8, rot: e + 1.9, al: Math.max(0, Math.min(1, u * 12, (1 - u) / .12)), z: .6 }; });
  if (k === 'musee') return [{ k: 'relique', x, y, dy: 0, rot: 0, al: Math.min(1, u * 10, (1 - u) / .06), z: .66 * Math.min(1, u * 14 + .3) }];
  if (k === 'hache') return [w ? { k: 'hachevole', x, y, dy: -26, rot: T * 17 + id, al: 1, z: .5 } : { k: 'hachepose', x, y, dy: 4, rot: 0, al: 1, z: .54 }];
  return [];
}

/** Ce qui se voit autour des pieds : le sable, les cônes */
export function auraR(g: Graphics, haut: Graphics, id: string, n: number, x: number, y: number, t: number, calme: boolean): boolean {
  const r = 54 + 5 * n, T = calme ? 0 : t;
  if (id === 'sable') { g.ellipse(x, y, r, r * .6).fill({ color: 0xe6c27a, alpha: .38 }); for (let i = 0; i < 3; i++) { const q = T * 1.3 + i * 2.094; for (let j = 0; j < 7; j++) { const e = q - j * .15, d = r * (.92 - j * .035); g.circle(x + Math.cos(e) * d, y + Math.sin(e) * d * .6, 3.6 - j * .4).fill({ color: j % 2 ? 0xc99a45 : 0xf3dda4 }); } } return true; }
  if (id === 'cones') { g.ellipse(x, y, r, r * .6).fill({ color: 0xf07a2a, alpha: .2 }).stroke({ color: 0xf07a2a, width: 2.4, alpha: .7 }); const m = 6; for (let i = 0; i < m; i++) { const q = i / m * 6.283 + T * .35, px = x + Math.cos(q) * r * .94, py = y + Math.sin(q) * r * .56, o = Math.sin(q) > .2 ? haut : g; o.poly([px - 9, py + 3, px + 9, py + 3, px + 9, py, px + 5.500, py, px + 1.800, py - 16, px - 1.800, py - 16, px - 5.500, py, px - 9, py]).fill(0xf07a2a).stroke({ color: INK, width: 2 }); o.poly([px - 4.200, py - 5, px + 4.200, py - 5, px + 3, py - 10, px - 3, py - 10]).fill(CREAM); } return true; }
  return false;
}

/** États visibles : il vole, il se prépare, il refuse de tomber. `j` : sa jauge */
export function etatR(low: Graphics, high: Graphics, x: number, y: number, f: number, t: number, calme: boolean): void {
  if (f & HF.nuee) { low.ellipse(x, y, 58, 26).fill({ color: SANG, alpha: .2 }); for (let i = 0; i < 9; i++) { const a = t * (3 + i % 3) + i * .7, d = 16 + (i % 4) * 15; chauve(high, x + Math.cos(a) * d, y - 30 + Math.sin(a * 1.3) * d * .7, .8 + i % 3 * .16, t + i * .2); } }
  if (f & HF.masque) { low.ellipse(x, y, 34, 14).stroke({ color: INK, width: 6 }).ellipse(x, y, 34, 14).stroke({ color: RED, width: 3.4 }); for (const s of [-1, 1]) { const e = (t * 2 + (s > 0 ? .5 : 0)) % 1; high.circle(x + s * (16 + e * 16), y - 58 - e * 12, 5 + e * 5).fill({ color: CREAM, alpha: .9 * (1 - e) }).stroke({ color: INK, width: 1.4, alpha: .5 * (1 - e) }); } }
  if (f & HF.prepare) { const e = calme ? .5 : (t * 2.2) % 1; low.ellipse(x, y, 40 * (1 - e * .4), 17 * (1 - e * .4)).stroke({ color: GOLD, width: 4, alpha: .5 + e * .5 }); }
  if (f & HF.agonie) { const b = .5 + .5 * Math.sin(t * 12); low.ellipse(x, y, 36 + b * 5, 15 + b * 2).stroke({ color: INK, width: 7 }).ellipse(x, y, 36 + b * 5, 15 + b * 2).stroke({ color: RED, width: 4 }); for (let i = 0; i < 5; i++) { const e = (t * 1.5 + i / 5) % 1, s = i % 2 ? 1 : -1; high.circle(x + s * (8 + e * 26), y - 34 - Math.sin(e * 3.1) * 20 + e * 16, 3.6 * (1 - e * .5)).fill({ color: SANG, alpha: 1 - e * .5 }).stroke({ color: INK, width: 1, alpha: 1 - e }); } const h = y - 82 - b * 3; high.circle(x, h, 12).fill(CREAM).stroke({ color: INK, width: 3 }); high.rect(x - 2.5, h - 7, 5, 14).rect(x - 7, h - 2.5, 14, 5).fill(b > .4 ? RED : 0xe58a7a); }
  if (f & HF.noire) { const n = 10; low.ellipse(x, y, 46, 22).fill({ color: NUIT, alpha: .4 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (calme ? 0 : t * .8), px = x + Math.cos(a) * 42, py = y + Math.sin(a) * 19; flamme(Math.sin(a) > 0 ? high : low, px, py + 3, 25 + Math.sin(t * 11 + i * 2) * 5, NOIRE, .95, Math.sin(t * 8 + i) * 4); } high.ellipse(x, y - 28, 37, 44).fill({ color: VIOLET, alpha: .14 }).stroke({ color: LILAS, width: 2.4, alpha: .7 }); }
  if (f & HF.visite) low.ellipse(x, y, 50, 22).fill({ color: SANG, alpha: .3 }).stroke({ color: SANG, width: 3 }), lame(high, x, y - 20, 40, t * 17), lame(high, x, y - 20, 40, t * 17 + 3.14);
}
/** Petite jauge à droite de la barre de vie : sang, espèces, noms, taille */
export function jaugeR(g: Graphics, id: HeroId, v: number, x: number, y: number, t: number): void {
  const [m, c] = ({ vampire: [100, RED], touriste: [ESPECES_MAX, LEAF], faucheuse: [NOTES_MAX, 0xd9d2c0], prince: [TAILLE_MAX, GOLD] } as Record<string, [number, number]>)[id] ?? [0, 0]; if (!m) return; const q = Math.min(1, v / m), plein = id === 'vampire' && q >= 1, b = plein ? Math.sin(t * 7) * 1.4 : 0;
  g.roundRect(x + 21 - b / 2, y - 3 - b, 9.5 + b, 20 + b, 4).fill(INK).roundRect(x + 23, y - 1, 5.5, 16, 2.5).fill(0x6a5a48); if (q > 0) g.roundRect(x + 23, y - 1 + 16 * (1 - q), 5.5, Math.max(2, 16 * q), 2.5).fill(plein ? 0xff5a48 : c);
}

interface Coup { id: string; x: number; y: number; x2: number; y2: number; r: number; p: number }
/** Un plan bleu en éventail, tracé pendant que le coup se prépare */
const plan = (o: Outils, x: number, y: number, a: number, r: number, d: number, w = .68) => o.fx(d, (g, k) => { const al = Math.min(1, k * 6); g.moveTo(x, y).arc(x, y, r, a - w, a + w).closePath().fill({ color: 0x2f5aae, alpha: .3 * al }).stroke({ color: CREAM, width: 3, alpha: al }); for (let i = 1; i < 4; i++) g.moveTo(x + Math.cos(a - w) * r * i / 4, y + Math.sin(a - w) * r * i / 4).arc(x, y, r * i / 4, a - w, a + w).stroke({ color: CREAM, width: 1.6, alpha: .7 * al }); for (const e of [-.34, 0, .34]) g.moveTo(x, y).lineTo(x + Math.cos(a + e) * r, y + Math.sin(a + e) * r).stroke({ color: CREAM, width: 1.6, alpha: .6 * al }); g.moveTo(x, y).arc(x, y, r * k, a - w, a + w).closePath().fill({ color: GOLD, alpha: .3 }); }, true);
/** L'attaque part. Rend faux si elle n'est pas d'ici. */
export function coupR(o: Outils, e: Coup): boolean {
  const { x, y, x2, y2, r } = e, dit = (s: string, f = 'pwO', px = x, py = y, z = 24, d = .9) => o.pop(px, py - 74, s, f, z, d, 22), a = Math.atan2(y2 - y, x2 - x);
  const trace = (c: number, w: number, d = .34) => o.fx(d, (g, k) => { g.moveTo(x + (x2 - x) * k, y + (y2 - y) * k - 12).lineTo(x2, y2 - 12).stroke({ color: c, width: w * (1 - k), alpha: .85, cap: 'round' }); }, true), gerbe = (k: string, n: number, v: number, px = x2, py = y2, z = .5, c = 0xffffff) => { for (let i = 0; i < n; i++) o.bit(k, px, py - 16, c, z, .7, Math.cos(i * 2.4) * v, Math.sin(i * 2.4) * v * .6 - 70, 220); };
  switch (e.id) {
    case 'prise': trace(SANG, 26); crocs(o, x2, y2, 34); gerbe('goutte', 6, 130, x2, y2, .42, 0xff5a4a); dit(auHasard(['Slurp !', 'Ne bougez plus !', 'Pfiou, du O négatif !']), 'pwR', x2, y2); break;
    case 'transfusion': dit(auHasard(['Bras gauche !', 'Suivant !']), 'pwR'); o.ring(x, y, 46, RED, .5, 6); break;
    case 'nuee': o.ring(x, y, r, NOIR, .5, 9); dit('Pouf !', 'pwK'); break;
    case 'enlevement': dit(auHasard(['Souriez !', 'Montez, montez !']), 'pwG', x2, y2, 22, 1.1); break;
    case 'crop': o.ring(x2, y2, r, GOLD, .8, 9); dit('Typique !', 'pwO'); break;
    case 'retourvache': dit(auHasard(['Retour à l’envoyeur !', 'C’est la vôtre ?']), 'pwO', x, y, 22, 1.1); break;
    case 'troupeau': o.secoue(.3); dit(auHasard(['BÊÊÊÊ !', 'Chargez-bêêê !']), 'pwO', x, y, 28); break;
    case 'hurlement': for (let i = 0; i < 4; i++) o.ring(x, y - 10, r * (.4 + i * .2), i % 2 ? CREAM : 0xb9c6d8, .45 + i * .12, 7); dit('Aouuu… bêê !', 'pwR', x, y, 30, 1.2); break;
    case 'masque': gerbe('gemme', 10, 150, x, y, .5, 0x6b6f7c); o.ring(x, y, 60, RED, .5, 8); dit('Tant pis !', 'pwR', x, y, 28); break;
    case 'claquement': fouet(o, x, y - 14, a, r, .36, 1.9); o.secoue(.3); o.pop(x2, y2 - 30, 'CLAC !', 'pwR', 30, .8, 22); break;
    case 'rocher': o.secoue(.5); dit(auHasard(['Courez !', 'Il roule !', 'Pas encore !']), 'pwO'); break;
    case 'musee': o.ring(x2, y2, r, GOLD, .7, 8); dit('Au musée !', 'pwO', x2, y2); break;
    case 'hachesvolee': o.ring(x, y, r, ACIER, .5, 7); dit(auHasard(['Par taille !', 'Une, deux, trois…']), 'pwO'); break;
    case 'planifie': plan(o, x, y, a, r, .75); dit('14 h 02…', 'pwK', x, y, 22, .75); break;
    case 'reunion': o.fx(.6, (g, k) => { g.circle(x2, y2, r).fill({ color: 0x2f5aae, alpha: .22 }).stroke({ color: CREAM, width: 3, alpha: .9 }); g.circle(x2, y2, r * k).fill({ color: GOLD, alpha: .28 }); }, true); dit('Ordre du jour…', 'pwK', x, y, 21, .7); break;
    case 'gardenoire': o.ring(x, y, r * .6, VIOLET, .5, 9); dit(auHasard(['Encore !', 'Plus fort !', 'C’est tout ?']), 'pwR'); break;
    case 'chargenoire': noire(o, x, y, x2, y2); o.secoue(.5); dit('Yaaah !', 'pwR'); break;
    case 'glas': for (let i = 0; i < 3; i++) o.ring(x, y - 8, r * (.5 + i * .25), i % 2 ? GOLD : 0x8e8a78, .5 + i * .2, 8); o.secoue(.4); dit('DOOONG !', 'pwO', x, y, 32, 1.2); break;
    case 'moisson': dit(auHasard(['C’est la saison.', 'Restez groupés.']), 'pwR', x, y, 21, 1.1); break;
    case 'visite': o.pop(x2, y2 - 92, auHasard(['Toc, toc.', 'Livraison !', 'C’est pour un départ.']), 'pwR', 25, 1.1, 20); break;
    case 'heure': o.fx(.8, (g, k) => { const q = -Math.PI / 2 + k * 6.283, al = 1 - k ** 4; g.circle(x, y, r).stroke({ color: INK, width: 6, alpha: .5 * al }).circle(x, y, r).stroke({ color: SANG, width: 3, alpha: al }); for (let i = 0; i < 12; i++) { const e = i * .5236; g.moveTo(x + Math.cos(e) * r * .9, y + Math.sin(e) * r * .9).lineTo(x + Math.cos(e) * r, y + Math.sin(e) * r).stroke({ color: CREAM, width: 4, alpha: al, cap: 'round' }); } g.moveTo(x, y).arc(x, y, r, -Math.PI / 2, q).closePath().fill({ color: SANG, alpha: .16 * al }); g.moveTo(x, y).lineTo(x + Math.cos(q) * r * .86, y + Math.sin(q) * r * .86).stroke({ color: INK, width: 7, alpha: al, cap: 'round' }); }, true); dit('C’est l’heure.', 'pwR', x, y, 27, 1.2); break;
    case 'souffledragon': dit(auHasard(['Bouuuh !', 'Pardon !']), 'pwG'); break;
    case 'envol': gerbe('gemme', 8, 120, x, y, .42, 0xd8c39a); o.ring(x, y, 46, MENTHE, .4, 7); dit('Je vooole !', 'pwG'); break;
    case 'queue': { o.secoue(.3); const dos = a + Math.PI; o.fx(.34, (g, k) => { const q = dos + 2.6 - k * 5.8; g.moveTo(x, y - 8).arc(x, y - 8, r * .96, q, q + 1.7).closePath().fill({ color: JADE, alpha: .42 * (1 - k) }); for (const [c, w] of [[INK, 17], [JADE, 11]]) g.moveTo(x + Math.cos(q) * 16, y - 8 + Math.sin(q) * 14).quadraticCurveTo(x + Math.cos(q + .4) * r * .6, y - 8 + Math.sin(q + .4) * r * .6, x + Math.cos(q) * r * .94, y - 8 + Math.sin(q) * r * .94).stroke({ color: c, width: w * (1 - k * .5), alpha: 1 - k * .7, cap: 'round' }); }); dit(auHasard(['Pardon !', 'Oups !']), 'pwG'); break; }
    default: return false;
  }
  return true;
}
/** Deux rangées de crocs qui se referment */
const crocs = (o: Outils, x: number, y: number, q: number) => o.fx(.36, (g, k) => { const e = q * (1 - Math.min(1, k * 2.6)) + 6; for (const s of [-1, 1]) { for (const i of [-1.5, -.5, .5, 1.5]) { const l = Math.abs(i) > 1 ? 17 : 11, px = x + i * 13; g.poly([px - 6.5, y - 20 + s * (e + l), px + 6.5, y - 20 + s * (e + l), px, y - 20 + s * e]).fill({ color: CREAM, alpha: 1 - k * k }).stroke({ color: INK, width: 2.2, alpha: 1 - k * k }); } } });
/** Le fouet : une lanière qui se déplie, puis claque au bout */
const fouet = (o: Outils, x: number, y: number, a: number, l: number, d: number, w = 1) => o.fx(d, (g, k) => { const q = Math.min(1, k * 2.4), b = a - w * .5 + w * .5 * q, al = k > .5 ? (1 - k) * 2 : 1, X = x + Math.cos(b) * l * q, Y = y + Math.sin(b) * l * q, n = b - 1.57, h = l * .26 * (1 - k * 1.6); for (const [c, e] of [[INK, 7.5], [0xa8643a, 4]]) g.moveTo(x, y).bezierCurveTo(x + Math.cos(b) * l * q * .33 + Math.cos(n) * h, y + Math.sin(b) * l * q * .33 + Math.sin(n) * h, x + Math.cos(b) * l * q * .7 - Math.cos(n) * h * .7, y + Math.sin(b) * l * q * .7 - Math.sin(n) * h * .7, X, Y).stroke({ color: c, width: e, alpha: al, cap: 'round' }); if (q >= 1) g.star(X, Y, 6, 15 * (1 - k * .5), 5, k * 3).fill({ color: CREAM, alpha: al }).stroke({ color: INK, width: 2, alpha: al }); });
/** Le passage de la charge noire */
const noire = (o: Outils, x: number, y: number, x2: number, y2: number) => { o.fx(.42, (g, k) => { for (const [c, w] of [[NUIT, 50], [VIOLET, 32], [LILAS, 12]]) g.moveTo(x + (x2 - x) * k, y + (y2 - y) * k - 10).lineTo(x2, y2 - 10).stroke({ color: c, width: w * (1 - k * .8), alpha: (1 - k) * .9, cap: 'round' }); }, true); for (let i = 0; i < 6; i++) o.bit('gemme', x + (x2 - x) * i / 6, y + (y2 - y) * i / 6 - 14, i % 2 ? 0xb98cf0 : 0x4a2a78, .5, .6, (Math.random() - .5) * 90, -60 - Math.random() * 60, 60); };
const fumee = (o: Outils, x: number, y: number) => o.fx(.55, (g, k) => { for (let i = 0; i < 9; i++) { const a = i * .698, d = 10 + k * 46; g.circle(x + Math.cos(a) * d, y - 26 + Math.sin(a) * d * .8 - k * 16, 14 * (1 - k * .5)).fill({ color: i % 2 ? SANG : 0x5e1218, alpha: .8 * (1 - k) }); } });

/** Coups de base et petits moments. Rend faux si ce n'est pas d'ici. */
export function petitR(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'laniere': case 'lanieres': { const a = p / 100, l = k === 'lanieres' ? 150 : 124; fouet(o, x - Math.cos(a) * l * .6, y - Math.sin(a) * l * .6, a, l, .2); if (k === 'lanieres') fouet(o, x - Math.cos(a) * l * .6, y - Math.sin(a) * l * .6, a + 3.14, l, .2); break; }
    case 'morsure': o.fx(.18, (g, q) => { const e = 15 * (1 - Math.min(1, q * 2)) + 3; for (const s of [-1, 1]) for (const i of [-1, 1]) g.poly([x + i * 7 - 4.5, y - 8 + s * (e + 12), x + i * 7 + 4.5, y - 8 + s * (e + 12), x + i * 7, y - 8 + s * e]).fill({ color: CREAM, alpha: 1 - q * .6 }).stroke({ color: INK, width: 1.8, alpha: 1 - q * .6 }); }); if (Math.random() < .5) o.bit('goutte', x, y - 8, 0xff5a4a, .32, .4, (Math.random() - .5) * 80, -60, 260); break;
    case 'epeenoire': { const a = p / 100, r = 42; o.fx(.2, (g, q) => { const s = a - 1.15 + q * .5, n = a + 1.15; g.moveTo(x + Math.cos(s) * r, y + Math.sin(s) * r).arc(x, y, r, s, n).quadraticCurveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3, x + Math.cos(s) * r, y + Math.sin(s) * r).fill({ color: VIOLET, alpha: 1 - q * .5 }).stroke({ color: NUIT, width: 3, alpha: 1 - q }); g.moveTo(x + Math.cos(s) * r * .9, y + Math.sin(s) * r * .9).arc(x, y, r * .9, s, n).stroke({ color: LILAS, width: 2.6, alpha: 1 - q }); }); break; }
    case 'pocheok': o.ring(x, y, 44, RED, .5, 6); o.pop(x, y - 66, 'Poche pleine !', 'pwR', 18, 1, 20); break;
    case 'boit': o.secoue(.4); o.ring(x, y, 95, RED, .7, 11); o.ring(x, y, 60, CREAM, .5, 6); for (let i = 0; i < 9; i++) o.bit('goutte', x, y - 30, 0xff5a4a, .5, .7, Math.cos(i * .7) * 150, Math.sin(i * .7) * 100 - 60, 240); o.pop(x, y - 78, 'Glou, glou, glou…', 'pwR', 25, 1.5, 22); break;
    case 'transfuse': o.ring(x, y, 34, RED, .6, 5); for (let i = 0; i < 4; i++) o.bit('goutte', x + (i - 1.5) * 9, y - 76, 0xff5a4a, .4, .5, 0, 30 + i * 12, 160); break;
    case 'roussettes': o.fx(.5, (g, q) => { for (let i = 0; i < 7; i++) { const a = i * .9; chauve(g, x + Math.cos(a) * q * 90, y - 28 + Math.sin(a) * q * 60 - q * 30, 1 - q * .6, q + i * .1); } }); break;
    case 'croc': crocs(o, x, y, 26); o.ring(x, y, 40, RED, .4, 6); break;
    case 'photo': if (p < 1) break; o.fx(.22, (g, q) => { g.star(x + 14, y - 26, 8, 44 * (1 - q * .4), 14, q).fill({ color: 0xffffff, alpha: .85 * (1 - q) }); }); o.bit('cliche', x, y - 60, 0xffffff, .62, 1.1, 14, -26, 0); if (p % 5 === 0 || p <= 3) o.pop(x, y - 84, p > 1 ? `Typique ! ${p} espèces` : 'Typique !', 'pwG', 18, 1.1, 20); break;
    case 'vachetombe': chute(o, 'vache', x, y, p, 60, .92); o.fx(.95, (g, q) => { if (q < .65) return; const e = (q - .65) / .35; g.circle(x, y, p * (.4 + .75 * e)).stroke({ color: CREAM, width: 13 * (1 - e) + 1, alpha: 1 - e }); for (let i = 0; i < 8; i++) { const a = i * .785, d = p * (.4 + .6 * e); g.circle(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, 9 * (1 - e) + 3).fill({ color: POUSSIERE, alpha: .85 * (1 - e) }); } }, true); window.setTimeout(() => { o.secoue(.7); o.pop(x, y - 50, 'Meuh ?', 'pwO', 26, 1, 22); }, 600); break;
    case 'lache': o.secoue(.6); o.ring(x, y, p, MENTHE, .5, 11); o.ring(x, y, p * .6, CREAM, .4, 6); o.pop(x, y - 60, auHasard(['Splotch !', 'Oh, pardon !']), 'pwG', 24, .9, 20); break;
    case 'grandit': o.ring(x, y, 64, GOLD, .7, 9); for (let i = 0; i < 8; i++) o.bit('piece', x, y - 20, 0xffffff, .42, .7, Math.cos(i * .785) * 130, Math.sin(i * .785) * 90 - 90, 380); o.pop(x, y - 84, p >= TAILLE_MAX ? 'Énorme !' : auHasard(['Je grandis !', 'Mon or !', 'Plus grand !']), 'pwO', 22, 1.1, 22); break;
    case 'note': o.pop(x, y - 84, p >= NOTES_MAX ? 'Carnet plein.' : auHasard(['C’est noté.', 'Je note.', 'Un de moins.']), 'pwR', 19, 1.2, 20); break;
    case 'egratignure': o.secoue(.5); o.ring(x, y, 70, RED, .6, 9); for (let i = 0; i < 8; i++) o.bit('goutte', x, y - 34, 0xff5a4a, .42, .6, Math.cos(i * .785) * 140, Math.sin(i * .785) * 90 - 70, 300); o.pop(x, y - 104, auHasard(['Une égratignure !', 'Même pas mal !', 'J’ai connu pire !']), 'pwR', 25, 1.5, 20); break;
    case 'tenu': o.ring(x, y, 80, LEAF, .7, 10); o.pop(x, y - 90, auHasard(['Je le savais !', 'Vous voyez ?']), 'pwG', 24, 1.3, 22); break;
    case 'planifie': { const a = p / 100; o.secoue(1); o.fx(.4, (g, q) => { const e = 1 - (1 - Math.min(1, q * 2.6)) ** 2, X = x - Math.cos(a) * 95, Y = y - Math.sin(a) * 95; g.moveTo(X, Y).arc(X, Y, 185 * e, a - .68, a + .68).closePath().fill({ color: 0xe8602a, alpha: .55 * (1 - q) }).stroke({ color: INK, width: 5 * (1 - q), alpha: 1 - q }); for (let i = -2; i <= 2; i++) { const b = a + i * .27; for (const [c, w] of [[INK, 10], [CREAM, 5]]) g.moveTo(X + Math.cos(b) * 50 * e, Y + Math.sin(b) * 50 * e).lineTo(X + Math.cos(b) * 172 * e, Y + Math.sin(b) * 172 * e).stroke({ color: c, width: w * (1 - q), alpha: 1 - q, cap: 'round' }); } }, true); for (let i = 0; i < 6; i++) o.bit('ticket', x, y - 20, 0xffffff, .5, .8, (Math.random() - .5) * 220, -90 - Math.random() * 90, 260); o.pop(x, y - 66, '14 h 03 !', 'pwR', 36, 1.1, 24); break; }
    case 'reunion': o.secoue(.9); o.ring(x, y, p, GOLD, .55, 13); o.ring(x, y, p * .6, CREAM, .4, 8); for (let i = 0; i < 8; i++) o.bit('ticket', x, y - 16, 0xffffff, .5, .8, Math.cos(i * .785) * 170, Math.sin(i * .785) * 110 - 90, 280); o.pop(x, y - 80, 'RÉUNION !', 'pwR', 34, 1.2, 24); break;
    case 'fumeerouge': fumee(o, x, y); break;
    case 'chargenoire': o.secoue(.3); o.pop(x, y - 70, 'Et mon bras !', 'pwK', 18, .8, 18); break;
    case 'gardenoire': o.secoue(.8); o.ring(x, y, p, VIOLET, .5, 14); o.fx(.5, (g, q) => { const e = 1 - (1 - q) ** 2; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; flamme(g, x + Math.cos(a) * p * e, y + Math.sin(a) * p * e * .8 + 6, 36 * (1 - q) + 8, NOIRE, 1 - q * q); } }); break;
    case 'fauche': o.fx(.34, (g, q) => { lame(g, x, y - 24, 32, -2.2 + q * 3.6, 1 - q * q); }); o.fx(.8, (g, q) => { g.circle(x, y - 40 - q * 50, 9 * (1 - q * .4)).fill({ color: 0xe8f4ff, alpha: .8 * (1 - q) }).stroke({ color: 0x7fa6c8, width: 1.6, alpha: 1 - q }); }); break;
    case 'relique': o.fx(.2, (g, q) => { g.star(x, y - 34, 8, 26 * (1 + q), 9, q * 2).fill({ color: GOLD, alpha: .85 * (1 - q) }); }); break;
    case 'u-barbare': o.secoue(.6); o.ring(x, y, p, GOLD, .6, 13); o.ring(x, y, p * .6, RED, .5, 8); o.pop(x, y - 122, auHasard(['ORDRE !', 'SILENCE !', 'AU PAS !']), 'pwR', 34, 1, 22); break;
    case 'u-faucheuse': o.fx(.5, (g, q) => { const e = Math.min(1, q * 1.9); g.ellipse(x, y, p, p * .6).fill({ color: SANG, alpha: .3 * (1 - q) }); lame(g, x + 40 * (1 - e), y - 46 - 60 * (1 - e), 74, -2.6 + e * 3.4, 1 - q ** 4); }); o.pop(x, y - 96, 'Vous.', 'pwR', 26, 1, 20); break;
    default: return false;
  }
  return true;
}
