// Sainte-Méfiance à l'écran : la place pavée, les champs, la nuit et ses fenêtres allumées, l'arène du procès, et tout ce qui fait du bruit autour de Jean-Loup.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { RUE, SIZE, between, rand, type Seeded, type World } from '@pw/engine';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, BRUN = 0x8a5230, PIERRE = 0xc9bb98;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

// ---------- le sol
/** Un champ : du blé, des sillons ou du chaume, en rangs bien droits. Le bord est déjà tracé par la page. */
export function champ(g: Graphics, b: World['blobs'][number], s: Seeded, sorte: number): void {
  const a = between(s, -.5, .5) + (rand(s) < .5 ? 1.57 : 0), c = Math.cos(a), n = Math.sin(a), pas = sorte === 1 ? 24 : 30, dedans = (x: number, y: number) => { let o = false; const p = b.pts, m = p.length / 2; for (let i = 0, j = m - 1; i < m; j = i++) { const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  for (let q = -b.r; q <= b.r; q += pas) { let de: number | null = null, fin = 0; for (let l = -b.r * 1.1; l <= b.r * 1.1; l += 12) { const x = b.x + c * l - n * q, y = b.y + n * l + c * q, ok = dedans(b.x + (x - b.x) * 1.09, b.y + (y - b.y) * 1.09); if (ok) { de ??= l; fin = l; } } if (de === null || fin - de < 40) continue; const P = (l: number): [number, number] => [b.x + c * l - n * q, b.y + n * l + c * q]; g.moveTo(...P(de)).lineTo(...P(fin)); }
  g.stroke({ color: [0xb98a2e, 0x8f6238, 0xa8955a][sorte], width: sorte === 1 ? 7 : 3.4, alpha: sorte === 1 ? .55 : .75, cap: 'round' });
  if (sorte !== 1) for (let q = -b.r + pas / 2; q <= b.r; q += pas) for (let l = -b.r; l <= b.r; l += 34) { const e = l + rand(s) * 20, x = b.x + c * e - n * q, y = b.y + n * e + c * q; if (dedans(b.x + (x - b.x) * 1.12, b.y + (y - b.y) * 1.12)) g.moveTo(x - 4, y + 3).lineTo(x - 5, y - 5).moveTo(x, y + 3).lineTo(x, y - 8).moveTo(x + 4, y + 3).lineTo(x + 5, y - 5); }
  if (sorte !== 1) g.stroke({ color: sorte ? 0xf0e0a0 : 0xf6dc7a, width: 2.6, alpha: .85, cap: 'round' });
}
/** Couleur du sol, par sorte de champ : blé, terre labourée, chaume */
export const TERRES = [0xe2bd58, 0xb98a5c, 0xd9c98c];
/** La place : des pavés autour de la cloche */
export function place(x: number, y: number, s: Seeded): Graphics {
  const g = new Graphics(), r = RUE - 14; g.circle(x, y, r).fill(0xe6d9b8);
  for (let d = 34; d < r - 8; d += 25) { const m = Math.round(6.283 * d / 38), a0 = rand(s) * 6; for (let j = 0; j < m; j++) { const a = a0 + j / m * 6.283, e = 6.283 / m * .43, d1 = d - 10.5, d2 = d + 10.5, c = [0xd9cba6, 0xe0d2ae, 0xcfc09a, PIERRE][Math.floor(rand(s) * 4)]; if (rand(s) < .1) continue; const w = (q: number, l: number): [number, number] => [x + Math.cos(q) * l, y + Math.sin(q) * l]; g.moveTo(...w(a - e, d1)).lineTo(...w(a + e, d1)).lineTo(...w(a + e, d2)).lineTo(...w(a - e, d2)).closePath().fill(c); } }
  g.circle(x, y, r).stroke({ color: 0xa8966a, width: 5 }); g.circle(x, y, r - 7).stroke({ color: 0xf6edd4, width: 2.5, alpha: .8 }); return g;
}

// ---------- la nuit
/** Un voile bleu nuit plus clair autour de l'équipe, et une lueur à chaque fenêtre. `k` : de 0, il fait jour, à 1, il fait nuit. */
export class Nuit {
  root = new Container(); private voile = new Sprite(); private lueurs: Sprite[] = []; k = 0;
  constructor(private lampes: { x: number; y: number; v: number; r: number }[]) {
    const n = 512, faire = (f: (q: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d')!); return Texture.from(c); };
    this.voile.texture = faire((q) => { const d = q.createRadialGradient(n / 2, n / 2, n * .04, n / 2, n / 2, n * .24); d.addColorStop(0, 'rgba(26,34,96,.24)'); d.addColorStop(.45, 'rgba(24,30,88,.5)'); d.addColorStop(1, 'rgba(18,22,66,.76)'); q.fillStyle = d; q.fillRect(0, 0, n, n); }); this.voile.anchor.set(.5); this.root.addChild(this.voile);
    const l = faire((q) => { const d = q.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); d.addColorStop(0, 'rgba(255,214,120,.95)'); d.addColorStop(.22, 'rgba(255,190,84,.5)'); d.addColorStop(1, 'rgba(255,170,60,0)'); q.fillStyle = d; q.fillRect(0, 0, n, n); });
    for (const p of lampes) { const s = new Sprite(l); s.anchor.set(.5); s.position.set(p.x, p.y); s.blendMode = 'add'; this.root.addChild(s); this.lueurs.push(s); } this.root.visible = false;
  }
  /** `eteint` : les maisons où il n'y a plus personne */
  pas(but: number, dt: number, x: number, y: number, large: number, t: number, eteint: Set<number>, calme: boolean, /** Ombeline et Claire écartent la nuit */ ecart = 1): void {
    this.k += (but - this.k) * Math.min(1, dt * 1.4); if (this.k < .01) { this.root.visible = false; return; } this.root.visible = true;
    this.voile.position.set(x, y); this.voile.scale.set(Math.max(2600 * ecart, large * 2.4) / 512); this.voile.alpha = this.k; this.lueurs.forEach((s, i) => { const p = this.lampes[i]; s.visible = !eteint.has(p.v); s.alpha = this.k * .8; s.scale.set(p.r * 2 / 512 * (calme ? 1 : 1 + Math.sin(t * 7 + i * 2.4) * .03 + Math.sin(t * 17 + i) * .02)); });
  }
}

// ---------- l'arène du procès
/** Des piquets et des torches : on ne sort pas d'un procès avant la fin */
export function areneV(g: Graphics, x: number, y: number, r: number, ph: number, t: number, calme: boolean): void {
  const al = ph === 2 ? .5 : 1; g.rect(x - 1500, y - 1500, 3000, 3000).fill({ color: 0x24160e, alpha: .5 * al }).circle(x, y, r).cut(); g.circle(x, y, r).fill({ color: GOLD, alpha: .07 * al }); g.circle(x, y, r + 2).stroke({ color: INK, width: 12, alpha: al }).circle(x, y, r + 2).stroke({ color: BRUN, width: 6, alpha: al });
  const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.283, px = x + Math.cos(a) * (r + 2), py = y + Math.sin(a) * (r + 2); if (i % 5) { g.poly([px - 5, py + 8, px - 5, py - 17, px, py - 25, px + 5, py - 17, px + 5, py + 8]).fill({ color: i % 2 ? 0xa8643a : 0x96562f, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al, join: 'round' }); continue; }
    const h = (22 + (calme ? 0 : Math.sin(t * 9 + i * 2.3) * 4)) * (ph === 2 ? .5 : 1), b = py - 30; g.rect(px - 4, b, 8, 40).fill({ color: BRUN, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al });
    g.moveTo(px - 10, b + 2).quadraticCurveTo(px - 13, b - h * .6, px, b - h * 1.5).quadraticCurveTo(px + 13, b - h * .6, px + 10, b + 2).closePath().fill({ color: 0xe8702a, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al }); g.moveTo(px - 5, b).quadraticCurveTo(px - 6, b - h * .3, px, b - h * .8).quadraticCurveTo(px + 6, b - h * .3, px + 5, b).closePath().fill({ color: 0xffd45c, alpha: al }); }
}
/** Un cadran qui se remplit : on lit, on sonne, on accuse */
export function cadran(g: Graphics, x: number, y: number, r: number, k: number, c: number): void { g.circle(x, y, r).fill(CREAM); if (k > 0) g.moveTo(x, y).lineTo(x, y - r).arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.min(.999, k) * 6.283).closePath().fill(c); g.circle(x, y, r).stroke({ color: INK, width: 3.5 }); }
/** La porte qui tient encore, au-dessus du toit */
export function barrePorte(g: Graphics, x: number, y: number, k: number, t: number): void { const w = 104, c = k < .3 && Math.sin(t * 12) > 0 ? 0xff8a5c : k < .3 ? RED : 0xe39a3a; g.roundRect(x - w / 2, y, w, 13, 6).fill(INK).roundRect(x - w / 2 + 3, y + 3, (w - 6) * Math.max(0, k), 7, 3.5).fill(c); }

// ---------- ce qui éclate
const planches = (o: Outils, x: number, y: number, n: number): void => { for (let i = 0; i < n; i++) o.bit('gemme', x + (Math.random() - .5) * 40, y - 20 - Math.random() * 20, i % 2 ? 0xa8643a : 0xd9a46a, .6, .8, (Math.random() - .5) * 260, -90 - Math.random() * 130, 460); };
const poilsV = (o: Outils, x: number, y: number, n: number): void => { for (let i = 0; i < n; i++) o.bit('gemme', x, y - 50, i % 3 ? 0x8a6a56 : 0xb99a80, .34, .8, Math.cos(i * 2.4) * (70 + Math.random() * 90), Math.sin(i * 2.4) * 60 - 60, 170); };
export function petitV(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'loupe': o.ring(x, y, 78, GOLD, .55, 8); o.pop(x, y - 54, auHasard(['Tiens, tiens…', 'Intéressant !', 'Élémentaire.']), 'pwO', 21, 1.2, 24); break;
    case 'nuit': o.secoue(.4); o.pop(x, y - 210, 'Aouuuuh !', 'pwR', 38, 1.9, 30); break;
    case 'coq': o.pop(x, y - 190, 'Cocorico !', 'pwO', 32, 1.7, 30); break;
    case 'gratte': o.pop(x + (Math.random() - .5) * 60, y - 74, auHasard(['Gratte', 'Grrat !', 'Scritch !']), 'pwK', 17, .7, 14); planches(o, x, y, 2); break;
    case 'portecasse': o.secoue(1); o.ring(x, y, 120, 0xa8643a, .6, 12); o.pop(x, y - 120, 'CRAAAC !', 'pwR', 38, 1.4, 26); planches(o, x, y, 14); break;
    case 'dong': o.secoue(.7); for (const [r, d] of [[430, 1.1], [300, .9], [170, .65]]) o.ring(x, y, r, GOLD, d, 12); o.pop(x, y - 176, 'DONG !', 'pwO', 46, 1.6, 26); break;
    case 'mue': o.secoue(.8); o.ring(x, y, 110, 0x8a6a56, .8, 12); poilsV(o, x, y, 14); o.pop(x, y - 118, 'Oh non. Encore.', 'pwR', 26, 1.6, 26); o.fx(1.6, (g, q) => { for (let i = 0; i < 9; i++) { const a = i * .698 + q * 3, r = 26 + q * 46, z = 15 * (1 - q) + 5; g.circle(x + Math.cos(a) * r, y - 34 + Math.sin(a) * r * .7, z).fill({ color: i % 2 ? 0x8a6a56 : 0xe8dcc0, alpha: q > .7 ? (1 - q) / .3 : .95 }).stroke({ color: INK, width: 2.6, alpha: q > .7 ? (1 - q) / .3 : 1 }); } }); break;
    case 'huees': for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .3; window.setTimeout(() => o.pop(x + Math.cos(a) * 300, y + Math.sin(a) * 270 - 40, auHasard(['Hou !', 'Houuu !', 'Remboursez !', 'Honte !', 'Bouh !']), 'pwR', 24, 1.3, 24), i * 230); } break;
    case 'lance': { const a = p / 100 - 7, c = Math.cos(a), n = Math.sin(a); o.pop(x, y - 60, 'Va chercher !', 'pwG', 25, 1.5, 24); o.fx(.6, (g, q) => { const X = x + c * 220 * q, Y = y + n * 220 * q - Math.sin(q * 3.14) * 70, r = q * 16; for (const [col, w] of [[INK, 11], [0xa8643a, 6]] as const) g.moveTo(X - Math.cos(r) * 17, Y - Math.sin(r) * 17).lineTo(X + Math.cos(r) * 17, Y + Math.sin(r) * 17).stroke({ color: col, width: w, cap: 'round' }); }); break; }
    case 'machouille': o.ring(x, y, 80, GOLD, .6, 9); o.pop(x, y - 176, 'Crunch crunch', 'pwO', 26, 2, 16); planches(o, x + 40, y - 40, 5); break;
    case 'griffes': { const a = p / 100 - 7, c = Math.cos(a), n = Math.sin(a); o.secoue(.4); o.pop(x + c * 40, y + n * 40 - 46, auHasard(['Pardon !', 'Désolé !', 'Oh, pardon.', 'C’est nerveux !']), 'pwR', 22, 1, 22);
      o.fx(.34, (g, q) => { const al = 1 - q * q, l = Math.min(1, q * 3); for (const [col, w] of [[INK, 17], [CREAM, 9]] as const) for (const e of [-52, -18, 18, 52]) { const x0 = x - c * 74 - n * e, y0 = y - n * 74 + c * e, z = 150 * l; g.moveTo(x0, y0).quadraticCurveTo(x0 + c * z * .5 - n * 16, y0 + n * z * .5 + c * 16, x0 + c * z, y0 + n * z).stroke({ color: col, width: w * (1 - q * .7), alpha: al, cap: 'round' }); } }); break; }
    case 'bond': o.ring(x, y, 60, 0xc9b48c, .4, 8); for (let i = 0; i < 6; i++) o.bit('gemme', x, y, 0xc9b48c, .4, .45, Math.cos(i) * 130, Math.sin(i) * 60 - 40, 200); break;
    case 'hurle': o.secoue(.6); o.pop(x, y - 184, 'Aouuuuuh !', 'pwR', 34, 1.5, 24); o.fx(.8, (g, q) => { for (let i = 0; i < 3; i++) { const e = q * 1.5 - i * .22; if (e > 0 && e < 1) g.circle(x + 20, y - 120, 26 + e * 150).stroke({ color: CREAM, width: 9 * (1 - e) + 1, alpha: 1 - e }); } }); break;
    case 'puce': o.pop(x, y - 184, auHasard(['Ça gratte !', 'Les puces !', 'Oh oui, là.']), 'pwK', 24, 1, 20); poilsV(o, x, y, 9); break;
    default: return false;
  }
  return true;
}
export const CENTRE = SIZE / 2;
