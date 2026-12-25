// Le pilote des essais : fuit les ennemis, évite les zones rouges, va vers les coffres et les sources, tape les attaques.
// bain : fonce au contraire dans les monstres, pour vérifier que c'est dangereux.
import { choose, setInput, tap, worldOf, type Game } from '../packages/engine/src/index.ts';
export const pilote = (g: Game, id: string, skill: number, bain = false) => {
  const p = g.players.find((q) => q.id === id)!, w = worldOf(g.seed); let sx = 0, sy = 0;
  return () => {
    if (Math.round(g.t * 30) % 6 === 0) {
      let x = 0, y = 0;
      if (bain) { const m = g.mobs.filter((q) => q.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (m) { const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; if (d > 24) { x = (m.x - p.x) / d; y = (m.y - p.y) / d; } } setInput(g, id, x, y); }
      else {
        for (const m of g.mobs) { const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; if (d < 190) { x -= (m.x - p.x) / d * (190 - d) / 190; y -= (m.y - p.y) / d * (190 - d) / 190; } }
        for (const z of g.zones) if (z.foe) {
          if (z.k === 'ligne') { const c = Math.cos(z.a), s = Math.sin(z.a), dx = p.x - z.x, dy = p.y - z.y, l = dx * c + dy * s, q = dy * c - dx * s; if (l > -30 && l < z.r + 30 && Math.abs(q) < z.w + 45) { const k = q >= 0 ? 1.4 : -1.4; x -= s * k; y += c * k; } continue; }
          const d = Math.hypot(z.x - p.x, z.y - p.y) || 1; if (d < z.r + 110) { x -= (z.x - p.x) / d; y -= (z.y - p.y) / d; }
        }
        const goal = w.places.filter((c) => (c.k === 'coffre' || c.k === 'source') && !(g.used[c.id] === -1 || g.used[c.id] > g.t)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], c = goal ?? { x: 2100, y: 2100 }, d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
        x += (c.x - p.x) / d * .5; y += (c.y - p.y) / d * .5; sx += (x - sx) * .4; sy += (y - sy) * .4; const l = Math.hypot(sx, sy); setInput(g, id, l > .2 ? sx / l : 0, l > .2 ? sy / l : 0);
      }
    }
    p.heroes.forEach((h, i) => h.sk.forEach((s, j) => { if (s.ring > 1.35 && s.ring < 1.39 && Math.random() < skill) tap(g, id, i, j); }));
    if (p.cards) choose(g, id, Math.floor(Math.random() * p.cards.length));
  };
};
