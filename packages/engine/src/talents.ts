// Attaques des six héros arrivés en 1.5 : démoniste, voleuse, artificier, paladine, druide, barde. Et ce qu'ils posent sur le terrain : démon, tourelle, diablotin, baril.
import { ALLURE, HEROES, MOBS, type HeroDef, type HeroId, type SkillId } from './data';
import { DT, d2, densest, dist, eclat, fige, healHero, hurtMob, mobsIn, refresh, shoot, zone, type Game, type Hero, type Minion, type Mob, type Party, type SkillState } from './game';
import { age } from './events';
import { TROUPE } from './troupe';
import type { World } from './map';

/** L : niveau, K : timing et bonus d'attaque, F : dégâts, H : soins, D : durée quand le timing est bon */
export interface Lancer { g: Game; pi: number; hi: number; h: Hero; p: Party; s: Pick<SkillState, 'id' | 'lvl'>; ok: boolean; L: number; K: number; F: number; H: number; D: number; amis: Hero[]; pres: Mob[] }
interface Ou { x: number; y: number; r: number }
const vieillit = (g: Game) => 1 + age(g) / 400;
/** Pose un allié temporaire */
const pose = (c: Lancer, k: Minion['k'], x: number, y: number, hp: number, ttl: number, dmg: number, boom = 0): Minion => { const m: Minion = { id: c.g.next++, p: c.pi, h: c.hi, k, x, y, hp, max: hp, ttl, atk: .5, dmg, face: 1, swing: 0, boom }; c.g.minions.push(m); return m; };
const garde = (g: Game, pi: number, k: Minion['k'], max: number) => { const l = g.minions.filter((q) => q.p === pi && q.k === k); while (l.length >= max) g.minions.splice(g.minions.indexOf(l.shift()!), 1); };
const large = (h: Hero) => 1 + .1 * (h.pa.calibre ?? 0);

export const TALENTS: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  // ---------- démoniste
  diablotin: (c) => { const { g, h, L } = c, n = (L >= 5 ? 3 : L >= 3 ? 2 : 1) + (h.leg ? 2 : 0), r = 68 + 5 * L; for (let i = 0; i < n; i++) { const m = pose(c, 'diablotin', h.x + (i - (n - 1) / 2) * 26, h.y + 12, 60 * vieillit(g), 3.2 + i * .15, (44 + 18 * L) * c.F * c.K * (n > 1 ? .72 : 1), r); m.atk = i * .15; } return { x: h.x, y: h.y, r: 40 }; },
  portail: (c) => { const { g, h, L } = c, m = densest(g, h, 260, 120) ?? c.pres[0], r = 135 + 9 * L; if (!m) return { x: h.x, y: h.y, r }; zone(g, { k: 'portail', x: m.x, y: m.y, r, dur: (2.1 + .12 * L) * c.D, every: .4, dmg: (5 + 3 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r }; },
  demon: (c) => { const { g, h, L } = c, m = c.pres[0], a = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0; garde(g, c.pi, 'demon', 1); const x = h.x + Math.cos(a) * 46, y = h.y + Math.sin(a) * 36; pose(c, 'demon', x, y, (78 + 36 * L) * (1 + h.m.invoc) * c.K * vieillit(g), 15, (15 + 8 * L) * c.F * c.K * (1 + h.m.invoc), 54 + 3 * L); return { x, y, r: 70 }; },
  // ---------- voleuse
  dos: (c) => { const { g, h, L } = c, m = mobsIn(g, h.x, h.y, 240).filter((q) => !MOBS[q.k].invincible && !q.dort).sort((a, b) => b.hp - a.hp)[0]; if (!m) return { x: h.x, y: h.y, r: 30 }; const a = Math.atan2(m.y - h.y, m.x - h.x), l = MOBS[m.k].r + 24; h.x = m.x + Math.cos(a) * l; h.y = m.y + Math.sin(a) * l * .8; h.dash = .3; h.face = m.x > h.x ? 1 : -1; hurtMob(g, m, (62 + 30 * L) * c.F * c.K, c.pi, { crit: true, kx: -Math.cos(a), ky: -Math.sin(a), k: 60, h: c.hi }); return { x: h.x, y: h.y, r: 40 }; },
  danse: (c) => { const { g, h, L } = c, n = 10 + 2 * L, a0 = g.t % 1; for (let i = 0; i < n; i++) shoot(g, c.pi, c.hi, 'dague', a0 + i / n * 6.283, 400, .5 + .02 * L, (17 + 7 * L) * c.F * c.K, { pierce: 1 + Math.floor(L / 2), crit: c.ok }); return { x: h.x, y: h.y, r: 60 }; },
  fumigene: (c) => { const { g, h, L } = c, r = 130 + 6 * L, t = (3.2 + .35 * L) * c.D; for (const f of c.amis) f.fum = Math.max(f.fum ?? 0, t); zone(g, { k: 'fumee', x: h.x, y: h.y, r, dur: t, every: .4, p: c.pi, h: c.hi }); return { x: h.x, y: h.y, r }; },
  // ---------- artificier
  tourelle: (c) => { const { g, h, L } = c, m = c.pres[0], a = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0; garde(g, c.pi, 'tourelle', L >= 3 ? 2 : 1); const x = h.x + Math.cos(a) * 62, y = h.y + Math.sin(a) * 50 + 8; pose(c, 'tourelle', x, y, (80 + 40 * L) * (1 + h.m.invoc) * c.K * vieillit(g), h.leg ? 1e6 : 14 + L, (8 + 4 * L) * c.F * c.K * (1 + h.m.invoc)); return { x, y, r: 44 }; },
  mines: (c) => { const { g, h, L } = c, n = 3 + Math.floor(L / 2), m = c.pres[0], a0 = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .75, l = 62 + (i % 2) * 34; zone(g, { k: 'mine', x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l * .8, r: (58 + 3 * L) * large(h), dur: 12 + i * .1, dmg: (30 + 14 * L) * c.F * c.K, p: c.pi, h: c.hi }); } return { x: h.x, y: h.y, r: 90 }; },
  baril: (c) => { const { g, h, L } = c, m = densest(g, h, 240, 110) ?? c.pres[0], l = m ? Math.min(130, dist(h, m) * .7) : 0, a = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0, x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l, r = (104 + 6 * L) * large(h); pose(c, 'baril', x, y, (90 + 45 * L) * (1 + h.m.invoc) * vieillit(g), 3.4, (52 + 23 * L) * c.F * c.K * (1 + h.m.invoc), r); return { x, y, r }; },
  // ---------- paladine
  terresainte: (c) => { const { g, h, L } = c, r = 108 + 6 * L; zone(g, { k: 'sainte', x: h.x, y: h.y, r, a: h.leg ? 1 : 0, dur: h.leg ? 10 : 5, every: .5, dmg: (4 + 2.4 * L) * c.F * c.K, p: c.pi, h: c.hi, w: (2.6 + 1.5 * L) * c.H }); return { x: h.x, y: h.y, r }; },
  hardi: (c) => { for (const f of c.amis) { f.arm = 2.5 + 1.5 * c.L; f.armT = (6 + .5 * c.L) * c.D; } return { x: c.h.x, y: c.h.y, r: 100 }; },
  jugement: (c) => { const { g, h, L } = c, m = densest(g, h, 230, 70) ?? c.pres[0], r = 72 + 4 * L; if (!m) return { x: h.x, y: h.y, r }; const { x, y } = m; for (const q of mobsIn(g, x, y, r)) { hurtMob(g, q, (40 + 18 * L) * c.F * c.K * (q.hp < q.max * .5 ? 1.5 : 1), c.pi, { h: c.hi, kx: q.x - x, ky: q.y - y, k: 90 }); fige(g, q, .5); } return { x, y, r }; },
  // ---------- druide
  ours: (c) => { const { g, h, L } = c, m = densest(g, h, 190, 60) ?? c.pres[0], a = m ? Math.atan2(m.y - h.y, m.x - h.x) : 0, l = Math.min(150, m ? dist(h, m) : 60), x0 = h.x, y0 = h.y; h.x += Math.cos(a) * l; h.y += Math.sin(a) * l; h.dash = .3; h.ours = (3 + .3 * (L - 1) + .4 * (h.pa.fourrure ?? 0)) * c.D * (h.leg ? 2 : 1); h.oursL = L; h.atk = .15; refresh(c.p); for (const q of g.mobs) if (q.hp > 0 && q.born <= 0) { const t = Math.max(0, Math.min(l, (q.x - x0) * Math.cos(a) + (q.y - y0) * Math.sin(a))); if (Math.hypot(q.x - x0 - Math.cos(a) * t, q.y - y0 - Math.sin(a) * t) < 32 + MOBS[q.k].r) hurtMob(g, q, (20 + 9 * L) * c.F * c.K, c.pi, { h: c.hi, kx: Math.cos(a), ky: Math.sin(a), k: 220 }); } return { x: h.x, y: h.y, r: 60 }; },
  seve: (c) => { for (const f of c.amis) { f.hot = Math.max((f.hotT ?? 0) > 0 ? f.hot ?? 0 : 0, (3.5 + 2 * c.L) * c.H + f.max * .012); f.hotT = 6; f.hotN = .2; f.hotP = [c.pi, c.hi]; } return { x: c.h.x, y: c.h.y, r: 90 }; },
  racines: (c) => { const { g, h, L } = c, m = densest(g, h, 250, 90) ?? c.pres[0], r = 92 + 6 * L; if (!m) return { x: h.x, y: h.y, r }; const { x, y } = m; for (const q of mobsIn(g, x, y, r)) { hurtMob(g, q, (12 + 7 * L) * c.F * c.K, c.pi, { h: c.hi }); fige(g, q, (1 + .1 * (L - 1)) * c.D); } return { x, y, r }; },
  // ---------- barde
  ritournelle: (c) => { const t = (4.5 + .5 * c.L) * c.D * (1 + .1 * (c.h.pa.plumet ?? 0)); for (const f of c.amis) f.haste = Math.max(f.haste, t); for (const q of c.g.players) if (q === c.p || q.heroes.some((h) => c.amis.includes(h))) q.elan = Math.max(q.elan ?? 0, t); return { x: c.h.x, y: c.h.y, r: 150 }; },
  bis: (c) => { const v = (2.2 + .6 * c.L) * c.D; for (const f of c.amis) for (const s of f.sk) if (s.id !== 'bis' && s.ring <= 0) s.cd = Math.max(0, s.cd - v); return { x: c.h.x, y: c.h.y, r: 130 }; },
  berceuse: (c) => { const { g, h, L } = c, r = 122 + 8 * L, t = (1.5 + .2 * L) * c.D * (1 + .1 * (h.pa.plumet ?? 0)); for (const q of mobsIn(g, h.x, h.y, r)) { fige(g, q, t); if (!MOBS[q.k].solide) q.vuln = Math.max(q.vuln, t + 1); } return { x: h.x, y: h.y, r }; },
  ...TROUPE,
};

// ---------- le druide en ours
const OURS: HeroDef = { ...HEROES.druide, role: 'melee', portee: 74, force: 25, cadence: .6, attire: 1.6, shot: undefined };
export const estOurs = (h: Hero) => (h.ours ?? 0) > 0;
/** Ce que le héros est en ce moment : le druide change de rôle quand il est ours */
export const formeDe = (h: Hero): HeroDef => estOurs(h) ? OURS : HEROES[h.id as HeroId];
export const forceOurs = (h: Hero) => estOurs(h) ? 1 + .2 * ((h.oursL ?? 1) - 1) + .12 * (h.pa.fourrure ?? 0) : 1;

// ---------- ce qui agit tout seul sur le terrain
/** Une étape pour un démon, une tourelle, un diablotin ou un baril */
export function sbire(g: Game, q: Minion, w: World, bounds: (o: { x: number; y: number }, w: World, r: number) => void): void {
  const vivant = (m: Mob) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible, tire = (m: Mob, k: 'boule' | 'boulon', v: number, o: object) => { const a = Math.atan2(m.y - q.y, m.x - q.x); q.swing = .2; q.face = m.x > q.x ? 1 : -1; g.shots.push({ id: g.next++, k, x: q.x + Math.cos(a) * 14, y: q.y + Math.sin(a) * 10 - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ttl: .62, r: 7, dmg: q.dmg, p: q.p, h: q.h ?? -1, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, ...o }); };
  if (q.k === 'demon' && q.atk <= 0) { const m = densest(g, q, 280, 60); if (m && vivant(m)) { q.atk = 1.35; tire(m, 'boule', 320, { big: true, boom: q.boom, ttl: Math.min(.95, dist(q, m) / 320 + .08) }); } }
  if (q.k === 'tourelle' && q.ttl > 1e5) { const p = g.players[q.p], l = p ? dist(p, q) : 0; if (l > 420) { q.x = p.x + 30; q.y = p.y + 20; } else if (l > 78) { const v = Math.min(l - 78, 190 * DT); q.x += (p.x - q.x) / l * v; q.y += (p.y - q.y) / l * v; q.pas = true; } else q.pas = false; if (l > 78) bounds(q, w, 6); } // permis définitif : elle a des pattes
  if (q.k === 'tourelle' && q.atk <= 0) { let t: Mob | null = null, b = 260 * 260; for (const m of g.mobs) if (vivant(m)) { const e = d2(m, q); if (e < b) { b = e; t = m; } } if (t) { q.atk = .55; tire(t, 'boulon', 470, {}); } }
  else if (q.k === 'diablotin' && q.atk <= 0) {
    const m = g.mobs.find((x) => x.id === q.cible && vivant(x)) ?? densest(g, q, 340, 70); if (!m) return; q.cible = m.id; const l = dist(m, q) || 1, v = 285 * ALLURE * DT;
    if (l < MOBS[m.k].r + 16) { q.ttl = 0; return; } q.x += (m.x - q.x) / l * Math.min(l, v); q.y += (m.y - q.y) / l * Math.min(l, v); q.face = m.x > q.x ? 1 : -1; bounds(q, w, 6);
  }
}
/** Il disparaît : le diablotin et le baril explosent */
export const adieu = (g: Game, q: Minion): void => { if (q.k === 'diablotin' || q.k === 'baril') eclat(g, q.x, q.y, q.boom ?? 60, q.dmg, q.p, q.h ?? -1, q.k === 'baril' ? 240 : 170); else if (q.k) g.ev.push({ e: 'x', k: 'pouf', x: Math.round(q.x), y: Math.round(q.y), p: q.p }); };
