// Effets des six héros arrivés en 1.5 : ce qui reste au sol, ce qui part avec chaque attaque, et les états des héros.
import type { Graphics } from 'pixi.js';
import { HF, rand, type Seeded, type Snap } from '@pw/engine';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, LEAF = 0x9ccb5a, BLUE = 0x5f9be0, VIOLET = 0x7a4e9c, LILAS = 0xb58ae0, FUMEE = 0xd8d2c4;
/** Ce que la scène prête aux effets */
export interface Outils {
  ring(x: number, y: number, r: number, c: number, d?: number, w?: number): void; bit(k: string, x: number, y: number, tint: number, size: number, d: number, vx?: number, vy?: number, gr?: number): void;
  pop(x: number, y: number, s: string, font: string, size: number, d?: number, vy?: number): unknown; fx(d: number, f: (g: Graphics, k: number) => void, low?: boolean): void; secoue(v: number): void;
  /** Un dessin d'autreBody tombe du ciel jusqu'à (x, y) en d secondes */ tombe(k: string, x: number, y: number, d: number, de: number, z: number): void;
}
interface Coup { id: string; x: number; y: number; x2: number; y2: number; r: number; p: number }
const eclat = (g: Graphics, x: number, y: number, r: number, k = .3): Graphics => g.poly([x, y - r, x + r * k, y - r * k, x + r, y, x + r * k, y + r * k, x, y + r, x - r * k, y + r * k, x - r, y, x - r * k, y - r * k]);

/** Zones au sol. Rend faux si la sorte n'est pas d'ici. `haut` passe par-dessus les personnages. */
export function zoneTalent(g: Graphics, haut: Graphics, z: Snap['z'][number], t: number, calme: boolean): boolean {
  const [id, k, x, y, r, , , u] = z, s: Seeded = { rs: id * 7919 }, fin = Math.min(1, u * 12, (1 - u) / .12);
  if (k === 'sainte') {
    // cercle de lumière : un sol doré, un soleil qui tourne lentement, des rayons qui tombent du ciel et des étincelles qui montent
    const ry = r * .72, q = calme ? 0 : t * .22; g.ellipse(x, y, r * 1.14, ry * 1.14).fill({ color: 0xffe89a, alpha: .3 * fin }); for (const [e, al, c] of [[1, .55, 0xffd95e], [.84, .5, 0xffe88f], [.64, .55, 0xfff3bf], [.42, .7, 0xffffff]]) g.ellipse(x, y, r * e, ry * e).fill({ color: c, alpha: al * fin });
    for (let i = 0; i < 12; i++) { const a = q + i / 12 * 6.283, l = i % 2 ? .74 : .96, w = .085; g.moveTo(x + Math.cos(a - w) * r * .3, y + Math.sin(a - w) * ry * .3).lineTo(x + Math.cos(a) * r * l, y + Math.sin(a) * ry * l).lineTo(x + Math.cos(a + w) * r * .3, y + Math.sin(a + w) * ry * .3).closePath().fill({ color: 0xffffff, alpha: .75 * fin }); }
    g.ellipse(x, y, r, ry).stroke({ color: 0xd99a1c, width: 4, alpha: .9 * fin }).ellipse(x, y, r * .92, ry * .92).stroke({ color: 0xfffbef, width: 2.5, alpha: .9 * fin }).ellipse(x, y, r * .3, ry * .3).stroke({ color: 0xd99a1c, width: 2.5, alpha: .8 * fin });
    for (let i = 0; i < 8; i++) { const a = -q * .7 + i / 8 * 6.283; eclat(g, x + Math.cos(a) * r * .96, y + Math.sin(a) * ry * .96, 9).fill({ color: 0xfffbef, alpha: fin }).stroke({ color: 0xd99a1c, width: 1.6, alpha: fin }); }
    for (let i = 0; i < 5; i++) { const px = x + (i - 2) * r * .36, w = 12 + (i % 2) * 8, h = 230 + (i % 3) * 30, al = (.27 + .1 * Math.sin(t * 1.7 + i * 2)) * fin, base = y + Math.sqrt(Math.max(0, 1 - ((px - x) / r) ** 2)) * ry * (i % 2 ? .25 : -.15); for (const [q, m] of [[0, .35], [h * .34, .35], [h * .62, .4]]) { const u0 = q / h, bx = (v: number) => px + 34 * v, l = (v: number) => w * (1.7 - .7 * v); haut.poly([bx(1 - u0) - l(1 - u0), base - h + q, bx(1 - u0) + l(1 - u0), base - h + q, px + l(0), base, px - l(0), base]).fill({ color: 0xfff6cf, alpha: Math.max(.02, al * m) }); } }
    for (let i = 0; i < 12; i++) { const f = (t * .42 + rand(s)) % 1, a = rand(s) * 6.283, d = Math.sqrt(rand(s)) * .85; eclat(haut, x + Math.cos(a) * d * r + Math.sin(t * 2 + i) * 4, y + Math.sin(a) * d * ry - f * 74, 7.5 * (1 - f * .6)).fill({ color: i % 3 ? 0xffe070 : 0xffffff, alpha: (1 - f * f) * fin }).stroke({ color: 0xd99a1c, width: 1, alpha: (1 - f) * fin }); }
  } else if (k === 'portail') {
    const ry = r * .72; g.ellipse(x, y, r, ry).fill({ color: VIOLET, alpha: .16 * fin }).stroke({ color: VIOLET, width: 2.5, alpha: .55 * fin });
    for (let i = 0; i < 3; i++) { const f = 1 - (t * .9 + i / 3) % 1; g.ellipse(x, y, r * f, ry * f).stroke({ color: LILAS, width: 3, alpha: (1 - f) * .9 * fin }); }
    g.ellipse(x, y, r * .3, ry * .3).fill({ color: 0x2b1230, alpha: .92 * fin }).stroke({ color: LILAS, width: 5, alpha: fin }); const q = t * 5; for (const [c, w] of [[VIOLET, 7], [0xf0d8ff, 2.6]]) for (let b = 0; b < 3; b++) { for (let i = 0; i <= 12; i++) { const e = i / 12, a = q + b * 2.094 + e * 2.6, l = .06 + e * .4; if (i) g.lineTo(x + Math.cos(a) * r * l, y + Math.sin(a) * ry * l); else g.moveTo(x + Math.cos(a) * r * l, y + Math.sin(a) * ry * l); } g.stroke({ color: c, width: w, alpha: .85 * fin, cap: 'round' }); }
  } else if (k === 'fumee') {
    g.ellipse(x, y, r, r * .72).fill({ color: FUMEE, alpha: .34 * fin }).stroke({ color: 0x8e8474, width: 2.5, alpha: .5 * fin });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rand(s), d = i % 3 ? .82 : .4, e = 20 + rand(s) * 16, px = x + Math.cos(a + t * .12) * r * d, py = y + Math.sin(a + t * .12) * r * .62 * d - 10 - Math.sin(t * 1.3 + i) * 5, c = i % 3 ? haut : g; c.circle(px, py, e).fill({ color: i % 2 ? FUMEE : 0xeee9dc, alpha: (i % 3 ? .3 : .55) * fin }); }
  } else if (k === 'mine') {
    const on = calme || (t * 2.6 + rand(s)) % 1 < .5; g.ellipse(x, y, r, r * .72).stroke({ color: RED, width: 1.6, alpha: .28 }); g.ellipse(x, y + 2, 15, 7).fill({ color: INK, alpha: .35 }); g.moveTo(x - 13, y + 2).bezierCurveTo(x - 13, y - 15, x + 13, y - 15, x + 13, y + 2).closePath().fill(0x6b6a74).stroke({ color: INK, width: 3 }); g.roundRect(x - 16, y, 32, 5.5, 2.5).fill(0x3b3a42).stroke({ color: INK, width: 2.4 }); g.circle(x, y - 12, 4.6).fill(on ? 0xff5a3c : 0x7e1c10).stroke({ color: INK, width: 2 }); if (on) g.circle(x, y - 12, 10).fill({ color: 0xff5a3c, alpha: .3 });
  } else return false;
  return true;
}

/** États visibles autour d'un héros : fumée, armure en plus, sève */
export function etatTalent(low: Graphics, high: Graphics, x: number, y: number, f: number, t: number): void {
  if (f & HF.fumee) for (let i = 0; i < 4; i++) { const a = t * 1.4 + i * 1.571; high.circle(x + Math.cos(a) * 22, y - 18 + Math.sin(a) * 11, 10 + Math.sin(t * 3 + i) * 2).fill({ color: 0xeee9dc, alpha: .5 }); }
  if (f & HF.armure) { low.ellipse(x, y, 30, 12).stroke({ color: INK, width: 5.5 }).ellipse(x, y, 30, 12).stroke({ color: 0xdce6f2, width: 3 }); for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.094, px = x + Math.cos(a) * 30, py = y - 4 + Math.sin(a) * 12, g = Math.sin(a) >= 0 ? high : low; g.moveTo(px - 6.5, py - 8).lineTo(px, py - 10.5).lineTo(px + 6.5, py - 8).lineTo(px + 6, py).lineTo(px, py + 6.5).lineTo(px - 6, py).closePath().fill(GOLD).stroke({ color: INK, width: 2 }); } }
  if (f & HF.seve) { low.ellipse(x, y, 26, 10).stroke({ color: LEAF, width: 3, alpha: .9 }); for (let i = 0; i < 3; i++) { const e = (t * .8 + i / 3) % 1, px = x + Math.sin(e * 6 + i * 2.1) * 20, py = y - 4 - e * 46; high.moveTo(px, py + 6).quadraticCurveTo(px - 6, py, px, py - 7).quadraticCurveTo(px + 6, py, px, py + 6).fill({ color: 0x6fa04c, alpha: 1 - e }).stroke({ color: INK, width: 1.4, alpha: 1 - e }); } }
}

/** L'attaque part. Rend faux si elle n'est pas d'ici. */
export function coupTalent(o: Outils, e: Coup, b: Snap): boolean {
  const { x, y, x2, y2, r } = e, dit = (s: string, f = 'pwO', px = x, py = y) => o.pop(px, py - 74, s, f, 24, .9, 22), tous = (c: number) => { for (const h of b.pl[e.p]?.h ?? []) if (!h[3]) o.ring(h[0], h[1], 36, c, .7, 5); };
  const pluie = (k: string, px: number, py: number, n: number, v: number, size = .55) => { for (let i = 0; i < n; i++) o.bit(k, px, py - 14, 0xffffff, size, .8, Math.cos(i * 2.4) * v, Math.sin(i * 2.4) * v * .7 - 50); };
  const trace = (c: number, w: number) => o.fx(.34, (g, k) => { g.moveTo(x + (x2 - x) * k, y + (y2 - y) * k - 12).lineTo(x2, y2 - 12).stroke({ color: c, width: w * (1 - k), alpha: .8, cap: 'round' }); }, true);
  switch (e.id) {
    case 'diablotin': o.ring(x, y, r, 0xe8602c, .5); break;
    case 'portail': o.ring(x2, y2, r, VIOLET, .6, 9); break;
    case 'demon': o.secoue(.5); o.ring(x2, y2, 82, VIOLET, .8, 11); for (let i = 0; i < 9; i++) o.bit('gemme', x2, y2 - 12, LILAS, .5, .7, Math.cos(i * .7) * 150, Math.sin(i * .7) * 100 - 50); dit('Vous avez appelé ?', 'pwR', x2, y2 - 34); break;
    case 'dos': trace(0x5e4b73, 26); o.fx(.3, (g, k) => { for (const q of [-.6, .6]) { const l = 42 * Math.min(1, k * 3), c = Math.cos(q + .8), n = Math.sin(q + .8); for (const [col, w] of [[INK, 10], [CREAM, 5]]) g.moveTo(x2 - c * l, y2 - 20 - n * l).lineTo(x2 + c * l, y2 - 20 + n * l).stroke({ color: col, width: w * (1 - k), cap: 'round' }); } }); dit('Coucou !', 'pwR', x2, y2); break;
    case 'danse': o.ring(x, y, 80, CREAM, .4, 7); o.fx(.4, (g, k) => { for (let i = 0; i < 4; i++) { const a = k * 7 + i * 1.571, q = 34 + k * 26; g.moveTo(x + Math.cos(a) * q, y - 14 + Math.sin(a) * q * .7).arc(x, y - 14, q, a, a + .9).stroke({ color: CREAM, width: 7 * (1 - k), alpha: 1 - k }); } }); break;
    case 'fumigene': o.ring(x, y, r, FUMEE, .6, 12); dit('Pouf !', 'pwK'); break;
    case 'tourelle': o.ring(x2, y2, 46, 0x8e938f, .5); for (let i = 0; i < 6; i++) o.bit('boulon', x2, y2 - 16, 0xffffff, .5, .6, (Math.random() - .5) * 170, -90 - Math.random() * 80, 380); dit('Clac !', 'pwK', x2, y2); break;
    case 'mines': dit('Ne marchez pas là !', 'pwR'); break;
    case 'baril': o.ring(x2, y2, 50, 0xa8643a, .5); dit('Ça sent quoi ?', 'pwO', x2, y2); break;
    case 'terresainte': o.secoue(.6); o.ring(x, y, r, GOLD, .7, 14); o.ring(x, y, r * .6, CREAM, .5, 9); o.fx(.6, (g, k) => { const w = 60 * (1 - k); g.poly([x - w * .5, y - 330, x + w * .5, y - 330, x + w, y, x - w, y]).fill({ color: 0xfff3bf, alpha: .7 * (1 - k) }); }); dit('Amen !'); break;
    case 'hardi': o.ring(x, y, r, GOLD, .7, 9); tous(BLUE); dit('Hardis !', 'pwR'); break;
    case 'jugement': o.secoue(.8); o.fx(.55, (g, k) => { const d = Math.min(1, k * 4), py = y2 - 210 * (1 - d) - 6, al = k > .55 ? (1 - k) / .45 : 1; g.poly([x2 - 26, y2 - 300, x2 + 26, y2 - 300, x2 + 40, y2, x2 - 40, y2]).fill({ color: 0xfff3bf, alpha: .45 * (1 - k) }); g.roundRect(x2 - 6, py - 92, 12, 60, 4).fill({ color: 0x8a5230, alpha: al }).stroke({ color: INK, width: 4, alpha: al }); g.roundRect(x2 - 40, py - 46, 80, 42, 6).fill({ color: 0xdce6f2, alpha: al }).stroke({ color: INK, width: 5, alpha: al }); for (const q of [-40, 27]) g.rect(x2 + q, py - 46, 13, 42).fill({ color: GOLD, alpha: al }).stroke({ color: INK, width: 3, alpha: al }); }); setTimeout(() => o.ring(x2, y2, r, GOLD, .5, 13), 130); dit('Coupable !', 'pwR', x2, y2 - 40); break;
    case 'ours': o.secoue(.6); trace(0x7e5230, 38); o.ring(x2, y2, r, LEAF, .5, 9); pluie('feuille', x2, y2, 9, 130); dit('Groaaar !', 'pwR', x2, y2 - 20); break;
    case 'seve': tous(LEAF); pluie('feuille', x, y, 6, 80); break;
    case 'racines': o.ring(x2, y2, r, 0x6fa04c, .5, 8); o.fx(1.15, (g, k) => { const m = Math.min(1, k * 5), al = k > .75 ? (1 - k) * 4 : 1; for (const [c, w] of [[INK, 9], [0x7e5230, 4.5]]) for (let i = 0; i < 9; i++) { const a = i * .698 + .3, d = i % 3 ? r * .74 : r * .3, px = x2 + Math.cos(a) * d, py = y2 + Math.sin(a) * d * .75, s = i % 2 ? 1 : -1, h = (34 + (i % 3) * 9) * m; g.moveTo(px - s * 12, py + 4).bezierCurveTo(px - s * 14, py - h * .7, px + s * 12, py - h * .6, px + s * 5, py - h).quadraticCurveTo(px + s * 1, py - h - 9 * m, px - s * 7, py - h - 2).stroke({ color: c, width: w, alpha: al, cap: 'round' }); } }); break;
    case 'ritournelle': o.ring(x, y, r, 0x2f5aae, .8, 7); o.ring(x, y, r * .6, GOLD, .6); pluie('note', x, y, 8, 110, .8); dit('La la la !'); break;
    case 'bis': tous(GOLD); pluie('note', x, y, 5, 80, .8); dit('Bis !', 'pwR'); break;
    case 'berceuse': o.ring(x, y, r, LILAS, 1, 9); o.ring(x, y, r * .65, 0x2f5aae, .8); pluie('note', x, y, 6, 90, .7); dit('Dodo…'); break;
    default: return false;
  }
  return true;
}
