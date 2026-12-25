import { describe, expect, it } from 'vitest';
import { BASE_HEROES, EVTS, MOBS, RAYON, age, arene, lance, newGame, setInput, snapshot, step, type EvtId, type Game, type HeroId, type PlayerSetup } from '../src/index';
const setup = (id: string, heroes: HeroId[] = ['chevalier', 'archere']): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const solide = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { f?.(); step(g); } };
const vide = (g: Game) => { g.spawn = g.wave = g.bossT = 1e9; g.semi = 1e9; g.mobs = g.mobs.filter((m) => m.fixe); };
const seul = (n: number, k: EvtId, ids = ['a']) => { const g = newGame(n, ids.map((i) => setup(i))); vide(g); lance(g, k); return g; };

describe('événements', () => {
  it('un premier avant 5 minutes, puis un toutes les 2 minutes environ, jamais collé à un boss ni deux fois le même', () => {
    for (const seed of [1, 2, 3]) {
      const g = newGame(seed, [setup('a', ['chevalier', 'archere', 'mage'])]), t: number[] = [], k: string[] = []; let was = '';
      run(g, 1100, () => { solide(g); const e = g.evt?.k ?? ''; if (e && !was) { t.push(g.t); k.push(e); expect(g.bossT).toBeGreaterThan(30); } was = e; for (const m of g.mobs) if (MOBS[m.k].boss) m.hp = Math.min(m.hp, 40); g.mobs = g.mobs.filter((m) => m.fixe || MOBS[m.k].boss); });
      expect(t[0]).toBeLessThan(300); expect(t.length).toBeGreaterThan(5); const d = t.slice(1).map((x, i) => x - t[i]), moy = d.reduce((a, b) => a + b, 0) / d.length; expect(moy).toBeGreaterThan(95); expect(moy).toBeLessThan(175); for (let i = 1; i < k.length; i++) expect(k[i]).not.toBe(k[i - 1]);
    }
  }, 30_000); // 55 minutes de jeu simulées
  it('la poule perd de l’or à chaque coup et part au bout de 25 s', () => {
    const g = seul(4, 'poule'), p = g.players[0], m = g.mobs.find((x) => x.k === 'pouledor')!; expect(m).toBeTruthy(); m.hp = m.max = 1e6;
    run(g, 20, () => { solide(g); const d = Math.hypot(m.x - p.x, m.y - p.y) || 1; setInput(g, 'a', (m.x - p.x) / d, (m.y - p.y) / d); }); expect(g.picks.filter((k) => k.k === 'or').length + p.gold).toBeGreaterThan(5); run(g, 6, () => solide(g)); expect(g.mobs.some((x) => x.k === 'pouledor')).toBe(false); expect(g.evt!.k).toBe('');
  });
  it('héros en cage : hors de l’équipe, libéré quand les geôliers sont battus, 1 minute de renfort, 30 % de chances de le garder', () => {
    let gardes = 0, cas = 0;
    for (let n = 1; n <= 90; n++) {
      const g = seul(n, 'cage'), c = g.choses!.find((x) => x.k === 'cage')!; expect(['chevalier', 'archere']).not.toContain(c.hero); expect(g.mobs.every((m) => m.dort)).toBe(true); const neuf = !g.players[0].owned.includes(c.hero!);
      for (const m of g.mobs) m.hp = 0; run(g, .1); expect(g.minions.find((q) => q.hero === c.hero)!.ttl).toBeGreaterThan(59); if (neuf) { cas++; if (g.players[0].fresh.includes(c.hero!)) gardes++; }
      if (n < 4) { run(g, 61, () => solide(g)); expect(g.minions.some((q) => q.hero)).toBe(false); }
    }
    expect(gardes / cas).toBeGreaterThan(.15); expect(gardes / cas).toBeLessThan(.46);
  });
  it('les geôliers dorment tant qu’on reste loin', () => {
    const g = seul(6, 'cage'); run(g, 5, () => solide(g)); expect(g.mobs.filter((m) => m.k === 'geolier').every((m) => m.dort)).toBe(true); const c = g.choses![0]; for (const p of g.players) { p.x = c.x - 150; p.y = c.y; for (const h of p.heroes) { h.x = p.x; h.y = p.y; } } run(g, .2); expect(g.mobs.some((m) => m.dort)).toBe(false);
  });
  it('œuf de dragon : la mère est invincible, le nid donne un objet rare à chaque joueur', () => {
    const g = seul(8, 'oeuf', ['a', 'b']), o = g.choses!.find((c) => c.k === 'oeuf')!, n = g.choses!.find((c) => c.k === 'nid')!, p = g.players[0]; expect(Math.hypot(o.x - n.x, o.y - n.y)).toBeGreaterThan(900);
    p.x = o.x; p.y = o.y; run(g, .1); const m = g.mobs.find((x) => x.k === 'dragonne')!; expect(m).toBeTruthy(); expect(g.evt!.par).toBe(0); m.x = p.x + 60; m.y = p.y; m.born = 0; run(g, 3, () => solide(g)); expect(m.hp).toBe(m.max);
    p.x = n.x; p.y = n.y; run(g, .1); expect(g.evt!.k).toBe(''); expect(g.mobs.some((x) => x.k === 'dragonne')).toBe(false); for (const q of g.players) { expect(q.items).toHaveLength(1); expect(q.items[0].r).toBe(1); expect(q.lent).toBeUndefined(); }
  });
  it('autel maudit : une équipe suffit, les autres sont appelées, personne ne sort, dehors tout attend', () => {
    const g = seul(12, 'autel', ['a', 'b', 'c']), c = g.choses![0]; for (let i = 0; i < 8; i++) g.mobs.push({ ...structuredClone(g.neutres?.[0] ?? {}), id: 9e5 + i, k: 'escargot', x: c.x + 200 - i * 50, y: c.y + 60, hp: 50, max: 50, dmg: 5, atk: 1, born: 0, stun: 0, slow: 0, vuln: 0, elite: false, face: 1, hit: 0, swing: 0, hop: 0, kx: 0, ky: 0, st: '', stT: 0, ax: 0, ay: 0, n: 0 });
    const p = g.players[0]; p.x = c.x + 60; p.y = c.y; g.players[2].x = c.x - 1200; let s = 0; while (!g.lieu && s++ < 30 * 6) { solide(g); step(g); } expect(s / 30).toBeGreaterThan(3); expect(g.lieu).toBeTruthy(); g.lieu!.demon = 'demonmoyen';
    for (const q of g.players) expect(Math.hypot(q.x - c.x, q.y - c.y)).toBeLessThan(RAYON); const dehors = g.dehors!.mobs.length, a0 = age(g), t0 = g.t; for (const m of g.dehors!.mobs) expect(Math.hypot(m.x - c.x, m.y - c.y)).toBeGreaterThan(RAYON);
    run(g, 20, () => { solide(g); for (const m of g.mobs) m.hp = m.max; for (const q of g.players) setInput(g, q.id, 1, .3); }); expect(g.mobs.some((m) => m.k === 'demonmoyen')).toBe(true); for (const q of g.players) for (const h of [q, ...q.heroes]) expect(Math.hypot(h.x - c.x, h.y - c.y)).toBeLessThan(RAYON);
    expect(g.dehors!.mobs).toHaveLength(dehors); expect(g.mobs.every((m) => !!MOBS[m.k].grand)).toBe(true); expect(age(g)).toBeCloseTo(a0, 3); expect(g.t).toBeGreaterThan(t0 + 19); const vu = snapshot(g, 'a', []); expect(vu.lieu![0]).toBe('arene'); expect(vu.m.filter((m) => m[5] & 512)).toHaveLength(dehors);
    const co = g.players.map((q) => q.chests); for (const m of g.mobs) m.hp = 0; run(g, 3, () => solide(g)); expect(g.lieu).toBeNull(); expect(g.mobs).toHaveLength(dehors); g.players.forEach((q, i) => expect(q.chests).toBe(co[i] + 1));
  });
  it('chaque démon sort à sa fréquence et donne sa récompense', () => {
    const n: Record<string, number> = {}; for (let s = 1; s <= 300; s++) { const g = newGame(s * 17, [setup('a')]); arene(g, { x: 2100, y: 1500 }); run(g, 2, () => solide(g)); n[g.lieu!.demon] = (n[g.lieu!.demon] ?? 0) + 1; }
    expect(n.demonmoyen).toBeGreaterThan(150); expect(n.demonmoyen).toBeLessThan(210); for (const k of ['feufollet', 'belze']) { expect(n[k]).toBeGreaterThan(35); expect(n[k]).toBeLessThan(90); }
    const r = new Set<number>(); for (let s = 1; s < 12; s++) { const g = newGame(s, [setup('a')]), p = g.players[0]; arene(g, { x: 2100, y: 1500 }, 'belze'); run(g, 2.5, () => solide(g)); const l = p.lvl; for (const m of g.mobs) m.hp = 0; run(g, .1); expect(p.items).toHaveLength(1); r.add(p.items[0].r); expect(p.lvl).toBe(l + 2); expect(p.cards).toHaveLength(3); } expect([...r].sort()).toEqual([1, 2]);
  });
  it('tombes : des squelettes jusqu’à leur destruction, puis de l’or', () => {
    const g = seul(14, 'tombes'), e = g.evt!, p = g.players[0]; p.x = e.px - 300; p.y = e.py; run(g, 9, () => { solide(g); for (const m of g.mobs) if (m.k === 'tombeau') m.hp = m.max; }); expect(g.mobs.filter((m) => m.k === 'squelette').length).toBeGreaterThan(2);
    for (const m of g.mobs) m.hp = 0; const or = p.gold; run(g, 3, () => { solide(g); g.mobs = []; }); expect(g.evt!.k).toBe(''); expect(p.gold).toBeGreaterThan(or + 10);
  });
  it('procession : paisible, le dernier donne un trésor, bousculer un pèlerin les fâche tous', () => {
    const g = seul(16, 'procession'), p = g.players[0], loin = () => { solide(g); g.mobs = []; const e = g.evt!; p.x = e.px + 300 * Math.sin(e.a) - 60; p.y = e.py - 300 * Math.cos(e.a); }; run(g, 12, loin); expect(g.neutres).toHaveLength(9); const t = g.neutres![8]; run(g, 5, loin); expect(t.born).toBe(0); const c = p.chests; p.x = t.x - Math.cos(g.evt!.a) * 40; p.y = t.y - Math.sin(g.evt!.a) * 40; run(g, .05); expect(p.chests).toBe(c + 1); expect(g.neutres!.length).toBe(9);
    const h = seul(16, 'procession'), q = h.players[0]; run(h, 12, () => { solide(h); }); const m = h.neutres?.find((x) => !x.born); if (m) { q.x = m.x; q.y = m.y; run(h, .1); } expect(h.neutres).toHaveLength(0); expect(h.mobs.some((x) => x.k === 'tresorier')).toBe(true); run(h, 2, () => solide(h)); expect(h.evt!.k).toBe('procession');
  });
  it('une partie enregistrée en plein événement ou dans l’arène reprend à l’identique', () => {
    for (const k of [...EVTS, 'arene'] as const) { const g = newGame(31, [setup('a', ['chevalier', 'mage', 'archere'])]); run(g, 20); if (k === 'arene') arene(g, { x: 2100, y: 1700 }, 'belze'); else lance(g, k); run(g, 6, () => solide(g)); const h: Game = JSON.parse(JSON.stringify(g)); run(g, 12); run(h, 12); expect(JSON.stringify(h)).toBe(JSON.stringify(g)); }
  }, 30_000);
});
