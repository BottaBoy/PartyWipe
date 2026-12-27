// Effets des dix héros arrivés en 1.18 : soleil, lune, galop, navets, ordres du roi, canards, sieste, enclume, portes et sandales. Même partage que renfort.ts.
import type { Graphics } from 'pixi.js';
import { F, HF, rand, type HeroId, type Seeded, type Snap } from '@pw/engine';
import type { Pose } from './renfort';
import type { Outils } from './talents';
import { chute } from './ultimes';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, LEAF = 0x9ccb5a, BLUE = 0x5f9be0, SOLEIL = 0xffb52e, FEU = 0xe8702a, LUNE = 0xffe9a0, NUIT = 0x2a3a78, MER = 0x3f8fc8, ECUME = 0xdff4fa, CIEL = 0x7de0f0, POUSSIERE = 0xc9b48c, PAILLE = 0xe3c566, ROSE = 0xf08ca8, BOIS = 0x8a5630, ACIER = 0xeaf0f8, NUAGE = 0xf4f8fc;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];
type Z = Snap['z'][number];
/** Un soleil à n rayons */
const soleil = (g: Graphics, x: number, y: number, r: number, t: number, al = 1, n = 10) => { g.star(x, y, n, r * 1.6, r * 1.02, t).fill({ color: FEU, alpha: al }).stroke({ color: INK, width: 2.2, alpha: al }); g.circle(x, y, r).fill({ color: GOLD, alpha: al }).stroke({ color: INK, width: 2.2, alpha: al }); };
/** Un croissant de lune, pointes à droite, tourné de a */
const lune = (g: Graphics, x: number, y: number, r: number, a: number, c = LUNE, al = 1) => { const C = Math.cos(a), S = Math.sin(a), P = (u: number, v: number): [number, number] => [x + (u * C - v * S) * r, y + (u * S + v * C) * r]; g.moveTo(...P(.4, -.92)).bezierCurveTo(...P(-1.45, -1.15), ...P(-1.45, 1.15), ...P(.4, .92)).bezierCurveTo(...P(-.42, .5), ...P(-.42, -.5), ...P(.4, -.92)).closePath().fill({ color: c, alpha: al }).stroke({ color: INK, width: 2.2, alpha: al }); };
/** Un arc épais qui fend l'air */
const balai = (g: Graphics, x: number, y: number, r: number, a: number, w: number, c: number, al: number, e = .35) => { g.moveTo(x + Math.cos(a - w) * r, y + Math.sin(a - w) * r).arc(x, y, r, a - w, a + w).quadraticCurveTo(x + Math.cos(a) * r * e, y + Math.sin(a) * r * e, x + Math.cos(a - w) * r, y + Math.sin(a - w) * r).fill({ color: c, alpha: al }).stroke({ color: INK, width: 2.2, alpha: al }); };
/** Un arc de cercle, sans trait depuis le dernier point */
const arc = (g: Graphics, x: number, y: number, r: number, a: number, b: number): Graphics => g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r).arc(x, y, r, a, b);
const zed = (g: Graphics, x: number, y: number, s: number, al: number) => { for (const [c, w] of [[INK, 5], [CREAM, 2.4]]) g.moveTo(x - s, y - s).lineTo(x + s, y - s).lineTo(x - s, y + s).lineTo(x + s, y + s).stroke({ color: c, width: w, alpha: al, cap: 'round', join: 'round' }); };

/** Zones de ces héros. Rend faux si la sorte n'est pas d'ici. */
export function zoneC(g: Graphics, haut: Graphics, z: Z, t: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z, s: Seeded = { rs: id * 7919 }, fin = Math.max(0, Math.min(1, u * 12, (1 - u) / .12)), T = calme ? 0 : t, ry = r * .8;
  if (k === 'insolation') { // un rayon tombe du ciel et suit le groupe
    const b = 1 + Math.sin(T * 14) * .04, h = 250; g.ellipse(x, y, r * b, ry * b).fill({ color: SOLEIL, alpha: .42 * fin }).stroke({ color: FEU, width: 4, alpha: .9 * fin }).ellipse(x, y, r * .62, ry * .62).fill({ color: 0xfff0b0, alpha: .5 * fin });
    for (let i = 0; i < 12; i++) { const q = i * .5236 + T * .7, l = i % 2 ? 1.24 : 1.1; g.moveTo(x + Math.cos(q - .07) * r, y + Math.sin(q - .07) * ry).lineTo(x + Math.cos(q) * r * l, y + Math.sin(q) * ry * l).lineTo(x + Math.cos(q + .07) * r, y + Math.sin(q + .07) * ry).closePath().fill({ color: SOLEIL, alpha: fin }); }
    haut.moveTo(x - r * .42, y - h).lineTo(x - r * .9, y).quadraticCurveTo(x, y + ry * 1.1, x + r * .9, y).lineTo(x + r * .42, y - h).closePath().fill({ color: LUNE, alpha: .24 * fin }); haut.moveTo(x - r * .18, y - h).lineTo(x - r * .42, y + 6).lineTo(x + r * .42, y + 6).lineTo(x + r * .18, y - h).closePath().fill({ color: 0xffffff, alpha: .24 * fin });
    for (let i = 0; i < 5; i++) { const f = (T * 1.1 + rand(s)) % 1, q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * r * .8, px = x + Math.cos(q) * d, py = y + Math.sin(q) * d * .8 - f * 46; haut.moveTo(px, py).bezierCurveTo(px - 6, py - 7, px + 6, py - 12, px, py - 20).stroke({ color: FEU, width: 3, alpha: .8 * (1 - f) * fin, cap: 'round' }); }
  } else if (k === 'lame') { g.ellipse(x, y + 12, r * .7, r * .3).fill({ color: INK, alpha: .22 * fin }); for (let i = 0; i < 3; i++) { const q = T * 13 + i * 2.094; arc(haut, x, y - 16, r * (.85 + i * .09), q, q + 1.3).stroke({ color: i % 2 ? CREAM : LUNE, width: 3.4, alpha: .55 * fin, cap: 'round' }); } }
  else if (k === 'galopade') {
    g.ellipse(x, y, r, ry).stroke({ color: GOLD, width: 3, alpha: .6 * fin }); for (let i = 0; i < 16; i++) { const f = (T * 2.2 + rand(s)) % 1, q = rand(s) * 6.283, d = r * (.35 + rand(s) * .6), px = x + Math.cos(q) * d, py = y + Math.sin(q) * d * .8; g.circle(px, py - f * 20, 5 + f * 11).fill({ color: 0xefe3c2, alpha: .8 * (1 - f) * fin }).stroke({ color: 0xa8926a, width: 1.4, alpha: .6 * (1 - f) * fin }); }
    for (let i = 0; i < 6; i++) { const f = (T * 3 + i / 6) % 1, py = y - 60 + i * 20, px = x + (f - .5) * 2.2 * r; haut.moveTo(px, py).lineTo(px + 34, py).stroke({ color: CREAM, width: 3.4, alpha: .8 * fin * (1 - Math.abs(f - .5) * 2), cap: 'round' }); }
  } else if (k === 'navet') { const gros = w === 2, q = gros ? 30 : 15; g.ellipse(x, y + 3, q, q * .4).fill({ color: INK, alpha: .24 * fin }); if (gros) { const b = (T * .8) % 1; g.ellipse(x, y + 2, 30 + b * 18, 13 + b * 8).stroke({ color: LEAF, width: 3.4, alpha: 1 - b }); } }
  else if (k === 'epouvantail') {
    g.ellipse(x, y, r, ry).fill({ color: PAILLE, alpha: .3 * fin }).stroke({ color: INK, width: 5.5, alpha: .45 * fin }).ellipse(x, y, r, ry).stroke({ color: GOLD, width: 3, alpha: fin }); const n = 26; for (let i = 0; i < n; i++) { const q = i / n * 6.283, px = x + Math.cos(q) * r, py = y + Math.sin(q) * ry, i2 = Math.sin(T * 5 + i) * 2; g.moveTo(px - 4, py + 4).lineTo(px - 6 + i2, py - 9).moveTo(px, py + 4).lineTo(px + i2, py - 13).moveTo(px + 4, py + 4).lineTo(px + 7 + i2, py - 8).stroke({ color: 0xb98a2a, width: 2.6, alpha: fin, cap: 'round' }); }
    for (let i = 0; i < 2; i++) { const f = (T * .9 + i / 2) % 1; g.ellipse(x, y, r * f, ry * f).stroke({ color: RED, width: 2.4, alpha: .5 * (1 - f) * fin }); }
  } else if (k === 'contretemps') { // une horloge au sol, qui tourne à l'envers
    g.ellipse(x, y, r, ry).fill({ color: 0x4f6fd0, alpha: .2 * fin }).stroke({ color: INK, width: 6, alpha: .5 * fin }).ellipse(x, y, r, ry).stroke({ color: CIEL, width: 3.4, alpha: fin }).ellipse(x, y, r * .9, ry * .9).stroke({ color: CREAM, width: 2, alpha: .6 * fin });
    for (let i = 0; i < 12; i++) { const q = i * .5236, l = i % 3 ? .82 : .74; g.moveTo(x + Math.cos(q) * r * l, y + Math.sin(q) * ry * l).lineTo(x + Math.cos(q) * r * .89, y + Math.sin(q) * ry * .89).stroke({ color: CREAM, width: i % 3 ? 3.4 : 6, alpha: .85 * fin, cap: 'round' }); }
    for (const [q, l, e] of [[-T * .9, .5, 9], [-T * 3.4, .72, 6]]) for (const [c, v] of [[INK, e + 4], [CREAM, e]]) g.moveTo(x, y).lineTo(x + Math.cos(q) * r * l, y + Math.sin(q) * ry * l).stroke({ color: c, width: v, alpha: .8 * fin, cap: 'round' }); g.circle(x, y, 9).fill({ color: GOLD, alpha: fin }).stroke({ color: INK, width: 2.6, alpha: fin });
  } else if (k === 'sieste') {
    g.ellipse(x, y, r, ry).fill({ color: 0xb9c6f0, alpha: .3 * fin }); for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + T * .12, px = x + Math.cos(q) * r * .96, py = y + Math.sin(q) * ry * .96; g.circle(px, py, 17 + (i % 3) * 4).fill({ color: NUAGE, alpha: .92 * fin }); } for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + T * .12, px = x + Math.cos(q) * r * .96, py = y + Math.sin(q) * ry * .96; g.moveTo(px - 8, py + 3).quadraticCurveTo(px, py + 10, px + 8, py + 3).stroke({ color: 0xa9bcd4, width: 2.4, alpha: .9 * fin, cap: 'round' }); }
    for (let i = 0; i < 5; i++) { const f = (T * .45 + i / 5) % 1, q = rand(s) * 6.283, d = rand(s) * r * .6; zed(haut, x + Math.cos(q) * d + Math.sin(f * 7) * 9, y + Math.sin(q) * d * .8 - 50 - f * 66, 5 + f * 6, (1 - f) * fin); }
  } else if (k === 'enclume') { g.ellipse(x, y, r * u, ry * u * .7).fill({ color: INK, alpha: .2 + .15 * u }); }
  else if (k === 'grenier') { for (let i = 0; i < 10; i++) { const f = (T * 2 + i / 10) % 1, q = i * .628 + a; g.circle(x + Math.cos(q) * (20 + f * 60), y + Math.sin(q) * (16 + f * 44), 9 * (1 - f) + 2).fill({ color: 0xefe3c2, alpha: .7 * (1 - f) * fin }); } }
  else if (k === 'bowling') { const C = Math.cos(a), S = Math.sin(a); for (const o of [-14, 0, 14]) g.moveTo(x - S * o - C * 20, y + C * o - S * 20).lineTo(x - S * o - C * (70 + (o ? 0 : 50)) * Math.min(1, u * 4), y + C * o - S * (70 + (o ? 0 : 50)) * Math.min(1, u * 4)).stroke({ color: o ? CREAM : GOLD, width: o ? 5 : 9, alpha: .8 * fin, cap: 'round' }); g.ellipse(x, y + 10, r, r * .4).fill({ color: INK, alpha: .2 }); haut.star(x + C * 16, y + S * 16 - 12, 7, 24 + Math.sin(T * 40) * 5, 9, T * 12).fill({ color: GOLD, alpha: .8 * fin }).stroke({ color: INK, width: 2, alpha: fin }); }
  else return false;
  return true;
}
/** Zones dont la position se lit entre deux instantanés */
export const LISSE_C = new Set(['insolation', 'lame', 'galopade', 'sieste', 'grenier', 'bowling']);
/** Les dessins à poser pour une zone : lame de lune, navets, épouvantail */
export function posesC(z: Z, t: number, calme: boolean): Pose[] {
  const [id, k, x, y, r, , w, u] = z, T = calme ? 0 : t, al = Math.max(0, Math.min(1, u * 14, (1 - u) / .06));
  if (k === 'lame') return [{ k: 'lamelune', x, y, dy: -16, rot: T * 15, al, z: r / 38 }];
  if (k === 'navet') { const gros = w === 2, s = u * (gros ? 25 : 14), q = Math.min(1, s * 3.2), b = q < 1 ? 1 + Math.sin(q * Math.PI) * .35 : 1, reste = (1 - u) * (gros ? 25 : 14); return [{ k: gros ? 'navetgeant' : 'navet', x, y, dy: gros ? 2 + Math.sin(T * 3 + id) * 2 : 3, rot: Math.sin(T * (gros ? 2.4 : 4) + id) * .07, al: reste < 3 && Math.floor(T * 8) % 2 ? .4 : 1, z: (gros ? .56 : .78) * q * b }]; }
  if (k === 'epouvantail') return [{ k, x, y, dy: 2, rot: Math.sin(T * 9) * .06, al, z: .74 * Math.min(1, u * 16 + .2) }];
  return [];
}

/** Ce qui se voit autour des pieds : les étincelles, le petit nuage, les pieds à griffes, le tapis rouge */
export function auraC(g: Graphics, haut: Graphics, id: string, n: number, x: number, y: number, t: number, calme: boolean): boolean {
  const r = 54 + 5 * n, T = calme ? 0 : t;
  if (id === 'etincelles') { g.ellipse(x, y, r, r * .6).fill({ color: CIEL, alpha: .2 }); for (let i = 0; i < 11; i++) { const q = i * .571 + T * .5, f = (T * 1.3 + i * .37) % 1, d = r * (.5 + .45 * ((i * 7) % 5) / 4), px = x + Math.cos(q) * d, py = y + Math.sin(q) * d * .6, e = 8 * Math.sin(f * Math.PI); (Math.sin(q) > .3 ? haut : g).star(px, py - f * 8, 4, e, e * .34, 0).fill([GOLD, CIEL, 0xff9a3d][i % 3]).stroke({ color: INK, width: 1.2 }); } return true; }
  if (id === 'petitnuage') { g.ellipse(x, y, r, r * .6).fill({ color: LEAF, alpha: .2 }); for (let i = 0; i < 9; i++) { const q = i * .698 + T * .3, px = x + Math.cos(q) * r * .92, py = y + Math.sin(q) * r * .55; g.circle(px, py, 11 + i % 3 * 3).fill({ color: NUAGE, alpha: .95 }); } for (let i = 0; i < 3; i++) { const f = (T * .8 + i / 3) % 1, px = x + Math.cos(i * 2.1 + 1) * r * .6, py = y + Math.sin(i * 2.1 + 1) * r * .3 - f * 22; haut.rect(px - 1.8, py - 6, 3.6, 12).rect(px - 6, py - 1.8, 12, 3.6).fill({ color: 0x5e9a4c, alpha: 1 - f }); } return true; }
  if (id === 'cales') { const u = calme ? .8 : (t * .7) % 1; g.ellipse(x, y, r, r * .6).fill({ color: BOIS, alpha: .22 }).ellipse(x, y, r * u, r * .6 * u).stroke({ color: 0xc98b50, width: 4, alpha: 1 - u }); for (let i = 0; i < 9; i++) { const q = i * .698, C = Math.cos(q), S = Math.sin(q) * .6, d = r * .84; g.poly([x + C * d - S * 9, y + S * d + C * 6, x + C * (d + 17), y + S * (d + 17), x + C * d + S * 9, y + S * d - C * 6]).fill(0xc98b50).stroke({ color: INK, width: 2 }); } return true; }
  if (id === 'tapisrouge') { g.roundRect(x - 34, y - 9, 68, 21, 4).fill(0xa3202e).stroke({ color: INK, width: 2.4 }); g.rect(x - 30, y - 6, 60, 2.4).rect(x - 30, y + 7, 60, 2.4).fill(GOLD); for (const s of [-1, 1]) for (const i of [-6, -1, 4, 9]) g.moveTo(x + s * 34, y + i).lineTo(x + s * 39, y + i).stroke({ color: GOLD, width: 2 }); return true; }
  return false;
}

/** États visibles : caché derrière la lune, enduit de crème, en plein midi, sur un pied, la bouche pleine */
export function etatC(low: Graphics, high: Graphics, x: number, y: number, f: number, t: number, calme: boolean): void {
  if (f & HF.cache) { const b = calme ? 0 : Math.sin(t * 4) * 3; low.ellipse(x, y, 24, 10).stroke({ color: NUIT, width: 3, alpha: .7 }); high.circle(x, y - 34 + b, 24).fill({ color: NUIT, alpha: .82 }).stroke({ color: CREAM, width: 2.4 }); lune(high, x + 2, y - 34 + b, 16, -.4); for (let i = 0; i < 4; i++) { const q = t * 1.4 + i * 1.57; high.star(x + Math.cos(q) * 33, y - 34 + Math.sin(q) * 26, 4, 5, 1.7, 0).fill(LUNE).stroke({ color: INK, width: 1 }); } }
  if (f & HF.creme) { high.ellipse(x, y - 27, 31, 39).fill({ color: 0xfff0c8, alpha: .2 }).stroke({ color: 0xfff6dc, width: 3.4, alpha: .9 }); for (let i = 0; i < 3; i++) { const q = i * 2.1 + .6, px = x + Math.cos(q) * 27, py = y - 27 + Math.sin(q) * 32; high.circle(px, py, 6.5).fill(CREAM).stroke({ color: INK, width: 1.5 }); high.moveTo(px - 2.5, py + 1).quadraticCurveTo(px, py - 4, px + 2.5, py).stroke({ color: SOLEIL, width: 1.8 }); } }
  if (f & HF.midi) { const q = calme ? 0 : t * 1.4; for (let i = 0; i < 12; i++) { const e = i * .5236 + q * .4; low.moveTo(x + Math.cos(e - .1) * 24, y + Math.sin(e - .1) * 11).lineTo(x + Math.cos(e) * 58, y + Math.sin(e) * 27).lineTo(x + Math.cos(e + .1) * 24, y + Math.sin(e + .1) * 11).closePath(); } low.fill({ color: SOLEIL, alpha: .7 }); soleil(high, x, y - 104 + (calme ? 0 : Math.sin(t * 3) * 3), 12, q, 1, 11); }
  if (f & HF.equilibre) { low.ellipse(x, y, 30, 12).stroke({ color: INK, width: 6 }).ellipse(x, y, 30, 12).stroke({ color: 0x7de0c0, width: 3.4 }); for (let i = 0; i < 2; i++) { const q = t * 7 + i * 3.14; arc(high, x, y - 28, 35, q, q + 1.1).stroke({ color: CREAM, width: 5, alpha: .9, cap: 'round' }); } }
  if (f & HF.avale) { const b = Math.abs(Math.sin(t * 16)); for (const s of [-1, 1]) { high.moveTo(x + s * (30 + b * 5), y - 48).lineTo(x + s * (39 + b * 5), y - 54).moveTo(x + s * (32 + b * 5), y - 30).lineTo(x + s * (43 + b * 5), y - 30).moveTo(x + s * (30 + b * 5), y - 12).lineTo(x + s * (39 + b * 5), y - 6); } high.stroke({ color: INK, width: 3.6, cap: 'round' }); }
}
/** Ce qui se voit sur un monstre : il a entendu grincer */
export function monstreC(high: Graphics, x: number, y: number, h: number, f: number, t: number): void { if (!(f & F.grince)) return; const b = Math.sin(t * 12) * 2, py = y - h - 14 + b; high.roundRect(x - 3.4, py - 18, 6.8, 14, 3).fill(RED).stroke({ color: INK, width: 2 }).circle(x, py + 1, 3.8).fill(RED).stroke({ color: INK, width: 2 }); }

/** Jauges à droite de la barre de vie : soleil qui monte, lune, navet, runes, repos, sac, rangement, combo */
export function jaugeC(g: Graphics, id: HeroId, v: number, x: number, y: number, t: number): boolean {
  if (id === 'lune') { const cx = x + 27, cy = y + 6; g.circle(cx, cy, 9.5).fill(NUIT).stroke({ color: INK, width: 2.6 }); if (v >= 1) g.circle(cx, cy, v === 2 ? 4.6 : 6.6).fill(CREAM); if (v !== 1) lune(g, cx + 1, cy, v === 2 ? 8.6 : 7, -.3); return true; }
  if (id === 'arcaniste') { for (let i = 0; i < 2; i++) { const cy = y + 1 + i * 11, on = v > i; g.poly([x + 27, cy - 6, x + 32.5, cy, x + 27, cy + 6, x + 21.5, cy]).fill(on ? CIEL : 0x6a5a48).stroke({ color: INK, width: 2.4 }); } return true; }
  const [m, c, plein] = ({ soleil: [100, SOLEIL, 1], paysan: [100, 0xb65c9a, 0], fee: [100, ROSE, 1], porteur: [20, GOLD, 0], armoire: [100, 0x7de0c0, 1], tatane: [50, FEU, 1] } as Record<string, [number, number, number]>)[id] ?? [0, 0, 0]; if (!m) return false;
  const q = Math.min(1, v / m), b = plein && q >= 1 ? Math.sin(t * 7) * 1.4 : 0; g.roundRect(x + 21 - b / 2, y - 3 - b, 9.5 + b, 20 + b, 4).fill(INK).roundRect(x + 23, y - 1, 5.5, 16, 2.5).fill(0x6a5a48); if (q > 0) g.roundRect(x + 23, y - 1 + 16 * (1 - q), 5.5, Math.max(2, 16 * q), 2.5).fill(c); return true;
}
/** Sire Mené et les paysans : quel dessin, quelle taille, et marche-t-il ? */
export function vassalC(k: string): { k: string; z: number; marche: boolean; etat: string } | null {
  if (k.startsWith('paysan')) return { k: `paysan${k.slice(6) || 0}`, z: .52, marche: true, etat: '' }; if (!k.startsWith('sire')) return null;
  const e = k[4] ?? 'd', or = k.endsWith('o') ? 'or' : ''; return { k: `sire${e === 'a' ? 'assis' : e === 'g' ? 'bouclier' : ''}${or}`, z: (e === 'g' ? .66 : .56) * (or ? 1.22 : 1), marche: e !== 'a' && e !== 's', etat: e };
}
/** Son humeur : pressé, il fume ; essoufflé, il souffle ; assis, il récupère ; bouclier, il tient le cercle */
export function humeurC(low: Graphics, high: Graphics, x: number, y: number, e: string, t: number, calme: boolean): void {
  if (e === 'v') { low.ellipse(x, y, 30, 12).stroke({ color: RED, width: 3.4, alpha: .9 }); for (const s of [-1, 1]) { const f = (t * 3 + (s > 0 ? .5 : 0)) % 1; high.circle(x + s * (16 + f * 14), y - 48 - f * 12, 4 + f * 5).fill({ color: CREAM, alpha: .9 * (1 - f) }).stroke({ color: INK, width: 1.3, alpha: .6 * (1 - f) }); } }
  else if (e === 's' || e === 'a') { const f = calme ? .4 : (t * .9) % 1; high.circle(x + 20 + f * 18, y - 32 - f * 8, 3.5 + f * 6).fill({ color: CREAM, alpha: .85 * (1 - f) }).stroke({ color: INK, width: 1.3, alpha: .6 * (1 - f) }); }
  else if (e === 'g') low.ellipse(x, y, 44, 18).stroke({ color: INK, width: 6 }).ellipse(x, y, 44, 18).stroke({ color: BLUE, width: 3.4 });
}

/** Le tour de piste : un anneau de sable foulé, bordé comme au cirque, et le sillage du poney */
export function pisteC(low: Graphics, cx: number, cy: number, x: number, y: number, t: number): void {
  low.ellipse(cx, cy, 112, 90).stroke({ color: POUSSIERE, width: 36, alpha: .4 }); for (const [a, b] of [[132, 106], [92, 74]]) low.ellipse(cx, cy, a, b).stroke({ color: INK, width: 6, alpha: .55 }).ellipse(cx, cy, a, b).stroke({ color: RED, width: 3.4 });
  for (let i = 0; i < 16; i++) { const q = i * .3927; low.circle(cx + Math.cos(q) * 132, cy + Math.sin(q) * 106, 3.6).fill({ color: (i + Math.floor(t * 6)) % 2 ? CREAM : GOLD }).stroke({ color: INK, width: 1.2 }); }
  const a = Math.atan2((y - cy) / .8, x - cx); for (let i = 1; i < 8; i++) { const q = a - i * .16; low.ellipse(cx + Math.cos(q) * 112, cy + Math.sin(q) * 90, 13 - i, 6 - i * .5).fill({ color: CREAM, alpha: .7 * (1 - i / 8) }); }
}

interface Coup { id: string; x: number; y: number; x2: number; y2: number; r: number; p: number }
/** L'attaque part. Rend faux si elle n'est pas d'ici. */
export function coupC(o: Outils, e: Coup): boolean {
  const { x, y, x2, y2, r } = e, dit = (s: string, f = 'pwO', px = x, py = y, z = 24, d = .9) => o.pop(px, py - 74, s, f, z, d, 22), a = Math.atan2(y2 - y, x2 - x);
  const gerbe = (k: string, n: number, v: number, px = x2, py = y2, z = .5, c = 0xffffff, gr = 220) => { for (let i = 0; i < n; i++) o.bit(k, px, py - 16, c, z, .7, Math.cos(i * 2.4) * v, Math.sin(i * 2.4) * v * .6 - 70, gr); };
  switch (e.id) {
    case 'coupdesoleil': o.ring(x2, y2, r, SOLEIL, .5, 9); dit(auHasard(['Bronzez !', 'Il fait beau, non ?', 'Plein sud !']), 'pwO'); break;
    case 'midi': o.secoue(.5); o.fx(.7, (g, k) => { const l = r * (1 - (1 - k) ** 3), al = 1 - k * k; for (let i = 0; i < 16; i++) { const q = i * .3927, w = .09; g.moveTo(x + Math.cos(q) * l * .25, y + Math.sin(q) * l * .2).lineTo(x + Math.cos(q - w) * l, y + Math.sin(q - w) * l * .8).lineTo(x + Math.cos(q + w) * l, y + Math.sin(q + w) * l * .8).closePath(); } g.fill({ color: i2(k), alpha: .7 * al }); g.circle(x, y, l * .4).fill({ color: 0xfff6d0, alpha: .6 * al }); }, true); o.ring(x, y, r, GOLD, .6, 14); dit('MIDI !', 'pwO', x, y, 38, 1.2); break;
    case 'creme': o.ring(x, y, r, 0xfff0c8, .7, 12); gerbe('goutte', 12, 150, x, y, .5, 0xfff6dc); dit(auHasard(['Tartinez !', 'Derrière les oreilles !', 'Les épaules aussi !']), 'pwO'); break;
    case 'croissant': o.fx(.3, (g, k) => lune(g, x + Math.cos(a) * 26, y - 16 + Math.sin(a) * 26, 26 * (1 + k * .5), a + Math.PI, LUNE, 1 - k)); dit(auHasard(['Zzz… swiiish.', 'Rrrh… pfff…']), 'pwK', x, y, 21); break;
    case 'maree': o.secoue(.5); o.fx(.75, (g, k) => { const e2 = 1 - (1 - k) ** 2, R = r * e2, al = 1 - k ** 3; for (let q = 0; q < 3; q++) { const R2 = R * (1 - q * .17); if (R2 < 8) continue; const n = 26; for (let i = 0; i <= n; i++) { const b = i / n * 6.283, w = R2 + Math.sin(b * 9 + k * 9 + q) * 7, px = x + Math.cos(b) * w, py = y + Math.sin(b) * w * .8; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke({ color: [ECUME, MER, 0x2f6fae][q], width: [11, 20, 13][q] * (1 - k * .4), alpha: al, join: 'round' }); } }, true); gerbe('goutte', 14, 230, x, y, .5, 0x9fd8f0); dit(auHasard(['Splaaash !', '(bruit de mer)']), 'pwK'); break;
    case 'facecachee': dit('Chut…', 'pwK', x, y, 20); break;
    case 'piste': o.ring(x2, y2, r, GOLD, .6, 8); dit(auHasard(['Hue !', 'À droite ! L’autre droite !', 'Un tour gratuit !']), 'pwO'); break;
    case 'joute': o.secoue(.6); o.fx(.42, (g, k) => { for (const [c, w] of [[INK, 34], [CREAM, 26], [RED, 9]]) g.moveTo(x + (x2 - x) * k, y + (y2 - y) * k - 14).lineTo(x2, y2 - 14).stroke({ color: c, width: w * (1 - k), alpha: (1 - k) * .9, cap: 'round' }); }, true); for (let i = 0; i < 7; i++) o.bit('gemme', x + (x2 - x) * i / 7, y + (y2 - y) * i / 7, POUSSIERE, .45, .6, (Math.random() - .5) * 60, -50 - Math.random() * 40, 90); dit(auHasard(['En lice !', 'Tagada, tagada !', 'Chaaargez !']), 'pwR', x2, y2, 28); break;
    case 'enselle': o.secoue(.4); o.ring(x2, y2, r, GOLD, .5, 11); dit(auHasard(['EN SELLE !', 'Au galop !']), 'pwR', x2, y2, 32, 1.1); break;
    case 'semis': gerbe('navetin', 6, 120, x2, y2, .5); o.ring(x2, y2, r, LEAF, .6, 8); dit(auHasard(['Ça pousse !', 'Deux et deux !']), 'pwG'); break;
    case 'jacquerie': o.secoue(.5); o.ring(x, y, 90, RED, .5, 9); dit(auHasard(['PLUS D’IMPÔTS !', 'À LA FOURCHE !', 'ON EN A MARRE !']), 'pwR', x, y, 28, 1.2); break;
    case 'epouvantail': o.ring(x2, y2, r, PAILLE, .6, 9); dit(auHasard(['Bouh.', 'Belle-maman !']), 'pwO', x2, y2, 24); break;
    case 'autravail': o.secoue(.6); dit(auHasard(['AU TRAVAIL !', 'Et que ça saute !']), 'pwR', x, y, 26); o.ring(x2, y2, r, GOLD, .5, 11); o.fx(.4, (g, k) => { g.star(x2, y2 - 20, 9, 46 * (.5 + k), 18, k * 2).fill({ color: GOLD, alpha: 1 - k }).stroke({ color: INK, width: 3, alpha: 1 - k }); }); break;
    case 'plusvite': dit(auHasard(['PLUS VITE !', 'Le chrono tourne !', 'Allons, allons !']), 'pwR', x, y, 26); break;
    case 'protegezmoi': o.ring(x2, y2, 110, BLUE, .6, 11); dit(auHasard(['PROTÉGEZ-MOI !', 'Pas le visage !']), 'pwR', x, y, 26); break;
    case 'poudre': o.fx(.6, (g, k) => { const R = r * (1 - (1 - k) ** 3); for (let i = 0; i < 18; i++) { const q = i * .349, d = R * (.55 + (i % 3) * .2); g.circle(x2 + Math.cos(q) * d, y2 - 10 + Math.sin(q) * d * .8 - k * 16, 17 * (1 - k * .5)).fill({ color: [0xf0c8f0, 0xc8e8f8, 0xfff0b8][i % 3], alpha: .8 * (1 - k) }); } }); gerbe('etincelle', 9, 170, x2, y2, .5); dit(auHasard(['Perlimpinpin !', 'Coin !', 'Hop, des lapins !']), 'pwO', x2, y2, 26); break;
    case 'missiles': o.ring(x, y, 50, CIEL, .4, 7); dit(auHasard(['Piou piou piou !', 'Allez, trouvez !']), 'pwK'); break;
    case 'contretemps': o.ring(x, y, r, CIEL, .8, 10); dit(auHasard(['Tac… tic…', 'Une minute !', 'Rien ne presse.']), 'pwK', x, y, 26, 1.2); break;
    case 'baguette': dit(auHasard(['Bon appétit.', 'Encore tiède.']), 'pwO', x, y, 20); break;
    case 'debout': dit('Debout, toi.', 'pwO', x, y, 24, 1.1); break;
    case 'sieste': o.ring(x2, y2, r, 0xb9c6f0, .9, 10); dit(auHasard(['Chuuut…', 'Cinq minutes…', 'Tout le monde au lit.']), 'pwK', x2, y2, 26, 1.3); break;
    case 'enclume': dit(auHasard(['Attention dessous !', 'Je l’ai trouvée !']), 'pwO'); break;
    case 'videgrenier': o.secoue(.3); dit(auHasard(['Tout doit partir !', 'Un euro ! Un euro !', 'Et ça ! Et ça !']), 'pwO', x, y, 25, 1.1); break;
    case 'caservir': { const n = r < 2 ? 0 : r < 3 ? 1 : 2; dit(['Une soupe !', 'Un couvercle !', 'Oh. Une bombe.'][n], ['pwG', 'pwK', 'pwR'][n], x, y, 24, 1.1); if (n < 2) o.ring(x, y, 95, n ? BLUE : LEAF, .6, 9); break; }
    case 'grincement': o.fx(.8, (g, k) => { for (let q = 0; q < 4; q++) { const R = r * Math.min(1, k * 1.3 + q * .1 - .1); if (R < 10) continue; const al = (1 - k) * (1 - q * .15); for (let i = 0; i <= 44; i++) { const b = i / 44 * 6.283, w = R + (i % 2 ? 6 : -6), px = x + Math.cos(b) * w, py = y - 8 + Math.sin(b) * w * .8; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke({ color: q % 2 ? CREAM : 0xc98b50, width: 5, alpha: al, join: 'round' }); } }, true); dit(auHasard(['Criiiiiiic…', 'Gniiiiiiiic !']), 'pwR', x, y, 30, 1.3); break;
    case 'battantes': o.secoue(.6); o.fx(.42, (g, k) => { const q = 1 - (1 - Math.min(1, k * 2.4)) ** 2, al = k > .6 ? (1 - k) / .4 : 1; for (const s of [-1, 1]) { const b = 1.5 - q * 1.75, X = x + s * 22, L = r * .86, dx = s * Math.cos(b) * L, dy = -Math.sin(b) * L * .5; g.poly([X, y - 62, X + dx, y - 62 + dy, X + dx, y + dy, X, y]).fill({ color: 0xb0713c, alpha: al }).stroke({ color: INK, width: 4, alpha: al }); g.circle(X + dx * .82, y - 30 + dy * .82, 4).fill({ color: GOLD, alpha: al }).stroke({ color: INK, width: 1.6, alpha: al }); } }); o.ring(x, y, r, 0xc98b50, .45, 11); dit(auHasard(['Bam ! Bam !', 'PAF ! Et PAF !']), 'pwR', x, y, 30); break;
    case 'rangement': dit(auHasard(['Au placard !', 'Entrez donc !', 'Gloups.']), 'pwO', x, y, 25); o.fx(.3, (g, k) => { for (let i = 0; i < 10; i++) { const q = i * .628, d = 90 * (1 - k); g.moveTo(x + Math.cos(q) * d, y - 24 + Math.sin(q) * d * .8).lineTo(x + Math.cos(q) * (d + 26 * (1 - k)), y - 24 + Math.sin(q) * (d + 26 * (1 - k)) * .8); } g.stroke({ color: CREAM, width: 4, alpha: .9, cap: 'round' }); }); break;
    case 'sandales': dit(auHasard(['Tatatatata !', 'Tends l’autre joue !']), 'pwR', x2, y2, 26, 1.2); break;
    case 'retourne': o.secoue(.5); balaiFx(o, x, y - 14, 52, a, 1.5, CREAM); dit(auHasard(['Va en paix !', 'STRIKE !', 'Partage !']), 'pwR', x, y, 27); break;
    case 'equilibre': o.ring(x, y, r, 0x7de0c0, .5, 8); dit(auHasard(['Ommm.', 'Respire.', 'Je suis le roseau.']), 'pwK'); break;
    default: return false;
  }
  return true;
}
const i2 = (k: number) => k < .4 ? 0xfff0a8 : SOLEIL;
const balaiFx = (o: Outils, x: number, y: number, r: number, a: number, w: number, c: number, d = .26) => o.fx(d, (g, k) => balai(g, x, y, r * (.85 + k * .3), a - w * .6 + k * w * 1.2, w * .6, c, 1 - k));

/** Coups de base et petits moments. Rend faux si ce n'est pas d'ici. */
export function petitC(o: Outils, k: string, x: number, y: number, p: number): boolean {
  const pluie = (b: string, n: number, v: number, z = .5, c = 0xffffff, haut = 24, gr = 220) => { for (let i = 0; i < n; i++) o.bit(b, x, y - haut, c, z, .75, Math.cos(i * 6.283 / n) * v, Math.sin(i * 6.283 / n) * v * .7 - 60, gr); }, onde = (c: number, w = 13) => { o.ring(x, y, p, c, .6, w); o.ring(x, y, p * .6, CREAM, .45, w * .6); };
  switch (k) {
    // coups de près
    case 'coupdepied': { const a = p / 100; o.fx(.14, (g, q) => { balai(g, x, y, 26 + q * 8, a, .7, CREAM, 1 - q, .5); g.star(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 5, 9 * (1 - q * .5), 4, q * 3).fill({ color: GOLD, alpha: 1 - q }); }); break; }
    case 'fourche': { const a = p / 100, C = Math.cos(a), S = Math.sin(a); o.fx(.18, (g, q) => { const l = 34 * Math.min(1, q * 3); for (const [c, w] of [[INK, 6.5], [ACIER, 3]]) for (const n of [-9, 0, 9]) g.moveTo(x - C * 26 - S * n, y - S * 26 + C * n).lineTo(x - C * 26 - S * n + C * l, y - S * 26 + C * n + S * l).stroke({ color: c, width: w, alpha: 1 - q * .6, cap: 'round' }); }); break; }
    case 'portiere': { const a = p / 100; o.fx(.22, (g, q) => { const b = a - 1.1 + 2.2 * Math.min(1, q * 1.8), X = x - Math.cos(a) * 34, Y = y - Math.sin(a) * 34, ex = X + Math.cos(b) * 58, ey = Y + Math.sin(b) * 44; g.poly([X, Y - 30, ex, ey - 30, ex, ey + 16, X, Y + 16]).fill({ color: 0xb0713c, alpha: 1 - q * .5 }).stroke({ color: INK, width: 3, alpha: 1 - q * .4 }); }); break; }
    case 'epeesire': balaiFx(o, x, y, 34, p / 100, 1, ACIER, .2); break;
    case 'sabots': { const a = p / 100; o.fx(.26, (g, q) => { for (const s of [-1, 1]) { const px = x - Math.sin(a) * s * 8, py = y + Math.cos(a) * s * 8; arc(g, px, py, 7 + q * 9, a - 2.2, a + 2.2).stroke({ color: s > 0 ? GOLD : CREAM, width: 4 * (1 - q), alpha: 1 - q }); } }); if (Math.random() < .5) o.bit('gemme', x, y + 10, POUSSIERE, .36, .45, (Math.random() - .5) * 70, -40, 60); break; }
    case 'sandale': o.bit('sandalette', x, y, 0xffffff, .5, .24, (Math.random() - .5) * 120, (Math.random() - .5) * 90, 0); o.fx(.14, (g, q) => { g.star(x, y, 6, 15 * (1 + q * .4), 6, q * 2).fill({ color: q < .5 ? CREAM : GOLD, alpha: 1 - q }).stroke({ color: INK, width: 1.8, alpha: 1 - q }); }); break;
    // soleil et lune
    case 'midi': o.secoue(.3); o.ring(x, y, 110, SOLEIL, .8, 12); pluie('rayonsoleil', 8, 170, .42, 0xffffff, 40, 0); o.pop(x, y - 118, 'Midi !', 'pwO', 30, 1.3, 22); break;
    case 'couche': o.ring(x, y, 40, FEU, .5, 5); break;
    case 'pleine': o.ring(x, y, 60, CREAM, .7, 8); o.fx(.9, (g, q) => { g.circle(x, y - 96 - q * 10, 15).fill({ color: CREAM, alpha: 1 - q * q }).stroke({ color: INK, width: 2.4, alpha: 1 - q * q }); }); break;
    case 'croissante': o.ring(x, y, 60, LUNE, .7, 7); o.fx(.9, (g, q) => lune(g, x, y - 96 - q * 10, 15, -.4, LUNE, 1 - q * q)); break;
    case 'rosee': if (Math.random() < .5) o.bit('goutte', x + (Math.random() - .5) * 26, y - 60, 0xdff0ff, .34, .5, 0, 40, 60); break;
    case 'cache': o.fx(.4, (g, q) => { for (let i = 0; i < 8; i++) { const a = i * .785; g.circle(x + Math.cos(a) * q * 40, y - 28 + Math.sin(a) * q * 32, 13 * (1 - q)).fill({ color: NUIT, alpha: .8 * (1 - q) }); } }); break;
    case 'reparait': o.ring(x, y, 46, LUNE, .5, 7); pluie('gemme', 6, 90, .36, LUNE); break;
    // le galop, les navets
    case 'pousse': o.ring(x, y, 54, LEAF, .7, 8); for (let i = 0; i < 8; i++) o.bit('gemme', x, y, BOIS, .42, .6, (Math.random() - .5) * 150, -90 - Math.random() * 70, 360); o.pop(x, y - 84, auHasard(['Un navet !', 'Quel navet !', 'Il est mûr !']), 'pwG', 23, 1.4, 22); break;
    case 'croque': o.ring(x, y, p > 1 ? 84 : 34, LEAF, .55, p > 1 ? 10 : 6); pluie('navetin', p > 1 ? 7 : 3, p > 1 ? 130 : 70, p > 1 ? .5 : .32); if (p > 1 || Math.random() < .3) o.pop(x, y - 50, p > 1 ? 'Croc, croc, croc !' : 'Croc !', 'pwG', p > 1 ? 26 : 17, .9, 20); break;
    case 'navetchute': o.bit('navetin', x, y, 0xffffff, .5, .7, 40, -170, 420); o.pop(x, y - 46, auHasard(['Oups !', 'Zwip !']), 'pwK', 17, .7, 18); break;
    // le roi et son chevalier
    case 'ordre': o.fx(.45, (g, q) => { for (let i = 0; i < 3; i++) { const R = 20 + q * 34 + i * 12; arc(g, x + 14, y - 44, R, -.55, .45).stroke({ color: i % 2 ? GOLD : INK, width: 5 * (1 - q), alpha: 1 - q, cap: 'round' }); } }); break;
    case 'merci': o.pop(x, y - 104, 'Presque merci.', 'pwG', 20, 1.4, 20); break;
    case 'saute': o.fx(.35, (g, q) => { g.ellipse(x, y, 26 * (1 + q), 11 * (1 + q)).stroke({ color: CREAM, width: 6 * (1 - q), alpha: 1 - q }); }, true); o.pop(x, y - 60, 'Hhhmpf !', 'pwK', 17, .7, 24); break;
    case 'soupir': o.pop(x, y - 64, auHasard(['Pfff.', 'Je m’assois.', 'Deux minutes, sire.', 'Mon dos…']), 'pwK', 20, 1.6, 18); break;
    case 'repart': o.pop(x, y - 64, auHasard(['Bon.', 'J’y vais, j’y vais.', 'Déjà ?', '*soupir*']), 'pwK', 19, 1.4, 18); break;
    case 'souffle': if (Math.random() < .6) o.pop(x, y - 60, 'Hhh… hhh…', 'pwK', 17, 1, 16); break;
    // runes, pain, sommeil
    case 'rune': o.ring(x, y, p > 2 ? 70 : 34, CIEL, .5, p > 2 ? 10 : 5); pluie('etincelle', p > 2 ? 8 : 3, p > 2 ? 150 : 70, .36, 0xffffff, 50, 40); if (p > 2) o.pop(x, y - 104, auHasard(['Encore !', 'Et de deux !', 'Bis !']), 'pwO', 25, 1.1, 22); break;
    case 'pain': o.ring(x, y, 36, LEAF, .5, 6); o.bit('painvole', x, y - 96, 0xffffff, .8, .5, 0, 110, 60); o.pop(x, y - 72, auHasard(['Paf.', 'Miam !', 'Croustillant.']), 'pwG', 19, .9, 18); break;
    case 'debout': o.ring(x, y, 78, ROSE, .7, 10); pluie('pollen', 10, 150, .6, 0xffffff, 40, 60); break;
    // le sac, l'armoire
    case 'sac': o.bit(['chope', 'godasse', 'buste', 'commode'][p % 4], x - 12, y - 118, 0xffffff, .66, .55, 0, 90, 80); o.pop(x, y - 108, p >= 20 ? 'Sac plein !' : `Sac : ${p}`, 'pwO', 19, 1.2, 20); break;
    case 'jette': o.ring(x, y, 40, POUSSIERE, .3, 6); break;
    case 'enclumetombe': chute(o, 'enclume', x, y, p, 0, .92); window.setTimeout(() => { o.secoue(.7); o.pop(x, y - 60, 'CLONG !', 'pwR', 32, 1, 22); }, 610); break;
    case 'bombetombe': chute(o, 'bombesac', x, y, p, 40, .8); window.setTimeout(() => { o.secoue(.9); o.ring(x, y, p, 0xe8602c, .5, 15); o.ring(x, y, p * .6, GOLD, .4, 9); pluie('gemme', 10, 220, .5, 0xffa040, 16, 260); o.pop(x, y - 50, 'BADABOUM !', 'pwR', 30, 1, 22); }, 610); break;
    case 'range': o.secoue(.3); o.ring(x, y, 60, 0x7de0c0, .6, 9); o.pop(x, y - 112, auHasard(['Allez, dedans !', 'Au chaud !', 'Rangé !']), 'pwG', 24, 1.4, 22); break;
    case 'sort': o.ring(x, y, 54, LEAF, .6, 8); pluie('cintrevole', 4, 110, .5); o.pop(x, y - 70, auHasard(['Merci. Ça sent la naphtaline.', 'De l’air !', 'Il fait noir, là-dedans.']), 'pwG', 19, 1.5, 20); break;
    case 'pret': o.fx(.6, (g, q) => { g.star(x, y - 60, 4, 26 * (1 - q), 7, q).fill({ color: 0x7de0c0, alpha: 1 - q }).stroke({ color: INK, width: 1.8, alpha: 1 - q }); }); break;
    case 'recrache': { const a = p / 100; o.secoue(.5); balaiFx(o, x, y - 20, 60, a, 1.2, 0xc98b50, .3); for (let i = 0; i < 6; i++) o.bit('cintrevole', x, y - 24, 0xffffff, .5, .6, Math.cos(a + (i - 2.5) * .16) * 330, Math.sin(a + (i - 2.5) * .16) * 330, 0); o.pop(x, y - 100, auHasard(['Pteuh !', 'Livraison !', 'Plié, repassé !']), 'pwR', 26, 1.1, 22); break; }
    // le moine
    case 'esquive': o.fx(.24, (g, q) => { for (const s of [-1, 1]) g.ellipse(x + s * (14 + q * 26), y - 28, 10 * (1 - q * .5), 26).fill({ color: CREAM, alpha: .5 * (1 - q) }); }); o.pop(x, y - 66, auHasard(['Hop !', 'Raté.', 'À toi !']), 'pwG', 18, .6, 18); break;
    case 'quille': o.fx(.24, (g, q) => { g.star(x, y - 16, 7, 26 * (.6 + q * .6), 10, q * 2).fill({ color: GOLD, alpha: 1 - q }).stroke({ color: INK, width: 2.4, alpha: 1 - q }); }); if (Math.random() < .35) o.pop(x, y - 52, auHasard(['Poc !', 'Quille !']), 'pwR', 18, .7, 20); break;
    // formes ultimes
    case 'u-soleil': o.ring(x, y, p, SOLEIL, .5, 12); break;
    case 'u-lune': o.secoue(.3); o.fx(.9, (g, q) => { const e = Math.min(1, q * 3), al = q > .55 ? (1 - q) / .45 : 1; g.ellipse(x, y, p * e, p * .8 * e).fill({ color: 0x14122e, alpha: .55 * al }).stroke({ color: LUNE, width: 7, alpha: al }); }, true); for (let i = 0; i < 9; i++) o.bit('gemme', x + Math.cos(i * .7) * p * .7, y + Math.sin(i * .7) * p * .5, LUNE, .4, .8, 0, -40, 0); o.pop(x, y - 122, 'Rrrrrh… pschhh…', 'pwK', 25, 1.2, 20); break;
    case 'u-cavalier': o.secoue(.6); onde(GOLD); for (let i = 0; i < 9; i++) o.bit('gemme', x, y, POUSSIERE, .5, .6, Math.cos(i * .7) * 200, Math.sin(i * .7) * 140 - 40, 160); o.pop(x, y - 122, auHasard(['Hiiiii !', 'Catacloc !']), 'pwR', 30, .9, 22); break;
    case 'u-paysan': o.ring(x, y, 80, RED, .5, 9); o.pop(x, y - 122, auHasard(['Avec nous !', 'La bastille ! Laquelle ?', 'Citoyens !']), 'pwR', 25, 1.1, 22); break;
    case 'u-roi': o.secoue(.5); o.fx(.5, (g, q) => { const a = q * 9; for (const s of [0, 3.14]) balai(g, x, y - 16, p * .82, a + s, .8, 0xffe08a, 1 - q, .2); }); o.ring(x, y, p, GOLD, .5, 12); o.pop(x, y - 84, auHasard(['Wouuuh !', 'J’ai le tournis !']), 'pwO', 24, .9, 20); break;
    case 'u-arcaniste': o.ring(x, y, p, CIEL, .5, 8); break;
    case 'u-fee': onde(ROSE, 10); pluie('pollen', 12, 190, .7, 0xffffff, 30, 40); break;
    case 'u-porteur': chute(o, 'piano', x, y, p, -40, .86); window.setTimeout(() => { o.secoue(1); pluie('note', 9, 220, .6, 0xffffff, 30, 180); o.pop(x, y - 60, auHasard(['PLONNNG !', 'Do dièse !', 'BLAAAM !']), 'pwR', 32, 1.1, 22); }, 610); break;
    case 'u-armoire': o.secoue(.6); onde(0xe6b23e); pluie('cintrevole', 9, 230, .6); o.pop(x, y - 134, 'CLAC, CLAC !', 'pwR', 32, 1, 22); break;
    case 'u-tatane': o.secoue(.6); o.fx(.4, (g, q) => balai(g, x, y - 12, p, -1.6 + q * 7, 1.3, CREAM, 1 - q, .3)); o.ring(x, y, p, FEU, .5, 12); o.pop(x, y - 122, auHasard(['TIENS !', 'AMEN !', 'EN PAIX !']), 'pwR', 32, .9, 22); break;
    default: return false;
  }
  return true;
}
