// Les Archives sans fin à l'écran : le parquet, les étagères qui glissent, ce qui dort dessus, et tout ce qui sort des livres.
import { BitmapText, Container, Graphics, Sprite } from 'pixi.js';
import { CASES, HF, MARGE, PAS_A, PREVU, PRES_CAT, PRES_ET, PRES_POINT, RAYONS, SIZE, centreDe, dansCercle, debout, glissades, murA, mursDe, quartier, rand, type Seeded, type Snap, type World } from '@pw/engine';
import * as A from '../art/art';
import * as B from '../art/archives';
import type { Outils } from './talents';
import type { Enfle } from './salle';
import { tx, type Tx } from './tex';
import { cadran } from './village';
import { tr } from '../i18n/tr';
const INK = 0x3a2010, CREAM = 0xfffbef, RED = 0xc5341f, GOLD = 0xf2c54b, C = PAS_A;
const auHasard = (l: string[]) => l[Math.floor(Math.random() * l.length)];

// ---------- le sol
/** Couleur du plancher de chaque rayon : clair, lames, taches */
const SOLS = [[0xb9a9b4, 0x8f7d90], [0xb4cbc2, 0x86a69c], [0xe6bd8c, 0xc4935c], [0xcbc3ab, 0xa39a7e], [0xe8c3b4, 0xc79685], [0xddc88e, 0xb79f5c]];
export function parquet(w: World, s: Seeded): Container {
  const root = new Container(), g = new Graphics(), A = w.arch!, N = CASES, q = (i: number, j: number) => A.ray[quartier(i, j)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) g.rect(MARGE + i * C - .5, MARGE + j * C - .5, C + 1, C + 1).fill(SOLS[q(i, j)][0]); root.addChild(g);
  for (let r = 0; r < 6; r++) { // les lames, plus sombres : une ligne tous les quarante pixels, et des joints au hasard
    const l = new Graphics(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (q(i, j) !== r) continue; const x = MARGE + i * C, y = MARGE + j * C; for (let k = 0; k < 6; k++) { l.moveTo(x, y + k * 40).lineTo(x + C, y + k * 40); const p = x + 20 + rand(s) * (C - 40); l.moveTo(p, y + k * 40).lineTo(p, y + k * 40 + 40); } } l.stroke({ color: SOLS[r][1], width: 2.4, alpha: .5 }); root.addChild(l);
  }
  // la rotonde : un grand tapis rond, avec une étoile de rayons
  const c = SIZE / 2, R = new Graphics(); R.circle(c, c, 342).fill(0x2f5f7c).stroke({ color: INK, width: 5 }); R.circle(c, c, 326).stroke({ color: GOLD, width: 6 }); R.circle(c, c, 236).stroke({ color: 0x8fc0d0, width: 3, alpha: .8 });
  for (let i = 0; i < 6; i++) { const col = i % 3, a = Math.atan2((i < 3 ? -1 : 1) * .72, (col - 1) * 1.05), x = c + Math.cos(a) * 281, y = c + Math.sin(a) * 281; R.circle(x, y, 27).fill(SOLS[A.ray[i]][0]).stroke({ color: GOLD, width: 4 }); R.circle(x, y, 13).fill(SOLS[A.ray[i]][1]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; R.moveTo(c + Math.cos(a) * 120, c + Math.sin(a) * 120).lineTo(c + Math.cos(a) * 228, c + Math.sin(a) * 228); } R.stroke({ color: 0x4f86a2, width: 7, cap: 'round' }); R.circle(c, c, 104).fill(0x3f7492).stroke({ color: GOLD, width: 4 }); root.addChild(R);
  // devant le cabinet de l'Auteur : un tapis rouge, usé au milieu
  const k = A.cab, x0 = MARGE + k.i * C + 34, y0 = MARGE + k.j * C + 40, T = new Graphics().roundRect(x0, y0, k.l * C - 68, k.h * C - 74, 14).fill(0x9a3a38).stroke({ color: INK, width: 4 }); T.roundRect(x0 + 13, y0 + 13, k.l * C - 94, k.h * C - 100, 9).stroke({ color: GOLD, width: 4 }); T.ellipse(x0 + k.l * C / 2 - 34, y0 + k.h * C / 2 + 10, 210, 90).fill({ color: 0xb8605a, alpha: .5 }); root.addChild(T);
  // le nom du rayon, peint par terre
  for (let r = 0; r < 6; r++) { const l: [number, number][] = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (quartier(i, j) === r && Math.hypot(i - (N - 1) / 2, j - (N - 1) / 2) > 2.4 && !(i >= k.i - 1 && i < k.i + k.l + 1 && j >= k.j - 1 && j < k.j + k.h + 1)) l.push([i, j]);
    const pris: [number, number][] = []; for (let t = 0; t < 80 && pris.length < 7; t++) { const e = l[Math.floor(rand(s) * l.length)]; if (pris.every((p) => Math.abs(p[0] - e[0]) + Math.abs(p[1] - e[1]) > 2)) pris.push(e); }
    for (const [i, j] of pris) { const n = new BitmapText({ text: tr(RAYONS[A.ray[r]]), style: { fontFamily: 'pwK', fontSize: 40 } }); n.anchor.set(.5); n.position.set(centreDe(i), centreDe(j) + 14); n.alpha = .34; root.addChild(n); } }
  return root;
}
/** L'eau du roman-fleuve : elle monte, elle clapote, elle emporte les marque-pages */
export function crue(g: Graphics, cx: number, cy: number, vw: number, vh: number, t: number, k: number, calme: boolean): void {
  g.rect(cx - vw - 60, cy - vh - 60, vw * 2 + 120, vh * 2 + 120).fill({ color: 0x4f9cc0, alpha: .46 * k }); const x0 = Math.floor((cx - vw) / 150) * 150, y0 = Math.floor((cy - vh) / 86) * 86;
  for (let y = y0; y < cy + vh + 60; y += 86) for (let x = x0; x < cx + vw + 60; x += 150) { const d = calme ? 0 : t * 60, X = x + ((y / 86) % 2 ? 75 : 0) + ((d + y) % 150), e = calme ? 0 : Math.sin(t * 2 + x + y) * 4; g.moveTo(X - 26, y + e).quadraticCurveTo(X - 13, y - 9 + e, X, y + e).quadraticCurveTo(X + 13, y + 9 + e, X + 26, y + e); } g.stroke({ color: 0xdff2f8, width: 4.5, alpha: .8 * k, cap: 'round' });
}

// ---------- les étagères
interface Rang { s: Sprite; x: number; y: number; face: boolean; id: number; o?: Sprite; /** Enfoncée dans le sol, de 0 à 1 */ bas: number; /** Transparence : ses héros sont derrière */ voit: number; /** Trajet en cours */ de?: { x: number; y: number; t: number } }
/** Durée d'un glissement à l'écran */
const DUREE = .85;
export class Rayonnage {
  private l = new Map<number, Rang>(); private cle = ''; private tour = -1; private tombees = new Set<number>(); private et: Map<number, number>; private lus = 0; private ring: number[] = [];
  constructor(private w: World, private seed: number, private bind: (s: Sprite, t: Tx, k: number) => void, private ents: Container, private ground: Container, private enfle: Enfle) { this.et = new Map(w.arch!.et.map((e, i) => [e.id, i])); }
  /** Une étagère, dans les couleurs du rayon d'en face */
  private tex(id: number): Tx {
    const a = murA(id), v = id * 7 % 3; if (!a.face) return tx(`et:c${v}`, () => B.etagereCote(v), B.CADRE_L, 1.05);
    const i = (a.x - MARGE) / C, j = Math.min(CASES - 1, Math.round((a.y - MARGE) / C)), k = this.et.get(id), r = this.w.arch!.ray[quartier(i, j)], f = k !== undefined, lue = f && !!(this.lus & 1 << k!); return tx(`et:f${r}${v}${f ? lue ? 'l' : 'f' : ''}`, () => B.etagereFace(r, v, f, lue), B.CADRE_F, 1.05);
  }
  private ajoute(id: number): Rang {
    const a = murA(id), s = new Sprite(), x = a.face ? a.x + C / 2 : a.x, q: Rang = { s, x, y: a.y, face: a.face, id, bas: 0, voit: 1 }; this.bind(s, this.tex(id), 1); s.position.set(x, a.y); s.zIndex = a.face ? a.y : a.y + 1; this.ents.addChild(s);
    const k = this.et.get(id); if (k !== undefined) { const e = this.w.arch!.et[k], o = new Sprite(); this.bind(o, tx(`ob:${e.o}`, () => A.objetBody(e.o), B.CADRE_O, 1.3), .98); o.position.set(x + (k % 2 ? 62 : -62), a.y - 44); o.zIndex = a.y + .5; this.ents.addChild(o); q.o = o; }
    this.l.set(id, q); return q;
  }
  private ote(q: Rang): void { q.s.destroy(); q.o?.destroy(); this.l.delete(q.id); }
  /** Compare avec ce que dit la partie : ce qui a glissé, ce qui est tombé, ce qui s'écarte */
  private range(b: Snap): void {
    const A = b.arch, tour = A?.o ?? 0, bas = A?.b ?? [], L = b.lieu?.[0] === 'arene' ? b.lieu : null, cle = `${tour}/${bas.join()}/${L ? `${L[1]},${L[2]}` : ''}`;
    if (A && A.l !== this.lus) { const d = A.l ^ this.lus; this.lus = A.l; for (const [id, k] of this.et) if (d & 1 << k) { const q = this.l.get(id); if (q) this.bind(q.s, this.tex(id), 1); } }
    if (cle === this.cle) return; const debut = !this.cle; this.cle = cle; const m = mursDe(this.w, this.seed, tour, bas), la = new Set(debout(m));
    if (!debut && tour === this.tour + 1) for (const [de, a] of glissades(this.w, this.seed, tour)) { const q = this.l.get(de); if (!q || !la.has(a)) continue; const n = murA(a), x = n.face ? n.x + C / 2 : n.x; this.l.delete(de); q.id = a; q.de = { x: q.x, y: q.y, t: 0 }; q.x = x; q.y = n.y; this.l.set(a, q); this.bind(q.s, this.tex(a), 1); }
    this.tour = tour; for (const id of bas) if (!this.tombees.has(id)) { this.tombees.add(id); this.debris(id); }
    for (const q of [...this.l.values()]) if (!la.has(q.id)) this.ote(q); for (const id of la) if (!this.l.has(id)) this.ajoute(id); this.ring = L ? dansCercle(m, { x: L[1], y: L[2], r: L[3] }) : [];
  }
  /** Quelqu'un est-il debout sur une étagère ? Celui qui rattrape son équipe passe par-dessus. */
  sur(x: number, y: number): boolean {
    const i = Math.floor((x - MARGE) / C), j = Math.floor((y - MARGE) / C), I = Math.round((x - MARGE) / C), J = Math.round((y - MARGE) / C), N = CASES;
    return (y - MARGE - J * C > -20 && y - MARGE - J * C < 15 && this.l.has(J * N + i)) || (Math.abs(x - MARGE - I * C) < 16 && this.l.has(1000 + j * (N + 1) + I));
  }
  /** Ce qui reste d'une étagère montée sans le mode d'emploi */
  private debris(id: number): void { const a = murA(id); for (let i = 0; i < 4; i++) { const s = new Sprite(); this.bind(s, tx('pile3', B.DECOR_B.pile3, [-52, -128, 104, 142], 1.1), .7); s.position.set(a.x + 34 + i * 58, a.y + (i % 2 ? 18 : -10)); if (i % 2) s.scale.x *= -1; this.ground.addChild(s); } }
  frame(b: Snap, me: string, low: Graphics, high: Graphics, now: number, dt: number, inV: (x: number, y: number, r: number) => boolean, calme: boolean): void {
    this.range(b); const A = b.arch, bouge = A && !b.lieu && A.g <= PREVU ? new Map(glissades(this.w, this.seed, A.o + 1)) : null, ecarte = new Set(this.ring), miens = b.pl.find((p) => p.id === me)?.h.filter((h) => !h[3] && !(h[4] & HF.vol)) ?? [];
    for (const q of this.l.values()) {
      const v = ecarte.has(q.id) ? 1 : 0; if (q.bas !== v) q.bas = Math.max(0, Math.min(1, q.bas + (v ? dt : -dt) * 2.4)); let x = q.x, y = q.y; if (q.de) { q.de.t += dt / DUREE; if (q.de.t >= 1) q.de = undefined; else { const u = q.de.t, k = u * u * (3 - 2 * u); x = q.de.x + (q.x - q.de.x) * k; y = q.de.y + (q.y - q.de.y) * k; if (!calme && Math.random() < dt * 10) low.circle(x + (Math.random() - .5) * 200, y + 14, 10).fill({ color: 0xd9c8a0, alpha: .5 }); } }
      const vu = q.bas < 1 && inV(x, y + (q.face ? 0 : C / 2), q.face ? 150 : 190); q.s.visible = vu; if (q.o) q.o.visible = vu; if (!vu) continue; const t = bouge?.has(q.id) && !calme ? Math.sin(now * 46 + q.id) * 2.2 : 0;
      const der = q.face && miens.some((h) => Math.abs(h[0] - x) < C / 2 + 14 && h[1] < y - 8 && h[1] > y - 66); q.voit += ((der ? .5 : 1) - q.voit) * Math.min(1, dt * 9); // on voit toujours ses héros derrière
      q.s.position.set(x + t, y + q.bas * 40); q.s.alpha = (1 - q.bas) * q.voit; q.s.zIndex = q.face ? y : y + 1; if (q.o) { q.o.position.set(x + (q.o.x > q.x ? 62 : -62) + t, y - 44 + q.bas * 40); q.o.alpha = 1 - q.bas; }
      const k = q.de || q.bas ? undefined : this.et.get(q.id); if (k !== undefined) { const v = this.enfle(q.id, 'etagere', x, y, A && !b.lieu && !(A.l & 1 << k) ? Math.max(0, ...A.q.map(([w, u]) => w === k ? u / 100 : 0)) : 0, dt), T = this.tex(q.id); if (T.ready) q.s.scale.set(v.g / T.res); q.s.rotation = v.r; q.s.position.y -= v.z; if (q.o) { q.o.position.x = x + (q.o.x - x) * v.g; q.o.position.y = y - 44 * v.g - v.z; } }
      const to = bouge?.get(q.id); if (to !== undefined) { const n = murA(to), al = .5 + (calme ? 0 : Math.sin(now * 8) * .2); if (n.face) low.roundRect(n.x + 4, n.y - 20, C - 8, 38, 6); else low.roundRect(n.x - 18, n.y + 4, 36, C - 8, 6); low.fill({ color: RED, alpha: .2 }).stroke({ color: RED, width: 4, alpha: al }); const dx = Math.sign(n.x - murA(q.id).x), dy = Math.sign(n.y - murA(q.id).y), cx = n.face ? n.x + C / 2 : n.x, cy = n.face ? n.y : n.y + C / 2; for (const e of [-26, 0, 26]) low.moveTo(cx + dx * e - dx * 9 - dy * 11, cy + dy * e - dy * 9 - dx * 11).lineTo(cx + dx * e, cy + dy * e).lineTo(cx + dx * e - dx * 9 + dy * 11, cy + dy * e - dy * 9 + dx * 11); low.stroke({ color: RED, width: 5, alpha: al, cap: 'round', join: 'round' }); }
    }
    if (!A || b.lieu) return; const moi = b.pl.find((p) => p.id === me);
    for (const [k, e] of this.w.arch!.et.entries()) { // à fouiller : un rond au pied, plus net quand on approche
      if (A.l & 1 << k || !this.l.has(e.id) || !inV(e.x, e.y, 120)) continue; const d = moi ? Math.hypot(moi.x - e.x, moi.y - e.y) : 999, al = d < 240 ? .95 : .5, r = PRES_ET - 12 + (calme ? 0 : Math.sin(now * 2.6 + k) * 3), u = Math.max(0, ...A.q.map(([q, v]) => q === k ? v / 100 : 0));
      low.circle(e.x, e.y + 6, r).fill({ color: 0xffe08a, alpha: d < 240 ? .24 : .12 }).stroke({ color: 0xd99a1c, width: 4, alpha: al }); if (u > 0) { low.circle(e.x, e.y + 6, r * u).fill({ color: GOLD, alpha: .4 }); cadran(high, e.x, e.y - 128, 17, u, 0xd99a1c); }
    }
  }
}

/** Autour du catalogue : le rond où lire, plus net quand on a quelque chose à y faire */
export function rondCat(low: Graphics, high: Graphics, x: number, y: number, u: number, utile: boolean, t: number, calme: boolean): void {
  const r = PRES_CAT - 8 + (calme ? 0 : Math.sin(t * (utile ? 4 : 2.2)) * 3); low.circle(x, y, r).fill({ color: GOLD, alpha: utile ? .2 : .07 }).stroke({ color: 0xd99a1c, width: utile ? 5 : 3, alpha: utile ? .95 : .45 }); if (u > 0) { low.circle(x, y, r * u).fill({ color: GOLD, alpha: .36 }); cadran(high, x, y - 132, 18, u, 0xd99a1c); }
}
/** Un point d'encre. Celui qui reste dessus assez longtemps en fait un point final. */
export function rondPoint(low: Graphics, high: Graphics, x: number, y: number, u: number, reste: number, t: number, calme: boolean): void {
  const r = PRES_POINT + (calme ? 0 : Math.sin(t * 4) * 3), a = -Math.PI / 2; low.circle(x, y, r).fill({ color: GOLD, alpha: .24 }).stroke({ color: 0xd99a1c, width: 5, alpha: .95 }); if (u > 0) low.circle(x, y, r * u).fill({ color: GOLD, alpha: .45 });
  if (u > 0) cadran(high, x, y - 78, 18, u, 0xd99a1c); else if (reste < 1) low.moveTo(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9)).arc(x, y, r + 9, a, a + 6.283 * Math.max(.01, reste)).stroke({ color: INK, width: 5, alpha: .55 });
}

// ---------- l'arène de l'Auteur
/** Des livres debout tout autour, serrés comme au rayon. Ils regardent. */
const DOS = [0xc5443a, 0x2f7f8c, 0xe0a03c, 0x5a6478, 0x8cb04a, 0x8a3a4a, 0x2f5f9c];
export function areneB(g: Graphics, x: number, y: number, r: number, ph: number, t: number, calme: boolean): void {
  const al = ph === 2 ? .55 : 1, n = 64; g.rect(x - 1500, y - 1500, 3000, 3000).fill({ color: 0x1e1710, alpha: .52 * al }).circle(x, y, r).cut(); g.circle(x, y, r).fill({ color: 0xffe9b0, alpha: .1 * al }); g.circle(x, y, r).stroke({ color: INK, width: 5, alpha: al });
  const l = Array.from({ length: n }, (_, i) => i / n * 6.283).sort((a, b) => Math.sin(a) - Math.sin(b)); for (const a of l) { const i = Math.round(a / 6.283 * n), px = x + Math.cos(a) * (r + 13), py = y + Math.sin(a) * (r + 13) + 8, h = 34 + (i * 7 % 5) * 4 + (calme ? 0 : Math.max(0, Math.sin(t * 5 + i * 1.9)) * 4); g.roundRect(px - 13, py - h, 26, h, 3).fill({ color: DOS[i * 5 % 7], alpha: al }).stroke({ color: INK, width: 3, alpha: al }); g.rect(px - 8, py - h + 7, 16, 3.4).fill({ color: CREAM, alpha: .85 * al }); if (i % 4 === 0) { g.circle(px - 4.5, py - h + 19, 3.4).fill({ color: CREAM, alpha: al }); g.circle(px + 4.5, py - h + 19, 3.4).fill({ color: CREAM, alpha: al }); g.circle(px - 4, py - h + 19.6, 1.6).fill({ color: INK, alpha: al }); g.circle(px + 5, py - h + 19.6, 1.6).fill({ color: INK, alpha: al }); } }
}

// ---------- ce qui fait du bruit
const eclats = (o: Outils, x: number, y: number, n: number, c: number, v = 190): void => { for (let i = 0; i < n; i++) o.bit('page' + i % 2, x, y, c, .9, .8, Math.cos(i * 2.4) * v * (.4 + Math.random() * .7), Math.sin(i * 2.4) * v * .5 - 110, 300); };
export function petitB(o: Outils, k: string, x: number, y: number, p: number): boolean {
  switch (k) {
    case 'fiche': o.ring(x, y, 96, GOLD, .6, 9); o.pop(x, y - 118, 'Ding !', 'pwO', 30, 1.2, 24); break;
    case 'feuillette': o.pop(x, y - 96, auHasard(['Frrrt', 'Flip flap', 'Tiens tiens…']), 'pwK', 20, .9, 20); eclats(o, x, y - 40, 5, 0xffffff, 120); break;
    case 'bonlivre': o.ring(x, y + 6, 92, 0x7fb04a, .6, 9); o.pop(x, y - 118, auHasard(['Bon livre !', 'À garder !', 'Quel talent !']), 'pwG', 27, 1.4, 26); break;
    case 'm-horreur': o.secoue(.5); o.pop(x, y - 118, 'BOUH !', 'pwR', 44, 1.6, 26); o.fx(.9, (g, q) => g.circle(x, y, 40 + q * 900).stroke({ color: 0x1a1022, width: 150 * (1 - q) + 6, alpha: .55 * (1 - q) }), true); break;
    case 'm-fleuve': o.secoue(.5); o.pop(x, y - 118, 'PLOUF !', 'pwK', 44, 1.6, 26); o.fx(1.1, (g, q) => { for (let i = 0; i < 4; i++) { const e = q * 1.4 - i * .13; if (e > 0 && e < 1) g.circle(x, y, 30 + e * 620).stroke({ color: i % 2 ? 0xdff2f8 : 0x4f9cc0, width: 34 * (1 - e) + 3, alpha: 1 - e }); } }, true); break;
    case 'm-cuisine': o.pop(x, y - 118, 'À TABLE !', 'pwR', 44, 1.6, 26); o.fx(1.6, (g, q) => { for (let i = 0; i < 4; i++) { const e = q * 1.3 - i * .12; if (e > 0 && e < 1) for (const d of [-34, 0, 34]) g.moveTo(x + d, y - 60 - e * 70).bezierCurveTo(x + d + 14, y - 78 - e * 70, x + d - 14, y - 90 - e * 70, x + d, y - 108 - e * 70); } g.stroke({ color: 0xf0a03c, width: 7, alpha: 1 - q, cap: 'round' }); }); break;
    case 'm-emploi': o.pop(x, y - 118, 'CRRRAC', 'pwR', 38, 1.2, 14); break;
    case 'patatras': { o.secoue(1); const s = p ? 1 : -1; o.pop(x, y - 60, 'PATATRAS !', 'pwR', 44, 1.7, 28); for (let i = 0; i < 12; i++) o.bit(`pile${i % 3}`, x + (i - 5.5) * 20, y + s * 20, 0xffffff, .34, .9, (Math.random() - .5) * 200, -120 - Math.random() * 120, 420); o.fx(.8, (g, q) => { for (let i = 0; i < 9; i++) g.circle(x + (i - 4) * 32, y + s * (30 + q * 60) + (i % 2) * 12, 18 + q * 34).fill({ color: 0xd9c8a0, alpha: .5 * (1 - q) }); }, true); break; }
    case 'tremble': o.secoue(.45); break;
    case 'glisse': o.secoue(.7); break;
    case 'trouve': o.ring(x, y, 130, GOLD, .8, 13); o.pop(x, y - 168, 'Un chapitre !', 'pwO', 34, 1.9, 28); eclats(o, x, y - 60, 12, 0xffffff, 240); break;
    case 'tombechap': o.ring(x, y, 62, RED, .5, 8); break;
    case 'reprend': o.ring(x, y, 70, GOLD, .5, 8); o.pop(x, y - 150, auHasard(['Je l’ai !', 'À moi !', 'Ramassé !']), 'pwO', 24, 1, 24); break;
    case 'ciseaux': o.pop(x, y - 118, auHasard(['On coupe !', 'Trop long !', 'Passage inutile !']), 'pwR', 22, 1, 20); break;
    case 'clac': o.ring(x, y, 84, RED, .35, 9); o.pop(x, y - 96, 'CLAC !', 'pwR', 34, 1, 26); eclats(o, x, y - 30, 6, 0xffffff, 160); break;
    case 'rendu': o.ring(x, y, 180, GOLD, .9, 14); o.pop(x, y - 132, auHasard(['Bien rangé !', 'Merci !', 'À sa place !']), 'pwG', 32, 1.7, 26); eclats(o, x, y - 80, 14, 0xffffff, 220); break;
    case 'tournepage': o.secoue(.5); o.fx(.8, (g, q) => { const a = q * 3.1416, w = Math.cos(a) * 190, h = Math.sin(a) * 60, al = q > .8 ? (1 - q) / .2 : 1; g.poly([x, y - 40, x + w, y - 40 - h, x + w, y - 250 - h, x, y - 250]).fill({ color: CREAM, alpha: .9 * al }).stroke({ color: INK, width: 4, alpha: al, join: 'round' }); }); eclats(o, x, y - 120, 16, 0xffffff, 300); break;
    case 'gouttepoint': o.ring(x, y, 60, INK, .5, 9); o.pop(x, y - 40, 'Ploc', 'pwK', 24, 1, 20); break;
    case 'pointfinal': o.secoue(.9); o.ring(x, y, 240, GOLD, .8, 16); o.pop(x, y - 70, 'POINT FINAL !', 'pwO', 46, 1.9, 28); break;
    case 'moulinet': { const a = p / 100 - 7; o.secoue(.35); o.fx(.24, (g, q) => { const X = x - Math.cos(a) * 110, Y = y - Math.sin(a) * 110, s = a - .8 + q * .5, n = a + .8; g.moveTo(X + Math.cos(s) * 226, Y + Math.sin(s) * 226).arc(X, Y, 226, s, n).quadraticCurveTo(X + Math.cos(a) * 120, Y + Math.sin(a) * 120, X + Math.cos(s) * 226, Y + Math.sin(s) * 226).fill({ color: CREAM, alpha: .9 * (1 - q * .6) }).stroke({ color: INK, width: 4, alpha: 1 - q, join: 'round' }); }); o.pop(x, y - 60, auHasard(['Et zou !', 'Taille !', 'Moulinet !']), 'pwR', 24, .9, 20); break; }
    case 'larmes': o.pop(x, y - 224, auHasard(['Ô rage !', 'Hélas !', 'Quelle plume !']), 'pwR', 26, 1.2, 22); break;
    case 'estoc': o.pop(x, y - 224, auHasard(['En garde !', 'Touché !', 'Et toc !']), 'pwR', 26, 1.1, 22); break;
    case 'soupira': o.pop(x, y - 224, auHasard(['Soupir…', 'Mon amour !', 'Embrassez-moi !']), 'pwR', 26, 1.2, 22); break;
    case 'ruine': o.secoue(.4); o.pop(x, y - 224, auHasard(['Tout s’écroule !', 'Aux abris !', 'Et là, catastrophe !']), 'pwR', 26, 1.2, 22); break;
    default: return false;
  }
  return true;
}
