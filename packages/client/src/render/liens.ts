// Jouer ensemble, à l'écran : le trait qui part de celui qui aide, le nom au-dessus de chaque équipe, le bouclier du retour, le choc d'un coup au contact.
import { Container, Graphics, Text } from 'pixi.js';
import type { Ev, PartySnap } from '@pw/engine';
import type { Outils } from './talents';
import { CAMP_B } from './bataille';
const INK = 0x3a2010, CREAM = 0xfffbef, SOIN = 0x4fa62e, BONUS = 0xf0a81f;
/** Une couleur par joueur, dans l'ordre de la partie. Ni le vert de sa propre équipe, ni le rouge des monstres. */
export const COULEURS = ['#2F6FD6', '#D9771A', '#C23F86', '#178C86', '#8A5A2B', '#5B6B7A', '#D8AE12', '#6DB3E8'];
export const couleurDe = (pl: { id: string }[], id: string): string => COULEURS[Math.max(0, pl.findIndex((p) => p.id === id)) % COULEURS.length];
export const teinte = (c: string): number => parseInt(c.slice(1), 16);
type Lieu = (pi: number, hi: number) => { x: number; y: number } | null;
/** Du soin, ce sont des croix vertes ; un bonus, des étincelles dorées. Le trait suit les deux héros, même s'ils bougent. */
export function lien(o: Outils, e: Extract<Ev, { e: 'aide' }>, ou: Lieu, fort: boolean, calme: boolean): void {
  const [pi, hi] = e.de, c = e.k ? BONUS : SOIN, A = fort ? 1 : .55, src = ou(pi, hi); if (!src) return; const cibles = e.a.filter(([i, j]) => i !== pi || j !== hi).slice(0, 10); if (!cibles.length) return;
  if (fort) o.fx(.7, (g, k) => { const s = ou(pi, hi) ?? src, r = e.r * (calme ? 1 : 1 - (1 - Math.min(1, k * 1.8)) ** 3); g.ellipse(s.x, s.y, r, r * .9).stroke({ color: c, width: 3, alpha: .5 * (1 - k) }); }, true);
  o.fx(.85, (g, k) => {
    const s = ou(pi, hi) ?? src, fin = k > .7 ? (1 - k) / .3 : 1;
    for (const [i, j] of cibles) {
      const t = ou(i, j); if (!t) continue; const x0 = s.x, y0 = s.y - 30, x1 = t.x, y1 = t.y - 30, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 24 - Math.hypot(x1 - x0, y1 - y0) * .16, p = (u: number) => ({ x: (1 - u) ** 2 * x0 + 2 * u * (1 - u) * mx + u * u * x1, y: (1 - u) ** 2 * y0 + 2 * u * (1 - u) * my + u * u * y1 }), n = Math.min(1, k * 2.6);
      for (const [w, col, al] of [[7, INK, .35], [3.6, c, .95]]) { g.moveTo(x0, y0); for (let u = 1; u <= 10; u++) { const q = p(u / 10 * n); g.lineTo(q.x, q.y); } g.stroke({ color: col, width: w, alpha: al * fin * A, cap: 'round', join: 'round' }); }
      if (!calme) for (let u = 0; u < 3; u++) { const q = p(Math.min(1, Math.max(0, k * 1.9 - u * .16))), z = 6; if (e.k) g.star(q.x, q.y, 4, z + 1, 2.6, k * 5).fill({ color: CREAM, alpha: fin * A }).stroke({ color: c, width: 2, alpha: fin * A }); else for (const [w, col] of [[6, INK], [3.4, 0xd8f5b8]]) g.moveTo(q.x - z, q.y).lineTo(q.x + z, q.y).moveTo(q.x, q.y - z).lineTo(q.x, q.y + z).stroke({ color: col, width: w, alpha: fin * A }); }
      if (k > .3) { const u = Math.min(1, (k - .3) / .5); g.ellipse(t.x, t.y, 20 + 14 * u, 8 + 6 * u).stroke({ color: c, width: 4 * (1 - u) + 1, alpha: (1 - u) * A }); }
    }
  });
}
/** Un coup au contact a porté : une petite étoile et trois traits, du côté où le monstre recule */
export function impact(o: Outils, x: number, y: number, a: number): void {
  const X = x - Math.cos(a) * 9, Y = y - 20 - Math.sin(a) * 7;
  o.fx(.2, (g, k) => { const q = 1 - (1 - k) ** 2, al = 1 - k * k; g.star(X, Y, 5, 9 + 6 * q, 4 + 2 * q, a + .3).fill({ color: CREAM, alpha: al * .95 }).stroke({ color: INK, width: 2, alpha: al }); for (const [w, col] of [[5.5, INK], [2.8, CREAM]]) { for (const d of [-.62, 0, .62]) { const c = Math.cos(a + d), s = Math.sin(a + d); g.moveTo(X + c * (15 + 12 * q), Y + s * (15 + 12 * q)).lineTo(X + c * (17 + 25 * q), Y + s * (17 + 25 * q)); } g.stroke({ color: col, width: w * (1 - k * .5), alpha: al, cap: 'round' }); } });
}
/** Rien ne le touche : une bulle dorée, qui clignote avant de lâcher */
export function bouclier(g: Graphics, x: number, y: number, s: number, now: number, calme: boolean): void {
  const al = s < 1.4 && !calme ? .35 + .65 * (Math.sin(now * 16) > 0 ? 1 : 0) : 1; g.ellipse(x, y - 27, 33, 43).fill({ color: 0xffe08a, alpha: .26 * al }).stroke({ color: INK, width: 5, alpha: .5 * al }).ellipse(x, y - 27, 33, 43).stroke({ color: 0xffd34d, width: 3, alpha: al }); g.moveTo(x - 20, y - 50).quadraticCurveTo(x - 12, y - 62, x + 2, y - 63).stroke({ color: CREAM, width: 3.5, alpha: .9 * al, cap: 'round' });
}
/** Le nom de chaque joueur, au-dessus de son équipe ; dans une bataille, son niveau est à côté, dans un rond à la couleur de son camp */
export class Noms {
  readonly root = new Container(); private m = new Map<string, Container>();
  frame(pl: PartySnap[], moi: string, ou: Lieu, zoom: number, dpr: number): void {
    const vus = new Set<string>(); pl.forEach((p, i) => {
      if (p.id === moi) return; let x = 0, n = 0, y = 1e9; p.h.forEach((h, j) => { if (h[3] > 0) return; const q = ou(i, j); if (!q) return; x += q.x; n++; y = Math.min(y, q.y); }); if (!n) return; vus.add(p.id); let e = this.m.get(p.id); if (e && p.lv !== undefined && e.label !== String(p.lv)) { e.destroy({ children: true }); this.m.delete(p.id); e = undefined; }
      if (!e) { const o = new Container(), t = new Text({ text: p.n, style: { fontFamily: "'Alegreya', serif", fontWeight: '700', fontSize: 15, fill: '#3A2010' }, resolution: Math.min(4, Math.max(2, zoom * dpr * 1.2)) }); t.anchor.set(.5); const w = t.width + 16, col = p.lv !== undefined ? CAMP_B[p.en ?? 0] : p.en ? 0xc5341f : teinte(couleurDe(pl, p.id)), g = new Graphics().roundRect(-w / 2, -11, w, 22, 7).fill({ color: CREAM, alpha: .94 }).stroke({ color: INK, width: 5 }).roundRect(-w / 2, -11, w, 22, 7).stroke({ color: col, width: 2.6 }); o.addChild(g, t); if (p.lv !== undefined) { o.label = String(p.lv); const n = new Text({ text: String(p.lv), style: { fontFamily: "'Alegreya', serif", fontWeight: '700', fontSize: 15, fill: '#3A2010' }, resolution: t.resolution }), R = p.lv > 9 ? 14 : 12; n.anchor.set(.5); n.position.set(-w / 2 - R + 3, 0); o.addChild(new Graphics().circle(n.x, 0, R).fill(CREAM).stroke({ color: INK, width: 5.5 }).circle(n.x, 0, R).stroke({ color: col, width: 3.2 }), n); } this.root.addChild(o); this.m.set(p.id, e = o); }
      /* vu de haut, le nom garde une taille lisible */ const g = Math.max(1, Math.min(2, .95 / zoom)); e.scale.set(g); e.position.set(x / n, y - 81 - 11 * g); e.alpha = p.on && !p.ko ? 1 : .55;
    });
    for (const [k, e] of this.m) if (!vus.has(k)) { e.destroy({ children: true }); this.m.delete(k); }
  }
}
