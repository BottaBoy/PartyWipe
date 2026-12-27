import { describe, expect, it } from 'vitest';
import { SIZE, bounds, graineDe, worldOf, type RegionId } from '../src/index';
describe('rochers rangés par case', () => {
  it('donnent exactement la même place qu’en les regardant tous', () => {
    for (const r of ['plaine', 'montagne', 'trone', 'village'] as RegionId[]) { const w = worldOf(graineDe(r, 41)); let x = 7, touches = 0; const al = () => (x = (x * 16807) % 2147483647) / 2147483647, tous = (o: { x: number; y: number }, m: number) => { for (const k of w.rocks) { const dx = o.x - k.x, dy = o.y - k.y; if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue; const l = Math.hypot(dx, dy * 1.5), R = k.r + m; if (l < R && l > .01) { o.x += dx / l * (R - l); o.y += dy * 1.5 / l * (R - l) * .7; } } };
      for (let i = 0; i < 6000; i++) { const k = w.rocks[i % w.rocks.length], pres = i % 2 === 0, p = { x: pres ? k.x + (al() - .5) * 110 : al() * SIZE, y: pres ? k.y + (al() - .5) * 110 : al() * SIZE }, m = [6, 10, 14, 40][i % 4], a = { ...p }, b = { ...p }; tous(a, m); if (a.x !== p.x) touches++; bounds(a, { ...w, rocks: [] }, m); bounds(b, w, m); expect(b).toEqual(a); } expect(touches).toBeGreaterThan(500); }
  });
});
