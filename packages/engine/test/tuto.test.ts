import { describe, expect, it } from 'vitest';
import { BUT, DT, GRAINE_TUTO, LECONS, RING, abandon, choose, dist, leconDe, newTuto, regionDe, setInput, step, tap, worldOf, type Game } from '../src';
/** Un élève : `sage` fait ce qu'on lui dit, sinon il reste planté là */
function joue(g: Game, max: number, o: { sage: boolean; vise?: boolean; vu?: (k: string, g: Game) => void } = { sage: true }): string[] {
  const vues: string[] = []; for (let i = 0; i < max / DT && !g.over; i++) {
    const p = g.players[0], k = leconDe(g)!, T = g.tuto!; if (vues.at(-1) !== k) vues.push(k);
    if (p.cards) choose(g, 'a', 0); let x = 0, y = 0; const z = g.zones.find((q) => q.id === T.z), c = worldOf(g.seed).places.find((q) => q.k === 'coffre')!;
    if (o.sage) { const va = (q: { x: number; y: number }, s = 1) => { const l = dist(q, p) || 1; x = (q.x - p.x) / l * s; y = (q.y - p.y) / l * s; }; if (k === 'marche' && z) va(z); else if (k === 'coffre') va(c); else if (k === 'rouge' && z) va(Math.hypot(z.x - p.x, z.y - p.y) < 1 ? { x: p.x + 1, y: p.y } : z, Math.hypot(z.x - p.x, z.y - p.y) < 1 ? 1 : -1);
      p.heroes.forEach((h, a) => h.sk.forEach((s, b) => { if (o.vise !== false && (T.gel || s.ring >= RING * .8)) tap(g, 'a', a, b, T.gel ? .8 : undefined); })); }
    setInput(g, 'a', x, y); o.vu?.(k, g); step(g); g.ev = [];
  } return vues;
}
describe('la première leçon', () => {
  it('se déroule dans l’ordre, en moins de deux minutes, et finit par une défaite', () => {
    const g = newTuto('a', 'Alba'); expect(regionDe(GRAINE_TUTO)).toBe('plaine'); const vues = joue(g, 300);
    expect(vues).toEqual([...LECONS]); expect(g.over).toMatchObject({ killer: 'roiescargot', cause: 'une leçon un peu trop pratique.' }); expect(g.t).toBeLessThan(120); expect(g.t).toBeGreaterThan(40);
  });
  it('attend celui qui ne fait rien, sans jamais le laisser tomber', () => {
    const g = newTuto('a', 'Alba'); let bas = 1; joue(g, 240, { sage: false, vu: (_k, q) => { for (const h of q.players[0].heroes) bas = Math.min(bas, h.dead > 0 ? 0 : h.hp / h.max); } });
    expect(leconDe(g)).toBe('marche'); expect(g.over).toBeNull(); expect(bas).toBeGreaterThan(.3);
  });
  it('arrête le temps au premier cercle, et repart au toucher', () => {
    const g = newTuto('a', 'Alba'); g.tuto!.e = LECONS.indexOf('cercle'); for (let i = 0; i < 30 / DT && !g.tuto!.gel; i++) { step(g); g.ev = []; }
    expect(g.tuto!.gel).toBe(true); const t = g.t; for (let i = 0; i < 90; i++) step(g); expect(g.t).toBe(t); expect(g.players[0].heroes[0].sk[0].ring / RING).toBeGreaterThan(.68);
    tap(g, 'a', 0, 0, .8); step(g); expect(g.tuto).toMatchObject({ gel: false, n: 1, mot: 1 }); expect(g.t).toBeGreaterThan(t);
  });
  it('ne coince pas celui qui rate tous les cercles', () => {
    const g = newTuto('a', 'Alba'); g.tuto!.e = LECONS.indexOf('cercle'); g.tuto!.n = 1; const v = joue(g, 90, { sage: true, vise: false }); expect(v).toContain('niveau');
  });
  it('le rond rouge touche celui qui reste, et compte celui qui sort', () => {
    const g = newTuto('a', 'Alba'); g.tuto!.e = LECONS.indexOf('rouge'); joue(g, 7, { sage: false }); expect(g.tuto).toMatchObject({ mot: -1, n: 0 }); expect(leconDe(g)).toBe('rouge');
    joue(g, 20); expect(LECONS.indexOf(leconDe(g)!)).toBeGreaterThan(LECONS.indexOf('rouge')); expect(BUT.rouge).toBe(3);
  });
  it('se quitte en route', () => { const g = newTuto('a', 'Alba'); step(g); abandon(g); expect(g.over?.killer).toBe('abandon'); });
});
