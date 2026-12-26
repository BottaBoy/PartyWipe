// Effets des formes ultimes et des objets légendaires. Même partage que talents.ts et troupe.ts.
import type { Graphics } from 'pixi.js';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, LEAF = 0x9ccb5a, BLUE = 0x5f9be0, ACIER = 0xdce6f2, ROSE = 0xe8a0b8, OS = 0xf4e6c2, THE = 0x4f8f86;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

/** Rayons qui tournent au sol sous un héros transformé */
export function rayonsSol(g: Graphics, x: number, y: number, c: number, t: number, calme: boolean): void {
  const q = calme ? 0 : t * .55, n = 9; for (let i = 0; i < n; i++) { const a = q + i / n * 6.283, r = i % 2 ? 50 : 62, w = .17; g.moveTo(x, y).lineTo(x + Math.cos(a - w) * r, y + Math.sin(a - w) * r * .46).lineTo(x + Math.cos(a + w) * r, y + Math.sin(a + w) * r * .46).closePath(); }
  g.fill({ color: c, alpha: .55 }); g.ellipse(x, y, 34, 14).fill({ color: c, alpha: .5 }).stroke({ color: CREAM, width: 2.4, alpha: .8 });
}
/** Le moment où un héros se transforme : une gerbe de lumière, et tout recule */
export function transforme(o: Outils, x: number, y: number, c: number, mien: boolean): void {
  o.secoue(mien ? 1 : .5); o.ring(x, y, 190, c, .8, 16); o.ring(x, y, 130, CREAM, .6, 10); o.ring(x, y, 80, GOLD, .5, 8);
  o.fx(.9, (g, k) => { const al = k > .5 ? (1 - k) * 2 : 1, l = 60 + 190 * (1 - (1 - k) ** 3); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + k * .5, w = .075, i0 = l * .3 * k; g.moveTo(x + Math.cos(a) * i0, y - 34 + Math.sin(a) * i0).lineTo(x + Math.cos(a - w) * l, y - 34 + Math.sin(a - w) * l * .8).lineTo(x + Math.cos(a + w) * l, y - 34 + Math.sin(a + w) * l * .8).closePath(); } g.fill({ color: c, alpha: .8 * al }).stroke({ color: CREAM, width: 2, alpha: al }); });
  for (let i = 0; i < 16; i++) o.bit('gemme', x, y - 34, i % 2 ? c : CREAM, .55, .9, Math.cos(i * .393) * 230, Math.sin(i * .393) * 170 - 70, 220);
}
/** Quelque chose tombe du ciel en .62 s : l'ombre grandit, puis ça écrase. `de` : d'où ça vient, en travers */
export function chute(o: Outils, k: string, x: number, y: number, r: number, de: number, z: number): void {
  o.tombe(k, x, y, .62, de, z); o.fx(.62, (g, q) => { g.ellipse(x, y, r, r * .6).fill({ color: INK, alpha: .06 + .22 * q }).stroke({ color: CREAM, width: 3, alpha: .75 }); g.ellipse(x, y, r * q, r * .6 * q).stroke({ color: GOLD, width: 3, alpha: .9 }); }, true);
}
export function petitUltime(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'u-chevalier': o.ring(x, y, p, BLUE, .7, 12); o.ring(x, y, p * .7, CREAM, .5, 6); break;
    case 'u-pretre': o.ring(x, y, p, LEAF, .7, 9); for (let i = 0; i < 7; i++) o.bit('feuille', x, y - 20, 0xffffff, .5, .9, Math.cos(i * .9) * 150, Math.sin(i * .9) * 100 - 50, 90); break;
    case 'u-mage': chute(o, 'meteore', x, y, p, 170, .8); break;
    case 'u-paladine': chute(o, 'marteau', x, y, p, 0, .95); break;
    case 'u-bibliothecaire': chute(o, 'dico', x, y, p, -30, 1); break;
    case 'u-druide': o.ring(x, y, p, LEAF, .7, 9); o.fx(1, (g, q) => { const u = Math.min(1, q * 3.2), al = q > .7 ? (1 - q) / .3 : 1; for (const [c, w] of [[INK, 11], [0x8a5630, 6.5]]) for (let i = 0; i < 9; i++) { const a = i * .698, C = Math.cos(a), S = Math.sin(a) * .72, l = p * u * (i % 2 ? .78 : .96), n = i % 2 ? 15 : -15; g.moveTo(x + C * 20, y + S * 20).bezierCurveTo(x + C * l * .4 - S * n, y + S * l * .4 + C * n, x + C * l * .7 + S * n, y + S * l * .7 - C * n, x + C * l, y + S * l).stroke({ color: c, width: w * (1 - q * .3), alpha: al, cap: 'round' }); } }, true); break;
    case 'u-barde': o.ring(x, y, p, ROSE, .6, 13); o.ring(x, y, p * .62, GOLD, .5, 8); for (let i = 0; i < 6; i++) o.bit('note', x, y - 30, 0xffffff, .6, .75, Math.cos(i * 1.047) * 210, Math.sin(i * 1.047) * 150); o.pop(x, y - 122, auHasard(['Couac !', 'Pouêêêt !', 'Laaa !', 'Tous ensemble !']), 'pwO', 25, .9, 20); break;
    case 'u-canin': o.secoue(.5); o.ring(x, y, p, GOLD, .6, 14); o.ring(x, y, p * .6, CREAM, .45, 8); o.pop(x, y - 122, 'OUAF !', 'pwR', 38, 1, 22); break;
    case 'u-cuisiniere': o.ring(x, y, p, 0xe9a24a, .7, 10); o.pop(x, y - 118, auHasard(['Service !', 'Chaud devant !', 'À table !']), 'pwO', 26, 1.1, 22); break;
    case 'u-mime': o.ring(x, y, 46, CREAM, .4, 6); for (const s of [-1, 1]) o.bit('gemme', x + s * 20, y - 40, 0xffffff, .4, .45, s * 60, -40, 60); break;
    case 'roti': o.ring(x, y, 36, 0xe9a24a, .45, 6); o.pop(x, y - 46, 'À point !', 'pwO', 20, .9, 20); break;
    case 'os': o.ring(x, y, 40, OS, .5, 7); for (let i = 0; i < 6; i++) o.bit('gemme', x, y - 8, OS, .42, .5, (i - 2.5) * 46, -90 - i % 2 * 40, 320); break;
    case 'gerard': o.secoue(.9); o.ring(x, y, 120, OS, .8, 14); o.pop(x, y - 150, 'Gérard !', 'pwO', 40, 1.7, 26); for (let i = 0; i < 12; i++) o.bit('gemme', x, y - 10, OS, .5, .8, (i - 5.5) * 34, -130 - i % 3 * 50, 380); break;
    case 'paf': o.secoue(.3); o.ring(x, y, 58, OS, .35, 9); break;
    case 'samovar': o.fx(.5, (g, q) => { for (let i = 0; i < 3; i++) g.circle(x + (i - 1) * 11, y - 18 - q * 34 - i % 2 * 8, 7 + q * 7).fill({ color: CREAM, alpha: .8 * (1 - q) }).stroke({ color: THE, width: 2, alpha: .8 * (1 - q) }); }); o.bit('goutte', x, y - 34, 0xffffff, .5, .35, 0, 60, 200); break;
    default: return false;
  }
  return true;
}
/** Coup d'estoc du duelliste : une lame de lumière sur toute la ligne */
export function estoc(o: Outils, x: number, y: number, x2: number, y2: number): void {
  const a = Math.atan2(y2 - y, x2 - x), C = Math.cos(a), S = Math.sin(a), l = Math.hypot(x2 - x, y2 - y);
  o.fx(.26, (g, k) => { const u = Math.min(1, k * 3), al = 1 - k * k, w = 13 * (1 - k * .7), P = (d: number, e: number): [number, number] => [x + C * d - S * e, y + S * d + C * e], t = Math.max(0, k - .4) * l; g.poly([...P(t, 0), ...P(l * .55 * u, -w), ...P(l * u, 0), ...P(l * .55 * u, w)]).fill({ color: ACIER, alpha: al }).stroke({ color: INK, width: 3.6, alpha: al, join: 'round' }); g.moveTo(...P(t + 14, 0)).lineTo(...P(l * u * .92, 0)).stroke({ color: 0xffffff, width: 3.4 * (1 - k * .5), alpha: al, cap: 'round' }); if (u >= 1) g.star(...P(l, 0), 6, 18, 6, k * 5).fill({ color: CREAM, alpha: al }).stroke({ color: RED, width: 2.4, alpha: al }); });
}
