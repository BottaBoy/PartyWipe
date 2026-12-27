// La première leçon : une vraie petite partie, menée par Dom Robusta. Chaque étape apprend un seul geste, et attend qu'il soit fait.
// On ne peut pas y tomber avant la fin. À la fin, on ne peut pas ne pas y tomber.
import { TRACKS, xpNeed, type HeroId, type MobId, type Track } from './data';
import { DT, RING, SWEET, addMob, alive, d2, dist, givesLevels, newGame, tombeHero, worldOf, zone, type Game, type Party, type Zone } from './game';
import { graineDe } from './regions';
import { ultime } from './ultimes';
export const LECONS = ['marche', 'frappe', 'cercle', 'niveau', 'coffre', 'rouge', 'fete', 'fin'] as const;
export type Lecon = typeof LECONS[number];
/** e : étape ; n : ce qui est déjà fait ; t : secondes passées dans l'étape */
export interface Tuto { e: number; n: number; t: number; /** Le temps s'arrête, le cercle au bon endroit */ gel?: boolean; /** Dernier coup : 1 réussi, −1 raté */ mot?: 1 | -1; /** Zone montrée, et prochain événement de l'étape */ z?: number; dans?: number; /** Monstres vaincus au début de l'étape */ k?: number }
/** Ce qu'il faut faire à chaque étape, et l'or du coffre, que le serveur donne pour de bon */
export const BUT: Record<Lecon, number> = { marche: 2, frappe: 3, cercle: 3, niveau: 1, coffre: 1, rouge: 3, fete: 25, fin: 1 }, OR_TUTO = 40;
export const EQUIPE_TUTO: HeroId[] = ['chevalier', 'archere'];
/** Une plaine dégagée entre le camp et le premier coffre */
export const GRAINE_TUTO = graineDe('plaine', 4242);
export const leconDe = (g: Game): Lecon | null => g.tuto ? LECONS[Math.min(g.tuto.e, LECONS.length - 1)] : null;
const BRAVO = ['Bravo !', 'Bien joué !', 'Joli !', 'Et voilà !', 'Pas mal !'];
const premier = (g: Game) => worldOf(g.seed).places.find((p) => p.k === 'coffre')!;

export function newTuto(id: string, name: string): Game {
  const zero = Object.fromEntries((Object.keys(TRACKS) as Track[]).map((k) => [k, 0])) as Record<Track, number>;
  const g = newGame(GRAINE_TUTO, [{ id, name, heroes: EQUIPE_TUTO.map((h) => ({ id: h, up: zero, items: [] })), owned: [...EQUIPE_TUTO], pity: 0 }]);
  g.tuto = { e: 0, n: 0, t: 0 }; for (const p of worldOf(g.seed).places) g.used[p.id] = 1e9; // les autres lieux dorment : une chose à la fois
  return g;
}
/** Un monstre à cette distance, du côté où il y a de la place */
function pose(g: Game, p: Party, k: MobId, a: number, r: number, vie = 1): void { const m = addMob(g, k, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * .9); m.hp = m.max = m.max * vie; }
/** Un rond de lumière où aller. Il ne s'éteint pas tant qu'on n'y est pas. */
function rond(g: Game, x: number, y: number): void { g.tuto!.z = g.next; zone(g, { k: 'sainte', x: Math.round(x), y: Math.round(y), r: 58, dur: 2, every: 9, next: 9 }); }
const passe = (g: Game): void => { const T = g.tuto!; T.e++; T.n = T.t = 0; T.mot = T.dans = T.z = T.k = undefined; T.gel = false; g.zones = g.zones.filter((z) => z.k !== 'sainte'); if (T.e < LECONS.length - 1) g.ev.push({ e: 't', t: BRAVO[T.e % BRAVO.length], s: 'bien' }); };
const bloque = (p: Party, de = 0): void => p.heroes.forEach((h, i) => { if (i >= de) for (const s of h.sk) { s.cd = Math.max(s.cd, 2); s.ring = 0; } });

/** Vers où aller en ce moment, ou de quoi s'éloigner. Rien quand il n'y a pas à bouger. */
export function butTuto(g: Game): [number, number] | null {
  const T = g.tuto!, p = g.players[0], k = leconDe(g), z = g.zones.find((q) => q.id === T.z), vers = (q?: { x: number; y: number }): [number, number] | null => q ? [q.x - p.x, q.y - p.y] : null;
  if (k === 'marche') return vers(z); if (k === 'coffre') return vers(premier(g)); if (k === 'frappe') return vers([...g.mobs].sort((a, b) => d2(a, p) - d2(b, p))[0]);
  return k === 'rouge' && z ? d2(z, p) < 100 ? [120, 0] : [(p.x - z.x) * 9, (p.y - z.y) * 9] : null;
}

/** À la place du directeur : ni vague, ni boss, ni mission. En fin de pas, pour voir les attaques qui viennent de partir. */
export function tutoStep(g: Game): void {
  const T = g.tuto!, p = g.players[0], k = LECONS[T.e], premiere = T.t === 0, fini = () => T.n >= BUT[k]; T.t += DT;
  // personne ne tombe avant la dernière leçon, et les niveaux attendent la leur
  if (k !== 'fin') for (const h of p.heroes) { if (h.dead > 0) h.dead = .01; h.hp = Math.max(h.hp, h.max * .4); }
  p.xp = Math.min(p.xp, xpNeed(p.lvl) * .55);
  if (k !== 'cercle' && k !== 'fete' && k !== 'fin') bloque(p);
  const cible = premier(g), a = Math.atan2(cible.y - p.y, cible.x - p.x), z = g.zones.find((q) => q.id === T.z) as Zone | undefined;
  if (z?.k === 'sainte') z.t = z.dur / 2;
  if (k === 'marche') {
    if (premiere) rond(g, p.x + Math.cos(a) * 165, p.y + Math.sin(a) * 165);
    else if (z && dist(p, z) < 46) { g.zones = g.zones.filter((q) => q !== z); g.ev.push({ e: 'x', k: 'source', x: z.x, y: z.y, p: 0 }); if (++T.n >= BUT.marche) { passe(g); return; } const b = a + 1.9; rond(g, p.x + Math.cos(b) * 170, p.y + Math.sin(b) * 150); }
  } else if (k === 'frappe') {
    if (premiere) { T.k = p.kills; for (let i = 0; i < 3; i++) pose(g, p, 'escargot', a + (i - 1) * .5, 300); }
    T.n = Math.min(BUT.frappe, p.kills - (T.k ?? 0)); if (fini()) passe(g);
    else if (!g.mobs.length) pose(g, p, 'escargot', a, 280); // il s'est perdu : un autre prend sa place
  } else if (k === 'cercle') {
    const [un] = p.heroes; bloque(p, T.n ? 9 : 1); for (const h of p.heroes) for (const s of h.sk) s.cd = Math.min(s.cd, T.n || h === un ? 2.4 : 9);
    if (g.mobs.length < 4 && (T.dans = (T.dans ?? 0) - DT) <= 0) { T.dans = .9; pose(g, p, 'gelee', a + (g.mobs.length - 1.5) * 1.3, premiere ? 230 : 300, 3); }
    for (const e of g.ev) if (e.e === 's' && e.p === 0) { T.mot = e.ok ? 1 : -1; if (e.ok) T.n++; else T.k = (T.k ?? 0) + 1; }
    if (!T.n && un.sk[0].ring >= RING * (SWEET[0] + .1)) T.gel = true; // la première fois, le cercle attend
    if (fini() || (T.k ?? 0) >= 6) passe(g);
  } else if (k === 'niveau') {
    if (premiere) givesLevels(g, p, 1); else if (!p.pend && !p.cards) passe(g);
  } else if (k === 'coffre') {
    if (premiere) { delete g.used[cible.id]; pose(g, p, 'escargot', a - .5, 330); pose(g, p, 'escargot', a + .5, 360); }
    if (d2(p, cible) < 52 * 52) { g.used[cible.id] = -1; p.gold += OR_TUTO; g.ev.push({ e: 'x', k: 'coffre', x: cible.x, y: cible.y, p: 0 }, { e: 'coffre', to: p.id, quoi: 'or', hero: null, or: OR_TUTO }); passe(g); }
  } else if (k === 'rouge') {
    if (premiere) T.dans = 2.6;
    if (!z) { if ((T.dans! -= DT) <= 0) { T.z = g.next; zone(g, { k: 'alerte', x: Math.round(p.x), y: Math.round(p.y), r: 92, dur: T.n ? 1.9 : 2.5, foe: true, mob: -1, w: 1 }); } }
    else if (z.t >= z.dur - DT * 1.5) { const pris = p.heroes.filter((h) => dist(h, z) < z.r + 6); T.mot = pris.length ? -1 : 1; T.z = undefined; T.dans = 1.5; for (const h of pris) { h.hp -= h.max * .12; h.hit = .14; g.ev.push({ e: 'o', x: h.x, y: h.y, v: Math.round(h.max * .12) }); } if (!pris.length && ++T.n >= BUT.rouge) passe(g); }
  } else if (k === 'fete') {
    if (premiere) { T.k = p.kills; p.heroes.forEach((_, i) => ultime(g, 0, p.heroes[i])); }
    for (const h of p.heroes) for (const s of h.sk) s.cd = Math.min(s.cd, 3.2);
    T.n = Math.min(BUT.fete, p.kills - (T.k ?? 0)); if (T.t > 1.6 && g.mobs.length < 16 && (T.dans = (T.dans ?? 0) - DT) <= 0) { T.dans = .16; pose(g, p, (['escargot', 'gelee', 'escargot', 'poule'] as const)[Math.floor(T.t * 6) % 4], T.t * 2.4, 340, .8); }
    if (fini() || T.t > 24) passe(g);
  } else { // le Roi Escargot, puis un rond rouge plus grand que l'écran
    const roi = g.mobs.find((m) => m.k === 'roiescargot');
    if (premiere) { for (const m of g.mobs) m.peur = 9; pose(g, p, 'roiescargot', p.x > 2100 ? 2.3 : .85, 235, 9); T.dans = 5.5; }
    if (roi) roi.atk = 1; // il se retient : c’est le rond rouge qui conclut
    if (T.dans === undefined) return;
    if ((T.dans -= DT) > 0 && T.dans < 3.2 && !z) { T.z = g.next; zone(g, { k: 'alerte', x: Math.round(p.x), y: Math.round(p.y), r: 640, dur: 3.2, foe: true, mob: -1, w: 1 }); }
    if (T.dans <= 0) { T.dans = undefined; for (const h of p.heroes) if (alive(p) && h.dead <= 0) tombeHero(g, 0, h, 'roiescargot'); if (g.over) g.over = { ...g.over, cause: 'une leçon un peu trop pratique.' }; }
  }
}
