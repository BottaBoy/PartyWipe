// « Bataille de château » : le terrain à deux visages, les tours, les châteaux et leurs Maîtres.
import { Container, Graphics, Sprite } from 'pixi.js';
import { CHATEAUX, FOYER, PORTEE_TOUR, ROUTES, SIZE, placeTour, rand, type Seeded, type Snap } from '@pw/engine';
import * as A from '../art/art';
import { CADRE_BAT, CADRE_S, SEIGNEURS, chateauB, ruineB, tourB } from '../art/chateaux';
import type { Calque } from './calque';
import { tx, type Tx } from './tex';

const INK = 0x3a2010, MIL = SIZE / 2, LARGE = 176;
/** Mon camp en bleu, l'autre en rouge, comme les liserés */
export const CAMP_B = { moi: 0x5f9be0, eux: 0xe0533a };
export const surRoute = (x: number, y: number, d = LARGE / 2 + 14): boolean => ROUTES.some((v) => v.p.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < d * d)) || CHATEAUX.some((c) => (c.x - x) ** 2 + (c.y - y) ** 2 < (FOYER + 14) ** 2);
/** La moitié basse est une ferme, la moitié haute un jardin royal ; la route change de pavé au milieu */
export function solB(s: Seeded): Container {
  const c = new Container(), g = new Graphics(); g.rect(0, MIL, SIZE, MIL).fill(0xbfca6e).rect(0, 0, SIZE, MIL).fill(0xe6b48f);
  for (let i = 0; i < 46; i++) { const bas = i % 2 === 0, x = rand(s) * SIZE, y = rand(s) * (MIL - 160) + (bas ? MIL + 80 : 80), w = 90 + rand(s) * 150; g.ellipse(x, y, w, w * .6).fill({ color: bas ? i % 4 ? 0xaebb59 : 0xd6d684 : i % 4 === 1 ? 0xd99d79 : 0xf0c9a4, alpha: .55 }); }
  // des sillons en bas, des massifs bien rangés en haut
  for (let i = 0; i < 9; i++) { const x = 200 + rand(s) * (SIZE - 400), y = MIL + 150 + rand(s) * (MIL - 330); if (surRoute(x, y, 330)) continue; for (let k = -3; k <= 3; k++) g.moveTo(x - 110, y + k * 22).lineTo(x + 110, y + k * 22 - 14); g.stroke({ color: 0x8f7a3a, width: 7, alpha: .4, cap: 'round' }); }
  for (let i = 0; i < 9; i++) { const x = 200 + rand(s) * (SIZE - 400), y = 170 + rand(s) * (MIL - 330); if (surRoute(x, y, 300)) continue; g.roundRect(x - 90, y - 60, 180, 120, 26).fill({ color: 0x9db45c, alpha: .7 }).stroke({ color: 0x6d8238, width: 5, alpha: .6 }); for (let k = 0; k < 12; k++) g.circle(x - 70 + (k % 6) * 28, y - 24 + Math.floor(k / 6) * 48, 8).fill({ color: k % 3 ? 0xc83a48 : 0xf2c54b, alpha: .9 }); }
  g.moveTo(0, MIL).lineTo(SIZE, MIL).stroke({ color: INK, width: 6, alpha: .22 }); c.addChild(g);
  const r = new Graphics(), moitie = (v: number, haut: boolean) => { const p = ROUTES[v].p, m = Math.floor(p.length / 2); return haut ? p.slice(m) : p.slice(0, m + 1); }, trait = (p: { x: number; y: number }[], w: number, col: number, alpha = 1) => { r.moveTo(p[0].x, p[0].y); for (const q of p) r.lineTo(q.x, q.y); r.stroke({ color: col, width: w, cap: 'round', join: 'round', alpha }); };
  for (const [col, w] of [[INK, LARGE + 14], [0, 0]] as const) for (const v of [0, 1]) for (const haut of [false, true]) if (w) trait(moitie(v, haut), w, haut ? 0xb9862e : 0x9a7a44, .75); for (const [i, q] of CHATEAUX.entries()) r.circle(q.x, q.y, FOYER).fill({ color: i ? 0xb9862e : 0x9a7a44, alpha: .75 }); for (const v of [0, 1]) for (const haut of [false, true]) trait(moitie(v, haut), LARGE, haut ? 0xf3e6cd : 0xecd6a2);
  for (const [i, q] of CHATEAUX.entries()) r.circle(q.x, q.y, FOYER - 8).fill(i ? 0xf3e6cd : 0xecd6a2).circle(q.x, q.y, FOYER - 34).stroke({ color: i ? 0xa31f33 : 0xe8b02e, width: 9, alpha: .7 });
  for (const v of [0, 1]) ROUTES[v].p.forEach((q, i) => { const haut = i > ROUTES[v].p.length / 2; if (i % 2 || surRoute(q.x, q.y, 1) === false) return; const a = rand(s) * 6.283, l = rand(s) * LARGE * .36; r.ellipse(q.x + Math.cos(a) * l, q.y + Math.sin(a) * l, 11 + rand(s) * 8, 6 + rand(s) * 4).fill({ color: haut ? 0xd9c49c : 0xcfb27a, alpha: .8 }); });
  c.addChild(r); return c;
}
type Lie = (sp: Sprite, t: Tx, k: number) => void;
/** Les tours et les châteaux : toujours là, même loin de mon équipe */
export class MursB {
  private l = new Map<string, { sp: Sprite; k: string }>();
  constructor(private bind: Lie, private ents: Container) {}
  private pose(id: string, t: Tx, k: string, z: number, x: number, y: number, prof = y): Sprite { let e = this.l.get(id); if (!e) { e = { sp: new Sprite(), k: '' }; this.ents.addChild(e.sp); this.l.set(id, e); } if (e.k !== k) { e.k = k; this.bind(e.sp, t, z); } e.sp.position.set(x, y); e.sp.zIndex = prof; return e.sp; }
  /** Protégé : rien ne l'entame tant qu'une tour tient devant lui. Un petit bouclier à la place de la vie. */
  private bouclier(g: Calque, x: number, y: number, k: number): void { g.moveTo(x - 11 * k, y - 11 * k).lineTo(x + 11 * k, y - 11 * k).lineTo(x + 11 * k, y + 1 * k).quadraticCurveTo(x + 9 * k, y + 10 * k, x, y + 14 * k).quadraticCurveTo(x - 9 * k, y + 10 * k, x - 11 * k, y + 1 * k).closePath().fill(0xd9d3c4).stroke({ color: INK, width: 2.6, join: 'round' }).moveTo(x, y - 7 * k).lineTo(x, y + 9 * k).stroke({ color: 0x9a8f7a, width: 2.4 * k, cap: 'round' }); }
  /** La poussière derrière une équipe au trot */
  private pas: { x: number; y: number; t: number }[] = [];
  private trot(b: Snap, me: { x: number; y: number }, low: Calque, now: number, calme: boolean): void {
    const d = this.pas[this.pas.length - 1]; if ((b.bat!.tr ?? 0) > .5 && !calme && (!d || Math.hypot(d.x - me.x, d.y - me.y) > 26)) this.pas.push({ x: me.x + Math.sin(now * 37) * 26, y: me.y + 16 + Math.cos(now * 53) * 9, t: now });
    this.pas = this.pas.filter((q) => now - q.t < .7 && now >= q.t); for (const q of this.pas) { const k = (now - q.t) / .7; low.ellipse(q.x, q.y - k * 7, 8 + k * 13, 5 + k * 8).fill({ color: 0xfff6dc, alpha: .75 * (1 - k) }); }
  }
  frame(b: Snap, me: { x: number; y: number } | undefined, low: Calque, bars: Calque, now: number, calme: boolean, inV: (x: number, y: number, r: number) => boolean): void {
    const B = b.bat!; if (me) this.trot(b, me, low, now, calme); for (const [c, v, n, hp, prot] of B.t) {
      const q = placeTour(c, v, n), moi = c === B.c, camp = moi ? 'allie' : 'ennemi', K = CHATEAUX[c].id, vif = hp > 0, k = `${vif ? 't' : 'r'}:${K}:${camp}`, sp = this.pose(`t${c}${v}${n}`, vif ? tx(`bat:${k}`, () => A.border(tourB(K), camp, .7), CADRE_BAT.tour, 1.5) : tx(`bat:${k}`, () => A.border(ruineB(K), 'neutre', .7), CADRE_BAT.ruine, 1.3), k, .92, q.x, q.y + 16);
      sp.visible = inV(q.x, q.y - 60, 190); if (!sp.visible) continue; low.ombre(q.x, q.y + 16, 48, 17, INK, .26); if (!vif) continue; const l = me ? Math.hypot(me.x - q.x, me.y - q.y) : 9e9;
      if (!moi && l < PORTEE_TOUR + 230) { const R = PORTEE_TOUR + (calme ? 0 : Math.sin(now * 2.6) * 2); low.circle(q.x, q.y, R).fill({ color: CAMP_B.eux, alpha: l < PORTEE_TOUR ? .13 : .06 }).stroke({ color: CAMP_B.eux, width: l < PORTEE_TOUR ? 5 : 3.5, alpha: .7 }); }
      if (prot) this.bouclier(bars, q.x, q.y + 26, 1); else bars.barre(q.x, q.y + 24, 78, 9, hp / 100, moi ? 0x7fb2ec : 0xe0533a); sp.alpha += ((me && Math.abs(me.x - q.x) < 60 && me.y < q.y && me.y > q.y - 130 ? .55 : 1) - sp.alpha) * .15;
    }
    CHATEAUX.forEach((q, c) => {
      const moi = c === B.c, camp = moi ? 'allie' : 'ennemi', K = q.id, [hp, , prot] = B.h[c], la = inV(q.x, q.y - 120, 330), sp = this.pose(`c${c}`, tx(`bat:c:${K}:${camp}`, () => A.border(chateauB(K), camp, .6), CADRE_BAT.chateau, 1.7), 'c', 1.12, q.x, q.y + 18), leve = !B.p, m = this.pose(`m${c}`, leve ? tx(`bat:ml:${K}`, () => A.border(SEIGNEURS[K].leve(), camp, .6), CADRE_S.leve, 1.6) : tx(`bat:ma:${K}`, () => A.border(SEIGNEURS[K].assis(), camp, .6), CADRE_S.assis, 1.6), leve ? 'l' : 'a', leve ? .8 : .62, q.x, q.y + 66 + (leve && !calme ? Math.sin(now * 5) * 4 : 0), q.y + 60);
      sp.visible = m.visible = la; if (!la) return; const cache = me && Math.abs(me.x - q.x) < 170 && me.y < q.y + 10 && me.y > q.y - 250; sp.alpha += ((hp > 0 ? cache ? .5 : 1 : .4) - sp.alpha) * .15; m.alpha = sp.alpha; low.ombre(q.x, q.y + 20, 150, 46, INK, .24); low.ombre(q.x, q.y + 66, 62, 20, INK, .3);
      if (!moi && me && Math.hypot(me.x - q.x, me.y - q.y) < PORTEE_TOUR + 330) low.circle(q.x, q.y, PORTEE_TOUR + 60).fill({ color: CAMP_B.eux, alpha: .08 }).stroke({ color: CAMP_B.eux, width: 4, alpha: .7 });
      if (moi) low.circle(q.x, q.y, FOYER - 14 + (calme ? 0 : Math.sin(now * 2) * 3)).stroke({ color: 0x6fae3c, width: 5, alpha: .75 }); if (prot) this.bouclier(bars, q.x, q.y + 84, 1.5); else bars.barre(q.x, q.y + 78, 170, 13, hp / 100, moi ? 0x7fb2ec : 0xe0533a);
    });
  }
}
