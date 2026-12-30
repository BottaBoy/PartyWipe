// « Bataille de château », essai brut : deux châteaux, deux routes, trois tours par route, des vagues de sbires, et des équipes de héros qui attaquent toutes seules.
// Chaque château a sa propre `Game`. Ses « monstres », ce sont les sbires, les tours et le château d'en face, plus une cible par héros adverse : un coup porté à cette cible blesse le vrai héros, dans l'autre `Game`. Les attaques, les cartes et les passifs marchent donc sans rien changer.
import { ALLURE, HEROES, MOBS, xpNeed, type MobId, type ShotKind } from './data';
import { DT, alive, bounds, d2, dist, drop, gainXp, healHero, hurtHero, newGame, placeOf, refresh, step, type Game, type Hero, type Minion, type Mob, type Party, type PlayerSetup } from './game';
import { CHAMP, CHATEAUX, FOYER, PAS_TOUR, placeTour, surVoie, type ChateauId } from './champ';
import { canard } from './cour';
import { egare } from './ombeline';
import { fuit } from './troupe';
import { rand } from './rng';

export type RoleB = 'fantassin' | 'tireur' | 'siege' | 'costaud' | 'tour' | 'chateau' | 'heros' | 'renfort';
/** Ce que la bataille ajoute à un monstre : son camp, son rôle, sa route, son rang (ou son écart à la route), le chemin fait. Une cible : l'équipe et le rang du héros, ou le numéro du renfort. */
export interface BatMob { c: number; r: RoleB; v: number; n: number; s: number; h?: [number, number]; q?: number; /** Où était la cible avant le pas */ x?: number; y?: number; /** Répit après un étourdissement, en secondes */ rep?: number }
export interface TirB { id: number; k: ShotKind; x: number; y: number; a: number; v: number; dmg: number; src: MobId; c: number; m?: Mob; h?: [number, Hero]; q?: Minion; gros: boolean }
/** Ce qui se passe pendant la bataille, pour le tableau de fin */
export interface ScoreB { /** Héros adverses mis à terre */ k: number; /** Tours prises */ t: number; /** Sbires vaincus */ s: number }
export interface Bataille { t: number; g: [Game, Game]; sb: [Mob[], Mob[]]; tr: [Mob[], Mob[]]; ch: [Mob, Mob]; cib: [Mob[], Mob[]]; tirs: TirB[]; vague: number; nv: number; next: number; score: [ScoreB, ScoreB]; /** Les Maîtres sont debout */ leve: boolean; fin: { c: number; t: number } | null; rs: number; /** Un pas sur deux, l'autre camp joue le premier */ tour: boolean }

/** Une vague toutes les tant de secondes, et la première. À 25, une équipe passait la moitié de la partie à marcher sans personne à frapper. */
export const SALVE = 12, PREMIERE = 9, /** Les Maîtres perdent patience */ PATIENCE = 1200, /** Retour au château, en secondes */ RAPPEL = 5, /** Tours et châteaux tirent jusque-là */ PORTEE_TOUR = 270;
/** Un coup de héros sur un héros compte moins que sur un monstre */
export const DUEL = .42;
/** Les améliorations du compte ne comptent qu'au quart */
export const QUART = .25;
/** Loin de tout ennemi, les sbires pressent le pas aussi : on se rejoint plus vite */
export const PRESSE = 1.6, /** « Loin » : aucun ennemi à cette distance */ LOIN_B = 520, /** Et aucun coup reçu depuis, en secondes */ AVANT_TROT = 2;
/** Il attend au château que son équipe vienne le chercher */
export const ATTENTE = 900;
const TOUR = [2700, 2100, 1600], CHATEAU = 5000, CADENCE_TOUR = 1.1, FONCE = 620;
/** Des murs à la mesure du nombre de joueurs par camp */
export const MURS = [.38, 2.1, 1.7];
interface Role { pv: number; dmg: number; cad: number; portee: number; v: number; xp: number; mur: number; tir?: boolean }
const ROLES: Record<'fantassin' | 'tireur' | 'siege' | 'costaud', Role> = { fantassin: { pv: 62, dmg: 7, cad: 1, portee: 24, v: 88, xp: 1, mur: 1 }, tireur: { pv: 42, dmg: 10, cad: 1.7, portee: 165, v: 86, xp: 1, mur: .9, tir: true }, siege: { pv: 150, dmg: 18, cad: 1.5, portee: 30, v: 80, xp: 2, mur: 2.4 }, costaud: { pv: 520, dmg: 26, cad: 1.3, portee: 40, v: 76, xp: 4, mur: 2 } };
/** Les sbires de chaque château : des monstres déjà dessinés. Seul le dessin change d'un camp à l'autre : même corps, même poids, même force. */
export const SBIRES: Record<ChateauId, Record<keyof typeof ROLES, MobId>> = { ferme: { fantassin: 'lapin', tireur: 'cane', siege: 'belier', costaud: 'epouvantard' }, cour: { fantassin: 'geolier', tireur: 'douanier', siege: 'lion', costaud: 'noir' } };
const TIRS: Record<ChateauId, ShotKind> = { ferme: 'rumeur', cour: 'tampon' };

// Quatre sortes de plus, hors de la liste des monstres : ni bestiaire, ni tirage, ni tableau du jeu ne les voient.
const hors = (id: string, d: object) => Object.defineProperty(MOBS, id, { configurable: true, enumerable: false, value: { id, nom: id, pv: 1, degats: 0, vitesse: 0, portee: 0, cadence: 9, r: 16, xp: 0, or: 0, depuis: 1e9, poids: 0, taille: .56, ...d } });
hors('b_heros', { nom: 'Héros adverse', semi: true, vitesse: 90, portee: 26, r: 15 }); hors('b_renfort', { nom: 'Renfort adverse', vitesse: 90, r: 14 }); hors('b_tour', { nom: 'Tour', solide: true, r: 34 }); hors('b_chateau', { nom: 'Château', solide: true, r: 96 });
hors('b_fantassin', { nom: 'Sbire', vitesse: 88, portee: 24, r: 15 }); hors('b_tireur', { nom: 'Sbire', vitesse: 86, portee: 165, r: 14 }); hors('b_siege', { nom: 'Sbire', vitesse: 80, portee: 30, r: 18 }); hors('b_costaud', { nom: 'Sbire', semi: true, vitesse: 76, portee: 40, r: 23 });
/** Le monstre à dessiner */
export const visageB = (m: Mob): MobId => { const q = m.b; return q && q.r in ROLES ? SBIRES[CHATEAUX[q.c].id][q.r as keyof typeof ROLES] : m.k; };
const K = { heros: 'b_heros' as MobId, renfort: 'b_renfort' as MobId, tour: 'b_tour' as MobId, chateau: 'b_chateau' as MobId };

/** À quelle bataille appartient une `Game` */
const OU = new WeakMap<Game, Bataille>();
export const batailleDe = (g: Game): Bataille | undefined => OU.get(g);
const monstre = (b: Bataille, k: MobId, x: number, y: number, hp: number, dmg: number, m: BatMob): Mob => ({ id: b.next++, k, x, y, hp, max: hp, dmg, atk: rand(b) * .6, born: 0, stun: 0, slow: 0, vuln: 0, elite: false, face: 1, hit: 0, swing: 0, hop: 0, kx: 0, ky: 0, st: '', stT: 0, ax: 0, ay: 0, n: 0, nu: 1e9, b: m });

/** `equipes` : les joueurs du château du bas, puis ceux du château du haut */
export function newBataille(equipes: [PlayerSetup[], PlayerSetup[]], graine = 1): Bataille {
  const b = { t: 0, sb: [[], []], tr: [[], []], cib: [[], []], tirs: [], vague: PREMIERE, nv: 0, next: 1e7, score: [{ k: 0, t: 0, s: 0 }, { k: 0, t: 0, s: 0 }], leve: false, fin: null, rs: graine, tour: false } as unknown as Bataille;
  b.g = equipes.map((l, c) => { const g = newGame(CHAMP, l.map((p) => ({ ...p, contrats: [], zones: undefined, leg: [] }))); g.bat = c; g.rs = (graine * 7919 + c * 104729) | 0; OU.set(g, b);
    g.players.forEach((p, i) => { const o = pied(c, i); p.dy = c ? 1 : -1; for (const h of p.heroes) { for (const k of Object.keys(h.base) as (keyof typeof h.base)[]) h.base[k] *= QUART; delete h.leg; h.m = h.base; } va(p, o); refresh(p); for (const h of p.heroes) h.hp = h.max; delete p.chance; }); return g; }) as [Game, Game];
  const M = MURS[Math.min(2, Math.max(...equipes.map((l) => l.length)) - 1)]; b.ch = CHATEAUX.map((q, c) => monstre(b, K.chateau, q.x, q.y, CHATEAU * M, 0, { c, r: 'chateau', v: -1, n: 0, s: 0 })) as [Mob, Mob];
  for (const c of [0, 1]) for (const v of [0, 1]) PAS_TOUR.forEach((_, n) => { const q = placeTour(c, v, n); b.tr[c].push(monstre(b, K.tour, q.x, q.y, TOUR[n] * M, 0, { c, r: 'tour', v, n, s: 0 })); });
  protege(b); return b;
}
/** Où se tient une équipe à son château : à côté, vers sa route, exactement en miroir d'un camp à l'autre */
const pied = (c: number, i = 0) => ({ x: CHATEAUX[c].x + (i % 2 ? 215 : -215), y: CHATEAUX[c].y + (c ? 1 : -1) * (i > 1 ? 95 : 0) });
/** Toute l'équipe d'un coup au même endroit */
function va(p: Party, o: { x: number; y: number }): void { p.x = o.x; p.y = o.y; p.heroes.forEach((h, j) => { h.x = o.x + (j - (p.heroes.length - 1) / 2) * 44; h.y = o.y + 14; }); }
export const auFoyer = (g: Game, o: { x: number; y: number }): boolean => g.bat !== undefined && dist(o, CHATEAUX[g.bat]) < FOYER;
/** Les tours tombent dans l'ordre, la plus avancée d'abord ; le château ne craint rien tant qu'une route n'est pas ouverte */
function protege(b: Bataille): void {
  for (const c of [0, 1]) { for (const m of b.tr[c]) { const cache = b.tr[c].some((o) => o.hp > 0 && o.b!.v === m.b!.v && o.b!.n > m.b!.n); m.prot = m.noir = cache; } const ferme = !b.leve && ![0, 1].some((v) => ouverte(b, c, v)); b.ch[c].prot = b.ch[c].noir = ferme; }
}
/** Plus une tour du camp `c` ne tient sur la route `v` */
export const ouverte = (b: Bataille, c: number, v: number): boolean => !b.tr[c].some((m) => m.hp > 0 && m.b!.v === v);
const dire = (b: Bataille, c: number, t: string, s: 'info' | 'boss' | 'bien' | 'evt'): void => { b.g[c].ev.push({ e: 't', t, s }); };
/** Secondes à terre : court au début, long à la fin */
export const repos = (b: Bataille): number => 6 + Math.min(16, b.t / 60);
/** Une part de niveau, pour chaque joueur du camp : comptée sur le niveau attendu à cet instant, elle aide surtout ceux qui sont en retard */
const part = (b: Bataille, k: number): number => xpNeed(1 + b.t / 33) * k;
/** Une équipe seule ne tient qu'une route ; à plusieurs on tient les deux, et chacun reçoit tout */
const parVague = (g: Game): number => (g.players.length > 1 ? .3 : .52) * SALVE / 25; // réglé pour une vague toutes les 25 s
const enCommun = (g: Game): number => g.players.length > 1 ? .85 / (1 + (g.players.length - 1) * .4) : 1;

// ---------- ce que le moteur du jeu demande à la bataille
/** Un coup part vers une cible de l'autre camp. Rend les dégâts d'un coup sur un héros ou un renfort, ou `null` : c'est un vrai monstre, le moteur continue avec `poids`. */
export function coupB(g: Game, m: Mob, v: number, pi: number, o: { crit?: boolean; kx?: number; ky?: number; k?: number; quiet?: boolean; h?: number }): number | null {
  const b = OU.get(g), q = m.b!; if (!b || (q.r !== 'heros' && q.r !== 'renfort')) return null; const f = b.g[q.c], p = g.players[pi]; if (q.r === 'renfort') { const r = f.minions.find((x) => x.id === q.q); if (!r) return 0; r.hp -= v; m.hp = r.hp; m.hit = .12; if (!o.quiet) g.ev.push({ e: 'd', x: Math.round(m.x), y: Math.round(m.y), v: Math.round(v), c: 0 }); return v; }
  const h = f.players[q.h![0]].heroes[q.h![1]]; if (h.dead > 0 || m.hp <= 0) return 0; const avant = h.hp + h.sh; hurtHero(f, q.h![0], h, v * (m.vuln > 0 ? 1.3 : 1) * DUEL, K.heros); const n = Math.max(0, avant - Math.max(0, h.hp) - h.sh); m.hp = h.dead > 0 ? 0 : h.hp; if (n < .5) return 0; m.hit = .12;
  const moi = o.h !== undefined ? p?.heroes[o.h] : undefined; if (moi) moi.deg = (moi.deg ?? 0) + n; if (p) p.agr = b.t;
  if (o.k) { const l = Math.hypot(o.kx ?? 0, o.ky ?? 0) || 1, k = Math.min(160, o.k * .4); m.kx += (o.kx ?? 0) / l * k; m.ky += (o.ky ?? 0) / l * k; }
  if (!o.quiet && n >= 1) g.ev.push({ e: 'd', x: Math.round(m.x), y: Math.round(m.y), v: Math.round(n), c: o.crit ? 1 : 0 });
  if (h.dead > 0) { b.score[1 - q.c].k++; if (moi) moi.kills++; for (const x of g.players) gainXp(g, x, part(b, x === p ? .45 : .2)); } return n;
}
/** Une tour se moque des héros venus sans leurs sbires */
export function poidsB(g: Game, m: Mob): number { const b = OU.get(g), q = m.b!; if (!b || (q.r !== 'tour' && q.r !== 'chateau')) return 1; return b.sb[1 - q.c].some((s) => s.hp > 0 && d2(s, m) < 330 * 330) ? 1 : .3; }
/** Un sbire, une tour ou le château tombe sous les coups d'une équipe (`pi`), ou d'un sbire (−1) */
export function abattuB(g: Game, m: Mob, pi: number, hi?: number): void {
  const b = OU.get(g); if (!b || !m.b) return; const q = m.b, p = g.players[pi], e = 1 - q.c; if (p) { p.kills++; const h = hi !== undefined ? p.heroes[hi] : undefined; if (h) h.kills++; } g.ev.push({ e: 'k', k: visageB(m), x: m.x, y: m.y, b: q.r === 'tour' || q.r === 'costaud' ? 1 : 0 });
  if (q.r === 'tour') { b.score[e].t++; const v = q.v ? 'à droite' : 'à gauche'; dire(b, e, q.n ? `Une tour ennemie tombe, ${v} !` : `La route est ouverte ${v} : à l’assaut du château !`, 'bien'); dire(b, q.c, q.n ? `Ta tour est tombée, ${v}.` : `Plus une tour ${v} : défends le château !`, 'info'); for (const x of g.players) gainXp(g, x, part(b, .8)); g.ev.push({ e: 'boom', k: 'feu', x: Math.round(m.x), y: Math.round(m.y - 20), r: 90 }); protege(b); return; }
  if (q.r === 'chateau') { fini(b, e); return; }
  // l'expérience vole vers l'équipe la plus proche ; trop loin de tout le monde, elle est perdue
  if (p) b.score[e].s++; const R = ROLES[q.r as keyof typeof ROLES]; let to = -1, bd = FONCE * FONCE; g.players.forEach((x, i) => { const l = d2(x, m); if (alive(x) && l < bd) { bd = l; to = i; } }); if (to >= 0) drop(g, 'xp', m.x, m.y, part(b, parVague(g) / 6 * R.xp) / enCommun(g), to);
}
function fini(b: Bataille, c: number): void { if (!b.fin) b.fin = { c, t: b.t }; }
/** Ce que l'équipe vise d'abord : le plus proche, ou les héros d'en face s'ils sont à portée */
export const prefereB = (p: Party, m: Mob): number => p.vise && m.b?.r === 'heros' ? -500 : m.b?.r === 'tour' || m.b?.r === 'chateau' ? 40 : 0;
/** Un héros à terre ne revient qu'au château : tout de suite si son équipe y est, sinon il l'attend */
export const reposB = (g: Game, p: Party, h: Hero): void => { if (h.dead <= 0 || h.dead > ATTENTE - 10) h.dead = auFoyer(g, p) ? 0 : ATTENTE; };

// ---------- un pas
export function pasBataille(b: Bataille): void {
  if (b.fin) return; b.t += DT; b.vague -= DT; if (b.vague <= 0) { b.vague += SALVE; vague(b); }
  if (!b.leve && b.t >= PATIENCE) { b.leve = true; protege(b); for (const c of [0, 1]) dire(b, c, 'Les Maîtres se lèvent : les châteaux s’effritent !', 'boss'); }
  if (b.leve) for (const m of b.ch) { m.hp -= m.max * .0032 * DT; if (m.hp <= 0) return fini(b, 1 - m.b!.c); }
  b.tour = !b.tour; const O = b.tour ? [1, 0] : [0, 1]; for (const c of O) prepare(b, c); for (const c of O) step(b.g[c]); for (const c of O) rend(b, c); if (b.fin) return;
  const w = placeOf(b.g[0]); for (const c of O) for (const m of b.sb[c]) if (m.hp > 0) sbire(b, m, w); ecarte(b);
  for (const c of O) { for (const m of b.tr[c]) if (m.hp > 0) tour(b, m); tour(b, b.ch[c]); } vole(b);
  for (const c of [0, 1]) { b.sb[c] = b.sb[c].filter((m) => m.hp > 0); for (const p of b.g[c].players) { foyer(b, b.g[c], p); trotte(b, c, p); } }
}
/** Personne autour et aucun coup reçu : l'équipe se met au trot. Le premier ennemi en vue l'arrête aussitôt. */
function trotte(b: Bataille, c: number, p: Party): void {
  const libre = alive(p) && !p.rap && p.calme !== 0 && Math.hypot(p.ix, p.iy) > .3 && !b.g[c].mobs.some((m) => m.hp > 0 && !m.prot && d2(m, p) < LOIN_B * LOIN_B); p.calme = 1; // un coup reçu, même arrêté par un bouclier, le remet à zéro
  p.libre = libre ? (p.libre ?? 0) + DT : 0; p.trot = p.libre > AVANT_TROT ? Math.min(1, (p.trot ?? 0) + DT / .8) : Math.max(0, (p.trot ?? 0) - DT * 4);
}
function vague(b: Bataille): void {
  const n = b.nv++; for (const c of [0, 1]) for (const v of [0, 1]) { const l: [keyof typeof ROLES, number, number][] = [['fantassin', -36, 0], ['fantassin', 0, 14], ['fantassin', 36, 0], ['tireur', -20, -52], ['tireur', 20, -52]]; if (n % 6 === 5) l.push(['siege', 0, -96]); if (ouverte(b, 1 - c, v)) l.push(['costaud', 0, 52]);
    for (const [r, e, s] of l) { const R = ROLES[r], k = Math.floor(b.t / 180), hp = R.pv * (1 + .42 * k + .11 * k * k), o = surVoie(c, v, 170 + s), m = monstre(b, `b_${r}` as MobId, o.x, o.y, hp, R.dmg * (1 + .2 * k), { c, r, v, n: e, s: 200 + s }); m.born = .4; b.sb[c].push(m); } }
}
/** Avant le pas du camp `c` : la liste de ce qu'il peut frapper */
function prepare(b: Bataille, c: number): void {
  const e = 1 - c, f = b.g[e], l = b.cib[c], vus: Mob[] = [];
  const cible = (k: MobId, r: RoleB, i: number, o: { x: number; y: number; hp: number; max: number; face: number }, plus: Partial<BatMob>): void => { const id = 2e7 + e * 1e6 + i; let m = l.find((q) => q.id === id); if (!m) { m = monstre(b, k, o.x, o.y, o.hp, 0, { c: e, r, v: -1, n: 0, s: 0, ...plus }); m.id = id; } m.x = m.b!.x = o.x; m.y = m.b!.y = o.y; m.hp = o.hp; m.max = o.max; m.face = o.face; for (const t of ['hit', 'vuln', 'slow'] as const) m[t] -= DT; vus.push(m); };
  f.players.forEach((p, i) => p.heroes.forEach((h, j) => { if (h.dead <= 0 && !((h.inv ?? 0) > 0) && !h.ac) cible(K.heros, 'heros', i * 10 + j, h, { h: [i, j] }); })); for (const q of f.minions) if (q.hp > 0 && q.k !== 'diablotin') cible(K.renfort, 'renfort', 100 + q.id % 9e5, q, { q: q.id });
  b.cib[c] = vus; b.g[c].mobs = [...b.sb[e].filter((m) => m.hp > 0), ...b.tr[e].filter((m) => m.hp > 0), b.ch[e], ...vus];
}
/** Après le pas : ce que la cible a subi (poussée, étourdissement, gel) arrive au vrai héros, en plus court */
function rend(b: Bataille, c: number): void {
  const f = b.g[1 - c]; for (const m of b.cib[c]) {
    const q = m.b!, f2 = Math.exp(-6 * DT); if (q.r === 'renfort') { m.kx = m.ky = 0; continue; } const p = f.players[q.h![0]], h = p.heroes[q.h![1]]; if (h.dead > 0) continue; let dx = (m.x - q.x!) * .45 + m.kx * DT, dy = (m.y - q.y!) * .45 + m.ky * DT; const l = Math.hypot(dx, dy); if (l > 9) { dx *= 9 / l; dy *= 9 / l; } h.x += dx; h.y += dy; m.kx *= f2; m.ky *= f2;
    if ((q.rep ?? 0) > 0) q.rep! -= DT; const dur = Math.max(m.stun, m.cn ?? 0, m.peur ?? 0, m.air ?? 0, m.perdu ?? 0); m.stun = 0; m.cn = m.peur = m.air = m.perdu = 0; if (dur > 0 && !((q.rep ?? 0) > 0)) { const s = Math.min(1.1, dur * .4); h.toile = Math.max(h.toile ?? 0, s); q.rep = s + 3; } // un répit : personne ne reste cloué sur place
    if (m.slow > 0) p.gel = Math.max(p.gel ?? 0, .12); m.st = '';
  }
}
type Cible = { m?: Mob; h?: [number, Hero]; q?: Minion; x: number; y: number; r: number };
const VIF = (h: Hero) => h.dead <= 0 && !((h.inv ?? 0) > 0) && !h.ac;
/** Le sbire suit sa route. Il s'arrête pour les sbires d'en face, puis pour les tours, puis pour les héros. */
function sbire(b: Bataille, m: Mob, w: ReturnType<typeof placeOf>): void {
  const q = m.b!, e = 1 - q.c, f = b.g[e], R = ROLES[q.r as keyof typeof ROLES]; if (m.born > 0) { m.born -= DT; return; }
  m.hit -= DT; m.swing -= DT; m.vuln -= DT; m.slow -= DT; if ((m.air ?? 0) > 0) m.air! -= DT; const k = Math.exp(-6 * DT); m.x += m.kx * DT; m.y += m.ky * DT; m.kx *= k; m.ky *= k; if (m.stun > 0) { m.stun -= DT; bounds(m, w, 9); return; } if (canard(f, m, w) || egare(f, m, w) || fuit(f, m, w)) return;
  let t: Cible | null = null, bd = 210 * 210, pres = 1e12; for (const o of b.sb[e]) if (o.hp > 0 && o.born <= 0) { const l = d2(o, m) * (o.id === m.n ? .7 : 1); if (l < pres) pres = l; if (l < bd) { bd = l; t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r }; } } for (const o of f.minions) if (o.hp > 0 && o.k !== 'diablotin') { const l = d2(o, m); if (l < bd) { bd = l; t = { q: o, x: o.x, y: o.y, r: 14 }; } }
  if (!t) for (const o of [...b.tr[e], b.ch[e]]) if (o.hp > 0 && !o.prot && dist(o, m) < R.portee + MOBS[o.k].r + 150) t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r };
  const pas = surVoie(q.c, q.v, q.s); if (!t && dist(m, pas) < 190) { let hd = 160 * 160; f.players.forEach((p, i) => { for (const h of p.heroes) if (VIF(h)) { const l = d2(h, m); if (l < hd) { hd = l; t = { h: [i, h], x: h.x, y: h.y, r: 13 }; } } }); }
  const libre = !t && pres > LOIN_B * LOIN_B && !b.cib[q.c].some((o) => o.hp > 0 && d2(o, m) < LOIN_B * LOIN_B) && !b.tr[e].some((o) => o.hp > 0 && !o.prot && d2(o, m) < LOIN_B * LOIN_B), v = R.v * ALLURE * (m.slow > 0 ? .5 : 1) * (libre ? PRESSE : 1) * DT; m.atk -= DT * (m.slow > 0 ? .7 : 1); const T = t as Cible | null;
  if (T) {
    m.n = T.m?.id ?? 0; const dx = T.x - m.x, dy = T.y - m.y, l = Math.hypot(dx, dy) || 1, la = R.portee + T.r + 6; if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1; if (l > la) { m.x += dx / l * v; m.y += dy / l * v; }
    else if (m.atk <= 0) { m.atk = R.cad; m.swing = .22; m.ax = dx / l; m.ay = dy / l; const n = m.dmg * (T.m && MOBS[T.m.k].solide ? R.mur : T.h ? .6 : 1); if (R.tir) tire(b, m, T, TIRS[CHATEAUX[q.c].id], 250, n, visageB(m), 18, false); else blesse(b, q.c, T, n, visageB(m)); }
  } else {
    const a = surVoie(q.c, q.v, q.s - 20), z = surVoie(q.c, q.v, q.s + 20), u = Math.hypot(z.x - a.x, z.y - a.y) || 1, gx = pas.x - (z.y - a.y) / u * q.n, gy = pas.y + (z.x - a.x) / u * q.n, dx = gx - m.x, dy = gy - m.y, l = Math.hypot(dx, dy) || 1; if (l < 24) q.s += 30; else { m.x += dx / l * v; m.y += dy / l * v; if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1; }
  }
  bounds(m, w, 9);
}
function tire(b: Bataille, m: Mob, t: Cible, k: ShotKind, v: number, dmg: number, src: MobId, haut: number, gros: boolean): void { b.tirs.push({ id: b.next++, k, x: m.x, y: m.y - haut, a: 0, v, dmg, src, c: m.b!.c, gros, ...(t.m ? { m: t.m } : t.h ? { h: t.h } : { q: t.q }) }); }
/** Un coup qui ne vient pas d'un héros */
function blesse(b: Bataille, c: number, t: { m?: Mob; h?: [number, Hero]; q?: Minion }, n: number, src: MobId): void {
  if (t.h) { hurtHero(b.g[1 - c], t.h[0], t.h[1], n, src); return; } if (t.q) { t.q.hp -= n; return; } const m = t.m!; if (m.hp <= 0 || m.prot) return; m.hp -= n; m.hit = .1; if (m.hp <= 0) abattuB(b.g[c], m, -1);
}
/** La tour vise les sbires, sauf si un héros vient de frapper un des siens tout près d'elle */
function tour(b: Bataille, m: Mob): void {
  m.hit -= DT; m.atk -= DT; if (m.atk > 0) return; const q = m.b!, e = 1 - q.c, f = b.g[e], R = PORTEE_TOUR + (q.r === 'chateau' ? 60 : 0); let t: Cible | null = null, bd = R * R;
  const heros = (ok: (p: Party) => boolean) => f.players.forEach((p, i) => { if (ok(p)) for (const h of p.heroes) if (VIF(h)) { const l = d2(h, m); if (l < bd) { bd = l; t = { h: [i, h], x: h.x, y: h.y, r: 13 }; } } });
  heros((p) => b.t - (p.agr ?? -9) < 1.4 && b.g[q.c].players.some((o) => alive(o) && d2(o, m) < (R + 60) ** 2)); if (!t) { for (const o of b.sb[e]) if (o.hp > 0 && o.born <= 0) { const l = d2(o, m); if (l < bd) { bd = l; t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r }; } } for (const o of f.minions) if (o.hp > 0) { const l = d2(o, m); if (l < bd) { bd = l; t = { q: o, x: o.x, y: o.y, r: 14 }; } } } if (!t) heros(() => true);
  const T = t as Cible | null; if (!T) return; m.atk = CADENCE_TOUR; m.swing = .2; tire(b, m, T, 'bombe', 380, T.h ? T.h[1].max * .125 : T.q ? T.q.max * .4 : T.m!.max * (T.m!.b!.r === 'costaud' ? .09 : T.m!.b!.r === 'siege' ? .2 : .42), m.k, q.r === 'chateau' ? 130 : 92, true);
}
function vole(b: Bataille): void {
  b.tirs = b.tirs.filter((s) => { const o = s.m ?? s.h?.[1] ?? s.q!; if (s.m ? s.m.hp <= 0 : s.h ? !VIF(s.h[1]) : s.q!.hp <= 0) return false; const dx = o.x - s.x, dy = o.y - 16 - s.y, l = Math.hypot(dx, dy) || 1, p = s.v * DT; s.a = Math.atan2(dy, dx); if (l > p + 8) { s.x += dx / l * p; s.y += dy / l * p; return true; } blesse(b, s.c, s, s.dmg, s.src); if (s.gros) b.g[0].ev.push({ e: 'boom', k: 'feu', x: Math.round(o.x), y: Math.round(o.y - 6), r: 26 }); return false; });
}
/** Les sbires ne se marchent pas dessus */
function ecarte(b: Bataille): void { const l = [...b.sb[0], ...b.sb[1]]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j], dx = c.x - a.x, dy = c.y - a.y; if (dx > 50 || dx < -50 || dy > 50 || dy < -50) continue; const R = (MOBS[a.k].r + MOBS[c.k].r) * .9, u = Math.hypot(dx, dy) || 1; if (u < R) { const k = (R - u) * .25; a.x -= dx / u * k; a.y -= dy / u * k; c.x += dx / u * k; c.y += dy / u * k; } } }
/** Au château on se soigne ; une équipe entière à terre y retourne ; le retour se prépare sans bouger ni prendre de coup */
function foyer(b: Bataille, g: Game, p: Party): void {
  const c = g.bat!; if (!alive(p)) { delete p.rap; p.bas = (p.bas ?? 0) + DT; if (p.bas > 1.6 && !auFoyer(g, p)) { va(p, pied(c, g.players.indexOf(p))); p.ix = p.iy = 0; } return; } delete p.bas;
  if (auFoyer(g, p)) { delete p.rap; for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * .13 * DT, true); return; }
  if (!p.rap) return; const pris = p.heroes.reduce((a, h) => a + (h.per ?? 0), 0); if (Math.hypot(p.ix, p.iy) > .2 || pris > p.rap.per + 1) { delete p.rap; return; } p.rap.t -= DT; if (p.rap.t <= 0) { delete p.rap; va(p, pied(c, g.players.indexOf(p))); g.ev.push({ e: 'x', k: 'retour', x: p.x, y: p.y, p: g.players.indexOf(p) }); }
}
// ---------- commandes
export function rappelle(b: Bataille, c: number, id: string): void { const g = b.g[c], p = g.players.find((q) => q.id === id); if (!p || !alive(p) || auFoyer(g, p)) return; if (p.rap) { delete p.rap; return; } p.rap = { t: RAPPEL, per: p.heroes.reduce((a, h) => a + (h.per ?? 0), 0) }; }
export function viseHeros(b: Bataille, c: number, id: string, v?: boolean): void { const p = b.g[c].players.find((q) => q.id === id); if (p) p.vise = v ?? !p.vise; }
/** Force d'une équipe à un instant donné, pour les robots et le tableau */
export const vigueur = (p: Party): number => p.heroes.reduce((a, h) => a + (h.dead > 0 ? 0 : h.hp / h.max * (HEROES[h.id].pv / 150 + 1)), 0) * (1 + p.lvl * .06);
