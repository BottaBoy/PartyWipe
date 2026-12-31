// Faire tourner une partie à plusieurs : les ordres des joueurs, le temps qui passe, les images à envoyer, la fin. Le même code sert sur le serveur et sur l'appareil du joueur qui héberge la partie.
import { batSnap } from './batsnap';
import { finB, liaisonB, rappelle, repriseB, viseHeros, type Bataille, type FinB } from './bataille';
import { regarde } from './ensemble';
import { DT, abandon, choose, newGame, rejoint, reroll, results, setInput, setOnline, step, tap, type Ev, type Game, type PlayerSetup, type Result } from './game';
import type { MalId } from './maledictions';
import { Pilotes } from './pilotes';
import { rassemble } from './ralliement';
import { reprise } from './reprise';
import { estRobot, robot } from './robots';
import type { NiveauB } from './robotsbat';
import { snapshot, type Snap } from './snap';
import { joueCarte, orMaitre, ouvreTable, type CarteId } from './table';
import type { Tombe } from './tombes';

/** Quelqu'un du salon, vu depuis la partie : il est devant (`la`), et sa liaison tient (`on`) */
export interface Siege { id: string; la: boolean; on: boolean; bot?: boolean; mj?: boolean }
/** Une partie qui tourne. Dans une bataille, `game` est celle du premier château. */
export interface EnJeu { game: Game | null; bt?: Bataille | null; /** Niveau des robots d'une bataille */ niv?: NiveauB; clock: number; due: number; /** Ce que chacun n'a pas encore vu ; dans une bataille, château par château */ ev: Record<string, Ev[]>; evb?: Record<string, Ev[][]>; /** Celui qui a mis la partie en pause : le seul humain à table */ pause?: string }
/** Un ordre venu d'un joueur, tel qu'il est arrivé : rien n'y est sûr */
export type Ordre = { t: string; [k: string]: unknown };
/** De quoi commencer une partie, à envoyer à l'appareil qui l'héberge */
export type Depart = { k: 'aventure'; seed: number; setups: PlayerSetup[]; from: number; mal: MalId | null; cran: number; amis: Tombe[]; mj?: { id: string; name: string; tenue: string; on: boolean }; mn: number } | { k: 'bataille'; equipes: PlayerSetup[][]; niv: NiveauB; graine: number; absents: string[] };
/** Ce qu'une partie laisse en finissant */
export interface Solde { all: Result[]; t: number; venges: number[]; /** Celui qui tenait l'encrier, ce qu'il a gagné, et qui l'a emporté */ mj?: { id: string; or: number; gagne?: 'heros' | 'maitre' | null }; bat?: FinB }

/** Une image tous les combien de pas, selon le temps de calcul d'un tour (33 ms au plus) : 15 par seconde, puis 10, puis 7 quand la machine s'essouffle. Mieux vaut moins d'images que des ordres qui attendent plusieurs secondes. */
export const rythme = (ms: number): number => ms > 24 ? 4 : ms > 16 ? 3 : 2;
const num = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) ? v : 0;
/** Les ordres qu'on donne en jouant. Tous les autres messages sont l'affaire du salon. */
export const EN_JEU = new Set(['in', 'mcam', 'pause', 'carte', 'tap', 'pick', 'reroll', 'rass', 'rap', 'vis']);

export function demarre(d: Depart): EnJeu {
  if (d.k === 'bataille') { const bt = Pilotes.lance(d.equipes, d.niv, d.graine); for (const a of d.absents) liaisonB(bt, a, false); return { game: bt.g[0], bt, niv: d.niv, clock: 0, due: 0, ev: {}, evb: {} }; }
  const g = newGame(d.seed, d.setups, d.from, d.mal, d.cran, d.amis); if (d.mj) ouvreTable(g, d.mj.id, d.mj.name, d.mj.tenue).on = d.mj.on; g.mn = d.mn; return { game: g, bt: null, clock: 0, due: 0, ev: {} };
}
/** La partie entière, à garder : un autre appareil peut la reprendre là */
export const archive = (r: EnJeu): string => JSON.stringify({ v: 1, game: r.bt ? null : r.game, bt: r.bt ?? null, niv: r.niv });
/** Une partie gardée repart. Rien : elle vient d'une version qu'on ne sait plus lire. */
export function relit(s: string): EnJeu | null {
  try { const d = JSON.parse(s) as { v: number; game: Game | null; bt: Bataille | null; niv?: NiveauB }; if (d.v !== 1) return null; const vide = { clock: 0, due: 0, ev: {}, niv: d.niv }; if (d.bt) { if (d.bt.v !== 1) return null; repriseB(d.bt).g.forEach(reprise); return { ...vide, game: d.bt.g[0], bt: d.bt, evb: {} }; } return d.game?.v === 1 ? { ...vide, game: reprise(d.game), bt: null } : null; } catch { return null; }
}
/** Le bilan. Une partie qu'on arrête avant la fin est abandonnée. */
export function solde(r: EnJeu): Solde {
  if (r.bt) { const bat = finB(r.bt); return { all: bat.camps.flat(), t: Math.round(r.bt.t), venges: [], bat }; }
  const g = r.game!; if (!g.over) abandon(g); return { all: results(g), t: Math.round(g.t), venges: g.venges ?? [], ...(g.mj ? { mj: { id: g.mj.id, or: orMaitre(g), gagne: g.mj.gagne } } : {}) };
}

export class Moteur {
  private relais = new WeakMap<Bataille, Pilotes>(); private pilotes = new WeakMap<Game, (() => void)[]>();
  constructor(private o: { envoie(id: string, s: Snap): void; /** Trop d'octets en attente vers lui : on saute cette image, la suivante sera plus fraîche */ plein(id: string): boolean; /** Temps de calcul d'un tour, en ms */ charge(): number }) {}
  /** La partie de ce joueur : dans une bataille, celle de son château ; un spectateur regarde le premier */
  jeu = (r: EnJeu, id: string): Game | null => r.bt ? r.bt.g.find((g) => g.players.some((p) => p.id === id)) ?? r.bt.g[0] : r.game;
  /** Il a une équipe dans la partie, ou il y tient l'encrier */
  dedans = (r: EnJeu, id: string): boolean => { const g = this.jeu(r, id); return !!g && (g.players.some((p) => p.id === id) || g.mj?.id === id); };
  /** Un seul humain joue : sa pause arrête vraiment la partie. À plusieurs, elle continue. */
  seul = (r: EnJeu, S: Siege[]): boolean => !!r.game && S.filter((s) => !s.bot && s.la && this.dedans(r, s.id)).length < 2;
  la(r: EnJeu, id: string, on: boolean): void { const g = r.game; if (!g) return; if (r.bt) { liaisonB(r.bt, id, on); return; } setOnline(g, id, on); if (g.mj?.id === id) { g.mj.on = on; g.mj.ix = g.mj.iy = 0; } }
  /** Un joueur prend place dans la partie en cours. Dans une bataille, il relève un robot, avec les héros de ce robot. */
  rejoint(r: EnJeu, s: PlayerSetup, c?: number): boolean {
    if (!r.bt) return !!r.game && !r.game.over && rejoint(r.game, s); const b = r.bt; if (b.fin || b.g.some((g) => g.players.some((p) => p.id === s.id))) return false;
    const l = b.g.flatMap((g, i) => g.players.filter((p) => estRobot(p.id)).map((p) => ({ g, i, p }))).sort((x, y) => Number(y.i === c) - Number(x.i === c)), q = l[0]; if (!q) return false; q.p.id = s.id; q.p.name = s.name; q.p.on = true; q.p.ix = q.p.iy = 0; return true;
  }
  ordre(r: EnJeu, S: Siege[], id: string, m: Ordre): void {
    const g = this.jeu(r, id); if (!g) return;
    switch (m.t) {
      case 'in': if (g.mj?.id === id) { const x = num(m.x), y = num(m.y), l = Math.max(1, Math.hypot(x, y)); g.mj.ix = x / l; g.mj.iy = y / l; } else setInput(g, id, num(m.x), num(m.y)); return;
      case 'mcam': if (g.mj?.id !== id) regarde(g, id, num(m.x), num(m.y)); else if (g.mj.ph < 2) { g.mj.x = num(m.x); g.mj.y = num(m.y); } return;
      case 'pause': if (this.dedans(r, id)) r.pause = m.v === true && this.seul(r, S) ? id : undefined; return;
      case 'carte': if (g.mj?.id === id && typeof m.k === 'string') { if (m.k === 'jet') g.mj.jet = true; else joueCarte(g, m.k as CarteId, num(m.x), num(m.y)); } return;
      case 'tap': tap(g, id, num(m.h), num(m.s), num(m.q)); return; case 'pick': choose(g, id, num(m.i)); return; case 'reroll': reroll(g, id); return; case 'rass': rassemble(g, id); return;
      case 'rap': case 'vis': if (r.bt && this.dedans(r, id)) { if (m.t === 'rap') rappelle(r.bt, g.bat!, id); else viseHeros(r.bt, g.bat!, id); } return;
    }
  }
  /** Le temps passe, et chacun reçoit son image. Vrai : la partie est finie. */
  avance(r: EnJeu, S: Siege[], dt: number): boolean {
    if (!r.game) return false; if (r.pause !== undefined) { if (this.seul(r, S)) return false; r.pause = undefined; } if (r.bt) return this.combat(r, r.bt, S, dt);
    const g = r.game; let R = this.pilotes.get(g); if (!R) this.pilotes.set(g, R = S.filter((s) => s.bot && !s.mj).map((s) => robot(g, s.id)));
    r.clock = Math.min(.3, r.clock + dt); let n = 0; while (r.clock >= DT && !g.over) { r.clock -= DT; for (const f of R) f(); step(g); n++; } if (!n && !g.over) return false;
    for (const s of S) if (s.la && !s.bot) (r.ev[s.id] ??= []).push(...g.ev); g.ev = []; r.due += n;
    if (r.due >= rythme(this.o.charge()) || g.over) { r.due = 0; for (const s of S) { if (s.bot) continue; if (!s.la || !s.on) { r.ev[s.id] = []; continue; } if (this.o.plein(s.id)) continue; this.o.envoie(s.id, snapshot(g, s.id, r.ev[s.id] ?? [])); r.ev[s.id] = []; } }
    return !!g.over;
  }
  /** La bataille avance, et chacun la voit depuis son château */
  private combat(r: EnJeu, b: Bataille, S: Siege[], dt: number): boolean {
    let P = this.relais.get(b); if (!P) this.relais.set(b, P = new Pilotes(b, r.niv ?? 1)); r.clock = Math.min(.3, r.clock + dt); let n = 0; const ev: Ev[][] = b.g.map(() => []), E = r.evb ??= {}; while (r.clock >= DT && !b.fin) { r.clock -= DT; P.pas(); n++; b.g.forEach((g, c) => { ev[c].push(...g.ev); g.ev = []; }); } if (!n && !b.fin) return false;
    for (const s of S) { if (!s.la || !s.on) { delete E[s.id]; continue; } const l = E[s.id] ??= b.g.map(() => []); ev.forEach((q, c) => l[c].push(...q)); }
    r.due += n; if (r.due >= rythme(this.o.charge()) || b.fin) { r.due = 0; for (const s of S) { if (!E[s.id] || this.o.plein(s.id)) continue; const c = b.g.findIndex((g) => g.players.some((p) => p.id === s.id)); this.o.envoie(s.id, batSnap(b, Math.max(0, c), s.id, E[s.id])); delete E[s.id]; } }
    return !!b.fin;
  }
}
