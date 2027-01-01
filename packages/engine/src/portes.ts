// Portes de donjon : elles s'ouvrent souvent, plusieurs à la fois, et restent là jusqu'à ce qu'on y entre. Ni le temps ni un boss ne les referment.
import { DT, addMob, d2, type Game, type Party } from './game';
import { ECLOT, ENTRE, chose, coin, annonce, fx, tenu, up, type Chose } from './events';
import { sansDonjon } from './ombres';
import { DONJONS, DONJON_IDS, entre, tireDonjon, type DonjonId } from './donjon';
import { regionDe } from './regions';
import { between, pick, rand } from './rng';

export interface PorteOuverte { /** Tout le monde est là : secondes avant d'entrer */ va?: number; id: number; d: DonjonId; /** Le gardien, 0 sans */ garde: number; /** Équipes devant */ pres: number }
/** Attente avant la prochaine, dernier donjon tiré, et celles qui sont là */
export interface Porte { next: number; last: DonjonId | ''; l?: PorteOuverte[] }
export const PRES = 130, PORTES_MAX = 3;
/** Ces cartes ont leur propre histoire : les portes et les événements y sont plus rares */
export const histoire = (g: Game): boolean => ['village', 'convoi', 'archives', 'bois', 'sommet'].includes(regionDe(g.seed));
const attente = (g: Game): number => histoire(g) ? between(g, 165, 200) : between(g, 105, 140);
export const newPorte = (next: number): Porte => ({ next, last: '', l: [] });
/** Les portes posées. Une partie commencée avant la 1.25 n'en avait qu'une, écrite autrement. */
const posees = (e: Porte): PorteOuverte[] => { const v = e as Porte & Partial<PorteOuverte>; return (e.l ??= v.id ? [{ id: v.id, d: v.d!, garde: v.garde ?? 0, pres: 0 }] : []); };
export function portes(g: Game): void {
  const e = (g.porte ??= newPorte(Math.max(20, attente(g) - g.t))), l = posees(e), act = up(g); e.next -= DT;
  if (e.next <= 0 && !sansDonjon(g) && act.length && l.length < (histoire(g) ? 2 : PORTES_MAX)) ouvre(g);
  for (const q of [...l]) {
    const c = g.choses?.find((x) => x.id === q.id); if (!c) { l.splice(l.indexOf(q), 1); continue; }
    if (c.st === 0) { if (!g.mobs.some((m) => m.id === q.garde && m.hp > 0)) deverrouille(g, q, c); continue; }
    if (q.va !== undefined) { q.va -= DT; if (q.va > 0) continue; l.splice(l.indexOf(q), 1); e.next = Math.max(e.next, 30); entre(g, q.d, c); return; }
    // toutes les équipes debout doivent être là ; celles à terre suivent
    const n = act.filter((p) => d2(p, c) < PRES * PRES).length; q.pres = n; c.pr = n && n === act.length ? Math.min(1, c.pr + DT / 2.2) : Math.max(0, c.pr - DT / 1.5);
    if (c.pr >= 1) { q.va = ECLOT; tenu(g, c, ENTRE); }
  }
}
function deverrouille(g: Game, q: PorteOuverte, c: Chose): void { c.st = 1; q.garde = 0; fx(g, 'porte', c.x, c.y); annonce(g, `porte:${q.d}`, g.players.length > 1 ? 'La porte reste ouverte. Il faut être tous devant pour entrer.' : 'La porte reste ouverte. Reste devant pour entrer.'); }
/** Fait apparaître une porte, gardée une fois sur deux. Jamais deux fois le même donjon en même temps, tant qu'il en reste un autre. */
export function ouvre(g: Game, d?: DonjonId, garde?: boolean, pres?: Party): boolean {
  if (g.lieu || g.over) return false; const e = (g.porte ??= newPorte(0)), l = posees(e), act = up(g); if (!act.length) return false; let q = d ?? tireDonjon(g, e.last);
  if (!d && l.some((x) => x.d === q)) { const libres = DONJON_IDS.filter((x) => !l.some((y) => y.d === x) && (x !== 'mine' || ['montagne', 'trone'].includes(regionDe(g.seed)))); if (libres.length) q = pick(g, libres); }
  e.last = q; e.next = attente(g); const c = coin(g, pres ?? pick(g, act), 430, 560, 110, 260), o = chose(g, 'porte', c.x, c.y, { d: q }), n: PorteOuverte = { id: o.id, d: q, garde: 0, pres: 0 }; l.push(n);
  if (garde ?? rand(g) < .5) { const team = g.players.reduce((a, p) => a + p.heroes.length, 0), m = addMob(g, 'gardien', c.x, c.y + 62); m.fixe = true; m.hp = m.max = m.max * (.55 + .16 * team); n.garde = m.id; annonce(g, `garde:${q}`, 'Il y a quelqu’un devant. Quelqu’un de violet. Bats-le pour ouvrir.'); } else deverrouille(g, n, o);
  return true;
}
/** La porte que garde ce gardien */
export const porteDe = (g: Game, id: number): Chose | undefined => { const q = g.porte?.l?.find((x) => x.garde === id); return q && g.choses?.find((c) => c.id === q.id); };
/** Pour l'affichage : la porte ouverte la plus proche de ce regard, dès que quelqu'un l'attend ou qu'on en est tout près. Nom, équipes devant, équipes debout. */
export function porteVue(g: Game, o: { x: number; y: number }): [string, number, number] | null {
  const l = (g.porte?.l ?? []).flatMap((q) => { const c = g.choses?.find((x) => x.id === q.id); return c?.st ? [{ q, d: d2(c, o) }] : []; }).filter((x) => x.q.pres > 0 || x.d < 330 * 330).sort((a, b) => a.d - b.d)[0]; return l ? [DONJONS[l.q.d].nom, l.q.pres, up(g).length] : null;
}
/** Quelque chose à faire sur la carte, à cet instant : un événement ou une porte */
export const objectif = (g: Game): boolean => !!g.evt?.k || !!g.porte?.l?.length;
