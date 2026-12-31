import { describe, expect, it } from 'vitest';
import { DUEL, EQUIPES_B, F, FOYER, MURS, PATIENCE, PRESSES, SIGNE_T, TRIPLE, VENUE, batSnap, enFace, abattuB, newBataille, pasBataille, placeTour, repriseB, robotB, surVoie, tientB, trempe, voies, worldOf, type Bataille, type HeroId, type PlayerSetup } from '../src/index';
const eq = (id: string, l: HeroId[] = ['chevalier', 'archere', 'pretre'], up = 0): PlayerSetup => ({ id, name: id, owned: l, pity: 0, heroes: l.map((h) => ({ id: h, up: { pv: up, force: up, cadence: up }, items: [] })) });
const a2 = () => newBataille([[eq('a')], [eq('z')]], 5), a3 = () => newBataille([[eq('a')], [eq('m')], [eq('z')]], 5);
const avance = (b: Bataille, s: number, chaque?: () => void): void => { for (let i = 0; i < s * 30 && !b.fin; i++) { chaque?.(); pasBataille(b); for (const g of b.g) g.ev = []; } };
const range = (b: Bataille, c: number, x: number, y: number): void => { const p = b.g[c].players[0]; p.x = x; p.y = y; p.heroes.forEach((h, j) => { h.x = x + (j - 1) * 30; h.y = y; }); };
const abats = (b: Bataille, c: number, par: number) => { for (const m of b.tr[c]) if (m.hp > 0) { m.hp = 0; abattuB(b.g[par], m, 0); } b.ch[c].hp = 0; abattuB(b.g[par], b.ch[c], 0); };

describe('les camps à signer', () => {
  /** Le camp `k` vient d'être vidé : le contrat est par terre */
  const vide = (b: Bataille, k: string) => { const l = b.lieux.find((q) => q.k === k)!; l.t = 0; pasBataille(b); expect(l.st).toBe(1); expect(l.m.length).toBeGreaterThan(0); for (const m of l.m) m.hp = 0; pasBataille(b); expect(l.st).toBe(2); return l; };
  it('ils attendent leur heure, puis les gardiens arrivent', () => { const b = a2(); avance(b, VENUE.interim[0] - 2); expect(b.lieux.every((l) => l.st === 0)).toBe(true); avance(b, 3); expect(b.lieux.filter((l) => l.st === 1).map((l) => l.k)).toEqual(Array(4).fill('interim')); });
  it('trois secondes dans le cercle ; un ennemi dedans bloque, sortir défait', () => {
    const b = a2(), l = vide(b, 'fanfare'); range(b, 0, l.x, l.y); range(b, 1, DUEL.chateaux[1].x, DUEL.chateaux[1].y); const tenir = (s: number) => avance(b, s, () => range(b, 0, l.x, l.y)); tenir(1); const pr = l.pr; expect(pr).toBeGreaterThan(.2); expect(l.par).toBe(0);
    avance(b, 1, () => { range(b, 0, l.x, l.y); range(b, 1, l.x + 60, l.y); for (const g of b.g) for (const h of g.players[0].heroes) { h.hp = h.max; h.dead = 0; } }); expect(l.pr).toBeCloseTo(pr, 1); range(b, 1, DUEL.chateaux[1].x, DUEL.chateaux[1].y); avance(b, .5, () => range(b, 0, 300, 2100)); expect(l.pr).toBeLessThan(pr);
    tenir(SIGNE_T + 1); expect(l.st).toBe(0); expect(b.score[0].l).toBe(1); expect(b.fanf[0]).toBeGreaterThan(0); expect(b.fanf[1]).toBe(0); expect(b.g[0].players[0].fanf).toBeGreaterThan(0);
  });
  it('les Intérimaires partent avec les deux vagues suivantes', () => { const b = a2(), l = vide(b, 'interim'); range(b, 1, DUEL.chateaux[1].x, DUEL.chateaux[1].y); b.vague = 1e9; avance(b, SIGNE_T + .3, () => range(b, 0, l.x, l.y)); expect(b.renf).toHaveLength(1); for (const n of [3, 6]) { b.vague = 0; pasBataille(b); expect(b.sb[0].filter((m) => m.b!.r === 'interim').length).toBe(n); } expect(b.renf).toHaveLength(0); });
  it('le Gros Contrat donne un boss qui marche sur l’adversaire', () => { const b = a2(), l = vide(b, 'contrat'); range(b, 1, DUEL.chateaux[1].x, DUEL.chateaux[1].y); b.vague = 1e9; avance(b, SIGNE_T + .3, () => range(b, 0, l.x, l.y)); const m = b.sb[0].find((q) => q.b!.r === 'boss')!; expect(m).toBeTruthy(); expect(b.marche).toBe(m.id); const y = m.y; range(b, 0, DUEL.chateaux[0].x, DUEL.chateaux[0].y); avance(b, 12); expect(Math.hypot(m.x - l.x, m.y - y)).toBeGreaterThan(200); m.hp = 0; pasBataille(b); pasBataille(b); expect(b.marche).toBe(0); });
});
describe('à trois châteaux', () => {
  it('trois routes, deux par château, et le même terrain pour chacun', () => {
    expect(TRIPLE.routes).toHaveLength(3); for (const c of [0, 1, 2]) { const v = voies(TRIPLE, c); expect(v).toHaveLength(2); expect(new Set(v.map((q) => enFace(TRIPLE, c, q)))).toEqual(new Set([0, 1, 2].filter((e) => e !== c))); }
    const loin = [0, 1, 2].map((c) => voies(TRIPLE, c).map((v) => Math.hypot(surVoie(TRIPLE, c, v, 900).x - TRIPLE.x, surVoie(TRIPLE, c, v, 900).y - TRIPLE.y))); for (const l of loin) for (const q of l) expect(q).toBeCloseTo(loin[0][0], -1); const tours = [0, 1, 2].flatMap((c) => voies(TRIPLE, c).map((v) => Math.hypot(placeTour(TRIPLE, c, v, 1).x - TRIPLE.x, placeTour(TRIPLE, c, v, 1).y - TRIPLE.y))); for (const q of tours) expect(q).toBeCloseTo(tours[0], -1);
    const w = worldOf(TRIPLE.graine); for (const r of w.rocks) { expect(r.x).toBeGreaterThan(0); for (const q of TRIPLE.chateaux) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeGreaterThan(FOYER - 40); }
  });
  it('un château tombe : son joueur continue en fantôme, les autres se battent jusqu’au bout', () => {
    const b = a3(); avance(b, 15); expect(b.sb.map((l) => l.length)).toEqual([10, 10, 10]); abats(b, 1, 0); expect(b.fin).toBeNull(); expect(b.ko).toEqual([1]); expect(tientB(b, 1)).toBe(false); expect(b.sb[1]).toHaveLength(0); expect(b.leveA).toBeLessThan(PATIENCE); expect(b.leveA).toBeCloseTo(b.t + PRESSES, 0);
    b.vague = 0; pasBataille(b); expect(b.sb[1]).toHaveLength(0); expect(new Set(b.sb[0].map((m) => enFace(TRIPLE, 0, m.b!.v)))).toEqual(new Set([1, 2])); /* les vagues partent encore vers le château tombé */ const s = batSnap(b, 0, 'a', [[], [], []]); expect(s.pl.find((p) => p.id === 'm')!.ko).toBe(1); expect(s.bat!.ko).toEqual([1]); abats(b, 2, 0); expect(b.fin?.c).toBe(0);
  });
  it('l’image distingue les deux adversaires', () => { const b = a3(); avance(b, 12); const s = batSnap(b, 1, 'm', [[], [], []]); expect(s.pl.map((p) => [p.id, p.en ?? 0])).toEqual([['m', 0], ['a', 1], ['z', 2]]); const o = b.sb[2][0]; range(b, 1, o.x, o.y); const z = batSnap(b, 1, 'm', [[], [], []]), m = z.m.find((q) => q[0] === o.id)!; expect(m[5] & F.tiers).toBeTruthy(); expect(m[5] & F.ami).toBe(0); expect(new Set(z.m.map((q) => q[0])).size).toBe(z.m.length); });
  it('une bataille rangée dans un fichier reprend où elle en était', () => { const b = a3(); avance(b, 100); const c = repriseB(JSON.parse(JSON.stringify(b)) as Bataille); avance(c, 5); expect(c.t).toBeCloseTo(b.t + 5, 1); expect(c.sb.flat().length).toBeGreaterThan(0); });
});
describe('les robots', () => {
  it('un robot costaud est plus solide qu’un robot facile, et le joueur ne change pas', () => { const b = a2(), pv = (c: number) => b.g[c].players[0].heroes[0].max, n = pv(1), moi = pv(0); trempe(b, 1, 'z', 2); expect(pv(1)).toBeGreaterThan(n * 1.1); expect(pv(0)).toBe(moi); const d = a2(); trempe(d, 1, 'z', 0); expect(d.g[1].players[0].heroes[0].max).toBeLessThan(n); expect(d.g[1].players[0].heroes[0].hp).toBe(d.g[1].players[0].heroes[0].max); });
  it('une partie entière entre robots va au bout, sans passer sous un château fermé', () => {
    const murs = MURS[0]; MURS[0] = .12; /* des murs minces : la partie se finit plus vite, et le test aussi */ const b = newBataille([[eq('a', EQUIPES_B[0])], [eq('z', EQUIPES_B[1])]], 3); MURS[0] = murs; const R = [robotB(b, 0, 'a', 1), robotB(b, 1, 'z', 1)], CH = DUEL.chateaux; let loin = 0; avance(b, 1700, () => { for (const f of R) f(); for (const c of [0, 1]) if (!b.tr[1 - c].some((m) => m.hp <= 0) && Math.hypot(b.g[c].players[0].x - CH[1 - c].x, b.g[c].players[0].y - CH[1 - c].y) < FOYER) loin++; });
    expect(b.fin).not.toBeNull(); expect(b.t).toBeGreaterThan(120); expect(loin).toBe(0); expect(b.g[0].players[0].lvl).toBeGreaterThan(5); expect(Number.isFinite(b.g[0].players[0].x)).toBe(true);
  }, 60000);
  it('un robot retenu par un décor essaie un côté, puis l’autre', () => {
    const b = a2(), p = b.g[0].players[0], go = robotB(b, 0, 'a', 1), X = 1200, Y = 2100, tours: number[] = []; let droit: number | null = null;
    for (let i = 0; i < 180; i++) { range(b, 0, X, Y); go(); if (Math.hypot(p.ix, p.iy) > .9) { const a = Math.atan2(p.iy, p.ix); droit ??= a; tours.push(Math.atan2(Math.sin(a - droit), Math.cos(a - droit))); } pasBataille(b); for (const g of b.g) g.ev = []; }
    expect(Math.max(...tours)).toBeGreaterThan(1.1); expect(Math.min(...tours)).toBeLessThan(-1.1);
  });
});
