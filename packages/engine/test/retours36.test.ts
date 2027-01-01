// Les retours de la 1.36 : cartes à histoire allégées, petites ombres, Jardinier, Tireur timide, Dragobert, repos, objectifs tenus, et le mode Maître.
import { describe, expect, it } from 'vitest';
import { APRES, BANDES, CALME, CALME_MJ, DT, ECLOT, ENTRE, FAUSSE, LOIN_T, MAX_T, MOBS, PAR_BANDE, PIEGE_D, PIEGE_R, PRES_DANGER, RATE_G, REGIONS, REUSSI, SEL_R, SEUL_MJ, SIMPLES, SOUFFLE, addMob, dist, encreA, essaiSommet, estBete, graineDe, hurtHero, hurtMob, jetDe, joueCarte, lance, newGame, ouvre, ouvreTable, prend, reprise, resteOmbres, snapshot, step, worldOf, type Game, type HeroId, type Mob, type MobId, type PlayerSetup, type RegionId, AGONIE, ETALE, RAMASSE } from '../src';
/** Un boss tombe, son butin se montre, et seulement après on le gagne */
const BUTIN = AGONIE + ETALE + RAMASSE + .15;
const setup = (id = 'a', heroes: HeroId[] = ['chevalier', 'archere', 'pretre']): PlayerSetup => ({ id, name: id, owned: heroes, pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const soigne = (g: Game) => { for (const p of g.players) { p.cards = null; p.pend = 0; for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } } };
const seul = (g: Game) => { g.spawn = g.wave = g.semi = g.bossT = 1e9; g.evt = { next: 1e9, k: '', last: '', t: 0, par: -1, s: 0, px: 0, py: 0, a: 0 }; g.porte = { next: 1e9, last: '', l: [] }; };
const run = (g: Game, s: number, f = () => {}) => { for (let i = 0; i < s / DT && !g.over; i++) { f(); step(g); } };
const va = (g: Game, x: number, y: number, i = 0) => { const p = g.players[i], dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; for (const h of p.heroes) { h.x += dx; h.y += dy; } };
const partie = (r: RegionId, n = 5, ...l: PlayerSetup[]) => { const g = newGame(graineDe(r, n), l.length ? l : [setup()]); seul(g); run(g, .1); return g; };
const fxs = (g: Game, k: string) => g.ev.flatMap((e) => e.e === 'x' && e.k === k ? [e.p] : []), mob = (g: Game, k: MobId): Mob[] => g.mobs.filter((m) => m.k === k && m.hp > 0);

describe('les cartes qui ont déjà une histoire', () => {
  it('au village et sur la route : des tombes et des processions, aucun donjon, aucun boss de passage', () => {
    for (const r of ['village', 'convoi'] as const) {
      expect(REGIONS[r].bosses).toEqual([]); const g = newGame(graineDe(r, 7), [setup()]), vus = new Set<string>(), boss = new Set<MobId>(); g.spawn = g.semi = 1e9;
      run(g, 560, () => { soigne(g); g.spawn = g.semi = g.wave = 1e9; for (const m of g.mobs) { m.dmg = 0; if (MOBS[m.k].boss) boss.add(m.k); } if (g.evt?.k) { vus.add(g.evt.k); if (g.evt.t > 3) g.evt.t = 3; } expect((g.choses ?? []).some((c) => c.k === 'porte')).toBe(false); g.ev.length = 0; if (g.vil) { g.vil.t = Math.max(g.vil.t, 30); } });
      expect([...vus].sort()).toEqual([...SIMPLES].sort()); expect([...boss]).toEqual([]); expect(g.bossN).toBeGreaterThan(1);
    }
  }, 20000);
  it('la montagne du Dragon n’ouvre plus de donjon toute seule ; la plaine, si', () => { const portes = (r: RegionId) => { const g = partie(r, 9); g.porte!.next = 0; run(g, 1, () => soigne(g)); return (g.choses ?? []).filter((c) => c.k === 'porte').length; }; expect(portes('sommet')).toBe(0); expect(portes('village')).toBe(0); expect(portes('convoi')).toBe(0); expect(portes('plaine')).toBe(1); });
  it('chaque sorte de vague ou de costaud ne s’annonce qu’une fois', () => { const g = partie('village', 4), dits: string[] = []; for (let i = 0; i < 14; i++) { g.t += 60; g.semi = 0; g.wave = g.t; g.vil!.t = 99; g.vil!.seul = true; g.ev = []; run(g, .1, () => soigne(g)); dits.push(...g.ev.flatMap((e) => e.e === 't' && e.s === 'info' ? [e.t] : [])); g.mobs = []; } expect(dits.length).toBeGreaterThan(3); expect(new Set(dits).size).toBe(dits.length); });
  it('le Maître du Donjon attend la fin de l’histoire, et rien ne l’annonce avant', () => { const g = partie('convoi', 6); g.t = 740; g.conv!.seul = true; run(g, 1, () => soigne(g)); expect(g.maitre!.t - g.t).toBeGreaterThan(APRES - 2); expect(snapshot(g, 'a', []).ma).toBeUndefined(); expect((g.choses ?? []).some((c) => c.k === 'paravent')).toBe(false); g.conv!.ph = 'fete'; run(g, APRES + 2, () => { soigne(g); g.bossT = 1e9; }); expect(mob(g, 'maitre')).toHaveLength(1); });
});

describe('les petites ombres', () => {
  it('à l’heure du boss, plusieurs bandes ; la dernière laisse le butin d’un boss', () => {
    const g = partie('village', 8); g.vil!.t = 99; g.bossT = 0; g.ev = []; run(g, DT); expect(resteOmbres(g)).toBe(BANDES[0] * PAR_BANDE[0]); expect(g.bossT).toBeGreaterThan(100); expect(g.ev.some((e) => e.e === 't' && e.s === 'boss')).toBe(true);
    const l = mob(g, 'petiteombre'); for (const m of l) { expect(dist(m, g.players[0])).toBeGreaterThan(300); m.born = 0; } const n = g.players[0].items.length; for (const m of l.slice(1)) hurtMob(g, m, 1e6, 0, { fin: true }); expect(g.players[0].items).toHaveLength(n); expect(g.players[0].bosses).toBe(0); hurtMob(g, l[0], 1e6, 0, { fin: true }); expect(g.players[0].items).toHaveLength(n + 1); expect(g.players[0].bosses).toBe(1); run(g, BUTIN, () => soigne(g)); expect(g.cof?.length || g.players[0].chests).toBeTruthy();
  });
  it('elles attendent la fin de la nuit, et ne débordent pas à six équipes', () => {
    const g = partie('village', 8); g.vil!.ph = 'nuit'; g.vil!.t = 30; g.bossT = 0; run(g, 1, () => soigne(g)); expect(resteOmbres(g)).toBe(0); g.vil!.ph = 'jour'; g.vil!.t = 99; run(g, .1); expect(resteOmbres(g)).toBeGreaterThan(0);
    const s = partie('convoi', 8, ...['a', 'b', 'c', 'd', 'e', 'f'].map((x) => setup(x, ['chevalier', 'mage']))); s.bossN = 9; s.bossT = 0; run(s, DT); expect(resteOmbres(s)).toBeLessThanOrEqual(90); expect(resteOmbres(s)).toBeGreaterThan(30);
  });
});

describe('le Jardinier', () => {
  it('va droit sur Dame Coquille et la sale ; un héros tout près l’en détourne', () => {
    const g = partie('convoi', 6), v = g.conv!; v.faim = 0; g.conv!.per = 1e9; const m = addMob(g, 'jardinier', v.x + 420, v.y + 40); m.born = 0; m.stT = 1e9; const loin = () => { soigne(g); v.per = 1e9; va(g, v.x - 700, v.y); }; loin(); run(g, 6, loin); expect(dist(m, v)).toBeLessThan(SEL_R + 6); g.ev = []; const pv = v.pv; run(g, 7, loin); expect(v.pv).toBeLessThan(pv - .05); expect(fxs(g, 'sel').length).toBeGreaterThan(2); expect(snapshot(g, 'a', []).conv!.j).toBe(1);
    const a = v.pv; run(g, 4, () => { soigne(g); v.per = 1e9; m.hp = m.max; m.stun = 0; va(g, m.x + 60, m.y); }); expect(v.pv).toBeGreaterThan(a); expect(snapshot(g, 'a', []).conv!.j).toBeUndefined();
  });
  it('à force de sel, elle rentre dans sa coquille ; et il a remplacé le Déménageur partout', () => { const g = partie('convoi', 6), v = g.conv!; v.pv = .03; va(g, v.x + 500, v.y); const m = addMob(g, 'jardinier', v.x + 80, v.y); m.born = 0; m.atk = 0; m.stT = 1e9; run(g, 1, () => { soigne(g); va(g, v.x + 500, v.y); }); expect(v.ph).toBe('coquille'); expect('demenageur' in MOBS).toBe(false); expect(REGIONS.convoi.semis).toContain('jardinier'); expect(MOBS.jardinier.semi).toBe(true); });
});

describe('le Tireur timide', () => {
  const scene = () => { const g = partie('bois', 6, setup('a', ['archere'])), p = g.players[0]; g.choses = []; g.bois!.sem = [1e9]; run(g, 1.5, () => { soigne(g); g.bois!.sem = [1e9]; }); return { g, p }; }, tirs = (g: Game) => g.shots.filter((s) => s.src === 'timide').length;
  it('reste dans le noir et tire, puis une torche le fait taire', () => {
    const { g, p } = scene(), m = addMob(g, 'timide', p.x + 420, p.y); m.born = 0; let n = 0; const f = () => { soigne(g); g.bois!.sem = [1e9]; g.players[0].cards = null; }; run(g, 9, () => { f(); if (tirs(g)) n++; expect(m.hp).toBe(m.max); }); expect(m.noir).toBe(true); expect(dist(m, p.heroes[0])).toBeGreaterThan(LOIN_T - 30); expect(n).toBeGreaterThan(5); expect(g.ev.some((e) => e.e === 't' && e.k === 'timide')).toBe(true);
    prend(g, p, 24); run(g, 2, f); g.shots = []; let t = 0; run(g, 8, () => { f(); m.hp = m.max; t += tirs(g); }); expect(t).toBe(0);
  });
  it('pas plus de trois par équipe, jamais en vague, et seulement au Bois Éteint', () => { const g = newGame(graineDe('bois', 9), [setup()]); g.t = 60; let max = 0; run(g, 90, () => { soigne(g); g.spawn = Math.min(g.spawn, .02); g.wave = Math.min(g.wave, g.t + 9); g.semi = 1e9; max = Math.max(max, mob(g, 'timide').length); if (g.mobs.length > 90) g.mobs = g.mobs.slice(-60); g.ev.length = 0; }); expect(max).toBeGreaterThan(0); expect(max).toBeLessThanOrEqual(MAX_T); for (const r of ['plaine', 'village', 'sommet'] as const) expect(REGIONS[r].mobs?.timide).toBeUndefined(); });
});

describe('Dragobert', () => { it('porte son nom, souffle comme un dragon, et a sa page au bestiaire', () => { const g = partie('sommet', 6), p = g.players[0], m = addMob(g, 'dragobert', p.x + 180, p.y); m.born = 0; m.stT = 0; m.atk = 9; const z = new Set<string>(); run(g, 14, () => { soigne(g); m.hp = m.max; for (const q of g.zones) if (q.mob === m.id) z.add(q.k); }); expect(z.has('cone')).toBe(true); expect(z.has('alerte')).toBe(true); expect(snapshot(g, 'a', []).m.find((q) => q[1] === 'dragobert')!.length).toBe(10); expect(estBete('dragobert')).toBe(true); expect(MOBS.dragobert.pv).toBe(MOBS.dragon.pv * .6); }); });

describe('reprendre son souffle', () => {
  const blesse = (g: Game) => { for (const h of g.players[0].heroes) { h.hp = h.max * .3; h.m.regen = 0; } g.players[0].calme = 0; }, part = (g: Game) => Math.min(...g.players[0].heroes.map((h) => h.hp / h.max));
  it('après quelques secondes sans coup ni monstre, l’équipe se soigne vite, et on le lui dit une fois', () => { const g = partie('plaine', 12); blesse(g); g.ev = []; run(g, CALME - .3); expect(part(g)).toBeLessThan(.36); run(g, 8); expect(part(g)).toBeGreaterThan(.95); expect(g.ev.filter((e) => e.e === 't' && e.t.includes('souffle'))).toHaveLength(1); expect(g.ev.some((e) => e.e === 'h')).toBe(true); expect(SOUFFLE).toBeGreaterThan(.05); });
  it('un coup, ou un monstre tout près, et il faut attendre de nouveau', () => {
    const g = partie('plaine', 12, setup('a', ['chevalier', 'archere'])); blesse(g); run(g, 10, () => { if (Math.floor(g.t * 2) !== Math.floor((g.t - DT) * 2)) hurtHero(g, 0, g.players[0].heroes[0], .1, 'zone'); }); expect(part(g)).toBeLessThan(.42);
    const h = partie('plaine', 12, setup('a', ['chevalier', 'archere'])); blesse(h); const m = addMob(h, 'troll', h.players[0].x + PRES_DANGER - 20, h.players[0].y); m.stun = 1e9; m.hp = m.max = 1e9; run(h, 9, () => { m.x = h.players[0].x + PRES_DANGER - 20; m.y = h.players[0].y; }); expect(part(h)).toBeLessThan(.42);
  });
  it('contre le Maître, il faut plus longtemps', () => { const g = newGame(33, [setup('a', ['chevalier', 'archere'])]); ouvreTable(g, 'm', 'M'); seul(g); run(g, .1); blesse(g); run(g, CALME + 1); expect(part(g)).toBeLessThan(.4); expect(CALME_MJ).toBeGreaterThan(CALME); });
});

describe('les objectifs où l’on reste', () => {
  it('une porte dit qu’on entre dans le donjon, puis on y est ; une trace dit si c’était la bonne', () => {
    const g = partie('plaine', 14); ouvre(g, 'biblio', false); const c = g.choses!.find((q) => q.k === 'porte')!; g.ev = []; let quand = 0; run(g, 5, () => { soigne(g); if (!g.lieu) { va(g, c.x, c.y + 40); if (!quand && fxs(g, 'objok').length) quand = g.t; } }); expect(fxs(g, 'objok')).toEqual([ENTRE]); expect(quand).toBeGreaterThan(0); expect(g.lieu?.k).toBe('donjon'); expect(ECLOT).toBeGreaterThan(.4);
    const v = partie('village', 4), V = v.vil!; for (const vraie of [false, true]) { const t = v.choses!.find((q) => q.k === 'trace' && (q.id === V.vrai) === vraie)!; v.ev = []; run(v, 4, () => { soigne(v); v.mobs = []; if (!fxs(v, 'objok').length) va(v, t.x, t.y); }); expect(fxs(v, 'objok')[0]).toBe(vraie ? REUSSI : FAUSSE); } expect(RATE_G).not.toBe(REUSSI);
  });
  it('l’autel laisse le temps de le lire avant de fermer l’arène', () => { const g = partie('plaine', 15); expect(lance(g, 'procession')).toBe(true); expect(lance(g, 'autel')).toBe(true); expect(g.evt!.a).toBe(0); const c = g.choses!.find((q) => q.k === 'autelm')!; g.ev = []; let a = 0; run(g, 8, () => { soigne(g); if (!g.lieu) va(g, c.x, c.y + 30); if (!a && fxs(g, 'objok').length) { a = g.t; expect(g.lieu).toBeFalsy(); } }); expect(a).toBeGreaterThan(0); expect(g.lieu?.k).toBe('arene'); });
  it('les braseros de la montagne aussi', () => { const g = partie('sommet', 15); essaiSommet(g, 'palier'); const c = g.choses!.find((q) => q.k === 'brasero')!; g.ev = []; run(g, 2, () => { soigne(g); g.mobs = []; va(g, c.x, c.y); }); expect(fxs(g, 'objok')).toEqual([REUSSI]); expect(worldOf(g.seed).fal).toBeTruthy(); });
});

describe('la carte « Boss » du Maître, là où il n’y a pas de boss', () => {
  it('elle fait sortir une bande de petites ombres, une seule à la fois', () => {
    for (const r of ['village', 'convoi'] as const) {
      const g = newGame(graineDe(r, 33), [setup()]); ouvreTable(g, 'm', 'M'); seul(g); run(g, .1); const M = g.mj!, pret = () => { M.encre = 100; for (const k of Object.keys(M.rec)) M.rec[k as 'boss'] = 0; g.t = Math.max(g.t, 400); }; pret(); expect(M.suite.boss).toBe('petiteombre');
      const p = g.players[0]; expect(joueCarte(g, 'boss', p.x + 300, p.y)).toBe(true); const n = resteOmbres(g); expect(n).toBeGreaterThan(5); expect(g.mobs.some((m) => MOBS[m.k].boss)).toBe(false); expect(snapshot(g, 'a', []).om).toBe(n);
      pret(); expect(joueCarte(g, 'boss', p.x + 300, p.y)).toBe(false); expect(resteOmbres(g)).toBe(n); for (const m of mob(g, 'petiteombre')) { m.born = 0; hurtMob(g, m, 1e6, 0, { fin: true }); } expect(snapshot(g, 'a', []).om).toBe(0); pret(); expect(joueCarte(g, 'boss', p.x + 300, p.y)).toBe(true);
    }
    expect(snapshot(partie('plaine', 3), 'a', []).om).toBeUndefined();
  });
});

describe('une partie commencée avant la mise à jour', () => {
  it('le Déménageur d’avant devient Jardinier, un inconnu s’en va, et la partie continue', () => {
    const g = partie('convoi', 6), v = g.conv!, a = addMob(g, 'jardinier', v.x + 300, v.y), b = addMob(g, 'carton', v.x + 320, v.y), c = addMob(g, 'carton', v.x + 340, v.y); (a as { k: string }).k = 'demenageur'; a.st = 'arme'; (c as { k: string }).k = 'dinosaure';
    const h = reprise(JSON.parse(JSON.stringify(g)) as Game), ici = h.mobs.filter((m) => [a.id, b.id, c.id].includes(m.id)); expect(ici.map((m) => m.k)).toEqual(['jardinier', 'carton']); run(h, 3, () => soigne(h)); expect(h.over).toBeFalsy(); expect(snapshot(h, 'a', []).m.length).toBeGreaterThan(0);
  });
});

describe('contre le Maître', () => {
  const table = (n: number) => { const g = newGame(33, Array.from({ length: n }, (_, i) => setup('abcde'[i]))); ouvreTable(g, 'm', 'M'); seul(g); return g; };
  it('seul contre une seule équipe, l’encre coule vingt pour cent plus vite', () => { const g = table(1), n = 3; expect(encreA(g)).toBeCloseTo((.2 + .29 * n) * SEUL_MJ, 5); expect(encreA(table(2))).toBeCloseTo(.2 + .29 * 6 + .42, 5); expect(SEUL_MJ).toBe(1.2); });
  it('les pièges font moitié plus mal, et prennent un dixième de place en plus', () => {
    expect([PIEGE_D, PIEGE_R]).toEqual([1.5, 1.1]); const g = table(1); g.mj!.encre = 100; for (const k of Object.keys(g.mj!.rec)) g.mj!.rec[k as 'piege'] = 0; const p = g.players[0]; expect(joueCarte(g, 'piege', p.x, p.y)).toBe(true); const z = g.zones.at(-1)!; expect(z.r).toBe(101); expect(z.dmg).toBeCloseTo(24 * 1.15 * 1.5, 0); joueCarte(g, 'confiture', p.x, p.y); expect(g.zones.at(-1)!.r).toBe(165); joueCarte(g, 'couloir', p.x, p.y); expect(g.zones.at(-1)!.w).toBe(46);
  });
  it('son dé est un vrai dé : chaque face une fois sur vingt', () => {
    const tire = (g: Game, n: number) => { const l = Array<number>(21).fill(0), m = addMob(g, 'maitre', 900, 900); for (let i = 0; i < n; i++) l[jetDe(g, m)]++; return l; }, l = tire(table(1), 20000); expect(l[0]).toBe(0); for (let i = 1; i <= 20; i++) { expect(l[i]).toBeGreaterThan(820); expect(l[i]).toBeLessThan(1190); }
    const s = tire(newGame(33, [setup()]), 4000); expect(s[1] / 4000).toBeGreaterThan(.14); // en visite dans une partie normale, il trébuche toujours souvent : c'est là qu'on le frappe
  });
});
