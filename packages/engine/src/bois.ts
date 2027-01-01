// Le Bois Éteint : il fait noir partout. On ramasse des torches, on rallume quatre grandes lanternes, puis l'Éteignoir descend compter les bougies.
import { ALLURE, MOBS } from './data';
import { DT, addMob, dist, givesLevels, healHero, ouvreCoffre, rollItem, spawnPos, strike, worldOf, zone, type Game, type Mob, type Party } from './game';
import { age, annonce, arene, chose, coin, fermeArene, fx, offre, pluie, say, tenu, up, type Arene, type Chose } from './events';
import { compte } from './contrats';
import { estDonjon } from './donjon';
import { enBois } from './lumiere';
import { disent } from './repliques';
import { SIZE } from './map';
import { between, pick, rand } from './rng';

/** Distance pour allumer une lanterne et secondes qu'il y faut ; pour ramasser une torche ; pour rallumer une grande bougie, et secondes */
export const PRES_LANT = 100, ALLUME = 3, PRES_TORCHE = 64, PRES_BOUG = 68, RALLUME = 1.1;
/** Ce que dure une torche, et le plus qu'on puisse garder d'avance. Ce que donne une luciole. Secondes entre deux torches nouvelles, par équipe. */
export const TORCHE_T = 24, TORCHE_MAX = 60, LUCIOLE_T = 7, SEMIS_T = 10;
/** Il ne descend jamais avant `RONDE_B` secondes de partie : il finit sa ronde. À `SEUL_B` secondes de partie, l'Éteignoir vient tout seul. Rayon de son arène. Secondes où il reste ébloui. */
export const RONDE_B = 180, SEUL_B = 900, ARENE_B = 400, EBLOUI = 4.4;
const MI = SIZE / 2;

/** ph : on cherche, il arrive, il est là, c'est fini. n : lanternes allumées. t : secondes avant qu'il arrive. sem : pour chaque équipe, secondes avant une nouvelle torche. sans : dernière fois qu'on a dit qu'il faut une torche */
export interface Bois { ph: 'cherche' | 'vient' | 'duel' | 'fete'; n: number; t: number; sem: number[]; sans: number; mot?: boolean; seul?: boolean }
const de = (g: Game, k: Chose['k']): Chose[] => (g.choses ?? []).filter((c) => c.k === k), ote = (g: Game, k: Chose['k']): void => { g.choses = (g.choses ?? []).filter((c) => c.k !== k); };
function etat(g: Game): Bois {
  if (g.bois) return g.bois; worldOf(g.seed).lant!.forEach((l, i) => chose(g, 'lanterne', l.x, l.y, { nom: String(i) }));
  return g.bois = { ph: 'cherche', n: 0, t: 0, sem: g.players.map((_, i) => .5 + i * .3), sans: -99 };
}
/** Monstres visés, en multiple : on se bat moins bien à tâtons */
export const fouleN = (g: Game): number => !g.bois ? 1 : g.bois.ph === 'vient' ? g.bois.t > 8 ? .84 : .45 : g.bois.ph === 'fete' ? 1 : .84;

// ---------- à chaque pas, dehors
export function boisStep(g: Game): void {
  if (!enBois(g)) return; const B = etat(g), P = up(g);
  if (!B.mot && g.t > 4) { B.mot = true; annonce(g, 'bois', 'Rallumez les quatre grandes lanternes. Il faut une torche pour chacune, et elle éclaire plus loin en attendant. On ne frappe que ce qu’on voit.'); }
  torches(g, B, P); for (const c of de(g, 'lanterne')) if (c.st === 2) for (const p of P) if (dist(p, c) < 220) for (const h of p.heroes) if (h.dead <= 0) healHero(g, h, h.max * .009 * DT, true);
  if (B.ph === 'fete') return; if (B.ph === 'vient') { const a = Math.ceil(B.t / 4); B.t -= DT; if (B.t > 8 && Math.ceil(B.t / 4) < a) for (const p of P) volee(g, p); if (B.t <= 0) duelBois(g, B); return; } // il finit sa ronde : la lumière attire tout ce qui vole
  if (age(g) >= SEUL_B && !B.seul) { B.seul = true; say(g, 'L’Éteignoir en a assez d’attendre. Il a vu de la lumière.', 'boss'); duelBois(g, B); return; }
  lanternes(g, B, P);
}
/** Il y a toujours une torche pas loin. Pas deux, sinon ce n'est plus la nuit. */
function torches(g: Game, B: Bois, P: Party[]): void {
  for (const c of de(g, 'torche')) { const p = P.find((q) => dist(q, c) < PRES_TORCHE); if (p) { g.choses!.splice(g.choses!.indexOf(c), 1); prend(g, p, TORCHE_T); fx(g, 'torche', c.x, c.y, g.players.indexOf(p)); } else if (P.length && P.every((q) => dist(q, c) > 1100)) g.choses!.splice(g.choses!.indexOf(c), 1); }
  g.players.forEach((p, i) => {
    if (!P.includes(p)) return; B.sem[i] = (B.sem[i] ?? 1) - DT; if (B.sem[i] > 0) return; const la = de(g, 'torche').filter((c) => dist(c, p) < 620).length; if (la >= 2) { B.sem[i] = 1.5; return; }
    const q = coin(g, { x: p.x, y: p.y, dx: p.dx, dy: p.dy }, la ? 330 : 230, la ? 540 : 400, 46, 120); chose(g, 'torche', q.x, q.y); B.sem[i] = la ? SEMIS_T : 2.5;
  });
}
/** Cette équipe a de la lumière pour quelques secondes de plus */
export function prend(g: Game, p: Party, s: number): void { p.torche = Math.min(TORCHE_MAX, (p.torche ?? 0) + s); if (!p.torN) { p.torN = 1; say(g, 'Une torche ! On voit plus loin. Pas longtemps.', 'bien', p.id); } }
/** Une luciole s'éteint : elle laisse sa lumière à ceux qui sont tout près */
export function lucioleEteinte(g: Game, m: Mob): void { if (!enBois(g)) return; for (const p of up(g)) if (dist(p, m) < 300) { prend(g, p, LUCIOLE_T); fx(g, 'torche', m.x, m.y, g.players.indexOf(p)); } }
function lanternes(g: Game, B: Bois, P: Party[]): void {
  for (const c of de(g, 'lanterne')) {
    if (c.st === 2) continue; const la = P.filter((p) => dist(p, c) < PRES_LANT), feu = la.some((p) => (p.torche ?? 0) > 0); c.st = feu ? 1 : la.length ? 3 : 0; c.pr = Math.max(0, Math.min(1, c.pr + (feu ? DT / ALLUME : -DT / 2)));
    if (c.st === 3 && g.t - B.sans > 9) { B.sans = g.t; for (const p of la) say(g, 'Il faut une torche allumée pour cette lanterne.', 'info', p.id); } if (c.pr >= 1) { tenu(g, c); allume(g, B, c, P); return; }
  }
}
/** Quelques papillons autour d'une équipe, moins s'il y en a déjà beaucoup */
function volee(g: Game, p: Party): void { if (g.mobs.filter((m) => m.hp > 0 && dist(m, p) < 700).length > 16) return; const a = rand(g) * 6.283; for (let j = 0; j < 4; j++) { const q = spawnPos(g, p, a + j * .3, 420); addMob(g, 'papillon', q.x, q.y); } }
function allume(g: Game, B: Bois, c: Chose, P: Party[]): void {
  const porte = P.filter((p) => dist(p, c) < PRES_LANT * 1.2 && (p.torche ?? 0) > 0).sort((a, b) => b.torche! - a.torche!)[0]; if (porte) porte.torche = 0; // une torche par lanterne : elle reste dedans
  const min = age(g) / 60; c.st = 2; c.pr = 0; B.n++; fx(g, 'lanterne', c.x, c.y, B.n); pluie(g, c.x, c.y + 50, 14, 6 + Math.round(min * .9), 4 + Math.round(min * 1.3), 90); disent(g, 'coffre');
  for (const p of P) if (dist(p, c) < 700) { const n = Math.round(6 + min * .8); for (let j = 0; j < n; j++) { const q = spawnPos(g, p, j / n * 6.283, 400); addMob(g, 'papillon', q.x, q.y); } } // la lumière attire du monde
  if (B.n >= 4) { B.ph = 'vient'; B.t = Math.max(8, Math.min(60, RONDE_B - age(g))); annonce(g, 'lanternes', B.t > 12 ? 'Les quatre lanternes brûlent. L’Éteignoir finit sa ronde, puis il descend. En attendant, tous les papillons du bois arrivent.' : 'Les quatre lanternes brûlent. Quelqu’un descend compter les bougies. Il n’est pas content.'); return; }
  annonce(g, `lanterne:${B.n}`, `Encore ${4 - B.n}. ${B.n === 1 ? 'La torche est restée dans la lanterne, il en faut une autre. Près de cette lumière, on se soigne un peu.' : 'La lumière attire les papillons. Ils ont faim.'}`); if (B.n === 2) ouvreCoffre(g, c.x, c.y + 60);
}

// ---------- le Tireur timide
/** Il reste dans le noir, à cette distance du héros le plus proche ; il tire jusqu'à celle-là. Secondes où l'on voit ses yeux s'écarquiller avant le tir, et combien ils sont au plus par équipe. */
export const LOIN_T = 206, TIR_T = 300, VISE_T = .9, MAX_T = 3;
/** Y a-t-il encore de la place pour un de plus ? */
export const timides = (g: Game): boolean => g.mobs.filter((m) => m.k === 'timide' && m.hp > 0).length < MAX_T + Math.max(0, up(g).length - 1) * 2;
/** Il ne tire que si on ne le voit pas, et jamais sur une équipe qui porte une torche. En pleine lumière, il rougit, puis il s'en va à reculons. */
export function timide(g: Game, m: Mob): void {
  let h: { x: number; y: number } | null = null, l = 1e9, q: Party | null = null; for (const p of up(g)) for (const o of p.heroes) if (o.dead <= 0) { const e = dist(o, m); if (e < l) { l = e; h = o; q = p; } } if (!h || !q) return;
  const dx = (h.x - m.x) / (l || 1), dy = (h.y - m.y) / (l || 1), va = (k: number) => { const v = MOBS.timide.vitesse * ALLURE * k * (m.slow > 0 ? .5 : 1) * DT; m.x += dx * v; m.y += dy * v; }; m.stT -= DT; if (Math.abs(dx) > .05) m.face = dx > 0 ? 1 : -1;
  if (enBois(g) && !m.noir) { if (m.st !== 'rougit') { m.st = 'rougit'; m.stT = 1.1; fx(g, 'rougit', m.x, m.y); } if (m.stT <= 0) va(-.85); return; }
  if (m.st === 'rougit') { m.st = ''; m.stT = 1.3; }
  const torche = (q.torche ?? 0) > 0; if (m.st === 'arme') {
    if (torche || l > TIR_T + 60) { m.st = ''; m.stT = .8; return; } if (m.stT > 0) return; m.st = ''; m.stT = between(g, 2.1, 3.2); m.swing = .25; m.ax = dx; m.ay = dy; const v = 195 * ALLURE;
    g.shots.push({ id: g.next++, k: 'noyau', x: m.x + dx * 16, y: m.y - 22, vx: dx * v, vy: dy * v, ttl: 1.75, r: 7, dmg: m.dmg, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, src: m.k }); fx(g, 'crachenoyau', m.x, m.y);
    if (!g.vus?.includes('timide')) { (g.vus ??= []).push('timide'); annonce(g, 'timide', 'Un Tireur timide vous vise depuis le noir. Prenez une torche : dès qu’on peut le voir, il n’ose plus tirer.'); } return;
  }
  if (l > LOIN_T + 24) va(1); else if (l < LOIN_T - 12) va(-1); if (!torche && m.stT <= 0 && l < TIR_T) { m.st = 'arme'; m.stT = VISE_T; }
}

// ---------- l'Éteignoir
export function duelBois(g: Game, B = etat(g)): void {
  if (g.lieu || g.over) return; B.ph = 'duel'; ote(g, 'torche'); arene(g, { x: MI, y: MI }, 'eteignoir', ARENE_B, 'Quelqu’un descend l’escalier. Il compte à voix haute.');
  ote(g, 'bougie'); for (let i = 0; i < 3; i++) { const a = -1.571 + i * 2.094; chose(g, 'bougie', MI + Math.cos(a) * 222, MI + Math.sin(a) * 200, { nom: String(i), st: 2 }); }
  annonce(g, 'bougies', 'Il éteint tout. Restez à côté d’une grande bougie pour la rallumer. Les trois allumées ensemble l’éblouissent : c’est là qu’il faut frapper.');
}
/** ph : 0 il descend, 1 il est là, 2 c'est la fin */
export function areneBois(g: Game, L: Arene): void {
  if (L.ph === 0) { if (L.t < 1.8) return; const m = addMob(g, 'eteignoir', L.x, L.y - 40); m.born = 1.1; m.stT = 1.8; L.mob = m.id; L.ph = 1; disent(g, 'boss'); fx(g, 'demon', m.x, m.y); return; }
  if (L.ph === 1) {
    const m = g.mobs.find((q) => q.id === L.mob && q.hp > 0); if (m) { if (m.born <= 0) bougies(g, m); return; }
    L.ph = 2; L.t = 0; for (const q of g.mobs) { q.hp = 0; fx(g, 'pouf', q.x, q.y); } g.zones = g.zones.filter((z) => !z.foe); g.shots = g.shots.filter((s) => s.p >= 0);
  } else if (L.ph === 2 && L.t > 2.8) { ote(g, 'bougie'); fermeArene(g, L); }
}
/** Rester à côté d'une bougie la rallume. La troisième l'éblouit. */
function bougies(g: Game, m: Mob): void {
  const l = de(g, 'bougie'), P = up(g); for (const c of l) {
    if (c.st === 2) continue; const la = P.some((p) => dist(p, c) < PRES_BOUG || p.heroes.some((h) => h.dead <= 0 && dist(h, c) < 40)); c.st = la ? 1 : 0; c.pr = Math.max(0, Math.min(1, c.pr + (la ? DT / RALLUME : -DT / 2))); if (c.pr < 1) continue; c.st = 2; c.pr = 0; tenu(g, c); fx(g, 'bougie', c.x, c.y);
    if (l.every((q) => q.st === 2) && m.st !== 'chute') { g.zones = g.zones.filter((z) => z.mob !== m.id); m.st = 'chute'; m.stT = EBLOUI; m.kx = m.ky = 0; fx(g, 'ebloui', m.x, m.y); say(g, 'Ébloui ! Frappez tant qu’il cligne des yeux.', 'bien'); g.ev.push({ e: 'dit', m: m.id, t: pick(g, ['AÏE. Trois ? TROIS ?', 'Je ne vois plus mes économies !', 'Qui a allumé tout ça ?!']) }); }
  }
}
/** Il souffle une bougie. Faux : elle était déjà éteinte. */
const souffle = (g: Game, c: Chose): boolean => { if (c.st !== 2) return false; c.st = 0; c.pr = 0; fx(g, 'soufflee', c.x, c.y); return true; };
/** Souffle les bougies qui sont là. Renvoie combien. */
export const eteint = (g: Game, test: (c: { x: number; y: number }) => boolean): number => de(g, 'bougie').filter((c) => test(c) && souffle(g, c)).length;
/** « C'est pas Versailles, ici ! » : tout s'éteint, même les torches */
export const VERSAILLES = ['C’EST PAS VERSAILLES, ICI !', 'QUI A LAISSÉ ALLUMÉ ?!', 'ON VOIT QUE C’EST PAS VOUS QUI PAYEZ !', 'ET LA PORTE ! ON NE CHAUFFE PAS DEHORS !'];
export function versailles(g: Game, m: Mob): void { eteint(g, () => true); for (const p of g.players) p.torche = 0; fx(g, 'versailles', m.x, m.y); strike(g, m, (h) => dist(h, m) < 156, m.dmg * 1.1); g.ev.push({ e: 'boom', k: 'choc', x: Math.round(m.x), y: Math.round(m.y), r: 150 }); }
/** Ébloui : il ne fait rien, et il prend plus cher. Ensuite, il éteint tout. */
export function eteignoir(_g: Game, m: Mob): boolean { if (m.st !== 'chute') return false; m.stT -= DT; m.vuln = Math.max(m.vuln, .1); if (m.stT <= 0) { m.st = ''; m.stT = .5; m.n = 0; } return true; }
export function eteignoirBattu(g: Game, m: Mob): void {
  const B = etat(g), min = age(g) / 60; B.ph = 'fete'; for (const c of [...de(g, 'bougie'), ...de(g, 'lanterne')]) { c.st = 2; c.pr = 0; } B.n = 4; g.zones = g.zones.filter((z) => !z.foe); for (const p of g.players) { p.bosses++; compte(g, p, 'boss'); givesLevels(g, p, 2); }
  annonce(g, 'lune', 'Il a rendu la lune. Elle était dans un tiroir. On voit plus loin jusqu’à la fin. Un objet épique, un objet rare et deux niveaux par personne.');
  fx(g, 'gagne', m.x, m.y); pluie(g, m.x, m.y + 50, 28, 5 + Math.round(min * 1.2), 6 + Math.round(min), 140); offre(g, () => ({ ...rollItem(g, 0), r: 2 })); offre(g, () => ({ ...rollItem(g, 0), r: 1 })); ouvreCoffre(g, m.x, m.y + 26); disent(g, 'victoire');
}
/** Des papillons de nuit, tout autour de l'arène */
export function nuee(g: Game, m: Mob): boolean { if (g.mobs.filter((q) => q.k === 'papillon' && q.hp > 0).length > 7 + g.players.length * 2) return false; const L = g.lieu, A = L?.k === 'arene' ? L : { x: m.x, y: m.y, r: 330 }, n = 5 + g.players.length; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(g), q = addMob(g, 'papillon', A.x + Math.cos(a) * (A.r - 44), A.y + Math.sin(a) * (A.r - 44)); q.fixe = true; } return true; }
/** Boutons d'essai */
export function essaiBois(g: Game, k: 'torche' | 'lanterne' | 'eteignoir' | 'bougies' | 'versailles' | 'luciole', pi = 0): void {
  if (!enBois(g)) return; const B = etat(g), p = g.players[pi], b = g.mobs.find((m) => m.k === 'eteignoir' && m.hp > 0);
  if (k === 'torche') { for (const q of g.players) prend(g, q, TORCHE_T); return; } if (k === 'luciole') { const q = spawnPos(g, p, 0, 130); addMob(g, 'luciole', q.x, q.y); return; }
  if (g.lieu) { if (k === 'bougies') for (const c of de(g, 'bougie')) if (c.st !== 2) { c.st = 1; c.pr = 1; } if (k === 'versailles' && b) { b.n = 0; b.st = ''; b.stT = 0; } return; }
  if (B.ph === 'fete') { B.ph = 'cherche'; B.n = 0; B.seul = false; for (const c of de(g, 'lanterne')) { c.st = 0; c.pr = 0; } }
  if (k === 'eteignoir') duelBois(g, B); else if (k === 'lanterne') { const c = de(g, 'lanterne').filter((q) => q.st !== 2).sort((a, z) => dist(a, p) - dist(z, p))[0]; if (c && B.ph === 'cherche') allume(g, B, c, up(g)); }
}
/** Pour l'instantané. p : étape. n : lanternes allumées. s : secondes avant qu'il arrive. v : jusqu'où voit chaque héros, équipe par équipe. t : secondes de torche de chaque équipe */
export interface BoisSnap { p: number; n: number; s: number; v: number[][]; t: number[] }
const ETAPES = ['cherche', 'vient', 'duel', 'fete'];
export const boisSnap = (g: Game): BoisSnap | null => enBois(g) && !estDonjon(g.lieu) ? { p: ETAPES.indexOf(g.bois?.ph ?? 'cherche'), n: g.bois?.n ?? 0, s: g.bois?.ph === 'vient' ? Math.max(0, Math.ceil(g.bois.t)) : 0, v: g.players.map((p) => p.heroes.map((h) => Math.round(h.vu ?? 0))), t: g.players.map((p) => Math.round((p.torche ?? 0) * 10) / 10) } : null;
