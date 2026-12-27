// Donjons : une porte s'ouvre un moment, parfois gardée. Derrière, un tunnel, trois salles, des pièges, puis un boss dans son arène.
import { coupsA } from './courbe';
import { compte } from './contrats';
import { retient } from './acces';
import { disent } from './repliques';
import { ITEMS, MOBS, type MobId } from './data';
import { annonce, coin, move, offre, pluie, say, fx, up, nearest, chose, find } from './events';
import { DT, addMob, alive, d2, dist, drop, givesLevels, hurtHero, hurtMob, tue, type Game, type Item, type Mob, type Pick } from './game';
import type { Rect, Rock, World } from './map';
import { regionDe } from './regions';
import { between, pick, rand, type Seeded } from './rng';
import type { Chose, Dehors, Lieu } from './events';
import { PART, SIGNATURE, placesDe, poseBoss, poseSalle, regleStep, reveilSalle, tireRegles, type Regle, type RegleK } from './salles';

export type DonjonId = 'biblio' | 'volcan' | 'arachnides' | 'mine';
export type PiegeKind = 'etagere' | 'encre' | 'jet' | 'boule' | 'toile' | 'trappe' | 'eboulis' | 'wagon' | 'grisou';
interface Def { nom: string; boss: MobId; mobs: [MobId, number, number][]; piege: PiegeKind; couloir: PiegeKind; flaque: PiegeKind | null; entree: string; reveil: string; fin: string }
/** mobs : sorte, poids au tirage, nombre par tirage */
export const DONJONS: Record<DonjonId, Def> = {
  biblio: { nom: 'La bibliothèque interdite', boss: 'moine', mobs: [['livre', 6, 2], ['encrier', 4, 1], ['plume', 4, 1]], piege: 'etagere', couloir: 'etagere', flaque: 'encre', entree: 'Silence, s’il vous plaît. Les livres mordent.', reveil: 'Dom Robusta n’a pas fini son café.', fin: 'Dom Robusta dort enfin. Trois ans de retard.' },
  volcan: { nom: 'Le volcan du barbecue', boss: 'golem', mobs: [['saucisse', 6, 2], ['braisette', 5, 3], ['gril', 3, 1]], piege: 'jet', couloir: 'boule', flaque: null, entree: 'Ça sent bon. C’est mauvais signe.', reveil: 'Braséro le Ventru allume le barbecue. Vous êtes invités.', fin: 'Braséro est éteint. Il reste des merguez.' },
  arachnides: { nom: 'Le repaire des arachnides', boss: 'aragne', mobs: [['arachnee', 6, 4], ['sauteuse', 5, 1], ['cocon', 3, 1]], piege: 'trappe', couloir: 'trappe', flaque: 'toile', entree: 'Quelque chose tricote dans le noir.', reveil: 'Mamie Huit-Pattes a fini vos pulls. Pas de trou pour la tête.', fin: 'Mamie Huit-Pattes range ses aiguilles.' },
  mine: { nom: 'La Mine de Rien', boss: 'balourd', mobs: [['nain', 6, 2], ['chauvesouris', 5, 3], ['wagonnet', 3, 1]], piege: 'eboulis', couloir: 'wagon', flaque: 'grisou', entree: '« Parle, ami, et entre. » C’était ouvert.', reveil: 'Les nains ont creusé trop profond. Le Balourd aussi, mais sans faire exprès.', fin: 'Le Balourd est tombé. Tout seul, d’après lui.' },
};
export const DONJON_IDS = Object.keys(DONJONS) as DonjonId[];
/** La mine s'ouvre en montagne, souvent, et au trône comme les autres. Les trois autres donjons, partout. */
export const tireDonjon = (g: Game, sauf: DonjonId | ''): DonjonId => regionDe(g.seed) === 'montagne' && rand(g) < (sauf === 'mine' ? .4 : .85) ? 'mine' : pick(g, DONJON_IDS.filter((x) => x !== sauf && (x !== 'mine' || regionDe(g.seed) === 'trone')));
/** Pièges qui roulent sur un trajet */
export const ROULE: PiegeKind[] = ['boule', 'wagon'];
const VITE: Partial<Record<PiegeKind, number>> = { boule: 330, wagon: 440 };

// ---------- le plan : la même graine donne le même donjon sur l'appareil et sur le serveur
/** alt : de deux pièges côte à côte, l'un attend pendant que l'autre frappe. Ils ne s'arrêtent jamais. */
export interface PiegePlan { k: PiegeKind; x: number; y: number; r: number; a: number; l: number; salle: number; alt?: 0 | 1 }
/** rects : 0 entrée, 1 couloir, 2 salle 1, 3 couloir, 4 salle 2, 5 couloir, 6 salle 3, 7 couloir, 8 arène */
/** regles : celle de chaque salle, la case 0 ne sert pas. lieux : où poser ses objets ; en 4, ceux du boss */
export interface Plan { rects: Rect[]; blocs: Rock[]; pieges: PiegePlan[]; regles: RegleK[]; lieux: { x: number; y: number }[][] }
const plans = new Map<string, Plan>();
export function planDonjon(graine: number, d: DonjonId): Plan {
  const key = `${graine}/${d}`, old = plans.get(key); if (old) return old;
  const s: Seeded = { rs: graine | 0 }, D = DONJONS[d], rects: Rect[] = [], blocs: Rock[] = [], pieges: PiegePlan[] = [], regles = tireRegles(graine, d), lieux: { x: number; y: number }[][] = [[]]; let y = 3980, cx = 2100;
  /** Toute la largeur d'un passage : deux pièges qui alternent, ou une étagère d'un mur à l'autre */
  const barre = (k: PiegeKind, x: number, yy: number, salle: number) => { if (k === 'etagere') pieges.push({ k, x, y: yy, r: 34, a: 0, l: 176, salle, alt: 0 }); else for (const alt of [0, 1] as const) pieges.push(ROULE.includes(k) ? { k, x: x + (alt ? 49 : -49), y: yy, r: 40, a: Math.PI / 2, l: 300, salle, alt } : { k, x: x + (alt ? 49 : -49), y: yy, r: 50, a: 0, l: 180, salle, alt }); };
  const pose = (w: number, h: number) => { y -= h; rects.push({ x: Math.round(cx - w / 2), y, w, h }); return rects[rects.length - 1]; };
  pose(430, 310);
  for (let i = 1; i <= 4; i++) {
    const r = rects[rects.length - 1], xc = Math.round(Math.max(r.x + 130, Math.min(r.x + r.w - 130, cx + between(s, -r.w / 2 + 130, r.w / 2 - 130)))); y -= 210; rects.push({ x: xc - 98, y: y - 90, w: 196, h: 390 }); // le couloir mord largement sur les deux salles, pour passer sans accroc
    cx = Math.round(xc + between(s, -150, 150)); const q = i < 4 ? pose(660, 510) : pose(900, 720); lieux.push(placesDe(i < 4 ? regles[i] : SIGNATURE[d], q, s, i === 4)); if (i === 4) continue;
    // couloir : toute la largeur, il faut choisir son moment. La deuxième salle n'a que sa règle ; les autres ont un piège au milieu, une flaque et des obstacles
    barre(D.couloir, xc, ROULE.includes(D.couloir) ? q.y + q.h - 30 : y + q.h + 105, i); if (i === 2) continue;
    const pris: { x: number; y: number }[] = [{ x: xc, y: q.y + q.h }, ...lieux[i]], place = (m: number, gap: number) => { for (let t = 0; t < 60; t++) { const p = { x: Math.round(between(s, q.x + m, q.x + q.w - m)), y: Math.round(between(s, q.y + m, q.y + q.h - m)) }; if (pris.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > gap)) { pris.push(p); return p; } } return null; };
    for (let n = 0; n < 1; n++) { const p = place(105, 150); if (p) pieges.push({ k: D.piege, ...p, r: D.piege === 'etagere' ? 34 : 54, a: D.piege === 'etagere' ? (rand(s) < .5 ? 0 : Math.PI / 2) : 0, l: 180, salle: i }); }
    if (ROULE.includes(D.couloir) && i > 1 && regles[i] !== 'dalles') { const yy = Math.round(between(s, q.y + 140, q.y + q.h - 140)), g = rand(s) < .5; pieges.push({ k: D.couloir, x: g ? q.x + 24 : q.x + q.w - 24, y: yy, r: 40, a: g ? 0 : Math.PI, l: q.w - 48, salle: i }); }
    if (D.flaque) for (let n = 0; n < 2; n++) { const p = place(95, 130); if (p) pieges.push({ k: D.flaque, ...p, r: Math.round(between(s, 56, 76)), a: rand(s) * 6.283, l: 0, salle: i }); }
    for (let n = 0; n < 3; n++) { const p = place(90, 120); if (p) blocs.push({ k: 'rocher', ...p, s: 1, r: 22, v: Math.floor(rand(s) * 3) }); }
  }
  for (const i of [1, 3]) barre(D.piege, rects[i * 2 + 1].x + 98, rects[i * 2].y + 66, i); // devant la grille du fond
  const libre = blocs.filter((b) => rects.every((r, i) => i % 2 === 0 || [r.y, r.y + r.h].every((yy) => Math.hypot(b.x - (r.x + r.w / 2), b.y - yy) > 135))); // rien devant les passages
  const p: Plan = { rects, blocs: libre, pieges, regles, lieux }; if (plans.size > 8) plans.delete(plans.keys().next().value!); plans.set(key, p); return p;
}

// ---------- état
/** st : 0 attend, 1 s'annonce, 2 frappe, 3 se recharge (grisou) */
export interface Piege { st: 0 | 1 | 2 | 3; t: number; d: number; vus: number[] }
export interface Donjon { k: 'donjon'; d: DonjonId; graine: number; x: number; y: number; r: number; t: number; /** 0 on avance, 1 le boss attend, 2 le boss se bat, 3 gagné */ ph: number; mob: number; demon: ''; salle: number; calme: number; att: number; pieges: Piege[]; /** La règle de la salle, ou celle du boss */ regle?: Regle }
export interface Porte { next: number; t: number; id: number; d: DonjonId | ''; garde: number; last: DonjonId | ''; pres: number }
export const OUVERTE = 90, PRES = 130;
const IMMOBILES: PiegeKind[] = ['encre', 'toile'];
/** Attente, annonce, effet : durées en secondes */
const CYCLE: Record<PiegeKind, [number, number, number]> = { etagere: [3.4, 1.1, 1.7], jet: [2.4, 1, 1.5], trappe: [3, .95, 1.3], boule: [3, .9, 1], eboulis: [2.8, 1.15, 1.5], wagon: [2.8, 1, 1], grisou: [6, 1.1, .5], encre: [0, 0, 0], toile: [0, 0, 0] };
export const estDonjon = (l: Lieu | Donjon | null | undefined): l is Donjon => l?.k === 'donjon';
const mondes = new Map<string, World>();
/** Le terrain du donjon : les pièces déjà ouvertes, ou l'arène seule quand la grille s'est refermée */
export function mondeDonjon(L: Donjon): World {
  const et = (L.regle?.o ?? []).filter((o) => o.k === 'etagere' && o.st > 0), key = `${L.graine}/${L.d}/${L.salle}/${L.ph >= 2 ? 1 : 0}/${et.map((o) => `${o.x},${o.y}`).join('/')}`, old = mondes.get(key); if (old) return old;
  const P = planDonjon(L.graine, L.d), w: World = { places: [], rocks: [...P.blocs, ...et.flatMap((o) => [-42, 0, 42].map((e): Rock => ({ k: 'rocher', x: o.x + e, y: o.y, s: 1, r: 17, v: 0 })))], blobs: [], paths: [], walk: L.ph >= 2 ? [P.rects[8]] : P.rects.slice(0, L.salle * 2 + 1) };
  if (mondes.size > 20) mondes.delete(mondes.keys().next().value!); mondes.set(key, w); return w;
}
export const dedans = (o: { x: number; y: number }, r: Rect, m = 0): boolean => o.x >= r.x + m && o.x <= r.x + r.w - m && o.y >= r.y + m && o.y <= r.y + r.h - m;
/** D'une pièce à l'autre : viser le passage plutôt que le mur */
export function guide(w: World, a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
  const W = w.walk; if (!W || W.length < 2) return b; const ou = (o: { x: number; y: number }) => W.map((r, i) => dedans(o, r) ? i : -1).filter((i) => i >= 0), B = ou(b), A = ou(a); if (!A.length || !B.length) return b;
  let i = A[0], j = B[0]; for (const p of A) for (const q of B) if (Math.abs(p - q) < Math.abs(i - j)) { i = p; j = q; } if (i === j) return b;
  const r = W[i], q = W[i + Math.sign(j - i)], x0 = Math.max(r.x, q.x), x1 = Math.min(r.x + r.w, q.x + q.w), up = j > i, mx = (x0 + x1) / 2;
  // d'abord s'aligner avec le passage, puis le traverser
  return Math.abs(a.x - mx) > (x1 - x0) / 2 - 24 ? { x: mx, y: up ? Math.max(a.y - 30, r.y + 40) : Math.min(a.y + 30, r.y + r.h - 40) } : { x: Math.max(x0 + 24, Math.min(x1 - 24, b.x)), y: up ? q.y + q.h - 60 : q.y + 60 };
}

// ---------- la porte
export const newPorte = (next: number): Porte => ({ next, t: 0, id: 0, d: '', garde: 0, last: '', pres: 0 });
export function portes(g: Game): void {
  const e = (g.porte ??= newPorte(Math.max(20, between(g, 165, 195) - g.t)));
  if (!e.id) { e.next -= DT; if (e.next <= 0 && up(g).length) ouvre(g); return; }
  const c = g.choses?.find((x) => x.id === e.id); if (!c) { ferme(g); return; } e.t -= DT;
  if (c.st === 0) { if (!g.mobs.some((m) => m.id === e.garde && m.hp > 0)) deverrouille(g, e, c); else if (e.t <= 0) { const m = g.mobs.find((x) => x.id === e.garde)!; m.hp = 0; fx(g, 'pouf', m.x, m.y); say(g, 'Le gardien a fini son service. La porte aussi.'); ferme(g); } return; }
  // toutes les équipes debout doivent être là ; celles à terre suivent
  const act = up(g), n = act.filter((p) => d2(p, c) < PRES * PRES).length; e.pres = n; c.pr = n && n === act.length ? Math.min(1, c.pr + DT / 2.2) : Math.max(0, c.pr - DT / 1.5);
  if (c.pr >= 1) entre(g, e.d as DonjonId); else if (e.t <= 0 && c.pr <= 0) { say(g, 'La porte du donjon s’est refermée.'); fx(g, 'pouf', c.x, c.y); ferme(g); }
}
function ferme(g: Game): void { const e = g.porte!; g.choses = (g.choses ?? []).filter((c) => c.id !== e.id); Object.assign(e, { id: 0, t: 0, garde: 0, pres: 0, next: between(g, 165, 200) }); }
function deverrouille(g: Game, e: Porte, c: Chose): void { c.st = 1; e.t = OUVERTE; fx(g, 'porte', c.x, c.y); annonce(g, `porte:${e.d}`, `Ouvert${e.d === 'biblio' || e.d === 'mine' ? 'e' : ''} pendant ${OUVERTE} secondes. ${g.players.length > 1 ? 'Il faut être tous devant la porte.' : 'Reste devant la porte pour entrer.'}`); }
/** Fait apparaître une porte, gardée une fois sur deux */
export function ouvre(g: Game, d?: DonjonId, garde?: boolean): boolean {
  if (g.lieu || g.over) return false; const e = (g.porte ??= newPorte(0)), act = up(g); if (!act.length) return false; if (e.id) { for (const m of g.mobs) if (m.id === e.garde) m.hp = 0; ferme(g); }
  e.d = d ?? tireDonjon(g, e.last); e.last = e.d; const c = coin(g, pick(g, act), 430, 560, 110, 260), o = chose(g, 'porte', c.x, c.y, { d: e.d }); e.id = o.id; e.garde = 0; e.t = 110;
  if (garde ?? rand(g) < .5) { const team = g.players.reduce((a, p) => a + p.heroes.length, 0), m = addMob(g, 'gardien', c.x, c.y + 62); m.fixe = true; m.hp = m.max = m.max * (.55 + .16 * team); e.garde = m.id; annonce(g, `garde:${e.d}`, 'Il y a quelqu’un devant. Quelqu’un de violet. Bats-le pour ouvrir.'); } else deverrouille(g, e, o);
  return true;
}

// ---------- entrer, sortir
const dansEntree = (P: Plan, i: number, n: number) => { const r = P.rects[0]; return { x: r.x + r.w / 2 + (n > 1 ? (i - (n - 1) / 2) * Math.min(110, 330 / n) : 0), y: r.y + r.h * .6 }; };
export function entre(g: Game, d: DonjonId): void {
  const c = find(g, 'porte'), graine = Math.floor(rand(g) * 1e9), P = planDonjon(graine, d), p0 = nearest(g, c ?? g.players[0]);
  g.dehors = { mobs: g.mobs, shots: g.shots.filter((s) => s.p >= 0), zones: [], picks: g.picks, neutres: g.neutres, choses: (g.choses ?? []).filter((x) => x !== c), x: c?.x ?? p0.x, y: (c?.y ?? p0.y) + 60 }; Object.assign(g, { mobs: [], shots: [], zones: [], picks: [], neutres: [], choses: [] });
  g.lieu = { k: 'donjon', d, graine, x: 0, y: 0, r: 0, t: 0, ph: 0, mob: 0, demon: '', salle: 1, calme: 30, att: 0, pieges: P.pieges.map((q) => ({ st: 0, t: q.alt === undefined ? between(g, .5, CYCLE[q.k][0] + .5) : .5 + q.alt * tour(q) / 2, d: 0, vus: [] })) }; if (g.porte) Object.assign(g.porte, { id: 0, garde: 0, t: 0, pres: 0 });
  g.players.forEach((p, i) => { const q = dansEntree(P, i, g.players.length); move(p, q.x, q.y); delete p.lent; for (const h of p.heroes) { h.dead = 0; h.hp = h.max; h.toile = 0; } p.dx = 0; p.dy = -1; }); // tout le monde est soigné, même ceux qui étaient à terre
  for (const q of g.minions) { const p = g.players[q.p]; q.x = p.x + 24; q.y = p.y + 24; }
  peuple(g, g.lieu as Donjon, P); say(g, DONJONS[d].entree, 'info'); disent(g, 'donjon');
}
/** Remplit une salle de monstres endormis */
function peuple(g: Game, L: Donjon, P: Plan): void {
  const r = P.rects[L.salle * 2], D = DONJONS[L.d];
  if (L.salle > 3) { const m = addMob(g, D.boss, r.x + r.w / 2, r.y + r.h * .34); m.fixe = m.dort = true; m.born = .4; L.mob = m.id; L.ph = 1; return; }
  const min = (g.t - (g.hors ?? 0)) / 60, team = g.players.reduce((a, p) => a + p.heroes.length, 0), n0 = Math.min(54, Math.round((11 + min * 1.1 + L.salle * 3.4) * (.66 + .1 * team))), n = Math.round(n0 * (P.regles[L.salle] === 'fils' ? 1.1 : PART)), tot = D.mobs.reduce((a, m) => a + m[1], 0);
  for (let i = 0; i < n;) {
    let q = rand(g) * tot, k = D.mobs[0]; for (const m of D.mobs) { q -= m[1]; if (q <= 0) { k = m; break; } }
    const x = between(g, r.x + 60, r.x + r.w - 60), y = between(g, r.y + 50, r.y + r.h * .7); for (let j = 0; j < k[2]; j++, i++) { const m = addMob(g, k[0], x + (j % 2) * 34, y + Math.floor(j / 2) * 30, k[2] === 1 && k[0] !== 'cocon' && rand(g) < .04 + min * .006); m.fixe = m.dort = true; m.face = rand(g) < .5 ? 1 : -1; if (k[0] === 'cocon') m.stT = between(g, 6, 12); }
  }
  poseSalle(g, L, P, n0);
}
function sors(g: Game): void {
  const o = g.dehors as Dehors; g.lieu = null; g.dehors = null; g.zones = []; const reste = g.picks;
  g.players.forEach((p, i) => { const a = i / g.players.length * 6.283; move(p, (o.x ?? 2100) + (g.players.length > 1 ? Math.cos(a) * 70 : 0), (o.y ?? 2100) + (g.players.length > 1 ? Math.sin(a) * 50 : 0)); delete p.lent; for (const h of p.heroes) h.toile = 0; }); for (const q of g.minions) { const p = g.players[q.p]; q.x = p.x + 24; q.y = p.y + 24; }
  // on sort loin des monstres, avec un instant pour se repérer
  for (const m of o.mobs) if (m.k !== 'dragonne') for (const p of g.players) { const l = dist(m, p) || 1; if (l < 390) { m.x = p.x + (m.x - p.x) / l * 390; m.y = p.y + (m.y - p.y) / l * 390; m.stun = Math.max(m.stun, MOBS[m.k].boss ? 0 : 1); } }
  g.mobs = o.mobs; g.shots = []; g.picks = [...(o.picks ?? []), ...reste.map((k): Pick => ({ ...k, x: o.x ?? k.x, y: o.y ?? k.y, to: k.to < 0 ? 0 : k.to }))]; g.neutres = o.neutres ?? []; g.choses = o.choses ?? []; g.porte = { ...(g.porte ?? newPorte(0)), id: 0, next: between(g, 165, 200) }; fx(g, 'arenefin', o.x ?? 0, o.y ?? 0);
}
/** Butin de donjon : 55 % commun, 35 % rare, 10 % épique, gardien ou pas */
export const butin = (g: Game): Item => { const r = rand(g); return { tpl: pick(g, ITEMS).id, r: r < .1 ? 2 : r < .45 ? 1 : 0 }; };

// ---------- déroulé
export function donjonStep(g: Game): void {
  const L = g.lieu as Donjon, P = planDonjon(L.graine, L.d), D = DONJONS[L.d], act = up(g); L.t += DT; g.hors = (g.hors ?? 0) + DT; g.wave += DT; for (const p of g.players) delete p.lent;
  if (L.ph < 3) pieges(g, L, P); if (!act.length) return; const fait = L.ph === 0 || L.ph === 2 ? regleStep(g, L, P) : false;
  if (L.ph === 0) {
    const r = P.rects[L.salle * 2], l = g.mobs.filter((m) => m.hp > 0), dorment = L.regle ? !L.regle.ph : l.some((m) => m.dort);
    if (dorment) { if (L.salle === 1) L.calme -= DT; const vu = act.some((p) => dedans(p, r, 14)) || l.some((m) => m.hp < m.max); if (vu || (L.salle === 1 && L.calme <= 0)) { L.calme = 0; reveilSalle(g, L); if (L.regle?.k !== 'fils') { for (const m of l) { m.dort = false; m.atk = between(g, .3, 1.1); } fx(g, 'garde2', r.x + r.w / 2, r.y + r.h / 2); } } }
    else if (!l.length && fait) {
      L.salle++; const c = P.rects[L.salle * 2 - 1]; fx(g, 'grille', c.x + c.w / 2, c.y + c.h - 40); for (const p of act) drop(g, 'dinde', p.x + between(g, -40, 40), p.y - 30, 1); say(g, L.salle > 3 ? 'La dernière grille s’ouvre. Il y a quelqu’un au fond.' : 'La grille s’ouvre.', 'info'); peuple(g, L, P);
    }
  } else if (L.ph === 1) {
    const r = P.rects[8], la = act.filter((p) => dedans(p, r, 10) && p.y < r.y + r.h - 70).length; if (la) L.att += DT;
    if (la === act.length || L.att > 9) { // la grille se referme derrière les derniers
      L.ph = 2; g.players.forEach((p, i) => { if (!dedans(p, r, 10) || p.y > r.y + r.h - 60) { move(p, r.x + r.w / 2 + (i - 2.5) * 60, r.y + r.h - 110); fx(g, 'appel', p.x, p.y, i); } }); for (const q of g.minions) if (!dedans(q, r)) { q.x = g.players[q.p].x; q.y = g.players[q.p].y; }
      const b = g.mobs.find((m) => m.id === L.mob); if (b) { b.dort = false; b.stT = 1.6; b.atk = 1.2; } fx(g, 'demon', r.x + r.w / 2, r.y + r.h * .34); say(g, D.reveil, 'boss'); disent(g, 'boss'); poseBoss(g, L, P, b);
    }
  } else if (L.ph === 2) {
    if (g.mobs.some((m) => m.id === L.mob && m.hp > 0)) return; const min = (g.t - g.hors!) / 60, r = P.rects[8], x = r.x + r.w / 2, y = r.y + r.h / 2;
    L.ph = 3; L.att = 0; for (const m of g.mobs) if (m.hp > 0) { m.hp = 0; fx(g, 'pouf', m.x, m.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); fx(g, 'gagne', x, y); say(g, D.fin, 'bien'); disent(g, 'victoire');
    for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); compte(g, p, 'donjon'); } retient(g, L.d); pluie(g, x, y, 20, 5 + Math.round(min * 1.3), 4 + Math.round(min), 120); offre(g, () => butin(g)); for (const p of g.players) givesLevels(g, p, 1);
  } else { L.att += DT; if (L.att > 5) sors(g); }
}
/** Un tour complet : attente, annonce, frappe */
const tour = (q: PiegePlan): number => CYCLE[q.k][0] + CYCLE[q.k][1] + (ROULE.includes(q.k) ? q.l / VITE[q.k]! : CYCLE[q.k][2]);
/** Force des pièges : elle suit la difficulté, figée pendant le donjon */
const mal = (g: Game) => coupsA((g.t - (g.hors ?? 0)) / 60);
function pieges(g: Game, L: Donjon, P: Plan): void {
  P.pieges.forEach((q, i) => {
    if (q.salle > L.salle) return; const s = L.pieges[i]; if (!s) return;
    if (IMMOBILES.includes(q.k)) { // encre et toiles : on y marche au ralenti, les araignées non
      for (const p of g.players) if (alive(p) && dist(p, q) < q.r) p.lent = q.k === 'toile' ? .48 : .6; if (q.k === 'encre') for (const m of g.mobs) if (!m.dort && dist(m, q) < q.r) m.slow = Math.max(m.slow, .2); return;
    }
    const [repos, annonce, effet] = CYCLE[q.k]; s.t -= DT; const roule = ROULE.includes(q.k), mx = q.x + Math.cos(q.a) * q.l * (roule ? .5 : 0), my = q.y + Math.sin(q.a) * q.l * (roule ? .5 : 0);
    if (q.k === 'grisou' && s.st !== 1 && s.st !== 2) { // une poche de gaz : elle s'allume quand on marche dedans, puis il lui faut du temps pour se refaire
      if (s.st === 3 ? s.t > 0 : !g.players.some((p) => p.heroes.some((h) => h.dead <= 0 && dist(h, q) < q.r - 6))) return; if (s.st === 3) { s.st = 0; return; } s.st = 1; s.t = s.d = annonce; fx(g, 'pschit', q.x, q.y); return;
    }
    if (s.st === 0) { if (s.t <= 0 && (q.alt !== undefined || g.players.some((p) => Math.abs(p.x - mx) < 430 && Math.abs(p.y - my) < 520))) { s.st = 1; s.t = s.d = annonce; } return; }
    if (s.st === 1) { if (s.t > 0) return; s.st = 2; s.t = s.d = roule ? q.l / VITE[q.k]! : effet; s.vus = []; if (g.players.some((p) => Math.abs(p.x - mx) < 430 && Math.abs(p.y - my) < 520)) fx(g, `p-${q.k}`, q.x, q.y); if (q.k === 'grisou') g.ev.push({ e: 'boom', k: 'feu', x: q.x, y: q.y, r: q.r + 12 }); if (!roule) frappe(g, q.k === 'grisou' ? { ...q, r: q.r + 12 } : q, s, 1); return; }
    if (q.k === 'jet' && Math.floor((s.t + DT) / .4) !== Math.floor(s.t / .4)) { s.vus = []; frappe(g, q, s, .45); } if (roule) frappe(g, { ...q, ...boulePos(q, 1 - s.t / s.d) }, s, 1.1);
    if (s.t <= 0) { s.st = q.k === 'grisou' ? 3 : 0; s.t = repos; if (q.k === 'grisou') s.d = repos; s.vus = []; }
  });
}
export const boulePos = (q: PiegePlan, u: number) => ({ x: q.x + Math.cos(q.a) * q.l * u, y: q.y + Math.sin(q.a) * q.l * u });
/** Les pièges blessent tout le monde, monstres compris */
function frappe(g: Game, q: PiegePlan, s: Piege, k: number): void {
  const c = Math.cos(q.a), n = Math.sin(q.a), dans = (o: { x: number; y: number }, r: number) => { if (q.k !== 'etagere') return dist(o, q) < q.r + r; const dx = o.x - q.x, dy = o.y - q.y; return Math.abs(dx * c + dy * n) < q.l / 2 + r && Math.abs(dy * c - dx * n) < q.r + r; };
  g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const id = -(i * 6 + j + 1); if (h.dead > 0 || s.vus.includes(id) || !dans(h, 6)) return; s.vus.push(id); hurtHero(g, i, h, 21 * k * mal(g), 'piege'); }));
  for (const m of [...g.mobs]) { if (m.hp <= 0 || m.dort || s.vus.includes(m.id) || !dans(m, MOBS[m.k].r * .5)) continue; s.vus.push(m.id); hurtMob(g, m, 62 * k * mal(g), -1); if (!MOBS[m.k].boss) m.stun = Math.max(m.stun, .6); }
}
/** Un cocon éclate tout seul si on le laisse mûrir */
export function cocon(g: Game, m: Mob): void { m.stT -= DT; if (m.stT < 1.6) m.st = 'arme'; if (m.stT <= 0) tue(g, m); }
