// Les retours de la 1.38 : pièges éteints dans une salle finie, huit secondes de répit en sortant, et combien de héros par équipe.
import { describe, expect, it } from 'vitest';
import { DONJON_IDS, DT, MAX_HEROES, MAX_PLAYERS, MAX_SOLO, MOBS, SLOT_COST, TREVE, addMob, dist, entre, graineDe, herosMax, newGame, ouvre, planDonjon, snapshot, step, tableMax, type Donjon, type Game, type HeroId, type PlayerSetup, type RegionId } from '../src';
const setup = (id = 'a', heroes: HeroId[] = ['chevalier', 'archere', 'pretre']): PlayerSetup => ({ id, name: id, owned: heroes, pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const seul = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, last: '', l: [] }; };
const run = (g: Game, s: number, f: () => void = () => {}) => { for (let i = 0; i < s / DT && !g.over; i++) { f(); step(g); } };
const partie = (r: RegionId, ...l: PlayerSetup[]) => { const g = newGame(graineDe(r, 5), l.length ? l : [setup()]); seul(g); run(g, .1); return g; };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i], dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
const L = (g: Game) => g.lieu as Donjon, finie = (g: Game) => { for (const m of g.mobs) m.hp = 0; const n = L(g).salle; for (let i = 0; i < 9 && L(g).salle === n; i++) { if (L(g).regle) L(g).regle!.ph = 2; step(g); } };

describe('les pièges d’une salle finie', () => {
  it.each(DONJON_IDS)('%s : ils ne s’annoncent plus, ne blessent plus, ne ralentissent plus', (d) => {
    const g = partie('trone'); entre(g, d); const P = planDonjon(L(g).graine, d), miens = P.pieges.map((q, i) => ({ q, i })).filter((x) => x.q.salle === 1); expect(miens.length).toBeGreaterThan(2);
    const tete = miens.find((x) => x.q.alt !== undefined)!; let vu = false; run(g, 6, () => { va(g, tete.q.x, tete.q.y + 260); for (const m of g.mobs) m.dort = true; vu ||= L(g).pieges.some((s, i) => P.pieges[i].salle === 1 && s.st > 0); }); expect(vu).toBe(true);
    finie(g); expect(L(g).salle).toBe(2); expect(miens.every(({ i }) => L(g).pieges[i].st === 0)).toBe(true); const h = g.players[0].heroes; for (const x of h) { x.hp = x.max; x.dead = 0; }
    for (const { q, i } of miens) for (let t = 0; t < 4 / DT; t += 1) { va(g, q.x, q.y); for (const m of g.mobs) { m.dort = true; m.stun = 9; } step(g); expect(L(g).pieges[i].st).toBe(0); expect(g.players[0].lent).toBeUndefined(); if (q.y > P.rects[2].y + 150) expect(h.every((x) => x.hp === x.max)).toBe(true); else for (const x of h) x.hp = x.max; } // tout près de la sortie, ce sont les pièges du couloir suivant qui débordent
  });
  it('ceux de la salle suivante, eux, marchent', () => { const g = partie('trone'); entre(g, 'volcan'); finie(g); const P = planDonjon(L(g).graine, 'volcan'), q = P.pieges.find((x) => x.salle === 2 && x.alt !== undefined)!; let vu = false; run(g, 9, () => { va(g, q.x, q.y + 200); for (const m of g.mobs) m.dort = true; vu ||= snapshot(g, 'a', []).pi!.some(([i]) => P.pieges[i].salle === 2); }); expect(vu).toBe(true); });
});

describe('en sortant d’un donjon', () => {
  const dehors = (...l: PlayerSetup[]) => { const g = partie('plaine', ...l), p = g.players[0]; for (let i = 0; i < 8; i++) addMob(g, 'gobelin', p.x + 90 + i * 20, p.y + i * 12); addMob(g, 'dragon', p.x + 200, p.y); entre(g, 'biblio'); return g; }, sors = (g: Game) => { L(g).ph = 3; L(g).att = 9; g.ev = []; step(g); };
  it('huit secondes sans un monstre, puis ils reviennent, pas sur les pieds', () => {
    const g = dehors(), p = g.players[0]; sors(g); expect(g.lieu ?? null).toBeNull(); expect(TREVE).toBe(8); const s = snapshot(g, 'a', []); expect(s.tv).toBe(8); expect(s.m).toHaveLength(0); expect(g.mobs.length).toBe(9);
    for (const h of p.heroes) h.hp = h.max; run(g, 7.8, () => { va(g, 2100 + g.t * 12 % 300, 2100); }); expect(snapshot(g, 'a', []).m).toHaveLength(0); expect(p.heroes.every((h) => h.hp === h.max && !h.dead)).toBe(true);
    run(g, .3); expect(g.treve).toBeUndefined(); expect(snapshot(g, 'a', []).tv).toBeUndefined(); expect(snapshot(g, 'a', []).m.length).toBeGreaterThan(0); expect(Math.min(...g.mobs.map((m) => dist(m, p)))).toBeGreaterThan(370);
    let coups = false; run(g, 20, () => { coups ||= p.heroes.some((h) => h.hp < h.max); }); expect(coups).toBe(true);
  });
  it('ni vague, ni costaud, ni boss, ni mission pendant ce temps', () => {
    const g = dehors(setup('a'), setup('b')); sors(g); g.spawn = g.semi = g.bossT = 0; g.wave = 0; g.evt!.next = 0; const n = g.mobs.length; run(g, 7.8); expect(g.mobs.length).toBe(n); expect(g.evt!.k).toBe(''); expect(g.bossT).toBeGreaterThan(0); run(g, 12); expect(g.mobs.length).toBeGreaterThan(n); expect(g.mobs.some((m) => MOBS[m.k].boss)).toBe(true);
  });
  it('un gardien reste devant sa porte', () => { const g = partie('plaine'); ouvre(g, 'volcan', true); entre(g, 'biblio'); sors(g); const q = g.mobs.find((m) => m.k === 'gardien')!; expect(q.born).toBeLessThan(1.2); });
  it('une partie enregistrée pendant le répit reprend', () => { const g = dehors(); sors(g); run(g, 2); const r = JSON.parse(JSON.stringify(g)) as Game; run(r, 6.3); expect(r.treve).toBeUndefined(); expect(r.mobs.every((m) => m.born < 1.3)).toBe(true); expect(snapshot(r, 'a', []).tv).toBeUndefined(); });
});

describe('combien de héros par équipe', () => {
  it('cinq seul, trois chacun à deux et à trois, deux jusqu’à sept, un à huit ; huit en tout au plus', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(herosMax)).toEqual([5, 3, 3, 2, 2, 2, 2, 1]); expect([1, 2, 3, 4, 5, 6, 7, 8].map(tableMax)).toEqual([5, 6, 8, 8, 8, 8, 8, 8]); expect([MAX_SOLO, MAX_HEROES, MAX_PLAYERS]).toEqual([5, 8, 8]); expect(SLOT_COST).toHaveLength(MAX_SOLO);
  });
  it('à huit, un donjon a de la place pour tous', () => { const g = partie('trone', ...Array.from({ length: 8 }, (_, i) => setup(`j${i}`, ['mage']))); entre(g, 'biblio'); const r = planDonjon(L(g).graine, 'biblio').rects; expect(new Set(g.players.map((p) => Math.round(p.x))).size).toBe(8); for (const p of g.players) { expect(p.x).toBeGreaterThan(r[0].x); expect(p.x).toBeLessThan(r[0].x + r[0].w); } for (let i = 0; i < 3; i++) finie(g); run(g, .2); expect(L(g).ph).toBe(1); va(g, r[8].x + r[8].w / 2, r[8].y + 300); L(g).att = 99; step(g); expect(L(g).ph).toBe(2); for (const p of g.players) { expect(p.x).toBeGreaterThan(r[8].x + 20); expect(p.x).toBeLessThan(r[8].x + r[8].w - 20); } });
});
