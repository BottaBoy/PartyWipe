// Le trône givré : les pics de glace qui tombent du ciel, trois pylônes, et Arthrose, le Roi Lichen, assis sur son trône jusqu'à ce qu'on le dérange. Tant qu'un pylône est debout, on ne peut pas.
import { ALLURE, MOBS, type MobId } from './data';
import { DT, addMob, dist, drop, givesLevels, hurtHero, inLine, ouvreCoffre, rollItem, spawnPos, strike, vieDe, worldOf, zone, type Game, type Hero, type Mob, type Zone } from './game';
import { age, annonce, arene, chose, fermeArene, find, fx, nearest, offre, pluie, say, tenu, up, type Arene } from './events';
import { coupsA } from './courbe';
import { compte } from './contrats';
import { disent } from './repliques';
import { ABRI } from './meteo';
import { regionDe } from './regions';
import { SIZE } from './map';
import { between, pick, rand, type Seeded } from './rng';

/** Le combat : rayon de l'arène, et ce qu'il en reste à la fin */
export const ARENE_ROI = 430, ARENE_FIN = 305;
/** Sans pylône, il se lève tout seul à cette heure-là (en secondes, donjons et arènes compris) ; avant, il faut rester près de lui */
export const LEVE = 600, REVEIL = 3, PRES_ROI = 165;
const PREVIENT = 20;
/** Trois pylônes gardent son sommeil. À cette distance, ils se défendent. Le dernier tombé, le roi laisse au moins ce répit avant de se lever tout seul. */
export const PYLONES = 3, PRES_PYLONE = 430, REPIT = 45;
/** ph : 0 assis, 1 le combat, 2 battu. vu : on l'a présenté. dit : il a prévenu qu'il se levait. bas : l'arène a rétréci. pil : pylônes encore debout. mot : on a parlé d'eux. leve : l'heure où il se lève tout seul */
export interface Roi { ph: 0 | 1 | 2; vu: boolean; dit: boolean; bas: boolean; pil?: number; mot?: boolean; leve?: number }
const etat = (g: Game): Roi => (g.roi ??= { ph: 0, vu: false, dit: false, bas: false });
/** Assis sur son trône, rien ne le touche */
export const assis = (m: Mob): boolean => m.st === 'assis';

// ---------- pics, bandes et lichen
/** Un pic de glace tombe là, après `dur` secondes */
export const pic = (g: Game, x: number, y: number, r: number, dur: number, dmg: number, mob = 0): void => zone(g, { k: 'pic', x, y, r, dur, dmg, foe: true, mob });
/** Un pic sur chaque équipe, puis d'autres autour */
export const averse = (g: Game, m: Mob, n: number, r: number, dur: number, k: number): void => { for (const p of up(g)) for (let i = 0; i < n; i++) { const a = rand(g) * 6.283, q = i ? between(g, 64, 205) : 0; pic(g, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, r, dur + i * .14, m.dmg * k, m.id); } };
/** Les zones du trône : celles-ci éclatent toutes seules. Vrai : c'est fait. */
export function zoneTrone(g: Game, z: Zone): boolean {
  if (z.k !== 'pic' && z.k !== 'anneau' && z.k !== 'rang' && z.k !== 'lichen') return false;
  const tueur = g.mobs.find((m) => m.id === z.mob)?.k ?? 'pic', touche = (f: (h: Hero) => boolean, gel = 0) => g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead <= 0 && f(h)) { hurtHero(g, i, h, z.dmg, tueur); if (gel) p.gel = Math.max(p.gel ?? 0, gel); } }));
  if (z.k === 'lichen') { // il pousse, puis il reste
    z.r = z.w + (z.a - z.w) * Math.min(1, z.t / 3); z.next -= DT; if (z.next <= 0) { z.next = z.every; touche((h) => dist(h, z) < z.r); } return true;
  }
  if (z.t < z.dur) return true;
  if (z.k === 'pic') { touche((h) => dist(h, z) < z.r + 6, .5); g.ev.push({ e: 'boom', k: 'pic', x: Math.round(z.x), y: Math.round(z.y), r: z.r }); }
  else if (z.k === 'anneau') { touche((h) => Math.abs(dist(h, z) - z.r) < z.w + 5, .5); g.ev.push({ e: 'x', k: 'anneau', x: Math.round(z.x), y: Math.round(z.y), p: Math.round(z.r) }); }
  else { const c = Math.cos(z.a), s = Math.sin(z.a); touche((h) => inLine(h, z.x, z.y, c, s, z.r, z.w + 5), .5); g.ev.push({ e: 'boom', k: 'rang', x: Math.round(z.x + c * z.r / 2), y: Math.round(z.y + s * z.r / 2), r: 30 }); }
  return true;
}

// ---------- le temps qu'il fait au trône
/** Pendant une chute de pics : un nouveau pic par équipe à ce rythme, en secondes */
const RYTHME = .5;
export function pluiePics(g: Game, abri: (p: { x: number; y: number }) => boolean, force: (p: { dehors?: number }) => number = () => 0): void {
  const t = g.meteo!; if (Math.floor(t.t / RYTHME) === Math.floor((t.t + DT) / RYTHME)) return;
  // plus on reste loin d'un feu, plus il en tombe, et plus ils font mal
  for (const p of up(g)) { if (abri(p)) continue; const f = force(p); for (let i = 0; i < 1 + Math.round(f * 2); i++) { const a = rand(g) * 6.283, l = rand(g) < .3 ? 0 : between(g, 40, 190), x = p.x + Math.cos(a) * l + p.ix * 90, y = p.y + Math.sin(a) * l + p.iy * 90; if (!abri({ x, y })) pic(g, x, y, 50, 1.25, 15 * (1 + .5 * f) * coupsA(age(g) / 60)); } }
}

// ---------- les pylônes
/** Où ils sont plantés : un par côté de la carte, loin du trône, entre eux et des feux où l'on s'abrite, toujours au même endroit pour une même graine */
export function pylones(seed: number): { x: number; y: number }[] {
  const w = worldOf(seed), s: Seeded = { rs: (seed ^ 0x5f3a91) | 0 }, c = SIZE / 2, t = w.places[1], a0 = Math.atan2(t.y - c, t.x - c), l: { x: number; y: number }[] = [];
  for (let i = 0; i < PYLONES; i++) {
    let best = { x: c, y: c }, bs = -1e9;
    for (let j = 0; j < 160; j++) {
      const a = a0 + (i + .5) / PYLONES * 6.283 + between(s, -.46, .46), r = between(s, 980, 1500), x = Math.round(c + Math.cos(a) * r), y = Math.round(c + Math.sin(a) * r); if (x < 330 || y < 330 || x > SIZE - 330 || y > SIZE - 330) continue;
      let n = -j * .004 - (dist(t, { x, y }) < 760 ? 10 : 0); for (const q of w.places) { const d = dist(q, { x, y }); if (d < 210) n -= 15; else if (q.k === 'feu' && d < PRES_PYLONE + ABRI) n -= 1 + (PRES_PYLONE + ABRI - d) / 100; } for (const q of w.rocks) { const d = dist(q, { x, y }); if (d < q.r + 62) n -= 4; else if (d < q.r + 130) n -= .5; }
      if (n > bs) { bs = n; best = { x, y }; }
    }
    l.push(best);
  }
  return l;
}
const debouts = (g: Game) => (g.choses ?? []).filter((q) => q.k === 'pilone' && !q.st);
/** Un pylône, à chaque pas : il ne bouge pas, mais il n'aime pas qu'on s'appuie dessus. Deux averses de pics, puis des anneaux ; et des goules à chaque tiers de vie perdu. */
export function pilone(g: Game, m: Mob): boolean {
  const q = g.choses?.find((o) => o.id === m.tb); if (q) { m.x = q.x; m.y = q.y; } const l = up(g).filter((p) => dist(p, m) < PRES_PYLONE); m.stT -= DT; if (!l.length) { m.stT = Math.max(m.stT, 1); return true; }
  const perdus = 2 - Math.floor(m.hp / m.max * 3 - 1e-6); if (perdus > (m.ph ?? 0)) { m.ph = perdus; const n = 3 + l.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(g) * .5, o = addMob(g, 'goule', m.x + Math.cos(a) * 92, m.y + Math.sin(a) * 70); o.born = .7; fx(g, 'terre', o.x, o.y); } fx(g, 'leves', m.x, m.y); }
  if (m.stT > 0) return true; const i = m.n++; m.stT = 3.3; m.swing = .3; m.ax = 0; m.ay = 0; fx(g, 'pilonetire', m.x, m.y);
  if (i % 3 === 2) for (const r of [120, 255]) zone(g, { k: 'anneau', x: m.x, y: m.y, r, w: 30, dur: 1.55, dmg: m.dmg, foe: true, mob: m.id });
  else for (const p of l) for (let j = 0; j < 3; j++) { const a = rand(g) * 6.283, d = j ? between(g, 70, 190) : 0; pic(g, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 52, 1.35 + j * .15, m.dmg, m.id); }
  return true;
}
/** Un de moins. Le roi le sent. */
export function piloneCasse(g: Game, m: Mob): void {
  const q = g.choses?.find((o) => o.id === m.tb), R = etat(g), min = age(g) / 60; if (q) { q.st = 1; q.pr = 0; } R.pil = debouts(g).length; g.zones = g.zones.filter((z) => z.mob !== m.id);
  fx(g, 'pilonecasse', m.x, m.y); pluie(g, m.x, m.y + 26, 14, 3 + Math.round(min * .9), 4 + Math.round(min), 90); drop(g, 'dinde', m.x, m.y + 46, 1); for (const p of g.players) givesLevels(g, p, 1);
  if (R.pil) annonce(g, 'pilone', R.pil > 1 ? 'Encore deux. Sur son trône, le roi a remué une oreille.' : 'Encore un. Sur son trône, le roi a changé de côté.');
  else { R.leve = Math.max(LEVE, g.t + REPIT); R.vu = true; annonce(g, 'pilonefin', 'Plus rien ne garde le roi. Restez trois secondes à côté de lui, ou attendez qu’il se lève. Il sera de mauvaise humeur dans les deux cas.'); }
}

// ---------- le roi, avant le combat
/** À chaque pas, dehors : il est sur son trône. Les pylônes tombés, on le réveille, ou il se lève tout seul. */
export function roiStep(g: Game): void {
  if (regionDe(g.seed) !== 'trone') return; const R = etat(g); if (R.ph) return;
  const c = worldOf(g.seed).places[1], t = find(g, 'roi') ?? chose(g, 'roi', c.x, c.y + 30), n = up(g).filter((p) => dist(p, c) < PRES_ROI).length;
  if (R.pil === undefined) { for (const q of pylones(g.seed)) chose(g, 'pilone', q.x, q.y, { pr: 1 }); R.pil = PYLONES; }
  const l = debouts(g), vu = !R.vu && up(g).some((p) => dist(p, c) < 430);
  for (const q of l) { // leur vie suit l'heure qu'il est, à la même proportion
    let m = g.mobs.find((o) => o.k === 'pilone' && o.tb === q.id); const v = vieDe(g, 'pilone'); if (!m) { m = addMob(g, 'pilone', q.x, q.y); m.tb = q.id; m.fixe = true; m.born = 0; m.stT = 1; m.hp = m.max * q.pr; m.ph = 2 - Math.floor(q.pr * 3 - 1e-6); }
    q.pr = m.hp / m.max; m.max = v; m.hp = v * q.pr;
  }
  if (l.length) { // il dort, et personne n'y peut rien
    t.st = -1; t.pr = 0; if (!R.mot && g.t > 7) { R.mot = true; annonce(g, 'pilones', 'Tant qu’ils sont debout, le roi dort, et personne ne peut le réveiller. Brisez-les tous les trois.'); }
    if (vu) { R.vu = true; annonce(g, 'roivu', `Rien à faire, il dort trop bien. ${l.length > 1 ? `${l.length === 2 ? 'Deux' : 'Trois'} pylônes gardent` : 'Un pylône garde'} encore son sommeil.`); } return;
  }
  const leve = R.leve ?? LEVE; if (vu) { R.vu = true; annonce(g, 'roivu', 'Restez trois secondes à côté pour le réveiller. Rien ne presse. Enfin, jusqu’à 10 minutes.'); }
  if (!R.dit && g.t >= leve - PREVIENT) { R.dit = true; annonce(g, 'roileve', 'Il se lève dans 20 secondes, et il vous fait venir. On entend déjà ses genoux.'); }
  t.pr = Math.max(0, Math.min(1, t.pr + (n ? DT / REVEIL : -DT / 2))); t.st = n; if (t.pr < 1 && g.t < leve) return;
  if (t.pr >= 1) tenu(g, t); combat(g);
}
/** Le combat commence : tout le monde dans l'arène, autour du trône */
export function combat(g: Game): void {
  if (g.lieu || g.over) return; const R = etat(g), c = worldOf(g.seed).places[1]; R.ph = 1; R.bas = false; R.pil = 0; g.choses = (g.choses ?? []).filter((q) => q.k !== 'roi' && (q.k !== 'pilone' || q.st)); g.mobs = g.mobs.filter((m) => m.k !== 'pilone');
  arene(g, { x: c.x, y: c.y }, 'lichen', ARENE_ROI);
}
const trone = (g: Game): { x: number; y: number } => { const c = worldOf(g.seed).places[1]; return { x: c.x, y: c.y + 30 }; };
/** L'arène du roi, à chaque pas */
export function areneRoi(g: Game, L: Arene): void {
  if (L.ph === 0 && L.t > 2.4) { const t = trone(g), m = addMob(g, 'lichen', t.x, t.y); m.born = 1.2; m.stT = 3.9; m.ph = 1; L.mob = m.id; L.ph = 1; annonce(g, 'roi', 'Personne ne s’assoit sur ce trône. Lui-même a du mal.'); disent(g, 'boss'); fx(g, 'givre', m.x, m.y); }
  else if (L.ph === 1 && !g.mobs.some((m) => m.id === L.mob && m.hp > 0)) { L.ph = 2; L.t = 0; for (const m of g.mobs) { m.hp = 0; fx(g, 'pouf', m.x, m.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0); }
  else if (L.ph === 2 && L.t > 2.6) fermeArene(g, L);
  if (g.roi?.bas && L.r > ARENE_FIN) L.r = Math.max(ARENE_FIN, L.r - 22 * DT); // le bord s'effondre
}

// ---------- ses coups
interface Coup { dur: number; repos: number; mots: string[]; /** Après ce coup, son genou se bloque */ genou?: boolean; vise: (g: Game, m: Mob, c: number, s: number, t: Hero) => void; frappe?: (g: Game, m: Mob) => void }
const PORTEE = 278, OUVRE = .66;
const herse = (g: Game, m: Mob): void => { // une rangée après l'autre, avec un trou qui se déplace
  const L = g.lieu; if (L?.k !== 'arene') return; const v = rand(g) < .5, inv = rand(g) < .5 ? 1 : -1, n = Math.ceil(2 * L.r / 92); let trou = between(g, -90, 90);
  for (let i = 0; i < n; i++) {
    const d = (-L.r + 46 + i * 92) * inv, demi = Math.sqrt(Math.max(0, L.r ** 2 - d ** 2)), a = v ? Math.PI / 2 : 0, dur = 1.35 + i * .34; trou = Math.max(-demi * .6, Math.min(demi * .6, trou + between(g, -95, 95)));
    for (const [de, a2] of [[-demi, trou - 105], [trou + 105, demi]]) if (a2 - de > 30) zone(g, { k: 'rang', x: v ? L.x + d : L.x + de, y: v ? L.y + de : L.y + d, r: a2 - de, w: 30, a, dur, dmg: m.dmg * 1.05, foe: true, mob: m.id });
  }
};
const prison = (g: Game, m: Mob): void => {
  for (const p of up(g)) { const l = p.heroes.map((h, i) => [h, i] as const).filter(([h]) => h.dead <= 0 && h.dash <= 0); if (l.length < 2 || g.mobs.some((q) => q.k === 'bloc' && q.hp > 0 && q.cap?.[0] === g.players.indexOf(p))) continue; const [h, i] = pick(g, l), b = addMob(g, 'bloc', h.x, h.y); b.cap = [g.players.indexOf(p), i]; b.stT = 9; b.atk = 1; b.born = 0; b.dmg = m.dmg * .2; fx(g, 'gele', h.x, h.y, g.players.indexOf(p)); }
};
const releve = (g: Game, m: Mob): void => {
  const n = 2 + g.players.length + (m.ph ?? 1), max = 11 + g.players.length * 3; for (let i = 0; i < n && g.mobs.filter((q) => q.hp > 0 && q.k !== 'bloc').length < max; i++) { const a = i / n * 6.283 + rand(g) * .4, q = addMob(g, i % 3 === 2 ? 'goule' : 'squelette', m.x + Math.cos(a) * 104, m.y + Math.sin(a) * 78); q.fixe = true; q.born = .8; fx(g, 'terre', q.x, q.y); }
  fx(g, 'leves', m.x, m.y);
};
export const COUPS_ROI: Record<string, Coup> = {
  taille: { dur: 1, repos: 1.9, mots: ['Goûtez Froid-de-Canard !', 'Attention, ça coupe. Et ça enrhume.', 'Coin. Pardon, c’est l’épée.'], vise: (g, m, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'cone', x: m.x, y: m.y, r: PORTEE, w: OUVRE, a: Math.atan2(s, c), dur: 1, foe: true, mob: m.id }); }, frappe: (g, m) => {
    const a = Math.atan2(m.ay, m.ax); strike(g, m, (h) => { let e = Math.atan2(h.y - m.y, h.x - m.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); return dist(h, m) < PORTEE + 6 && Math.abs(e) < OUVRE + .02; }, m.dmg * 1.45); fx(g, 'canard', m.x + m.ax * 160, m.y + m.ay * 160, Math.round((a + 7) * 100)); g.ev.push({ e: 'boom', k: 'rhume', x: Math.round(m.x + m.ax * 150), y: Math.round(m.y + m.ay * 150), r: 112 }); for (let i = 1; i < 4; i++) zone(g, { k: 'givre', x: m.x + m.ax * 76 * i, y: m.y + m.ay * 76 * i, r: 28 + i * 10, dur: 3.2, every: .5, dmg: m.dmg * .16, foe: true, mob: m.id }); } },
  pics: { dur: 0, repos: 2.1, mots: ['Il va falloir refaire le plafond.', 'Regardez en l’air. Non, trop tard.', 'C’est du stalactite de saison.'], vise: (g, m) => averse(g, m, (m.ph ?? 1) > 2 ? 7 : 5, 55, 1.35, 1.05) },
  releve: { dur: 0, repos: 2.4, mots: ['Debout, là-dedans !', 'Levez-vous. Moi, je ne peux pas.', 'J’ai du personnel. Il est maigre.'], vise: releve },
  glissade: { dur: 1, repos: .6, genou: true, mots: ['Poussez-vous, ça glisse !', 'Je n’ai plus de freins !'], vise: (g, m, c, s) => { m.ax = c; m.ay = s; zone(g, { k: 'ligne', x: m.x, y: m.y, r: 430, w: 50, a: Math.atan2(s, c), dur: 1, foe: true, mob: m.id }); } },
  lichen: { dur: 0, repos: 2.2, mots: ['Ça pousse tout seul. C’est le principe.', 'Ne marchez pas sur mon lichen.', 'Un peu de verdure.'], vise: (g, m) => { for (const p of up(g)) for (let i = 0; i < 2; i++) { const a = rand(g) * 6.283, q = i ? between(g, 120, 190) : 0; zone(g, { k: 'lichen', x: Math.round(p.x + Math.cos(a) * q), y: Math.round(p.y + Math.sin(a) * q), r: 34, w: 34, a: 112, dur: 9, every: .5, dmg: m.dmg * .3, foe: true, mob: m.id }); } } },
  prison: { dur: 0, repos: 2, mots: ['Vous, vous restez là.', 'Un glaçon, pour la route ?', 'Restez frais.'], vise: prison },
  herse: { dur: 0, repos: 3.4, mots: ['En rang ! Les pics aussi.', 'Il y a un trou. Trouvez-le.'], vise: herse },
  tourne: { dur: .95, repos: .5, genou: true, mots: ['Regardez, sans les mains !', 'L’hiver vient. En tournant.'], vise: (g, m) => zone(g, { k: 'alerte', x: m.x, y: m.y, r: 112, dur: .95, foe: true, mob: m.id }) },
};
const SUITES: (keyof typeof COUPS_ROI)[][] = [['taille', 'pics', 'releve', 'taille', 'glissade'], ['lichen', 'taille', 'prison', 'pics', 'glissade', 'releve', 'taille'], ['herse', 'tourne', 'taille', 'prison', 'pics', 'lichen', 'herse', 'taille', 'glissade']];
const GENOU = ['Aïe. Le genou.', 'Attendez. Attendez. Ça se débloque.', 'Crac. C’était moi, ça ?', 'Pouce ! J’ai dit pouce !'];
const ASSIS = ['Je m’assois deux minutes. Continuez sans moi.', 'Pause. C’est dans mon contrat de roi.'], RELEVE = ['Bon. Où en étions-nous ?', 'Hop. Aïe. Hop.'];
/** Part de vie où il se rassoit, et combien de temps */
const SEUILS = [.7, .36], PAUSE = 11, VAGUE = 1.9;
const dis = (g: Game, m: Mob, t: string): void => { g.ev.push({ e: 'dit', m: m.id, t }); };
const bloque = (g: Game, m: Mob, s: number, mots: string[]): void => { m.st = 'chute'; m.stT = s; fx(g, 'genou', m.x, m.y); dis(g, m, pick(g, mots)); };
function assoit(g: Game, m: Mob): void {
  const t = trone(g); g.zones = g.zones.filter((z) => z.mob !== m.id); fx(g, 'givre', m.x, m.y); m.x = t.x; m.y = t.y; m.st = 'assis'; m.stT = PAUSE; m.ph = (m.ph ?? 1) + 1; m.n = 0; m.ox = 0; m.kx = m.ky = m.stun = 0; fx(g, 'givre', m.x, m.y); dis(g, m, pick(g, ASSIS));
  say(g, m.ph === 2 ? 'Il se rassoit : intouchable. Évitez les anneaux !' : 'Il se rassoit, et le bord s’effondre !', 'boss'); if (m.ph === 3) etat(g).bas = true;
}
/** Sur son trône : des anneaux de pics, un coup au près, un coup au loin, et des goules qui arrivent du bord */
function surTrone(g: Game, m: Mob): void {
  const L = g.lieu; if (L?.k !== 'arene') return; const k = Math.floor((PAUSE - m.stT) / VAGUE); if (k <= (m.ox ?? 0) - 1 || m.stT < 2) return; const i = m.ox ?? 0; m.ox = i + 1;
  const pas = 190, r0 = i % 2 ? 132 : 227; for (let r = r0; r < L.r + 20; r += pas) zone(g, { k: 'anneau', x: L.x, y: L.y, r, w: 31, dur: 1.6, dmg: m.dmg, foe: true, mob: m.id });
  if (i % 2 === 0) { const n = 2 + g.players.length; for (let j = 0; j < n && g.mobs.length < 16 + g.players.length * 3; j++) { const a = rand(g) * 6.283, q = addMob(g, 'goule', L.x + Math.cos(a) * (L.r - 30), L.y + Math.sin(a) * (L.r - 30)); q.fixe = true; q.born = .7; } }
}
/** Ses attaques, à chaque pas. Vrai : il est occupé, il ne marche pas. */
export function roi(g: Game, m: Mob, l: number): boolean {
  m.ph ??= 1; m.stT -= DT; const suite = SUITES[Math.min(2, m.ph - 1)], nom = suite[m.n % suite.length], C = COUPS_ROI[nom], rage = m.ph > 2 ? .74 : m.ph > 1 ? .88 : 1;
  if (m.st === 'assis') { const t = trone(g); m.x = t.x; m.y = t.y; surTrone(g, m); if (m.stT <= 0) bloque(g, m, 2.4, RELEVE); return true; }
  if (m.ph < 3 && m.hp < m.max * SEUILS[m.ph - 1] && m.st !== 'roule') { assoit(g, m); return true; }
  if (m.st === 'chute') { m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .9; } return true; }
  const fini = (): void => { m.n++; m.tp = undefined; if (C.genou) bloque(g, m, 3.2, GENOU); else { m.st = ''; m.stT = C.repos * rage; } };
  if (m.st === 'arme') {
    if (m.stT > 0) return true; if (nom === 'glissade') { m.st = 'roule'; m.stT = .72; m.ox = 0; return true; } if (nom === 'tourne') { m.st = 'tourne'; m.stT = 3.8; m.atk = 0; return true; }
    C.frappe?.(g, m); fini(); return true;
  }
  if (m.st === 'roule') { // il traverse l'arène sur les fesses
    m.x += m.ax * 560 * ALLURE * DT; m.y += m.ay * 560 * ALLURE * DT; g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const b = 1 << ((i * 6 + j) % 30); if (h.dead <= 0 && !((m.ox ?? 0) & b) && dist(h, m) < 58) { m.ox = (m.ox ?? 0) | b; hurtHero(g, i, h, m.dmg * 1.4, m.k); } }));
    if (Math.floor(m.stT * 7) !== Math.floor((m.stT + DT) * 7)) zone(g, { k: 'givre', x: m.x, y: m.y, r: 34, dur: 3, every: .5, dmg: m.dmg * .14, foe: true, mob: m.id }); if (m.stT <= 0) fini(); return true;
  }
  if (m.st === 'tourne') { // la toupie : il faut courir, il tourne moins bien qu'il ne le croit
    const p = nearest(g, m), q = Math.max(1, dist(p, m)); m.x += (p.x - m.x) / q * 128 * ALLURE * DT; m.y += (p.y - m.y) / q * 128 * ALLURE * DT; m.atk -= DT; if (m.atk <= 0) { m.atk = .42; strike(g, m, (h) => dist(h, m) < 104, m.dmg * .62); fx(g, 'toupie', m.x, m.y); } if (m.stT <= 0) fini(); return true;
  }
  if (m.stT > 0 || l > 520) return false;
  const vivants = g.players[m.tp ?? 0]?.heroes.filter((h) => h.dead <= 0) ?? []; if (!vivants.length) { m.tp = undefined; return false; }
  const t = pick(g, vivants), q = Math.max(1, dist(t, m)), c = (t.x - m.x) / q, s = (t.y - m.y) / q; m.face = c > 0 ? 1 : -1; if (rand(g) < .75) dis(g, m, pick(g, C.mots)); C.vise(g, m, c, s, t);
  if (C.dur) { m.st = 'arme'; m.stT = C.dur; return true; } m.swing = .25; m.ax = 0; m.ay = -1; fini(); return true;
}
/** Le bloc de glace : un héros dedans, qui attend que les autres le cassent */
export function bloc(g: Game, m: Mob): boolean {
  const h = m.cap && g.players[m.cap[0]]?.heroes[m.cap[1]]; m.stT -= DT; if (!h || h.dead > 0 || m.stT <= 0) { m.hp = 0; fx(g, 'libre2', m.x, m.y); return true; }
  h.x = m.x; h.y = m.y - 2; h.toile = Math.max(h.toile ?? 0, .2); m.atk -= DT; if (m.atk <= 0) { m.atk = 1; hurtHero(g, m.cap![0], h, m.dmg, 'bloc'); } return true;
}
/** Il est battu. Chacun repart avec deux objets épiques. */
export function roiBattu(g: Game, m: Mob): void {
  const R = etat(g), min = age(g) / 60; R.ph = 2; g.zones = g.zones.filter((z) => !z.foe);
  for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 3); }
  annonce(g, 'roibattu', 'Deux objets épiques par personne, et trois niveaux. Son trône est libre. Personne ne se propose.'); fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 60, 30, 7 + Math.round(min * 1.4), 7 + Math.round(min), 150);
  for (let i = 0; i < 2; i++) offre(g, () => ({ ...rollItem(g, 0), r: 2 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Le crochet du Recousu ramène ceux qu'il attrape */
export function crochet(g: Game, m: Mob, len: number, w: number): void {
  g.players.forEach((p, i) => p.heroes.forEach((h) => { if (h.dead > 0 || h.dash > 0 || !inLine(h, m.x, m.y, m.ax, m.ay, len, w + 12)) return; hurtHero(g, i, h, m.dmg * .9, m.k); if (h.dead > 0) return; h.x = m.x + m.ax * 52; h.y = m.y + m.ay * 52; h.toile = Math.max(h.toile ?? 0, .7); }));
  fx(g, 'crochet', m.x, m.y, Math.round((Math.atan2(m.ay, m.ax) + 7) * 100));
}
/** Bouton d’essai : le combat, tout de suite */
export function appelleRoi(g: Game): void { if (regionDe(g.seed) === 'trone') combat(g); }
