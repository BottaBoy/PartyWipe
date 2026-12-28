// Attaques des six héros arrivés en 1.10 : le chien, la cuisinière, l'automate, la bibliothécaire, le duelliste et le mime. Et ce qu'elles changent : murs, duels, amendes, projectiles renvoyés.
import { ALLURE, HEROES, MOBS, type SkillId } from './data';
import { boite } from './ultimes';
import { DT, bounds, calm, d2, densest, dist, drop, effet, fige, healHero, hurtMob, inLine, mobsIn, refresh, zone, type Game, type Hero, type Mob, type Party, type Shot, type Zone } from './game';
import { age } from './events';
import type { World } from './map';
import { rand } from './rng';
import type { Lancer } from './talents';

interface Ou { x: number; y: number; r: number }
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vers = (a: { x: number; y: number }, b?: { x: number; y: number } | null) => b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
const ecart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
/** Le plus gros à portée : un boss passe toujours devant */
const gros = (g: Game, h: Hero, r: number): Mob | undefined => mobsIn(g, h.x, h.y, r).filter((m) => !MOBS[m.k].invincible && !m.dort && !m.noir).sort((a, b) => b.hp - a.hp)[0];
/** Bonus d'expérience de la bibliothécaire, pour toutes les équipes */
export const LECTRICE = .1, PAR_LORGNON = .04;
/** Force gagnée à chaque duel, et combien de duels comptent */
export const GLOIRE = .03, GLOIRE_MAX = 20, GLOIRE_GANT = 40;
/** Chaleur gagnée à chaque tir de l'automate : à 1, il surchauffe */
const CHAUFFE = .037, SURCHAUFFE = 1.8;

export const TROUPE: Partial<Record<SkillId, (c: Lancer) => Ou>> = {
  // ---------- Sieur Canin
  correction: (c) => { const { g, h, L } = c, m = gros(g, h, 170); if (!m) return { x: h.x, y: h.y, r: 30 }; const a = vers(m, h), l = MOBS[m.k].r + 22; h.x = m.x + Math.cos(a) * l; h.y = m.y + Math.sin(a) * l * .8; h.dash = .2; h.face = m.x > h.x ? 1 : -1; m.nu = (5 + .6 * L) * c.D; m.vuln = Math.max(m.vuln, m.nu); hurtMob(g, m, (40 + 20 * L) * c.F * c.K, c.pi, { crit: true, h: c.hi }); if (h.leg) for (const q of mobsIn(g, m.x, m.y, 190).filter((o) => o !== m && !MOBS[o.k].invincible && !o.dort).sort((o, b) => b.hp - o.hp).slice(0, 4)) { q.nu = m.nu; q.vuln = Math.max(q.vuln, m.nu!); hurtMob(g, q, (28 + 14 * L) * c.F * c.K, c.pi, { crit: true, h: c.hi }); fx(g, 'griffe', q.x, q.y - 12); } return { x: m.x, y: m.y, r: 40 }; },
  rapporte: (c) => {
    const { g, h, p, L } = c; let b: { x: number; y: number } | null = null, bs = 0; for (const k of g.picks) { if (k.to >= 0) continue; const q = dist(k, p); if (q < 105 || q > 330) continue; let s = 0; for (const o of g.picks) if (o.to < 0 && d2(o, k) < 90 * 90) s += o.k === 'dinde' ? 4 : 1; if (s > bs) { bs = s; b = k; } }
    b ??= densest(g, h, 230, 80) ?? c.pres[0] ?? null; const x0 = h.x, y0 = h.y, a = vers(h, b), l = Math.min(300, b ? dist(h, b) + (bs ? 0 : 60) : 120), C = Math.cos(a), S = Math.sin(a), R = 95 + 12 * L; h.x += C * l; h.y += S * l; h.dash = .35; h.face = C >= 0 ? 1 : -1;
    for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, x0, y0, C, S, l + 20, 26 + MOBS[m.k].r)) { const cote = (m.y - y0) * C - (m.x - x0) * S >= 0 ? 1 : -1; hurtMob(g, m, (18 + 9 * L) * c.F * c.K, c.pi, { h: c.hi, kx: -S * cote + C * .5, ky: C * cote + S * .5, k: 280 }); }
    for (const k of g.picks) if (k.to < 0 && (inLine(k, x0, y0, C, S, l + R, R * .7) || dist(k, h) < R)) k.to = c.pi;
    if (c.ok) for (let i = 0; i < 1 + Math.floor(L / 2); i++) drop(g, 'or', h.x + (i - 1) * 16, h.y, 1 + Math.round(age(g) / 200), c.pi); return { x: h.x, y: h.y, r: R };
  },
  citation: (c) => { const { g, h, L } = c, r = 132 + 7 * L, t = (1.9 + .15 * L) * c.D; for (const m of mobsIn(g, h.x, h.y, r)) { const d = MOBS[m.k]; if (d.boss || d.solide || !d.vitesse) m.slow = Math.max(m.slow, 2.4); else m.peur = t; hurtMob(g, m, (6 + 4 * L) * c.F * c.K, c.pi, { h: c.hi }); } return { x: h.x, y: h.y, r }; },
  // ---------- Tallina Damuga
  marmite: (c) => { const { g, h, L } = c, r = 116 + 5 * L; zone(g, { k: 'marmite', x: h.x, y: h.y, r, dur: 6, every: .5, p: c.pi, h: c.hi, w: (2.2 + 1.3 * L) * c.H, a: (16 + 9 * L) * c.K }); return { x: h.x, y: h.y, r }; },
  poele: (c) => {
    const { g, h, L } = c, a = vers(h, c.pres[0]), r = 100 + 4 * L; h.renv = 2 * c.D; h.swing = .25; h.sx = Math.cos(a); h.sy = Math.sin(a);
    for (const m of mobsIn(g, h.x, h.y, r)) if (Math.abs(ecart(vers(h, m), a)) < 1.05) { hurtMob(g, m, (30 + 13 * L) * c.F * c.K, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 250 }); fige(g, m, (.9 + .12 * L) * c.D); } return { x: h.x + Math.cos(a) * r * .6, y: h.y + Math.sin(a) * r * .6, r };
  },
  /** Piment 1, ragoût 2, café 4 : le rayon transmis dit ce qui a été servi */
  platdujour: (c) => { const { g, L } = c, l = [1, 2, 4]; let s = 0; for (let i = 0; i < (c.ok ? 2 : 1); i++) s |= l.splice(Math.floor(rand(g) * l.length), 1)[0]; for (const f of c.amis) { if (s & 1) f.bless = Math.max(f.bless, 6 + .6 * L); if (s & 2) { f.arm = Math.max((f.armT ?? 0) > 0 ? f.arm ?? 0 : 0, 2.5 + 1.2 * L); f.armT = 7 + .5 * L; } if (s & 4) f.haste = Math.max(f.haste, 5 + .6 * L); } return { x: c.h.x, y: c.h.y, r: s }; },
  // ---------- Robertron
  grandrayon: (c) => { const { g, h, L } = c, m = densest(g, h, 270, 110) ?? c.pres[0], a = vers(h, m), r = 285 + 6 * L; zone(g, { k: 'balai', x: h.x, y: h.y, r, a, w: .85 + .05 * L, dur: 1.15, dmg: (34 + 15 * L) * c.F * c.K, p: c.pi, h: c.hi }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  miroirs: (c) => { const { g, h, L } = c, m = densest(g, h, 240, 110) ?? c.pres[0] ?? h, r = 88 + 8 * L; zone(g, { k: 'miroirs', x: m.x, y: m.y, r, a: rand(g) * 6.283, dur: 5 * c.D, every: .3, dmg: (6 + 3.2 * L) * c.F * c.K, p: c.pi, h: c.hi }); return { x: m.x, y: m.y, r }; },
  purge: (c) => { const { g, h, L } = c, r = 108 + 6 * L; h.surch = 0; h.tiede = (4 + .5 * L) * c.D; h.chauf = Math.max(h.chauf ?? 0, .4); for (const m of mobsIn(g, h.x, h.y, r)) { hurtMob(g, m, (4 + 2 * L) * 3 * c.F * c.K, c.pi, { h: c.hi, kx: m.x - h.x, ky: m.y - h.y, k: 320 }); m.slow = Math.max(m.slow, 2.4); } return { x: h.x, y: h.y, r }; },
  // ---------- Heurmione Rangée
  ikoa: (c) => { const { g, h, L } = c, m = densest(g, h, 250, 100) ?? c.pres[0], a = vers(h, m), r = 185 + 8 * L, o = m ?? h, x = o.x - Math.cos(a) * r * .5, y = o.y - Math.sin(a) * r * .5; for (let i = 0; i < (h.leg ? 3 : 1); i++) zone(g, { k: 'ikoa', x: x + Math.cos(a) * r * .72 * i, y: y + Math.sin(a) * r * .72 * i, r, a, w: 42, dur: 1.55 + i * .3, next: .38 + i * .3, every: 99, dmg: (44 + 20 * L) * c.F * c.K, p: c.pi, h: c.hi, mob: L }); return { x: o.x, y: o.y, r }; },
  lecture: (c) => { const { g, h, L } = c, m = densest(g, h, 200, 110) ?? h, r = 124 + 8 * L; zone(g, { k: 'lecture', x: m.x, y: m.y, r, dur: (6 + .5 * L) * c.D, every: .4, p: c.pi, h: c.hi, w: .6 + .1 * (L - 1) }); return { x: m.x, y: m.y, r }; },
  retard: (c) => { const { g, h, L } = c, m = gros(g, h, 290); if (!m) return { x: h.x, y: h.y, r: 30 }; m.du = (10 + .5 * L) * c.D; m.duL = 1.5 + .5 * L; hurtMob(g, m, (20 + 10 * L) * c.F * c.K, c.pi, { h: c.hi }); return { x: m.x, y: m.y, r: 44 }; },
  // ---------- Gontran d'Estoc
  duel: (c) => { const { g, h, L } = c, m = gros(g, h, 230); if (!m) return { x: h.x, y: h.y, r: 30 }; h.duel = m.id; h.duelT = (7 + .6 * L) * c.D; m.dp = c.pi; m.dh = c.hi; hurtMob(g, m, (16 + 8 * L) * c.F * c.K, c.pi, { h: c.hi }); return { x: m.x, y: m.y, r: 60 }; },
  botte: (c) => { const { g, h, L } = c, a = vers(h, c.pres[0]), r = 128 + 5 * L; zone(g, { k: 'botte', x: h.x, y: h.y, r, a, w: 24, dur: .56, next: .17, every: .17, dmg: (19 + 9 * L) * c.F * c.K, p: c.pi, h: c.hi }); h.face = Math.cos(a) >= 0 ? 1 : -1; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, r }; },
  riposte: (c) => { const { h, L } = c; h.rip = (2.6 + .15 * L) * c.D; h.ripN = 1 + Math.floor(L / 3); h.ripD = (55 + 26 * L) * c.F * c.K; return { x: h.x, y: h.y, r: 50 }; },
  // ---------- Firmin Lemur
  mur: (c) => { const { g, h, L } = c, m = densest(g, h, 200, 120) ?? c.pres[0], a = vers(h, m), x = h.x + Math.cos(a) * 58, y = h.y + Math.sin(a) * 58, w = 74 + 7 * L; if (h.leg) { boite(g, c.pi, c.hi, c.p, (4.6 + .4 * L) * c.D, (14 + 7 * L) * c.F * c.K); return { x: c.p.x, y: c.p.y, r: 104 }; } for (const q of mobsIn(g, x, y, w * .8)) hurtMob(g, q, (8 + 5 * L) * c.F * c.K, c.pi, { h: c.hi, kx: Math.cos(a), ky: Math.sin(a), k: 230 }); zone(g, { k: 'mur', x, y, r: w, w, a, dur: (4.6 + .4 * L) * c.D, p: c.pi, h: c.hi }); return { x, y, r: w }; },
  imitation: (c) => { const { g, h, p, L } = c, d = p.der ?? { id: 'mur' as SkillId, l: L }; effet(g, c.pi, c.hi, { id: d.id, lvl: Math.min(L, d.l) }, c.ok, .75); return { x: h.x, y: h.y, r: 46 }; },
  faitlemort: (c) => { const { g, h, L } = c, m = densest(g, h, 210, 90) ?? c.pres[0], a = vers(h, m), l = m ? Math.min(200, dist(h, m)) : 40; h.x += Math.cos(a) * l; h.y += Math.sin(a) * l; h.dash = .3; h.feint = (1.9 + .15 * L) * c.D; h.feintD = (34 + 15 * L) * c.F * c.K; h.feintR = 112 + 5 * L; return { x: h.x, y: h.y, r: h.feintR }; },
};

// ---------- zones
/** Fait vivre une zone de ces héros. Vrai : c'était l'une d'elles. */
export function zoneTroupe(g: Game, z: Zone): boolean {
  const h = g.players[z.p]?.heroes[z.h], suit = () => { if (!h || h.dead > 0) { z.t = z.dur; return false; } z.x = h.x; z.y = h.y; return true; }, tic = () => { z.next -= DT; if (z.next > 0) return false; z.next += z.every; return true; };
  switch (z.k) {
    case 'mur': return true;
    case 'marmite': if (tic()) for (const q of g.players) for (const o of q.heroes) if (o.dead <= 0 && dist(o, z) < z.r + 8) { const w = z.w * (o.id === 'ogre' ? 2 : 1), v = w * (g.mal === 'tisane' ? .5 : 1), rab = v - (o.max - o.hp); healHero(g, o, w, false, h); if (rab > 0 && o.sh < z.a) { o.sh = Math.min(z.a, o.sh + rab); o.shT = 4; } } return true;
    case 'lecture': if (tic()) for (const m of mobsIn(g, z.x, z.y, z.r)) m.slow = Math.max(m.slow, .6); return true;
    case 'balai': { if (!suit()) return true; const at = (t: number) => -z.w + 2 * z.w * Math.min(1, t / z.dur), a = at(z.t - DT), b = at(z.t); for (const m of [...g.mobs]) { if (m.hp <= 0 || m.born > 0 || dist(m, z) > z.r + MOBS[m.k].r) continue; const e = ecart(vers(z, m), z.a); if (e > a && e <= b) hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: Math.cos(z.a), ky: Math.sin(z.a), k: 70 }); } return true; }
    case 'miroirs': { z.a += .55 * DT; if (!tic()) return true; const s = coins(z), vu = new Set<number>(); for (let i = 0; i < 3; i++) { const p = s[i], q = s[(i + 1) % 3], l = dist(p, q) || 1, c = (q.x - p.x) / l, n = (q.y - p.y) / l; for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && !vu.has(m.id) && inLine(m, p.x, p.y, c, n, l + 10, 12 + MOBS[m.k].r * .7)) { vu.add(m.id); hurtMob(g, m, z.dmg, z.p, { h: z.h, fin: true }); } } return true; }
    case 'ikoa': if (tic()) { const c = Math.cos(z.a), s = Math.sin(z.a); fx(g, 'p-etagere', z.x + c * z.r / 2, z.y + s * z.r / 2); for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, z.x, z.y, c, s, z.r + MOBS[m.k].r * .5, z.w + MOBS[m.k].r * .5)) { hurtMob(g, m, z.dmg, z.p, { h: z.h }); fige(g, m, .9 + .12 * z.mob); } } return true;
    case 'botte': if (suit() && tic()) { const n = Math.round(z.t / z.every); for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, z.x, z.y, Math.cos(z.a), Math.sin(z.a), z.r + MOBS[m.k].r, z.w + MOBS[m.k].r * .6)) hurtMob(g, m, z.dmg * (n >= 3 ? 2.2 : 1), z.p, { h: z.h, crit: n >= 3, kx: Math.cos(z.a), ky: Math.sin(z.a), k: n >= 3 ? 200 : 30 }); } return true;
    default: return false;
  }
}
/** Les trois miroirs tournent lentement autour du centre */
export const coins = (z: { x: number; y: number; r: number; a: number }) => [0, 1, 2].map((i) => { const a = z.a + i * 2.0944; return { x: z.x + Math.cos(a) * z.r, y: z.y + Math.sin(a) * z.r * .86 }; });

// ---------- le mur invisible
const EPAIS = 9;
/** Personne ne traverse. Un boss passe, mais le mur ne s'en remet pas. */
export function murs(g: Game): void {
  for (const z of g.zones) if (z.k === 'mur' && z.t < z.dur) {
    const c = Math.cos(z.a), s = Math.sin(z.a);
    for (const m of g.mobs) {
      if (m.hp <= 0 || m.born > 0 || m.dort) continue; const d = MOBS[m.k], dx = m.x - z.x, dy = m.y - z.y, u = dx * c + dy * s, v = dy * c - dx * s, R = EPAIS + d.r * .7; if (Math.abs(u) >= R || Math.abs(v) > z.w + d.r * .4) continue;
      if (d.boss || d.invincible) { z.t = z.dur; fx(g, 'crac', z.x, z.y, z.p); break; }
      const k = (u >= 0 ? R : -R) - u; m.x += c * k; m.y += s * k; if (m.st === 'roule') { calm(g, m); m.kx = m.ky = 0; if (!d.solide) m.stun = Math.max(m.stun, 1.5); fx(g, 'bonk', m.x, m.y, z.p); }
    }
  }
}
/** Un tir ennemi s'écrase sur le mur, ou repart d'où il vient sur un coup de poêle */
export function arrete(g: Game, s: Shot): boolean {
  for (const z of g.zones) if (z.k === 'mur') { const c = Math.cos(z.a), n = Math.sin(z.a), dx = s.x - z.x, dy = s.y + 14 - z.y; if (Math.abs(dx * c + dy * n) < 11 && Math.abs(dy * c - dx * n) < z.w + 6) { s.ttl = 0; fx(g, 'toc', s.x, s.y); return true; } }
  for (let i = 0; i < g.players.length; i++) for (let j = 0; j < g.players[i].heroes.length; j++) {
    const h = g.players[i].heroes[j]; if (h.dead > 0 || !((h.renv ?? 0) > 0) || (h.x - s.x) ** 2 + (h.y - 16 - s.y) ** 2 > 50 * 50) continue;
    fx(g, 'tchac', s.x, s.y, i); if (s.k === 'fil') s.ttl = 0; else Object.assign(s, { p: i, h: j, vx: -s.vx * 1.6, vy: -s.vy * 1.6, dmg: s.dmg * 2.4 * (1 + h.m.force), ttl: 1, hits: [], pierce: 1, src: undefined }); return true;
  }
  return false;
}

// ---------- états des monstres et des héros
/** Il a peur : il fuit le héros le plus proche. Vrai : il ne fait rien d'autre. */
export function fuit(g: Game, m: Mob, w: World): boolean {
  if (!((m.peur ?? 0) > 0)) return false; m.peur! -= DT; if (m.st) calm(g, m); let b: Hero | null = null, bd = 1e12; for (const p of g.players) for (const h of p.heroes) if (h.dead <= 0) { const q = d2(h, m); if (q < bd) { bd = q; b = h; } }
  if (!b) return false; const l = Math.sqrt(bd) || 1, v = Math.max(80, MOBS[m.k].vitesse) * ALLURE * 1.15 * DT; m.x += (m.x - b.x) / l * v; m.y += (m.y - b.y) / l * v; m.face = m.x > b.x ? 1 : -1; m.hop += DT; bounds(m, w, MOBS[m.k].r * .6); return true;
}
/** Celui qu'un duelliste a provoqué ne voit plus que lui */
export function adversaire(g: Game, m: Mob): { h: Hero; p: number } | null { if (m.dp === undefined) return null; const h = g.players[m.dp]?.heroes[m.dh ?? 0]; if (h && h.dead <= 0 && h.duel === m.id && (h.duelT ?? 0) > 0) return { h, p: m.dp }; delete m.dp; delete m.dh; return null; }
/** Un monstre tombe : amende, salle de lecture, duel gagné. Rend l'expérience en plus. */
export function chute(g: Game, m: Mob, xp: number): number {
  let b = (m.du ?? 0) > 0 ? xp * (m.duL ?? 1) + 4 : 0; if (b) fx(g, 'amende', m.x, m.y); let l = 0; for (const z of g.zones) if (z.k === 'lecture' && dist(m, z) < z.r + 10) l = Math.max(l, z.w); b += l * xp; b = Math.round(b + (l ? .35 : 0)); if (b > 0) jaune(g, m.x, m.y, b);
  g.players.forEach((p, i) => { for (const h of p.heroes) if (h.duel === m.id && (h.duelT ?? 0) > 0 && h.dead <= 0) { h.duel = undefined; h.duelT = 0; h.gloire = Math.min(h.leg ? GLOIRE_GANT : GLOIRE_MAX, (h.gloire ?? 0) + (MOBS[m.k].boss ? 3 : MOBS[m.k].semi || m.elite ? 2 : 1) * (h.leg ? 2 : 1)); if (h.leg) { const s = h.sk.find((o) => o.id === 'duel'); if (s) s.cd = Math.min(s.cd, .4); } refresh(p); g.ev.push({ e: 'x', k: 'duelgagne', x: Math.round(h.x), y: Math.round(h.y), p: Math.round(h.gloire * GLOIRE * 100) }); void i; } });
  return b;
}
/** L'expérience en plus s'affiche en jaune */
export const jaune = (g: Game, x: number, y: number, v: number) => g.ev.push({ e: 'j', x: Math.round(x), y: Math.round(y), v: Math.round(v) });
/** Ce que la présence de la bibliothécaire ajoute à toute l'expérience */
export const lectrice = (g: Game): number => { let b = 0; for (const p of g.players) for (const h of p.heroes) if (h.id === 'bibliothecaire') b = Math.max(b, LECTRICE + PAR_LORGNON * (h.pa.lorgnon ?? 0)); return b; };
/** Le héros est intouchable, ou rend le coup. Vrai : il n'a rien senti. */
export function pare(g: Game, pi: number, h: Hero, killer: string): boolean {
  if ((h.feint ?? 0) > 0) { fx(g, 'pare', h.x, h.y, pi); return true; } if (!((h.rip ?? 0) > 0)) return false;
  let t: Mob | null = null, b = 1e12; for (const m of g.mobs) if (m.hp > 0 && m.born <= 0) { const q = d2(m, h) * (m.k === killer ? 1 : 9); if (q < b && q < 430 * 430) { b = q; t = m; } }
  h.ripN = (h.ripN ?? 1) - 1; if (h.ripN <= 0) h.rip = 0; const hi = g.players[pi].heroes.indexOf(h);
  if (t) { g.ev.push({ e: 'x', k: 'riposte', x: Math.round(t.x), y: Math.round(t.y), p: pi }); fige(g, t, 1); hurtMob(g, t, h.ripD ?? 50, pi, { crit: true, h: hi, kx: t.x - h.x, ky: t.y - h.y, k: 200 }); h.face = t.x > h.x ? 1 : -1; h.swing = .2; h.sx = (t.x - h.x) / (dist(t, h) || 1); h.sy = (t.y - h.y) / (dist(t, h) || 1); } else fx(g, 'pare', h.x, h.y, pi);
  return true;
}
/** Une étape des états de ces héros. Vrai : il fait le mort, il ne bouge pas. */
export function etats(g: Game, pi: number, hi: number, h: Hero, p: Party): boolean {
  if ((h.renv ?? 0) > 0) h.renv! -= DT; if ((h.rip ?? 0) > 0) h.rip! -= DT; if ((h.duelT ?? 0) > 0) { h.duelT! -= DT; if (h.duelT! <= 0) h.duel = undefined; } if ((h.tiede ?? 0) > 0) h.tiede! -= DT;
  if ((h.surch ?? 0) > 0) { h.surch! -= DT; h.atk = Math.max(h.atk, .05); }
  if (h.id === 'automate' && !h.tgt) h.chauf = Math.max(0, (h.chauf ?? 0) - .3 * DT);
  if (h.id === 'bibliothecaire' && (p.xpb ?? 0) >= 1 && Math.floor(g.t / 1.2) !== Math.floor((g.t - DT) / 1.2)) { const v = Math.floor(p.xpb!); p.xpb! -= v; jaune(g, h.x, h.y - 6, v); }
  if (!((h.feint ?? 0) > 0)) return false; h.feint! -= DT; h.tgt = 0; if (h.feint! > 0) return true;
  fx(g, 'surprise', h.x, h.y, pi); for (const m of mobsIn(g, h.x, h.y, h.feintR ?? 110)) { hurtMob(g, m, h.feintD ?? 30, pi, { h: hi, kx: m.x - h.x, ky: m.y - h.y, k: 340 }); fige(g, m, .5); } return false;
}
/** Tir de l'automate : un rayon qui chauffe, de plus en plus fort sur la même cible */
export function laser(g: Game, pi: number, hi: number, h: Hero, t: Mob, dmg: number, crit: boolean): void {
  if ((h.surch ?? 0) > 0) return; if (h.cib !== t.id) { h.chauf = (h.chauf ?? 0) * .5; h.cib = t.id; } const q = h.chauf ?? 0;
  g.ev.push({ e: 'l', x: Math.round(h.x + h.sx * 14), y: Math.round(h.y - 30), x2: Math.round(t.x), y2: Math.round(t.y - 14), c: Math.round(q * 100) }); hurtMob(g, t, dmg * (1 + 1.5 * q), pi, { crit, h: hi, fin: true });
  h.chauf = Math.min(1, q + CHAUFFE / (1 + .12 * (h.pa.cheminee ?? 0))); if (h.ult) { let u: Mob | null = null, b = (HEROES.automate.portee * (1 + h.m.portee) + 20) ** 2; for (const m of g.mobs) if (m !== t && m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible) { const e = d2(m, h); if (e < b) { b = e; u = m; } } if (u) { g.ev.push({ e: 'l', x: Math.round(h.x - h.sx * 6), y: Math.round(h.y - 38), x2: Math.round(u.x), y2: Math.round(u.y - 14), c: Math.round(q * 100) }); hurtMob(g, u, dmg * .7 * (1 + 1.5 * q), pi, { crit, h: hi, fin: true }); } }
  if (h.chauf >= 1 && !h.leg && !((h.tiede ?? 0) > 0)) { h.chauf = 0; h.surch = SURCHAUFFE; fx(g, 'surchauffe', h.x, h.y, pi); }
}
