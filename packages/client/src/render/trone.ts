// Effets du trône givré : pics qui tombent, anneaux et rangées de glace, lichen, et tout ce qui craque chez le Roi Lichen.
import type { Graphics } from 'pixi.js';
import { rand, type Seeded, type Snap } from '@pw/engine';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GLACE = 0xb5dcee, CLAIR = 0xe4f4fb, BLEU = 0x4f86ae, LICHEN = 0xa9c24a, LICHEN2 = 0xd3de74, OCRE = 0xe3a53c;
/** Un pic qui sort du sol, base en (x, y) */
const croc = (g: Graphics, x: number, y: number, h: number, e: number, al = 1): void => { g.poly([x - e, y + 3, x - e * .3, y - h * .75, x + e * .1, y - h, x + e, y + 3]).fill({ color: GLACE, alpha: al }).stroke({ color: INK, width: 3, alpha: al, join: 'round' }); g.poly([x - e * .45, y, x - e * .1, y - h * .65, x + e * .1, y - h * .6, x, y]).fill({ color: CLAIR, alpha: al }); };
/** Un pic qui tombe, pointe en (x, y) */
const chute = (g: Graphics, x: number, y: number, s: number): void => { g.poly([x - 15 * s, y - 74 * s, x - 9 * s, y - 84 * s, x + 9 * s, y - 84 * s, x + 15 * s, y - 72 * s, x + 8 * s, y - 32 * s, x, y, x - 8 * s, y - 30 * s]).fill(GLACE).stroke({ color: INK, width: 4, join: 'round' }); g.poly([x - 5 * s, y - 76 * s, x + 4 * s, y - 78 * s, x + 4 * s, y - 36 * s, x, y - 12 * s, x - 4 * s, y - 34 * s]).fill(CLAIR); };

/** L'arène du roi : le dehors s'assombrit, une couronne de glace ferme le passage */
export function areneGel(g: Graphics, x: number, y: number, r: number, ph: number, t: number, calme: boolean): void {
  const al = ph === 2 ? .5 : 1; g.rect(x - 1500, y - 1500, 3000, 3000).fill({ color: 0x16203a, alpha: .55 * al }).circle(x, y, r).cut(); g.circle(x, y, r).fill({ color: 0x4f86ae, alpha: .13 * al }); g.circle(x, y, r - 15).stroke({ color: CLAIR, width: 3, alpha: .7 * al });
  const n = Math.round(r / 8.6); for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = i * 37 % 11, h = (24 + k * 2.4) * (ph === 2 ? .5 : 1) * (calme ? 1 : 1 + Math.sin(t * 1.7 + i) * .04); croc(g, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), h, 9 + k * .4, al); }
}

/** Zones du trône. Rend faux si la sorte n'est pas d'ici. */
export function zoneGel(g: Graphics, haut: Graphics, z: Snap['z'][number], t: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z, s: Seeded = { rs: id * 7919 };
  if (k === 'pic') { // une cible qui se remplit, une ombre qui grossit, et le pic sur la fin
    g.circle(x, y, r).fill({ color: RED, alpha: .15 }).stroke({ color: RED, width: 3.5 }); g.circle(x, y, r * u).fill({ color: RED, alpha: .26 }); g.ellipse(x, y, r * .5 * (.4 + .6 * u), r * .3 * (.4 + .6 * u)).fill({ color: INK, alpha: .18 + .3 * u });
    const f = Math.max(0, (u - .68) / .32); if (f > 0) chute(haut, x, y + 4 - (1 - f * f) * 430, .95 + r / 260);
  } else if (k === 'anneau') { // un anneau : dedans ou dehors, mais pas dessus
    g.circle(x, y, r + w).stroke({ color: RED, width: 3.5 }); if (r > w) g.circle(x, y, r - w).stroke({ color: RED, width: 3.5 }); g.circle(x, y, r).stroke({ color: RED, width: 2 * w, alpha: .17 }); g.circle(x, y, r).stroke({ color: RED, width: 2 * w * u, alpha: .24 });
    const n = Math.round(r / 11), f = Math.max(0, (u - .82) / .18); for (let i = 0; i < n; i++) { const q = i / n * 6.283 + rand(s) * .1, d = r + (rand(s) - .5) * w * 1.2, px = x + Math.cos(q) * d, py = y + Math.sin(q) * d; if (f > 0) croc(haut, px, py, (26 + rand(s) * 18) * f, 7); else g.moveTo(px - 5, py + 2).lineTo(px, py - 5).lineTo(px + 5, py + 2).stroke({ color: BLEU, width: 2.4, alpha: .4 + .5 * u }); }
  } else if (k === 'rang') { // une rangée de pics, du début vers la fin
    const c = Math.cos(a), n = Math.sin(a), P = (l: number, q: number): [number, number] => [x + c * l - n * q, y + n * l + c * q]; g.poly([...P(0, -w), ...P(r, -w), ...P(r, w), ...P(0, w)]).fill({ color: RED, alpha: .15 }).stroke({ color: RED, width: 3.5 }); g.poly([...P(0, -w * u), ...P(r, -w * u), ...P(r, w * u), ...P(0, w * u)]).fill({ color: RED, alpha: .24 });
    const m = Math.max(2, Math.round(r / 26)), f = Math.max(0, (u - .84) / .16); for (let i = 0; i < m; i++) { const [px, py] = P((i + .5) / m * r, (rand(s) - .5) * w); if (f > 0) croc(haut, px, py, (30 + rand(s) * 20) * f, 8); }
  } else if (k === 'lichen') { // il pousse, et il ne s'excuse pas
    const fin = u > .9 ? (1 - u) / .1 : 1; g.ellipse(x, y, r, r * .9).fill({ color: 0x6f8a3a, alpha: .34 * fin }).stroke({ color: RED, width: 3, alpha: .85 * fin });
    for (let i = 0; i < 17; i++) { const q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * .84, e = (.09 + rand(s) * .1) * r * (calme ? 1 : 1 + Math.sin(t * 2.2 + i) * .06), px = x + Math.cos(q) * d * r, py = y + Math.sin(q) * d * r * .9; g.circle(px, py, e).fill({ color: i % 5 === 4 ? OCRE : i % 2 ? LICHEN : LICHEN2, alpha: .92 * fin }).stroke({ color: INK, width: 1.6, alpha: .7 * fin }); }
  } else return false;
  return true;
}
const eclats = (o: Outils, x: number, y: number, n: number, v = 190): void => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4; o.bit('gemme', x, y - 10, i % 3 ? 0xbfe3f2 : 0xffffff, .42, .55, Math.cos(a) * v, Math.sin(a) * v * .7 - 70, 330); } };
/** Ce qui éclate au trône. Vrai : c'est dessiné. */
export function boumGel(o: Outils, k: string, x: number, y: number, r: number): boolean {
  if (k === 'rang') { o.secoue(.18); eclats(o, x, y, 5, 130); return true; } if (k !== 'pic') return false;
  o.secoue(.22); o.ring(x, y, r, 0x6fb7dd, .38, 9); eclats(o, x, y, 7); const s = 1; o.fx(.7, (g, q) => { const al = q > .5 ? (1 - q) * 2 : 1; for (const [dx, h] of [[-15, 20], [13, 24], [0, 34]]) croc(g, x + dx, y + (dx ? 0 : 6), h * Math.min(1, q * 9) * s, 8, al); }); return true;
}
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];
export function petitTrone(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'givre': o.ring(x, y, 92, 0x6fb7dd, .6, 11); eclats(o, x, y, 10, 210); break;
    case 'canard': { const a = p / 100 - 7, x0 = x - Math.cos(a) * 160, y0 = y - Math.sin(a) * 160; o.secoue(.55); o.pop(x0 + Math.cos(a) * 200, y0 + Math.sin(a) * 200 - 34, 'Coin !', 'pwR', 34, 1, 24); // l'épée fend l'air, le canard commente
      o.fx(.3, (g, q) => { const m = a - .7 + 1.4 * Math.min(1, q * 1.7), d = a - .7 + 1.4 * Math.max(0, q * 1.7 - .7); for (const [c, e, r] of [[INK, 34, 205], [GLACE, 26, 205], [CLAIR, 10, 212]] as const) g.moveTo(x0 + Math.cos(d) * r, y0 + Math.sin(d) * r).arc(x0, y0, r, d, m).stroke({ color: c, width: e * (1 - q * .5), alpha: 1 - q * q, cap: 'round' }); }); break; }
    case 'pilonetire': { const h = y - 240; o.fx(.5, (g, q) => { g.circle(x, h, 10 + q * 70).stroke({ color: 0x8fe4ff, width: 8 * (1 - q) + 1, alpha: 1 - q }); g.star(x, h, 4, 30 * (1 - q), 9 * (1 - q), q * 1.5).fill({ color: 0xffffff, alpha: 1 - q }); }); break; }
    case 'pilonecasse': o.secoue(1); o.ring(x, y, 190, 0x2a86e4, .8, 15); o.ring(x, y, 110, 0x8fe4ff, .55, 10); o.pop(x, y - 190, 'CRAAAC !', 'pwR', 38, 1.5, 28); eclats(o, x, y - 60, 16, 260); eclats(o, x, y, 12, 200);
      o.fx(.8, (g, q) => { for (const [a, w] of [[INK, 26], [0x2a86e4, 18], [0xe4f4fb, 7]] as const) g.moveTo(x, y - 60).lineTo(x, y - 60 - 900 * Math.min(1, q * 4)).stroke({ color: a, width: w * (1 - q), alpha: 1 - q, cap: 'round' }); }); break;
    case 'genou': o.pop(x, y - 218, 'Crac !', 'pwR', 38, 1.3, 22); o.secoue(.3); o.fx(.6, (g, q) => { for (let i = 0; i < 7; i++) { const a = -2.9 + i * .43, r = 30 + q * 34; g.moveTo(x - 30 + Math.cos(a) * r, y - 30 + Math.sin(a) * r).lineTo(x - 30 + Math.cos(a) * (r + 16), y - 30 + Math.sin(a) * (r + 16)); } g.stroke({ color: RED, width: 6 * (1 - q) + 1, alpha: 1 - q, cap: 'round' }); }); break;
    case 'anneau': { const n = Math.round(p / 11); o.secoue(.35); o.fx(.6, (g, q) => { const al = q > .4 ? (1 - q) / .6 : 1; for (let i = 0; i < n; i++) { const a = i / n * 6.283; croc(g, x + Math.cos(a) * p, y + Math.sin(a) * p, (30 + i * 7 % 16) * (1 - q * .4), 7.5, al); } }); break; }
    case 'toupie': o.fx(.36, (g, q) => { for (const e of [0, 2.09, 4.19]) { const a = e + q * 5; for (const [c, w] of [[INK, 11], [CLAIR, 6]]) g.moveTo(x + Math.cos(a) * 104, y - 30 + Math.sin(a) * 66).quadraticCurveTo(x + Math.cos(a + .5) * 118, y - 30 + Math.sin(a + .5) * 76, x + Math.cos(a + 1) * 104, y - 30 + Math.sin(a + 1) * 66).stroke({ color: c, width: w, alpha: 1 - q, cap: 'round' }); } }); if (Math.random() < .3) o.pop(x, y - 210, auHasard(['Hop !', 'Aïe !', 'Ma hanche !']), 'pwK', 22, .8, 20); break;
    case 'libre2': o.ring(x, y - 20, 60, GLACE, .5, 9); eclats(o, x, y - 20, 11); o.pop(x, y - 84, 'Libre !', 'pwG', 24, 1, 26); break;
    case 'crochet': { const a = p / 100 - 7, c = Math.cos(a), n = Math.sin(a); o.secoue(.35); o.pop(x + c * 90, y + n * 90 - 50, 'Viens là !', 'pwR', 25, 1, 22); o.fx(.34, (g, q) => { const l = 300 * (1 - q); for (let d = 26; d < l; d += 15) g.ellipse(x + c * d, y - 24 + n * d, 6, 4).fill(0xaebcd2).stroke({ color: INK, width: 2 }); const hx = x + c * l, hy = y - 24 + n * l; g.moveTo(hx, hy).arc(hx, hy, 14, a, a + 4).stroke({ color: INK, width: 11, cap: 'round' }); g.moveTo(hx + Math.cos(a) * 14, hy + Math.sin(a) * 14).arc(hx, hy, 14, a, a + 4).stroke({ color: 0xdce6f2, width: 5, cap: 'round' }); }); break; }
    case 'chaine': o.pop(x, y - 150, 'Cling…', 'pwK', 20, .9, 18); break;
    case 'decoud': o.ring(x, y, 90, 0xb4c49a, .6, 10); o.pop(x, y - 110, 'Il s’est décousu !', 'pwO', 24, 1.3, 24); for (let i = 0; i < 6; i++) o.bit('piece', x, y - 40, 0xffffff, .4, .8, (i - 2.5) * 50, -150 - i % 3 * 30, 460); break;
    case 'secoue': o.pop(x, y - 190, 'Clic clac !', 'pwK', 24, 1, 20); break;
    case 'bourrasque': o.secoue(.5); o.fx(.6, (g, q) => { for (let i = 0; i < 12; i++) { const a = i * .5236 + .2, r = 60 + q * 260; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r).quadraticCurveTo(x + Math.cos(a + .12) * (r + 30), y + Math.sin(a + .12) * (r + 30), x + Math.cos(a) * (r + 60), y + Math.sin(a) * (r + 60)); } g.stroke({ color: CREAM, width: 8 * (1 - q) + 1, alpha: 1 - q, cap: 'round' }); }); break;
    case 'craque': o.secoue(.6); o.pop(x, y - 150, 'Crrr… crac !', 'pwK', 26, 1.3, 22); break;
    case 'leves': o.ring(x, y, 116, 0x7a66a0, .7, 9); break;
    default: return false;
  }
  return true;
}
