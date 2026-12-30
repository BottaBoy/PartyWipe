// Jouer ensemble : soins et bonus partagés entre équipes proches, retour d'une équipe tombée, et ce que regarde celui qui ne joue plus.
import { EQUIPE, MOBS, type Mods, type PassiveId } from './data';
import { SIZE } from './map';
import { bounds, d2, dist, alive, refresh, type Game, type Hero, type Party } from './game';
import type { World } from './map';

/** Portée des soins et des bonus : sorts lancés, aura qui soigne tout le temps, bonus « toute l'équipe » */
export const PORTEE_AIDE = 280, PORTEE_AURA = 150, PORTEE_BONUS = 320;
/** À plusieurs, l'expérience ramassée compte un peu moins */
export const XP_GROUPE = .85;
/** Retour d'une équipe tombée : bouclier en secondes, et distance gardée avec les monstres */
export const BOUCLIER = 5, ECART_RETOUR = 290;

/** Ceux qu'un héros peut aider : toute son équipe, et les héros des autres joueurs à portée */
export const amisDe = (g: Game, p: Party, h: { x: number; y: number }, r = PORTEE_AIDE): Hero[] => g.players.flatMap((q) => q.heroes.filter((o) => o.dead <= 0 && (q === p || d2(o, h) < r * r)));

// ---------- montrer qui aide qui
type Photo = Map<Hero, number[]>;
const etat = (h: Hero): number[] => [h.hp, h.sh, h.bless, h.haste, h.armT ?? 0, h.hotT ?? 0, h.fum ?? 0, h.creme ?? 0];
export const photo = (g: Game): Photo => { const m: Photo = new Map(); for (const p of g.players) for (const h of p.heroes) if (h.dead <= 0) m.set(h, etat(h)); return m; };
/** Compare avant et après une attaque : tous ceux qu'elle a soignés ou renforcés reçoivent un trait venu de ce héros. Aucune attaque n'a besoin d'y penser. */
export function montre(g: Game, pi: number, hi: number, avant: Photo, r = PORTEE_AIDE): void {
  const h = g.players[pi].heroes[hi], soin: [number, number][] = [], bonus: [number, number][] = [];
  g.players.forEach((p, i) => p.heroes.forEach((o, j) => { const a = avant.get(o); if (o === h || !a) return; const b = etat(o); if (b[0] > a[0] + .5) soin.push([i, j]); else if (b.some((v, k) => k > 0 && v > a[k] + .3)) bonus.push([i, j]); }));
  if (soin.length) g.ev.push({ e: 'aide', k: 0, de: [pi, hi], a: soin, r }); if (bonus.length) g.ev.push({ e: 'aide', k: 1, de: [pi, hi], a: bonus, r });
}
/** Une aura soigne sans arrêt : on ne le montre que de temps en temps */
export function aura(g: Game, pi: number, hi: number, aides: [number, number][]): void {
  const h = g.players[pi].heroes[hi]; if (!aides.length || (h.lienT ?? 0) > g.t) return; h.lienT = g.t + 2.4; g.ev.push({ e: 'aide', k: 0, de: [pi, hi], a: aides, r: PORTEE_AURA });
}

// ---------- bonus « toute l'équipe » : ils valent aussi pour les équipes voisines
/** Les bonus d'équipe en vigueur : les siens, ou ceux d'un voisin s'ils sont meilleurs */
export const bonusEquipe = (p: Party): Partial<Record<PassiveId, number>> => { if (!p.recu) return p.team; const o = { ...p.team }; for (const [k, v] of Object.entries(p.recu) as [PassiveId, number][]) o[k] = Math.max(o[k] ?? 0, v); return o; };
export function partage(g: Game): void {
  if (g.players.length < 2 || (g.voisT ?? 0) > g.t) return; g.voisT = g.t + .5;
  g.players.forEach((p, i) => {
    const recu: Partial<Record<PassiveId, number>> = {}, de: number[] = [];
    if (alive(p)) g.players.forEach((q, j) => { if (q === p || !alive(q)) return; const deja = p.voisins?.includes(j), r = PORTEE_BONUS * (deja ? 1.2 : 1); if (d2(p, q) > r * r) return; let utile = false; for (const a of EQUIPE) { const l = q.team[a] ?? 0; if (l > (p.team[a] ?? 0) && l >= (recu[a] ?? 1)) { recu[a] = l; utile = true; } } if (utile) de.push(j); });
    const cle = (o?: object) => JSON.stringify(o ?? {}); if (cle(recu) === cle(p.recu) && cle(de) === cle(p.voisins ?? [])) return;
    for (const j of de) if (!p.voisins?.includes(j)) { const q = g.players[j], hi = q.heroes.findIndex((h) => h.dead <= 0); g.ev.push({ e: 'aide', k: 1, de: [j, hi], a: p.heroes.flatMap((h, n): [number, number][] => h.dead <= 0 ? [[i, n]] : []), r: PORTEE_BONUS }); }
    if (de.length) { p.recu = recu; p.voisins = de; } else { delete p.recu; delete p.voisins; } refresh(p);
  });
}
/** Ce qu'une équipe reçoit des autres, pour l'affichage : bonus, niveau, nom de celui qui le donne */
export const recus = (g: Game, p: Party): [string, number, string][] => p.recu ? (Object.entries(p.recu) as [PassiveId, number][]).map(([k, l]) => [k, l, (p.voisins ?? []).map((j) => g.players[j]).find((q) => (q?.team[k] ?? 0) === l)?.name ?? '']) : [];

// ---------- bonus de la taverne
/** Le même petit plus pour chaque héros de l'équipe */
export const plus = (base: Mods, b: Partial<Mods>): void => { for (const [k, v] of Object.entries(b) as [keyof Mods, number][]) base[k] += v; };

// ---------- regarder ailleurs, et revenir
/** Celui qui ne joue plus promène son regard : son équipe reviendra près de là. Un spectateur, lui, ne fait que regarder. */
export function regarde(g: Game, id: string, x: number, y: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return; const o = { x: Math.max(0, Math.min(SIZE, x)), y: Math.max(0, Math.min(SIZE, y)) }, p = g.players.find((q) => q.id === id);
  if (p) { if (!alive(p)) p.oeil = o; return; } if (g.mj?.id === id) return; (g.yeux ??= {})[id] = o;
}
/** Une équipe à terre : elle suit ce que regarde son joueur, sinon l'équipe debout la plus proche */
export function errance(g: Game, p: Party, dt: number): void {
  if (p.oeil && p.on) { p.x = p.oeil.x; p.y = p.oeil.y; return; }
  const o = g.players.filter((q) => q !== p && alive(q)).sort((a, b) => d2(a, p) - d2(b, p))[0]; if (o) { p.x += (o.x + 40 - p.x) * dt * .8; p.y += (o.y - p.y) * dt * .8; }
}
/** L'endroit sûr le plus proche : loin des monstres, hors des zones rouges, sur le terrain. S'il n'y en a pas, le moins mauvais. */
export function abri(g: Game, w: World, o: { x: number; y: number }, ecart = ECART_RETOUR): { x: number; y: number } {
  let best = { x: o.x, y: o.y }, bs = -1e9; const l = g.mobs.filter((m) => m.hp > 0 && !MOBS[m.k].invincible && Math.abs(m.x - o.x) < 1500 && Math.abs(m.y - o.y) < 1500), zs = g.zones.filter((z) => z.foe);
  for (let i = 0; i < 97; i++) {
    const n = i ? 1 + Math.floor((i - 1) / 16) : 0, a = i / 16 * 6.283 + n * .2, q = { x: o.x + Math.cos(a) * n * 115, y: o.y + Math.sin(a) * n * 115 }; bounds(q, w, 14); bounds(q, w, 14);
    let m = 1e9; for (const k of l) m = Math.min(m, dist(k, q) - (MOBS[k.k].boss ? 90 : 0)); for (const z of zs) m = Math.min(m, dist(z, q) - z.r + ecart - 40);
    const s = Math.min(m, ecart) * 6 - dist(q, o); if (s > bs) { bs = s; best = q; }
  }
  return best;
}
/** Un héros revient. Toute l'équipe était à terre : elle repart d'un endroit sûr, chacun avec son bouclier. */
export function retour(g: Game, p: Party, h: Hero, w: World): void {
  if (!alive(p) && g.bat === undefined) { const q = abri(g, w, p); p.x = q.x; p.y = q.y; p.dx = 0; p.dy = -1; p.wipe = true; } delete p.oeil;
  h.dead = 0; h.hp = h.max * (g.bat === undefined ? .7 : 1); /* au château, on repart en pleine forme */ h.x = p.x; h.y = p.y; if (p.wipe) h.inv = BOUCLIER; if (p.heroes.every((o) => o.dead <= 0)) delete p.wipe;
}
/** Pas encore remis en jeu : combien de temps il reste à l'abri */
export const couvert = (p: Party): number => p.heroes.reduce((a, h) => Math.max(a, h.dead <= 0 ? h.inv ?? 0 : 0), 0);
