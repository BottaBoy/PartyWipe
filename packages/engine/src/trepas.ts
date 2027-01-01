// Un boss tombe : il s'écroule d'abord, puis tout ce qu'il gardait jaillit et reste par terre le temps d'être vu, et seulement après, chacun le gagne.
import { DT, drop, givesLevels, ouvreCoffre, type Ev, type Game, type Pick } from './game';
import type { MobId } from './data';

/** Secondes : il s'écroule ; son butin reste au sol ; le butin file vers l'équipe */
export const AGONIE = 1.3, ETALE = 1.7, RAMASSE = .45;
type Gain = Extract<Ev, { e: 'coffre' }>;
/** Ce que laisse un boss. `p` : or, expérience et dindes ; `n` : niveaux offerts, par équipe ; `c` : coffres ; `e` : ce qu'on montre à chacun (l'objet, lui, est déjà dans son sac : rien ne se perd). */
export interface Trepas { id: number; k: MobId; x: number; y: number; t: number; /** Tout est par terre */ sol?: boolean; p: [Pick['k'], number, number, number, number][]; n: [number, number][]; c: [number, number, number][]; e: Gain[] }

/** Le butin qu'on est en train de remplir. Ne vaut que le temps d'un appel, jamais d'un pas à l'autre. */
let sac: Trepas | null = null;
export const leSac = (): Trepas | null => sac;
const avec = (s: Trepas | null, f: () => void): void => { const a = sac; sac = s; try { f(); } finally { sac = a; } };
/** Tout ce que `f` distribue attend que ce boss ait fini de tomber */
export function laisse(g: Game, m: { id: number; k: MobId; x: number; y: number }, f: () => void, t = AGONIE): void {
  const l = (g.trep ??= []); let s = l.find((q) => q.id === m.id && !q.sol); if (!s) l.push(s = { id: m.id, k: m.k, x: m.x, y: m.y, t, p: [], n: [], c: [], e: [] }); avec(s, f);
}
/** Un monstre qui part avec lui donne le sien tout de suite */
export const horsSac = (f: () => void): void => { if (sac) avec(null, f); else f(); };
/** Montre à un joueur ce qu'il gagne : maintenant, ou quand le boss aura fini de tomber */
export const gain = (g: Game, e: Gain): void => { if (sac) sac.e.push(e); else g.ev.push(e); };

export function trepas(g: Game): void {
  if (!g.trep?.length) return; const l = g.trep; g.trep = [];
  for (const s of l) {
    if ((s.t -= DT) > 0) { g.trep.push(s); continue; }
    if (!s.sol) { // tout jaillit, et rien ne se ramasse encore
      const x = Math.round(s.x), y = Math.round(s.y); s.sol = true; s.t = ETALE + RAMASSE; g.trep.push(s); g.ev.push({ e: 'x', k: 'jaillit', x, y, p: 0 }); for (const [k, a, b, v, to] of s.p) drop(g, k, a, b, v, g.players[to] ? to : -1, ETALE); for (const e of s.e) g.ev.push({ ...e, x, y }); s.p = []; s.e = []; continue;
    }
    fin(g, s);
  }
}
function fin(g: Game, s: Trepas): void { for (const [i, n] of s.n) if (g.players[i]) givesLevels(g, g.players[i], n); for (const [x, y, pi] of s.c) ouvreCoffre(g, x, y, pi < 0 ? undefined : pi); }
/** On change d'endroit, ou la partie s'arrête : le butin en attente est donné tout de suite */
export function soldeButin(g: Game): void {
  const l = g.trep; if (!l?.length) return; g.trep = [];
  avec(null, () => { for (const s of l) { for (const [k, x, y, v, to] of s.p) drop(g, k, x, y, v, g.players[to] ? to : -1); g.ev.push(...s.e); fin(g, s); } for (const k of g.picks) delete k.sol; });
}
