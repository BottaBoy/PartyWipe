// Carte générée : la même graine donne la même carte sur l'appareil et sur le serveur.
import { regionDe } from './regions';
import { between, pick, rand, type Seeded } from './rng';
export const SIZE = 4200;
export type PlaceKind = 'camp' | 'chateau' | 'coffre' | 'mimique' | 'source' | 'autel' | 'feu';
export interface Place { id: number; k: PlaceKind; x: number; y: number }
export type RockKind = 'arbre' | 'colline' | 'rocher' | 'puits';
export interface Rock { k: RockKind; x: number; y: number; s: number; r: number; v: number }
export interface Blob { x: number; y: number; r: number; pts: number[] }
export interface Rect { x: number; y: number; w: number; h: number }
/** `trone` : la nuit du trône givré, cristaux et colonnes à la place des sapins. `ring` : arène ronde dont personne ne sort. `walk` : rectangles où l'on peut marcher (donjon). `glace` : les prés sont des lacs gelés. */
export interface World { places: Place[]; rocks: Rock[]; blobs: Blob[]; paths: number[][]; ring?: { x: number; y: number; r: number }; walk?: Rect[]; glace?: boolean; trone?: boolean }
const far = (a: { x: number; y: number }[], x: number, y: number, d: number) => a.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > d * d);

export function makeWorld(seed: number): World {
  const s: Seeded = { rs: seed | 0 }, region = regionDe(seed), mont = region !== 'plaine', c = SIZE / 2, places: Place[] = [], rocks: Rock[] = [], blobs: Blob[] = [], paths: number[][] = [];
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
