// Les six héros de la 1.5 : leurs attaques, leurs bonus, et la façon de les gagner.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, HEROES, HEROS_COFFRES, HERO_IDS, PASSIVES, SKILLS, addMob, cast, estOurs, givesLevels, newGame, openChest, refresh, snapshot, speedOf, step, type Card, type Game, type HeroId, type MobId, type PassiveId, type PlayerSetup, type SkillId } from '../src';
const setup = (id: string, heroes: HeroId[]): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { g.spawn = 9; g.wave = g.t + 99; g.semi = 99; g.bossT = 200; if (g.evt) g.evt.next = g.t + 99; if (g.porte) g.porte.next = g.t + 99; f?.(); step(g); } };
/** Une équipe seule, sans attaque automatique, face à des monstres choisis */
const scene = (heroes: HeroId[], mobs: [MobId, number, number][] = []) => { const g = newGame(11, [setup('a', heroes)]); g.mobs = []; for (const h of g.players[0].heroes) h.sk = []; const p = g.players[0], h = p.heroes[0], m = mobs.map(([k, x, y]) => { const q = addMob(g, k, h.x + x, h.y + y); q.born = 0; q.hp = q.max = 1e6; q.dmg = .001; return q; }); return { g, p, h, m }; };
const lance = (g: Game, id: SkillId, lvl = 1, ok = false, hi = 0) => cast(g, 0, hi, { id, lvl, cd: 0, max: 1, ring: 1 }, ok);

describe('bonus adaptés aux classes', () => {
  it('l’archère reste fragile : dégâts, vitesse et rebonds, jamais d’armure ni de vie', () => {
    const l = [...HEROES.archere.visibles, ...HEROES.archere.stats]; expect(l).toContain('rebond'); expect(l).toContain('biceps'); expect(l).toContain('cafe'); for (const id of l) { const m = PASSIVES[id].mods ?? {}; expect(m.armure ?? 0).toBe(0); expect(m.pv ?? 0).toBe(0); expect(m.esquive ?? 0).toBe(0); }
  });
  it('un bonus de soin ne va qu’à ceux qui soignent, l’armure qu’aux encaisseurs', () => {
    const soigne: HeroId[] = ['pretre', 'paladine', 'druide', 'cuisiniere', 'vampire', 'lune', 'fee', 'momie', 'voyante', 'sirene']; for (const id of HERO_IDS) for (const p of [...HEROES[id].visibles, ...HEROES[id].stats]) { const m = PASSIVES[p].mods ?? {}; if (m.soin) expect([id, soigne.includes(id)]).toEqual([id, true]); if (m.armure) expect([id, HEROES[id].role]).toEqual([id, 'tank']); }
  });
  it('les cartes proposées restent dans la liste du héros', () => {
    for (const id of HERO_IDS) { const g = newGame(7, [setup('a', [id])]), p = g.players[0]; p.pend = 40; const vus = new Set<string>(); for (let i = 0; i < 80; i++) { p.cards = null; p.pend = 0; givesLevels(g, p, 1); (p.cards as Card[] | null)?.filter((c) => c.h && c.k === 'p').forEach((c) => vus.add(c.id)); } for (const v of vus) expect([...HEROES[id].visibles, ...HEROES[id].stats]).toContain(v as PassiveId); expect(vus.size).toBeGreaterThan(3); }
  });
  it('nécromancien : plus de squelettes et plus forts avec le niveau, et la couronne d’os les renforce', () => {
    const f = (lvl: number, os = 0) => { const { g, p, h } = scene(['necro']); if (os) h.pa.couronneos = os; refresh(p); lance(g, 'releve', lvl); return { n: g.minions.length, hp: g.minions[0].max, d: g.minions[0].dmg }; }, a = f(1), b = f(3), c = f(5), d = f(1, 2);
    expect([a.n, b.n, c.n]).toEqual([2, 3, 4]); expect(b.hp).toBeGreaterThan(a.hp); expect(c.d).toBeGreaterThan(b.d); expect(d.hp / a.hp).toBeCloseTo(1.44, 1); expect(d.d / a.d).toBeCloseTo(1.44, 1);
  });
  it('flèches élastiques : elles touchent plusieurs ennemis', () => {
    const f = (l: number) => { const { g, h, m } = scene(['archere'], [['gobelin', 120, 0], ['gobelin', 150, 90], ['gobelin', 110, -100]]); if (l) h.pa.rebond = l; h.m.crit = -1; run(g, 1.1); return m.filter((q) => q.hp < q.max).length; }; expect(f(0)).toBe(1); expect(f(2)).toBe(3);
  });
  it('grimoire : l’attaque revient plus tôt', () => { const { g, p, h } = scene(['mage'], [['gobelin', 60, 0]]); h.sk = [{ id: 'gel', lvl: 1, cd: 0, max: 13, ring: 1 }]; h.pa.grimoire = 3; refresh(p); cast(g, 0, 0, h.sk[0], false); expect(h.sk[0].cd).toBeCloseTo(SKILLS.gel.cd * .79, 1); });
});
describe('ordre de départ des attaques', () => {
  const rang = (g: Game) => Object.fromEntries(snapshot(g, 'a', []).me.h.flatMap((h) => h.sk.map((s) => [s.id, s.n])));
  it('1 est bien la prochaine : l’ordre affiché est celui des vrais départs', () => {
    const { g, p, m } = scene(['chevalier', 'mage', 'archere', 'paladine'], [['gobelin', 40, 0], ['gobelin', -40, 10], ['gobelin', 30, 60], ['gobelin', -30, 70]]); let n = 0;
    for (const h of p.heroes) h.sk = [HEROES[h.id].skills[0], HEROES[h.id].skills[1], HEROES[h.id].skills[2]].map((id) => ({ id, lvl: 1, cd: [4, 1, 6, 2.5, 7, .3, 5, 3.2, 1.8, 6.6, 2, 5.5][n++], max: 9, ring: 0 }));
    p.heroes[0].sk[1].ring = .4; p.heroes[0].sk[1].cd = 0; const prevu = Object.entries(rang(g)).sort((a, b) => a[1] - b[1]).map(([id]) => id), vrai: string[] = []; expect(Object.values(rang(g)).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    run(g, 11, () => { for (const q of m) q.stun = 99; for (const h of p.heroes) { h.hp = h.max * .6; for (const s of h.sk) if (s.cd > s.max - .05 && !vrai.includes(s.id)) vrai.push(s.id); } }); expect(vrai.slice(0, 12)).toEqual(prevu);
  });
  it('une attaque prête sans cible n’a pas de rang, un héros à terre non plus', () => {
    const { g, p } = scene(['chevalier', 'mage']); const [a, b] = p.heroes; a.sk = [{ id: HEROES.chevalier.skills[0], lvl: 1, cd: 0, max: 9, ring: 0 }, { id: HEROES.chevalier.skills[1], lvl: 1, cd: 3, max: 9, ring: 0 }]; b.sk = [{ id: HEROES.mage.skills[0], lvl: 1, cd: 1, max: 9, ring: 0 }];
    expect(snapshot(g, 'a', []).me.h.map((h) => h.sk.map((s) => s.n))).toEqual([[0, 2], [1]]); b.dead = 12; expect(snapshot(g, 'a', []).me.h.map((h) => h.sk.map((s) => s.n))).toEqual([[0, 1], [0]]);
  });
});
describe('démoniste', () => {
  it('ne sort jamais d’un coffre : il faut battre Belzé, et tous les joueurs le gagnent', () => {
    expect(HEROS_COFFRES).not.toContain('demoniste'); const g = newGame(3, [setup('a', ['chevalier']), setup('b', ['mage'])]); for (let i = 0; i < 600; i++) openChest(g, i % 2); expect(g.players.every((p) => !p.owned.includes('demoniste') && p.owned.length === HEROS_COFFRES.length)).toBe(true);
    const h = g.players[0].heroes[0], b = addMob(g, 'belze', h.x + 40, h.y); b.born = 0; b.hp = 1; g.players[0].heroes[0].atk = 0; run(g, 2); expect(b.hp).toBeLessThanOrEqual(0); expect(g.players.every((p) => p.fresh.includes('demoniste'))).toBe(true);
  });
  it('chaque attaque lui coûte de la vie, sans jamais le tuer ; vaincre un ennemi lui en rend', () => {
    const { g, h, m } = scene(['demoniste'], [['gobelin', 80, 0]]); lance(g, 'portail'); expect(h.hp).toBeLessThan(h.max); for (let i = 0; i < 60; i++) lance(g, 'portail'); expect(h.hp).toBeGreaterThan(0); const v = h.hp; m[0].hp = 1; g.zones = []; run(g, 1.6); expect(h.hp).toBeGreaterThan(v + 1);
  });
  it('le portail regroupe les ennemis, sauf la taupe', () => {
    const { g, m } = scene(['demoniste'], [['gobelin', 90, 80], ['gobelin', 110, -80], ['gobelin', 170, 0], ['taupe', 60, 70]]), e = () => Math.hypot(m[0].x - m[1].x, m[0].y - m[1].y), avant = e(), t = { x: m[3].x, y: m[3].y }; for (const q of m) q.stun = 9; lance(g, 'portail', 3); run(g, 1.6); expect(e()).toBeLessThan(avant * .6); expect(Math.hypot(m[3].x - t.x, m[3].y - t.y)).toBeLessThan(8);
  });
  it('le démon reste sur place, explose les groupes, et part au bout de 15 s ou s’il meurt', () => {
    const { g, m } = scene(['demoniste'], [['gobelin', 150, 0], ['gobelin', 170, 20]]); for (const q of m) q.stun = 99; lance(g, 'demon'); const d = g.minions[0], { x, y } = d; run(g, 6); expect([d.x, d.y]).toEqual([x, y]); expect(m.every((q) => q.hp < q.max)).toBe(true); expect(g.minions).toHaveLength(1); run(g, 9.5); expect(g.minions).toHaveLength(0); lance(g, 'demon'); g.minions[0].hp = 0; run(g, .1); expect(g.minions).toHaveLength(0);
  });
  it('le diablotin court et explose', () => { const { g, m } = scene(['demoniste'], [['gobelin', 190, 0]]); m[0].stun = 99; lance(g, 'diablotin'); run(g, 2.5); expect(g.minions).toHaveLength(0); expect(m[0].max - m[0].hp).toBeGreaterThan(40); });
});
describe('voleuse', () => {
  it('dans le dos : le plus gros, par derrière', () => { const { g, h, m } = scene(['voleuse'], [['gobelin', 60, 0], ['gobelin', 150, 0]]); m[1].hp = m[1].max = 2e6; lance(g, 'dos'); expect(h.x).toBeGreaterThan(m[1].x); expect(m[1].max - m[1].hp).toBeGreaterThan(80); expect(m[0].hp).toBe(m[0].max); });
  it('danse des dagues : tout autour', () => { const { g, m } = scene(['voleuse'], [['gobelin', 90, 0], ['gobelin', -90, 0], ['gobelin', 0, 90], ['gobelin', 0, -90]]); for (const q of m) q.stun = 9; lance(g, 'danse', 3); run(g, .4); expect(m.every((q) => q.hp < q.max)).toBe(true); });
  it('fumigène : l’équipe esquive bien plus de coups', () => { const f = (fum: boolean) => { const { g, p, m } = scene(['voleuse', 'mage'], [['gobelin', 30, 0], ['gobelin', -30, 0]]); for (const q of m) q.dmg = .01; let n = 0; run(g, 12, () => { if (fum && !g.zones.length) lance(g, 'fumigene'); n += g.ev.filter((e) => e.e === 'x' && e.k === 'pare').length; g.ev = []; }); void p; return n; }; expect(f(true)).toBeGreaterThan(f(false) * 1.5); });
});
describe('artificier', () => {
  it('la tourelle tire et reste sur place', () => { const { g, m } = scene(['artificier'], [['gobelin', 200, 0]]); m[0].stun = 99; lance(g, 'tourelle'); const q = g.minions[0], x = q.x; run(g, 4); expect(q.x).toBe(x); expect(m[0].max - m[0].hp).toBeGreaterThan(50); });
  it('les mines attendent un passage', () => { const { g, m } = scene(['artificier'], [['gobelin', 400, 0]]); m[0].stun = 99; lance(g, 'mines'); run(g, 2); const n = g.zones.filter((z) => z.k === 'mine').length; expect(n).toBe(3); const z = g.zones.find((q) => q.k === 'mine')!; m[0].x = z.x; m[0].y = z.y; run(g, .2); expect(m[0].hp).toBeLessThan(m[0].max); expect(g.zones.filter((q) => q.k === 'mine').length).toBeLessThan(n); });
  it('le baril attire les ennemis puis explose', () => { const { g, h, m } = scene(['artificier'], [['gobelin', 150, 60], ['gobelin', 150, -60]]); lance(g, 'baril'); const b = g.minions[0]; const d0 = Math.hypot(m[0].x - b.x, m[0].y - b.y); run(g, 1.5); expect(Math.hypot(m[0].x - b.x, m[0].y - b.y)).toBeLessThan(d0); run(g, 2.4); expect(g.minions).toHaveLength(0); expect(m.every((q) => q.max - q.hp > 60)).toBe(true); expect(h.hp).toBe(h.max); });
});
describe('paladine', () => {
  it('terre sainte : 5 secondes, soigne l’équipe et blesse un peu les ennemis', () => { const { g, p, m } = scene(['paladine', 'mage'], [['gobelin', 60, 0]]); m[0].stun = 99; for (const h of p.heroes) { h.hp = h.max * .4; h.atk = 99; } const v = p.heroes[1].hp; lance(g, 'terresainte'); run(g, 4.8, () => { for (const h of p.heroes) h.atk = 99; }); expect(g.zones).toHaveLength(1); expect(p.heroes[1].hp).toBeGreaterThan(v + 25); const d = m[0].max - m[0].hp; expect(d).toBeGreaterThan(20); expect(d).toBeLessThan(160); run(g, .4); expect(g.zones).toHaveLength(0); });
  it('hardi : toute l’équipe encaisse mieux, un moment', () => { const { g, p } = scene(['paladine', 'mage']); lance(g, 'hardi', 3); expect(p.heroes.every((h) => h.arm === 7 && h.armT! > 6)).toBe(true); run(g, 8); expect(p.heroes.every((h) => h.armT! <= 0)).toBe(true); });
  it('jugement : plus fort sur un blessé', () => { const f = (k: number) => { const { g, m } = scene(['paladine'], [['gobelin', 80, 0]]); m[0].hp = m[0].max * k; const v = m[0].hp; lance(g, 'jugement'); return v - m[0].hp; }; expect(f(.4) / f(1)).toBeCloseTo(1.5, 1); });
});
describe('druide', () => {
  it('forme d’ours : 3 secondes, plus de vie et d’armure, frappe plusieurs ennemis, puis redevient lui-même', () => {
    const { g, h, m } = scene(['druide'], [['gobelin', 120, 12], ['gobelin', 120, -12]]); h.hp = h.max / 2; const max = h.max; for (const q of m) q.stun = 99; lance(g, 'ours'); expect(estOurs(h)).toBe(true); expect(h.max).toBe(Math.round(max * 1.7)); expect(h.hp / h.max).toBeCloseTo(.5, 1); const v = m.map((q) => q.hp); run(g, 1.6); expect(m.every((q, i) => q.hp < v[i])).toBe(true); expect(snapshot(g, 'a', []).pl[0].h[0][4] & 512).toBe(512); run(g, 1.6); expect(estOurs(h)).toBe(false); expect(h.max).toBe(max);
  });
  it('sève : soigne petit à petit', () => { const { g, p } = scene(['druide', 'chevalier']); for (const h of p.heroes) h.hp = 20; lance(g, 'seve'); run(g, 1); const a = p.heroes[1].hp; run(g, 4); expect(a).toBeGreaterThan(22); expect(p.heroes[1].hp).toBeGreaterThan(a + 15); });
  it('racines : clouées 1 seconde, sauf la taupe', () => { const { g, m } = scene(['druide'], [['gobelin', 120, 0], ['taupe', 140, 20]]); lance(g, 'racines'); expect(m[0].stun).toBeCloseTo(1, 1); expect(m[1].stun).toBeLessThanOrEqual(0); expect(m.every((q) => q.hp < q.max)).toBe(true); });
});
describe('barde', () => {
  it('ritournelle : l’équipe marche et attaque plus vite, puis cela passe', () => { const { g, p } = scene(['barde', 'chevalier']), v = speedOf(p); lance(g, 'ritournelle'); expect(speedOf(p) / v).toBeCloseTo(1.25, 2); expect(p.heroes.every((h) => h.haste > 4)).toBe(true); run(g, 6); expect(speedOf(p)).toBe(v); });
  it('ritournelle touche aussi l’équipe voisine, pas la lointaine', () => { const g = newGame(5, [setup('a', ['barde']), setup('b', ['mage']), setup('c', ['archere'])]); const [a, b, c] = g.players; b.heroes[0].x = a.heroes[0].x + 100; b.heroes[0].y = a.heroes[0].y; c.heroes[0].x = a.heroes[0].x + 900; lance(g, 'ritournelle'); expect([a, b, c].map((p) => (p.elan ?? 0) > 0)).toEqual([true, true, false]); });
  it('bis : les autres attaques reviennent plus tôt', () => { const { g, p } = scene(['barde', 'mage']); p.heroes[1].sk = [{ id: 'feu', lvl: 1, cd: 7, max: 8, ring: 0 }]; lance(g, 'bis', 2); expect(p.heroes[1].sk[0].cd).toBeCloseTo(3.6, 1); });
  it('berceuse : ils dorment et prennent plus de dégâts', () => { const { g, m } = scene(['barde'], [['gobelin', 60, 0], ['gobelin', 400, 0]]); lance(g, 'berceuse'); expect(m[0].stun).toBeGreaterThan(1.5); expect(m[0].vuln).toBeGreaterThan(m[0].stun); expect(m[1].stun).toBeLessThanOrEqual(0); });
});
describe('parties avec les nouveaux héros', () => {
  it('longue partie sans erreur ni nombre cassé, et reprise à l’identique', () => {
    for (const eq of [['demoniste', 'voleuse', 'artificier'], ['paladine', 'druide', 'barde']] as HeroId[][]) { const g = newGame(9, [setup('a', eq)], 300); const p = g.players[0]; p.pend = 0; p.cards = null; for (const h of p.heroes) { h.sk = HEROES[h.id].skills.map((id) => ({ id, lvl: 5, cd: 1, max: 5, ring: 0 })); for (const v of [...HEROES[h.id].visibles, ...HEROES[h.id].stats]) h.pa[v] = 3; } refresh(p); for (let i = 0; i < 900; i++) { for (const h of p.heroes) if (h.dead <= 0) h.hp = Math.max(h.hp, h.max * .3); step(g); g.ev = []; } const j = JSON.stringify(g); expect(j).not.toMatch(/NaN|null,"y"/); const k: Game = JSON.parse(j); for (let i = 0; i < 200; i++) { step(g); step(k); } expect(JSON.stringify(k)).toBe(JSON.stringify(g)); }
  });
});
