// La règle d'une salle de donjon, à l'écran : où se cacher, où monter, quoi tenir, et par où passe le wagon.
import { Container, Graphics, Sprite } from 'pixi.js';
import { F, LARGE, OMBRE, PRES_OBJET, VOIES, posWagon, type MobSnap, type Plan, type Rect, type RegleSnap, type Snap } from '@pw/engine';
import * as A from '../art/art';
import { tx, type Tx } from './tex';
import type { Outils } from './talents';
import type { Allure } from './gonfle';
import { couleurDe, teinte } from './liens';

const INK = 0x3a2010, RED = 0xc5341f, CREAM = 0xfffbef, GOLD = 0xf2c54b, OR = 0xd99a1c, VERT = 0x4fa62e, MAUVE = 0x8a5bc0;
type Bind = (sp: Sprite, t: Tx, k: number) => void;
type Pt = [number, number];
/** Ce qu'on tient gonfle, puis éclate : c'est la scène qui s'en occupe */
export type Enfle = (id: string | number, k: string, x: number, y: number, u: number, dt: number) => Allure;
/** Cadre de chaque dessin, et sa taille à l'écran */
const D: Record<string, [[number, number, number, number], number]> = {
  rayon: [[-92, -106, 184, 120], .94], chute: [[-124, -62, 248, 128], .86], totem0: [[-46, -132, 92, 144], .8], totem1: [[-60, -56, 120, 72], .8], levier0: [[-44, -78, 88, 92], .92], levier1: [[-44, -78, 88, 92], .92], levier2: [[-44, -78, 88, 92], .92], rocs: [[-64, -62, 128, 100], 1], pelote: [[-52, -66, 104, 80], .95], wagon: [[-52, -58, 104, 92], LARGE / 38],
};
const dessin = (k: string) => tx(`sa:${k}`, () => A.piegeBody(k), D[k][0], 1.1);

export class SalleVue {
  private m = new Map<number, { sp: Sprite; k: string }>(); private rails: Graphics | null = null; private railsK = ''; private wagon: Sprite | null = null; private der = 0;
  constructor(private plan: Plan, private root: Container, private ents: Container, private bind: Bind, private enfle: Enfle) {}
  frame(a: Snap, b: Snap, k: number, t: number, low: Graphics, high: Graphics, moi = -1): void {
    const R = b.re, L = b.lieu, garde = new Set<number>(), dt = Math.max(0, Math.min(.1, t - this.der)); this.der = t; if (!R || L?.[0] !== 'donjon') { this.vide(); return; }
    const o = a.re?.k === R.k && a.re.st === R.st ? a.re : undefined, u = (o && o.u <= R.u ? o.u + (R.u - o.u) * k : R.u) / 100, r = this.plan.rects[L[3] * 2], fini = R.ph === 2;
    if (R.k === 'cachette') this.cachette(R, r, L[3], u, t, low, high); if (R.k === 'lave') this.lave(R, r, L[3], u, t, low, b.pl, moi); if (R.k === 'fils') this.fils(R, r, u, t, low); this.voie(R, r, L[3], a, k, t, low);
    for (const [id, kind, x, y, st, pr] of R.o) {
      if (kind === 'ilot') continue; if (kind === 'dalle') { this.enfle(id, kind, x, y, st ? 0 : pr / 100, dt); this.dalle(x, y, pr / 100, !!st, t, low); this.jauge(high, x, y - 74, st ? 0 : pr / 100, OR); continue; }
      const d = kind === 'etagere' ? st ? 'rayon' : 'chute' : kind === 'totem' ? `totem${st ? 1 : 0}` : kind === 'levier' ? `levier${st}` : kind === 'gravats' ? 'rocs' : 'pelote', la = !(kind === 'gravats' && !st) && !(kind === 'pelote' && st); if (!la) continue;
      garde.add(id); let e = this.m.get(id); if (!e || e.k !== d) { if (!e) { e = { sp: new Sprite(), k: d }; this.m.set(id, e); } e.k = d; this.bind(e.sp, dessin(d), D[d][1] * (kind === 'gravats' ? 1.1 : 1)); (d === 'chute' ? this.root : this.ents).addChild(e.sp); }
      e.sp.position.set(x, y + (kind === 'etagere' ? 8 : 4)); e.sp.zIndex = y; if (d === 'chute') { e.sp.position.y = y + 14; e.sp.alpha = .8; }
      if (kind === 'gravats') { const z = (.95 + st * .26) / dessin(d).res; if (dessin(d).ready) e.sp.scale.set(z); }
      if (kind === 'totem' || kind === 'levier' || kind === 'pelote') { const v = this.enfle(id, kind, x, y, fini || (kind === 'levier' ? st !== 1 : st) ? 0 : pr / 100, dt); if (dessin(d).ready) e.sp.scale.set(D[d][1] / dessin(d).res * v.g); e.sp.rotation = v.r; e.sp.position.y = y + 4 - v.z; }
      if (d !== 'chute') low.ellipse(x, y + 2, kind === 'etagere' ? 76 : kind === 'gravats' ? 44 + st * 14 : 30, kind === 'etagere' ? 15 : 12).fill({ color: INK, alpha: .24 });
      const tenir = !fini && (kind === 'levier' ? st === 1 : kind === 'totem' || kind === 'pelote'); if (tenir) { const c = kind === 'totem' ? MAUVE : OR, q = PRES_OBJET + Math.sin(t * 2.6) * 3; low.circle(x, y, q).fill({ color: kind === 'totem' ? MAUVE : GOLD, alpha: .16 }).stroke({ color: c, width: 4, alpha: .92 }); if (pr > 0) low.circle(x, y, PRES_OBJET * pr / 100).fill({ color: c, alpha: .38 }); this.jauge(high, x, y - (kind === 'totem' ? 118 : 86), pr / 100, c); }
    }
    // des fils de lumière relient les totems au chef qu'ils protègent
    if (R.k === 'totems') for (const m of b.m) if (m[5] & F.prot) for (const [, , x, y, st] of R.o) if (!st) { const q = Math.sin(t * 5 + x) * 14, mx = (x + m[2]) / 2 + q, my = (y + m[3]) / 2 - 56; for (const [c, w, al] of [[INK, 7, .5], [0xc9a6f2, 3.6, .95]] as const) high.moveTo(x, y - 74).quadraticCurveTo(mx, my, m[2], m[3] - 40).stroke({ color: c, width: w, alpha: al, cap: 'round' }); }
    for (const [id, e] of this.m) if (!garde.has(id)) { e.sp.destroy(); this.m.delete(id); }
  }
  /** Sol, couloir compris : ce qui touche la salle touche aussi ceux qui attendent à la porte */
  private sol(g: Graphics, r: Rect, salle: number): Graphics { g.rect(r.x, r.y, r.w, r.h); if (salle < 4) { const c = this.plan.rects[salle * 2 - 1], q = this.plan.rects[salle * 2 - 2]; g.rect(c.x, r.y + r.h, c.w, q.y - r.y - r.h).rect(q.x, q.y, q.w, q.h); } return g; }
  private jauge(g: Graphics, x: number, y: number, p: number, c: number): void { if (p <= 0) return; g.circle(x, y, 17).fill(CREAM); g.moveTo(x, y).arc(x, y, 17, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p) * 6.283).closePath().fill(c); g.circle(x, y, 17).stroke({ color: INK, width: 3.5 }); }
  private cachette(R: RegleSnap, r: Rect, salle: number, u: number, t: number, low: Graphics, high: Graphics): void {
    if (!R.st || !R.s) return; const [sx, sy] = R.s, dans = ([x, y]: Pt): Pt => [Math.max(r.x + 3, Math.min(r.x + r.w - 3, x)), Math.max(r.y + 3, Math.min(r.y + r.h - 3, y))];
    this.sol(low, r, salle).fill({ color: RED, alpha: R.st === 1 ? .1 + .2 * u : .34 * (1 - u) }); if (R.st === 2) { this.volee(sx, sy, r, u, high); return; }
    for (const [, , x, y, st] of R.o) if (st) { // l'ombre de l'étagère : la place où l'on ne risque rien
      const l = Math.hypot(x - sx, y - sy) || 1, c = (x - sx) / l, s = (y - sy) / l, P = (m: number, o: number): Pt => dans([x + c * m - s * o, y + s * m + c * o]), q = [P(2, -OMBRE.w), P(OMBRE.l, -OMBRE.w), P(OMBRE.l, OMBRE.w), P(2, OMBRE.w)].flat(), v = .5 + Math.sin(t * 9) * .5;
      low.poly(q).fill({ color: 0xb9e39a, alpha: .55 + v * .12 }).stroke({ color: VERT, width: 4.5, join: 'round' });
    }
    const n = 3; for (let i = 0; i < n; i++) { const q = ((t * 1.1 + i / n) % 1), z = 26 + q * 90, x = sx, y = Math.max(r.y - 30, sy - 60); low.circle(x, y, z).stroke({ color: RED, width: 5 * (1 - q), alpha: .8 * (1 - q) }); } // la cloche
  }
  /** Des livres dans tous les sens, qui filent depuis l'étagère du haut, ou depuis le moine */
  private volee(sx: number, sy: number, r: Rect, u: number, g: Graphics): void {
    const col = [0xa32815, 0x2f5aae, 0x5fa63a, 0xe0ac34, 0x6b3fa0, 0xc0607e], boss = sy > r.y, n = boss ? 34 : 30;
    for (let i = 0; i < n; i++) { const a = boss ? i / n * 6.283 + i % 3 * .05 : Math.PI / 2 + (i / (n - 1) - .5) * 1.3, l = (boss ? 40 : 250) + (u * (1.05 + i % 4 * .13)) * 620, x = sx + Math.cos(a) * l, y = sy + Math.sin(a) * l - 18; if (x < r.x || x > r.x + r.w || y < r.y - 20 || y > r.y + r.h) continue; const w = u * 16 + i, c = Math.cos(w), s = Math.sin(w), P = (p: number, q: number) => [x + p * c - q * s, y + p * s + q * c]; g.poly([...P(-14, -9), ...P(14, -9), ...P(14, 9), ...P(-14, 9)]).fill(col[i % 6]).stroke({ color: INK, width: 3, join: 'round' }).moveTo(P(-10, 5)[0], P(-10, 5)[1]).lineTo(P(12, 5)[0], P(12, 5)[1]).stroke({ color: CREAM, width: 3 }); }
  }
  private lave(R: RegleSnap, r: Rect, salle: number, u: number, t: number, low: Graphics, pl: Snap['pl'], moi: number): void {
    if (R.st) { const p = R.st === 1 ? .12 + .42 * u * (.8 + .2 * Math.sin(t * 11)) : Math.min(1, u * 8, (1 - u) * 6) * .95; this.sol(low, r, salle).fill({ color: R.st === 1 ? 0xe0702a : 0xe8551a, alpha: Math.max(0, p) });
      if (R.st === 2) { for (let i = 0; i < 16; i++) { const x = r.x + 40 + (i * 173) % (r.w - 80), y = r.y + 30 + (i * 97) % (r.h - 60), q = .5 + Math.sin(t * 3 + i * 1.9) * .5; low.ellipse(x, y, 16 + q * 26, 5 + q * 8).fill({ color: 0xffc23a, alpha: p * .75 }); } for (let i = 0; i < 7; i++) { const y = r.y + (i + .5) / 7 * r.h; low.moveTo(r.x, y); for (let q = 1; q <= 8; q++) low.quadraticCurveTo(r.x + (q - .5) / 8 * r.w, y + (q % 2 ? 9 : -9) * Math.sin(t * 2.4 + i), r.x + q / 8 * r.w, y); low.stroke({ color: 0xffe05c, width: 3, alpha: p * .5 }); } } }
    for (const [, , x, y, st, places, qui = []] of R.o) {
      const z = st || 58, assis = qui.includes(moi), plein = !!st && !assis && qui.length >= places, c = plein ? RED : VERT; low.ellipse(x, y + 8, z, z * .9).fill({ color: INK, alpha: st ? 1 : .4 }).ellipse(x, y, z, z * .9).fill({ color: st ? 0xd9cdbf : 0x7e6a62, alpha: st ? 1 : R.st === 2 ? .35 : .8 }).stroke({ color: INK, width: 4, alpha: st ? 1 : .5 });
      if (!st) continue; const q = z * .84 + Math.sin(t * 7) * 2; low.ellipse(x, y, q, q * .9).stroke({ color: c, width: assis ? 9 : 6 }); if (R.st === 1) low.ellipse(x, y, q * u, q * .9 * u).fill({ color: c, alpha: .3 });
      if (pl.length > 1) for (let i = 0; i < places; i++) { const X = x + (i - (places - 1) / 2) * 30, Y = y + z * .56, p = pl[qui[i]]; low.circle(X, Y, 11).fill({ color: p ? teinte(couleurDe(pl, p.id)) : CREAM, alpha: p ? 1 : .75 }).stroke({ color: INK, width: 3.5 }); } // une pastille par place, à la couleur de l'équipe qui l'a prise
    }
  }
  private fils(R: RegleSnap, r: Rect, u: number, t: number, low: Graphics): void {
    const mou = R.b && R.st === 1; for (const [x, y, a, b] of R.f ?? []) {
      const l = Math.hypot(a - x, b - y) || 1, n = Math.max(1, Math.round(l / 92)), v = (i: number) => Math.sin(t * 7 + i * 1.7) * 1.6, H = 13; low.moveTo(x, y + 2).lineTo(a, b + 2).stroke({ color: INK, width: 5, alpha: .2 });
      if (mou) { for (let i = 0; i < l; i += 26) { const p = i / l, q = Math.min(1, (i + 14) / l); low.moveTo(x + (a - x) * p, y + (b - y) * p - H).lineTo(x + (a - x) * q, y + (b - y) * q - H); } low.stroke({ color: RED, width: 5, alpha: .45 + .5 * u, cap: 'round' }); continue; }
      for (const [c, w] of [[INK, 7.5], [0xf6a8c4, 3.6]] as const) low.moveTo(x, y - H).quadraticCurveTo((x + a) / 2, (y + b) / 2 - H + 5 + v(0), a, b - H).stroke({ color: c, width: w, cap: 'round' });
      for (let i = 1; i < n; i++) { const p = i / n, gx = x + (a - x) * p, gy = y + (b - y) * p - H + 6 + v(i); low.circle(gx, gy + 4, 6.5).fill(GOLD).stroke({ color: INK, width: 2.6 }).circle(gx, gy + 6, 1.7).fill(INK); } // des grelots
      for (const [px, py] of [[x, y], [a, b]]) if (px > r.x + 12 && px < r.x + r.w - 12 && py > r.y + 12 && py < r.y + r.h - 12) low.moveTo(px, py + 4).lineTo(px, py - 34).stroke({ color: INK, width: 10, cap: 'round' }).moveTo(px, py + 4).lineTo(px, py - 34).stroke({ color: 0xaebcd2, width: 5, cap: 'round' }).circle(px, py - 38, 7).fill(0xc0607e).stroke({ color: INK, width: 3 }); // une aiguille à tricoter
    }
  }
  /** Rails, wagon qui s'annonce, wagon qui passe */
  private voie(R: RegleSnap, r: Rect, salle: number, a: Snap, k: number, t: number, low: Graphics): void {
    const cle = R.k === 'aiguillages' ? `${salle}` : ''; if (this.railsK !== cle) { this.railsK = cle; this.rails?.destroy(); this.rails = null; this.wagon?.destroy(); this.wagon = null; if (cle) this.pose(R, r); }
    const w = R.w; if (!w || !this.wagon) return; const [st, p, s, dev, y] = w, ex = R.o.find((o) => o[1] === 'gravats')?.[2] ?? 0, o = a.re?.w, u = (o && o[0] === st && o[1] <= p ? o[1] + (p - o[1]) * k : p) / 100, W = { s: s as 1 | -1, dev: !!dev, y }; this.wagon.visible = st === 2;
    if (st === 1) { const x0 = s > 0 ? r.x : r.x + r.w, e = LARGE + 4, bande = (q: number, al: number) => { const l = dev ? Math.abs(ex - x0) : r.w, h = y - r.y - 40, T = (l + (dev ? h : 0)) * q, n = Math.min(l, T); low.rect(s > 0 ? x0 : x0 - n, y - e, n, e * 2).fill({ color: dev ? OR : RED, alpha: al }); if (dev && T > l) low.rect(ex - e, y - (T - l), e * 2, T - l).fill({ color: OR, alpha: al }); }; bande(1, .2); bande(u, .26); low.moveTo(r.x, y - e).lineTo(r.x + r.w, y - e).moveTo(r.x, y + e).lineTo(r.x + r.w, y + e).stroke({ color: dev ? OR : RED, width: 3.5, alpha: .9 }); }
    if (st === 2) { const q = posWagon(r, W, ex, u); this.wagon.position.set(q.x, q.y - 8); this.wagon.zIndex = q.y + 20; this.wagon.rotation = Math.sin(t * 34) * .05; low.ellipse(q.x, q.y + 20, LARGE, 15).fill({ color: INK, alpha: .3 }); }
  }
  private pose(R: RegleSnap, r: Rect): void {
    const g = this.rails = new Graphics(), e = 15, ex = R.o.find((o) => o[1] === 'gravats')?.[2], y0 = R.w![4], droit = (x: number, y: number, l: number, v: boolean) => {
      for (let q = 8; q < l; q += 21) { const c = v ? [x - e - 9, y + q, x + e + 9, y + q] : [x + q, y - e - 9, x + q, y + e + 9]; g.moveTo(c[0], c[1]).lineTo(c[2], c[3]).stroke({ color: INK, width: 11, cap: 'round' }).moveTo(c[0], c[1]).lineTo(c[2], c[3]).stroke({ color: 0x8a5a38, width: 6, cap: 'round' }); }
      for (const o of [-e, e]) { const c = v ? [x + o, y, x + o, y + l] : [x, y + o, x + l, y + o]; g.moveTo(c[0], c[1]).lineTo(c[2], c[3]).stroke({ color: INK, width: 8 }).moveTo(c[0], c[1]).lineTo(c[2], c[3]).stroke({ color: 0xaebcd2, width: 3.5 }); } };
    const trous = (y: number) => { for (const x of [r.x + 2, r.x + r.w - 2]) g.ellipse(x, y, 34, 34).fill(INK).ellipse(x, y + 2, 26, 26).fill(0x0e0c14); };
    if (R.b) for (const v of VOIES) { droit(r.x, r.y + r.h * v, r.w, false); trous(r.y + r.h * v); } else { if (ex) droit(ex, r.y + 40, y0 - r.y - 40, true); droit(r.x, y0, r.w, false); trous(y0); }
    this.root.addChild(g); const w = this.wagon = new Sprite(); this.bind(w, dessin('wagon'), D.wagon[1]); w.visible = false; this.ents.addChild(w);
  }
  /** Une grosse dalle de pierre, qui s'enfonce à mesure qu'on reste dessus */
  private dalle(x: number, y: number, p: number, fait: boolean, t: number, low: Graphics): void {
    const w = 58, h = 48, z = fait ? 1 : 9 - p * 7; low.roundRect(x - w - 6, y - h - 6, w * 2 + 12, h * 2 + 14, 10).fill({ color: INK, alpha: .55 }); low.roundRect(x - w, y - h, w * 2, h * 2 + 2, 8).fill(INK).roundRect(x - w, y - h - z, w * 2, h * 2, 8).fill(fait ? 0x9db98a : 0xd2c4a8).stroke({ color: INK, width: 4 });
    if (!fait) { const q = (h * 2 - 8) * p; if (q > 1) low.roundRect(x - w + 4, y + h - z - 4 - q, w * 2 - 8, q, 5).fill({ color: OR, alpha: .8 }); low.roundRect(x - w + 9, y - h - z + 9, w * 2 - 18, h * 2 - 18, 5).stroke({ color: OR, width: 3.5, alpha: .75 + Math.sin(t * 4) * .25 }); for (const o of [-1, 1]) low.ellipse(x + o * 13, y - z, 8, 15).fill({ color: INK, alpha: .5 }); } // l'empreinte de deux pieds
    else low.moveTo(x - 20, y - 2).lineTo(x - 5, y + 13).lineTo(x + 22, y - 17).stroke({ color: INK, width: 13, cap: 'round', join: 'round' }).moveTo(x - 20, y - 2).lineTo(x - 5, y + 13).lineTo(x + 22, y - 17).stroke({ color: CREAM, width: 6.5, cap: 'round', join: 'round' });
  }
  private vide(): void { for (const e of this.m.values()) e.sp.destroy(); this.m.clear(); this.rails?.destroy(); this.rails = null; this.railsK = ''; this.wagon?.destroy(); this.wagon = null; }
  destroy(): void { this.vide(); }
}

/** Ce qui se voit sur un monstre : la bulle d'un chef protégé, l'acier d'un casque, la clé volée */
export function marqueSalle(low: Graphics, bars: Graphics, m: MobSnap, x: number, y: number, S: number, t: number): void {
  const fl = m[5]; if (fl & F.prot) { const q = 1 + Math.sin(t * 3) * .03; bars.ellipse(x, y - 44 * S, 62 * S * q, 74 * S * q).fill({ color: 0xc9a6f2, alpha: .22 }).stroke({ color: MAUVE, width: 4, alpha: .9 }); }
  if (fl & F.casq) low.ellipse(x, y + 2, 78, 32).stroke({ color: 0x5f7190, width: 8, alpha: .9 }).ellipse(x, y + 2, 78, 32).stroke({ color: 0xc3cfe0, width: 4 });
  if (fl & F.vole) { const h = y - 104 * S - 12 + Math.sin(t * 5) * 4; for (const [c, w] of [[INK, 11], [GOLD, 5.5]] as const) bars.moveTo(x - 4, h).lineTo(x + 20, h).moveTo(x + 13, h).lineTo(x + 13, h + 9).moveTo(x + 20, h).lineTo(x + 20, h + 9).stroke({ color: c, width: w, cap: 'round', join: 'round' }); bars.circle(x - 12, h, 10).stroke({ color: INK, width: 11 }).circle(x - 12, h, 10).stroke({ color: GOLD, width: 5.5 }); }
}

/** Petits effets des salles. Vrai si c'en était un */
export function petitS(o: Outils, k: string, x: number, y: number): boolean {
  const eclats = (n: number, c: number, v = 150) => { for (let i = 0; i < n; i++) o.bit('gemme', x + (Math.random() - .5) * 60, y - 10, c, .5, .7, (Math.random() - .5) * v, -60 - Math.random() * 90, 320); };
  if (k === 'clochette') o.pop(x, y - 26, 'Ding !', 'pwR', 34, 1.2, 14); else if (k === 'silence') o.secoue(.7); else if (k === 'volee') o.secoue(.9);
  else if (k === 'apporte') { o.ring(x, y, 70, GOLD, .6, 8); eclats(5, 0xc9a26c); } else if (k === 'coulee') o.secoue(.8);
  else if (k === 'appelle') { o.ring(x, y - 30, 120, RED, .7, 8); o.pop(x, y - 118, 'À l’aide, les copains !', 'pwR', 28, 1.2, 18); } else if (k === 'filtouche') { o.secoue(.6); o.ring(x, y, 90, 0xc0607e, .7, 9); o.pop(x, y - 84, 'Gling !', 'pwR', 34, 1.2, 24); } else if (k === 'pelote') { o.ring(x, y, 110, 0xc0607e, .8, 10); o.pop(x, y - 76, 'Coupé !', 'pwG', 30, 1.2, 24); }
  else if (k === 'levier') { o.ring(x, y, 66, GOLD, .5, 8); o.pop(x, y - 84, 'Clac !', 'pwG', 28, .9, 20); } else if (k === 'declic') { o.secoue(.4); o.ring(x, y, 84, GOLD, .7, 9); o.pop(x, y - 66, 'Clonk !', 'pwG', 28, 1, 22); } else if (k === 'totem') { o.secoue(.5); o.ring(x, y, 80, MAUVE, .7, 9); eclats(9, 0xb58ae0); }
  else if (k === 'nu') { o.ring(x, y, 100, MAUVE, .8, 10); } else if (k === 'bong') { o.secoue(1); o.ring(x, y, 130, GOLD, .8, 12); o.pop(x, y - 190, 'BONG !', 'pwR', 46, 1.6, 20); eclats(8, 0xffc933, 260); } 
  else if (k === 'gravats') { o.secoue(1); o.ring(x, y, 110, 0x8c95a3, .7, 11); eclats(12, 0xa7adb8, 260); } else if (k === 'reussi') o.ring(x, y, 170, VERT, .9, 12); else return k === 'chauffe' || k === 'filtendu' || k === 'casque2'; /* rien d'écrit : le sol rougit, le fil s'annonce, le casque se voit */ return true;
}
