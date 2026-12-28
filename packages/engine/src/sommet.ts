// La montagne du Dragon : on grimpe quatre terrasses pendant qu'un très vieux dragon ronfle au sommet. Plus on prend d'or, moins il dort. À la fin, il se rendort, et c'est la seule vraie victoire du jeu.
import { ALLURE, MOBS, type MobId } from './data';
import { DT, addMob, alive, dist, end, givesLevels, healHero, hurtHero, hurtMob, openChest, paie, rollItem, spawnPos, speedOf, strike, worldOf, zone, type Game, type Mob, type Party, type Zone } from './game';
import { age, annonce, arene, chose, fx, offre, pluie, say, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { estDonjon } from './donjon';
import { ESCALIER, MILIEU, PAROIS, derriere, etageDe, paroi, pied, surCercle, type Falaises } from './falaises';
import { disent } from './repliques';
import { tresor } from './renfort';
import { regionDe } from './regions';
import { between, pick, rand } from './rng';

/** Distance pour pousser un éboulement, pour un brasero, pour ramasser de l'or et un dentier */
export const PRES_AMAS = 112, PRES_BRAS = 78, PRES_TAS = 42, PRES_DENT = 56;
/** Secondes pour dégager le premier escalier, le dernier, et pour ôter un couvercle */
export const DEGAGE = 5, DEGAGE4 = 7, COUVERCLE = 1.3;
/** Ce qu'un tas d'or le réveille, sur 100, et ce que le dernier éboulement le réveille chaque seconde */
export const BRUIT_TAS = 3.4, BRUIT_AMAS = 1.6;
/** Il inspire, puis la vague de feu descend (pixels par seconde). Part de vie qu'elle prend à qui n'est pas caché. */
export const INSPIRE = 3.6, VAGUE = 950, BRULE = .24;
/** À cette heure-là, il se réveille tout seul. Rayon de son arène. */
export const SEUL_S = 900, ARENE_S = 400;
/** Part de vie où il s'envole, puis où le volcan déborde. Secondes où l'on peut courir avec son dentier. */
export const ENVOL = .68, VOLCAN = .34, COURSE = 9;
/** Un grand boss sur cette liste, trois fois : la montagne s'ouvre. Et chacun vient aider une fois. */
export const GARDIENS: MobId[] = ['lichen', 'garou', 'barriere', 'auteur', 'eteignoir'];
export const enSommet = (g: Game): boolean => regionDe(g.seed) === 'sommet';

/** ph : on monte, il se réveille, le combat, c'est fini. n : escaliers ouverts. ev : à quel point il est réveillé, sur 100. so : son ronflement (0 calme, 1 il inspire, 2 le feu descend ; secondes ; rayon du feu). pris : l'or déjà ramassé, un bit par tas. f : phase du combat. */
export interface Sommet { ph: 'monte' | 'reveil' | 'duel' | 'fete'; n: number; ev: number; so: { ph: 0 | 1 | 2; t: number; r: number }; pris: number[]; t: number; mot: number; garde?: number; seul?: boolean; tot?: boolean; f: number; /** Qui court avec le dentier, et secondes qui restent ; dentier par terre : secondes ; prochaine fois qu'il peut le perdre */ dent?: { par: number; t: number }; chu: number; dentT: number; /** Prochaine coulée, et combien il y en a eu */ lave: number; nl: number; /** Ceux qui viendront aider, combien ils étaient, et répit entre deux */ amis: string[]; na: number; ami: number; /** Le grand loup est parti avec le dentier, en secondes */ sans: number }
const de = (g: Game, k: Chose['k']): Chose[] => (g.choses ?? []).filter((c) => c.k === k), ote = (g: Game, ...k: Chose['k'][]): void => { g.choses = (g.choses ?? []).filter((c) => !k.includes(c.k)); };
const fal = (g: Game): Falaises => worldOf(g.seed).fal!;
const dort = (S: Sommet) => 27 - S.ev * .1;
function etat(g: Game): Sommet {
  if (g.som) return g.som; const F = fal(g), a = pied(F, 0), b = pied(F, 3); chose(g, 'amas', a.x, a.y, { nom: '0' }); F.bras.forEach((q, i) => chose(g, 'brasero', q.x, q.y, { nom: String(i) })); chose(g, 'amas', b.x, b.y, { nom: '3' });
  return g.som = { ph: 'monte', n: 0, ev: 0, so: { ph: 0, t: 24, r: 0 }, pris: [0, 0, 0], t: 0, mot: 0, f: 0, chu: 0, dentT: 0, lave: 0, nl: 0, amis: [], na: 0, ami: 0, sans: 0 };
}
/** Monstres visés, en multiple : la terrasse est étroite */
export const fouleS = (g: Game): number => !g.som ? 1 : g.som.ph === 'monte' ? .82 : .5;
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
  if (S.ph === 'fete') return; if (S.ph === 'reveil') { S.t -= DT; if (S.t <= 0) duelPapy(g, S); return; }
  ronfle(g, S, P); ramasse(g, S, P); if (S.ph !== 'monte') return;
  if (age(g) >= SEUL_S && !S.seul) { S.seul = true; reveille(g, S, 'Il est l’heure de sa tisane. Papy Romane se lève tout seul.'); return; }
  epreuve(g, S, P); if (S.n >= 4 && P.some((p) => Math.hypot(p.x - MILIEU, p.y - MILIEU) < 300)) duelPapy(g, S);
}
function reveille(g: Game, S: Sommet, mot: string): void { S.ph = 'reveil'; S.t = 4; S.tot = S.n < 4; S.so = { ph: 0, t: 99, r: 0 }; fx(g, 'reveil', MILIEU, MILIEU); annonce(g, 'reveil', mot); }

// ---------- il ronfle
function ronfle(g: Game, S: Sommet, P: Party[]): void {
  const s = S.so, F = fal(g); s.t -= DT;
  if (s.ph === 0) { if (s.t > 0) return; s.ph = 1; s.t = INSPIRE; fx(g, 'inspire', MILIEU, MILIEU); if (S.mot < 2) { S.mot = 2; annonce(g, 'ronfle', 'Il inspire. Cachez-vous derrière un gros rocher, du côté de la vallée. Quand il souffle, tout brûle.'); } else say(g, pick(g, ['Il inspire ! Derrière un rocher !', 'Attention, ça va ronfler !', 'Le sommet aspire les nuages. Cachez-vous.']), 'boss'); return; }
  if (s.ph === 1) { for (const p of P) if (derriere(F, p)) p.serre = Math.max(p.serre ?? 0, .3); if (s.t <= 0) { s.ph = 2; s.r = PAROIS[3] - 60; fx(g, 'ronfle', MILIEU, MILIEU); } return; }
  const r0 = s.r; s.r += VAGUE * DT; const passe = (o: { x: number; y: number }) => { const d = Math.hypot(o.x - MILIEU, o.y - MILIEU); return d > r0 && d <= s.r; };
  for (const p of P) if (passe(p)) { const pi = g.players.indexOf(p); if (derriere(F, p)) { fx(g, 'cache', p.x, p.y, pi); continue; } fx(g, 'grille', p.x, p.y, pi); for (const h of p.heroes) if (h.dead <= 0) hurtHero(g, pi, h, h.max * BRULE, 'papy'); zone(g, { k: 'flammes', x: p.x, y: p.y, r: 62, dur: 2, every: .5, dmg: 4 + age(g) / 60, foe: true, mob: -1 }); }
  for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && !MOBS[m.k].boss && passe(m) && !derriere(F, m)) { hurtMob(g, m, m.max * .34, -1, { fin: true }); m.stun = Math.max(m.stun, .5); }
  for (const c of de(g, 'brasero')) if (c.st === 1 && passe(c)) { c.st = 2; c.pr = 0; fx(g, 'brasero', c.x, c.y, de(g, 'brasero').filter((q) => q.st === 2).length); }
  if (s.r > 2900) { s.ph = 0; s.r = 0; s.t = dort(S); }
}

// ---------- l'or qui réveille
const BRUITS: [number, string][] = [[25, 'Il a reniflé. Il rêve qu’on lui prend quelque chose.'], [50, 'Il compte ses pièces en dormant. Il recommence depuis le début.'], [75, 'Une paupière s’est ouverte. Une seule. Elle vous cherche.']];
export function bruit(g: Game, S: Sommet, v: number): void {
  const a = S.ev; S.ev = Math.min(100, S.ev + v); for (const [n, t] of BRUITS) if (a < n && S.ev >= n) { say(g, t, 'boss'); fx(g, 'grogne', MILIEU, MILIEU, n); }
  if (S.ev >= 100 && S.ph === 'monte') reveille(g, S, 'Trop d’or, trop de bruit : Papy Romane est réveillé. Et il a compté.');
}
function ramasse(g: Game, S: Sommet, P: Party[]): void {
  fal(g).tas.forEach((q, i) => {
    if (S.ph !== 'monte' || pris(S, i)) return; const p = P.find((o) => (o.x - q.x) ** 2 + (o.y - q.y) ** 2 < PRES_TAS * PRES_TAS); if (!p) return; S.pris[i >> 5] |= 1 << (i & 31); fx(g, 'tas', q.x, q.y, g.players.indexOf(p));
    for (const o of g.players) { const or = paie(g, 10 + age(g) / 60 * 1.6); o.gold += or; compte(g, o, 'or', or); tresor(g, o, or); } bruit(g, S, BRUIT_TAS);
  });
}

// ---------- les quatre terrasses
const OUVERT = [
  'L’escalier est dégagé. Sur la terrasse suivante, trois braseros sont couverts : ôtez les couvercles, et laissez-le ronfler dessus.',
  'Les trois braseros brûlent, la porte s’ouvre. Quelqu’un d’autre cherche son or, là-haut. Quelqu’un de la famille.',
  'Dragobert rentre chez sa mère. Plus qu’une terrasse, et elle est pavée d’or. Marchez doucement.',
  'Le dernier escalier. Il ronfle juste au-dessus. Soignez-vous, puis montez.',
];
function epreuve(g: Game, S: Sommet, P: Party[]): void {
  if (S.n === 0 || S.n === 3) {
    const c = de(g, 'amas').find((q) => q.nom === String(S.n)); if (!c) return ouvre(g, S, P); const la = P.filter((p) => dist(p, c) < PRES_AMAS).length;
    if (la && !c.st && c.pr < .05) { const p = P.find((q) => dist(q, c) < PRES_AMAS)!; for (let j = 0; j < 4 + g.players.length * 2; j++) { const q = spawnPos(g, p, j * 1.1, 330); addMob(g, 'piecette', q.x, q.y); } if (S.n === 3) say(g, 'Doucement ! Chaque pièce qui roule le réveille un peu.', 'boss'); }
    c.st = la ? 1 : 0; c.pr = Math.max(0, Math.min(1, c.pr + (la ? DT / (S.n ? DEGAGE4 : DEGAGE) * (1 + (la - 1) * .35) : -DT / 14))); if (la && S.n) bruit(g, S, BRUIT_AMAS * DT); if (S.ph === 'monte' && c.pr >= 1) ouvre(g, S, P); return;
  }
  if (S.n === 1) {
    const l = de(g, 'brasero'); for (const c of l) { if (c.st) continue; const la = P.some((p) => dist(p, c) < PRES_BRAS); c.pr = Math.max(0, Math.min(1, c.pr + (la ? DT / COUVERCLE : -DT / 3))); if (c.pr < 1) continue; c.st = 1; c.pr = 0; fx(g, 'couvercle', c.x, c.y); const reste = l.filter((q) => !q.st).length; say(g, reste ? `Encore ${reste} ${reste > 1 ? 'couvercles' : 'couvercle'}. Il les allumera en ronflant.` : 'Tout est ouvert. Cachez-vous, et attendez qu’il ronfle.', 'evt'); if (!reste && S.so.ph === 0) S.so.t = Math.min(S.so.t, 3); }
    if (l.length && l.every((c) => c.st === 2)) ouvre(g, S, P); return;
  }
  if (S.n !== 2) return;
  if (!S.garde) { if (!P.some((p) => p.et === 2)) return; const q = pied(fal(g), 2), m = addMob(g, 'dragon', q.x, q.y); S.garde = m.id; g.bossT = Math.max(g.bossT, 90); annonce(g, 'dragobert', 'Dragobert a enfin retrouvé la montagne de son grand-père. Il est venu pour l’héritage. Il est un peu en avance.'); disent(g, 'boss'); return; }
  if (!g.mobs.some((m) => m.id === S.garde && m.hp > 0)) ouvre(g, S, P);
}
function ouvre(g: Game, S: Sommet, P: Party[]): void {
  const F = fal(g), q = pied(F, S.n), min = age(g) / 60, k = S.n; g.choses = (g.choses ?? []).filter((c) => !(c.k === 'amas' && c.nom === String(k))); S.n++; fx(g, 'escalier', q.x, q.y, k); pluie(g, q.x, q.y, 14, 6 + Math.round(min * .9), 5 + Math.round(min * 1.4), 90); disent(g, 'coffre'); annonce(g, `palier:${S.n}`, OUVERT[k]);
  if (k === 1) openChest(g); if (k === 2 || k === 3) for (const p of g.players) for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max * .4); }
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
  } else if (L.ph === 2 && L.t > 6.5) end(g, 'bravo', null);
}
const PHASES: [string, string][] = [['envol', 'Il quitte son tas d’or. Il plane sur toute la longueur de l’arène : écartez-vous de la bande rouge, et frappez quand il se pose.'], ['volcan', 'Il a trop remué. La montagne déborde. Courez là où le sol n’est pas orange.']];
function combat(g: Game, S: Sommet, L: Arene, m: Mob): void {
  const v = m.hp / m.max, f = v > ENVOL ? 0 : v > VOLCAN ? 1 : 2;
  if (f > S.f) { S.f = f; m.st = ''; m.stT = 1.8; m.n = 0; g.zones = g.zones.filter((z) => !z.foe); S.lave = 2.5; fx(g, PHASES[f - 1][0], m.x, m.y); annonce(g, PHASES[f - 1][0], PHASES[f - 1][1]); }
  if (!S.f && !S.dent && !(S.sans > 0)) { m.x = L.x; m.y = L.y - 24; } // tant qu'il peut, il reste couché dessus
  dentier(g, S, L, m); if (S.f === 2) coulee(g, S, L, m); aide(g, S, L, m, v);
}
const dit = (g: Game, m: Mob, l: string[]) => g.ev.push({ e: 'dit', m: m.id, t: pick(g, l) });

// ---------- son dentier
/** Il vient de cracher du feu, et pas seulement du feu */
export function crachat(g: Game, m: Mob): void {
  const S = g.som, L = g.lieu; if (!S || L?.k !== 'arene' || S.dent || S.sans > 0 || S.dentT > 0 || de(g, 'dentier').length) return; const a = Math.atan2(m.ay, m.ax) + between(g, -.5, .5), d = between(g, 190, 250); let x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; const l = Math.hypot(x - L.x, y - L.y), R = L.r - 60; if (l > R) { x = L.x + (x - L.x) / l * R; y = L.y + (y - L.y) / l * R; }
  chose(g, 'dentier', x, y); S.chu = 6; fx(g, 'dentier', x, y); say(g, 'Il a perdu son dentier ! Ramassez-le et courez.', 'evt'); dit(g, m, ['Mes gencives !', 'Personne ne bouge !', 'Ch’est à moi, cha !']);
}
const rend = (g: Game, S: Sommet, m: Mob, k: string): void => { const p = S.dent ? g.players[S.dent.par] : undefined; if (p) delete p.lent; S.dent = undefined; S.chu = 0; S.dentT = 13; ote(g, 'dentier'); fx(g, k, m.x, m.y); m.stT = Math.max(m.stT, 1.2); };
function dentier(g: Game, S: Sommet, L: Arene, m: Mob): void {
  S.dentT -= DT; if (S.sans > 0) S.sans -= DT; const c = de(g, 'dentier')[0]; if (!c) { if (S.dent) rend(g, S, m, 'remet'); return; }
  if (S.dent) {
    const p = g.players[S.dent.par]; S.dent.t -= DT; if (!p || !alive(p) || S.dent.t <= 0) { rend(g, S, m, 'remet'); dit(g, m, ['J’en avais un autre.', 'Gardez-le. J’ai le beau.']); return; }
    p.lent = .92; c.x = Math.round(p.x); c.y = Math.round(p.y); c.st = S.dent.par + 1; if (dist(p, m) < 64) { strike(g, m, (h) => dist(h, m) < 96, m.dmg * 1.5); m.swing = .3; rend(g, S, m, 'clac'); dit(g, m, ['CLAC. Merci.', 'Et on se lave les mains !']); } return;
  }
  S.chu -= DT; c.pr = Math.max(0, Math.min(1, S.chu / 6)); const p = up(g).find((q) => dist(q, c) < PRES_DENT || q.heroes.some((h) => h.dead <= 0 && dist(h, c) < 34));
  if (p) { S.dent = { par: g.players.indexOf(p), t: COURSE }; S.chu = 0; m.st = ''; g.zones = g.zones.filter((z) => z.mob !== m.id || z.k === 'coulee'); fx(g, 'vole', c.x, c.y, S.dent.par); dit(g, m, ['Mon dentier ! AU VOLEUR !', 'Rendez-moi mes dents, chenapan !', 'Mes quenottes !']); return; }
  if (S.chu <= 0) rend(g, S, m, 'remet');
}
/** Ses gestes à lui, avant tout le reste. Vrai : il est occupé. */
export function papy(g: Game, m: Mob): boolean {
  const S = g.som; if (!S) return false;
  if (m.st === 'chute') { m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .9; } return true; }
  if (!S.dent && !(S.sans > 0)) return false; // sans dents, il ne crache pas : il court, ou il boude
  m.vuln = Math.max(m.vuln, .1); const p = S.dent ? g.players[S.dent.par] : g.players[m.tp ?? 0]; if (!p) return true; const dx = p.x - m.x, dy = p.y - m.y, l = Math.hypot(dx, dy) || 1, v = S.dent ? speedOf(p) * 1.06 : 46 * ALLURE; if (l > 40) { m.x += dx / l * v * DT; m.y += dy / l * v * DT; } if (Math.abs(dx) > 5) m.face = dx > 0 ? 1 : -1; return true;
}

// ---------- la montagne déborde
/** Secondes d'annonce, puis secondes où ça brûle */
export const PREVIENT_LAVE = 2.4, COULE = 3.2;
function coulee(g: Game, S: Sommet, L: Arene, m: Mob): void {
  S.lave -= DT; if (S.lave > 0) return; S.lave = m.hp < m.max * .15 ? 8 : 10; const a0 = rand(g) * 6.283, l = S.nl++ % 2 ? [0, 1, 2] : [0, 2, 4]; for (const i of l) zone(g, { k: 'coulee', x: L.x, y: L.y, r: L.r, w: Math.PI / 6, a: a0 + i * Math.PI / 3, dur: PREVIENT_LAVE + COULE, every: .5, dmg: m.dmg * .42, foe: true, mob: m.id }); fx(g, 'coulee', L.x, L.y); // une fois en étoile, une fois d'un seul côté
}
export function zoneSommet(g: Game, z: Zone): boolean {
  if (z.k !== 'coulee') return false; if (z.t < PREVIENT_LAVE) return true; z.next -= DT; if (z.next > 0) return true; z.next = z.every;
  g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead > 0) return; const a = Math.atan2(h.y - z.y, h.x - z.x) - z.a; if (Math.hypot(h.x - z.x, h.y - z.y) > 34 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < z.w - .02) hurtHero(g, i, h, z.dmg, 'papy'); })); return true;
}

// ---------- les anciens
const trebuche = (g: Game, m: Mob, t: number) => { g.zones = g.zones.filter((z) => !z.foe); m.st = 'chute'; m.stT = t; m.kx = m.ky = 0; fx(g, 'trebuche', m.x, m.y); };
const AIDES: Record<string, [string, (g: Game, S: Sommet, m: Mob) => void]> = {
  auteur: ['L’Auteur écrit une phrase : « Le dragon trébucha. » Elle est très bien, cette phrase.', (g, _S, m) => trebuche(g, m, 4.4)],
  barriere: ['Dame Coquille klaxonne. Dame Barrière a levé la barrière, et toute l’équipe est soignée.', (g, _S, m) => { trebuche(g, m, 2.4); for (const p of g.players) for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max * .45); } }],
  lichen: ['Arthrose gèle tout ce qui coule. Il s’est levé exprès, et il le fait savoir.', (g, S, m) => { trebuche(g, m, 3.4); S.lave = 13; }],
  garou: ['Jean-Loup a vu quelque chose à rapporter. Il est parti avec le dentier.', (g, S, m) => { trebuche(g, m, .5); S.sans = 7; dit(g, m, ['Mon dentier ! Ici ! Au pied !', 'Vilain chien !']); }],
  eteignoir: ['L’Éteignoir a vu toutes ces flammes. Il a soufflé. Il a fait le compte.', (g, S, m) => { trebuche(g, m, 3); S.lave = 13; m.nu = 8; }],
  maitre: ['Le Maître du Donjon lance le dé pour vous. Vingt. Il est aussi surpris que vous.', (g, _S, m) => { trebuche(g, m, 2.4); hurtMob(g, m, m.max * .05, -1, { fin: true }); fx(g, 'vingt', m.x, m.y); }],
};
/** Chacun vient une fois, à tour de rôle, tout au long du combat */
function aide(g: Game, S: Sommet, L: Arene, m: Mob, v: number): void {
  S.ami -= DT; if (S.ami < 2.2 && de(g, 'ancien').length) ote(g, 'ancien'); if (!S.amis.length || S.ami > 0 || S.dent || S.sans > 0 || m.st || de(g, 'dentier').length) return; if (v > 1 - (S.na - S.amis.length + 1) / (S.na + 1)) return;
  const k = S.amis.shift()!, c = m.x > L.x ? -1 : 1; S.ami = 6; chose(g, 'ancien', L.x + c * (L.r - 96), L.y - 40, { nom: k, st: c < 0 ? 1 : 0 }); fx(g, 'ancien', L.x + c * (L.r - 96), L.y - 40, ORDRE.indexOf(k)); AIDES[k][1](g, S, m); annonce(g, `ancien:${k}`, AIDES[k][0]);
}

// ---------- la fin
export function papyBattu(g: Game, m: Mob): void {
  const S = etat(g), min = age(g) / 60; S.ph = 'fete'; for (const p of g.players) delete p.lent; ote(g, 'dentier', 'ancien'); g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 3); for (const h of p.heroes) { if (h.dead > 0) h.dead = Math.min(h.dead, .1); else healHero(g, h, h.max); } }
  annonce(g, 'rendort', 'Papy Romane bâille, se retourne, et se rendort. Vous avez gagné. Pour de vrai, cette fois.'); fx(g, 'gagne', m.x, m.y); fx(g, 'rendort', m.x, m.y);
  pluie(g, m.x, m.y + 50, 34, 8 + Math.round(min * 1.4), 6 + Math.round(min), 160); for (const r of [2, 2, 1] as const) offre(g, () => ({ ...rollItem(g, 0), r })); openChest(g); disent(g, 'victoire');
}
/** Boutons d'essai */
export function essaiSommet(g: Game, k: 'palier' | 'ronfle' | 'or' | 'reveil' | 'papy' | 'phase' | 'dentier' | 'ancien' | 'bravo'): void {
  if (!enSommet(g)) return; const S = etat(g), F = fal(g), m = g.mobs.find((q) => q.k === 'papy' && q.hp > 0), L = g.lieu;
  if (L) { if (L.k !== 'arene' || !m) return; if (k === 'phase' && S.f < 2) m.hp = m.max * (S.f ? VOLCAN : ENVOL) - 1; else if (k === 'dentier') { S.dentT = 0; m.ax = 1; m.ay = 0; crachat(g, m); } else if (k === 'ancien') { S.amis = S.amis.length ? S.amis : [...ORDRE]; S.na = 40; S.ami = 0; m.st = ''; aide(g, S, L, m, 0); } else if (k === 'bravo') { m.born = 0; hurtMob(g, m, m.hp + 1e6, 0, { fin: true }); } return; }
  if (k === 'ronfle') { S.so = { ph: 0, t: 0, r: 0 }; return; } if (k === 'or') { bruit(g, S, 20); return; } if (k === 'reveil') { S.ev = 99; bruit(g, S, 1); return; } if (k === 'papy') { duelPapy(g, S); return; }
  if (k === 'palier' && S.ph === 'monte' && S.n < 4) { if (S.garde) for (const q of g.mobs) if (q.id === S.garde) q.hp = 0; ouvre(g, S, up(g)); for (const p of g.players) { const q = surCercle(F.esc[S.n - 1], PAROIS[S.n - 1] - 90), dx = q.x - p.x, dy = q.y - p.y; p.x = q.x; p.y = q.y; p.et = S.n; for (const h of p.heroes) { h.x += dx; h.y += dy; } } }
}
/** Pour l'instantané. p : étape. n : escaliers ouverts. e : réveil, sur 100. s : ronflement (étape, secondes, rayon du feu). t : or déjà pris. a : chaque équipe est-elle cachée ? f : phase du combat. d : qui court avec le dentier, et secondes ; b : il n'a plus ses dents */
export interface SommetSnap { p: number; n: number; e: number; s: [number, number, number]; t: number[]; a: number[]; f: number; d?: [number, number]; b?: 1 }
const ETAPES = ['monte', 'reveil', 'duel', 'fete'];
export const sommetSnap = (g: Game): SommetSnap | null => { if (!enSommet(g) || estDonjon(g.lieu)) return null; const S = g.som; if (!S) return { p: 0, n: 0, e: 0, s: [0, 24, 0], t: [0, 0, 0], a: g.players.map(() => 0), f: 0 }; const F = fal(g); return { p: ETAPES.indexOf(S.ph), n: S.n, e: Math.round(S.ev), s: [S.so.ph, Math.round(Math.max(0, S.so.t) * 10) / 10, Math.round(S.so.r)], t: S.pris, a: g.players.map((p) => S.so.ph && derriere(F, p) ? 1 : 0), f: S.f, ...(S.dent ? { d: [S.dent.par, Math.ceil(S.dent.t)] as [number, number] } : {}), ...(S.dent || S.sans > 0 || (S.chu > 0) ? { b: 1 as const } : {}) }; };
export { ESCALIER };
