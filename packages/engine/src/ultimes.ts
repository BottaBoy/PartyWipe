// Ce que changent les objets légendaires et les formes ultimes. Les textes sont dans legendes.ts.
import { MOBS, type HeroId, type SkillId } from './data';
import { DT, d2, densest, dist, drop, effet, fige, healHero, hurtMob, inLine, mobsIn, refresh, zone, type Game, type Hero, type Minion, type Mob, type Party, type SkillState, type Zone } from './game';
import { amisDe, montre, photo } from './ensemble';
import { age } from './events';
import { PAS_LUI_R, POULS_R } from './renfort';
import { PAS_LUI_C, POULS_C } from './cour';
import { POULS_O } from './ombeline';
import { PAS_LUI_B, POULS_B } from './bande';
import { rand } from './rng';

const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const vieillit = (g: Game) => 1 + age(g) / 400;
const F = (h: Hero) => (1 + h.m.force * .7) * (h.bless > 0 ? 1.25 : 1);
const NIV = (h: Hero, id: SkillId) => h.sk.find((s) => s.id === id)?.lvl ?? 1;
/** Bonus communs à toutes les formes ultimes */
export const ULT_PV = .25, ULT_FORCE = .2;

// ---------- formes ultimes
/** Une attaque arrive au niveau 5 : le héros se transforme, retrouve toute sa vie et fait le vide autour de lui */
export function ultime(g: Game, pi: number, h: Hero): void {
  if (h.ult) return; h.ult = true; h.ultT = 2; refresh(g.players[pi]); if (h.dead <= 0) h.hp = h.max; g.ev.push({ e: 'ult', p: pi, h: g.players[pi].heroes.indexOf(h), x: Math.round(h.x), y: Math.round(h.y) });
  for (const m of mobsIn(g, h.x, h.y, 190)) { if (!MOBS[m.k].boss && !MOBS[m.k].solide) { const l = dist(m, h) || 1; m.kx += (m.x - h.x) / l * 330; m.ky += (m.y - h.y) / l * 330; } fige(g, m, .7); }
}
interface C { g: Game; pi: number; hi: number; h: Hero; p: Party; /** Force du moment, avec l'âge de la partie */ v: number; pres: Mob[] }
/** Quelque chose tombe du ciel : la zone frappe à la fin de la chute */
const tombe = (c: C, m: { x: number; y: number }, r: number, dmg: number): boolean => { zone(c.g, { k: 'ult', x: m.x, y: m.y, r, dur: .62, dmg: dmg * c.v, p: c.pi, h: c.hi }); fx(c.g, `u-${c.h.id}`, m.x, m.y, r); return true; };
const onde = (c: C, r: number, dmg: number, k: number): void => { for (const m of mobsIn(c.g, c.h.x, c.h.y, r)) hurtMob(c.g, m, dmg * c.v, c.pi, { h: c.hi, kx: m.x - c.h.x, ky: m.y - c.h.y, k }); fx(c.g, `u-${c.h.id}`, c.h.x, c.h.y, r); };
/** Ce que fait chaque forme, toutes les tant de secondes, s'il y a du monde. Faux : elle attend encore un peu. */
const POULS: Partial<Record<HeroId, [number, (c: C) => boolean]>> = {
  chevalier: [6, (c) => { for (const o of amisDe(c.g, c.p, c.h)) { o.sh = Math.max(o.sh, 20 + o.max * .12); o.shT = 4; } fx(c.g, 'u-chevalier', c.p.x, c.p.y, 120); return true; }],
  mage: [4, (c) => { const m = densest(c.g, c.h, 300, 90); return !!m && tombe(c, m, 92, 62); }],
  pretre: [4, (c) => { let n = 0; for (const o of amisDe(c.g, c.p, c.h)) if (o.hp < o.max) { healHero(c.g, o, o.max * .06 * (1 + c.h.m.soin), false, c.h); n++; } if (n) fx(c.g, 'u-pretre', c.h.x, c.h.y, 150); return n > 0; }],
  demoniste: [3, (c) => { const g = c.g, h = c.h; g.minions.push({ id: g.next++, p: c.pi, h: c.hi, k: 'diablotin', x: h.x, y: h.y + 10, hp: 60, max: 60, ttl: 3.4, atk: 0, dmg: 46 * c.v, face: 1, swing: 0, boom: 74 } as Minion); return true; }],
  paladine: [4, (c) => { const m = mobsIn(c.g, c.h.x, c.h.y, 290).filter((q) => !MOBS[q.k].invincible && !q.dort).sort((a, b) => b.hp - a.hp)[0]; return !!m && tombe(c, m, 78, 74); }],
  druide: [5, (c) => { for (const m of mobsIn(c.g, c.h.x, c.h.y, 170)) { hurtMob(c.g, m, 12 * c.v, c.pi, { h: c.hi }); fige(c.g, m, 1.1); } for (const o of amisDe(c.g, c.p, c.h)) healHero(c.g, o, o.max * .05 * (1 + c.h.m.soin), false, c.h); fx(c.g, 'u-druide', c.h.x, c.h.y, 170); return true; }],
  barde: [3, (c) => { onde(c, 165, 17, 260); return true; }],
  canin: [5, (c) => { for (const m of mobsIn(c.g, c.h.x, c.h.y, 180)) { const d = MOBS[m.k]; if (d.boss || d.solide || d.semi || !d.vitesse) { fige(c.g, m, 1.2); m.vuln = Math.max(m.vuln, 2.5); } else m.peur = Math.max(m.peur ?? 0, 1.6); } onde(c, 180, 16, 0); return true; }],
  cuisiniere: [9, (c) => { if (c.g.picks.filter((q) => q.k === 'dinde').length < 4) drop(c.g, 'dinde', c.h.x + 30, c.h.y + 20, 1); for (const o of amisDe(c.g, c.p, c.h)) { o.sh = Math.max(o.sh, 14 + o.max * .08); o.shT = 4; } fx(c.g, 'u-cuisiniere', c.h.x, c.h.y, 120); return true; }],
  bibliothecaire: [4, (c) => { const m = densest(c.g, c.h, 290, 80); return !!m && tombe(c, m, 84, 58); }],
};
/** Une étape d'une forme ultime, et de ce que portent ceux qui ont leur objet légendaire */
export function pouls(g: Game, pi: number, hi: number, h: Hero, p: Party): void {
  if (h.leg && h.id === 'barde' && h.refrain) { for (const o of amisDe(g, p, h)) o.haste = Math.max(o.haste, .5); p.elan = Math.max(p.elan ?? 0, .5); }
  if (!h.ult) return; h.ultT = (h.ultT ?? 0) - DT; if (h.ultT > 0) return; const q = POULS[h.id] ?? POULS_R[h.id] ?? POULS_C[h.id] ?? POULS_O[h.id] ?? POULS_B[h.id]; if (!q) { h.ultT = 9; return; }
  const pres = mobsIn(g, h.x, h.y, 320), avant = photo(g), fait = pres.length && q[1]({ g, pi, hi, h, p, v: F(h) * vieillit(g), pres }); h.ultT = fait ? q[0] : .4; if (fait) montre(g, pi, hi, avant);
}
/** Le mime ne refait pas ce qui le déplacerait, ni ce qui prendrait la place d'un allié posé */
const PAS_LUI: SkillId[] = ['ours', 'duel', 'riposte', 'faitlemort', 'dos', 'releve', 'demon', 'tourelle', 'imitation', 'charge', 'saut', 'rapporte', 'bis', 'mur', 'correction', 'purge'];
/** Après une attaque active : la voleuse recommence, le mime imite */
export function apres(g: Game, pi: number, h: Hero, s: SkillState, tues: number): void {
  if (h.leg && s.id === 'dos' && h.kills > tues) s.cd = .4; if (h.leg && s.id === 'ritournelle') h.refrain = true;
  const p = g.players[pi], j = p.heroes.findIndex((o) => o.id === 'mime' && o.ult && o.dead <= 0 && o !== h); if (j >= 0 && !PAS_LUI.includes(s.id) && !PAS_LUI_R.includes(s.id) && !PAS_LUI_C.includes(s.id) && !PAS_LUI_B.includes(s.id)) { effet(g, pi, j, { id: s.id, lvl: Math.max(1, s.lvl - 2) }, false, .4); fx(g, 'u-mime', p.heroes[j].x, p.heroes[j].y, pi); }
}

// ---------- objets légendaires
/** Un ennemi tombe : ce que ça déclenche. hi : le héros qui l'a vaincu. */
export function tombeLegende(g: Game, m: Mob, pi: number, hi?: number): void {
  const p = g.players[pi], h = hi !== undefined ? p?.heroes[hi] : undefined;
  if (h?.leg && h.id === 'mage' && !m.small && g.zones.filter((z) => z.k === 'ult').length < 9) zone(g, { k: 'ult', x: m.x, y: m.y, r: 60, dur: .16, dmg: (15 + 6 * NIV(h, 'feu')) * F(h) * vieillit(g) * .7, p: pi, h: hi, w: 1 });
  if (h?.leg && h.id === 'druide' && (h.ours ?? 0) > 0) h.ours = Math.min(12, h.ours! + .45);
  for (const z of g.zones) if (z.k === 'marmite' && g.players[z.p]?.heroes[z.h]?.leg && dist(z, m) < z.r + 20 && rand(g) < .33 && g.picks.filter((q) => q.k === 'dinde').length < 5) { drop(g, 'dinde', m.x, m.y, 1); fx(g, 'roti', m.x, m.y); break; }
  const roi = p?.heroes.findIndex((o) => o.id === 'necro' && o.ult && o.dead <= 0) ?? -1;
  if (roi >= 0 && !MOBS[m.k].boss && !m.small && rand(g) < .2 && g.minions.filter((q) => q.p === pi && !q.hero && !q.k && !q.geant).length < 9) { const o = p.heroes[roi], v = (90 + 20 * NIV(o, 'releve')) * vieillit(g) * (1 + o.m.invoc); g.minions.push({ id: g.next++, p: pi, h: roi, x: m.x, y: m.y, hp: v, max: v, ttl: 15, atk: .5, dmg: 24 * F(o) * (1 + o.m.invoc), face: 1, swing: 0 }); fx(g, 'os', m.x, m.y, pi); }
}
/** Le samovar déborde : le soin ébouillante l'ennemi le plus proche de celui qu'on soigne */
export function deborde(g: Game, o: Hero, n: number, par: Hero): void {
  let t: Mob | null = null, b = 170 * 170; for (const m of g.mobs) if (m.hp > 0 && m.born <= 0 && !m.dort) { const e = d2(m, o); if (e < b) { b = e; t = m; } } if (!t) return;
  const pi = g.players.findIndex((p) => p.heroes.includes(par)); hurtMob(g, t, n * 1.1 + 6, pi, { h: g.players[pi].heroes.indexOf(par) }); t.slow = Math.max(t.slow, .8); fx(g, 'samovar', t.x, t.y, pi);
}
/** Gérard : un seul squelette, énorme. Le rappeler le remet sur pied, plus fort. */
export function gerard(g: Game, pi: number, hi: number, h: Hero, L: number, K: number): void {
  const I = 1 + (h.m.invoc ?? 0), mx = (46 + 24 * L) * K * I * vieillit(g) * (3.2 + .4 * L), dmg = (10 + 6 * L) * F(h) * K * I * 2.1; g.minions = g.minions.filter((q) => q.p !== pi || q.h !== hi || q.hero || q.k || q.geant);
  const q = g.minions.find((o) => o.geant && o.p === pi && o.h === hi); if (q) { q.max = Math.max(q.max, mx); q.hp = q.max; q.dmg = Math.max(q.dmg, dmg); fx(g, 'os', q.x, q.y, pi); return; }
  g.minions.push({ id: g.next++, p: pi, h: hi, x: h.x + 34, y: h.y + 14, hp: mx, max: mx, ttl: 1e6, atk: .5, dmg, face: 1, swing: 0, geant: true }); fx(g, 'gerard', h.x + 34, h.y + 14, pi);
}
/** La boîte du mime : quatre murs autour de l'équipe, et les monstres dehors */
export function boite(g: Game, pi: number, hi: number, p: Party, dur: number, dmg: number): void {
  const R = 104; g.zones = g.zones.filter((z) => z.k !== 'mur' || z.p !== pi || z.h !== hi);
  for (const m of g.mobs) { const d = MOBS[m.k], dx = m.x - p.x, dy = m.y - p.y; if (m.hp <= 0 || m.born > 0 || m.dort || d.boss || d.invincible || Math.max(Math.abs(dx), Math.abs(dy)) > R + d.r) continue; hurtMob(g, m, dmg, pi, { h: hi }); if (m.hp <= 0) continue; if (Math.abs(dx) > Math.abs(dy)) m.x = p.x + Math.sign(dx || 1) * (R + d.r + 12); else m.y = p.y + Math.sign(dy || 1) * (R + d.r + 12); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; zone(g, { k: 'mur', x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, r: R, w: R, a, dur, p: pi, h: hi }); }
}
/** Zones de ce fichier : ce qui tombe du ciel, les explosions de l'allumette, le cheval du chevalier. Vrai : c'était l'une d'elles. */
export function zoneUltime(g: Game, z: Zone): boolean {
  if (z.k === 'ult') { if (z.t >= z.dur) { for (const m of mobsIn(g, z.x, z.y, z.r)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - z.x, ky: m.y - z.y, k: z.w ? 50 : 150 }); if (!z.w) fige(g, m, .4); } g.ev.push({ e: 'boom', k: z.w || g.players[z.p]?.heroes[z.h]?.id === 'mage' ? 'feu' : 'choc', x: Math.round(z.x), y: Math.round(z.y), r: z.r }); } return true; }
  if (z.k !== 'cheval') return false; const p = g.players[z.p]; if (!p) { z.t = z.dur; return true; } z.x = p.x; z.y = p.y; z.a += 4.4 * DT; z.next -= DT; if (z.next > 0) return true; z.next += z.every; const x = z.x + Math.cos(z.a) * z.r, y = z.y + Math.sin(z.a) * z.r * .72;
  for (const m of mobsIn(g, x, y, 40)) { hurtMob(g, m, z.dmg, z.p, { h: z.h, kx: m.x - p.x, ky: m.y - p.y, k: 240 }); fige(g, m, .35); } return true;
}
/** Un coup sur trois du duelliste ultime transperce toute une ligne */
export function transperce(g: Game, pi: number, hi: number, h: Hero, dmg: number): void { h.ultN = (h.ultN ?? 0) + 1; if (h.ultN % 3) return; for (const m of [...g.mobs]) if (m.hp > 0 && m.born <= 0 && inLine(m, h.x, h.y, h.sx, h.sy, 250 + MOBS[m.k].r, 24 + MOBS[m.k].r * .6)) hurtMob(g, m, dmg * 1.3, pi, { crit: true, h: hi, kx: h.sx, ky: h.sy, k: 90 }); g.ev.push({ e: 'l', x: Math.round(h.x + h.sx * 20), y: Math.round(h.y - 22), x2: Math.round(h.x + h.sx * 250), y2: Math.round(h.y - 22 + h.sy * 250), c: -1 }); }
