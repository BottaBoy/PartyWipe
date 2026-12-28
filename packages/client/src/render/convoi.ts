// Le Grand Déménagement à l'écran : la grand-route, le péage et ses voies, les chaînes, et tout ce qui se passe autour de Dame Coquille.
import { Graphics } from 'pixi.js';
import { between, rand, type Seeded, type Snap, type World } from '@pw/engine';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, FER = 0xb9c2cf, VERT = 0x5c9a3a;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

// ---------- le sol
const trait = (g: Graphics, l: number[], c: number, w: number, al = 1) => { g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke({ color: c, width: w, cap: 'round', join: 'round', alpha: al }); };
/** La même ligne, décalée de `d` pixels sur le côté */
const cote = (l: number[], d: number): number[] => { const o: number[] = [], n = l.length / 2; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = l[b * 2] - l[a * 2], dy = l[b * 2 + 1] - l[a * 2 + 1], q = Math.hypot(dx, dy) || 1; o.push(l[i * 2] - dy / q * d, l[i * 2 + 1] + dx / q * d); } return o; };
/** Large, battue, avec deux ornières : une dame est déjà passée par là, en 1187 */
export function grandRoute(R: NonNullable<World['route']>, s: Seeded): Graphics {
  const g = new Graphics(), tous = [...R.t, ...R.b.flat()]; for (const l of tous) trait(g, l, 0xa98a4e, 112); for (const l of tous) trait(g, l, 0xf0deb2, 102);
  for (const l of tous) for (const d of [-22, 22]) trait(g, cote(l, d), 0xdfc68f, 11); for (const l of tous) for (let i = 4; i < l.length - 4; i += 6) { const d = between(s, -42, 42), x = l[i] + between(s, -8, 8), y = l[i + 1] + d, r = between(s, 2.4, 5); g.ellipse(x, y, r * 1.3, r).fill(rand(s) < .5 ? 0xcdb27a : 0xd9c08a); }
  return g;
}
/** Devant le péage : des pavés, une ligne à ne pas franchir, et beaucoup de files d'attente */
export function parvis(x: number, y: number, r: number, s: Seeded): Graphics {
  const g = new Graphics(); g.circle(x, y, r).fill(0xe2d8bd);
  for (let d = 44; d < r - 14; d += 36) { const m = Math.round(6.283 * d / 54), a0 = rand(s) * 6; for (let j = 0; j < m; j++) { if (rand(s) < .16) continue; const a = a0 + j / m * 6.283, e = 6.283 / m * .44, d1 = d - 15.5, d2 = d + 15.5, w = (q: number, l: number): [number, number] => [x + Math.cos(q) * l, y + Math.sin(q) * l]; g.moveTo(...w(a - e, d1)).lineTo(...w(a + e, d1)).lineTo(...w(a + e, d2)).lineTo(...w(a - e, d2)).closePath().fill([0xd6cbad, 0xdcd1b4, 0xcdc1a2, 0xc6bca0][Math.floor(rand(s) * 4)]); } }
  g.circle(x, y, r).stroke({ color: 0x9c8c64, width: 6 }); g.circle(x, y, r - 8).stroke({ color: 0xf8f1de, width: 2.5, alpha: .8 }); return g;
}

// ---------- l'arène du péage
/** Une rambarde rayée tout autour, et des cônes. On ne resquille pas. */
export function areneD(g: Graphics, x: number, y: number, r: number, ph: number, t: number, calme: boolean): void {
  const al = ph === 2 ? .5 : 1, n = 40; g.rect(x - 1500, y - 1500, 3000, 3000).fill({ color: 0x1c2233, alpha: .46 * al }).circle(x, y, r).cut(); g.circle(x, y, r).fill({ color: 0xffffff, alpha: .06 * al });
  g.circle(x, y, r + 5).stroke({ color: INK, width: 19, alpha: al }).circle(x, y, r + 5).stroke({ color: CREAM, width: 13, alpha: al }); for (let i = 0; i < n; i += 2) { const a = i / n * 6.283; g.moveTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5)).arc(x, y, r + 5, a, a + 6.283 / n); } g.stroke({ color: RED, width: 13, alpha: al });
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 6.283, px = x + Math.cos(a) * (r + 5), py = y + Math.sin(a) * (r + 5) + 6; if (i % 5) { g.poly([px - 15, py + 5, px + 15, py + 5, px + 15, py, px - 15, py]).fill({ color: 0xe0702a, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al, join: 'round' }); g.poly([px - 10, py, px - 3, py - 30, px + 3, py - 30, px + 10, py]).fill({ color: 0xf08a3c, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al, join: 'round' }); g.poly([px - 7.4, py - 10, px - 5, py - 19, px + 5, py - 19, px + 7.4, py - 10]).fill({ color: CREAM, alpha: al }); continue; }
    const f = !calme && Math.sin(t * 6 + i) > 0 ? 0xffd45c : 0xe8702a; g.rect(px - 4, py - 38, 8, 42).fill({ color: 0x5b6478, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al }); g.circle(px, py - 46, 11).fill({ color: f, alpha: al }).stroke({ color: INK, width: 3, alpha: al }); g.circle(px - 3, py - 49, 3).fill({ color: CREAM, alpha: al }); }
}
/** Une barrière posée : elle descend, puis elle compte. Rend faux si ce n'est pas d'ici. */
export function zoneD(g: Graphics, z: Snap['z'][number]): boolean {
  const [, k, x, y, r, a, , u] = z; if (k !== 'barriere') return false; const c = Math.cos(a), n = Math.sin(a), q = Math.min(1, u / .1), h = 12 + (1 - q * q) * 58, fin = Math.min(1, (1 - u) / .05), P = (l: number): [number, number] => [x + c * l, y + n * l - h], al = (.45 + .55 * q) * fin;
  g.moveTo(x, y + 3).lineTo(x + c * r, y + n * r + 3).stroke({ color: INK, width: 13, alpha: .2 * fin, cap: 'round' }); // son ombre reste au sol
  g.moveTo(...P(0)).lineTo(...P(r)).stroke({ color: INK, width: 19, alpha: al, cap: 'round' }); g.moveTo(...P(0)).lineTo(...P(r)).stroke({ color: CREAM, width: 12.5, alpha: al, cap: 'round' }); for (let l = 8; l < r - 14; l += 48) g.moveTo(...P(l)).lineTo(...P(Math.min(r, l + 24))); g.stroke({ color: RED, width: 12.5, alpha: al });
  for (const l of [4, r - 4]) { const px = x + c * l, py = y + n * l; g.roundRect(px - 9, py - 26, 18, 34, 4).fill({ color: 0xe0ac34, alpha: fin }).stroke({ color: INK, width: 3, alpha: fin }); g.circle(px, py - 30, 5.5).fill({ color: q < 1 ? 0xffd45c : RED, alpha: fin }).stroke({ color: INK, width: 2.4, alpha: fin }); }
  return true;
}

// ---------- autour d'elle
/** Les maillons, du percepteur à la coquille. Ils tremblent : il tire. */
export function chaine(g: Graphics, x0: number, y0: number, x1: number, y1: number, t: number, calme: boolean): void {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.round(l / 15)), px = -(y1 - y0) / l, py = (x1 - x0) / l, P = (i: number): [number, number] => { const u = i / n, e = calme ? 0 : Math.sin(u * 3.1416) * Math.sin(t * 24 + i) * 3.5; return [x0 + (x1 - x0) * u + px * e, y0 + (y1 - y0) * u + py * e + Math.sin(u * 3.1416) * 7]; };
  for (let i = 0; i <= n; i++) { const [a, b] = P(i); g.ellipse(a, b, i % 2 ? 9 : 6.5, i % 2 ? 6 : 5); } g.stroke({ color: INK, width: 7.5 }); for (let i = 0; i <= n; i++) { const [a, b] = P(i); g.ellipse(a, b, i % 2 ? 9 : 6.5, i % 2 ? 6 : 5); } g.stroke({ color: FER, width: 3 });
}
/** Le rond où l'on se soigne : il respire doucement, avec des petites croix */
export function abriD(g: Graphics, x: number, y: number, r: number, t: number, k: number, calme: boolean): void {
  const q = r + (calme ? 0 : Math.sin(t * 1.8) * 4); g.ellipse(x, y, q, q).fill({ color: 0x8fd05a, alpha: .15 * k }); const n = 30, a0 = calme ? 0 : t * .09; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q).arc(x, y, q, a, a + .13); } g.stroke({ color: VERT, width: 4.5, alpha: .8 * k, cap: 'round' });
  for (let i = 0; i < 6; i++) { const f = calme ? .4 : (t * .32 + i * .37) % 1, a = i * 2.4 + 1, d = r * (.42 + (i % 3) * .19), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - f * 26, al = Math.sin(f * 3.1416) * k; for (const [c, w] of [[INK, 9], [0x9ad860, 4.4]] as const) g.moveTo(px - 6, py).lineTo(px + 6, py).moveTo(px, py - 6).lineTo(px, py + 6).stroke({ color: c, width: w, alpha: al, cap: 'round' }); }
}

// ---------- ce qui fait du bruit
const eclats = (o: Outils, x: number, y: number, n: number, c: number, v = 190): void => { for (let i = 0; i < n; i++) o.bit('gemme', x, y, c, .42, .6, Math.cos(i * 2.4) * v * (.5 + Math.random() * .6), Math.sin(i * 2.4) * v * .6 - 90, 420); };
const ondes = (o: Outils, x: number, y: number, r: number, c: number): void => o.fx(.8, (g, q) => { for (let i = 0; i < 3; i++) { const e = q * 1.5 - i * .22; if (e > 0 && e < 1) g.circle(x, y, 24 + e * r).stroke({ color: c, width: 11 * (1 - e) + 1, alpha: 1 - e }); } });
/** L'effet `charrette` est dans la scène : il lui faut un vrai dessin */
export function petitD(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'germe': o.ring(x, y, 36, 0x7fa04a, .45, 5); break;
    case 'cueille': o.ring(x, y, 46, 0x8fd05a, .4, 6); o.pop(x, y - 64, auHasard(['Salade !', 'Hop !', 'Bien verte.']), 'pwG', 17, .8, 20); break;
    case 'miam': o.ring(x, y, 120, 0x8fd05a, .6, 9); o.pop(x, y - 244, auHasard(['Scrountch', 'Miam', 'Crounch']), 'pwG', 26, 1, 22); for (let i = 0; i < 5; i++) o.bit('feuille', x + 80, y - 60, 0xffffff, .6, .7, (Math.random() - .5) * 150, -60 - Math.random() * 60, 260); break;
    case 'creux': o.pop(x, y - 250, 'Groouuuik', 'pwO', 26, 1.6, 20); break;
    case 'rentre': o.secoue(.8); o.ring(x, y, 170, 0xd8668a, .7, 12); o.pop(x, y - 236, 'CLAC !', 'pwR', 42, 1.5, 26); break;
    case 'ressort': o.ring(x, y, 170, 0x8fd05a, .8, 12); o.pop(x, y - 250, 'Coucou !', 'pwG', 32, 1.5, 26); break;
    case 'carrefour': o.ring(x, y, 170, GOLD, .8, 10); break;
    case 'choisi': o.ring(x, y, 190, GOLD, .7, 12); break;
    case 'embuscade': o.secoue(.7); o.pop(x, y - 256, 'Surprise !', 'pwR', 38, 1.6, 26); break;
    case 'accroche': o.ring(x, y, 44, RED, .45, 7); o.pop(x, y - 92, auHasard(['Clic !', 'Je tiens !', 'Impôts !']), 'pwR', 20, 1, 20); break;
    case 'chainecasse': o.ring(x, y, 60, GOLD, .5, 8); o.pop(x, y - 84, 'Cling !', 'pwO', 25, 1, 24); eclats(o, x, y - 34, 8, FER); break;
    case 'barrieres': o.pop(x, y - 214, 'Halte !', 'pwR', 32, 1.2, 24); break;
    case 'sifflet': o.pop(x, y - 214, 'Pfuiiiit !', 'pwR', 28, 1.2, 24); ondes(o, x + 24, y - 104, 90, CREAM); break;
    case 'peage': o.ring(x, y, 50, GOLD, .4, 7); o.pop(x, y - 84, `−${p % 1000} or`, 'pwO', 24, 1.2, 26); for (let i = 0; i < 4; i++) o.bit('piece', x, y - 30, 0xffffff, .5, .6, (Math.random() - .5) * 130, -110 - Math.random() * 60, 420); break;
    case 'impaye': o.ring(x, y, 60, RED, .5, 9); o.secoue(.3); o.pop(x, y - 84, 'Impayé !', 'pwR', 26, 1.3, 26); break;
    case 'klaxon': o.secoue(.9); ondes(o, x + 70, y - 90, 330, GOLD); o.pop(x + 30, y + 62, 'POUËËËT !', 'pwO', 44, 1.7, 16); break;
    case 'bras': o.ring(x, y, 130, GOLD, .7, 12); break;
    case 'balaie': { const a = p / 100 - 7; o.secoue(.4); o.pop(x + Math.cos(a) * 120, y + Math.sin(a) * 120 - 46, auHasard(['Circulez !', 'Suivant !', 'On recule !']), 'pwR', 21, 1, 22);
      o.fx(.32, (g, q) => { const b = a - .7 + 1.4 * Math.min(1, q * 1.35), al = q > .7 ? (1 - q) / .3 : 1, X = x + Math.cos(b) * 226, Y = y - 20 + Math.sin(b) * 226, L = (l: number): [number, number] => [x + (X - x) * l, y - 20 + (Y - y + 20) * l]; g.moveTo(x, y - 20).arc(x, y - 20, 222, a - .7, b).closePath().fill({ color: CREAM, alpha: .3 * al }); for (const [c, w] of [[INK, 21], [CREAM, 14]] as const) g.moveTo(...L(.16)).lineTo(X, Y).stroke({ color: c, width: w, alpha: al, cap: 'round' }); for (let l = .22; l < .95; l += .2) g.moveTo(...L(l)).lineTo(...L(l + .1)); g.stroke({ color: RED, width: 14, alpha: al }); }); break; }
    case 'verbalise': o.pop(x, y - 214, auHasard(['Contravention !', 'Papiers !', 'Trop vite !']), 'pwR', 25, 1.1, 22); break;
    case 'tamponne': o.pop(x, y - 214, auHasard(['Refusé !', 'Non.', 'Non conforme !']), 'pwR', 27, 1.1, 22); break;
    case 'renfort': o.pop(x, y - 214, 'Collègues !', 'pwR', 26, 1.2, 22); break;
    case 'chaud': o.pop(x, y - 164, auHasard(['Pas dans mes laitues !', 'Place ! Je désherbe !']), 'pwR', 25, 1.2, 22); break; // le Jardinier fonce, brouette en avant
    case 'sel': o.pop(x + (Math.random() - .5) * 90, y - 196, auHasard(['Aïe, ça pique !', 'Du sel !']), 'pwR', 24, 1.1, 24); o.ring(x, y - 40, 92, 0xffffff, .5, 8); for (let i = 0; i < 12; i++) o.bit('gemme', x + (Math.random() - .5) * 150, y - 150 - Math.random() * 40, 0xffffff, .2 + Math.random() * .16, .75, (Math.random() - .5) * 60, 40, 420); break;
    default: return false;
  }
  return true;
}
