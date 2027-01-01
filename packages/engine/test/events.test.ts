import { describe, expect, it } from 'vitest';
import { BASE_HEROES, EVTS, MOBS, RAYON, age, arene, hurtMob, lance, newGame, graineDe, objectif, setInput, snapshot, step, type EvtId, type Game, type HeroId, type MobId, type PlayerSetup, AGONIE, ETALE, RAMASSE } from '../src/index';
/** Un boss tombe, son butin se montre, et seulement après on le gagne */
const BUTIN = AGONIE + ETALE + RAMASSE + .15;
const setup = (id: string, heroes: HeroId[] = ['chevalier', 'archere']): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const solide = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { f?.(); step(g); } };
const vide = (g: Game) => { g.spawn = g.wave = g.bossT = 1e9; g.semi = 1e9; g.mobs = g.mobs.filter((m) => m.fixe); };
const seul = (n: number, k: EvtId, ids = ['a']) => { const g = newGame(n, ids.map((i) => setup(i))); vide(g); lance(g, k); return g; };

describe('événements', () => {
  it('toujours quelque chose à faire sur la carte : jamais plus de quelques secondes sans événement ni porte', () => {
    for (const seed of [1, 2, 3]) {
      const g = newGame(seed, [setup('a', ['chevalier', 'archere', 'mage'])]), t: number[] = [], k: string[] = []; let was = '', creux = 0, pire = 0;
      run(g, 700, () => { solide(g); const e = g.evt?.k ?? ''; if (e && !was) { t.push(g.t); k.push(e); } was = e; creux = g.t > 41 && !objectif(g) ? creux + 1 / 30 : 0; pire = Math.max(pire, creux); for (const m of g.mobs) if (MOBS[m.k].boss) m.hp = Math.min(m.hp, 40); g.mobs = g.mobs.filter((m) => m.fixe || MOBS[m.k].boss); });
      expect(t[0]).toBeLessThan(41); expect(pire).toBeLessThan(8); const d = t.slice(1).map((x, i) => x - t[i]), moy = d.reduce((a, b) => a + b, 0) / d.length; expect(moy).toBeGreaterThan(60); expect(moy).toBeLessThan(105); for (let i = 1; i < k.length; i++) expect(k[i]).not.toBe(k[i - 1]);
    }
  }, 30_000); // 35 minutes de jeu simulées
  it('les cartes qui racontent une histoire gardent des événements plus rares', () => { const g = newGame(graineDe('village', 7), [setup('a')]); step(g); expect(g.evt!.next).toBeGreaterThan(65); const h = newGame(7, [setup('a')]); step(h); expect(h.evt!.next).toBeLessThan(41); });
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
    const r = new Set<number>(); for (let s = 1; s < 12; s++) { const g = newGame(s, [setup('a')]), p = g.players[0]; arene(g, { x: 2100, y: 1500 }, 'belze'); run(g, 2.5, () => solide(g)); const l = p.lvl; for (const m of g.mobs) m.hp = 0; run(g, .1); expect(p.items).toHaveLength(1); r.add(p.items[0].r); expect(p.lvl).toBe(l); /* il s'écroule d'abord */ run(g, BUTIN, () => solide(g)); expect(p.lvl).toBeGreaterThanOrEqual(l + 2); expect(p.lvl).toBeLessThan(l + 5); expect(p.cards).toHaveLength(3); } expect([...r].sort()).toEqual([1, 2]);
  });
  it('tombes : des squelettes jusqu’à leur destruction, puis de l’or', () => {
    const g = seul(14, 'tombes'), e = g.evt!, p = g.players[0]; p.x = e.px - 300; p.y = e.py; run(g, 9, () => { solide(g); for (const m of g.mobs) if (m.k === 'tombeau') m.hp = m.max; }); expect(g.mobs.filter((m) => m.k === 'squelette').length).toBeGreaterThan(2);
    for (const m of g.mobs) m.hp = 0; const or = p.gold; run(g, 3, () => { solide(g); g.mobs = []; }); expect(g.evt!.k).toBe(''); expect(p.gold).toBeGreaterThan(or + 10);
  });
  it('procession : les pèlerins sont hors d’atteinte, et rien ne se fâche tant qu’on ne touche pas au coffre', () => {
    const g = seul(16, 'procession'), p = g.players[0], e = g.evt!, tr = () => g.mobs.find((m) => m.k === 'tresorier')!, va = (m: { x: number; y: number }, d: number) => { const dx = m.x - Math.sin(e.a) * d - p.x, dy = m.y + Math.cos(e.a) * d - p.y; p.x += dx; p.y += dy; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
    run(g, 12, () => { solide(g); va({ x: e.px, y: e.py }, 420); }); expect(g.neutres).toHaveLength(8); expect(g.neutres!.every((m) => m.k === 'pelerin')).toBe(true);
    // on marche dans la file, on tape partout : rien
    const m = g.neutres!.find((x) => !x.born)!; run(g, 1.5, () => { solide(g); va(m, 0); const l = p.heroes[0].sk[0]; l.cd = 0; l.ring = 1.4; }); expect(g.neutres).toHaveLength(8); expect(g.neutres!.every((x) => x.hp === x.max)).toBe(true); expect(e.k).toBe('procession');
    // le trésorier n'est une cible que de près
    run(g, 6, () => { solide(g); va({ x: e.px, y: e.py }, 420); }); expect(tr().born).toBeGreaterThan(0); expect(tr().hp).toBe(tr().max); const coffres = p.chests; let n = 0; while (g.neutres!.length && n++ < 300) { solide(g); va(tr(), 60); step(g); }
    expect(g.neutres).toHaveLength(0); expect(tr().hp).toBeLessThan(tr().max); const f = g.mobs.filter((x) => x.k === 'pelerin'); expect(f.length).toBeGreaterThan(2); run(g, .6, () => solide(g)); expect(f.every((x) => x.born <= 0)).toBe(true); expect(hurtMob(g, f[0], 5, 0)).toBeGreaterThan(0);
    tr().hp = 0.01; hurtMob(g, tr(), 99, 0); run(g, 1.4, () => solide(g)); expect(p.chests).toBe(coffres + 1); expect(e.k).toBe('');
  });
  it('procession : laissée tranquille, elle s’en va sans laisser personne', () => { const g = seul(16, 'procession'), p = g.players[0], e = g.evt!; run(g, 40, () => { solide(g); p.x = e.px - Math.sin(e.a) * 400; p.y = e.py + Math.cos(e.a) * 400; for (const h of p.heroes) { h.x = p.x; h.y = p.y; } }); expect(e.k).toBe(''); expect(g.mobs.some((m) => ['tresorier', 'pelerin'].includes(m.k))).toBe(false); });
  it('un boss d’essai dans l’arène a son propre texte, et pas la récompense de Belzé', () => {
    for (const k of ['mammouth', 'golem', 'enrhume'] as MobId[]) { const g = newGame(5, [setup('a')]), p = g.players[0], t: string[] = []; arene(g, { x: 2100, y: 1500 }, k); run(g, 2.2, () => { solide(g); for (const e of g.ev) if (e.e === 't') t.push(e.t); g.ev.length = 0; }); expect(t.join()).toContain(MOBS[k].nom); expect(t.join()).not.toMatch(/Belz/); const l = p.lvl; for (const m of g.mobs) m.hp = 0; run(g, .1, () => { for (const e of g.ev) if (e.e === 't') t.push(e.t); g.ev.length = 0; }); expect(t.join()).not.toMatch(/Belz/); expect(p.lvl).toBe(l); }
  });
  it('une partie enregistrée en plein événement ou dans l’arène reprend à l’identique', () => {
    for (const k of [...EVTS, 'arene'] as const) { const g = newGame(31, [setup('a', ['chevalier', 'mage', 'archere'])]); run(g, 20); if (k === 'arene') arene(g, { x: 2100, y: 1700 }, 'belze'); else lance(g, k); run(g, 6, () => solide(g)); const h: Game = JSON.parse(JSON.stringify(g)); run(g, 12); run(h, 12); expect(JSON.stringify(h)).toBe(JSON.stringify(g)); }
  }, 30_000);
});
