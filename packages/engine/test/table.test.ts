import { describe, expect, it } from 'vitest';
import { CARTES, TENUE_BASE, effetDe, feminine, tenueSure, CARTE_IDS, DT, ENCRE_MAX, MJ_DUREE, MJ_REGIONS, MOBS, abandon, encreA, graineDe, hurtHero, hurtMob, joueCarte, newGame, orMaitre, ouvreTable, refus, results, snapshot, step, type Ev, type Game, type HeroId } from '../src';
const setup = (id = 'a', heroes: HeroId[] = ['chevalier', 'archere', 'pretre']) => ({ id, name: id, owned: heroes, pity: 0, heroes: heroes.map((h) => ({ id: h, up: { pv: 5, force: 5, cadence: 5 }, items: [] })) });
const table = (n = 1, seed = 33): Game => { const g = newGame(seed, Array.from({ length: n }, (_, i) => setup('abcde'[i]))); ouvreTable(g, 'm', 'Morgane'); return g; };
/** Une équipe qui ne tombe pas, et rien d'autre que ce que pose le Maître */
const calme = (g: Game) => { g.spawn = g.semi = 1e9; g.evt = { k: '', next: 1e9 } as never; g.porte = { next: 1e9 } as never; for (const p of g.players) { p.cards = null; p.pend = 0; for (const h of p.heroes) { h.dead = 0; h.hp = h.max; } } };
const avance = (g: Game, s: number, f?: () => void): Ev[] => { const vus: Ev[] = []; for (let i = 0; i < s / DT && !g.over; i++) { calme(g); f?.(); g.ev = []; step(g); vus.push(...g.ev); } return vus; };
const prete = (g: Game) => { g.mj!.encre = ENCRE_MAX; for (const k of CARTE_IDS) g.mj!.rec[k] = 0; };
const duel = (g: Game) => { g.t = MJ_DUREE - 15; const vus = avance(g, 19).filter((e) => e.e === 't' && 'k' in e && e.k).map((e) => (e as { k: string }).k); expect(vus).toEqual(['paravent', 'maitre']); return g.mobs.find((m) => m.id === g.mj!.m)!; };

describe('contre le Maître', () => {
  it('l’encre revient seule, plus vite avec plus de héros, et ne déborde pas', () => {
    const g = table(), a = g.mj!.encre; avance(g, 5); expect(g.mj!.encre).toBeGreaterThan(a + 3); expect(encreA(table(2))).toBeGreaterThan(encreA(table(1)) * 1.6); avance(g, 200); expect(g.mj!.encre).toBe(ENCRE_MAX);
  });
  it('une carte coûte, se recharge, et dit pourquoi elle ne part pas', () => {
    const g = table(), M = g.mj!; expect(refus(g, 'boss')).toBe('Pas encore prête.'); prete(g); M.encre = 13; expect(refus(g, 'costaud')).toBe('Plus assez d’encre.'); expect(joueCarte(g, 'costaud', 900, 900)).toBe(false); expect(joueCarte(g, 'bande', 900, 900)).toBe(true); expect(M.encre).toBe(13 - CARTES.bande.cout); expect(M.rec.bande).toBe(CARTES.bande.rec); expect(joueCarte(g, 'bande', 900, 900)).toBe(false); expect(M.n).toBe(1);
    expect(joueCarte(g, 'nimporte' as never)).toBe(false); prete(g); expect(joueCarte(g, 'bande', NaN, 3)).toBe(false); expect(M.encre).toBe(ENCRE_MAX);
  });
  it('les monstres n’arrivent jamais sur les héros ni hors de la carte', () => {
    for (const k of ['bande', 'costaud', 'boss'] as const) { const g = table(2), p = g.players[0]; calme(g); g.mobs = []; for (const [x, y] of [[p.x, p.y], [-500, 99999]]) { prete(g); g.mobs = []; expect(joueCarte(g, k, x, y)).toBe(true); expect(g.mobs.length).toBeGreaterThan(0); for (const m of g.mobs) { expect(Math.min(...g.players.flatMap((q) => q.heroes.map((h) => Math.hypot(h.x - m.x, h.y - m.y))))).toBeGreaterThan(CARTES[k].pose! * .55); expect(m.x > 0 && m.y > 0 && m.x < 6000 && m.y < 6000).toBe(true); } } }
  });
  it('un seul boss à la fois, et la suite change', () => { const g = table(), M = g.mj!; prete(g); const s = M.suite.boss; expect(joueCarte(g, 'boss', 900, 900)).toBe(true); expect(g.mobs.some((m) => m.k === s)).toBe(true); expect(M.suite.boss).not.toBe(s); prete(g); expect(refus(g, 'boss')).toBe('Un seul boss à la fois.'); });
  it('la bougie et la potion ne durent pas, le piège frappe après avoir prévenu', () => {
    const g = table(), M = g.mj!; prete(g); joueCarte(g, 'nuit'); joueCarte(g, 'zele'); expect([M.nuit, M.zele]).toEqual([12, 8]); expect(snapshot(g, 'a', []).mj!.slice(3, 5)).toEqual([12, 8]); avance(g, 13); expect([M.nuit, M.zele]).toEqual([0, 0]);
    const h = g.players[0].heroes[0]; g.players[0].ix = g.players[0].iy = 0; g.mobs = []; prete(g); joueCarte(g, 'piege', h.x, h.y); const z = g.zones.find((q) => q.mob === -7)!; expect(z.foe).toBe(true); let pris = 0; for (let i = 0; i < 2 / DT; i++) { calme(g); g.mobs = []; step(g); if (h.hp < h.max) pris ||= g.t; } expect(pris).toBeGreaterThan(0);
  });
  it('le dé fait quelque chose à chaque face', () => {
    const faces = new Set<number>(); for (let s = 0; s < 90; s++) { const g = table(1, 40 + s * 7); calme(g); g.mobs = []; for (const h of g.players[0].heroes) h.hp = h.max * .5; prete(g); g.ev = []; joueCarte(g, 'de'); const k = g.ev.map((e) => 'k' in e ? String(e.k) : '').find((q) => q.startsWith('mj:de:'))!, n = Number(k.slice(6)); faces.add(n); expect(g.mj!.encre).toBe(ENCRE_MAX); if (n === 1) expect(g.players[0].heroes[0].hp).toBeGreaterThan(g.players[0].heroes[0].max * .7); else if (n >= 8 && n < 14) expect(g.mobs.length).toBeGreaterThan(2); else expect(g.zones.some((z) => z.foe)).toBe(true); }
    expect(faces.size).toBeGreaterThan(14);
  });
  it('pas de boss ni de grand Maître tout seuls avant huit minutes, et deux fois moins de foule', () => { const g = table(); g.t = 200; let b = 0; for (let i = 0; i < 120 / DT; i++) { g.mj!.encre = 0; for (const p of g.players) for (const h of p.heroes) { h.hp = h.max; h.dead = 0; } step(g); if (g.mobs.some((m) => MOBS[m.k].boss)) b++; } expect(b).toBe(0); expect(g.maitre?.t ?? 1e9).toBeGreaterThan(MJ_DUREE); });
  it('à huit minutes il se lève : le battre finit la partie, et c’est gagné', () => {
    const g = table(), m = duel(g); expect(m.k).toBe('maitre'); expect(g.mj!.ph).toBe(2); expect(refus(g, 'boss')).toBeTruthy(); g.players[0].gold = 100; hurtMob(g, m, 1e9, 0, { h: 0 }); expect(g.over?.killer).toBe('victoire'); expect(g.mj!.gagne).toBe('heros'); const [r] = results(g); expect(r.mj).toMatchObject({ nom: 'Morgane', gagne: 'heros' }); expect(r.gold).toBeGreaterThanOrEqual(160); expect(r.gold).toBeLessThan(170); /* et l'or qu'il laisse en tombant */ expect(orMaitre(g)).toBe(Math.round(r.gold * .75)); expect(r.maitre ?? 0).toBe(0); // battre un ami n'ouvre pas de cran
  });
  it('pendant le duel, il marche au joystick et lance quand il le demande', () => {
    const g = table(), m = duel(g), M = g.mj!; avance(g, 1.5); const x = m.x; M.ix = 1; avance(g, 1); expect(m.x).toBeGreaterThan(x + 30); M.ix = 0; m.st = ''; m.stT = 0; g.players[0].x = m.x + 120; g.players[0].y = m.y; for (const h of g.players[0].heroes) { h.x = m.x + 120; h.y = m.y; } M.jet = true; const vus = avance(g, 1.2, () => { m.hp = m.max; }); expect(vus.some((e) => e.e === 'x' && e.k === 'de')).toBe(true);
  });
  it('si tout le monde tombe, le Maître gagne ; un abandon ne compte pour personne', () => {
    const g = table(); for (const h of g.players[0].heroes) { h.hp = 1; hurtHero(g, 0, h, 1e6, 'escargot'); } for (let i = 0; i < 60 && !g.over; i++) step(g); expect(g.over).toBeTruthy(); expect(g.mj!.gagne).toBe('maitre'); g.players[0].gold = 100; expect(orMaitre(g)).toBe(110); expect(g.mj!.chutes).toBe(3);
    const q = table(); abandon(q); expect(q.mj!.gagne).toBeUndefined();
  });
  it('absent, le jeu joue à sa place', () => { const g = table(); g.mj!.on = false; avance(g, 60); expect(g.mj!.n).toBeGreaterThan(5); });
  it('chacun voit son écran : la main du Maître n’est pas envoyée aux héros', () => {
    const g = table(2), a = snapshot(g, 'a', []), m = snapshot(g, 'm', []); expect(a.mm).toBeUndefined(); expect(a.me.h).toHaveLength(3); expect(m.mm!.c.bande).toHaveLength(2); expect(m.me).toMatchObject({ h: [], cards: null }); expect(m.pl).toHaveLength(2); expect(m.mj![0]).toBe('Morgane'); g.mj!.x = 300; g.mj!.y = 300; g.mobs = []; prete(g); joueCarte(g, 'bande', 320, 300); expect(snapshot(g, 'm', []).m.length).toBeGreaterThan(0);
  });
  it('se joue là où aucun scénario ne tourne', () => { expect(MJ_REGIONS).toEqual(['plaine', 'montagne']); const g = newGame(graineDe('montagne', 5), [setup()]); ouvreTable(g, 'm', 'M'); avance(g, 20); prete(g); expect(joueCarte(g, 'bande', 500, 500)).toBe(true); });
});

describe('contre le Maître, deuxième table', () => {
  it('dix cartes ; deux pièges s’ouvrent plus tard, et le disent', () => {
    expect(CARTE_IDS).toHaveLength(10); const g = table(), M = g.mj!; M.encre = ENCRE_MAX; expect(refus(g, 'confiture')).toBe('Pas encore ouverte.'); expect(refus(g, 'couloir')).toBe('Pas encore ouverte.'); avance(g, 121); M.encre = ENCRE_MAX; expect(refus(g, 'confiture')).toBe(''); expect(refus(g, 'couloir')).toBe('Pas encore ouverte.'); avance(g, 121); M.encre = ENCRE_MAX; expect(refus(g, 'couloir')).toBe('');
  });
  it('l’encre coule de plus en plus vite', () => { const g = table(), e = [0, 120, 240, 360, 479].map((t) => { g.t = t; return encreA(g); }); for (let i = 1; i < e.length; i++) expect(e[i]).toBeGreaterThan(e[i - 1] * 1.1); expect(e[4] - e[3]).toBeGreaterThan(e[1] - e[0]); expect(e[4] / e[0]).toBeGreaterThan(2.3); });
  it('la meute court plus vite que la bande, et loin des héros au départ', () => {
    const course = (k: 'bande' | 'meute') => { const g = table(), p = g.players[0]; calme(g); g.mobs = []; prete(g); g.mj!.suite.bande = g.mj!.suite.meute = 'lapin'; expect(joueCarte(g, k, p.x + 60, p.y)).toBe(true); const d = Math.min(...g.mobs.flatMap((m) => p.heroes.map((h) => Math.hypot(h.x - m.x, h.y - m.y)))); expect(d).toBeGreaterThan(150); const m = g.mobs[0]; m.x = p.x + 480; m.y = p.y; m.born = 0; const x = m.x; g.mobs = [m]; avance(g, 1.5, () => { m.hp = m.max; }); return x - m.x; };
    expect(course('meute')).toBeGreaterThan(course('bande') * 1.5);
  });
  it('la confiture ralentit, puis relâche', () => { const g = table(), p = g.players[0]; prete(g); g.mobs = []; expect(joueCarte(g, 'confiture', p.x, p.y)).toBe(true); const hp = p.heroes[0].hp; avance(g, 1, () => { g.mobs = []; }); expect(p.lent).toBeLessThan(.6); expect(p.heroes[0].hp).toBeGreaterThanOrEqual(hp); avance(g, 9, () => { g.mobs = []; }); expect(p.lent).toBeUndefined(); });
  it('le couloir prévient, puis brûle ceux qui sont restés dedans', () => {
    const g = table(), p = g.players[0], h = p.heroes[0]; prete(g); g.mobs = []; joueCarte(g, 'couloir', p.x, p.y); expect(g.zones.filter((z) => z.mob === -8)).toHaveLength(2); let pris = 0; for (let i = 0; i < 2.5 / DT; i++) { calme(g); g.mobs = []; step(g); if (!pris && p.heroes.some((q) => q.hp < q.max)) pris = g.t; } void h; expect(pris).toBeGreaterThan(1.3); expect(g.zones.filter((z) => z.mob === -8)).toHaveLength(0);
  });
  it('chaque face du dé a un nom et un effet, pendant l’aventure et pendant le duel', () => { for (const d of [true, false]) for (let n = 1; n <= 20; n++) { const e = effetDe(n, d); expect(e.nom && e.effet).toBeTruthy(); expect(!!e.bon).toBe(n === 1); } expect(effetDe(18, true).nom).toBe('Boule de feu'); });
  it('une tenue inconnue redevient celle de base, une bonne tenue part à tout le monde', () => {
    for (const t of [undefined, '', '12', '9999999', 'aaaaaaa', '00000002', 42]) expect(tenueSure(t)).toBe(TENUE_BASE); const g = newGame(33, [setup()]); ouvreTable(g, 'm', 'M', '1230412'); expect(snapshot(g, 'a', []).mj![6]).toBe('12304120'); // une tenue d'avant la 1.34 n'a pas d'allure : elle reste masculine
    expect(tenueSure('12304121')).toBe('12304121'); expect([feminine('1230412'), feminine('12304121'), feminine(undefined)]).toEqual([false, true, false]);
    for (const [t, mot] of [['00000001', 'Battez-la'], ['00000000', 'Battez-le']]) { const q = newGame(33, [setup()]); ouvreTable(q, 'm', 'M', t).ph = 1; q.t = MJ_DUREE; const dits: string[] = []; for (let i = 0; i < 90 && !dits.some((d) => d.includes('Battez')); i++) { step(q); for (const e of q.ev) dits.push(JSON.stringify(e)); q.ev.length = 0; } expect(dits.join()).toContain(mot); }
  });
});
