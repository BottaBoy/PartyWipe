// La fin de partie longue : le Maître du Donjon, caché derrière son paravent, et les dix crans de difficulté qu'il garde.
import { MOBS, type MobId } from './data';
import { DT, addMob, dist, givesLevels, inLine, ouvreCoffre, rollItem, strike, tue, zone, type Game, type Hero, type Item, type Mob } from './game';
import { chanceLegende } from './legendes';
import { age, annonce, chose, coin, find, fx, nearest, offre, pluie, up } from './events';
import { compte } from './contrats';
import { gain } from './trepas';
import { regionDe } from './regions';
import { histoireFinie, simple } from './ombres';
import { disent } from './repliques';
import { tableGagnee } from './table';
import { between, pick, rand } from './rng';

// ---------- crans de difficulté
export interface Cran { nom: string; /** Ce que ce cran ajoute à ceux d'avant */ regle: string; blague: string }
/** Battre le Maître à un cran ouvre le suivant. Chaque cran garde les règles des précédents. */
export const CRANS: Cran[] = [
  { nom: 'Règle maison', regle: 'Monstres : vie +15 %.', blague: 'Écrite au crayon, dans la marge.' },
  { nom: 'Tout le monde est chef', regle: 'Deux fois plus de chefs parmi les monstres.', blague: 'Personne ne veut plus porter les sacs.' },
  { nom: 'Semelles neuves', regle: 'Monstres : vitesse +8 %.', blague: 'Payées par le château.' },
  { nom: 'Château à deux portes', regle: 'Un boss toutes les 3 minutes, au lieu de 3 min 30.', blague: 'Il y avait la queue à la première.' },
  { nom: 'Sieste réglementaire', regle: 'Les héros tombés reviennent 30 % plus tard.', blague: 'C’est dans la convention collective.' },
  { nom: 'Lames affûtées', regle: 'Monstres : dégâts +15 %.', blague: 'Le rémouleur est passé mardi.' },
  { nom: 'Costauds en promotion', regle: 'Un costaud de plus à la fois, et plus souvent.', blague: 'Trois pour le prix d’un, livraison comprise.' },
  { nom: 'Pas de deuxième lancer', regle: 'Plus de relance des cartes.', blague: 'Le dé est tombé par terre. Il compte quand même.' },
  { nom: 'Soupe claire', regle: 'Soins −20 %.', blague: 'On voit le fond du bol. Et l’autre bout de la table.' },
  { nom: 'Le dé du Maître', regle: 'Le Maître arrive à 10 minutes, et son dé fait plus souvent 20.', blague: 'Il jure que c’est le hasard.' },
];
export const MAX_CRAN = CRANS.length;
/** Or en plus par cran, et temps à tenir pour les objets en plus */
export const OR_CRAN = .12, CRAN_TEMPS = 240;
/** Objets de fin de partie en plus */
export const objetsCran = (c: number): number => c >= 8 ? 3 : c >= 5 ? 2 : c >= 2 ? 1 : 0;
export const aCran = (g: { cran?: number }, n: number): boolean => (g.cran ?? 0) >= n;
/** « Or +36 %, et 1 objet de plus » */
export const gainCran = (c: number): string => { const n = objetsCran(c); return c ? `Or +${Math.round(c * OR_CRAN * 100)} %${n ? `, et ${n} objet${n > 1 ? 's' : ''} de plus à partir de 4 minutes` : ''}` : ''; };

// ---------- le Maître
/** Première visite, puis temps entre deux visites, en secondes */
export const MAITRE_A = 720, MAITRE_RETOUR = 480;
const PREVIENT = 14, PARAVENT = .6;
/** Au village et sur la route, il ne vient pas avant la fin de l'histoire, et il laisse souffler tant de secondes */
export const APRES = 95;
/** Prochaine visite (au chrono affiché, donjons et arènes compris), défaites, a prévenu, est là */
export interface Maitre { t: number; n: number; vu: boolean; id: number }
export const arriveeMaitre = (g: { cran?: number }): number => aCran(g, 10) ? 600 : MAITRE_A;
const etat = (g: Game): Maitre => (g.maitre ??= { t: arriveeMaitre(g), n: 0, vu: false, id: 0 });
/** Battu, il ne compte pas le jet : la suite de la partie est plus dure */
export const suiteVie = (g: Game): number => 1 + .24 * (g.maitre?.n ?? 0), suiteCoups = (g: Game): number => 1 + .16 * (g.maitre?.n ?? 0);
export const maitreLa = (g: Game): boolean => !!g.maitre?.id;
/** Derrière son paravent, il encaisse moins */
export const abriPar = (m: Mob): number => m.k === 'maitre' && m.st !== 'chute' ? PARAVENT : 1;

/** À chaque pas, dehors : il prévient, puis il arrive avec son paravent */
export function maitreStep(g: Game): void {
  if (regionDe(g.seed) === 'sommet') return; // il a le vertige
  const M = etat(g), T = g.t;
  if (M.id) { if (!g.mobs.some((m) => m.id === M.id && m.hp > 0)) M.id = 0; return; }
  if (simple(g) && !histoireFinie(g)) { M.t = Math.max(M.t, T + APRES); return; } // il attend la fin de l'histoire, il déteste être coupé
  if (T < M.t - PREVIENT || !up(g).length) return;
  if (!M.vu) { const q = coin(g, pick(g, up(g)), 230, 290, 90); M.vu = true; M.t = Math.max(M.t, T + PREVIENT); chose(g, 'paravent', q.x, q.y); fx(g, 'paravent', q.x, q.y); annonce(g, 'paravent', M.n ? 'Le paravent violet est revenu. On entend quelqu’un ramasser un dé.' : 'Un paravent violet vient d’apparaître. Quelqu’un tousse derrière.'); return; }
  if (T < M.t) return;
  const v = find(g, 'paravent'); g.choses = (g.choses ?? []).filter((c) => c.k !== 'paravent'); // il sort de derrière, si on n'est pas parti trop loin
  const c = v && up(g).some((p) => dist(p, v) < 620) ? v : coin(g, pick(g, up(g)), 230, 290, 70), m = addMob(g, 'maitre', c.x, c.y); m.stT = 2.6; m.born = 1.1; M.id = m.id; M.vu = false; g.bossT = Math.max(g.bossT, 45);
  fx(g, 'paravent', c.x, c.y); annonce(g, 'maitre', M.n ? 'Il a changé de dé. Il fait toujours 1 de temps en temps.' : 'Il joue ses attaques au dé. Quand il fait 1, il trébuche : frappe !'); disent(g, 'boss');
}

export const pluieDes = (g: Game, m: Mob, n: number, r: number, dur: number, k: number): void => { for (const p of up(g)) for (let i = 0; i < n; i++) { const a = rand(g) * 6.283, q = i ? between(g, 62, 200) : 0, x = p.x + Math.cos(a) * q, y = p.y + Math.sin(a) * q, d = dur + i * .13; zone(g, { k: 'alerte', x, y, r, dur: d, dmg: m.dmg * k, foe: true, mob: m.id, w: 1 }); fx(g, 'dechute', x, y, Math.round(d * 100)); } };
export const boules = (g: Game, m: Mob, r: number): void => { for (const p of up(g)) zone(g, { k: 'alerte', x: p.x, y: p.y, r, dur: 1.7, dmg: m.dmg * 1.4, foe: true, mob: m.id, w: 1, suite: 3 }); };
export const couloir = (g: Game, m: Mob): void => { const p = nearest(g, m), v = rand(g) < .5, a = v ? Math.PI / 2 : 0; for (let i = -2; i <= 2; i++) { const o = i * 148; zone(g, { k: 'ligne', x: v ? p.x + o : p.x - 520, y: v ? p.y - 520 : p.y + o, r: 1040, w: 30, a, dur: 1.4, foe: true, mob: m.id }); } };
export const embrase = (g: Game, m: Mob): void => { for (const z of g.zones.filter((q) => q.mob === m.id && q.k === 'ligne')) { const c = Math.cos(z.a), s = Math.sin(z.a); strike(g, m, (h) => inLine(h, z.x, z.y, c, s, z.r, z.w + 9), m.dmg * 1.2); g.ev.push({ e: 'rayon', x: Math.round(z.x), y: Math.round(z.y), x2: Math.round(z.x + c * z.r), y2: Math.round(z.y + s * z.r) }); } };
/** Ceux qu'il peut appeler : de quoi remplir la table, sans rien de lourd */
const TABLE: MobId[] = ['escargot', 'gelee', 'lapin', 'poule', 'squelette', 'gobelin'];
interface Jet { /** Le dé fait au moins ça */ de: number; dur: number; repos: number; mots: string[]; vise: (g: Game, m: Mob, c: number, s: number, t: Hero) => void; frappe?: (g: Game, m: Mob) => void }
export const JETS: Jet[] = [
  { de: 20, dur: 1.4, repos: 2.6, mots: ['Vingt ! Réussite critique. Je n’y suis pour rien.', 'Vingt ! Vous voulez voir le dé ?'], vise: (g, m) => { couloir(g, m); boules(g, m, 96); }, frappe: embrase },
  { de: 17, dur: 0, repos: 2.7, mots: ['Je lance une boule de feu.', 'Boule de feu. Classique.'], vise: (g, m) => boules(g, m, 158) },
  { de: 13, dur: 1.05, repos: 2, mots: ['Page 47 : le règlement fait mal.', 'C’est écrit là. En gros.'], vise: (g, m, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 262, w: .6, a: Math.atan2(s, c), dur: 1.05, foe: true, mob: m.id }); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < 268 && Math.abs(e) < .62; }, m.dmg * 1.4); fx(g, 'reglement', m.x + m.ax * 150, m.y + m.ay * 150); g.ev.push({ e: 'boom', k: 'choc', x: m.x + m.ax * 150, y: m.y + m.ay * 150, r: 104 }); } },
  { de: 9, dur: 1.4, repos: 2.1, mots: ['Vous êtes dans un couloir. Il est piégé.', 'Qui marche devant ?'], vise: (g, m) => couloir(g, m), frappe: embrase },
  { de: 6, dur: 0, repos: 2.4, mots: ['Table des rencontres… Oh, vous allez aimer.', 'Une rencontre, tout à fait au hasard.'], vise: (g, m) => {
    if (g.mobs.length > 96) return pluieDes(g, m, 5, 56, 1.3, 1); const k = pick(g, TABLE), n = (k === 'poule' ? 7 : 5) + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = addMob(g, k, m.x + Math.cos(a) * 92, m.y + Math.sin(a) * 72); q.born = .7; } fx(g, 'releve', m.x, m.y); } },
  { de: 2, dur: 0, repos: 2.2, mots: ['Il pleut des dés. Ramassez-les.', 'Jet de réflexes, s’il vous plaît.'], vise: (g, m) => pluieDes(g, m, 5, 57, 1.3, 1.05) },
];
const UN = ['Un ? Non, attends, je relance.', 'Un… Il était penché, le dé.', 'Un. Qui a bougé la table ?'];
export const FIN_MAITRE = ['Ce jet ne comptait pas.', 'On va dire que c’était un essai.', 'Je n’avais pas dit « prêt ».'];
/** Le dé du jeu : un 1 au moins tous les sept lancers, jamais au premier. Tenu par un vrai joueur, c'est un vrai dé : une face sur vingt, et toutes pareilles. */
export function jetDe(g: Game, m: Mob): number {
  if (g.mj) { m.n++; return 1 + Math.floor(rand(g) * 20); }
  const r = rand(g), v = Math.floor(rand(g) * 18), ok = m.n > 0, un = ok && ((m.ox ?? 0) >= 6 || r < .16); m.ox = un ? 0 : (m.ox ?? 0) + 1; m.n++;
  return un ? 1 : r > (aCran(g, 10) ? .76 : .9) ? 20 : 2 + v;
}
/** Ses attaques. Vrai : il est occupé, il ne marche pas. */
export function maitre(g: Game, m: Mob, l: number, veut = true): boolean {
  m.stT -= DT; const rage = m.hp < m.max * .4 ? .74 : 1, dis = (t: string) => g.ev.push({ e: 'dit', m: m.id, t });
  if (m.st === 'chute') { m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = 1.1; fx(g, 'paravent', m.x, m.y); } return true; }
  if (m.st === 'de') {
    if (m.stT > 0) return true; const n = m.de ?? 2;
    if (n === 1) { m.st = 'chute'; m.stT = 4.2; m.tp = undefined; fx(g, 'trebuche', m.x, m.y); dis(pick(g, UN)); return true; }
    const j = JETS.find((q) => n >= q.de)!, cible = g.players[m.tp ?? 0]?.heroes.filter((h) => h.dead <= 0) ?? []; if (!cible.length) { m.st = ''; m.stT = .4; m.tp = undefined; return false; }
    const t = pick(g, cible), q = Math.max(1, dist(t, m)), c = (t.x - m.x) / q, s = (t.y - m.y) / q; m.face = c > 0 ? 1 : -1; dis(pick(g, j.mots)); j.vise(g, m, c, s, t); if (j.dur) { m.st = 'arme'; m.stT = j.dur; return true; } m.swing = .25; m.st = ''; m.stT = j.repos * rage; m.tp = undefined; return true;
  }
  if (m.st === 'arme') { if (m.stT > 0) return true; const j = JETS.find((q) => (m.de ?? 2) >= q.de)!; j.frappe?.(g, m); m.st = ''; m.stT = j.repos * rage; m.tp = undefined; return true; }
  if (m.stT > 0 || l > 460 || !veut) return false;
  m.de = jetDe(g, m); m.st = 'de'; m.stT = 1.05; fx(g, 'de', m.x, m.y, m.de); return true;
}
/** Il est battu. D'après lui, non. */
export function maitreBattu(g: Game, m: Mob): void {
  if (g.mj) { tableGagnee(g, m); return; }
  const M = etat(g), min = age(g) / 60, c = g.cran ?? 0; M.n++; M.id = 0; M.vu = false; M.t = g.t + MAITRE_RETOUR; g.bossT = Math.max(g.bossT, 40);
  g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); for (const q of [...g.mobs]) if (q.hp > 0 && !MOBS[q.k].boss && !q.fixe && dist(q, m) < 420) tue(g, q); // il range la table
  for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); }
  annonce(g, 'battu', `« ${pick(g, FIN_MAITRE)} » La partie continue, plus dure.${c < MAX_CRAN && M.n === 1 ? ` Cran ${c + 1} ouvert !` : ''}`);
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y, 26, 6 + Math.round(min * 1.3), 6 + Math.round(min), 130); offre(g, () => ({ ...rollItem(g, 0), r: c >= 3 || rand(g) < .4 ? 2 : 1 })); legende(g, c); for (const p of g.players) givesLevels(g, p, 2); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Dans les crans élevés, il laisse parfois un objet légendaire : d'abord pour un héros de l'équipe qui n'a pas encore le sien */
function legende(g: Game, c: number): void {
  for (const p of g.players) { if (rand(g) >= chanceLegende(c)) continue; const l = p.heroes.map((h) => h.id), neufs = l.filter((h) => !p.leg?.includes(h)), h = pick(g, neufs.length ? neufs : l), it: Item = { tpl: `l-${h}`, r: 3 }; (p.leg ??= []).push(h); p.items.push(it); gain(g, { e: 'coffre', to: p.id, quoi: 'butin', hero: null, or: 0, it }); }
}
/** Bouton d'essai : il arrive tout de suite */
export function appelleMaitre(g: Game): void { if (g.lieu || maitreLa(g)) return; const M = etat(g); M.vu = true; M.t = g.t; }
