// La partie qu'on héberge, calculée à part de l'affichage : elle continue au même pas quand la page est derrière une autre, ou quand le dessin rame.
import { EN_JEU, Moteur, archive, demarre, essaie, relit, solde, type Depart, type EnJeu, type Ordre, type PlayerSetup, type Siege, type Snap, type Solde } from '@pw/engine';
import { Encodeur, desserre, serre } from './codec';
export type Demande = { k: 'depart'; moi: string; d: Depart; S: Siege[] } | { k: 'suite'; moi: string; b: Uint8Array; S: Siege[] } | { k: 'sieges'; S: Siege[] } | { k: 'ordre'; de: string; m: Ordre } | { k: 'essai'; de: string; quoi: string } | { k: 'entre'; setup: PlayerSetup; c: number } | { k: 'neuf'; id: string } | { k: 'pleins'; l: string[] } | { k: 'garde' } | { k: 'la' };
export type Reponse = { k: 'moi'; s: Snap } | { k: 'image'; id: string; b: Uint8Array } | { k: 'garde'; t: number; b: Uint8Array } | { k: 'fin'; solde: Solde } | { k: 'panne'; m: string } | { k: 'la' } | { k: 'tour' };
/** Un pas toutes les 33 ms, et la partie entière mise de côté toutes les 4 secondes */
const PAS = 33, GARDE = 4000;
let r: EnJeu | null = null, S: Siege[] = [], moi = '', charge = 0, garde = 0, avant = performance.now(); const la = new Map<string, boolean>(), codes = new Map<string, Encodeur>(); let pleins = new Set<string>();
const dis = (m: Reponse, t: Transferable[] = []): void => (self as unknown as Worker).postMessage(m, t), code = (id: string): Encodeur => { let c = codes.get(id); if (!c) codes.set(id, c = new Encodeur()); return c; };
const M = new Moteur({ envoie: (id, s) => { if (id === moi) { dis({ k: 'moi', s }); return; } const b = code(id).code(s); dis({ k: 'image', id, b }, [b.buffer]); }, plein: (id) => pleins.has(id), charge: () => charge });
/** Qui est devant sa partie, et qui n'y est plus */
function assis(l: Siege[]): void {
  if (r) { for (const s of l) { if (s.bot) continue; const p = s.la && s.on; if (la.get(s.id) === p) continue; la.set(s.id, p); M.la(r, s.id, p); if (p) { r.ev[s.id] = []; if (r.evb) delete r.evb[s.id]; codes.get(s.id)?.neuf(); if (r.pause === s.id) r.pause = undefined; } } for (const id of [...la.keys()]) if (!l.some((s) => s.id === id)) { la.delete(id); codes.delete(id); M.la(r, id, false); } }
  S = l;
}
function part(e: EnJeu, l: Siege[]): void { r = e; for (const g of e.bt ? e.bt.g : [e.game!]) { for (const p of g.players) la.set(p.id, p.on); if (g.mj) la.set(g.mj.id, g.mj.on); } for (const s of l) if (s.bot) la.delete(s.id); assis(l); avant = garde = performance.now(); }
const met = (): void => { if (!r?.game) return; garde = performance.now(); const b = serre(archive(r)); dis({ k: 'garde', t: r.game.t, b }, [b.buffer]); };
self.onmessage = (e: MessageEvent<Demande>) => {
  const m = e.data;
  try {
    switch (m.k) {
      case 'depart': moi = m.moi; part(demarre(m.d), m.S); met(); return;
      case 'suite': { moi = m.moi; const q = relit(desserre(m.b)); if (!q) throw new Error('partie illisible'); part(q, m.S); return; }
      case 'sieges': assis(m.S); return;
      case 'ordre': if (r && EN_JEU.has(m.m.t)) M.ordre(r, S, m.de, m.m); return;
      case 'essai': if (r?.game) essaie(r.game, m.de, m.quoi); return;
      case 'entre': if (r) { M.rejoint(r, m.setup, m.c); la.set(m.setup.id, true); } return;
      case 'neuf': codes.get(m.id)?.neuf(); return; case 'pleins': pleins = new Set(m.l); return; case 'garde': met(); return; case 'la': dis({ k: 'la' }); return;
    }
  } catch (x) { dis({ k: 'panne', m: String((x as Error)?.stack ?? x) }); }
};
setInterval(() => {
  const n = performance.now(), dt = Math.min(.25, (n - avant) / 1000); avant = n; if (!r) return;
  try { const f = M.avance(r, S, dt); charge = charge * .98 + (performance.now() - n) * .02; if (f) { const q = solde(r); r = null; dis({ k: 'fin', solde: q }); return; } if (r.pause === undefined && n - garde > GARDE) met(); if (pleins.size) dis({ k: 'tour' }); } catch (x) { r = null; dis({ k: 'panne', m: String((x as Error)?.stack ?? x) }); }
}, PAS);
