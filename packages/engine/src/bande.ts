// Les treize héros de la 1.28 : l'ébauche offerte aux premiers testeurs, l'ogre, la voyageuse du temps, l'elfe de la nuit, le golem, le pirate en sucre, la momie, la voyante, la marionnettiste, le chat bouffon, le goûteur du roi, le chevalier-sirène et l'archer aux yeux bandés. Leurs attaques, leurs états, et ce qui les rend uniques.
import { ALLURE, HEROES, MOBS, type HeroId, type MobId, type SkillId } from './data';
import { DT, bounds, d2, densest, dist, fige, healHero, hurtMob, inLine, mobsIn, placeOf, refresh, shoot, zone, type Game, type Hero, type Mob, type Party, type Zone } from './game';
import { PORTEE_AIDE, amisDe } from './ensemble';
import { age } from './events';
import { duo } from './repliques';
import { rand } from './rng';
import type { World } from './map';
import type { Lancer } from './talents';

interface Ou { x: number; y: number; r: number }
/** Un bond : il part, il vole, il retombe. Rien ne le touche en l'air. */
export interface Bond { k: 'ventre' | 'abordage'; t: number; dur: number; x0: number; y0: number; x: number; y: number; r: number; d: number; f: number }
/** Une suite de coups : il passe d'un ennemi à l'autre */
export interface Suite { k: 'pasprets' | 'entrechat' | 'attrape'; ids: number[]; t: number; d: number; x0: number; y0: number; f: number }
/** Une charge aller et retour : il fonce (0), frappe en cercle (1), revient à sa place dans l'équipe, qui a pu bouger (2). `dx`, `dy` : cette place, vue de l'équipe. */
export interface ToursLune { ph: 0 | 1 | 2; t: number; n: number; x0: number; y0: number; x: number; y: number; dx: number; dy: number; r: number; d: number }
/** Ce que chacun de ces héros garde en tête. Nombres simples : l'état voyage tel quel. */
export interface EtatB {
  /** Bêta : coups depuis le dernier bug, et bugs déjà vus */ n?: number; bug?: number;
  /** Ogre : goût en bouche, secondes de goût, secondes avant d'avoir faim */ gout?: Gout; goutT?: number; faim?: number;
  /** Anna : où elle était (x, y, x, y…), prochaine mesure, ce qu'elle a tiré (instant, x, y, dégâts) */ ou?: number[]; ouT?: number; tirs?: [number, number, number, number][];
  /** Golem : il roule en ce moment, prochain écrasement */ roule?: boolean; ecr?: number;
  /** Prochaine chose que fait son don, en secondes */ pul?: number;
  /** Voyante : ennemis annoncés, et secondes pour chacun */ cib?: [number, number][];
  /** Chat : vies perdues */ morts?: number;
  /** Chevalier-sirène : dernière flaque */ fx?: number; fy?: number;
  bond?: Bond; suite?: Suite; tour?: ToursLune;
}
/** Goût d'un monstre : 1 piquant, 2 glacé, 3 croquant, 4 sucré */
export type Gout = 1 | 2 | 3 | 4;
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vers = (a: { x: number; y: number }, b?: { x: number; y: number } | null) => b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
const ecart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const vrai = (m: Mob) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible;
const lourd = (m: Mob) => { const d = MOBS[m.k]; return !!d.boss || !!d.solide || !d.vitesse || !!m.dort; };
/** Trop gros, ou trop utile à la salle, pour finir avalé ou au bout d'un fil */
const PAS_CEUX_LA: MobId[] = ['pouledor', 'coffre', 'percepteur', 'censeur', 'feufollet', 'fantome', 'cocon', 'geolier', 'pilone', 'tresorier'];
const costaud = (m: Mob) => lourd(m) || !!MOBS[m.k].semi || !!m.elite || !!m.fixe || !!m.prot || !!m.casq || !!m.vole || !!m.noir || PAS_CEUX_LA.includes(m.k);
const gros = (g: Game, h: { x: number; y: number }, r: number): Mob | undefined => mobsIn(g, h.x, h.y, r).filter((m) => vrai(m) && !m.noir).sort((a, b) => b.hp - a.hp)[0];
const moi = (h: Hero, r = 40): Ou => ({ x: h.x, y: h.y, r });
const vieillit = (g: Game) => 1 + age(g) / 400;
const B = (h: Hero): EtatB => h.b ??= {};
/** Force d'un héros en ce moment, pour ce qui part tout seul */
const force = (g: Game, h: Hero) => (1 + h.m.force * .7) * (h.bless > 0 ? 1.25 : 1) * vieillit(g);

// ---------- ce qui les rend uniques
/** Bêta : un coup sur tant bugue. Ogre : secondes entre deux bouchées, durée d'un goût. Anna : secondes de retard du double, et sa force. Elfe : force du premier coup, part des dégâts qui le soigne, et le plus qu'un seul coup peut rendre. */
export const BUG = 6, BUG_LEG = 4, FAIM = 12, FAIM_LEG = 6, GOUT = 10, HIER = 4, DOUBLE = .5, PREMIER = 3, PREMIER_LEG = 4, BOIT = .05, BOIT_MAX = .008;
/** Golem : secondes pour que la mousse pousse, et pour la perdre. Pirate : secondes collé. Momie : part donnée par soin, secondes pour tout retrouver, vitesse et fragilité quand il n'en reste plus. */
export const POUSSE = 6, PERD = 1.5, COLLE = 2, BANDE = .16, REPOUSSE = 40, VITE_MOMIE = .45, FRAGILE = .35;
/** Voyante : secondes pour que ça arrive. Marionnettiste : secondes entre deux pantins, et combien de temps il joue. Chat : ses vies, et ce que chacune coûte. Goûteur : dégâts en moins, à deux doigts de tomber. Archer : ricochets. */
export const PRESAGE = 8, ENTREE = 25, NUMERO = 10, VIES = 9, USURE = .06, IMMUNISE = .75, RICOCHETS = 2;
/** Ce que goûte chaque monstre. Tout le reste est sucré. */
const GOUTS: Partial<Record<MobId, Gout>> = {
  saucisse: 1, braisette: 1, dragonneau: 1, gril: 1, citrouille: 1, lion: 1, luciole: 1, encrier: 1,
  bonhomme: 2, tete: 2, manchot: 2, loup: 2, glacon: 2, goule: 2, banshee: 2, limace: 2, penombre: 2,
  escargot: 3, pelerin: 3, squelette: 3, gargouille: 3, taupe: 3, carton: 3, nain: 3, wagonnet: 3, sapin: 3, douanier: 3, livre: 3, belier: 3,
};
export const goutDe = (k: MobId): Gout => GOUTS[k] ?? 4;
/** Vies qui restent au chat, celle en cours comprise */
export const viesDe = (h: Hero): number => VIES - (h.b?.morts ?? 0);
export function bonusB(h: Hero, m: Hero['m']): void { if (h.id === 'chatpitre' && h.b?.morts) m.pv -= USURE * h.b.morts; }
/** Vitesse d'attaque du moment : la momie s'allège en donnant ses bandelettes */
export const hateB = (h: Hero): number => h.id === 'momie' ? 1 + VITE_MOMIE * (h.jg ?? 0) : 1;
/** L'elfe change de cible dès qu'il a surpris quelqu'un : une distance ajoutée à ceux qu'il a déjà frappés */
export const boude = (h: Hero, m: Mob, pi: number): number => h.id === 'elfe' && m.elf?.includes(pi) ? 90 : 0;
/** Son premier coup sur cet ennemi-là. Les suivants sont ordinaires. */
export function premier(g: Game, h: Hero, m: Mob, pi: number): number { if (h.id !== 'elfe' || m.elf?.includes(pi)) return 1; (m.elf ??= []).push(pi); fx(g, 'surpris', m.x, m.y - 16, pi); return h.leg ? PREMIER_LEG : PREMIER; }
/** Chaque coup de l'elfe le soigne un peu, qu'il vienne de ses lames ou d'une attaque active */
export function boit(g: Game, h: Hero | undefined, fait: number): void { if (h?.id === 'elfe' && fait > 0) healHero(g, h, Math.min(h.max * BOIT_MAX, fait * BOIT), true, h); }
/** L'archer aux yeux bandés : n'importe lequel, à portée */
export function viseB(g: Game, h: Hero, t: Mob, reach: number): Mob { if (h.id !== 'maillard') return t; const l = mobsIn(g, h.x, h.y, reach).filter((m) => vrai(m) && !m.noir); return l.length ? l[Math.floor(rand(g) * l.length) % l.length] : t; }
export const rebB = (h: Hero): number => h.id === 'maillard' ? RICOCHETS + (h.leg ? 2 : 0) : 0;
/** Il est en l'air */
export const enBond = (h: Hero): boolean => !!h.b?.bond;
/** Il est parti charger tout seul : les autres ne le bousculent pas */
export const enTour = (h: Hero): boolean => !!h.b?.tour;

/** Ce qui reste d'un coup reçu */
export function encaisseB(g: Game, pi: number, h: Hero, v: number, killer: string): number {
  if (h.b?.bond || h.b?.tour) return 0;
  if ((h.prev ?? 0) > 0) { h.prev!--; fx(g, 'prevu', h.x, h.y, pi); return 0; } // elle l'avait dit
  if (h.id === 'gouteur') v *= 1 - IMMUNISE * (1 - Math.max(0, h.hp) / h.max);
  if (h.id === 'momie' && !h.leg) v *= 1 + FRAGILE * (h.jg ?? 0);
  if (h.id === 'pirate') {
    let t: Mob | null = null, b = 1e12; for (const m of g.mobs) if (m.k === killer && vrai(m) && (m.colle ?? 0) <= g.t) { const e = d2(m, h), R = MOBS[m.k].r + 62; if (e < b && e < R * R) { b = e; t = m; } }
    if (t && !MOBS[t.k].solide) { t.colle = g.t + 4; fige(g, t, COLLE); fx(g, 'colle', t.x, t.y, pi); if (h.leg) hurtMob(g, t, 26 * force(g, h), pi, { h: g.players[pi].heroes.indexOf(h) }); }
  }
  return v;
}
/** Il devrait tomber : le chat a encore des vies. Vrai : pas encore. */
export function sursisB(g: Game, pi: number, h: Hero): boolean {
  if (h.id !== 'chatpitre' || viesDe(h) <= 1) return false; const b = B(h); b.morts = (b.morts ?? 0) + 1; h.hp = 1; refresh(g.players[pi]); h.hp = h.max * .5; h.dash = .7; fx(g, 'viesdechat', h.x, h.y, viesDe(h));
  for (const m of mobsIn(g, h.x, h.y, 80)) if (!lourd(m)) { const l = dist(m, h) || 1; m.kx += (m.x - h.x) / l * 200; m.ky += (m.y - h.y) / l * 200; } return true;
}
/** Il est vraiment tombé : tout s'arrête, mais le chat ne retrouve pas ses vies */
export function calmeB(h: Hero): void { if (!h.b) return; h.b = h.b.morts ? { morts: h.b.morts } : {}; if (h.id === 'momie' || h.id === 'pierre') h.jg = 0; h.prev = 0; h.per = 0; }
/** Un ennemi est tombé : la voyante l'avait peut-être dit, et un boss vaincu rend des vies au chat bien équipé */
export function predit(g: Game, m: Mob): void {
  g.players.forEach((p, pi) => p.heroes.forEach((h, hi) => {
    if (h.id === 'chatpitre' && h.leg && MOBS[m.k].boss && h.b?.morts) { h.b.morts = Math.max(0, h.b.morts - 2); refresh(p); fx(g, 'viesdechat', h.x, h.y, viesDe(h)); }
    const c = h.b?.cib; if (h.id !== 'voyante' || h.dead > 0 || !c?.some(([id]) => id === m.id)) return; h.b!.cib = c.filter(([id]) => id !== m.id); h.b!.pul = 1.5; h.jg = (h.jg ?? 0) + 1; fx(g, 'predit', m.x, m.y, pi);
    const l: [number, number][] = []; for (const o of amisDe(g, p, h)) { healHero(g, o, (5 + o.max * .05) * (1 + h.m.soin), false, h); const i = g.players.findIndex((q) => q.heroes.includes(o)); if (o !== h) l.push([i, g.players[i].heroes.indexOf(o)]); } if (l.length) g.ev.push({ e: 'aide', k: 0, de: [pi, hi], a: l, r: PORTEE_AIDE });
  }));
}

/** Après un coup de base de près : la bouche de l'ogre a encore du goût, et l'ébauche bugue */
export function apresCoupB(g: Game, pi: number, hi: number, h: Hero, t: Mob, dmg: number, a: number, reach: number): void {
  if (h.id === 'ogre') {
    const q = (h.b?.goutT ?? 0) > 0 ? h.b!.gout : 0; if (q !== 1 && q !== 2) return; fx(g, q === 1 ? 'goutfeu' : 'goutglace', t.x, t.y, pi);
    for (const m of mobsIn(g, t.x, t.y, 56)) if (vrai(m)) { if (q === 1) hurtMob(g, m, dmg * .5, pi, { h: hi }); else m.slow = Math.max(m.slow, 1.6); }
  } else if (h.id === 'beta') {
    const b = B(h); b.n = (b.n ?? 0) + 1; if (b.n < (h.leg ? BUG_LEG : BUG)) return; b.n = 0; const k = (b.bug = (b.bug ?? -1) + 1) % 3, C = Math.cos(a), S = Math.sin(a);
    if (k === 0) { fx(g, 'bugdouble', t.x, t.y, Math.round(a * 100)); hurtMob(g, t, dmg * 1.6, pi, { h: hi, crit: true, kx: C, ky: S, k: 120 }); }
    else if (k === 1) { fx(g, 'buggeant', h.x, h.y, Math.round(a * 100)); for (const m of mobsIn(g, h.x, h.y, reach * 1.9)) if (vrai(m) && Math.abs(ecart(vers(h, m), a)) < 1.35) hurtMob(g, m, dmg * 1.2, pi, { h: hi, kx: C, ky: S, k: 230 }); }
    else { fx(g, 'bugtraverse', h.x, h.y, Math.round(a * 100)); for (const m of [...g.mobs]) if (vrai(m) && inLine(m, h.x, h.y, C, S, 290 + MOBS[m.k].r, 20 + MOBS[m.k].r * .7)) hurtMob(g, m, dmg * 1.1, pi, { h: hi, kx: C, ky: S, k: 80 }); }
  }
}
/** Anna tire : son double s'en souviendra */
export function noteTir(g: Game, h: Hero, dmg: number): void { if (h.id !== 'anna') return; const b = B(h); (b.tirs ??= []).push([Math.round(g.t * 100) / 100, Math.round(h.x), Math.round(h.y), Math.round(dmg * 10) / 10]); if (b.tirs.length > 24) b.tirs.shift(); }
/** Où elle était il y a quatre secondes */
export const hierDe = (h: Hero): { x: number; y: number } | null => { const o = h.b?.ou; return o && o.length >= 2 ? { x: o[0], y: o[1] } : null; };

const suite = (c: Lancer, k: Suite['k'], ids: number[], d: number, f = 0): void => { if (!ids.length) return; const b = B(c.h); delete b.bond; b.suite = { k, ids, t: 0, d, x0: c.h.x, y0: c.h.y, f }; };
const bond = (c: Lancer, k: Bond['k'], m: { x: number; y: number } | undefined | null, reach: number, r: number, d: number, f: number): Ou => { const { h } = c, a = vers(h, m), l = m ? Math.min(reach, dist(h, m)) : 70, b = B(h); delete b.suite; b.bond = { k, t: .62, dur: .62, x0: h.x, y0: h.y, x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r, d, f }; h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: b.bond.x, y: b.bond.y, r }; };
/** Dans le cône devant lui */
const cone = (g: Game, h: Hero, a: number, r: number, w: number): Mob[] => mobsIn(g, h.x, h.y, r).filter((m) => vrai(m) && Math.abs(ecart(vers(h, m), a)) < w);
const proches = (c: Lancer, r: number, n: number, neufs = false): Mob[] => mobsIn(c.g, c.h.x, c.h.y, r).filter((m) => vrai(m) && !m.noir).sort((a, b) => (neufs ? boude(c.h, a, c.pi) * 9 - boude(c.h, b, c.pi) * 9 : 0) + dist(a, c.h) - dist(b, c.h)).slice(0, n);
const bandage = (g: Game, pi: number, hi: number, h: Hero, o: Hero, v: number): void => { healHero(g, o, v, false, h); fx(g, 'bandage', o.x, o.y, pi); const i = g.players.findIndex((q) => q.heroes.includes(o)); if (o !== h) g.ev.push({ e: 'aide', k: 0, de: [pi, hi], a: [[i, g.players[i].heroes.indexOf(o)]], r: PORTEE_AIDE }); };
/** Des boulets en éventail */
const bordee = (g: Game, pi: number, hi: number, a: number, n: number, dmg: number): void => { for (let i = 0; i < n; i++) shoot(g, pi, hi, 'bonbon', a + (i - (n - 1) / 2) * .27, 290, .82, dmg, { boom: 54 }); };
/** Un nouveau pantin entre en scène. `mk` : l'ennemi qu'il était, sinon il est en bois. */
const pantin = (g: Game, pi: number, hi: number, h: Hero, x: number, y: number, mk: MobId | undefined, vie: number, dmg: number, ttl: number): void => { g.minions.push({ id: g.next++, p: pi, h: hi, k: 'pantin', mk, x, y, hp: vie, max: vie, ttl, atk: .3, dmg, face: 1, swing: 0 }); fx(g, 'pantin', x, y, pi); };

export const BANDE_SK: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  // ---------- Sire Bêta
  bugconnu: (c) => { const { g, h, L } = c, m = densest(g, h, 235, 90) ?? c.pres[0] ?? h, r = 94 + 5 * L; for (const q of mobsIn(g, m.x, m.y, r)) { hurtMob(g, q, (16 + 8 * L) * c.F * c.K, c.pi, { h: c.hi }); if (q.hp > 0) { fige(g, q, (1.5 + .12 * L) * c.D); if (!MOBS[q.k].solide) q.vuln = Math.max(q.vuln, 2.5); } } return { x: m.x, y: m.y, r }; },
  correctif: (c) => { const { h, L } = c; for (const o of c.amis) { o.sh = Math.max(o.sh, (16 + 9 * L) * c.K); o.shT = 6; o.toile = 0; o.arm = Math.max((o.armT ?? 0) > 0 ? o.arm ?? 0 : 0, 1 + L); o.armT = (5 + .5 * L) * c.D; } return moi(h, 60); },
  versionfinale: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 150, 70) ?? c.pres[0]), r = 112 + 4 * L; [0, 1, 2].forEach((i) => zone(g, { k: 'epeefinale', x: h.x + Math.cos(a) * (52 + i * 34), y: h.y + Math.sin(a) * (52 + i * 34) * .85, r: r * (.5 + .16 * i), a, w: i, dur: .34 + i * .34, dmg: (17 + 8 * L) * (1 + i * .55) * c.F * c.K, p: c.pi, h: c.hi })); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  // ---------- Ogrégoire
  atable: (c) => { const { g, h, L } = c, a = vers(h, c.pres[0]), r = 124 + 6 * L; let n = 1 + Math.floor(L / 2), q = 0; h.swing = .25; h.sx = Math.cos(a); h.sy = Math.sin(a); h.face = h.sx >= 0 ? 1 : -1; for (const m of cone(g, h, a, r, 1.15).sort((x, y) => dist(x, h) - dist(y, h))) { if (n > 0 && !costaud(m)) { avale(g, c.pi, c.hi, h, m); n--; q++; } else hurtMob(g, m, (38 + 17 * L) * c.F * c.K, c.pi, { h: c.hi, crit: true, kx: -h.sx, ky: -h.sy, k: 40 }); } if (q) healHero(g, h, h.max * .03 * L * c.K, false, h); return { x: h.x + h.sx * r * .6, y: h.y + h.sy * r * .6, r }; },
  rot: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 170, 80) ?? c.pres[0]), r = 168 + 6 * L, q = (h.b?.goutT ?? 0) > 0 ? h.b!.gout ?? 0 : 0; h.face = Math.cos(a) >= 0 ? 1 : -1; for (const m of cone(g, h, a, r, .95)) { hurtMob(g, m, (26 + 12 * L) * (q === 1 ? 1.35 : 1) * c.F * c.K, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 330 }); if (m.hp > 0) { fige(g, m, (.7 + .08 * L) * c.D); if (q === 2) m.slow = Math.max(m.slow, 3); } } fx(g, `rot${q}`, h.x, h.y, Math.round(a * 100)); return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  ventre: (c) => bond(c, 'ventre', densest(c.g, c.h, 200, 90) ?? c.pres[0], 200, 104 + 5 * c.L, (44 + 19 * c.L) * c.F * c.K, 1 * c.D),
  // ---------- Anna Chronique
  dejavu: (c) => { const { g, p, h, L } = c, r = 178 + 6 * L, w = placeOf(g); for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; hurtMob(g, m, (12 + 6 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; if (lourd(m) || m.st) { m.slow = Math.max(m.slow, 2.6 * c.D); continue; } const a = vers(p, m), l = Math.min(210, 60 + MOBS[m.k].vitesse * ALLURE * 1.6) * (MOBS[m.k].semi ? .5 : 1); fx(g, 'dejavu', m.x, m.y, c.pi); if (w.murs) { m.kx += Math.cos(a) * 420; m.ky += Math.sin(a) * 420; } else { m.x += Math.cos(a) * l; m.y += Math.sin(a) * l; bounds(m, w, MOBS[m.k].r * .6); } fige(g, m, (.6 + .08 * L) * c.D); } return moi(h, r); },
  rembobinage: (c) => { const { h, L } = c; for (const o of c.amis) { healHero(c.g, o, (7 + 4 * L) * c.H + (o.per ?? 0) * Math.min(1, (.42 + .08 * L) * c.H), false, h); o.per = 0; } return moi(h, 70); },
  grillepain: (c) => { const { g, h, L } = c, m = densest(g, h, 200, 110) ?? c.pres[0], a = vers(h, m), l = m ? Math.min(120, dist(h, m) * .6) : 50, x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l; zone(g, { k: 'grillepain', x, y, r: 30, dur: (5 + .4 * L) * c.D, every: .44, next: .5, dmg: (11 + 5 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x, y, r: 60 }; },
  // ---------- Elfonse Danlanuit
  pasprets: (c) => { const l = proches(c, 240, 5 + Math.floor((c.L - 1) / 2), true); suite(c, 'pasprets', l.map((m) => m.id), (15 + 7 * c.L) * c.F * c.K); return { x: l[0]?.x ?? c.h.x, y: l[0]?.y ?? c.h.y, r: 50 }; },
  chouette: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 300, 80) ?? c.pres[0]), l = 340 + 10 * L; zone(g, { k: 'chouette', x: h.x, y: h.y, r: 36 + 2 * L, a, w: l, dur: 1.5, dmg: (20 + 9 * L) * c.F * c.K, p: c.pi, h: c.hi, px: h.x, py: h.y, vus: [] }); return { x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r: 38 }; },
  dixmille: (c) => { const { h, p, L } = c, m = densest(c.g, h, TOUR_LOIN, 90) ?? c.pres[0], a = vers(h, m), l = m ? Math.min(TOUR_LOIN, dist(h, m)) : 0, r = 104 + 5 * L, b = B(h), x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l; delete b.bond; delete b.suite; b.tour = { ph: 0, t: TOUR_VA, n: 0, x0: h.x, y0: h.y, x, y, dx: h.x - p.x, dy: h.y - p.y, r, d: (17 + 8 * L) * c.F * c.K }; if (m) h.face = Math.cos(a) >= 0 ? 1 : -1; return { x, y, r }; },
  // ---------- Pierre Kiroule
  boulet: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 260, 70) ?? c.pres[0]), l = 240, C = Math.cos(a), S = Math.sin(a), x0 = h.x, y0 = h.y; h.x += C * l; h.y += S * l; h.dash = .35; h.face = C >= 0 ? 1 : -1; for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, x0, y0, C, S, l + 24, 34 + MOBS[m.k].r)) { const q = (m.y - y0) * C - (m.x - x0) * S >= 0 ? 1 : -1; hurtMob(g, m, (17 + 8 * L) * c.F * c.K, c.pi, { h: c.hi, kx: -S * q + C * .4, ky: C * q + S * .4, k: 330 }); if (m.hp > 0) fige(g, m, .5 * c.D); } return { x: h.x, y: h.y, r: 36 }; },
  eboulis: (c) => { const { g, h, L } = c, n = 3 + Math.floor(L / 2), o = densest(g, h, 270, 110) ?? c.pres[0] ?? h, l = mobsIn(g, o.x, o.y, 130).filter(vrai); for (let i = 0; i < n; i++) { const m = l[i % Math.max(1, l.length)] ?? o, u = i >= l.length ? 46 : 0, x = m.x + Math.cos(i * 2.4) * u, y = m.y + Math.sin(i * 2.4) * u; eboule(g, c.pi, c.hi, x, y, 60 + 2 * L, (19 + 8 * L) * c.F * c.K, i * .16); } return { x: o.x, y: o.y, r: 110 }; },
  mousse: (c) => { const { g, p, L } = c, r = 128 + 6 * L; zone(g, { k: 'mousse', x: p.x, y: p.y, r, dur: (6 + .4 * L) * c.D, every: .5, w: (2 + 1.2 * L) * c.H, dmg: (4 + 2 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: p.x, y: p.y, r }; },
  // ---------- Capitaine Barbe-à-Papa
  abordage: (c) => bond(c, 'abordage', densest(c.g, c.h, 250, 90) ?? c.pres[0], 250, 98 + 4 * c.L, (30 + 13 * c.L) * c.F * c.K, .9 * c.D),
  filbarbe: (c) => { const { g, h, L } = c, r = 188 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; hurtMob(g, m, (15 + 7 * L) * c.F * c.K, c.pi, { h: c.hi, kx: h.x - m.x, ky: h.y - m.y, k: Math.max(0, dist(m, h) - 50) * 5.4 }); if (m.hp > 0) { fige(g, m, (1 + .1 * L) * c.D); m.slow = Math.max(m.slow, 3); } } return moi(h, r); },
  bordee: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 240, 90) ?? c.pres[0]); bordee(g, c.pi, c.hi, a, L >= 4 ? 4 : 3, (24 + 10 * L) * c.F * c.K); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * 230, y: h.y + Math.sin(a) * 230, r: 60 }; },
  // ---------- Ramsès Miettes
  bandages: (c) => { const { g, h, L } = c, l = c.amis.filter((o) => o.hp < o.max).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 3); for (const o of l) bandage(g, c.pi, c.hi, h, o, (22 + 12 * L) * c.H); if (h.id === 'momie') h.jg = Math.min(1, (h.jg ?? 0) + .3); return { x: l[0]?.x ?? h.x, y: l[0]?.y ?? h.y, r: 50 }; },
  emballe: (c) => { const { g, h, L } = c, m = densest(g, h, 230, 90) ?? c.pres[0] ?? h, r = 96 + 5 * L; for (const q of mobsIn(g, m.x, m.y, r)) { hurtMob(g, q, (10 + 5 * L) * c.F * c.K, c.pi, { h: c.hi }); if (q.hp > 0) fige(g, q, 1.25 * c.D); } zone(g, { k: 'emballe', x: m.x, y: m.y, r, dur: 1.2, dmg: (22 + 10 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r }; },
  sarcophage: (c) => { const { g, h, L } = c, m = gros(g, h, 270); if (!m) return moi(h, 30); const t = (2.8 + .2 * L) * c.D; if (!MOBS[m.k].solide) m.vuln = Math.max(m.vuln, t + 1); if (!lourd(m)) { fige(g, m, t * (MOBS[m.k].semi ? .6 : 1)); m.atk = Math.max(m.atk, t * .6); } hurtMob(g, m, (34 + 15 * L) * c.F * c.K, c.pi, { h: c.hi }); zone(g, { k: 'sarcophage', x: m.x, y: m.y, r: MOBS[m.k].r + 12, dur: t, w: m.id, dmg: (40 + 18 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r: 40 }; },
  // ---------- Eva Savoir
  bouledecristal: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 280, 80) ?? c.pres[0]); zone(g, { k: 'bouledecristal', x: h.x, y: h.y, r: 34 + 2 * L, a, dur: 1.35, dmg: (28 + 13 * L) * c.F * c.K, p: c.pi, h: c.hi, vus: [] }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * 320, y: h.y + Math.sin(a) * 320, r: 36 }; },
  /** Soleil 1, étoile 2, chariot 4, la mort 8 : le rayon transmis dit les cartes sorties */
  tirage: (c) => {
    const { g, h, L } = c, jeu = [1, 2, 4, 8]; let s = 0; for (let i = 0; i < (c.ok ? 2 : 1); i++) s |= jeu.splice(Math.floor(rand(g) * jeu.length), 1)[0];
    if (s & 1) { const m = densest(g, h, 260, 100) ?? h; for (const q of mobsIn(g, m.x, m.y, 120)) hurtMob(g, q, (30 + 14 * L) * c.F * c.K, c.pi, { h: c.hi }); fx(g, 'soleilcarte', m.x, m.y, 120); }
    if (s & 2) for (const o of c.amis) healHero(g, o, (11 + 6 * L) * c.H, false, h); if (s & 4) for (const o of c.amis) o.haste = Math.max(o.haste, 5 + .6 * L);
    if (s & 8) for (const q of mobsIn(g, h.x, h.y, 230)) { if (!vrai(q)) continue; const fin = !costaud(q) && q.hp < q.max * (.3 + .03 * L); hurtMob(g, q, fin ? q.hp + 40 : (14 + 7 * L) * c.F * c.K, c.pi, { h: c.hi, crit: fin, fin }); } return { x: h.x, y: h.y, r: s };
  },
  jelesavais: (c) => { const { h, L } = c; for (const o of c.amis) { o.prev = L >= 4 ? 2 : 1; o.prevT = (6 + .5 * L) * c.D; o.sh = Math.max(o.sh, 5 * L * c.K); o.shT = 5; } return moi(h, 60); },
  // ---------- Marion Nette
  ficelle: (c) => { const { g, h, L } = c, m = densest(g, h, 250, 120) ?? c.pres[0] ?? h, r = 138 + 6 * L, l = mobsIn(g, m.x, m.y, r).filter(vrai); for (const q of l) { hurtMob(g, q, (18 + 8 * L) * c.F * c.K, c.pi, { h: c.hi, kx: m.x - q.x, ky: m.y - q.y, k: dist(q, m) * 6 }); if (q.hp > 0) fige(g, q, (.9 + .1 * L) * c.D); } return { x: m.x, y: m.y, r }; },
  guignol: (c) => { const { g, h, L } = c, m = densest(g, h, 220, 90) ?? c.pres[0], a = vers(h, m); zone(g, { k: 'guignol', x: h.x + Math.cos(a) * 40, y: h.y + Math.sin(a) * 40, r: 62 + 3 * L, dur: (5.5 + .4 * L) * c.D, every: .55, next: .3, dmg: (12 + 5 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m?.x ?? h.x, y: m?.y ?? h.y, r: 62 }; },
  rideau: (c) => { const { g, h, L } = c, r = 208 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; hurtMob(g, m, (18 + 9 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; if (lourd(m) || MOBS[m.k].semi) m.slow = Math.max(m.slow, 2.5 * c.D); else m.peur = Math.max(m.peur ?? 0, (1.4 + .15 * L) * c.D); } return moi(h, r); },
  // ---------- Le Chat Pitre
  jonglage: (c) => { const { g, h, L } = c, n = 5 + Math.floor(L / 2), a = vers(h, densest(g, h, 190, 80) ?? c.pres[0]); for (let i = 0; i < n; i++) shoot(g, c.pi, c.hi, 'ballecat', a + (i - (n - 1) / 2) * .34, 330, .7, (13 + 6 * L) * c.F * c.K, { reb: 2 }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * 170, y: h.y + Math.sin(a) * 170, r: 60 }; },
  entrechat: (c) => { const l = proches(c, 230, 4 + Math.floor(c.L / 3)); suite(c, 'entrechat', l.map((m) => m.id), (17 + 8 * c.L) * c.F * c.K); return { x: l[0]?.x ?? c.h.x, y: l[0]?.y ?? c.h.y, r: 56 }; },
  grimace: (c) => { const { g, h, L } = c, r = 172 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; hurtMob(g, m, (6 + 4 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; fige(g, m, (1.15 + .12 * L) * c.D); if (!MOBS[m.k].solide) m.vuln = Math.max(m.vuln, 3.5 * c.D); } return moi(h, r); },
  // ---------- Jean Goûte
  recrache: (c) => { const { g, h, L } = c, m = densest(g, h, 190, 90) ?? c.pres[0] ?? h, r = 86 + 5 * L; zone(g, { k: 'poison', x: m.x, y: m.y, r, dur: (4.4 + .3 * L) * c.D, every: .4, dmg: (1.8 + .9 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r }; },
  bouchee: (c) => { const { h, L } = c; healHero(c.g, h, h.max * Math.min(.45, (.1 + .025 * L) * c.H), false, h); for (const o of c.amis) { const v = (o === h ? 14 + 7 * L : 7 + 4 * L) * c.K; if (o.sh < v) { o.sh = v; o.shT = 5; } } return moi(h, 60); },
  plat: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 230, 80) ?? c.pres[0]), l = 225 + 6 * L, x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l; zone(g, { k: 'plat', x: h.x, y: h.y, r: 36, a, dur: 1.2, dmg: (19 + 9 * L) * c.F * c.K, p: c.pi, h: c.hi, px: x, py: y, vus: [], suite: .55 * c.D }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x, y, r: 36 }; },
  // ---------- Sire Ène
  vague: (c) => { const { h, L } = c, a = vers(h, densest(c.g, h, 230, 100) ?? c.pres[0]); deferle(c.g, c.pi, c.hi, h, a, 88 + 4 * L, (25 + 11 * L) * c.F * c.K); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * 270, y: h.y + Math.sin(a) * 270, r: 90 }; },
  chant: (c) => { const { g, h, L } = c, r = 188 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; if (lourd(m)) m.slow = Math.max(m.slow, 3); else { fige(g, m, (1.25 + .12 * L) * c.D); m.vuln = Math.max(m.vuln, 2); } } for (const o of c.amis) healHero(g, o, (8 + 5 * L) * c.H, false, h); return moi(h, r); },
  bainmoussant: (c) => { const { h, L } = c; for (const o of c.amis) { o.sh = Math.max(o.sh, (20 + 11 * L) * c.K); o.shT = 6; o.toile = 0; } for (const m of mobsIn(c.g, h.x, h.y, 120)) hurtMob(c.g, m, (10 + 5 * L) * c.F * c.K, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 260 }); return moi(h, 120); },
  // ---------- Colin Maillard
  chaudfroid: (c) => { const { g, h, L } = c, n = 9 + L, a0 = rand(g) * 6.283; for (let i = 0; i < n; i++) shoot(g, c.pi, c.hi, 'flecheperdue', a0 + i / n * 6.283, 400, .72, (17 + 8 * L) * c.F * c.K, { reb: 1 + (h.leg ? 1 : 0), pierce: 1 }); return moi(h, 120); },
  attrape: (c) => { const m = gros(c.g, c.h, 250); if (!m) return moi(c.h, 30); suite(c, 'attrape', [m.id], (62 + 27 * c.L) * c.F * c.K, (1.1 + .12 * c.L) * c.D); return { x: m.x, y: m.y, r: 44 }; },
  untroissoleil: (c) => { const { g, h, L } = c, r = 236 + 6 * L; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; const bouge = m.stun <= 0 && !lourd(m); hurtMob(g, m, (17 + 8 * L) * (bouge ? 1.4 : 1) * c.F * c.K, c.pi, { h: c.hi, crit: bouge }); if (m.hp > 0) fige(g, m, (1 + .1 * L) * c.D); } return moi(h, r); },
};
const eboule = (g: Game, pi: number, hi: number, x: number, y: number, r: number, dmg: number, retard: number): void => { zone(g, { k: 'ult', x, y, r, dur: .62, t: -retard, dmg, p: pi, h: hi }); fx(g, 'rochetombe', x, y, Math.round(retard * 100)); };
const deferle = (g: Game, pi: number, hi: number, h: Hero, a: number, w: number, dmg: number): void => zone(g, { k: 'vague', x: h.x, y: h.y, r: w, a, w, dur: .95, dmg, p: pi, h: hi, vus: [] });
/** Cette bouchée-là a un goût */
function avale(g: Game, pi: number, hi: number, h: Hero, m: Mob): void {
  const k = goutDe(m.k), x = m.x, y = m.y, p = g.players[pi]; hurtMob(g, m, m.hp * 3 + 60, pi, { h: hi, quiet: true, fin: true }); if (m.hp > 0) return; const b = B(h); b.gout = k; b.goutT = GOUT; fx(g, 'gloups', x, y, k); healHero(g, h, h.max * .07, false, h);
  if (k === 3) { h.arm = Math.max((h.armT ?? 0) > 0 ? h.arm ?? 0 : 0, 4); h.armT = GOUT; h.sh = Math.max(h.sh, h.max * .12); h.shT = GOUT; } if (k === 4) h.haste = Math.max(h.haste, GOUT * .7);
  const t = p.heroes.findIndex((o) => o.id === 'cuisiniere' && o.dead <= 0); if (t >= 0) { for (const o of amisDe(g, p, h)) if (o !== h) healHero(g, o, o.max * .03, false, h); duo(g, pi, hi, t); } // à côté d'elle, on mange en famille
}

// ---------- à chaque pas
/** Fait vivre leurs états. Vrai : il est tout entier à son geste. */
export function etatsB(g: Game, pi: number, hi: number, h: Hero, p: Party, w: World): boolean {
  if (h.per) h.per = h.per < .5 ? 0 : h.per * (1 - DT / 5); if ((h.prevT ?? 0) > 0) { h.prevT! -= DT; if (h.prevT! <= 0) h.prev = 0; } const b = h.b;
  if (b?.bond) {
    const q = b.bond, k = 1 - (q.t -= DT) / q.dur; h.x = q.x0 + (q.x - q.x0) * Math.min(1, k); h.y = q.y0 + (q.y - q.y0) * Math.min(1, k); bounds(h, w, 6, true); if (q.t > 0) return true;
    delete b.bond; for (const m of mobsIn(g, h.x, h.y, q.r)) { hurtMob(g, m, q.d, pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: 190 }); if (m.hp > 0) fige(g, m, q.f); } fx(g, q.k === 'ventre' ? 'platventre' : 'debarque', h.x, h.y, Math.round(q.r)); return true;
  }
  if (b?.suite) {
    const q = b.suite; q.t -= DT; if (q.t > 0) return true; let m: Mob | undefined; while (q.ids.length && !m) { const id = q.ids.shift(); m = g.mobs.find((o) => o.id === id && vrai(o)); }
    if (!m) { if (q.k === 'entrechat') { h.x = q.x0; h.y = q.y0; } h.dash = .2; bounds(h, w, 6, true); delete b.suite; return true; }
    const a = vers(h, m), x0 = h.x, y0 = h.y, R = MOBS[m.k].r + (q.k === 'attrape' ? 10 : 18); h.x = m.x + Math.cos(a) * R * (q.k === 'attrape' ? -1 : 1); h.y = m.y + Math.sin(a) * R * .8 * (q.k === 'attrape' ? -1 : 1); bounds(h, w, 6, true); h.face = m.x > h.x ? 1 : -1; h.dash = .22; q.t = .1; h.swing = .18; h.sx = Math.cos(a); h.sy = Math.sin(a);
    g.ev.push({ e: 'x', k: `s-${q.k}`, x: Math.round(m.x), y: Math.round(m.y), p: Math.round(Math.atan2(y0 - m.y, x0 - m.x) * 100) });
    if (q.k === 'entrechat') for (const o of mobsIn(g, m.x, m.y, 50)) hurtMob(g, o, o === m ? q.d : q.d * .6, pi, { h: hi, kx: o.x - m.x, ky: o.y - m.y, k: 70 }); else hurtMob(g, m, q.d, pi, { h: hi, crit: true }); if (q.k === 'attrape' && m.hp > 0) { fige(g, m, q.f); m.slow = Math.max(m.slow, q.f + 1); } return true;
  }
  if (b?.tour) { chargeLune(g, pi, hi, h, p, b, b.tour, w); return true; }
  const D = DONS[h.id]; if (D) D(g, pi, hi, h, p, h.b ??= {}, w); return false;
}
/** « Tour de lune » : jusqu'où il va, et les secondes de l'aller, entre ses deux coups, et du retour */
export const TOUR_LOIN = 250, TOUR_VA = .2, TOUR_COUP = .17, TOUR_REVIENT = .24;
function chargeLune(g: Game, pi: number, hi: number, h: Hero, p: Party, b: EtatB, q: ToursLune, w: World): void {
  const la = (k: number, x: number, y: number) => { k = Math.max(0, Math.min(1, k)); h.x = q.x0 + (x - q.x0) * k; h.y = q.y0 + (y - q.y0) * k; bounds(h, w, 6, true); }; h.dash = .22; q.t -= DT;
  if (q.ph === 0) { la(1 - q.t / TOUR_VA, q.x, q.y); if (q.t > 0) return; q.ph = 1; q.t = 0; }
  if (q.ph === 1) {
    if (q.t > 0) return;
    if (q.n < 2) { q.n++; q.t = TOUR_COUP; h.swing = .2; h.sx = q.n > 1 ? -h.face : h.face; h.sy = 0; for (const m of mobsIn(g, h.x, h.y, q.r)) hurtMob(g, m, q.d, pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: q.n > 1 ? 190 : 0 }); fx(g, 'tourlune', h.x, h.y, Math.round(q.r) * 10 + q.n); return; }
    q.ph = 2; q.t = TOUR_REVIENT; q.x0 = h.x; q.y0 = h.y; return;
  }
  la(1 - q.t / TOUR_REVIENT, p.x + q.dx, p.y + q.dy); if (q.t > 0) return; delete b.tour; bounds(h, w, 6);
}
type Don = (g: Game, pi: number, hi: number, h: Hero, p: Party, b: EtatB, w: World) => void;
const DONS: Partial<Record<HeroId, Don>> = {
  ogre(g, pi, hi, h, _p, b) { if ((b.goutT ?? 0) > 0) { b.goutT! -= DT; if (b.goutT! <= 0) delete b.gout; } b.faim = (b.faim ?? 4) - DT; if (b.faim > 0) return; const m = mobsIn(g, h.x, h.y, 78).filter((q) => vrai(q) && !costaud(q)).sort((x, y) => dist(x, h) - dist(y, h))[0]; if (!m) return; b.faim = h.leg ? FAIM_LEG : FAIM; avale(g, pi, hi, h, m); },
  anna(g, pi, hi, h, _p, b) {
    const o = b.ou ??= []; b.ouT = (b.ouT ?? 0) - DT; if (b.ouT <= 0) { b.ouT = .2; const n = o.length; if (n && Math.hypot(o[n - 2] - h.x, o[n - 1] - h.y) > 260) o.length = 0; o.push(Math.round(h.x), Math.round(h.y)); if (o.length > HIER / .2 * 2) o.splice(0, 2); }
    if (!g.zones.some((z) => z.k === 'double' && z.p === pi && z.h === hi)) zone(g, { k: 'double', x: o[0], y: o[1], r: 16, dur: 1e9, p: pi, h: hi });
    const t = b.tirs?.[0]; if (!t || g.t - t[0] < HIER) return; b.tirs!.shift(); let m: Mob | null = null, q = 250 * 250; for (const n of g.mobs) if (vrai(n) && !n.noir) { const e = (n.x - t[1]) ** 2 + (n.y - t[2]) ** 2; if (e < q) { q = e; m = n; } } if (!m) return;
    const a = Math.atan2(m.y - t[2], m.x - t[1]); shoot(g, pi, hi, 'rouage', a, 330, .82, t[3] * (h.leg ? 1 : DOUBLE), { x: t[1] + Math.cos(a) * 16, y: t[2] + Math.sin(a) * 10 - 14 }); fx(g, 'hier', t[1], t[2], pi);
  },
  pierre(g, pi, hi, h, p, b) {
    b.roule = Math.hypot(p.ix, p.iy) > .1; h.jg = Math.max(0, Math.min(1, (h.jg ?? 0) + (b.roule ? h.leg ? 0 : -DT / PERD : DT / POUSSE)));
    if (b.roule) { b.ecr = (b.ecr ?? 0) - DT; if (b.ecr <= 0) { b.ecr = .4; for (const m of mobsIn(g, h.x, h.y, 34)) if (vrai(m)) hurtMob(g, m, HEROES.pierre.force * .6 * force(g, h), pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: 210 }); } }
    b.pul = (b.pul ?? 0) - DT; if (h.jg < 1 || b.pul > 0) return; b.pul = 2.5; for (const o of amisDe(g, p, h, 190)) { const v = 7 + o.max * .06 * (1 + h.m.sorts); if (o.sh < v) { o.sh = v; o.shT = 3.2; } }
  },
  momie(g, pi, hi, h, p, b) { h.jg = Math.max(0, (h.jg ?? 0) - DT / (h.leg ? REPOUSSE / 2 : REPOUSSE)); b.pul = (b.pul ?? 1) - DT; if (b.pul > 0) return; const o = h.jg < .9 ? amisDe(g, p, h).filter((q) => q.hp < q.max * .9).sort((x, y) => x.hp / x.max - y.hp / y.max)[0] : undefined; if (!o) { b.pul = .4; return; } b.pul = 2.6; h.jg = Math.min(1, h.jg + BANDE); bandage(g, pi, hi, h, o, (6 + o.max * .055) * (1 + h.m.soin)); },
  voyante(g, pi, _hi, h, _p, b) {
    const l = b.cib ??= []; for (const c of l) c[1] -= DT; const rate = l.filter(([id, t]) => t <= 0 || !g.mobs.some((m) => m.id === id && m.hp > 0)); if (rate.length) { b.cib = l.filter((c) => !rate.includes(c)); b.pul = 2; fx(g, 'rate', h.x, h.y - 30, pi); }
    b.pul = (b.pul ?? 1) - DT; if (b.pul > 0 || b.cib!.length >= (h.leg ? 2 : 1)) return; const c = mobsIn(g, h.x, h.y, 290).filter((m) => vrai(m) && !lourd(m) && !m.noir && !b.cib!.some(([id]) => id === m.id)); if (!c.length) { b.pul = .4; return; }
    const m = c[Math.floor(rand(g) * c.length) % c.length]; b.cib!.push([m.id, PRESAGE]); b.pul = .6; zone(g, { k: 'presage', x: m.x, y: m.y, r: MOBS[m.k].r, w: m.id, dur: PRESAGE, p: pi, h: _hi });
  },
  marionnette(g, pi, hi, h, _p, b) {
    b.pul = (b.pul ?? 9) - DT * (1 + Math.min(.5, h.m.recharge ?? 0)); if (b.pul > 0) return; const m = mobsIn(g, h.x, h.y, 260).filter((q) => vrai(q) && !costaud(q)).sort((x, y) => y.max - x.max)[0]; if (!m) return;
    const { k, x, y, max } = m; hurtMob(g, m, m.hp * 3 + 60, pi, { h: hi, quiet: true, fin: true }); if (m.hp > 0) { b.pul = 2; return; } b.pul = ENTREE / (h.leg ? 2 : 1); pantin(g, pi, hi, h, x, y, k, max * 1.6 * (1 + h.m.invoc), (10 + MOBS[k].degats * .8) * force(g, h) * (1 + h.m.invoc), NUMERO);
  },
  gouteur(g, _pi, _hi, h) { if (h.leg && h.hp < h.max * .5) healHero(g, h, h.max * .022 * DT, true, h); },
  sirene(g, pi, hi, h, _p, b) {
    b.pul = (b.pul ?? 0) - DT; const l = b.fx === undefined ? 1e9 : Math.hypot(h.x - b.fx, h.y - b.fy!); if (l < (h.leg ? 58 : 44) && b.pul > 0) return; b.fx = h.x; b.fy = h.y; b.pul = 3; const q = g.zones.filter((z) => z.k === 'flaqueeau' && z.p === pi && z.h === hi); if (q.length > 8) q[0].t = q[0].dur;
    zone(g, { k: 'flaqueeau', x: h.x, y: h.y + 4, r: h.leg ? 50 : 34, dur: h.leg ? 7 : 4.6, every: .5, next: .25, p: pi, h: hi });
  },
};

// ---------- zones
/** Fait vivre une de leurs zones. Vrai : c'était l'une d'elles. */
export function zoneBande(g: Game, z: Zone): boolean {
  const h = g.players[z.p]?.heroes[z.h], tic = () => { z.next -= DT; if (z.next > 0) return false; z.next += z.every; return true; }, neuf = (m: Mob) => vrai(m) && !z.vus!.includes(m.id) && !!z.vus!.push(m.id);
  switch (z.k) {
    case 'double': { const o = h && h.dead <= 0 && h.id === 'anna' ? hierDe(h) : null; if (!o) { z.t = z.dur; return true; } if (Math.abs(o.x - z.x) > 1) z.a = o.x > z.x ? 0 : Math.PI; z.x = o.x; z.y = o.y; z.t = 0; return true; }
    case 'epeefinale': if (z.t >= z.dur) { for (const m of mobsIn(g, z.x, z.y, z.r)) hurtMob(g, m, z.dmg, z.p, { h: z.h, crit: z.w === 2, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 90 + 90 * z.w }); fx(g, 'finale', z.x, z.y, z.w); } return true;
    case 'grillepain': { if (!tic()) return true; const m = mobsIn(g, z.x, z.y, 250).filter((q) => vrai(q) && !q.noir).sort((x, y) => d2(x, z) - d2(y, z)); for (let i = 0; i < Math.min(2, m.length); i++) { const a = vers(z, m[i]); shoot(g, z.p, z.h, 'tartine', a, 330, .8, z.dmg, { x: z.x + (i ? 8 : -8), y: z.y - 22, boom: 34 }); } if (m.length) fx(g, 'ding', z.x, z.y); return true; }
    case 'chouette': { const k = z.t / z.dur, u = Math.sin(Math.min(1, k) * Math.PI); if (k >= .5 && z.next < 90) { z.next = 99; z.vus = []; } z.x = z.px! + Math.cos(z.a) * z.w * u; z.y = z.py! + Math.sin(z.a) * z.w * u; for (const m of mobsIn(g, z.x, z.y, z.r)) if (neuf(m)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 60 }); m.slow = Math.max(m.slow, 1.4); } return true; }
    case 'mousse': if (tic()) { for (const p of g.players) for (const o of p.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 8) healHero(g, o, z.w, false, h); for (const m of mobsIn(g, z.x, z.y, z.r)) { m.slow = Math.max(m.slow, .8); hurtMob(g, m, z.dmg, z.p, { h: z.h, quiet: true }); } } return true;
    case 'emballe': if (z.t >= z.dur) for (const m of mobsIn(g, z.x, z.y, z.r + 14)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: 200 }); fx(g, 'deballe', m.x, m.y, z.p); } return true;
    case 'sarcophage': { const m = g.mobs.find((q) => q.id === z.w && q.hp > 0); if (!m) { z.t = z.dur; return true; } z.x = m.x; z.y = m.y; if (z.t >= z.dur) { hurtMob(g, m, z.dmg, z.p, { h: z.h, crit: true }); fx(g, 'couvercle', z.x, z.y, z.p); } return true; }
    case 'bouledecristal': { const v = 260 * DT; z.x += Math.cos(z.a) * v; z.y += Math.sin(z.a) * v; for (const m of mobsIn(g, z.x, z.y, z.r)) if (neuf(m)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 190 }); if (!MOBS[m.k].solide) m.vuln = Math.max(m.vuln, 4); } return true; }
    case 'presage': { const m = g.mobs.find((q) => q.id === z.w && q.hp > 0); if (!m || !h?.b?.cib?.some(([id]) => id === z.w)) { z.t = z.dur; return true; } z.x = m.x; z.y = m.y; return true; }
    case 'guignol': { const m = densest(g, z, 260, 80); if (m) { const l = dist(m, z) || 1, v = Math.min(Math.max(0, l - 26), 105 * DT); z.x += (m.x - z.x) / l * v; z.y += (m.y - z.y) / l * v; z.a = m.x > z.x ? 0 : Math.PI; } if (tic()) { const l = mobsIn(g, z.x, z.y, z.r).filter(vrai); for (const q of l) hurtMob(g, q, z.dmg, z.p, { h: z.h, kx: q.x - z.x, ky: q.y - z.y, k: 110 }); if (l.length) fx(g, 'gourdin', z.x, z.y, z.a > 1 ? 1 : 0); } return true; }
    case 'poison': if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, fin: true }); m.slow = Math.max(m.slow, .5); } return true;
    case 'plat': { if (!h || h.dead > 0) { z.t = z.dur; return true; } const k = Math.min(1, z.t / z.dur), u = Math.sin(k * Math.PI); if (k >= .5 && !z.w) { z.w = 1; z.vus = []; } z.x = h.x + (z.px! - h.x) * u; z.y = h.y + (z.py! - h.y) * u; for (const m of mobsIn(g, z.x, z.y, z.r)) if (neuf(m)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: 80 }); if (m.hp > 0) fige(g, m, z.suite ?? .5); fx(g, 'gong', m.x, m.y); } return true; }
    case 'flaqueeau': if (tic()) { for (const p of g.players) for (const o of p.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 6) healHero(g, o, (.5 + o.max * .005) * (1 + (h?.m.soin ?? 0)), true, h); for (const m of mobsIn(g, z.x, z.y, z.r)) if (!lourd(m)) { if (m.slow <= 0) fx(g, 'glissade', m.x, m.y); m.slow = Math.max(m.slow, .9); } } return true;
    case 'vague': { const v = 300 * DT; z.x += Math.cos(z.a) * v; z.y += Math.sin(z.a) * v; const C = Math.cos(z.a), S = Math.sin(z.a); for (const m of [...g.mobs]) { if (!vrai(m)) continue; const dx = m.x - z.x, dy = m.y - z.y; if (Math.abs(dx * C + dy * S) < 30 + MOBS[m.k].r && Math.abs(-dx * S + dy * C) < z.w + MOBS[m.k].r) { if (!lourd(m) && !m.st) { m.x += C * v * (MOBS[m.k].semi ? .3 : .62); m.y += S * v * (MOBS[m.k].semi ? .3 : .62); bounds(m, placeOf(g), MOBS[m.k].r * .6); } if (z.vus!.includes(m.id)) continue; z.vus!.push(m.id); hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: C, ky: S, k: 380 }); if (m.hp > 0) m.slow = Math.max(m.slow, 1.5); } } return true; }
    default: return false;
  }
}

// ---------- formes ultimes
interface C { g: Game; pi: number; hi: number; h: Hero; p: Party; v: number; pres: Mob[] }
const onde = (c: C, r: number, dmg: number, k: number, s = 0): void => { for (const m of mobsIn(c.g, c.h.x, c.h.y, r)) { hurtMob(c.g, m, dmg * c.v, c.pi, { h: c.hi, kx: m.x - c.h.x, ky: m.y - c.h.y, k }); if (s && m.hp > 0) fige(c.g, m, s); } fx(c.g, `u-${c.h.id}`, c.h.x, c.h.y, r); };
const chute = (c: C, r: number, dmg: number): boolean => { const m = densest(c.g, c.h, 300, r); if (!m) return false; zone(c.g, { k: 'ult', x: m.x, y: m.y, r, dur: .62, dmg: dmg * c.v, p: c.pi, h: c.hi }); fx(c.g, `u-${c.h.id}`, m.x, m.y, r); return true; };
export const POULS_B: Partial<Record<HeroId, [number, (c: C) => boolean]>> = {
  beta: [4, (c) => chute(c, 90, 66)],
  ogre: [5, (c) => { onde(c, 185, 27, -330, .5); return true; }],
  anna: [4, (c) => { const l = c.pres.filter((m) => vrai(m) && !m.noir).slice(0, 4); if (!l.length) return false; for (const m of l) shoot(c.g, c.pi, c.hi, 'rouage', vers(c.h, m), 350, .9, 27 * c.v, { pierce: 1 }); fx(c.g, 'u-anna', c.h.x, c.h.y, 60); return true; }],
  elfe: [4, (c) => { const l = c.pres.filter((m) => vrai(m) && !m.noir).sort((a, b) => boude(c.h, a, c.pi) - boude(c.h, b, c.pi) || d2(a, c.h) - d2(b, c.h)).slice(0, 3); for (const m of l) { fx(c.g, 'u-elfe', m.x, m.y, 40); hurtMob(c.g, m, 24 * c.v, c.pi, { h: c.hi, crit: true }); } return l.length > 0; }],
  pierre: [5, (c) => { const l = c.pres.filter(vrai); if (!l.length) return false; for (let i = 0; i < 3; i++) { const m = l[Math.floor(rand(c.g) * l.length) % l.length]; eboule(c.g, c.pi, c.hi, m.x, m.y, 66, 34 * c.v, i * .2); } fx(c.g, 'u-pierre', c.h.x, c.h.y, 60); return true; }],
  pirate: [5, (c) => { const m = densest(c.g, c.h, 280, 90); if (!m) return false; bordee(c.g, c.pi, c.hi, vers(c.h, m), 4, 27 * c.v); fx(c.g, 'u-pirate', c.h.x, c.h.y, 60); return true; }],
  momie: [4, (c) => { onde(c, 155, 13, 0, .7); for (const o of amisDe(c.g, c.p, c.h)) healHero(c.g, o, o.max * .045 * (1 + c.h.m.soin), false, c.h); return true; }],
  voyante: [5, (c) => chute(c, 88, 58)],
  marionnette: [6, (c) => { if (c.g.minions.filter((q) => q.k === 'pantin' && q.p === c.pi).length > 4) return false; pantin(c.g, c.pi, c.hi, c.h, c.h.x + 26, c.h.y + 8, undefined, 90 * vieillit(c.g), 22 * c.v, 11); onde(c, 130, 17, 190, .4); return true; }],
  chatpitre: [4, (c) => { onde(c, 128, 26, 200); return true; }],
  gouteur: [5, (c) => { zone(c.g, { k: 'poison', x: c.h.x, y: c.h.y, r: 118, dur: 2.6, every: .4, dmg: 6 * c.v, p: c.pi, h: c.hi }); fx(c.g, 'u-gouteur', c.h.x, c.h.y, 118); return true; }],
  sirene: [5, (c) => { const m = densest(c.g, c.h, 260, 110) ?? c.pres[0]; if (!m) return false; deferle(c.g, c.pi, c.hi, c.h, vers(c.h, m), 104, 30 * c.v); fx(c.g, 'u-sirene', c.h.x, c.h.y, 60); return true; }],
  maillard: [4, (c) => { const l = c.pres.filter((m) => vrai(m) && !m.noir).slice(0, 6); if (!l.length) return false; for (const m of l) shoot(c.g, c.pi, c.hi, 'flecheperdue', vers(c.h, m), 430, .85, 24 * c.v, { pierce: 1 }); fx(c.g, 'u-maillard', c.h.x, c.h.y, 60); return true; }],
};
/** Ce que le mime ultime ne refait pas : ces gestes-là le déplaceraient, ou n'auraient pas de sens chez lui */
export const PAS_LUI_B: SkillId[] = ['atable', 'ventre', 'pasprets', 'dixmille', 'boulet', 'abordage', 'entrechat', 'attrape'];
/** Jauge montrée à l'écran. Bêta : traits coloriés (dizaines) et coups avant le bug. Ogre : goût en bouche. Golem : mousse en %, 1 000 de plus quand il roule. Momie : bandelettes données en %. Chat : vies qui restent. Goûteur : dégâts en moins, en %. */
export const jaugeB = (p: Party, h: Hero): [] | [number] => { switch (h.id) {
  case 'beta': return [Math.min(4, Math.floor(p.lvl / 5)) * 10 + Math.min(9, (h.leg ? BUG_LEG : BUG) - 1 - (h.b?.n ?? 0))]; case 'ogre': return [(h.b?.goutT ?? 0) > 0 ? h.b!.gout ?? 0 : 0]; case 'pierre': return [Math.round((h.jg ?? 0) * 100) + (h.b?.roule ? 1000 : 0)]; case 'momie': return [Math.round((h.jg ?? 0) * 100)];
  case 'voyante': return [h.jg ?? 0]; case 'chatpitre': return [viesDe(h)]; case 'gouteur': return [Math.round(IMMUNISE * (1 - h.hp / h.max) * 100)]; case 'marionnette': return [Math.round((1 - Math.max(0, Math.min(ENTREE, h.b?.pul ?? 0)) / ENTREE) * 100)]; default: return []; } };
