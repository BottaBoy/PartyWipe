// La montagne du Dragon à l'écran : quatre terrasses et leurs parois, les escaliers bouchés, l'or par terre, le souffle de feu qui descend, la lave, et Papy Romane qui dort au sommet.
import { Container, Graphics, Sprite } from 'pixi.js';
import { ARENE_S, COULE, ESCALIER, MILIEU, OMBRE_L, OMBRE_P, PAROIS, PRES_AMAS, PRES_BRAS, PRES_DENT, PREVIENT_LAVE, SIZE, etageDe, rand, surCercle, type Falaises, type MobId, type Seeded, type Snap } from '@pw/engine';
import * as A from '../art/art';
import { CADRE_ABRI, CADRE_AMAS, CADRE_BRAS, CADRE_DENT, CADRE_LIT, CADRE_SO, CADRE_TASO } from '../art/sommet';
import type { Outils } from './talents';
import { tx, type Tx } from './tex';
import { cadran } from './village';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, OR = 0xe0ac34, FEU = 0xff9a2c, JAUNE = 0xffe05c, LAVE = 0xe8551a, M = MILIEU;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

// ---------- le sol
/** Couleur de chaque terrasse, puis de ses taches : l'herbe, la pierre, la cendre, et l'or tout en haut */
const TERRE = [0xc3c684, 0xdcbd84, 0xd4a274, 0xbf8a6c, 0xe6bd6c], TACHE = [[0xaab96c, 0xd8cf94], [0xc7a76a, 0xe9d2a0], [0xbf8a5e, 0xe2b88c], [0xa6735a, 0xd19f7e], [0xd2a04a, 0xf3d491]];
export const terreDe = (p: { x: number; y: number }): number => [0xaebf70, 0xc6b276, 0xb98a62, 0x9c6d58, 0xd9ab52][etageDe(p)];
/** Le contour d'une paroi : un cercle un peu cabossé, plus épais du côté qu'on voit */
const bord = (R: number, haut: number, bas: number, s: number): number[] => { const l: number[] = [], n = Math.round(R / 7); for (let i = 0; i < n; i++) { const a = i / n * 6.283, u = Math.max(0, Math.sin(a)), q = R + haut + bas * u + Math.sin(a * 23 + s) * 3.2 + Math.sin(a * 51 + s * 2) * 2.4; l.push(M + Math.cos(a) * q, M + Math.sin(a) * q); } return l; };
/** Chaque sol est un anneau, troué sous la terrasse suivante. Des disques pleins empilés peignaient treize fois chaque point du sommet : trois fois moins d'images par seconde. */
export function terrasses(s: Seeded): Container {
  const root = new Container(), g = new Graphics(), trou = (q: Graphics, r: number) => q.circle(M, M, r - 64).cut(); g.rect(0, 0, SIZE, SIZE).fill(TERRE[0]); trou(g, PAROIS[0]); root.addChild(g);
  const taches = (e: number) => { const t = new Graphics(), r0 = e < 4 ? PAROIS[e] : 0, r1 = e ? PAROIS[e - 1] : 2050; for (let i = 0, k = 0; i < [34, 24, 16, 9, 4][e] && k < 400; k++) { const a = rand(s) * 6.283, w = 40 + rand(s) * 95, h = w * (.5 + rand(s) * .25), r = r0 + 60 + rand(s) * (r1 - r0 - 110); if (r - r0 < w + 34 || (e && r1 - r < w + 34)) continue; t.ellipse(M + Math.cos(a) * r, M + Math.sin(a) * r, w, h).fill({ color: TACHE[e][i % 3 ? 0 : 1], alpha: .42 }); i++; } root.addChild(t); };
  taches(0);
  PAROIS.forEach((R, e) => {
    const p = new Graphics(); p.poly(bord(R, 26, 16, e)).fill({ color: 0x3a2010, alpha: .16 }); trou(p, R); p.poly(bord(R, 9, 13, e)).fill([0x9c7a66, 0x96705e, 0x865e52, 0xa9762f][e]); trou(p, R); p.poly(bord(R, 9, 13, e)).stroke({ color: INK, width: 5, join: 'round' });
    const n = Math.round(R / 11); for (let i = 0; i < n; i++) { const a = (i + rand(s) * .7) / n * 6.283, u = Math.max(0, Math.sin(a)), d0 = R - 12 - 12 * u, d1 = R + 4 + 11 * u; p.moveTo(M + Math.cos(a) * d0, M + Math.sin(a) * d0).lineTo(M + Math.cos(a + .006) * d1, M + Math.sin(a + .006) * d1); } p.stroke({ color: [0x7a5c4c, 0x744f42, 0x64413a, 0x84581e][e], width: 3.4, alpha: .75, cap: 'round' });
    p.poly(bord(R, -11, -13, e)).fill(TERRE[e + 1]); if (e < 3) trou(p, PAROIS[e + 1]); p.poly(bord(R, -11, -13, e)).stroke({ color: INK, width: 3.6, join: 'round' }); p.poly(bord(R, -19, -14, e)).stroke({ color: 0xfff3d6, width: 4, alpha: .5 }); root.addChild(p); taches(e + 1);
  });
  // la cendre se fend, là-haut : on voit que ça chauffe dessous
  const f = new Graphics(), dessous = new Graphics(); for (let i = 0; i < 26; i++) { const e = i % 3 ? 3 : 2, a = rand(s) * 6.283, r = PAROIS[e] + 90 + rand(s) * (PAROIS[e - 1] - PAROIS[e] - 190); let x = M + Math.cos(a) * r, y = M + Math.sin(a) * r; const l = [x, y]; for (let k = 0; k < 4; k++) { x += (rand(s) - .5) * 62; y += (rand(s) - .5) * 44; l.push(x, y); } for (const q of [dessous, f]) q.poly(l, false); } dessous.stroke({ color: INK, width: 8, alpha: .5, cap: 'round', join: 'round' }); f.stroke({ color: LAVE, width: 4, cap: 'round', join: 'round' }); root.addChild(dessous, f);
  // le sommet est pavé de pièces
  const o = new Graphics(); for (let i = 0; i < 90; i++) { const a = rand(s) * 6.283, r = 60 + Math.sqrt(rand(s)) * (PAROIS[3] - 130), x = M + Math.cos(a) * r, y = M + Math.sin(a) * r; o.ellipse(x, y, 9, 5.4).fill(i % 4 ? GOLD : 0xfff0b0).stroke({ color: 0x8a5a14, width: 2 }); } root.addChild(o); return root;
}
/** Les marches, posées par-dessus le chemin */
export function escaliers(F: Falaises): Container {
  const root = new Container(), W = ESCALIER; F.esc.forEach((a, i) => { const g = new Graphics(), q = surCercle(a, PAROIS[i]); g.roundRect(-62, -W - 12, 126, W * 2 + 24, 10).fill(0x7f6459).stroke({ color: INK, width: 5 }); for (let k = 0; k < 7; k++) { const x = 54 - k * 17, c = [0xb7a08e, 0xc3ad99, 0xcfbaa5, 0xdac7b2, 0xe4d3be, 0xeedfca, 0xf6ead7][k]; g.rect(x - 17, -W + 1, 17, W * 2 - 2).fill(c).stroke({ color: INK, width: 2.6 }); } g.rect(-61, -W - 11, 124, 13).fill(0xa98c7a).rect(-61, W - 2, 124, 13).fill(0xa98c7a).stroke({ color: INK, width: 3 }); g.position.set(q.x, q.y); g.rotation = a; root.addChild(g); }); return root;
}
/** Quel dessin pour ce qui pousse là : l'herbe en bas, le bois brûlé en haut */
export const decorS = (r: { k: string; x: number; y: number; v: number }): string => r.k === 'arbre' ? `pin${Math.min(3, etageDe(r))}` : r.k === 'colline' ? 'piton' : r.k === 'abri' ? `abri${r.v}` : `caillou${r.v}`;

// ---------- ce qui bouge
type Lie = (s: Sprite, t: Tx, k: number) => void;
interface Pose { s: Sprite; x: number; y: number }
const papyTx = (k: 'papy' | 'papysans' | 'papyvol' | 'papychute' | 'papydort', c: A.Camp = 'ennemi') => tx(`m:${k}:${c}`, () => A.border(A.papyBody(k), c, .6), CADRE_SO[k], 2);
export { papyTx };
export class Cimes {
  private abris: Pose[] = []; private tas: Pose[] = []; private portes: (Pose | null)[] = []; private queue: Pose; private lit: Sprite; private dort: Sprite; private feu = 0; private z = 0;
  constructor(private F: Falaises, lie: Lie, ents: Container, sol: Container) {
    const pose = (t: Tx, x: number, y: number, k: number, dans = ents): Pose => { const s = new Sprite(); lie(s, t, k); s.position.set(x, y); s.zIndex = y; dans.addChild(s); return { s, x, y }; };
    for (const q of F.abris) this.abris.push(pose(tx(`abri${q.v}`, A.decor[`abri${q.v}`], CADRE_ABRI, 1.1), q.x, q.y + 20, .98)); const pr = (k: string, c: [number, number, number, number]) => tx(`c:${k}`, () => A.border(A.sommetBody(k), 'neutre', .7), c, 1.2);
    F.tas.forEach((q, i) => this.tas.push(pose(pr(`tas${i % 3}`, CADRE_TASO), q.x, q.y + 6, .66)));
    F.esc.forEach((a, i) => { const q = surCercle(a, PAROIS[i] + 34); this.portes.push(i === 1 || i === 2 ? pose(pr('grille', CADRE_AMAS), q.x, q.y + 12, 1) : null); }); const q = surCercle(F.esc[3], PAROIS[3] + 46); this.queue = pose(pr('queue', CADRE_AMAS), q.x, q.y + 14, 1.12);
    this.lit = pose(tx('lit', A.decor.lit, CADRE_LIT, 1.4), M, M + 8, 1.42, sol).s; this.dort = pose(papyTx('papydort', 'neutre'), M, M, 1.32).s;
  }
  /** Au-dessus de la carte : ce qui n'a pas changé de place depuis la dernière image */
  frame(a: Snap, b: Snap, k: number, me: string, low: Graphics, high: Graphics, now: number, dt: number, dedans: boolean, cx: number, cy: number, vw: number, vh: number, calme: boolean, o: Outils): void {
    const v = b.som, F = this.F, inV = (x: number, y: number, r: number) => dedans && Math.abs(x - cx) < vw + r && Math.abs(y - cy) < vh + r, moi = b.pl.find((p) => p.id === me)?.h.filter((h) => !h[3]) ?? [];
    // un gros rocher devant un héros devient transparent
    for (const t of this.abris) { t.s.visible = inV(t.x, t.y - 50, 90); if (!t.s.visible) continue; const der = moi.some((h) => Math.abs(h[0] - t.x) < 62 && h[1] < t.y - 4 && h[1] > t.y - 124); t.s.alpha += ((der ? .5 : 1) - t.s.alpha) * Math.min(1, dt * 9); }
    const pris = v?.t ?? [0, 0, 0]; this.tas.forEach((t, i) => { t.s.visible = !(pris[i >> 5] & (1 << (i & 31))) && inV(t.x, t.y, 60) && (v?.p ?? 0) < 2; if (!t.s.visible) return; low.ellipse(t.x, t.y, 25, 10).fill({ color: INK, alpha: .22 }); if (calme) return; const u = (now * .5 + i * .37) % 1; if (u < .3) { const q = Math.sin(u / .3 * Math.PI) * 9; high.star(t.x + (i * 31 % 24) - 12, t.y - 16, 4, q, q * .28, 0).fill({ color: 0xffffff, alpha: .95 }); } });
    const n = v?.n ?? 0; this.portes.forEach((t, i) => { if (t) t.s.visible = n <= i && inV(t.x, t.y, 170); }); this.queue.s.visible = n === 3 && (v?.q ?? 0) > 0 && inV(this.queue.x, this.queue.y, 170); if (this.queue.s.visible && !calme) this.queue.s.rotation = Math.sin(now * 1.5) * .025; if (this.queue.s.visible) cadran(high, this.queue.x, this.queue.y - 128, 21, Math.min(1, (v!.q) / 90), GOLD);
    const la = b.m.some((m) => m[1] === 'papy'), dort = this.dort, vit = !la && inV(M, M, 300); this.lit.visible = inV(M, M, 320); dort.visible = vit;
    if (vit) { const i = v?.s[0] ?? 0, souffle = i === 1 ? 1 + .07 * Math.min(1, (3.6 - v!.s[1]) / 3) : i === 2 ? .97 : 1 + (calme ? 0 : Math.sin(now * 1.7) * .012), z = dort.scale.x; this.z ||= z; dort.scale.set(this.z * (2 - souffle), this.z * souffle); if (Math.random() < dt * .8 && i !== 1) o.pop(M - 70, M - 190, v && v.e > 74 ? auHasard(['Hmm ?', 'Une pièce…', 'zzz… trois mille douze… zzz']) : 'Z z z', 'pwK', 26, 2, 40); }
    if (!v || !dedans) { this.feu = 0; return; } const [ph, t, r1] = v.s, r0 = a.som?.s[0] === 2 ? a.som.s[2] : r1; if (v.p) return;
    if (ph) for (const q of F.abris) { // où se mettre : l'ombre de chaque rocher, du côté de la vallée
      if (!inV(q.x, q.y, 220)) continue; const d = Math.hypot(q.x - M, q.y - M) || 1, ux = (q.x - M) / d, uy = (q.y - M) / d, P = (u: number, w: number) => [q.x + ux * u - uy * w, q.y + uy * u + ux * w], la2 = moi.some((h) => { const dx = h[0] - q.x, dy = h[1] - q.y, u = dx * ux + dy * uy; return u > -14 && u < OMBRE_P && Math.abs(dy * ux - dx * uy) < OMBRE_L; }), al = calme ? 1 : .8 + Math.sin(now * 7) * .2;
      low.poly([...P(-8, -OMBRE_L), ...P(OMBRE_P - 26, -OMBRE_L), ...P(OMBRE_P, -OMBRE_L + 26), ...P(OMBRE_P, OMBRE_L - 26), ...P(OMBRE_P - 26, OMBRE_L), ...P(-8, OMBRE_L)]).fill({ color: la2 ? 0x4fa62e : 0x2f5a88, alpha: la2 ? .4 : .34 }).stroke({ color: la2 ? 0x2f7a1c : 0xffffff, width: 5, alpha: al, join: 'round' });
    }
    if (ph === 1 && !calme) { const g = high, l = 24; for (let i = 0; i < l; i++) { const u = (now * 1.5 + i * .381) % 1, x = cx + ((i * 137) % 100 / 50 - 1) * vw, y = cy + ((i * 61) % 100 / 50 - 1) * vh, d = Math.hypot(M - x, M - y) || 1, X = (M - x) / d, Y = (M - y) / d, q = (u - .5) * 240, e = 46 * Math.sin(u * Math.PI); g.moveTo(x + X * q, y + Y * q).lineTo(x + X * (q + e), y + Y * (q + e)); } g.stroke({ color: CREAM, width: 5, alpha: .3 + .4 * Math.min(1, (3.6 - t) / 2), cap: 'round' }); } // l'air file vers le sommet
    if (ph === 2) { this.feu = r0 + (r1 - r0) * k; this.vague(high, this.feu, now, cx, cy, vw, vh, calme); }
  }
  /** La vague de feu : on ne dessine que ce qu'on voit */
  private vague(g: Graphics, r: number, now: number, cx: number, cy: number, vw: number, vh: number, calme: boolean): void {
    const d = Math.hypot(cx - M, cy - M), port = Math.hypot(vw, vh) + 120; if (r < d - port - 90 || r > d + port + 170 || r < 40) return; const a0 = Math.atan2(cy - M, cx - M), w = d < port ? Math.PI : Math.min(Math.PI, port / d * 1.35), arc = (R: number, l: number, c: number, al: number) => { if (R > 10) g.moveTo(M + Math.cos(a0 - w) * R, M + Math.sin(a0 - w) * R).arc(M, M, R, a0 - w, a0 + w).stroke({ color: c, width: l, alpha: al }); };
    arc(r - 110, 170, 0xd4481f, .22); arc(r - 44, 74, FEU, .55); arc(r - 12, 36, JAUNE, .85); const n = Math.min(90, Math.ceil(w * 2 * r / 40)); for (let i = 0; i < n; i++) { const a = a0 - w + (i + .5) / n * w * 2, X = M + Math.cos(a) * r, Y = M + Math.sin(a) * r; if (Math.abs(X - cx) > vw + 60 || Math.abs(Y - cy) > vh + 90) continue; const h = 56 + (calme ? 0 : Math.sin(now * 17 + i * 2.7) * 14), l = 23; g.moveTo(X - l, Y + 10).quadraticCurveTo(X - l - 4, Y - h * .4, X - 4, Y - h).quadraticCurveTo(X + 2, Y - h * .55, X + l * .6, Y - h * .7).quadraticCurveTo(X + l + 6, Y - h * .2, X + l, Y + 10).closePath(); } g.fill({ color: FEU }).stroke({ color: INK, width: 3, join: 'round' });
    for (let i = 0; i < n; i++) { const a = a0 - w + (i + .5) / n * w * 2, X = M + Math.cos(a) * r, Y = M + Math.sin(a) * r; if (Math.abs(X - cx) > vw + 60 || Math.abs(Y - cy) > vh + 90) continue; const h = 30 + (calme ? 0 : Math.sin(now * 21 + i * 1.9) * 7); g.moveTo(X - 11, Y + 8).quadraticCurveTo(X - 13, Y - h * .4, X, Y - h).quadraticCurveTo(X + 14, Y - h * .3, X + 11, Y + 8).closePath(); } g.fill({ color: 0xfff0a0 });
  }
}
/** Ce que pose le moteur : l'éboulement, un brasero, le dentier, un ancien venu aider */
export interface PoseS { t: Tx; k: string; z: number; r: number }
export function choseS(kind: string, st: number, nom: string): PoseS {
  if (kind === 'ancien') return { t: tx(`c:ancien:${nom}`, () => A.border(A.mobBody(nom as MobId), 'moi', .6), A.CADRE[nom as MobId] ?? [-120, -200, 240, 220], 1.6), k: `ancien${nom}`, z: .92, r: 260 };
  const n = kind === 'amas' ? `amas${Math.min(3, st)}` : kind === 'brasero' ? `brasero${st}` : kind; return { t: tx(`c:${n}`, () => A.border(A.sommetBody(n), 'neutre', .8), kind === 'amas' ? CADRE_AMAS : kind === 'brasero' ? CADRE_BRAS : CADRE_DENT, 1.4), k: n, z: kind === 'amas' ? 1 : kind === 'brasero' ? .92 : .98, r: kind === 'amas' ? 200 : 150 };
}
/** Au sol et au-dessus : où se tenir, et combien de temps encore */
export function solChose(low: Graphics, high: Graphics, kind: string, x: number, y: number, st: number, u: number, now: number, calme: boolean): void {
  const b = calme ? 0 : Math.sin(now * 3) * 3; if (kind === 'ancien') { low.ellipse(x, y + 4, 66, 22).fill({ color: GOLD, alpha: .34 }).stroke({ color: GOLD, width: 4 }); return; } low.ellipse(x, y + 4, kind === 'amas' ? 108 : kind === 'brasero' ? 38 : 26, kind === 'amas' ? 26 : 13).fill({ color: INK, alpha: .24 });
  if (kind === 'amas') { const pret = st > 2, c = pret ? OR : 0x8d7a68; low.circle(x, y, PRES_AMAS + b).fill({ color: pret ? GOLD : 0xb7a08e, alpha: pret ? .22 : .1 }).stroke({ color: c, width: pret ? 6 : 3.5, alpha: .9 }); if (u > 0) { low.circle(x, y, PRES_AMAS * u).fill({ color: GOLD, alpha: .4 }); cadran(high, x, y - 142, 21, u, OR); } else if (!pret) for (let i = 0; i < 3; i++) { const X = x - 26 + i * 26, Y = y - 132; high.moveTo(X, Y - 13).quadraticCurveTo(X + 13, Y - 1, X + 7, Y + 7).quadraticCurveTo(X, Y + 12, X - 7, Y + 7).quadraticCurveTo(X - 13, Y - 1, X, Y - 13).closePath().fill(i < st ? FEU : CREAM).stroke({ color: INK, width: 3.4, join: 'round' }); } return; } // combien de souffles il lui faut encore
  if (kind === 'brasero') { if (st === 2) { low.circle(x, y - 30, 96 + b).fill({ color: FEU, alpha: .16 }); return; } low.circle(x, y, PRES_BRAS + b).stroke({ color: st ? 0x8d7a68 : OR, width: st ? 3.5 : 6, alpha: st ? .5 : .95 }); if (!st) low.circle(x, y, PRES_BRAS).fill({ color: GOLD, alpha: .18 }); if (u > 0) { low.circle(x, y, PRES_BRAS * u).fill({ color: GOLD, alpha: .4 }); cadran(high, x, y - 118, 18, u, OR); } return; }
  if (!st) { low.circle(x, y, PRES_DENT + b).fill({ color: 0xee8fa0, alpha: .3 }).stroke({ color: 0xc5486a, width: 5 }); cadran(high, x, y - 70, 15, u, 0xc5486a); }
}
/** Une coulée : on la voit venir, puis elle brûle. Rend faux si la zone n'est pas d'ici. */
export function zoneS(g: Graphics, haut: Graphics, z: Snap['z'][number], now: number, calme: boolean): boolean {
  const [id, k, x, y, r, a, w, u] = z; if (k !== 'coulee') return false; const T = u * (PREVIENT_LAVE + COULE), C = (R: number, e: number) => [x + Math.cos(a + e) * R, y + Math.sin(a + e) * R], tranche = (R0: number, R1: number, e: number): Graphics => { const [p, q] = C(R0, -e), [m, n] = C(R0, e); return g.moveTo(p, q).arc(x, y, R1, a - e, a + e).lineTo(m, n).arc(x, y, R0, a + e, a - e, true).closePath(); }, R = r - 12;
  if (T < PREVIENT_LAVE) { const v = T / PREVIENT_LAVE, bat = calme ? .5 : .5 + .5 * Math.sin(now * (7 + v * 9)); tranche(36, R, w).fill({ color: 0xff7a1f, alpha: .16 + .16 * bat }).stroke({ color: RED, width: 5, alpha: .95 }); tranche(36, 36 + (R - 36) * v, w).fill({ color: LAVE, alpha: .3 }); const s: Seeded = { rs: id * 977 }; for (let i = 0; i < 5; i++) { const e = (rand(s) - .5) * 1.7 * w, d = 90 + rand(s) * (R - 130); let [X, Y] = C(d, e); g.moveTo(X, Y); for (let j = 0; j < 3; j++) { X += (rand(s) - .5) * 52; Y += (rand(s) - .5) * 38; g.lineTo(X, Y); } } g.stroke({ color: LAVE, width: 4 + v * 3, cap: 'round', join: 'round' }); return true; }
  const v = (T - PREVIENT_LAVE) / COULE, f = Math.min(1, v * 6), al = v > .86 ? (1 - v) / .14 : 1, l = 36 + (R - 36) * f; tranche(36, l, w).fill({ color: 0xc93a12, alpha: al }).stroke({ color: INK, width: 6, alpha: al }); tranche(48, l - 14, w * .84).fill({ color: LAVE, alpha: al }); tranche(70, Math.max(72, l - 40), w * .5).fill({ color: FEU, alpha: .9 * al });
  const s: Seeded = { rs: id * 7919 }; for (let i = 0; i < 9; i++) { const d0 = rand(s), e = (rand(s) - .5) * 1.4 * w, q = calme ? d0 : (d0 + now * .34) % 1, [X, Y] = C(56 + (l - 80) * q, e), z2 = 9 + rand(s) * 12; g.ellipse(X, Y, z2 * 1.5, z2 * .7).fill({ color: JAUNE, alpha: .8 * al * Math.sin(q * Math.PI) }); }
  for (let i = 0; i < 4; i++) { const e = (rand(s) - .5) * 1.5 * w, d = 80 + rand(s) * (l - 100), q = calme ? .5 : (now * 1.3 + rand(s)) % 1, [X, Y] = C(d, e); haut.circle(X, Y - q * 26, 5 + 7 * q).fill({ color: FEU, alpha: .8 * al * (1 - q) }).stroke({ color: INK, width: 2, alpha: .6 * al * (1 - q) }); } return true;
}
/** Le bord de l'arène : c'est le bord du sommet. Des tas d'or tout autour, et des flammes quand le volcan déborde. */
export function areneS(g: Graphics, x: number, y: number, r: number, ph: number, f: number, t: number, calme: boolean): void {
  const al = ph === 2 ? .45 : 1, n = 46; g.circle(x, y, r - 8).stroke({ color: f > 1 ? LAVE : OR, width: 5, alpha: .8 * al }); for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = x + Math.cos(a) * (r - 2), Y = y + Math.sin(a) * (r - 2); if (f > 1 && i % 2) { const h = 24 + (calme ? 0 : Math.sin(t * 9 + i * 2.1) * 6); g.moveTo(X - 11, Y + 5).quadraticCurveTo(X - 13, Y - h * .5, X, Y - h * 1.4).quadraticCurveTo(X + 13, Y - h * .5, X + 11, Y + 5).closePath().fill({ color: FEU, alpha: al }).stroke({ color: INK, width: 2.4, alpha: al }); g.moveTo(X - 4, Y + 3).quadraticCurveTo(X - 5, Y - h * .3, X, Y - h * .7).quadraticCurveTo(X + 5, Y - h * .3, X + 4, Y + 3).closePath().fill({ color: 0xfff0a0, alpha: al }); continue; }
    g.moveTo(X - 17, Y + 6).quadraticCurveTo(X - 12, Y - 13, X, Y - 14).quadraticCurveTo(X + 13, Y - 12, X + 17, Y + 6).quadraticCurveTo(X, Y + 12, X - 17, Y + 6).closePath().fill({ color: GOLD, alpha: al }).stroke({ color: INK, width: 2.6, alpha: al }); g.ellipse(X - 4, Y - 2, 6, 3.4).stroke({ color: 0x8a5a14, width: 2, alpha: al }); }
}

// ---------- ce qui fait du bruit
const pieces = (o: Outils, x: number, y: number, n: number, v = 190): void => { for (let i = 0; i < n; i++) o.bit('piece', x, y, 0xffffff, .5, .8, Math.cos(i * 2.4) * v * (.4 + Math.random() * .7), -90 - Math.random() * 130, 460); }, braises = (o: Outils, x: number, y: number, n: number, v = 170): void => { for (let i = 0; i < n; i++) o.bit('gemme', x, y, i % 3 ? FEU : JAUNE, .36, .7, Math.cos(i * 2.4) * v * (.4 + Math.random() * .7), Math.sin(i * 2.4) * v * .5 - 110, 240); };
const onde = (o: Outils, x: number, y: number, R: number, c: number, d = .8, w = 16): void => o.fx(d, (g, q) => { const e = 1 - (1 - q) ** 3; g.circle(x, y, 30 + e * R).stroke({ color: c, width: w * (1 - q) + 2, alpha: 1 - q }); }, true);
export function petitS2(o: Outils, k: string, x: number, y: number, p: number): boolean {
  if (!k.startsWith('so-')) return false;
  switch (k.slice(3)) {
    case 'inspire': o.secoue(.35); o.pop(x, y - 210, 'HHHHHHH…', 'pwK', 44, 2.2, 26); break;
    case 'ronfle': o.secoue(1); o.pop(x, y - 220, 'RRRRRRONFLLL !', 'pwR', 54, 2, 30); break;
    case 'cache': o.pop(x, y - 96, auHasard(['À l’abri !', 'Ouf !', 'Bien caché !']), 'pwG', 24, 1.1, 24); break;
    case 'grille': o.secoue(.8); o.pop(x, y - 100, auHasard(['Ouille, chaud !', 'Ça sent le poulet !', 'Mes sourcils !']), 'pwR', 26, 1.3, 26); braises(o, x, y - 20, 12); break;
    case 'brasero': o.secoue(.4); onde(o, x, y - 40, 190, FEU); o.pop(x, y - 148, p > 2 ? 'LES TROIS !' : 'ALLUMÉ !', 'pwO', 36, 1.5, 26); braises(o, x, y - 60, 14, 220); break;
    case 'fond': onde(o, x, y - 30, 160, FEU, .7, 12); o.pop(x, y - 150, p > 2 ? 'À POINT !' : auHasard(['Ça ramollit !', 'Bien !', 'Encore !']), 'pwO', p > 2 ? 36 : 26, 1.4, 24); break;
    case 'grogne': o.secoue(.6); o.pop(x, y - 210, p > 60 ? 'Grrr… qui est là ?' : p > 30 ? 'Mmh… un, deux…' : 'Snif ?', 'pwR', 32, 2, 24); break;
    case 'reveil': o.secoue(1.4); onde(o, x, y - 40, 520, RED, 1.2, 24); o.pop(x, y - 230, 'QUI A TOUCHÉ À MON OR ?', 'pwR', 44, 2.8, 24); break;
    case 'tas': pieces(o, x, y - 10, 7, 130); o.pop(x, y - 46, 'Cling !', 'pwO', 20, .7, 24); break;
    case 'couvercle': o.pop(x, y - 118, 'Clong !', 'pwK', 26, .9, 22); o.ring(x, y, 70, GOLD, .5, 8); break;
    case 'escalier': o.secoue(.8); onde(o, x, y, 230, GOLD, .9, 18); if (p !== 3) o.pop(x, y - 150, 'LA VOIE EST LIBRE !', 'pwO', 36, 1.8, 28); pieces(o, x, y - 20, 14, 240); break;
    case 'retourne': o.secoue(1); o.pop(x, y - 210, 'Mmmgnf…', 'pwK', 38, 1.8, 24); break;
    case 'envol': o.secoue(.8); o.pop(x, y - 250, 'FLAP ! FLAP ! Kof…', 'pwR', 36, 1.8, 26); for (let i = 0; i < 12; i++) o.bit('gemme', x, y, 0xe8d3a0, .5, .7, Math.cos(i * .52) * 230, Math.sin(i * .52) * 110 - 20, 60); break;
    case 'volcan': o.secoue(1.6); onde(o, x, y, 430, LAVE, 1.1, 26); o.pop(x, y - 250, 'BLOUP !', 'pwR', 56, 1.8, 28); braises(o, x, y - 20, 26, 330); break;
    case 'dentier': o.pop(x, y - 74, 'Clac clac clac !', 'pwO', 26, 1.3, 24); o.ring(x, y, 70, 0xee8fa0, .6, 9); break;
    case 'vole': o.pop(x, y - 118, 'COUREZ !', 'pwO', 40, 1.4, 30); break;
    case 'remet': o.pop(x, y - 250, 'Schlouc.', 'pwK', 30, 1.1, 22); break;
    case 'clac': o.secoue(1); o.pop(x, y - 240, 'CLAC !', 'pwR', 58, 1.4, 28); break;
    case 'coulee': o.secoue(.6); o.pop(x, y - 60, auHasard(['Ça déborde !', 'Bloup !', 'Attention, chaud !']), 'pwR', 28, 1.2, 24); break;
    case 'trebuche': o.secoue(1.2); o.pop(x, y - 210, auHasard(['PATATRAS !', 'BADABOUM !', 'Aïe, ma hanche !']), 'pwO', 46, 1.7, 26); onde(o, x, y, 170, CREAM, .6, 14); break;
    case 'vingt': o.pop(x, y - 260, '20 !', 'pwO', 64, 2, 34); onde(o, x, y - 60, 220, GOLD, .9, 18); break;
    case 'ancien': o.secoue(.5); onde(o, x, y, 150, GOLD, .8, 14); o.pop(x, y - 236, auHasard(['ME REVOILÀ !', 'BESOIN D’AIDE ?', 'PLACE !']), 'pwG', 34, 1.8, 26); break;
    case 'queue': o.pop(x, y - 190, 'VLAN !', 'pwR', 36, 1, 24); break;
    case 'bond': for (let i = 0; i < 8; i++) o.bit('gemme', x + (i - 3.5) * 18, y, 0xc9a88a, .4, .5, (i - 3.5) * 34, -50, 120); break;
    case 'plane': { const a = p / 100 - 7; o.pop(x, y - 240, auHasard(['ATTENTION EN DESSOUS !', 'PISTE DÉGAGÉE ?', 'JE NE VOIS RIEN !']), 'pwR', 28, 1.1, 24); o.fx(.9, (g, q) => { for (let i = -1; i < 2; i++) { const d = 90 + q * 380 + i * 34, C = Math.cos(a), S = Math.sin(a); g.moveTo(x + C * d - S * 30, y + S * d + C * 30).lineTo(x + C * (d + 34), y + S * (d + 34)).lineTo(x + C * d + S * 30, y + S * d - C * 30); } g.stroke({ color: CREAM, width: 8, alpha: .85 * (1 - q), cap: 'round', join: 'round' }); }); break; }
    case 'orpluie': o.pop(x, y - 240, auHasard(['TOUT DOIT ÊTRE RANGÉ !', 'ÇA TOMBE !', 'MON OR !']), 'pwR', 28, 1.1, 24); break;
    case 'compte': o.pop(x, y - 240, auHasard(['UN, DEUX, TROIS…', 'IL EN MANQUE !', 'RENDEZ LA MONNAIE !']), 'pwR', 30, 1.2, 24); break;
    case 'ailes': o.pop(x, y - 240, auHasard(['Tcha !', 'Je postillonne ?', 'Kof, kof !']), 'pwR', 30, 1.1, 24); break;
    case 'rendort': o.secoue(.6); onde(o, x, y - 40, 560, GOLD, 1.6, 26); o.pop(x, y - 230, 'BRAVO !', 'pwO', 76, 3.4, 30); pieces(o, x, y - 40, 24, 340); break;
    default: break;
  }
  return true;
}
export { ARENE_S };
