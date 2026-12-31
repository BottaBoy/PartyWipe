// « Bataille de château » : deux ou trois châteaux, trois tours par route, des vagues de sbires, des camps à signer, et des équipes de héros.
// Chaque château a sa propre `Game`. Ses « monstres », ce sont les sbires, les tours et les châteaux des autres, les gardiens des camps, plus une cible par héros adverse : un coup porté à cette cible blesse le vrai héros, dans l'autre `Game`. Les attaques, les cartes et les passifs marchent donc sans rien changer.
import { ALLURE, HEROES, MOBS, xpNeed, type HeroId, type MobId, type ShotKind } from './data';
import { DT, RING, SWEET, alive, bounds, d2, dist, drop, gainXp, healHero, hurtHero, newGame, placeOf, refresh, results, step, type Ev, type Game, type Hero, type Minion, type Mob, type Party, type PlayerSetup, type Result, type SkillState } from './game';
import { FOYER, PLANS, enFace, placeTour, surVoie, voies, type ChateauId, type LieuK, type PlanB } from './champ';
import { canard } from './cour';
import { egare } from './ombeline';
import { fuit } from './troupe';
import { rand } from './rng';

type RoleS = 'fantassin' | 'tireur' | 'siege' | 'costaud' | 'interim' | 'boss';
export type RoleB = RoleS | 'tour' | 'chateau' | 'heros' | 'renfort' | 'garde';
/** Personne : les gardiens des camps ne sont d'aucun château */
export const NEUTRE = -1;
/** Ce que la bataille ajoute à un monstre : son camp, son rôle, sa route, son rang (ou son écart à la route), le chemin fait. Une cible : l'équipe et le rang du héros, ou le numéro du renfort. */
export interface BatMob {
  c: number; r: RoleB; v: number; n: number; s: number; h?: [number, number]; q?: number; /** Où était la cible avant le pas */ x?: number; y?: number; /** Répit après un étourdissement, en secondes */ rep?: number;
  /** Une tour en colère : les équipes (camp, rang) qui ont frappé un héros sous elle, tant qu'elles restent dans sa zone. Et le héros qu'elle vise en ce moment. */ col?: [number, number][]; vis?: [number, number, number];
  /** Un gardien ou un boss : le monstre qu'on dessine */ im?: MobId;
  /** Un sbire qui a dépassé un château tombé : c'est de ce château-là que sa route se compte */ de?: number; /** Un Maître et son coup d'éclat : secondes avant le prochain, où il tombe, et secondes avant qu'il tombe (0 : rien en route) */ ec?: { t: number; x: number; y: number; v: number };
}
/** `h` : camp, équipe et héros visés ; `q` : camp et renfort visés */
export interface TirB { id: number; k: ShotKind; x: number; y: number; a: number; v: number; dmg: number; src: MobId; /** Le camp qui tire */ c: number; m?: Mob; h?: [number, number, Hero]; q?: [number, Minion]; gros: boolean }
/** Ce qui se passe pendant la bataille, pour le tableau de fin */
export interface ScoreB { /** Héros adverses mis à terre */ k: number; /** Tours prises */ t: number; /** Sbires vaincus */ s: number; /** Camps signés */ l: number }
/** Un camp à signer. `st` : 0 il est vide, 1 ses gardiens sont là, 2 le contrat est par terre. `t` : secondes avant le retour des gardiens. `pr` : signature, de 0 à 1, par le camp `par`. */
export interface EtatLieu { k: LieuK; x: number; y: number; st: 0 | 1 | 2; t: number; pr: number; par: number; m: Mob[]; im?: MobId }
export interface Bataille {
  v: 1; t: number; n: 2 | 3; g: Game[]; sb: Mob[][]; tr: Mob[][]; ch: Mob[]; cib: Mob[][]; tirs: TirB[]; vague: number; nv: number; next: number; score: ScoreB[]; /** Les Maîtres sont debout, et l'heure où ils se lèvent */ leve: boolean; leveA: number; fin: { c: number; t: number } | null; rs: number;
  /** Qui joue le premier : un camp différent à chaque pas */ tour: number; /** Châteaux tombés, dans l'ordre */ ko: number[]; lieux: EtatLieu[]; /** Secondes de fanfare, par camp */ fanf: number[]; /** Intérimaires qui partiront avec les prochaines vagues : camp, route, vagues */ renf: { c: number; v: number; n: number }[]; /** Le boss signé marche encore */ marche: number; /** Solidité des murs */ M: number;
}
/** Une nouvelle pour tout le monde. `mort` : un héros est tombé ; `wipe` : tout un camp est à terre ; `camp` : un camp est signé ; `chateau` : un château est tombé ; `part` et `revient` : un joueur perd ou retrouve la liaison. `c` : le camp dont on parle ; `de` : celui qui l'a fait. */
export interface Annonce { e: 'bk'; k: 'mort' | 'wipe' | 'camp' | 'tour' | 'chateau' | 'part' | 'revient'; c: number; /** Le camp qui a fait tomber cette tour */ vainc?: number; n?: string; h?: HeroId; de?: [number, HeroId, string]; par?: 'tour' | 'sbire' | 'garde'; l?: LieuK }

/** Une vague toutes les tant de secondes, et la première. À 25, une équipe passait la moitié de la partie à marcher sans personne à frapper. */
export const SALVE = 12, PREMIERE = 9, /** Les Maîtres perdent patience */ PATIENCE = 1200, /** À trois, dès qu'un château tombe, les autres n'attendent plus que ça */ PRESSES = 180, /** Retour au château, en secondes */ RAPPEL = 5, /** Tours et châteaux tirent jusque-là */ PORTEE_TOUR = 270;
/** Ce qu'un tir de tour enlève à un héros, en part de sa vie : moitié plus que dans l'essai brut */
export const MORSURE = .1875;
/** Un coup de héros sur un héros compte moins que sur un monstre */
export const DUEL_B = .42;
/** Les améliorations du compte ne comptent qu'au quart */
export const QUART = .25;
/** Loin de tout ennemi, les sbires pressent le pas aussi : on se rejoint plus vite */
export const PRESSE = 1.6, /** « Loin » : aucun ennemi à cette distance */ LOIN_B = 520, /** Et aucun coup reçu depuis, en secondes */ AVANT_TROT = 2;
/** Il attend au château que son équipe vienne le chercher */
export const ATTENTE = 900;
/** Une attaque prête attend la barre d'espace. Son cercle se referme, puis se repose ce temps-là avant de repasser : un coup parfait possible toutes les trois secondes environ. */
export const PAUSE_CERCLE = 1.3;
/** Un camp à signer : temps dans le cercle, rayon du cercle, et jusqu'où ses gardiens courent */
export const SIGNE_T = 3, SIGNE_R = 125, GARDE_R = 330;
/** Première venue des gardiens, puis retour après la signature (pour le boss : après sa chute), en secondes */
export const VENUE: Record<LieuK, [number, number]> = { interim: [90, 150], fanfare: [180, 180], contrat: [260, 240] };
/** La Fanfare : durée, dégâts et vitesse en plus */
export const FANFARE = { t: 45, dmg: .12, v: .1 };
export const NOM_LIEU: Record<LieuK, string> = { interim: 'Les Intérimaires', fanfare: 'La Fanfare', contrat: 'Le Gros Contrat' };
const TOUR = [3510, 2730, 2080], CHATEAU = 5000, CADENCE_TOUR = 1.1, FONCE = 620, /** Un coup donné compte encore pour la victoire pendant ce temps-là */ CREDIT = 8;
/** Un Maître frappe plus fort que ses tours. Et toutes les huit secondes, son coup d'éclat : là où se tient le plus de monde, annoncé une seconde avant. Du foin chez Abel, un rugissement chez Richard, des chauves-souris chez Ella : seul le spectacle change. Repousser au lieu de clouer sur place faisait gagner Richard deux fois sur trois. */
export const MAITRE_B = 1.75, ECLAT = { tous: 8, avant: 1, r: 112, heros: .16, sbire: .45, cloue: 1.1 };
export const ECLATS: Record<ChateauId, 'ma-foin' | 'ma-rugit' | 'ma-brume'> = { ferme: 'ma-foin', cour: 'ma-rugit', minuit: 'ma-brume' };
/** Des murs à la mesure du nombre de joueurs par camp : à deux châteaux, puis à trois */
export const MURS = [.4, 2.3, 1.7], MURS3 = [.28, 1.25];
interface Role { pv: number; dmg: number; cad: number; portee: number; v: number; xp: number; mur: number; /** Part de vie qu'une tour lui enlève à chaque tir */ tour: number; tir?: boolean }
const ROLES: Record<RoleS, Role> = {
  fantassin: { pv: 62, dmg: 7, cad: 1, portee: 24, v: 88, xp: 1, mur: 1, tour: .42 }, tireur: { pv: 42, dmg: 10, cad: 1.7, portee: 165, v: 86, xp: 1, mur: .9, tour: .42, tir: true }, siege: { pv: 150, dmg: 18, cad: 1.5, portee: 30, v: 80, xp: 2, mur: 2.4, tour: .2 }, costaud: { pv: 520, dmg: 26, cad: 1.3, portee: 40, v: 76, xp: 4, mur: 2, tour: .09 },
  interim: { pv: 190, dmg: 15, cad: 1.1, portee: 30, v: 86, xp: 2, mur: 1.6, tour: .22 }, boss: { pv: 2600, dmg: 44, cad: 1.5, portee: 62, v: 66, xp: 14, mur: 0, tour: .03 },
};
/** Le boss sous contrat, seul devant une tour, la fait tomber en une vingtaine de coups. Un château lui en demande une bonne trentaine. */
const SAPE = { tour: TOUR[0] * .055, chateau: CHATEAU * .0297 };
/** Les sbires de chaque château : des monstres déjà dessinés. Seul le dessin change d'un camp à l'autre : même corps, même poids, même force. */
export const SBIRES: Record<ChateauId, Record<'fantassin' | 'tireur' | 'siege' | 'costaud', MobId>> = { ferme: { fantassin: 'lapin', tireur: 'cane', siege: 'belier', costaud: 'epouvantard' }, cour: { fantassin: 'geolier', tireur: 'douanier', siege: 'lion', costaud: 'noir' }, minuit: { fantassin: 'goule', tireur: 'squelette', siege: 'gargouille', costaud: 'recousu' } };
const TIRS: Record<ChateauId, ShotKind> = { ferme: 'rumeur', cour: 'tampon', minuit: 'os' };
/** Qui garde chaque camp : dessin, combien, vie, dégâts, portée */
const GARDES: Record<LieuK, { im: MobId[]; n: number; pv: number; dmg: number; portee: number; cad: number; v: number }> = { interim: { im: ['nain'], n: 3, pv: 190, dmg: 13, portee: 30, cad: 1.2, v: 92 }, fanfare: { im: ['banshee', 'gobelin'], n: 4, pv: 240, dmg: 15, portee: 30, cad: 1.2, v: 92 }, contrat: { im: ['roiescargot', 'mammouth', 'dragon'], n: 1, pv: 4200, dmg: 40, portee: 66, cad: 1.6, v: 78 } };

// Des sortes de plus, hors de la liste des monstres : ni bestiaire, ni tirage, ni tableau du jeu ne les voient.
const hors = (id: string, d: object) => Object.defineProperty(MOBS, id, { configurable: true, enumerable: false, value: { id, nom: id, pv: 1, degats: 0, vitesse: 0, portee: 0, cadence: 9, r: 16, xp: 0, or: 0, depuis: 1e9, poids: 0, taille: .56, ...d } });
hors('b_heros', { nom: 'Héros adverse', semi: true, vitesse: 90, portee: 26, r: 15 }); hors('b_renfort', { nom: 'Renfort adverse', vitesse: 90, r: 14 }); hors('b_tour', { nom: 'Tour', solide: true, r: 34 }); hors('b_chateau', { nom: 'Château', solide: true, r: 96 });
hors('b_fantassin', { nom: 'Sbire', vitesse: 88, portee: 24, r: 15 }); hors('b_tireur', { nom: 'Sbire', vitesse: 86, portee: 165, r: 14 }); hors('b_siege', { nom: 'Sbire', vitesse: 80, portee: 30, r: 18 }); hors('b_costaud', { nom: 'Sbire', semi: true, vitesse: 76, portee: 40, r: 23 });
hors('b_interim', { nom: 'Intérimaire', vitesse: 86, portee: 30, r: 15 }); hors('b_garde', { nom: 'Gardien', vitesse: 92, portee: 30, r: 16 }); hors('b_boss', { nom: 'Le Gros Contrat', boss: true, vitesse: 66, portee: 62, r: 42, taille: 1.1 });
/** Le monstre à dessiner */
export const visageB = (b: Bataille, m: Mob): MobId => { const q = m.b; if (!q) return m.k; if (q.im) return q.im; if (q.r === 'interim') return 'nain'; const S = q.c >= 0 ? SBIRES[planDe(b).chateaux[q.c].id] : null; return S && q.r in S ? S[q.r as keyof typeof S] : m.k; };
const K = { heros: 'b_heros' as MobId, renfort: 'b_renfort' as MobId, tour: 'b_tour' as MobId, chateau: 'b_chateau' as MobId, garde: 'b_garde' as MobId, boss: 'b_boss' as MobId };

/** À quelle bataille appartient une `Game` */
const OU = new WeakMap<Game, Bataille>();
export const batailleDe = (g: Game): Bataille | undefined => OU.get(g);
export const planDe = (b: Bataille): PlanB => PLANS[b.n];
const camps = (b: Bataille): number[] => b.g.map((_, c) => c);
/** Les autres camps */
export const autres = (b: Bataille, c: number): number[] => camps(b).filter((e) => e !== c);
export const tientB = (b: Bataille, c: number): boolean => !b.ko.includes(c);
const monstre = (b: Bataille, k: MobId, x: number, y: number, hp: number, dmg: number, m: BatMob): Mob => ({ id: b.next++, k, x, y, hp, max: hp, dmg, atk: rand(b) * .6, born: 0, stun: 0, slow: 0, vuln: 0, elite: false, face: 1, hit: 0, swing: 0, hop: 0, kx: 0, ky: 0, st: '', stT: 0, ax: 0, ay: 0, n: 0, nu: 1e9, b: m });

/** `equipes` : les joueurs de chaque château, deux ou trois. Un château sans personne se défend seul. */
export function newBataille(equipes: PlayerSetup[][], graine = 1): Bataille {
  const n = equipes.length === 3 ? 3 : 2, P = PLANS[n], vide = <T>(f: (c: number) => T): T[] => Array.from({ length: n }, (_, c) => f(c)), gros = Math.max(1, ...equipes.map((l) => l.length)), mu = n === 3 ? MURS3 : MURS, M = mu[Math.min(mu.length, gros) - 1];
  const b = { v: 1, t: 0, n, sb: vide(() => []), tr: vide(() => []), cib: vide(() => []), tirs: [], vague: PREMIERE, nv: 0, next: 1e7, score: vide(() => ({ k: 0, t: 0, s: 0, l: 0 })), leve: false, leveA: PATIENCE, fin: null, rs: graine, tour: 0, ko: [], lieux: P.lieux.map((l): EtatLieu => ({ ...l, st: 0, t: VENUE[l.k][0], pr: 0, par: -1, m: [] })), fanf: vide(() => 0), renf: [], marche: 0, M } as unknown as Bataille;
  b.g = equipes.map((l, c) => { const g = newGame(P.graine, l.map((p) => ({ ...p, contrats: [], zones: undefined, leg: [], heroes: p.heroes.map(({ niv: _n, ...h }) => h) }))); g.bat = c; g.rs = (graine * 7919 + c * 104729) | 0; OU.set(g, b);
    g.players.forEach((p, i) => { const o = pied(P, c, i), d = Math.hypot(P.x - P.chateaux[c].x, P.y - P.chateaux[c].y); p.dx = (P.x - P.chateaux[c].x) / d; p.dy = (P.y - P.chateaux[c].y) / d; for (const h of p.heroes) { for (const k of Object.keys(h.base) as (keyof typeof h.base)[]) h.base[k] *= QUART; delete h.leg; h.m = h.base; } va(p, o); refresh(p); for (const h of p.heroes) h.hp = h.max; delete p.chance; }); return g; });
  b.ch = P.chateaux.map((q, c) => monstre(b, K.chateau, q.x, q.y, CHATEAU * M, 0, { c, r: 'chateau', v: -1, n: 0, s: 0 }));
  for (const c of camps(b)) for (const v of voies(P, c)) P.tours.forEach((_, r) => { const q = placeTour(P, c, v, r); b.tr[c].push(monstre(b, K.tour, q.x, q.y, TOUR[r] * M, 0, { c, r: 'tour', v, n: r, s: 0 })); });
  protege(b); return b;
}
/** La bataille revient d'un fichier : les liens entre objets sont à refaire, les tirs en vol sont perdus */
export function repriseB(b: Bataille): Bataille { b.tirs = []; for (const g of b.g) OU.set(g, b); return b; }
/** Où se tient une équipe à son château : à côté, vers sa route. Le même endroit pour tous les camps, en tournant. */
function pied(P: PlanB, c: number, i = 0): { x: number; y: number } {
  const q = P.chateaux[c], d = Math.hypot(P.x - q.x, P.y - q.y), ux = (P.x - q.x) / d, uy = (P.y - q.y) / d, l = i % 2 ? 215 : -215, f = i > 1 ? -95 : 0; return { x: q.x - uy * l + ux * f, y: q.y + ux * l + uy * f };
}
/** Toute l'équipe d'un coup au même endroit */
function va(p: Party, o: { x: number; y: number }): void { p.x = o.x; p.y = o.y; p.heroes.forEach((h, j) => { h.x = o.x + (j - (p.heroes.length - 1) / 2) * 44; h.y = o.y + 14; }); }
export const auFoyer = (g: Game, o: { x: number; y: number }): boolean => { const b = OU.get(g); return !!b && g.bat !== undefined && dist(o, planDe(b).chateaux[g.bat]) < FOYER; };
/** Les tours tombent dans l'ordre, la plus avancée d'abord ; le château ne craint rien tant qu'une route n'est pas ouverte */
function protege(b: Bataille): void {
  const P = planDe(b); for (const c of camps(b)) { for (const m of b.tr[c]) { const cache = b.tr[c].some((o) => o.hp > 0 && o.b!.v === m.b!.v && o.b!.n > m.b!.n); m.prot = m.noir = cache; } const ferme = !b.leve && !voies(P, c).some((v) => ouverte(b, c, v)); b.ch[c].prot = b.ch[c].noir = ferme || !tientB(b, c); }
}
/** Plus une tour du camp `c` ne tient sur la route `v` */
export const ouverte = (b: Bataille, c: number, v: number): boolean => !b.tr[c].some((m) => m.hp > 0 && m.b!.v === v);
const dire = (b: Bataille, c: number, t: string, s: 'info' | 'boss' | 'bien' | 'evt'): void => { b.g[c].ev.push({ e: 't', t, s }); };
/** Une nouvelle, pour tous les camps */
export function nouvelleB(b: Bataille, a: Omit<Annonce, 'e'>): void { for (const g of b.g) g.ev.push({ e: 'bk', ...a } as Ev); }
/** Un joueur a perdu la liaison, ou l'a retrouvée : tout le monde le sait */
export function liaisonB(b: Bataille, id: string, on: boolean): void { for (const [c, g] of b.g.entries()) { const p = g.players.find((q) => q.id === id); if (!p || p.on === on) continue; p.on = on; p.ix = p.iy = 0; nouvelleB(b, { k: on ? 'revient' : 'part', c, n: p.name }); } }
/** Comment on nomme une route : à gauche ou à droite, ou vers quel château */
/** Une route, vue du château `c` : à gauche, à droite, ou vers qui elle mène */
export const coteB = (P: PlanB, c: number, v: number, /** Vers ce château */ e = enFace(P, c, v)): string => P.n === 2 ? v ? 'à droite' : 'à gauche' : `vers ${{ ferme: 'la Basse-Cour', cour: 'la Cour du roi', minuit: 'le Manoir de Minuit' }[P.chateaux[e].id]}`;
const cote = (b: Bataille, c: number, v: number): string => coteB(planDe(b), c, v);
/** Là où mène vraiment une route, pour les sbires du camp `c` : le château au bout ou, s'il est tombé, le suivant, par la route qui relie les deux */
function suite(b: Bataille, c: number, v: number): { e: number; v: number } | null {
  const P = planDe(b), e = enFace(P, c, v); if (tientB(b, e)) return { e, v }; const z = camps(b).find((x) => x !== c && x !== e && tientB(b, x)); return z === undefined ? null : { e: z, v: P.routes.findIndex((r) => (r.a === e && r.b === z) || (r.a === z && r.b === e)) };
}
/** Secondes à terre : court au début, long à la fin */
export const repos = (b: Bataille): number => 6 + Math.min(16, b.t / 60);
/** Une part de niveau, pour chaque joueur du camp : comptée sur le niveau attendu à cet instant, elle aide surtout ceux qui sont en retard */
const part = (b: Bataille, k: number): number => xpNeed(1 + b.t / 33) * k;
/** Une équipe seule ne tient qu'une route ; à plusieurs on tient les deux, et chacun reçoit tout */
const parVague = (g: Game): number => (g.players.length > 1 ? .3 : .52) * SALVE / 25; // réglé pour une vague toutes les 25 s
const enCommun = (g: Game): number => g.players.length > 1 ? .85 / (1 + (g.players.length - 1) * .4) : 1;
/** Les sbires et les gardiens durcissent toutes les trois minutes */
const durcit = (b: Bataille): [number, number] => { const k = Math.floor(b.t / 180); return [1 + .42 * k + .11 * k * k, 1 + .2 * k]; };
const cors = (b: Bataille, c: number): number => c >= 0 && b.fanf[c] > 0 ? 1 + FANFARE.dmg : 1;

// ---------- ce que le moteur du jeu demande à la bataille
/** Un coup part vers une cible de l'autre camp. Rend les dégâts d'un coup sur un héros ou un renfort, ou `null` : c'est un vrai monstre, le moteur continue avec `poids`. */
export function coupB(g: Game, m: Mob, v: number, pi: number, o: { crit?: boolean; kx?: number; ky?: number; k?: number; quiet?: boolean; h?: number }): number | null {
  const b = OU.get(g), q = m.b!; if (!b || (q.r !== 'heros' && q.r !== 'renfort')) return null; const f = b.g[q.c], p = g.players[pi]; v *= cors(b, g.bat!); if (q.r === 'renfort') { const r = f.minions.find((x) => x.id === q.q); if (!r) return 0; r.hp -= v; m.hp = r.hp; m.hit = .12; if (!o.quiet) g.ev.push({ e: 'd', x: Math.round(m.x), y: Math.round(m.y), v: Math.round(v), c: 0 }); return v; }
  const h = f.players[q.h![0]].heroes[q.h![1]]; if (h.dead > 0 || m.hp <= 0) return 0; const avant = h.hp + h.sh; if (p) h.frap = [g.bat!, pi, o.h ?? -1, b.t]; hurtHero(f, q.h![0], h, v * (m.vuln > 0 ? 1.3 : 1) * DUEL_B, K.heros); const n = Math.max(0, avant - Math.max(0, h.hp) - h.sh); m.hp = h.dead > 0 ? 0 : h.hp; if (n < .5) return 0; m.hit = .12;
  const moi = o.h !== undefined ? p?.heroes[o.h] : undefined; if (moi) moi.deg = (moi.deg ?? 0) + n; if (p) { p.agr = b.t; facheB(b, q.c, h, g.bat!, pi); }
  if (o.k) { const l = Math.hypot(o.kx ?? 0, o.ky ?? 0) || 1, k = Math.min(160, o.k * .4); m.kx += (o.kx ?? 0) / l * k; m.ky += (o.ky ?? 0) / l * k; }
  if (!o.quiet && n >= 1) g.ev.push({ e: 'd', x: Math.round(m.x), y: Math.round(m.y), v: Math.round(n), c: o.crit ? 1 : 0 }); return n;
}
/** Le héros `h` du camp `c` vient d'être frappé par une équipe : s'il est sous une de ses tours, elle ne lâchera plus cette équipe */
function facheB(b: Bataille, c: number, h: Hero, de: number, pi: number): void {
  for (const m of [...b.tr[c], b.ch[c]]) if (m.hp > 0 && d2(h, m) < porteeB(m) ** 2) { const l = m.b!.col ??= []; if (!l.some((q) => q[0] === de && q[1] === pi)) l.push([de, pi]); }
}
const porteeB = (m: Mob): number => PORTEE_TOUR + (m.b!.r === 'chateau' ? 60 : 0);
/** Une tour se moque des héros venus sans leurs sbires ; la fanfare fait frapper plus fort */
export function poidsB(g: Game, m: Mob): number { const b = OU.get(g), q = m.b!; if (!b) return 1; const k = cors(b, g.bat!); return (q.r !== 'tour' && q.r !== 'chateau') || b.sb[g.bat!].some((s) => s.hp > 0 && d2(s, m) < 330 * 330) ? k : .3 * k; }
/** Un héros tombe : le score va à la dernière équipe qui l'a frappé, et tout le monde l'apprend */
export function tombeB(g: Game, pi: number, h: Hero, killer: string): void {
  const b = OU.get(g); if (!b || b.fin) return; const c = g.bat!, f = h.frap && b.t - h.frap[3] < CREDIT ? h.frap : null; delete h.frap; let de: Annonce['de'];
  if (f) { const G = b.g[f[0]], p = G.players[f[1]], q = p.heroes[f[2]] ?? p.heroes[0]; b.score[f[0]].k++; q.kills++; de = [f[0], q.id, p.name]; for (const x of G.players) gainXp(G, x, part(b, x === p ? .45 : .2)); }
  nouvelleB(b, { k: 'mort', c, n: g.players[pi].name, h: h.id, ...(de ? { de } : { par: killer === K.tour || killer === K.chateau ? 'tour' : killer === K.garde || killer === K.boss ? 'garde' : 'sbire' }) });
  if (g.players.reduce((a, p) => a + p.heroes.length, 0) > 1 && g.players.every((p) => p.heroes.every((x) => x === h || x.dead > 0))) nouvelleB(b, { k: 'wipe', c });
}
/** Un sbire, une tour, un gardien ou un château tombe sous les coups d'une équipe (`pi`), ou d'un sbire (−1) */
export function abattuB(g: Game, m: Mob, pi: number, hi?: number): void {
  const b = OU.get(g); if (!b || !m.b) return; const q = m.b, p = g.players[pi], e = g.bat!; if (p) { p.kills++; const h = hi !== undefined ? p.heroes[hi] : undefined; if (h) h.kills++; } g.ev.push({ e: 'k', k: visageB(b, m), x: m.x, y: m.y, b: q.r === 'tour' || q.r === 'costaud' || m.k === K.boss ? 1 : 0 });
  if (q.r === 'tour') { b.score[e].t++; const v = cote(b, q.c, q.v); nouvelleB(b, { k: 'tour', c: q.c, vainc: e }); if (!q.n) { dire(b, e, `La route est ouverte ${coteB(planDe(b), e, q.v, q.c)} : à l’assaut du château !`, 'bien'); dire(b, q.c, `Plus une tour ${v} : défends le château !`, 'info'); } for (const x of g.players) gainXp(g, x, part(b, .8)); g.ev.push({ e: 'boom', k: 'feu', x: Math.round(m.x), y: Math.round(m.y - 20), r: 90 }); protege(b); return; }
  if (q.r === 'chateau') { chute(b, q.c, e); return; }
  if (q.r === 'garde') { if (p) for (const x of g.players) gainXp(g, x, part(b, (m.k === K.boss ? .5 : .1) / Math.sqrt(g.players.length))); return; }
  // l'expérience vole vers l'équipe la plus proche ; trop loin de tout le monde, elle est perdue
  if (p) b.score[e].s++; const R = ROLES[q.r as RoleS]; let to = -1, bd = FONCE * FONCE; g.players.forEach((x, i) => { const l = d2(x, m); if (alive(x) && l < bd) { bd = l; to = i; } }); if (to >= 0) drop(g, 'xp', m.x, m.y, part(b, parVague(g) / 6 * R.xp) / enCommun(g), to);
}
/** Un château tombe. À deux, c'est fini. À trois, ses joueurs continuent en fantômes, et les autres Maîtres s'impatientent. */
function chute(b: Bataille, c: number, par?: number): void {
  if (b.fin || !tientB(b, c)) return; b.ko.push(c); b.ch[c].hp = 0; delete b.ch[c].b!.ec; const reste = camps(b).filter((e) => tientB(b, e)); if (reste.length < 2) { b.fin = { c: reste[0] ?? c, t: b.t }; return; }
  for (const m of b.tr[c]) m.hp = 0; b.sb[c] = []; b.renf = b.renf.filter((r) => r.c !== c); /* les sbires qui venaient jusqu'ici continuent vers le château suivant, voir `sbire` */ if (!b.leve) b.leveA = Math.min(b.leveA, b.t + PRESSES);
  nouvelleB(b, { k: 'chateau', c, ...(par !== undefined && b.g[par].players[0] ? { de: [par, b.g[par].players[0].heroes[0].id, ''] as [number, HeroId, string] } : {}) }); dire(b, c, 'Ton château est tombé. Ton équipe continue en fantôme : va embêter les autres !', 'evt'); protege(b);
}
/** Ce que l'équipe vise d'abord : le plus proche, ou les héros d'en face s'ils sont à portée */
export const prefereB = (p: Party, m: Mob): number => p.vise && m.b?.r === 'heros' ? -500 : m.b?.r === 'tour' || m.b?.r === 'chateau' ? 40 : 0;
/** Un héros à terre ne revient qu'au château : tout de suite si son équipe y est, sinon il l'attend */
export const reposB = (g: Game, p: Party, h: Hero): void => { if (h.dead <= 0 || h.dead > ATTENTE - 10) h.dead = auFoyer(g, p) ? 0 : ATTENTE; };
/** Le cercle d'une attaque prête : il avance, se repose, et recommence. Rien ne part tout seul. */
export function cercleB(s: SkillState): void { s.pret = (s.pret ?? 0) + DT; s.ring += DT; if (s.ring >= RING + PAUSE_CERCLE) s.ring = DT; }
/** Au moment de l'appui, le cercle du joueur et celui du serveur doivent à peu près se ressembler : ici, un coup parfait blesse quelqu'un */
export const justeB = (s: SkillState, at: number): boolean => at >= SWEET[0] && at <= SWEET[1] && Math.abs(s.ring / RING - at) < .32;

// ---------- un pas
export function pasBataille(b: Bataille): void {
  if (b.fin) return; const C = camps(b); b.t += DT; b.vague -= DT; if (b.vague <= 0) { b.vague += SALVE; vague(b); } for (const c of C) if (b.fanf[c] > 0) b.fanf[c] -= DT;
  if (!b.leve && b.t >= b.leveA) { b.leve = true; protege(b); for (const c of C) dire(b, c, 'Les Maîtres se lèvent : les châteaux s’effritent !', 'boss'); }
  if (b.leve) { for (const c of C) if (tientB(b, c)) b.ch[c].hp -= b.ch[c].max * .0032 * DT; const bas = C.filter((c) => tientB(b, c) && b.ch[c].hp <= 0).sort((x, y) => b.ch[x].hp - b.ch[y].hp); for (const c of bas) chute(b, c); if (b.fin) return; }
  b.tour = (b.tour + 1) % b.g.length; const O = C.map((c) => (c + b.tour) % b.g.length); for (const c of O) prepare(b, c); for (const c of O) step(b.g[c]); for (const c of O) rend(b, c); if (b.fin) return;
  const w = placeOf(b.g[0]); for (const c of O) for (const m of b.sb[c]) if (m.hp > 0) sbire(b, m, w); ecarte(b); for (const l of b.lieux) lieu(b, l, w);
  for (const c of O) { for (const m of b.tr[c]) if (m.hp > 0) tour(b, m); if (tientB(b, c)) { tour(b, b.ch[c]); eclat(b, b.ch[c]); } } vole(b);
  for (const c of C) { b.sb[c] = b.sb[c].filter((m) => m.hp > 0); for (const p of b.g[c].players) { p.fanf = b.fanf[c] > 0 ? FANFARE.v : 0; foyer(b, b.g[c], p); trotte(b, c, p); } }
}
/** Personne autour et aucun coup reçu : l'équipe se met au trot. Le premier ennemi en vue l'arrête aussitôt. Les gardiens d'un camp ne comptent pas : ils ne viennent pas jusqu'à la route. */
function trotte(b: Bataille, c: number, p: Party): void {
  const libre = alive(p) && !p.rap && p.calme !== 0 && Math.hypot(p.ix, p.iy) > .3 && !b.g[c].mobs.some((m) => m.hp > 0 && !m.prot && d2(m, p) < (m.b?.r === 'garde' ? 260 : LOIN_B) ** 2); p.calme = 1; // un coup reçu, même arrêté par un bouclier, le remet à zéro
  p.libre = libre ? (p.libre ?? 0) + DT : 0; p.trot = p.libre > AVANT_TROT ? Math.min(1, (p.trot ?? 0) + DT / .8) : Math.max(0, (p.trot ?? 0) - DT * 4);
}
function leve(b: Bataille, c: number, r: RoleS, v: number, e: number, s: number): Mob { const R = ROLES[r], [pv, dmg] = durcit(b), o = surVoie(planDe(b), c, v, 170 + s), m = monstre(b, `b_${r}` as MobId, o.x, o.y, R.pv * pv * (r === 'boss' ? taille(b) : 1), R.dmg * dmg, { c, r, v, n: e, s: 200 + s }); m.born = .4; b.sb[c].push(m); return m; }
function vague(b: Bataille): void {
  const n = b.nv++, P = planDe(b); for (const c of camps(b)) if (tientB(b, c)) for (const v of voies(P, c)) {
    const o = suite(b, c, v); if (!o) continue; const l: [RoleS, number, number][] = [['fantassin', -36, 0], ['fantassin', 0, 14], ['fantassin', 36, 0], ['tireur', -20, -52], ['tireur', 20, -52]]; if (n % 6 === 5) l.push(['siege', 0, -96]); if (ouverte(b, o.e, o.v)) l.push(['costaud', 0, 52]);
    for (const r of b.renf) if (r.c === c && r.v === v && r.n > 0) { r.n--; l.push(['interim', -34, 86], ['interim', 0, 96], ['interim', 34, 86]); } for (const [r, k, s] of l) leve(b, c, r, v, k, s);
  }
  b.renf = b.renf.filter((r) => r.n > 0);
}
/** Avant le pas du camp `c` : la liste de ce qu'il peut frapper */
function prepare(b: Bataille, c: number): void {
  const l = b.cib[c], vus: Mob[] = [], E = autres(b, c);
  const cible = (k: MobId, r: RoleB, e: number, i: number, o: { x: number; y: number; hp: number; max: number; face: number }, plus: Partial<BatMob>): void => { const id = 2e7 + e * 1e6 + i; let m = l.find((q) => q.id === id); if (!m) { m = monstre(b, k, o.x, o.y, o.hp, 0, { c: e, r, v: -1, n: 0, s: 0, ...plus }); m.id = id; } m.x = m.b!.x = o.x; m.y = m.b!.y = o.y; m.hp = o.hp; m.max = o.max; m.face = o.face; for (const t of ['hit', 'vuln', 'slow'] as const) m[t] -= DT; vus.push(m); };
  for (const e of E) { const f = b.g[e]; f.players.forEach((p, i) => p.heroes.forEach((h, j) => { if (VIF(h)) cible(K.heros, 'heros', e, i * 10 + j, h, { h: [i, j] }); })); for (const q of f.minions) if (q.hp > 0 && q.k !== 'diablotin') cible(K.renfort, 'renfort', e, 100 + q.id % 9e5, q, { q: q.id }); }
  b.cib[c] = vus; b.g[c].mobs = [...E.flatMap((e) => [...b.sb[e].filter((m) => m.hp > 0), ...b.tr[e].filter((m) => m.hp > 0), ...(tientB(b, e) ? [b.ch[e]] : [])]), ...b.lieux.flatMap((q) => q.m.filter((m) => m.hp > 0)), ...vus];
}
/** Après le pas : ce que la cible a subi (poussée, étourdissement, gel) arrive au vrai héros, en plus court */
function rend(b: Bataille, c: number): void {
  for (const m of b.cib[c]) {
    const q = m.b!, f2 = Math.exp(-6 * DT); if (q.r === 'renfort') { m.kx = m.ky = 0; continue; } const p = b.g[q.c].players[q.h![0]], h = p.heroes[q.h![1]]; if (h.dead > 0) continue; let dx = (m.x - q.x!) * .45 + m.kx * DT, dy = (m.y - q.y!) * .45 + m.ky * DT; const l = Math.hypot(dx, dy); if (l > 9) { dx *= 9 / l; dy *= 9 / l; } h.x += dx; h.y += dy; m.kx *= f2; m.ky *= f2;
    if ((q.rep ?? 0) > 0) q.rep! -= DT; const dur = Math.max(m.stun, m.cn ?? 0, m.peur ?? 0, m.air ?? 0, m.perdu ?? 0); m.stun = 0; m.cn = m.peur = m.air = m.perdu = 0; if (dur > 0 && !((q.rep ?? 0) > 0)) { const s = Math.min(1.1, dur * .4); h.toile = Math.max(h.toile ?? 0, s); q.rep = s + 3; } // un répit : personne ne reste cloué sur place
    if (m.slow > 0) p.gel = Math.max(p.gel ?? 0, .12); m.st = '';
  }
}
type Cible = { m?: Mob; h?: [number, number, Hero]; q?: [number, Minion]; x: number; y: number; r: number };
function VIF(h: Hero): boolean { return h.dead <= 0 && !((h.inv ?? 0) > 0) && !h.ac; }
/** Le temps passe pour un monstre : coups reçus, ralenti, poussée. Vrai s'il ne peut rien faire ce pas-ci. */
function subit(b: Bataille, m: Mob, w: ReturnType<typeof placeOf>, E: number[]): boolean {
  if (m.born > 0) { m.born -= DT; return true; } m.hit -= DT; m.swing -= DT; m.vuln -= DT; m.slow -= DT; if ((m.air ?? 0) > 0) m.air! -= DT; const k = Math.exp(-6 * DT); m.x += m.kx * DT; m.y += m.ky * DT; m.kx *= k; m.ky *= k; if (m.stun > 0) { m.stun -= DT; bounds(m, w, 9); return true; } return E.some((e) => canard(b.g[e], m, w) || egare(b.g[e], m, w) || fuit(b.g[e], m, w));
}
/** Un sbire quitte sa route à cette distance d'un château tombé, et reprend la suivante aussi loin : il passe devant les ruines, sans marcher dessus */
const RUINES = 170;
/** Le sbire suit sa route. Il s'arrête pour les sbires d'en face, puis pour les tours, puis pour les héros. */
function sbire(b: Bataille, m: Mob, w: ReturnType<typeof placeOf>): void {
  const P = planDe(b), q = m.b!, E = autres(b, q.c), R = ROLES[q.r as RoleS], boss = q.r === 'boss'; if (subit(b, m, w, E)) return;
  if (P.n > 2 && q.de === undefined && q.s > P.routes[q.v].l - RUINES) { const e = enFace(P, q.c, q.v), o = tientB(b, e) ? null : suite(b, q.c, q.v); if (o) { q.v = o.v; q.de = e; q.s = RUINES; } } // le château au bout est tombé : il passe devant les ruines, et continue vers le suivant
  const D = q.de ?? q.c;
  let t: Cible | null = null, bd = 210 * 210, pres = 1e12; for (const e of E) { for (const o of b.sb[e]) if (o.hp > 0 && o.born <= 0) { const l = d2(o, m) * (o.id === m.n ? .7 : 1); if (l < pres) pres = l; if (l < bd) { bd = l; t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r }; } } for (const o of b.g[e].minions) if (o.hp > 0 && o.k !== 'diablotin') { const l = d2(o, m); if (l < bd) { bd = l; t = { q: [e, o], x: o.x, y: o.y, r: 14 }; } } }
  if (!t || boss) for (const e of E) if (tientB(b, e)) for (const o of [...b.tr[e], b.ch[e]]) if (o.hp > 0 && !o.prot && dist(o, m) < R.portee + MOBS[o.k].r + 150) t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r }; // le boss sous contrat vient pour les murs
  const pas = surVoie(P, D, q.v, q.s); if (!t && dist(m, pas) < 190) { let hd = 160 * 160; for (const e of E) b.g[e].players.forEach((p, i) => { for (const h of p.heroes) if (VIF(h)) { const l = d2(h, m); if (l < hd) { hd = l; t = { h: [e, i, h], x: h.x, y: h.y, r: 13 }; } } }); }
  const libre = !t && pres > LOIN_B * LOIN_B && !b.cib[q.c].some((o) => o.hp > 0 && d2(o, m) < LOIN_B * LOIN_B) && !E.some((e) => b.tr[e].some((o) => o.hp > 0 && !o.prot && d2(o, m) < LOIN_B * LOIN_B)), v = R.v * ALLURE * (m.slow > 0 ? boss ? .8 : .5 : 1) * (libre ? PRESSE : 1) * (b.fanf[q.c] > 0 ? 1 + FANFARE.v : 1) * DT; m.atk -= DT * (m.slow > 0 ? .7 : 1); const T = t as Cible | null;
  if (T) {
    m.n = T.m?.id ?? 0; const dx = T.x - m.x, dy = T.y - m.y, l = Math.hypot(dx, dy) || 1, la = R.portee + T.r + 6; if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1; if (l > la) { m.x += dx / l * v; m.y += dy / l * v; }
    else if (m.atk <= 0) { m.atk = R.cad; m.swing = .22; m.ax = dx / l; m.ay = dy / l; const mur = !!T.m && !!MOBS[T.m.k].solide, n = cors(b, q.c) * (boss && mur ? SAPE[T.m!.b!.r as 'tour' | 'chateau'] * b.M : m.dmg * (mur ? R.mur : T.h ? .6 : 1)); if (R.tir) tire(b, m, T, TIRS[P.chateaux[q.c].id], 250, n, visageB(b, m), 18, false); else blesse(b, q.c, T, n, visageB(b, m)); }
  } else {
    const a = surVoie(P, D, q.v, q.s - 20), z = surVoie(P, D, q.v, q.s + 20), u = Math.hypot(z.x - a.x, z.y - a.y) || 1, gx = pas.x - (z.y - a.y) / u * q.n, gy = pas.y + (z.x - a.x) / u * q.n, dx = gx - m.x, dy = gy - m.y, l = Math.hypot(dx, dy) || 1; if (l < 24) q.s += 30; else { m.x += dx / l * v; m.y += dy / l * v; if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1; }
  }
  bounds(m, w, 9);
}
function tire(b: Bataille, m: Mob, t: Cible, k: ShotKind, v: number, dmg: number, src: MobId, haut: number, gros: boolean): void { b.tirs.push({ id: b.next++, k, x: m.x, y: m.y - haut, a: 0, v, dmg, src, c: m.b!.c, gros, ...(t.m ? { m: t.m } : t.h ? { h: t.h } : { q: t.q }) }); }
/** Un coup qui ne vient pas d'un héros */
function blesse(b: Bataille, c: number, t: { m?: Mob; h?: [number, number, Hero]; q?: [number, Minion] }, n: number, src: MobId): void {
  if (t.h) { hurtHero(b.g[t.h[0]], t.h[1], t.h[2], n, src); return; } if (t.q) { t.q[1].hp -= n; return; } const m = t.m!; if (m.hp <= 0 || m.prot) return; m.hp -= n; m.hit = .1; if (m.hp <= 0 && c >= 0) abattuB(b.g[c], m, -1);
}
/** Une tour vise les sbires. Mais dès qu'une équipe frappe un héros sous elle, elle ne vise plus que les héros de cette équipe, jusqu'à ce qu'ils tombent ou sortent de sa zone. */
function tour(b: Bataille, m: Mob): void {
  m.hit -= DT; const q = m.b!, E = autres(b, q.c), R = porteeB(m), dedans = (h: Hero) => VIF(h) && d2(h, m) < R * R;
  if (q.col) { q.col = q.col.filter(([e, i]) => b.g[e].players[i]?.heroes.some(dedans)); if (!q.col.length) delete q.col; } if (q.vis) { const h = b.g[q.vis[0]].players[q.vis[1]]?.heroes[q.vis[2]]; if (!h || !dedans(h) || (q.col && !q.col.some(([e, i]) => e === q.vis![0] && i === q.vis![1]))) delete q.vis; }
  m.atk -= DT; if (m.atk > 0 && !(q.col && !q.vis)) return; let t: Cible | null = null, bd = R * R;
  const heros = (ok: (e: number, i: number) => boolean) => { for (const e of E) b.g[e].players.forEach((p, i) => { if (ok(e, i)) p.heroes.forEach((h, j) => { if (VIF(h)) { const l = d2(h, m); if (l < bd) { bd = l; t = { h: [e, i, h], x: h.x, y: h.y, r: 13 }; q.vis = [e, i, j]; } } }); }); };
  if (q.col) { if (q.vis) { const [e, i, j] = q.vis, h = b.g[e].players[i].heroes[j]; t = { h: [e, i, h], x: h.x, y: h.y, r: 13 }; } else heros((e, i) => q.col!.some((o) => o[0] === e && o[1] === i)); }
  if (m.atk > 0) return; // elle a déjà choisi, elle recharge encore
  if (!t) { delete q.vis; for (const e of E) { for (const o of b.sb[e]) if (o.hp > 0 && o.born <= 0) { const l = d2(o, m); if (l < bd) { bd = l; t = { m: o, x: o.x, y: o.y, r: MOBS[o.k].r }; } } for (const o of b.g[e].minions) if (o.hp > 0) { const l = d2(o, m); if (l < bd) { bd = l; t = { q: [e, o], x: o.x, y: o.y, r: 14 }; } } } } if (!t) heros(() => true);
  const T = t as Cible | null; if (!T) return; m.atk = CADENCE_TOUR; m.swing = .2; tire(b, m, T, 'bombe', 380, (q.r === 'chateau' ? MAITRE_B : 1) * (T.h ? T.h[2].max * MORSURE : T.q ? T.q[1].max * .4 : T.m!.max * ROLES[T.m!.b!.r as RoleS].tour), m.k, q.r === 'chateau' ? 130 : 92, true);
}
/** Le coup d'éclat d'un Maître */
function eclat(b: Bataille, m: Mob): void {
  const c = m.b!.c, o = m.b!.ec ??= { t: 0, x: 0, y: 0, v: 0 }, E = autres(b, c), R = porteeB(m), L = ECLAT.r, dit = (k: string) => b.g[0].ev.push({ e: 'x', k, x: Math.round(o.x), y: Math.round(o.y), p: -1 } as Ev); o.t -= DT;
  if (o.v <= 0) { // il choisit : l'endroit où la zone prend le plus de monde, un héros comptant pour quatre sbires
    if (o.t > 0) return; const l = E.flatMap((e) => [...b.g[e].players.flatMap((p) => p.heroes.filter(VIF).map((h) => ({ x: h.x, y: h.y, k: 4 }))), ...b.sb[e].filter((s) => s.hp > 0 && s.born <= 0).map((s) => ({ x: s.x, y: s.y, k: 1 }))]).filter((q) => d2(q, m) < R * R); let bn = 0; for (const q of l) { const n = l.reduce((a, z) => a + (d2(q, z) < L * L ? z.k : 0), 0); if (n > bn) { bn = n; o.x = q.x; o.y = q.y; } } if (bn) { o.t = ECLAT.tous; o.v = ECLAT.avant; dit('ma-arme'); } return;
  }
  o.v -= DT; if (o.v > 0) return; o.v = 0; dit(ECLATS[planDe(b).chateaux[c].id]); const la = (q: { x: number; y: number }, r = 0) => d2(q, o) < (L + r) ** 2;
  for (const e of E) {
    const G = b.g[e]; G.players.forEach((p, i) => { for (const h of p.heroes) if (VIF(h) && la(h)) { hurtHero(G, i, h, h.max * ECLAT.heros, K.chateau); if (h.dead <= 0) h.toile = Math.max(h.toile ?? 0, ECLAT.cloue); } });
    for (const q of G.minions) if (q.hp > 0 && la(q)) q.hp -= q.max * ECLAT.sbire;
    for (const s of b.sb[e]) if (s.hp > 0 && la(s, MOBS[s.k].r)) { const gros = s.b!.r === 'boss'; blesse(b, c, { m: s }, s.max * (gros ? .04 : ECLAT.sbire), m.k); if (!gros) s.stun = Math.max(s.stun, ECLAT.cloue); }
  }
}
function vole(b: Bataille): void {
  b.tirs = b.tirs.filter((s) => { const o = s.m ?? s.h?.[2] ?? s.q![1]; if (s.m ? s.m.hp <= 0 : s.h ? !VIF(s.h[2]) : s.q![1].hp <= 0) return false; const dx = o.x - s.x, dy = o.y - 16 - s.y, l = Math.hypot(dx, dy) || 1, p = s.v * DT; s.a = Math.atan2(dy, dx); if (l > p + 8) { s.x += dx / l * p; s.y += dy / l * p; return true; } blesse(b, s.c, s, s.dmg, s.src); if (s.gros) b.g[0].ev.push({ e: 'boom', k: 'feu', x: Math.round(o.x), y: Math.round(o.y - 6), r: 26 }); return false; });
}
/** Les sbires ne se marchent pas dessus */
function ecarte(b: Bataille): void { const l = b.sb.flat(); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j], dx = c.x - a.x, dy = c.y - a.y; if (dx > 70 || dx < -70 || dy > 70 || dy < -70) continue; const R = (MOBS[a.k].r + MOBS[c.k].r) * .9, u = Math.hypot(dx, dy) || 1; if (u < R) { const k = (R - u) * .25; a.x -= dx / u * k; a.y -= dy / u * k; c.x += dx / u * k; c.y += dy / u * k; } } }

// ---------- les camps à signer
/** Un boss à la mesure des équipes */
const taille = (b: Bataille): number => [.55, 1, 1.35, 1.6][Math.min(4, Math.max(...b.g.map((g) => g.players.length), 1)) - 1];
function lieu(b: Bataille, l: EtatLieu, w: ReturnType<typeof placeOf>): void {
  if (l.st === 0) { if (l.k === 'contrat' && b.marche > 0) { if (!b.sb.some((s) => s.some((m) => m.id === b.marche && m.hp > 0))) b.marche = 0; return; } l.t -= DT; if (l.t <= 0) reveille(b, l); return; }
  if (l.st === 1) { for (const m of l.m) if (m.hp > 0) garde(b, l, m, w); l.m = l.m.filter((m) => m.hp > 0); if (!l.m.length) { l.st = 2; l.pr = 0; l.par = -1; } return; }
  // le contrat est par terre : trois secondes dans le cercle. Un ennemi dedans bloque la signature, le cercle vide la défait.
  const la = camps(b).filter((c) => b.g[c].players.some((p) => p.heroes.some((h) => h.dead <= 0 && d2(h, l) < SIGNE_R * SIGNE_R))); if (la.length > 1) return; const c = la[0] ?? -1; if (c < 0 || (l.par !== c && l.pr > 0)) { l.pr = Math.max(0, l.pr - DT / SIGNE_T); if (!l.pr) l.par = -1; return; } l.par = c; l.pr += DT / SIGNE_T; if (l.pr >= 1) signe(b, l, c);
}
function reveille(b: Bataille, l: EtatLieu): void {
  const G = GARDES[l.k], [pv, dmg] = durcit(b), boss = l.k === 'contrat'; l.st = 1; if (boss) l.im = G.im[Math.floor(rand(b) * G.im.length)];
  l.m = Array.from({ length: G.n }, (_, i) => { const a = i / G.n * 6.283 + .5, r = boss ? 0 : 58, m = monstre(b, boss ? K.boss : K.garde, l.x + Math.cos(a) * r, l.y + Math.sin(a) * r * .8, G.pv * pv * taille(b), G.dmg * dmg, { c: NEUTRE, r: 'garde', v: -1, n: 0, s: 0, x: l.x + Math.cos(a) * r, y: l.y + Math.sin(a) * r * .8, im: l.im ?? G.im[i % G.im.length] }); m.born = .6; return m; });
  if (l.k !== 'interim') for (const c of camps(b)) dire(b, c, boss ? 'Le Gros Contrat t’attend au milieu de la carte. Celui qui le signe marche avec un boss.' : 'La Fanfare s’installe entre les routes.', 'evt');
}
/** Un gardien reste chez lui : il court après les héros trop proches, puis rentre se soigner */
function garde(b: Bataille, l: EtatLieu, m: Mob, w: ReturnType<typeof placeOf>): void {
  if (subit(b, m, w, camps(b))) return; const G = GARDES[l.k], q = m.b!, boss = l.k === 'contrat', crie = q.im === 'banshee', portee = crie ? 185 : G.portee; m.atk -= DT * (m.slow > 0 ? .7 : 1); const v = G.v * ALLURE * (m.slow > 0 ? boss ? .8 : .5 : 1) * DT;
  let t: Cible | null = null, bd = (m.hp < m.max ? 330 : 190) ** 2; for (const c of camps(b)) b.g[c].players.forEach((p, i) => { for (const h of p.heroes) if (VIF(h) && d2(h, l) < GARDE_R * GARDE_R) { const e = d2(h, m); if (e < bd) { bd = e; t = { h: [c, i, h], x: h.x, y: h.y, r: 13 }; } } });
  const T = t as Cible | null, o = T ?? { x: q.x!, y: q.y!, r: 0 }, dx = o.x - m.x, dy = o.y - m.y, e = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1;
  if (!T) { if (e > 8) { m.x += dx / e * Math.min(e, v * 1.5); m.y += dy / e * Math.min(e, v * 1.5); } m.hp = Math.min(m.max, m.hp + m.max * .12 * DT); return; }
  if (e > portee + T.r + 6) { m.x += dx / e * v; m.y += dy / e * v; } else if (m.atk <= 0) {
    m.atk = G.cad * (crie ? 1.7 : 1); m.swing = .25; m.ax = dx / e; m.ay = dy / e; if (crie) tire(b, m, T, 'cri', 230, m.dmg, m.k, 18, false); else if (!boss) blesse(b, NEUTRE, T, m.dmg, m.k);
    else { for (const c of camps(b)) b.g[c].players.forEach((p, i) => { for (const h of p.heroes) if (VIF(h) && d2(h, T) < 80 * 80) hurtHero(b.g[c], i, h, m.dmg, m.k); }); b.g[0].ev.push({ e: 'boom', k: 'terre', x: Math.round(T.x), y: Math.round(T.y), r: 80 }); }
  }
  bounds(m, w, 9);
}
/** La route la plus proche d'un endroit, parmi celles d'un camp */
function routeDe(b: Bataille, c: number, o: { x: number; y: number }): { v: number; s: number } {
  const P = planDe(b); let r = { v: voies(P, c)[0], s: 0 }, bd = 1e18; for (const v of voies(P, c)) for (let s = 0; s <= P.routes[v].l; s += 60) { const l = d2(surVoie(P, c, v, s), o); if (l < bd) { bd = l; r = { v, s }; } } return r;
}
function signe(b: Bataille, l: EtatLieu, c: number): void {
  l.st = 0; l.pr = 0; l.par = -1; l.t = VENUE[l.k][1]; b.score[c].l++; nouvelleB(b, { k: 'camp', c, l: l.k }); for (const x of b.g[c].players) gainXp(b.g[c], x, part(b, l.k === 'contrat' ? .8 : .35)); if (!tientB(b, c)) return; // un fantôme vide le camp, et c'est tout
  if (l.k === 'fanfare') b.fanf[c] = FANFARE.t; else if (l.k === 'interim') b.renf.push({ c, v: routeDe(b, c, l).v, n: 2 });
  else { // le boss part vers l'adversaire à qui il reste le plus de tours : s'acharner sur le plus faible rapporte moins
    const P = planDe(b), n = (e: number) => b.tr[e].filter((m) => m.hp > 0).length, L = voies(P, c).filter((v) => tientB(b, enFace(P, c, v))), f = (v: number) => b.n === 3 ? n(enFace(P, c, v)) : b.tr[enFace(P, c, v)].filter((m) => m.hp > 0 && m.b!.v === v).length, v = [...L].sort((x, y) => b.n === 3 ? f(y) - f(x) : f(x) - f(y))[0], m = leve(b, c, 'boss', v, 0, 0); m.x = l.x; m.y = l.y; m.b!.s = P.routes[v].l / 2; m.b!.im = l.im; b.marche = m.id;
  }
}
/** Au château on se soigne ; une équipe entière à terre y retourne ; le retour se prépare sans bouger ni prendre de coup */
function foyer(b: Bataille, g: Game, p: Party): void {
  const c = g.bat!, P = planDe(b), i = g.players.indexOf(p); if (!alive(p)) { delete p.rap; p.bas = (p.bas ?? 0) + DT; if (p.bas > 1.6 && !auFoyer(g, p)) { va(p, pied(P, c, i)); p.ix = p.iy = 0; } return; } delete p.bas;
  if (auFoyer(g, p)) { delete p.rap; for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * .13 * DT, true); return; }
  if (!p.rap) return; if (Math.hypot(p.ix, p.iy) > .2 || p.calme === 0) { /* elle a bougé, ou quelqu'un l'attaque : le moindre coup, même arrêté par un bouclier, met `calme` à zéro */ delete p.rap; g.ev.push({ e: 'x', k: 'rapnon', x: Math.round(p.x), y: Math.round(p.y), p: i }); return; } p.rap.t -= DT; if (p.rap.t <= 0) { delete p.rap; g.ev.push({ e: 'x', k: 'rapva', x: Math.round(p.x), y: Math.round(p.y), p: i }); va(p, pied(P, c, i)); g.ev.push({ e: 'x', k: 'rapla', x: Math.round(p.x), y: Math.round(p.y), p: i }); }
}
// ---------- commandes
/** « Rentrer » : l'équipe s'arrête net et prépare son retour. Une deuxième fois : elle y renonce. */
export function rappelle(b: Bataille, c: number, id: string): void { const g = b.g[c], p = g.players.find((q) => q.id === id); if (!p || !alive(p) || auFoyer(g, p)) return; if (p.rap) { delete p.rap; return; } p.ix = p.iy = 0; p.rap = { t: RAPPEL }; }
export function viseHeros(b: Bataille, c: number, id: string, v?: boolean): void { const p = b.g[c].players.find((q) => q.id === id); if (p) p.vise = v ?? !p.vise; }
/** Force d'une équipe à un instant donné, pour les robots et le tableau */
export const vigueur = (p: Party): number => p.heroes.reduce((a, h) => a + (h.dead > 0 ? 0 : h.hp / h.max * (HEROES[h.id].pv / 150 + 1)), 0) * (1 + p.lvl * .06);

// ---------- la fin
/** L'or d'une bataille : le temps passé (25 minutes au plus), les tours prises, les héros mis à terre par le camp, et une prime au vainqueur. À peu près autant par minute qu'une aventure. */
export const OR_B = { minute: 45, tour: 40, heros: 8, victoire: 300 };
export const orB = (t: number, tours: number, terre: number, gagne: boolean): number => t < 60 ? 0 : Math.round(Math.min(25, t / 60) * OR_B.minute + tours * OR_B.tour + Math.min(40, terre) * OR_B.heros + (gagne ? OR_B.victoire : 0));
/** Ce qu'une bataille jouée sur l'appareil peut rapporter au plus : le serveur coupe au-delà */
export const plafondB = (t: number): number => orB(t, 12, 40, true);
/** Ce que la page de fin raconte : le camp vainqueur (−1 : arrêtée avant la fin), le score et la vie de chaque château, et les équipes de chaque camp */
export interface FinB { n: 2 | 3; g: number; t: number; sc: ScoreB[]; vie: number[]; camps: Result[][] }
/** Le bilan : ni bestiaire, ni objets, ni exploits, ni record de survie. Une bataille ne compte que pour l'or et l'expérience des héros. */
export function finB(b: Bataille): FinB {
  const g = b.fin?.c ?? -1, camps = b.g.map((G, c) => results(G).map((r): Result => ({ id: r.id, name: r.name, t: Math.round(b.t), lvl: r.lvl, gold: orB(b.t, b.score[c].t, b.score[c].k, g === c), kills: r.kills, bosses: 0, chests: 0, pity: r.pity, fresh: [], items: [], team: r.team, best: r.best, cause: '', killer: g < 0 ? 'abandon' : g === c ? 'bravo' : 'chateau', hero: null, bilan: r.bilan, ...(r.epi ? { epi: r.epi } : {}), bat: 1 })));
  return { n: b.n, g, t: Math.round(b.t), sc: b.score.map((q) => ({ ...q })), vie: b.ch.map((m) => m.hp > 0 ? Math.max(1, Math.round(m.hp / m.max * 100)) : 0), camps };
}
/** Héros par joueur : trois quand il est seul de son camp, deux sinon */
export const herosB = (n: number): number => n < 2 ? 3 : 2;
