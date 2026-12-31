import { describe, expect, it } from 'vitest';
import { BASE_HEROES, HERO_IDS, SKILLS, HEROES, PASSIVES, RESPAWN, choose, newGame, reroll, results, setInput, setOnline, snapshot, step, tap, worldOf, SWEET, addMob, abandon, xpNeed, MOBS, REGIONS, openChest, orbPos, type MobId, type Game, type PlayerSetup, type HeroId } from '../src';

const setup = (id: string, heroes: HeroId[] = ['chevalier', 'archere']): PlayerSetup => ({ id, name: id, owned: [...BASE_HEROES], pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 0, force: 0, cadence: 0 }, items: [] })) });
const run = (g: Game, s: number, f?: () => void) => { for (let i = 0; i < s * 30 && !g.over; i++) { f?.(); step(g); } };

describe('carte', () => {
  it('même graine, même carte ; tous les lieux sont là', () => {
    const w = worldOf(7); expect(w.places.filter((p) => p.k === 'chateau')).toHaveLength(1);
    expect(w.places.filter((p) => p.k === 'coffre').length).toBeGreaterThan(4); expect(w.rocks.length).toBeGreaterThan(120);
    for (let s = 1; s < 12; s++) { const a = worldOf(s); expect(a.places.filter((p) => p.k === 'source').length).toBe(4); }
  });
});
describe('données', () => {
  it('chaque héros a 3 attaques à lui et un passif visible par place', () => {
    for (const id of HERO_IDS) { const h = HEROES[id]; for (const s of h.skills) expect(SKILLS[s].hero).toBe(id); expect(new Set(h.visibles.map((v) => PASSIVES[v].slot))).toEqual(new Set(['tete', 'main', 'pieds', 'autour'])); }
  });
});
describe('partie', () => {
  it('même graine et mêmes commandes : même déroulé', () => {
    const f = () => { const g = newGame(42, [setup('a')]); run(g, 40, () => setInput(g, 'a', 1, .2)); return JSON.stringify(g); };
    expect(f()).toBe(f());
  });
  it('une partie enregistrée reprend à l’identique', () => {
    const g = newGame(5, [setup('a', ['chevalier', 'mage', 'archere'])]); run(g, 30); const h: Game = JSON.parse(JSON.stringify(g)); run(g, 20); run(h, 20); expect(JSON.stringify(h)).toBe(JSON.stringify(g));
  });
  it('un héros mort revient après 20 s, et la partie finit quand tous sont à terre', () => {
    const g = newGame(3, [setup('a')]); g.mobs = []; const [k, a] = g.players[0].heroes; k.hp = 1;
    const m = addMob(g, 'escargot', k.x + 10, k.y); m.born = 0; m.atk = 0; m.hp = 1e6; run(g, 2);
    expect(k.dead > 0 || a.dead > 0).toBe(true); expect(k.dead).toBeLessThanOrEqual(RESPAWN);
    for (const h of g.players[0].heroes) h.max = h.hp = Math.min(h.hp, 1); run(g, 60); expect(g.over).toBeTruthy(); expect(g.over!.cause.length).toBeGreaterThan(5);
  });
  it('appuyer au bon moment donne un coup parfait, jamais de pénalité sinon', () => {
    const g = newGame(9, [setup('a')]); const h = g.players[0].heroes[0], s = h.sk[0]; s.ring = .1; tap(g, 'a', 0, 0, (SWEET[0] + SWEET[1]) / 2);
    expect(g.ev.some((e) => e.e === 's' && e.ok === 1)).toBe(true); const full = h.sh; s.ring = .1; tap(g, 'a', 0, 0, .2); expect(h.sh).toBeLessThan(full); expect(h.sh).toBeGreaterThan(0);
  });
  it('trois cartes, au moins deux héros, une seule relance, trois attaques au plus', () => {
    const g = newGame(11, [setup('a', ['chevalier', 'mage'])]), p = g.players[0];
    for (let i = 0; i < 60; i++) {
      p.pend++; p.cards = null; g.players[0].xp = xpNeed(p.lvl); g.picks.push({ id: 1e6 + i, k: 'xp', x: p.x, y: p.y, v: 1, to: 0 }); step(g); g.mobs = [];
      expect(p.cards).toHaveLength(3); expect(new Set(p.cards!.map((c) => c.h)).size).toBeGreaterThan(1); expect(new Set(p.cards!.map((c) => c.id + c.h)).size).toBe(3);
      const c1 = JSON.stringify(p.cards); reroll(g, 'a'); const c2 = JSON.stringify(p.cards); expect(c2).not.toBe(c1); reroll(g, 'a'); expect(JSON.stringify(p.cards)).toBe(c2);
      choose(g, 'a', 0); for (const h of p.heroes) { expect(h.sk.length).toBeLessThanOrEqual(3); for (const s of h.sk) expect(s.lvl).toBeLessThanOrEqual(5); }
    }
  });
  it('à plusieurs : or partagé, un objet de boss pour chacun, joueur absent qui suit', () => {
    const g = newGame(21, [setup('a'), setup('b')]); g.mobs = [];
    g.picks.push({ id: 9e5, k: 'or', x: g.players[0].x, y: g.players[0].y, v: 10, to: 0 }); step(g); expect(g.players[0].gold).toBe(g.players[1].gold); expect(g.players[0].gold).toBeGreaterThanOrEqual(10);
    const b = addMob(g, 'roilapin', g.players[0].x + 60, g.players[0].y); b.born = 0; b.hp = 1; const vus: (string | undefined)[] = []; run(g, 3, () => { for (const e of g.ev) if (e.e === 'coffre' && e.quoi === 'butin') vus.push(e.to); g.ev.length = 0; });
    for (const p of g.players) expect(p.items.length).toBeGreaterThan(0); expect(vus.sort()).toEqual(['a', 'b']);
    setOnline(g, 'b', false); run(g, 12, () => { for (const p of g.players) for (const h of p.heroes) h.hp = h.max; setInput(g, 'a', 1, 0); }); expect(Math.abs(g.players[0].x - g.players[1].x)).toBeLessThan(420);
  });
  it.each(HERO_IDS)('chaque attaque active se lance sans erreur, à tous les niveaux : %s', (id) => {
    for (const sk of HEROES[id].skills) for (let l = 1; l <= 5; l++) {
      const g = newGame(l, [setup('a', [id, id === 'mage' ? 'archere' : 'mage'])]); for (const h of g.players[0].heroes) h.hp = h.max * .5;
      for (let i = 0; i < 6; i++) { const m = addMob(g, 'gelee', g.players[0].x + 40 + i * 6, g.players[0].y + i * 5); m.born = 0; }
      g.players[0].heroes[0].sk = [{ id: sk, lvl: l, cd: 0, max: 5, ring: .1 }]; tap(g, 'a', 0, 0, .8); run(g, 4); expect(JSON.stringify(g)).not.toContain('null,"y"'); for (const m of g.mobs) expect(Number.isFinite(m.x + m.hp)).toBe(true);
    }
  });
  it('instantané léger et fini', () => { const g = newGame(2, [setup('a', ['chevalier', 'mage', 'archere', 'berserk', 'pretre', 'necro'])]); run(g, 90); const s = JSON.stringify(snapshot(g, 'a', g.ev.slice(-20))); expect(s.length).toBeLessThan(16000); expect(s).not.toContain('NaN'); });
  it('abandonner garde l’or', () => { const g = newGame(2, [setup('a')]); g.players[0].gold = 33; abandon(g); expect(results(g)[0].gold).toBe(33); });
});


/** Une équipe seule sur le terrain : aucun monstre n'arrive, le temps passe */
const calme = (n = 1, heroes: HeroId[] = ['chevalier', 'archere']) => { const g = newGame(33, Array.from({ length: n }, (_, i) => setup('abcdef'[i], heroes))); g.spawn = g.wave = g.bossT = g.semi = 1e9; return g; };
const pose = (g: Game, k: MobId, dx: number, dy = 0, pi = 0) => { const m = addMob(g, k, g.players[pi].x + dx, g.players[pi].y + dy); m.born = 0; m.stT = 0; m.hp = m.max = 1e6; return m; };
describe('danger', () => {
  it('rester au milieu des monstres sans bouger tue vite', () => {
    const T = [1, 2, 3].map((s) => { const g = newGame(s, [setup('a')]), p = g.players[0]; run(g, 240, () => { if (p.cards) choose(g, 'a', 0); const m = [...g.mobs].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (m) setInput(g, 'a', (m.x - p.x) / 60, (m.y - p.y) / 60); }); return g.t; });
    expect(T.sort((a, b) => a - b)[1]).toBeLessThan(110);
  });
  it('les monstres arrivent surtout devant une équipe qui avance, et on ne les sème pas', () => {
    const g = newGame(8, [setup('a')]), p = g.players[0]; let front = 0, all = 0; const seen = new Set<number>();
    run(g, 40, () => { for (const h of p.heroes) h.hp = h.max; if (p.cards) choose(g, 'a', 0); setInput(g, 'a', p.x > 3600 ? -1 : p.x < 700 ? 1 : p.ix || 1, 0); for (const m of g.mobs) if (!seen.has(m.id) && !m.small) { seen.add(m.id); all++; if ((m.x - p.x) * p.dx > 0) front++; } });
    expect(all).toBeGreaterThan(15); expect(front / all).toBeGreaterThan(.6); expect(g.mobs.filter((m) => Math.hypot(m.x - p.x, m.y - p.y) < 800).length).toBeGreaterThan(3);
    const far = addMob(g, 'escargot', p.x > 2100 ? p.x - 1500 : p.x + 1500, p.y); far.hp = 1e6; step(g); expect(Math.hypot(far.x - p.x, far.y - p.y)).toBeLessThan(700);
  });
  it('charge, rayon et coup au sol : annoncés, évitables, puis ils font mal', () => {
    for (const [k, d] of [['belier', 150], ['gargouille', 200], ['troll', 50], ['noir', 180]] as [MobId, number][]) for (const fuit of [false, true]) {
      const g = calme(1, ['mage', 'archere']), p = g.players[0]; run(g, 1); const m = pose(g, k, d); m.atk = 1e9; step(g); expect(m.st, k).toBe('arme'); expect(g.zones.filter((z) => z.foe && z.mob === m.id), k).toHaveLength(1);
      const vie = () => p.heroes.reduce((a, h) => a + h.hp, 0), v0 = vie(); run(g, .6); expect(vie(), `${k} ne blesse pas pendant l'annonce`).toBeGreaterThanOrEqual(v0 - 1);
      if (fuit) { for (const h of p.heroes) { h.x += k === 'troll' ? -200 : 0; h.y += k === 'troll' ? 0 : 200; } p.x += k === 'troll' ? -200 : 0; p.y += k === 'troll' ? 0 : 200; }
      const v1 = vie(); for (let i = 0; i < 60 && (m.st === 'arme' || m.st === 'roule'); i++) step(g);
      if (fuit) expect(vie(), `${k} évité`).toBeGreaterThanOrEqual(v1 - 1); else expect(vie(), `${k} touche`).toBeLessThan(v1 - 10);
    }
  });
  it('assommer un bélier annule sa charge, et la zone rouge disparaît', () => { const g = calme(); run(g, .5); const m = pose(g, 'belier', 150); step(g); expect(m.st).toBe('arme'); m.stun = .4; step(g); expect(m.st).toBe(''); expect(g.zones.some((z) => z.mob === m.id)).toBe(false); });
  it('la poule est rapide et fragile, les costauds sont rares et arrivent un par un', () => {
    expect(MOBS.poule.vitesse).toBeGreaterThan(150); expect(MOBS.poule.pv).toBeLessThan(15);
    const g = newGame(4, [setup('a')]), p = g.players[0], ids = new Set<number>(); let max = 0; run(g, 230, () => { for (const h of p.heroes) h.hp = h.max; if (p.cards) choose(g, 'a', 0); const l = g.mobs.filter((m) => REGIONS.plaine.semis.includes(m.k)); l.forEach((m) => ids.add(m.id)); max = Math.max(max, l.length); });
    expect(ids.size).toBeGreaterThan(0); expect(ids.size).toBeLessThan(6); expect(max).toBe(1);
  });
  it('à plusieurs, un boss s’en prend tour à tour à toutes les équipes', () => {
    for (const k of ['roiescargot', 'roilapin', 'dragon'] as const) {
      const g = calme(3), hurt = [0, 0, 0], vise = new Set<number>(); g.players.forEach((p, i) => { p.x = 2100 + [0, 260, 130][i]; p.y = 2500 + [0, 0, 220][i]; for (const h of p.heroes) { h.x = p.x; h.y = p.y; } });
      const m = pose(g, k, 130, 90); run(g, 40, () => { if (m.st === 'arme') vise.add(m.tp!); g.mobs = g.mobs.filter((q) => q === m); g.players.forEach((p, i) => p.heroes.forEach((h) => { hurt[i] += h.max - h.hp; h.hp = h.max; })); });
      expect(vise.size, k).toBe(3); for (const v of hurt) expect(v, k).toBeGreaterThan(40);
    }
  });
});
describe('placement', () => {
  it('les héros ne se recouvrent pas', () => {
    const g = calme(1, ['chevalier', 'berserk', 'archere', 'mage', 'pretre', 'necro']), p = g.players[0]; run(g, 6, () => setInput(g, 'a', .6, .2)); setInput(g, 'a', 0, 0); run(g, 2);
    p.heroes.forEach((a, i) => p.heroes.forEach((b, j) => { if (j > i) expect(Math.hypot(a.x - b.x, (a.y - b.y) * .8), `${a.id} et ${b.id}`).toBeGreaterThan(46); }));
  });
  it('la berserk frappe un monstre lent sans se faire toucher', () => { const g = calme(1, ['berserk', 'mage']), h = g.players[0].heroes[0]; g.players[0].heroes[1].atk = 1e9; run(g, 1); h.sk = []; const m = pose(g, 'escargot', 160); let bas = h.hp; run(g, 12, () => { bas = Math.min(bas, h.hp); }); expect(m.hp).toBeLessThan(1e6 - 100); expect(bas).toBeGreaterThan(h.max * .85); });
  it('un bagarreur trop blessé se replie, souffle, puis revient', () => {
    const g = calme(1, ['berserk', 'mage']), [h, mage] = g.players[0].heroes; run(g, 1); mage.hp = mage.max = 1e6; pose(g, 'escargot', 240); // le mage tient bon : seule debout, la berserk ne se replierait plus
    h.hp = h.max * .2; step(g); expect(h.repli).toBe(true); run(g, 14); expect(h.repli).toBe(false); expect(h.hp).toBeGreaterThan(h.max * .5);
    const seul = calme(1, ['berserk']); seul.players[0].heroes[0].hp = 10; step(seul); expect(seul.players[0].heroes[0].repli).toBe(false);
  });
});
describe('coffres', () => {
  it('avec tous les héros, un coffre donne le plus souvent autre chose qu’un héros', () => {
    const g = calme(1, ['chevalier']); g.players[0].owned = [...HERO_IDS]; const n: Record<string, number> = {}; for (let i = 0; i < 400; i++) { g.ev = []; openChest(g); for (const e of g.ev) if (e.e === 'coffre') n[e.quoi] = (n[e.quoi] ?? 0) + 1; }
    expect(n.neuf ?? 0).toBe(0); expect(n.doublon / 400).toBeLessThan(.25); for (const k of ['doublon', 'or', 'exp', 'festin', 'objet']) expect(n[k], k).toBeGreaterThan(10);
  });
  it('sinon, un héros neuf arrive en quatre coffres au plus', () => { for (let s = 1; s < 20; s++) { const g = newGame(s, [setup('a')]); for (let i = 0; i < 4; i++) openChest(g, 0); expect(g.players[0].fresh.length).toBeGreaterThan(0); } });
});
describe('affichage', () => { it('les points de vie de tous les joueurs sont dans l’instantané', () => { const g = calme(2); g.players[1].heroes[0].hp = 41.6; const s = snapshot(g, 'a', []); expect(s.pl[1].h[0].slice(7)).toEqual([42, g.players[1].heroes[0].max]); }); });

describe('retouches de la 1.4', () => {
  const seul = (k: MobId, d = 60) => { const g = newGame(11, [setup('a')]); g.mobs = []; const h = g.players[0].heroes[0], m = addMob(g, k, h.x + d, h.y); m.born = 0; m.hp = m.max = 1e6; return { g, h, m }; };
  it('la taupe blindée ne recule pas et ne ralentit pas ; un gobelin, si', () => {
    for (const k of ['taupe', 'gobelin'] as MobId[]) {
      const { g, m } = seul(k); m.kx = 400; m.slow = 3; const x = m.x; step(g); m.kx = m.kx || 0;
      if (k === 'taupe') { expect(m.x).toBeLessThanOrEqual(x); expect(m.slow).toBe(0); } else { expect(m.x).toBeGreaterThan(x); expect(m.slow).toBeGreaterThan(0); }
    }
  });
  it('le gel et le filet n’arrêtent pas la taupe', () => {
    for (const [id, hero] of [['gel', 'mage'], ['filet', 'archere']] as const) for (const k of ['taupe', 'gobelin'] as MobId[]) {
      const g = newGame(11, [setup('a', ['chevalier', hero])]); g.mobs = []; const h = g.players[0].heroes[1]; h.sk = [{ ...h.sk[0], id, lvl: 3, cd: 0 }];
      const m = addMob(g, k, h.x + 70, h.y); m.born = 0; m.hp = m.max = 1e6; let fige = false; run(g, 8, () => { fige ||= m.stun > 0 || m.slow > 0; }); expect([k, id, fige]).toEqual([k, id, k !== 'taupe']);
    }
  });
  it('la taupe vient seule : ni version élite, ni vague', () => {
    const g = newGame(21, [setup('a')]); g.t = 420; g.wave = 421; let vues = 0; run(g, 200, () => { for (const h of g.players[0].heroes) h.hp = h.max; if (g.evt) g.evt.next = g.t + 99; const t = g.mobs.filter((m) => m.k === 'taupe'); vues = Math.max(vues, t.length); expect(t.some((m) => m.elite)).toBe(false); });
    expect(vues).toBeGreaterThan(0); expect(vues).toBeLessThan(16);
  });
  it('les crânes tournent plus loin que les écus et repoussent mieux', () => {
    const h = { x: 100, y: 100 }, o = orbPos(h, 'cranes', 0, 1, 0), e = orbPos(h, 'ecus', 0, 1, 0); expect(Math.hypot(o.x - h.x, 0)).toBeGreaterThan(Math.hypot(e.x - h.x, 0) * 1.3);
  });
  it('l’instantané donne la vie des boss en chiffres, et d’eux seuls', () => {
    const { g, m } = seul('dragon', 200); m.hp = 1240; m.max = 2500; addMob(g, 'gobelin', m.x, m.y); const s = snapshot(g, 'a', []), d = s.m.find((q) => q[1] === 'dragon')!; expect([d[8], d[9]]).toEqual([1240, 2500]); expect(s.m.find((q) => q[1] === 'gobelin')).toHaveLength(8);
  });
});
