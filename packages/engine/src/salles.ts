// Les salles des donjons : à chacune sa règle. La deuxième apprend ce que le boss refera ; la première et la troisième en tirent une au hasard.
import { coupsA } from './courbe';
import { ALLURE, MOBS, type MobId } from './data';
import { DONJONS, planDonjon, type Donjon, type DonjonId, type Plan } from './donjon';
import { fx, tenu, up } from './events';
import { DT, addMob, bounds, d2, dist, hurtHero, hurtMob, vieDe, type Game, type Mob, type Party } from './game';
import type { Rect, World } from './map';
import { between, pick, rand, type Seeded } from './rng';

export type RegleK = 'cachette' | 'lave' | 'fils' | 'aiguillages' | 'dalles' | 'cle' | 'totems';
/** La règle de chaque donjon, apprise dans sa deuxième salle et reprise par son boss */
export const SIGNATURE: Record<DonjonId, RegleK> = { biblio: 'cachette', volcan: 'lave', arachnides: 'fils', mine: 'aiguillages' };
/** Les règles tirées au hasard, dans la première et la troisième salle */
export const COMMUNES: RegleK[] = ['dalles', 'cle', 'totems'];
/** Le titre de la salle, et ce qu'on y fait */
export const SALLES: Record<RegleK, { nom: string; dit: string; boss: string }> = {
  cachette: { nom: 'Chut !', dit: 'Quand la cloche sonne, cache-toi derrière une étagère. Celle qui t’a caché s’écroule ensuite.', boss: 'Après chaque café, il réclame le silence : cache-toi derrière une étagère.' },
  lave: { nom: 'Le sol est de la lave', dit: 'Quand le sol chauffe, monte sur une dalle allumée. Chacune n’a que quelques places : il y en a pour tout le monde, mais pas sur la même.', boss: 'Il va renverser ses braises : monte sur une dalle allumée où il reste une place.' },
  fils: { nom: 'Ne réveillez pas Mamie', dit: 'Passe entre les fils sans les toucher, puis coupe la pelote au fond de la salle.', boss: 'Elle tend ses fils en travers de l’arène : ne les touche pas.' },
  aiguillages: { nom: 'Les aiguillages', dit: 'Reste deux secondes près du levier allumé : le wagon suivant ira casser l’éboulis.', boss: 'Son casque le protège. Reste près du levier allumé : un wagon le fera tomber.' },
  dalles: { nom: 'Les dalles', dit: 'Reste sur la dalle jusqu’à ce qu’elle s’enfonce, pendant que les monstres arrivent.', boss: '' },
  cle: { nom: 'Le voleur de clé', dit: 'Un gobelin s’enfuit avec la clé. Coince-le vite : sinon, il siffle des renforts, de plus en plus nombreux.', boss: '' },
  totems: { nom: 'Le chef protégé', dit: 'Rien ne le touche tant que ses totems tiennent debout. Reste deux secondes près de chacun.', boss: '' },
};

/** etagere : on se cache derrière. ilot : dalle au-dessus de la lave, `st` son rayon, `pl` ses places, `qui` les équipes qui y ont la leur. gravats : `st` les coups qui restent. levier : 1 à tenir, 2 enclenché. dalle, totem, pelote : 1 quand c'est fait */
export type ObjetK = 'etagere' | 'ilot' | 'dalle' | 'totem' | 'levier' | 'gravats' | 'pelote';
export interface Objet { id: number; k: ObjetK; x: number; y: number; st: number; pr: number; pl?: number; qui?: string[] }
/** st : 0 il attend, 1 il s'annonce, 2 il roule. s : 1 vers la droite, −1 vers la gauche. dev : il quitte la voie. y : sa voie */
export interface Wagon { st: 0 | 1 | 2; t: number; d: number; s: 1 | -1; dev: boolean; y: number; vus: number[] }
/** ph : 0 on n'est pas encore entré, 1 en cours, 2 c'est fait. st : 0 calme, 1 ça s'annonce, 2 ça frappe */
export interface Regle { k: RegleK; ph: 0 | 1 | 2; st: 0 | 1 | 2; t: number; d: number; n: number; but: number; o: Objet[]; /** fils tendus : x, y, x, y */ f: [number, number, number, number][]; w?: Wagon; /** d'où part la volée */ sx: number; sy: number; /** renforts : combien d'arrivées, prochaine, taille */ v: number; vt: number; vn: number; al: number; boss?: boolean; /** Alertes déjà données, ou coups de sifflet du voleur */ dit?: number }

/** Derrière une étagère, à l'opposé de la volée : longueur et demi-largeur */
export const OMBRE = { l: 165, w: 78 };
/** À cette distance d'un levier, d'une dalle, d'un totem ou d'une pelote, on s'en occupe */
export const PRES_OBJET = 62;
/** Le voleur de clé siffle au bout de ce temps-là, puis de plus en plus de monstres à chaque fois */
export const SIFFLE = { avant: 8, puis: 6.5 };
/** Rayon des dalles au-dessus de la lave, vague après vague. À plusieurs, une dalle est plus large quand elle a plus de places. */
const ILOTS = [92, 80, 70];
const TIENT: Partial<Record<ObjetK, number>> = { dalle: 8, totem: 2, levier: 2, pelote: 1.2 };
/** Ce qu'une erreur coûte, en part de la vie */
export const PEINE = { volee: .34, lave: .1, wagon: .3, fil: .12 };
const VITE_W = 440, VOIE = 215;

// ---------- le plan : où poser les choses. Même graine, même salle.
export function tireRegles(graine: number, d: DonjonId): RegleK[] {
  const s: Seeded = { rs: (graine ^ 0x51ed27) | 0 }, a = pick(s, COMMUNES), b = pick(s, COMMUNES.filter((k) => k !== a)); return [a, a, SIGNATURE[d], b]; // la case 0 ne sert pas
}
/** Endroits réservés aux objets de la règle : ni piège ni rocher dessus */
export function placesDe(k: RegleK, q: Rect, s: Seeded, arene = false): { x: number; y: number }[] {
  const p = (x: number, y: number, e = 0) => ({ x: Math.round(q.x + x + between(s, -e, e)), y: Math.round(q.y + y + between(s, -e, e)) }), mele = <T>(l: T[]) => l.map((v) => [rand(s), v] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  if (k === 'cachette') return arene ? [p(215, 235, 14), p(685, 235, 14), p(215, 500, 14), p(685, 500, 14)] : mele([p(150, 150, 12), p(330, 200, 12), p(510, 150, 12), p(205, 325, 12), p(455, 325, 12)]).slice(0, 4);
  if (k === 'lave') return arene ? Array.from({ length: 12 }, (_, i) => p(130 + i % 4 * 213, 165 + Math.floor(i / 4) * 200, 16)) : Array.from({ length: 8 }, (_, i) => p(95 + i % 4 * 157, 140 + Math.floor(i / 4) * 215, 13));
  if (k === 'dalles') return mele([p(150, 180, 20), p(510, 180, 20), p(330, 265, 20), p(150, 360, 14), p(510, 360, 14)]).slice(0, 3);
  if (k === 'totems') return mele([p(82, 110), p(578, 110), p(82, 400), p(578, 400)]).slice(0, 3);
  if (k === 'aiguillages') return arene ? [p(96, 290), p(804, 470)] : rand(s) < .5 ? [p(96, 345), p(564, 345)] : [p(564, 345), p(96, 345)];
  return [];
}

// ---------- poser la règle
/** La salle où l'on en est */
const piece = (L: Donjon): Rect => planDonjon(L.graine, L.d).rects[L.salle * 2];
const objet = (g: Game, k: ObjetK, o: { x: number; y: number }, st = 0): Objet => ({ id: g.next++, k, x: o.x, y: o.y, st, pr: 0 });
const vide = (k: RegleK): Regle => ({ k, ph: 0, st: 0, t: 0, d: 1, n: 0, but: 1, o: [], f: [], sx: 0, sy: 0, v: 0, vt: 0, vn: 0, al: 0 });
/** Combien de fois la foule du début on garde : le reste arrive en renfort */
export const PART = .68;
/** Prépare la salle où l'on va entrer. n : monstres prévus */
export function poseSalle(g: Game, L: Donjon, P: Plan, n: number): void {
  const k = P.regles[L.salle], r = P.rects[L.salle * 2], R = L.regle = vide(k), l = P.lieux[L.salle], J = g.players.length, ex = P.rects[L.salle * 2 + 1].x + 98; R.vn = Math.max(3, Math.round(n * .18)); R.v = 3; R.vt = 7;
  if (k === 'cachette') { R.o = l.map((q) => objet(g, 'etagere', q, 1)); R.but = 3; R.sx = r.x + r.w / 2; R.sy = r.y - 300; R.t = R.d = 6; }
  if (k === 'lave') { R.o = l.map((q) => objet(g, 'ilot', q)); R.but = 3; R.t = R.d = 5; }
  if (k === 'dalles') { R.but = J > 3 ? 3 : J > 1 ? 2 : 1; R.o = l.slice(0, R.but).map((q) => objet(g, 'dalle', q)); R.v = 4; R.vt = 4; }
  if (k === 'totems') { R.but = J > 3 ? 3 : 2; R.o = l.slice(0, R.but).map((q) => objet(g, 'totem', q)); const e = L.d === 'biblio' ? 'encrier' : L.d === 'volcan' ? 'gril' : L.d === 'mine' ? 'wagonnet' : 'sauteuse', m = addMob(g, e, r.x + r.w / 2, r.y + 170, true); m.hp = m.max = m.max * (.55 + .16 * equipe(g)); m.fixe = m.dort = m.prot = true; }
  if (k === 'cle') { const m = addMob(g, 'gobelin', r.x + r.w / 2, r.y + 120); m.hp = m.max = vieDe(g, 'gobelin') * 6 * (.55 + .16 * equipe(g)); m.fixe = m.dort = m.vole = true; m.stT = 3; R.al = m.id; R.v = 0; R.t = R.d = SIFFLE.avant; R.dit = 0; }
  if (k === 'aiguillages') { R.but = J > 1 ? 3 : 2; R.o = [...l.map((q, i) => objet(g, 'levier', q, i ? 0 : 1)), objet(g, 'gravats', { x: ex, y: r.y + 44 }, R.but)]; R.w = { st: 0, t: 3, d: 3, s: 1, dev: false, y: r.y + VOIE, vus: [] }; }
  if (k === 'fils') { // trois rangs, et le passage change de côté à chaque fois
    const bas = P.rects[L.salle * 2 - 1].x + 98 < r.x + r.w / 2; for (let i = 0; i < 3; i++) { const y = r.y + 388 - i * 116, d = (bas ? i % 2 === 0 : i % 2 === 1), T = 138, x = d ? r.x + r.w - T : r.x + T; R.f.push(d ? [r.x + 4, y, x, y - 8] : [x, y - 8, r.x + r.w - 4, y]); }
    R.o = [objet(g, 'pelote', { x: bas ? r.x + 92 : r.x + r.w - 92, y: r.y + 74 })]; R.v = 0;
  }
}
/** Vie du boss selon le donjon : casque et fils font déjà durer le combat. À quatre joueurs et plus, il est plus solide. */
export const VIE_SALLE: Record<DonjonId, number> = { biblio: 1.1, volcan: 1, arachnides: .88, mine: .75 };
export const vieBoss = (d: DonjonId, joueurs: number): number => VIE_SALLE[d] * (joueurs > 3 ? 1.12 : 1);
const equipe = (g: Game): number => g.players.reduce((a, p) => a + p.heroes.length, 0);
/** La grille de l'arène s'est refermée : ce que le boss va utiliser */
export function poseBoss(g: Game, L: Donjon, P: Plan, b: Mob | undefined): void {
  const k = SIGNATURE[L.d], r = P.rects[8], R = L.regle = vide(k), l = P.lieux[4]; R.ph = 1; R.boss = true; R.but = 0; if (b) b.hp = b.max = b.max * vieBoss(L.d, g.players.length);
  if (k === 'cachette') R.o = l.map((q) => objet(g, 'etagere', q, 1)); if (k === 'lave') R.o = l.map((q) => objet(g, 'ilot', q));
  if (k === 'aiguillages') { R.o = l.map((q, i) => objet(g, 'levier', q, i ? 0 : 1)); R.w = { st: 0, t: 1e9, d: 1, s: 1, dev: false, y: r.y + r.h / 2, vus: [] }; if (b) b.casq = true; }
}
/** On vient d'entrer. La salle ne dit plus sa règle : aux joueurs de la comprendre (choix de l'auteur du jeu, le 30/12/2026). */
export function reveilSalle(L: Donjon): void { const R = L.regle; if (R && !R.ph) R.ph = 1; }

// ---------- déroulé
/** Un pas de la règle en cours. Vrai : la salle n'attend plus que ses derniers monstres */
export function regleStep(g: Game, L: Donjon, P: Plan): boolean {
  const R = L.regle; if (!R) return true; if (R.ph !== 1) return R.ph === 2; const act = up(g), r = P.rects[L.salle * 2]; if (!act.length) return false;
  if (R.k === 'cachette') cachette(g, L, R, act); else if (R.k === 'lave') lave(g, R, act); else if (R.k === 'fils') fils(g, L, R, act, r); else if (R.k === 'aiguillages') wagons(g, L, R, P, act, r);
  if (!R.boss) {
    if (R.k === 'dalles' || R.k === 'totems') { for (const o of R.o) if (!o.st && tient(g, o, act)) { o.st = 1; R.n++; fx(g, o.k === 'dalle' ? 'declic' : 'totem', o.x, o.y); } if (R.k === 'totems' && R.n >= R.but) for (const m of g.mobs) if (m.prot) { m.prot = false; m.vuln = Math.max(m.vuln, 6); fx(g, 'nu', m.x, m.y); } }
    if (R.k === 'cle') { const m = g.mobs.find((q) => q.id === R.al && q.hp > 0); if (m) siffle(g, R, m, r); else R.n = R.but; }
    renforts(g, R, r); if (R.n >= R.but) { R.ph = 2; R.st = 0; for (const o of R.o) if (o.k === 'ilot') o.st = 0; fx(g, 'reussi', r.x + r.w / 2, r.y + r.h / 2); }
  }
  return R.ph as number === 2;
}
/** Une équipe reste à côté : ça avance. Elle part : ça redescend doucement, sauf pour les dalles */
function tient(g: Game, o: Objet, act: Party[]): boolean {
  const l = act.filter((p) => d2(p, o) < PRES_OBJET * PRES_OBJET); for (const p of l) p.serre = Math.max(p.serre ?? 0, .2);
  const a = o.pr; o.pr = Math.max(0, Math.min(1, o.pr + (l.length ? DT / TIENT[o.k]! : o.k === 'dalle' ? 0 : -DT / 4))); if (a < 1 && o.pr >= 1) tenu(g, o); return o.pr >= 1;
}
/** D'autres monstres arrivent tant que la règle n'est pas remplie */
function renforts(g: Game, R: Regle, r: Rect): void { if (R.v <= 0 || R.n >= R.but) return; R.vt -= DT; const l = g.mobs.filter((m) => m.hp > 0).length; if (R.vt > 0 && l > 2) return; if (l > R.vn * 3.2) return; R.v--; R.vt = 7.5; arrive(g, R.vn, r); }
/** Le voleur court toujours : il appelle à l'aide, et chaque fois un peu plus fort. Jamais plus de monstres que la salle n'en supporte. */
function siffle(g: Game, R: Regle, m: Mob, r: Rect): void {
  R.t -= DT; if (R.t > 0) return; R.t = R.d = SIFFLE.puis; const l = g.mobs.filter((q) => q.hp > 0).length, n = Math.min(Math.round(R.vn * (.9 + .3 * R.dit!)), R.vn * 5 - l); R.dit!++; fx(g, 'appelle', m.x, m.y); if (n > 0) arrive(g, n, r);
}
/** Des monstres du donjon, loin des équipes */
function arrive(g: Game, n: number, r: Rect): void {
  const L = g.lieu as Donjon, l = DONJONS[L.d].mobs.filter((q) => q[0] !== 'cocon').flatMap((q) => Array<MobId>(q[1] * Math.min(2, q[2])).fill(q[0])); for (let i = 0; i < n; i++) { let q = { x: 0, y: 0 }; for (let t = 0; t < 12; t++) { q = { x: between(g, r.x + 40, r.x + r.w - 40), y: between(g, r.y + 40, r.y + r.h - 60) }; if (up(g).every((p) => d2(p, q) > 190 * 190)) break; } const m = addMob(g, pick(g, l), q.x, q.y); m.fixe = true; if (i % 3 === 0) fx(g, 'terre', q.x, q.y); }
}
/** Une part de la vie : une erreur coûte le même prix au début et à la fin */
const perd = (g: Game, test: (h: { x: number; y: number }, p: Party) => boolean, part: number): number => { let n = 0; g.players.forEach((p, i) => { for (const h of p.heroes) if (h.dead <= 0 && test(h, p)) { n++; hurtHero(g, i, h, h.max * part, 'piege'); } }); return n; };
const mal = (g: Game): number => coupsA((g.t - (g.hors ?? 0)) / 60), serre = (act: Party[]): void => { for (const p of act) p.serre = .25; };

// ---------- « Chut ! » : la cloche, puis les livres
/** Vrai derrière cette étagère, à l'opposé de l'endroit d'où partent les livres */
export function cache(o: { x: number; y: number }, e: { x: number; y: number }, sx: number, sy: number, m = 0): boolean { const l = Math.hypot(e.x - sx, e.y - sy) || 1, c = (e.x - sx) / l, s = (e.y - sy) / l, dx = o.x - e.x, dy = o.y - e.y, a = dx * c + dy * s; return a > -6 - m && a < OMBRE.l + m && Math.abs(dy * c - dx * s) < OMBRE.w + m; }
/** L'équipe suit son chef : quand il est caché, ceux qui le serrent de près le sont aussi */
const avec = (h: { x: number; y: number }, p: Party): boolean => d2(h, p) < 120 * 120;
function cachette(g: Game, L: Donjon, R: Regle, act: Party[]): void {
  R.t -= DT; if (R.boss) { const b = g.mobs.find((m) => m.id === L.mob); if (b && R.st) { R.sx = b.x; R.sy = b.y; } }
  if (R.st) serre(act); if (R.st === 0) { if (!R.boss && (R.t <= 0 || R.t > .6 && !g.mobs.some((m) => m.hp > 0))) sonne(g, R, R.n ? 2.8 : 3.8); return; } if (R.t > 0) return;
  if (R.st === 1) { // les livres partent : seuls ceux qui sont cachés n'ont rien
    R.st = 2; R.t = R.d = .9; fx(g, 'volee', R.sx, R.sy); const E = R.o.filter((o) => o.st > 0), sur = (h: { x: number; y: number }, p?: Party) => E.some((e) => cache(h, e, R.sx, R.sy) || !!p && avec(h, p) && cache(p, e, R.sx, R.sy)); perd(g, (h, p) => !sur(h, p), PEINE.volee); for (const m of [...g.mobs]) if (m.hp > 0 && !m.prot && !MOBS[m.k].boss && !sur(m)) hurtMob(g, m, 70 * mal(g), -1);
    const n = E.map((e) => act.reduce((a, p) => a + p.heroes.filter((h) => h.dead <= 0 && cache(h, e, R.sx, R.sy, 14)).length, 0)), m = Math.max(...n), e = E[n.indexOf(m)]; if (e) { e.st = 0; fx(g, 'p-etagere', e.x, e.y); } return; // celle qui a le plus servi tombe
  }
  R.st = 0; R.n++; R.t = R.d = 5.6; if (R.boss && R.o.filter((o) => o.st).length < 2) for (const o of R.o) if (!o.st) { o.st = 1; fx(g, 'apporte', o.x, o.y); } // on en rapporte de la réserve
}
function sonne(g: Game, R: Regle, d: number): void { R.st = 1; R.t = R.d = d; fx(g, 'clochette', R.sx, R.boss ? R.sy : R.sy + 330); }
/** Le moine a bu son café : il réclame le silence */
export function silence(g: Game, m: Mob, d: number): boolean { const R = regleBoss(g, 'cachette'); if (!R) return false; R.sx = m.x; R.sy = m.y; sonne(g, R, d); fx(g, 'silence', m.x, m.y); return true; }

// ---------- « Le sol est de la lave »
/** Vrai au-dessus de la lave */
export const surIlot = (o: { x: number; y: number }, l: Objet[], m = 0): boolean => l.some((q) => q.st > 0 && d2(o, q) < (q.st + m) ** 2);
/** Les places de `d` dalles pour `n` équipes : en tout, assez pour chacune, et `libres` de plus ; sur une seule, jamais assez pour toutes */
export function placesDalles(n: number, d: number, libres: number): number[] { const max = Math.max(1, n - 1), t = Math.max(d, n + libres), b = Math.floor(t / d); return Array.from({ length: d }, (_, i) => Math.min(max, b + (i < t % d ? 1 : 0))); }
/** Chaque équipe vers une dalle où il reste une place : celles qui l'ont déjà la gardent, puis les plus proches choisissent d'abord */
export function repartit(act: { id: string; x: number; y: number }[], l: Objet[]): Map<string, Objet> {
  const m = new Map<string, Objet>(), n = new Map<Objet, number>(), pose = (id: string, o: Objet) => { m.set(id, o); n.set(o, (n.get(o) ?? 0) + 1); }; for (const p of act) { const o = l.find((q) => q.qui?.includes(p.id)); if (o) pose(p.id, o); }
  for (const { p, o } of act.filter((p) => !m.has(p.id)).flatMap((p) => l.map((o) => ({ p, o, d: d2(p, o) }))).sort((a, b) => a.d - b.d)) if (!m.has(p.id) && (n.get(o) ?? 0) < (o.pl ?? 1)) pose(p.id, o); return m;
}
/** Premier arrivé, premier servi : une équipe a sa place tant que son chef reste sur la dalle. Dalle pleine : les suivantes brûlent. */
function assoit(R: Regle, act: Party[]): void {
  const l = R.o.filter((o) => o.st > 0), sur = (p: Party, o: Objet) => d2(p, o) < (o.st + 6) ** 2, pris = new Set<string>(); for (const o of l) { o.qui = (o.qui ?? []).filter((id) => { const p = act.find((q) => q.id === id); return !!p && !pris.has(id) && sur(p, o); }); o.qui.forEach((id) => pris.add(id)); }
  for (const o of l) for (const p of act) if (!pris.has(p.id) && o.qui!.length < (o.pl ?? 1) && sur(p, o)) { o.qui!.push(p.id); pris.add(p.id); }
}
/** Ce héros est-il à l'abri : sur la dalle où son équipe a sa place, ou serré contre son chef qui y est */
const assis = (R: Regle, h: { x: number; y: number }, p: Party): boolean => R.o.some((o) => o.st > 0 && !!o.qui?.includes(p.id) && (avec(h, p) || surIlot(h, [o], 12)));
/** Des dalles qu'on a le temps d'atteindre, mais pas celle où l'on est déjà */
function allume(g: Game, R: Regle, act: Party[], n: number, r: number, pl: number[]): void {
  for (const o of R.o) { delete o.qui; delete o.pl; } const Z = pl.map((q) => Math.min(ILOTS[0], act.length > 1 ? r + (q - 2) * 8 : r)); let best: Objet[] = [], bs = 1e9;
  for (let t = 0; t < 60; t++) {
    const l = [...R.o], c: Objet[] = []; for (let i = 0; i < n; i++) c.push(l.splice(Math.floor(rand(g) * l.length), 1)[0]); let s = rand(g) * 60; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const e = dist(c[i], c[j]) - Z[i] - Z[j]; s += e < 4 ? 2000 : e < 26 ? 70 : 0; }
    const va = repartit(act, c.map((o, i) => ({ ...o, pl: pl[i] }))); for (const p of act) { const o = va.get(p.id), d = o ? dist(o, p) : 900; s += d > 270 ? (d - 270) * 4 : d < 100 ? 110 : 0; } if (s < bs) { bs = s; best = c; }
  }
  for (const o of R.o) { const i = best.indexOf(o); o.st = i < 0 ? 0 : Z[i]; if (i >= 0) { o.pl = pl[i]; o.qui = []; } }
}
function lave(g: Game, R: Regle, act: Party[]): void {
  R.t -= DT; if (R.st) { serre(act); assoit(R, act); }
  if (R.st === 0) { if (!R.boss && (R.t <= 0 || R.t > .6 && !g.mobs.some((m) => m.hp > 0))) chauffe(g, R, act, (R.n ? 3.1 : 4.1) + (act.length > 1 ? .7 : 0)); return; }
  if (R.st === 1) { if (R.t > 0) return; R.st = 2; R.t = R.d = 1.8; R.dit = 0; fx(g, 'coulee', R.o.find((o) => o.st)?.x ?? 0, R.o.find((o) => o.st)?.y ?? 0); }
  if (Math.floor(((R.d - R.t) + DT) / .45) > (R.dit ?? 0)) { R.dit = (R.dit ?? 0) + 1; perd(g, (h, p) => !assis(R, h, p), PEINE.lave); }
  if (R.t <= 0) { R.st = 0; R.n++; R.t = R.d = 5.2; for (const o of R.o) { o.st = 0; delete o.qui; delete o.pl; } }
}
/** Trois dalles, quatre au-delà de cinq équipes ; deux places de trop la première fois, une ensuite */
function chauffe(g: Game, R: Regle, act: Party[], d: number): void { const i = Math.min(2, R.n), n = act.length > 5 ? 4 : i < 2 || R.boss || act.length > 1 ? 3 : 2; R.st = 1; R.t = R.d = d; allume(g, R, act, n, ILOTS[i], placesDalles(act.length, n, i || R.boss ? 1 : 2)); fx(g, 'chauffe', act[0].x, act[0].y); }
/** Secondes laissées après la lave pour descendre des dalles : Braséro ne prépare aucune attaque spéciale avant, même blessé */
export const REPIT_LAVE = 3;
/** Le sol chauffe ou coule pendant le combat contre Braséro */
export const sousLave = (g: Game): boolean => { const R = g.lieu?.k === 'donjon' ? g.lieu.regle : null; return !!R?.boss && R.k === 'lave' && R.st > 0; };
/** Braséro renverse ses braises */
export function braises(g: Game, d: number): boolean { const R = regleBoss(g, 'lave'); if (!R) return false; chauffe(g, R, up(g), d); return true; }

// ---------- « Ne réveillez pas Mamie »
/** Distance d'un point à un fil */
export function auFil(o: { x: number; y: number }, [x, y, a, b]: readonly number[]): number { const dx = a - x, dy = b - y, q = Math.max(0, Math.min(1, ((o.x - x) * dx + (o.y - y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(o.x - x - dx * q, o.y - y - dy * q); }
function fils(g: Game, L: Donjon, R: Regle, act: Party[], r: Rect): void {
  if (R.boss) { if (R.st) { R.t -= DT; if (R.t <= 0) { if (R.st === 1) { R.st = 2; R.t = R.d = 7.5; fx(g, 'filtendu', act[0].x, act[0].y); } else { R.st = 0; R.f = []; } } } }
  else { // les monstres dorment par petits groupes : on en réveille un en s'approchant, pas toute la salle
    const lm = g.mobs.filter((m) => m.hp > 0 && m.dort), e = lm.filter((m) => m.hp < m.max || act.some((p) => d2(p, m) < 118 * 118)); if (e.length) for (const m of lm) if (e.some((q) => q === m || d2(q, m) < 92 * 92)) reveille(g, m);
    const o = R.o[0]; if (!o.st && tient(g, o, act)) { o.st = 1; R.n = R.but; R.f = []; fx(g, 'pelote', o.x, o.y); for (const m of lm) reveille(g, m); return; }
    if (!lm.length && !R.f.length) return;
  }
  if (R.boss && R.st !== 2) return; for (const p of act) for (const f of [...R.f]) if (auFil(p, f) < 13) { // touché : il casse, et tout le monde l'a senti
    R.f.splice(R.f.indexOf(f), 1); const i = g.players.indexOf(p); fx(g, 'filtouche', p.x, p.y, i); for (const h of p.heroes) if (h.dead <= 0) { h.toile = Math.max(h.toile ?? 0, 1.3); hurtHero(g, i, h, h.max * PEINE.fil, 'piege'); } p.gel = Math.max(p.gel ?? 0, 1.3); if (R.boss) continue;
    for (const m of g.mobs) if (m.dort) reveille(g, m); if (R.al++ < 3) arrive(g, Math.round(R.vn * 1.6), r);
  }
}
const reveille = (g: Game, m: Mob): void => { m.dort = false; m.atk = between(g, .3, 1.1); };
/** Mamie coupe l'arène en morceaux : un fil près de chaque équipe, et d'autres en travers */
export function tisse(g: Game, d: number): boolean {
  const R = regleBoss(g, 'fils'); if (!R) return false; const r = piece(g.lieu as Donjon), act = up(g), n = Math.min(5, 2 + act.length); R.f = []; R.st = 1; R.t = R.d = d;
  for (let i = 0; i < n; i++) { const p = act[i % act.length], v = i % 2 === (g.next % 2), u = i < act.length ? between(g, 95, 150) * (rand(g) < .5 ? 1 : -1) : between(g, -240, 240), k = Math.max(90, Math.min((v ? r.w : r.h) - 90, (v ? p.x - r.x : p.y - r.y) + u)), e = between(g, -70, 70), trou = rand(g) < .5; // un bout de fil manque : on peut toujours faire le tour
    R.f.push(v ? [Math.round(r.x + k), Math.round(r.y + (trou ? 170 : 4)), Math.round(r.x + k + e), Math.round(r.y + r.h - (trou ? 4 : 170))] : [Math.round(r.x + (trou ? 200 : 4)), Math.round(r.y + k), Math.round(r.x + r.w - (trou ? 4 : 200)), Math.round(r.y + k + e)]); }
  return true;
}

// ---------- « Les aiguillages »
/** Où est le wagon, de 0 à 1. ex : là où il quitte la voie */
export function posWagon(r: Rect, w: Pick<Wagon, 's' | 'dev' | 'y'>, ex: number, u: number): { x: number; y: number; haut: boolean } {
  const x0 = w.s > 0 ? r.x : r.x + r.w; if (!w.dev) return { x: x0 + w.s * r.w * u, y: w.y, haut: false }; const a = Math.abs(ex - x0), b = w.y - r.y - 62, l = (a + b) * u; return l < a ? { x: x0 + w.s * l, y: w.y, haut: false } : { x: ex, y: w.y - (l - a), haut: true };
}
export const LARGE = 40;
function wagons(g: Game, L: Donjon, R: Regle, P: Plan, act: Party[], r: Rect): void {
  const w = R.w!, ex = R.o.find((o) => o.k === 'gravats')?.x ?? 0, b = R.boss ? g.mobs.find((m) => m.id === L.mob && m.hp > 0) : undefined; w.t -= DT;
  if (R.boss && b && !b.casq) { R.t -= DT; if (R.t <= 0) { b.casq = true; fx(g, 'casque2', b.x, b.y); const l = R.o.find((o) => !o.st); for (const o of R.o) { o.st = o === l ? 1 : 0; o.pr = 0; } } }
  const l = R.o.find((o) => o.k === 'levier' && o.st === 1); if (l && (!R.boss || b?.casq) && tient(g, l, act)) { l.st = 2; fx(g, 'levier', l.x, l.y); if (R.boss) w.t = 0; else if (w.st === 0) w.t = Math.min(w.t, .35); }
  if (w.st === 0) {
    if (w.t > 0) return; const pris = R.o.some((o) => o.k === 'levier' && o.st === 2); w.st = 1; w.s = R.boss && b ? (b.x > r.x + r.w / 2 ? -1 : 1) : w.s > 0 ? -1 : 1; w.dev = !R.boss && pris; w.vus = []; w.t = w.d = R.boss ? 1.25 : 1.15;
    if (R.boss && b) { w.y = r.y + r.h * VOIES[[0, 1, 2].sort((i, j) => Math.abs(b.y - r.y - r.h * VOIES[i]) - Math.abs(b.y - r.y - r.h * VOIES[j]))[0]]; b.stun = Math.max(b.stun, 1.25); b.st = ''; } fx(g, 'p-wagon', w.s > 0 ? r.x + 40 : r.x + r.w - 40, w.y); return; // il le regarde arriver, c'est plus fort que lui
  }
  if (w.st === 1) { if (w.t > 0) return; w.st = 2; w.t = w.d = (w.dev ? Math.abs(ex - (w.s > 0 ? r.x : r.x + r.w)) + w.y - r.y - 62 : r.w) / VITE_W; return; }
  const q = posWagon(r, w, ex, 1 - Math.max(0, w.t) / w.d), la = (o: { x: number; y: number }, m: number) => dist(o, q) < LARGE + m; for (const p of act) if (Math.abs(p.y - w.y) < 150) p.serre = Math.max(p.serre ?? 0, .2);
  g.players.forEach((p, i) => p.heroes.forEach((h, j) => { const id = -(i * 6 + j + 1); if (h.dead > 0 || w.vus.includes(id) || !la(h, 5)) return; w.vus.push(id); hurtHero(g, i, h, h.max * PEINE.wagon, 'piege'); }));
  for (const m of [...g.mobs]) if (m.hp > 0 && m !== b && !m.dort && !w.vus.includes(m.id) && la(m, MOBS[m.k].r * .5)) { w.vus.push(m.id); hurtMob(g, m, 130 * mal(g), -1); m.stun = Math.max(m.stun, .8); }
  if (b && !w.vus.includes(b.id) && Math.abs(q.x - b.x) < 60 && Math.abs(b.y - w.y) < r.h * .16 + 24) { // en plein casque
    w.vus.push(b.id); b.casq = false; b.stun = 3; b.vuln = Math.max(b.vuln, 3); b.st = ''; R.t = R.d = 14; R.n++; fx(g, 'bong', b.x, b.y);
  }
  if (w.t > 0) return; w.st = 0; w.t = w.d = R.boss ? 1e9 : 2.5;
  if (R.boss) { if (b?.casq) for (const o of R.o) if (o.st === 2) { o.st = 1; o.pr = 0; } return; } // manqué : le même levier se rallume
  if (w.dev) { const c = R.o.find((o) => o.k === 'gravats')!, s = R.o.find((o) => o.k === 'levier' && !o.st); c.st--; R.n++; fx(g, 'gravats', c.x, c.y); for (const o of R.o) if (o.k === 'levier') { o.st = o === s ? 1 : 0; o.pr = 0; } }
}
/** Les trois voies de l'arène, de haut en bas */
export const VOIES = [.25, .5, .75];

/** La règle du boss, si c'est bien lui, dans son arène, et qu'elle ne tourne pas déjà */
const regleBoss = (g: Game, k: RegleK): Regle | null => { const R = g.lieu?.k === 'donjon' ? g.lieu.regle : null; return R?.boss && R.k === k && R.st === 0 && up(g).length ? R : null; };
/** Ce qui passe à travers la protection d'un monstre : rien pour un chef sous ses totems, un tiers sous un casque */
export const garde = (m: Mob): number => m.casq ? .3 : 1;

// ---------- le voleur de clé
/** Il court vers l'endroit le plus loin de tout le monde, s'arrête pour souffler, et se fatigue */
export function voleur(g: Game, m: Mob, w: World): void {
  if (g.lieu?.k !== 'donjon') return; const r = piece(g.lieu); m.stT -= DT; m.n += DT; if (m.stT < -1.15) m.stT = between(g, 2.4, 3.4); if (m.stT < 0) { m.st = 'souffle'; return; } m.st = '';
  const act = up(g); if (!act.length) return; const v = MOBS.gobelin.vitesse * ALLURE * Math.max(.7, 1.85 - m.n * .035) * (m.slow > 0 ? .6 : 1), loin = (x: number, y: number) => Math.min(...act.map((p) => Math.hypot(p.x - x, p.y - y))); let ba = 0, bs = -1e9;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = m.x + Math.cos(a) * 70, y = m.y + Math.sin(a) * 70; if (x < r.x + 26 || x > r.x + r.w - 26 || y < r.y + 40 || y > r.y + r.h - 26) continue; const s = Math.min(260, loin(x, y)) + (Math.cos(a) * m.ax + Math.sin(a) * m.ay) * 26 - Math.hypot(x - r.x - r.w / 2, y - r.y - r.h / 2) * .12; if (s > bs) { bs = s; ba = a; } }
  m.ax = Math.cos(ba); m.ay = Math.sin(ba); m.x += m.ax * v * DT; m.y += m.ay * v * DT; if (Math.abs(m.ax) > .2) m.face = m.ax > 0 ? 1 : -1; bounds(m, w, 9);
}

// ---------- pour les robots, et la flèche à l'écran
/** Où aller maintenant pour suivre la règle ; rien quand il suffit de se battre */
export function butSalle(g: Game, pi: number): { x: number; y: number } | null {
  const L = g.lieu; if (L?.k !== 'donjon' || !L.regle || L.regle.ph !== 1) return null; const R = L.regle, p = g.players[pi], pres = <T extends { x: number; y: number }>(l: T[]): T | null => [...l].sort((a, b) => d2(a, p) - d2(b, p))[0] ?? null;
  if (R.k === 'cachette') { if (!R.st) return null; const l = R.o.filter((o) => o.st).map((o) => { const d = Math.hypot(o.x - R.sx, o.y - R.sy) || 1; return { x: o.x + (o.x - R.sx) / d * 74, y: o.y + (o.y - R.sy) / d * 74 }; }); return pres(l); }
  if (R.k === 'lave') return R.st ? repartit(up(g), R.o.filter((o) => o.st)).get(p.id) ?? null : null;
  if (R.k === 'fils') { if (R.boss) return null; const f = [...R.f].filter((q) => q[1] < p.y + 24).sort((a, b) => b[1] - a[1])[0]; if (f) { const r = piece(L), x = f[0] - r.x < 20 ? (f[2] + r.x + r.w) / 2 : (f[0] + r.x) / 2; return Math.abs(p.x - x) > 24 ? { x, y: Math.max(f[1] + 44, Math.min(p.y, f[1] + 60)) } : { x, y: f[1] - 48 }; } return R.o[0]; }
  if (R.k === 'aiguillages') { const l = R.o.find((o) => o.k === 'levier' && o.st === 1), b = R.boss ? g.mobs.find((m) => m.id === L.mob) : null; return R.boss && !b?.casq ? null : l ?? null; }
  if (R.k === 'dalles') { const l = R.o.filter((o) => !o.st); return l[pi % Math.max(1, l.length)] ?? null; }
  if (R.k === 'totems') return pres(R.o.filter((o) => !o.st)); return g.mobs.find((m) => m.id === R.al && m.hp > 0) ?? null;
}

// ---------- ce que voit l'écran
/** sorte, étape, frappe, avancée en %, fait, à faire, objets, fils, wagon (étape, avancée, sens, dévié, voie), source de la volée, boss */
export interface RegleSnap { k: RegleK; ph: number; st: number; u: number; n: number; but: number; /** numéro, sorte, x, y, étape, avancée ; pour une dalle de lave : ses places, puis les rangs des équipes qui en ont une */ o: [number, ObjetK, number, number, number, number, number[]?][]; f?: [number, number, number, number][]; w?: [number, number, number, number, number]; s?: [number, number]; b?: 1 }
export const regleSnap = (L: Donjon, equipes: { id: string }[] = []): RegleSnap | undefined => { const R = L.regle; if (!R) return undefined; const pc = (t: number, d: number) => Math.max(0, Math.min(100, Math.round((1 - t / d) * 100))); return { k: R.k, ph: R.ph, st: R.st, u: R.st ? pc(R.t, R.d) : 0, n: R.n, but: R.but, o: R.o.map((o): RegleSnap['o'][number] => o.k === 'ilot' && o.st ? [o.id, o.k, o.x, o.y, o.st, o.pl ?? 1, (o.qui ?? []).map((id) => equipes.findIndex((p) => p.id === id))] : [o.id, o.k, o.x, o.y, o.st, Math.round(o.pr * 100)]), ...(R.f.length ? { f: R.f } : {}), ...(R.w ? { w: [R.w.st, R.w.st ? pc(R.w.t, R.w.d) : 0, R.w.s, R.w.dev ? 1 : 0, R.w.y] as [number, number, number, number, number] } : {}), ...(R.k === 'cachette' ? { s: [Math.round(R.sx), Math.round(R.sy)] as [number, number] } : {}), ...(R.boss ? { b: 1 as const } : {}) }; };
