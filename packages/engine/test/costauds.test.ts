import { describe, expect, it } from 'vitest';
import { BASE_HEROES, DT, HERO_IDS, MALEDICTIONS, MAL_IDS, MOBS, REPLIQUES, abandon, addMob, coupsA, healHero, hurtMob, newGame, results, snapshot, step, viesA, type Game, type HeroId, type MalId, type MobId, type Quand } from '../src';
const jeu = (team: HeroId[] = ['chevalier', 'archere'], at = 0, mal: MalId | null = null, seed = 77): Game => newGame(seed, [{ id: 'a', name: 'A', owned: BASE_HEROES, pity: 0, heroes: team.map((id) => ({ id, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) }], at, mal);
/** Personne d'autre n'arrive, et les héros ne tombent pas */
const calme = (g: Game) => { g.spawn = g.wave = g.bossT = 1e9; g.semi = 1e9; g.evt = { k: '', t: 1e9 } as never; g.porte = { t: 1e9 } as never; for (const h of g.players[0].heroes) { h.max = h.hp = 1e6; h.atk = 1e9; h.sk = []; } };
const pose = (g: Game, k: MobId, dx: number, dy: number) => { const p = g.players[0], m = addMob(g, k, p.x + dx, p.y + dy); m.born = 0; m.stT = 0; m.atk = 0; m.hp = m.max = 1e6; return m; };
const joue = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT; i++) { step(g); f?.(); g.ev.length = 0; } };

describe('difficulté', () => {
  it('les trois premières minutes restent douces, puis la pente se redresse', () => {
    expect(viesA(0)).toBe(1); expect(viesA(2)).toBeLessThan(1.35); expect(coupsA(2)).toBeLessThan(1.2);
    for (let m = 1; m < 25; m++) { expect(viesA(m + 1) - viesA(m)).toBeGreaterThan(viesA(m) - viesA(m - 1)); expect(coupsA(m + 1) - coupsA(m)).toBeGreaterThan(coupsA(m) - coupsA(m - 1)); }
    expect(viesA(10) * coupsA(10)).toBeGreaterThan(10);
  });
  it('lion, dragonneau et pigeon attendent la huitième minute', () => {
    const vus = (at: number, d: number) => { const g = jeu(['chevalier'], at), s = new Set<string>(); for (const h of g.players[0].heroes) h.max = h.hp = 1e9; for (let i = 0; i < d / DT; i++) { step(g); for (const m of g.mobs) s.add(m.k); g.ev.length = 0; g.players[0].cards = null; } return s; };
    const avant = vus(400, 60), apres = vus(500, 90); for (const k of ['lion', 'dragonneau', 'pigeon']) { expect(avant.has(k)).toBe(false); expect(apres.has(k)).toBe(true); }
  });
});
describe('costauds', () => {
  it('le lion prend la pose, baisse sa garde, puis revient en forme', () => {
    const g = jeu(); calme(g); const m = pose(g, 'lion', 0, -150), vu: string[] = []; let mots = 0, x = 0; joue(g, .2, () => { mots += g.ev.filter((e) => e.e === 'dit' && e.m === m.id).length; });
    expect(m.st).toBe('pose'); expect(mots).toBe(1); x = m.y; expect(hurtMob(g, m, 100, 0)).toBeCloseTo((100 * 1.3) - MOBS.lion.armure!, 3); joue(g, 1); expect(m.y).toBe(x); joue(g, .8, () => { if (!vu.includes(m.st)) vu.push(m.st); }); expect(vu).toContain('fier'); joue(g, 6); expect(m.st).toBe('');
  });
  it('le dragonneau crache trois flammes sur la même ligne', () => {
    const g = jeu(); calme(g); pose(g, 'dragonneau', 0, -180); const a = new Map<number, number>(); joue(g, 1.2, () => { for (const s of g.shots) if (s.k === 'flammeche') a.set(s.id, Math.atan2(s.vy, s.vx)); });
    expect(a.size).toBe(3); expect(new Set([...a.values()].map((x) => x.toFixed(4))).size).toBe(1);
  });
  it('le pigeon fonce, puis frappe tout autour de son point d’arrivée', () => {
    const g = jeu(['chevalier', 'archere', 'mage']); calme(g); const m = pose(g, 'pigeon', 0, -220), t = g.players[0].heroes; joue(g, .1); expect(m.st).toBe('arme'); expect(g.zones.map((z) => z.k).sort()).toEqual(['alerte', 'ligne']); const fin = { x: m.ex!, y: m.ey! };
    let choc = 0; const avant = t.map((h) => h.hp); joue(g, 1.7, () => { choc += g.ev.filter((e) => e.e === 'boom' && e.k === 'choc').length; if (choc && m.st === '' && !('vu' in fin)) Object.assign(fin, { vu: Math.hypot(m.x - fin.x, m.y - fin.y) }); });
    expect(choc).toBe(1); expect((fin as { vu?: number }).vu).toBeLessThan(30); expect(t.some((h, i) => h.hp < avant[i])).toBe(true);
  });
  it('assommé en plein élan, le pigeon perd le fil et son cercle disparaît', () => { const g = jeu(); calme(g); const m = pose(g, 'pigeon', 0, -220); joue(g, .1); m.stun = 1; joue(g, .1); expect(m.st).toBe(''); expect(g.zones).toHaveLength(0); });
});
describe('malédictions', () => {
  it('sans malédiction, rien ne change ; avec, l’affichage la connaît', () => { expect(snapshot(jeu(), 'a', []).mal).toBeUndefined(); for (const k of MAL_IDS) expect(snapshot(jeu(undefined, 0, k), 'a', []).mal).toBe(k); });
  it('chacune paie : plus d’or, et des objets après quatre minutes', () => {
    for (const k of MAL_IDS) {
      const m = MALEDICTIONS[k], butin = (mal: MalId | null, t: number) => { const g = jeu(['chevalier'], 0, mal); g.t = t; abandon(g); return results(g)[0].items.length; }; expect(butin(k, 300) - butin(null, 300)).toBe(m.objets); expect(butin(k, 200)).toBe(butin(null, 200));
      const or = (mal: MalId | null) => { const g = jeu(['chevalier'], 0, mal); calme(g); const p = g.players[0]; g.picks.push({ id: 9e5, k: 'or', x: p.x, y: p.y, v: 100, to: 0 }); step(g); return p.gold; }; expect(or(null)).toBe(100); expect(or(k)).toBe(Math.round(100 * (1 + m.or)));
    }
  });
  it('boss en avance, soins divisés par deux, un tiers de monstres en plus', () => {
    expect(jeu(undefined, 0, 'horaires').bossT).toBe(140); expect(jeu().bossT).toBe(210);
    const soin = (mal: MalId | null) => { const g = jeu(['chevalier'], 0, mal), h = g.players[0].heroes[0]; h.hp = 50; healHero(g, h, 40); return h.hp - 50; }; expect(soin(null)).toBe(40); expect(soin('tisane')).toBe(20);
    const foule = (mal: MalId | null) => { const g = jeu(['chevalier'], 300, mal); let n = 0; for (const h of g.players[0].heroes) { h.max = h.hp = 1e9; h.atk = 1e9; h.sk = []; } for (let i = 0; i < 40 / DT; i++) { step(g); g.players[0].cards = null; g.ev.length = 0; } n = g.mobs.length; return n; }; expect(foule('famille')).toBeGreaterThan(foule(null) * 1.12);
  });
  it('haricots magiques : des morts explosent, et l’explosion est annoncée', () => {
    const g = jeu(['chevalier'], 0, 'haricots'); calme(g); let n = 0; for (let i = 0; i < 40; i++) { const m = pose(g, 'gobelin', 300, 0); m.hp = 1; hurtMob(g, m, 50, 0); g.mobs = []; n += g.zones.filter((z) => z.k === 'alerte' && z.foe).length; g.zones = []; } expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(26);
    const h = g.players[0].heroes[0]; for (let i = 0; i < 20 && !g.zones.length; i++) { const m = pose(g, 'gobelin', 0, 0); m.x = h.x; m.y = h.y; m.hp = 1; hurtMob(g, m, 50, 0); g.mobs = []; } h.max = 1e9; h.hp = 1e6; h.m.regen = -.45; const v = h.hp, suit = () => { if (g.zones[0]) { g.zones[0].x = h.x; g.zones[0].y = h.y; } }; joue(g, .8, suit); expect(h.hp).toBe(v); joue(g, .5, suit); expect(h.hp).toBeLessThan(v);
  });
});
describe('répliques', () => {
  it('chaque héros a quelque chose à dire à chaque moment, en peu de mots', () => {
    const q: Quand[] = ['debut', 'boss', 'tombe', 'ami', 'retour', 'coffre', 'niveau', 'route', 'bas', 'victoire', 'donjon'], tout: string[] = []; for (const h of HERO_IDS) for (const k of q) { expect(REPLIQUES[h][k].length, `${h} ${k}`).toBeGreaterThan(0); tout.push(...REPLIQUES[h][k]); }
    for (const t of tout) { expect(t.length, t).toBeLessThan(62); expect(t).not.toMatch(/'/); } expect(new Set(tout).size).toBe(tout.length);
  });
  it('elles ne changent rien au combat, et laissent des silences', () => {
    const a = jeu(['chevalier', 'mage']), b = jeu(['chevalier', 'mage']); b.bla = { rs: 999, p: [], route: [], n: [], h: {}, vu: [] }; const t: number[] = [];
    for (let i = 0; i < 120 / DT; i++) { step(a); step(b); if (a.ev.some((e) => e.e === 'dit' && e.p === 0)) t.push(a.t); a.ev.length = b.ev.length = 0; for (const g of [a, b]) g.players[0].cards = null; } expect(a.rs).toBe(b.rs); expect(a.mobs.map((m) => [m.k, m.x, m.hp])).toEqual(b.mobs.map((m) => [m.k, m.x, m.hp])); expect(t.length).toBeGreaterThan(2); expect(t.length).toBeLessThan(40);
  });
});
