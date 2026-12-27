// Les six héros de la 1.10 : leurs attaques, ce qu'elles changent aux règles, et la façon de les gagner.
import { describe, expect, it } from 'vitest';
import { BASE_HEROES, GLOIRE, HEROES, HEROS_COFFRES, HERO_IDS, LECTRICE, MOBS, PASSIVES, SKILLS, addMob, cast, givesLevels, heroDe, hurtHero, hurtMob, newGame, openChest, snapshot, step, type Ev, type Game, type HeroId, type MobId, type PlayerSetup, type SkillId } from '../src';
const NEUFS: HeroId[] = ['canin', 'cuisiniere', 'automate', 'bibliothecaire', 'duelliste', 'mime'];
const setup = (id: string, heroes: HeroId[]): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { g.spawn = 9; g.wave = g.t + 99; g.semi = 99; g.bossT = 200; if (g.evt) g.evt.next = g.t + 99; if (g.porte) g.porte.next = g.t + 99; f?.(); step(g); } };
/** Une équipe seule, sans attaque active, face à des monstres choisis ; `muet` : personne n'attaque */
const scene = (heroes: HeroId[], mobs: [MobId, number, number][] = [], graine = 11) => { const g = newGame(graine, [setup('a', heroes)]); g.mobs = []; g.picks = []; for (const h of g.players[0].heroes) h.sk = []; const p = g.players[0], h = p.heroes[0], m = mobs.map(([k, x, y]) => { const q = addMob(g, k, h.x + x, h.y + y); q.born = 0; q.hp = q.max = 1e6; q.dmg = .001; return q; }), muet = () => { for (const o of p.heroes) o.atk = 1; }; return { g, p, h, m, muet }; };
const lance = (g: Game, id: SkillId, lvl = 1, ok = false, hi = 0) => cast(g, 0, hi, { id, lvl, cd: 0, max: 1, ring: 1 }, ok);
/** Un tir ennemi, d'un point vers un autre */
const tir = (g: Game, x: number, y: number, x2: number, y2: number) => { const l = Math.hypot(x2 - x, y2 - y); g.shots.push({ id: g.next++, k: 'epine', p: -1, h: -1, x, y, vx: (x2 - x) / l * 220, vy: (y2 - y) / l * 220, dmg: 30, ttl: 2, pierce: 0, hits: [], rico: 0, r: 8 } as never); };
const vus = (g: Game, e: Ev['e'], k?: string) => g.ev.filter((x) => x.e === e && (!k || (x as { k?: string }).k === k));

describe('les six nouveaux', () => {
  it('chacun a trois attaques, quatre bonus visibles et de quoi monter de niveau', () => {
    expect(HERO_IDS.slice(12, 18)).toEqual(NEUFS); for (const id of NEUFS) { const d = HEROES[id]; expect(d.skills).toHaveLength(3); for (const s of d.skills) expect(SKILLS[s].hero).toBe(id); expect(d.visibles.map((v) => PASSIVES[v].slot).sort()).toEqual(['autour', 'main', 'pieds', 'tete']); expect(givesLevels).toBeTypeOf('function'); }
  });
  it('quatre attendent derrière un boss de donjon, deux dans les coffres', () => {
    expect(HEROS_COFFRES).toEqual(expect.arrayContaining(['canin', 'duelliste'])); for (const [k, id] of [['golem', 'cuisiniere'], ['balourd', 'automate'], ['moine', 'bibliothecaire'], ['aragne', 'mime']] as [MobId, HeroId][]) {
      expect(HEROS_COFFRES).not.toContain(id); expect(heroDe(k)).toEqual([id]); const g = newGame(3, [setup('a', ['chevalier']), setup('b', ['mage'])]); for (let i = 0; i < 400; i++) openChest(g, i % 2); expect(g.players.some((p) => p.owned.includes(id))).toBe(false);
      const b = addMob(g, k, g.players[0].x + 60, g.players[0].y); b.born = 0; b.hp = 1; hurtMob(g, b, 50, 0); expect(g.players.every((p) => p.owned.includes(id) && p.fresh.filter((q) => q === id).length === 1)).toBe(true);
    }
  });
  it('un dessin de partie avec les six reste léger et sans nombre cassé', () => { const g = newGame(5, [setup('a', NEUFS)]); run(g, 40, () => { for (const h of g.players[0].heroes) h.hp = h.max; }); const s = JSON.stringify(snapshot(g, 'a', g.ev.slice(-20))); expect(s).not.toContain('NaN'); expect(s.length).toBeLessThan(16000); });
});
describe('Sieur Canin', () => {
  it('Correction : le gros perd son armure', () => { const { g, m } = scene(['canin'], [['noir', 90, 0]]); const d = MOBS[m[0].k]; lance(g, 'correction'); expect(m[0].nu).toBeGreaterThan(4); expect(m[0].vuln).toBeGreaterThan(4); m[0].vuln = 0; const a = hurtMob(g, m[0], 20, 0); m[0].nu = 0; const b = hurtMob(g, m[0], 20, 0); expect(a - b).toBe(d.armure ?? 0); });
  it('Rapporte : l’or au loin revient à l’équipe', () => { const { g, p, h, muet } = scene(['canin']); for (let i = 0; i < 6; i++) g.picks.push({ id: 900 + i, k: 'or', x: h.x + 220 + i * 6, y: h.y, v: 2, to: -1, t: 0 } as never); const o = p.gold, x = h.x; lance(g, 'rapporte'); expect(h.x).toBeGreaterThan(x + 100); run(g, 2, muet); expect(p.gold).toBeGreaterThanOrEqual(o + 12); });
  it('Citation Canine Latine : les petits fuient, le boss ralentit', () => { const { g, h, m, muet } = scene(['canin'], [['gobelin', 60, 0], ['golem', -90, 0]]); expect(SKILLS.citation.nom).toBe('Citation Canine Latine'); lance(g, 'citation'); expect(m[0].peur).toBeGreaterThan(1); expect(m[1].peur ?? 0).toBe(0); expect(m[1].slow).toBeGreaterThan(1); const x = m[0].x; run(g, 1.2, muet); expect(m[0].x - h.x).toBeGreaterThan(x - h.x + 30); });
});
describe('Tallina Damuga', () => {
  it('Marmite : elle soigne, et le surplus devient un bouclier plafonné', () => { const { g, h, muet } = scene(['cuisiniere', 'mage']); h.hp = h.max * .4; const v = h.hp; lance(g, 'marmite', 3); run(g, 2, muet); expect(h.hp).toBeGreaterThan(v); const mage = g.players[0].heroes[1]; expect(mage.sh).toBeGreaterThan(0); expect(mage.sh).toBeLessThanOrEqual((16 + 27) * 1.2); });
  it('Coup de poêle : un tir ennemi repart vers son tireur', () => { const { g, h, m, muet } = scene(['cuisiniere'], [['gobelin', 160, 0]]); lance(g, 'poele'); expect(h.renv).toBeGreaterThan(1); tir(g, h.x + 70, h.y - 16, h.x, h.y - 16); const hp = h.hp, v = m[0].hp; run(g, 1.2, muet); expect(h.hp).toBeGreaterThanOrEqual(hp - 1); expect(vus(g, 'x', 'tchac').length).toBe(1); expect(m[0].hp).toBeLessThan(v); });
  it('Plat du jour : un bonus, deux si c’est au bon moment', () => { const n = (ok: boolean, k: number) => { const { g, h } = scene(['cuisiniere'], [], k); lance(g, 'platdujour', 1, ok); return [h.bless > 0, (h.armT ?? 0) > 0, h.haste > 0].filter(Boolean).length; }; for (let k = 1; k < 8; k++) { expect(n(false, k)).toBe(1); expect(n(true, k)).toBe(2); } });
});
describe('Robertron', () => {
  it('son rayon chauffe : la même cible fond de plus en plus vite, puis il surchauffe', () => {
    const { g, h, m } = scene(['automate'], [['troll', 120, 0]]); m[0].stun = 99; const pertes: number[] = []; let hp = m[0].hp, surch = 0; for (let s = 0; s < 14; s++) { run(g, 1, () => { m[0].stun = 9; m[0].kx = m[0].ky = 0; if ((h.surch ?? 0) > 0) surch++; }); pertes.push(hp - m[0].hp); hp = m[0].hp; }
    expect(pertes[4]).toBeGreaterThan(pertes[0] * 1.4); expect(surch).toBeGreaterThan(20); expect(vus(g, 'l').length).toBeGreaterThan(5);
  });
  it('Purge : il ne surchauffe plus pendant quelques secondes', () => { const { g, h, m } = scene(['automate'], [['troll', 120, 0]]); run(g, .5, () => { m[0].stun = 9; }); lance(g, 'purge'); h.chauf = .99; h.cib = m[0].id; let surch = false; const x = m[0].x; run(g, 3, () => { m[0].stun = 9; m[0].x = x; m[0].kx = m[0].ky = 0; surch ||= (h.surch ?? 0) > 0; }); expect(surch).toBe(false); expect(h.chauf).toBeGreaterThan(.9); });
  it('Grand rayon : chaque ennemi de l’éventail est touché une fois', () => { const { g, m, muet } = scene(['automate'], [['gobelin', 150, 0], ['gobelin', 150, 60], ['gobelin', 150, -60], ['gobelin', -150, 0]]); for (const q of m) q.stun = 9; const v = m.map((q) => q.hp); lance(g, 'grandrayon'); run(g, 1.4, () => { muet(); for (const q of m) q.stun = 9; }); const d = m.map((q, i) => v[i] - q.hp); expect(d.slice(0, 3).every((x) => x > 20 && x < 140)).toBe(true); expect(d[3]).toBe(0); });
  it('Miroirs : seuls les côtés du triangle brûlent', () => { const { g, m, muet } = scene(['automate'], [['gobelin', 150, 0], ['gobelin', 160, 4], ['gobelin', 150, 10]]); const v = m[0].hp; lance(g, 'miroirs', 2); const z = g.zones.find((q) => q.k === 'miroirs')!; expect(z).toBeTruthy(); run(g, 3, () => { muet(); m.forEach((q, i) => { q.stun = 9; q.x = z.x + (i ? 0 : -z.r * .5); q.y = z.y; }); }); expect(m[0].hp).toBeLessThan(v); expect(m[1].hp).toBe(1e6); });
});
describe('Heurmione Rangée', () => {
  it('Bibliothèque Ikoa : elle tremble, tombe, puis assomme ce qui est dessous', () => { const { g, m, muet } = scene(['bibliothecaire'], [['gobelin', 120, 0], ['gobelin', 0, 180]]); expect(SKILLS.ikoa.nom).toBe('Bibliothèque Ikoa'); lance(g, 'ikoa'); run(g, .3, muet); expect(m[0].hp).toBe(1e6); run(g, .2, muet); expect(m[0].hp).toBeLessThan(1e6 - 40); expect(m[0].stun).toBeGreaterThan(.5); expect(m[1].hp).toBe(1e6); expect(vus(g, 'x', 'p-etagere')).toHaveLength(1); });
  it('sa présence donne de l’expérience à toutes les équipes, affichée à part', () => {
    const xp = (a: HeroId) => { const g = newGame(4, [setup('a', [a]), setup('b', ['mage'])]); g.mobs = []; for (const p of g.players) { p.xp = 0; p.lvl = 80; } const p = g.players[1]; for (let i = 0; i < 40; i++) g.picks.push({ id: 900 + i, k: 'xp', x: p.x, y: p.y, v: 5, to: 1, t: 0 } as never); run(g, 3, () => { for (const q of g.players) for (const h of q.heroes) h.atk = 1; }); return { v: p.xp, g }; };
    const sans = xp('chevalier'), avec = xp('bibliothecaire'); expect(sans.v).toBeGreaterThan(100); expect(avec.v / sans.v).toBeCloseTo(1 + LECTRICE, 2); expect(vus(sans.g, 'j')).toHaveLength(0); expect(vus(avec.g, 'j').length).toBeGreaterThan(0);
  });
  it('Salle de lecture et Retard de prêt : l’expérience en plus tombe sur place', () => {
    const { g, m } = scene(['bibliothecaire'], [['gobelin', 100, 0], ['troll', 110, 10]]); m[0].hp = 500; lance(g, 'lecture', 3); lance(g, 'retard', 2); expect(m[1].du).toBeGreaterThan(9); expect(m[0].du ?? 0).toBe(0);
    for (const q of m) { q.hp = 1; hurtMob(g, q, 9, 0); } const j = vus(g, 'j') as Extract<Ev, { e: 'j' }>[]; expect(j).toHaveLength(2); expect(j[1].v).toBeGreaterThan(MOBS.troll.xp); expect(vus(g, 'x', 'amende')).toHaveLength(1); });
  it('un mort sans elle ne donne aucune expérience en plus', () => { const { g, m } = scene(['mage'], [['gobelin', 100, 0]]); m[0].hp = 1; hurtMob(g, m[0], 9, 0); expect(vus(g, 'j')).toHaveLength(0); });
});
describe('Gontran d’Estoc', () => {
  it('Duel : l’adversaire ne voit que lui, et la victoire le rend plus fort pour la partie', () => {
    const { g, p, m } = scene(['mage', 'duelliste'], [['troll', 150, 0]]); const h = p.heroes[1], f = h.m.force; lance(g, 'duel', 1, false, 1); expect(h.duel).toBe(m[0].id); expect(m[0].dp).toBe(0); expect(m[0].dh).toBe(1); expect(snapshot(g, 'a', []).m[0][5] & 32768).toBeTruthy();
    const normal = hurtMob(g, m[0], 100, 0, { h: 0 }), duel = hurtMob(g, m[0], 100, 0, { h: 1 }); expect(duel).toBeGreaterThan(normal * 1.35); m[0].hp = 1; hurtMob(g, m[0], 50, 0, { h: 0 }); expect(h.gloire).toBeGreaterThanOrEqual(1); expect(h.m.force).toBeCloseTo(f + GLOIRE * h.gloire!, 5); expect(h.duel).toBeUndefined(); expect(vus(g, 'x', 'duelgagne')).toHaveLength(1);
  });
  it('le duel s’arrête à l’heure', () => { const { g, h, m, muet } = scene(['duelliste'], [['troll', 120, 0]]); lance(g, 'duel'); run(g, 11, () => { muet(); h.hp = h.max; }); expect(h.duel).toBeUndefined(); expect(m[0].dp).toBeUndefined(); expect(h.gloire ?? 0).toBe(0); });
  it('Botte secrète : trois touches, la troisième bien plus forte', () => { const { g, m, muet } = scene(['duelliste'], [['troll', 80, 0]]); const l: number[] = []; let hp = m[0].hp; lance(g, 'botte'); run(g, .8, () => { muet(); m[0].stun = 9; m[0].kx = m[0].ky = 0; if (m[0].hp < hp) { l.push(hp - m[0].hp); hp = m[0].hp; } }); if (m[0].hp < hp) l.push(hp - m[0].hp); expect(l).toHaveLength(3); expect(l[2]).toBeGreaterThan(l[0] * 1.8); });
  it('Riposte : le coup est paré, puis rendu', () => { const { g, h, m } = scene(['duelliste'], [['troll', 60, 0]]); lance(g, 'riposte'); const hp = h.hp; hurtHero(g, 0, h, 60, 'troll', m[0]); expect(h.hp).toBe(hp); expect(m[0].hp).toBeLessThan(1e6 - 60); expect(h.rip).toBe(0); hurtHero(g, 0, h, 60, 'troll', m[0]); });
});
describe('Firmin Lemur', () => {
  it('Mur invisible : ni les monstres ni leurs tirs ne passent', () => {
    const { g, h, m, muet } = scene(['mime'], [['gobelin', 130, 0]]); lance(g, 'mur', 3); const z = g.zones.find((q) => q.k === 'mur')!; m[0].x = h.x + 130; m[0].y = h.y; tir(g, h.x + 120, h.y - 14, h.x, h.y - 14); run(g, 2.5, () => { muet(); m[0].y = h.y; }); expect(z.t).toBeLessThan(z.dur); expect(m[0].x).toBeGreaterThan(z.x); expect(g.shots.filter((s) => s.p < 0)).toHaveLength(0); expect(vus(g, 'x', 'toc').length).toBe(1);
  });
  it('un boss passe, et le mur casse', () => { const { g, h, m, muet } = scene(['mime'], [['golem', 150, 0]]); lance(g, 'mur'); m[0].x = h.x + 60; run(g, .3, muet); expect(vus(g, 'x', 'crac')).toHaveLength(1); expect(g.zones.some((q) => q.k === 'mur')).toBe(false); });
  it('Imitation : il refait la dernière attaque de l’équipe, un peu moins fort', () => {
    const coup = (mime: boolean) => { const { g, m } = scene(['mage', 'mime'], [['troll', 90, 0]], 21); lance(g, 'foudre', 1, false, 0); const a = m[0].hp; if (mime) lance(g, 'imitation', 1, false, 1); return [1e6 - a, a - m[0].hp]; }; const [a, b] = coup(true); expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(0); expect(b).toBeLessThan(a * 1.05);
    const { g } = scene(['mime'], [['gobelin', 90, 0]]); lance(g, 'imitation'); expect(g.zones.some((z) => z.k === 'mur')).toBe(true); });
  it('Fait le mort : il fonce sur les monstres, ne sent rien, puis les repousse', () => {
    const { g, h, m } = scene(['mime'], [['gobelin', 150, 0], ['gobelin', 160, 20], ['gobelin', 155, -20]]); const x = h.x; lance(g, 'faitlemort'); expect(h.x).toBeGreaterThan(x + 100); expect(h.feint).toBeGreaterThan(1.5); run(g, .5); const hp = h.hp; hurtHero(g, 0, h, 80, 'gobelin', m[0]); expect(h.hp).toBe(hp); expect(m.every((q) => q.hp === 1e6)).toBe(true); run(g, 2); expect(h.feint).toBeLessThanOrEqual(0); expect(m.filter((q) => q.hp < 1e6 - 20).length).toBeGreaterThan(0); });
});
