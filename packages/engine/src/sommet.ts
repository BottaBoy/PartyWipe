// La montagne du Dragon : on grimpe quatre terrasses pendant qu'un très vieux dragon ronfle au sommet. Plus on prend d'or, moins il dort. À la fin, il se rendort, et c'est la seule vraie victoire du jeu.
import { ALLURE, MOBS } from './data';
import { DT, addMob, alive, dist, end, givesLevels, healHero, hurtHero, hurtMob, ouvreCoffre, paie, rollItem, spawnPos, speedOf, strike, worldOf, zone, type Game, type Mob, type Party, type Zone } from './game';
import { age, annonce, arene, chose, fx, offre, pluie, say, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { estDonjon } from './donjon';
import { MILIEU, PAROIS, boussole, cachette, derriere, etageDe, paroi, pied, surCercle, type Falaises } from './falaises';
import { MAITRE_A } from './maitre';
import { disent } from './repliques';
import { tresor } from './renfort';
import { regionDe } from './regions';
import { between, pick, rand } from './rng';

/** Distance pour pousser un éboulement, pour un brasero, pour ramasser de l'or et un dentier */
export const PRES_AMAS = 112, PRES_BRAS = 78, PRES_TAS = 42, PRES_DENT = 56;
/** Secondes pour dégager le premier escalier, le dernier, et pour ôter un couvercle */
export const DEGAGE = 5, DEGAGE4 = 9, COUVERCLE = 1.3;
/** Ronflements pour ramollir le premier éboulement. Et sa queue barre le dernier escalier jusqu'à cette heure-là, sans dépasser tant de secondes d'attente. */
export const FONTE = 3, TOURNE_S = 510, TOURNE_MAX = 90;
/** Dragobert ne trouve pas la troisième terrasse avant cette heure-là */
export const DRAGOBERT_S = 270;
/** Ce qu'un tas d'or le réveille, sur 100, et ce que le dernier éboulement le réveille chaque seconde */
export const BRUIT_TAS = 3, BRUIT_AMAS = 1.6;
/** Il inspire, puis la vague de feu descend (pixels par seconde). Part de vie qu'elle prend à qui n'est pas caché. */
export const INSPIRE = 3.6, VAGUE = 950, BRULE = .24;
/** À cette heure-là, il se réveille tout seul. Rayon de son arène. */
export const SEUL_S = 900, ARENE_S = 400;
/** Part de vie où il s'envole, puis où le volcan déborde. Secondes où l'on peut courir avec son dentier. */
export const ENVOL = .68, VOLCAN = .34, COURSE = 9;
export const enSommet = (g: Game): boolean => regionDe(g.seed) === 'sommet';

/** ph : on monte, il se réveille, le combat, c'est fini. n : escaliers ouverts. ev : à quel point il est réveillé, sur 100. so : son ronflement (0 calme, 1 il inspire, 2 le feu descend ; secondes ; rayon du feu). pris : l'or déjà ramassé, un bit par tas. f : phase du combat. */
export interface Sommet { ph: 'monte' | 'reveil' | 'duel' | 'fete'; n: number; ev: number; so: { ph: 0 | 1 | 2; t: number; r: number }; pris: number[]; t: number; mot: number; /** Secondes avant qu'il se retourne et dégage le dernier escalier */ att: number; garde?: number; /** Ce ronflement-ci a déjà allumé son brasero ; on a entendu Dragobert monter */ all?: boolean; bruits?: boolean; /** Quelqu'un a déjà essayé de pousser l'or dur */ dur?: boolean; seul?: boolean; tot?: boolean; f: number; /** Qui court avec le dentier, et secondes qui restent ; dentier par terre : secondes ; prochaine fois qu'il peut le perdre */ dent?: { par: number; t: number }; chu: number; dentT: number; /** Prochaine coulée, et combien il y en a eu */ lave: number; nl: number; /** Ceux qui viendront aider, combien ils étaient, et répit entre deux */ amis: string[]; na: number; ami: number; /** Le grand loup est parti avec le dentier, en secondes */ sans: number }
const de = (g: Game, k: Chose['k']): Chose[] => (g.choses ?? []).filter((c) => c.k === k), ote = (g: Game, ...k: Chose['k'][]): void => { g.choses = (g.choses ?? []).filter((c) => !k.includes(c.k)); };
const fal = (g: Game): Falaises => worldOf(g.seed).fal!;
const dort = (S: Sommet) => 27 - S.ev * .1;
function etat(g: Game): Sommet {
  if (g.som) return g.som; g.bossT += 200; const F = fal(g), a = pied(F, 0), b = pied(F, 3); chose(g, 'amas', a.x, a.y, { nom: '0' }); F.bras.forEach((q, i) => chose(g, 'brasero', q.x, q.y, { nom: String(i) })); chose(g, 'amas', b.x, b.y, { nom: '3', st: FONTE });
  return g.som = { ph: 'monte', n: 0, ev: 0, so: { ph: 0, t: 18, r: 0 }, pris: [0, 0, 0], t: 0, mot: 0, att: 0, f: 0, chu: 0, dentT: 0, lave: 0, nl: 0, amis: [], na: 0, ami: 0, sans: 0 };
}
/** Monstres visés, en multiple : la terrasse est étroite */
export const fouleS = (g: Game): number => !g.som ? 1 : g.som.ph === 'monte' ? g.som.att > 0 ? .9 : g.som.garde && g.som.n === 2 ? .5 : .76 : .5;
export const pris = (S: { pris: number[] }, i: number): boolean => !!(S.pris[i >> 5] & (1 << (i & 31)));

// ---------- à chaque pas, dehors
/** Les parois : une équipe reste sur sa terrasse tant que l'escalier n'est pas dégagé */
export function murailles(g: Game): void {
  if (!enSommet(g) || g.lieu) return; const F = fal(g), n = g.som?.n ?? 0;
  for (const p of g.players) { p.et ??= etageDe(p); p.et = paroi(p, F, p.et, n, 20); for (const h of p.heroes) if (h.dead <= 0) paroi(h, F, p.et, n, 6, 70); }
}
export function sommetStep(g: Game): void {
  if (!enSommet(g)) return; const S = etat(g), P = up(g);
  if (!S.mot && g.t > 4) { S.mot = 1; annonce(g, 'sommet', 'Montez jusqu’au sommet. Quelqu’un y dort sur beaucoup d’or. Prenez-en si vous voulez : chaque pièce fait du bruit.'); }
  if (S.mot < 3 && g.t >= MAITRE_A) { S.mot = 3; say(g, 'Le Maître du Donjon devait passer. Il a le vertige.'); }
  if (S.ph === 'fete') return; if (S.ph === 'reveil') { S.t -= DT; if (S.t <= 0) duelPapy(g, S); return; }
  ronfle(g, S, P); ramasse(g, S, P); if (S.ph !== 'monte') return;
  if (age(g) >= SEUL_S && !S.seul) { S.seul = true; reveille(g, S, 'Il est l’heure de sa tisane. Papy Romane se lève tout seul.'); return; }
  epreuve(g, S, P); if (S.n >= 4 && P.some((p) => Math.hypot(p.x - MILIEU, p.y - MILIEU) < 300)) duelPapy(g, S);
}
function reveille(g: Game, S: Sommet, mot: string): void { S.ph = 'reveil'; S.t = 4; S.tot = S.n < 4; S.so = { ph: 0, t: 99, r: 0 }; fx(g, 'so-reveil', MILIEU, MILIEU); annonce(g, 'reveil', mot); }

// ---------- il ronfle
function ronfle(g: Game, S: Sommet, P: Party[]): void {
  const s = S.so, F = fal(g); s.t -= DT;
  if (s.ph === 0) { if (s.t > 0) return; s.ph = 1; s.t = INSPIRE; S.all = false; fx(g, 'so-inspire', MILIEU, MILIEU); if (S.mot < 2) { S.mot = 2; annonce(g, 'ronfle', 'Il inspire. Cachez-vous derrière un gros rocher, du côté de la vallée. Quand il souffle, tout brûle.'); } else say(g, pick(g, ['Il inspire ! Derrière un rocher !', 'Attention, ça va ronfler !', 'Le sommet aspire les nuages. Cachez-vous.']), 'boss'); return; }
  if (s.ph === 1) { for (const p of P) if (derriere(F, p)) p.serre = Math.max(p.serre ?? 0, .3); if (s.t <= 0) { s.ph = 2; s.r = PAROIS[3] - 60; fx(g, 'so-ronfle', MILIEU, MILIEU); } return; }
  const r0 = s.r; s.r += VAGUE * DT; const passe = (o: { x: number; y: number }) => { const d = Math.hypot(o.x - MILIEU, o.y - MILIEU); return d > r0 && d <= s.r; };
  for (const p of P) if (passe(p)) { const pi = g.players.indexOf(p); if (derriere(F, p)) { fx(g, 'so-cache', p.x, p.y, pi); continue; } fx(g, 'so-grille', p.x, p.y, pi); for (const h of p.heroes) if (h.dead <= 0) hurtHero(g, pi, h, h.max * BRULE, 'papy'); zone(g, { k: 'flammes', x: p.x, y: p.y, r: 62, dur: 2, every: .5, dmg: 4 + age(g) / 60, foe: true, mob: -1 }); }
  for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && !MOBS[m.k].boss && passe(m) && !derriere(F, m)) { hurtMob(g, m, m.max * .34, -1, { fin: true }); m.stun = Math.max(m.stun, .5); }
  for (const c of de(g, 'brasero')) if (c.st === 1 && !S.all && passe(c)) { S.all = true; c.st = 2; c.pr = 0; fx(g, 'so-brasero', c.x, c.y, de(g, 'brasero').filter((q) => q.st === 2).length); }
  for (const c of de(g, 'amas')) if (c.st < FONTE && passe(c)) { c.st++; fx(g, 'so-fond', c.x, c.y, c.st); if (c.st >= FONTE) annonce(g, 'fondu', 'L’or a fondu juste assez. Restez à côté de l’éboulement pour le pousser.'); else say(g, `L’éboulement ramollit. Encore ${FONTE - c.st} ${FONTE - c.st > 1 ? 'ronflements' : 'ronflement'}.`, 'evt'); }
  if (s.r > 2900) { s.ph = 0; s.r = 0; s.t = dort(S); }
}

// ---------- l'or qui réveille
const BRUITS: [number, string][] = [[25, 'Il a reniflé. Il rêve qu’on lui prend quelque chose.'], [50, 'Il compte ses pièces en dormant. Il recommence depuis le début.'], [75, 'Une paupière s’est ouverte. Une seule. Elle vous cherche.']];
export function bruit(g: Game, S: Sommet, v: number): void {
  const a = S.ev; S.ev = Math.min(100, S.ev + v); for (const [n, t] of BRUITS) if (a < n && S.ev >= n) { say(g, t, 'boss'); fx(g, 'so-grogne', MILIEU, MILIEU, n); }
  if (S.ev >= 100 && S.ph === 'monte') reveille(g, S, 'Trop d’or, trop de bruit : Papy Romane est réveillé. Et il a compté.');
}
function ramasse(g: Game, S: Sommet, P: Party[]): void {
  fal(g).tas.forEach((q, i) => {
    if (S.ph !== 'monte' || pris(S, i)) return; const p = P.find((o) => (o.x - q.x) ** 2 + (o.y - q.y) ** 2 < PRES_TAS * PRES_TAS); if (!p) return; S.pris[i >> 5] |= 1 << (i & 31); fx(g, 'so-tas', q.x, q.y, g.players.indexOf(p));
    for (const o of g.players) { const or = paie(g, 7 + age(g) / 60); o.gold += or; compte(g, o, 'or', or); tresor(g, o, or); } bruit(g, S, BRUIT_TAS);
  });
}

// ---------- les quatre terrasses
const OUVERT = [
  'L’escalier est dégagé. Sur la terrasse suivante, trois braseros sont couverts : ôtez les couvercles. Chaque ronflement en allume un.',
  'Les trois braseros brûlent, la porte s’ouvre. Quelqu’un d’autre cherche son or, là-haut. Quelqu’un de la famille.',
  'Dragobert rentre chez sa mère. Plus qu’une terrasse, et elle est pavée d’or. Marchez doucement.',
  'Il s’est retourné. L’escalier est libre. Soignez-vous, puis montez.',
];
function epreuve(g: Game, S: Sommet, P: Party[]): void {
  if (S.att > 0) { S.att -= DT; if (S.att <= 0) { fx(g, 'so-retourne', MILIEU, MILIEU); ouvre(g, S, P); } return; }
  if (S.n === 0 || S.n === 3) {
    const c = de(g, 'amas').find((q) => q.nom === String(S.n)); if (!c) return ouvre(g, S, P); const pres = P.filter((p) => dist(p, c) < PRES_AMAS), la = pres.length;
    if (c.st < FONTE) { if (la && !S.dur) { S.dur = true; say(g, 'De l’or fondu, durci d’un seul bloc. Ses ronflements vont le ramollir.', 'evt'); } return; }
    if (la && c.st === FONTE && c.pr < .05) { for (let j = 0; j < 4 + g.players.length * 2; j++) { const q = spawnPos(g, pres[0], j * 1.1, 330); addMob(g, 'piecette', q.x, q.y); } if (S.n === 3) say(g, 'Doucement ! Chaque pièce qui roule le réveille un peu.', 'boss'); }
    c.st = la ? FONTE + 1 : FONTE; c.pr = Math.max(0, Math.min(1, c.pr + (la ? DT / (S.n ? DEGAGE4 : DEGAGE) * (1 + (la - 1) * .35) : -DT / 14))); if (la && S.n) bruit(g, S, BRUIT_AMAS * DT); if (S.ph !== 'monte' || c.pr < 1) return;
    if (S.n === 0) return ouvre(g, S, P);
    ote(g, 'amas'); S.att = Math.max(8, Math.min(TOURNE_MAX, TOURNE_S - age(g))); fx(g, 'so-escalier', c.x, c.y, 3); annonce(g, 'queue', 'Dessous, il y avait sa queue. Elle barre l’escalier. Il va finir par se retourner : tenez bon, et sans bruit.'); return;
  }
  if (S.n === 1) {
    const l = de(g, 'brasero'); for (const c of l) { if (c.st) continue; const la = P.some((p) => dist(p, c) < PRES_BRAS); c.pr = Math.max(0, Math.min(1, c.pr + (la ? DT / COUVERCLE : -DT / 3))); if (c.pr < 1) continue; c.st = 1; c.pr = 0; fx(g, 'so-couvercle', c.x, c.y); const reste = l.filter((q) => !q.st).length; say(g, reste ? `Encore ${reste} ${reste > 1 ? 'couvercles' : 'couvercle'}. Chaque ronflement allume un brasero.` : 'Tout est ouvert. Cachez-vous, et laissez-le ronfler.', 'evt'); if (!reste && S.so.ph === 0) S.so.t = Math.min(S.so.t, 3); }
    if (l.length && l.every((c) => c.st === 2)) ouvre(g, S, P); return;
  }
  if (S.n !== 2) return;
  if (!S.garde) { if (!P.some((p) => p.et === 2)) return; if (age(g) < DRAGOBERT_S) { if (!S.bruits) { S.bruits = true; say(g, 'Quelqu’un monte derrière vous. Il est lourd, et il râle à chaque marche.', 'boss'); } return; } const q = pied(fal(g), 2), m = addMob(g, 'dragon', q.x, q.y); m.hp = m.max *= .6; S.garde = m.id; /* essoufflé : il a monté les marches */ g.bossT = Math.max(g.bossT, 90); annonce(g, 'dragobert', 'Dragobert a enfin retrouvé la montagne de son grand-père. Il est venu pour l’héritage. Il est un peu en avance.'); disent(g, 'boss'); return; }
  if (!g.mobs.some((m) => m.id === S.garde && m.hp > 0)) ouvre(g, S, P);
}
function ouvre(g: Game, S: Sommet, P: Party[]): void {
  const F = fal(g), q = pied(F, S.n), min = age(g) / 60, k = S.n; g.choses = (g.choses ?? []).filter((c) => !(c.k === 'amas' && c.nom === String(k))); S.n++; fx(g, 'so-escalier', q.x, q.y, k); pluie(g, q.x, q.y, 14, 6 + Math.round(min * .9), 5 + Math.round(min * 1.4), 90); disent(g, 'coffre'); annonce(g, `palier:${S.n}`, OUVERT[k]);
  for (const p of g.players) givesLevels(g, p, 1); if (k === 1) ouvreCoffre(g, q.x, q.y + 50); for (const p of g.players) for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max * .4); }
  for (const p of P) { const n = 4 + Math.round(min * .5); for (let j = 0; j < n; j++) { const o = spawnPos(g, p, j / n * 6.283, 410); addMob(g, 'kobold', o.x, o.y); } }
}

// ---------- Papy Romane
/** Ceux qu'un joueur de la partie a déjà battus viennent donner un coup de main */
const ORDRE = ['auteur', 'barriere', 'lichen', 'garou', 'eteignoir', 'maitre'];
export const aidesDe = (g: Game): string[] => ORDRE.filter((k) => g.players.some((p) => (p.fa?.[k] ?? 0) > 0));
export function duelPapy(g: Game, S = etat(g)): void {
  if (g.lieu || g.over) return; S.ph = 'duel'; S.so = { ph: 0, t: 99, r: 0 }; ote(g, 'amas', 'brasero'); arene(g, { x: MILIEU, y: MILIEU }, 'papy', ARENE_S, S.tot ? 'Il vous a tous appelés au sommet. Il veut compter.' : 'Vous voilà sur son lit. Il est en or, et il bouge.');
  S.amis = aidesDe(g); S.na = S.amis.length; S.ami = 6; S.f = 0; S.dentT = 9; S.lave = 4; S.nl = 0;
}
/** ph : 0 il ouvre un œil, 1 le combat, 2 il se rendort */
export function areneSommet(g: Game, L: Arene): void {
  const S = etat(g);
  if (L.ph === 0) {
    if (L.t < 1.8) return; const m = addMob(g, 'papy', L.x, L.y - 24); m.hp = m.max *= 1 + .3 * S.ev / 100; m.dmg *= 1 + .12 * S.ev / 100 + (S.tot ? .08 : 0); m.born = 1.2; m.stT = 2.2; L.mob = m.id; L.ph = 1; disent(g, 'boss'); fx(g, 'demon', m.x, m.y);
    annonce(g, 'papy', S.ev > 60 ? 'Il a compté ses pièces. Il en manque beaucoup. Il est en pleine forme.' : S.ev > 20 ? 'Il a le sommeil léger, et la mémoire des chiffres.' : 'Vous n’avez presque rien touché. Il bâille encore.'); return;
  }
  if (L.ph === 1) {
    const m = g.mobs.find((q) => q.id === L.mob && q.hp > 0); if (m) { if (m.born <= 0) combat(g, S, L, m); return; }
    L.ph = 2; L.t = 0; for (const q of g.mobs) { q.hp = 0; fx(g, 'pouf', q.x, q.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0);
  } else if (L.ph === 2) { for (const p of g.players) { p.pend = 0; p.cards = null; } /* c'est gagné : plus rien à choisir, et surtout rien qui arrête le temps */ if (L.t > 6.5) end(g, 'bravo', null); }
}
const PHASES: [string, string][] = [['envol', 'Il quitte son tas d’or. Il plane sur toute la longueur de l’arène : écartez-vous de la bande rouge, et frappez quand il se pose.'], ['volcan', 'Il a trop remué. La montagne déborde. Courez là où le sol n’est pas orange.']];
function combat(g: Game, S: Sommet, L: Arene, m: Mob): void {
  const v = m.hp / m.max, f = v > ENVOL ? 0 : v > VOLCAN ? 1 : 2;
  if (f > S.f) { S.f = f; m.st = ''; m.stT = 1.8; m.n = 0; g.zones = g.zones.filter((z) => !z.foe); S.lave = 2.5; fx(g, `so-${PHASES[f - 1][0]}`, m.x, m.y); annonce(g, PHASES[f - 1][0], PHASES[f - 1][1]); }
  dentier(g, S, L, m); if (S.f === 2) coulee(g, S, L, m); aide(g, S, L, m, v);
}
const dit = (g: Game, m: Mob, l: string[]) => g.ev.push({ e: 'dit', m: m.id, t: pick(g, l) });

// ---------- son dentier
/** Il vient de cracher du feu, et pas seulement du feu */
export function crachat(g: Game, m: Mob): void {
  const S = g.som, L = g.lieu; if (!S || L?.k !== 'arene' || S.dent || S.sans > 0 || S.dentT > 0 || de(g, 'dentier').length) return; const a = Math.atan2(m.ay, m.ax) + between(g, -.5, .5), d = between(g, 190, 250); let x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; const l = Math.hypot(x - L.x, y - L.y), R = L.r - 60; if (l > R) { x = L.x + (x - L.x) / l * R; y = L.y + (y - L.y) / l * R; }
  chose(g, 'dentier', x, y); S.chu = 6; fx(g, 'so-dentier', x, y); say(g, 'Il a perdu son dentier ! Ramassez-le et courez.', 'evt'); dit(g, m, ['Mes gencives !', 'Personne ne bouge !', 'Ch’est à moi, cha !']);
}
const rend = (g: Game, S: Sommet, m: Mob, k: string): void => { const p = S.dent ? g.players[S.dent.par] : undefined; if (p) delete p.lent; S.dent = undefined; S.chu = 0; S.dentT = 13; ote(g, 'dentier'); fx(g, `so-${k}`, m.x, m.y); m.stT = Math.max(m.stT, 1.2); };
function dentier(g: Game, S: Sommet, L: Arene, m: Mob): void {
  S.dentT -= DT; if (S.sans > 0) S.sans -= DT; const c = de(g, 'dentier')[0]; if (!c) { if (S.dent) rend(g, S, m, 'remet'); return; }
  if (S.dent) {
    const p = g.players[S.dent.par]; S.dent.t -= DT; if (!p || !alive(p) || S.dent.t <= 0) { rend(g, S, m, 'remet'); dit(g, m, ['J’en avais un autre.', 'Gardez-le. J’ai le beau.']); return; }
    p.lent = .92; c.x = Math.round(p.x); c.y = Math.round(p.y); c.st = S.dent.par + 1; if (dist(p, m) < 64) { strike(g, m, (h) => dist(h, m) < 96, m.dmg * 1.5); m.swing = .3; rend(g, S, m, 'clac'); dit(g, m, ['CLAC. Merci.', 'Et on se lave les mains !']); } return;
  }
  S.chu -= DT; c.pr = Math.max(0, Math.min(1, S.chu / 6)); const p = up(g).find((q) => dist(q, c) < PRES_DENT || q.heroes.some((h) => h.dead <= 0 && dist(h, c) < 34));
  if (p) { S.dent = { par: g.players.indexOf(p), t: COURSE }; S.chu = 0; m.st = ''; g.zones = g.zones.filter((z) => z.mob !== m.id || z.k === 'coulee'); fx(g, 'so-vole', c.x, c.y, S.dent.par); dit(g, m, ['Mon dentier ! AU VOLEUR !', 'Rendez-moi mes dents, chenapan !', 'Mes quenottes !']); return; }
  if (S.chu <= 0) rend(g, S, m, 'remet');
}
/** Première étape : il ne quitte pas son tas d'or */
export const enLit = (g: Game, m: Mob): boolean => !!g.som && !g.som.f && !g.som.dent && !(g.som.sans > 0) && m.st !== 'chute' && g.lieu?.k === 'arene';
/** Ses gestes à lui, avant tout le reste. Vrai : il est occupé. */
export function papy(g: Game, m: Mob): boolean {
  const S = g.som; if (!S) return false; if (!m.st) m.aile = false;
  if (m.st === 'chute') { m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .9; } return true; }
  if (enLit(g, m)) { const L = g.lieu as Arene, x = L.x - m.x, y = L.y - 24 - m.y, l = Math.hypot(x, y); m.kx = m.ky = 0; if (l < 5) return false; const v = Math.min(l / DT, 130); m.x += x / l * v * DT; m.y += y / l * v * DT; if (Math.abs(x) > 5) m.face = x > 0 ? 1 : -1; return true; } // il retourne se coucher
  if (!S.dent && !(S.sans > 0)) return false; // sans dents, il ne crache pas : il court, ou il boude
  m.vuln = Math.max(m.vuln, .1); const p = S.dent ? g.players[S.dent.par] : g.players[m.tp ?? 0]; if (!p) return true; const dx = p.x - m.x, dy = p.y - m.y, l = Math.hypot(dx, dy) || 1, v = S.dent ? speedOf(p) * 1.06 : 46 * ALLURE; if (l > 40) { m.x += dx / l * v * DT; m.y += dy / l * v * DT; } if (Math.abs(dx) > 5) m.face = dx > 0 ? 1 : -1; return true;
}

// ---------- la montagne déborde
/** Secondes d'annonce, puis secondes où ça brûle */
export const PREVIENT_LAVE = 2.6, COULE = 2.8;
function coulee(g: Game, S: Sommet, L: Arene, m: Mob): void {
  S.lave -= DT; if (S.lave > 0) return; S.lave = m.hp < m.max * .15 ? 9.5 : 12; const a0 = rand(g) * 6.283, l = S.nl++ % 2 ? [0, 1, 3] : [0, 2, 4]; for (const i of l) zone(g, { k: 'coulee', x: L.x, y: L.y, r: L.r, w: Math.PI / 6, a: a0 + i * Math.PI / 3, dur: PREVIENT_LAVE + COULE, every: .5, dmg: m.dmg * .26, foe: true, mob: m.id }); fx(g, 'so-coulee', L.x, L.y); // une fois en étoile, une fois surtout d'un côté
}
export function zoneSommet(g: Game, z: Zone): boolean {
  if (z.k !== 'coulee') return false; if (z.t < PREVIENT_LAVE) return true; z.next -= DT; if (z.next > 0) return true; z.next = z.every;
  g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead > 0) return; const a = Math.atan2(h.y - z.y, h.x - z.x) - z.a; if (Math.hypot(h.x - z.x, h.y - z.y) > 34 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < z.w - .02) hurtHero(g, i, h, z.dmg, 'papy'); })); return true;
}

// ---------- les anciens
const trebuche = (g: Game, m: Mob, t: number) => { g.zones = g.zones.filter((z) => !z.foe); m.st = 'chute'; m.stT = t; m.kx = m.ky = 0; fx(g, 'so-trebuche', m.x, m.y); };
const AIDES: Record<string, [string, (g: Game, S: Sommet, m: Mob) => void]> = {
  auteur: ['L’Auteur écrit une phrase : « Le dragon trébucha. » Elle est très bien, cette phrase.', (g, _S, m) => trebuche(g, m, 4.4)],
  barriere: ['Dame Coquille klaxonne. Dame Barrière a levé la barrière, et toute l’équipe est soignée.', (g, _S, m) => { trebuche(g, m, 2.4); for (const p of g.players) for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max * .45); } }],
  lichen: ['Arthrose gèle tout ce qui coule. Il s’est levé exprès, et il le fait savoir.', (g, S, m) => { trebuche(g, m, 3.4); S.lave = 13; }],
  garou: ['Jean-Loup a vu quelque chose à rapporter. Il est parti avec le dentier.', (g, S, m) => { trebuche(g, m, .5); S.sans = 7; dit(g, m, ['Mon dentier ! Ici ! Au pied !', 'Vilain chien !']); }],
  eteignoir: ['L’Éteignoir a vu toutes ces flammes. Il a soufflé. Il a fait le compte.', (g, S, m) => { trebuche(g, m, 3); S.lave = 13; m.nu = 8; }],
  maitre: ['Le Maître du Donjon lance le dé pour vous. Vingt. Il est aussi surpris que vous.', (g, _S, m) => { trebuche(g, m, 2.4); hurtMob(g, m, m.max * .05, -1, { fin: true }); fx(g, 'so-vingt', m.x, m.y); }],
};
/** Chacun vient une fois, à tour de rôle, tout au long du combat */
function aide(g: Game, S: Sommet, L: Arene, m: Mob, v: number): void {
  S.ami -= DT; if (S.ami < 2.2 && de(g, 'ancien').length) ote(g, 'ancien'); if (!S.amis.length || S.ami > 0 || S.dent || S.sans > 0 || m.st || de(g, 'dentier').length) return; if (v > 1 - (S.na - S.amis.length + 1) / (S.na + 1)) return;
  const k = S.amis.shift()!, c = m.x > L.x ? -1 : 1; S.ami = 6; chose(g, 'ancien', L.x + c * (L.r - 96), L.y - 40, { nom: k, st: c < 0 ? 1 : 0 }); fx(g, 'so-ancien', L.x + c * (L.r - 96), L.y - 40, ORDRE.indexOf(k)); AIDES[k][1](g, S, m); annonce(g, `ancien:${k}`, AIDES[k][0]);
}

// ---------- la fin
export function papyBattu(g: Game, m: Mob): void {
  const S = etat(g), min = age(g) / 60; S.ph = 'fete'; for (const p of g.players) delete p.lent; ote(g, 'dentier', 'ancien'); g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max); } }
  annonce(g, 'rendort', 'Papy Romane bâille, se retourne, et se rendort. Vous avez gagné. Pour de vrai, cette fois.'); fx(g, 'gagne', m.x, m.y); fx(g, 'so-rendort', m.x, m.y);
  pluie(g, m.x, m.y + 50, 34, 8 + Math.round(min * 1.4), 6 + Math.round(min), 160); for (const r of [2, 2, 1] as const) offre(g, () => ({ ...rollItem(g, 0), r })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Boutons d'essai */
export function essaiSommet(g: Game, k: 'palier' | 'ronfle' | 'or' | 'reveil' | 'papy' | 'phase' | 'dentier' | 'ancien' | 'bravo'): void {
  if (!enSommet(g)) return; const S = etat(g), F = fal(g), m = g.mobs.find((q) => q.k === 'papy' && q.hp > 0), L = g.lieu;
  if (L) { if (L.k !== 'arene' || !m) return; if (k === 'phase' && S.f < 2) m.hp = m.max * (S.f ? VOLCAN : ENVOL) - 1; else if (k === 'dentier') { S.dentT = 0; m.ax = 1; m.ay = 0; crachat(g, m); } else if (k === 'ancien') { S.amis = S.amis.length ? S.amis : [...ORDRE]; S.na = 40; S.ami = 0; m.st = ''; aide(g, S, L, m, 0); } else if (k === 'bravo') { m.born = 0; hurtMob(g, m, m.hp + 1e6, 0, { fin: true }); } return; }
  if (k === 'ronfle') { S.so = { ph: 0, t: 0, r: 0 }; return; } if (k === 'or') { bruit(g, S, 20); return; } if (k === 'reveil') { S.ev = 99; bruit(g, S, 1); return; } if (k === 'papy') { duelPapy(g, S); return; }
  if (k === 'palier' && S.ph === 'monte' && S.n < 4) { S.att = 0; if (S.garde) for (const q of g.mobs) if (q.id === S.garde) q.hp = 0; ouvre(g, S, up(g)); for (const p of g.players) { const q = surCercle(F.esc[S.n - 1], PAROIS[S.n - 1] - 90), dx = q.x - p.x, dy = q.y - p.y; p.x = q.x; p.y = q.y; p.et = S.n; for (const h of p.heroes) { h.x += dx; h.y += dy; } } }
}
/** Pour l'instantané. p : étape. n : escaliers ouverts. e : réveil, sur 100. s : ronflement (étape, secondes, rayon du feu). t : or déjà pris. a : chaque équipe est-elle cachée ? f : phase du combat. d : qui court avec le dentier, et secondes ; b : il n'a plus ses dents */
export interface SommetSnap { /** Secondes avant qu'il se retourne */ q: number; p: number; n: number; e: number; s: [number, number, number]; t: number[]; a: number[]; f: number; d?: [number, number]; b?: 1 }
const ETAPES = ['monte', 'reveil', 'duel', 'fete'];
export const sommetSnap = (g: Game): SommetSnap | null => { if (!enSommet(g) || estDonjon(g.lieu)) return null; const S = g.som; if (!S) return { q: 0, p: 0, n: 0, e: 0, s: [0, 18, 0], t: [0, 0, 0], a: g.players.map(() => 0), f: 0 }; const F = fal(g); return { q: Math.max(0, Math.ceil(S.att)), p: ETAPES.indexOf(S.ph), n: S.n, e: Math.round(S.ev), s: [S.so.ph, Math.round(Math.max(0, S.so.t) * 10) / 10, Math.round(S.so.r)], t: S.pris, a: g.players.map((p) => S.so.ph && derriere(F, p) ? 1 : 0), f: S.f, ...(S.dent ? { d: [S.dent.par, Math.ceil(S.dent.t)] as [number, number] } : {}), ...(S.dent || S.sans > 0 || (S.chu > 0) ? { b: 1 as const } : {}) }; };

// ---------- où aller : pour la flèche du joueur, et pour les robots
/** Ce qu'il faut rejoindre maintenant, et pourquoi. Rien : on se bat. */
export function cibleSommet(g: Game, pi: number): { x: number; y: number; k: 'cache' | 'attend' | 'amas' | 'brasero' | 'garde' | 'sommet' | 'dentier' } | null {
  const S = g.som, p = g.players[pi]; if (!S || !p || estDonjon(g.lieu)) return null; if (g.lieu) { const c = de(g, 'dentier')[0]; return c && !S.dent ? { x: c.x, y: c.y, k: 'dentier' } : null; }
  const F = fal(g), proche = (l: { x: number; y: number }[]) => [...l].sort((a, b) => dist(a, p) - dist(b, p))[0]; if (S.ph !== 'monte') return null;
  if (S.so.ph && S.so.r < Math.hypot(p.x - MILIEU, p.y - MILIEU)) { const c = cachette(F, p); return { x: c.x, y: c.y, k: 'cache' }; }
  if (S.att > 0) { const c = cachette(F, p); return { x: c.x, y: c.y, k: 'attend' }; }
  if (S.n === 0 || S.n === 3) { const c = de(g, 'amas').find((q) => q.nom === String(S.n)); return c ? { x: c.x, y: c.y, k: 'amas' } : null; }
  if (S.n === 1) { const c = proche(de(g, 'brasero').filter((q) => !q.st)); if (c) return { x: c.x, y: c.y, k: 'brasero' }; const d = cachette(F, p); return { x: d.x, y: d.y, k: 'attend' }; }
  if (S.n === 2) { const m = g.mobs.find((q) => q.id === S.garde && q.hp > 0), c = m ?? (S.bruits ? cachette(F, p) : pied(F, 2)); return { x: c.x, y: c.y, k: m || !S.bruits ? 'garde' : 'attend' }; }
  return { x: MILIEU, y: MILIEU, k: 'sommet' };
}
/** Le prochain pas vers cette cible, en suivant la terrasse et les escaliers. Pour les robots : null s'il n'y a qu'à se battre. */
export function pasSommet(g: Game, pi: number): { x: number; y: number; vite: boolean; pres: number } | null {
  const S = g.som, p = g.players[pi]; if (!S || !p || estDonjon(g.lieu)) return null;
  if (g.lieu) {
    const L = g.lieu, m = g.mobs.find((q) => q.k === 'papy' && q.hp > 0); if (!m) return null; if (S.dent?.par === pi) { const a = Math.atan2(p.y - L.y, p.x - L.x) + .55 * (Math.sin(Math.atan2(p.y - L.y, p.x - L.x) - Math.atan2(m.y - L.y, m.x - L.x)) >= 0 ? 1 : -1); return { x: L.x + Math.cos(a) * L.r * .74, y: L.y + Math.sin(a) * L.r * .74, vite: true, pres: 0 }; }
    const z = g.zones.filter((q) => q.k === 'coulee'); if (z.length) { const a = Math.atan2(p.y - L.y, p.x - L.x), r = Math.max(120, Math.min(L.r * .72, dist(p, L))), sur = (b: number) => z.every((q) => Math.abs(Math.atan2(Math.sin(b - q.a), Math.cos(b - q.a))) > q.w + .16); if (!sur(a)) for (let i = 1; i < 32; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .13; if (sur(b)) return { x: L.x + Math.cos(b) * r, y: L.y + Math.sin(b) * r, vite: true, pres: 12 }; } }
    const c = cibleSommet(g, pi); return c && dist(c, p) < 330 ? { x: c.x, y: c.y, vite: true, pres: 0 } : null;
  }
  const c = cibleSommet(g, pi); if (!c || c.k === 'attend') return null; if (c.k === 'amas' && (g.choses ?? []).some((q) => q.k === 'amas' && q.nom === String(S.n) && q.st < FONTE)) return null; const w = c.k === 'cache' ? c : boussole(fal(g), p, c); return { x: w.x, y: w.y, vite: c.k === 'cache', pres: c.k === 'cache' ? 14 : w.x === c.x && w.y === c.y ? c.k === 'garde' ? 190 : c.k === 'sommet' ? 0 : 50 : 0 };
}
