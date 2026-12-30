// Les dix héros arrivés en 1.18 : prêtresse du soleil, somnambule, cavalier, paysan en colère, roi pédant et son chevalier, arcaniste, fée, porteur, armoire normande et moine bagarreur. Leurs attaques, leurs états, et ce qui les rend uniques.
import { ALLURE, HEROES, MOBS, type ShotKind, type SkillId } from './data';
import { DT, bounds, calm, d2, densest, dist, effet, fige, healHero, hurtMob, inLine, mobsIn, refresh, shoot, zone, type Game, type Hero, type Minion, type Mob, type Party, type Shot, type SkillState, type Zone } from './game';
import { amisDe } from './ensemble';
import { age } from './events';
import { dit } from './repliques';
import { between, rand } from './rng';
import type { World } from './map';
import { guide } from './donjon';
import type { Lancer } from './talents';

interface Ou { x: number; y: number; r: number }
/** Un état qui prend le héros tout entier. t : secondes restantes, n : prochain coup, a : angle, r : rayon, d : dégâts ou soins par seconde, m : cible, ids : avalés, par : qui l'a mis là (équipe, rang) */
export interface ActeC { k: 'cache' | 'placard' | 'piste' | 'sandales' | 'avale'; t: number; dur: number; n: number; a: number; r: number; d: number; L: number; m?: number; ids?: number[]; par?: [number, number] }
/** Le galop de Sieur Galopin : cap, vitesse, secondes tout droit, et qui il vient de heurter (monstre, instant) */
export interface Galop { a: number; v: number; s: number; vus: [number, number][] }
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vers = (a: { x: number; y: number }, b?: { x: number; y: number } | null) => b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
const ecart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const vrai = (m: Mob) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible;
const gros = (g: Game, h: { x: number; y: number }, r: number): Mob | undefined => mobsIn(g, h.x, h.y, r).filter((m) => vrai(m) && !m.noir).sort((a, b) => b.hp - a.hp)[0];
const lourd = (m: Mob) => { const d = MOBS[m.k]; return !!d.boss || !!d.solide || !d.vitesse || !!m.dort; };
/** Trop gros pour être avalé, retourné ou changé en canard */
const costaud = (m: Mob) => lourd(m) || !!MOBS[m.k].semi || !!m.elite || m.k === 'pilone';
const moi = (h: Hero, r = 40): Ou => ({ x: h.x, y: h.y, r });
const vieillit = (g: Game) => 1 + age(g) / 400;

// ---------- ce qui les rend uniques
/** Soleil : secondes pour monter, durée de midi, force en plus. Lune : durée d'une phase, force en croissant, soin en pleine lune. */
export const LEVER = 40, MIDI = 6, MIDI_FORCE = .15, PHASE = 12, CROISSANT = .3, PLEINE = .55;
/** Paysan : ennemis vaincus par navet. Roi : or en plus, repos de Sire Mené. Fée : secondes pour être bien reposée, force en plus. Porteur : dégâts par coffre. Armoire : secondes entre deux rangements. Moine : force par coup, et combo au plus haut. */
export const NAVET = 20, NAVET_LEG = 12, OR_ROI = .1, REPOS_SIRE = 6, REPOSEE = 14, REVEIL_FEE = .8, PAR_COFFRE = .04, COFFRES_SAC = 20, RANGE = 40, PAR_COUP = .015, COMBO = 50, COMBO_ULT = 80;
const comboMax = (h: Hero) => h.ult ? COMBO_ULT : COMBO;
export const midi = (h: Hero): boolean => (h.mid ?? 0) > 0;
/** Croissant et pleine lune : avec l'éclipse de poche, les deux à la fois */
const croissante = (h: Hero) => h.id === 'lune' && (h.leg || !h.jg), pleine = (h: Hero) => h.id === 'lune' && (h.leg || !!h.jg);
export function bonusC(p: Party, h: Hero, m: Hero['m']): void { if (h.id === 'roi') m.or += OR_ROI; else if (h.id === 'porteur') m.force += PAR_COFFRE * Math.min(COFFRES_SAC, p.chests); }
/** Force du moment */
export const elanC = (h: Hero): number => midi(h) ? 1 + MIDI_FORCE : croissante(h) ? 1 + CROISSANT : h.id === 'tatane' ? 1 + PAR_COUP * (h.jg ?? 0) : 1;
/** La fée se réveille pour attaquer : la force de son repos */
export const eveil = (h: Hero): number => { if (h.id !== 'fee') return 1; const v = 1 + REVEIL_FEE * (h.jg ?? 0); h.jg = 0; return v; };
/** Un coffre s'ouvre : le sac du porteur s'alourdit */
export function charge(g: Game, p: Party): void { const h = p.heroes.find((o) => o.id === 'porteur'); if (h) { refresh(p); if (h.dead <= 0 && p.chests <= COFFRES_SAC) fx(g, 'sac', h.x, h.y, p.chests); } }
/** Une équipe vient de vaincre un ennemi : un navet de plus, bientôt */
export function recolte(g: Game, p: Party): void {
  p.heroes.forEach((h, hi) => {
    if (h.id !== 'paysan' || h.dead > 0) return; h.jg = (h.jg ?? 0) + 1; if (h.jg < (h.leg ? NAVET_LEG : NAVET)) return; h.jg = 0;
    if (g.zones.filter((z) => z.k === 'navet' && z.w === 2 && z.h === hi).length > 2) return; const a = rand(g) * 6.283, l = between(g, 55, 105), o = { x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l * .8 };
    zone(g, { k: 'navet', x: o.x, y: o.y, r: 34, w: 2, dur: 25, p: g.players.indexOf(p), h: hi }); fx(g, 'pousse', o.x, o.y);
  });
}
/** Ce que lance le porteur : plus il a ouvert de coffres, plus c'est lourd */
const SAC: ShotKind[] = ['chope', 'godasse', 'buste', 'commode'];
export const objet = (p: Party, h: Hero): ShotKind => { h.tr = (h.tr ?? 0) + 1; return SAC[h.tr % (2 + Math.min(2, Math.floor(p.chests / 3)))]; };
/** Combien ce monstre a envie de ce héros-là : personne ne voit celui qui est caché */
export const envieC = (h: Hero): number => h.ac?.k === 'cache' || h.ac?.k === 'placard' ? .02 : 1;
/** Un héros sans tir qui va quand même au contact, depuis l'arrière */
export const auContact = (h: Hero): boolean => h.id === 'paysan';

/** Ce qui reste d'un coup reçu */
export function encaisseC(g: Game, pi: number, h: Hero, v: number, killer: string): number {
  if (h.ac?.k === 'cache' || h.ac?.k === 'placard') return 0;
  if ((h.eq ?? 0) > 0) {
    let t: Mob | null = null, b = 1e12; for (const m of g.mobs) if (vrai(m)) { const q = d2(m, h) * (m.k === killer ? 1 : 9); if (q < b && q < 260 * 260) { b = q; t = m; } }
    fx(g, 'esquive', h.x, h.y, pi); if (t) { hurtMob(g, t, h.eqD ?? 20, pi, { h: g.players[pi].heroes.indexOf(h), crit: true, kx: t.x - h.x, ky: t.y - h.y, k: 150 }); if (h.id === 'tatane') h.jg = Math.min(comboMax(h), (h.jg ?? 0) + 1); } return 0;
  }
  if ((h.creme ?? 0) > 0) v *= 1 - (h.cremeF ?? .3);
  const s = g.minions.find((q) => q.k === 'sire' && q.p === pi && (q.garde ?? 0) > 0); if (s) { s.hp = Math.max(1, s.hp - v * .4); s.swing = .1; fx(g, 'toc', h.x, h.y - 14); v *= s.gardeF ?? .2; }
  return v;
}
/** Il vient de prendre un coup pour de bon */
export const heurt = (h: Hero): void => { if (h.id === 'tatane') h.jg = Math.floor((h.jg ?? 0) * (h.leg ? .9 : .5)); };
/** Après un coup de base de près */
export const toucheC = (h: Hero, fait: number): void => { if (h.id === 'tatane' && fait > 0) { h.jg = Math.min(comboMax(h), (h.jg ?? 0) + 1); h.jgT = 3.5; } };
/** Il devrait tomber : une armoire de l'équipe le range à temps. Vrai : pas encore. */
export function sursisC(g: Game, pi: number, h: Hero): boolean {
  const p = g.players[pi], j = p.heroes.findIndex((o) => o.id === 'armoire' && o !== h && o.dead <= 0 && !((o.rang ?? 0) > 0)); if (j < 0) return false; const o = p.heroes[j];
  o.rang = o.ult ? RANGE / 2 : RANGE; h.hp = Math.max(1, h.max * .15); h.act = undefined; h.ac = { k: 'placard', t: 4, dur: 4, n: 0, a: 0, r: 0, d: 0, L: 1, par: [pi, j] }; fx(g, 'range', o.x, o.y, pi); return true;
}
/** Il est vraiment tombé : tout s'arrête */
export function calmeC(h: Hero): void { h.ac = undefined; h.echo = undefined; h.eq = h.creme = h.mid = 0; if (h.id === 'soleil' || h.id === 'tatane' || h.id === 'fee') h.jg = 0; delete h.gal; }
/** Qui la fée peut-elle relever ? Les siens d'abord, puis ceux de l'équipe d'à côté */
export function mortsDe(g: Game, p: Party): Hero[] { const l = p.heroes.filter((h) => h.dead > 1); return l.length ? l : g.players.filter((q) => q !== p && d2(q, p) < 450 * 450).flatMap((q) => q.heroes.filter((h) => h.dead > 1)); }

// ---------- le galop
/** Sieur Galopin ne marche pas : il traverse les ennemis, fait demi-tour, et recommence. Personne à charger : il tourne autour de l'équipe. */
export function galope(g: Game, pi: number, hi: number, h: Hero, p: Party, w: World): void {
  const q = (h.gal ??= { a: vers(p, h), v: 120, s: 0, vus: [] }), vmax = 285 * ALLURE * (1 + Math.min(.5, h.m.vitesse)) * (h.haste > 0 ? 1.15 : 1) * (h.ult ? 1.2 : 1) * ((h.toile ?? 0) > 0 ? 0 : 1); let t: Mob | null = null, b = 1e9;
  if (!h.repli) for (const m of g.mobs) if (vrai(m)) { const l = dist(m, p) - MOBS[m.k].r; if (l > 185) continue; const s = dist(m, h) + Math.abs(ecart(vers(h, m), q.a)) * 55; if (s < b) { b = s; t = m; } } h.tgt = t?.id ?? 0;
  const la = guide(w, h, p), loin = la !== p || dist(h, p) > 235, R = 92, /* en donjon, la porte d'abord : un cheval ne traverse pas les murs */ o = Math.atan2((h.y - p.y) / .8, h.x - p.x) + .75, but = loin ? la : t ?? { x: p.x + Math.cos(o) * R, y: p.y + Math.sin(o) * R * .8 };
  if (loin) q.s = 0; q.s -= DT; const e = q.s > 0 ? 0 : ecart(vers(h, but), q.a), tour = 5.6 * DT; q.a += Math.max(-tour, Math.min(tour, e));
  const veut = vmax * (!t && !loin ? .72 : 1) * (Math.abs(e) > .7 ? .55 : 1); q.v += Math.max(-900 * DT, Math.min(420 * DT, veut - q.v));
  const x = h.x, y = h.y; h.x += Math.cos(q.a) * q.v * DT; h.y += Math.sin(q.a) * q.v * DT; bounds(h, w, 6, false, true); if (Math.hypot(h.x - x, h.y - y) < q.v * DT * .4) { q.a = vers(h, la); q.s = 0; q.v *= .7; } if (dist(h, p) > (w.walk ? 380 : w.murs ? 420 : 520)) { h.x = p.x; h.y = p.y; } /* la même laisse que les autres, un peu plus longue */ if (Math.abs(Math.cos(q.a)) > .15) h.face = Math.cos(q.a) > 0 ? 1 : -1;
  const pause = HEROES.cavalier.cadence / (1 + h.m.cadence) / (h.haste > 0 ? 1.4 : 1); if (q.vus.length) q.vus = q.vus.filter(([, s]) => g.t - s < pause);
  for (const m of mobsIn(g, h.x, h.y, 24 * (1 + h.m.portee))) if (vrai(m) && !q.vus.some(([id]) => id === m.id)) {
    q.vus.push([m.id, g.t]); q.s = Math.max(q.s, .26); h.swing = .2; h.sx = Math.cos(q.a); h.sy = Math.sin(q.a); const crit = rand(g) < .05 + h.m.crit, cote = (m.y - h.y) * h.sx - (m.x - h.x) * h.sy >= 0 ? 1 : -1;
    hurtMob(g, m, HEROES.cavalier.force * (.4 + .85 * Math.min(1.15, q.v / (285 * ALLURE))) * (1 + h.m.force) * (h.bless > 0 ? 1.25 : 1) * between(g, .88, 1.12) * (crit ? 2 : 1), pi, { crit, h: hi, kx: -h.sy * cote + h.sx * .5, ky: h.sx * cote + h.sy * .5, k: 130 }); if (h.pa.hache) m.slow = Math.max(m.slow, 1); fx(g, 'sabots', m.x, m.y - 8, Math.round(q.a * 100));
  }
}

// ---------- Sire Mené
export const sireDe = (g: Game, pi: number, hi?: number): Minion | undefined => g.minions.find((q) => q.k === 'sire' && q.p === pi && (hi === undefined || q.h === hi));
const vieSire = (g: Game, h: Hero) => 160 * (1 + h.m.pv) * (1 + h.m.invoc) * (1 + age(g) / 420) * (h.ult ? 1.4 : 1);
const forceSire = (g: Game, h: Hero) => HEROES.roi.force * (1 + h.m.force) * (h.bless > 0 ? 1.25 : 1) * between(g, .88, 1.12);
/** Debout, qu'il soit reposé ou non */
const leve = (q: Minion): void => { if ((q.repos ?? 0) > 0) { q.repos = 0; q.hp = Math.max(q.hp, q.max * .5); } q.souffle = 0; };
/** Une étape pour Sire Mené, ou pour un paysan de la jacquerie */
export function vassal(g: Game, q: Minion, w: World): void {
  const p = g.players[q.p], h = p?.heroes[q.h ?? -1], S = q.k === 'sire'; if (!h) { q.ttl = 0; return; }
  if (dist(q, p) > (w.walk ? 300 : 620)) { q.x = p.x + 24; q.y = p.y + 16; } const va = (x: number, y: number, v: number) => { const l = Math.hypot(x - q.x, y - q.y) || 1, s = Math.min(l, v * ALLURE * DT); q.x += (x - q.x) / l * s; q.y += (y - q.y) / l * s; if (Math.abs(x - q.x) > 3) q.face = x > q.x ? 1 : -1; };
  if (S) {
    const mx = vieSire(g, h), R = h.leg ? 2 : REPOS_SIRE; q.ttl = 1e6; if ((q.garde ?? 0) > 0) q.garde! -= DT;
    if (q.hp <= 0) { q.repos = R; q.hp = 1; q.vite = q.garde = 0; fx(g, 'soupir', q.x, q.y, q.p); } if (mx > q.max) { q.hp += mx - q.max; q.max = mx; } if (h.dead > 0) q.repos = Math.max(q.repos ?? 0, .4); // enfin tranquille
    if ((q.repos ?? 0) > 0) { q.repos! -= DT; q.hp = Math.min(q.max, q.hp + q.max * DT / R); if (q.repos! <= 0) fx(g, 'repart', q.x, q.y, q.p); return; }
    if ((q.vite ?? 0) > 0) { q.vite! -= DT; if (q.vite! <= 0) { q.souffle = 1.2; fx(g, 'souffle', q.x, q.y, q.p); } } else if ((q.souffle ?? 0) > 0) { q.souffle! -= DT; return; } q.hp = Math.min(q.max, q.hp + q.max * .004 * DT);
  }
  let t: Mob | null = null, b = 1e12; for (const m of g.mobs) if (vrai(m) && d2(m, p) < (S ? 245 : 330) ** 2) { const e = d2(m, q); if (e < b) { b = e; t = m; } }
  if (!t) { if (S) { const n = Math.hypot(p.tx, p.ty) || 1; if (Math.hypot(p.x + p.tx / n * 74 - q.x, p.y + p.ty / n * 74 - q.y) > 26) va(p.x + p.tx / n * 74, p.y + p.ty / n * 74, 150); } else if (dist(q, p) > 80) va(p.x, p.y, 150); if (w.walk || w.ring) bounds(q, w, 8); return; }
  const l = Math.sqrt(b), portee = MOBS[t.k].r + (S ? 34 : 24); if (l > portee) va(t.x, t.y, S ? 165 : 185); else q.face = t.x > q.x ? 1 : -1; if (w.walk || w.ring) bounds(q, w, 8);
  if (l > portee + 6 || q.atk > 0) return; q.swing = .2;
  if (!S) { q.atk = .8; hurtMob(g, t, q.dmg, q.p, { kx: t.x - q.x, ky: t.y - q.y, k: 60, h: q.h }); return; }
  q.atk = HEROES.roi.cadence / (1 + h.m.cadence) / (h.haste > 0 ? 1.4 : 1) / ((q.vite ?? 0) > 0 ? q.viteF ?? 2 : 1); const crit = rand(g) < .05 + h.m.crit, v = forceSire(g, h) * (crit ? 2 : 1), a = vers(q, t);
  for (const m of mobsIn(g, q.x, q.y, h.ult ? 92 : portee + 8)) if (vrai(m) && (m === t || h.ult || Math.abs(ecart(vers(q, m), a)) < .8)) hurtMob(g, m, m === t ? v : v * .55, q.p, { crit, kx: m.x - q.x, ky: m.y - q.y, k: 55, h: q.h }); fx(g, 'epeesire', q.x + Math.cos(a) * 30, q.y + Math.sin(a) * 26 - 12, Math.round(a * 100));
}
/** Les monstres laissent tranquille un chevalier assis, et se jettent sur celui qui protège son roi */
export const envieSire = (q: Minion): number => (q.repos ?? 0) > 0 ? 0 : (q.garde ?? 0) > 0 ? 7 : 1.7;
/** Ce que l'affichage doit savoir d'un vassal : à l'œuvre, assis, pressé, essoufflé ou bouclier, et s'il est en or */
export const mine = (g: Game, q: Minion): string => q.k === 'paysan' ? String(q.id % 3) : ((q.repos ?? 0) > 0 ? 'a' : (q.garde ?? 0) > 0 ? 'g' : (q.vite ?? 0) > 0 ? 'v' : (q.souffle ?? 0) > 0 ? 's' : 'd') + (g.players[q.p]?.heroes[q.h ?? 0]?.ult ? 'o' : '');

// ---------- attaques
const acte = (h: Hero, a: Omit<ActeC, 'dur' | 'n'>): void => { h.ac = { ...a, dur: a.t, n: 0 }; };
/** Un ordre du roi. Le mime, qui n'a pas de chevalier, se sert de celui de l'équipe ; sinon, il fait le geste tout seul. */
const ordre = (c: Lancer, k: string, f: (q: Minion) => void): boolean => { const q = sireDe(c.g, c.pi, c.h.id === 'roi' ? c.hi : undefined); if (!q) return false; leve(q); f(q); fx(c.g, c.ok ? 'merci' : k, c.h.x, c.h.y, c.pi); return true; };
const grele = (g: Game, pi: number, hi: number, h: Hero, n: number, dmg: number, ok: boolean): void => { const l = mobsIn(g, h.x, h.y, 330).filter(vrai).sort((a, b) => d2(a, h) - d2(b, h)), a0 = vers(h, l[0]); for (let i = 0; i < n; i++) shoot(g, pi, hi, 'missile', a0 + (i - (n - 1) / 2) * .42, 330, 1.7, dmg, { crit: ok, vise: l.length ? l[i % l.length].id : 0 }); };
const attrape = (g: Game, h: Hero, r: number, n: number): Mob[] => { const m = densest(g, h, r, 72); return m ? mobsIn(g, m.x, m.y, 78).filter((q) => vrai(q) && !costaud(q)).sort((a, b) => d2(a, m) - d2(b, m)).slice(0, n) : []; };
const claque = (g: Game, pi: number, hi: number, h: Hero, r: number, dmg: number): void => { for (const m of mobsIn(g, h.x, h.y, r)) hurtMob(g, m, dmg, pi, { h: hi, kx: m.x >= h.x ? 1 : -1, ky: (m.y - h.y) / 200, k: 370 }); };

export const COUR: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  // ---------- Râ Dieuse
  coupdesoleil: (c) => { const { g, h, L } = c, m = densest(g, h, 260, 88) ?? c.pres[0] ?? h, r = 84 + 5 * L; zone(g, { k: 'insolation', x: m.x, y: m.y, r, dur: 2.4 * c.D, every: .4, next: .1, dmg: (4.4 + 2.4 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r }; },
  midi: (c) => { const { g, h, L } = c, r = 165 + 6 * L; if (h.id === 'soleil') { h.jg = 1; h.mid = (MIDI + .4 * (L - 1)) * c.D * (h.leg ? 2 : 1); } for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (16 + 8 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp > 0) { fige(g, m, .6 * c.D); m.slow = Math.max(m.slow, 2.4); } } return moi(h, r); },
  creme: (c) => { for (const f of c.amis) { f.creme = 4 * c.D; f.cremeF = Math.min(.6, .26 + .04 * c.L + c.h.m.sorts * .2); } return moi(c.h, 110); },
  // ---------- Claire Delune
  croissant: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 230, 80) ?? c.pres[0]), l = 225 + 8 * L; zone(g, { k: 'lame', x: h.x, y: h.y, r: 34 + 2 * L, a, dur: 1.25, dmg: (14 + 6.5 * L) * c.F * c.K, p: c.pi, h: c.hi, px: h.x + Math.cos(a) * l, py: h.y + Math.sin(a) * l, vus: [] }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r: 34 + 2 * L }; },
  maree: (c) => { const { g, h, L } = c, r = 178 + 8 * L; for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (12 + 6 * L) * c.F * c.K, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 430 }); m.slow = Math.max(m.slow, 1.4); } for (const z of g.zones) if (z.foe && (z.k === 'bave' || z.k === 'flammes' || z.k === 'givre') && dist(z, h) < r + z.r * .5) { z.t = z.dur; z.next = 9; } return moi(h, r); },
  facecachee: (c) => { const { g, h, L } = c, o = c.amis.filter((q) => !q.ac && !q.act).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (!o) return moi(h); acte(o, { k: 'cache', t: 3 * c.D, a: 0, r: 0, d: ((9 + 4.5 * L) * c.H + o.max * .05) / 1.5, L, par: [c.pi, c.hi] }); fx(g, 'cache', o.x, o.y); return { x: o.x, y: o.y, r: 40 }; },
  // ---------- Sieur Galopin
  piste: (c) => { const { h, L } = c; acte(h, { k: 'piste', t: 4 * c.D, a: Math.atan2(h.y - c.p.y, h.x - c.p.x), r: 98 + 3 * L, d: (17 + 8 * L) * c.F * c.K, L }); h.gal = undefined; return { x: c.p.x, y: c.p.y, r: 98 + 3 * L }; },
  joute: (c) => {
    const { g, h, L } = c, m = gros(g, h, 320); if (!m) return moi(h); const a = vers(h, m), l = dist(h, m), C = Math.cos(a), S = Math.sin(a), d = (34 + 16 * L) * c.F * c.K, x0 = h.x, y0 = h.y, fin = l + 46; h.x += C * fin; h.y += S * fin; h.dash = .36; h.face = C >= 0 ? 1 : -1; if (h.gal) { h.gal.a = a; h.gal.v = 300 * ALLURE; h.gal.s = .2; }
    for (const q of [...g.mobs]) if (vrai(q) && inLine(q, x0, y0, C, S, fin + 20, 30 + MOBS[q.k].r)) { const cote = (q.y - y0) * C - (q.x - x0) * S >= 0 ? 1 : -1; hurtMob(g, q, d * (q === m ? 1.1 + Math.min(1.1, l / 240) : .7), c.pi, { h: c.hi, crit: q === m, kx: q === m ? C : -S * cote + C * .5, ky: q === m ? S : C * cote + S * .5, k: q === m ? 200 : 300 }); if (q === m) fige(g, q, .6); } if (h.leg && m.hp <= 0) (c.s as SkillState).cd = .5; return { x: h.x, y: h.y, r: 32 };
  },
  enselle: (c) => { const { g, h, p, L } = c, t = (1.5 + .1 * (L - 1)) * c.D; for (const q of g.players) if (q === p || q.heroes.some((o) => c.amis.includes(o))) { q.selle = Math.max(q.selle ?? 0, t); zone(g, { k: 'galopade', x: q.x, y: q.y, r: 128 + 4 * L, dur: t, every: .3, dmg: (12 + 6 * L) * c.F * c.K, p: c.pi, h: c.hi, w: g.players.indexOf(q) }); } return { x: p.x, y: p.y, r: 128 + 4 * L }; },
  // ---------- Jacques Rie
  semis: (c) => { const { g, h, p, L } = c, n = 4 + (L >= 5 ? 2 : L >= 3 ? 1 : 0), a0 = rand(g) * 6.283; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; zone(g, { k: 'navet', x: p.x + Math.cos(a) * (62 + (i % 2) * 34), y: p.y + Math.sin(a) * (52 + (i % 2) * 28), r: 20, w: 1, a: (20 + 9 * L) * c.H, dur: 14 + i * .1, dmg: (14 + 7 * L) * c.F * c.K, p: c.pi, h: c.hi }); } return { x: p.x, y: p.y, r: 96 }; },
  jacquerie: (c) => { const { g, h, L } = c; vilains(g, c.pi, c.hi, h, 4 + Math.floor(L / 2), 8 * c.D, (6 + 3 * L) * c.F * c.K * (1 + h.m.invoc)); return moi(h, 60); },
  epouvantail: (c) => { const { g, p, L } = c, r = 126 + 6 * L; zone(g, { k: 'epouvantail', x: p.x, y: p.y, r, dur: (5 + .3 * (L - 1)) * c.D, every: .5, dmg: (4 + 2.4 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: p.x, y: p.y, r }; },
  // ---------- Sa Suffisance Égo Iᵉʳ
  autravail: (c) => {
    const { g, h, L } = c, m = gros(g, h, 300), d = (56 + 26 * L) * c.F * c.K; if (!m) { ordre(c, 'ordre', () => undefined); return moi(h); }
    ordre(c, 'ordre', (q) => { const a = vers(m, h), l = MOBS[m.k].r + 24; fx(g, 'saute', q.x, q.y, c.pi); q.x = m.x + Math.cos(a) * l; q.y = m.y + Math.sin(a) * l; q.face = m.x > q.x ? 1 : -1; q.swing = .25; }); hurtMob(g, m, d, c.pi, { crit: true, h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 160 }); if (m.hp > 0) fige(g, m, (1.2 + .12 * L) * c.D); for (const q of mobsIn(g, m.x, m.y, 60)) if (q !== m) hurtMob(g, q, d * .4, c.pi, { h: c.hi, kx: q.x - m.x, ky: q.y - m.y, k: 200 }); return { x: m.x, y: m.y, r: 60 };
  },
  plusvite: (c) => { const { h, L } = c; if (!ordre(c, 'ordre', (q) => { q.vite = 5 * c.D; q.viteF = 2 + .15 * (L - 1); q.atk = 0; })) h.haste = Math.max(h.haste, 5 * c.D); return moi(h, 60); },
  protegezmoi: (c) => { const { h, p, L } = c; if (!ordre(c, 'ordre', (q) => { q.garde = 4 * c.D; q.gardeF = Math.max(.08, .24 - .03 * L); q.x = p.x + 20; q.y = p.y + 10; })) for (const f of c.amis) { f.creme = 4 * c.D; f.cremeF = .3; } return { x: p.x, y: p.y, r: 120 }; },
  // ---------- Perlin Pinpin
  poudre: (c) => { const { g, h, L } = c, m = densest(g, h, 240, 92) ?? c.pres[0] ?? h, r = 90 + 5 * L, t = (4 + .25 * (L - 1)) * c.D; for (const q of mobsIn(g, m.x, m.y, r)) if (vrai(q)) { if (costaud(q)) { hurtMob(g, q, (30 + 14 * L) * c.F * c.K, c.pi, { h: c.hi }); q.vuln = Math.max(q.vuln, 3 * c.D); continue; } hurtMob(g, q, (8 + 5 * L) * c.F * c.K, c.pi, { h: c.hi }); if (q.hp > 0) { if (q.st) calm(g, q); q.cn = t; q.vuln = Math.max(q.vuln, t); } } return { x: m.x, y: m.y, r }; },
  missiles: (c) => { const { g, h, L } = c; grele(g, c.pi, c.hi, h, 8 + Math.floor(L / 2), (10 + 4.6 * L) * c.F * c.K, c.ok); return moi(h, 60); },
  contretemps: (c) => { const { g, h, L } = c, r = 225 + 9 * L; zone(g, { k: 'contretemps', x: h.x, y: h.y, r, dur: (4 + .3 * (L - 1)) * c.D, every: 1, dmg: (6 + 3 * L) * c.F * c.K, p: c.pi, h: c.hi }); return moi(h, r); },
  // ---------- La Fée Néante
  baguette: (c) => { const { g, h, L } = c, l = c.amis.filter((o) => o.hp < o.max).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 2); for (const o of l) { healHero(g, o, (25 + 12 * L) * c.H + o.max * .05, false, h); fx(g, 'pain', o.x, o.y, c.pi); } return { x: l[0]?.x ?? h.x, y: l[0]?.y ?? h.y, r: 50 }; },
  debout: (c) => {
    const { g, h, p, L } = c, l = mortsDe(g, p).sort((a, b) => b.dead - a.dead); if (!l.length) { const o = [...c.amis].sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (o) healHero(g, o, (30 + 14 * L) * c.H, false, h); return { x: o?.x ?? h.x, y: o?.y ?? h.y, r: 40 }; }
    for (const o of h.leg ? l : l.slice(0, 1)) { const qi = g.players.findIndex((q) => q.heroes.includes(o)), q = g.players[qi]; o.dead = 0; o.hp = o.max * Math.min(1, (.3 + .08 * L) * c.K); o.sh = 20 + 10 * L; o.shT = 4; o.x = q.x; o.y = q.y + 12; fx(g, 'retour', o.x, o.y, qi); fx(g, 'debout', o.x, o.y, qi); dit(g, 'retour', qi, q.heroes.indexOf(o)); } return { x: l[0].x, y: l[0].y, r: 40 };
  },
  sieste: (c) => { const { g, p, L } = c, r = 170; zone(g, { k: 'sieste', x: p.x, y: p.y, r, dur: 5, every: .5, next: .5, w: (3.5 + 1.8 * L) * c.H, a: .01, p: c.pi, h: c.hi }); return { x: p.x, y: p.y, r }; },
  // ---------- Nain Porte-Quoi
  enclume: (c) => { const { g, h, L } = c, m = gros(g, h, 270); if (!m) return moi(h); zone(g, { k: 'enclume', x: m.x, y: m.y, r: 48, w: m.id, a: (1.3 + .12 * L) * c.D, dur: .6, dmg: (66 + 30 * L) * c.F * c.K, p: c.pi, h: c.hi }); fx(g, 'enclumetombe', m.x, m.y, 48); return { x: m.x, y: m.y, r: 48 }; },
  videgrenier: (c) => { const { g, h, L } = c; zone(g, { k: 'grenier', x: h.x, y: h.y, r: 150, dur: .95, every: .3, a: rand(g), w: 7 + L, dmg: (15 + 6.5 * L) * c.F * c.K, p: c.pi, h: c.hi }); return moi(h, 150); },
  caservir: (c) => {
    const { g, h, L } = c, k = 1 + Math.floor(rand(g) * 3); if (k === 1) for (const f of c.amis) healHero(g, f, (18 + 9 * L) * c.K + f.max * .05, false, h); else if (k === 2) for (const f of c.amis) { f.sh = Math.max(f.sh, (22 + 14 * L) * c.K); f.shT = 6; }
    else { const m = densest(g, h, 260, 100) ?? c.pres[0] ?? h; zone(g, { k: 'ult', x: m.x, y: m.y, r: 104 + 4 * L, dur: .6, dmg: (52 + 24 * L) * c.F * c.K, p: c.pi, h: c.hi, w: 1 }); fx(g, 'bombetombe', m.x, m.y, 104 + 4 * L); return { x: m.x, y: m.y, r: k }; } return moi(h, k);
  },
  // ---------- Norman Darmoire
  grincement: (c) => { const { g, h, L } = c, r = 195 + 8 * L, t = (4 + .3 * (L - 1)) * c.D; provoque(g, c.pi, c.hi, h, r, t); for (const m of mobsIn(g, h.x, h.y, r)) hurtMob(g, m, (7 + 4 * L) * c.F * c.K, c.pi, { h: c.hi }); h.arm = Math.max((h.armT ?? 0) > 0 ? h.arm ?? 0 : 0, 3 + 1.4 * L); h.armT = t; return moi(h, r); },
  battantes: (c) => { const { g, h, L } = c, r = 100 + 4 * L; claque(g, c.pi, c.hi, h, r, (31 + 14 * L) * c.F * c.K); for (const m of mobsIn(g, h.x, h.y, r)) fige(g, m, .45 * c.D); h.swing = .3; return moi(h, r); },
  rangement: (c) => { const { g, h, L } = c, l = attrape(g, h, 160, 4 + Math.floor(L / 2)); if (l.length) { for (const m of l) if (m.st) calm(g, m); acte(h, { k: 'avale', t: .95, a: 0, r: 88 + 4 * L, d: (36 + 17 * L) * c.F * c.K, L, ids: l.map((m) => m.id) }); return moi(h, 60); } claque(g, c.pi, c.hi, h, 96, (30 + 14 * L) * c.F * c.K); return moi(h, 96); },
  // ---------- Frère Tatane
  sandales: (c) => { const { g, h, L } = c, m = gros(g, h, 135) ?? c.pres[0]; if (!m) return moi(h, 30); acte(h, { k: 'sandales', t: 1.15 * c.D, a: 0, r: 0, d: (6.5 + 3.1 * L) * c.F * c.K, L, m: m.id }); return { x: m.x, y: m.y, r: 40 }; },
  retourne: (c) => {
    const { g, h, L } = c, l = mobsIn(g, h.x, h.y, 130).filter(vrai), m = l.filter((q) => !costaud(q)).sort((a, b) => b.hp - a.hp)[0]; if (!m) { const q = gros(g, h, 140); if (!q) return moi(h, 30); hurtMob(g, q, (58 + 26 * L) * c.F * c.K, c.pi, { crit: true, h: c.hi }); q.vuln = Math.max(q.vuln, 3); return { x: q.x, y: q.y, r: 40 }; }
    let b: Mob | null = null, bs = 0; for (const q of mobsIn(g, m.x, m.y, 260)) if (q !== m && vrai(q)) { const s = mobsIn(g, q.x, q.y, 70).length; if (s > bs) { bs = s; b = q; } } const a = b ? vers(m, b) : vers(h, m);
    if (m.st) calm(g, m); hurtMob(g, m, (34 + 15 * L) * c.F * c.K, c.pi, { h: c.hi, crit: true }); if (m.hp > 0) fige(g, m, .8); zone(g, { k: 'bowling', x: m.x, y: m.y, r: 36 + 2 * L, a, w: m.id, dur: .55, dmg: (32 + 14 * L) * c.F * c.K, p: c.pi, h: c.hi, vus: [m.id] }); h.swing = .25; h.sx = Math.cos(a); h.sy = Math.sin(a); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: m.x + Math.cos(a) * 340, y: m.y + Math.sin(a) * 340, r: 36 + 2 * L };
  },
  equilibre: (c) => { const { h, L } = c; h.eq = (2 + .12 * (L - 1)) * c.D; h.eqD = (20 + 9 * L) * c.F * c.K; return moi(h, 50); },
};
/** Des paysans arrivent en courant */
function vilains(g: Game, pi: number, hi: number, h: Hero, n: number, ttl: number, dmg: number): void { const l = g.minions.filter((q) => q.k === 'paysan' && q.p === pi); while (l.length + n > 10) g.minions.splice(g.minions.indexOf(l.shift()!), 1); for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = 95 * vieillit(g); g.minions.push({ id: g.next++, p: pi, h: hi, k: 'paysan', x: h.x + Math.cos(a) * 34, y: h.y + 10 + Math.sin(a) * 18, hp: v, max: v, ttl: ttl + i * .1, atk: .2 + i * .06, dmg, face: 1, swing: 0 }); } }
/** Tous les ennemis autour se tournent vers lui */
function provoque(g: Game, pi: number, hi: number, h: Hero, r: number, t: number): void { for (const m of mobsIn(g, h.x, h.y, r)) if (vrai(m)) { m.gr = t; m.grp = pi; m.grh = hi; } }
/** Celui que ce monstre veut absolument frapper, s'il a entendu grincer */
export function grince(g: Game, m: Mob): { h: Hero; p: number } | null { if (!((m.gr ?? 0) > 0)) return null; m.gr! -= DT; const h = g.players[m.grp ?? 0]?.heroes[m.grh ?? 0]; return h && h.dead <= 0 ? { h, p: m.grp ?? 0 } : null; }
/** Changé en canard : il se dandine, et rien d'autre. Vrai : il est canard. */
export function canard(g: Game, m: Mob, w: World): boolean { if (!((m.cn ?? 0) > 0)) return false; m.cn! -= DT; if (m.cn! <= 0) fx(g, 'pouf', m.x, m.y); const a = Math.sin(g.t * 1.7 + m.id) * 3; m.x += Math.cos(a) * 26 * DT; m.y += Math.sin(a * 1.7) * 18 * DT; m.face = Math.cos(a) >= 0 ? 1 : -1; m.hop += DT; m.atk = Math.max(m.atk, .5); bounds(m, w, MOBS[m.k].r * .6); return true; }

// ---------- tirs
/** Un missile perdu retrouve toujours quelqu'un */
export function vise(g: Game, s: Shot): void { let m: Mob | undefined | null = g.mobs.find((q) => q.id === s.vise && vrai(q)); if (!m) { let b = 380 * 380; for (const q of g.mobs) if (vrai(q)) { const e = (q.x - s.x) ** 2 + (q.y - s.y) ** 2; if (e < b) { b = e; m = q; } } if (!m) return; s.vise = m.id; } const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), k = 8.5 * DT, n = a + Math.max(-k, Math.min(k, ecart(Math.atan2(m.y - 12 - s.y, m.x - s.x), a))); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; }
/** Un tir ennemi dans un contretemps traîne : la part du pas qu'il fait */
export const lenteur = (l: Zone[], s: Shot): number => s.p < 0 && l.some((z) => (z.x - s.x) ** 2 + (z.y - s.y) ** 2 < z.r * z.r) ? .3 : 1;
/** À midi, les tirs de Râ Dieuse traversent tout. En pleine lune, ceux de Claire Delune soignent. */
export function tireC(g: Game, h: Hero, p: Party, dmg: number): number {
  if (h.id === 'soleil') return midi(h) ? 99 : 0; if (pleine(h)) for (const o of amisDe(g, p, h).filter((q) => q.hp < q.max).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 2)) { healHero(g, o, (dmg * PLEINE + o.max * .012) * (1 + h.m.soin), true, h); fx(g, 'rosee', o.x, o.y); } return 0;
}

// ---------- états
/** Après une attaque active : la troisième rune fait repartir le sort */
export function apresC(g: Game, h: Hero, s: SkillState, ok: boolean): void { if (h.id !== 'arcaniste') return; h.jg = (h.jg ?? 0) + 1; if (h.jg < (h.leg ? 2 : 3)) { fx(g, 'rune', h.x, h.y, h.jg); return; } h.jg = 0; h.echo = { id: s.id, lvl: s.lvl, ok, t: .45 }; fx(g, 'rune', h.x, h.y, 3); }
/** Une étape des états de ces héros. Vrai : il est pris tout entier, il ne fait rien d'autre. */
export function etatsC(g: Game, pi: number, hi: number, h: Hero, p: Party, w: World): boolean {
  if ((h.creme ?? 0) > 0) h.creme! -= DT; if ((h.eq ?? 0) > 0) h.eq! -= DT; if ((h.rang ?? 0) > 0) { h.rang! -= DT; if (h.rang! <= 0) fx(g, 'pret', h.x, h.y, pi); }
  if (h.id === 'soleil') { if (midi(h)) { h.mid! -= DT; h.jg = 1; if (!midi(h)) { h.jg = 0; fx(g, 'couche', h.x, h.y); } } else { h.jg = (h.jg ?? 0) + DT / LEVER * (h.ult ? 2 : 1); if (h.jg >= 1) { h.jg = 1; h.mid = MIDI * (h.leg ? 2 : 1); fx(g, 'midi', h.x, h.y); } } }
  else if (h.id === 'lune') { h.jgT = (h.jgT ?? PHASE) - DT; if (h.jgT <= 0) { h.jgT = PHASE; h.jg = h.jg ? 0 : 1; fx(g, h.jg ? 'pleine' : 'croissante', h.x, h.y); } }
  else if (h.id === 'fee') h.jg = Math.min(1, (h.jg ?? 0) + DT / REPOSEE);
  else if (h.id === 'tatane') { if (h.jg) { h.jgT = (h.jgT ?? 3.5) - DT; if (h.jgT <= 0) { h.jgT = .1; h.jg--; } } }
  else if (h.id === 'roi') { if (!sireDe(g, pi, hi)) { const v = vieSire(g, h); g.minions.push({ id: g.next++, p: pi, h: hi, k: 'sire', x: h.x + 30, y: h.y + 14, hp: v, max: v, ttl: 1e6, atk: .5, dmg: 0, face: 1, swing: 0 }); } }
  if (h.echo && (h.echo.t -= DT) <= 0) { const e = h.echo; h.echo = undefined; effet(g, pi, hi, { id: e.id, lvl: e.lvl }, e.ok, .8); }
  const q = h.ac; if (!q) return false; q.t -= DT; q.n -= DT; h.tgt = 0; for (const s of h.sk) if (s.cd > 0) s.cd -= DT; const suit = (o: { x: number; y: number }, k: number) => { h.x += (o.x - h.x) * k; h.y += (o.y - h.y) * k; };
  if (q.k === 'cache') { suit(p, 6 * DT); healHero(g, h, q.d * DT, true, q.par && g.players[q.par[0]]?.heroes[q.par[1]]); if (q.t <= 0) { h.ac = undefined; fx(g, 'reparait', h.x, h.y); } bounds(h, w, 6); return true; }
  if (q.k === 'placard') { const o = q.par ? g.players[q.par[0]]?.heroes[q.par[1]] : undefined; if (o && o.dead <= 0) { h.x = o.x; h.y = o.y; } else q.t = 0; if (q.t <= 0) { h.ac = undefined; h.hp = Math.max(h.hp, h.max * (o?.leg ? 1 : .5)); h.y += 22; bounds(h, w, 6); fx(g, 'sort', h.x, h.y, pi); } return true; }
  if (q.k === 'piste') {
    q.a += 5.4 * DT; const R = q.r * (.84 + .22 * Math.sin(q.a * .7)), x = p.x + Math.cos(q.a) * R, y = p.y + Math.sin(q.a) * R * .8, l = Math.hypot(x - h.x, y - h.y) || 1, v = Math.min(l, 720 * DT); h.face = x > h.x ? 1 : -1; h.x += (x - h.x) / l * v; h.y += (y - h.y) / l * v; bounds(h, w, 6); const u = (h.gal ??= { a: 0, v: 300, s: 0, vus: [] }); u.a = q.a + 1.57; u.vus = u.vus.filter(([, s]) => g.t - s < .55);
    for (const m of mobsIn(g, h.x, h.y, 44)) if (vrai(m) && !u.vus.some(([id]) => id === m.id)) { u.vus.push([m.id, g.t]); h.swing = .15; hurtMob(g, m, q.d, pi, { h: hi, kx: m.x - p.x, ky: m.y - p.y, k: 260 }); fx(g, 'sabots', m.x, m.y - 8, Math.round(u.a * 100)); } if (q.t <= 0) h.ac = undefined; return true;
  }
  if (q.k === 'sandales') {
    let m = g.mobs.find((o) => o.id === q.m && vrai(o)); if (!m) { m = mobsIn(g, h.x, h.y, 130).filter(vrai).sort((a, b) => d2(a, h) - d2(b, h))[0]; if (m) q.m = m.id; } if (!m || q.t <= 0) { h.ac = undefined; return false; }
    const l = dist(m, h) || 1, R = MOBS[m.k].r + 22, v = Math.min(Math.max(0, l - R), 460 * DT); h.x += (m.x - h.x) / l * v; h.y += (m.y - h.y) / l * v; h.face = m.x > h.x ? 1 : -1; bounds(h, w, 6); if (q.n > 0 || l > R + 20) return true; q.n += .1; h.swing = .1; h.sx = (m.x - h.x) / l; h.sy = (m.y - h.y) / l; h.jgT = 3.5; if (h.id === 'tatane') h.jg = Math.min(comboMax(h), (h.jg ?? 0) + .7); hurtMob(g, m, q.d * (h.id === 'tatane' ? 1 + PAR_COUP * (h.jg ?? 0) * .5 : 1), pi, { h: hi, crit: rand(g) < .12 + h.m.crit, fin: true }); fx(g, 'sandale', m.x + between(g, -14, 14), m.y - 14 + between(g, -16, 12)); return true;
  }
  // il mâche : ceux qu'il a avalés suivent, puis repartent d'un coup
  const l = g.mobs.filter((m) => m.hp > 0 && q.ids!.includes(m.id)); for (const m of l) { m.x = h.x; m.y = h.y; m.kx = m.ky = 0; m.stun = .2; m.born = .12; }
  if (q.t > 0) return true; h.ac = undefined; let b: Mob | null = null, bs = 0; for (const m of mobsIn(g, h.x, h.y, 300)) if (vrai(m) && !q.ids!.includes(m.id)) { const s = mobsIn(g, m.x, m.y, 80).length + (MOBS[m.k].boss ? 4 : 0); if (s > bs) { bs = s; b = m; } } const o = b ?? { x: h.x + h.face * 120, y: h.y };
  fx(g, 'recrache', h.x, h.y, Math.round(vers(h, o) * 100)); l.forEach((m, i) => { m.born = 0; m.x = o.x + Math.cos(i * 2.1) * 20; m.y = o.y + Math.sin(i * 2.1) * 16; bounds(m, w, MOBS[m.k].r * .6); hurtMob(g, m, q.d, pi, { h: hi, kx: Math.cos(i * 2.1), ky: Math.sin(i * 2.1), k: 160 }); if (m.hp > 0) fige(g, m, .8); });
  for (const m of mobsIn(g, o.x, o.y, q.r)) if (!q.ids!.includes(m.id)) { hurtMob(g, m, q.d * (.8 + .12 * l.length), pi, { h: hi, kx: m.x - o.x, ky: m.y - o.y, k: 260 }); fige(g, m, .5); } g.ev.push({ e: 'boom', k: 'choc', x: Math.round(o.x), y: Math.round(o.y), r: q.r }); return true;
}

// ---------- zones
/** Fait vivre une zone de ces héros. Vrai : c'était l'une d'elles. */
export function zoneCour(g: Game, z: Zone): boolean {
  const h = g.players[z.p]?.heroes[z.h], tic = () => { z.next -= DT; if (z.next > 0) return false; z.next += z.every; return true; };
  switch (z.k) {
    case 'insolation': { const m = densest(g, z, 130, 70); if (m) { const l = dist(m, z) || 1, v = Math.min(l, 62 * DT); z.x += (m.x - z.x) / l * v; z.y += (m.y - z.y) / l * v; } if (tic()) for (const q of mobsIn(g, z.x, z.y, z.r)) { hurtMob(g, q, z.dmg, z.p, { h: z.h }); q.vuln = Math.max(q.vuln, 3.5); } return true; }
    case 'lame': { // elle part, puis revient dans sa main
      if (!h || h.dead > 0) { z.t = z.dur; return true; } const k = Math.min(1, z.t / z.dur), u = Math.sin(k * Math.PI); if (k >= .5 && !z.w) { z.w = 1; z.vus = []; } z.x = h.x + (z.px! - h.x) * u; z.y = h.y + (z.py! - h.y) * u;
      for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && !z.vus!.includes(m.id)) { z.vus!.push(m.id); hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: 60 }); } return true;
    }
    case 'galopade': { const q = g.players[z.w]; if (!q) { z.t = z.dur; return true; } z.x = q.x; z.y = q.y; if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r)) hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x + q.ix * 60, ky: m.y - z.y + q.iy * 60, k: 330 }); return true; }
    case 'navet': {
      for (const p of g.players) for (const o of p.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 14 && (z.w === 2 ? p.heroes.some((q) => q.dead <= 0 && q.hp < q.max * .97) : o.hp < o.max * .95)) { z.t = z.dur; if (z.w === 2) for (const q of p.heroes) healHero(g, q, 6 + q.max * .09, false, h); else healHero(g, o, z.a + o.max * .05, false, h); fx(g, 'croque', z.x, z.y, z.w); return true; }
      if (z.w === 1 && z.t > .4) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && !lourd(m)) { z.t = z.dur; hurtMob(g, m, z.dmg, z.p, { h: z.h }); if (m.hp > 0) fige(g, m, 1.2); fx(g, 'navetchute', z.x, z.y); return true; } return true;
    }
    case 'epouvantail': {
      for (const m of mobsIn(g, z.x, z.y, z.r)) { if (!vrai(m)) continue; if (costaud(m)) { m.slow = Math.max(m.slow, .2); continue; } if (m.st) calm(g, m); const l = dist(m, z) || 1, v = 235 * ALLURE * DT; m.x += (m.x - z.x) / l * v; m.y += (m.y - z.y) / l * v; m.atk = Math.max(m.atk, .35); } if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r + 14)) hurtMob(g, m, z.dmg, z.p, { h: z.h, quiet: true }); return true;
    }
    case 'contretemps': { for (const m of mobsIn(g, z.x, z.y, z.r)) { m.slow = Math.max(m.slow, .2); if (!lourd(m)) m.atk += DT * .35; } if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r)) hurtMob(g, m, z.dmg, z.p, { h: z.h, quiet: true }); return true; }
    case 'sieste': { const p = g.players[z.p]; if (!p) { z.t = z.dur; return true; } z.x = p.x; z.y = p.y; if (tic()) for (const q of g.players) { const k = Math.hypot(q.ix, q.iy) < .15 ? 1 : .3; for (const o of q.heroes) if (o.dead <= 0 && dist(o, z) < z.r) healHero(g, o, (z.w + o.max * z.a) * k, false, h); } return true; }
    case 'enclume': { const m = g.mobs.find((q) => q.id === z.w && q.hp > 0); if (m && z.t < z.dur * .7) { z.x = m.x; z.y = m.y; } if (z.t < z.dur) return true; for (const q of mobsIn(g, z.x, z.y, z.r)) { hurtMob(g, q, z.dmg * (q === m ? 1 : .5), z.p, { h: z.h, crit: q === m, kx: q.x - z.x, ky: q.y - z.y, k: 140 }); if (q.hp > 0) fige(g, q, q === m ? z.a : .5); } g.ev.push({ e: 'boom', k: 'choc', x: Math.round(z.x), y: Math.round(z.y), r: 62 }); return true; }
    case 'grenier': { if (!h || h.dead > 0) { z.t = z.dur; return true; } z.x = h.x; z.y = h.y; if (tic()) { z.a += .3; for (let i = 0; i < z.w; i++) shoot(g, z.p, z.h, SAC[(i + Math.round(z.a * 3)) % 4], z.a + i / z.w * 6.283, 330, .46, z.dmg, { pierce: 1 }); fx(g, 'jette', h.x, h.y, z.p); } return true; }
    case 'bowling': { const v = 620 * DT, m = g.mobs.find((q) => q.id === z.w && q.hp > 0); z.x += Math.cos(z.a) * v; z.y += Math.sin(z.a) * v; if (m) { m.x = z.x; m.y = z.y; m.stun = Math.max(m.stun, .3); m.air = .1; } for (const q of mobsIn(g, z.x, z.y, z.r)) if (vrai(q) && !z.vus!.includes(q.id)) { z.vus!.push(q.id); hurtMob(g, q, z.dmg, z.p, { h: z.h, kx: q.x - z.x + Math.cos(z.a) * 30, ky: q.y - z.y + Math.sin(z.a) * 30, k: 340 }); if (q.hp > 0) fige(g, q, .5); fx(g, 'quille', q.x, q.y); } return true; }
    default: return false;
  }
}

// ---------- formes ultimes
interface C { g: Game; pi: number; hi: number; h: Hero; p: Party; v: number; pres: Mob[] }
const onde = (c: C, r: number, dmg: number, k: number, s = 0): void => { for (const m of mobsIn(c.g, c.h.x, c.h.y, r)) { hurtMob(c.g, m, dmg * c.v, c.pi, { h: c.hi, kx: m.x - c.h.x, ky: m.y - c.h.y, k }); if (s && m.hp > 0) fige(c.g, m, s); } fx(c.g, `u-${c.h.id}`, c.h.x, c.h.y, r); };
export const POULS_C: Partial<Record<Hero['id'], [number, (c: C) => boolean]>> = {
  soleil: [5, (c) => { const m = densest(c.g, c.h, 310, 84); if (!m) return false; zone(c.g, { k: 'insolation', x: m.x, y: m.y, r: 88, dur: 1.6, every: .4, next: .1, dmg: 15 * c.v, p: c.pi, h: c.hi }); fx(c.g, 'u-soleil', m.x, m.y, 88); return true; }],
  lune: [5, (c) => { onde(c, 185, 15, 0, 1.1); for (const o of amisDe(c.g, c.p, c.h)) healHero(c.g, o, o.max * .04 * (1 + c.h.m.soin), false, c.h); return true; }],
  cavalier: [4, (c) => { onde(c, 135, 27, 280, .4); return true; }],
  paysan: [6, (c) => { vilains(c.g, c.pi, c.hi, c.h, 2, 8, 24 * c.v); fx(c.g, 'u-paysan', c.h.x, c.h.y, 60); return true; }],
  roi: [5, (c) => { const q = sireDe(c.g, c.pi, c.hi); if (!q || (q.repos ?? 0) > 0) return false; q.swing = .3; fx(c.g, 'u-roi', q.x, q.y, 125); for (const m of mobsIn(c.g, q.x, q.y, 125)) hurtMob(c.g, m, 36 * c.v, c.pi, { h: c.hi, kx: m.x - q.x, ky: m.y - q.y, k: 200 }); return true; }],
  arcaniste: [4, (c) => { grele(c.g, c.pi, c.hi, c.h, 5, 20 * c.v, false); fx(c.g, 'u-arcaniste', c.h.x, c.h.y, 60); return true; }],
  fee: [4, (c) => { const t = c.g.mobs.find((m) => m.id === c.h.tgt && m.hp > 0); if (t) for (const m of mobsIn(c.g, t.x, t.y, 80)) hurtMob(c.g, m, 13 * c.v, c.pi, { h: c.hi }); fx(c.g, 'u-fee', t?.x ?? c.h.x, t?.y ?? c.h.y, 95); for (const o of amisDe(c.g, c.p, c.h)) healHero(c.g, o, o.max * .05 * (1 + c.h.m.soin), false, c.h); return true; }],
  porteur: [5, (c) => { const m = densest(c.g, c.h, 300, 84); if (!m) return false; zone(c.g, { k: 'ult', x: m.x, y: m.y, r: 88, dur: .62, dmg: 64 * c.v, p: c.pi, h: c.hi }); fx(c.g, 'u-porteur', m.x, m.y, 88); return true; }],
  armoire: [5, (c) => { onde(c, 145, 22, 300, .4); provoque(c.g, c.pi, c.hi, c.h, 200, 2.5); return true; }],
  tatane: [4, (c) => { onde(c, 132, 24 * (1 + PAR_COUP * (c.h.jg ?? 0)), 260); return true; }],
};
/** Ce que le mime ultime ne refait pas : ces gestes-là le déplaceraient, ou n'auraient pas de sens chez lui */
export const PAS_LUI_C: SkillId[] = ['facecachee', 'piste', 'joute', 'enselle', 'jacquerie', 'autravail', 'plusvite', 'protegezmoi', 'debout', 'sieste', 'rangement', 'sandales', 'retourne', 'equilibre'];
/** Jauge montrée à l'écran : hauteur du soleil, phase de lune, navet qui pousse, runes, repos, coffres, rangement prêt, combo */
export const jaugeC = (p: Party, h: Hero): [] | [number] => { switch (h.id) { case 'soleil': case 'fee': return [Math.round((h.jg ?? 0) * 100)]; case 'lune': return [h.leg ? 2 : h.jg ?? 0]; case 'paysan': return [Math.round((h.jg ?? 0) / (h.leg ? NAVET_LEG : NAVET) * 100)]; case 'arcaniste': return [h.jg ?? 0]; case 'porteur': return [Math.min(COFFRES_SAC, p.chests)]; case 'armoire': return [Math.round((1 - Math.max(0, h.rang ?? 0) / (h.ult ? RANGE / 2 : RANGE)) * 100)]; case 'tatane': return [Math.round(h.jg ?? 0)]; default: return []; } };
