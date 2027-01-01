// Les attaques en duo : deux héros faits l'un pour l'autre se chargent à coups de parfaits, puis lancent ensemble quelque chose d'énorme. Secrètes tant qu'on ne les a pas vues partir.
import { MOBS, type HeroId, type SkillId } from './data';
import { DUOS, DUO_IDS, cleDuo, type Duo, type DuoId } from './duoliste';
import { DT, RING, SWEET, bounds, calm, d2, densest, dist, drop, fige, healHero, hurtMob, inLine, mobsIn, placeOf, zone, type Game, type Hero, type Mob, type Party, type Zone } from './game';
import { age } from './events';
import { calmeR } from './renfort';
import { calmeC, mortsDe } from './cour';
import { calmeB } from './bande';
import { dit } from './repliques';
import { rand } from './rng';
import type { World } from './map';

/** Parfaits pour charger, et le plus qu'un seul des deux peut en apporter : il faut que l'autre s'y mette aussi */
export const CHARGE = 3, SEUL_MAX = 2;
/** Entre deux joueurs, les deux héros doivent être à cette distance pour lancer. Et jusqu'où porte un effet « tout l'écran ». */
export const PORTEE_DUO = 460, ECRAN = 460;
/** À partir de combien de monstres ça vaut le coup, sans aucun costaud */
const FOULE = 4, FOULE_GROS = 7;

/** Un duo entre deux héros précis : équipe et rang de chacun, parfaits apportés par chacun, cercle, et secondes avant qu'il puisse se recharger */
export interface Charge { id: number; d: DuoId; a: [number, number]; b: [number, number]; na: number; nb: number; ring: number; rep: number }
/** Ce que l'effet doit savoir en plus d'une zone ordinaire : le deuxième héros, et leur puissance à deux */
export interface ZoneDuo { b: [number, number]; K: number; F: number; H: number; /** Compteur */ n?: number; /** Chemin : x, y, x, y… */ pts?: number[] }
export const decouvert = (p: Party, d: DuoId): boolean => (p.fa?.[cleDuo(d)] ?? 0) > 0;
export const chargeDe = (c: Charge): number => Math.min(CHARGE, Math.min(SEUL_MAX, c.na) + Math.min(SEUL_MAX, c.nb));
const heros = (g: Game, r: [number, number]): Hero | undefined => g.players[r[0]]?.heroes[r[1]];
const sait = (h: Hero | undefined, s: SkillId): boolean => !!h?.sk.some((x) => x.id === s);
const vaut = (g: Game, c: Charge): boolean => { const d = DUOS[c.d], A = heros(g, c.a), B = heros(g, c.b); return A?.id === d.a[0] && B?.id === d.b[0] && sait(A, d.a[1]) && sait(B, d.b[1]); };
const meme = (x: [number, number], y: [number, number]): boolean => x[0] === y[0] && x[1] === y[1];
/** Les duos de chaque héros */
const DE = new Map<HeroId, Duo[]>(); for (const id of DUO_IDS) for (const [h] of [DUOS[id].a, DUOS[id].b]) DE.set(h, [...DE.get(h) ?? [], DUOS[id]]);

// ---------- charger
/** Ce héros vient de réussir un parfait : tous ses duos avancent. Le partenaire est d'abord cherché dans son équipe, puis chez les autres joueurs, au plus près. */
export function credite(g: Game, pi: number, hi: number): void {
  const h = g.players[pi].heroes[hi], moi: [number, number] = [pi, hi];
  for (const d of DE.get(h.id) ?? []) {
    const A = d.a[0] === h.id, [, sk] = A ? d.a : d.b, [oid, osk] = A ? d.b : d.a; if (!sait(h, sk)) continue;
    let c = g.duos?.find((x) => x.d === d.id && meme(A ? x.a : x.b, moi)); if (c && !vaut(g, c)) { g.duos = g.duos!.filter((x) => x !== c); c = undefined; }
    if (!c) {
      let o: [number, number] | null = null, bd = 1e12;
      g.players.forEach((q, i) => q.heroes.forEach((x, j) => { if (x.id !== oid || !sait(x, osk) || g.duos?.some((y) => y.d === d.id && meme(A ? y.b : y.a, [i, j]))) return; const e = i === pi ? -1 : d2(x, h); if (e < bd) { bd = e; o = [i, j]; } }));
      if (!o) continue; c = { id: g.next++, d: d.id, a: A ? moi : o, b: A ? o : moi, na: 0, nb: 0, ring: 0, rep: 0 }; (g.duos ??= []).push(c);
    }
    if (c.rep > 0 || c.ring > 0) continue; if (A) c.na++; else c.nb++;
  }
}
const vrai = (m: Mob) => m.hp > 0 && m.born <= 0 && !m.dort && !MOBS[m.k].invincible;
const lourd = (m: Mob) => { const d = MOBS[m.k]; return !!d.boss || !!d.solide || !d.vitesse || !!m.dort; };
const SPECIAUX = ['pouledor', 'coffre', 'percepteur', 'censeur', 'feufollet', 'fantome', 'cocon', 'geolier', 'pilone', 'tresorier'];
/** Trop gros, ou trop utile à l'endroit, pour être avalé, endormi ou changé en canard */
const costaud = (m: Mob) => lourd(m) || !!MOBS[m.k].semi || !!m.elite || !!m.fixe || !!m.prot || !!m.casq || !!m.vole || !!m.noir || SPECIAUX.includes(m.k);
const visible = (m: Mob) => vrai(m) && !m.noir;
const gros = (g: Game, o: { x: number; y: number }, r: number): Mob | undefined => mobsIn(g, o.x, o.y, r).filter(visible).sort((a, b) => b.hp - a.hp)[0];
/** Le moment est bon ? Un duo ne part pas pour un gobelin perdu. */
function bonMoment(g: Game, c: Charge, A: Hero): boolean {
  const k = DUOS[c.d].veut; if (k === 'soin') { const l = equipeDe(g, c.a[0], c.b[0], A); return l.some((h) => h.hp < h.max * .7) || mortsDe(g, g.players[c.a[0]]).length > 0; }
  const l = mobsIn(g, A.x, A.y, 340).filter(visible); return l.some(costaud) || l.length >= (k === 'gros' ? FOULE_GROS : FOULE);
}
/** Fait vivre les duos : recharge, cercle qui se referme, et départ tout seul si personne n'appuie */
export function duosStep(g: Game): void {
  if (!g.duos?.length) return; if (g.duos.some((c) => !vaut(g, c))) g.duos = g.duos.filter((c) => vaut(g, c));
  for (const c of g.duos) {
    if (c.rep > 0) { c.rep -= DT; continue; } if (chargeDe(c) < CHARGE) continue;
    const A = heros(g, c.a)!, B = heros(g, c.b)!; if (A.dead > 0 || B.dead > 0) { c.ring = 0; continue; }
    if (c.ring <= 0) { // un héros ne fait qu'un duo à la fois
      if (g.duos.some((x) => x !== c && (x.ring > 0 || x.rep > 1) && [x.a, x.b].some((r) => meme(r, c.a) || meme(r, c.b)))) continue;
      if (c.a[0] !== c.b[0] && dist(A, B) > PORTEE_DUO || !bonMoment(g, c, A)) continue;
    }
    c.ring += DT; if (c.ring >= RING) part(g, c, false);
  }
}
/** Un joueur appuie sur la case d'un duo */
export function tapDuo(g: Game, id: string, n: number, q?: number): void {
  const pi = g.players.findIndex((p) => p.id === id), c = g.duos?.find((x) => x.id === n); if (pi < 0 || !c || c.ring <= 0 || (c.a[0] !== pi && c.b[0] !== pi)) return;
  const at = q !== undefined && Number.isFinite(q) ? q : c.ring / RING; part(g, c, at >= SWEET[0] && at <= SWEET[1]);
}
/** C'est parti. Le premier lancement le fait découvrir aux joueurs concernés. */
function part(g: Game, c: Charge, ok: boolean): void {
  c.ring = 0; c.na = 0; c.nb = 0; const A = heros(g, c.a), B = heros(g, c.b); if (!A || !B || A.dead > 0 || B.dead > 0) return; c.rep = DUOS[c.d].dur + 1; if (ok) { A.parf = (A.parf ?? 0) + 1; if (B !== A) B.parf = (B.parf ?? 0) + 1; }
  for (const i of new Set([c.a[0], c.b[0]])) { const p = g.players[i], neuf = !decouvert(p, c.d); (p.fa ??= {})[cleDuo(c.d)] = (p.fa[cleDuo(c.d)] ?? 0) + 1; g.ev.push({ e: 'duo', d: c.d, x: Math.round(A.x), y: Math.round(A.y), neuf: neuf ? 1 : 0, ok: ok ? 1 : 0, to: p.id }); }
  effetDuo(g, c.d, c.a, c.b, ok);
}

// ---------- outils des effets
const fx = (g: Game, k: string, x: number, y: number, p = -1) => g.ev.push({ e: 'x', k, x: Math.round(x), y: Math.round(y), p });
const choc = (g: Game, k: 'feu' | 'choc', x: number, y: number, r: number) => g.ev.push({ e: 'boom', k, x: Math.round(x), y: Math.round(y), r: Math.round(r) });
/** Part de la vie au maximum retirée à un petit, à un costaud, à un boss : un duo reste énorme à la vingtième minute, sans vider un boss d'un coup */
type Part = readonly [number, number, number];
const coup = (g: Game, z: Zone, m: Mob, base: number, p: Part, o: { kx?: number; ky?: number; k?: number; quiet?: boolean; fin?: boolean; crit?: boolean } = {}): number => {
  const d = z.duo!, [pi, hi] = m.id & 1 ? [z.p, z.h] : d.b, k = MOBS[m.k].boss ? p[2] : costaud(m) ? p[1] : p[0]; return hurtMob(g, m, (base * d.F + m.max * k) * d.K, pi, { h: hi, ...o });
};
const repousse = (m: Mob, o: { x: number; y: number }, k: number) => ({ kx: m.x - o.x, ky: m.y - o.y, k });
/** Passe-t-on cet instant à ce pas ? Compté en pas entiers : les secondes s'additionnent avec de petites erreurs. */
const a = (z: Zone, s: number): boolean => Math.round(z.t / DT) === Math.ceil(s / DT - 1e-6);
/** Pas encore arrivé à cet instant */
const avant = (z: Zone, s: number): boolean => Math.round(z.t / DT) < Math.ceil(s / DT - 1e-6);
const tic = (z: Zone): boolean => { z.next -= DT; if (z.next > 0) return false; z.next += z.every; return true; };
/** Chacun son tour, une seule fois */
const neuf = (z: Zone, m: { id: number }): boolean => { const l = (z.vus ??= []); if (l.includes(m.id)) return false; l.push(m.id); return true; };
const suit = (g: Game, z: Zone): void => { const p = g.players[z.p]; if (p) { z.x = p.x; z.y = p.y; } };
const attire = (m: Mob, x: number, y: number, v: number): number => { const l = Math.hypot(x - m.x, y - m.y) || 1, s = Math.min(l, v * DT); m.x += (x - m.x) / l * s; m.y += (y - m.y) / l * s; return l - s; };
const cible = (g: Game, z: Zone): Mob | undefined => g.mobs.find((m) => m.id === z.mob && m.hp > 0);
/** Les deux équipes du duo, et les héros des autres joueurs à portée */
const equipeDe = (g: Game, i: number, j: number, o: { x: number; y: number }): Hero[] => g.players.flatMap((q, n) => q.heroes.filter((h) => h.dead <= 0 && (n === i || n === j || d2(h, o) < ECRAN * ECRAN)));
const soigne = (g: Game, z: Zone, h: Hero, part: number): void => healHero(g, h, h.max * part * z.duo!.H, false, g.players[z.p]?.heroes[z.h]);
/** Une ligne de flammes, du même feu que celui du dragon */
const flamme = (g: Game, z: Zone, x: number, y: number, dur: number, dmg: number, n: number): void => zone(g, { k: 'feuami', x, y, r: 36, dur, every: .4, next: .1, dmg: dmg * z.duo!.F * z.duo!.K, p: z.p, h: z.h, a: n });
/** Un chemin qui passe par les plus gros paquets de monstres, sinon autour de l'équipe */
function chemin(g: Game, o: { x: number; y: number }, n: number, w: World): number[] {
  let l = mobsIn(g, o.x, o.y, 380).filter(visible); const c: { x: number; y: number }[] = [];
  while (c.length < n && l.length) { let b = l[0], bs = -1; for (const m of l) { let s = MOBS[m.k].boss ? 3 : m.elite ? 2 : 1; for (const q of l) if (d2(m, q) < 8100) s++; if (s > bs) { bs = s; b = m; } } c.push({ x: b.x, y: b.y }); l = l.filter((m) => d2(m, b) > 12100); }
  for (let i = 0; c.length < n; i++) { const t = i * 2.4 + 1; c.push({ x: o.x + Math.cos(t) * 170, y: o.y + Math.sin(t) * 130 }); }
  const pts = [o.x, o.y]; let x = o.x, y = o.y; while (c.length) { c.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)); const q = c.shift()!; bounds(q, w, 20, true); pts.push(Math.round(q.x), Math.round(q.y)); x = q.x; y = q.y; } return pts;
}
const longueur = (p: number[]): number => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
/** Où l'on est après tant de chemin, et dans quelle direction */
const surChemin = (p: number[], s: number): { x: number; y: number; a: number; i: number } => { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], l = Math.hypot(dx, dy) || 1; if (s <= l || i === p.length - 2) { const k = Math.min(1, s / l); return { x: p[i - 2] + dx * k, y: p[i - 1] + dy * k, a: Math.atan2(dy, dx), i: i / 2 - 1 }; } s -= l; } return { x: p[0], y: p[1], a: 0, i: 0 }; };

// ---------- lancer
/** Ce héros joue dans l'effet : on ne le voit plus à sa place, et rien ne le touche */
const enScene = (h: Hero, s: number): void => { calmeR(h); calmeC(h); calmeB(h); h.scene = s; h.toile = 0; h.tgt = 0; };
export const surScene = (h: Hero): boolean => (h.scene ?? 0) > 0;
/** Il reste à l'abri au milieu de l'équipe, et ses attaques se rechargent. Vrai : il ne fait rien d'autre. */
export function etatsDuo(g: Game, pi: number, h: Hero, p: Party): boolean {
  if (!surScene(h)) return false; h.scene! -= DT; h.x = p.x; h.y = p.y; for (const s of h.sk) if (s.cd > 0) s.cd -= DT; if (h.scene! <= 0) { delete h.scene; fx(g, 'pouf', h.x, h.y, pi); } return true;
}
/** Fait ce que fait ce duo, avec ces deux héros. Les boutons d'essai passent par là. */
export function effetDuo(g: Game, d: DuoId, ra: [number, number], rb: [number, number], ok: boolean): void {
  const A = heros(g, ra)!, B = heros(g, rb)!, p = g.players[ra[0]], w = placeOf(g), q = DUOS[d], niv = (h: Hero, s: SkillId) => h.sk.find((x) => x.id === s)?.lvl ?? 1, L = (niv(A, q.a[1]) + niv(B, q.b[1]) - 2) / 2;
  const F = (1 + (A.m.force + B.m.force) * .35) * (A.bless > 0 || B.bless > 0 ? 1.25 : 1) * (1 + age(g) / 400) * (1 + .15 * L), K = (ok ? 1.6 : 1) * (1 + (A.m.sorts + B.m.sorts) / 2), H = (ok ? 1.3 : 1) * (1 + Math.max(A.m.soin, B.m.soin)) * (1 + .05 * L);
  const pose = (o: Partial<Zone>, sorte: Zone['k'] = `d_${d}`): void => zone(g, { k: sorte, x: p.x, y: p.y, r: ECRAN, dur: q.dur, p: ra[0], h: ra[1], duo: { b: rb, K, F, H }, ...o });
  const paquet = densest(g, p, 330, 95) ?? { x: p.x + p.tx * 90, y: p.y + p.ty * 90, id: 0 }, m = gros(g, p, 430) ?? { x: p.x + p.tx * 120, y: p.y + p.ty * 120, id: 0 };
  switch (d) {
    case 'eclipse': case 'chut': case 'moutons': case 'soleil': case 'heuressup': pose({}); break;
    case 'flambee': pose({ x: A.x, y: A.y, px: A.x, py: A.y, a: Math.atan2(paquet.y - A.y, paquet.x - A.x), r: 58 }); break;
    case 'taverne': pose({ x: paquet.x, y: paquet.y, r: 200 }); break;
    case 'chienchat': enScene(A, q.dur); enScene(B, q.dur); pose({ r: 50, every: .25 }); break;
    case 'pasencore': enScene(A, q.dur); enScene(B, q.dur); pose({ px: p.x, py: p.y, r: 76, every: .2 }); break;
    case 'travaux': { enScene(A, q.dur); const pts = chemin(g, A, 5, w), l = longueur(pts), v = l / (q.dur - .9); let s = 0; for (let i = 2; i < pts.length; i += 2) { const dx = pts[i] - pts[i - 2], dy = pts[i + 1] - pts[i - 1], n = Math.hypot(dx, dy); zone(g, { k: 'd_trace', x: pts[i - 2], y: pts[i - 1], r: n, a: Math.atan2(dy, dx), w: i / 2 - 1, dur: .9 + (s += n) / v, p: ra[0], h: ra[1] }); } pose({ x: A.x, y: A.y, r: 84, every: .2 }); g.zones[g.zones.length - 1].duo!.pts = pts; break; }
    case 'poney': enScene(A, q.dur); enScene(B, q.dur); pose({ x: p.x - 640, px: p.x, py: p.y, r: 66, a: 1 }); break;
    case 'tartines': enScene(B, q.dur); pose({ x: B.x, y: B.y, r: 430, every: .5, next: .9 }); break;
    case 'navet': pose({ x: paquet.x, y: paquet.y, r: 150 }); break;
    case 'vache': pose({ x: B.x, y: B.y, px: m.x, py: m.y, mob: m.id, r: 100 }); break;
    case 'gauche': pose({ x: m.x, y: m.y, mob: m.id, r: 40, every: .16, next: .4 }); break;
    case 'vertu': pose({ x: m.x, y: m.y, mob: m.id, r: 125 }); break;
    case 'acces': { const l = mobsIn(g, p.x, p.y, 420).filter(visible).sort((x, y) => y.hp - x.hp), gr = l[0] && MOBS[l[0].k].boss ? [l[0]] : l.slice(0, 6); for (let i = 0; i < 6; i++) { const t = gr[i % Math.max(1, gr.length)], an = i * 1.047 + .5, x = A.x + Math.cos(an) * 62, y = A.y + Math.sin(an) * 44; pose({ x, y, px: x, py: y, mob: t?.id ?? 0, a: i, t: -i * .16, dur: 1.55, r: 40 }); } break; }
    case 'charrette': pose({ x: m.x, y: m.y, px: m.x, py: m.y, mob: m.id, r: 85 }); break;
    case 'cloches': enScene(A, 1.5); enScene(B, 1.5); pose({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); break;
    case 'canards': pose({ r: 60, every: .2 }); break;
    case 'spectacle': { const s = paquet.x >= p.x ? 1 : -1; pose({ x: p.x - s * 620, px: p.x, py: p.y, a: s, r: 150 }); break; }
    case 'buffet': pose({ x: A.x, y: A.y, r: 340, every: .4 }); break;
    case 'the': pose({ x: A.x, y: A.y, r: 300, every: .3, next: .25 }); break;
    case 'urgences': enScene(A, q.dur); enScene(B, q.dur); pose({ x: p.x - 560, px: p.x, py: p.y, a: 1, r: 64 }); break;
    case 'impots': enScene(A, q.dur); pose({ x: A.x, y: A.y, r: 66 }); g.zones[g.zones.length - 1].duo!.pts = chemin(g, A, 4, w); break;
  }
}

// ---------- ce que fait chaque effet, à chaque pas
type Vie = (g: Game, z: Zone, w: () => World) => void;
const VIT: Record<Exclude<Extract<Zone['k'], `d_${string}`>, 'd_trace'>, Vie> = {
  d_eclipse: (g, z) => { // le noir, puis un anneau de feu jusqu'au bord de l'écran
    suit(g, z); if (a(z, .1)) for (const m of mobsIn(g, z.x, z.y, ECRAN)) if (vrai(m)) fige(g, m, 1.3); if (avant(z, 1.25)) return; if (a(z, 1.25)) choc(g, 'feu', z.x, z.y, 120);
    const r = Math.min(1, (z.t - 1.25) / 1.2) * (ECRAN + 40); for (const m of mobsIn(g, z.x, z.y, r)) if (vrai(m) && neuf(z, m)) coup(g, z, m, 45, [.9, .35, .04], repousse(m, z, 170));
  },
  d_flambee: (g, z) => {
    if (z.t < .35) return; const c = Math.cos(z.a), s = Math.sin(z.a), l = (z.t - .35) * 900; z.x = z.px! + c * l; z.y = z.py! + s * l; for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && neuf(z, m)) coup(g, z, m, 55, [1, .4, .045], { kx: -s, ky: c, k: 190, crit: true });
    const n = Math.floor(l / 46); for (let i = z.duo!.n ?? 0; i < n; i++) flamme(g, z, z.px! + c * i * 46, z.py! + s * i * 46, 4 + (i % 4) * .1, 8, i); z.duo!.n = Math.max(z.duo!.n ?? 0, n);
  },
  d_taverne: (g, z) => { // elle tombe, ils entrent, elle explose
    if (a(z, .55)) { choc(g, 'choc', z.x, z.y, 95); for (const m of mobsIn(g, z.x, z.y, 95)) if (vrai(m)) { coup(g, z, m, 20, [.2, .08, .005], repousse(m, z, 60)); fige(g, m, .4); } }
    if (z.t > .55 && z.t < 2.9) for (const m of mobsIn(g, z.x, z.y, 250)) { if (!vrai(m)) continue; if (costaud(m)) { m.slow = Math.max(m.slow, .3); continue; } if (attire(m, z.x, z.y + 6, 210) < 34) m.stun = Math.max(m.stun, .3); }
    if (a(z, 2.9)) { choc(g, 'feu', z.x, z.y, z.r); choc(g, 'choc', z.x, z.y, 130); for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) coup(g, z, m, 75, [1, .45, .045], repousse(m, z, 260)); }
  },
  d_chienchat: (g, z, w) => { // un nuage de poussière qui grossit
    const p = g.players[z.p], m = densest(g, p, 420, 95), o = m ?? p; attire(z as unknown as Mob, o.x, o.y, 215); bounds(z, w(), 20, true); z.r = 50 + Math.min(75, z.t * 14);
    for (const q of mobsIn(g, z.x, z.y, z.r)) if (vrai(q)) q.slow = Math.max(q.slow, .3); if (tic(z)) for (const q of mobsIn(g, z.x, z.y, z.r)) if (vrai(q)) coup(g, z, q, 8, [.12, .03, .002], { quiet: true, kx: rand(g) - .5, ky: rand(g) - .5, k: 120 });
  },
  d_pasencore: (g, z, w) => { // il court, elle roule
    const p = g.players[z.p], ou = (t: number) => { const k = Math.min(1, Math.max(0, t) * 1.6), o = { x: p.x + Math.sin(t * 2.1) * 190 * k, y: p.y + Math.sin(t * 4.2) * 105 * k }; bounds(o, w(), 16, true); return o; }, i = ou(z.t), b = ou(z.t - .5);
    z.px = i.x; z.py = i.y; z.x = b.x; z.y = b.y; z.a = i.x - b.x; z.w = i.y - b.y; if (tic(z)) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) coup(g, z, m, 17, [.34, .06, .004], { ...repousse(m, z, 210), quiet: true });
  },
  d_travaux: (g, z) => { // la tornade suit les pointillés
    const pts = z.duo!.pts!, q = surChemin(pts, Math.max(0, z.t - .9) * longueur(pts) / (z.dur - .9)); z.x = q.x; z.y = q.y; z.a = q.i; for (const m of mobsIn(g, z.x, z.y, z.r + 50)) if (vrai(m) && !costaud(m)) attire(m, z.x, z.y, 70);
    if (tic(z)) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) coup(g, z, m, 14, [.25, .045, .0028], { quiet: true });
  },
  d_poney: (g, z) => { // trois passages en rase-mottes
    const n = Math.min(2, Math.floor(z.t / 1.2)), s = n % 2 ? -1 : 1, u = z.t / 1.2 - n, p = g.players[z.p]; if (z.duo!.n !== n) { z.duo!.n = n; z.vus = []; const m = densest(g, p, 400, 95); z.px = p.x; z.py = m?.y ?? p.y + [60, -60, 0][n]; z.w = 0; } z.a = s; z.x = z.px! + s * (u * 1280 - 640); z.y = z.py!;
    for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && neuf(z, m)) coup(g, z, m, 32, [.55, .17, .015], { kx: 0, ky: m.y - z.y, k: 130 }); const k = Math.floor((u * 1280 - 190) / 64); if (k >= 0 && k < 15 && k >= z.w) { z.w = k + 1; flamme(g, z, z.px! + s * (k * 64 - 450), z.y, 2.4, 7, k); }
  },
  d_tartines: (g, z) => { // chaque tranche qui saute tire un rayon
    if (!tic(z) || z.t > 4.6) return; const n = z.duo!.n = (z.duo!.n ?? 0) + 1, l = mobsIn(g, z.x, z.y, z.r).filter(visible), m = n % 2 ? gros(g, z, z.r) : l[Math.floor(rand(g) * l.length)], an = m ? Math.atan2(m.y - z.y, m.x - z.x) : n * 2.4, c = Math.cos(an), s = Math.sin(an); z.a = an;
    for (const q of g.mobs) if (vrai(q) && inLine(q, z.x, z.y, c, s, z.r, 24 + MOBS[q.k].r)) coup(g, z, q, 38, [.6, .1, .007], { kx: c, ky: s, k: 90 }); fx(g, 'd_tranche', z.x, z.y - 74, Math.round(an * 100));
  },
  d_navet: (g, z) => { // les racines tiennent, le navet sort, et on mange
    if (a(z, .05)) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) fige(g, m, 1); if (a(z, .95)) { choc(g, 'choc', z.x, z.y, z.r); for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) { coup(g, z, m, 72, [1, .45, .045], repousse(m, z, 330)); fige(g, m, 1.5); } }
    for (const s of [2.4, 3.1, 3.8, 4.5]) if (a(z, s)) { z.w++; for (const h of equipeDe(g, z.p, z.duo!.b[0], z)) soigne(g, z, h, .07); fx(g, 'd_croc', z.x, z.y, z.w); }
  },
  d_vache: (g, z) => { // de la soucoupe à l'arc, et de l'arc au plus gros
    const B = heros(g, z.duo!.b), A = heros(g, [z.p, z.h]), m = cible(g, z); if (m) { z.px = m.x; z.py = m.y; } if (!A || !B) return; const t = z.t, de = (x: { x: number; y: number }, y: { x: number; y: number }, k: number) => { z.x = x.x + (y.x - x.x) * k; z.y = x.y + (y.y - x.y) * k; };
    if (t < .6) de(B, B, 0); else if (t < 1) de(B, A, (t - .6) / .4); else if (t < 1.4) de(A, A, 0); else de(A, { x: z.px!, y: z.py! }, Math.min(1, (t - 1.4) / .3)); z.a = z.px! - z.x; z.w = z.py! - z.y;
    if (a(z, 1.7)) { choc(g, 'choc', z.px!, z.py!, 110); for (const q of mobsIn(g, z.px!, z.py!, z.r)) if (vrai(q)) coup(g, z, q, q === m ? 160 : 60, q === m ? [1, .8, .13] : [.7, .25, .01], { ...repousse(q, { x: A.x, y: A.y }, 240), crit: q === m }); }
  },
  d_gauche: (g, z) => { // elle lui souffle où tirer
    let m = cible(g, z); if (!m) { m = gros(g, g.players[z.p], 460); z.mob = m?.id ?? 0; } const A = heros(g, [z.p, z.h]); if (m) { z.x = m.x; z.y = m.y; } if (A) { z.a = A.x - z.x; z.w = A.y - z.y; }
    if (tic(z) && m && vrai(m)) coup(g, z, m, 15, [.25, .05, .0028], { fin: true, kx: -z.a, ky: -z.w, k: 20 });
  },
  d_vertu: (g, z) => { // l'accusation, puis le marteau
    const m = cible(g, z); if (m) { z.x = m.x; z.y = m.y; if (z.t < 1.8) fige(g, m, .3); } if (!a(z, 1.8)) return; choc(g, 'choc', z.x, z.y, z.r);
    for (const q of mobsIn(g, z.x, z.y, z.r)) if (vrai(q)) { coup(g, z, q, q === m ? 180 : 60, q === m ? [1, .8, .13] : [.7, .25, .01], { ...repousse(q, z, 200), crit: q === m }); fige(g, q, 1); }
  },
  d_acces: (g, z) => { // un des six : il arrive, il fonce, et c'est toujours son premier coup
    const m = cible(g, z) ?? (z.t < .6 ? gros(g, z, 420) : undefined); if (m && !(z.w > 0)) { const k = Math.min(1, Math.max(0, (z.t - .35) / .25)), x = m.x + Math.cos(z.a * 1.047) * (MOBS[m.k].r + 16), y = m.y + Math.sin(z.a * 1.047) * (MOBS[m.k].r + 8); z.x = z.px! + (x - z.px!) * k; z.y = z.py! + (y - z.py!) * k; }
    if (a(z, .6)) { z.w = 1; if (m && vrai(m)) coup(g, z, m, 55, [1, .18, .016], { ...repousse(m, { x: z.px!, y: z.py! }, 120), crit: true }); fx(g, 'doublelune', z.x, z.y - 12, 0); }
  },
  d_charrette: (g, z) => { // elle lui prend son armure, il la lui rend
    const m = cible(g, z), N = heros(g, z.duo!.b); if (m) { z.px = m.x; z.py = m.y; } if (a(z, .4) && m) { m.nu = Math.max(m.nu ?? 0, 9); m.vuln = Math.max(m.vuln, 6); fx(g, 'clang', m.x, m.y); } const k = z.t < .4 ? 0 : z.t < .85 ? (z.t - .4) / .45 : z.t < 1.2 ? 1 : Math.max(0, 1 - (z.t - 1.2) / .35); if (N) { z.x = z.px! + (N.x - z.px!) * k; z.y = z.py! + (N.y - z.py!) * k; }
    if (a(z, 1.55)) { choc(g, 'choc', z.px!, z.py!, z.r); for (const q of mobsIn(g, z.px!, z.py!, z.r)) if (vrai(q)) coup(g, z, q, q === m ? 170 : 45, q === m ? [1, .75, .1] : [.5, .2, .008], { ...repousse(q, N ?? z, 230), crit: q === m }); }
  },
  d_chut: (g, z) => { // plus un bruit
    suit(g, z); if (avant(z, .5)) return; if (z.t < 1.6) g.shots = g.shots.filter((s) => s.p >= 0 || d2(s, z) > ECRAN * ECRAN); if (a(z, .5)) for (const m of mobsIn(g, z.x, z.y, ECRAN)) if (vrai(m)) { coup(g, z, m, 18, [.35, .12, .012], { quiet: true }); if (m.hp > 0) { if (!costaud(m) && m.st) calm(g, m); fige(g, m, 3.4); } }
  },
  d_cloches: (g, z) => { // tête contre tête
    for (const [s, b, p, t] of [[.6, 30, [.5, .2, .022], 2.8], [1.3, 14, [.25, .1, .008], 1.2]] as [number, number, Part, number][]) if (a(z, s)) { choc(g, 'choc', z.x, z.y, s < 1 ? 170 : 120); for (const m of mobsIn(g, z.x, z.y, ECRAN)) if (vrai(m)) { coup(g, z, m, b, p, repousse(m, z, 110)); if (m.hp > 0) fige(g, m, t); } }
  },
  d_moutons: (g, z) => { // à chaque saut, un groupe s'endort
    suit(g, z); for (let i = 0; i < 6; i++) if (a(z, .55 + i * .45)) { const l = mobsIn(g, z.x, z.y, ECRAN).filter((m) => visible(m) && m.stun < .8); let b = l[0], bs = -1; for (const m of l) { let s = MOBS[m.k].boss ? 4 : costaud(m) ? 3 : 1; for (const q of l) if (d2(m, q) < 16900) s++; if (s > bs) { bs = s; b = m; } } if (!b) return; for (const m of l) if (d2(m, b) <= 16900) { if (!neuf(z, m) && costaud(m)) continue; if (!costaud(m) && m.st) calm(g, m); fige(g, m, 5.5); m.vuln = Math.max(m.vuln, 5.5); fx(g, 'd_dodo', m.x, m.y - MOBS[m.k].r); } }
  },
  d_soleil: (g, z) => { // un, deux, trois… le premier qui bouge prend un rayon
    suit(g, z); if (avant(z, 1.35)) return; for (const m of mobsIn(g, z.x, z.y, ECRAN)) if (vrai(m) && z.t < 4.6) { if (!costaud(m)) { if (a(z, 1.35) && m.st) calm(g, m); m.stun = Math.max(m.stun, .2); } else if (a(z, 1.35)) fige(g, m, 3); }
    for (let i = 0; i < 10; i++) if (a(z, 1.6 + i * .3)) { const l = mobsIn(g, z.x, z.y, ECRAN).filter(visible).sort((p, q) => q.hp - p.hp), m = l[i % Math.min(5, Math.max(1, l.length))]; if (m) { coup(g, z, m, 62, [1, .1, .004], { crit: true }); fx(g, 'd_rai', m.x, m.y, MOBS[m.k].r); } }
  },
  d_canards: (g, z) => { // le bain déborde, puis il tire la bonde
    if (avant(z, 3.6)) { z.r = Math.min(330, 60 + z.t * 420); if (tic(z)) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) { if (costaud(m)) { m.slow = Math.max(m.slow, .5); m.vuln = Math.max(m.vuln, .8); } else { if (m.st) calm(g, m); if (!((m.cn ?? 0) > 0)) fx(g, 'pouf', m.x, m.y); m.cn = Math.max(m.cn ?? 0, 2.2); m.vuln = Math.max(m.vuln, .8); } } return; }
    if (avant(z, 4.9)) { for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && !costaud(m)) { const l = attire(m, z.x, z.y, 300), k = Math.min(1, l / 90) * 150 * DT, e = Math.hypot(m.x - z.x, m.y - z.y) || 1, dx = (m.x - z.x) / e, dy = (m.y - z.y) / e; m.x -= dy * k; m.y += dx * k; m.cn = Math.max(m.cn ?? 0, .3); } return; }
    if (a(z, 4.9)) for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) coup(g, z, m, 65, [1, .35, .035]);
  },
  d_spectacle: (g, z) => { // l'ombre du dragon passe
    z.x = z.px! + z.a * (z.t / z.dur * 1240 - 620); z.y = z.py!; for (const m of g.mobs) if (vrai(m) && Math.abs(m.x - z.x) < 90 && Math.abs(m.y - z.y) < 330 && neuf(z, m)) { coup(g, z, m, 26, [.5, .2, .022]); if (m.hp <= 0) continue; if (costaud(m)) fige(g, m, 2.8); else m.peur = Math.max(m.peur ?? 0, 3); }
  },
  d_buffet: (g, z) => { // elle sert, il aspire
    const A = heros(g, [z.p, z.h]); if (A) { z.x = A.x; z.y = A.y; } if (z.t < .3) return; for (const m of mobsIn(g, z.x, z.y, z.r)) { if (!vrai(m) || costaud(m)) continue; m.stun = Math.max(m.stun, .12); if (attire(m, z.x, z.y - 4, 130 + z.t * 90) > 40 || (z.duo!.n ?? 0) > 40) continue; const n = z.duo!.n = (z.duo!.n ?? 0) + 1, x = m.x, y = m.y; hurtMob(g, m, m.hp * 3 + 60, z.p, { h: z.h, quiet: true, fin: true }); if (m.hp > 0) continue; if (n % 4 === 1) fx(g, 'gloups', x, y, [4, 0, 1, 3][(n >> 2) % 4]); for (const h of equipeDe(g, z.p, z.duo!.b[0], z)) soigne(g, z, h, .022); }
    if (tic(z)) for (const m of mobsIn(g, z.x, z.y, 150)) if (vrai(m) && costaud(m)) coup(g, z, m, 14, [.1, .06, .005]);
  },
  d_the: (g, z) => { // une théière sur deux pour les amis
    const A = heros(g, [z.p, z.h]); if (A) { z.x = A.x; z.y = A.y; } if (z.t > 3.3 || !tic(z)) return; const n = z.duo!.n = (z.duo!.n ?? 0) + 1, bl = equipeDe(g, z.p, z.duo!.b[0], z).filter((h) => h.hp < h.max * .95).sort((p, q) => p.hp / p.max - q.hp / q.max)[0], l = mobsIn(g, z.x, z.y, z.r).filter(visible), o = n % 2 || !bl ? l[Math.floor(rand(g) * l.length)] ?? bl : bl; if (!o) return;
    z.a = Math.atan2(o.y - z.y, o.x - z.x); zone(g, { k: 'd_theiere', x: o.x, y: o.y, px: z.x, py: z.y, a: z.x - o.x, w: z.y - o.y, r: 88, dur: .5, p: z.p, h: z.h, duo: { ...z.duo! } });
  },
  d_theiere: (g, z) => { if (!a(z, .45)) return; fx(g, 'd_tasse', z.x, z.y, z.r); for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m)) { coup(g, z, m, 32, [.5, .09, .005], repousse(m, z, 70)); m.slow = Math.max(m.slow, 1.5); } for (const q of g.players) for (const h of q.heroes) if (h.dead <= 0 && dist(h, z) < z.r + 14) soigne(g, z, h, .09); },
  d_urgences: (g, z) => { // un lit d'hôpital traverse l'écran
    z.x = z.px! + z.a * (z.t / z.dur * 1120 - 560); z.y = z.py!; for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && neuf(z, m)) coup(g, z, m, 32, [.5, .2, .015], { kx: z.a, ky: (m.y - z.y) / 60, k: 320 });
    for (const h of equipeDe(g, z.p, z.duo!.b[0], { x: z.px!, y: z.py! })) { const i = -1 - (g.players.findIndex((q) => q.heroes.includes(h)) * 10 + g.players.find((q) => q.heroes.includes(h))!.heroes.indexOf(h)); if (h.x <= z.x + 40 && neuf(z, { id: i })) soigne(g, z, h, .45); }
    if (a(z, z.dur * .5)) { const o = mortsDe(g, g.players[z.p]).sort((p, q) => q.dead - p.dead)[0]; if (!o) return; const qi = g.players.findIndex((q) => q.heroes.includes(o)), q = g.players[qi]; o.dead = 0; o.hp = o.max * Math.min(1, .5 * z.duo!.H); o.sh = o.max * .2; o.shT = 5; o.x = q.x; o.y = q.y + 12; fx(g, 'retour', o.x, o.y, qi); fx(g, 'debout', o.x, o.y, qi); dit(g, 'retour', qi, q.heroes.indexOf(o)); }
  },
  d_heuressup: (g, z) => suit(g, z), // tout se passe quand un monstre tombe (mortDuo)
  d_impots: (g, z) => { // les paysans portent le roi, et le roi porte la caisse
    const pts = z.duo!.pts!, l = longueur(pts), s = Math.min(1, z.t / (z.dur - .2)) * l, q = surChemin(pts, s); z.x = q.x; z.y = q.y; z.a = q.a; if (z.duo!.n !== q.i) { z.duo!.n = q.i; z.vus = []; }
    for (const m of mobsIn(g, z.x, z.y, z.r)) if (vrai(m) && neuf(z, m)) { coup(g, z, m, 36, [.9, .2, .013], { kx: Math.cos(q.a), ky: Math.sin(q.a), k: 280 }); z.w++; if (z.w <= 24) drop(g, 'or', m.x, m.y, 1 + Math.floor(age(g) / 200)); }
  },
};
/** Fait vivre une zone de duo. Vrai : c'en était une. */
export function zoneDuo(g: Game, z: Zone): boolean {
  if (!z.k.startsWith('d_')) return false; if (z.k === 'd_trace' || !z.duo) return true; if (!g.players[z.p]) { z.t = z.dur; return true; } let w: World | null = null; VIT[z.k as keyof typeof VIT](g, z, () => w ??= placeOf(g)); return true;
}
/** Heures supplémentaires : un monstre vaincu se relève, et change de camp */
export function mortDuo(g: Game, m: Mob): void {
  if (!g.duos && !g.zones.some((z) => z.k === 'd_heuressup')) return; const z = g.zones.find((q) => q.k === 'd_heuressup' && q.duo && q.t < q.dur && d2(q, m) < ECRAN * ECRAN); if (!z || m.small) return; const d = z.duo!, n = MOBS[m.k].semi || m.elite || MOBS[m.k].boss ? 2 : 1;
  for (let i = 0; i < n; i++) { const l = g.minions.filter((q) => q.p === z.p && !q.hero && !q.k && !q.geant); if (l.length >= 16) return; const v = (80 + m.max * .35) * d.K, o = g.players[z.p].heroes[z.h]; g.minions.push({ id: g.next++, p: z.p, h: z.h, x: m.x + i * 14, y: m.y, hp: v, max: v, ttl: 11, atk: .4, dmg: (18 * d.F + m.max * .1) * d.K * (1 + (o?.m.invoc ?? 0)), face: 1, swing: 0 }); } fx(g, 'os', m.x, m.y, z.p);
}
/** Ce que montre le panneau : numéro, duo s'il est déjà connu, charge de 0 à 3, cercle en proportion, et pendant le cercle, le rang des deux héros dans cette équipe (−1 : chez un autre) */
export type HudDuo = [number, DuoId | '', number, number, number?, number?];
export const duosDe = (g: Game, pi: number): HudDuo[] => (g.duos ?? []).filter((c) => (c.a[0] === pi || c.b[0] === pi) && c.rep <= 0 && c.na + c.nb > 0).map((c): HudDuo => { const o: HudDuo = [c.id, decouvert(g.players[pi], c.d) ? c.d : '', chargeDe(c), 0]; if (c.ring > 0 && c.ring < RING) { o[3] = Math.round(c.ring / RING * 1000) / 1000; o.push(c.a[0] === pi ? c.a[1] : -1, c.b[0] === pi ? c.b[1] : -1); } return o; });
/** Essais de l'admin : remplit tous les duos possibles de cette équipe, en donnant les attaques qui manquent. Rend le nombre de duos prêts. */
export function essaiDuos(g: Game, pi: number): number {
  const p = g.players[pi]; let n = 0;
  for (const id of DUO_IDS) { const d = DUOS[id], i = p.heroes.findIndex((h) => h.id === d.a[0]), j = p.heroes.findIndex((h) => h.id === d.b[0]); if (i < 0 || j < 0) continue; for (const [h, s] of [[i, d.a[1]], [j, d.b[1]]] as const) if (!sait(p.heroes[h], s)) p.heroes[h].sk.push({ id: s, lvl: 1, cd: 1.5, max: 10, ring: 0 }); g.duos = (g.duos ?? []).filter((c) => !(c.d === id && c.a[0] === pi)); g.duos.push({ id: g.next++, d: id, a: [pi, i], b: [pi, j], na: 2, nb: 1, ring: 0, rep: 0 }); n++; }
  return n;
}
/** Essais de l'admin : joue un duo tout de suite, avec les bons héros s'ils sont là, sinon avec n'importe qui. Rien n'est découvert. */
export function essaiDuo(g: Game, pi: number, d: DuoId): void {
  const l = g.players[pi].heroes, v = l.map((h, i) => ({ h, i })).filter((x) => x.h.dead <= 0); if (!v.length) return; const q = DUOS[d], i = v.find((x) => x.h.id === q.a[0]) ?? v[0], j = v.find((x) => x.h.id === q.b[0]) ?? v.find((x) => x !== i) ?? i; effetDuo(g, d, [pi, i.i], [pi, j.i], false);
}
