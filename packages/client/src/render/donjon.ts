// Le décor d'un donjon : dessiné une fois en entrant, puis on montre les pièces au fur et à mesure.
import { Container, Graphics, Sprite } from 'pixi.js';
import { boulePos, planDonjon, rand, type DonjonId, type PiegePlan, type Plan, type Seeded, type Snap } from '@pw/engine';
import * as A from '../art/art';
import { ready, tx, type Tx } from './tex';
import { SalleVue, type Enfle } from './salle';

const INK = 0x3a2010, RED = 0xc5341f, CREAM = 0xfffbef, GOLD = 0xf2c54b, H = 50;
interface Pal { fond: number; mur: number; face: number; sol: number; trait: number; tapis: number; bord: number }
const PAL: Record<DonjonId, Pal> = {
  biblio: { fond: 0x1d130c, mur: 0x4a2c18, face: 0x6b3b22, sol: 0xc9a26c, trait: 0xa9804c, tapis: 0x4f6f9a, bord: 0xe0ac34 },
  volcan: { fond: 0x1b0d0a, mur: 0x33211f, face: 0x54403e, sol: 0x9a7f74, trait: 0x7a6058, tapis: 0x6e5650, bord: 0xb5562a },
  arachnides: { fond: 0x130e1c, mur: 0x32263f, face: 0x574670, sol: 0x9488a8, trait: 0x776a8e, tapis: 0x84769c, bord: 0xd9d2e6 },
  mine: { fond: 0x14131c, mur: 0x2b2c3a, face: 0x4d5064, sol: 0x8f8b8e, trait: 0x6f6c74, tapis: 0x7a767c, bord: 0xf28a1e },
};
type Bind = (sp: Sprite, t: Tx, k: number) => void;
const C = { etagere: [-46, -104, 92, 116], chute: [-124, -62, 248, 128], bouche: [-46, -40, 92, 80], colonne: [-62, -142, 124, 158], trappe: [-56, -50, 112, 100], gouffre: [-56, -50, 112, 100], boule: [-46, -46, 92, 92], toile: [-58, -58, 116, 116], fissure: [-56, -50, 112, 100], rocs: [-64, -62, 128, 100], wagon: [-52, -58, 104, 92] } as Record<string, [number, number, number, number]>;
interface Vue { q: PiegePlan; bas?: Sprite; haut?: Sprite; g?: Graphics }

export class DonjonVue {
  /** Le rang de mon équipe */ moi = -1;
  root = new Container(); plan: Plan; private pal: Pal; private pieces: Graphics[][]; private portes: Container[] = []; private debout: { o: Sprite; salle: number; x: number; y: number }[] = []; private vues: Vue[] = []; private salle = 0; private ferme: Graphics; private regle: SalleVue;
  constructor(public graine: number, public d: DonjonId, private bind: Bind, private ents: Container, enfle: Enfle) {
    const P = this.plan = planDonjon(graine, d), p = this.pal = PAL[d], s: Seeded = { rs: graine ^ 77 }, R = P.rects, couche = () => { const c = new Container(); this.root.addChild(c); return c; };
    this.root.addChild(new Graphics().rect(-1200, -1200, 6600, 6600).fill(p.fond)); const l0 = couche(), l1 = couche(), l2 = couche(), l3 = couche(), l4 = couche();
    // les couloirs d'abord, les salles par-dessus : on ne voit aucun raccord
    const ordre = [...R.keys()].sort((a, b) => (a % 2 ? 0 : 1) - (b % 2 ? 0 : 1)); this.pieces = R.map(() => []);
    for (const i of ordre) {
      const r = R[i], add = (to: Container, g: Graphics) => { to.addChild(g); this.pieces[i].push(g); };
      add(l0, new Graphics().roundRect(r.x - 17, r.y - H - 15, r.w + 34, r.h + H + 32, 12).fill(INK)); add(l1, new Graphics().roundRect(r.x - 12, r.y - H - 10, r.w + 24, r.h + H + 22, 8).fill(p.mur));
      const f = new Graphics().rect(r.x, r.y - H, r.w, H + 4).fill(p.face); if (i % 2 === 0) this.face(f, r.x, r.y - H, r.w, s); f.rect(r.x, r.y - 5, r.w, 5).fill({ color: INK, alpha: .8 }); add(l2, f); add(l3, this.sol(r.x, r.y, r.w, r.h, i, s));
    }
    // grilles fermées, une par salle
    for (let n = 0; n < 4; n++) { const c = R[n * 2 + 1], r = R[n * 2], x = c.x + 14, w = c.w - 28, g = new Graphics(); g.roundRect(x - 9, r.y - H - 4, w + 18, H + 6, 8).fill(INK).rect(x, r.y - H + 4, w, H - 4).fill(p.fond); for (let k = 0; k <= 7; k++) { const q = x + 8 + k * (w - 16) / 7; g.moveTo(q, r.y - H + 4).lineTo(q, r.y).stroke({ color: INK, width: 9 }).moveTo(q, r.y - H + 4).lineTo(q, r.y).stroke({ color: 0xa9b4c6, width: 4.5 }); } for (const y of [r.y - H + 16, r.y - 14]) g.moveTo(x, y).lineTo(x + w, y).stroke({ color: INK, width: 8 }).moveTo(x, y).lineTo(x + w, y).stroke({ color: 0xa9b4c6, width: 4 }); g.circle(x + w / 2, r.y - H / 2 + 2, 10).fill(GOLD).stroke({ color: INK, width: 3.5 }).circle(x + w / 2, r.y - H / 2 + 1, 2.6).fill(INK); l4.addChild(g); this.portes.push(g); }
    { const c = R[7], r = R[8], g = this.ferme = new Graphics(), y = r.y + r.h; g.rect(c.x - 12, y - 6, c.w + 24, 18).fill(p.mur).rect(c.x, y - 34, c.w, 46).fill(p.fond); for (let k = 0; k <= 8; k++) { const q = c.x + 8 + k * (c.w - 16) / 8; g.moveTo(q, y - 34).lineTo(q, y + 12).stroke({ color: INK, width: 9 }).moveTo(q, y - 34).lineTo(q, y + 12).stroke({ color: 0xa9b4c6, width: 4.5 }); } for (const o of [-24, 2]) g.moveTo(c.x, y + o).lineTo(c.x + c.w, y + o).stroke({ color: INK, width: 8 }).moveTo(c.x, y + o).lineTo(c.x + c.w, y + o).stroke({ color: 0xa9b4c6, width: 4 }); l4.addChild(g); }
    // obstacles
    for (const b of P.blocs) { const sp = new Sprite(), n = [2, 4, 6].find((i) => b.y > R[i].y && b.y < R[i].y + R[i].h) ?? 6; bind(sp, tx(`ob:${d}${b.v}`, () => A.border(A.obstBody(d, b.v), 'neutre', .6), [-60, -104, 120, 118], 1.1), .78); sp.position.set(b.x, b.y + 6); sp.zIndex = b.y + 4; ents.addChild(sp); this.debout.push({ o: sp, salle: n / 2, x: b.x, y: b.y }); }
    // pièges
    const T = (k: string) => tx(`pi:${k}`, () => A.piegeBody(k), C[k], 1.1);
    for (const q of P.pieges) {
      const v: Vue = { q }, bas = (k: string, e: number) => { const sp = v.bas = new Sprite(); bind(sp, T(k), e); sp.position.set(q.x, q.y); this.root.addChild(sp); return sp; }, haut = (k: string, e: number, x: number, y: number) => { const sp = v.haut = new Sprite(); bind(sp, T(k), e); sp.position.set(x, y); sp.zIndex = y; ents.addChild(sp); return sp; };
      if (q.k === 'encre') { const g = v.g = new Graphics(), n = 9, pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + q.a, z = q.r * (.86 + rand(s) * .28); return [q.x + Math.cos(a) * z, q.y + Math.sin(a) * z * .86]; }), m = (i: number) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; g.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) g.quadraticCurveTo(pts[i % n][0], pts[i % n][1], m(i)[0], m(i)[1]); g.fill({ color: 0x27306b, alpha: .9 }).stroke({ color: INK, width: 3.5 }); g.ellipse(q.x - q.r * .3, q.y - q.r * .32, q.r * .22, q.r * .1).fill({ color: 0x8e9be8, alpha: .75 }); this.root.addChild(g); }
      else if (q.k === 'toile') bas('toile', q.r / 52).rotation = q.a; else if (q.k === 'trappe') bas('trappe', q.r / 47); else if (q.k === 'eboulis') { bas('fissure', q.r / 50); haut('rocs', q.r / 54, q.x, q.y + 14).visible = false; } else if (q.k === 'grisou') { v.g = new Graphics(); this.root.addChild(v.g); } else if (q.k === 'wagon') this.rails(v, q); else if (q.k === 'jet') { bas('bouche', q.r / 50); haut('colonne', 0, q.x, q.y + 6).visible = false; }
      else if (q.k === 'etagere') { const e = bas('chute', q.l / 200); e.rotation = q.a; e.visible = false; haut('etagere', .66, q.x - Math.cos(q.a) * q.l / 2, q.y - Math.sin(q.a) * q.l / 2 + 4); }
      else if (q.k === 'boule') { const g = v.g = new Graphics(), e = boulePos(q, 1), f = boulePos(q, .02); g.moveTo(f.x, f.y).lineTo(e.x, e.y).stroke({ color: INK, width: q.r * 1.7, alpha: .13, cap: 'round' }); for (const o of [f, e]) g.ellipse(o.x, o.y, 34, 28).fill(INK).ellipse(o.x, o.y + 2, 27, 21).fill(0x120806); this.root.addChild(g); haut('boule', q.r / 40, q.x, q.y).visible = false; } if (q.k === 'wagon') haut('wagon', q.r / 38, q.x, q.y).visible = false;
      this.vues.push(v);
    }
    this.regle = new SalleVue(P, this.root, ents, bind, enfle); void ready().then(() => { this.salle = 0; }); // un dessin qui vient d'arriver se remontre : on revoit qui doit être caché
  }
  /** Le wagon sort d'un tunnel, suit ses rails, et rentre dans l'autre */
  private rails(v: Vue, q: PiegePlan): void {
    const g = v.g = new Graphics(), c = Math.cos(q.a), s = Math.sin(q.a), P = (l: number, o: number) => [q.x + c * l - s * o, q.y + s * l + c * o] as const, e = 15;
    for (let l = 8; l < q.l; l += 21) { const [a, b] = P(l, -e - 9), [d, f] = P(l, e + 9); g.moveTo(a, b).lineTo(d, f).stroke({ color: INK, width: 11, cap: 'round' }).moveTo(a, b).lineTo(d, f).stroke({ color: 0x8a5a38, width: 6, cap: 'round' }); }
    for (const o of [-e, e]) { const [a, b] = P(0, o), [d, f] = P(q.l, o); g.moveTo(a, b).lineTo(d, f).stroke({ color: INK, width: 8 }).moveTo(a, b).lineTo(d, f).stroke({ color: 0xaebcd2, width: 3.5 }); }
    for (const l of [0, q.l]) { const [a, b] = P(l, 0); g.ellipse(a, b, 36, 30).fill(INK).ellipse(a, b + 2, 28, 22).fill(0x0e0c14); } this.root.addChild(g);
  }
  /** Poche de grisou : des bouffées verdâtres, qui étincellent avant de sauter */
  private gaz(g: Graphics, q: PiegePlan, st: number, u: number, t: number): void {
    g.clear(); if (st === 2) return; const p = st === 3 ? u : 1, s: Seeded = { rs: (q.x * 31 + q.y) | 0 }, z = st === 1 ? 1 + u * .16 : 1;
    for (let i = 0; i < 9; i++) { const a = rand(s) * 6.283, d = Math.sqrt(rand(s)) * q.r * .62, r = q.r * (.3 + rand(s) * .2) * p * z, x = q.x + Math.cos(a + Math.sin(t * .3 + i) * .2) * d, y = q.y + Math.sin(a) * d * .82 + Math.sin(t * .9 + i * 2) * 3; g.circle(x, y, r).fill({ color: i % 3 ? 0xa9c23c : 0xc9d86a, alpha: .34 * p + (st === 1 ? .1 : 0) }); }
    g.ellipse(q.x, q.y, q.r * p, q.r * .86 * p).stroke({ color: 0x5d7a1e, width: 2.5, alpha: .55 * p }); if (st === 1) for (let i = 0; i < 6; i++) { const a = t * 13 + i * 1.7, d = q.r * .7 * ((i * .37 + t * 3) % 1), x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d * .8; g.star(x, y, 4, 8, 2.6).fill(0xffe05c).stroke({ color: INK, width: 1.4 }); }
  }
  /** Étagères, coulures de lave ou toiles sur le mur du fond */
  private face(g: Graphics, x: number, y: number, w: number, s: Seeded): void {
    if (this.d === 'biblio') { const col = [0xa32815, 0x2f5aae, 0x5b8f3e, 0xe0ac34, 0x6b3fa0, 0xc0607e, 0xd8c9a4]; for (const yy of [y + 2, y + 25]) { g.rect(x, yy, w, 20).fill(0x2e1808); for (let q = x + 3; q < x + w - 8;) { const e = 6 + rand(s) * 5, t = 13 + rand(s) * 6; if (rand(s) < .9) g.rect(q, yy + 20 - t, e, t).fill(col[Math.floor(rand(s) * 7)]).stroke({ color: INK, width: 1.2 }); q += e + .8; } } }
    else if (this.d === 'volcan') { for (let q = x + 20; q < x + w - 20; q += 34 + rand(s) * 40) { const l = 12 + rand(s) * 26, e = 5 + rand(s) * 5; g.moveTo(q - e, y).lineTo(q - e * .5, y + l).quadraticCurveTo(q, y + l + 7, q + e * .5, y + l).lineTo(q + e, y).closePath().fill(0xe0702a).stroke({ color: INK, width: 2 }); } for (let q = x + 12; q < x + w; q += 44 + rand(s) * 26) g.moveTo(q, y + 14 + rand(s) * 20).lineTo(q + 14, y + 20 + rand(s) * 20).stroke({ color: 0x33211f, width: 2.5 }); }
    else if (this.d === 'mine') { // étais, veines de cristal, et de petites runes qui ne disent rien d'utile
      for (let q = x + 26; q < x + w - 16; q += 46 + rand(s) * 34) { const k = rand(s); if (k < .5) { const c = [0x6fb7dd, 0xb58ae0, 0x9ccb5a, 0xf2c54b][Math.floor(rand(s) * 4)], v = y + 22 + rand(s) * 16; for (const [o, h, e] of [[-7, 12, 5], [0, 20, 6], [8, 14, 5]]) g.poly([q + o - e, v + 6, q + o, v + 6 - h, q + o + e, v + 6]).fill(c).stroke({ color: INK, width: 2 }); } else { const v = y + 16 + rand(s) * 14; g.moveTo(q, v + 12).lineTo(q, v).lineTo(q + 7, v + 5).moveTo(q + 13, v).lineTo(q + 13, v + 12).moveTo(q + 13, v + 2).lineTo(q + 19, v + 8).stroke({ color: this.pal.bord, width: 2.4, alpha: .8 }); } }
      for (let q = x + 4; q < x + w; q += 128) g.rect(q, y, 13, H).fill(0x8a5a38).stroke({ color: INK, width: 3 }); g.rect(x, y, w, 9).fill(0xa8703f).stroke({ color: INK, width: 3 });
    }
    else { for (let q = x; q < x + w - 30; q += 58 + rand(s) * 40) { const e = 20 + rand(s) * 26; for (let k = 1; k <= 3; k++) g.moveTo(q, y).quadraticCurveTo(q + e / 2, y + 13 * k, q + e, y); g.stroke({ color: 0xd9d2e6, width: 1.8, alpha: .8 }); if (rand(s) < .45) { const c = [0xc0607e, 0xe0ac34, 0x5b8f3e][Math.floor(rand(s) * 3)], u = q + e + 10; g.poly([u, y + 9, u + 10, y + 9, u + 10, y + 26, u + 20, y + 31, u + 17, y + 38, u, y + 34]).fill(c).stroke({ color: INK, width: 2 }).rect(u - 1, y + 7, 12, 5).fill(CREAM).stroke({ color: INK, width: 1.5 }); } } } // des chaussettes sèchent
  }
  private sol(x: number, y: number, w: number, h: number, i: number, s: Seeded): Graphics {
    const p = this.pal, g = new Graphics().rect(x, y, w, h).fill(p.sol), cx = x + w / 2, cy = y + h / 2, boss = i === 8;
    if (this.d === 'biblio') {
      for (let q = y + 27; q < y + h; q += 27) g.moveTo(x, q).lineTo(x + w, q); for (let q = y, k = 0; q < y + h; q += 27, k++) for (let u = x + (k % 2 ? 48 : 96) + rand(s) * 20; u < x + w; u += 96) g.moveTo(u, q).lineTo(u, Math.min(y + h, q + 27)); g.stroke({ color: p.trait, width: 2 });
      if (i % 2) g.rect(cx - 52, y, 104, h).fill(p.tapis).rect(cx - 45, y, 5, h).rect(cx + 40, y, 5, h).fill(p.bord); else if (boss) { g.ellipse(cx, cy, 300, 240).fill(p.tapis).stroke({ color: INK, width: 4 }).ellipse(cx, cy, 282, 223).stroke({ color: p.bord, width: 5 }).ellipse(cx, cy, 130, 100).stroke({ color: p.bord, width: 4 }); }
    } else if (this.d === 'volcan') {
      for (let q = y, k = 0; q < y + h; q += 74, k++) for (let u = x - (k % 2 ? 50 : 0); u < x + w; u += 100) { const x0 = Math.max(x + 2, u + 3), x1 = Math.min(x + w - 2, u + 97), y1 = Math.min(y + h - 2, q + 71); if (x1 - x0 > 12 && y1 - q > 12) g.roundRect(x0, q + 3, x1 - x0, y1 - q - 3, 9).fill({ color: rand(s) < .3 ? 0x8c7268 : 0xa3887c }).stroke({ color: p.trait, width: 2.5 }); }
      for (let k = 0; k < w * h / 42000; k++) { let u = x + 40 + rand(s) * (w - 80), v = y + 40 + rand(s) * (h - 80); g.moveTo(u, v); for (let e = 0; e < 3; e++) { u += (rand(s) - .5) * 60; v += (rand(s) - .3) * 34; g.lineTo(Math.max(x + 8, Math.min(x + w - 8, u)), Math.max(y + 8, Math.min(y + h - 8, v))); } g.stroke({ color: p.bord, width: 3, alpha: .7 }); }
      if (boss) { g.ellipse(cx, cy, 300, 240).stroke({ color: 0x5b4a48, width: 11, alpha: .8 }); for (let k = -5; k <= 5; k++) { const e = 232 * Math.sqrt(1 - (k / 6) ** 2); g.moveTo(cx + k * 48, cy - e).lineTo(cx + k * 48, cy + e); } g.stroke({ color: 0x5b4a48, width: 5, alpha: .5 }); } // la grille du barbecue
    } else if (this.d === 'mine') {
      for (let k = 0; k < w * h / 5200; k++) { const e = 22 + rand(s) * 34, u = x + e + rand(s) * Math.max(1, w - e * 2), v = y + e * .6 + rand(s) * Math.max(1, h - e * 1.2); g.ellipse(u, v, e, e * .55).fill({ color: rand(s) < .5 ? 0x9b979a : 0x827e84, alpha: .8 }); }
      for (let k = 0; k < w * h / 9000; k++) { const u = x + 16 + rand(s) * (w - 32), v = y + 20 + rand(s) * (h - 34); g.poly([u - 6, v + 4, u - 3, v - 4, u + 5, v - 3, u + 7, v + 4]).fill(0xaaa6aa).stroke({ color: p.trait, width: 2 }); }
      for (let k = 0; k < w * h / 60000; k++) { const u = x + 60 + rand(s) * (w - 120), v = y + 60 + rand(s) * (h - 120); g.circle(u, v, 6).fill(0xf2c54b).stroke({ color: INK, width: 2.4 }).circle(u + 12, v + 5, 4.5).fill(0xf2c54b).stroke({ color: INK, width: 2.2 }); }
      if (i % 2) { g.rect(cx - 58, y, 8, h).rect(cx + 50, y, 8, h).fill({ color: 0x6b4a32, alpha: .5 }); }
      if (boss) { // la grande dalle, fendue par en dessous
        g.ellipse(cx, cy, 306, 246).fill({ color: 0x7a767c, alpha: .7 }).stroke({ color: 0x5a5762, width: 9 }).ellipse(cx, cy, 262, 208).stroke({ color: 0x5a5762, width: 4 });
        for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, u = cx + Math.cos(a) * 284, v = cy + Math.sin(a) * 227; g.moveTo(u - 4, v + 7).lineTo(u - 4, v - 7).lineTo(u + 5, v - (k % 2 ? 1 : 6)); if (k % 3) g.lineTo(u - 3, v + 1); g.stroke({ color: 0xc9c2bc, width: 2.6, alpha: .8 }); }
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + rand(s) * .5; let u = cx + Math.cos(a) * 40, v = cy + Math.sin(a) * 32; g.moveTo(u, v); for (let e = 0; e < 4; e++) { u += Math.cos(a + (rand(s) - .5) * 1.5) * 46; v += Math.sin(a + (rand(s) - .5) * 1.5) * 37; g.lineTo(u, v); } g.stroke({ color: INK, width: 8, alpha: .55 }); } g.ellipse(cx, cy, 46, 37).fill(0x3a1a12).stroke({ color: INK, width: 5 }).ellipse(cx, cy, 30, 23).fill({ color: 0xf28a1e, alpha: .75 }).ellipse(cx, cy, 15, 11).fill({ color: 0xffe05c, alpha: .8 });
      }
    } else {
      for (let k = 0; k < w * h / 1500; k++) { const e = 11 + rand(s) * 13, u = x + e + rand(s) * (w - e * 2), v = y + e + rand(s) * (h - e * 2); g.ellipse(u, v, e, e * .7).fill({ color: rand(s) < .5 ? 0x9f94b2 : 0x887b9e }).stroke({ color: p.trait, width: 2 }); }
      const toile = (u: number, v: number, a: number, b: number, z: number, al: number) => { for (let k = 0; k <= 4; k++) { const q = a + (b - a) * k / 4; g.moveTo(u, v).lineTo(u + Math.cos(q) * z, v + Math.sin(q) * z); } for (const f of [.35, .65, .95]) { for (let k = 0; k < 4; k++) { const q = a + (b - a) * k / 4, t = a + (b - a) * (k + 1) / 4, m = (q + t) / 2; g.moveTo(u + Math.cos(q) * z * f, v + Math.sin(q) * z * f).quadraticCurveTo(u + Math.cos(m) * z * f * .84, v + Math.sin(m) * z * f * .84, u + Math.cos(t) * z * f, v + Math.sin(t) * z * f); } } g.stroke({ color: 0xf0eef4, width: 2.2, alpha: al }); };
      if (i % 2 === 0) { toile(x, y, 0, Math.PI / 2, 74, .85); toile(x + w, y, Math.PI / 2, Math.PI, 66, .85); toile(x, y + h, -Math.PI / 2, 0, 56, .7); } if (boss) for (let k = 0; k < 4; k++) toile(cx, cy, k * Math.PI / 2, (k + 1) * Math.PI / 2, 290, .5);
    }
    g.rect(x, y, w, 10).fill({ color: INK, alpha: .2 }); return g;
  }
  private va(salle: number, ph: number): void {
    this.pieces.forEach((l, i) => { for (const o of l) o.visible = i <= salle * 2 && (ph < 2 || i === 8); }); this.portes.forEach((g, n) => { g.visible = n === salle; }); this.ferme.visible = ph >= 2;
    const la = (n: number) => n <= salle && ph < 2; for (const o of this.debout) o.o.visible = la(o.salle); for (const v of this.vues) { const on = la(v.q.salle); if (v.g) v.g.visible = on; if (v.bas && v.q.k !== 'etagere') v.bas.visible = on; if (v.haut && (v.q.k === 'etagere' || !on)) v.haut.visible = on; if (v.q.k === 'etagere' && !on) v.bas!.visible = false; if (on) this.dort(v, v.q.salle < salle); }
  }
  /** Salle finie : ses pièges ne font plus rien, et ça se voit */
  private dort(v: Vue, fini: boolean): void {
    const k = v.q.k, gris = fini ? 0x9a948e : 0xffffff; if (v.g) { v.g.alpha = fini ? k === 'encre' ? .3 : .55 : 1; if (fini && k === 'grisou') v.g.visible = false; } if (v.bas) { v.bas.tint = gris; v.bas.alpha = fini ? .55 : 1; if (fini && k === 'etagere') v.bas.visible = false; }
    if (v.haut) { v.haut.tint = gris; if (fini) { v.haut.visible = k === 'etagere'; v.haut.rotation = 0; } }
  }
  frame(a: Snap, b: Snap, k: number, t: number, low: Graphics, high: Graphics, vu: (x: number, y: number, r: number) => boolean): void {
    this.regle.frame(a, b, k, t, low, high, this.moi); const L = b.lieu as ['donjon', number, DonjonId, number, number], cle = L[3] * 10 + L[4]; if (cle !== this.salle) { this.salle = cle; this.va(L[3], L[4]); } const now = new Map((b.pi ?? []).map((q) => [q[0], q])), av = new Map((a.pi ?? []).map((q) => [q[0], q]));
    this.vues.forEach((v, i) => {
      const q = v.q; if (q.salle !== L[3] || L[4] > 1 || q.k === 'encre' || q.k === 'toile') return; const n = now.get(i), st = n?.[1] ?? 0, o = av.get(i), u = n ? (o && o[1] === st && o[2] <= n[2] ? o[2] + (n[2] - o[2]) * k : n[2]) / 100 : 0; if (!vu(q.x, q.y, 260)) return;
      const danger = (x: number, y: number, r: number) => { low.ellipse(x, y, r, r * .9).fill({ color: RED, alpha: .16 }).stroke({ color: RED, width: 3.5 }).ellipse(x, y, r * u, r * .9 * u).fill({ color: RED, alpha: .3 }); };
      const bande = (x0: number, y0: number, l: number, e: number, g2: number) => { const c = Math.cos(q.a), s = Math.sin(q.a), P = (m: number, z: number) => [x0 + c * m - s * z, y0 + s * m + c * z]; low.poly([...P(0, -e), ...P(l, -e), ...P(l, e), ...P(0, e)]).fill({ color: RED, alpha: .16 }).stroke({ color: RED, width: 3.5 }).poly([...P(0, -e), ...P(l * g2, -e), ...P(l * g2, e), ...P(0, e)]).fill({ color: RED, alpha: .26 }); };
      if (q.k === 'etagere') { const x0 = q.x - Math.cos(q.a) * q.l / 2, y0 = q.y - Math.sin(q.a) * q.l / 2; v.bas!.visible = st === 2; v.haut!.visible = st !== 2; v.haut!.x = x0 + (st === 1 ? Math.sin(t * 46) * 2.4 : 0); v.haut!.rotation = st === 1 && Math.abs(Math.cos(q.a)) > .5 ? u * u * .5 * Math.sign(Math.cos(q.a)) : 0; v.bas!.alpha = st === 2 && u > .8 ? (1 - u) / .2 : 1; if (st === 1) bande(x0, y0, q.l, q.r, u); }
      else if (q.k === 'jet') { if (st === 1) danger(q.x, q.y, q.r); const f = v.haut!; f.visible = st === 2; if (st === 2) { const e = q.r / 46 * Math.min(1, u * 9, (1 - u) * 9), z = 1 + Math.sin(t * 24 + i) * .07; this.taille(f, 'colonne', e * (2 - z), e * z); low.ellipse(q.x, q.y, q.r, q.r * .8).fill({ color: 0xe0702a, alpha: .45 }); } }
      else if (q.k === 'grisou') this.gaz(v.g!, q, st, u, t);
      else if (q.k === 'eboulis') { if (st === 1) { danger(q.x, q.y, q.r); v.bas!.x = q.x + Math.sin(t * 50) * 2; } const f = v.haut!; f.visible = st === 2; if (st === 2) { const c = Math.max(0, 1 - u * 9); f.position.set(q.x, q.y + 14 - c * c * 210); f.alpha = u > .8 ? (1 - u) / .2 : 1; low.ellipse(q.x, q.y + 8, q.r * .95, q.r * .5).fill({ color: INK, alpha: .28 }); } }
      else if (q.k === 'trappe') { if (st === 1) danger(q.x, q.y, q.r); v.bas!.position.set(q.x + (st === 1 ? Math.sin(t * 50) * 2 : 0), q.y); const z = v.bas as Sprite & { k?: string }, kk = st === 2 ? 'gouffre' : 'trappe'; if (z.k !== kk) { z.k = kk; this.bind(z, tx(`pi:${kk}`, () => A.piegeBody(kk), C[kk], 1.1), q.r / 47); } }
      else { if (st === 1) bande(q.x, q.y, q.l, q.r, u); const f = v.haut!; f.visible = st === 2; if (st === 2) { const p = boulePos(q, u); f.position.set(p.x, p.y - 8); f.zIndex = p.y + 20; f.rotation = q.k === 'wagon' ? Math.sin(t * 34) * .05 : q.l * u / q.r * (Math.cos(q.a) < -.5 ? -1 : 1); low.ellipse(p.x, p.y + 20, q.r * .95, q.r * .4).fill({ color: INK, alpha: .3 }); } }
    });
  }
  private taille(sp: Sprite, k: string, sx: number, sy: number): void { const t = tx(`pi:${k}`, () => A.piegeBody(k), C[k], 1.1); if (t.ready) sp.scale.set(sx / t.res, sy / t.res); }
  destroy(): void { this.regle.destroy(); for (const o of this.debout) o.o.destroy(); for (const v of this.vues) v.haut?.destroy(); this.root.destroy({ children: true }); }
}
