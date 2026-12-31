// Qui tient les équipes que personne ne tient, dans une « Bataille de château » : les robots du salon, et ceux qui gardent la place d'un absent.
import { newBataille, pasBataille, type Bataille } from './bataille';
import { setInput, type PlayerSetup } from './game';
import { robotB, trempe, type NiveauB } from './robotsbat';

/** Un robot prend la place de celui qui a perdu la liaison au bout de ce temps-là, en secondes */
const RELAIS = 8;
/** Qui joue à la place de qui : les robots du salon, et ceux qui gardent la place d'un absent */
export class Pilotes {
  private robots: { p: { id: string }; id: string; f: () => void }[]; private relais = new Map<string, { t: number; f: (() => void) | null }>();
  constructor(private b: Bataille, private niv: NiveauB) { this.robots = b.g.flatMap((g, c) => g.players.filter((p) => Number(p.id) < 0).map((p) => ({ p, id: p.id, f: robotB(b, c, p.id, niv) }))); }
  static lance(equipes: PlayerSetup[][], niv: NiveauB, graine: number): Bataille { const b = newBataille(equipes, graine); b.g.forEach((g, c) => { for (const p of g.players) if (Number(p.id) < 0) trempe(b, c, p.id, niv); }); return b; }
  pas(): void {
    const b = this.b; for (const r of this.robots) if (r.p.id === r.id) r.f(); // un joueur a pu prendre sa place en cours de partie
    b.g.forEach((g, c) => { for (const p of g.players) { if (Number(p.id) < 0) continue; const r = this.relais.get(p.id); if (p.on) { if (r) { this.relais.delete(p.id); setInput(g, p.id, 0, 0); } continue; } if (!r) this.relais.set(p.id, { t: b.t, f: null }); else if (b.t - r.t > RELAIS) (r.f ??= robotB(b, c, p.id, this.niv))(); } });
    pasBataille(b);
  }
}
