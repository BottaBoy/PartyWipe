// La caméra libre : pour celui dont l'équipe est à terre, et pour celui qui regarde sans jouer. Le Maître se sert des mêmes gestes.
import { SIZE, type PartySnap } from '@pw/engine';
import { LOUPE_JEU, type Scene } from '../render/scene';
import type { Net } from './source';
export const borne = (v: number): number => Math.max(60, Math.min(SIZE - 60, v));
export interface Gestes { actif?: () => boolean; /** Glissé, en points de l'écran */ glisse: (dx: number, dy: number) => void; /** Deux doigts ou la molette : 1 plus près, −1 plus haut */ loupe: (d: number) => void; /** Un appui, sans glisser */ tape?: (x: number, y: number) => void }
/** Un doigt ou la souris promène la carte, deux doigts ou la molette changent la hauteur */
export function gestes(p: HTMLElement, molette: HTMLElement, o: Gestes): void {
  const D = new Map<number, { x: number; y: number; x0: number; y0: number }>(); let glisse = false, ecart = 0, tour = 0; const la = () => o.actif?.() !== false;
  const fin = (v: PointerEvent) => { const d = D.get(v.pointerId); D.delete(v.pointerId); if (d && !glisse && v.type === 'pointerup' && !D.size) o.tape?.(v.clientX, v.clientY); if (!D.size) glisse = false; };
  p.addEventListener('pointerdown', (v) => { if (!la()) return; v.preventDefault(); p.setPointerCapture(v.pointerId); D.set(v.pointerId, { x: v.clientX, y: v.clientY, x0: v.clientX, y0: v.clientY }); if (D.size > 1) { glisse = true; ecart = 0; } });
  p.addEventListener('pointermove', (v) => {
    const d = D.get(v.pointerId); if (!d) return; if (!la()) { D.clear(); return; } const dx = v.clientX - d.x, dy = v.clientY - d.y; if (!glisse && Math.hypot(v.clientX - d.x0, v.clientY - d.y0) < 10) return; glisse = true; d.x = v.clientX; d.y = v.clientY;
    if (D.size > 1) { const [a, b] = [...D.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (!ecart) ecart = l; else if (l > ecart * 1.28) { o.loupe(1); ecart = l; } else if (l < ecart / 1.28) { o.loupe(-1); ecart = l; } return; } o.glisse(dx, dy);
  });
  p.addEventListener('pointerup', fin); p.addEventListener('pointercancel', fin); p.addEventListener('contextmenu', (v) => v.preventDefault());
  molette.addEventListener('wheel', (v) => { if (!la() || performance.now() - tour < 160 || (v.target as HTMLElement).closest?.('.modal')) return; tour = performance.now(); o.loupe(v.deltaY < 0 ? 1 : -1); }, { passive: true });
}
/** Par rapport à la vue de ceux qui jouent */
const LOUPES = [.62, .8, 1, 1.25];
export class Survol {
  /** Équipe suivie. Vide : on suivra la première venue. Null : on se promène. */ suit: string | null = null; on = false; private haut = 2; private base = LOUPE_JEU; private envoi = 0; private saut = false; /** Le doigt ou la touche qui faisait marcher l'équipe n'a pas encore été relâché : il ne promène pas le regard */ private tenu = false;
  constructor(private net: Net, private scene: Scene, private root: HTMLElement, pad: HTMLElement, /** Il regarde toute la partie, sans équipe à lui */ private spect: boolean) {
    gestes(pad, root, { actif: () => this.on, glisse: (dx, dy) => { const o = net.oeil; if (!o) return; this.suit = null; o.x = borne(o.x - dx / scene.zoom); o.y = borne(o.y - dy / scene.zoom); }, loupe: (d) => this.loupe(d) }); if (spect) this.entre({ x: SIZE / 2, y: SIZE / 2 });
  }
  /** Plus d'équipe debout : le regard se détache, sur place */
  entre(c: { x: number; y: number }): void { if (this.on) return; this.on = this.tenu = true; this.net.oeil = { x: c.x, y: c.y }; this.net.regarde(c.x, c.y, true); this.suit = this.spect ? '' : null; this.root.classList.add('survol'); if (this.spect) this.loupe(-1); }
  sort(): void { if (!this.on) return; this.on = false; this.net.oeil = null; this.root.classList.remove('survol'); this.haut = 2; this.pose(); }
  loupe(d: number): void { this.haut = Math.max(0, Math.min(LOUPES.length - 1, this.haut + d)); this.pose(); }
  /** La hauteur normale de ce mode de jeu */
  regle(base: number): void { this.base = base; this.pose(); }
  private pose(): void { this.scene.loupe = LOUPES[this.haut] * this.base; if (this.scene.app.renderer) this.scene.resize(); }
  /** On passe une porte : pas de longue glissade d'un lieu à l'autre, et on ne reste pas à regarder l'endroit qu'on vient de quitter */
  lieu(p?: { x: number; y: number }): void { this.saut = true; const o = this.net.oeil; if (!this.on || !o || this.suit) return; if (this.spect) this.suit = ''; else if (p) { o.x = borne(p.x); o.y = borne(p.y); this.net.regarde(o.x, o.y, true); } }
  suivre(id: string | null | undefined): void { if (id) this.suit = id; }
  suivante(pl: PartySnap[]): void { const l = pl.filter((p) => p.h.some((h) => !h[3])), i = l.findIndex((p) => p.id === this.suit); if (l.length) this.suit = l[(i + 1) % l.length].id; }
  bouge(dt: number, [x, y]: [number, number], pl: PartySnap[], moi: string): void {
    const o = this.net.oeil; if (!o) return; if (!x && !y) this.tenu = false; if ((x || y) && !this.tenu) { this.suit = null; const v = 820 / Math.max(.6, this.scene.loupe) * dt; o.x = borne(o.x + x * v); o.y = borne(o.y + y * v); }
    if (this.suit === '') this.suit = pl.find((p) => p.h.some((h) => !h[3]))?.id ?? ''; const p = this.suit ? pl.find((q) => q.id === this.suit && q.id !== moi) : null;
    if (p) { const d = Math.hypot(p.x - o.x, p.y - o.y), q = this.saut || d > 1500 ? 1 : 1 - Math.exp(-6 * dt); o.x += (p.x - o.x) * q; o.y += (p.y - o.y) * q; if (!p.h.some((h) => !h[3])) this.suit = this.spect ? '' : null; } this.saut = false;
    this.envoi -= dt; if (this.envoi <= 0) { this.envoi = .16; this.net.regarde(o.x, o.y); }
  }
}
