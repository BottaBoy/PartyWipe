// Les huit héros secrets arrivés en 1.16 : vampire, touriste venue de loin, mouton déguisé, aventurier, barbare organisé, chevalier noir, mort rouge et prince dragon. Leurs attaques, leurs états, et ce qui les rend uniques.
import { MOBS, type SkillId } from './data';
import { DT, bounds, d2, densest, dist, fige, healHero, hurtMob, inLine, mobsIn, refresh, tombeHero, zone, type Game, type Hero, type Mob, type Party, type Zone } from './game';
import { amisDe } from './ensemble';
import type { World } from './map';
import type { Lancer } from './talents';

interface Ou { x: number; y: number; r: number }
/** Un geste qui prend le héros tout entier : il ne fait rien d'autre tant qu'il dure. t : secondes restantes, n : prochain coup, x y : arrivée, r : rayon, d : dégâts */
export interface Acte { k: 'nuee' | 'planifie' | 'reunion' | 'visite' | 'charge' | 'envol'; t: number; dur: number; n: number; a: number; x: number; y: number; x0: number; y0: number; r: number; d: number; L: number; ok?: boolean; refait?: boolean }
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vers = (a: { x: number; y: number }, b?: { x: number; y: number } | null) => b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
const ecart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const gros = (g: Game, h: Hero, r: number): Mob | undefined => mobsIn(g, h.x, h.y, r).filter((m) => !MOBS[m.k].invincible && !m.dort && !m.noir).sort((a, b) => b.hp - a.hp)[0];
const lourd = (m: Mob) => { const d = MOBS[m.k]; return !!d.boss || !!d.solide || !d.vitesse; };
const moi = (h: Hero, r = 40): Ou => ({ x: h.x, y: h.y, r });


// ---------- ce qui les rend uniques
/** Touriste : dégâts par espèce rencontrée. Mort rouge : dégâts par héros tombé. Prince : vie par cran de taille. */
export const PAR_ESPECE = .015, ESPECES_MAX = 40, PAR_NOTE = .03, NOTES_MAX = 12, PAR_TAILLE = .035, TAILLE_MAX = 12, EGRATIGNURE = 4, REPOS_EGRATIGNURE = 12;
export const especes = (p: Party): number => Math.min(ESPECES_MAX, Object.keys(p.be ?? {}).length);
/** Combien d'or ramassé pour atteindre ce cran de taille */
export const orTaille = (n: number): number => 9 * n * n;
/** Bonus gardés jusqu'à la fin de la partie, recalculés avec les autres */
export function bonusR(p: Party, h: Hero, m: Hero['m']): void {
  if (h.id === 'touriste') m.force += PAR_ESPECE * especes(p); else if (h.id === 'faucheuse') m.force += PAR_NOTE * (h.jg ?? 0); else if (h.id === 'prince') m.pv += PAR_TAILLE * (h.jg ?? 0);
}
/** Force du moment : le chevalier noir frappe plus fort blessé, le mouton sans costume mord plus fort */
export const elanR = (h: Hero): number => (h.id === 'ecchymose' ? 1 + .8 * ((h.agon ?? 0) > 0 ? 1 : 1 - h.hp / h.max) : 1) * ((h.masq ?? 0) > 0 ? h.masqF ?? 1 : 1);
/** La poche de sang du vampire */
const poche = (g: Game, h: Hero, v: number): void => { if (h.id !== 'vampire') return; const a = h.jg ?? 0; h.jg = Math.min(1, a + v * (h.leg ? 2 : 1)); if (a < 1 && h.jg >= 1) fx(g, 'pocheok', h.x, h.y); };
/** Après un coup de base de près */
export function touche(g: Game, h: Hero, fait: number): void { if (h.id === 'vampire') { poche(g, h, .015); healHero(g, h, Math.min(h.max * .02, fait * .08), true); } }
/** Une espèce de plus au carnet de la touriste */
export const decouvre = (g: Game, p: Party): void => { const h = p.heroes.find((o) => o.id === 'touriste'); if (h) { refresh(p); if (h.dead <= 0) fx(g, 'photo', h.x, h.y, especes(p)); } };
/** L'équipe ramasse de l'or : le prince grandit */
export function tresor(g: Game, p: Party, or: number): void {
  const h = p.heroes.find((o) => o.id === 'prince'); if (!h) return; h.tr = (h.tr ?? 0) + or; if (h.leg && h.dead <= 0) healHero(g, h, h.max * .012, true, h);
  const n = Math.min(TAILLE_MAX, Math.floor(Math.sqrt(h.tr / 9))); if (n > (h.jg ?? 0)) { h.jg = n; refresh(p); if (h.dead <= 0) { h.hp = Math.min(h.max, h.hp + h.max * .1); fx(g, 'grandit', h.x, h.y, n); } }
}
/** Un héros vient de tomber : la mort rouge le note */
export function note(g: Game, mort: Hero): void { for (const p of g.players) for (const h of p.heroes) if (h.id === 'faucheuse' && h !== mort && (h.jg ?? 0) < NOTES_MAX) { h.jg = (h.jg ?? 0) + 1; refresh(p); if (h.dead <= 0) fx(g, 'note', h.x, h.y, h.jg); } }
/** Combien ce monstre a envie de ce héros-là, en plus de l'habitude */
export const envieR = (m: Mob, h: Hero): number => (m.k === 'loup' && h.id === 'mouton' ? .3 : 1) * (vole(h) ? .35 : 1);
const vole = (h: Hero): boolean => h.act?.k === 'nuee' || h.act?.k === 'visite' || h.act?.k === 'envol';

/** Ce qui reste d'un coup reçu : zéro s'il passe à côté, ou s'il est rangé pour plus tard */
export function encaisse(g: Game, h: Hero, v: number, killer: string): number {
  if (vole(h) || (h.agon ?? 0) > 0) return 0;
  if ((h.gn ?? 0) > 0) { h.gnD = (h.gnD ?? 0) + v; fx(g, 'toc', h.x, h.y - 14); return 0; }
  return v * (h.id === 'aventurier' && killer === 'piege' ? .5 : 1) * (h.act?.k === 'planifie' || h.act?.k === 'reunion' ? .6 : 1);
}
/** Il devrait tomber. Vrai : pas encore. */
export function sursis(g: Game, pi: number, h: Hero, killer: string): boolean {
  if (h.id === 'vampire' && (h.jg ?? 0) >= 1) { h.jg = 0; h.hp = h.max * .5; fx(g, 'boit', h.x, h.y, pi); for (const m of mobsIn(g, h.x, h.y, 90)) if (!lourd(m)) { const l = dist(m, h) || 1; m.kx += (m.x - h.x) / l * 220; m.ky += (m.y - h.y) / l * 220; } return true; }
  if (h.id === 'ecchymose' && !((h.agonR ?? 0) > 0)) { h.agon = h.leg ? EGRATIGNURE * 2 : EGRATIGNURE; h.agonK = killer; h.hp = 1; fx(g, 'egratignure', h.x, h.y, pi); return true; }
  return false;
}
/** Il est vraiment tombé : tout s'arrête */
export function calmeR(h: Hero): void { h.act = undefined; h.masq = h.gn = h.gnD = h.agon = 0; }

// ---------- attaques
/** Une vache tombe du ciel */
const vache = (g: Game, pi: number, hi: number, m: { x: number; y: number }, r: number, dmg: number): void => { zone(g, { k: 'ult', x: m.x, y: m.y, r, dur: .62, dmg, p: pi, h: hi }); fx(g, 'vachetombe', m.x, m.y, r); };
const troupeau = (g: Game, pi: number, hi: number, h: Hero, a: number, r: number, w: number, dmg: number, retard = 0): void => zone(g, { k: 'troupeau', x: h.x - Math.cos(a) * 50, y: h.y - Math.sin(a) * 50, r, a, w, dur: r / 330, dmg, p: pi, h: hi, t: -retard, vus: [] });
const rocher = (g: Game, pi: number, hi: number, h: Hero, a: number, w: number, dmg: number): void => zone(g, { k: 'rocher', x: h.x, y: h.y, r: 470, a, w, dur: 1.5, dmg, p: pi, h: hi, vus: [] });
/** Traînée de feu entre deux points : noire et violette pour le chevalier noir, bleue pour le prince */
const trainee = (g: Game, k: 'feunoir' | 'feuami', pi: number, hi: number, x0: number, y0: number, x: number, y: number, dur: number, dmg: number): void => { const l = Math.hypot(x - x0, y - y0), n = Math.max(1, Math.round(l / 44)); for (let i = 0; i <= n; i++) zone(g, { k, x: x0 + (x - x0) * i / n, y: y0 + (y - y0) * i / n, r: 34, dur: dur + i * .06, every: .4, next: .1, dmg, p: pi, h: hi, a: i }); };
/** Tout ce qui se trouve entre deux points prend le coup, et s'écarte */
const traverse = (g: Game, pi: number, hi: number, x0: number, y0: number, x: number, y: number, w: number, dmg: number, k: number): void => { const l = Math.hypot(x - x0, y - y0) || 1, C = (x - x0) / l, S = (y - y0) / l; for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, x0, y0, C, S, l + 20, w + MOBS[m.k].r)) { const cote = (m.y - y0) * C - (m.x - x0) * S >= 0 ? 1 : -1; hurtMob(g, m, dmg, pi, { h: hi, kx: -S * cote + C * .4, ky: C * cote + S * .4, k }); } };
/** Un geste en cours se termine avant d'en commencer un autre */
const acte = (c: Lancer, a: Omit<Acte, 'dur' | 'n' | 'x0' | 'y0' | 'L' | 'ok'>): void => { if (c.h.act) fin(c.g, c.pi, c.hi, c.h, c.p); c.h.act = { ...a, dur: a.t, n: 0, x0: c.h.x, y0: c.h.y, L: c.L, ok: c.ok }; };

export const RENFORT: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  // ---------- Comte Globule
  prise: (c) => { const { g, h, L } = c, m = gros(g, h, 175); if (!m) return moi(h, 30); const a = vers(m, h), l = MOBS[m.k].r + 22; h.x = m.x + Math.cos(a) * l; h.y = m.y + Math.sin(a) * l * .8; h.dash = .22; h.face = m.x > h.x ? 1 : -1; const n = hurtMob(g, m, (44 + 20 * L) * c.F * c.K, c.pi, { crit: true, h: c.hi }); poche(g, h, .2 + .02 * L); healHero(g, h, n * .3, false, h); return { x: m.x, y: m.y, r: 40 }; },
  transfusion: (c) => { const { g, h, L } = c, q = h.id === 'vampire' ? h.jg ?? 0 : .4, v = (16 + 9 * L) * c.H * (.45 + 1.75 * q), l = c.amis.filter((o) => o.hp < o.max).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 3); for (const o of l) { healHero(g, o, v, false, h); fx(g, 'transfuse', o.x, o.y, c.pi); } if (h.id === 'vampire') h.jg = h.leg ? q * .5 : 0; return { x: l[0]?.x ?? h.x, y: l[0]?.y ?? h.y, r: 60 }; },
  nuee: (c) => { const { h, L } = c, r = 62 + 3 * L; acte(c, { k: 'nuee', t: 2 * c.D, a: 0, x: h.x, y: h.y, r, d: (8 + 4 * L) * c.F * c.K }); return moi(h, r); },
  // ---------- Rose Ouelle
  enlevement: (c) => { const { g, h, L } = c, r = 92 + 5 * L, m = densest(g, h, 280, 90) ?? c.pres[0] ?? h, dmg = (46 + 21 * L) * c.F * c.K, l: { x: number; y: number }[] = [{ x: m.x, y: m.y }]; if (h.leg) for (const q of mobsIn(g, h.x, h.y, 380)) { if (l.length > 2) break; if (l.every((o) => d2(o, q) > (r * 1.5) ** 2)) l.push({ x: q.x, y: q.y }); } l.forEach((o, i) => zone(g, { k: 'soucoupe', x: o.x, y: o.y, r, dur: 1.75, t: -i * .18, dmg, p: c.pi, h: c.hi })); return { x: m.x, y: m.y, r }; },
  crop: (c) => { const { g, p, L } = c, r = 122 + 6 * L; zone(g, { k: 'crop', x: p.x, y: p.y, r, dur: (6 + .6 * L) * c.D, every: .3, w: c.ok ? 1 : 0, p: c.pi, h: c.hi }); return { x: p.x, y: p.y, r }; },
  retourvache: (c) => { const { g, h, L } = c, m = densest(g, h, 280, 84) ?? c.pres[0] ?? h, r = 80 + 3 * L; vache(g, c.pi, c.hi, m, r, (60 + 26 * L) * c.F * c.K); return { x: m.x, y: m.y, r }; },
  // ---------- Le Grand Mêêêchant Loup
  troupeau: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 300, 90) ?? c.pres[0]), r = 340 + 10 * L, w = 62 + 3 * L, dmg = (30 + 14 * L) * c.F * c.K; troupeau(g, c.pi, c.hi, h, a, r, w, dmg); if (h.leg) troupeau(g, c.pi, c.hi, { ...h, x: h.x + Math.cos(a) * (r - 40), y: h.y + Math.sin(a) * (r - 40) }, a + Math.PI, r, w, dmg, r / 330 + .15); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  hurlement: (c) => { const { g, h, L } = c, r = 160 + 6 * L, t = (1.25 + .15 * L) * c.D; for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (8 + 5 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; fige(g, m, t); if (!MOBS[m.k].solide) m.vuln = Math.max(m.vuln, t + 1); } return moi(h, r); },
  masque: (c) => { const { h, L } = c; h.masq = (4 + .3 * L) * c.D; h.masqF = (1 + .08 * (L - 1)) * (1 + h.m.sorts * .5); h.atk = Math.min(h.atk, .1); return moi(h, 60); },
  // ---------- Indigo Jaune
  claquement: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 200, 80) ?? c.pres[0]), r = 195 + 6 * L; h.face = Math.cos(a) >= 0 ? 1 : -1; for (const m of mobsIn(g, h.x, h.y, r)) if (Math.abs(ecart(vers(h, m), a)) < .95) { hurtMob(g, m, (26 + 12 * L) * c.F * c.K, c.pi, { h: c.hi, kx: h.x - m.x, ky: h.y - m.y, k: Math.max(0, dist(m, h) - 52) * 5.6 }); m.slow = Math.max(m.slow, 1.4); } return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  rocher: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 320, 90) ?? c.pres[0]); rocher(g, c.pi, c.hi, h, a, 42 + 2 * L, (52 + 24 * L) * c.F * c.K); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * 470, y: h.y + Math.sin(a) * 470, r: 42 + 2 * L }; },
  musee: (c) => { const { g, h, L } = c, m = densest(g, h, 230, 110) ?? c.pres[0], r = 150 + 8 * L, a = vers(h, m), l = m ? Math.min(150, dist(h, m)) : 60; zone(g, { k: 'musee', x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r, dur: 6 * c.D, every: .5, dmg: (10 + 5 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r }; },
  // ---------- Orcan Izé
  hachesvolee: (c) => { const { g, h, L } = c, n = 4 + Math.floor(L / 2), a0 = vers(h, c.pres[0]), l = 118 + 5 * L; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; zone(g, { k: 'hache', x: h.x, y: h.y, r: 34, a, dur: 1.95, dmg: (22 + 10 * L) * c.F * c.K, p: c.pi, h: c.hi, px: h.x + Math.cos(a) * l, py: h.y + Math.sin(a) * l * .82, vus: [] }); } return moi(h, l + 20); },
  planifie: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 185, 70) ?? c.pres[0]), r = 170 + 6 * L; acte(c, { k: 'planifie', t: .75, a, x: h.x, y: h.y, r, d: (92 + 40 * L) * c.F * c.K, refait: h.leg }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  reunion: (c) => { const { g, h, L } = c, m = densest(g, h, 230, 75) ?? c.pres[0] ?? h, r = 96 + 4 * L; acte(c, { k: 'reunion', t: .6, a: vers(h, m), x: m.x, y: m.y, r, d: (44 + 19 * L) * c.F * c.K }); return { x: m.x, y: m.y, r }; },
  // ---------- Sire Ecchymose
  gardenoire: (c) => { const { h, L } = c; h.gn = 2.2 * c.D; h.gnD = 0; h.gnF = (26 + 12 * L) * c.F * c.K; h.gnR = 122 + 5 * L; return moi(h, h.gnR); },
  chargenoire: (c) => { const { g, h, L } = c, m = densest(g, h, 230, 70) ?? c.pres[0], a = vers(h, m), l = 215, d = (28 + 12 * L) * c.F * c.K; acte(c, { k: 'charge', t: .42, a, x: h.x, y: h.y, r: 32, d }); const x0 = h.x, y0 = h.y; h.x += Math.cos(a) * l; h.y += Math.sin(a) * l; h.dash = .3; h.face = Math.cos(a) >= 0 ? 1 : -1; traverse(g, c.pi, c.hi, x0, y0, h.x, h.y, 32, d, 280); trainee(g, 'feunoir', c.pi, c.hi, x0, y0, h.x, h.y, 2.8 + .2 * L, (5 + 2.6 * L) * c.F * c.K); return { x: h.x, y: h.y, r: 32 }; },
  glas: (c) => { const { g, h, L } = c, r = 205 + 7 * L, t = (1.7 + .15 * L) * c.D; for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (14 + 7 * L) * c.F * c.K, c.pi, { h: c.hi }); if (m.hp <= 0) continue; if (lourd(m) || MOBS[m.k].semi || m.elite) m.vuln = Math.max(m.vuln, (5 + .5 * L) * c.D); else m.peur = t; } return moi(h, r); },
  // ---------- Blasphemouser Mockery
  moisson: (c) => { const { g, h, L } = c; zone(g, { k: 'moisson', x: h.x, y: h.y, r: 46, a: vers(h, c.pres[0]), w: 172 + 6 * L, dur: 2.4, every: .1, dmg: (5 + 2.6 * L) * c.F * c.K, p: c.pi, h: c.hi }); return moi(h, 172 + 6 * L); },
  visite: (c) => { const { g, h, L } = c, m = densest(g, h, 330, 80) ?? c.pres[0]; if (!m) return moi(h); const r = 84 + 3 * L; acte(c, { k: 'visite', t: .95, a: 0, x: m.x, y: m.y, r, d: (8 + 4 * L) * c.F * c.K }); fx(g, 'fumeerouge', h.x, h.y); h.x = m.x; h.y = m.y + 4; fx(g, 'fumeerouge', h.x, h.y); return { x: m.x, y: m.y, r }; },
  heure: (c) => {
    const { g, h, L } = c, r = 262; let n = 0, b: Mob | undefined; const l = mobsIn(g, h.x, h.y, r).filter((m) => !MOBS[m.k].invincible && !m.dort);
    for (const m of l) { const d = MOBS[m.k], q = m.hp / m.max; if (d.boss) { if (!b || m.hp > b.hp) b = m; continue; } if (q < (d.semi || m.elite ? .13 + .02 * L : .22 + .03 * L) * (c.ok ? 1.3 : 1)) { const x = m.x, y = m.y; hurtMob(g, m, m.hp + 40, c.pi, { crit: true, h: c.hi, fin: true }); if (m.hp <= 0 && n++ < 9) fx(g, 'fauche', x, y); } else hurtMob(g, m, (15 + 7 * L) * c.F * c.K, c.pi, { h: c.hi }); }
    if (b) { hurtMob(g, b, (80 + 36 * L) * c.F * c.K, c.pi, { crit: true, h: c.hi }); fx(g, 'fauche', b.x, b.y); } if (h.leg && n) for (const s of h.sk) if (s.id !== 'heure' && s.ring <= 0) s.cd = Math.max(0, s.cd - n * .8); return moi(h, r);
  },
  // ---------- Dragobert
  souffledragon: (c) => { const { g, h, L } = c, a = vers(h, densest(g, h, 160, 70) ?? c.pres[0]), r = 152 + 5 * L + (h.id === 'prince' ? 3 * (h.jg ?? 0) : 0); zone(g, { k: 'souffle', x: h.x, y: h.y, r, a, w: .52, dur: 2 * c.D, every: .2, dmg: (5 + 2.7 * L) * c.F * c.K, p: c.pi, h: c.hi }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  envol: (c) => { const { g, h, L } = c, m = densest(g, h, 250, 80) ?? c.pres[0], a = vers(h, m), l = m ? Math.min(240, dist(h, m)) : 90, r = 90 + 3 * L; acte(c, { k: 'envol', t: .7, a, x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r, d: (34 + 15 * L) * c.F * c.K }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, r }; },
  queue: (c) => { const { g, h, L } = c, a = vers(h, c.pres[0]), r = 110 + 4 * L + (h.id === 'prince' ? 2 * (h.jg ?? 0) : 0); for (const m of mobsIn(g, h.x, h.y, r)) { const dos = Math.abs(ecart(vers(h, m), a)) > 1.57; hurtMob(g, m, (24 + 11 * L) * (dos ? 2 : 1) * c.F * c.K, c.pi, { h: c.hi, crit: dos, kx: m.x - h.x, ky: m.y - h.y, k: 380 }); } return { x: h.x + Math.cos(a) * 20, y: h.y + Math.sin(a) * 20, r }; },
};

// ---------- gestes et états
/** Le geste arrive à son terme */
function fin(g: Game, pi: number, hi: number, h: Hero, p: Party): void {
  const q = h.act; h.act = undefined; if (!q) return;
  if (q.k === 'nuee') fx(g, 'roussettes', h.x, h.y, 1);
  else if (q.k === 'planifie') {
    fx(g, 'planifie', h.x + Math.cos(q.a) * q.r * .55, h.y + Math.sin(q.a) * q.r * .55, Math.round(q.a * 100)); h.swing = .25; h.sx = Math.cos(q.a); h.sy = Math.sin(q.a);
    for (const m of mobsIn(g, h.x, h.y, q.r)) if (Math.abs(ecart(vers(h, m), q.a)) < .68) { hurtMob(g, m, q.d, pi, { h: hi, crit: true, kx: h.sx, ky: h.sy, k: 260 }); fige(g, m, .4); }
    if (q.refait) { const m = densest(g, h, 185, 70); h.act = { ...q, t: .5, dur: .5, a: m ? vers(h, m) : q.a, refait: false }; }
  } else if (q.k === 'reunion') { h.x = q.x; h.y = q.y + 4; h.dash = .3; fx(g, 'reunion', q.x, q.y, q.r); for (const m of mobsIn(g, q.x, q.y, q.r)) { hurtMob(g, m, q.d, pi, { h: hi, kx: m.x - q.x, ky: m.y - q.y, k: 150 }); fige(g, m, (1 + .12 * q.L) * (q.ok ? 1.4 : 1)); } }
  else if (q.k === 'visite') { fx(g, 'fumeerouge', h.x, h.y); h.x = p.x; h.y = p.y + 10; fx(g, 'fumeerouge', h.x, h.y); }
  else if (q.k === 'charge') { const x0 = h.x, y0 = h.y; h.x = q.x; h.y = q.y; h.dash = .3; h.face = -h.face; traverse(g, pi, hi, x0, y0, h.x, h.y, 32, q.d, 280); fx(g, 'chargenoire', x0, y0, pi); }
  else if (q.k === 'envol') { h.x = q.x; h.y = q.y; g.ev.push({ e: 'boom', k: 'choc', x: Math.round(h.x), y: Math.round(h.y), r: q.r }); for (const m of mobsIn(g, h.x, h.y, q.r)) { hurtMob(g, m, q.d, pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: 220 }); fige(g, m, .5); } trainee(g, 'feuami', pi, hi, q.x0, q.y0, h.x, h.y, 2.6 + .2 * q.L, q.d * .16); }
}
/** Une étape des états de ces héros. Vrai : il est pris par son geste, il ne fait rien d'autre. */
export function etatsR(g: Game, pi: number, hi: number, h: Hero, p: Party, w: World): boolean {
  if ((h.masq ?? 0) > 0) h.masq! -= DT; if ((h.agonR ?? 0) > 0) h.agonR! -= DT;
  if ((h.gn ?? 0) > 0) { h.gn! -= DT; if (h.gn! <= 0) { const r = h.gnR ?? 120, d = (h.gnF ?? 30) + Math.min((h.gnF ?? 30) * 3, (h.gnD ?? 0) * 1.6); h.gnD = 0; fx(g, 'gardenoire', h.x, h.y, r); for (const m of mobsIn(g, h.x, h.y, r)) hurtMob(g, m, d, pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: 300 }); } }
  if ((h.agon ?? 0) > 0) { h.agon! -= DT; if (h.hp >= h.max * .3) { h.agon = 0; h.agonR = REPOS_EGRATIGNURE; fx(g, 'tenu', h.x, h.y, pi); } else if (h.agon! <= 0) { h.agonR = REPOS_EGRATIGNURE; tombeHero(g, pi, h, h.agonK ?? 'escargot'); return true; } }
  const q = h.act; if (!q) return false; if (q.k === 'envol' && Math.hypot(q.x - p.x, q.y - p.y) > 900) { delete h.act; h.x = p.x; h.y = p.y; return false; } /* l'équipe a passé une porte pendant qu'il volait : il atterrit avec elle */ q.t -= DT; h.tgt = 0; for (const s of h.sk) if (s.cd > 0) s.cd -= DT;
  if (q.k === 'nuee') {
    const m = densest(g, h, 280, 80), but = m && dist(m, p) < 330 ? m : p, l = dist(but, h) || 1, v = Math.min(l, 290 * DT); h.x += (but.x - h.x) / l * v; h.y += (but.y - h.y) / l * v; if (Math.abs(but.x - h.x) > 4) h.face = but.x > h.x ? 1 : -1;
    q.n -= DT; if (q.n <= 0) { q.n += .2; let n = 0; for (const o of mobsIn(g, h.x, h.y, q.r)) { hurtMob(g, o, q.d, pi, { h: hi }); n++; } if (n) poche(g, h, .006 * Math.min(6, n)); }
  } else if (q.k === 'visite') { q.n -= DT; if (q.n <= 0) { q.n += .16; for (const o of mobsIn(g, h.x, h.y, q.r)) hurtMob(g, o, q.d, pi, { h: hi, kx: o.x - h.x, ky: o.y - h.y, k: 26 }); } }
  else if (q.k === 'envol') { const k = Math.min(1, 1 - q.t / q.dur); h.x = q.x0 + (q.x - q.x0) * k; h.y = q.y0 + (q.y - q.y0) * k; }
  if (q.t <= 0) fin(g, pi, hi, h, p); if (h.act?.k !== 'envol') bounds(h, w, 6); return true;
}
/** Un ennemi tombe pendant l'égratignure : avec son certificat, il reprend des forces */
export const certifie = (g: Game, h: Hero): void => { if (h.id === 'ecchymose' && h.leg && (h.agon ?? 0) > 0) healHero(g, h, h.max * .035, true, h); };

// ---------- zones
/** Où en est ce qui roule ou qui charge */
export const avancee = (z: { t: number; dur: number; r: number }): number => Math.max(0, Math.min(1, z.t / z.dur)) * z.r;
/** Fait vivre une zone de ces héros. Vrai : c'était l'une d'elles. */
export function zoneRenfort(g: Game, z: Zone): boolean {
  const h = g.players[z.p]?.heroes[z.h], suit = () => { if (!h || h.dead > 0) { z.t = z.dur; return false; } z.x = h.x; z.y = h.y; return true; }, tic = () => { z.next -= DT; if (z.next > 0) return false; z.next += z.every; return true; };
  switch (z.k) {
    case 'soucoupe': {
      if (z.t < 0) return true; if (z.t < 1.3) { for (const m of mobsIn(g, z.x, z.y, z.r)) { if (lourd(m) || m.dort || m.st === 'arme') continue; m.air = .15; m.stun = Math.max(m.stun, .15); const l = dist(m, z) || 1, v = Math.min(Math.max(0, l - 20), 60 * DT); m.x += (z.x - m.x) / l * v; m.y += (z.y - m.y) / l * v; } return true; }
      if (z.w) return true; z.w = 1; for (const m of mobsIn(g, z.x, z.y, z.r)) { m.air = 0; hurtMob(g, m, z.dmg, z.p, { h: z.h }); fige(g, m, .6); } fx(g, 'lache', z.x, z.y, z.r); return true;
    }
    case 'crop': if (tic()) { for (const p of g.players) for (const o of p.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 8) { o.bless = Math.max(o.bless, .5); if (z.w) o.haste = Math.max(o.haste, .5); } } return true;
    case 'troupeau': case 'rocher': {
      if (z.t < 0) return true; const u1 = avancee(z), C = Math.cos(z.a), S = Math.sin(z.a);
      for (const m of [...g.mobs]) { if (m.hp <= 0 || m.born > 0 || z.vus!.includes(m.id)) continue; const R = MOBS[m.k].r, dx = m.x - z.x, dy = m.y - z.y, u = dx * C + dy * S, v = dy * C - dx * S; if (u > u1 + 26 || u < u1 - 60 || Math.abs(v) > z.w + R) continue; z.vus!.push(m.id); const cote = v >= 0 ? 1 : -1, cl = z.k === 'rocher' ? 1 : .5; hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: C - S * cote * cl, ky: S + C * cote * cl, k: z.k === 'rocher' ? 310 : 260 }); }
      return true;
    }
    case 'musee': {
      for (const m of mobsIn(g, z.x, z.y, z.r)) { if (lourd(m) || m.dort || m.st === 'arme') continue; const l = dist(m, z) || 1, v = Math.min(Math.max(0, l - 24), 120 * (MOBS[m.k].semi || m.elite ? .5 : 1) * DT); m.x += (z.x - m.x) / l * v; m.y += (z.y - m.y) / l * v; }
      if (tic()) { const l = mobsIn(g, z.x, z.y, z.r + 40).filter((m) => !MOBS[m.k].invincible && !m.dort).sort((a, b) => d2(a, z) - d2(b, z)).slice(0, 3); for (const m of l) { const a = vers(z, m); g.shots.push({ id: g.next++, k: 'dard', x: z.x, y: z.y - 24, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, ttl: .5, r: 7, dmg: z.dmg, p: z.p, h: z.h, pierce: 1, boom: 0, hits: [], crit: false, slow: 0, big: false }); } if (l.length) fx(g, 'relique', z.x, z.y); } return true;
    }
    case 'hache': { // elle part, se plante, puis revient dans la main
      const px = z.px!, py = z.py!, t = z.t; if (!h || h.dead > 0) { z.t = z.dur; return true; } const coup = (r: number, k: number) => { for (const m of mobsIn(g, z.x, z.y, r)) if (!z.vus!.includes(m.id)) { z.vus!.push(m.id); hurtMob(g, m, z.dmg * k, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: 90 }); } };
      if (t < .32) { const k = t / .32; z.x = h.x + (px - h.x) * k; z.y = h.y + (py - h.y) * k; z.w = 1; coup(22, .6); } else if (t < 1.5) { if (z.w) { z.w = 0; z.vus = []; z.x = px; z.y = py; coup(z.r, .6); z.vus = []; } } else { const k = Math.min(1, (t - 1.5) / (z.dur - 1.5)); z.x = px + (h.x - px) * k; z.y = py + (h.y - py) * k; z.w = 1; coup(26, 1); } return true;
    }
    case 'feunoir': case 'feuami': if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r)) hurtMob(g, m, z.dmg, z.p, { h: z.h, quiet: true }); return true;
    case 'moisson': { if (!suit()) return true; z.a += 5.2 * DT; z.r = 46 + (z.w - 46) * z.t / z.dur; if (tic()) { const vu = new Set<number>(); for (let i = 0; i < 3; i++) { const a = z.a + i * 2.0944; for (const m of mobsIn(g, z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r * .82, 24)) if (!vu.has(m.id)) { vu.add(m.id); hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: 20 }); } } } return true; }
    case 'souffle': { if (!suit()) return true; const m = densest(g, h!, z.r, 70); if (m) z.a += Math.max(-1.6 * DT, Math.min(1.6 * DT, ecart(vers(h!, m), z.a))); h!.face = Math.cos(z.a) >= 0 ? 1 : -1; if (tic()) for (const q of mobsIn(g, z.x, z.y, z.r)) if (Math.abs(ecart(vers(z, q), z.a)) < z.w) hurtMob(g, q, z.dmg, z.p, { h: z.h, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 18 }); return true; }
    default: return false;
  }
}

// ---------- formes ultimes
interface C { g: Game; pi: number; hi: number; h: Hero; p: Party; v: number; pres: Mob[] }
type Pouls = [number, (c: C) => boolean];
export const POULS_R: Partial<Record<Hero['id'], Pouls>> = {
  vampire: [5, (c) => { const { g, h } = c, l = mobsIn(g, h.x, h.y, 260).filter((m) => !MOBS[m.k].invincible && !m.dort).sort((a, b) => b.hp - a.hp).slice(0, 3); if (!l.length) return false; for (const m of l) { fx(g, 'croc', m.x, m.y, c.pi); hurtMob(g, m, 30 * c.v, c.pi, { crit: true, h: c.hi }); } poche(g, h, .1); for (const o of amisDe(g, c.p, h)) healHero(g, o, o.max * .035 * (1 + h.m.soin), false, h); return true; }],
  touriste: [5, (c) => { const m = densest(c.g, c.h, 300, 84); if (!m) return false; vache(c.g, c.pi, c.hi, m, 88, 62 * c.v); return true; }],
  mouton: [5, (c) => { const m = densest(c.g, c.h, 290, 80); if (!m) return false; troupeau(c.g, c.pi, c.hi, c.h, vers(c.h, m), 340, 62, 30 * c.v); return true; }],
  aventurier: [6, (c) => { const m = densest(c.g, c.h, 310, 80); if (!m) return false; rocher(c.g, c.pi, c.hi, c.h, vers(c.h, m), 44, 46 * c.v); return true; }],
  barbare: [5, (c) => { fx(c.g, 'u-barbare', c.h.x, c.h.y, 155); for (const m of mobsIn(c.g, c.h.x, c.h.y, 155)) { hurtMob(c.g, m, 24 * c.v, c.pi, { h: c.hi, kx: m.x - c.h.x, ky: m.y - c.h.y, k: 150 }); fige(c.g, m, .8); } return true; }],
  ecchymose: [4, (c) => { fx(c.g, 'gardenoire', c.h.x, c.h.y, 145); for (const m of mobsIn(c.g, c.h.x, c.h.y, 145)) hurtMob(c.g, m, 24 * c.v * elanR(c.h), c.pi, { h: c.hi, kx: m.x - c.h.x, ky: m.y - c.h.y, k: 160 }); return true; }],
  faucheuse: [4, (c) => { const m = c.pres.filter((q) => !MOBS[q.k].invincible && !q.dort).sort((a, b) => a.hp / a.max - b.hp / b.max || b.max - a.max)[0]; if (!m) return false; zone(c.g, { k: 'ult', x: m.x, y: m.y, r: 62, dur: .5, dmg: 66 * c.v, p: c.pi, h: c.hi }); fx(c.g, 'u-faucheuse', m.x, m.y, 62); return true; }],
  prince: [5, (c) => { const { g, h } = c; for (const m of mobsIn(g, h.x, h.y, 150)) hurtMob(g, m, 20 * c.v, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 170 }); for (let i = 0; i < 8; i++) zone(g, { k: 'feuami', x: h.x + Math.cos(i * .785) * 104, y: h.y + Math.sin(i * .785) * 84, r: 36, dur: 2.2 + (i % 3) * .1, every: .4, next: .1, dmg: 5 * c.v, p: c.pi, h: c.hi, a: i }); return true; }],
};
/** Ce que le mime ultime ne refait pas : ces gestes-là le déplaceraient, ou le mettraient à découvert */
export const PAS_LUI_R: SkillId[] = ['prise', 'transfusion', 'nuee', 'masque', 'planifie', 'reunion', 'gardenoire', 'chargenoire', 'visite', 'envol'];

