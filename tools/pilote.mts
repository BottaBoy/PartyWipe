// Le pilote des essais : fuit les ennemis, va vers les coffres et les sources, tape les attaques.
import { choose, setInput, tap, worldOf, type Game } from '../packages/engine/src/index.ts';
export const pilote = (g: Game, id: string, skill: number) => {
  const p = g.players.find((q) => q.id === id)!, w = worldOf(g.seed); let sx = 0, sy = 0;
  return () => {
    if (Math.round(g.t * 30) % 6 === 0) {
      let x = 0, y = 0; for (const m of g.mobs) { const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; if (d < 190) { x -= (m.x - p.x) / d * (190 - d) / 190; y -= (m.y - p.y) / d * (190 - d) / 190; } }
      for (const z of g.zones) if (z.foe) { const d = Math.hypot(z.x - p.x, z.y - p.y) || 1; if (d < 200) { x -= (z.x - p.x) / d; y -= (z.y - p.y) / d; } }
      const goal = w.places.filter((c) => (c.k === 'coffre' || c.k === 'source') && !(g.used[c.id] === -1 || g.used[c.id] > g.t)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], c = goal ?? { x: 2100, y: 2100 }, d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
      x += (c.x - p.x) / d * .5; y += (c.y - p.y) / d * .5; sx += (x - sx) * .4; sy += (y - sy) * .4; const l = Math.hypot(sx, sy); setInput(g, id, l > .2 ? sx / l : 0, l > .2 ? sy / l : 0);
    }
    p.heroes.forEach((h, i) => h.sk.forEach((s, j) => { if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < skill) tap(g, id, i, j); }));
    if (p.cards) choose(g, id, Math.floor(Math.random() * p.cards.length));
  };
};
