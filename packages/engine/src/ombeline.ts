// Ombeline Portée : l'Ombre de Sainte-Méfiance, à son compte. Près d'elle, on voit bien plus loin dans le noir (voir lumiere.ts). Son ombre, elle, frappe à part.
import { ALLURE, MOBS, type HeroId, type SkillId } from './data';
import { DT, bounds, calm, d2, densest, fige, hurtMob, inLine, mobsIn, zone, type Game, type Hero, type Mob, type Zone } from './game';
import { amisDe } from './ensemble';
import type { World } from './map';
import type { Lancer } from './talents';

interface Ou { x: number; y: number; r: number }
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vers = (a: { x: number; y: number }, b?: { x: number; y: number } | null) => b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
const vrai = (m: Mob) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible;
const lourd = (m: Mob) => { const d = MOBS[m.k]; return !!d.boss || !!d.solide || !d.vitesse || !!m.dort; };
/** Son ombre frappe un coup sur trois, un sur deux avec sa lampe ; force de ce coup-là */
export const DOUBLURE = 3, DOUBLURE_LEG = 2, DANS_LE_DOS = 1.6;
const tour = (h: Hero) => h.leg ? DOUBLURE_LEG : DOUBLURE;
const dos = (g: Game, pi: number, hi: number, m: Mob, d: number): void => { for (const q of mobsIn(g, m.x, m.y, 40)) if (vrai(q)) hurtMob(g, q, q === m ? d : d * .5, pi, { h: hi, crit: q === m, kx: 0, ky: 1, k: 40 }); fx(g, 'doublure', m.x, m.y, pi); };
/** Après chacun de ses tirs : son ombre compte, puis passe derrière */
export function doublure(g: Game, pi: number, hi: number, h: Hero, t: Mob, dmg: number): void { h.jg = (h.jg ?? 0) + 1; if (h.jg < tour(h)) return; h.jg = 0; dos(g, pi, hi, t, dmg * DANS_LE_DOS); }
/** 1 quand le prochain tir réveille son ombre */
export const jaugeO = (h: Hero): number => (h.jg ?? 0) >= tour(h) - 1 ? 1 : 0;

export const OMBRES: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  ombreportee: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 250, 80) ?? c.pres[0]), l = 262 + 8 * L, w = 34 + 2 * L, C = Math.cos(a), S = Math.sin(a); zone(g, { k: 'longueombre', x: h.x, y: h.y, r: l, w, a, dur: .8, p: c.pi, h: c.hi }); h.face = C >= 0 ? 1 : -1; for (const m of [...g.mobs]) if (vrai(m) && inLine(m, h.x, h.y, C, S, l, w + MOBS[m.k].r)) { hurtMob(g, m, (26 + 12 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp > 0) fige(g, m, (.8 + .08 * L) * c.D); } return { x: h.x + C * l, y: h.y + S * l, r: w }; },
  extinction: (c) => { const { g, h, L } = c, r = 188 + 8 * L, t = (2.6 + .2 * (L - 1)) * c.D; for (const m of mobsIn(g, h.x, h.y, r)) { if (!vrai(m)) continue; hurtMob(g, m, (9 + 5 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; if (lourd(m)) { m.slow = Math.max(m.slow, t); m.atk = Math.max(m.atk, 1); } else { if (m.st) calm(g, m); m.perdu = t; } } return { x: h.x, y: h.y, r }; },
  chinoises: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 280, 80) ?? c.pres[0]); [0, .52, -.52].forEach((e, i) => zone(g, { k: 'chinoise', x: h.x, y: h.y, r: 40 + 2 * L, w: i, a: a + e, dur: 1.05, dmg: (24 + 11 * L) * c.F * c.K, p: c.pi, h: c.hi, vus: [] })); return { x: h.x + Math.cos(a) * 330, y: h.y + Math.sin(a) * 330, r: 40 + 2 * L }; },
};
/** Fait vivre ses zones. Vrai : c'était l'une d'elles. */
export function zoneOmbre(g: Game, z: Zone): boolean {
  if (z.k === 'longueombre') return true; if (z.k !== 'chinoise') return false; const v = 330 * DT; z.x += Math.cos(z.a) * v; z.y += Math.sin(z.a) * v;
  for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && !z.vus!.includes(m.id)) { z.vus!.push(m.id); hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 210 }); } return true;
}
/** Il n'y voit plus rien : il tâtonne, et ne frappe personne. Vrai : il est perdu. */
export function egare(g: Game, m: Mob, w: World): boolean { if (!((m.perdu ?? 0) > 0)) return false; m.perdu! -= DT; const a = Math.sin(g.t * 1.3 + m.id * 1.7) * 3.1; m.x += Math.cos(a) * 30 * ALLURE * DT; m.y += Math.sin(a) * 24 * ALLURE * DT; m.face = Math.cos(a) >= 0 ? 1 : -1; m.atk = Math.max(m.atk, .5); bounds(m, w, MOBS[m.k].r * .6); return true; }
interface C { g: Game; pi: number; hi: number; h: Hero; p: Game['players'][number]; v: number; pres: Mob[] }
/** Forme ultime : l'ombre de chaque héros proche frappe, elle aussi */
export const POULS_O: Partial<Record<HeroId, [number, (c: C) => boolean]>> = {
  ombeline: [4, (c) => { let n = 0; for (const o of amisDe(c.g, c.p, c.h)) { const m = mobsIn(c.g, o.x, o.y, 185).filter((q) => vrai(q) && !q.noir).sort((a, b) => d2(a, o) - d2(b, o))[0]; if (m) { dos(c.g, c.pi, c.hi, m, 26 * c.v); n++; } } if (n) fx(c.g, 'u-ombeline', c.h.x, c.h.y, 150); return n > 0; }],
};
