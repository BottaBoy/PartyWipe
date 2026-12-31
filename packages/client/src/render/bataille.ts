// « Bataille de château » : le terrain aux couleurs de chaque château, les tours, les Maîtres, les camps à signer, et le retour au château.
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { ECLAT, F, FOYER, NOM_LIEU, PORTEE_TOUR, SIGNE_R, SIZE, chez, placeTour, planB, rand, rangB, type ChateauId, type LieuK, type PlanB, type Seeded, type Snap } from '@pw/engine';
import * as A from '../art/art';
import { CADRE_BAT, CADRE_S, SEIGNEURS, chateauB, ruineB, tourB } from '../art/chateaux';
import { CADRE_LIEU, signeLieu } from '../art/lieux';
import { tr } from '../i18n/tr';
import { clock } from '../ui/dom';
import type { Calque } from './calque';
import type { Outils } from './talents';
import { tx, type Tx } from './tex';

const INK = 0x3a2010, CREAM = 0xfffbef, OR = 0xf2c54b, LARGE = 176;
/** Mon camp en bleu, le premier adversaire en rouge, le deuxième en violet */
export const CAMP_B = [0x5f9be0, 0xe0533a, 0xa468d0] as const, CLAIR_B = [0x9fe0ff, 0xffb09a, 0xd9b0ff] as const, LISERE_B: A.Camp[] = ['allie', 'ennemi', 'tiers'];
/** La vie d'un mur ou d'un sbire, et la couleur d'une tombe : la pierre prend la teinte de l'équipe */
export const VIE_B = [0x7fb2ec, 0xe0533a, 0xb07fe0] as const, TOMBE_B = [0x8fc4ff, 0xff9480, 0xc9a0f5] as const;
/** De quelle couleur est ce monstre : 0, 1, 2, ou −1 s'il n'est à personne */
export const rangM = (fl: number): number => fl & F.ami ? fl & F.tiers ? -1 : 0 : fl & F.tiers ? 2 : 1;
interface Ton { fond: number; t: [number, number, number]; bord: number; pave: number; caillou: number; rond: number }
export const TONS: Record<ChateauId, Ton> = {
  ferme: { fond: 0xbfca6e, t: [0xaebb59, 0xd6d684, 0xb6c464], bord: 0x9a7a44, pave: 0xecd6a2, caillou: 0xcfb27a, rond: 0xe8b02e },
  cour: { fond: 0xe6b48f, t: [0xd99d79, 0xf0c9a4, 0xe0a886], bord: 0xb9862e, pave: 0xf3e6cd, caillou: 0xd9c49c, rond: 0xa31f33 },
  minuit: { fond: 0xa79bbd, t: [0x9486ae, 0xb9afcc, 0x9d90b5], bord: 0x574d70, pave: 0xd3cadd, caillou: 0xb0a4c0, rond: 0xf08a24 },
};
export const surRoute = (P: PlanB, x: number, y: number, d = LARGE / 2 + 14): boolean => P.routes.some((v) => v.p.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < d * d)) || P.chateaux.some((c) => (c.x - x) ** 2 + (c.y - y) ** 2 < (FOYER + 14) ** 2);
/** Le morceau de carte plus proche de ce château que des autres */
export function secteur(P: PlanB, c: number): number[] {
  let l: [number, number][] = [[0, 0], [SIZE, 0], [SIZE, SIZE], [0, SIZE]]; const a = P.chateaux[c];
  P.chateaux.forEach((b, e) => { if (e === c) return; const nx = b.x - a.x, ny = b.y - a.y, k = (b.x ** 2 + b.y ** 2 - a.x ** 2 - a.y ** 2) / 2, f = ([x, y]: [number, number]) => x * nx + y * ny - k, r: [number, number][] = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], u = f(p), v = f(q); if (u <= 0) r.push(p); if (u * v < 0) { const t = u / (u - v); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); l = r; }); return l.flat();
}
/** Chaque château a sa terre : la ferme et ses sillons, le jardin royal et ses massifs, le cimetière du manoir. La route change de pavé d'une terre à l'autre. */
export function solB(s: Seeded, P: PlanB): Container {
  const c = new Container(), g = new Graphics(), ton = (x: number, y: number) => TONS[P.chateaux[chez(P, x, y)].id], n = P.n; P.chateaux.forEach((q, i) => g.poly(secteur(P, i)).fill(TONS[q.id].fond));
  for (let i = 0; i < 52; i++) { const x = rand(s) * SIZE, y = rand(s) * SIZE, w = 90 + rand(s) * 150, k = chez(P, x, y); if ([0, 1, 2, 3, 4, 5].some((j) => chez(P, x + Math.cos(j * 1.047) * w, y + Math.sin(j * 1.047) * w * .6) !== k)) continue; g.ellipse(x, y, w, w * .6).fill({ color: ton(x, y).t[i % 3], alpha: .55 }); }
  for (let i = 0, m = 0; i < 160 && m < 9 * n; i++) {
    const x = 200 + rand(s) * (SIZE - 400), y = 170 + rand(s) * (SIZE - 340); if (surRoute(P, x, y, 320) || P.lieux.some((l) => Math.hypot(l.x - x, l.y - y) < 330)) continue; m++; const id = P.chateaux[chez(P, x, y)].id;
    if (id === 'ferme') { for (let k = -3; k <= 3; k++) g.moveTo(x - 110, y + k * 22).lineTo(x + 110, y + k * 22 - 14); g.stroke({ color: 0x8f7a3a, width: 7, alpha: .4, cap: 'round' }); }
    else if (id === 'cour') { g.roundRect(x - 90, y - 60, 180, 120, 26).fill({ color: 0x9db45c, alpha: .7 }).stroke({ color: 0x6d8238, width: 5, alpha: .6 }); for (let k = 0; k < 12; k++) g.circle(x - 70 + (k % 6) * 28, y - 24 + Math.floor(k / 6) * 48, 8).fill({ color: k % 3 ? 0xc83a48 : 0xf2c54b, alpha: .9 }); }
    else { g.roundRect(x - 96, y - 58, 192, 116, 14).fill({ color: 0x8a7ca6, alpha: .6 }).stroke({ color: 0x574d70, width: 5, alpha: .5 }); for (let k = 0; k < 6; k++) { const u = x - 64 + (k % 3) * 64, v = y - 20 + Math.floor(k / 3) * 50; g.moveTo(u - 13, v + 14).lineTo(u - 13, v - 6).arc(u, v - 6, 13, Math.PI, 0).lineTo(u + 13, v + 14).closePath().fill({ color: 0xcfc8dc, alpha: .85 }).stroke({ color: 0x574d70, width: 3, alpha: .7 }); } } // des tombes bien rangées
  }
  for (let e = 0; e < n; e++) for (let f = e + 1; f < n; f++) { const a = P.chateaux[e], b = P.chateaux[f], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, l = Math.hypot(x - P.x, y - P.y); if (n === 2) g.moveTo(0, P.y).lineTo(SIZE, P.y); else { const u = (x - P.x) / l, v = (y - P.y) / l, t = Math.min(...[u > 0 ? (SIZE - P.x) / u : -P.x / u, v > 0 ? (SIZE - P.y) / v : -P.y / v].filter((q) => q > 0)); g.moveTo(P.x, P.y).lineTo(P.x + u * t, P.y + v * t); } g.stroke({ color: INK, width: 6, alpha: .2 }); } c.addChild(g);
  // la route : le bord d'abord, puis le pavé ; chaque moitié aux couleurs de son château
  const r = new Graphics(), bouts = P.routes.flatMap((v) => { const m = Math.floor(v.p.length / 2); return [[v.a, v.p.slice(0, m + 1)], [v.b, v.p.slice(m)]] as [number, { x: number; y: number }[]][]; }), trait = (p: { x: number; y: number }[], w: number, col: number, alpha = 1) => { r.moveTo(p[0].x, p[0].y); for (const q of p) r.lineTo(q.x, q.y); r.stroke({ color: col, width: w, cap: 'round', join: 'round', alpha }); }, T = (e: number) => TONS[P.chateaux[e].id];
  for (const [e, p] of bouts) trait(p, LARGE + 14, T(e).bord, .75); P.chateaux.forEach((q, e) => r.circle(q.x, q.y, FOYER).fill({ color: T(e).bord, alpha: .75 })); for (const [e, p] of bouts) trait(p, LARGE, T(e).pave);
  P.chateaux.forEach((q, e) => r.circle(q.x, q.y, FOYER - 8).fill(T(e).pave).circle(q.x, q.y, FOYER - 34).stroke({ color: T(e).rond, width: 9, alpha: .7 }));
  for (const [e, p] of bouts) p.forEach((q, i) => { if (i % 2) return; const a = rand(s) * 6.283, l = rand(s) * LARGE * .36; r.ellipse(q.x + Math.cos(a) * l, q.y + Math.sin(a) * l, 11 + rand(s) * 8, 6 + rand(s) * 4).fill({ color: T(e).caillou, alpha: .8 }); });
  // les camps à signer : une clairière de terre battue, bordée de pierres
  for (const l of P.lieux) { const R = l.k === 'contrat' ? 205 : 158; r.circle(l.x, l.y, R).fill({ color: 0x8a6b3a, alpha: .5 }).circle(l.x, l.y, R - 9).fill({ color: 0xe3cb96, alpha: .92 }); const m = l.k === 'contrat' ? 26 : 20; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rand(s) * .12, z = 9 + rand(s) * 6; r.ellipse(l.x + Math.cos(a) * (R - 3), l.y + Math.sin(a) * (R - 3), z, z * .72).fill(0xcfc4ae).stroke({ color: INK, width: 2.6, alpha: .7 }); } }
  c.addChild(r); for (const l of P.lieux) { const t = tx(`lieu:${l.k}`, signeLieu[l.k], CADRE_LIEU, 3.4), o = new Sprite(); o.alpha = .34; o.position.set(l.x, l.y); c.addChild(o); let id = 0; const pose = () => { if (o.destroyed) return; if (t.ready) { o.texture = t.tex; o.anchor.set(t.ax, t.ay); o.scale.set((l.k === 'contrat' ? 3.4 : 2.7) / t.res); } else if (id++ < 200) window.setTimeout(pose, 60); }; pose(); }
  return c;
}
/** Ce qu'on gagne à signer, en deux mots, sur le panneau */
export const GAIN: Record<LieuK, string> = { interim: 'Des renforts pour deux vagues', fanfare: 'Toute l’équipe frappe plus fort', contrat: 'Un boss marche avec toi' };
/** Les panneaux des camps à signer : le nom, ce qu'on y gagne, et où ça en est. Toujours sur la carte, même vides. */
export class LieuxB {
  readonly root = new Container(); private l: { o: Container; nom: Text; etat: Text; fond: Graphics; k: string }[] = [];
  constructor(private P: PlanB) {}
  private panneau(i: number, res: number): LieuxB['l'][number] {
    const L = this.P.lieux[i], T = (t: string, z: number, fill: string) => { const q = new Text({ text: t, style: { fontFamily: "'Alegreya', serif", fontWeight: '700', fontSize: z, fill }, resolution: res }); q.anchor.set(.5); return q; }, o = new Container(), fond = new Graphics(), nom = T(tr(NOM_LIEU[L.k]), 19, '#3A2010'), gain = T(tr(GAIN[L.k]), 14, '#6B4A26'), etat = T('', 16, '#3A2010'); nom.y = -20; gain.y = 0; etat.y = 20; o.addChild(fond, nom, gain, etat); o.position.set(L.x, L.y - (L.k === 'contrat' ? 236 : 188)); this.root.addChild(o); (o as Container & { gain?: Text }).gain = gain; return { o, nom, etat, fond, k: '' };
  }
  /** Camp vide : le temps qui reste, rien d'autre. Ouvert : son nom et ce qu'il donne, tant qu'on est loin ; une seule ligne quand on s'y bat. */
  frame(b: Snap, me: { x: number; y: number } | undefined, low: Calque, now: number, zoom: number, dpr: number, calme: boolean, inV: (x: number, y: number, r: number) => boolean): void {
    const B = b.bat!; this.P.lieux.forEach((L, i) => {
      const [st, t, pr, par] = B.l[i], vu = inV(L.x, L.y, 330); let e = this.l[i]; if (!vu) { if (e) e.o.visible = false; return; } e ??= this.l[i] = this.panneau(i, Math.min(4, Math.max(2, zoom * dpr * 1.2))); e.o.visible = true;
      const rang = par >= 0 ? rangB(B.c, par) : -1, bat = calme ? 0 : Math.sin(now * 5), col = rang >= 0 ? CAMP_B[rang as 0] : OR;
      if (st === 2) { // le contrat est par terre : le cercle où se tenir, et la part déjà signée
        low.circle(L.x, L.y, SIGNE_R + bat * 2).fill({ color: col, alpha: .2 }).stroke({ color: INK, width: 9, alpha: .55 }).circle(L.x, L.y, SIGNE_R + bat * 2).stroke({ color: OR, width: 5, alpha: .95 }); if (pr > 0) { low.moveTo(L.x, L.y - SIGNE_R + 14).arc(L.x, L.y, SIGNE_R - 14, -Math.PI / 2, -Math.PI / 2 + pr / 100 * 6.2832).stroke({ color: col, width: 15, alpha: .95 }); }
        const y = L.y - 6 - (calme ? 0 : Math.abs(Math.sin(now * 3)) * 7); low.ombre(L.x, L.y + 26, 30, 10, INK, .3); low.roundRect(L.x - 24, y - 32, 48, 60, 5).fill(0xfff6e3).stroke({ color: INK, width: 4 }); for (let k = 0; k < 3; k++) low.moveTo(L.x - 15, y - 20 + k * 10).lineTo(L.x + 12, y - 20 + k * 10); low.stroke({ color: 0x9a8f7a, width: 3 }).circle(L.x + 12, y + 17, 8).fill(0xc5341f).stroke({ color: INK, width: 3 });
      } else if (st === 1) low.circle(L.x, L.y, SIGNE_R).stroke({ color: OR, width: 4, alpha: .55 });
      const dit = st === 2 ? pr > 0 ? rang === 0 ? `Signature : ${pr} %` : `L’ennemi signe : ${pr} %` : 'À signer : reste dans le cercle' : st === 1 ? L.k === 'contrat' ? 'Bats le boss, puis signe' : 'Bats les gardiens, puis signe' : t < 0 ? 'Le boss est en marche' : clock(t), plein = !!st && !(me && Math.hypot(me.x - L.x, me.y - L.y) < 360), k = `${dit}|${st}|${rang}|${plein}`;
      if (e.k !== k) { e.k = k; e.etat.text = tr(dit); e.etat.style.fill = st === 2 ? rang > 0 ? '#A32815' : '#1F5FB8' : st === 1 ? '#A8660F' : '#7A6A55'; const G = (e.o as Container & { gain?: Text }).gain!, w = (plein ? Math.max(e.nom.width, e.etat.width, G.width) : e.etat.width) + (plein ? 26 : 18), y = plein ? -36 : 7, H = plein ? 70 : 26; e.nom.visible = G.visible = plein; e.fond.clear().roundRect(-w / 2, y, w, H, 9).fill({ color: CREAM, alpha: .95 }).stroke({ color: INK, width: 6 }).roundRect(-w / 2, y, w, H, 9).stroke({ color: st === 2 ? rang > 0 ? CAMP_B[rang as 1] : CAMP_B[0] : st === 1 ? OR : 0xb7a88c, width: 3 }); }
      e.o.scale.set(Math.max(.9, Math.min(1.9, .82 / zoom))); e.o.alpha = st ? 1 : .86;
    });
  }
}
type Lie = (sp: Sprite, t: Tx, k: number) => void;
/** Les tours et les châteaux : toujours là, même loin de mon équipe */
export class MursB {
  private l = new Map<string, { sp: Sprite; k: string }>(); private P: PlanB;
  constructor(private bind: Lie, private ents: Container, graine: number) { this.P = planB(graine); }
  private pose(id: string, t: Tx, k: string, z: number, x: number, y: number, prof = y): Sprite { let e = this.l.get(id); if (!e) { e = { sp: new Sprite(), k: '' }; this.ents.addChild(e.sp); this.l.set(id, e); } if (e.k !== k) { e.k = k; this.bind(e.sp, t, z); } e.sp.position.set(x, y); e.sp.zIndex = prof; return e.sp; }
  /** Protégé : rien ne l'entame tant qu'une tour tient devant lui. Un petit bouclier à la place de la vie. */
  private bouclier(g: Calque, x: number, y: number, k: number): void { g.moveTo(x - 11 * k, y - 11 * k).lineTo(x + 11 * k, y - 11 * k).lineTo(x + 11 * k, y + 1 * k).quadraticCurveTo(x + 9 * k, y + 10 * k, x, y + 14 * k).quadraticCurveTo(x - 9 * k, y + 10 * k, x - 11 * k, y + 1 * k).closePath().fill(0xd9d3c4).stroke({ color: INK, width: 2.6, join: 'round' }).moveTo(x, y - 7 * k).lineTo(x, y + 9 * k).stroke({ color: 0x9a8f7a, width: 2.4 * k, cap: 'round' }); }
  /** La poussière derrière une équipe au trot */
  private pas: { x: number; y: number; t: number }[] = [];
  private trot(b: Snap, me: { x: number; y: number }, low: Calque, now: number, calme: boolean): void {
    const d = this.pas[this.pas.length - 1]; if ((b.bat!.tr ?? 0) > .5 && !calme && (!d || Math.hypot(d.x - me.x, d.y - me.y) > 26)) this.pas.push({ x: me.x + Math.sin(now * 37) * 26, y: me.y + 16 + Math.cos(now * 53) * 9, t: now });
    this.pas = this.pas.filter((q) => now - q.t < .7 && now >= q.t); for (const q of this.pas) { const k = (now - q.t) / .7; low.ellipse(q.x, q.y - k * 7, 8 + k * 13, 5 + k * 8).fill({ color: 0xfff6dc, alpha: .75 * (1 - k) }); }
  }
  /** La tour a choisi un héros : un trait rouge part d'elle, et une cible se pose sur lui */
  private vise(b: Snap, x: number, y: number, haut: number, a: [number, number, 0 | 1], high: Graphics, now: number, calme: boolean): void {
    const [hx, hy, mien] = a, X = x, Y = y - haut, c = mien ? 0xff3a20 : 0xf2a03a, al = mien ? .95 : .6, l = Math.hypot(hx - X, hy - 18 - Y) || 1, n = Math.floor(l / 26), d = calme ? 0 : now * 2.4 % 1; for (let i = 0; i < n; i++) { const u = (i + d) / n, v = Math.min(1, u + 13 / l); high.moveTo(X + (hx - X) * u, Y + (hy - 18 - Y) * u).lineTo(X + (hx - X) * v, Y + (hy - 18 - Y) * v); } high.stroke({ color: c, width: mien ? 5 : 3.5, alpha: al, cap: 'round' });
    const r = 25 + (calme ? 0 : Math.sin(now * 9) * 3); high.circle(hx, hy - 16, r).stroke({ color: INK, width: 6, alpha: al * .5 }).circle(hx, hy - 16, r).stroke({ color: c, width: 3.4, alpha: al }); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; high.moveTo(hx + Math.cos(q) * (r - 7), hy - 16 + Math.sin(q) * (r - 7)).lineTo(hx + Math.cos(q) * (r + 8), hy - 16 + Math.sin(q) * (r + 8)); } high.stroke({ color: c, width: 3.4, alpha: al, cap: 'round' });
  }
  frame(b: Snap, me: { x: number; y: number } | undefined, low: Calque, bars: Calque, high: Graphics, now: number, calme: boolean, inV: (x: number, y: number, r: number) => boolean): void {
    const B = b.bat!, P = this.P, vu = (c: number, v: number, n: number) => B.a.find((q) => q[0] === c && q[1] === v && q[2] === n); if (me) this.trot(b, me, low, now, calme); for (const [c, v, n, hp, prot] of B.t) {
      const q = placeTour(P, c, v, n), rang = rangB(B.c, c), moi = !rang, camp = LISERE_B[rang], K = P.chateaux[c].id, vif = hp > 0, k = `${vif ? 't' : 'r'}:${K}:${camp}`, sp = this.pose(`t${c}${v}${n}`, vif ? tx(`bat:${k}`, () => A.border(tourB(K), camp, .7), CADRE_BAT.tour, 1.5, true) : tx(`bat:${k}`, () => A.border(ruineB(K), 'neutre', .7), CADRE_BAT.ruine, 1.3, true), k, .92, q.x, q.y + 16);
      sp.visible = inV(q.x, q.y - 60, 190); const a = vif ? vu(c, v, n) : undefined; if (a && inV(a[3], a[4], 300)) this.vise(b, q.x, q.y, 92, [a[3], a[4], a[5]], high, now, calme); if (!sp.visible) continue; low.ombre(q.x, q.y + 16, 48, 17, INK, .26); if (!vif) continue; const l = me ? Math.hypot(me.x - q.x, me.y - q.y) : 9e9, C = CAMP_B[rang];
      if (!moi && l < PORTEE_TOUR + 230) { const fache = !!a?.[5], R = PORTEE_TOUR + (calme ? 0 : Math.sin(now * (fache ? 9 : 2.6)) * (fache ? 4 : 2)); low.circle(q.x, q.y, R).fill({ color: C, alpha: fache ? .2 : l < PORTEE_TOUR ? .13 : .06 }).stroke({ color: C, width: fache ? 7 : l < PORTEE_TOUR ? 5 : 3.5, alpha: fache ? .95 : .7 }); }
      if (prot) this.bouclier(bars, q.x, q.y + 26, 1); else bars.barre(q.x, q.y + 24, 78, 9, hp / 100, VIE_B[rang]); sp.alpha += ((me && Math.abs(me.x - q.x) < 60 && me.y < q.y && me.y > q.y - 130 ? .55 : 1) - sp.alpha) * .15;
    }
    // le coup d'éclat d'un Maître : la zone se remplit à la couleur de son camp, et tombe quand elle est pleine
    for (const [c, x, y, u] of B.ec ?? []) if (inV(x, y, ECLAT.r + 30)) { const C = CAMP_B[rangB(B.c, c)]; low.circle(x, y, ECLAT.r).fill({ color: C, alpha: .16 }).stroke({ color: INK, width: 8, alpha: .4 }).circle(x, y, ECLAT.r).stroke({ color: C, width: 4.5, alpha: .95 }).circle(x, y, ECLAT.r * u).fill({ color: C, alpha: .32 }); }
    P.chateaux.forEach((q, c) => {
      const arme = B.ec?.find((o) => o[0] === c), saut = arme && !calme ? Math.sin(arme[3] * Math.PI) * 13 : 0, rang = rangB(B.c, c), moi = !rang, camp = LISERE_B[rang], K = q.id, [hp, , prot] = B.h[c], la = inV(q.x, q.y - 120, 330), bas = B.ko.includes(c), leve = !B.p && !bas, C = CAMP_B[rang], a = bas ? undefined : vu(c, -1, 0); if (a && inV(a[3], a[4], 400)) this.vise(b, q.x, q.y, 130, [a[3], a[4], a[5]], high, now, calme);
      const sp = this.pose(`c${c}`, bas ? tx(`bat:cr:${K}`, () => A.border(ruineB(K), 'neutre', .7), CADRE_BAT.ruine, 2, true) : tx(`bat:c:${K}:${camp}`, () => A.border(chateauB(K), camp, .6), CADRE_BAT.chateau, 1.7, true), bas ? 'r' : 'c', bas ? 2.1 : 1.12, q.x, q.y + 18);
      // le Maître est peint à peu près à sa taille à l'écran : bien plus grand, les bords de son paravent scintillaient dès que la carte bougeait
      const m = this.pose(`m${c}`, leve ? tx(`bat:ml:${K}:${camp}`, () => A.border(SEIGNEURS[K].leve(), camp, .6), CADRE_S.leve, 1.25, true) : tx(`bat:ma:${K}:${camp}`, () => A.border(SEIGNEURS[K].assis(), camp, .6), CADRE_S.assis, 1, true), leve ? 'l' : 'a', leve ? .8 : .62, q.x, q.y + 66 - saut + (leve && !calme ? Math.sin(now * 5) * 4 : 0), q.y + 60);
      sp.visible = la; m.visible = la && !bas; if (!la) return; low.ombre(q.x, q.y + 20, 150, 46, INK, .24); if (bas) { sp.alpha = 1; return; } const cache = me && Math.abs(me.x - q.x) < 170 && me.y < q.y + 10 && me.y > q.y - 250; sp.alpha += ((hp > 0 ? cache ? .5 : 1 : .4) - sp.alpha) * .15; m.alpha = sp.alpha; low.ombre(q.x, q.y + 66, 62, 20, INK, .3);
      if (!moi && me && Math.hypot(me.x - q.x, me.y - q.y) < PORTEE_TOUR + 330) low.circle(q.x, q.y, PORTEE_TOUR + 60).fill({ color: C, alpha: a?.[5] ? .16 : .08 }).stroke({ color: C, width: a?.[5] ? 7 : 4, alpha: .7 });
      if (moi) low.circle(q.x, q.y, FOYER - 14 + (calme ? 0 : Math.sin(now * 2) * 3)).stroke({ color: 0x6fae3c, width: 5, alpha: .75 }); if (prot) this.bouclier(bars, q.x, q.y + 84, 1.5); else bars.barre(q.x, q.y + 78, 170, 13, hp / 100, VIE_B[rang]);
    });
    for (const p of b.pl) if (p.rp !== undefined && inV(p.x, p.y, 260)) rappel(low, high, p.x, p.y + 12, p.rp, now, p.en ?? 0, calme);
  }
}
/** Un signe de rune, tracé dans un petit carré */
const RUNES: [number, number][][] = [[[0, 1], [0, -1], [.6, -.3], [0, .2]], [[-.5, 1], [-.5, -1], [.5, 0], [-.5, .3]], [[-.5, -1], [.5, 1], [.5, -1], [-.5, 1]], [[0, 1], [0, -1], [-.6, -.3], [.6, -.3]], [[-.5, 1], [0, -1], [.5, 1], [0, .2]], [[-.5, -.9], [.4, -.9], [-.4, .9], [.5, .9]]];
/** L'équipe rentre : un cercle de runes tourne à ses pieds, une colonne de lumière monte, de plus en plus forte. `k` : de 0 à 1. */
function rappel(low: Calque, high: Graphics, x: number, y: number, k: number, now: number, rang: 0 | 1 | 2, calme: boolean): void {
  const C = CAMP_B[rang], L = CLAIR_B[rang], R = 74, E = .62, t = calme ? 0 : now, naît = Math.min(1, k * 9), P = (a: number, r: number): [number, number] => [x + Math.cos(a) * r, y + Math.sin(a) * r * E];
  low.ellipse(x, y, R * naît, R * E * naît).fill({ color: L, alpha: .2 + .25 * k }).stroke({ color: INK, width: 9, alpha: .35 }).ellipse(x, y, R * naît, R * E * naît).stroke({ color: C, width: 5, alpha: .95 }).ellipse(x, y, R * .66 * naît, R * .66 * E * naît).stroke({ color: L, width: 3, alpha: .9 });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * .9, [u, v] = P(a, R * .83 * naît), l = RUNES[i % 6], z = 7.5; low.moveTo(u + l[0][0] * z, v + l[0][1] * z * .8); for (const [p, q] of l.slice(1)) low.lineTo(u + p * z, v + q * z * .8); } low.stroke({ color: CREAM, width: 3, alpha: .95, cap: 'round', join: 'round' });
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 - t * 1.5, [u, v] = P(a, R * .62 * naît), [p, q] = P(a + 2.0944, R * .62 * naît); low.moveTo(u, v).lineTo(p, q); } low.stroke({ color: C, width: 2.6, alpha: .7 });
  if (k > 0) { const n = Math.max(3, Math.ceil(k * 40)); for (let i = 0; i <= n; i++) { const [u, v] = P(-Math.PI / 2 + k * 6.2832 * i / n, R + 13); if (i) low.lineTo(u, v); else low.moveTo(u, v); } low.stroke({ color: C, width: 8, alpha: 1, cap: 'round', join: 'round' }); } // ce qui reste à attendre se lit sur le cercle du dehors
  // la colonne : étroite et pâle au début, large et vive à la fin
  const H = 120 + 210 * k, l = (14 + 34 * k) * naît * (1 + (calme ? 0 : Math.sin(now * 11) * .06)); for (const [w, al] of [[1.35, .1 + .12 * k], [.85, .14 + .2 * k], [.4, .2 + .45 * k]] as const) high.poly([x - l * w, y, x - l * w * .8, y - H, x + l * w * .8, y - H, x + l * w, y]).fill({ color: w < .5 ? CREAM : L, alpha: al });
  if (!calme) for (let i = 0; i < 12; i++) { const u = (now * (.5 + .75 * k) + i * .618) % 1, a = i * 2.4 + now * 2.6, r = (R * .74) * (1 - u * .55), z = (3 + (i % 3)) * (1 - u * .5); high.star(x + Math.cos(a) * r, y + Math.sin(a) * r * E - u * (90 + 120 * k), 4, z + 2.4, z * .45, a).fill({ color: i % 2 ? CREAM : L, alpha: Math.min(1, u * 6) * (1 - u) }); }
}
/** Le coup d'éclat d'un Maître : Abel lâche une botte de foin, Richard rugit, Ella ouvre la porte à ses chauves-souris. Rend faux si ce n'est pas d'ici. */
export function eclatB(o: Outils, k: string, x: number, y: number, calme: boolean): boolean {
  if (k === 'ma-arme') return true; const R = ECLAT.r, tour = (n: number, f: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) f(i / n * 6.2832 + .2, i); };
  if (k === 'ma-foin') {
    o.secoue(.45); o.ring(x, y, R, OR, .55, 12); o.fx(.8, (g, q) => { const s = Math.min(1, q * 5), al = q > .55 ? (1 - q) / .45 : 1; tour(22, (a, i) => { const l = R * (.45 + i * 7 % 10 * .05) * s, u = x + Math.cos(a) * l * .25, v = y + Math.sin(a) * l * .2; for (const [c, w] of [[INK, 10], [i % 3 ? 0xf2c54b : 0xd9a02a, 5.5]] as const) g.moveTo(u, v).lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .8 - 8).stroke({ color: c, width: w, alpha: al, cap: 'round' }); }); });
    if (!calme) tour(12, (a, i) => o.bit('gemme', x, y - 16, i % 2 ? 0xf2c54b : 0xffe7a0, .35, .7, Math.cos(a) * 170, Math.sin(a) * 90 - 130, 460)); return true;
  }
  if (k === 'ma-rugit') {
    o.secoue(.6); o.fx(.6, (g, q) => { for (let i = 0; i < 3; i++) { const u = Math.min(1, Math.max(0, q * 1.5 - i * .22)); if (!u || u >= 1) continue; const r = R * (.2 + u); for (const [c, w] of [[INK, 13], [i % 2 ? CREAM : 0xe9b93a, 7]] as const) { tour(18, (a, j) => { const z = r + (j % 2 ? 9 : -9), X = x + Math.cos(a) * z, Y = y + Math.sin(a) * z; if (j) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath().stroke({ color: c, width: w * (1 - u * .6), alpha: 1 - u, join: 'round' }); } } }, true); return true;
  }
  if (k !== 'ma-brume') return false; o.ring(x, y, R, 0x7d5fb0, .7, 12); o.fx(1.3, (g, q) => { const al = q < .12 ? q / .12 : (1 - q) / .88; tour(9, (a, i) => { const d = R * (.3 + i % 3 * .24) * (1 + q * .25), u = a + q * .7; g.circle(x + Math.cos(u) * d, y + Math.sin(u) * d * .8, 38 + i % 3 * 9).fill({ color: i % 2 ? 0x8a7ca6 : 0xb7a6d8, alpha: .34 * al }); }); }, true);
  o.fx(.8, (g, q) => tour(8, (a, i) => { const d = 20 + (R + 50) * q, X = x + Math.cos(a) * d, Y = y - 26 + Math.sin(a) * d * .8 - q * 46, e = calme ? 5 : Math.sin(q * 34 + i * 2) * 9, z = 1 - q * .3; g.moveTo(X, Y + 5).quadraticCurveTo(X - 9 * z, Y - 9 - e, X - 23 * z, Y - 3 - e).quadraticCurveTo(X - 12 * z, Y - 1, X, Y + 5).quadraticCurveTo(X + 9 * z, Y - 9 - e, X + 23 * z, Y - 3 - e).quadraticCurveTo(X + 12 * z, Y - 1, X, Y + 5).fill({ color: 0x26232e, alpha: 1 - q * q }).stroke({ color: 0xb7a6d8, width: 1.8, alpha: 1 - q }); })); return true;
}
/** Le départ, l'arrivée, ou le retour qui rate. Rend faux si ce n'est pas d'ici. */
export function petitRap(o: Outils, k: string, x: number, y: number, en: 0 | 1 | 2, calme: boolean): boolean {
  if (k !== 'rapva' && k !== 'rapla' && k !== 'rapnon') return false; const C = CAMP_B[en], L = CLAIR_B[en]; if (k === 'rapnon') { o.ring(x, y, 60, 0xb7a88c, .35, 6); for (let i = 0; i < 6; i++) o.bit('gemme', x, y - 14, 0xd8d2c4, .35, .4, Math.cos(i * 1.047) * 90, Math.sin(i * 1.047) * 60 - 30, 200); return true; }
  const part = k === 'rapva'; o.fx(part ? .65 : .8, (g, q) => { const e = 1 - (1 - q) ** 3, l = part ? 52 * (1 - e) + 3 : 60 * (1 - e) + 2, H = 420; for (const [w, a] of [[1.5, .35], [1, .6], [.45, .95]] as const) g.poly([x - l * w, y + 12, x - l * w * .85, y - H, x + l * w * .85, y - H, x + l * w, y + 12]).fill({ color: w < .5 ? CREAM : L, alpha: a * (1 - q) }); });
  o.fx(.55, (g, q) => { const r = 50 + 95 * q; g.ellipse(x, y + 12, r, r * .62).stroke({ color: C, width: 12 * (1 - q) + 1, alpha: 1 - q }).ellipse(x, y + 12, r * .7, r * .43).stroke({ color: CREAM, width: 7 * (1 - q) + 1, alpha: 1 - q }); }, true);
  if (!calme) for (let i = 0; i < 12; i++) o.bit('gemme', x + Math.cos(i * .52) * 34, y + Math.sin(i * .52) * 20, i % 2 ? L : 0xffffff, .5, .8, Math.cos(i * .52) * 50, -170 - (i % 4) * 45, part ? -60 : 190); return true;
}
