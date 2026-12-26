import { describe, expect, it } from 'vitest';
import { ABRI, ARENE_FIN, ARENE_ROI, BASE_HEROES, COUPS_ROI, DT, LEVE, MOBS, REGIONS, addMob, appelleRoi, choose, contrat, estDonjon, feux, graineDe, horsZone, hurtMob, newGame, ouvertes, poidsDe, regionDe, setInput, snapshot, step, tempete, tireDonjon, worldOf, type Game, type HeroId, type Mob, type MobId, type PlayerSetup } from '../src';
const setup = (id: string, team: HeroId[] = ['chevalier', 'archere']): PlayerSetup => ({ id, name: id, heroes: team.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })), owned: BASE_HEROES, pity: 0 });
const T = (n: number) => graineDe('trone', n);
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s / DT && !g.over; i++) { f?.(); for (const p of g.players) if (p.cards) choose(g, p.id, 0); step(g); } };
const calme = (g: Game) => { g.mobs = []; g.shots = []; g.spawn = g.semi = g.wave = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, t: 0, id: 0, d: '', garde: 0, last: '', pres: 0 }; g.meteo = { ph: 0, t: 1e9, d: 1, a: 0, n: 0 }; };
const soigne = (g: Game) => { for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } };
/** Le combat, avec le roi debout devant l'équipe */
const duel = (ids = ['a']) => { const g = newGame(T(3), ids.map((i) => setup(i))); calme(g); appelleRoi(g); run(g, 4, () => soigne(g)); const m = g.mobs.find((q) => q.k === 'lichen')!; return { g, m }; };

describe('le trône givré', () => {
  it('troisième région dans la graine, avec ses feux, son trône et ses monstres', () => {
    expect(regionDe(T(12))).toBe('trone'); expect(T(12)).toBeLessThan(2 ** 53); expect(graineDe('plaine', T(12))).toBe(12);
    for (let s = 1; s < 12; s++) { const w = worldOf(T(s * 991)); expect(w.trone).toBe(true); expect(w.places[1].k).toBe('chateau'); expect(feux(w).length).toBeGreaterThanOrEqual(13); }
    expect(worldOf(5).trone).toBeUndefined(); expect(worldOf(graineDe('montagne', 5)).trone).toBeUndefined();
    for (const k of ['goule', 'banshee', 'squelette'] as MobId[]) expect(poidsDe('trone', k)).toBeGreaterThan(0); for (const k of ['goule', 'banshee'] as MobId[]) { expect(poidsDe('plaine', k)).toBe(0); expect(poidsDe('montagne', k)).toBe(0); }
    for (const k of [...REGIONS.trone.bosses, ...REGIONS.trone.semis]) expect(MOBS[k].boss || MOBS[k].semi).toBe(true); for (const r of ['plaine', 'montagne', 'trone'] as const) expect(REGIONS[r].bosses).not.toContain('lichen');
  });
  it('s’ouvre en battant le Balourd, et rien d’autre', () => { expect(ouvertes(9999)).not.toContain('trone'); expect(ouvertes(0, { balourd: 1 })).toContain('trone'); });
  it('aucun contrat de chasse dans une région fermée', () => { expect(contrat('goule')!.texte).toContain('au trône givré'); expect(horsZone('goule', ['plaine', 'montagne'])).toBe(true); expect(horsZone('goule', ['plaine', 'montagne', 'trone'])).toBe(false); expect(horsZone('manchot', ['plaine'])).toBe(true); expect(horsZone('gobelin', ['plaine'])).toBe(false); expect(horsZone('boss:3', ['plaine'])).toBe(false); });
  it('la mine peut s’y ouvrir aussi', () => { const g = newGame(T(3), [setup('a')]); let n = 0; for (let i = 0; i < 200; i++) if (tireDonjon(g, '') === 'mine') n++; expect(n).toBeGreaterThan(10); });
  it('les pics tombent autour des équipes, jamais près d’un feu', () => {
    const g = newGame(T(3), [setup('a')]), w = worldOf(g.seed), p = g.players[0]; calme(g); const loin = () => { soigne(g); Object.assign(p, { x: 700, y: 700 }); while (feux(w).some((f) => Math.hypot(f.x - p.x, f.y - p.y) < ABRI + 260)) p.x += 90; }; loin(); tempete(g, .1); run(g, 1, loin); expect(g.meteo!.ph).toBe(2); g.meteo!.t = 20; let n = 0; run(g, 6, () => { loin(); n = Math.max(n, g.zones.filter((z) => z.k === 'pic').length); }); expect(n).toBeGreaterThanOrEqual(2);
    const f = feux(w)[1]; g.zones = []; g.meteo!.t = 20; let pres = 0; run(g, 5, () => { soigne(g); Object.assign(p, { x: f.x + 40, y: f.y + 40 }); for (const z of g.zones) if (z.k === 'pic' && Math.hypot(z.x - f.x, z.y - f.y) < ABRI) pres++; }); expect(pres).toBe(0);
  });
  it('on le réveille en restant trois secondes, ou il se lève à dix minutes', () => {
    const g = newGame(T(3), [setup('a')]), p = g.players[0], c = worldOf(g.seed).places[1]; calme(g); run(g, .2); expect(g.choses!.some((q) => q.k === 'roi')).toBe(true); expect(g.lieu).toBeUndefined();
    const la = () => { soigne(g); Object.assign(p, { x: c.x + 60, y: c.y + 90 }); }; run(g, 2, la); expect(g.lieu).toBeFalsy(); expect(g.choses!.find((q) => q.k === 'roi')!.pr).toBeGreaterThan(.5); run(g, 2, la); expect(g.lieu?.k).toBe('arene'); expect(g.choses!.some((q) => q.k === 'roi')).toBe(false);
    const h = newGame(T(4), [setup('a')]); calme(h); h.t = LEVE - 25; const dits: string[] = []; run(h, 30, () => { soigne(h); for (const e of h.ev) if (e.e === 't' && e.k) dits.push(e.k); }); expect(dits).toContain('roileve'); expect(h.lieu?.k).toBe('arene');
  });
});

describe('Arthrose, le Roi Lichen', () => {
  it('trois phases : il se rassoit deux fois, intouchable, et l’arène rétrécit à la fin', () => {
    const { g, m } = duel(); expect(m.ph).toBe(1); const L = g.lieu as { r: number }; expect(L.r).toBe(ARENE_ROI); m.hp = m.max * .69; run(g, .2, () => soigne(g)); expect(m.st).toBe('assis'); expect(m.ph).toBe(2); const v = m.hp; hurtMob(g, m, 500, 0); expect(m.hp).toBe(v);
    let anneaux = 0, goules = 0; run(g, 8, () => { soigne(g); anneaux = Math.max(anneaux, g.zones.filter((z) => z.k === 'anneau').length); goules = Math.max(goules, g.mobs.filter((q) => q.k === 'goule').length); }); expect(anneaux).toBeGreaterThanOrEqual(2); expect(goules).toBeGreaterThanOrEqual(3); expect(snapshot(g, 'a', []).m.length).toBeGreaterThan(0);
    run(g, 5, () => soigne(g)); expect(m.st).not.toBe('assis'); hurtMob(g, m, 50, 0); expect(m.hp).toBeLessThan(v); m.hp = m.max * .3; run(g, 10, () => soigne(g)); expect(m.ph).toBe(3); expect(L.r).toBeLessThan(ARENE_ROI); run(g, 4, () => soigne(g)); expect(L.r).toBe(ARENE_FIN);
  });
  it('fait tous ses coups, chacun annoncé au moins une seconde avant', () => {
    const { g, m } = duel(['a', 'b']); m.hp = m.max = 1e7; const vus = new Set<string>(), etats = new Set<string>(); let court = 9;
    for (const ph of [1, 2, 3]) { m.ph = ph; m.n = 0; run(g, 32, () => { soigne(g); m.hp = m.max; m.ph = ph; etats.add(m.st ?? ''); for (const z of g.zones) if (z.foe && z.mob === m.id) { vus.add(z.k); if (['pic', 'rang', 'cone', 'ligne', 'alerte'].includes(z.k)) court = Math.min(court, z.dur); } for (const q of g.mobs) vus.add(q.k); }); }
    for (const k of ['pic', 'rang', 'cone', 'ligne', 'alerte', 'lichen', 'givre', 'squelette', 'goule', 'bloc']) expect([k, vus.has(k)]).toEqual([k, true]); for (const s of ['arme', 'roule', 'tourne', 'chute']) expect([s, etats.has(s)]).toEqual([s, true]); expect(court).toBeGreaterThanOrEqual(.95); expect(Object.keys(COUPS_ROI).length).toBe(8);
  });
  it('un héros pris dans la glace sort quand on casse le bloc, jamais le dernier debout', () => {
    const { g, m } = duel(), p = g.players[0]; COUPS_ROI.prison.vise(g, m, 1, 0, p.heroes[0]); const b = g.mobs.find((q) => q.k === 'bloc')!; expect(b).toBeDefined(); const h = p.heroes[b.cap![1]]; b.stT = 5; run(g, .5, () => soigne(g)); expect(Math.hypot(h.x - b.x, h.y - b.y)).toBeLessThan(6); hurtMob(g, b, 1e6, 0); run(g, .2, () => soigne(g)); expect(g.mobs.some((q) => q.k === 'bloc')).toBe(false);
    p.heroes[0].dead = 20; COUPS_ROI.prison.vise(g, m, 1, 0, p.heroes[1]); expect(g.mobs.some((q) => q.k === 'bloc')).toBe(false);
  });
  it('battu : deux objets épiques par joueur, trois niveaux, le fait compté, puis la partie continue', () => {
    const { g, m } = duel(['a', 'b']), lv = g.players.map((p) => p.lvl); g.players[1].out = false; const loot: number[] = []; hurtMob(g, m, 1e9, 0, { h: 0 }); run(g, 5, () => soigne(g)); expect(g.roi!.ph).toBe(2); expect(g.lieu).toBeFalsy(); expect(g.over).toBeNull();
    for (const p of g.players) { loot.push(p.items.filter((i) => i.r === 2).length); expect(p.fa?.lichen).toBe(1); } expect(Math.min(...loot)).toBeGreaterThanOrEqual(2); g.players.forEach((p, i) => expect(p.lvl).toBeGreaterThanOrEqual(lv[i] + 3)); run(g, 5, () => soigne(g)); expect(g.choses?.some((q) => q.k === 'roi')).toBeFalsy(); expect(estDonjon(g)).toBeFalsy();
  });
  it('une partie du trône, combat compris, s’enregistre et reprend à l’identique', () => { const { g: a } = duel(); run(a, 12, () => soigne(a)); const b = JSON.parse(JSON.stringify(a)) as Game; run(a, 20, () => soigne(a)); run(b, 20, () => soigne(b)); a.ev = b.ev = []; expect(JSON.stringify(b)).toBe(JSON.stringify(a)); });
});

describe('les monstres du trône', () => {
  const seul = (k: MobId, d = 90) => { const g = newGame(T(3), [setup('a')]); calme(g); const p = g.players[0], m = addMob(g, k, p.x + d, p.y); m.born = 0; return { g, p, m }; };
  it('la banshee tire des cris, le Recousu ramène à lui', () => {
    const a = seul('banshee', 170); a.m.hp = a.m.max = 1e6; let n = 0; run(a.g, 6, () => { soigne(a.g); n += a.g.shots.filter((s) => s.k === 'cri').length; }); expect(n).toBeGreaterThan(0);
    const b = seul('recousu', 200); b.m.hp = b.m.max = 1e6; let vu = false; run(b.g, 12, () => { soigne(b.g); if (b.g.ev.some((e) => e.e === 'x' && e.k === 'crochet')) vu = true; }); expect(vu).toBe(true);
  });
  it('le Recousu battu se découd en trois goules', () => { const { g, m } = seul('recousu', 300); hurtMob(g, m, 1e7, 0, { h: 0 }); step(g); expect(g.mobs.filter((q) => q.k === 'goule').length).toBe(3); });
  it('Dame Ossidraga fait tous ses coups', () => { const { g, m } = seul('ossidraga', 180) as { g: Game; m: Mob }; m.hp = m.max = 1e7; const z = new Set<string>(); run(g, 45, () => { soigne(g); for (const q of g.zones) if (q.foe) z.add(q.k); }); expect(z.size).toBeGreaterThanOrEqual(3); });
  it('une partie normale au trône tourne, avec ses monstres', () => { const g = newGame(T(9), [setup('a')]), vus = new Set<string>(); setInput(g, 'a', .4, .2); run(g, 150, () => { soigne(g); for (const m of g.mobs) vus.add(m.k); }); expect(vus.has('goule')).toBe(true); expect(vus.has('escargot')).toBe(false); });
});
