// Tempêtes de la montagne : annoncées, puis le vent pousse, ralentit et gèle les équipes. Autour d'un feu de camp, on ne craint rien.
import { annonce, fx, say } from './events';
import { DT, d2, dist, tombeHero, worldOf, type Game } from './game';
import { surGlace, type Place, type World } from './map';
import { froid, regionDe } from './regions';
import { pluiePics } from './trone';
import { disent } from './repliques';
import { retient } from './acces';
import { between, pick, rand } from './rng';

/** ph : 0 calme, 1 annoncée, 2 elle souffle. t : secondes restantes, d : durée de l'étape, a : direction du vent, n : tempêtes passées */
export interface Meteo { ph: 0 | 1 | 2; t: number; d: number; a: number; n: number }
/** Rayon à l'abri autour d'un feu, préavis en secondes, poussée du vent, secondes avant de geler */
export const ABRI = 150, PREAVIS = 5.4, VENT = 40, GEL = 6.3;
/** Plus on reste loin d'un feu, plus la tempête est forte. Secondes dehors avant sa pleine force ; ce que le vent pousse et ralentit en plus à ce moment-là. */
export const PLEINE_FORCE = 18, VENT_PLUS = 26, LENT_VENT = .84, LENT_PLUS = .1;
/** Une fois gelé : part de vie perdue chaque seconde, ce qu'elle gagne à chaque seconde de plus, son maximum, et secondes avant que le froid puisse tuer */
export const MORD = .04, MORD_PLUS = .01, MORD_MAX = .12, TUE = 6;
type Dehors = { dehors?: number };
/** Force de la tempête pour cette équipe, de 0 à 1 */
export const rage = (p: Dehors): number => Math.min(1, (p.dehors ?? 0) / PLEINE_FORCE);
export const ventDe = (p: Dehors): number => VENT + VENT_PLUS * rage(p);
export const lentVent = (p: Dehors): number => LENT_VENT - LENT_PLUS * rage(p);
const ARRIVE = ['Une tempête arrive ! Serrez-vous autour d’un feu.', 'Le ciel tousse. Vite, un feu de camp !', 'Tempête en vue. Le moine rentre son encrier.', 'Ça va souffler ! Un feu, et des amis autour.'];
const PASSE = ['La tempête est passée. Comptez vos orteils.', 'Le vent se calme. Il manque deux chapeaux.', 'Fin de la tempête. Le bonhomme de neige, lui, va très bien.'];
const PICS = ['Le ciel craque. Sous un feu, les pics fondent.', 'Il va pleuvoir pointu. Un feu, vite !', 'Attention au-dessus. Le chauffage est au sol.'], PICS_FIN = ['Les pics sont tombés. Le ciel est vide.', 'Fin des chutes. On peut relever la tête.'];
export const newMeteo = (t: number): Meteo => ({ ph: 0, t, d: t, a: 0, n: 0 });
export const feux = (w: World): Place[] => w.places.filter((p) => p.k === 'feu' || p.k === 'camp');
export const abrite = (w: World, p: { x: number; y: number }): boolean => feux(w).some((f) => d2(f, p) < ABRI * ABRI);
/** Déclenche une tempête tout de suite (essais) */
export function tempete(g: Game, preavis = PREAVIS): boolean { const r = regionDe(g.seed); if (!froid(r) || g.over) return false; const m = (g.meteo ??= newMeteo(0)); Object.assign(m, { ph: 1, t: preavis, d: preavis, a: rand(g) * 6.283 }); annonce(g, r === 'trone' ? 'pics' : 'tempete', pick(g, r === 'trone' ? PICS : ARRIVE)); return true; }
export function meteo(g: Game): void {
  const region = regionDe(g.seed), T = region === 'trone'; if (!froid(region)) return;
  const m = (g.meteo ??= newMeteo(Math.max(20, 75 - g.t)));
  // sous terre ou dans une arène, le temps qu'il fait attend
  if (g.lieu) { for (const p of g.players) { delete p.vent; delete p.dehors; delete p.gele; p.froid = 0; } return; }
  m.t -= DT;
  if (m.t <= 0) {
    if (m.ph === 0) { if (g.mobs.some((q) => q.hp > 0 && q.tp !== undefined)) { m.t = 6; } else tempete(g); } // jamais en plein combat de boss
    else if (m.ph === 1) { m.ph = 2; m.t = m.d = (T ? 9 : 18) + Math.min(10, g.t / 60); fx(g, T ? 'craque' : 'tempete', g.players[0].x, g.players[0].y); disent(g, 'froid'); }
    else { m.ph = 0; m.t = m.d = T ? between(g, 52, 80) : between(g, 100, 140); m.n++; if (!T) retient(g, 'tempetes'); say(g, pick(g, T ? PICS_FIN : PASSE), 'bien'); }
  }
  const w = worldOf(g.seed);
  // un feu calme vite les choses ; l'embellie aussi
  for (const p of g.players) { const d = m.ph === 2 && !abrite(w, p); p.dehors = Math.max(0, (p.dehors ?? 0) + (d ? DT : -DT * 4)); if (!p.dehors) delete p.dehors; }
  if (T) { if (m.ph === 2) pluiePics(g, (p) => abrite(w, p), rage); return; }
  for (const p of g.players) {
    const abri = m.ph === 2 && abrite(w, p), dehors = m.ph === 2 && !abri, f0 = p.froid ?? 0; if (dehors) p.vent = true; else delete p.vent;
    p.froid = Math.max(0, Math.min(1, f0 + (dehors ? DT / GEL : abri ? -DT / 1.5 : -DT / 4)));
    if (p.froid < 1) { delete p.gele; continue; } if (f0 < 1) { p.gelT = 0; p.gele = 0; say(g, 'L’équipe gèle ! Un feu, vite !', 'info', p.id); }
    const e0 = p.gele ?? 0; p.gele = e0 + DT; if (e0 < TUE - 2 && p.gele >= TUE - 2 && p.heroes.some((h) => h.dead <= 0)) say(g, 'Le froid va tuer. Un feu, tout de suite !', 'boss', p.id);
    p.gelT = (p.gelT ?? 0) - DT; if (p.gelT > 0) continue; p.gelT = 1; const part = Math.min(MORD_MAX, MORD + MORD_PLUS * e0), mortel = e0 >= TUE;
    // le froid use de plus en plus vite, sans armure ni bouclier qui tienne. Il laisse d'abord un reste de vie, puis plus rien.
    for (const h of p.heroes) { if (h.dead > 0 || (h.inv ?? 0) > 0) continue; const v = Math.min(h.max * part, mortel ? h.hp : h.hp - h.max * .15); if (v <= 0) continue; h.hp -= v; h.per = (h.per ?? 0) + v; g.ev.push({ e: 'o', x: h.x, y: h.y, v: Math.max(1, Math.round(v)) }); if (h.hp < .5) tombeHero(g, g.players.indexOf(p), h, 'froid'); }
  }
}
/** Marche d'une équipe en montagne : on glisse sur la glace, et le vent pousse */
export function glisse(g: Game, p: Game['players'][number], w: World, vx: number, vy: number): { x: number; y: number } {
  if (!w.glace || w.walk) { delete p.gx; delete p.gy; return { x: vx, y: vy }; }
  if (surGlace(w, p.x, p.y)) { const k = 1 - Math.exp(-1.9 * DT); p.gx = (p.gx ?? vx) + (vx * 1.14 - (p.gx ?? vx)) * k; p.gy = (p.gy ?? vy) + (vy * 1.14 - (p.gy ?? vy)) * k; } else { p.gx = vx; p.gy = vy; }
  const v = p.vent && g.meteo ? ventDe(p) : 0; return { x: p.gx + (v ? Math.cos(g.meteo!.a) * v : 0), y: p.gy + (v ? Math.sin(g.meteo!.a) * v : 0) };
}
/** Le feu le plus proche, et sa distance */
export const feuProche = (w: World, p: { x: number; y: number }): { f: Place; d: number } | null => { let b: { f: Place; d: number } | null = null; for (const f of feux(w)) { const d = dist(f, p); if (!b || d < b.d) b = { f, d }; } return b; };
