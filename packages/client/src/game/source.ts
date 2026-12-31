// D'où vient la partie : calculée ici (solo) ou reçue du serveur (à plusieurs). L'affichage ne voit pas la différence.
import { DT, reprise, essaiArchives, essaiBois, essaiConvoi, essaiSommet, essaiVillage, minuteParis, essaiTombe, type Tombe, ultime, appelleMaitre, appelleRoi, tempete, EVTS, addMob, hurtMob, spawnPos, type MalId, MOBS, ouvre, abandon, arene, coin, lance, choose, newGame, rassemble, reroll, results, setInput, snapshot, step, tap, type Ev, type DonjonId, type EvtId, type Game, type MobId, type PlayerSetup, type Result, type CarteId, type Snap } from '@pw/engine';
export interface View { a: Snap; b: Snap; k: number; off: { x: number; y: number }; cam: { x: number; y: number } }
export interface Source { me: string; seed: number; solo: boolean; paused: boolean; dynamic: boolean; onEvents: (ev: Ev[], s: Snap) => void; onOver: (r: Result[]) => void; view(dt: number): View | null; input(x: number, y: number): void; tap(h: number, s: number, q: number): void; choose(i: number): void; reroll(): void; /** « Rassemblement ! » : toute l'équipe sur un point */ rassemble(): void; quit(): void; save(): void; close(): void; /** « Bataille de château » : rentrer, ou rester ; viser d'abord les héros, ou le plus proche */ rappel?(): void; vise?(): void; /** Solo, admin : déclenche un événement */ essai?: (k: string) => void }
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Un retour au château, ou au combat : l'équipe change de place d'un coup, elle ne glisse pas */
export const bond = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => Math.hypot(a.x - b.x, a.y - b.y) > 400;

export class Local implements Source {
  solo = true; paused = false; onEvents: Source['onEvents'] = () => {}; onOver: Source['onOver'] = () => {};
  g: Game; seed: number; private a: Snap; private b: Snap; private acc = 0; private done = false; private saved = 0;
  constructor(public me: string, seed: number, setup: PlayerSetup, public dynamic: boolean, private key: string, private run: string, from?: Game, startAt = 0, mal: MalId | null = null, cran = 0, amis: Tombe[] = []) { this.g = from ? reprise(from) : newGame(seed, [setup], startAt, mal, cran, amis); this.g.mn = minuteParis(new Date()) - this.g.t / 60; this.seed = this.g.seed; this.b = this.a = snapshot(this.g, me, []); }
  view(dt: number): View {
    const wait = this.paused || (!this.dynamic && !!this.g.players[0].cards);
    if (!wait && !this.done) {
      this.acc = Math.min(this.acc + dt, .2);
      while (this.acc >= DT) { this.acc -= DT; step(this.g); const ev = this.g.ev; this.g.ev = []; this.a = this.b; this.b = snapshot(this.g, this.me, ev); if (ev.length) this.onEvents(this.b.ev, this.b); if (this.g.over) { this.finish(); break; } if (!this.dynamic && this.g.players[0].cards) break; }
      if (this.g.t - this.saved > 6) this.save();
    }
    const k = Math.min(1, this.acc / DT), p = this.a.pl[0], q = this.b.pl[0];
    return { a: this.a, b: this.b, k, off: { x: 0, y: 0 }, cam: { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) } };
  }
  save(): void { if (this.done || this.g.tuto) return; this.saved = this.g.t; try { localStorage.setItem(this.key, JSON.stringify({ run: this.run, g: this.g, at: Date.now() })); } catch { /* mémoire pleine : la partie continue */ } }
  private finish(): void { if (this.done) return; this.done = true; if (this.key) try { localStorage.removeItem(this.key); } catch { /* rien */ } this.onOver(results(this.g)); }
  private refresh(): void { const ev = this.g.ev; this.g.ev = []; this.b = snapshot(this.g, this.me, ev); if (ev.length) this.onEvents(this.b.ev, this.b); }
  input(x: number, y: number): void { setInput(this.g, this.me, x, y); }
  tap(h: number, s: number, q: number): void { if (!this.paused) tap(this.g, this.me, h, s, q); }
  choose(i: number): void { choose(this.g, this.me, i); this.refresh(); }
  reroll(): void { reroll(this.g, this.me); this.refresh(); }
  rassemble(): void { if (!this.paused) rassemble(this.g, this.me); }
  essai = (k: string): void => { const p = this.g.players[0], [a, b] = k.split(':'); if (a === 'n') { essaiBois(this.g, b as 'torche'); return; } if (a === 's' && b) { essaiSommet(this.g, b as 'palier'); return; } if (this.g.lieu) return; if (a === 'v') essaiVillage(this.g, b as 'nuit'); else if (a === 'c') essaiConvoi(this.g, b as 'salade'); else if (a === 'b') essaiArchives(this.g, b as 'fiche'); else if (a === 'pose') { for (let i = 0; i < 2; i++) { const q = spawnPos(this.g, p, i * 3.1, 230); addMob(this.g, b as MobId, q.x, q.y); } } else if (b !== undefined) ouvre(this.g, (b || undefined) as DonjonId | undefined, a === 'garde'); else if (k === 'maitre') appelleMaitre(this.g); else if (k === 'tombe') essaiTombe(this.g); else if (k === 'roi') appelleRoi(this.g); else if (k === 'pylones') { for (const m of [...this.g.mobs]) if (m.k === 'pilone') hurtMob(this.g, m, 1e9, 0); } else if (k === 'ultimes') p.heroes.forEach((h) => ultime(this.g, 0, h)); else if (k === 'legendes') p.heroes.forEach((h) => { h.leg = true; }); else if (k === 'tempete') tempete(this.g, 3); else if (EVTS.includes(k as EvtId)) lance(this.g, k as EvtId); else if (k in MOBS) arene(this.g, coin(this.g, p, 60, 160, 150, 400), k as MobId); this.refresh(); };
  quit(): void { abandon(this.g); this.finish(); }
  close(): void { this.save(); }
}
export class Net implements Source {
  solo = false; paused = false; dynamic = true; onEvents: Source['onEvents'] = () => {}; onOver: Source['onOver'] = () => {};
  private buf: Snap[] = []; private lag: number | null = null; private px = 0; private py = 0; private ix = 0; private iy = 0; private init = false; private vx = 0; private vy = 0; private sent = 0; private sx = 9; private sy = 9;
  /** La caméra libre : celui qui joue le Maître, celui qui regarde, et celui dont l'équipe est à terre */ oeil: { x: number; y: number } | null = null; /** Il joue le Maître : quand il se lève, la caméra le suit */ maitre = false; private vu = { x: 0, y: 0 }; private att = false; private calme = 0;
  constructor(public me: string, public seed: number, private send: (m: unknown) => void) {}
  /** Seul humain de la partie : le serveur arrête tout pendant sa pause */
  attend(v: boolean): void { if (v === this.att) return; this.att = v; this.calme = performance.now() + 1200; this.send({ t: 'pause', v }); }
  carte(k: CarteId | 'jet', x = 0, y = 0): void { this.send({ t: 'carte', k, x: Math.round(x), y: Math.round(y) }); }
  regarde(x: number, y: number, neuf = false): void { if (!neuf && Math.hypot(x - this.vu.x, y - this.vu.y) < 14) return; this.vu = { x, y }; this.send({ t: 'mcam', x: Math.round(x), y: Math.round(y) }); }
  /** La partie a changé de maison : son horloge repart d'ailleurs */
  change(): void { this.buf = []; this.lag = null; this.init = false; this.calme = performance.now() + 1200; if (this.att) { this.att = false; this.attend(true); } this.sent = 0; this.sx = 9; }
  push(s: Snap): void {
    const z = this.buf[this.buf.length - 1]; if (z && s.t < z.t && s.t > z.t - 5) return; // arrivée par l'autre chemin, et déjà dépassée
    const l = performance.now() / 1000 - s.t; // horloge du serveur vue d'ici : on garde le meilleur retard, qui remonte doucement
    this.lag = this.lag === null || this.att || performance.now() < this.calme || Math.abs(l - this.lag) > 1.5 ? l : l < this.lag ? l : this.lag + (l - this.lag) * .02;
    this.buf.push(s); if (this.buf.length > 24) this.buf.shift(); if (s.ev.length) this.onEvents(s.ev, s);
  }
  view(dt: number): View | null {
    const n = this.buf.length; if (!n) return null; const t = performance.now() / 1000 - this.lag! - .13; let i = n - 1; while (i > 0 && this.buf[i].t > t) i--;
    const a = this.buf[i], b = this.buf[Math.min(n - 1, i + 1)], k = b === a ? 1 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))); if (this.oeil) { const M = (s: Snap) => this.maitre && s.mj?.[1] === 2 ? s.m.find((q) => q[1] === 'maitre') : undefined, p = M(a), q = M(b); if (q) { this.oeil.x = lerp((p ?? q)[2], q[2], k); this.oeil.y = lerp((p ?? q)[3], q[3], k); } return { a, b, k, off: { x: 0, y: 0 }, cam: this.oeil }; }
    const z = this.buf[n - 1], pi = b.pl.findIndex((p) => p.id === this.me), A = a.pl[pi] ?? b.pl[pi], B = b.pl[pi], Z = z.pl[pi]; if (!B) return null;
    const lieu = (s: Snap) => s.lieu?.[0] === 'donjon' ? s.lieu[1] : 0, saut = lieu(a) !== lieu(b) || bond(A, B), ex = saut ? B.x : lerp(A.x, B.x, k), ey = saut ? B.y : lerp(A.y, B.y, k), up = lieu(z) === lieu(b) && !bond(Z, B) && Z.h.some((h) => !h[3]); // on passe une porte : pas de glissade d'un lieu à l'autre
    // le déplacement de ma propre équipe est anticipé : pas d'attente au joystick
    if (!this.init || !up) { this.px = ex; this.py = ey; this.init = true; } else { const v = z.me.sp, gl = z.me.gl, w = z.me.ve, q = gl ? 1 - Math.exp(-1.9 * dt) : 1, r = gl ? Math.min(1, dt * 4) : 0, s = gl ? 1.14 : 1; this.vx += (this.ix * v * s - this.vx) * q; this.vy += (this.iy * v * s - this.vy) * q; if (gl) { this.vx += (gl[0] - this.vx) * r; this.vy += (gl[1] - this.vy) * r; } // sur la glace, on garde son élan
      const X = this.vx + (w?.[0] ?? 0), Y = this.vy + (w?.[1] ?? 0); this.px += X * dt; this.py += Y * dt; const gx = Z.x + X * .1, gy = Z.y + Y * .1, e = Math.hypot(gx - this.px, gy - this.py), c = e > 160 ? 1 : Math.min(1, dt * (e > 40 ? 7 : 3.5)); this.px += (gx - this.px) * c; this.py += (gy - this.py) * c; }
    return { a, b, k, off: { x: this.px - ex, y: this.py - ey }, cam: { x: this.px, y: this.py } };
  }
  input(x: number, y: number): void { this.ix = x; this.iy = y; const n = performance.now(), d = Math.hypot(x - this.sx, y - this.sy); if (d < .02 && n - this.sent < 500) return; if (n - this.sent < 45 && d < .5 && (x || y)) return; this.sent = n; this.sx = x; this.sy = y; this.send({ t: 'in', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); }
  tap(h: number, s: number, q: number): void { this.send({ t: 'tap', h, s, q: Math.round(q * 1000) / 1000 }); }
  choose(i: number): void { this.send({ t: 'pick', i }); }
  reroll(): void { this.send({ t: 'reroll' }); }
  rassemble(): void { this.send({ t: 'rass' }); }
  rappel(): void { this.send({ t: 'rap' }); }
  vise(): void { this.send({ t: 'vis' }); }
  quit(): void { this.send({ t: 'quit' }); }
  save(): void { /* le serveur garde la partie */ }
  close(): void { /* idem */ }
}
