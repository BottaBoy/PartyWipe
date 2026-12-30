// Rester près d'un objectif : il sautille, il gonfle, il tremble, puis il éclate, et un grand mot dit si c'était bon. Comme un coffre.
import { BitmapText, Container, Graphics } from 'pixi.js';
import { CHOISI, ENTRE, FAUSSE, MAUVAIS, RATE_G, REUSSI } from '@pw/engine';
import { tr } from '../i18n/tr';
import type { Outils } from './talents';

const INK = 0x3a2010, GOLD = 0xf2c54b, CREAM = 0xfffbef, VERT = 0x4fa62e, RED = 0xc5341f;
/** Ce qu'il prend : ampleur (1 : il double), hauteur des sauts, sauts par seconde au départ, et le haut de son dessin */
const TAILLE: Record<string, [number, number, number, number]> = {
  porte: [.2, 9, 2, 196], autelm: [.38, 18, 2.4, 138], roi: [.07, 0, 1.6, 270], cloche: [.24, 9, 2.6, 160], gens: [.34, 15, 3, 104], trace: [.95, 18, 3, 84], panneau: [.34, 16, 3, 130], amas: [.24, 7, 2.2, 120], brasero: [.42, 15, 3, 118], lanterne: [.17, 8, 2.4, 206], bougie: [.3, 12, 3.2, 130], catalogue: [.22, 9, 3, 130], point: [.7, 8, 2.6, 84],
  etagere: [.16, 7, 2.6, 128], totem: [.36, 14, 2.6, 118], levier: [.42, 14, 2.6, 92], pelote: [.6, 18, 3.2, 88], dalle: [0, 0, 1.4, 84],
};
/** Le mot de la fin. Vrai : c'est une réussite. */
const MOT: Record<number, [string, boolean]> = { [REUSSI]: ['Réussi !', true], [FAUSSE]: ['Fausse piste !', false], [RATE_G]: ['Raté !', false], [CHOISI]: ['Choisi !', true], [MAUVAIS]: ['Mauvais livre !', false], [ENTRE]: ['Vous entrez dans le donjon', true] };
interface Suivi { k: string; x: number; y: number; u: number; but: number; ph: number; n: number; vu: number; g: number; z: number; r: number }
interface Eclat { x: number; y: number; h: number; ok: boolean; t: number; o: BitmapText; a: number }
export interface Allure { g: number; z: number; r: number }
const TEL: Allure = { g: 1, z: 0, r: 0 }, DUREE = 1.9;

export class Gonfle {
  private m = new Map<string, Suivi>(); private l: Eclat[] = []; private n = 0; /** Un bruit par saut, puis l'éclat */ son: (k: string, x: number, y: number) => void = () => {};
  constructor(private ciel: Container, private outils: Outils) {}
  /** À chaque image, pour chaque objectif : `u` va de 0 à 1 pendant qu'on reste à côté. Rend l'allure à lui donner : ampleur, hauteur, balancement. */
  allure(id: string | number, k: string, x: number, y: number, u: number, dt: number, calme: boolean): Allure {
    const T = TAILLE[k]; if (!T) return TEL; const cle = `${k}${id}`; let s = this.m.get(cle); const e = this.l.find((q) => q.t < .55 && Math.hypot(q.x - x, q.y - y) < 12);
    if (!s) { if (u <= 0 && !e) return TEL; s = { k, x, y, u: 0, but: 0, ph: 0, n: 0, vu: 0, g: 1, z: 0, r: 0 }; this.m.set(cle, s); }
    const monte = u > s.but + .001 || (u >= s.but && u > .02 && s.vu < .4); s.vu = u > s.but + .001 ? 0 : s.vu + dt; s.but = u; s.x = x; s.y = y; s.u += (u - s.u) * Math.min(1, dt * 12); const q = s.u;
    if (monte) { s.ph += dt * T[2] * (1 + .9 * q); if (Math.floor(s.ph) > s.n) { s.n = Math.floor(s.ph); this.son(`saut${Math.min(3, Math.floor(q * 4))}`, x, y); if (!calme && T[1]) for (let j = 0; j < 3; j++) this.outils.bit('gemme', x + (Math.random() - .5) * 50, y, 0xd9c08a, .32, .4, (Math.random() - .5) * 150, -30, 90); } } else if (q < .02) { s.ph = s.n = 0; }
    const w = s.ph % 1, sol = w > .86 ? (w - .86) / .14 : w < .1 && s.n ? 1 - w / .1 : 0, b = e ? (1 - e.t / .55) ** 2 * (.5 + (calme ? 0 : .22 * Math.sin(e.t * 34))) * Math.min(1, .35 + T[0]) : 0;
    s.g = 1 + T[0] * q * (.35 + .65 * q) + b; s.z = calme || !monte ? 0 : Math.sin(w * Math.PI) * T[1] * (.4 + .6 * q); s.r = calme ? 0 : (Math.sin(s.ph * 40) * .05 * q * q + (monte ? (s.n % 2 ? -1 : 1) * .045 * Math.sin(w * Math.PI) : 0)) * Math.min(1, T[0] * 4); s.g *= 1 - sol * .05;
    if (q < .01 && u <= 0 && !e) { this.m.delete(cle); return TEL; } return s;
  }
  /** On a tenu jusqu'au bout. `quoi` : REUSSI, FAUSSE, RATE_G, CHOISI, MAUVAIS ou ENTRE */
  eclate(x: number, y: number, quoi: number, calme: boolean): void {
    const [mot, ok] = MOT[quoi] ?? MOT[REUSSI], d = [...this.m.values()].filter((s) => Math.hypot(s.x - x, s.y - y) < 60).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], T = TAILLE[d?.k ?? ''], h = T ? T[3] * (1 + T[0] * .3) : 110, c = ok ? GOLD : RED;
    const o = new BitmapText({ text: tr(mot), style: { fontFamily: ok ? 'pwG' : 'pwR', fontSize: quoi === ENTRE ? 25 : 38 } }); o.anchor.set(.5); o.visible = false; this.ciel.addChild(o); this.l.push({ x, y, h, ok, t: 0, o, a: Math.random() * 6 }); this.son(ok ? 'boum' : 'soupir', x, y);
    this.outils.ring(x, y - 10, ok ? 170 : 120, c, .6, 13); this.outils.ring(x, y - 10, ok ? 105 : 70, CREAM, .42, 15); if (calme) return; if (ok) this.outils.secoue(.4);
    for (let j = 0; j < (ok ? 16 : 8); j++) this.outils.bit(ok ? 'gemme2' : 'gemme', x + (Math.random() - .5) * 24, y - h * .4, ok ? [GOLD, VERT, 0xffffff, 0x4f9fd6][j % 4] : 0xb9a58c, .4 + Math.random() * .25, .8 + Math.random() * .3, (Math.random() - .5) * 330, -130 - Math.random() * 190, 560);
  }
  frame(dt: number, low: Graphics, high: Graphics, calme: boolean): void {
    this.n += dt; for (const s of this.m.values()) if (s.u > .08 && TAILLE[s.k][0]) rayons(low, s.x, s.y - 14, 60 + 90 * s.u, .55 * s.u, this.n, GOLD);
    this.l = this.l.filter((e) => {
      e.t += dt; if (e.t >= DUREE) { e.o.destroy(); return false; } const p = Math.min(1, e.t / .32), k = (.2 + .8 * (1 - (1 - p) ** 3) + .34 * Math.sin(p * Math.PI)) * (calme ? 1 : 1 + .03 * Math.sin(e.t * 9)), al = Math.min(1, (DUREE - e.t) / .4), y = e.y - Math.min(92, e.h * .7) - 14 * Math.min(1, e.t / DUREE), R = 21 * k, w = e.o.width / 2, X = e.x + R * .9;
      if (e.t < .18) high.circle(e.x, e.y - 24, 30 + e.t * 420).fill({ color: 0xfffdf0, alpha: .7 * (1 - e.t / .18) }); if (e.ok) rayons(low, e.x, e.y - 14, 190 * Math.min(1, e.t * 6), .7 * Math.max(0, 1 - e.t / 1.3), this.n + e.a, GOLD);
      e.o.visible = true; e.o.scale.set(k); e.o.alpha = al; e.o.rotation = calme || e.ok ? 0 : Math.sin(e.t * 22) * .05 * Math.max(0, 1 - e.t); e.o.position.set(X + 5, y);
      const x = X - w - R - 1; high.circle(x, y, R).fill({ color: e.ok ? VERT : RED, alpha: al }).stroke({ color: INK, width: 3.6, alpha: al }); if (e.ok) high.moveTo(x - R * .45, y + R * .02).lineTo(x - R * .1, y + R * .38).lineTo(x + R * .48, y - R * .36); else high.moveTo(x - R * .36, y - R * .36).lineTo(x + R * .36, y + R * .36).moveTo(x + R * .36, y - R * .36).lineTo(x - R * .36, y + R * .36); high.stroke({ color: CREAM, width: 5.5 * k, alpha: al, cap: 'round', join: 'round' });
      return true;
    });
  }
  /** Où sont les grands mots encore frais : les petits mots et les bulles leur laissent la place */
  mots(): { x: number; y: number }[] { return this.l.filter((e) => e.t < 1.25).map((e) => ({ x: e.x, y: e.y - Math.min(92, e.h * .7) - 6 })); }
  /** On change de lieu : plus rien à montrer ici */
  vide(): void { for (const e of this.l) e.o.destroy(); this.l = []; this.m.clear(); }
}
/** La lumière qui sort par-dessous */
function rayons(g: Graphics, x: number, y: number, r: number, al: number, t: number, c: number): void {
  if (al <= .01 || r < 4) return; for (let i = 0; i < 10; i++) { const a = t * .9 + i * .6283, d = i % 2 ? .08 : .14, R = r * (i % 2 ? .74 : 1); g.poly([x, y, x + Math.cos(a - d) * R, y + Math.sin(a - d) * R * .8, x + Math.cos(a + d) * R, y + Math.sin(a + d) * R * .8]).fill({ color: i % 2 ? CREAM : c, alpha: al * .7 }); }
}
