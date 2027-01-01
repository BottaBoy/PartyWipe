// Événements au hasard : poule aux œufs d'or, héros en cage, œuf de dragon, autel maudit et son arène, tombes agitées, procession d'escargots.
import { ALLURE, HEROES, HEROS_COFFRES, MOBS, type HeroId, type MobId, type ShotKind } from './data';
import { DT, addMob, alive, bounds, d2, dist, drop, givesLevels, hurtHero, inLine, nextFoe, ouvreCoffre, rollItem, speedOf, strike, worldOf, zone, type Game, type Hero, type Item, type Mob, type Party, type Pick, type Shot, type Zone } from './game';
import { cocon, estDonjon, type Donjon, type DonjonId } from './donjon';
import { SIZE, type World } from './map';
import { compte } from './contrats';
import { gain, laisse, leSac } from './trepas';
import { retient } from './acces';
import { histoire, objectif, porteDe } from './portes';
import { SIMPLES, chapitre, histoireSeule, simple } from './ombres';
import { fantome } from './tombes';
import { disent, vante } from './repliques';
import { between, pick, rand } from './rng';
import { areneRoi, averse as pics, bloc, pilone } from './trone';
import { areneConvoi, barriere, jardinier, percepteur } from './convoi';
import { areneGarou, garou, ombre, rentre } from './village';
import { areneArch, auteur, censeur, joue } from './archives';
import { areneSommet, crachat, enLit, papy } from './sommet';
import { etageDe, surPlat } from './falaises';
import { VERSAILLES, areneBois, eteignoir, eteint, nuee, timide, versailles } from './bois';
import { auCentre } from './labyrinthe';
import { REPIT_LAVE, braises, silence, sousLave, tisse } from './salles';

export type EvtId = 'poule' | 'cage' | 'oeuf' | 'autel' | 'tombes' | 'procession';
export const EVTS: EvtId[] = ['poule', 'cage', 'oeuf', 'autel', 'tombes', 'procession'];
export const EVT_NOM: Record<EvtId, string> = { poule: 'Poule aux œufs d’or', cage: 'Héros en cage', oeuf: 'Œuf de dragon', autel: 'Autel maudit', tombes: 'Tombes agitées', procession: 'Procession d’escargots' };
/** Ceux-là demandent de la place : pas entre deux étagères, et pas sur une terrasse */
const ALLEES: EvtId[] = ['tombes', 'procession'], TERRASSES: EvtId[] = ['oeuf', 'autel', 'procession'];
/** Temps laissé, en secondes */
const DUREE: Record<EvtId, number> = { poule: 25, cage: 80, oeuf: 75, autel: 80, tombes: 90, procession: 60 };
const DEBUT: Record<EvtId, string> = {
  poule: 'Tape dessus : chaque coup fait tomber de l’or. Elle file dans 25 secondes.', cage: 'Bats les geôliers, et le prisonnier se battra avec vous.', oeuf: 'Un œuf est tombé du nid. Rapporte-le avant sa mère.',
  autel: 'Reste à côté pour invoquer un démon. Ou pas.', tombes: 'Détruis-les toutes : les squelettes sortent de là.', procession: 'Le dernier porte un coffre. Approche-toi pour l’attaquer, ou laisse passer.',
};
const RATE: Record<EvtId, string> = {
  poule: 'La poule est partie placer son or ailleurs.', cage: 'Le prisonnier a été transféré. Il fait des signes.', oeuf: 'L’œuf a éclos. Il est rentré tout seul.',
  autel: 'L’autel s’est lassé d’attendre.', tombes: 'Les tombes se sont rendormies.', procession: 'La procession est passée. Elle arrivera jeudi.',
};
/** Objets posés sur le terrain. `pr` : progression de 0 à 1. `st` : état. */
export type ChoseKind = 'cage' | 'oeuf' | 'nid' | 'autelm' | 'porte' | 'paravent' | 'stele' | 'roi' | 'pilone' | 'cloche' | 'gens' | 'maison' | 'trace' | 'baton' | 'coquille' | 'salade' | 'panneau' | 'malle' | 'catalogue' | 'point' | 'torche' | 'lanterne' | 'bougie' | 'amas' | 'brasero' | 'dentier' | 'ancien';
/** Posés là pour une autre raison qu'un événement : la fin d'un événement ne les enlève pas */
const A_PART: ChoseKind[] = ['porte', 'paravent', 'stele', 'roi', 'pilone', 'cloche', 'gens', 'maison', 'trace', 'baton', 'coquille', 'salade', 'panneau', 'malle', 'catalogue', 'point', 'torche', 'lanterne', 'bougie', 'amas', 'brasero', 'dentier', 'ancien'];
/** Plantés là : ni une arène ni la fin d'un événement ne les déplacent */
export const PLANTES: MobId[] = ['pilone', 'ombre', 'percepteur', 'censeur'];
export interface Chose { id: number; k: ChoseKind; x: number; y: number; st: number; pr: number; hero?: HeroId; d?: DonjonId; /** Stèle : l'ami ; à Sainte-Méfiance : le numéro du villageois ; salade : sa sorte ; Dame Coquille : son côté */ nom?: string }
/** Compte à rebours du prochain, événement en cours, temps qui lui reste, équipe qui porte l'œuf, avancée de la procession */
export interface Evt { next: number; k: EvtId | ''; last: EvtId | ''; t: number; par: number; s: number; px: number; py: number; a: number }
export interface Arene { k: 'arene'; x: number; y: number; r: number; t: number; ph: number; mob: number; demon: MobId | '' }
export type Lieu = Arene | Donjon;
/** Ce qui attend dehors pendant une arène ou un donjon. x, y : où l'on ressortira */
export interface Dehors { mobs: Mob[]; shots?: Shot[]; zones?: Zone[]; picks?: Pick[]; neutres?: Mob[]; choses?: Chose[]; x?: number; y?: number }
export const RAYON = 330;

export const say = (g: Game, t: string, s: 'info' | 'boss' | 'bien' | 'evt' = 'info', to?: string) => g.ev.push(to ? { e: 't', t, s, to } : { e: 't', t, s });
/** Annonce d'une mission secondaire. `k` : de quoi la dessiner */
export const annonce = (g: Game, k: string, t: string) => g.ev.push({ e: 't', t, s: 'evt', k });
export const fx = (g: Game, k: string, x: number, y: number, p = -1): void => { if (k !== 'gagne' || !leSac()) /* un boss tombe : c'est son butin qui le dira */ g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p }); };
/** On est resté assez longtemps à côté : l'objet gonfle, éclate, et dit ce que ça a donné */
export const REUSSI = 1, FAUSSE = 0, RATE_G = 2, CHOISI = 3, MAUVAIS = 4, ENTRE = 5;
export const tenu = (g: Game, o: { x: number; y: number }, quoi = REUSSI): void => { fx(g, 'objok', o.x, o.y, quoi); };
/** Secondes laissées au grand mot avant d'entrer quelque part */
export const ECLOT = .7;
export const up = (g: Game) => g.players.filter(alive);
export const nearest = (g: Game, o: { x: number; y: number }): Party => [...up(g)].sort((a, b) => d2(a, o) - d2(b, o))[0] ?? g.players[0];
export const chose = (g: Game, k: ChoseKind, x: number, y: number, o: Partial<Chose> = {}): Chose => { const c: Chose = { id: g.next++, k, x: Math.round(x), y: Math.round(y), st: 0, pr: 0, ...o }; (g.choses ??= []).push(c); return c; };
export const find = (g: Game, k: ChoseKind) => g.choses?.find((c) => c.k === k);
const ofKind = (g: Game, ...k: MobId[]) => g.mobs.filter((m) => m.hp > 0 && k.includes(m.k));

/** Un endroit dégagé à une certaine distance, plutôt devant l'équipe */
export function coin(g: Game, p: { x: number; y: number; dx?: number; dy?: number }, r0: number, r1: number, libre = 90, marge = 200): { x: number; y: number } {
  const w = worldOf(g.seed), a0 = Math.atan2(p.dy ?? 0, p.dx ?? 1); let best = w.fal ? { x: p.x, y: p.y } : { x: SIZE / 2, y: SIZE / 2 }, bs = -1e9; const et = w.fal ? etageDe(p) : 0;
  for (let i = 0; i < 26; i++) {
    const a = a0 + (rand(g) - .5) * (i < 12 ? 2.6 : 6.283), r = between(g, r0, r1); let x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
    if (x < marge || y < marge || x > SIZE - marge || y > SIZE - marge) continue; if (w.murs) ({ x, y } = auCentre({ x, y })); // au milieu d'une allée
    let s = -i * .05; if (w.fal) s -= (etageDe({ x, y }) !== et ? 14 : 0) + (surPlat({ x, y }, Math.min(libre, 120)) ? 0 : 5); // sur la même terrasse, loin du vide
    for (const q of w.places) { const l = dist(q, { x, y }); if (l < libre + (q.k === 'chateau' ? 160 : 60)) s -= 6; } for (const q of w.rocks) if (dist(q, { x, y }) < libre + q.r) s -= 1; for (const q of g.choses ?? []) if (dist(q, { x, y }) < libre + 190) s -= 4;
    if (s > bs) { bs = s; best = { x, y }; }
  }
  return best;
}
/** Or et expérience d'un événement : ils jaillissent, puis filent vers l'équipe la plus proche */
export const pluie = (g: Game, x: number, y: number, n: number, or: number, xp: number, r = 60) => { const to = g.players.indexOf(nearest(g, { x, y })); for (let i = 0; i < n; i++) { const a = rand(g) * 6.283, q = 14 + rand(g) * r; drop(g, i % 2 && xp ? 'xp' : 'or', x + Math.cos(a) * q, y + Math.sin(a) * q * .8, i % 2 && xp ? xp : or, to); } };
/** Un objet pour chaque joueur, tiré pour lui seul : pas de partage, pas de dispute */
export function offre(g: Game, tirage: (p: Party) => Item): void { for (const p of g.players) { const it = tirage(p); p.items.push(it); gain(g, { e: 'coffre', to: p.id, quoi: 'butin', hero: null, or: 0, it }); } }

// ---------- déroulé
export const newEvt = (next: number): Evt => ({ next, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 });
export function evenements(g: Game): void {
  const e = (g.evt ??= newEvt(histoire(g) ? between(g, 70, 140) : between(g, 25, 40))); e.next -= DT;
  // un boss occupe déjà bien assez, sauf s'il n'y a plus rien d'autre à faire
  if (!e.k) { if (e.next <= 0 && !histoireSeule(g) && up(g).length && !chapitre(g) && (!objectif(g) || !g.mobs.some((m) => MOBS[m.k].boss))) lance(g); return; }
  e.t -= DT; SUITE[e.k](g, e);
  if (g.evt?.k && e.t <= 0) { if (e.k === 'poule' || e.k === 'tombes') for (const m of ofKind(g, 'pouledor', 'tombeau')) { fx(g, 'pouf', m.x, m.y); m.hp = 0; } fin(g, RATE[e.k]); }
}
/** Démarre un événement, au hasard ou choisi (essais de l'admin), près d'une équipe. Il remplace celui en cours. */
export function lance(g: Game, id?: EvtId, pres?: Party): boolean {
  if (g.lieu || g.over) return false; const e = (g.evt ??= newEvt(0)), act = up(g); if (!act.length) return false; if (e.k) { for (const m of ofKind(g, 'pouledor', 'tombeau')) m.hp = 0; fin(g); }
  const libres = HEROS_COFFRES.filter((h) => !g.players.some((p) => p.heroes.some((q) => q.id === h))), l = (simple(g) ? SIMPLES : EVTS).filter((k) => k !== e.last && (k !== 'autel' || !g.mj) && (k !== 'cage' || libres.length) && !(worldOf(g.seed).murs && ALLEES.includes(k)) && !(worldOf(g.seed).fal && TERRASSES.includes(k))), k = id ?? pick(g, l); if (k === 'cage' && !libres.length) return false;
  const p = pres ?? pick(g, act), min = Math.floor(g.t / 60), n = g.players.length - 1; Object.assign(e, { k, last: k, t: DUREE[k], next: simple(g) ? between(g, 130, 170) : histoire(g) ? between(g, 105, 140) : between(g, 65, 90), par: -1, s: 0, a: 0 });
  if (k === 'poule') { const q = coin(g, p, 190, 250, 40); const m = addMob(g, 'pouledor', q.x, q.y); m.fixe = true; fx(g, 'apparait', q.x, q.y); }
  if (k === 'cage') { const c = coin(g, p, 400, 520, 120), nb = 5 + Math.min(4, Math.floor(min / 3)) + n; chose(g, 'cage', c.x, c.y, { hero: pick(g, libres) }); for (let i = 0; i < nb; i++) { const a = i / nb * 6.283 + .4, m = addMob(g, 'geolier', c.x + Math.cos(a) * 66, c.y + Math.sin(a) * 50); m.fixe = m.dort = true; m.face = Math.cos(a) > 0 ? 1 : -1; } }
  if (k === 'oeuf') {
    const c = coin(g, p, 330, 420, 60), toC = Math.atan2(SIZE / 2 - c.y, SIZE / 2 - c.x), w = coin(g, { ...c, dx: Math.cos(toC), dy: Math.sin(toC) }, 1250, 1450, 90); chose(g, 'oeuf', c.x, c.y); chose(g, 'nid', w.x, w.y); }
  if (k === 'autel') { const c = coin(g, p, 330, 430, 210, RAYON + 60); chose(g, 'autelm', c.x, c.y); }
  if (k === 'tombes') { const c = coin(g, p, 380, 470, 190), nb = 3 + Math.min(2, Math.floor(min / 5)) + Math.ceil(n / 2), a0 = rand(g) * 6; for (let i = 0; i < nb; i++) { const a = a0 + i / nb * 6.283, m = addMob(g, 'tombeau', c.x + Math.cos(a) * 125, c.y + Math.sin(a) * 95); m.fixe = true; m.stT = 1 + i * .7; } e.px = c.x; e.py = c.y; }
  if (k === 'procession') {
    // elle passe devant l'équipe, de côté
    const a = Math.atan2(p.dy, p.dx), side = rand(g) < .5 ? 1 : -1, tour = (b: number) => { const vx = -Math.sin(b) * side, vy = Math.cos(b) * side, mx = p.x + Math.cos(b) * 170, my = p.y + Math.sin(b) * 170; return { a: Math.atan2(vy, vx), x: mx - vx * 560, y: my - vy * 560, x2: mx + vx * 560, y2: my + vy * 560 }; }, ok = (v: number) => v > 60 && v < SIZE - 60;
    let r = tour(a); for (let i = 1; i < 8 && !(ok(r.x) && ok(r.y) && ok(r.x2) && ok(r.y2)); i++) r = tour(a + i * .785);
    Object.assign(e, { px: r.x, py: r.y, a: r.a }); g.neutres = Array.from({ length: SUITE_N - 1 }, (_, i) => { const m = addMob(g, 'pelerin', r.x, r.y); g.mobs.pop(); m.born = 1; m.n = i; return m; }); const m = addMob(g, 'tresorier', r.x, r.y); m.born = 1; m.n = SUITE_N - 1; m.fixe = true;
  }
  annonce(g, k, DEBUT[k]); return true;
}
function fin(g: Game, t = '', s: 'info' | 'bien' = 'info'): void {
  const e = g.evt!; e.k = ''; e.t = 0; souffle(g); for (const p of g.players) delete p.lent; if (t) say(g, t, s);
  for (const c of g.choses ?? []) if (!A_PART.includes(c.k) && (c.k !== 'nid' || !t)) fx(g, 'pouf', c.x, c.y);
  g.choses = (g.choses ?? []).filter((c) => A_PART.includes(c.k)); g.neutres = []; g.mobs = g.mobs.filter((m) => { if (m.k === 'dragonne' || (m.k === 'tresorier' && m.fixe)) { if (m.k === 'dragonne') fx(g, 'pouf', m.x, m.y); return false; } if (m.fixe && m.k !== 'gardien' && m.k !== 'fantome' && !PLANTES.includes(m.k)) { m.fixe = m.dort = false; } return true; });
}
/** Le temps de souffler entre deux événements. S'il ne reste rien à faire sur la carte, le suivant arrive aussitôt après. */
export function souffle(g: Game): void { const e = g.evt; if (e && !histoire(g)) e.next = objectif(g) ? Math.max(e.next, 12) : 7; }
const SUITE_N = 9, ECART = 54, LONG = 1120;
/** À cette distance de l'équipe, le trésorier devient une cible. Plus loin, on le laisse passer. */
export const COFFRE_VISE = 150;
const SUITE: Record<EvtId, (g: Game, e: Evt) => void> = {
  poule(g) { if (!ofKind(g, 'pouledor').length) fin(g, 'La poule a pondu tout son capital.', 'bien'); },
  cage(g) {
    const c = find(g, 'cage'), l = g.mobs.filter((m) => m.hp > 0 && m.fixe && m.k === 'geolier'); if (!c?.hero) return fin(g);
    if (l.some((m) => m.dort) && (l.some((m) => m.hp < m.max) || up(g).some((p) => p.heroes.some((h) => h.dead <= 0 && d2(h, c) < 250 * 250)))) { for (const m of l) { m.dort = false; m.atk = between(g, .3, .9); } fx(g, 'garde', c.x, c.y); }
    if (l.length) return;
    const pi = g.players.indexOf(nearest(g, c)), d = HEROES[c.hero], min = g.t / 60, hp = d.pv * (2.2 + min * .28);
    g.minions.push({ id: g.next++, p: pi, x: c.x, y: c.y + 10, hp, max: hp, ttl: 60, atk: .4, dmg: d.force * (1.5 + min * .16), face: 1, swing: 0, hero: c.hero }); fx(g, 'libre', c.x, c.y, pi); retient(g, 'cage'); fin(g, `${d.nom} est libre et se bat avec vous pendant 1 minute.`, 'bien');
    for (const p of g.players) if (!p.owned.includes(c.hero) && rand(g) < .3) { p.owned.push(c.hero); p.fresh.push(c.hero); g.ev.push({ e: 'coffre', to: p.id, quoi: 'neuf', hero: c.hero, or: 0 }); }
  },
  oeuf(g, e) {
    const o = find(g, 'oeuf'), n = find(g, 'nid'), m = ofKind(g, 'dragonne')[0]; if (!o || !n) return fin(g);
    if (e.par >= 0 && !alive(g.players[e.par])) { delete g.players[e.par].lent; e.par = -1; }
    if (e.par < 0) {
      const p = up(g).find((q) => d2(q, o) < 46 * 46);
      if (p) {
        e.par = g.players.indexOf(p); fx(g, 'oeuf', o.x, o.y, e.par);
        if (!m) { const a = Math.atan2(o.y - n.y, o.x - n.x), q = addMob(g, 'dragonne', o.x + Math.cos(a) * 330, o.y + Math.sin(a) * 330); q.fixe = true; e.t = Math.max(e.t, 50); say(g, 'La mère arrive ! Elle est invincible : cours jusqu’au nid.', 'boss'); }
      } else if (m && m.born <= 0 && d2(m, o) < 44 * 44) return fin(g, 'La mère a repris son œuf. Elle sait où tu habites.');
    } else { const p = g.players[e.par]; p.lent = .9; o.x = Math.round(p.x); o.y = Math.round(p.y); }
    o.st = e.par + 1;
    if (e.par >= 0 && d2(o, n) < 62 * 62) { fx(g, 'gagne', n.x, n.y); fin(g, 'L’œuf est au nid. La mère remercie, de loin.', 'bien'); retient(g, 'oeuf', 1, e.par); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); }
  },
  autel(g, e) {
    const c = find(g, 'autelm'); if (!c) return fin(g); const n = up(g).filter((p) => d2(p, c) < 88 * 88).length;
    if (e.a > 0) { e.a -= DT; e.t = Math.max(e.t, 3); if (e.a <= 0) { fin(g); arene(g, c); } return; }
    c.pr = Math.max(0, Math.min(1, c.pr + (n ? DT / 4 : -DT / 5))); c.st = n; if (c.pr > 0) e.t = Math.max(e.t, 3); if (c.pr >= 1) { e.a = ECLOT; tenu(g, c); }
  },
  tombes(g, e) {
    const l = ofKind(g, 'tombeau'), min = g.t / 60; e.s = l.length;
    if (!l.length) { pluie(g, e.px, e.py, 14, 3 + Math.round(min * .8), 3 + Math.round(min * .5), 90); fx(g, 'gagne', e.px, e.py); return fin(g, 'Repos éternel, deuxième essai.', 'bien'); }
    const near = up(g).some((p) => d2(p, { x: e.px, y: e.py }) < 620 * 620);
    for (const m of l) { m.stT -= DT; if (m.stT > 0 || !near) continue; m.stT = Math.max(3.2, 5.2 - min * .15); if (ofKind(g, 'squelette').length > 7 + min + g.players.length * 2) continue; const a = rand(g) * 6.283, q = addMob(g, 'squelette', m.x + Math.cos(a) * 40, m.y + 12 + Math.abs(Math.sin(a)) * 22); q.born = .4; m.swing = .3; m.ax = 0; m.ay = -1; fx(g, 'terre', q.x, q.y); }
  },
  /** Rien ne touche les pèlerins tant qu'on n'attaque pas celui qui porte le coffre. Dès le premier coup, toute la file se fâche. */
  procession(g, e) {
    const l = g.neutres ?? [], c = Math.cos(e.a), s = Math.sin(e.a), tr = g.mobs.find((m) => m.k === 'tresorier' && m.hp > 0);
    if (!l.length) { if (!tr) fin(g); return; } // le combat a commencé : il faut battre le trésorier
    if (!tr || tr.hp < tr.max) {
      g.neutres = []; for (const q of l) { if (q.born) continue; q.born = .3; q.n = 0; q.st = ''; q.stT = 0; g.mobs.push(q); } if (tr) tr.fixe = false; e.t = 30;
      const o = tr ?? { x: e.px + c * (e.s - (SUITE_N - 1) * ECART), y: e.py + s * (e.s - (SUITE_N - 1) * ECART) }; fx(g, 'fache', o.x, o.y); say(g, 'Tu as touché au coffre. La procession est très déçue.', 'info'); return;
    }
    e.s += 46 * DT;
    for (const m of [...l, tr]) {
      const u = e.s - m.n * ECART, o = Math.sin(u / 95) * 24, la = u >= 0 && u <= LONG; m.x = e.px + c * u - s * o; m.y = e.py + s * u + c * o; m.face = c > 0 ? 1 : -1; m.hop += DT;
      // `born` met à l'abri de tout : le trésorier n'en sort que quand une équipe vient le voir de près
      m.born = !la ? 1 : m.k === 'tresorier' && !up(g).some((p) => d2(p, m) < COFFRE_VISE * COFFRE_VISE) ? .5 : 0; m.swing = 0;
    }
    if (e.s > LONG + SUITE_N * ECART) fin(g, RATE.procession);
  },
};

// ---------- comportements à part
export const IA: Partial<Record<MobId, (g: Game, m: Mob, w: World) => boolean | void>> = {
  cocon: (g, m) => cocon(g, m), fantome: (g, m) => fantome(g, m), bloc: (g, m) => bloc(g, m), pilone: (g, m) => pilone(g, m), ombre: (g, m) => ombre(g, m), garou: (g, m, w) => garou(g, m, w), percepteur: (g, m) => percepteur(g, m), jardinier: (g, m, w) => { const r = jardinier(g, m); if (r) bounds(m, w, 14); return r; }, timide: (g, m, w) => { timide(g, m); bounds(m, w, 9); return true; }, barriere: (g, m) => barriere(g, m), auteur: (g, m) => auteur(g, m), eteignoir: (g, m) => eteignoir(g, m), papy: (g, m) => papy(g, m) || (enLit(g, m) && (grand(g, m, 0), true)), censeur: (g, m, w) => { const r = censeur(g, m); if (r) bounds(m, w, 9); return r; },
  /** En procession, il marche au pas et ne se bat pas */
  tresorier: (g, m) => !!m.fixe,
  /** Le gardien ne s'éloigne pas de sa porte : il y retourne, et se repose */
  gardien(g, m, w) {
    const c = porteDe(g, m.id); if (!c || m.st) return false; const p = up(g).some((q) => d2(q, c) < 430 * 430); if (p) return false;
    const dx = c.x - m.x, dy = c.y + 62 - m.y, l = Math.hypot(dx, dy) || 1; if (l > 8) { m.x += dx / l * 90 * DT; m.y += dy / l * 90 * DT; m.face = dx > 0 ? 1 : -1; } m.hp = Math.min(m.max, m.hp + m.max * .03 * DT); bounds(m, w, 12); return true;
  },
  // --- événements
  /** Elle fuit, mais jamais trop loin : elle aime le public */
  pouledor(g, m, w) {
    m.stT -= DT; m.hop += DT; const p = nearest(g, m), l = dist(p, m) || 1, v = MOBS.pouledor.vitesse * ALLURE * (m.slow > 0 ? .55 : 1);
    // de temps en temps elle s'arrête pour vérifier ses œufs
    if (m.hop % 3 > 2.2 || l > 225) { if (l > 260) { m.x += (p.x - m.x) / l * v * DT; m.y += (p.y - m.y) / l * v * DT; } bounds(m, w, 9); return; }
    let a = Math.atan2(m.y - p.y, m.x - p.x) + Math.sin(m.hop * 2.6) * .9; const bx = SIZE / 2 - m.x, by = SIZE / 2 - m.y; if (Math.abs(bx) > SIZE / 2 - 170 || Math.abs(by) > SIZE / 2 - 170) a = Math.atan2(by, bx) + (m.id % 2 ? .9 : -.9);
    m.x += Math.cos(a) * v * DT; m.y += Math.sin(a) * v * DT; m.face = Math.cos(a) > 0 ? 1 : -1; bounds(m, w, 9);
  },
  // --- les costauds de la huitième minute
  /** Il prend la pose devant l'équipe, et baisse sa garde ; puis il est très en forme */
  lion(g, m) {
    m.stT -= DT;
    if (m.st === 'pose') { m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = 'fier'; m.stT = 5; } return true; }
    if (m.st === 'fier') { if (m.stT <= 0) { m.st = ''; m.stT = between(g, 5, 8); } return false; }
    const p = nearest(g, m); if (m.stT > 0 || d2(p, m) > 250 * 250) return false;
    m.st = 'pose'; m.stT = 1.7; m.face = p.x > m.x ? 1 : -1; fx(g, 'pose', m.x, m.y); vante(g, m.id); return true;
  },
  /** Trois flammes de suite, sur la même ligne */
  dragonneau(g, m) {
    if (m.n <= 0) return false; m.stT -= DT; if (m.stT > 0) return false; m.stT = .17; m.n--; const v = 215 * ALLURE;
    g.shots.push({ id: g.next++, k: 'flammeche', x: m.x + m.ax * 20, y: m.y - 24 + m.ay * 12, vx: m.ax * v, vy: m.ay * v, ttl: 1.6, r: 9, dmg: m.dmg * .55, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: m.elite, src: m.k }); if (m.n === 2) fx(g, 'crache', m.x, m.y); return false;
  },
  tombeau() { /* une tombe ne marche pas */ },
  /** La mère suit son œuf, un peu plus vite que celui qui le porte */
  dragonne(g, m, w) {
    const o = find(g, 'oeuf'), pi = g.evt?.par ?? -1, p = pi >= 0 ? g.players[pi] : null; if (!o) return; const dx = o.x - m.x, dy = o.y - m.y, l = Math.hypot(dx, dy) || 1, v = Math.max(MOBS.dragonne.vitesse * ALLURE, p ? speedOf(p) * 1.09 : 0) * (m.slow > 0 ? .55 : 1);
    if (l > 34) { m.x += dx / l * v * DT; m.y += dy / l * v * DT; } if (Math.abs(dx) > 4) m.face = dx > 0 ? 1 : -1; m.atk -= DT;
    if (m.atk <= 0 && g.players.some((q) => q.heroes.some((h) => h.dead <= 0 && dist(h, m) < 60))) { m.atk = MOBS.dragonne.cadence; m.swing = .25; m.ax = dx / l; m.ay = dy / l; strike(g, m, (h) => dist(h, m) < 66, m.dmg); }
    bounds(m, w, 20, true);
  },
};

// ---------- arène de l'autel maudit
export function arene(g: Game, c: { x: number; y: number }, demon: MobId | '' = '', rayon = RAYON, mot = 'L’arène se ferme. Personne ne sort avant la fin.'): void {
  g.lieu = { k: 'arene', x: c.x, y: c.y, r: rayon, t: 0, ph: 0, mob: 0, demon }; g.dehors = { mobs: g.mobs }; g.mobs = []; g.shots = []; g.zones = g.zones.filter((z) => !z.foe);
  for (const m of g.dehors.mobs) { if (PLANTES.includes(m.k)) continue; const dx = m.x - c.x, dy = m.y - c.y, l = Math.hypot(dx, dy) || 1, r = rayon + 34 + MOBS[m.k].r + (m.id % 5) * 9; if (l < r) { m.x = c.x + dx / l * r; m.y = c.y + dy / l * r; } m.st = ''; m.kx = m.ky = 0; m.stun = 0; m.face = c.x > m.x ? 1 : -1; }
  // toutes les équipes sont appelées dans l'arène, chacune de son côté
  g.players.forEach((p, i) => { const a = g.players.length === 1 ? Math.atan2(p.y - c.y, p.x - c.x) : i / g.players.length * 6.283 + 1.57, ici = d2(p, c) < 100 * 100; if (!ici) { fx(g, 'appel', p.x, p.y, i); move(p, c.x + Math.cos(a) * 130, c.y + Math.sin(a) * 105); fx(g, 'appel', p.x, p.y, i); } });
  for (const q of g.minions) { const p = g.players[q.p]; q.x = p.x + 20; q.y = p.y + 20; }
  fx(g, 'arene', c.x, c.y); say(g, mot, 'boss');
}
/** Déplace une équipe d'un coup */
export function move(p: Party, x: number, y: number): void { const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; if (Math.hypot(h.x - x, h.y - y) > 120) { h.x = x; h.y = y; } } }
export const enArene = (g: Game): boolean => g.lieu?.k === 'arene';
export function areneStep(g: Game): void {
  const L = g.lieu as Arene; L.t += DT; g.hors = (g.hors ?? 0) + DT; g.wave += DT; if (L.demon === 'lichen') return areneRoi(g, L); if (L.demon === 'garou') return areneGarou(g, L); if (L.demon === 'barriere') return areneConvoi(g, L); if (L.demon === 'auteur') return areneArch(g, L); if (L.demon === 'eteignoir') return areneBois(g, L); if (L.demon === 'papy') return areneSommet(g, L);
  if (L.ph === 0 && L.t > 1.8) {
    const r = rand(g), k = L.demon || (r < .2 ? 'feufollet' : r < .8 ? 'demonmoyen' : 'belze'); L.demon = k; const p = nearest(g, L), a = Math.atan2(L.y - p.y, L.x - p.x), m = addMob(g, k, L.x + Math.cos(a) * 60, L.y + Math.sin(a) * 60 + 10); L.mob = m.id; L.ph = 1; if (k !== 'feufollet') disent(g, 'boss'); fx(g, 'demon', m.x, m.y);
    say(g, k === 'feufollet' ? 'Un mini feu follet ! L’autel s’excuse.' : k === 'demonmoyen' ? 'Un démon moyen. Il a eu 12 sur 20.' : k === 'belze' ? 'Belzé Ki Buth, roi des démons, daigne se déplacer.' : `${MOBS[k].nom} entre dans l’arène !`, 'boss');
  } else if (L.ph === 1 && !g.mobs.some((m) => m.id === L.mob && m.hp > 0)) {
    const min = age(g) / 60; L.ph = 2; L.t = 0; for (const m of g.mobs) { m.hp = 0; fx(g, 'pouf', m.x, m.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0);
    if (L.demon === 'feufollet') { pluie(g, L.x, L.y, 8, 3 + Math.round(min * .8), 0); say(g, 'C’était donc ça, le démon.', 'bien'); }
    else if (L.demon === 'demonmoyen') { pluie(g, L.x, L.y, 8, 3 + Math.round(min), 4 + Math.round(min)); say(g, 'Le démon moyen repasse au rattrapage.', 'bien'); ouvreCoffre(g, L.x, L.y + 30); }
    else if (L.demon !== 'belze') { if (L.demon && MOBS[L.demon].grand) say(g, `${MOBS[L.demon].nom} est vaincu !`, 'bien'); } // boss d'essai : pas le butin de Belzé
    else laisse(g, { id: L.mob, k: 'belze', x: L.x, y: L.y }, () => { for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); } const s = leSac()!; pluie(g, s.x, s.y, 18, 4 + Math.round(min * 1.2), 5 + Math.round(min)); say(g, 'Belzé Ki Buth a été buté. Deux niveaux de plus !', 'bien'); offre(g, () => ({ ...rollItem(g, 0), r: rand(g) < .4 ? 2 : 1 })); for (const p of g.players) givesLevels(g, p, 2); });
  } else if (L.ph === 2 && L.t > 2.2) fermeArene(g, L);
}
/** Fin de l'arène : le public se disperse avant de se souvenir qu'il est fâché */
export function fermeArene(g: Game, L: Arene): void {
  const back = g.dehors?.mobs ?? []; for (const m of back) { if (MOBS[m.k].boss || PLANTES.includes(m.k)) continue; m.stun = Math.max(m.stun, 1.6); for (const p of up(g)) { const l = dist(m, p) || 1; if (l < 300) { m.x = p.x + (m.x - p.x) / l * 300; m.y = p.y + (m.y - p.y) / l * 300; } } }
  g.mobs = [...back, ...g.mobs.filter((m) => m.hp > 0)]; g.lieu = null; g.dehors = null; fx(g, 'arenefin', L.x, L.y); rentre(g);
}
/** Temps qui compte pour la difficulté : le séjour dans une arène ou un donjon n'en fait pas partie */
export const age = (g: { t: number; hors?: number }): number => g.t - (g.hors ?? 0);

// ---------- grands boss : une suite de coups, chacun annoncé par une zone rouge
/** `vise` pose l'annonce, `frappe` arrive après `dur` secondes. dur 0 : il continue de marcher. */
interface Grand { dur: number; repos: number; roule?: { v: number; t: number; r: number; k: number }; vise: (g: Game, m: Mob, t: Hero, c: number, s: number) => void; frappe?: (g: Game, m: Mob) => void }
const chute = (g: Game, m: Mob, x: number, y: number, r: number, dur: number, k = 1) => zone(g, { k: 'alerte', x, y, r, dur, dmg: m.dmg * k, foe: true, mob: m.id, w: 1 });
/** Une zone sur chaque équipe, puis d'autres au hasard autour */
const averse = (g: Game, m: Mob, n: number, r: number, dur: number, k: number) => { for (const p of up(g)) for (let i = 0; i < n; i++) { const a = rand(g) * 6.283, q = i ? between(g, 60, 190) : 0; chute(g, m, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, r, dur + i * .13, k); } };
export const GRANDS: Partial<Record<MobId, Grand[]>> = {
  demonmoyen: [
    { dur: .95, repos: 2.3, roule: { v: 480, t: .62, r: 48, k: 1.35 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 330, w: 42, a: Math.atan2(s, c), dur: .95, foe: true, mob: m.id }); } },
    { dur: 0, repos: 2.6, vise: (g, m) => averse(g, m, 3, 54, 1.3, 1) },
    { dur: .9, repos: 2.4, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 118, dur: .9, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 124, m.dmg * 1.3); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 118 }); } },
  ],
  // --- montagne : Maurice sort du château, comme les autres
  mammouth: [
    { dur: 1.05, repos: 2.4, roule: { v: 450, t: .8, r: 60, k: 1.4 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'barrit', m.x, m.y); zone(g, { k: 'ligne', x: m.x, y: m.y, r: 396, w: 57, a: Math.atan2(s, c), dur: 1.05, foe: true, mob: m.id }); } },
    { dur: 1.1, repos: 2.2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 262, w: .52, a: Math.atan2(s, c), dur: 1.1, foe: true, mob: m.id }); }, frappe: (g, m) => { // un grand coup de trompe, plein de neige
      const a = Math.atan2(m.ay, m.ax), dans = (o: { x: number; y: number }) => { let e = Math.atan2(o.y - m.y, o.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(o, m) < 268 && Math.abs(e) < .55; }; strike(g, m, dans, m.dmg * 1.15); for (const p of up(g)) if (dans(p)) p.gel = 2.2; g.ev.push({ e: 'boom', k: 'rhume', x: m.x + m.ax * 130, y: m.y + m.ay * 130, r: 118 }); for (let i = 1; i < 4; i++) zone(g, { k: 'givre', x: m.x + m.ax * 72 * i, y: m.y + m.ay * 72 * i, r: 30 + i * 10, dur: 3.4, every: .5, dmg: m.dmg * .2, foe: true, mob: m.id }); } },
    { dur: .95, repos: 2.3, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 138, dur: .95, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 144, m.dmg * 1.25); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 138 }); averse(g, m, 3, 52, 1.25, .9); } },
  ],
  // --- le trône : la dragonne d'os
  ossidraga: [
    { dur: 1.1, repos: 2.1, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 268, w: .52, a: Math.atan2(s, c), dur: 1.1, foe: true, mob: m.id }); }, frappe: (g, m) => { // un souffle glacé, avec un peu de poussière
      const a = Math.atan2(m.ay, m.ax), dans = (o: { x: number; y: number }) => { let e = Math.atan2(o.y - m.y, o.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(o, m) < 274 && Math.abs(e) < .54; }; strike(g, m, dans, m.dmg * 1.3); for (const p of up(g)) if (dans(p)) p.gel = 1.8; g.ev.push({ e: 'boom', k: 'rhume', x: m.x + m.ax * 132, y: m.y + m.ay * 132, r: 118 }); for (let i = 1; i < 4; i++) zone(g, { k: 'givre', x: m.x + m.ax * 72 * i, y: m.y + m.ay * 72 * i, r: 30 + i * 10, dur: 3.2, every: .5, dmg: m.dmg * .2, foe: true, mob: m.id }); } },
    { dur: .7, repos: 2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'secoue', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); for (let i = 0; i < 12; i++) lancer(g, m, 'os', a + i * .5236, 200, 10, .95); } }, // elle se secoue : il en tombe
    { dur: 1, repos: 2.2, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 146, dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 152, m.dmg * 1.15); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 146 }); fx(g, 'bourrasque', m.x, m.y); for (const p of up(g)) { const l = dist(p, m) || 1; if (l < 330) { const k = (330 - l) * .45; p.x += (p.x - m.x) / l * k; p.y += (p.y - m.y) / l * k; } } } },
    { dur: 0, repos: 2.3, vise: (g, m) => pics(g, m, 5, 54, 1.3, 1) },
  ],
  // --- donjons
  balourd: [
    { dur: .9, repos: 1.9, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; const a = Math.atan2(s, c); for (const e of m.hp < m.max * .5 ? [-.42, 0, .42] : [0]) zone(g, { k: 'ligne', x: m.x, y: m.y, r: 430, w: 27, a: a + e, dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'fouet', m.x, m.y); for (const z of g.zones.filter((q) => q.mob === m.id && q.k === 'ligne')) for (const u of [.45, .8]) zone(g, { k: 'flammes', x: z.x + Math.cos(z.a) * z.r * u, y: z.y + Math.sin(z.a) * z.r * u, r: 36, dur: 3, every: .5, dmg: m.dmg * .26, foe: true, mob: m.id }); bandes(g, m, 1.2); } },
    { dur: 1, repos: 1.3, vise: (g, m, t) => { m.ax = t.x; m.ay = t.y; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 112, dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < 118, m.dmg * 1.4); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 112 }); m.stun = 2.4; m.vuln = 2.4; fx(g, 'trebuche', m.x, m.y); } }, // il s'est pris les pieds dans son fouet : c'est le moment
    { dur: 0, repos: 2.3, vise: (g, m) => { averse(g, m, 5, 56, 1.3, 1); fx(g, 'tape', m.x, m.y); } },
    { dur: 1.3, repos: 2.2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'casque', m.x, m.y); for (const a of RAIS) zone(g, { k: 'ligne', x: m.x, y: m.y, r: 540, w: 27, a: Math.atan2(s, c) + a, dur: 1.4, foe: true, mob: m.id }); }, frappe: (g, m) => bandes(g, m, 1.2) },
    { dur: 0, repos: 2.2, vise: (g, m) => { if (ofKind(g, 'chauvesouris').length > 8 + g.players.length * 2) return averse(g, m, 5, 56, 1.3, 1); const n = 4 + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = addMob(g, 'chauvesouris', m.x + Math.cos(a) * 80, m.y + Math.sin(a) * 62); q.fixe = true; } fx(g, 'releve', m.x, m.y); } },
  ],
  moine: [
    { dur: .55, repos: 1.7, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'chut', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax), n = 5 + Math.min(3, m.cafe ?? 0); for (let i = 0; i < n; i++) lancer(g, m, 'livrevole', a + (i - (n - 1) / 2) * .24, 235, 11, 1); } },
    { dur: 0, repos: 2.1, vise: (g, m) => averse(g, m, 4 + Math.min(3, m.cafe ?? 0), 56, 1.3, 1.05) },
    { dur: 1.5, repos: 1.2, vise: (g, m) => fx(g, 'cafe', m.x, m.y), frappe: (g, m) => { m.cafe = Math.min(3, (m.cafe ?? 0) + 1); fx(g, 'cafe2', m.x, m.y); } },
    { dur: 2.8, repos: 1.6, vise: (g, m) => { if (!silence(g, m, 2.8)) averse(g, m, 4, 56, 1.3, 1.05); } }, // « Silence ! » : la volée part en même temps que son geste
    { dur: .6, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'chut', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); for (let i = 0; i < 12; i++) lancer(g, m, 'livrevole', a + i * .5236, 190, 11, 1); } },
  ],
  golem: [
    { dur: 1, repos: 2.1, roule: { v: 430, t: .7, r: 62, k: 1.4 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 370, w: 58, a: Math.atan2(s, c), dur: 1, foe: true, mob: m.id }); } },
    { dur: 3.1, repos: 2.7, vise: (g, m) => { fx(g, 'ventre', m.x, m.y); if (!braises(g, 3.1)) averse(g, m, 4, 58, 1.35, 1); } }, // il renverse ses braises, puis il admire
    { dur: 0, repos: 2.7, vise: (g, m) => { for (const p of up(g)) for (let i = 0; i < 3; i++) { const a = rand(g) * 6.283, q = i ? between(g, 110, 200) : 0; zone(g, { k: 'alerte', x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, r: 88, dur: 1.45 + i * .15, dmg: m.dmg, foe: true, mob: m.id, w: 1, suite: 4.5 }); } } },
    { dur: 1.35, repos: 2.4, vise: (g, m) => { // la grille du barbecue : des bandes en travers de l'arène
      const p = nearest(g, m), v = rand(g) < .5, a = v ? Math.PI / 2 : 0; for (let i = -2; i <= 2; i++) { const o = i * 150; zone(g, { k: 'ligne', x: v ? p.x + o : p.x - 520, y: v ? p.y - 520 : p.y + o, r: 1040, w: 30, a, dur: 1.45, foe: true, mob: m.id }); } }, frappe: (g, m) => bandes(g, m, 1.15) },
    { dur: 1, repos: 2.2, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 150, dur: 1, foe: true, mob: m.id }); fx(g, 'ventre', m.x, m.y); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 156, m.dmg * 1.35); g.ev.push({ e: 'boom', k: 'feu', x: m.x, y: m.y, r: 150 }); } },
  ],
  aragne: [
    { dur: .85, repos: 1.9, vise: (g, m) => { for (const p of up(g)) { const l = p.heroes.filter((h) => h.dead <= 0 && !((h.toile ?? 0) > 0)); for (let i = 0; i < (g.players.length > 1 ? 1 : 2) && l.length; i++) { const h = l.splice(Math.floor(rand(g) * l.length), 1)[0]; zone(g, { k: 'fil', x: m.x, y: m.y, r: 480, w: 9, a: Math.atan2(h.y - m.y, h.x - m.x), dur: .95, foe: true, mob: m.id }); } } }, frappe: (g, m) => { for (const z of g.zones) if (z.mob === m.id && z.k === 'fil') lancer(g, m, 'fil', z.a, 430, 12, 0); } },
    { dur: .95, repos: 2, vise: (g, m, t) => { m.ax = t.x; m.ay = t.y; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 104, dur: .95, foe: true, mob: m.id }); }, frappe: (g, m) => { m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < 110, m.dmg * 1.35); g.ev.push({ e: 'boom', k: 'choc', x: m.x, y: m.y, r: 104 }); } },
    { dur: 0, repos: 1.9, vise: (g, m) => { fx(g, 'tricot', m.x, m.y); if (!tisse(g, 1.5)) averse(g, m, 4, 56, 1.3, 1); } }, // ses fils coupent l'arène en morceaux
    { dur: 0, repos: 2.2, vise: (g, m) => averse(g, m, 4, 56, 1.3, 1) },
    { dur: 0, repos: 2.4, vise: (g, m) => { if (ofKind(g, 'arachnee').length > 9 + g.players.length * 2) return averse(g, m, 5, 56, 1.3, 1); const n = 4 + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = addMob(g, 'arachnee', m.x + Math.cos(a) * 74, m.y + Math.sin(a) * 60); q.fixe = true; } fx(g, 'tricot', m.x, m.y); } },
  ],
  // --- Sainte-Méfiance : il s'excuse à chaque coup de griffe
  garou: [
    { dur: .72, repos: 1.5, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 214, w: .72, a: Math.atan2(s, c), dur: .72, foe: true, mob: m.id }); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < 220 && Math.abs(e) < .74; }, m.dmg * 1.35); m.swing = .25; fx(g, 'griffes', m.x + m.ax * 104, m.y + m.ay * 104, Math.round((a + 7) * 100)); } },
    { dur: .9, repos: 1.7, vise: (g, m, t) => { m.ax = t.x; m.ay = t.y; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 98, dur: .9, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'bond', m.x, m.y); m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < 104, m.dmg * 1.4); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 98 }); } },
    { dur: 0, repos: 2.1, vise: (g, m) => { fx(g, 'hurle', m.x, m.y); if (ofKind(g, 'louveteau').length > 8 + g.players.length * 2) return averse(g, m, 4, 56, 1.3, 1); const n = 4 + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.n, L = g.lieu, R = L?.k === 'arene' ? L.r - 40 : 330, q = addMob(g, 'louveteau', (L?.k === 'arene' ? L.x : m.x) + Math.cos(a) * R, (L?.k === 'arene' ? L.y : m.y) + Math.sin(a) * R); q.fixe = true; } } },
    { dur: .95, repos: 2, roule: { v: 520, t: .66, r: 50, k: 1.35 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 378, w: 44, a: Math.atan2(s, c), dur: .95, foe: true, mob: m.id }); } },
    { dur: .75, repos: 1.9, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'puce', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax), n = m.hp < m.max * .4 ? 16 : 12; for (let i = 0; i < n; i++) lancer(g, m, 'poils', a + i / n * 6.283, 195, 10, .95); } }, // il se gratte : il y en a partout
  ],
  // --- le péage : elle fait ses heures, puis elle fait les vôtres
  barriere: [
    { dur: .78, repos: 1.7, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 228, w: .7, a: Math.atan2(s, c), dur: .78, foe: true, mob: m.id }); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < 234 && Math.abs(e) < .72; }, m.dmg * 1.3); m.swing = .25; fx(g, 'balaie', m.x, m.y, Math.round((a + 7) * 100)); } },
    { dur: .6, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'verbalise', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax), n = m.hp < m.max * .4 ? 9 : 7; for (let i = 0; i < n; i++) lancer(g, m, 'amende', a + (i - (n - 1) / 2) * .22, 200, 10, .7); } },
    { dur: 0, repos: 2.1, vise: (g, m) => { averse(g, m, 4, 56, 1.3, 1); fx(g, 'tamponne', m.x, m.y); } },
    { dur: 0, repos: 2.2, vise: (g, m) => { if (ofKind(g, 'douanier').length > 3 + g.players.length) return averse(g, m, 4, 56, 1.3, 1); fx(g, 'renfort', m.x, m.y); const n = 1 + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.n, L = g.lieu, R = L?.k === 'arene' ? L.r - 44 : 330, q = addMob(g, 'douanier', (L?.k === 'arene' ? L.x : m.x) + Math.cos(a) * R, (L?.k === 'arene' ? L.y : m.y) + Math.sin(a) * R); q.fixe = true; } } },
  ],
  auteur: [], // ses coups dépendent du chapitre : voir CHAPITRES
  // --- le Bois Éteint : il compte les bougies, et il les éteint
  eteignoir: [
    { dur: 1.5, repos: 1.9, vise: (g, m) => { fx(g, 'versailles', m.x, m.y, 0); g.ev.push({ e: 'dit', m: m.id, t: pick(g, VERSAILLES) }); zone(g, { k: 'alerte', x: m.x, y: m.y, r: 150, dur: 1.5, foe: true, mob: m.id }); }, frappe: (g, m) => versailles(g, m) },
    { dur: .95, repos: 1.8, vise: (g, m, t) => { m.ax = t.x; m.ay = t.y; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 100, dur: .95, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'bond', m.x, m.y); m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < 106, m.dmg * 1.4); fx(g, 'coiffe', m.x, m.y); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 100 }); eteint(g, (c) => dist(c, m) < 118); } }, // il se pose sur vous, comme sur une bougie
    { dur: 0, repos: 2, vise: (g, m) => { averse(g, m, 4, 55, 1.3, 1); fx(g, 'factures', m.x, m.y); } },
    { dur: 1.05, repos: 2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 272, w: .5, a: Math.atan2(s, c), dur: 1.05, foe: true, mob: m.id }); }, frappe: (g, m) => { const d = cone(m, .54, 280); strike(g, m, d, m.dmg * 1.25); for (const p of up(g)) if (d(p)) p.torche = 0; eteint(g, d); g.ev.push({ e: 'boom', k: 'rhume', x: m.x + m.ax * 132, y: m.y + m.ay * 132, r: 118 }); fx(g, 'grandsouffle', m.x, m.y, Math.round((Math.atan2(m.ay, m.ax) + 7) * 100)); } },
    { dur: .6, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'factures', m.x, m.y); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax), n = m.hp < m.max * .4 ? 11 : 8; for (let i = 0; i < n; i++) lancer(g, m, 'facture', a + i / n * 6.283, 190, 10, .9); } },
    { dur: 0, repos: 2, vise: (g, m) => { if (nuee(g, m)) fx(g, 'nuee', m.x, m.y); else averse(g, m, 4, 55, 1.3, 1); } },
  ],
  papy: [], // ses coups dépendent de l'étape du combat : voir PAPY
  belze: [
    { dur: 1, repos: 2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 250, w: .62, a: Math.atan2(s, c), dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < 256 && Math.abs(e) < .64; }, m.dmg * 1.5); g.ev.push({ e: 'boom', k: 'choc', x: m.x + m.ax * 150, y: m.y + m.ay * 150, r: 105 }); fx(g, 'tapette', m.x + m.ax * 150, m.y + m.ay * 150); } },
    { dur: 0, repos: 2.4, vise: (g, m) => averse(g, m, 5, 58, 1.35, 1.05) },
    { dur: 1.15, repos: 2.2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; for (const a of RAIS) zone(g, { k: 'ligne', x: m.x, y: m.y, r: 560, w: 26, a: Math.atan2(s, c) + a, dur: 1.15, foe: true, mob: m.id }); }, frappe: (g, m) => { const a0 = Math.atan2(m.ay, m.ax); for (const a of RAIS) { const c = Math.cos(a0 + a), s = Math.sin(a0 + a); strike(g, m, (h) => inLine(h, m.x, m.y, c, s, 560, 37), m.dmg * 1.25); g.ev.push({ e: 'rayon', x: Math.round(m.x), y: Math.round(m.y - 40), x2: Math.round(m.x + c * 560), y2: Math.round(m.y + s * 560) }); } } },
    { dur: 0, repos: 2.4, vise: (g, m) => { if (ofKind(g, 'feufollet').length > 5) return averse(g, m, 4, 58, 1.35, 1); for (let i = 0; i < 2 + g.players.length; i++) { const a = i * 2.1 + m.n, q = addMob(g, 'feufollet', m.x + Math.cos(a) * 70, m.y + Math.sin(a) * 56); q.small = true; } fx(g, 'demon', m.x, m.y); } },
  ],
};
/** Projectile d'un boss */
const lancer = (g: Game, m: Mob, k: ShotKind, a: number, v: number, r: number, f: number) => g.shots.push({ id: g.next++, k, x: m.x + Math.cos(a) * 26, y: m.y - 24 + Math.sin(a) * 20, vx: Math.cos(a) * v * ALLURE, vy: Math.sin(a) * v * ALLURE, ttl: 520 / (v * ALLURE), r, dmg: m.dmg * f, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, src: m.k });
/** Toutes les bandes annoncées par ce boss s'embrasent */
const bandes = (g: Game, m: Mob, k: number) => { for (const z of g.zones.filter((q) => q.mob === m.id && q.k === 'ligne')) { const c = Math.cos(z.a), s = Math.sin(z.a); strike(g, m, (h) => inLine(h, z.x, z.y, c, s, z.r, z.w + 9), m.dmg * k); g.ev.push({ e: 'rayon', x: Math.round(z.x), y: Math.round(z.y), x2: Math.round(z.x + c * z.r), y2: Math.round(z.y + s * z.r) }); } };
/** Ce que joue l'Auteur, genre par genre. Plus le chapitre arrive tard, plus il y en a. */
const force = (g: Game, m: Mob): number => joue(g, m).f, cone = (m: Mob, w: number, r: number) => { const a = Math.atan2(m.ay, m.ax); return (h: { x: number; y: number }) => { const e = Math.atan2(h.y - m.y, h.x - m.x) - a; return dist(h, m) < r && Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < w; }; }, eventail = (g: Game, m: Mob, k: ShotKind, n: number, pas: number, v: number, f: number) => { const a = Math.atan2(m.ay, m.ax); for (let i = 0; i < n; i++) lancer(g, m, k, a + (i - (n - 1) / 2) * pas, v, 10, f); };
const CHAPITRES: Grand[][] = [
  [ // cape et épée : des bottes, une fente, un grand moulinet
    { dur: .9, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; const n = 1 + force(g, m), a = Math.atan2(s, c); for (let i = 0; i < n; i++) zone(g, { k: 'ligne', x: m.x, y: m.y, r: 460, w: 25, a: a + (i - (n - 1) / 2) * .4, dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'estoc', m.x, m.y, Math.round((Math.atan2(m.ay, m.ax) + 7) * 100)); bandes(g, m, 1.2); } },
    { dur: .78, repos: 1.7, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 230, w: .72, a: Math.atan2(s, c), dur: .78, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, cone(m, .74, 236), m.dmg * 1.3); m.swing = .25; fx(g, 'moulinet', m.x + m.ax * 110, m.y + m.ay * 110, Math.round((Math.atan2(m.ay, m.ax) + 7) * 100)); } },
    { dur: .95, repos: 1.9, roule: { v: 500, t: .66, r: 48, k: 1.35 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 363, w: 42, a: Math.atan2(s, c), dur: .95, foe: true, mob: m.id }); } },
  ],
  [ // fantômes : il fait noir, et les livres ont faim
    { dur: 0, repos: 2.1, vise: (g, m) => averse(g, m, 3 + force(g, m), 56, 1.3, 1) },
    { dur: 0, repos: 2.2, vise: (g, m) => { const f = force(g, m); if (ofKind(g, 'livre').length > 6 + g.players.length * 2) return averse(g, m, 3 + f, 56, 1.3, 1); const n = 3 + g.players.length + f, L = g.lieu, A = L?.k === 'arene' ? L : { x: m.x, y: m.y, r: 330 }; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + m.n; addMob(g, 'livre', A.x + Math.cos(a) * (A.r - 44), A.y + Math.sin(a) * (A.r - 44)).fixe = true; } fx(g, 'releve', m.x, m.y); } },
    { dur: .6, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; }, frappe: (g, m) => eventail(g, m, 'boulette', 6 + force(g, m), .24, 200, .85) },
  ],
  [ // amour : des cœurs partout, et un très gros soupir
    { dur: .6, repos: 1.9, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'larmes', m.x, m.y); }, frappe: (g, m) => { const n = 10 + 2 * force(g, m); eventail(g, m, 'coeur', n, 6.283 / n, 150, .85); } },
    { dur: .6, repos: 1.7, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; }, frappe: (g, m) => eventail(g, m, 'coeur', 5 + force(g, m), .2, 205, .85) },
    { dur: 1.1, repos: 2, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 165, dur: 1.1, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 171, m.dmg * 1.25); fx(g, 'soupira', m.x, m.y); if (force(g, m) > 1) { m.ax = 1; m.ay = 0; eventail(g, m, 'coeur', 8, .7854, 170, .8); } } },
  ],
  [ // catastrophe : tout tombe
    { dur: 0, repos: 2.1, vise: (g, m) => averse(g, m, 5 + force(g, m), 62, 1.35, 1.05) },
    { dur: 1.1, repos: 2.1, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; const n = 4 + force(g, m), a = Math.atan2(s, c); for (let i = 0; i < n; i++) zone(g, { k: 'ligne', x: m.x, y: m.y, r: 540, w: 25, a: a + i / n * 6.283, dur: 1.2, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'ruine', m.x, m.y); bandes(g, m, 1.2); } },
    { dur: .7, repos: 2, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; averse(g, m, 2 + force(g, m), 58, 1.4, 1); }, frappe: (g, m) => { const n = 8 + force(g, m); eventail(g, m, 'boulette', n, 6.283 / n, 185, .8); } },
  ],
];
/** Papy Romane, étape par étape : couché sur son or, en l'air, puis sur un volcan qui déborde */
const TOUX: Grand = { dur: 1.2, repos: 2.1, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: 330, w: .46, a: Math.atan2(s, c), dur: 1.2, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, cone(m, .48, 336), m.dmg * 1.15); g.ev.push({ e: 'boom', k: 'souffle', x: m.x + m.ax * 160, y: m.y + m.ay * 160, r: 140 }); for (let i = 1; i < 4; i++) zone(g, { k: 'flammes', x: m.x + m.ax * 86 * i, y: m.y + m.ay * 86 * i, r: 30 + i * 11, dur: 2.2, every: .5, dmg: m.dmg * .15, foe: true, mob: m.id }); crachat(g, m); } };
const QUEUE: Grand = { dur: .95, repos: 1.8, vise: (g, m) => { zone(g, { k: 'alerte', x: m.x, y: m.y, r: 168, dur: .95, foe: true, mob: m.id }); }, frappe: (g, m) => { strike(g, m, (h) => dist(h, m) < 174, m.dmg * 1.25); fx(g, 'so-queue', m.x, m.y); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 168 }); } };
const POSE: Grand = { dur: 1, repos: 1.7, vise: (g, m, t) => { m.ax = t.x; m.ay = t.y; m.aile = true; zone(g, { k: 'alerte', x: t.x, y: t.y, r: 122, dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => { fx(g, 'so-bond', m.x, m.y); m.aile = false; m.x = m.ax; m.y = m.ay; strike(g, m, (h) => dist(h, m) < 128, m.dmg * 1.4); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 122 }); } }; // il se pose, sans regarder
const PASSE: Grand = { dur: 1.15, repos: 1.9, roule: { v: 600, t: .9, r: 62, k: 1.3 }, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; m.aile = true; fx(g, 'so-plane', m.x, m.y, Math.round((Math.atan2(s, c) + 7) * 100)); zone(g, { k: 'ligne', x: m.x, y: m.y, r: 594, w: 58, a: Math.atan2(s, c), dur: 1.15, foe: true, mob: m.id }); } };
const PAPY: Grand[][] = [
  [TOUX, QUEUE, { dur: 0, repos: 2, vise: (g, m) => { averse(g, m, 4, 56, 1.3, 1); fx(g, 'so-orpluie', m.x, m.y); } }, { dur: .7, repos: 1.9, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'so-compte', m.x, m.y); }, frappe: (g, m) => { const n = m.hp < m.max * .8 ? 14 : 11; eventail(g, m, 'piece', n, 6.283 / n, 175, .85); } }],
  [PASSE, { dur: .7, repos: 1.8, vise: (g, m, _t, c, s) => { m.ax = c; m.ay = s; fx(g, 'so-ailes', m.x, m.y); }, frappe: (g, m) => eventail(g, m, 'postillon', 9, .2, 205, .8) }, POSE, TOUX, PASSE, POSE],
  [TOUX, { dur: 0, repos: 2, vise: (g, m) => { for (const p of up(g)) for (let i = 0; i < 3; i++) { const a = rand(g) * 6.283, q = i ? between(g, 70, 190) : 0; zone(g, { k: 'alerte', x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, r: 56, dur: 1.35 + i * .13, dmg: m.dmg * .9, foe: true, mob: m.id, w: 1, ...(i ? {} : { suite: 1.4 }) }); } fx(g, 'so-orpluie', m.x, m.y); } }, POSE, QUEUE, PASSE],
];
const RAIS = [0, 1.26, 2.51, -1.26, -2.51];
/** Sous la moitié de sa vie, un boss de donjon enchaîne : ce que devient son repos entre deux coups spéciaux */
export const RAGE_DONJON = .58;
/** Vrai : il est occupé, il ne marche pas */
export function grand(g: Game, m: Mob, l: number): boolean {
  const J = m.k === 'auteur' ? joue(g, m) : null, list = J ? CHAPITRES[J.k] : m.k === 'papy' ? PAPY[g.som?.f ?? 0] : GRANDS[m.k]!, c = list[m.n % list.length], rage = J ? 1.15 - .1 * J.f : (estDonjon(g.lieu) ? m.hp < m.max * .5 ? RAGE_DONJON : 1 : m.hp < m.max * .4 ? .72 : 1) / (1 + .12 * (m.cafe ?? 0)); m.stT -= DT; if (m.k === 'golem' && !m.st && sousLave(g)) m.stT = REPIT_LAVE;
  const fini = () => { m.st = ''; m.n++; m.stT = c.repos * rage; m.tp = nextFoe(g, m); };
  if (m.st === 'arme') {
    if (m.stT > 0) return true;
    if (c.roule) { m.st = 'roule'; m.stT = c.roule.t; m.ox = 0; return true; }
    c.frappe?.(g, m); fini(); return true;
  }
  if (m.st === 'roule') {
    const r = c.roule!; m.x += m.ax * r.v * ALLURE * DT; m.y += m.ay * r.v * ALLURE * DT;
    g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const b = 1 << ((i * 6 + j) % 30); if (h.dead <= 0 && !((m.ox ?? 0) & b) && dist(h, m) < r.r) { m.ox = (m.ox ?? 0) | b; hurtHero(g, i, h, m.dmg * r.k, m.k); } }));
    if (m.stT <= 0) fini(); return true;
  }
  if (m.stT > 0 || l > 460) return false;
  const mine = g.players[m.tp ?? 0] ?? g.players[0], live = mine.heroes.filter((h) => h.dead <= 0); if (!live.length) return false;
  const t = pick(g, live), lt = Math.max(1, dist(t, m)), ux = (t.x - m.x) / lt, uy = (t.y - m.y) / lt; m.face = ux > 0 ? 1 : -1; c.vise(g, m, t, ux, uy);
  if (!c.dur) { m.swing = .25; m.ax = 0; m.ay = -1; fini(); return false; }
  m.st = 'arme'; m.stT = c.dur; return true;
}
