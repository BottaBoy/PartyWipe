// Le Grand Déménagement : Dame Coquille, un escargot géant, porte la taverne d'un bout à l'autre de la carte. Elle n'avance que le ventre plein. À trois carrefours, l'équipe choisit la route. Au bout, il y a un péage.
import { ALLURE } from './data';
import { DT, addMob, dist, givesLevels, healHero, hurtHero, inLine, ouvreCoffre, rollItem, spawnPos, strike, worldOf, zone, type Game, type Mob, type Party } from './game';
import { CHOISI, age, annonce, arene, chose, coin, fermeArene, fx, move, offre, pluie, say, tenu, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { disent } from './repliques';
import { regionDe } from './regions';
import { SIZE, type World } from './map';
import { pick, rand } from './rng';

/** Pixels par seconde, le ventre plein. Secondes de marche par salade, réserve au plus, salades portées au plus. À `SEUL_C` secondes de partie, le péage vient à elle. */
export const PAS = 13 * ALLURE, SALADE = 17, VENTRE = 60, PORTE_S = 3, SEUL_C = 960;
/** Près d'elle, on se soigne : rayon, et part de la vie rendue par seconde. Distance pour ramasser une salade, pour la donner, pour lire un panneau, et secondes qu'il y faut. */
export const ABRI_C = 210, SOIN_C = .011, PRES_SALADE = 60, PRES_ELLE = 135, PRES_PANNEAU = 62, LIRE_P = 1.4;
/** Longueur d'une chaîne, part de vie perdue par seconde et par chaîne, secondes au fond de la coquille, secondes pour choisir une route */
export const CHAINE = 158, TIRE = .013, FOND = 30, CHOIX = 30;
/** Le Jardinier : part de vie qu'enlève une poignée de sel, secondes entre deux, distance pour saler, et celle où un héros l'occupe */
export const SEL = .035, SEL_S = 2.2, SEL_R = 104, OCCUPE_J = 135, SENT_J = 950;
/** Arène du péage */
export const ARENE_C = 390;
/** Sur la route à coffres : où attendent les embuscades, et où sont les malles */
const EMBUSCADES = [.16, .54], MALLES = [.36, .8];

/** ph : en route, à un carrefour, au fond de sa coquille, au péage, arrivée. sec : morceau de route, impair pour un carrefour. br : 0 la route tranquille, 1 l'autre. d : pixels parcourus sur ce morceau. faim : secondes de marche d'avance. pv : de 0 à 1. t : secondes avant la suite. port : salades portées, équipe par équipe. per, sal : prochain percepteur, prochaine salade. fait : embuscades et malles déjà passées, un bit chacune. fonds : combien de fois elle s'est cachée. osees : routes à coffres prises */
export interface Convoi { ph: 'route' | 'choix' | 'coquille' | 'peage' | 'fete'; x: number; y: number; f: number; sec: number; br: number; d: number; faim: number; pv: number; t: number; port: number[]; per: number; sal: number; fait: number; fonds: number; osees: number; aide: number; bt: number; vo?: Voies; mot?: boolean; creux?: boolean; seul?: boolean; bav: number }
/** Les barrières de l'arène : combien, debout ou couchées, secondes avant la suite, voie sûre, passages de charrettes, et l'annonce est faite */
export interface Voies { n: number; v: boolean; t: number; sur: number; k: number; vise: boolean }
export const enConvoi = (g: Game): boolean => regionDe(g.seed) === 'convoi';

// ---------- la route
const cumuls = new WeakMap<number[], number[]>();
const cumul = (l: number[]): number[] => { let c = cumuls.get(l); if (!c) { c = [0]; for (let i = 2; i < l.length; i += 2) c.push(c[c.length - 1] + Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1])); cumuls.set(l, c); } return c; };
export const longueur = (l: number[]): number => { const c = cumul(l); return c[c.length - 1]; };
/** Le point à `d` pixels du départ de ce morceau, et la direction de la route */
export function surRoute(l: number[], d: number): { x: number; y: number; dx: number; dy: number } {
  const c = cumul(l); let i = 1; while (i < c.length - 1 && c[i] < d) i++; const k = Math.max(0, Math.min(1, (d - c[i - 1]) / (c[i] - c[i - 1] || 1))), x0 = l[i * 2 - 2], y0 = l[i * 2 - 1], x1 = l[i * 2], y1 = l[i * 2 + 1], n = Math.hypot(x1 - x0, y1 - y0) || 1;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: (x1 - x0) / n, dy: (y1 - y0) / n };
}
const morceau = (w: World, V: Convoi): number[] => V.sec % 2 ? w.route!.b[(V.sec - 1) / 2][V.br] : w.route!.t[V.sec / 2];
/** Part du chemin déjà faite, de 0 à 1 */
export const trajet = (g: Game, V: Convoi): number => V.ph === 'fete' || V.ph === 'peage' ? 1 : Math.min(1, (V.sec + V.d / longueur(morceau(worldOf(g.seed), V))) / 7);

const PAROLES = {
  creux: ['J’ai un petit creux.', 'Je n’avance plus. C’est la laitue qui manque.', 'Une salade, et je vous raconte mon mariage.', 'Mon ventre parle. Il dit « salade ».'],
  miam: ['Merci mon petit. Tu es tout maigre.', 'De mon temps, elles étaient plus vertes.', 'Sans vinaigrette, la prochaine fois. Avec, celle d’après.', 'Il y avait une limace dedans. Une cousine.'],
  marche: ['Je fonce, là. Accrochez-vous.', 'Doucement ! J’ai de la vaisselle.', 'On vient de me doubler. Une pierre, je crois.', 'C’est juste à côté. Je l’ai déjà dit ?', 'Mon neveu est roi. Il ne m’écrit jamais.'],
  chaine: ['Qu’est-ce qu’il me veut, ce monsieur ?', 'J’ai déjà payé ! En 1187 !', 'On me tire par la terrasse !'],
  fond: ['Je n’y suis pour personne.', 'C’est fermé !'], sort: ['C’est fini ? J’ai fait une sieste.', 'Quelqu’un a sonné ?'],
  choix: ['À gauche, à droite… Choisissez, je rumine.', 'Un carrefour ! Quelle aventure.'],
  sel: ['Du sel ! Et ma tension ?', 'Pas de sel ! Le médecin a dit non.', 'Ça pique ! Dites-lui que je suis végétarienne.', 'J’ai mangé UNE laitue. En 1902. Il n’a pas oublié.'],
};
/** Elle parle : une bulle au-dessus d'elle */
const dit = (g: Game, k: keyof typeof PAROLES): void => { g.ev.push({ e: 'dit', t: pick(g, PAROLES[k]), c: 1 }); };

function etat(g: Game): Convoi {
  if (g.conv) return g.conv; const w = worldOf(g.seed), q = surRoute(w.route!.t[0], 0), V: Convoi = g.conv = { ph: 'route', x: q.x, y: q.y, f: 1, sec: 0, br: 0, d: 0, faim: 14, pv: 1, t: 0, port: g.players.map(() => 0), per: 45, sal: 0, fait: 0, fonds: 0, osees: 0, aide: 0, bt: 0, bav: 16 };
  chose(g, 'coquille', V.x, V.y); for (let i = 0; i < 3; i++) salade(g, V); return V;
}
const elle = (g: Game): Chose => (g.choses ?? []).find((c) => c.k === 'coquille')!;
const ote = (g: Game, f: (c: Chose) => boolean): void => { g.choses = (g.choses ?? []).filter((c) => !f(c)); };
const salades = (g: Game): Chose[] => (g.choses ?? []).filter((c) => c.k === 'salade');
/** Une salade pousse devant elle, des deux côtés de la route */
function salade(g: Game, V: Convoi): void { const l = morceau(worldOf(g.seed), V), q = surRoute(l, V.d), c = coin(g, { x: V.x, y: V.y, dx: q.dx, dy: q.dy }, 230, 520, 55, 130); chose(g, 'salade', c.x, c.y, { nom: String(Math.floor(rand(g) * 3)) }); fx(g, 'germe', c.x, c.y); }
/** Ceux qui la tiennent */
export const chaines = (g: Game): Mob[] => g.mobs.filter((m) => m.k === 'percepteur' && m.hp > 0 && m.st === 'chaine');
/** Monstres visés, en multiple : la route tranquille l'est vraiment. Pendant qu'elle se cache, tout le monde arrive. */
export const fouleC = (g: Game): number => { const V = g.conv; return !V ? 1 : V.ph === 'coquille' ? 1.3 : V.ph === 'choix' || (V.sec % 2 && !V.br) ? .8 : 1; };

// ---------- à chaque pas, dehors
/** À l'abri de sa coquille. Dans l'arène du péage, elle soigne moins : elle regarde. */
function soigne(g: Game, V: Convoi, k = 1): void { for (const p of up(g)) if (dist(p, V) < ABRI_C) for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * SOIN_C * k * DT, true); }
export function convoiStep(g: Game): void {
  if (!enConvoi(g)) return; const V = etat(g), P = up(g), w = worldOf(g.seed), C = elle(g), min = age(g) / 60;
  if (!V.mot && g.t > 4) { V.mot = true; annonce(g, 'convoi', 'Dame Coquille porte la taverne. Apportez-lui des salades, sinon elle s’arrête. Près d’elle, l’équipe se soigne.'); }
  if (V.ph !== 'coquille') soigne(g, V);
  if (V.ph === 'fete') return; ramasse(g, V, P);
  if (age(g) >= SEUL_C && !V.seul) { V.seul = true; peage(g, true); return; }
  if (V.ph === 'coquille') { V.t -= DT; if (V.t > 0) return; V.ph = 'route'; V.pv = .6; V.faim = Math.max(V.faim, 10); C.st = 0; fx(g, 'ressort', V.x, V.y); dit(g, 'sort'); return; }
  if (V.ph === 'choix') { carrefour(g, V, P, w, C); return; }
  // en route
  const l = morceau(w, V), L = longueur(l), tenue = chaines(g).length, osee = V.sec % 2 === 1 && V.br === 1; V.bav -= DT;
  if (tenue) { C.st = 4; V.pv -= DT * TIRE * tenue; } if (V.pv <= 0) { rentre(g, V, C); return; }
  if (!tenue) {
    V.pv = Math.min(1, V.pv + DT * .004);
    if (V.faim <= 0) { C.st = 0; if (!V.creux) { V.creux = true; dit(g, 'creux'); fx(g, 'creux', V.x, V.y); } }
    else { C.st = 1; V.creux = false; V.faim = Math.max(0, V.faim - DT); V.d += PAS * DT; const q = surRoute(l, V.d); V.x = q.x; V.y = q.y; if (Math.abs(q.dx) > .12) V.f = q.dx > 0 ? 1 : -1; if (V.bav <= 0) { V.bav = 20 + rand(g) * 14; dit(g, 'marche'); } }
  }
  C.x = Math.round(V.x * 10) / 10; C.y = Math.round(V.y * 10) / 10; C.pr = V.pv; C.nom = V.f < 0 ? 'g' : 'd';
  if (osee) { EMBUSCADES.forEach((k, i) => { if (V.d > L * k && !(V.fait & 1 << i)) { V.fait |= 1 << i; embuscade(g, V, P); } }); MALLES.forEach((k, i) => { if (V.d > L * k - 40 && !(V.fait & 4 << i)) { V.fait |= 4 << i; malle(g, i); } }); }
  // les percepteurs ne prennent pas la route tranquille : il n'y a personne à y taxer
  if (V.sec % 2 === 0 || osee) { V.per -= DT; if (V.per <= 0) { V.per = Math.max(12, 25 - min * .9) / Math.sqrt(Math.max(1, P.length)); if (g.mobs.filter((m) => m.k === 'percepteur').length < 2 + g.players.length) percepteurs(g, V, 1); } }
  if (V.d < L) return;
  if (V.sec === 6) { peage(g); return; }
  V.d = 0; V.sec++; if (V.sec % 2) { V.ph = 'choix'; V.t = CHOIX; V.fait = 0; C.st = 3; w.route!.b[(V.sec - 1) / 2].forEach((b, i) => { const q = surRoute(b, 150); chose(g, 'panneau', q.x, q.y, { st: i }); }); fx(g, 'carrefour', V.x, V.y); annonce(g, 'carrefour', 'La route tranquille, plus longue. Ou celle des coffres, avec ce qui les garde. Allez vous placer à côté d’un panneau.'); dit(g, 'choix'); }
}
/** On ramasse en passant, on donne en passant */
function ramasse(g: Game, V: Convoi, P: Party[]): void {
  for (const p of P) {
    const i = g.players.indexOf(p); for (const c of salades(g)) if ((V.port[i] ?? 0) < PORTE_S && dist(p, c) < PRES_SALADE) { V.port[i] = (V.port[i] ?? 0) + 1; ote(g, (q) => q.id === c.id); fx(g, 'cueille', c.x, c.y, i); V.sal = Math.min(V.sal, 5); }
    if ((V.port[i] ?? 0) > 0 && V.ph !== 'coquille' && dist(p, V) < PRES_ELLE && V.faim < VENTRE - 6) { V.port[i] = (V.port[i] ?? 1) - 1; V.faim = Math.min(VENTRE, V.faim + SALADE); fx(g, 'miam', V.x, V.y, i); if (rand(g) < .5) dit(g, 'miam'); gainOr(g, V); }
  }
  // celles qu'on a laissées loin derrière sont mangées par quelqu'un d'autre
  ote(g, (c) => c.k === 'salade' && dist(c, V) > 900 && P.every((p) => dist(p, c) > 760));
  V.sal -= DT; if (V.sal <= 0) { V.sal = 6.5 / Math.sqrt(Math.max(1, P.length)); if (salades(g).length < 2 + g.players.length) salade(g, V); }
}
/** Un petit merci, à chaque salade */
const gainOr = (g: Game, V: Convoi): void => pluie(g, V.x + V.f * 70, V.y + 10, 2, 1 + Math.round(age(g) / 200), 2 + Math.round(age(g) / 100), 26);
function percepteurs(g: Game, V: Convoi, n: number, r = 480): void { const a = rand(g) * 6.283; for (let i = 0; i < n; i++) { const q = spawnPos(g, V, a + i / n * 6.283 + rand(g) * .4, r), m = addMob(g, 'percepteur', q.x, q.y); m.fixe = true; } }
function embuscade(g: Game, V: Convoi, P: Party[]): void {
  const min = age(g) / 60; annonce(g, 'embuscade', 'Il y avait des percepteurs dans les cartons. Dame Coquille n’ira pas plus loin tant qu’ils la tiennent.'); fx(g, 'embuscade', V.x, V.y); percepteurs(g, V, 2 + P.length, 330);
  for (const p of P) { const n = Math.round(6 + min); for (let j = 0; j < n; j++) { const q = spawnPos(g, p, j / n * 6.283, 400); addMob(g, 'carton', q.x, q.y); } }
}
function malle(g: Game, i: number): void { const c = (g.choses ?? []).find((q) => q.k === 'malle' && q.nom === String(i)); if (!c || c.st) return; c.st = 1; say(g, 'Dame Coquille avait la clé. Depuis le début.', 'bien'); ouvreCoffre(g, c.x, c.y); }
/** À zéro, elle rentre. Tout le monde l'a vue rentrer. */
function rentre(g: Game, V: Convoi, C: Chose): void {
  V.ph = 'coquille'; V.t = FOND; V.pv = 0; V.fonds++; C.st = 2; C.pr = 0; for (const m of g.mobs) if (m.k === 'percepteur') { fx(g, 'pouf', m.x, m.y); m.hp = 0; }
  fx(g, 'rentre', V.x, V.y); dit(g, 'fond'); annonce(g, 'coquille', `Dame Coquille se cache pendant ${FOND} secondes. La taverne est fermée, et tous les monstres sont au courant. Tenez bon.`); const n = Math.round(9 + age(g) / 60 * 1.2); for (const p of up(g)) for (let j = 0; j < n; j++) { const q = spawnPos(g, p, j / n * 6.283, 410); addMob(g, 'carton', q.x, q.y); }
}
/** Deux panneaux. On va se placer à côté du bon, ou de l'autre. */
function carrefour(g: Game, V: Convoi, P: Party[], w: World, C: Chose): void {
  V.t -= DT; C.st = 3; let br = -1; for (const c of (g.choses ?? []).filter((q) => q.k === 'panneau')) { const n = P.filter((p) => dist(p, c) < PRES_PANNEAU).length; c.pr = Math.max(0, Math.min(1, c.pr + (n ? DT / LIRE_P : -DT))); if (c.pr >= 1 && br < 0) { br = c.st; tenu(g, c, CHOISI); } }
  if (br < 0 && V.t > 0) return; if (br < 0) { br = 0; say(g, 'Personne ne choisit. Dame Coquille prend la route tranquille. À son âge…', 'info'); }
  V.br = br; V.ph = 'route'; V.d = 0; V.faim = Math.max(V.faim, 6); ote(g, (c) => c.k === 'panneau'); fx(g, 'choisi', V.x, V.y);
  if (br) { V.osees++; const l = w.route!.b[(V.sec - 1) / 2][1], L = longueur(l); MALLES.forEach((k, i) => { const q = surRoute(l, L * k), s = i % 2 ? 1 : -1; chose(g, 'malle', q.x - q.dy * 86 * s, q.y + q.dx * 86 * s, { nom: String(i) }); }); say(g, 'La route des coffres ! Il y en a deux. Et ils sont gardés.', 'evt'); } else say(g, 'La route tranquille. Aucun percepteur n’y passe : personne n’y passe.', 'evt');
}
/** Il ne s'intéresse qu'à elle. Quand il est assez près, il lance sa chaîne. Le battre la casse. */
export function percepteur(g: Game, m: Mob): boolean {
  const V = g.conv; if (!V || V.ph === 'fete') return false; const dx = V.x - m.x, dy = V.y - m.y, l = Math.hypot(dx, dy) || 1; m.face = dx > 0 ? 1 : -1;
  if (m.st === 'chaine') { if (l > CHAINE + 14) { m.x += dx / l * (l - CHAINE - 14); m.y += dy / l * (l - CHAINE - 14); } if (Math.floor(g.t * 1.1 + m.id) !== Math.floor((g.t - DT) * 1.1 + m.id)) { m.swing = .3; m.ax = -dx / l; m.ay = -dy / l; } return true; }
  if (V.ph !== 'route') return true; // il attend qu'elle se décide
  if (l < CHAINE) { m.st = 'chaine'; fx(g, 'accroche', m.x, m.y); if (rand(g) < .6) dit(g, 'chaine'); return true; }
  const v = 100 * ALLURE * (m.slow > 0 ? .5 : 1); m.x += dx / l * v * DT; m.y += dy / l * v * DT; return true;
}
/** Le Jardinier déteste les escargots. Tant que personne ne l'occupe, il va droit sur Dame Coquille, et il la sale. Un héros tout près, et c'est à lui qu'il en veut. */
export function jardinier(g: Game, m: Mob): boolean {
  const V = g.conv; m.fixe = false; if (!V || V.ph !== 'route' || g.lieu || m.st || g.players.some((p) => p.heroes.some((h) => h.dead <= 0 && dist(h, m) < OCCUPE_J))) return false;
  const dx = V.x - m.x, dy = V.y - m.y, l = Math.hypot(dx, dy) || 1; if (l > SENT_J) return false; m.fixe = true; m.face = dx > 0 ? 1 : -1; // il ne se laisse pas distraire : il ne revient pas devant l'équipe
  if (l > SEL_R) { const v = 84 * ALLURE * (m.slow > 0 ? .5 : 1); m.x += dx / l * v * DT; m.y += dy / l * v * DT; m.atk = Math.max(m.atk, .5); return true; }
  m.atk -= DT; if (m.atk > 0) return true; m.atk = SEL_S; m.swing = .3; m.ax = dx / l; m.ay = dy / l; V.pv = Math.max(0, V.pv - SEL); fx(g, 'sel', V.x, V.y); if (rand(g) < .4) dit(g, 'sel'); return true;
}
/** Ceux qui la salent en ce moment */
export const saleurs = (g: Game): number => { const V = g.conv; return V && V.ph === 'route' ? g.mobs.filter((m) => m.k === 'jardinier' && m.hp > 0 && m.fixe && dist(m, V) < SEL_R + 30).length : 0; };
export function percepteurBattu(g: Game, m: Mob): void { if (m.st === 'chaine') fx(g, 'chainecasse', m.x, m.y); }

// ---------- le péage
/** Une barrière franchie, c'est un péage. Pas assez d'or : on paie autrement, un peu de vie chacun. */
export const tarif = (g: Game): number => 4 + Math.round(age(g) / 60);
/** Secondes entre deux coups de klaxon. Une dame bien escortée klaxonne plus. */
export const klaxonne = (fonds: number): number => Math.min(36, 16 + fonds * 6);
export function peage(g: Game, chez = false): void {
  if (g.lieu || g.over) return; const V = etat(g), w = worldOf(g.seed), t = w.route!.t[3], bord = (v: number) => Math.max(ARENE_C + 40, Math.min(SIZE - ARENE_C - 40, v)), c = chez ? { x: bord(V.x), y: bord(V.y) } : { x: t[t.length - 2], y: t[t.length - 1] };
  for (const m of g.mobs) if (m.k === 'percepteur') m.hp = 0; ote(g, (q) => q.k === 'panneau' || q.k === 'salade' || q.k === 'malle'); V.port = V.port.map(() => 0); V.ph = 'peage'; V.vo = undefined;
  arene(g, c, 'barriere', ARENE_C, 'Les monstres font la queue. Ils ont pris un ticket.'); V.x = c.x - ARENE_C + 74; V.y = c.y + 14; V.f = 1; const C = elle(g); C.x = Math.round(V.x); C.y = Math.round(V.y); C.st = 5; C.pr = V.pv = Math.max(V.pv, .3); C.nom = 'd';
  for (const p of g.players) if (dist(p, V) < 150) move(p, c.x + 20, p.y); annonce(g, 'peage', chez ? 'Dame Barrière en avait assez d’attendre. Elle a déplacé le péage.' : 'Dame Barrière veut 4 000 pièces, et un justificatif de domicile. Dame Coquille EST son domicile.');
}
/** L'arène du péage, à chaque pas. ph : 0 elle arrive, 1 le combat, 2 c'est gagné */
export function areneConvoi(g: Game, L: Arene): void {
  const V = etat(g); soigne(g, V, .6);
  if (L.ph === 0) {
    if (L.t < 1.7) return; const m = addMob(g, 'barriere', L.x + 150, L.y - 40); m.born = 1; m.stT = 2.4; L.mob = m.id; L.ph = 1; V.bt = 9; V.aide = klaxonne(V.fonds) + 4; disent(g, 'boss'); fx(g, 'demon', m.x, m.y); say(g, 'Dame Barrière baisse la barrière !', 'boss'); return;
  }
  if (L.ph === 1) {
    const m = g.mobs.find((q) => q.id === L.mob && q.hp > 0); if (m) { if (m.born <= 0) { voies(g, V, L, m); franchit(g); klaxon(g, V, m); } return; }
    L.ph = 2; L.t = 0; V.vo = undefined; for (const q of g.mobs) { q.hp = 0; fx(g, 'pouf', q.x, q.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0);
  } else if (L.ph === 2 && L.t > 2.8) fermeArene(g, L);
}
/** Milieu de la voie `i`, ou place de la barrière `i`, de −r à r */
const place = (L: Arene, n: number, i: number): number => -L.r + 2 * L.r * i / (n + 1);
/** La voie où se trouve ce point */
export const voieDe = (L: { x: number; y: number; r: number }, V: { n: number; v: boolean }, p: { x: number; y: number }): number => Math.max(0, Math.min(V.n, Math.floor(((V.v ? p.x - L.x : p.y - L.y) + L.r) / (2 * L.r) * (V.n + 1))));
/** Elle coupe l'arène en voies, puis annonce celles où passent les charrettes. Une seule reste libre, jamais à plus d'une barrière. */
function voies(g: Game, V: Convoi, L: Arene, m: Mob): void {
  const trait = (k: 'barriere' | 'ligne', o: number, w: number, dur: number) => { const h = Math.sqrt(Math.max(0, L.r ** 2 - o ** 2)) + (k === 'ligne' ? 10 : -6), v = V.vo!.v; zone(g, { k, x: v ? L.x + o : L.x - h, y: v ? L.y - h : L.y + o, r: h * 2, w, a: v ? Math.PI / 2 : 0, dur, foe: true, mob: m.id }); };
  if (!V.vo) { V.bt -= DT; if (V.bt > 0 || m.st === 'chute') return; const n = m.hp < m.max * .4 ? 3 : 2; V.vo = { n, v: rand(g) < .5, t: 1.7, sur: -1, k: 0, vise: false }; for (let i = 1; i <= n; i++) trait('barriere', place(L, n, i), 7, n > 2 ? 9.6 : 7); fx(g, 'barrieres', m.x, m.y); say(g, 'Une barrière franchie, un péage à payer !', 'boss'); return; }
  const O = V.vo; O.t -= DT; if (O.vise && !m.st) m.stT = Math.max(m.stT, O.t + .9); if (O.t > 0) return; // elle fait la circulation : pas de coup de barrière en même temps
  const larg = L.r / (O.n + 1);
  if (!O.vise) {
    if (O.k >= (O.n > 2 ? 2 : 1)) { if (!g.zones.some((z) => z.k === 'barriere')) { V.vo = undefined; V.bt = m.hp < m.max * .4 ? 7 : 11; } return; }
    const ici = up(g).map((p) => voieDe(L, O, p)), loin = (i: number) => Math.max(...ici.map((v) => Math.abs(v - i))), l = Array.from({ length: O.n + 1 }, (_, i) => i).filter((i) => i !== O.sur), d = Math.min(...l.map(loin)), bons = l.filter((i) => loin(i) <= Math.max(1, d)); O.sur = pick(g, bons.length ? bons : l); O.vise = true; O.t = 2.1; O.k++;
    for (let i = 0; i <= O.n; i++) if (i !== O.sur) trait('ligne', place(L, O.n, i + .5), larg - 9, 2.1); fx(g, 'sifflet', m.x, m.y); return;
  }
  O.vise = false; O.t = 1.5; for (let i = 0; i <= O.n; i++) { if (i === O.sur) continue; const o = place(L, O.n, i + .5), h = Math.sqrt(L.r ** 2 - o ** 2); strike(g, m, (q) => O.v ? inLine(q, L.x + o, L.y - h - 20, 0, 1, h * 2 + 40, larg - 4) : inLine(q, L.x - h - 20, L.y + o, 1, 0, h * 2 + 40, larg - 4), m.dmg); fx(g, 'charrette', O.v ? L.x + o : L.x - h, O.v ? L.y - h : L.y + o, (O.v ? 10000 : 0) + Math.round(h * 2)); }
}
/** Le percepteur automatique */
function franchit(g: Game): void {
  for (const z of g.zones) if (z.k === 'barriere' && z.t > .8) g.players.forEach((p, i) => {
    if (!p.heroes.some((h) => h.dead <= 0)) return; const c = Math.cos(z.a), s = Math.sin(z.a), dx = p.x - z.x, dy = p.y - z.y, u = dx * c + dy * s, cote = dy * c - dx * s > 0 ? 1 : -1, vu = (z.vus ??= []), avant = vu[i]; while (vu.length <= i) vu.push(0); vu[i] = cote; if (!avant || avant === cote || u < 0 || u > z.r) return;
    const n = tarif(g); if (p.gold >= n) { p.gold -= n; fx(g, 'peage', p.x, p.y, i * 1000 + n); } else { fx(g, 'impaye', p.x, p.y, i); for (const h of p.heroes) if (h.dead <= 0) hurtHero(g, i, h, h.max * .09, 'barriere'); }
  });
}
/** Dame Coquille klaxonne. Dame Barrière lève tout, par réflexe : trente ans de métier. */
function klaxon(g: Game, V: Convoi, m: Mob): void {
  if (m.st === 'chute') return; V.aide -= DT; if (V.aide > 0 || m.st) return; V.aide = klaxonne(V.fonds); fx(g, 'klaxon', V.x, V.y); g.ev.push({ e: 'dit', t: pick(g, ['POUËT !', 'POUËT ! J’ai de la vaisselle !', 'POUËT ! Et je recommence quand je veux.']), c: 1 });
  g.zones = g.zones.filter((z) => z.mob !== m.id); V.vo = undefined; V.bt = 7; m.st = 'chute'; m.stT = 3.4; m.kx = m.ky = 0; fx(g, 'bras', m.x, m.y); g.ev.push({ e: 'dit', m: m.id, t: pick(g, ['Passez, pass… NON !', 'Bonne route ! Zut.', 'C’est nerveux !']) });
}
/** Les bras en l'air, avec la barrière. C'est le moment. Vrai : elle est occupée. */
export function barriere(_g: Game, m: Mob): boolean { if (m.st !== 'chute') return false; m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .8; } return true; }
export function barriereBattue(g: Game, m: Mob): void {
  const V = etat(g), min = age(g) / 60; V.ph = 'fete'; V.t = 0; V.pv = 1; elle(g).pr = 1; g.zones = g.zones.filter((z) => !z.foe); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 2); }
  annonce(g, 'livree', `Un objet épique, un objet rare et deux niveaux par personne. ${V.fonds ? `Dame Coquille s’est cachée ${V.fonds} fois, et ne veut pas en parler.` : 'Pas une assiette de cassée.'} Elle reste ici : on se soigne toujours près d’elle.`);
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 50, 22 + V.osees * 6, 5 + Math.round(min * 1.2), 6 + Math.round(min), 140); offre(g, () => ({ ...rollItem(g, 0), r: 2 })); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Boutons d'essai */
export function essaiConvoi(g: Game, k: 'salade' | 'carrefour' | 'percepteur' | 'coquille' | 'peage'): void {
  if (!enConvoi(g) || g.lieu) return; const V = etat(g), w = worldOf(g.seed); if (V.ph === 'fete') { V.ph = 'route'; V.sec = 6; V.d = 0; V.seul = false; V.fonds = 0; }
  if (k === 'salade') { V.faim = VENTRE; V.port = g.players.map(() => PORTE_S); } else if (k === 'percepteur') percepteurs(g, V, 2, 330); else if (k === 'coquille') { if (V.ph === 'route') rentre(g, V, elle(g)); } else if (k === 'peage') peage(g);
  else if (V.ph !== 'choix') { V.ph = 'route'; if (V.sec % 2) { V.sec++; V.br = 0; } if (V.sec >= 6) V.sec = 0; V.d = longueur(morceau(w, V)) - 4; V.faim = Math.max(V.faim, 10); for (const m of g.mobs) if (m.k === 'percepteur') m.hp = 0; ote(g, (c) => c.k === 'malle'); const q = surRoute(morceau(w, V), V.d); V.x = q.x; V.y = q.y; for (const p of g.players) move(p, q.x + 90, q.y + 40); }
}
/** Pour l'instantané : étape, vie en %, secondes de marche, part du chemin en %, secondes avant la suite, chaînes, et les salades de chacun */
export interface ConvSnap { /** Jardiniers en train de la saler */ j?: number; p: number; v: number; f: number; r: number; t: number; c: number; n: number[] }
const ETAPES = ['route', 'choix', 'coquille', 'peage', 'fete'];
export const convSnap = (g: Game): ConvSnap | null => { const V = g.conv; return V ? { p: ETAPES.indexOf(V.ph), v: Math.round(V.pv * 100), f: Math.ceil(V.faim), r: Math.round(trajet(g, V) * 100), t: Math.max(0, Math.ceil(V.t)), c: chaines(g).length, ...(saleurs(g) ? { j: saleurs(g) } : {}), n: g.players.map((_, i) => V.port[i] ?? 0) } : null; };
