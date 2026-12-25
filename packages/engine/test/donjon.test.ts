// Donjons : portes, gardien, salles, pièges, boss, butin, retour dehors.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DONJONS, DONJON_IDS, DT, MOBS, OUVERTE, age, butin, entre, estDonjon, hurtHero, newGame, newPorte, ouvre, planDonjon, setInput, snapshot, step, type Donjon, type DonjonId, type Game, type HeroId } from '../src/index';

const partie = (n = 1, graine = 5): Game => {
  const g = newGame(graine, Array.from({ length: n }, (_, i) => ({ id: `j${i}`, name: `j${i}`, owned: BASE_HEROES, pity: 0, heroes: (n > 1 ? ['chevalier', 'mage'] : ['chevalier', 'archere', 'mage']).map((id) => ({ id: id as HeroId, up: { pv: 5, force: 5, cadence: 5 }, items: [] })) })));
  g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = newPorte(1e9); return g;
};
const avance = (g: Game, s: number, fin: (g: Game) => boolean = () => false) => { for (let i = 0; i < s / DT && !g.over && !fin(g); i++) { step(g); g.ev.length = 0; for (const p of g.players) { p.cards = null; p.pend = 0; } } };
const fort = (g: Game) => { for (const p of g.players) for (const h of p.heroes) h.hp = h.max = 1e6; };
const vide = (g: Game) => { for (const m of g.mobs) m.hp = 0; };
const L = (g: Game) => g.lieu as Donjon;

describe('la porte', () => {
  it('la première arrive vers 3 minutes, puis une toutes les 3 minutes', () => {
    const g = partie(1); delete g.porte; const vues: number[] = []; let av = 0;
    for (let i = 0; i < 800 / DT; i++) { fort(g); vide(g); g.bossT = 500; step(g); g.ev.length = 0; g.players[0].cards = null; if (g.porte!.id && !av) vues.push(g.t); av = g.porte!.id; const o = g.choses?.find((c) => c.k === 'porte'); if (o) { g.players[0].x = o.x > 2100 ? 700 : 3500; } }
    expect(vues[0]).toBeGreaterThan(160); expect(vues[0]).toBeLessThan(200); expect(vues.length).toBeGreaterThanOrEqual(2); expect(vues[1] - vues[0]).toBeGreaterThan(160); expect(vues[1] - vues[0]).toBeLessThan(320);
  }, 30000);
  it('est gardée environ une fois sur deux, et le gardien tué l’ouvre 90 secondes', () => {
    let gardes = 0; for (let i = 0; i < 200; i++) { const g = partie(1, 100 + i); ouvre(g); if (g.mobs.some((m) => m.k === 'gardien')) gardes++; } expect(gardes).toBeGreaterThan(70); expect(gardes).toBeLessThan(130);
    const g = partie(); ouvre(g, 'volcan', true); const c = g.choses!.find((q) => q.k === 'porte')!; expect(c.st).toBe(0); expect(snapshot(g, 'j0', []).porte).toBeNull(); g.mobs.find((m) => m.k === 'gardien')!.hp = 0; step(g); step(g);
    expect(c.st).toBe(1); expect(OUVERTE).toBe(90); expect(g.porte!.t).toBeGreaterThan(89); expect(snapshot(g, 'j0', []).porte![0]).toBe('Le volcan du barbecue');
  });
  it('se referme toute seule si personne n’entre', () => { const g = partie(); fort(g); ouvre(g, 'biblio', false); g.players[0].x = 400; g.players[0].y = 400; avance(g, 95, (q) => !q.porte!.id); expect(g.porte!.id).toBe(0); expect(g.lieu ?? null).toBeNull(); expect(g.choses!.some((c) => c.k === 'porte')).toBe(false); });
  it('attend toutes les équipes debout, celles à terre suivent', () => {
    const g = partie(3); fort(g); ouvre(g, 'biblio', false); const c = g.choses!.find((q) => q.k === 'porte')!; const poser = (n: number) => g.players.forEach((p, i) => { if (i < n) { p.x = c.x + 30 * i; p.y = c.y + 40; } else { p.x = c.x > 2100 ? c.x - 900 : c.x + 900; p.y = c.y; } });
    for (let i = 0; i < 6 / DT; i++) { poser(2); vide(g); step(g); } expect(g.lieu ?? null).toBeNull();
    for (const h of g.players[2].heroes) { h.dead = 15; h.hp = 0; } for (let i = 0; i < 4 / DT && !g.lieu; i++) { poser(2); vide(g); step(g); } expect(estDonjon(g.lieu)).toBe(true); expect(g.players[2].heroes.every((h) => h.dead === 0 && h.hp === h.max)).toBe(true);
  });
});

describe('le plan', () => {
  it('se traverse toujours, de l’entrée à l’arène', () => {
    for (const d of DONJON_IDS) for (let s = 1; s <= 40; s++) {
      const P = planDonjon(s * 7919, d), m = 26, libre = (x: number, y: number) => P.rects.some((r) => x >= r.x + m && x <= r.x + r.w - m && y >= r.y + m && y <= r.y + r.h - m) && P.blocs.every((b) => Math.hypot(b.x - x, (b.y - y) * 1.5) > b.r + m), r = P.rects[0], z = P.rects[8], vu = new Set<string>(), q = [[Math.round((r.x + r.w / 2) / 12), Math.round((r.y + r.h / 2) / 12)]]; let ok = false;
      while (q.length && !ok) { const [a, b] = q.pop()!; ok = b * 12 < z.y + z.h - 200; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${a + i},${b + j}`; if (!vu.has(k) && libre((a + i) * 12, (b + j) * 12)) { vu.add(k); q.push([a + i, b + j]); } } }
      expect(ok, `${d} ${s}`).toBe(true); expect(P.pieges.length).toBeGreaterThan(6); expect(new Set(P.rects.map((_, i) => i)).size).toBe(9);
    }
  });
});

describe('dans le donjon', () => {
  it('soigne tout le monde, met le dehors en pause et laisse 30 s de calme', () => {
    const g = partie(); avance(g, 20); const dehors = g.mobs.length, bt = g.bossT, a0 = age(g); g.players[0].heroes[1].hp = 3; g.players[0].heroes[2].dead = 12; g.players[0].heroes[2].hp = 0;
    ouvre(g, 'biblio', false); entre(g, 'biblio'); expect(g.players[0].heroes.every((h) => h.hp === h.max && h.dead === 0)).toBe(true); expect(g.dehors!.mobs.length).toBe(dehors); expect(g.mobs.every((m) => m.dort)).toBe(true);
    const t = g.t; avance(g, 28); expect(g.mobs.every((m) => m.dort)).toBe(true); expect(g.players[0].heroes.every((h) => h.hp === h.max)).toBe(true); expect(g.t).toBeCloseTo(t + 28, 0); expect(age(g)).toBeCloseTo(a0, 0); expect(g.bossT).toBe(bt);
    avance(g, 3); expect(g.mobs.some((m) => !m.dort)).toBe(true);
  });
  it('avancer réveille la salle, et la grille s’ouvre quand elle est vide', () => {
    const g = partie(); entre(g, 'volcan'); fort(g); setInput(g, 'j0', 0, -1); avance(g, 12, (q) => q.mobs.some((m) => !m.dort)); expect(g.mobs.some((m) => !m.dort)).toBe(true); expect(g.t).toBeLessThan(12);
    for (let n = 1; n <= 3; n++) { expect(L(g).salle).toBe(n); expect(g.mobs.length).toBeGreaterThan(8); for (const m of g.mobs) expect(DONJONS.volcan.mobs.map((q) => q[0])).toContain(m.k); vide(g); avance(g, .2); } expect(L(g).salle).toBe(4); expect(L(g).ph).toBe(1); expect(g.mobs[0].k).toBe('golem'); expect(g.mobs[0].dort).toBe(true);
  });
  it('on ne passe pas les grilles fermées', () => { const g = partie(); entre(g, 'arachnides'); setInput(g, 'j0', 0, -1); for (let i = 0; i < 40 / DT; i++) { fort(g); step(g); } const r = planDonjon(L(g).graine, 'arachnides').rects[L(g).salle * 2]; expect(g.players[0].y).toBeGreaterThan(r.y); });
  it.each(DONJON_IDS)('%s : le boss vaincu donne objet, or et niveau, puis on ressort', (d: DonjonId) => {
    const g = partie(2); fort(g); avance(g, 10); const dehors = g.mobs.map((m) => m.id); entre(g, d); fort(g); for (let n = 0; n < 3; n++) { vide(g); avance(g, .2); } const r = planDonjon(L(g).graine, d).rects[8]; for (const p of g.players) { p.x = r.x + r.w / 2; p.y = r.y + r.h * .6; }
    avance(g, .2); expect(L(g).ph).toBe(2); avance(g, 12); expect(L(g).ph).toBe(2); const b = g.mobs.find((m) => m.k === DONJONS[d].boss)!; expect(MOBS[b.k].boss).toBe(true); const lvl = g.players.map((p) => p.lvl), or = g.players.map((p) => p.gold), it0 = g.players.map((p) => p.items.length);
    b.hp = 0; const o: string[] = []; for (let i = 0; i < 8 / DT && g.lieu; i++) { step(g); for (const e of g.ev) if (e.e === 'coffre' || e.e === 'loot') o.push(e.e); g.ev.length = 0; } expect(g.lieu ?? null).toBeNull();
    g.players.forEach((p, i) => { expect(p.lvl).toBeGreaterThan(lvl[i]); expect(p.gold).toBeGreaterThan(or[i]); expect(p.items.length).toBeGreaterThan(it0[i]); }); expect(g.mobs.filter((m) => dehors.includes(m.id)).length).toBeGreaterThan(0); expect(g.porte!.next).toBeGreaterThan(150);
  }, 20000);
  it('les pièges blessent les héros et les monstres', () => {
    const g = partie(); entre(g, 'arachnides'); const P = planDonjon(L(g).graine, 'arachnides'), i = P.pieges.findIndex((q) => q.k === 'trappe' && q.salle === 1), q = P.pieges[i], m = g.mobs[0]; m.dort = false; m.born = 0; m.stun = 9; m.x = q.x; m.y = q.y; m.hp = m.max = 5000; const h = g.players[0].heroes; g.players[0].x = q.x; g.players[0].y = q.y; for (const x of h) { x.x = q.x; x.y = q.y; } L(g).pieges[i] = { st: 1, t: .01, d: 1, vus: [] };
    step(g); expect(h.some((x) => x.hp < x.max)).toBe(true); expect(m.hp).toBeLessThan(5000); expect(g.ev.some((e) => e.e === 'x' && e.k === 'p-trappe')).toBe(true);
  });
  it('un fil bloque un héros 3 secondes, sans lui faire mal', () => {
    const g = partie(); entre(g, 'arachnides'); const h = g.players[0].heroes[0], v = h.hp; g.shots.push({ id: g.next++, k: 'fil', x: h.x, y: h.y - 16, vx: 0, vy: 0, ttl: 1, r: 12, dmg: 0, p: -1, h: 0, pierce: 0, boom: 0, hits: [], crit: false, slow: 0, big: false, src: 'aragne' }); step(g); expect(h.toile).toBeCloseTo(3, 1); expect(h.hp).toBe(v);
    setInput(g, 'j0', 0, -1); const y = h.y; avance(g, 1.5); expect(Math.abs(h.y - y)).toBeLessThan(6); avance(g, 1.7); expect(h.toile ?? 0).toBeLessThanOrEqual(0);
  });
  it('équipe entière à terre : Party Wipe', () => { const g = partie(); entre(g, 'biblio'); for (const h of g.players[0].heroes) { h.sh = 0; hurtHero(g, 0, h, 1e9, 'piege'); } step(g); expect(g.over).toBeTruthy(); expect(g.over!.killer).toBe('piege'); expect(g.over!.cause.length).toBeGreaterThan(5); });
  it('une partie reprise en plein donjon continue à l’identique', () => {
    const g = partie(); entre(g, 'biblio'); setInput(g, 'j0', .1, -1); avance(g, 9); const c = JSON.parse(JSON.stringify(g)) as Game; avance(g, 6); avance(c, 6); expect(JSON.stringify(c)).toBe(JSON.stringify(g));
  });
});

it('butin : 55 % commun, 35 % rare, 10 % épique', () => { const g = partie(), n = [0, 0, 0]; for (let i = 0; i < 8000; i++) n[butin(g).r]++; expect(n[0] / 8000).toBeCloseTo(.55, 1); expect(n[1] / 8000).toBeCloseTo(.35, 1); expect(n[2] / 8000).toBeGreaterThan(.08); expect(n[2] / 8000).toBeLessThan(.12); });
