// Effets des six héros arrivés en 1.10 : marmite, rayons, bibliothèque, mur invisible, duels, amendes. Même partage que talents.ts.
import type { Graphics } from 'pixi.js';
import { F, HF, coins, rand, type Seeded, type Snap } from '@pw/engine';
import type { Outils } from './talents';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, BLUE = 0x5f9be0, LEAF = 0x9ccb5a, CUIVRE = 0xc97a2e, ACIER = 0xdce6f2, FUMEE = 0xe6e0d2;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];
const LATIN = ['Veni, vidi, wouafi !', 'Errare caninum est !', 'Carpe ossem !', 'Cave canem !', 'In vino niche !', 'Tu quoque, minou ?', 'Alea canis est !', 'Mens sana in truffa sana !'];
/** Rayon de l'automate : plus il chauffe, plus il est large et clair */
export function rayon(g: Graphics, x: number, y: number, x2: number, y2: number, w: number, al = 1): void { for (const [c, e] of [[INK, w + 5], [RED, w], [0xff8a3c, w * .6], [CREAM, w * .28]]) g.moveTo(x, y).lineTo(x2, y2).stroke({ color: c, width: Math.max(1.4, e), alpha: al, cap: 'round' }); }

/** Zones de ces héros. Rend faux si la sorte n'est pas d'ici. */
export function zoneTroupe(g: Graphics, haut: Graphics, z: Snap['z'][number], t: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z, s: Seeded = { rs: id * 7919 }, fin = Math.min(1, u * 12, (1 - u) / .12), C = Math.cos(a), S = Math.sin(a);
  if (k === 'marmite') {
    const ry = r * .72; g.ellipse(x, y, r, ry).fill({ color: 0xe9a24a, alpha: .2 * fin }).stroke({ color: CUIVRE, width: 3, alpha: .8 * fin }); for (let i = 0; i < 3; i++) { const f = calme ? (i + 1) / 3 : (t * .35 + i / 3) % 1; g.ellipse(x, y, r * f, ry * f).stroke({ color: CREAM, width: 3, alpha: (1 - f) * .8 * fin }); }
    for (let i = 0; i < 9; i++) { const f = (t * .5 + rand(s)) % 1, q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * .86, px = x + Math.cos(q) * d * r, py = y + Math.sin(q) * d * ry; haut.moveTo(px, py - f * 34).quadraticCurveTo(px - 7, py - 10 - f * 34, px, py - 18 - f * 34).quadraticCurveTo(px + 7, py - 27 - f * 34, px, py - 36 - f * 34).stroke({ color: i % 2 ? CREAM : 0xf2c54b, width: 4, alpha: (1 - f) * .75 * fin, cap: 'round' }); }
  } else if (k === 'balai') {
    const e = a - w + 2 * w * Math.min(1, u), y0 = y - 26; g.moveTo(x, y).arc(x, y, r, a - w, e).closePath().fill({ color: 0xff8a3c, alpha: .26 }); rayon(haut, x + Math.cos(e) * 24, y0 + Math.sin(e) * 24, x + Math.cos(e) * r, y0 + 20 + Math.sin(e) * r, 13 + Math.sin(t * 40) * 2);
    haut.star(x + Math.cos(e) * r, y0 + 20 + Math.sin(e) * r, 7, 17, 8, t * 9).fill(CREAM).stroke({ color: RED, width: 3 });
  } else if (k === 'miroirs') {
    const p = coins({ x, y, r, a }), l = calme ? 6 : 6 + Math.sin(t * 30) * 1.4; for (let i = 0; i < 3; i++) { const q = p[(i + 1) % 3]; rayon(haut, p[i].x, p[i].y - 24, q.x, q.y - 24, l, fin); g.moveTo(p[i].x, p[i].y).lineTo(q.x, q.y).stroke({ color: RED, width: 5, alpha: .2 * fin }); }
    for (const q of p) { g.ellipse(q.x, q.y + 1, 15, 6).fill({ color: INK, alpha: .3 * fin }); haut.moveTo(q.x, q.y - 4).lineTo(q.x, q.y).stroke({ color: INK, width: 7, alpha: fin, cap: 'round' }); haut.ellipse(q.x, q.y - 26, 15, 22).fill({ color: GOLD, alpha: fin }).stroke({ color: INK, width: 3.4, alpha: fin }); haut.ellipse(q.x, q.y - 26, 10, 16.5).fill({ color: 0xbfe6ee, alpha: fin }).stroke({ color: INK, width: 2, alpha: fin }); haut.moveTo(q.x - 4, q.y - 24).lineTo(q.x + 2, q.y - 34).stroke({ color: 0xffffff, width: 3, alpha: fin, cap: 'round' }); }
  } else if (k === 'ikoa') { // la bibliothèque est un dessin à part : ici, seulement l'ombre de l'endroit où elle va tomber
    if (u < .245) { const m = u / .245, P = (l: number, q: number) => [x + C * l - S * q, y + S * l + C * q]; g.poly([...P(0, -w), ...P(r, -w), ...P(r, w), ...P(0, w)]).fill({ color: INK, alpha: .12 + .2 * m }).stroke({ color: CREAM, width: 3, alpha: .8 }); }
  } else if (k === 'lecture') {
    const ry = r * .72; g.ellipse(x, y, r, ry).fill({ color: 0x2f5aae, alpha: .2 * fin }).stroke({ color: INK, width: 7, alpha: .75 * fin }).ellipse(x, y, r, ry).stroke({ color: GOLD, width: 3.4, alpha: fin }).ellipse(x, y, r * .86, ry * .86).stroke({ color: GOLD, width: 1.8, alpha: .8 * fin });
    for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283 + (calme ? 0 : t * .16), px = x + Math.cos(q) * r * .93, py = y + Math.sin(q) * ry * .93; g.moveTo(px, py - 2).quadraticCurveTo(px - 5, py - 7, px - 11, py - 4).lineTo(px - 11, py + 5).quadraticCurveTo(px - 5, py + 2, px, py + 6).quadraticCurveTo(px + 5, py + 2, px + 11, py + 5).lineTo(px + 11, py - 4).quadraticCurveTo(px + 5, py - 7, px, py - 2).closePath().fill({ color: CREAM, alpha: fin }).stroke({ color: INK, width: 1.8, alpha: fin }); }
    for (let i = 0; i < 7; i++) { const f = (t * .3 + rand(s)) % 1, q = rand(s) * 6.283, d = Math.sqrt(rand(s)) * .75, px = x + Math.cos(q) * d * r + Math.sin(t * 1.6 + i) * 9, py = y + Math.sin(q) * d * ry - f * 62, e = Math.sin(t * 2 + i) * .5, c = Math.cos(e) * 7, n = Math.sin(e) * 7; haut.poly([px - c - 3, py - n - 5, px + c - 3, py + n - 5, px + c + 3, py + n + 5, px - c + 3, py - n + 5]).fill({ color: CREAM, alpha: (1 - f) * fin }).stroke({ color: INK, width: 1.5, alpha: (1 - f) * fin }); }
  } else if (k === 'botte') {
    const n = Math.min(3, Math.floor(u * .56 / .17) + 1), v = Math.min(1, (u * .56 - (n - 1) * .17) / .17), l = r * Math.min(1, v * 2.4), gros = n >= 3; const o = n === 1 ? -9 : n === 2 ? 9 : 0, x0 = x - S * o, y0 = y - 18 + C * o;
    for (const [c, e] of [[INK, gros ? 15 : 10], [gros ? GOLD : ACIER, gros ? 9 : 5], [0xffffff, gros ? 4 : 2]]) haut.moveTo(x0 + C * l * .2, y0 + S * l * .2).lineTo(x0 + C * l, y0 + S * l).stroke({ color: c, width: e, alpha: 1 - v * .7, cap: 'round' }); if (gros) haut.star(x0 + C * l, y0 + S * l, 6, 20, 7, t * 6).fill({ color: CREAM, alpha: 1 - v * .6 }).stroke({ color: INK, width: 2.4, alpha: 1 - v * .6 });
  } else if (k === 'mur') { // un mur invisible : on n'en voit que les arêtes, des briques au trait et des traces de mains
    const E = 9, H = 58, al = (.72 + (calme ? 0 : Math.sin(t * 3) * .12)) * fin, P = (l: number, e: number, h: number) => [x - S * l + C * e, y + C * l + S * e - h], face = S >= 0 ? E : -E, bout = C >= 0 ? w : -w, B = 0xffffff, V = 0xcfeaf6;
    g.poly([...P(-w, -E - 3, -3), ...P(w, -E - 3, -3), ...P(w, E + 3, -3), ...P(-w, E + 3, -3)]).fill({ color: INK, alpha: .3 * fin });
    for (const [p, v] of [[[...P(-w, face, 0), ...P(w, face, 0), ...P(w, face, H), ...P(-w, face, H)], .42], [[...P(bout, -E, 0), ...P(bout, E, 0), ...P(bout, E, H), ...P(bout, -E, H)], .5], [[...P(-w, -E, H), ...P(w, -E, H), ...P(w, E, H), ...P(-w, E, H)], .62]] as [number[], number][]) haut.poly(p).fill({ color: V, alpha: v * fin }).stroke({ color: INK, width: 5, alpha: .4 * al }).poly(p).stroke({ color: B, width: 2.8, alpha: al });
    const n = Math.max(3, Math.round(w / 15)), trait = (a1: number[], b1: number[]) => haut.moveTo(a1[0], a1[1]).lineTo(b1[0], b1[1]).stroke({ color: B, width: 1.8, alpha: al * .85 }); for (let q = 1; q < 4; q++) trait(P(-w, face, H * q / 4), P(w, face, H * q / 4));
    if (Math.abs(S) > .3) { for (let q = 0; q < 4; q++) for (let i = 1; i < n; i++) { const l = -w + (i - (q % 2 ? .5 : 0)) * 2 * w / n; trait(P(l, face, H * q / 4), P(l, face, H * (q + 1) / 4)); } } else for (let i = 1; i < n; i++) trait(P(-w + i * 2 * w / n, -E, H), P(-w + i * 2 * w / n, E, H));
    if (Math.abs(S) > .3) for (const l of [-w * .55, w * .3]) { const [mx, my] = P(l, face, 32); haut.circle(mx, my, 5).fill({ color: B, alpha: al }); for (let i = 0; i < 4; i++) { const q = -2.3 + i * .5; haut.moveTo(mx + Math.cos(q) * 4, my + Math.sin(q) * 4).lineTo(mx + Math.cos(q) * 11, my + Math.sin(q) * 11).stroke({ color: B, width: 3, alpha: al, cap: 'round' }); } }
  } else return false;
  return true;
}
/** La bibliothèque : debout et tremblante, puis par terre */
export const etagere = (z: Snap['z'][number], t: number) => { const [, , x, y, r, a, , u] = z, tombe = u >= .245, m = u / .245, C = Math.cos(a); return { k: tombe ? 'chute' : 'etagere', x: tombe ? x + C * r / 2 : x + Math.sin(t * 46) * 2.4, y: tombe ? y + Math.sin(a) * r / 2 : y + 4, rot: tombe ? a : Math.abs(C) > .3 ? m ** 3 * .7 * Math.sign(C) : 0, al: u > .84 ? (1 - u) / .16 : 1, k2: tombe ? r / 200 : .7 }; };

/** États visibles sur un héros */
export function etatTroupe(low: Graphics, high: Graphics, x: number, y: number, f: number, t: number): void {
  if (f & HF.surch) for (let i = 0; i < 5; i++) { const e = (t * 1.3 + i / 5) % 1; high.circle(x + Math.sin(i * 2.4) * 15 * (1 + e), y - 44 - e * 46, 7 + e * 8).fill({ color: FUMEE, alpha: .75 * (1 - e) }).stroke({ color: INK, width: 1.4, alpha: .35 * (1 - e) }); }
  if (f & HF.renv) { low.ellipse(x, y, 36, 15).stroke({ color: INK, width: 6 }).ellipse(x, y, 36, 15).stroke({ color: 0x8e938f, width: 3 }); for (let i = 0; i < 2; i++) { const a = t * 7 + i * 3.1416, px = x + Math.cos(a) * 38, py = y - 16 + Math.sin(a) * 15, g = Math.sin(a) >= 0 ? high : low; g.circle(px, py, 10).fill(0x4a4852).stroke({ color: INK, width: 2.6 }).circle(px, py, 6).fill(0x8e8c98); } }
  if (f & HF.rip) { low.ellipse(x, y, 34, 14).stroke({ color: INK, width: 6 }).ellipse(x, y, 34, 14).stroke({ color: ACIER, width: 3.2 }); const e = (t * 1.6) % 1, a = -1.2 + e * 2.4; high.moveTo(x - 24, y - 6).lineTo(x + 22, y - 54).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(x - 24, y - 6).lineTo(x + 22, y - 54).stroke({ color: 0xffffff, width: 2.6, cap: 'round' }); high.star(x + a * 18, y - 30 - a * 20, 4, 9, 2.6).fill(0xffffff).stroke({ color: INK, width: 1.2 }); }
  if (f & HF.duel) low.ellipse(x, y, 31, 12.5).stroke({ color: INK, width: 6 }).ellipse(x, y, 31, 12.5).stroke({ color: RED, width: 3.4 });
  if (f & HF.feint) { low.ellipse(x, y + 2, 42, 14).fill({ color: INK, alpha: .22 }); for (let i = 0; i < 3; i++) { const e = (t * .5 + i / 3) % 1; high.star(x + Math.sin(i * 2.1 + t) * 18, y - 20 - e * 44, 5, 6, 2.6, t).fill({ color: CREAM, alpha: 1 - e }).stroke({ color: INK, width: 1.2, alpha: 1 - e }); } }
}
/** États visibles sur un monstre : provoqué en duel, effrayé, en retard de prêt. `h` : hauteur de sa tête */
export function etatMonstre(low: Graphics, high: Graphics, x: number, y: number, r: number, h: number, f: number, t: number): void {
  if (f & F.duel) { const e = r * 1.3; low.ellipse(x, y, e, e * .42).stroke({ color: INK, width: 7 }).ellipse(x, y, e, e * .42).stroke({ color: RED, width: 4 }); for (const s of [-1, 1]) for (const [c, w] of [[INK, 7], [ACIER, 3.4]]) high.moveTo(x - s * 13, y - h - 6).lineTo(x + s * 13, y - h - 32).stroke({ color: c, width: w, cap: 'round' }); }
  if (f & F.retard) { const py = y - h - 20 + Math.sin(t * 4) * 2; high.roundRect(x - 12, py - 16, 24, 30, 3).fill(CREAM).stroke({ color: INK, width: 2.8 }); high.rect(x - 8, py - 11, 16, 5).fill(RED); high.moveTo(x - 7, py - 1).lineTo(x + 7, py - 1).moveTo(x - 7, py + 5).lineTo(x + 3, py + 5).stroke({ color: INK, width: 2, alpha: .7 }); }
  if (f & F.peur) for (const s of [-1, 1]) { const e = (t * 2.4 + (s > 0 ? .5 : 0)) % 1; high.moveTo(x + s * (r * .7 + e * 12), y - h * .8 - e * 12).lineTo(x + s * (r * .7 + 7 + e * 12), y - h * .8 - 9 - e * 12).stroke({ color: BLUE, width: 4, alpha: 1 - e, cap: 'round' }); }
}

interface Coup { id: string; x: number; y: number; x2: number; y2: number; r: number; p: number }
/** L'attaque part. Rend faux si elle n'est pas d'ici. */
export function coupTroupe(o: Outils, e: Coup, b: Snap): boolean {
  const { x, y, x2, y2, r } = e, dit = (s: string, f = 'pwO', px = x, py = y, z = 24, d = .9) => o.pop(px, py - 74, s, f, z, d, 22), tous = (c: number) => { for (const h of b.pl[e.p]?.h ?? []) if (!h[3]) o.ring(h[0], h[1], 36, c, .7, 5); };
  const trace = (c: number, w: number) => o.fx(.34, (g, k) => { g.moveTo(x + (x2 - x) * k, y + (y2 - y) * k - 12).lineTo(x2, y2 - 12).stroke({ color: c, width: w * (1 - k), alpha: .8, cap: 'round' }); }, true), gerbe = (k: string, n: number, v: number, z = .5, c = 0xffffff) => { for (let i = 0; i < n; i++) o.bit(k, x2, y2 - 16, c, z, .7, Math.cos(i * 2.4) * v, Math.sin(i * 2.4) * v * .6 - 70, 220); };
  switch (e.id) {
    case 'correction': trace(0xd9a066, 24); o.secoue(.35); o.fx(.35, (g, k) => { const q = 26 * (1 - k * .4); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) g.poly([x2 + i * 9 - 5, y2 - 22 + s * (q * (1 - k) + 12), x2 + i * 9 + 5, y2 - 22 + s * (q * (1 - k) + 12), x2 + i * 9, y2 - 22 + s * q * (1 - k)]).fill({ color: CREAM, alpha: 1 - k }).stroke({ color: INK, width: 2, alpha: 1 - k }); }); dit(auHasard(['Faute !', 'On accorde !', 'Sic !']), 'pwR', x2, y2); break;
    case 'rapporte': trace(0xd9a066, 30); o.ring(x2, y2, r, GOLD, .5, 7); dit(auHasard(['Je restitue !', 'Une sphère !']), 'pwK', x2, y2); break;
    case 'citation': o.ring(x, y, r, GOLD, .7, 8); o.ring(x, y, r * .65, CREAM, .6, 6); dit(auHasard(LATIN), 'pwR', x, y - 10, 27, 1.7); break;
    case 'marmite': o.ring(x, y, r, CUIVRE, .6, 9); dit('À table !', 'pwO'); break;
    case 'poele': { const a = Math.atan2(y2 - y, x2 - x); o.secoue(.5); o.fx(.3, (g, k) => { g.moveTo(x, y - 12).arc(x, y - 12, r * (.5 + .5 * Math.min(1, k * 3)), a - 1.05, a + 1.05).closePath().fill({ color: 0xc9c4b6, alpha: .6 * (1 - k) }).stroke({ color: INK, width: 3, alpha: 1 - k }); }); dit('Bong !', 'pwR', x2, y2); break; }
    case 'platdujour': { const l = [r & 1 ? 'Piment' : '', r & 2 ? 'Ragoût' : '', r & 4 ? 'Café' : ''].filter(Boolean); tous(r & 1 ? RED : r & 2 ? BLUE : GOLD); dit(`${l.join(' et ')} !`, 'pwO', x, y, 26, 1.3); break; }
    case 'grandrayon': o.secoue(.4); dit('Une bougie !', 'pwO'); break;
    case 'miroirs': dit(auHasard(['Souriez !', 'Miroir !']), 'pwO', x2, y2); break;
    case 'purge': o.ring(x, y, r, FUMEE, .6, 16); o.ring(x, y, r * .6, CREAM, .5, 10); o.fx(.7, (g, k) => { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, d = r * (.3 + .75 * k); g.circle(x + Math.cos(a) * d, y - 14 + Math.sin(a) * d * .7, 13 + k * 9).fill({ color: FUMEE, alpha: .7 * (1 - k) }); } }); dit('Pschiiit !', 'pwK'); break;
    case 'ikoa': dit('Bibliothèque IKOA !', 'pwO', x, y, 24, 1.2); break;
    case 'lecture': o.ring(x2, y2, r, GOLD, .7, 8); dit('On chuchote !', 'pwR', x2, y2, 22, 1.2); break;
    case 'retard': gerbe('bouquin', 1, 0, .6); o.ring(x2, y2, 46, RED, .5, 6); dit('EN RETARD !', 'pwR', x2, y2 - 20, 24, 1.1); break;
    case 'duel': o.ring(x2, y2, 60, RED, .6, 9); o.ring(x, y, 40, RED, .6, 7); dit('En garde !', 'pwR'); break;
    case 'botte': dit(auHasard(['Un, deux… trois !', 'Botte secrète !']), 'pwO'); break;
    case 'riposte': o.ring(x, y, 46, ACIER, .5, 7); dit('Je vous en prie…', 'pwK', x, y, 20, 1.1); break;
    case 'mur': o.ring(x2, y2, r, CREAM, .5, 6); dit('…', 'pwK'); break;
    case 'imitation': o.ring(x, y, 46, CREAM, .5, 7); dit('…', 'pwK'); break;
    case 'faitlemort': trace(CREAM, 26); o.fx(.4, (g, k) => { g.ellipse(x2, y2, 40 + k * 30, (40 + k * 30) * .4).stroke({ color: 0xc9b48c, width: 6 * (1 - k), alpha: 1 - k }); }, true); dit('…', 'pwK', x2, y2); break;
    default: return false;
  }
  return true;
}
/** Petits moments : le mur casse, un coup est rendu, une amende tombe. Rend faux si ce n'est pas d'ici. */
export function petitTroupe(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'crac': o.secoue(.4); o.fx(.6, (g, q) => { for (let i = 0; i < 12; i++) { const a = i * .53, d = 20 + q * 90, px = x + Math.cos(a) * d, py = y - 26 + Math.sin(a) * d * .6 + q * q * 40; g.poly([px - 6, py - 5, px + 7, py - 3, px + 2, py + 7]).fill({ color: 0xdff1f8, alpha: .8 * (1 - q) }).stroke({ color: 0xffffff, width: 2, alpha: 1 - q }); } }); o.pop(x, y - 60, 'Crac !', 'pwR', 26, 1, 22); break;
    case 'bonk': o.secoue(.3); o.pop(x, y - 60, 'Bonk !', 'pwR', 24, .9, 22); break;
    case 'toc': o.ring(x, y, 18, CREAM, .25, 4); break;
    case 'tchac': o.fx(.22, (g, q) => { g.star(x, y, 6, 16 * (1 + q), 6, q * 2).fill({ color: CREAM, alpha: 1 - q }).stroke({ color: INK, width: 2, alpha: 1 - q }); }); if (Math.random() < .4) o.pop(x, y - 26, 'Dong !', 'pwK', 17, .6, 18); break;
    case 'riposte': o.secoue(.3); o.fx(.3, (g, q) => { for (const s of [-1, 1]) for (const [c, w] of [[INK, 11], [CREAM, 5.5]]) g.moveTo(x - s * 30 * (1 - q * .3), y - 46).lineTo(x + s * 30 * (1 - q * .3), y + 6).stroke({ color: c, width: w * (1 - q), cap: 'round' }); }); o.pop(x, y - 66, 'Touché !', 'pwR', 24, .9, 22); break;
    case 'amende': o.ring(x, y, 40, GOLD, .6, 7); o.pop(x, y - 84, 'Amende !', 'pwR', 24, 1.2, 20); break;
    case 'duelgagne': o.ring(x, y, 60, GOLD, .7, 9); o.pop(x, y - 84, `Duel gagné ! Force +${p} %`, 'pwO', 22, 1.6, 20); break;
    case 'surprise': o.secoue(.5); o.ring(x, y, 112, CREAM, .5, 12); o.ring(x, y, 70, LEAF, .4, 7); break;
    case 'surchauffe': o.pop(x, y - 84, auHasard(['Trop de bougie !', 'Pschhh…']), 'pwR', 20, 1.2, 20); break;
    default: return false;
  }
  return true;
}
