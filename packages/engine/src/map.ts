// Carte générée : la même graine donne la même carte sur l'appareil et sur le serveur.
import { estChamp, planB, terrain } from './champ';
import { bibliotheque, type Archives, type Murs } from './labyrinthe';
import { ascension, type Falaises } from './falaises';
import { froid, regionDe } from './regions';
import { between, pick, rand, type Seeded } from './rng';
export const SIZE = 4200;
export type PlaceKind = 'camp' | 'chateau' | 'coffre' | 'mimique' | 'source' | 'autel' | 'feu';
export interface Place { id: number; k: PlaceKind; x: number; y: number }
/** La route du convoi : quatre morceaux communs, et trois carrefours. `b[i]` : les deux chemins du carrefour, le tranquille puis celui des coffres. */
export interface Route { t: number[][]; b: [number[], number[]][] }
export type RockKind = 'arbre' | 'colline' | 'rocher' | 'puits' | 'maison' | 'abri';
/** v : variante du dessin ; pour une maison, le numéro de celui qui y habite */
export interface Rock { k: RockKind; x: number; y: number; s: number; r: number; v: number }
export interface Blob { x: number; y: number; r: number; pts: number[] }
export interface Rect { x: number; y: number; w: number; h: number }
/** `trone` : la nuit du trône givré, cristaux et colonnes à la place des sapins. `ring` : arène ronde dont personne ne sort. `walk` : rectangles où l'on peut marcher (donjon). `glace` : les prés sont des lacs gelés. `village` : huit maisons autour d'une cloche, et les prés sont des champs. `route` : le chemin de Dame Coquille. `murs` : les étagères des Archives, et `arch` : ce qu'on y a rangé. */
export interface World { places: Place[]; rocks: Rock[]; blobs: Blob[]; paths: number[][]; ring?: { x: number; y: number; r: number }; walk?: Rect[]; glace?: boolean; trone?: boolean; village?: boolean; route?: Route; murs?: Murs; arch?: Archives; /** Le Bois Éteint, et la place de ses quatre lanternes */ lant?: { x: number; y: number }[]; /** La montagne du Dragon : ses escaliers, ses rochers et son or */ fal?: Falaises; /** « Bataille de château » */ champ?: boolean }
const far = (a: { x: number; y: number }[], x: number, y: number, d: number) => a.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > d * d);

export function makeWorld(seed: number): World {
  const s: Seeded = { rs: seed | 0 }, region = regionDe(seed); if (estChamp(seed)) return terrain(s, planB(seed)); if (region === 'village') return bourg(s); if (region === 'convoi') return grandroute(s); if (region === 'archives') return bibliotheque(s); if (region === 'bois') return sousbois(s); if (region === 'sommet') return ascension(s);
  const mont = froid(region), c = SIZE / 2, places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], paths: number[][] = [];
  const add = (k: PlaceKind, x: number, y: number) => { places.push({ id: places.length, k, x: Math.round(x), y: Math.round(y) }); };
  add('camp', c, c);
  const a0 = rand(s) * Math.PI * 2;
  add('chateau', c + Math.cos(a0) * 1150, c + Math.sin(a0) * 1150);
  const scatter = (k: PlaceKind, n: number, d0: number, gap: number) => {
    for (let i = 0, t = 0; i < n && t < 400; t++) {
      const x = between(s, 260, SIZE - 260), y = between(s, 260, SIZE - 260), d = Math.hypot(x - c, y - c);
      if (d < d0 || !far(places, x, y, gap)) continue;
      add(k, x, y); i++;
    }
  };
  // un premier coffre tout près : on comprend vite à quoi servent les lieux
  const a1 = a0 + Math.PI * between(s, .6, 1.4);
  add('coffre', c + Math.cos(a1) * 430, c + Math.sin(a1) * 430);
  scatter('source', 4, 500, 700); scatter('autel', 4, 450, 520); scatter('coffre', 7, 600, 420); scatter('mimique', 4, 650, 380);
  // montagne : un feu par quartier de la carte, un peu au hasard. Une tempête laisse toujours le temps d'en rejoindre un.
  if (mont) for (let i = 0; i < 16; i++) for (let t = 0; t < 30; t++) { const x = 270 + (i % 4 + .5) * 915 + between(s, -250, 250), y = 270 + (Math.floor(i / 4) + .5) * 915 + between(s, -250, 250); if (Math.hypot(x - c, y - c) < 480 || !far(places, x, y, t < 20 ? 260 : 190)) continue; add('feu', x, y); break; }
  // chemins : du camp vers le château et les sources
  for (const p of places.filter((q) => q.k === 'chateau' || q.k === 'source')) {
    const mx = (c + p.x) / 2, my = (c + p.y) / 2, nx = -(p.y - c), ny = p.x - c, l = Math.hypot(nx, ny), o = between(s, -260, 260);
    const m2 = [mx + nx / l * o, my + ny / l * o], line: number[] = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, u = 1 - t, w = Math.sin(t * 13 + o) * 12; line.push(u * u * c + 2 * u * t * m2[0] + t * t * p.x + w, u * u * c + 2 * u * t * m2[1] + t * t * p.y + w); }
    paths.push(line);
  }
  for (let i = 0, t = 0; i < (mont ? 15 : 30) && t < 300; t++) {
    const x = rand(s) * SIZE, y = rand(s) * SIZE, r = between(s, 190, mont ? 360 : 420); if (mont && places.some((p) => ['camp', 'chateau', 'feu', 'source'].includes(p.k) && Math.hypot(p.x - x, p.y - y) < r + 70)) continue; // ni feu ni source au milieu d'un lac gelé
    if (!blobs.every((b) => Math.hypot(b.x - x, b.y - y) > (b.r + r) * .78)) continue;
    const pts: number[] = [], n = 14;
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, q = r * between(s, .74, 1.12); pts.push(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * .82)); }
    blobs.push({ x, y, r, pts }); i++;
  }
  if (mont) return decorM(s, { places, rocks, blobs, paths, glace: true, ...(region === 'trone' ? { trone: true } : {}) });
  const onPath = (x: number, y: number, d: number) => paths.some((p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < d * d) return true; return false; });
  const put = (k: RockKind, n: number, r: number, gap: number, d: number) => {
    for (let i = 0, t = 0; i < n && t < n * 14; t++) {
      const x = between(s, 60, SIZE - 60), y = between(s, 70, SIZE - 40), z = between(s, .85, 1.25);
      if (Math.hypot(x - c, y - c) < 210 || !far(places, x, y, d) || onPath(x, y, 60) || !far(rocks, x, y, gap)) continue;
      rocks.push({ k, x: Math.round(x), y: Math.round(y), s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); i++;
    }
  };
  put('colline', 42, 34, 170, 150); put('rocher', 34, 17, 120, 110);
  // les arbres poussent surtout dans les prés
  for (let i = 0, t = 0; i < 210 && t < 3000; t++) {
    const b = pick(s, blobs), a = rand(s) * 6.283, q = Math.sqrt(rand(s)) * b.r * .9, x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * .8;
    if (x < 50 || y < 60 || x > SIZE - 50 || y > SIZE - 40 || Math.hypot(x - c, y - c) < 200 || !far(places, x, y, 100) || onPath(x, y, 55) || !far(rocks, x, y, 74)) continue;
    rocks.push({ k: 'arbre', x: Math.round(x), y: Math.round(y), s: Math.round(between(s, .85, 1.2) * 100) / 100, r: 11, v: Math.floor(rand(s) * 4) }); i++;
  }
  return { places, rocks, blobs, paths };
}
/** Distance des maisons à la cloche, et rayon de la rue qui les relie. Rien d'autre ne gêne sur la place. */
export const MAISONS = [478, 556] as const, RUE = 352;
/** Sainte-Méfiance : huit maisons autour d'une cloche, des chemins qui sortent entre elles, des champs, et le bois plus loin */
function bourg(s: Seeded): World {
  const c = SIZE / 2, places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], paths: number[][] = [], add = (k: PlaceKind, x: number, y: number) => { places.push({ id: places.length, k, x: Math.round(x), y: Math.round(y) }); };
  const a0 = rand(s) * 6.283, pas = 6.2832 / 8, qui = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = 7; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [qui[i], qui[j]] = [qui[j], qui[i]]; }
  qui.forEach((v, i) => { const a = a0 + i * pas + between(s, -.06, .06), r = between(s, MAISONS[0], MAISONS[1]); rocks.push({ k: 'maison', x: Math.round(c + Math.cos(a) * r), y: Math.round(c + Math.sin(a) * r), s: 1, r: 50, v }); });
  // les chemins sortent entre deux maisons
  const trouee = (x: number, y: number) => { const a = Math.atan2(y - c, x - c); return a0 + (Math.round((a - a0) / pas - .5) + .5) * pas; }, am = a0 + (Math.floor(rand(s) * 8) + .5) * pas;
  add('camp', c, c); add('chateau', c + Math.cos(am) * 1180, c + Math.sin(am) * 1180);
  const scatter = (k: PlaceKind, n: number, d0: number, gap: number) => { for (let i = 0, t = 0; i < n && t < 400; t++) { const x = between(s, 260, SIZE - 260), y = between(s, 260, SIZE - 260); if (Math.hypot(x - c, y - c) < d0 || !far(places, x, y, gap)) continue; add(k, x, y); i++; } };
  const a1 = am + Math.PI * between(s, .6, 1.4); add('coffre', c + Math.cos(a1) * 780, c + Math.sin(a1) * 780); scatter('source', 4, 860, 700); scatter('autel', 4, 800, 500); scatter('coffre', 7, 840, 420); scatter('mimique', 4, 860, 380);
  paths.push(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.2832, r = RUE + Math.sin(a * 5 + a0) * 7; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; }).flat());
  for (const m of rocks) { const d = Math.hypot(m.x - c, m.y - c), k = m.x > c ? -1 : 1, x0 = c + (m.x - c) / d * RUE, y0 = c + (m.y - c) / d * RUE, haut = m.y < c; paths.push(haut ? [x0, y0, (x0 + m.x) / 2, (y0 + m.y + 58) / 2, m.x, m.y + 58] : [x0, y0, m.x + k * 84, m.y - 30, m.x + k * 76, m.y + 46, m.x, m.y + 66]); }
  for (const p of places.filter((q) => q.k === 'chateau' || q.k === 'source')) {
    const a = trouee(p.x, p.y), C = Math.cos(a), S = Math.sin(a), l: number[] = []; for (const r of [RUE, 440, 530, 620]) l.push(c + C * r, c + S * r);
    const bx = c + C * 620, by = c + S * 620, q = Math.min(420, Math.hypot(p.x - bx, p.y - by) * .5), mx = c + C * (620 + q), my = c + S * (620 + q); for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t, w = Math.sin(t * 12 + a) * 11 * Math.min(1, i / 4); l.push(u * u * bx + 2 * u * t * mx + t * t * p.x + w, u * u * by + 2 * u * t * my + t * t * p.y + w); } paths.push(l);
  }
  for (let i = 0, t = 0; i < 22 && t < 400; t++) { // les champs
    const x = rand(s) * SIZE, y = rand(s) * SIZE, r = between(s, 180, 330); if (Math.hypot(x - c, y - c) < 740 + r || !blobs.every((b) => Math.hypot(b.x - x, b.y - y) > (b.r + r) * .86)) continue;
    const n = 14, pts: number[] = []; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, q = r * between(s, .84, 1.08); pts.push(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * .82)); } blobs.push({ x, y, r, pts }); i++;
  }
  const onPath = (x: number, y: number, d: number) => paths.some((p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < d * d) return true; return false; }), libre = (x: number, y: number, d: number, gap: number) => x > 50 && y > 70 && x < SIZE - 50 && y < SIZE - 40 && Math.hypot(x - c, y - c) > 730 && far(places, x, y, d) && !onPath(x, y, 60) && far(rocks, x, y, gap), champ = (x: number, y: number) => blobs.some((b) => Math.hypot(b.x - x, (b.y - y) / .82) < b.r * .92);
  const put = (k: RockKind, n: number, r: number, gap: number, d: number, dedans: boolean) => { for (let i = 0, t = 0; i < n && t < n * 24; t++) { const x = between(s, 60, SIZE - 60), y = between(s, 70, SIZE - 40), z = between(s, .85, 1.2); if (!libre(x, y, d, gap) || champ(x, y) !== dedans) continue; rocks.push({ k, x: Math.round(x), y: Math.round(y), s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); i++; } };
  put('colline', 34, 30, 180, 150, true); put('rocher', 30, 17, 130, 110, false); // meules dans les champs, souches et cailloux ailleurs
  const bois = Array.from({ length: 30 }, () => ({ x: rand(s) * SIZE, y: rand(s) * SIZE, r: between(s, 150, 320) }));
  for (let i = 0, t = 0; i < 230 && t < 5000; t++) { const b = pick(s, bois), a = rand(s) * 6.283, q = Math.sqrt(rand(s)) * b.r, x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * .8; if (Math.hypot(x - c, y - c) < 860 || champ(x, y) || !libre(x, y, 105, 74)) continue; rocks.push({ k: 'arbre', x: Math.round(x), y: Math.round(y), s: Math.round(between(s, .85, 1.22) * 100) / 100, r: 11, v: Math.floor(rand(s) * 4) }); i++; }
  return { places, rocks, blobs, paths, village: true };
}
/** Le Grand Déménagement : une route d'ouest en est, trois carrefours, et un péage au bout. On part du bord, pas du centre. */
function grandroute(s: Seeded): World {
  const places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], add = (k: PlaceKind, x: number, y: number) => { places.push({ id: places.length, k, x: Math.round(x), y: Math.round(y) }); }, X = [430, 900, 1560, 1800, 2460, 2700, 3360, 3520];
  let y = between(s, 1550, 2650); const Y = X.map((_, i) => { if (i) y = Math.max(1150, Math.min(3050, y + between(s, -1, 1) * (i % 2 ? 150 : 260))); return y; }), t: number[][] = [], b: Route['b'] = [];
  // un morceau : une courbe douce de (x0, y0) à (x1, y1), qui s'écarte de `e` en son milieu
  const trace = (i: number, e: number): number[] => { const x0 = X[i], y0 = Y[i], x1 = X[i + 1], y1 = Y[i + 1], n = Math.round((x1 - x0) / 20 + Math.abs(e) / 14), l: number[] = [], f = between(s, 0, 6); for (let j = 0; j <= n; j++) { const u = j / n, k = u * u * (3 - 2 * u), z = Math.max(0, Math.sin(u * 3.1416)); l.push(Math.round((x0 + (x1 - x0) * (e ? u + Math.sin(u * 6.2832) * -.055 : u)) * 10) / 10, Math.round((y0 + (y1 - y0) * k + e * Math.pow(z, .82) + Math.sin(u * 9 + f) * 13 * z) * 10) / 10); } return l; };
  for (let i = 0; i < 7; i++) if (i % 2) { const k = rand(s) < .5 ? 1 : -1; b.push([trace(i, k * between(s, 470, 560)), trace(i, -k * between(s, 300, 380))]); } else t.push(trace(i, 0));
  const route: Route = { t, b }, paths = [...t, ...b.flat()], pres = (x: number, z: number, d: number) => paths.some((p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - z) ** 2 < d * d) return true; return false; });
  add('camp', X[0] + 60, Y[0] - 330); add('chateau', 3990, Y[7]);
  const scatter = (k: PlaceKind, n: number, gap: number) => { for (let i = 0, q = 0; i < n && q < 500; q++) { const x = between(s, 260, SIZE - 260), z = between(s, 260, SIZE - 260); if (pres(x, z, 150) || !far(places, x, z, gap) || Math.hypot(x - X[7], z - Y[7]) < 520 || Math.hypot(x - X[0], z - Y[0]) < 330) continue; add(k, x, z); i++; } };
  scatter('source', 4, 700); scatter('autel', 4, 520); scatter('coffre', 6, 440); scatter('mimique', 4, 400);
  for (let i = 0, q = 0; i < 28 && q < 400; q++) { const x = rand(s) * SIZE, z = rand(s) * SIZE, r = between(s, 180, 400); if (!blobs.every((p) => Math.hypot(p.x - x, p.y - z) > (p.r + r) * .8)) continue; const n = 14, pts: number[] = []; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, e = r * between(s, .76, 1.12); pts.push(Math.round(x + Math.cos(a) * e), Math.round(z + Math.sin(a) * e * .82)); } blobs.push({ x, y: z, r, pts }); i++; }
  // des peupliers des deux côtés, comme sur les vraies routes
  for (const p of paths) for (let i = 8, c = 1; i < p.length - 6; i += 10, c = -c) { const dx = p[i + 2] - p[i - 2], dy = p[i + 3] - p[i - 1], l = Math.hypot(dx, dy) || 1, x = p[i] - dy / l * 104 * c, z = p[i + 1] + dx / l * 104 * c; if (x < 60 || z < 80 || x > SIZE - 60 || z > SIZE - 50 || pres(x, z, 88) || !far(places, x, z, 100) || !far(rocks, x, z, 88) || Math.hypot(x - X[7], z - Y[7]) < 430) continue; rocks.push({ k: 'arbre', x: Math.round(x), y: Math.round(z), s: Math.round(between(s, .92, 1.18) * 100) / 100, r: 11, v: Math.floor(rand(s) * 4) }); }
  const put = (k: RockKind, n: number, r: number, gap: number, d: number, dedans = false) => { for (let i = 0, q = 0; i < n && q < n * 20; q++) { const x = between(s, 60, SIZE - 60), z = between(s, 70, SIZE - 40), e = between(s, .85, 1.22); if (pres(x, z, 118) || !far(places, x, z, d) || !far(rocks, x, z, gap) || Math.hypot(x - X[7], z - Y[7]) < 450 || (dedans && !blobs.some((p) => Math.hypot(p.x - x, (p.y - z) / .82) < p.r * .9))) continue; rocks.push({ k, x: Math.round(x), y: Math.round(z), s: Math.round(e * 100) / 100, r: r * e, v: Math.floor(rand(s) * 4) }); i++; } };
  put('colline', 34, 30, 175, 140); put('rocher', 34, 16, 125, 110); put('arbre', 130, 11, 78, 100, true);
  return { places, rocks, blobs, paths, route };
}
/** Le Bois Éteint : une clairière au milieu, quatre lanternes tout autour, un chemin vers chacune, et des arbres partout ailleurs */
function sousbois(s: Seeded): World {
  const c = SIZE / 2, places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], paths: number[][] = [], lant: { x: number; y: number }[] = [], add = (k: PlaceKind, x: number, y: number) => { places.push({ id: places.length, k, x: Math.round(x), y: Math.round(y) }); };
  const a0 = rand(s) * 6.283; for (let i = 0; i < 4; i++) { const a = a0 + i * 1.5708 + between(s, -.28, .28), r = between(s, 1040, 1380); lant.push({ x: Math.round(c + Math.cos(a) * r), y: Math.round(c + Math.sin(a) * r) }); }
  const loin = (x: number, y: number, d: number) => far(lant, x, y, d);
  add('camp', c, c); add('chateau', c + Math.cos(a0 + .785) * 1500, c + Math.sin(a0 + .785) * 1500); add('coffre', c + Math.cos(a0 + 2.2) * 520, c + Math.sin(a0 + 2.2) * 520);
  const scatter = (k: PlaceKind, n: number, d0: number, gap: number) => { for (let i = 0, t = 0; i < n && t < 400; t++) { const x = between(s, 260, SIZE - 260), y = between(s, 260, SIZE - 260); if (Math.hypot(x - c, y - c) < d0 || !far(places, x, y, gap) || !loin(x, y, 260)) continue; add(k, x, y); i++; } };
  scatter('source', 4, 640, 700); scatter('autel', 4, 600, 520); scatter('coffre', 7, 620, 420); scatter('mimique', 4, 660, 380);
  // un chemin du milieu vers chaque lanterne : même dans le noir, on sait où on marche
  for (const p of lant) { const mx = (c + p.x) / 2, my = (c + p.y) / 2, nx = -(p.y - c), ny = p.x - c, l = Math.hypot(nx, ny), o = between(s, -240, 240), m2 = [mx + nx / l * o, my + ny / l * o], line: number[] = []; for (let i = 0; i <= 28; i++) { const t = i / 28, u = 1 - t, w = Math.sin(t * 12 + o) * 12; line.push(u * u * c + 2 * u * t * m2[0] + t * t * p.x + w, u * u * c + 2 * u * t * m2[1] + t * t * p.y + w); } paths.push(line); }
  for (let i = 0, t = 0; i < 26 && t < 400; t++) { const x = rand(s) * SIZE, y = rand(s) * SIZE, r = between(s, 170, 360); if (Math.hypot(x - c, y - c) < r + 260 || !blobs.every((b) => Math.hypot(b.x - x, b.y - y) > (b.r + r) * .82)) continue; const n = 14, pts: number[] = []; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, q = r * between(s, .74, 1.12); pts.push(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * .82)); } blobs.push({ x, y, r, pts }); i++; }
  const onPath = (x: number, y: number, d: number) => paths.some((p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < d * d) return true; return false; }), libre = (x: number, y: number, d: number, gap: number) => x > 50 && y > 70 && x < SIZE - 50 && y < SIZE - 40 && Math.hypot(x - c, y - c) > 440 && far(places, x, y, d) && loin(x, y, 150) && !onPath(x, y, 62) && far(rocks, x, y, gap);
  const put = (k: RockKind, n: number, r: number, gap: number, d: number) => { for (let i = 0, t = 0; i < n && t < n * 18; t++) { const x = between(s, 60, SIZE - 60), y = between(s, 70, SIZE - 40), z = between(s, .85, 1.25); if (!libre(x, y, d, gap)) continue; rocks.push({ k, x: Math.round(x), y: Math.round(y), s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); i++; } };
  put('colline', 34, 32, 175, 150); put('rocher', 36, 17, 125, 110); put('arbre', 290, 11, 86, 100);
  return { places, rocks, blobs, paths, lant };
}
/** Un point est-il sur un lac gelé ? */
export function surGlace(w: World, x: number, y: number, bord = 0): boolean {
  if (w.glace) for (const b of w.blobs) {
    const dx = x - b.x, dy = (y - b.y) / .82; if (Math.abs(dx) > b.r * 1.15 + bord || Math.abs(dy) > b.r * 1.15 + bord) continue; const n = b.pts.length / 2, a = Math.atan2(dy, dx) / 6.2832 * n, u = (a + n) % n, i = Math.floor(u), k = u - i;
    const R = (j: number) => Math.hypot(b.pts[(j % n) * 2] - b.x, (b.pts[(j % n) * 2 + 1] - b.y) / .82); if (Math.hypot(dx, dy) < (R(i) * (1 - k) + R(i + 1) * k) * .95 + bord) return true;
  }
  return false;
}
/** Montagne : des pics, des blocs de glace, et des sapins en bosquets, jamais sur un lac */
function decorM(s: Seeded, w: World): World {
  const c = SIZE / 2, { places, rocks, paths } = w, onPath = (x: number, y: number, d: number) => paths.some((p) => { for (let i = 0; i < p.length; i += 2) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < d * d) return true; return false; });
  const libre = (x: number, y: number, d: number, gap: number) => x > 50 && y > 70 && x < SIZE - 50 && y < SIZE - 40 && Math.hypot(x - c, y - c) > 205 && far(places, x, y, d) && !onPath(x, y, 58) && far(rocks, x, y, gap) && !surGlace(w, x, y, 34);
  const put = (k: RockKind, n: number, r: number, gap: number, d: number) => { for (let i = 0, t = 0; i < n && t < n * 14; t++) { const x = between(s, 60, SIZE - 60), y = between(s, 70, SIZE - 40), z = between(s, .85, 1.25); if (!libre(x, y, d, gap)) continue; rocks.push({ k, x: Math.round(x), y: Math.round(y), s: Math.round(z * 100) / 100, r: r * z, v: Math.floor(rand(s) * 4) }); i++; } };
  put('colline', 46, 34, 170, 160); put('rocher', 40, 17, 120, 115);
  const bois = Array.from({ length: 34 }, () => ({ x: rand(s) * SIZE, y: rand(s) * SIZE, r: between(s, 150, 330) }));
  for (let i = 0, t = 0; i < 230 && t < 3600; t++) { const b = pick(s, bois), a = rand(s) * 6.283, q = Math.sqrt(rand(s)) * b.r, x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * .8; if (!libre(x, y, 105, 74)) continue; rocks.push({ k: 'arbre', x: Math.round(x), y: Math.round(y), s: Math.round(between(s, .85, 1.25) * 100) / 100, r: 11, v: Math.floor(rand(s) * 4) }); i++; }
  return w;
}
