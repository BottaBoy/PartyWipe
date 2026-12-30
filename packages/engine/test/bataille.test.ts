import { describe, expect, it } from 'vitest';
import { ATTENTE, CHAMP, CHATEAUX, EQUIPES_B, F, FOYER, HEROES, MOBS, MURS, PATIENCE, PREMIERE, RAPPEL, ROUTES, SALVE, SIZE, TROT, abattuB, auFoyer, batSnap, enRoute, hurtHero, hurtMob, newBataille, ouverte, pasBataille, placeTour, rappelle, robotB, speedOf, surVoie, trempe, viseHeros, visageB, worldOf, type Bataille, type HeroId, type PlayerSetup } from '../src/index';
const eq = (id: string, l: HeroId[] = ['chevalier', 'archere', 'pretre'], up = 0): PlayerSetup => ({ id, name: id, owned: l, pity: 0, heroes: l.map((h) => ({ id: h, up: { pv: up, force: up, cadence: up }, items: [] })) });
const neuve = (n = 1): Bataille => newBataille([Array.from({ length: n }, (_, i) => eq(`a${i}`)), Array.from({ length: n }, (_, i) => eq(`z${i}`))], 5);
const avance = (b: Bataille, s: number, chaque?: () => void): void => { for (let i = 0; i < s * 30 && !b.fin; i++) { chaque?.(); pasBataille(b); for (const g of b.g) g.ev = []; } };
/** Loin de tout, pour ne pas gêner */
const range = (b: Bataille, c: number, x: number, y: number, i = 0): void => { const p = b.g[c].players[i]; p.x = x; p.y = y; p.heroes.forEach((h, j) => { h.x = x + j * 30; h.y = y; }); };

describe('le terrain', () => {
  it('le haut est le reflet exact du bas', () => {
    for (const v of [0, 1]) for (const s of [100, 900, 2000, 3000]) { const a = surVoie(0, v, s), z = surVoie(1, v, s); expect(z.x).toBeCloseTo(a.x, 0); expect(z.y).toBeCloseTo(SIZE - a.y, 0); }
    for (const v of [0, 1]) for (const r of [0, 1, 2]) { const a = placeTour(0, v, r), z = placeTour(1, v, r); expect(z.x).toBeCloseTo(a.x, 0); expect(z.y).toBeCloseTo(SIZE - a.y, 0); }
    expect(ROUTES[0].l).toBeCloseTo(ROUTES[1].l, 3); expect(CHATEAUX.map((q) => q.id)).toEqual(['ferme', 'cour']);
  });
  it('aucun rocher sur les routes ni devant les châteaux', () => { const w = worldOf(CHAMP); expect(w.champ).toBe(true); expect(w.rocks.length).toBeGreaterThan(20); for (const r of w.rocks) { for (const v of ROUTES) expect(Math.min(...v.p.map((q) => Math.hypot(q.x - r.x, q.y - r.y)))).toBeGreaterThan(100); for (const q of CHATEAUX) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeGreaterThan(FOYER - 40); } });
  it('un point de la route retrouve son chemin fait', () => { for (const c of [0, 1]) for (const s of [300, 1500, 2700]) expect(Math.abs(enRoute(c, 1, surVoie(c, 1, s)).s - s)).toBeLessThan(35); });
});
describe('les vagues, les tours et le château', () => {
  it('les sbires partent des deux châteaux, sur les deux routes, à la même heure', () => { const b = neuve(); avance(b, PREMIERE + .1); expect(b.sb.map((l) => l.length)).toEqual([10, 10]); expect(b.sb[0].filter((m) => m.b!.v === 0)).toHaveLength(5); avance(b, SALVE); expect(b.sb[0].length).toBeGreaterThan(12); });
  it('les tours tombent dans l’ordre, et le château attend une route ouverte', () => {
    const b = neuve(), t = (v: number, n: number) => b.tr[1].find((m) => m.b!.v === v && m.b!.n === n)!; expect(t(0, 2).prot).toBe(false); expect(t(0, 1).prot).toBe(true); expect(b.ch[1].prot).toBe(true);
    for (const n of [2, 1, 0]) { expect(t(0, n).prot).toBe(false); t(0, n).hp = 0; abattuB(b.g[0], t(0, n), 0); } expect(ouverte(b, 1, 0)).toBe(true); expect(ouverte(b, 1, 1)).toBe(false); expect(b.ch[1].prot).toBe(false); expect(b.ch[0].prot).toBe(true); expect(b.score[0].t).toBe(3);
    b.ch[1].hp = 0; abattuB(b.g[0], b.ch[1], 0); expect(b.fin?.c).toBe(0);
  });
  it('une tour ne craint presque rien d’une équipe venue sans ses sbires', () => {
    const b = neuve(); pasBataille(b); const T = b.tr[1].find((m) => m.b!.v === 0 && m.b!.n === 2)!, coup = () => { const a = T.hp; hurtMob(b.g[0], T, 100, 0, { h: 0 }); return a - T.hp; }, seul = coup(); avance(b, PREMIERE + 1); for (const m of b.sb[0]) { m.x = T.x + 60; m.y = T.y; } const avec = coup(); expect(avec).toBeGreaterThan(seul * 2.5);
  });
  it('à vingt minutes les Maîtres se lèvent, et la partie finit même si personne ne joue', () => { const b = neuve(); b.t = PATIENCE - 1; avance(b, 2); expect(b.leve).toBe(true); expect(b.ch[0].prot).toBe(false); const v = b.ch[0].hp; avance(b, 5); expect(b.ch[0].hp).toBeLessThan(v); avance(b, 400); expect(b.fin).not.toBeNull(); });
});
describe('les héros', () => {
  it('un coup sur la cible blesse le vrai héros, dans l’autre camp, et le met à terre', () => {
    const b = neuve(); pasBataille(b); range(b, 0, 2100, 2100); range(b, 1, 2160, 2100); for (const p of [b.g[0].players[0], b.g[1].players[0]]) for (const h of p.heroes) h.inv = 0; pasBataille(b); const h = b.g[1].players[0].heroes[0], cible = b.cib[0].find((m) => m.b!.h![1] === 0)!, a = h.hp; hurtMob(b.g[0], cible, 60, 0, { h: 0 }); expect(h.hp).toBeLessThan(a); hurtMob(b.g[0], cible, 1e5, 0, { h: 0 }); expect(h.dead).toBeGreaterThan(0); expect(b.score[0].k).toBe(1);
  });
  it('un héros tombé attend au château, et repart avec son équipe', () => {
    const b = neuve(), p = b.g[0].players[0], h = p.heroes[1]; range(b, 0, 2100, 2100); range(b, 1, 2100, 60); h.dead = .5; h.hp = 0; avance(b, 2); expect(h.dead).toBeGreaterThan(ATTENTE - 20); range(b, 0, CHATEAUX[0].x + 210, CHATEAUX[0].y); avance(b, 1); expect(h.dead).toBeLessThanOrEqual(0); expect(Math.hypot(h.x - p.x, h.y - p.y)).toBeLessThan(200);
  });
  it('le retour prend cinq secondes, et bouger l’annule', () => {
    const b = neuve(), g = b.g[0], p = g.players[0]; range(b, 0, 2100, 2100); rappelle(b, 0, 'a0'); expect(p.rap).toBeTruthy(); avance(b, 2); p.ix = 1; avance(b, .2); expect(p.rap).toBeUndefined(); p.ix = 0; range(b, 0, 2100, 2100); rappelle(b, 0, 'a0'); avance(b, RAPPEL + .3); expect(auFoyer(g, p)).toBe(true);
  });
  it('loin de tous, l’équipe trotte ; un ennemi en vue ou un coup reçu l’arrête', () => {
    const b = neuve(), p = b.g[0].players[0], v = () => speedOf(p); range(b, 0, 2100, 2100); range(b, 1, 2100, 60); for (const h of b.g[1].players[0].heroes) h.inv = 0; p.iy = -1; avance(b, 1); const pas = v(); expect(p.trot ?? 0).toBe(0); avance(b, 2.5); expect(p.trot).toBe(1); expect(v()).toBeCloseTo(pas * (1 + TROT), 3);
    range(b, 1, p.x, p.y - 300); avance(b, .4); expect(p.trot).toBe(0); range(b, 1, 2100, 60); range(b, 0, 2100, 2100); avance(b, 3); expect(p.trot).toBe(1); p.heroes[0].inv = 0; hurtHero(b.g[0], 0, p.heroes[0], 5, 'lapin'); avance(b, .5); expect(p.trot).toBe(0);
    p.iy = 0; avance(b, 4); expect(p.trot).toBe(0);
  });
  it('les deux camps ont les mêmes sbires, seul le dessin change', () => {
    const b = neuve(); b.nv = 5; avance(b, PREMIERE + .1); const [u, z] = b.sb.map((l) => l.map((m) => [m.b!.r, m.max, m.dmg, MOBS[m.k].r])); expect(u).toHaveLength(12); expect(u).toEqual(z); expect(b.sb[0].map(visageB)).not.toEqual(b.sb[1].map(visageB));
    const o = b.sb[0][0]; range(b, 0, o.x, o.y + 60); const s = batSnap(b, 0, 'a0', [[], []]); expect(s.m.some((m) => m[1] === 'lapin')).toBe(true); expect(s.m.some((m) => /^b_(fantassin|tireur|siege|costaud)/.test(String(m[1])))).toBe(false);
  });
  it('viser les héros se coupe et se remet', () => { const b = neuve(), p = b.g[0].players[0]; viseHeros(b, 0, 'a0'); expect(p.vise).toBe(true); viseHeros(b, 0, 'a0'); expect(p.vise).toBe(false); });
  it('les améliorations du compte ne comptent qu’au quart', () => { const pv = (up: number) => newBataille([[eq('a', ['chevalier'], up)], [eq('z')]], 1).g[0].players[0].heroes[0].max; expect(pv(0)).toBe(HEROES.chevalier.pv); const plus = pv(10) / pv(0) - 1; expect(plus).toBeGreaterThan(0); expect(plus).toBeLessThan(.2); });
});
describe('les robots et l’image', () => {
  it('un robot costaud est plus solide qu’un robot facile, et le joueur ne change pas', () => { const b = neuve(), pv = (c: number) => b.g[c].players[0].heroes[0].max, n = pv(1), moi = pv(0); trempe(b, 1, 'z0', 2); expect(pv(1)).toBeGreaterThan(n * 1.1); expect(pv(0)).toBe(moi); const d = neuve(); trempe(d, 1, 'z0', 0); expect(d.g[1].players[0].heroes[0].max).toBeLessThan(n); expect(d.g[1].players[0].heroes[0].hp).toBe(d.g[1].players[0].heroes[0].max); });
  it('une partie entière entre robots va au bout, sans passer sous un château fermé', () => {
    const murs = MURS[0]; MURS[0] = .12; /* des murs minces : la partie se finit plus vite, et le test aussi */ const b = newBataille([[eq('a', EQUIPES_B[0])], [eq('z', EQUIPES_B[1])]], 3); MURS[0] = murs; const R = [robotB(b, 0, 'a', 1), robotB(b, 1, 'z', 1)]; let loin = 0; avance(b, 1700, () => { for (const f of R) f(); for (const c of [0, 1]) if (!b.tr[1 - c].some((m) => m.hp <= 0) && Math.hypot(b.g[c].players[0].x - CHATEAUX[1 - c].x, b.g[c].players[0].y - CHATEAUX[1 - c].y) < FOYER) loin++; });
    expect(b.fin).not.toBeNull(); expect(b.t).toBeGreaterThan(120); expect(loin).toBe(0); expect(b.g[0].players[0].lvl).toBeGreaterThan(5); expect(Number.isFinite(b.g[0].players[0].x)).toBe(true);
  }, 60000);
  it('un robot retenu par un décor essaie un côté, puis l’autre', () => {
    const b = neuve(), p = b.g[0].players[0], go = robotB(b, 0, 'a0', 1), X = 1200, Y = 2100, tours: number[] = []; let droit: number | null = null;
    for (let i = 0; i < 180; i++) { range(b, 0, X, Y); go(); if (Math.hypot(p.ix, p.iy) > .9) { const a = Math.atan2(p.iy, p.ix); droit ??= a; tours.push(Math.atan2(Math.sin(a - droit), Math.cos(a - droit))); } pasBataille(b); for (const g of b.g) g.ev = []; }
    expect(Math.max(...tours)).toBeGreaterThan(1.1); expect(Math.min(...tours)).toBeLessThan(-1.1);
  });
  it('l’écran reçoit mon camp d’abord, puis les équipes d’en face, marquées', () => {
    const b = neuve(2); avance(b, 12); const s = batSnap(b, 1, 'z1', [[], []]); expect(s.pl.map((p) => p.id)).toEqual(['z0', 'z1', 'a0', 'a1']); expect(s.pl.map((p) => !!p.en)).toEqual([false, false, true, true]); expect(s.bat!.t).toHaveLength(12); expect(s.bat!.c).toBe(1); expect(s.bat!.e.filter((e) => e[4])).toHaveLength(1); expect(s.bat!.s.length).toBe(20);
    range(b, 1, ...(({ x, y }) => [x, y] as const)(b.sb[1][0]), 1); const z = batSnap(b, 1, 'z1', [[], []]); expect(z.m.some((m) => m[5] & F.ami)).toBe(true); expect(new Set(z.m.map((m) => m[0])).size).toBe(z.m.length); expect(z.m.some((m) => m[1] === ('b_heros' as never))).toBe(false);
  });
  it('les cibles cachées n’entrent pas dans la liste des monstres', () => { expect(Object.keys(MOBS).some((k) => k.startsWith('b_'))).toBe(false); });
});
