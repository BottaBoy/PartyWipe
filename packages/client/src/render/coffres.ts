// L'ouverture d'un coffre : il saute sur place, de plus en plus haut, il grossit, il éclate, et ce qu'on a gagné en jaillit.
import { BitmapText, Container, Graphics, Sprite } from 'pixi.js';
import { ITEM, OUVRE, type Ev, type HeroId } from '@pw/engine';
import * as A from '../art/art';
import type { Outils } from './talents';
import { tx, type Tx } from './tex';

const INK = 0x3a2010, GOLD = 0xf2c54b, CREAM = 0xfffbef;
type Gain = Extract<Ev, { e: 'coffre' }>;
/** Fond de la petite carte : la couleur de rareté pour un objet, une couleur par sorte de gain sinon */
export const FOND = [0xefe7d6, 0xcde0f8, 0xe6d0f7, 0xffdf95], RAYON = [0xffe58a, 0x93b8e8, 0xc195e4, 0xffb52e];
/** Une bourse bien pleine, nouée d'un ruban */
export const BOURSE = (): string => A.recol(`<path d="M-20,-6C-32,14 -24,28 0,28C24,28 32,14 20,-6Q10,-12 0,-12Q-10,-12 -20,-6Z" fill="#B5622E" stroke="#2B1840" stroke-width="4" stroke-linejoin="round"/><path d="M-14,-24L-8,-12H8L14,-24L5,-20L0,-27L-5,-20Z" fill="#B5622E" stroke="#2B1840" stroke-width="4" stroke-linejoin="round"/><path d="M-13,-11H13" stroke="#C5341F" stroke-width="6" stroke-linecap="round"/><circle cy="10" r="10" fill="#FFC933" stroke="#2B1840" stroke-width="3.5"/><path d="M0,5V15" stroke="#2B1840" stroke-width="3.5" stroke-linecap="round"/>`);
/** Le symbole de ce qu'on a gagné, à dessiner en petit : dessin, cadre */
export function symbole(e: Pick<Gain, 'quoi' | 'hero' | 'it'>): { k: string; d: () => string; v: [number, number, number, number]; heros?: boolean } {
  if (e.it) { const i = ITEM[e.it.tpl].icone; return { k: `it:${i}`, d: () => A.itemIcon(i), v: [-34, -34, 68, 68] }; }
  if (e.hero && e.quoi === 'neuf') return { k: `cv:${e.hero}`, d: () => A.border(A.heroBody(e.hero as HeroId), 'moi'), v: [-52, -112, 104, 122], heros: true };
  if (e.quoi === 'exp') return { k: 'it:grimoire', d: () => A.passiveIcon('grimoire'), v: [-34, -34, 68, 68] };
  if (e.quoi === 'festin') return { k: 'it:dinde', d: () => A.decor.dinde(), v: [-26, -26, 52, 52] };
  return { k: 'it:bourse', d: BOURSE, v: [-34, -34, 68, 68] };
}
/** Le même, en petite image pour les messages */
export const vignette = (e: Pick<Gain, 'quoi' | 'hero' | 'it'>): string => { const s = symbole(e); return s.heros ? A.portrait(e.hero as HeroId) : A.svgWrap(s.d(), s.v.join(' '), 'ic'); };

interface Coffre { /** Pièces déjà jaillies */ jet: number; x: number; y: number; moi: boolean; t: number; sp: Sprite; /** Ce qui était posé là, caché le temps du spectacle */ sous: () => { visible: boolean } | undefined; malle: boolean; boum: number; saut: number; prises: Prise[]; c: number; a: number }
interface Prise { o: Container; t: number; x: number; y: number; r: number }
/** Les quatre sauts : durée, hauteur */
const SAUTS = [[.34, 9], [.31, 17], [.27, 26], [.2, 36]] as const;
export class Coffres {
  private l: Coffre[] = []; /** Les sons : un par saut, puis l'explosion */ son: (k: string, x: number, y: number) => void = () => {};
  constructor(private bind: (sp: Sprite, t: Tx, k: number) => void, private deco: (k: string) => Tx, private sol: Container, private ciel: Container, private outils: Outils) {}
  /** `sous` : le coffre de la carte, ou la malle, qu'on remplace pendant l'ouverture. Une fois vidé, il s'efface : rien ne reste à l'écran. */
  ouvre(x: number, y: number, moi: boolean, sous: Coffre['sous'], malle = false): void { const sp = new Sprite(); this.sol.addChild(sp); this.l.push({ jet: 0, x, y, moi, t: 0, sp, sous, malle, boum: -1, saut: 0, prises: [], c: GOLD, a: Math.random() * 6 }); }
  /** Ce qu'il contenait, pour moi. Rend vrai si un coffre est là pour le montrer. */
  montre(e: Gain): boolean {
    const c = [...this.l].reverse().find((q) => Math.hypot(q.x - (e.x ?? 1e9), q.y - (e.y ?? 1e9)) < 6); if (!c) return false; const r = e.it?.r ?? (e.quoi === 'neuf' ? 3 : 0), s = symbole(e), o = new Container(), n = new Sprite(), S = 34;
    o.addChild(new Graphics().roundRect(-S / 2 - 5, -S / 2 - 5, S + 10, S + 10, 10).fill(FOND[r]).stroke({ color: INK, width: 3.5 })); this.bind(n, tx(`pr:${s.k}`, s.d, s.v, 1.3), s.heros ? .33 : S / s.v[2] * .96); n.position.set(s.heros ? 0 : -(s.v[0] + s.v[2] / 2) * S / s.v[2], s.heros ? 15 : -(s.v[1] + s.v[3] / 2) * S / s.v[2]); o.addChild(n);
    if (e.or) { const t = new BitmapText({ text: `+${e.or}`, style: { fontFamily: 'pwO', fontSize: 25 } }); t.anchor.set(.5); t.position.set(0, S / 2 + 17); o.addChild(t); }
    o.visible = false; this.ciel.addChild(o); c.prises.push({ o, t: 0, x: c.x, y: c.y, r }); c.c = RAYON[r]; c.moi = true; return true;
  }
  /** `jeu` : temps de la partie, arrêté pendant un choix de carte : les sauts le suivent. `reel` : une fois ouvert, le spectacle va jusqu'au bout, même si tout s'arrête autour. `moi` : où est mon équipe, le gain file vers elle. */
  frame(jeu: number, reel: number, low: Graphics, high: Graphics, calme: boolean, moi?: { x: number; y: number }): void {
    this.l = this.l.filter((c) => {
      const dt = c.boum < 0 ? jeu : reel; c.t += dt; const s = c.sous(), k = .72, u = Math.min(1, c.t / OUVRE), ferme = c.malle ? 'malle' : 'coffre'; if (s) s.visible = false;
      if (c.boum < 0) { // il saute, il tremble, il grossit
        let q = c.t, i = 0; while (i < 3 && q > SAUTS[i][0]) q -= SAUTS[i++][0]; const [d, H] = SAUTS[i], w = Math.min(1, q / d), sol = w > .86 ? (w - .86) / .14 : w < .1 ? 1 - w / .1 : 0, z = calme ? 0 : Math.sin(w * Math.PI) * H, g = k * (1 + (c.moi ? 1.25 : .7) * u * u);
        if (i !== c.saut || (c.t === dt && !i)) { c.saut = i; this.son(`saut${i}`, c.x, c.y); if (i && !calme) for (let j = 0; j < 4; j++) this.outils.bit('gemme', c.x + (Math.random() - .5) * 40, c.y, 0xd9c08a, .36, .4, (Math.random() - .5) * 150, -30, 90); }
        this.bind(c.sp, this.deco(ferme), g); c.sp.scale.x *= 1 + sol * .16; c.sp.scale.y *= 1 - sol * .2; c.sp.position.set(c.x + (calme ? 0 : Math.sin(c.t * 61) * 2.6 * u * u), c.y - z); c.sp.rotation = calme ? 0 : Math.sin(c.t * 47) * .07 * u + (i % 2 ? -1 : 1) * .05 * Math.sin(w * Math.PI); c.sp.zIndex = c.y + (c.moi ? 70 : 0); // le mien passe devant les héros : ils sont dessus quand il s'ouvre
        low.ellipse(c.x, c.y + 2, 34 * g / k * (1 - z / 130), 11 * g / k * (1 - z / 130)).fill({ color: INK, alpha: .26 }); this.rayons(low, c, 70 + 130 * u, .7 * u); // la lumière sort déjà par les fentes
        if (c.t < OUVRE || (c.moi && !c.prises.length && c.t < OUVRE + .5)) return true; // à plusieurs, on attend de savoir ce qu'il y a dedans
        c.boum = 0; this.son('boum', c.x, c.y); const n = calme ? 5 : c.moi ? 26 : 9; if (c.moi && !calme) this.outils.secoue(.6);
        for (let j = 0; j < n; j++) this.outils.bit('piece', c.x + (Math.random() - .5) * 20, c.y - 26, 0xffffff, .45 + Math.random() * .3, .8 + Math.random() * .4, (Math.random() - .5) * 340, -190 - Math.random() * 190, 620); if (!calme) for (let j = 0; j < 8; j++) this.outils.bit('gemme2', c.x, c.y - 26, c.c, .4, .7, Math.cos(j * .785) * 230, Math.sin(j * .785) * 170 - 60, 200);
        this.outils.ring(c.x, c.y - 10, c.moi ? 230 : 100, c.c, .7, 15); this.outils.ring(c.x, c.y - 10, c.moi ? 150 : 60, CREAM, .45, 18);
      }
      c.boum += dt; const b = c.boum; if (c.moi && !calme && b < 1.5) while (c.jet < b * 22) { c.jet++; this.outils.bit(c.jet % 5 ? 'piece' : 'gemme2', c.x + (Math.random() - .5) * 16, c.y - 30, c.jet % 5 ? 0xffffff : c.c, .5 + Math.random() * .3, 1 + Math.random() * .3, (Math.random() - .5) * 260, -330 - Math.random() * 150, 760); } // la fontaine : une seconde et demie de pièces
      const e = Math.min(1, b / .5), rebond = 1 + (1 - e) ** 2 * (.95 + (calme ? 0 : .3 * Math.sin(b * 34))), fin = c.moi ? 3.1 : 1.7, al = Math.max(0, Math.min(1, (fin - b) / .5));
      this.bind(c.sp, this.deco(c.malle ? 'malleOuverte' : 'coffreOuvert'), k * rebond * (c.moi ? 1 + .35 * Math.max(0, Math.min(1, (1.9 - b) / .3)) : 1)); c.sp.position.set(c.x, c.y); c.sp.rotation = 0; c.sp.alpha = al; c.sp.zIndex = c.y + (c.moi && b < 1.6 ? 70 : 0); low.ellipse(c.x, c.y + 2, 34, 11).fill({ color: INK, alpha: .26 * al });
      if (b < .22) high.circle(c.x, c.y - 24, 40 + b * 520).fill({ color: 0xfffdf0, alpha: .8 * (1 - b / .22) }); this.rayons(low, c, (c.moi ? 290 : 110) * Math.min(1, b * 6), .8 * Math.max(0, Math.min(1, (fin - .4 - b) / .8)));
      c.prises = c.prises.filter((p, i) => {
        p.t += dt; const m = c.prises.length, dx = (i - (m - 1) / 2) * 78, v = Math.min(1, p.t / .42), h = 1 - (1 - v) ** 3, part = Math.max(0, p.t - 2.25) / .5; if (part >= 1) { p.o.destroy({ children: true }); return false; }
        const x = c.x + dx * h, y = c.y - 30 - 104 * h - (calme ? 0 : Math.sin(p.t * 4) * 3 * v), f = part ** 2, A0 = moi ?? c; p.o.visible = true; p.o.position.set(x + (A0.x - x) * f, y + (A0.y - 30 - y) * f); p.o.scale.set((v < 1 ? .2 + 1.4 * h + .4 * Math.sin(v * Math.PI) : 1.6 + (calme ? 0 : Math.sin(p.t * 5) * .05)) * (1 - .75 * f)); p.o.alpha = 1 - .5 * f;
        if (part <= 0) high.circle(x, y, 58 + Math.sin(p.t * 6) * 4).fill({ color: RAYON[p.r], alpha: .3 * v }); return true;
      });
      if (b < fin) return true; c.sp.destroy(); for (const p of c.prises) p.o.destroy({ children: true }); return false;
    });
  }
  /** Des rayons de lumière tournent derrière lui */
  private rayons(g: Graphics, c: Coffre, r: number, al: number): void {
    if (al <= .01) return; const a0 = c.a + c.t * .9, y = c.y - 24; for (let i = 0; i < 12; i++) { const a = a0 + i * .5236, d = i % 2 ? .07 : .13, R = r * (i % 2 ? .72 : 1), t = (k: number, w: number): number[] => [c.x + Math.cos(a + w) * R * k, y + Math.sin(a + w) * R * k * .86]; g.poly([c.x, y, ...t(1, -d), ...t(1, d)]).fill({ color: i % 2 ? CREAM : c.c, alpha: al * .6 }).poly([c.x, y, ...t(.6, -d), ...t(.6, d)]).fill({ color: i % 2 ? CREAM : c.c, alpha: al * .6 }); }
  }
  /** On change de lieu : plus rien à montrer ici */
  vide(): void { for (const c of this.l) { c.sp.destroy(); for (const p of c.prises) p.o.destroy({ children: true }); } this.l = []; }
}
