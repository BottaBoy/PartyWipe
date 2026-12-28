// Le Bois Éteint à l'écran : le noir, percé d'un rond autour de chaque héros, les yeux qui attendent juste après, les lanternes, l'arène de l'Éteignoir et ses bruits.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { MOBS, PRES_LANT, R_BOUGIE, R_LANTERNE, R_LUCIOLE, type MobId, type Snap } from '@pw/engine';
import type { Outils } from './talents';
import { cadran } from './village';
const INK = 0x3a2010, CREAM = 0xfffbef, GOLD = 0xf2c54b, JAUNE = 0xffe05c, FEU = 0xff9a2c, NUIT = 0x0d0b1e;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

/** Un trou dans le noir. a : jusqu'où il perce, de 0 à 1 */
interface Trou { x: number; y: number; r: number; a: number }
/** Où sont les yeux sur chaque dessin : hauteur, écart, taille */
const YEUX: Partial<Record<MobId, [number, number, number]>> = { papillon: [80, 9, 7], penombre: [56, 13, 9], timide: [47, 11, 9], hibou: [70, 12, 9], croquemitaine: [119, 12.5, 8], eteignoir: [138, 14, 9], ombre: [84, 24, 10], squelette: [64, 11, 6], citrouille: [40, 13, 7], taupe: [50, 10, 5], pigeon: [70, 8, 6], troll: [84, 12, 6], noir: [66, 9, 6] };
/** Ce qui brille un peu dans le noir : on sait qu'il y a quelque chose, pas quoi */
const REFLET: Record<string, number> = { coffre: GOLD, mimique: GOLD, source: 0x9fe4ea, autel: 0xe0b0f0 };
const COTE = 220;

export class Noirceur {
  root = new Container(); /** Par-dessus le noir : les yeux, les reflets, le bord de l'arène */ g = new Graphics(); /** Les vraies lumières (on y voit) et les faibles (on y devine) */ private L: Trou[] = []; private faibles: Trou[] = [];
  private q: CanvasRenderingContext2D; private tex: Texture; private voile: Sprite; private rond: HTMLCanvasElement; private chaud: Texture; private lueurs: Sprite[] = []; private n = 0; private t = 0; /** Qui regarde sans jouer, ou tient l'encrier du Maître, devine tout le bois dans la pénombre */ private dehors = false; private zones: Snap['z'] = [];
  constructor() {
    const c = document.createElement('canvas'); c.width = c.height = COTE; this.q = c.getContext('2d')!; this.tex = Texture.from(c); this.voile = new Sprite(this.tex); this.root.addChild(this.voile);
    const faire = (l: [number, string][]) => { const e = document.createElement('canvas'), m = e.width = e.height = 128, k = e.getContext('2d')!, d = k.createRadialGradient(m / 2, m / 2, 0, m / 2, m / 2, m / 2); for (const [a, b] of l) d.addColorStop(a, b); k.fillStyle = d; k.fillRect(0, 0, m, m); return e; };
    this.rond = faire([[0, 'rgba(0,0,0,1)'], [.6, 'rgba(0,0,0,1)'], [.78, 'rgba(0,0,0,.78)'], [.9, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,0)']]); this.chaud = Texture.from(faire([[0, 'rgba(255,196,104,.85)'], [.5, 'rgba(255,168,72,.34)'], [1, 'rgba(255,150,50,0)']]));
    this.root.addChild(this.g);
  }
  /** Relève toutes les lumières de l'image, avant de dessiner qui que ce soit */
  allume(a: Snap, b: Snap, k: number, me: string, off: { x: number; y: number }, dt: number, calme: boolean): void {
    this.t += dt; this.L = []; this.faibles = []; this.n = 0; this.g.clear(); this.zones = b.z; const t = calme ? 0 : this.t, tremble = (i: number) => 1 + (Math.sin(t * 7 + i * 2.3) * .012 + Math.sin(t * 17 + i) * .008), V = b.bois; if (!V) return; this.dehors = !b.pl.some((p) => p.id === me);
    b.pl.forEach((p, i) => { const o = a.pl[i], mien = p.id === me, feu = (V.t[i] ?? 0) > 0; p.h.forEach((h, j) => { const r0 = a.bois?.v[i]?.[j] ?? 0, r1 = V.v[i]?.[j] ?? 0, r = r0 + (r1 - r0) * k; if (r < 6) return; const q = o?.h[j] ?? h, x = q[0] + (h[0] - q[0]) * k + (mien ? off.x : 0), y = q[1] + (h[1] - q[1]) * k + (mien ? off.y : 0); this.L.push({ x, y: y - 14, r: r * tremble(i * 5 + j), a: 1 }); if (feu && !j) this.lueur(x, y - 20, r * .95, .3); }); if (feu) { const j = p.h.findIndex((h) => !h[3]), h = p.h[j], q = o?.h[j] ?? h; if (h && (V.t[i] > 5 || calme || Math.sin(this.t * 14) > -.2)) this.tenue(q[0] + (h[0] - q[0]) * k + (mien ? off.x : 0) + 34, q[1] + (h[1] - q[1]) * k + (mien ? off.y : 0) - 34, t + i); } });
    for (const c of b.c) { const [id, kind, x, y, st] = c; if (st === 2 && (kind === 'lanterne' || kind === 'bougie')) { const r = kind === 'lanterne' ? R_LANTERNE : R_BOUGIE; this.L.push({ x, y: y - 20, r: r * tremble(id), a: 1 }); this.lueur(x, y - (kind === 'lanterne' ? 72 : 60), r * .9, .42); } else if (kind === 'torche') { this.faibles.push({ x, y: y - 14, r: 78 * tremble(id), a: .95 }); this.lueur(x, y - 24, 90, .5); } else if (kind !== 'lanterne') this.faibles.push({ x, y: y - 26, r: kind === 'porte' ? 130 : 92, a: .72 }); }
    const o = new Map(a.m.map((m) => [m[0], m])); for (const m of b.m) if (m[1] === 'luciole') { const p = o.get(m[0]) ?? m, x = p[2] + (m[2] - p[2]) * k, y = p[3] + (m[3] - p[3]) * k; this.L.push({ x, y: y - 24, r: R_LUCIOLE * 1.15, a: 1 }); this.lueur(x, y - 26, 74, .5); }
  }
  /** La torche que porte l'équipe, à côté de son premier héros debout. Elle clignote quand elle va s'éteindre. */
  private tenue(x: number, y: number, t: number): void { const g = this.g, f = 17 + Math.sin(t * 11) * 2.5, p = Math.sin(t * 7) * 2; g.moveTo(x - 3, y + 24).lineTo(x + 2, y).stroke({ color: INK, width: 10, cap: 'round' }).moveTo(x - 3, y + 24).lineTo(x + 2, y).stroke({ color: 0x9a6236, width: 5, cap: 'round' }); g.moveTo(x - 8, y + 1).quadraticCurveTo(x - 12, y - f * .7, x + 2 + p, y - f * 1.7).quadraticCurveTo(x + 15, y - f * .6, x + 11, y + 1).closePath().fill(FEU).stroke({ color: INK, width: 2.8, join: 'round' }); g.moveTo(x - 3, y).quadraticCurveTo(x - 5, y - f * .5, x + 2 + p * .5, y - f).quadraticCurveTo(x + 8, y - f * .4, x + 6, y).closePath().fill(0xfff0a0); }
  private lueur(x: number, y: number, r: number, al: number): void { let s = this.lueurs[this.n]; if (!s) { s = new Sprite(this.chaud); s.anchor.set(.5); s.blendMode = 'add'; this.root.addChildAt(s, 1); this.lueurs.push(s); } this.n++; s.visible = true; s.position.set(x, y); s.scale.set(r * 2 / 128); s.alpha = al; }
  /** Distance au bord de la lumière la plus proche : négative quand on est dedans */
  loin(x: number, y: number): number { let d = 1e9; for (const f of this.L) d = Math.min(d, Math.hypot(f.x - x, f.y + 14 - y) - f.r); return d; }
  /** La même règle que le moteur : on ne vise que ce qui est éclairé */
  voit(x: number, y: number, k: MobId): boolean { return this.dehors || this.loin(x, y) < MOBS[k].r * .6; }
  /** Deux yeux dans le noir. Plus ils sont loin de la lumière, moins on les voit. `vise` : un tireur caché retient son souffle, et ses yeux s'allument. */
  yeux(id: number, k: MobId, x: number, y: number, s: number, gauche: boolean, gros: boolean, vise = false): void {
    if (vise) { s *= 1.35; const p = .5 + Math.sin(this.t * 16) * .5; this.g.circle(x, y - 26 * s, 34 + p * 8).fill({ color: 0xff5a3c, alpha: .2 + p * .14 }).stroke({ color: 0xff7a4c, width: 4, alpha: .9 }); }
    const d = this.loin(x, y), al = gros || vise ? 1 : Math.max(0, Math.min(1, 1.15 - d / 330)); if (al < .04) return; if (gros) this.faibles.push({ x, y: y - 100, r: 150, a: .42 });
    const [h, e, r] = YEUX[k] ?? [58, 11, 6.5], cligne = Math.sin(this.t * 1.1 + id * 2.7) > .965 ? .12 : 1, X = x + (gauche ? -2.5 : 2.5) * s; for (const q of [-e, e]) this.g.ellipse(X + q * s, y - h * s, r * s, r * 1.1 * s * cligne).fill({ color: vise ? 0xff6a4a : gros ? 0xffa040 : JAUNE, alpha: al }); if (cligne === 1) for (const q of [-e, e]) this.g.circle(X + q * s + (gauche ? -1.6 : 1.6) * s, y - h * s + s, r * .42 * s).fill({ color: NUIT, alpha: al });
  }
  /** Un petit éclat, pour un coffre ou une source qu'on n'éclaire pas encore */
  reflet(id: number, k: string, x: number, y: number, calme: boolean): void { const c = REFLET[k]; if (!c || this.loin(x, y) < 0) return; const u = calme ? .5 : (this.t * .55 + id * .37) % 1, s = Math.sin(u * Math.PI) ** 2 * 9; if (s > .6) this.g.star(x, y - 20, 4, s, s * .28, 0).fill({ color: c, alpha: .9 }); }
  /** Peint le noir de l'image : on couvre tout, puis on perce */
  peint(cx: number, cy: number, w: number, h: number): void {
    const q = this.q, x0 = cx - w / 2, y0 = cy - h / 2, sx = COTE / w, sy = COTE / h; for (let i = this.n; i < this.lueurs.length; i++) this.lueurs[i].visible = false;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, COTE, COTE); q.fillStyle = `rgba(13,11,30,${this.dehors ? .74 : .975})`; q.fillRect(0, 0, COTE, COTE); q.globalCompositeOperation = 'destination-out'; q.setTransform(sx, 0, 0, sy, -x0 * sx, -y0 * sy);
    const la = (f: Trou, r: number) => f.x + r > x0 && f.x - r < x0 + w && f.y + r > y0 && f.y - r < y0 + h; for (const f of [...this.faibles, ...this.L]) { const r = f.r * 1.1; if (!la(f, r)) continue; q.globalAlpha = f.a; q.drawImage(this.rond, f.x - r, f.y - r, r * 2, r * 2); }
    for (const [, k, x, y, r, a, e] of this.zones) { // ce qui va faire mal se voit toujours
      if (k === 'longueombre' || k === 'chinoise' || k === 'fil') continue; const mal = k === 'alerte' || k === 'cone' || k === 'ligne'; q.globalAlpha = mal ? .84 : .5; q.fillStyle = '#000'; q.beginPath(); if (k === 'cone') { q.moveTo(x, y); q.arc(x, y, r, a - e, a + e); } else if (k === 'ligne') { const c = Math.cos(a), n = Math.sin(a); q.moveTo(x - n * e, y + c * e); q.lineTo(x + c * r - n * e, y + n * r + c * e); q.lineTo(x + c * r + n * e, y + n * r - c * e); q.lineTo(x + n * e, y - c * e); } else q.arc(x, y, r, 0, 6.284); q.closePath(); q.fill();
    }
    this.tex.source.update(); this.voile.position.set(x0, y0); this.voile.scale.set(w / COTE, h / COTE);
  }
}

// ---------- les lanternes, les bougies
/** Autour d'une grande lanterne : le rond où se tenir, gris tant qu'on n'a pas de torche */
export function rondLant(low: Graphics, high: Graphics, x: number, y: number, st: number, u: number, torche: boolean, t: number, calme: boolean): void {
  if (st === 2) { const r = 220 + (calme ? 0 : Math.sin(t * 1.6) * 3); low.circle(x, y, r).fill({ color: JAUNE, alpha: .08 }).stroke({ color: GOLD, width: 3, alpha: .4 }); return; }
  const r = PRES_LANT + (calme ? 0 : Math.sin(t * (torche ? 4 : 2.2)) * 3), c = torche ? 0xd99a1c : 0x8a93a8; low.circle(x, y, r).fill({ color: torche ? GOLD : 0x9aa6c4, alpha: torche ? .24 : .12 }).stroke({ color: c, width: torche ? 5 : 3.5, alpha: .9 }); if (u > 0) { low.circle(x, y, r * u).fill({ color: GOLD, alpha: .42 }); cadran(high, x, y - 196, 19, u, FEU); }
}
/** Autour d'une grande bougie de l'arène */
export function rondBoug(low: Graphics, high: Graphics, r0: number, x: number, y: number, st: number, u: number, t: number, calme: boolean): void {
  if (st === 2) { low.circle(x, y, r0).stroke({ color: GOLD, width: 3, alpha: .55 }); return; } const r = r0 + (calme ? 0 : Math.sin(t * 5) * 3); low.circle(x, y, r).fill({ color: FEU, alpha: .22 }).stroke({ color: FEU, width: 5, alpha: .95 }); high.circle(x, y, r).stroke({ color: FEU, width: 3.5, alpha: .5 }); if (u > 0) { low.circle(x, y, r * u).fill({ color: GOLD, alpha: .45 }); cadran(high, x, y - 122, 17, u, FEU); }
}
/** Le bord de l'arène : de petites bougies tout autour. Chaque tiers brûle avec sa grande bougie. */
export function areneN(g: Graphics, x: number, y: number, r: number, ph: number, b: Snap, t: number, calme: boolean): void {
  const l = b.c.filter((c) => c[1] === 'bougie'), al = ph === 2 ? .5 : 1, n = 54; g.circle(x, y, r).stroke({ color: 0xd9a93a, width: 3, alpha: .5 * al });
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, pres = l.length ? l.reduce((m, c) => Math.hypot(c[2] - px, c[3] - py) < Math.hypot(m[2] - px, m[3] - py) ? c : m) : null, on = !pres || pres[4] === 2, h = 13 + i * 7 % 5 * 3; g.roundRect(px - 5, py - h, 10, h + 5, 2.5).fill({ color: on ? 0xfff6e3 : 0x8c8aa4, alpha: al }).stroke({ color: INK, width: 2, alpha: al });
    if (on) { const f = 10 + (calme ? 0 : Math.sin(t * 9 + i * 2.3) * 2.4); g.moveTo(px - 4.5, py - h - 1).quadraticCurveTo(px - 6, py - h - f * .8, px, py - h - f * 1.6).quadraticCurveTo(px + 6, py - h - f * .8, px + 4.5, py - h - 1).closePath().fill({ color: FEU, alpha: al }); g.circle(px, py - h - 4, 2.6).fill({ color: 0xfff0a0, alpha: al }); } else if (i % 3 === 0) { const e = calme ? .4 : (t * .5 + i * .13) % 1; g.circle(px + Math.sin(e * 6 + i) * 3, py - h - 4 - e * 18, 2 + e * 3).fill({ color: 0xb9c0d4, alpha: .5 * (1 - e) * al }); } }
}

// ---------- ce qui fait du bruit
const braises = (o: Outils, x: number, y: number, n: number, v = 170): void => { for (let i = 0; i < n; i++) o.bit('gemme', x, y, i % 3 ? FEU : JAUNE, .34, .7, Math.cos(i * 2.4) * v * (.4 + Math.random() * .7), Math.sin(i * 2.4) * v * .5 - 100, 240); };
export function petitN(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'torche': o.ring(x, y, 120, FEU, .6, 11); o.pop(x, y - 92, auHasard(['Une torche !', 'Ah, on y voit !', 'Fiat lux !']), 'pwO', 26, 1.2, 26); braises(o, x, y - 34, 8); break;
    case 'torchefin': o.pop(x, y - 96, auHasard(['Pfff…', 'Plus de torche !', 'Il fait noir…']), 'pwK', 24, 1.2, 22); break;
    case 'lanterne': o.secoue(.5); o.fx(1, (g, q) => { const e = 1 - (1 - q) ** 3; g.circle(x, y - 60, 40 + e * 420).fill({ color: 0xffe9a0, alpha: .4 * (1 - q) }).stroke({ color: JAUNE, width: 20 * (1 - q) + 2, alpha: 1 - q }); }); o.pop(x, y - 214, p > 3 ? 'LES QUATRE !' : 'LUMIÈRE !', 'pwO', 42, 1.8, 28); braises(o, x, y - 100, 14, 240); break;
    case 'bougie': o.ring(x, y, 100, FEU, .5, 10); o.pop(x, y - 128, auHasard(['Pof !', 'Rallumée !', 'Et une !']), 'pwO', 25, 1, 24); braises(o, x, y - 80, 6, 120); break;
    case 'rougit': o.pop(x, y - 66, auHasard(['Oh ! Pardon.', 'On m’a vu !', 'Je… euh…']), 'pwR', 19, 1.1, 20); for (let i = 0; i < 5; i++) o.bit('gemme', x + (Math.random() - .5) * 24, y - 44, 0xee7a62, .22, .6, (Math.random() - .5) * 60, -50 - Math.random() * 40, 60); break;
    case 'crachenoyau': o.fx(.3, (g, q) => { g.circle(x, y - 22, 8 + q * 22).stroke({ color: 0xffb08a, width: 5 * (1 - q) + 1, alpha: 1 - q }); }); break;
    case 'soufflee': o.pop(x, y - 128, auHasard(['Pffft !', 'Fuuut !']), 'pwK', 24, .9, 22); o.fx(.8, (g, q) => { for (let i = 0; i < 4; i++) g.circle(x + Math.sin(q * 6 + i * 2) * 9, y - 88 - q * 50 - i * 9, 6 + q * 9).fill({ color: 0xb9c0d4, alpha: .6 * (1 - q) }); }); break;
    case 'ebloui': o.secoue(.9); o.fx(.8, (g, q) => { const n = 16, R = 90 + (1 - (1 - q) ** 3) * 420; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .1, w = .07; g.moveTo(x + Math.cos(a) * 40, y - 60 + Math.sin(a) * 40).lineTo(x + Math.cos(a - w) * R, y - 60 + Math.sin(a - w) * R).lineTo(x + Math.cos(a + w) * R, y - 60 + Math.sin(a + w) * R).closePath(); } g.fill({ color: 0xfff0b0, alpha: .75 * (1 - q) }); g.circle(x, y - 60, 90 * (1 - q) + 20).fill({ color: 0xffffff, alpha: .8 * (1 - q) }); }); o.pop(x, y - 268, 'ÉBLOUI !', 'pwO', 50, 1.8, 28); break;
    case 'versailles': if (p === 0) break; o.secoue(1); o.fx(.7, (g, q) => { const R = 156 * (1 - (1 - q) ** 3); g.circle(x, y, R).fill({ color: NUIT, alpha: .6 * (1 - q) }).stroke({ color: 0x6c77a6, width: 16 * (1 - q) + 2, alpha: 1 - q }); g.circle(x, y, R * 2.6).stroke({ color: NUIT, width: 70 * (1 - q), alpha: .7 * (1 - q) }); }); o.pop(x, y - 250, 'CLIC !', 'pwR', 46, 1.4, 26); break;
    case 'coiffe': o.secoue(.7); o.ring(x, y, 104, 0xd9a93a, .5, 13); o.pop(x, y - 250, auHasard(['POC !', 'COIFFÉ !', 'ÉTEINT !']), 'pwR', 38, 1.1, 24); break;
    case 'bond': for (let i = 0; i < 6; i++) o.bit('gemme', x + (i - 2.5) * 18, y, 0x9aa89a, .4, .5, (i - 2.5) * 30, -40, 120); break;
    case 'factures': o.pop(x, y - 250, auHasard(['À PAYER !', 'ET LE CHAUFFAGE ?', 'RELANCE !', 'C’EST POUR QUI, ÇA ?']), 'pwR', 27, 1.2, 24); break;
    case 'grandsouffle': { const a = p / 100 - 7; o.secoue(.4); o.fx(.5, (g, q) => { for (let i = 0; i < 7; i++) { const e = a + (i - 3) * .15, d = 60 + q * 200 + i % 2 * 26, C = Math.cos(e), S = Math.sin(e); g.moveTo(x + C * d, y - 20 + S * d).lineTo(x + C * (d + 46), y - 20 + S * (d + 46)); } g.stroke({ color: CREAM, width: 7 * (1 - q) + 1, alpha: 1 - q, cap: 'round' }); }); o.pop(x, y - 250, 'FFFFFOUUU !', 'pwR', 32, 1.1, 24); break; }
    case 'nuee': o.pop(x, y - 250, auHasard(['Frrrrt !', 'À table, les mites !']), 'pwR', 28, 1.2, 24); break;
    default: return false;
  }
  return true;
}
