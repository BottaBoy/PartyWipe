// Les Archives sans fin : quatre chapitres d'un roman sont mal rangés dans un labyrinthe d'étagères. On les cherche, on les rapporte. Puis l'Auteur vient lire ce qu'il a écrit, dans l'ordre où on le lui a rendu.
import { coupsA } from './courbe';
import { ALLURE } from './data';
import { DT, addMob, dist, givesLevels, healHero, hurtHero, hurtMob, inLine, ouvreCoffre, rollItem, spawnPos, strike, worldOf, zone, type Game, type Mob, type Party } from './game';
import { MAUVAIS, REUSSI, age, annonce, arene, chose, fermeArene, fx, offre, pluie, say, tenu, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { DESSUS, PAS_A, RAYONS, auCentre, chemin, dansCercle, moins, murA, tourDe, vue, type Etagere, type Livre, type Murs, type Tour } from './labyrinthe';
import { disent } from './repliques';
import { regionDe } from './regions';
import { SIZE, type World } from './map';
import { pick, rand, shuffle } from './rng';

/** Distance pour fouiller une étagère et secondes qu'il y faut ; distance et secondes devant le catalogue ; distance pour ramasser un chapitre tombé */
export const PRES_ET = 86, LIRE_ET = 2, PRES_CAT = 118, CONSULTE = 1.2, PRES_CHAP = 58;
/** Secondes entre deux glissements d'étagères, et secondes d'annonce. Secondes entre deux fiches. À `SEUL_A` secondes de partie, l'Auteur vient tout seul. */
export const GLISSE = 180, PREVU = 4, FICHE = 80, SEUL_A = 960;
/** Durée du noir complet, et de la crue */
export const NOIR = 12, CRUE = 10;
/** Arène de l'Auteur. Le point final : distance, secondes pour le poser, secondes avant qu'il s'efface. */
export const ARENE_A = 400, PRES_POINT = 62, POSER = 1.1, POINT_T = 10;
/** Secondes avant qu'une étagère mal montée tombe, et moitié de ce qu'elle couvre */
const TOMBE = 1.25, LARGEUR = 56;
const MI = SIZE / 2;

/** Les quatre chapitres. L'Auteur se bat avec. */
export const GENRES = [
  { nom: 'cape et épée', titre: 'Où l’on se bat pour rien', le: 'le chapitre de cape et d’épée' },
  { nom: 'fantômes', titre: 'Où il fait très noir', le: 'le chapitre des fantômes' },
  { nom: 'amour', titre: 'Où l’on soupire beaucoup', le: 'le chapitre d’amour' },
  { nom: 'catastrophe', titre: 'Où tout s’écroule', le: 'le chapitre de la catastrophe' },
] as const;
const ROMAIN = ['I', 'II', 'III', 'IV'];
/** e : son étagère. st : 0 caché, 1 sa fiche est sortie, 2 une équipe le porte, 3 par terre, 4 rendu. par : l'équipe qui le porte. rang : quand on l'a rendu. */
export interface Chapitre { e: number; st: 0 | 1 | 2 | 3 | 4; par: number; x: number; y: number; rang: number }
/** ph : on cherche, le roman est complet, l'Auteur lit, c'est fini. n : chapitres rendus. lus : étagères déjà fouillées, un bit chacune. pr : pour chaque équipe, l'étagère qu'elle fouille et l'avancée. tour, gl : glissements faits, secondes avant le prochain. bas : étagères tombées. tb : étagères en train de tomber. fiche : secondes avant la prochaine fiche. cens : prochain Censeur. ord : l'ordre des chapitres chez l'Auteur ; page : celui qu'il joue. pt : prochain point final. inv : chapitres qu'il a dû improviser */
export interface Arch { ph: 'cherche' | 'complet' | 'lecture' | 'fete'; ch: Chapitre[]; n: number; lus: number; pr: [number, number][]; ouv: boolean; tour: number; gl: number; prev?: boolean; bas: number[]; tb: { id: number; t: number; s: number }[]; noir: number; crue: number; fiche: number; cens: number; t: number; ord: number[]; page: number; pt: number; inv: number; mot?: boolean; seul?: boolean; mauvais: number }
export const enArchives = (g: Game): boolean => regionDe(g.seed) === 'archives';

// ---------- les étagères, telles qu'elles sont en ce moment
/** Les étagères après `tour` glissements, sans celles qui sont tombées */
export const mursDe = (w: World, seed: number, tour: number, bas: number[] = []): Murs => moins(tourDe(w.murs!, seed, w.arch!, tour).m, bas);
/** Celles qui bougent au glissement numéro `tour` : départ et arrivée */
export const glissades = (w: World, seed: number, tour: number): Tour['l'] => tourDe(w.murs!, seed, w.arch!, tour).l;
/** Le terrain du moment. Une arène écarte les étagères qui la gênent. */
export function bati(g: Game, w: World): World { if (!w.murs) return w; const A = g.arch, m = A ? mursDe(w, g.seed, A.tour, A.bas) : w.murs, L = g.lieu; return { ...w, murs: L?.k === 'arene' ? moins(m, dansCercle(m, L)) : m }; }
const murs = (g: Game): Murs => bati(g, worldOf(g.seed)).murs!;

/** Ce que dit la fiche */
export const fiche = (e: Etagere): string => `Au rayon ${RAYONS[e.r]}, trouvez l’étagère où ${DESSUS[e.o]}.`;
function etat(g: Game): Arch {
  if (g.arch) return g.arch; const A = worldOf(g.seed).arch!; chose(g, 'catalogue', MI, MI - 20);
  return g.arch = { ph: 'cherche', ch: [0, 1, 2, 3].map((k) => { const e = A.et.findIndex((q) => q.q === `c${k}`); return { e, st: 0, par: -1, x: A.et[e].x, y: A.et[e].y, rang: -1 }; }), n: 0, lus: 0, pr: g.players.map(() => [-1, 0]), ouv: false, tour: 0, gl: GLISSE, bas: [], tb: [], noir: 0, crue: 0, fiche: 0, cens: 8, t: 0, ord: [], page: 0, pt: 16, inv: 0, mauvais: 0 };
}
const lutrin = (g: Game): Chose => (g.choses ?? []).find((c) => c.k === 'catalogue')!;
export const portee = (V: Arch, i: number): Chapitre | undefined => V.ch.find((c) => c.st === 2 && c.par === i);
/** Monstres visés, en multiple */
export const fouleB = (g: Game): number => !g.arch ? 1 : g.arch.ph === 'complet' ? .45 : .85;

// ---------- à chaque pas, dehors
export function archStep(g: Game): void {
  if (!enArchives(g)) return; const V = etat(g), P = up(g), C = lutrin(g);
  if (!V.mot && g.t > 4) { V.mot = true; annonce(g, 'archives', 'Retrouvez les quatre chapitres du roman, cachés dans les étagères, et rapportez-les au catalogue. Pour savoir où chercher, restez à côté de lui, au milieu.'); }
  if (V.noir > 0) V.noir -= DT; if (V.crue > 0) { V.crue -= DT; for (const p of g.players) p.eau = V.crue > 0 ? .3 : 0; }
  tombent(g, V); glisse(g, V);
  if (V.ph === 'fete') { for (const p of P) if (dist(p, C) < 210) for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * .011 * DT, true); fouilles(g, V, P); return; }
  if (V.ph === 'complet') { V.t -= DT; if (V.t <= 0) lecture(g, V); return; }
  if (age(g) >= SEUL_A && !V.seul) { V.seul = true; say(g, 'L’Auteur en a assez d’attendre. Il improvisera.', 'boss'); lecture(g, V); return; }
  consulte(g, V, P, C); fouilles(g, V, P); porte(g, V, P, C);
}
/** Le catalogue : deux fiches d'abord, puis une pour chaque chapitre rendu. Il cherche lentement. */
function consulte(g: Game, V: Arch, P: Party[], C: Chose): void {
  if (!V.ouv) { const la = P.some((p) => dist(p, C) < PRES_CAT); C.pr = Math.max(0, Math.min(1, C.pr + (la ? DT / CONSULTE : -DT))); if (C.pr < 1) return; V.ouv = true; C.pr = 0; C.st = 1; tenu(g, C); fx(g, 'fiche', C.x, C.y); sort(g, V); sort(g, V); V.fiche = FICHE * 1.4; return; }
  V.fiche -= DT; const sues = V.ch.filter((c) => c.st).length; if (V.fiche > 0 || sues >= Math.min(4, 2 + V.n)) return; fx(g, 'fiche', C.x, C.y); sort(g, V); V.fiche = FICHE;
}
function sort(g: Game, V: Arch): void { const l = V.ch.map((c, k) => ({ c, k })).filter(({ c }) => !c.st); if (!l.length) return; const { c, k } = pick(g, l); c.st = 1; annonce(g, `fiche:${k}`, fiche(worldOf(g.seed).arch!.et[c.e])); }
/** Rester deux secondes à côté d'une étagère : on lit ce qui dépasse */
function fouilles(g: Game, V: Arch, P: Party[]): void {
  const E = worldOf(g.seed).arch!.et;
  g.players.forEach((p, i) => {
    const q = (V.pr[i] ??= [-1, 0]), k = P.includes(p) ? E.findIndex((e, n) => !(V.lus & 1 << n) && !V.bas.includes(e.id) && !V.tb.some((t) => t.id === e.id) && dist(p, { x: e.x, y: e.y + 6 }) < PRES_ET) : -1;
    if (k !== q[0]) { q[0] = k; q[1] = 0; } if (k < 0) return; q[1] += DT / LIRE_ET; if (q[1] < 1) return; q[0] = -1; q[1] = 0; V.lus |= 1 << k; ouvre(g, V, E[k], p, i);
  });
}
const NOMS: Record<Exclude<Livre, 'c0' | 'c1' | 'c2' | 'c3'>, string[]> = {
  horreur: ['« Le Couloir sans bougie ». Le noir sort du livre, et il y en a beaucoup.', '« Ne te retourne pas ». Trop tard. Il fait noir.', '« La Main sous le lit », tome douze. Il y a plus de lits que prévu.'],
  fleuve: ['Un roman-fleuve. Au sens propre. Nagez.', '« Mémoires d’un barrage ». Il a cédé au chapitre deux.', '« Vingt mille lieues ». Elles sont toutes dans l’allée.'],
  cuisine: ['« Mille recettes au beurre ». L’odeur attire tout l’étage.', 'Un livre de cuisine. Quelqu’un a laissé un gratin dedans.', '« Rôtir sans remords ». Tout le monde arrive avec une assiette.'],
  emploi: ['Le mode d’emploi de cette étagère. Il manque la page des vis. RECULEZ.', '« Montez-la vous-même ». Quelqu’un l’a montée lui-même. RECULEZ.', 'Étape 4 : ne pas toucher l’étagère. RECULEZ.'],
  or: ['Quelqu’un gardait son or entre les pages 12 et 13.', '« Comment devenir riche ». La réponse était cachée dedans.', 'Un marque-page en or. Même le livre est gêné.'],
  savoir: ['Un livre utile. Personne ne l’avait ouvert.', '« Se battre pour les nuls ». Très bien écrit.', 'Un dictionnaire. L’équipe connaît maintenant « esquiver ».'],
  conte: ['Une belle histoire. Tout le monde va mieux, et réclame la suite.', '« Et ils se reposèrent ». Fin.', 'Un conte pour enfants. Le plus costaud a pleuré. Ça soigne.'],
};
function ouvre(g: Game, V: Arch, e: Etagere, p: Party, i: number): void {
  const min = age(g) / 60, x = e.x, y = e.y + 40; tenu(g, e, ['horreur', 'fleuve', 'cuisine', 'emploi'].includes(e.q) ? MAUVAIS : REUSSI); fx(g, 'feuillette', e.x, e.y, i);
  if (e.q[0] === 'c' && e.q.length === 2) { trouve(g, V, Number(e.q[1]), p, i); return; }
  const q = e.q as keyof typeof NOMS, t = pick(g, NOMS[q]);
  if (q === 'or') { pluie(g, x, y, 12, 3 + Math.round(min * .8), 0, 60); fx(g, 'bonlivre', e.x, e.y, i); say(g, t, 'bien'); return; }
  if (q === 'savoir') { pluie(g, x, y, 14, 1, 5 + Math.round(min * 2), 60); fx(g, 'bonlivre', e.x, e.y, i); say(g, t, 'bien'); return; }
  if (q === 'conte') { for (const o of up(g)) if (dist(o, p) < 420) for (const h of o.heroes) if (h.dead <= 0) healHero(g, h, h.max * .4); fx(g, 'bonlivre', e.x, e.y, i); say(g, t, 'bien'); return; }
  // le mode d'emploi n'a pas de grande annonce : elle cacherait la zone où l'étagère va tomber
  V.mauvais++; fx(g, `m-${q}`, e.x, e.y, i); if (q === 'emploi') say(g, t, 'evt'); else annonce(g, `livre:${q}`, t);
  if (q === 'horreur') { V.noir = NOIR; for (const o of up(g)) cercle(g, o, Math.round(5 + min * .6), 250); }
  else if (q === 'fleuve') V.crue = CRUE;
  else if (q === 'cuisine') { const n = Math.round(9 + min * 1.1); for (const o of up(g)) for (let j = 0; j < n; j++) { const s = spawnPos(g, o, j / n * 6.283, 400); addMob(g, 'rat', s.x, s.y); } }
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
  const c = V.ch[k], min = age(g) / 60; if (portee(V, i)) { c.st = 3; c.par = -1; const q = auCentre(p); c.x = Math.round(q.x); c.y = Math.round(q.y); } else { c.st = 2; c.par = i; }
  annonce(g, `chapitre:${k}`, `Voilà ${GENRES[k].le}. ${g.players.length > 1 ? 'Rapportez-le' : 'Rapporte-le'} au catalogue. Les livres d’à côté ne sont pas d’accord.`); fx(g, 'trouve', p.x, p.y, i); disent(g, 'coffre');
  for (const o of up(g)) if (dist(o, p) < 700) cercle(g, o, Math.round(5 + min * .7), 260); V.cens = Math.min(V.cens, 5);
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
  if (g.mobs.filter((m) => m.k === 'censeur' && m.hp > 0).length > g.players.length) return; const c = pick(g, l), p = g.players[c.par], q = spawnPos(g, p, rand(g) * 6.283, 430), m = addMob(g, 'censeur', q.x, q.y); m.fixe = true; say(g, pick(g, ['Le Censeur arrive ! Il veut couper des passages.', 'Le Censeur trouve ce chapitre trop long.', 'Le Censeur a sorti ses ciseaux.']), 'info');
}
function rend(g: Game, V: Arch, c: Chapitre, C: Chose): void {
  const k = V.ch.indexOf(c), min = age(g) / 60; c.st = 4; c.par = -1; c.rang = V.n++; C.st = 1 + V.n; fx(g, 'rendu', C.x, C.y, k); pluie(g, C.x, C.y + 60, 12, 3 + Math.round(min * .7), 4 + Math.round(min * 1.3), 90);
  if (V.n === 4) { V.ph = 'complet'; V.t = 7; for (const m of g.mobs) if (m.k === 'censeur') { fx(g, 'pouf', m.x, m.y); m.hp = 0; } annonce(g, 'complet', 'Le roman est complet. L’Auteur descend le lire. À voix haute. Avec les gestes.'); return; }
  annonce(g, `rendu:${k}`, `L’Auteur jouera ${GENRES[k].le} en ${['premier', 'deuxième', 'troisième'][c.rang]}. ${c.rang ? '' : 'Le premier est court. Le dernier est le plus long. '}Encore ${4 - V.n}.`); if (V.n === 2) ouvreCoffre(g, C.x, C.y + 60); V.fiche = Math.min(V.fiche, 40);
}
/** Il ne s'intéresse qu'à celui qui porte un chapitre. D'un coup de ciseaux, il le fait tomber. */
export function censeur(g: Game, m: Mob): boolean {
  const V = g.arch; if (!V) return false; const l = V.ch.filter((c) => c.st === 2 && g.players[c.par]).map((c) => ({ c, p: g.players[c.par] })).sort((a, b) => dist(a.p, m) - dist(b.p, m))[0]; m.stT -= DT;
  if (m.st === 'arme') { if (m.stT > 0) return true; m.st = ''; m.stT = 4.5; m.swing = .3; strike(g, m, (h) => dist(h, m) < 84, m.dmg); fx(g, 'clac', m.x + m.ax * 34, m.y + m.ay * 34); if (l && dist(l.p, m) < 110) { const a = Math.atan2(l.p.y - m.y, l.p.x - m.x), k = murs(g); let q = { x: l.p.x + Math.cos(a) * 130, y: l.p.y + Math.sin(a) * 130 }; if (!vue(k, l.p, q)) q = auCentre(l.p); lache(g, l.c, q.x, q.y); say(g, 'Coupé ! Le chapitre est tombé. Ramassez-le.', 'evt'); } return true; }
  if (!l) return false; const b = chemin(murs(g), m, l.p), dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1, D = dist(l.p, m); m.face = dx > 0 ? 1 : -1;
  if (D < 66 && m.stT <= 0) { m.st = 'arme'; m.stT = .7; m.ax = dx / d; m.ay = dy / d; fx(g, 'ciseaux', m.x, m.y); zone(g, { k: 'alerte', x: m.x, y: m.y, r: 84, dur: .7, foe: true, mob: m.id }); return true; }
  const v = 112 * ALLURE * (m.slow > 0 ? .5 : 1) * (m.stT > 0 ? .45 : 1); if (D > 44) { m.x += dx / d * Math.min(d, v * DT); m.y += dy / d * Math.min(d, v * DT); } return true;
}

// ---------- la lecture
export function lecture(g: Game, V = etat(g)): void {
  if (g.lieu || g.over) return; const m = V.ch.map((c, k) => ({ c, k })), faits = m.filter(({ c }) => c.st === 4).sort((a, b) => a.c.rang - b.c.rang).map(({ k }) => k), reste = shuffle(g, m.filter(({ c }) => c.st !== 4).map(({ k }) => k));
  for (const c of V.ch) if (c.st === 2) { c.st = 1; c.par = -1; } V.ord = [...faits, ...reste]; V.inv = reste.length; V.ph = 'lecture'; V.page = 0; V.pt = 14; V.noir = V.crue = 0; V.tb = []; for (const p of g.players) p.eau = 0;
  for (const q of g.mobs) if (q.k === 'censeur') q.hp = 0; arene(g, { x: MI, y: MI }, 'auteur', ARENE_A, 'Les étagères s’écartent. Les monstres s’assoient. Ils ont lu les critiques.'); const C = lutrin(g); C.st = 6; C.pr = 0;
  annonce(g, 'lecture', V.inv ? `Il manque ${V.inv === 4 ? 'tout' : V.inv > 1 ? `${V.inv} chapitres` : 'un chapitre'}. L’Auteur improvise, et il improvise fort.` : 'L’Auteur joue ses quatre chapitres, dans l’ordre où vous les avez rendus.');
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
  annonce(g, 'roman', `Un objet épique, un objet rare et deux niveaux par personne. ${V.mauvais ? `${V.mauvais} mauvais livre${V.mauvais > 1 ? 's' : ''} lu${V.mauvais > 1 ? 's' : ''} jusqu’au bout, ou presque.` : 'Pas un seul mauvais livre ouvert : quel flair.'} Près du catalogue, on se soigne.`);
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 50, 28, 5 + Math.round(min * 1.2), 6 + Math.round(min), 140); offre(g, () => ({ ...rollItem(g, 0), r: 2 })); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Boutons d'essai */
export function essaiArchives(g: Game, k: 'fiche' | 'chapitre' | 'rendre' | 'glisse' | 'horreur' | 'fleuve' | 'cuisine' | 'emploi' | 'auteur' | 'point'): void {
  if (!enArchives(g)) return; const V = etat(g), p = g.players[0]; if (k === 'point') { V.pt = 0; return; } if (g.lieu) return; if (V.ph === 'fete') { V.ph = 'cherche'; V.n = 0; V.seul = false; V.ord = []; V.lus = 0; for (const c of V.ch) { c.st = 0; c.par = c.rang = -1; } lutrin(g).st = V.ouv ? 1 : 0; }
  if (k === 'fiche') { V.ouv = true; V.fiche = FICHE; sort(g, V); } else if (k === 'glisse') V.gl = PREVU; else if (k === 'auteur') lecture(g, V);
  else if (k === 'chapitre') { const c = V.ch.findIndex((q) => q.st < 2); if (c >= 0) { V.lus |= 1 << V.ch[c].e; trouve(g, V, c, p, 0); } } else if (k === 'rendre') { const c = V.ch.find((q) => q.st === 2) ?? V.ch.find((q) => q.st < 4); if (c && V.ph === 'cherche') { V.lus |= 1 << c.e; rend(g, V, c, lutrin(g)); } }
  else { const e = worldOf(g.seed).arch!.et, n = e.map((q, i) => i).filter((i) => e[i].q === k && !V.bas.includes(e[i].id)).sort((a, b) => dist(e[a], p) - dist(e[b], p))[0]; if (n !== undefined) { V.lus |= 1 << n; ouvre(g, V, e[n], p, 0); } }
}
/** Pour l'instantané. p : étape. f : secondes avant la prochaine fiche, −1 s'il n'y en a pas à attendre. g : secondes avant que les étagères glissent. o : glissements faits. b : étagères tombées. l : étagères fouillées. q : ce que chaque équipe fouille, et l'avancée en %. c : pour chaque chapitre, son état, son étagère quand sa fiche est sortie (sinon −1), qui le porte ou son rang, et où il est. n : il fait noir. w : il y a de l'eau. a : le genre que joue l'Auteur, et le numéro du chapitre */
export interface ArchSnap { p: number; f: number; g: number; o: number; b: number[]; l: number; q: [number, number][]; c: [number, number, number, number, number][]; n: number; w: number; a: [number, number] | null }
const ETAPES = ['cherche', 'complet', 'lecture', 'fete'];
export function archSnap(g: Game): ArchSnap | null {
  const V = g.arch; if (!V) return null; const sues = V.ch.filter((c) => c.st).length;
  return { p: ETAPES.indexOf(V.ph), f: !V.ouv || sues >= Math.min(4, 2 + V.n) ? -1 : Math.max(0, Math.ceil(V.fiche)), g: Math.max(0, Math.ceil(V.gl)), o: V.tour, b: V.bas, l: V.lus, q: g.players.map((_, i) => [V.pr[i]?.[0] ?? -1, Math.round((V.pr[i]?.[1] ?? 0) * 100)]), c: V.ch.map((c) => [c.st, c.st ? c.e : -1, c.st === 4 ? c.rang : c.par, c.x, c.y]), n: V.noir > 0 || (V.ph === 'lecture' && !!g.lieu && V.ord[V.page] === 1) ? 1 : 0, w: V.crue > 0 ? 1 : 0, a: V.ph === 'lecture' ? [V.ord[V.page], V.page] : null };
}
