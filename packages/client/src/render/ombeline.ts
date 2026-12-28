// Ombeline Portée à l'écran : son ombre qui s'allonge, les ombres chinoises, la jauge, et ceux qui n'y voient plus rien.
import type { Graphics } from 'pixi.js';
import type { Snap } from '@pw/engine';
import type { Pose } from './renfort';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, GOLD = 0xf2c54b, OMBRE = 0x3e3270, CLAIR = 0x8b7bc8, JAUNE = 0xffe05c;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];
type Z = Snap['z'][number];

/** Son ombre s'étire au sol, avec ses deux cornes et ses yeux au bout */
export function zoneO(g: Graphics, haut: Graphics, z: Z, t: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z; if (k !== 'longueombre' && k !== 'chinoise') return false; if (k === 'chinoise') { g.ellipse(x, y + 12, r * .9, r * .3).fill({ color: INK, alpha: .22 }); return true; }
  const p = calme ? 1 : 1 - (1 - Math.min(1, u * 4)) ** 3, al = u > .72 ? (1 - u) / .28 : 1, C = Math.cos(a), S = Math.sin(a), P = (l: number, q: number): [number, number] => [x + C * l * r * p - S * q * w, y + S * l * r * p + C * q * w], o = calme ? 0 : Math.sin(t * 9 + id) * .08;
  g.moveTo(...P(0, -.35)).quadraticCurveTo(...P(.4, -.6 + o), ...P(.78, -.95)).lineTo(...P(1.02, -1.5)).lineTo(...P(.98, -.62)).quadraticCurveTo(...P(1.08, 0), ...P(.98, .62)).lineTo(...P(1.02, 1.5)).lineTo(...P(.78, .95)).quadraticCurveTo(...P(.4, .6 - o), ...P(0, .35)).closePath().fill({ color: OMBRE, alpha: .86 * al }).stroke({ color: CLAIR, width: 4, alpha: al, join: 'round' });
  for (const q of [-.42, .42]) { const [ex, ey] = P(.88, q); haut.circle(ex, ey, w * .2).fill({ color: JAUNE, alpha: al }).stroke({ color: INK, width: 2.4, alpha: al }); haut.circle(ex + C * 2.4, ey + S * 2.4, w * .08).fill({ color: INK, alpha: al }); } return true;
}
/** Les zones qui glissent d'un instantané à l'autre */
export const LISSE_O = new Set(['chinoise']);
/** Le loup, le lapin, la main */
export function posesO(z: Z, t: number, calme: boolean): Pose[] {
  const [id, k, x, y, r, a, w, u] = z; if (k !== 'chinoise') return []; const g = Math.cos(a) < 0, T = calme ? 0 : t * 14 + id, al = Math.max(0, Math.min(1, u * 12, (1 - u) / .15)); let q = g ? Math.PI - a : a; q = Math.atan2(Math.sin(q), Math.cos(q)) * .55;
  return [{ k: ['ombreloup', 'ombrelapin', 'ombremain'][w] ?? 'ombreloup', x, y, dy: 6 - Math.abs(Math.sin(T)) * (w === 1 ? 20 : 8), rot: (g ? -q : q) + Math.sin(T) * .07, al, z: r / 62, face: g ? -1 : 1 }];
}
/** La traîne : une flaque de nuit autour de ses pieds, avec des yeux dedans */
export function auraO(g: Graphics, haut: Graphics, id: string, n: number, x: number, y: number, t: number, calme: boolean): boolean {
  if (id !== 'traine') return false; const r = 54 + 5 * n, T = calme ? 0 : t, m = 15; for (let i = 0; i <= m; i++) { const q = i / m * 6.283, d = r * (.94 + Math.sin(q * 5 + T * 1.6) * .07), px = x + Math.cos(q) * d, py = y + Math.sin(q) * d * .6; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath().fill({ color: OMBRE, alpha: .42 }).stroke({ color: CLAIR, width: 2.6, alpha: .8 });
  for (let i = 0; i < 3; i++) { const q = i * 2.094 + T * .35, px = x + Math.cos(q) * r * .74, py = y + Math.sin(q) * r * .44, f = calme ? 1 : Math.sin(T * 1.7 + i * 2) > .92 ? .15 : 1; for (const s of [-5, 5]) (Math.sin(q) > .3 ? haut : g).ellipse(px + s, py, 3.6, 4 * f).fill(JAUNE).stroke({ color: INK, width: 1.4 }); } return true;
}
/** Jauge : deux petites ombres, puis un œil ouvert quand la sienne va frapper */
export function jaugeO2(g: Graphics, id: string, v: number, x: number, y: number, t: number): boolean {
  if (id !== 'ombeline') return false; const cx = x + 28, cy = y + 6, b = v ? Math.sin(t * 7) * .8 : 0; g.ellipse(cx, cy, 9.5 + b, 7.5 + b).fill(v ? JAUNE : 0x6a5a48).stroke({ color: INK, width: 2.6 }); if (v) g.circle(cx, cy, 3.4).fill(INK); else g.moveTo(cx - 6, cy).quadraticCurveTo(cx, cy + 4.5, cx + 6, cy).stroke({ color: CREAM, width: 2.2, cap: 'round' }); return true;
}
/** Il n'y voit plus rien : un bout de nuit sur les yeux, et un point d'interrogation */
export function perduO(high: Graphics, x: number, y: number, h: number, t: number): void { const py = y - h * .62, q = Math.sin(t * 5) * 2; for (let i = 0; i < 4; i++) high.circle(x - 12 + i * 8, py + (i % 2 ? -2 : 2), 7.5); high.fill({ color: OMBRE, alpha: .92 }).stroke({ color: INK, width: 1.6 }); const X = x + 2 + q, Y = y - h - 16; for (const [c, w] of [[INK, 7], [CREAM, 3.2]]) high.moveTo(X - 5, Y - 7).bezierCurveTo(X - 5, Y - 15, X + 7, Y - 15, X + 6, Y - 7).quadraticCurveTo(X + 5, Y - 3, X, Y).stroke({ color: c, width: w, cap: 'round', join: 'round' }); high.circle(X, Y + 6, 2.6).fill(CREAM).stroke({ color: INK, width: 1.6 }); }

interface Coup { id: string; x: number; y: number; x2: number; y2: number; r: number }
export function coupO(o: Outils, e: Coup): boolean {
  const { x, y, r } = e; switch (e.id) {
    case 'ombreportee': o.secoue(.35); o.pop(x, y - 78, auHasard(['Bouh.', 'Il se fait tard.', 'Restez là.']), 'pwK', 26, 1, 24); return true;
    case 'extinction': o.secoue(.3); o.fx(.75, (g, k) => { const R = r * (1 - (1 - k) ** 3), al = 1 - k * k; g.circle(x, y, R).fill({ color: OMBRE, alpha: .62 * al }).stroke({ color: CLAIR, width: 12 * (1 - k) + 2, alpha: al }); g.circle(x, y, R * .55).fill({ color: 0x241c48, alpha: .5 * al }); }, true); o.pop(x, y - 82, auHasard(['Clic.', 'Bonne nuit.', 'Qui a éteint ?']), 'pwK', 30, 1.1, 26); return true;
    case 'chinoises': o.fx(.35, (g, k) => { g.moveTo(x, y - 34); const a = Math.atan2(e.y2 - y, e.x2 - x), l = r * 2.6 * (.4 + k); g.arc(x, y - 34, l, a - .62, a + .62).closePath().fill({ color: 0xffe9a0, alpha: .4 * (1 - k) }); }, true); o.pop(x, y - 80, auHasard(['Le loup !', 'Regardez la main !', 'Et le lapin !']), 'pwO', 24, 1, 24); return true;
    default: return false;
  }
}
/** Son ombre passe derrière quelqu'un et tape ; à minuit pile, celles des autres aussi */
export function petitO(o: Outils, k: string, x: number, y: number, p: number): boolean {
  if (k === 'u-ombeline') { o.ring(x, y, p, CLAIR, .6, 13); o.ring(x, y, p * .6, GOLD, .45, 7); if (Math.random() < .5) o.pop(x, y - 118, auHasard(['Minuit !', 'Toutes ensemble !', 'Derrière vous !']), 'pwO', 24, 1, 24); return true; }
  if (k !== 'doublure') return false; const s = Math.random() < .5 ? -1 : 1;
  o.fx(.34, (g, q) => { const al = 1 - q * q, X = x - s * (26 - q * 34), Y = y - 24 - Math.sin(q * 3.14) * 12; g.moveTo(X - 15, Y + 20).quadraticCurveTo(X - 19, Y - 12, X - 14, Y - 20).lineTo(X - 7, Y - 13).lineTo(X + 7, Y - 13).lineTo(X + 14, Y - 20).quadraticCurveTo(X + 19, Y - 12, X + 15, Y + 20).quadraticCurveTo(X, Y + 12, X - 15, Y + 20).fill({ color: OMBRE, alpha: .92 * al }).stroke({ color: CLAIR, width: 2.4, alpha: al }); for (const e of [-5.5, 5.5]) g.circle(X + e, Y - 4, 3.2).fill({ color: JAUNE, alpha: al });
    const a = s > 0 ? 0 : Math.PI; for (const d of [-9, 0, 9]) g.moveTo(X + Math.cos(a) * 16, Y + d).lineTo(X + Math.cos(a) * (16 + 26 * Math.min(1, q * 3)), Y + d - 5).stroke({ color: CREAM, width: 3.4, alpha: al, cap: 'round' }); }); if (Math.random() < .16) o.pop(x, y - 66, auHasard(['Dans le dos !', 'Coucou.', 'Derrière !']), 'pwK', 17, .8, 18); return true;
}
