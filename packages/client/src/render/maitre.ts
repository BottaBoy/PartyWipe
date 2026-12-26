// Effets du Maître du Donjon : son dé qui roule, son paravent qui claque, les dés qui pleuvent, le règlement qui tombe.
import type { Graphics } from 'pixi.js';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, ROSE = 0xe0705a, GOLD = 0xf2c54b, VIOLET = 0x6b3fa0;
/** Un dé à vingt faces, tourné de `a` */
function de(g: Graphics, x: number, y: number, r: number, a: number, al = 1, c = RED, c2 = ROSE): void {
  const p = (n: number, i: number, q: number): [number, number] => { const e = a + i / n * 6.283; return [x + Math.sin(e) * q, y - Math.cos(e) * q]; }, H = [0, 1, 2, 3, 4, 5].map((i) => p(6, i, r)), T = [0, 1, 2].map((i) => p(3, i, r * .56));
  g.poly(H.flat()).fill({ color: c, alpha: al }).stroke({ color: INK, width: Math.max(2.4, r * .16), alpha: al, join: 'round' }); g.poly(T.flat()).fill({ color: c2, alpha: al }).stroke({ color: INK, width: Math.max(1.4, r * .08), alpha: al });
  for (const [i, j] of [[0, 0], [0, 1], [0, 5], [1, 1], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5]]) g.moveTo(...T[i]).lineTo(...H[j]); g.stroke({ color: INK, width: Math.max(1.4, r * .08), alpha: al });
}
export function petitMaitre(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'de': { // il roule par terre devant le paravent pendant une seconde, puis montre son chiffre : vert, il va tomber ; rouge, il a fait 20
      let dit = false; const c = p === 1 ? 0x4f8a2e : p === 20 ? 0xc5341f : 0xe6d3a0, c2 = p === 1 ? 0x8cc152 : p === 20 ? 0xff8a3c : CREAM;
      o.fx(1.9, (g, q) => { const u = Math.min(1, q / .53), h = Math.abs(Math.cos(u * 7.85)) * 78 * (1 - u) ** .7, px = x + 74 * (1 - u), py = y + 12 - h, fin = q > .9 ? (1 - q) / .1 : 1, r = 27 + (u >= 1 ? Math.max(0, 1 - (q - .53) * 9) * 9 : 0); de(g, px, py, r, (1 - u) ** 1.6 * 17, fin, c, c2); if (u >= 1 && !dit) { dit = true; o.pop(px, py + 1, String(p), p === 1 ? 'pwG' : p === 20 ? 'pwR' : 'pwK', p === 20 ? 50 : 42, 1.05, 3); if (p === 20) { o.secoue(.6); o.ring(x, y, 120, RED, .5, 10); } if (p === 1) o.ring(x, y, 90, 0x8cc152, .6, 9); } }); break; }
    case 'paravent': o.secoue(.35); o.ring(x, y, 84, VIOLET, .5, 10); o.ring(x, y, 54, GOLD, .4, 6); o.pop(x, y - 150, 'Clac !', 'pwK', 26, .9, 22); for (let i = 0; i < 8; i++) o.bit('gemme', x + (i - 3.5) * 20, y - 4, 0xe8d3a0, .3, .5, (i - 3.5) * 26, -50 - i % 3 * 24, 260); break;
    case 'dechute': { const d = p / 100, r = 15, s = (x * 7 + y * 3) % 6; o.fx(d, (g, q) => { const e = q * q; de(g, x + (1 - e) * 40, y - 12 - (1 - e) * 330, r, s + q * 13); }); o.fx(d + .45, (g, q) => { const u = (q * (d + .45) - d) / .45; if (u > 0) de(g, x + u * 22, y - 12 - Math.sin(u * 3.14) * 20, r * (1 - u * .4), s + 13 + u * 5, 1 - u); }); break; }
    case 'reglement': o.secoue(.8); o.pop(x, y - 74, 'Page 47 !', 'pwR', 27, 1.1, 22); o.fx(.6, (g, q) => { const u = Math.min(1, q * 4), h = (1 - u) * 90, al = q > .7 ? (1 - q) / .3 : 1, w = 64, H = 46; g.poly([x - w, y - H - h, x + w, y - H - h, x + w, y + H - h, x - w, y + H - h]).fill({ color: VIOLET, alpha: al }).stroke({ color: INK, width: 6, alpha: al, join: 'round' }); g.rect(x - w + 8, y - H + 8 - h, w * 2 - 16, H * 2 - 16).stroke({ color: GOLD, width: 3, alpha: al }); de(g, x, y - h, 22, 0, al); for (let i = 0; i < 10; i++) { const a = i * .628, r0 = 82 + q * 40; g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * .7).lineTo(x + Math.cos(a) * (r0 + 22), y + Math.sin(a) * (r0 + 22) * .7).stroke({ color: CREAM, width: 5 * (1 - q), alpha: 1 - q, cap: 'round' }); } }); break;
    default: return false;
  }
  return true;
}
