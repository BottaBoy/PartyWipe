// « Bataille de château » au salon : combien de châteaux, qui joue dans quel camp, et les robots qui prennent les places libres. Puis la bataille elle-même, quand plusieurs humains la jouent.
import { DUEL, EQUIPES_B, HERO_IDS, NOMS_B, PLANS, SECRETS, herosB, newBataille, pasBataille, robotB, setInput, trempe, type Bataille, type HeroId, type NiveauB, type PlayerSetup } from '@pw/engine';

export interface RobotB { /** Numéro négatif : pas de compte */ id: number; n: string; c: number; team: HeroId[] }
/** Le réglage du salon. `camps` : le château de chaque joueur. */
export interface ReglageB { n: 2 | 3; niv: NiveauB; bots: RobotB[]; camps: Record<string, number> }
export const neufB = (): ReglageB => ({ n: 2, niv: 1, bots: [], camps: {} });
/** Joueurs au plus, robots compris */
export const placesB = (B: ReglageB): number => PLANS[B.n].max * B.n;
export const camp = (B: ReglageB, uid: number): number => B.camps[uid] ?? 0;
const habitants = (B: ReglageB, c: number): number => Object.values(B.camps).filter((q) => q === c).length, robots = (B: ReglageB, c: number): number => B.bots.filter((q) => q.c === c).length;
export const monde = (B: ReglageB, c: number): number => habitants(B, c) + robots(B, c);
const tous = (B: ReglageB): number[] => Array.from({ length: B.n }, (_, c) => c), max = (B: ReglageB): number => PLANS[B.n].max;

/** Chacun a une place : les partis libèrent la leur, les nouveaux vont où il y a le moins de monde, et un robot cède la sienne à un humain */
export function range(B: ReglageB, uids: number[]): void {
  for (const k of Object.keys(B.camps)) if (!uids.includes(Number(k)) || B.camps[k] >= B.n) delete B.camps[k];
  B.bots = B.bots.filter((q) => q.c < B.n);
  for (const u of uids) if (B.camps[u] === undefined) { const l = tous(B).filter((c) => habitants(B, c) < max(B)).sort((a, z) => habitants(B, a) - habitants(B, z) || robots(B, z) - robots(B, a)); B.camps[u] = l[0] ?? 0; }
  for (const c of tous(B)) while (monde(B, c) > max(B) && robots(B, c)) B.bots.splice(B.bots.findLastIndex((q) => q.c === c), 1);
  for (const q of B.bots) q.team = q.team.slice(0, herosB(monde(B, q.c)));
}
/** Un joueur choisit son château. Rend la raison du refus, ou rien. */
export function change(B: ReglageB, uid: number, c: number): string | null {
  if (!Number.isInteger(c) || c < 0 || c >= B.n) return 'Ce château n’existe pas.'; if (B.camps[uid] === c) return null; if (habitants(B, c) >= max(B)) return 'Ce château est complet.'; B.camps[uid] = c; range(B, Object.keys(B.camps).map(Number)); return null;
}
/** Une équipe toute faite, que personne n'a encore. Ses deux premiers héros suffisent à la reconnaître : un robot seul en a trois, les autres deux. */
function equipe(B: ReglageB, n: number): HeroId[] { const cle = (q: HeroId[]) => q.slice(0, 2).join(), pris = new Set(B.bots.map((q) => cle(q.team))); return (EQUIPES_B.find((q) => !pris.has(cle(q))) ?? EQUIPES_B[B.bots.length % EQUIPES_B.length]).slice(0, n); }
export function ajoute(B: ReglageB, c: number): string | null {
  if (!Number.isInteger(c) || c < 0 || c >= B.n) return 'Ce château n’existe pas.'; if (monde(B, c) >= max(B)) return 'Ce château est complet.'; const n = NOMS_B.find((q) => !B.bots.some((x) => x.n === q)) ?? 'Robot';
  B.bots.push({ id: Math.min(0, ...B.bots.map((q) => q.id)) - 1, n, c, team: equipe(B, herosB(monde(B, c) + 1)) }); for (const q of B.bots) if (q.c === c) q.team = q.team.slice(0, herosB(monde(B, c))); return null;
}
/** Autant de monde dans chaque château : des robots prennent les places qui manquent */
export function remplit(B: ReglageB): void { const n = Math.max(1, ...tous(B).map((c) => monde(B, c))); for (const c of tous(B)) while (monde(B, c) < n) if (ajoute(B, c)) break; }
/** Les héros qu'un robot peut amener : tous ceux qu'on connaît, plus les secrets que l'hôte a trouvés */
export const permis = (siens: HeroId[]): HeroId[] => HERO_IDS.filter((h) => !SECRETS.includes(h) || siens.includes(h));
export function habille(B: ReglageB, id: number, team: unknown, siens: HeroId[]): void { const q = B.bots.find((x) => x.id === id), ok = permis(siens), l = [...new Set(Array.isArray(team) ? team as HeroId[] : [])].filter((h) => ok.includes(h)); if (!q || !l.length) return; const n = herosB(monde(B, q.c)); q.team = l.slice(-n); }
/** Il manque quelqu'un quelque part ? */
export const videB = (B: ReglageB): number => tous(B).findIndex((c) => !monde(B, c));
export const nomB = (c: number): string => PLANS[3].chateaux[c]?.nom ?? DUEL.chateaux[0].nom;

/** Les équipes de chaque château : les joueurs avec leurs héros, les robots avec des améliorations moyennes comme celles des joueurs */
export function equipesB(B: ReglageB, joueurs: { uid: number; setup: (n: number) => PlayerSetup }[]): PlayerSetup[][] {
  const l = joueurs.map((j) => ({ c: camp(B, j.uid), s: j.setup(herosB(monde(B, camp(B, j.uid)))) })), h = l.flatMap((q) => q.s.heroes), m = Math.round(h.reduce((a, q) => a + (q.up.pv + q.up.force + q.up.cadence) / 3, 0) / Math.max(1, h.length));
  return tous(B).map((c) => [...l.filter((q) => q.c === c).map((q) => q.s), ...B.bots.filter((q) => q.c === c).map((q): PlayerSetup => ({ id: String(q.id), name: q.n, owned: q.team, pity: 0, heroes: q.team.map((id) => ({ id, up: { pv: m, force: m, cadence: m }, items: [] })) }))]);
}
/** Un robot prend la place de celui qui a perdu la liaison au bout de ce temps-là, en secondes */
const RELAIS = 8;
/** Qui joue à la place de qui : les robots du salon, et ceux qui gardent la place d'un absent */
export class Pilotes {
  private robots: (() => void)[]; private relais = new Map<string, { t: number; f: (() => void) | null }>();
  constructor(private b: Bataille, private niv: NiveauB) { this.robots = b.g.flatMap((g, c) => g.players.filter((p) => Number(p.id) < 0).map((p) => robotB(b, c, p.id, niv))); }
  static lance(equipes: PlayerSetup[][], niv: NiveauB, graine: number): Bataille { const b = newBataille(equipes, graine); b.g.forEach((g, c) => { for (const p of g.players) if (Number(p.id) < 0) trempe(b, c, p.id, niv); }); return b; }
  pas(): void {
    const b = this.b; for (const f of this.robots) f();
    b.g.forEach((g, c) => { for (const p of g.players) { if (Number(p.id) < 0) continue; const r = this.relais.get(p.id); if (p.on) { if (r) { this.relais.delete(p.id); setInput(g, p.id, 0, 0); } continue; } if (!r) this.relais.set(p.id, { t: b.t, f: null }); else if (b.t - r.t > RELAIS) (r.f ??= robotB(b, c, p.id, this.niv))(); } });
    pasBataille(b);
  }
}
