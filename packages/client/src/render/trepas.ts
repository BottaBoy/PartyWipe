// La fin d'un boss : il vacille, il bascule, il tape le sol, puis il éclate. Ce qu'il gardait jaillit, retombe autour de lui, se laisse regarder, et file vers l'équipe.
import { BitmapText, Container, Graphics, Sprite } from 'pixi.js';
import { AGONIE, ETALE, ITEM, RAMASSE, HEROES, type Ev, type HeroId, type MobId } from '@pw/engine';
import * as A from '../art/art';
import { tr } from '../i18n/tr';
import { FOND, RAYON, symbole } from './coffres';
import type { Outils } from './talents';
import { tx, type Tx } from './tex';

const INK = 0x3a2010, GOLD = 0xf2c54b, CREAM = 0xfffbef;
type Gain = Extract<Ev, { e: 'coffre' }>;
/** Ceux qu'on retrouve ailleurs aussitôt : Papy Romane est déjà recouché sur son or */
const SANS_CORPS: MobId[] = ['papy'];
/** Secondes : il bascule, il touche le sol, l'objet vole, puis rebondit */
const BASCULE = .48, SOL = .82, VOL = .55, REBOND = .2;
/** Un objet tombé du boss. `x`, `y` : où il se pose */
interface Chute { o: Container; dessin: Container; nom: Container; t: number; x: number; y: number; r: number; pose: boolean; tour: number }
interface Corps { k: MobId; x: number; y: number; t: number; sp: Sprite | null; tx: Tx; z: number; face: number; sens: number; tape: boolean; a: number; /** Secondes depuis qu'il a éclaté, −1 avant */ boum: number; l: Chute[] }
/** La hauteur d'un saut, de 0 à 1 et retour à 0 */
export const arc = (u: number): number => 4 * u * (1 - u);
export class Trepas {
  private l: Corps[] = []; private moi: { x: number; y: number } | null = null; /** Les sons, à l'endroit où ils se font */ son: (k: string, x: number, y: number) => void = () => {};
  constructor(private bind: (sp: Sprite, t: Tx, k: number) => void, private ents: Container, private ciel: Container, private outils: Outils) {}
  /** Le dernier coup est porté. `z` : sa taille à l'écran ; `face` : le côté où il regardait */
  tombe(k: MobId, x: number, y: number, t: Tx, z: number, face: number): void {
    const sp = SANS_CORPS.includes(k) ? null : new Sprite(); if (sp) { this.bind(sp, t, z); this.ents.addChild(sp); } this.l.push({ k, x, y, t: 0, sp, tx: t, z, face, sens: -face, tape: false, a: Math.random() * 6, boum: -1, l: [] });
  }
  /** Un boss tombe, ou son butin est encore par terre : rien ne doit passer devant */
  get joue(): boolean { return this.l.some((c) => c.k !== 'petiteombre' && c.boum < ETALE + RAMASSE); }
  /** Son butin sort : c'est le moteur qui le dit, pour que tout le monde le voie au même instant */
  jaillit(x: number, y: number): void { let c = this.pres(x, y); if (!c) { c = { k: 'petiteombre', x, y, t: AGONIE, sp: null, tx: null as never, z: 1, face: 1, sens: 1, tape: true, a: 0, boum: -1, l: [] }; this.l.push(c); } this.eclate(c, true); }
  /** D'où sort ce qui vient d'apparaître par terre, s'il y a une seconde à peine qu'un boss a éclaté près de là */
  source(x: number, y: number): { x: number; y: number } | null { const c = this.l.find((q) => q.boum >= 0 && q.boum < .3 && Math.hypot(q.x - x, q.y - y) < 330); return c ? { x: c.x, y: c.y - 34 } : null; }
  /** Un objet pour moi, ou le CV d'un héros. Rend vrai si un boss est là pour le lâcher. */
  montre(e: Gain): boolean {
    const c = this.pres(e.x ?? 1e9, e.y ?? 1e9); if (!c || (!e.it && !e.hero)) return false; const r = e.it?.r ?? 3, s = symbole(e), o = new Container(), dessin = new Container(), nom = new Container(), n = new Sprite(), S = s.heros ? 62 : 48, k = S / Math.max(s.v[2], s.v[3]);
    this.bind(n, tx(`bt:${s.k}`, s.heros ? s.d : () => A.border(s.d(), 'neutre', .9), [s.v[0] - 8, s.v[1] - 8, s.v[2] + 16, s.v[3] + 16], 1.4), k); n.position.set(-(s.v[0] + s.v[2] / 2) * k, -(s.v[1] + s.v[3] / 2) * k); dessin.addChild(n);
    const t = new BitmapText({ text: tr(e.it ? ITEM[e.it.tpl].nom : HEROES[e.hero as HeroId].nom), style: { fontFamily: 'pwK', fontSize: 17 } }); t.anchor.set(.5); const w = t.width + 16; nom.addChild(new Graphics().roundRect(-w / 2, -11, w, 22, 7).fill({ color: FOND[r], alpha: .95 }).stroke({ color: INK, width: 2 }), t); nom.position.y = 15; nom.visible = false; o.addChild(nom, dessin); o.visible = false; this.ciel.addChild(o);
    c.l.push({ o, dessin, nom, t: 0, x: 0, y: 0, r, pose: false, tour: Math.random() < .5 ? -1 : 1 }); /* du côté où mon équipe n'est pas : elle ne doit pas le cacher */ const haut = !!this.moi && this.moi.y > c.y - 24; c.l.forEach((q, i) => { q.t = -.07 * i; q.x = c.x + (i - (c.l.length - 1) / 2) * 92; q.y = c.y + (haut ? -26 - (i % 2) * 44 : 58 + (i % 2) * 44); }); return true;
  }
  /** `dt` : le temps vrai. Le spectacle va jusqu'au bout, même si la partie s'arrête sur ce coup-là. `moi` : où est mon équipe. */
  frame(dt: number, low: Graphics, high: Graphics, calme: boolean, moi?: { x: number; y: number }): void {
    this.moi = moi ?? null; this.l = this.l.filter((c) => {
      c.t += dt; if (c.boum < 0) { this.corps(c, low, calme); if (c.t > AGONIE + .6) this.eclate(c, false); return true; } // sans nouvelles du moteur, il éclate quand même
      c.boum += dt; const b = c.boum; if (c.sp) { const u = Math.min(1, b / .2); c.sp.alpha = 1 - u; c.sp.scale.set(c.z * (1 + .5 * u) / c.tx.res * c.face, c.z * (1 + .5 * u) / c.tx.res); }
      if (b < .2) high.circle(c.x, c.y - 30, 44 + b * 560).fill({ color: 0xfffdf0, alpha: .75 * (1 - b / .2) }); if (c.l.length) rayons(low, c.x, c.y, c.a + b * .8, 230 * Math.min(1, b * 7), GOLD, .5 * Math.max(0, Math.min(1, (ETALE - b) / .8)));
      const fin = Math.max(0, b - ETALE) / RAMASSE; c.l = c.l.filter((q) => this.objet(c, q, dt, fin, low, calme, moi)); if (b < .3 || c.l.length) return true; c.sp?.destroy(); return false;
    });
  }
  private corps(c: Corps, low: Graphics, calme: boolean): void {
    if (!c.sp) return; const t = c.t, u = Math.min(1, t / AGONIE), fond = c.x + c.sens * 52 * c.z, chute = t < BASCULE ? 0 : Math.min(1, (t - BASCULE) / (SOL - BASCULE)) ** 2, apres = Math.max(0, t - SOL), gonfle = Math.max(0, (t - SOL - .12) / (AGONIE - SOL - .12));
    c.sp.rotation = calme ? 0 : c.sens * (1.42 * chute - (apres < .22 && chute === 1 ? Math.sin(apres / .22 * Math.PI) * .16 : 0)) + (t < BASCULE ? Math.sin(t * 27) * .11 * (1 - t / BASCULE * .4) : 0); // il vacille, puis tombe d'un bloc
    const g = c.z * (1 + .12 * gonfle + (calme ? 0 : Math.sin(t * 52) * .035 * gonfle)); if (c.tx.ready) c.sp.scale.set(g / c.tx.res * c.face, g / c.tx.res); c.sp.position.set(c.x + (calme ? 0 : Math.sin(t * 60) * 2.4 * gonfle), c.y - (calme ? 0 : 20 * c.z * chute)); c.sp.zIndex = c.y; c.sp.tint = t < .1 || (gonfle > 0 && Math.sin(t * 40) > 0) ? 0xffd9a0 : 0xffffff; c.sp.alpha = calme ? 1 - u * .6 : 1;
    low.ellipse(c.x + (calme ? 0 : (fond - c.x) * chute), c.y + 2, (40 + (calme ? 0 : 34 * chute)) * c.z, 15 * c.z).fill({ color: INK, alpha: .26 }); if (gonfle > 0) rayons(low, fond, c.y, c.a + t, 60 + 110 * gonfle, GOLD, .6 * gonfle);
    if (chute === 1 && !c.tape) { c.tape = true; this.son('patatras', c.x, c.y); this.outils.ring(fond, c.y, 120, 0xc9b48c, .5, 10); if (!calme) { this.outils.secoue(.9); for (let i = 0; i < 9; i++) this.outils.bit('gemme', fond + (Math.random() - .5) * 110, c.y, 0xd9c08a, .42, .6, (Math.random() - .5) * 220, -50 - Math.random() * 70, 220); } }
  }
  private eclate(c: Corps, butin: boolean): void {
    if (c.boum >= 0) return; c.boum = 0; if (c.sp && !c.tape) c.tape = true; if (c.sp) c.x += c.sens * 30 * c.z; const { x, y } = c; if (!butin && !c.sp) return; this.son(butin ? 'boum' : 'plop', x, y); this.outils.ring(x, y - 10, 210, GOLD, .7, 14); this.outils.ring(x, y - 10, 130, CREAM, .45, 16); this.outils.secoue(.7);
    for (let i = 0; i < 10; i++) this.outils.bit('gemme', x, y - 20, 0xe8d3a0, .6, .6, Math.cos(i * .63) * 190, Math.sin(i * .63) * 130 - 50, 90); if (butin) for (let i = 0; i < 16; i++) this.outils.bit('piece', x + (Math.random() - .5) * 24, y - 26, 0xffffff, .5 + Math.random() * .25, .8 + Math.random() * .4, (Math.random() - .5) * 420, -220 - Math.random() * 190, 680);
  }
  /** Il vole en tournant, rebondit, se pose dans sa lumière avec son nom, puis part rejoindre l'équipe. Faux : il est gagné. */
  private objet(c: Corps, q: Chute, dt: number, fin: number, low: Graphics, calme: boolean, moi?: { x: number; y: number }): boolean {
    q.t += dt; if (q.t < 0) return true; const u = Math.min(1, q.t / VOL), re = Math.min(1, Math.max(0, (q.t - VOL) / REBOND)), h = u < 1 ? arc(u) * 128 + (1 - u) * 34 : arc(re) * 18, x = c.x + (q.x - c.x) * u, y = c.y + (q.y - c.y) * u, al = Math.min(1, Math.max(0, (q.t - VOL) / .2)) * (1 - fin);
    if (u === 1 && !q.pose) { q.pose = true; this.son('cling', x, y); this.outils.ring(x, y, 52, RAYON[q.r], .4, 7); q.nom.visible = true; }
    if (fin >= 1) { q.o.destroy({ children: true }); this.son('coffre', moi?.x ?? x, moi?.y ?? y); if (moi) this.outils.ring(moi.x, moi.y - 20, 60, RAYON[q.r], .45, 8); return false; }
    const f = fin * fin, M = moi ?? { x, y }; q.o.visible = true; q.o.position.set(x + (M.x - x) * f, y + (M.y - 24 - y) * f - arc(Math.min(1, fin)) * 40); q.o.scale.set(1 - .55 * f); q.dessin.position.y = -24 - h - (calme || re < 1 ? 0 : Math.abs(Math.sin(q.t * 2.6)) * 4); q.dessin.rotation = calme ? 0 : (1 - u) * 9 * q.tour; q.nom.alpha = al;
    low.ellipse(x, y, 24 * (1 - h / 260), 9 * (1 - h / 260)).fill({ color: INK, alpha: .24 * (1 - fin) }); if (al > 0) { const w = 17 + q.r * 3, H = 120 + q.r * 34; for (const [k, a] of [[1, .22], [.55, .34]] as const) low.poly([x - w * k, y, x + w * k, y, x + w * k * .55, y - H, x - w * k * .55, y - H]).fill({ color: RAYON[q.r], alpha: a * al }); low.ellipse(x, y, w * 1.9, w * .75).fill({ color: RAYON[q.r], alpha: .42 * al }); } return true;
  }
  private pres(x: number, y: number): Corps | undefined { return [...this.l].reverse().find((q) => Math.hypot(q.x - x, q.y - y) < 130 && q.boum < .5); }
  /** On change de lieu : plus rien à montrer ici */
  vide(): void { for (const c of this.l) { c.sp?.destroy(); for (const q of c.l) q.o.destroy({ children: true }); } this.l = []; }
}
/** Des rayons de lumière tournent au ras du sol */
function rayons(g: Graphics, x: number, y: number, a0: number, r: number, c: number, al: number): void {
  if (al <= .01) return; for (let i = 0; i < 10; i++) { const a = a0 + i * .6283, d = i % 2 ? .08 : .14, R = r * (i % 2 ? .7 : 1); g.poly([x, y - 16, x + Math.cos(a - d) * R, y - 16 + Math.sin(a - d) * R * .8, x + Math.cos(a + d) * R, y - 16 + Math.sin(a + d) * R * .8]).fill({ color: i % 2 ? CREAM : c, alpha: al }); }
}
