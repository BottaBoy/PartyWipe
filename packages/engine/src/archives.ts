// Les Archives sans fin : les quatre livres d'un roman sont mal rangés dans un labyrinthe d'étagères. On sait tout de suite où ils sont : on va les chercher, on les rapporte au milieu. Puis l'Auteur vient lire ce qu'il a écrit, dans l'ordre où on le lui a rendu.
import { coupsA } from './courbe';
import { ALLURE } from './data';
import { DT, addMob, dist, givesLevels, healHero, hurtHero, hurtMob, inLine, ouvreCoffre, rollItem, spawnPos, strike, worldOf, zone, type Game, type Mob, type Party } from './game';
import { age, annonce, arene, chose, fermeArene, fx, offre, pluie, say, tenu, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { PAS_A, auCentre, chemin, dansCercle, moins, murA, tourDe, vue, type Etagere, type Murs, type Tour } from './labyrinthe';
import { disent } from './repliques';
import { regionDe } from './regions';
import { SIZE, type World } from './map';
import { pick, rand, shuffle } from './rng';

/** Distance pour prendre un livre sur son étagère et secondes qu'il y faut ; distance pour le rendre au catalogue ; distance pour ramasser un livre tombé */
export const PRES_ET = 86, LIRE_ET = 2, PRES_CAT = 118, PRES_CHAP = 58;
/** Secondes entre deux glissements d'étagères, et secondes d'annonce. À `SEUL_A` secondes de partie, l'Auteur vient tout seul. */
export const GLISSE = 180, PREVU = 4, SEUL_A = 960;
/** Durée du noir complet, et de la crue */
export const NOIR = 12, CRUE = 10;
/** Arène de l'Auteur. Le point final : distance, secondes pour le poser, secondes avant qu'il s'efface. */
export const ARENE_A = 400, PRES_POINT = 62, POSER = 1.1, POINT_T = 10;
/** Secondes avant qu'une étagère mal montée tombe, et moitié de ce qu'elle couvre */
const TOMBE = 1.25, LARGEUR = 56;
const MI = SIZE / 2;

/** Les quatre livres du roman. L'Auteur se bat avec. */
export const GENRES = [
  { nom: 'cape et épée', titre: 'Où l’on se bat pour rien', le: 'le livre de cape et d’épée' },
  { nom: 'fantômes', titre: 'Où il fait très noir', le: 'le livre des fantômes' },
  { nom: 'amour', titre: 'Où l’on soupire beaucoup', le: 'le livre d’amour' },
  { nom: 'catastrophe', titre: 'Où tout s’écroule', le: 'le livre de la catastrophe' },
] as const;
const ROMAIN = ['I', 'II', 'III', 'IV'];
/** e : son étagère. st : 1 sur son étagère, 2 une équipe le porte, 3 par terre, 4 rendu. par : l'équipe qui le porte. rang : quand on l'a rendu. */
export interface Chapitre { e: number; st: 1 | 2 | 3 | 4; par: number; x: number; y: number; rang: number }
/** ph : on cherche, le roman est complet, l'Auteur lit, c'est fini. n : livres rendus. lus : étagères vidées, un bit chacune. pr : pour chaque équipe, l'étagère où elle prend un livre et l'avancée. tour, gl : glissements faits, secondes avant le prochain. bas : étagères tombées. tb : étagères en train de tomber. cens : prochain Censeur. ord : l'ordre des chapitres chez l'Auteur ; page : celui qu'il joue. pt : prochain point final. inv : chapitres qu'il a dû improviser */
export interface Arch { ph: 'cherche' | 'complet' | 'lecture' | 'fete'; ch: Chapitre[]; n: number; lus: number; pr: [number, number][]; tour: number; gl: number; prev?: boolean; bas: number[]; tb: { id: number; t: number; s: number }[]; noir: number; crue: number; cens: number; t: number; ord: number[]; page: number; pt: number; inv: number; mot?: boolean; seul?: boolean }
export const enArchives = (g: Game): boolean => regionDe(g.seed) === 'archives';

// ---------- les étagères, telles qu'elles sont en ce moment
/** Les étagères après `tour` glissements, sans celles qui sont tombées */
export const mursDe = (w: World, seed: number, tour: number, bas: number[] = []): Murs => moins(tourDe(w.murs!, seed, w.arch!, tour).m, bas);
/** Celles qui bougent au glissement numéro `tour` : départ et arrivée */
export const glissades = (w: World, seed: number, tour: number): Tour['l'] => tourDe(w.murs!, seed, w.arch!, tour).l;
/** Le terrain du moment. Une arène écarte les étagères qui la gênent. */
export function bati(g: Game, w: World): World { if (!w.murs) return w; const A = g.arch, m = A ? mursDe(w, g.seed, A.tour, A.bas) : w.murs, L = g.lieu; return { ...w, murs: L?.k === 'arene' ? moins(m, dansCercle(m, L)) : m }; }
const murs = (g: Game): Murs => bati(g, worldOf(g.seed)).murs!;

function etat(g: Game): Arch {
  if (g.arch) return g.arch; const A = worldOf(g.seed).arch!; chose(g, 'catalogue', MI, MI - 20).st = 1;
  return g.arch = { ph: 'cherche', ch: [0, 1, 2, 3].map((k) => { const e = A.et.findIndex((q) => q.q === `c${k}`); return { e, st: 1, par: -1, x: A.et[e].x, y: A.et[e].y, rang: -1 }; }), n: 0, lus: 0, pr: g.players.map(() => [-1, 0]), tour: 0, gl: GLISSE, bas: [], tb: [], noir: 0, crue: 0, cens: 8, t: 0, ord: [], page: 0, pt: 16, inv: 0 };
}
const lutrin = (g: Game): Chose => (g.choses ?? []).find((c) => c.k === 'catalogue')!;
export const portee = (V: Arch, i: number): Chapitre | undefined => V.ch.find((c) => c.st === 2 && c.par === i);
/** Monstres visés, en multiple */
export const fouleB = (g: Game): number => !g.arch ? 1 : g.arch.ph === 'complet' ? .45 : .85;

// ---------- à chaque pas, dehors
export function archStep(g: Game): void {
  if (!enArchives(g)) return; const V = etat(g), P = up(g), C = lutrin(g);
  if (!V.mot && g.t > 4) { V.mot = true; annonce(g, 'archives', 'Allez chercher les quatre livres : les flèches montrent où ils sont. Rapportez-les ici, au catalogue. Après le quatrième, l’Auteur arrive.'); }
  if (V.noir > 0) V.noir -= DT; if (V.crue > 0) { V.crue -= DT; for (const p of g.players) p.eau = V.crue > 0 ? .3 : 0; }
  tombent(g, V); glisse(g, V);
  if (V.ph === 'fete') { for (const p of P) if (dist(p, C) < 210) for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * .011 * DT, true); return; }
  if (V.ph === 'complet') { V.t -= DT; if (V.t <= 0) lecture(g, V); return; }
  if (age(g) >= SEUL_A && !V.seul) { V.seul = true; say(g, 'L’Auteur en a assez d’attendre. Il improvisera.', 'boss'); lecture(g, V); return; }
  fouilles(g, V, P); porte(g, V, P, C);
}
/** Rester deux secondes devant l'étagère d'un des quatre livres : on le prend. Les autres étagères ne servent que de décor. */
function fouilles(g: Game, V: Arch, P: Party[]): void {
  const E = worldOf(g.seed).arch!.et;
  g.players.forEach((p, i) => {
    const q = (V.pr[i] ??= [-1, 0]), c = P.includes(p) ? V.ch.findIndex((o) => o.st === 1 && dist(p, { x: E[o.e].x, y: E[o.e].y + 6 }) < PRES_ET) : -1, k = c < 0 ? -1 : V.ch[c].e;
    if (k !== q[0]) { q[0] = k; q[1] = 0; } if (k < 0) return; q[1] += DT / LIRE_ET; if (q[1] < 1) return; q[0] = -1; q[1] = 0; V.lus |= 1 << k; trouve(g, V, c, p, i);
  });
}
/** Ce qui sort du rayon quand on y prend le livre : le noir, l'eau, les rats, ou l'étagère elle-même. Ailleurs, des livres qui mordent. */
export const PIEGES = ['horreur', 'fleuve', 'cuisine', 'emploi'] as const;
type Piege = (typeof PIEGES)[number];
const NOMS: Record<Piege, string[]> = {
  horreur: ['« Le Couloir sans bougie ». Le noir sort du livre, et il y en a beaucoup.', '« Ne te retourne pas ». Trop tard. Il fait noir.', '« La Main sous le lit », tome douze. Il y a plus de lits que prévu.'],
  fleuve: ['Un roman-fleuve. Au sens propre. Nagez.', '« Mémoires d’un barrage ». Il a cédé au chapitre deux.', '« Vingt mille lieues ». Elles sont toutes dans l’allée.'],
  cuisine: ['« Mille recettes au beurre ». L’odeur attire tout l’étage.', 'Un livre de cuisine. Quelqu’un a laissé un gratin dedans.', '« Rôtir sans remords ». Tout le monde arrive avec une assiette.'],
  emploi: ['Le mode d’emploi de cette étagère. Il manque la page des vis. RECULEZ.', '« Montez-la vous-même ». Quelqu’un l’a montée lui-même. RECULEZ.', 'Étape 4 : ne pas toucher l’étagère. RECULEZ.'],
};
/** Les équipes que ce livre dérange : celles d'à côté */
const autour = (g: Game, p: Party): Party[] => up(g).filter((o) => o === p || dist(o, p) < 700);
function piege(g: Game, V: Arch, q: Piege | undefined, e: Etagere, p: Party, i: number): void {
  const min = age(g) / 60; if (!q) { for (const o of autour(g, p)) cercle(g, o, Math.round(5 + min * .7), 260); return; }
  fx(g, `m-${q}`, e.x, e.y, i); say(g, pick(g, NOMS[q]), 'evt');
  if (q === 'horreur') { V.noir = NOIR; for (const o of autour(g, p)) cercle(g, o, Math.round(5 + min * .6), 250); }
  else if (q === 'fleuve') V.crue = CRUE;
  else if (q === 'cuisine') { const n = Math.round(9 + min * 1.1); for (const o of autour(g, p)) for (let j = 0; j < n; j++) { const s = spawnPos(g, o, j / n * 6.283, 400); addMob(g, 'rat', s.x, s.y); } }
  else { const s = p.y > e.y ? 1 : -1; V.tb.push({ id: e.id, t: TOMBE, s }); zone(g, { k: 'ligne', x: e.x - PAS_A / 2, y: e.y + s * (LARGEUR + 8), r: PAS_A, w: LARGEUR, dur: TOMBE, foe: true }); }
}
/** Des livres qui mordent, tout autour, là où il y a la place */
function cercle(g: Game, p: Party, n: number, r: number): void { const m = murs(g); for (let j = 0; j < n; j++) { const a = j / n * 6.283 + rand(g) * .3; let q = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }; if (!vue(m, p, q)) q = auCentre(q); addMob(g, 'livre', q.x, q.y); } }
/** L'étagère tombe : elle écrase tout le monde pareil, et elle ouvre un passage */
function tombent(g: Game, V: Arch): void {
  for (const t of V.tb) {
    t.t -= DT; if (t.t > 0) continue; const a = murA(t.id), y = a.y + t.s * (LARGEUR + 8), dans = (o: { x: number; y: number }, r = 0) => inLine(o, a.x - r, y, 1, 0, PAS_A + r * 2, LARGEUR + 4 + r), v = 26 * coupsA(age(g) / 60);
    g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead <= 0 && dans(h)) hurtHero(g, i, h, v, 'etagere'); })); for (const m of g.mobs) if (m.hp > 0 && m.born <= 0 && dans(m, 10)) hurtMob(g, m, 70 + age(g) * .6, 0, { kx: 0, ky: t.s, k: 90 });
    V.bas.push(t.id); fx(g, 'patatras', a.x + PAS_A / 2, a.y, t.s > 0 ? 1 : 0);
  }
  if (V.tb.some((t) => t.t <= 0)) V.tb = V.tb.filter((t) => t.t > 0);
}
/** Toutes les trois minutes, des étagères changent de place. Le catalogue n'est pas prévenu. */
function glisse(g: Game, V: Arch): void {
  V.gl -= DT; if (V.gl <= PREVU && !V.prev) { V.prev = true; fx(g, 'tremble', MI, MI); say(g, pick(g, ['Les étagères bougent ! Elles font ça quand elles s’ennuient.', 'On entend rouler. C’est l’étage qui se range.', 'Attention aux étagères. Elles ont la priorité.']), 'evt'); }
  if (V.gl > 0) return; V.gl = GLISSE; V.prev = false; V.tour++; fx(g, 'glisse', MI, MI);
}

// ---------- les chapitres
function trouve(g: Game, V: Arch, k: number, p: Party, i: number): void {
  const c = V.ch[k], e = worldOf(g.seed).arch!.et[c.e]; if (portee(V, i)) { c.st = 3; c.par = -1; const q = auCentre(p); c.x = Math.round(q.x); c.y = Math.round(q.y); } else { c.st = 2; c.par = i; }
  annonce(g, `chapitre:${k}`, `Voilà ${GENRES[k].le}. ${g.players.length > 1 ? 'Rapportez-le' : 'Rapporte-le'} au catalogue, au milieu.`); tenu(g, e); fx(g, 'feuillette', e.x, e.y, i); fx(g, 'trouve', p.x, p.y, i); disent(g, 'coffre');
  piege(g, V, PIEGES[e.r], e, p, i); V.cens = Math.min(V.cens, 5);
}
/** Le chapitre tombe : un coup de ciseaux, ou plus personne pour le porter */
function lache(g: Game, c: Chapitre, x: number, y: number): void { c.st = 3; c.par = -1; c.x = Math.round(x); c.y = Math.round(y); fx(g, 'tombechap', x, y, V0(g).ch.indexOf(c)); }
const V0 = (g: Game): Arch => g.arch!;
function porte(g: Game, V: Arch, P: Party[], C: Chose): void {
  for (const c of V.ch) {
    if (c.st === 3) { const p = P.find((q) => dist(q, c) < PRES_CHAP && !portee(V, g.players.indexOf(q))); if (p) { c.st = 2; c.par = g.players.indexOf(p); fx(g, 'reprend', p.x, p.y, c.par); } continue; }
    if (c.st !== 2) continue; const p = g.players[c.par]; if (!p || !P.includes(p)) { const q = p ?? { x: c.x, y: c.y }; lache(g, c, q.x, q.y); continue; } c.x = Math.round(p.x); c.y = Math.round(p.y);
    if (dist(p, C) < PRES_CAT) rend(g, V, c, C);
  }
  const l = V.ch.filter((c) => c.st === 2); if (!l.length) return; V.cens -= DT; if (V.cens > 0) return; V.cens = Math.max(13, 27 - age(g) / 60) / Math.sqrt(Math.max(1, P.length));
  if (g.mobs.filter((m) => m.k === 'censeur' && m.hp > 0).length > g.players.length) return; const c = pick(g, l), p = g.players[c.par], q = spawnPos(g, p, rand(g) * 6.283, 430), m = addMob(g, 'censeur', q.x, q.y); m.fixe = true; say(g, pick(g, ['Le Censeur arrive ! Il veut couper des passages.', 'Le Censeur trouve ce livre trop long.', 'Le Censeur a sorti ses ciseaux.']), 'info');
}
function rend(g: Game, V: Arch, c: Chapitre, C: Chose): void {
  const k = V.ch.indexOf(c), min = age(g) / 60; c.st = 4; c.par = -1; c.rang = V.n++; C.st = 1 + V.n; fx(g, 'rendu', C.x, C.y, k); pluie(g, C.x, C.y + 60, 12, 3 + Math.round(min * .7), 4 + Math.round(min * 1.3), 90);
  if (V.n === 4) { V.ph = 'complet'; V.t = 7; for (const m of g.mobs) if (m.k === 'censeur') { fx(g, 'pouf', m.x, m.y); m.hp = 0; } annonce(g, 'complet', 'Le roman est complet. L’Auteur descend le lire. À voix haute. Avec les gestes.'); return; }
  annonce(g, `rendu:${k}`, V.n < 3 ? `Encore ${4 - V.n} livres à rapporter, et l’Auteur descend.` : 'Encore un livre à rapporter, et l’Auteur descend.'); if (V.n === 2) ouvreCoffre(g, C.x, C.y + 60);
}
/** Il ne s'intéresse qu'à celui qui porte un chapitre. D'un coup de ciseaux, il le fait tomber. */
export function censeur(g: Game, m: Mob): boolean {
  const V = g.arch; if (!V) return false; const l = V.ch.filter((c) => c.st === 2 && g.players[c.par]).map((c) => ({ c, p: g.players[c.par] })).sort((a, b) => dist(a.p, m) - dist(b.p, m))[0]; m.stT -= DT;
  if (m.st === 'arme') { if (m.stT > 0) return true; m.st = ''; m.stT = 4.5; m.swing = .3; strike(g, m, (h) => dist(h, m) < 84, m.dmg); fx(g, 'clac', m.x + m.ax * 34, m.y + m.ay * 34); if (l && dist(l.p, m) < 110) { const a = Math.atan2(l.p.y - m.y, l.p.x - m.x), k = murs(g); let q = { x: l.p.x + Math.cos(a) * 130, y: l.p.y + Math.sin(a) * 130 }; if (!vue(k, l.p, q)) q = auCentre(l.p); lache(g, l.c, q.x, q.y); say(g, 'Coupé ! Le livre est tombé. Ramassez-le.', 'evt'); } return true; }
  if (!l) return false; const b = chemin(murs(g), m, l.p), dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1, D = dist(l.p, m); m.face = dx > 0 ? 1 : -1;
  if (D < 66 && m.stT <= 0) { m.st = 'arme'; m.stT = .7; m.ax = dx / d; m.ay = dy / d; fx(g, 'ciseaux', m.x, m.y); zone(g, { k: 'alerte', x: m.x, y: m.y, r: 84, dur: .7, foe: true, mob: m.id }); return true; }
  const v = 112 * ALLURE * (m.slow > 0 ? .5 : 1) * (m.stT > 0 ? .45 : 1); if (D > 44) { m.x += dx / d * Math.min(d, v * DT); m.y += dy / d * Math.min(d, v * DT); } return true;
}

// ---------- la lecture
export function lecture(g: Game, V = etat(g)): void {
  if (g.lieu || g.over) return; const m = V.ch.map((c, k) => ({ c, k })), faits = m.filter(({ c }) => c.st === 4).sort((a, b) => a.c.rang - b.c.rang).map(({ k }) => k), reste = shuffle(g, m.filter(({ c }) => c.st !== 4).map(({ k }) => k));
  for (const c of V.ch) if (c.st === 2) { c.st = 1; c.par = -1; } V.ord = [...faits, ...reste]; V.inv = reste.length; V.ph = 'lecture'; V.page = 0; V.pt = 14; V.noir = V.crue = 0; V.tb = []; for (const p of g.players) p.eau = 0;
  for (const q of g.mobs) if (q.k === 'censeur') q.hp = 0; arene(g, { x: MI, y: MI }, 'auteur', ARENE_A, 'Les étagères s’écartent. Les monstres s’assoient. Ils ont lu les critiques.'); const C = lutrin(g); C.st = 6; C.pr = 0;
  annonce(g, 'lecture', V.inv ? `Il manque ${V.inv === 4 ? 'tout' : V.inv > 1 ? `${V.inv} livres` : 'un livre'}. L’Auteur improvise, et il improvise fort.` : 'L’Auteur joue ses quatre livres, dans l’ordre où vous les avez rendus.');
}
const points = (g: Game): Chose[] => (g.choses ?? []).filter((c) => c.k === 'point'), ote = (g: Game): void => { g.choses = (g.choses ?? []).filter((c) => c.k !== 'point'); };
/** Le genre qu'il joue en ce moment, et sa force : de 0 pour le premier chapitre à 3 pour le dernier. Un chapitre improvisé compte pour un de plus. */
export const joue = (g: Game, m: Mob): { k: number; f: number } => { const V = g.arch; if (!V || !V.ord.length) { const f = Math.min(3, Math.floor((1 - m.hp / m.max) * 4)); return { k: f, f }; } return { k: V.ord[V.page], f: Math.min(4, V.page + (V.page >= 4 - V.inv ? 1 : 0)) }; };
/** ph : 0 il descend, 1 il lit, 2 c'est la fin */
export function areneArch(g: Game, L: Arene): void {
  const V = etat(g);
  if (L.ph === 0) { if (L.t < 1.8) return; const m = addMob(g, 'auteur', L.x, L.y - 150); m.born = 1.1; m.stT = 2.6; L.mob = m.id; L.ph = 1; disent(g, 'boss'); fx(g, 'demon', m.x, m.y); chapitre(g, V, m); return; }
  if (L.ph === 1) {
    const m = g.mobs.find((q) => q.id === L.mob && q.hp > 0); if (m) { if (m.born <= 0) { pages(g, V, m); point(g, V, L, m); } return; }
    L.ph = 2; L.t = 0; ote(g); for (const q of g.mobs) { q.hp = 0; fx(g, 'pouf', q.x, q.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0);
  } else if (L.ph === 2 && L.t > 2.8) fermeArene(g, L);
}
const chapitre = (g: Game, V: Arch, m: Mob): void => { const k = V.ord[V.page]; say(g, `Chapitre ${ROMAIN[V.page]} : ${GENRES[k].titre}`, 'boss'); fx(g, 'tournepage', m.x, m.y, k); };
/** À chaque quart de vie, il tourne la page. Il reste un moment devant la page blanche : c'est là qu'il faut frapper. */
function pages(g: Game, V: Arch, m: Mob): void {
  const q = Math.min(3, Math.floor((1 - m.hp / m.max) * 4)); if (q <= V.page) return; V.page = q; seche(g, m, 3.2); chapitre(g, V, m); g.ev.push({ e: 'dit', m: m.id, t: pick(g, ['La page est blanche… LA PAGE EST BLANCHE !', 'Attendez. J’ai perdu le fil.', 'Un instant. Je cherche un synonyme.']) });
}
/** Plus d'inspiration : il ne fait rien, et il prend plus cher */
function seche(g: Game, m: Mob, t: number): void { g.zones = g.zones.filter((z) => z.mob !== m.id); g.shots = g.shots.filter((s) => s.p >= 0); m.st = 'chute'; m.stT = t; m.kx = m.ky = 0; }
/** De temps en temps, un point tombe de sa plume. Restez dessus : point final. */
function point(g: Game, V: Arch, L: Arene, m: Mob): void {
  const c = points(g)[0]; if (m.st === 'chute') return;
  if (!c) { V.pt -= DT; if (V.pt > 0) return; const a = Math.atan2(m.y - L.y, m.x - L.x) + 3.14 + (rand(g) - .5) * 1.8, r = 150 + rand(g) * 130; const q = chose(g, 'point', L.x + Math.cos(a) * r, L.y + Math.sin(a) * r); q.st = POINT_T; V.pt = 15; fx(g, 'gouttepoint', q.x, q.y); return; }
  c.st = Math.max(0, Math.round((c.st - DT) * 1000) / 1000); const n = up(g).filter((p) => dist(p, c) < PRES_POINT).length; c.pr = Math.max(0, Math.min(1, c.pr + (n ? DT / POSER : -DT * .6)));
  if (c.pr >= 1) { tenu(g, c); ote(g); seche(g, m, 3.4); fx(g, 'pointfinal', c.x, c.y); say(g, 'Point final ! L’Auteur a perdu le fil.', 'bien'); g.ev.push({ e: 'dit', m: m.id, t: pick(g, ['Mais… je n’avais pas fini !', 'Qui a mis un point ici ?', 'C’était une virgule. UNE VIRGULE.']) }); } else if (!c.st) { ote(g); V.pt = 9; }
}
export function auteur(_g: Game, m: Mob): boolean { if (m.st !== 'chute') return false; m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .9; } return true; }
export function auteurBattu(g: Game, m: Mob): void {
  const V = etat(g), min = age(g) / 60; V.ph = 'fete'; V.noir = 0; ote(g); const C = lutrin(g); C.st = 7; g.zones = g.zones.filter((z) => !z.foe); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 2); }
  annonce(g, 'roman', `Un objet épique, un objet rare et deux niveaux par personne. Près du catalogue, on se soigne.`);
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 50, 28, 5 + Math.round(min * 1.2), 6 + Math.round(min), 140); offre(g, () => ({ ...rollItem(g, 0), r: 2 })); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Boutons d'essai */
export function essaiArchives(g: Game, k: 'chapitre' | 'rendre' | 'glisse' | Piege | 'auteur' | 'point', pi = 0): void {
  if (!enArchives(g)) return; const V = etat(g), p = g.players[pi]; if (k === 'point') { V.pt = 0; return; } if (g.lieu) return; if (V.ph === 'fete') { V.ph = 'cherche'; V.n = 0; V.seul = false; V.ord = []; V.lus = 0; for (const c of V.ch) { c.st = 1; c.par = c.rang = -1; } lutrin(g).st = 1; }
  if (k === 'glisse') V.gl = PREVU; else if (k === 'auteur') lecture(g, V);
  else if (k === 'chapitre') { const c = V.ch.findIndex((q) => q.st < 2); if (c >= 0) { V.lus |= 1 << V.ch[c].e; trouve(g, V, c, p, pi); } } else if (k === 'rendre') { const c = V.ch.find((q) => q.st === 2) ?? V.ch.find((q) => q.st < 4); if (c && V.ph === 'cherche') { V.lus |= 1 << c.e; rend(g, V, c, lutrin(g)); } }
  else { const e = worldOf(g.seed).arch!.et, n = e.map((q, i) => i).filter((i) => e[i].q === k && !V.bas.includes(e[i].id)).sort((a, b) => dist(e[a], p) - dist(e[b], p))[0]; if (n !== undefined) piege(g, V, k, e[n], p, pi); }
}
/** Pour l'instantané. p : étape. g : secondes avant que les étagères glissent. o : glissements faits. b : étagères tombées. l : étagères vidées. q : l'étagère où chaque équipe prend un livre, et l'avancée en %. c : pour chaque livre, son état, son étagère, qui le porte ou son rang, et où il est. n : il fait noir. w : il y a de l'eau. a : le genre que joue l'Auteur, et le numéro du chapitre */
export interface ArchSnap { p: number; g: number; o: number; b: number[]; l: number; q: [number, number][]; c: [number, number, number, number, number][]; n: number; w: number; a: [number, number] | null }
const ETAPES = ['cherche', 'complet', 'lecture', 'fete'];
export function archSnap(g: Game): ArchSnap | null {
  const V = g.arch; if (!V) return null;
  return { p: ETAPES.indexOf(V.ph), g: Math.max(0, Math.ceil(V.gl)), o: V.tour, b: V.bas, l: V.lus, q: g.players.map((_, i) => [V.pr[i]?.[0] ?? -1, Math.round((V.pr[i]?.[1] ?? 0) * 100)]), c: V.ch.map((c) => [c.st, c.e, c.st === 4 ? c.rang : c.par, c.x, c.y]), n: V.noir > 0 || (V.ph === 'lecture' && !!g.lieu && V.ord[V.page] === 1) ? 1 : 0, w: V.crue > 0 ? 1 : 0, a: V.ph === 'lecture' ? [V.ord[V.page], V.page] : null };
}
